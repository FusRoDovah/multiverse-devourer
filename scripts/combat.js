/* combat.js — real-time automatic combat with manual/auto abilities.
   The live fight (rt) is transient and never saved; zone progress, cooldown-free state and
   all rewards go into MD.state. Advanced in fixed steps by gameLoop.js. */
(function (MD) {
  'use strict';
  const N = MD.num;
  const REST_TIME = 1.0, RECOVER_TIME = 5, POTION_CD = 10, BOSS_RETRY = 60, ADVANCE_HOLD = 300, CLOG_MAX = 40;

  // Transient runtime
  const rt = {
    phase: 'resting', timer: 0.5, fight: null, cooldowns: {}, focusCd: 0, potionCd: 0,
    playerStatuses: [], pTimer: 0, consecutiveDefeats: 0, bossRetry: 0, advanceHold: 0, lastAbsorbMsg: {}, corpse: null, clog: [], modeCd: {}, raid: null
  };

  function clog(text, type) {
    rt.clog.push({ t: Date.now(), text, type: type || 'combat' });
    if (rt.clog.length > CLOG_MAX) rt.clog.shift();
    MD.bus.emit('combat:log');
  }
  const has = (list, id) => list.some(x => x.id === id);
  const disabled = () => { const god = MD.starrail.godMode(), numb = god || MD.fate.quirk('numb'); return rt.playerStatuses.some(x => ((x.id === 'stun' || x.id === 'fear') && !numb) || ((x.id === 'swallowed' || x.id === 'timeStop') && !god) || x.id === 'exhausted'); }; // Meltlilith: stun and fear slide off; God Mode: no crowd control // Meltlilith: stun and fear slide off
  // Unstoppable enemies (Nokotan) shrug off every kind of crowd control; only a Deer Cracker (Calmed) reaches them
  const CC = { stun: 1, slow: 1, timeStop: 1, frozen: 1, fear: 1, swallowed: 1, exhausted: 1, blind: 1, disarmed: 1, weaken: 1, overheated: 1 };
  function addStatus(list, id, dur, power, srcAtk) {
    if (CC[id] && rt.fight && rt.fight.enemy && list === rt.fight.enemy.statuses && rt.fight.enemy.def.traits.unstoppable) return;
    const ex = list.find(x => x.id === id);
    if (ex) { ex.t = Math.max(ex.t, dur); ex.power = Math.max(ex.power || 0, power || 0); ex.srcAtk = Math.max(ex.srcAtk || 0, srcAtk || 0); }
    else list.push({ id, t: dur, max: dur, power: power || 0, srcAtk: srcAtk || 0 });
  }

  const C = MD.combat = {
    log: (text, type) => clog(text, type),
    rt, clog, addStatus,
    realm() { return MD.data.realms[MD.state.realm.current]; },
    progress(realmId) { const st = MD.state; return st.realm.progress[realmId || st.realm.current]; },

    /* ---- Zone progress is stored by zone ID (save v6), so zones can be added, inserted or reordered safely.
       Runtime APIs still take indices into realm.zones; these helpers translate. ---- */
    zoneIndexOf(realmId, zoneId) { return MD.data.realms[realmId].zones.findIndex(z => z.id === zoneId); },
    zi() { const i = C.zoneIndexOf(MD.state.realm.current, MD.state.realm.zone); return i < 0 ? 0 : i; },
    zone(i) { return C.realm().zones[i == null ? C.zi() : i]; },
    kills(i, realmId) { const r = realmId || MD.state.realm.current, z = MD.data.realms[r].zones[i], p = C.progress(r); return (z && p && p.zoneKills[z.id]) || 0; },
    addKills(i, n, realmId) { const r = realmId || MD.state.realm.current, z = MD.data.realms[r].zones[i], p = C.progress(r); p.zoneKills[z.id] = (p.zoneKills[z.id] || 0) + n; return p.zoneKills[z.id]; },
    bossDone(i, realmId) { const r = realmId || MD.state.realm.current, z = MD.data.realms[r].zones[i], p = C.progress(r); return !!(z && p && p.bossesDefeated[z.id]); },
    /** Index of the frontier (furthest unlocked main zone) in a realm. */
    maxZone(realmId) { const r = realmId || MD.state.realm.current, p = C.progress(r); if (!p) return 0; const i = C.zoneIndexOf(r, p.frontier); return i < 0 ? 0 : i; },
    /** Main zones form the unlock chain; secret zones open by their own requirements. */
    nextMain(i, realmId) { const zs = MD.data.realms[realmId || MD.state.realm.current].zones; for (let j = i + 1; j < zs.length; j++) if (!zs[j].secret) return j; return -1; },
    secretOpen(z) { return !!z.secret && MD.evolution.checkAll(z.secret).ok; },
    zoneOpen(i, realmId) {
      const r = realmId || MD.state.realm.current, z = MD.data.realms[r].zones[i];
      if (!z) return false;
      return z.secret ? C.secretOpen(z) : i <= C.maxZone(r) && C.gateOpen(z);
    },
    /** Main zones can carry `gate: [req]` (story requirements) on top of the unlock chain. */
    gateOpen(z) { return !z.gate || MD.evolution.checkAll(z.gate).ok; },
    zoneCleared(i) { return C.zoneClearedIn(MD.state.realm.current, i == null ? C.zi() : i); },
    bossAvailable(i) {
      if (i == null) i = C.zi();
      const z = C.zone(i);
      return !!z.boss && C.kills(i) >= z.killsToClear;
    },
    automation() { return MD.sage.has('autoAdvance'); },

    /* Threat curve (v1.97.0): see scripts/threat.js */
    threatHp(mult, d) { return MD.threat.hp(mult, d); },
    threatAtk(mult, d) { return MD.threat.atk(mult, d); },
    threatReward(mult) { return MD.threat.reward(mult); },

    /* ---------- Encounter lifecycle ---------- */
    spawn(enemyId, multOverride) {
      const z = C.zone(), mult = multOverride || z.mult;
      if (!enemyId) enemyId = MD.tarot.encounter() || MD.cabbage.encounter() || N.pickWeighted(C.poolFor(z)).enemy; // tarot: fated Stand users in JoJo zones; Hunt changes the mix
      const d = MD.data.enemies[enemyId], hm = MD.codes.enemyMult() * MD.ultrakill.enemyMult(), th = C.threatHp(mult, d), ta = C.threatAtk(mult, d);
      const en = {
        def: d, id: d.id, name: d.name, boss: !!d.boss,
        maxHp: d.hp * mult * hm * th, hp: d.hp * mult * hm * th, atk: d.atk * mult * hm * ta, armor: d.def * mult, // HARDCORE-SLIME, Hell's difficulty and ULTRAKILL MUST DIE
        timer: d.traits.firstStrike ? d.interval : 0, attacks: 0, statuses: [], charging: null,
        enraged: false, reforms: 0, killingElement: null, barrierUp: !!d.traits.barrier, stolen: 0, stealDone: false, atkStacks: 0, rewardMult: 1
      };
      rt.fight = { enemy: en, zoneMult: mult, elapsed: 0, taken: 0, rumFull: MD.resources.itemCount('fullPotion') >= MD.resources.POTION_MAX }; // rumFull: Why Is the Rum Gone?
      MD.between.onSpawn(en); // The Space Between: Echo rules, mirrors, the Devourer
      MD.fate.spent = false; // Arash's Stella: a new fight, a new arrow
      if (MD.fate.quirk('ballet')) rt.fight.ballet = MD.data.meltConfig.ballet; // Crime Ballet: two evades a fight
      MD.starrail.onSpawn(en); // Weakness Break: Toughness
      if (MD.fate.kaleido()) rt.fight.kaleido = MD.stats.get().maxHp * MD.data.kaleidoConfig.barrier; // Kaleido Liner: a Kaleidostick's physical protection
      if (!rt.raid && !MD.tower.active()) { MD.realms.onSpawn(en); MD.gintama.onSpawn(en); MD.diaries.onSpawn(en); } // Gintama: the current arc
      MD.codes.onSpawn(en); // BEING-X-TRIAL
      MD.system.onSpawn(en); // the System: Penalty Zone
      MD.simrun.onSpawn(en); // Simulated Run: shields, IX's Silence, Fuli's freeze
      MD.cabbage.onSpawn(en);
      MD.evolution.autoModes(d);
      rt.playerStatuses = [];
      if (MD.realms.has('shadowGarden') && !MD.tower.active()) addStatus(rt.playerStatuses, 'ambush', 8, 0, 0); // The Eminence in Shadow: strike from the shadows
      rt.pTimer = 0;
      rt.phase = 'fighting';
      clog((d.boss ? '★ BOSS: ' : '') + d.name + ' appears.', d.boss ? 'boss' : 'spawn');
      MD.loot.onSpawn(en); // Named Monsters
      MD.rareFinds.onSpawn(en); // Rare Finds: Sukuna takes over, I am atomic
      MD.beingX.onSpawn(en); // Being X's Daily Trial
      MD.sig.start(); // signature effects: Haki, carried black flame, Faust
      MD.bus.emit('combat:spawn', { id: d.id });
    },
    nextEncounter() {
      const st = MD.state;
      if (rt.raid) { C.startRaidPhase(); return; }
      if (MD.dungeons.active()) { MD.dungeons.spawnPending(); return; }
      if (MD.tower.active()) { MD.tower.spawnPending(); return; }
      if (MD.grailWar.active()) { MD.grailWar.spawnPending(); return; }
      if (MD.simrun.active()) { MD.simrun.spawnPending(); return; }
      if (C.bossAvailable() && C.automation() && st.combat.autoBoss && rt.bossRetry <= 0 && (!C.bossDone(C.zi()) || C.bossAbsorbPending())) {
        // Combat Routine only challenges when Great Sage projects a win; otherwise it keeps farming.
        const z = C.zone(), odds = C.estimate(MD.data.enemies[z.boss], z.mult);
        rt.bossRetry = BOSS_RETRY;
        if (odds.win) { C.spawn(z.boss); return; }
        C.spawn(); return;
      }
      C.spawn();
    },
    zoneClearedIn(realmId, i) {
      const r = MD.data.realms[realmId], p = MD.state.realm.progress[realmId];
      if (!r || !p || !r.zones[i]) return false;
      const z = r.zones[i];
      return (p.zoneKills[z.id] || 0) >= z.killsToClear && (!z.boss || !!p.bossesDefeated[z.id]);
    },
    /** Gluttony may only devour targets with no element/killing-blow requirements that Predator could absorb. */
    devourable(en) {
      const d = en.def;
      if (rt.raid || !d.absorb || d.absorb.conditions.some(c => c.type === 'never')) return false;
      if (MD.evolution.azathoth()) return true; // the void swallows everything
      if (d.traits.reform || d.absorb.conditions.some(c => c.type === 'killingBlow')) return false;
      return MD.predator.eligibility(d.id, null).ok;
    },
    /* ---------- Re:Zero: insight, hidden telegraphs ---------- */
    insight(enemyId) { const s = MD.stats.get(); return Math.min(s.insightCap, MD.state.insight[enemyId] || 0) + s.insightBonus; },
    /** Can the player see this enemy's charge coming? (Unseen: 75% analysis; Encounter Learning: 50%; Spirit Sight: always.) */
    addEnemyStatus(id, dur, power) { if (rt.fight) addStatus(rt.fight.enemy.statuses, id, dur, power || 0, MD.stats.get().atk); },
    addPlayerStatus(id, dur) { addStatus(rt.playerStatuses, id, dur, 0, 0); },
    /** Stand Rules: a Stand user's attacks are invisible to someone without a Stand. */
    standHidden(en) { return !!(en.def.traits.standUser && !MD.state.stand); },
    playerDisabled() { return disabled(); },
    /** Auto-attack switch (Combat tab). Off: basic attacks only when you press Attack (key A). Offline play, duplicates and the odds model
        always assume you attack; raids, dungeons and the Tower follow the switch like everything else in live combat. */
    autoAttack() { return MD.state.combat.autoAttack !== false; },
    canAttack() { return rt.phase === 'fighting' && !!rt.fight && rt.fight.enemy.hp > 0 && !disabled() && rt.pTimer >= MD.stats.get().interval - 1e-9; },
    attack() {
      if (!C.canAttack()) return false;
      rt.pTimer -= MD.stats.get().interval; if (C.hitEnemy(1, 'physical', { basic: true, canMiss: true }) > 0) MD.fate.onBasic();
      return true;
    },
    /** Chronarch (Frozen Moment): an interrupt or a dodge takes seconds off every cooldown. */
    tempoRefund() { const v = MD.stats.get().tempoRefund; if (!v) return; for (const k in rt.cooldowns) rt.cooldowns[k] = Math.max(0, rt.cooldowns[k] - v); },
    /** Chimera (Shrug Off): the first harmful status each fight does not take hold. */
    shrug(name) { const f = rt.fight; if (!MD.stats.get().shrug || !f || f.shrugged) return false; f.shrugged = true; clog('You shrug off ' + name + '.', 'good'); return true; },
    /** Perfect Mimic: the element this enemy is weakest to (keeps yours if nothing beats it). */
    mimicElement(aff, el) { let best = el, v = aff[el] == null ? 1 : aff[el]; for (const k in aff) if (aff[k] > v) { v = aff[k]; best = k; } return best; },
    chargeVisible(en) {
      if (MD.codes.silent()) return false; // NO-SAGE: nobody warns you
      if (MD.stats.get().clockwork) return true; // Chronarch keystone: Stopped Clock
      if (MD.abyss.numb()) return false; // Made in Abyss: the 5th layer's strain takes your senses
      if (MD.gintama.censored()) return false; // Gintama: the Parody Arc censors every telegraph
      if (C.standHidden(en) && MD.stats.get().spiritSight < 1) return false;
      if (en.fog && MD.stats.get().spiritSight < 1 && (en.fog === 'full' || MD.sage.analysis(en.id) < 50)) return false;
      if (MD.stats.get().spiritSight >= 1) return true;
      const a = MD.sage.analysis(en.id);
      if (en.def.traits.unseen && a < 75) return false;
      if (MD.realms.has('learning') && a < 50) return false;
      return true;
    },
    learning() { return MD.realms.has('learning') || (rt.raid && MD.data.raids[rt.raid.id].realm === 'rezero'); },

    /* ---------- Raids ---------- */
    startRaidPhase() {
      const ph = MD.raids.phase(); if (!ph) return;
      C.spawn(ph.enemy, MD.raids.mult());
      const a = rt.raid, r = MD.raids.def(a.id);
      clog('RAID ' + r.name + ' — ' + ph.name + (ph.waves > 1 ? ' (wave ' + (a.wave + 1) + '/' + ph.waves + ')' : ''), 'boss');
    },
    queueRaidSpawn(delay) { rt.fight = null; rt.phase = 'resting'; rt.timer = delay; },

    /** True while the current zone's boss still has abilities Predator has not decoded. */
    bossAbsorbPending() {
      const b = C.zone().boss, e = b && MD.data.enemies[b];
      return !!(e && e.absorb && e.absorb.grants.some(g => !MD.abilities.owned(g.ability)));
    },
    challengeBoss() {
      if (rt.raid || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active() || !C.bossAvailable()) return false;
      C.spawn(C.zone().boss);
      return true;
    },
    selectZone(i) {
      if (rt.raid || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) return false;
      if (i < 0 || i >= C.realm().zones.length || !C.zoneOpen(i)) return false;
      const from = { realm: MD.state.realm.current, zone: MD.state.realm.zone };
      MD.state.realm.zone = C.realm().zones[i].id;
      MD.abyss.moved(from); // Made in Abyss: going back up hurts
      rt.fight = null; rt.phase = 'resting'; rt.timer = 0.5; rt.consecutiveDefeats = 0;
      clog('Moved to ' + C.zone().name + '.', 'info');
      MD.bus.emit('zone:changed');
      return true;
    },

    /* ---------- Damage ---------- */
    hitEnemy(mult, element, opts) {
      const en = rt.fight.enemy, s = MD.stats.get(), Ev = MD.evolution; opts = opts || {};
      if (opts.basic && s.archmage) { const p = MD.state.player; p.mana = Math.min(s.maxMana, p.mana + s.maxMana * s.archmage); MD.state.stats.basicHits = (MD.state.stats.basicHits || 0) + 1; return 0; } // Glass Archmage
      if (s.mimic && opts.source !== 'ally') element = C.mimicElement(en.def.affinity, element); // Perfect Mimic
      const myDomain = MD.jujutsu.playerDomain();
      if (opts.canMiss && !myDomain) {
        const ev = Math.max(0, (en.def.traits.evasion || 0) - s.accuracy);
        if (ev > 0 && N.chance(ev)) { clog(en.name + ' evaded your attack.', 'miss'); return 0; }
      }
      if (opts.basic && en.def.traits.counter && N.chance(en.def.traits.counter.chance)) { // Water God Style: parry and answer
        clog(en.name + ' parries — and counters!', 'danger'); C.enemyAttack(en.def.traits.counter.mult, 'Counter'); return 0;
      }
      if (!MD.ultrakill.preHit(en, opts)) return 0; // ULTRAKILL: the Apostle's teleport, Geryon's Emerald Barrier
      if (opts.basic) {
        mult *= s.basicMult;
        if (s.basicSpell) mult *= 1 + s.abilityDmgPct * Math.min(1, s.basicSpell); // Muscle Magic: fists count as spells
        if (en.def.traits.trashBeast) mult *= 0.5; // Gachiakuta: only a Vital Instrument truly hurts a Trash Beast
        if (en.def.traits.wand && MD.realms.has('muscles') && !MD.tower.active() && !has(en.statuses, 'disarmed') && N.chance(MD.data.musclesConfig.wandSnap)) { // Mashle: snap the wand
          addStatus(en.statuses, 'disarmed', MD.data.musclesConfig.disarm, 0, 0); clog('💪 You snap ' + en.name + '\'s wand in half.', 'good');
          if (N.chance(0.5)) MD.resources.addItem('brokenWand', 1); }
        const sp = MD.codes.seriousBasic(); if (sp > 1) { mult *= sp; opts.pierce = 1; opts.name = '👊 Serious punch! You hit'; } // ONE-PUNCH
        MD.state.stats.basicHits = (MD.state.stats.basicHits || 0) + 1; // Brawler attunement
        if (s.boneBreaker) opts.pierce = Math.max(opts.pierce || 0, s.boneBreaker); // Brawler: Bone Breaker
        if (s.combo) { const f = rt.fight; mult *= 1 + s.combo * Math.min(10, f.combo || 0); f.combo = (f.combo || 0) + 1; } // Brawler: Combo
        if (s.heavyBlow) { const f = rt.fight; f.blows = (f.blows || 0) + 1; if (f.blows % s.heavyBlow === 0) { mult *= 3; opts.name = '👊 One-Inch Punch! You hit';
          if (en.charging && !en.def.traits.unstoppable) { clog('Your heavy blow breaks ' + en.name + '\'s ' + en.charging.name + '!', 'good'); en.charging = null; en.timer = 0; } } }
        const amb = rt.playerStatuses.find(x => x.id === 'ambush');
        if (amb) { mult *= 2.5; rt.playerStatuses.splice(rt.playerStatuses.indexOf(amb), 1); opts.name = 'Ambush! You strike'; }
      }
      const feast = rt.playerStatuses.find(x => x.id === 'feast');
      const raw = s.atk * mult * (feast ? 1 + 0.15 * feast.power : 1); if (raw <= 0) return 0;
      const flat = C.flatStacks(en), FC = MD.data.flattenConfig;
      const armor = en.armor * (has(en.statuses, 'armorBreak') ? 0.5 : 1) * (1 - Math.min(1, opts.pierce || 0)) * Math.max(0, 1 - FC.armor * flat);
      let dmg = raw * raw / (raw + armor);
      let aff = en.def.affinity[element]; aff = aff == null ? 1 : aff;
      if (aff > 1) aff += s.weaknessBonus;
      aff = MD.styles.affinity(en, aff); // SILVER-WOLF: Exploit
      dmg *= aff;
      let critChance = s.crit;
      if (Ev.synergy('echoHunter') && has(en.statuses, 'stun')) critChance += 0.25;
      critChance += s.luck * 0.004;
      if (opts.tier && en.def.traits.magicImmunity && opts.tier + s.tierBonus <= en.def.traits.magicImmunity.maxTier) {
        clog(en.name + ' nullifies the tier-' + opts.tier + ' magic.', 'miss'); return 0;
      }
      if (en.barrierUp) {
        if (mult < en.def.traits.barrier.minMult) { clog('The barrier absorbs the hit completely.', 'miss'); return 0; }
        en.barrierUp = false;
        clog('💥 The barrier SHATTERS!', 'crit');
      }
      let fs = MD.system.firstStrike(opts); if (fs) { critChance = 1; dmg *= fs; } // the System: Assassin
      { const la = MD.simrun.forceCrit(opts); if (la) { fs = fs || 1; dmg *= la; } } // Simulated Run: Lan's Arrow
      const crit = fs ? true : N.chance(Math.min(0.95, critChance)); if (crit) { dmg *= s.critMult * MD.simrun.critArmor(raw, armor); if (opts.source !== 'ally') { MD.codes.onCrit(); MD.statistics.onCrit(); MD.rareFinds.onCrit(); } }
      if (myDomain) dmg *= 1 + MD.data.jujutsuConfig.domainDmg;                     // inside your own domain
      if (en.def.traits.manaReader && !rt.fight.manaReleased && opts.source && opts.source !== 'ally' && MD.data.abilities[opts.source] && MD.realms.has('manaSuppression') && !MD.tower.active()) { // Frieren: the release
        rt.fight.manaReleased = true; dmg *= MD.data.manaSuppression.release; addStatus(en.statuses, 'stun', MD.data.manaSuppression.shock, 0, 0);
        clog('✨ You release your suppressed mana. ' + en.name + ' realises it misjudged you — far too late.', 'crit'); }
      if (MD.jujutsu.blackFlash()) { dmg *= MD.data.jujutsuConfig.blackFlash.mult; clog('⚫ BLACK FLASH! Cursed energy hits within a millionth of a second.', 'crit'); }
      dmg *= N.rand(0.9, 1.1);
      if (MD.sage.analysis(en.id) >= 100) dmg *= 1 + s.analysedBonus;
      dmg *= 1 + s.dmgPct + (rt.raid ? s.raidDmgPct : 0) + (en.boss ? s.bossDmgPct : 0);
      dmg *= 1 + 0.06 * C.insight(en.id);
      dmg *= MD.rareFinds.dmgMult();                                         // Sukuna's Twenty-First Finger
      if (en.def.traits.standUser && !MD.state.stand) dmg *= 0.5;          // Stand Rules: only a Stand can face a Stand
      if (en.def.traits.servantClass) dmg *= MD.fate.affinity(en.def).deal; // Holy Grail War: class affinity / no Servant
      if (has(en.statuses, 'timeStop')) dmg *= 1.5 + s.timeStopDmg;        // stopped time: free hits
      dmg *= MD.heroX.erosionMult();                                         // Fear Erosion (To Be Hero X)
      if (has(en.statuses, 'calmed')) dmg *= 3;                              // munching a deer cracker
      if (opts.source !== 'ally' && has(rt.playerStatuses, 'story')) dmg *= 1.3; // Andersen: your story, rewritten
      if (opts.source !== 'ally' && MD.fate.quirk('meltVirus')) { dmg *= 1 + MD.data.meltConfig.virus.per * (en.melt || 0); en.melt = Math.min(MD.fate.virusCap(), (en.melt || 0) + 1); } // Melt Virus: what she liquefies is yours
      if (rt.fight.melted) dmg *= Math.max(0, 1 - MD.data.meltConfig.drain.per * rt.fight.melted); // her Melt Virus, on you
      dmg *= MD.starrail.hit(en, element, opts); // Weakness Break
      dmg *= MD.between.hitMult(en, opts);       // The Space Between: Echo Step, devoured skills, one moment behind, the race
      if (MD.realms.has('deerLogic') && N.chance(C.DEER_LOGIC)) { dmg *= 3; clog('Deer logic.', 'crit'); }
      if (flat) dmg *= 1 + FC.dmgTaken * flat;                               // X's Flattened
      dmg *= MD.shield.dealMult(opts);                                       // Shield Hero: the shield cannot attack
      dmg *= MD.fool.dealMult(opts);
      opts.crit = crit; dmg *= MD.sig.deal(opts); // signature effects (Satanael, Ashura Form, Reid…)
      dmg *= MD.simrun.dealMult(en, opts, crit); // Simulated Run: blessings and Resonance
      dmg *= MD.ultrakill.dealMult(en, opts); // ULTRAKILL: coin, Slam Storage, overheat, Last Stand
      if (opts.source === 'ally') dmg *= 1 + s.allyDmgPct;                // Commander: allies, shadows and pups                                         // Akashic Records: fists in the Fool's World
      C.dealEnemy(dmg, element, opts.source || 'basic', opts.meter);
      MD.between.onDealt(dmg, opts); // Imaginary Space stores a share
      MD.simrun.afterHit(en, dmg, opts, crit);
      if (opts.basic && s.lifesteal > 0 && dmg > 0) C.healPlayer(dmg * s.lifesteal);
      if (opts.basic) MD.ultrakill.onBasicHit(dmg); // Blood is Fuel
      MD.ultrakill.onDealt(en, dmg); // Geryon: overheat
      const label = opts.name ? opts.name : 'You hit';
      clog(label + ' ' + en.name + ' for ' + MD.fmt(dmg, 1) + (crit ? ' (critical!)' : '') + (aff === 0 ? ' — immune' : aff > 1 ? ' — weak!' : aff < 1 ? ' — resisted' : '') + '.', crit ? 'crit' : 'hit');
      // Steam Burst synergy: water soaks, fire detonates
      if (Ev.synergy('steamBurst') && dmg > 0) {
        if (element === 'water') addStatus(en.statuses, 'soaked', 4, 0, 0);
        else if (element === 'fire' && has(en.statuses, 'soaked')) {
          en.statuses.splice(en.statuses.findIndex(x => x.id === 'soaked'), 1);
          const burst = s.atk * 1.5 * (aff || 1);
          C.dealEnemy(burst, 'fire', opts.source || 'basic');
          addStatus(en.statuses, 'armorBreak', 5, 0, 0);
          clog('💥 Steam Burst! ' + MD.fmt(burst, 1) + ' extra damage and armour broken.', 'crit');
        }
      }
      return dmg;
    },
    dealEnemy(dmg, element, source, meter) {
      const en = rt.fight.enemy;
      if (C.crackerShield(en)) return;
      en.hp -= Math.max(0, dmg); MD.codes.meterAdd(source, meter, dmg); MD.styles.onDealt(source, meter, dmg); MD.statistics.hit(dmg, source, en); // DPS-METER, best hit
      if (dmg > 0) { en.killingElement = element; if (source) en.lastSource = source; }
    },
    healPlayer(v) {
      if (MD.beingX.blocksHeal()) return; // Daily Trial: No Mercy
      const p = MD.state.player, max = MD.stats.get().maxHp; v = MD.simrun.heal(v); // Simulated Run: Overgrowth, overflow
      p.hp = Math.min(max, p.hp + Math.max(0, v));
    },
    /** Devourer node: stacking ATK buff after absorbing. */
    addFeast() {
      const ex = rt.playerStatuses.find(x => x.id === 'feast');
      if (ex) { ex.power = Math.min(3, ex.power + 1); ex.t = 12; ex.max = 12; }
      else rt.playerStatuses.push({ id: 'feast', t: 12, max: 12, power: 1, srcAtk: 0 });
    },
    onDodge(label, mult) {
      const en = rt.fight.enemy, st = MD.state;
      st.stats.tempo++; C.tempoRefund();
      clog('You slipped past ' + (label || en.name + '\'s attack') + '!', 'good');
      if (MD.abilities.owned('shadowMotion')) {
        MD.abilities.gainMastery('shadowMotion', mult > 1 ? 3 : 1);
        st.abilities.shadowMotion.procs++;
      }
      if (MD.evolution.synergy('shadowFang')) { addStatus(en.statuses, 'weaken', 3, 0, 0); clog('Shadow Fang weakens ' + en.name + '.', 'good'); }
      const b = MD.evolution.branch('shadowMotion');
      if (b && b.id === 'step') addStatus(rt.playerStatuses, 'ambush', 5, 0, 0);
      MD.sig.dodge(label, mult); // Muscle Sprint
    },
    enemyAttack(mult, label, instantDeath) {
      const f = rt.fight, en = f.enemy, s = MD.stats.get(), p = MD.state.player;
      const dom = MD.jujutsu.domainOn(en), sure = dom && (s.simpleDomain || 0) < 1; // Jujutsu Kaisen: a domain's attacks are sure-hit
      const hidden = ((en.def.traits.unseen || C.standHidden(en)) && s.spiritSight < 1) || f.timeStopping || sure;
      const unseen = hidden || !!(label && en.def.traits.undodgeable); // Sisyphus Prime: slams cannot be dodged
      if (has(en.statuses, 'blind') && N.chance(0.5)) { clog(en.name + ' swings blindly and misses.', 'good'); return 0; }
      if (MD.sig.incoming(label, mult)) return 0; // signature effects: Absolute Defense, Uriel, Avalon, King Crimson…
      if (MD.between.reflect(en, label, mult)) return 0; // Mirror Guard
      if (f.ballet > 0 && MD.fate.quirk('ballet')) { f.ballet--; { const L = MD.data.meltLines.ballet; clog('Crime Ballet: she pirouettes you past ' + (label || en.name + '\'s attack') + '. ' + L[Math.floor(Math.random() * L.length)], 'good'); } return 0; }
      if (!hidden && MD.ultrakill.parry(en, label, mult)) return 0; // ULTRAKILL: Feedbacker
      if (!unseen && s.playerEvasion > 0 && N.chance(s.playerEvasion)) { clog('You dodge ' + (label || en.name + '\'s attack') + ' on instinct.', 'good'); MD.state.stats.tempo++; return 0; }
      if (!unseen && MD.rareFinds.josephDodge(label, en)) return 0; // Joseph's Next Line
      const evade = !unseen && rt.playerStatuses.find(x => x.id === 'evade');
      if (evade) {
        rt.playerStatuses.splice(rt.playerStatuses.indexOf(evade), 1);
        C.onDodge(label, mult);
        return 0;
      }
      if (label && s.foresight && !f.foresightUsed) {
        f.foresightUsed = true;
        clog('Foresight: you saw ' + label + ' coming.', 'good');
        C.onDodge(label, mult);
        return 0;
      }
      if (instantDeath && s.deathResist < 1) {
        clog('☠ ' + label + ' — instant death!', 'danger');
        p.hp = 0; return Infinity;
      }
      let raw = en.atk * mult * (1 + en.atkStacks) * (1 - s.enemyAtkReduce) * Math.max(0.2, 1 - 0.06 * C.insight(en.id)) * MD.rareFinds.takenMult();
      if (MD.realms.has('prepared') && MD.sage.analysis(en.id) < 50) raw *= 1.25;
      if (has(en.statuses, 'disarmed')) raw *= 0.6;
      if (dom) raw *= MD.jujutsu.domainMult(en, s);
      if (en.def.traits.manaReader && !f.manaReleased && MD.realms.has('manaSuppression') && !MD.tower.active()) raw *= 1 - MD.data.manaSuppression.unaware; // it underestimates you
      if (label) raw *= 1 - Math.min(0.6, s.chargeReduce);
      { const fl = C.flatStacks(en); if (fl) raw *= Math.max(0, 1 - MD.data.flattenConfig.dmgDealt * fl); } // X's Flattened
      if (has(en.statuses, 'weaken')) raw *= 0.7;
      else if (en.enraged) raw *= en.def.traits.enrage.atkMult;
      const el = en.def.element;
      const res = Math.min(0.9, (s.resist[el] || 0) + ((f.adapt && f.adapt[el]) || 0));
      let dmg = raw * raw / (raw + s.def * MD.ultrakill.defMult(en)) * (1 - res) * N.rand(0.9, 1.1); // Primes hit through DEF
      if (en.def.traits.servantClass) dmg *= MD.fate.affinity(en.def).take;
      if (en.melt) dmg *= Math.max(0, 1 - MD.data.meltConfig.virus.per * en.melt); // Melt Virus: it has less left to hit with
      if (f.melted) dmg *= 1 + MD.data.meltConfig.drain.per * f.melted;
      dmg *= MD.shield.takenMult(); // Shield Hero: the shield protects
      dmg *= MD.sig.taken(label, mult); // Thoth, Echoes ACT1, Yellow Temperance…
      dmg *= 1 + s.dmgTakenPct;     // Chronarch keystone trade-off
      dmg *= MD.between.takenMult(en); // Echo Step; the Devourer won the analysis race
      dmg = MD.simrun.taken(dmg, raw); // Simulated Run: Qlipoth's Wall, shields, Counterweight
      if (f.kaleido > 0 && dmg > 0) { const soak = Math.min(f.kaleido, dmg); f.kaleido -= soak; dmg -= soak; if (f.kaleido <= 0) clog('The Kaleidostick\'s barrier breaks.', 'hurt'); }
      p.hp -= dmg; MD.styles.onTaken(label || en.name + '\'s attack', dmg); MD.rareFinds.onHitTaken(en, dmg); // Stellaron Core: Preservation reflects
      MD.ultrakill.onHitTaken(dmg, s); // ULTRAKILL: Hard Damage, the meter drains
      if (dmg > 0) { f.taken = (f.taken || 0) + dmg; MD.fate.onHitTaken(); } // damage taken this fight: Spartacus and Angra Mainyu
      if (en.def.traits.drain && dmg > 0 && !en.cursedWound) en.hp = Math.min(en.maxHp, en.hp + dmg * en.def.traits.drain.pct);
      C.adapt(el);
      if (dmg > 0) MD.shield.onHit(); // Shield Hero: every hit is countered
      clog((label ? en.name + ' unleashes ' + label : en.name + ' hits you') + ' for ' + MD.fmt(dmg, 1) + '.', label ? 'danger' : 'hurt');
      // Curse marks (Re:Zero mabeasts)
      const cu = en.def.traits.curse;
      if (cu && dmg > 0 && N.chance(cu.chance)) {
        let mk = rt.playerStatuses.find(x => x.id === 'curseMark');
        if (!mk) { mk = { id: 'curseMark', t: s.curseCleansing ? 12 : 9999, max: 12, power: 0, srcAtk: 0 }; rt.playerStatuses.push(mk); }
        mk.power++; if (s.curseCleansing) mk.t = 12;
        const limit = Math.floor(cu.limit * (1 + s.curseTime));
        clog('A curse mark burns into you (' + mk.power + '/' + limit + ').', 'hurt');
        if (mk.power >= limit) { clog('☠ The curse marks consume you!', 'danger'); p.hp = 0; }
      }
      MD.heroX.onHit(en, dmg); // Fear Erosion
      // Erasing attacks: lose buffs, mana and ability progress
      if (f.erasing && dmg > 0) {
        f.erasing = false;
        rt.playerStatuses = rt.playerStatuses.filter(x => x.id === 'curseMark' || x.id === 'poison' || x.id === 'burn');
        p.mana = 0;
        for (const id of MD.state.loadout.concat([MD.state.stand, MD.state.hero, MD.state.arm])) if (id) rt.cooldowns[id] = MD.abilities.activeInfo(id).cooldown;
        MD.fate.np = 0;
        clog('🌫 The fog erases you: buffs gone, mana gone, every cooldown restarted.', 'danger');
      }
      // Time stop: frozen in stopped time — unless your own Stand is The World
      if (f.timeStopping) {
        if (MD.state.stand === 'theWorld') clog('⏱ …but you move in stopped time too. The World sees everything.', 'good');
        else { addStatus(rt.playerStatuses, 'timeStop', f.timeStopping, 0, 0); clog('⏱ Time has stopped. You cannot move for ' + f.timeStopping.toFixed(1) + 's.', 'danger'); }
      }
      const th = en.def.traits.thief;
      if (th && dmg > 0) {
        const take = Math.min(MD.state.resources.essence, MD.state.resources.essence * th.pct);
        if (take > 0) { MD.state.resources.essence -= take; en.stolen += take; clog(en.name + ' pockets ' + MD.fmt(take) + ' of your Essence!', 'hurt'); }
      }
      const oh = en.def.traits.onHit;
      if (oh && N.chance(oh.chance) && !C.shrug(MD.data.statuses[oh.status].name)) {
        addStatus(rt.playerStatuses, oh.status, oh.dur * (1 - s.statusTakenPct), oh.power, en.atk);
        clog('You are afflicted with ' + MD.data.statuses[oh.status].name + '.', 'hurt');
      }
      return dmg;
    },
    /** Adaptive Chimera capstone: build resistance to elements that hit you this fight. */
    adapt(el) {
      if (!el || el === 'physical' || !MD.stats.get().adaptation || !rt.fight) return;
      const f = rt.fight; f.adapt = f.adapt || {};
      f.adapt[el] = Math.min(0.3, (f.adapt[el] || 0) + 0.05);
    },

    /* ---------- Abilities ---------- */
    canCast(id) {
      const d = MD.data.abilities[id];
      if (!d || !d.active || !MD.abilities.owned(id)) return false;
      if (MD.codes.sealed()) return false; // ONE-PUNCH: skills are sealed
      if (rt.phase !== 'fighting' || !rt.fight) return false;
      if ((rt.cooldowns[id] || 0) > 0) return false;
      if (disabled()) return false;
      if (MD.fool.blocks(id)) return false; // Akashic Records: the Fool's World seals magic
      if (MD.between.sealed(id)) return false; // the Devourer ate this slot for the fight
      if (MD.beingX.blocksCast(id)) return false; // Daily Trial: One Prayer
      if (d.arm && !MD.ultrakill.armUsable()) return false; // ULTRAKILL: arms work outside Hell only after Minos Prime
      if (id === 'explosion' && MD.resources.itemCount('manatite') > 0) return true;
      return MD.state.player.mana + 1e-9 >= MD.alchemy.manaCost(id, MD.abilities.activeInfo(id).cost); // Fullmetal Alchemist: Equivalent Exchange
    },
    cast(id, manual) {
      if (!C.canCast(id) || (MD.state.loadout.indexOf(id) < 0 && MD.state.stand !== id && MD.state.hero !== id && MD.state.arm !== id)) return false;
      const info = MD.abilities.activeInfo(id), own = MD.state.abilities[id];
      if (MD.codes.castCostsHp()) { const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * 0.01); } // Youjo Senki (or ELINIUM): mental pollution
      if (MD.stats.get().gluttonous) { const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * 0.02); } // Gluttonous Form: hunger has a price
      if (id === 'explosion') {
        // Explosion spends everything (min cost) — or a Manatite Crystal pays instead
        if (MD.resources.itemCount('manatite') > 0 && MD.state.player.mana < MD.stats.get().maxMana * 0.9) { if (!(MD.sage.has('manatiteRefine') && N.chance(0.25))) MD.resources.spendItem('manatite', 1); clog('A Manatite Crystal pays for Explosion.', 'skill'); }
        else { rt.explosionSpent = MD.state.player.mana; MD.state.player.mana = 0; }
      } else if (MD.alchemy.pay(id)) rt.exchange = true; // Fullmetal Alchemist: paid in materials, +50%
      else MD.resources.spendMana(MD.alchemy.manaCost(id, info.cost));
      rt.cooldowns[id] = info.cooldown;
      MD.saiki.onCast(id); // Saiki K.: flashy skills draw attention
      own.uses++;
      if (manual) own.manual++;
      MD.abilities.gainMastery(id, manual ? 2 : 1); // active play: manual casts train mastery twice as fast
      if (MD.ultrakill.blocksCast(id)) { MD.bus.emit('combat:cast', { id }); return true; } // Sisyphus Prime: "NICE TRY!"
      if (C.crackerBreak(id)) { MD.bus.emit('combat:cast', { id }); return true; } // Serious Punch on a Calmed Nokotan
      MD.ultrakill.onCast(id); rt.ukCoinFresh = true; // ULTRAKILL: style; a fresh coin waits for the next hit
      C.applyAbility(id, info, false); rt.exchange = false; rt.ukCoinFresh = false;
      MD.fate.onCast();
      MD.bus.emit('combat:cast', { id });
      return true;
    },
    /** Resolve an ability's effects. echo = free repeat from Spell Echo (cannot echo again). */
    applyAbility(id, info, echo) {
      const act = info.active, en = rt.fight.enemy, s = MD.stats.get(), st = MD.state, name = MD.abilities.displayName(id);
      let mult = info.mult;
      if (!echo) { rt.sigPierce = 0; rt.sigMult = MD.sig.castMult(id, info) * MD.sig.anyCast(id, info); } // signature effects: charge, combos, finishers; the Miracle
      if (!echo && rt.sigMult === 0) return; // a forced prayer: the cast is wasted
      mult *= rt.sigMult || 1;
      const el = MD.sig.element(id, act.element); let dealt = 0;
      if (id === 'explosion') mult *= 1 + s.explosionMult;
      if (rt.exchange && !echo) mult *= 1 + MD.alchemy.boost(); // Equivalent Exchange
      mult *= MD.gintama.abilityMult(id); // Gintama: the Parody Arc
      if ((act.tags || []).indexOf('foolsWorld') >= 0) MD.fool.trigger(); // The Fool's World: seal the field now
      // Noble Phantasm conditions (Grail Draft Servants)
      const tg = act.tags || [], f0 = rt.fight;
      if (id === 'meltlilith' && !MD.fate.drafted(id)) { // her heart: +5% per point; full heart: buffs stripped first, Melt Virus to the cap
        mult *= 1 + MD.data.meltConfig.npPerHeart * MD.fate.heart();
        if (MD.fate.heartMax()) { en.enraged = false; en.atkStacks = 0; en.statuses = en.statuses.filter(x => x.id !== 'regen'); if (en.charging && !en.def.traits.unstoppable) { en.charging = null; en.timer = 0; } en.melt = MD.fate.virusCap(); }
      }
      if (tg.indexOf('dragonSlayer') >= 0 && C.isDragon(en.def)) { mult *= 2; clog('Dragon-Slayer: ' + en.name + ' is a dragon (×2).', 'crit'); }
      if (tg.indexOf('beloved') >= 0 && en.boss) mult *= 1.5;
      if (tg.indexOf('night') >= 0 && C.isNight()) { mult *= 1.5; clog('Night falls over the fog (×1.5).', 'crit'); }
      if (tg.indexOf('warmonger') >= 0) mult *= 1 + Math.min(3, 2 * (f0.taken || 0) / Math.max(1, s.maxHp));
      if (act.kind === 'damage' && act.mult > 0) {
        st.stats.spellCasts++;
        if (s.spellMomentum) { const f = rt.fight; mult *= 1 + s.spellMomentum * Math.min(6, f.momentum || 0); f.momentum = (f.momentum || 0) + 1; } // Arcane: Spell Momentum
        for (let h = 0; h < info.hits && en.hp > 0; h++) {
          const dmg = C.hitEnemy(mult, el, { pierce: Math.max(act.pierce || 0, rt.sigPierce || 0), name: (echo ? 'Echo: ' : '') + name + ' hits', source: id, tier: info.tier });
          dealt += dmg || 0;
          if (id === 'drainTouch' && dmg > 0) {
            const b = MD.evolution.branch(id), p = MD.state.player;
            if (b && b.id === 'manaDrain') { MD.resources.addMana(Math.min(s.maxMana * 0.25, dmg * 0.6)); C.healPlayer(dmg * 0.3); }
            else C.healPlayer(dmg * (b && b.id === 'lifeDrain' ? 1 : 0.6));
          }
        }
      } else clog((echo ? 'Echo: ' : 'You use ') + name + '.', 'skill');
      if (tg.indexOf('devour') >= 0) MD.between.devourHit(en); // Devour the Multiverse
      if (tg.indexOf('retaliate') >= 0 && en.hp > 0 && f0.taken > 0) { const back = f0.taken * 3 * info.power; C.dealEnemy(back, 'arcane', id); clog(name + ' returns ' + MD.fmt(back) + ' damage — every wound you took.', 'crit'); }
      if (tg.indexOf('lastShot') >= 0) { MD.fate.spent = true; clog(name + ' gave everything to that arrow. No more Noble Phantasm in this fight.', 'skill'); }
      if ((act.tags || []).indexOf('implant') >= 0) MD.starrail.implant(en, 10); // Canvas of Colour, Allow Changes?
      if ((act.tags || []).indexOf('steal') >= 0) C.trySteal(en, s);
      if ((act.tags || []).indexOf('death') >= 0) C.deathSpell(id, en, s, info);
      if ((act.tags || []).indexOf('flatten') >= 0 && en.hp > 0) C.flatten(en);
      if ((act.tags || []).indexOf('recoil') >= 0) { const p = MD.state.player; p.hp = Math.max(1, p.hp - s.maxHp * 0.06); } // Kaioken
      const unstop = !!en.def.traits.unstoppable;
      if ((act.tags || []).indexOf('erase') >= 0 && rt.fight.melted) rt.fight.melted = Math.max(0, rt.fight.melted - MD.data.meltConfig.drain.cleanse); // stripping her buffs slows the drain
      if ((act.tags || []).indexOf('erase') >= 0) {
        if (en.charging && !unstop) { clog('The fog erases ' + en.charging.name + ' from its mind.', 'good'); en.charging = null; en.timer = 0; }
        en.enraged = false; en.atkStacks = 0; en.statuses = en.statuses.filter(x => x.id !== 'regen');
        clog(en.name + ' forgets what it was doing.', 'good');
      }
      const im = en.def.traits.magicImmunity;
      if (info.tier && im && info.tier + s.tierBonus <= im.maxTier) { if (act.kind !== 'damage') clog(en.name + ' nullifies ' + name + '.', 'miss'); return; }
      const durScale = 1 + 0.5 * (info.power - 1);
      for (const sx of act.statuses || []) {
        let dur = sx.dur * durScale;
        if (unstop && (sx.id === 'stun' || sx.id === 'slow' || sx.id === 'timeStop')) { clog(en.name + ' does not even notice ' + MD.data.statuses[sx.id].name.toLowerCase() + '.', 'miss'); continue; }
        if (sx.id === 'timeStop') {
          clog('⏱ ' + name + ': time stops for ' + dur.toFixed(1) + 's.', 'crit');
          if (en.charging) { clog(name + ' interrupted ' + en.charging.name + '!', 'good'); en.charging = null; en.timer = 0; MD.abilities.gainMastery(id, 3); if (st.abilities[id]) st.abilities[id].procs++; C.tempoRefund(); }
        }
        if (sx.id === 'stun') {
          dur *= 1 + s.stunDurPct;
          if (s.clockwork && en.charging) dur = Math.max(dur, 2); // Stopped Clock: an interrupt freezes them
          if (id === 'ultrasonic' && MD.evolution.synergy('echoHunter')) dur += 0.5;
          if (en.charging) {
            if (rt.fight.melted) { rt.fight.melted = Math.max(0, rt.fight.melted - MD.data.meltConfig.drain.cleanse); clog('You pull part of yourself back out of the Melt Virus. ' + MD.data.meltLines.take, 'good'); }
            clog(name + ' interrupted ' + en.charging.name + '!', 'good');
            en.charging = null; en.timer = 0; C.tempoRefund(); MD.ultrakill.onInterrupt();
            MD.abilities.gainMastery(id, 3);
            if (st.abilities[id]) st.abilities[id].procs++; // a borrowed draft Servant has no record
          }
        }
        if (sx.id === 'stun' || sx.id === 'slow' || sx.id === 'timeStop') st.stats.tempo++;
        const affEl = sx.id === 'poison' ? 'poison' : sx.id === 'burn' ? 'fire' : null;
        if (affEl && en.def.affinity[affEl] === 0) { clog(en.name + ' is immune to ' + MD.data.statuses[sx.id].name + '.', 'miss'); continue; }
        addStatus(en.statuses, sx.id, sx.id === 'poison' ? dur * (1 + s.poisonPct) : dur, (sx.power || 0) * info.power, s.atk); // Monarch's Toxin: longer poison
        if (sx.id === 'weaken' && en.enraged) clog(en.name + '\'s frenzy is suppressed.', 'good');
      }
      for (const sx of act.selfStatuses || []) {
        if (sx.id === 'exhausted' && (s.explosionMult > 0 || echo)) continue; // Overload: no exhaustion
        const dur = sx.id === 'exhausted' ? sx.dur * (MD.evolution.branch(id) && MD.evolution.branch(id).id === 'rapidChant' ? 0.5 : 1) : sx.dur * durScale;
        addStatus(rt.playerStatuses, sx.id, dur, 0, 0);
        if (sx.id === 'domain') MD.jujutsu.onPlayerDomain(en); // Jujutsu Kaisen: domain clash
      }
      if (act.heal) { const h = s.maxHp * act.heal * info.power; C.healPlayer(h); clog(name + ': you recover ' + MD.fmt(h) + ' HP.', 'good'); }
      if (!echo) { MD.sig.after(id, info, dealt); MD.sig.afterAny(id, info, dealt); }
      if (!echo && act.kind === 'damage' && s.spellEcho && en.hp > 0 && N.chance(s.spellEcho)) C.applyAbility(id, info, true);
    },
    /** Steal: a luck roll. Takes a stealable item (or ends the fight for `completes`), else Essence; Disarm branch disarms. */
    trySteal(en, s) {
      const st = MD.state, b = MD.evolution.branch('steal'), d = en.def;
      let chance = 0.35 + s.luck * 0.01 + s.stealPct + (b && b.id === 'pilfer' ? 0.2 : 0);
      if (en.boss) chance *= 0.5;
      if (!N.chance(Math.min(0.95, chance))) { clog('Steal: you grab… nothing useful.', 'miss'); return false; }
      st.abilities.steal.procs++;
      MD.bus.emit('combat:steal', { id: d.id });
      st.stats.tempo++;
      if (en.charging && !en.def.traits.unstoppable && (b && b.id === 'disarm' || N.chance(0.5))) { clog('Steal snatches the weapon mid-wind-up — ' + en.charging.name + ' is cancelled!', 'good'); en.charging = null; en.timer = 0; }
      if (b && b.id === 'disarm') addStatus(en.statuses, 'disarmed', 15, 0, 0);
      if (d.traits.stealItem && !en.stealDone) {
        en.stealDone = true;
        const eq = d.traits.stealItem.equip;
        if (d.traits.stealItem.completes) {
          clog('STEAL! You pull ' + MD.data.equipment[eq].name + ' right out of ' + en.name + '!', 'crit');
          if (!MD.equipment.owned(eq)) MD.equipment.gain(eq, 'steal');
          en.killingElement = 'steal'; en.lastSource = 'steal'; en.hp = 0;
          return true;
        }
        if (!MD.equipment.owned(eq) || N.chance(0.5)) { clog('STEAL! You took ' + MD.data.equipment[eq].name + '!', 'crit'); MD.equipment.gain(eq, 'steal'); return true; }
      }
      // A very rare blessing that only a successful Steal can take (0.01%; luck doubles it every 50 points like every drop)
      const sr = d.traits.stealRare, srRoll = sr && MD.equipment.luckRoll(sr.chance, s.luck);
      if (srRoll && srRoll.n > 0) {
        const nm = sr.ability ? MD.data.abilities[sr.ability].name : MD.data.equipment[sr.equip].name;
        clog('✨ STEAL!!! You are holding… ' + nm + '. ' + en.name + ' turns bright red and runs.', 'crit');
        if (sr.ability) { if (!MD.abilities.owned(sr.ability)) { MD.abilities.acquire(sr.ability, 'steal'); MD.log('Legendary steal — Divine Protection: ' + nm + '!', 'level'); } else MD.abilities.gainMastery(sr.ability, 100); }
        else { const had = MD.equipment.owned(sr.equip); MD.equipment.gain(sr.equip, 'steal'); if (!had) MD.log('Legendary steal: ' + nm + '!', 'level'); }
        if (srRoll.saved) MD.equipment.luckySaved(nm, MD.equipment.luckChance(sr.chance, s.luck));
      }
      if (en.stolen > 0) { MD.resources.add('essence', en.stolen, 'combat'); clog('You steal back ' + MD.fmt(en.stolen) + ' Essence.', 'good'); en.stolen = 0; }
      const amount = d.essence * rt.fight.zoneMult * 0.5 * (b && b.id === 'pilfer' ? 2 : 1) * (MD.sage.has('stealTheory') ? 1.5 : 1);
      MD.resources.add('essence', amount, 'combat');
      clog('Steal: +' + MD.fmt(amount) + ' Essence' + (b && b.id === 'disarm' ? ' — and its weapon (Disarmed).' : '.'), 'good');
      return true;
    },
    /** Death / Grasp Heart: execute ordinary enemies, chunk bosses. */
    deathSpell(id, en, s, info) {
      const grasp = id === 'graspHeart', im = en.def.traits.magicImmunity;
      if (im && info.tier + s.tierBonus <= im.maxTier) { clog(en.name + ' nullifies the spell.', 'miss'); return; }
      if (en.boss) {
        const dd = en.maxHp * (grasp ? 0.15 : 0.1) * info.power;
        C.dealEnemy(dd, 'arcane', id); clog((grasp ? '💔 Grasp Heart crushes ' : '☠ Death strikes ') + en.name + ' for ' + MD.fmt(dd) + '.', 'crit');
        if (grasp) addStatus(en.statuses, 'stun', 2, 0, 0);
        return;
      }
      const thr = grasp ? 0.5 : 0.4, chance = grasp ? 0.8 : 0.6;
      if (en.hp / en.maxHp > thr) { clog('The target is too healthy for instant death.', 'miss'); return; }
      if (!grasp && en.def.kind === 'undead') { clog('The undead cannot die twice.', 'miss'); return; }
      if (N.chance(chance)) { en.killingElement = 'arcane'; en.lastSource = id; en.hp = 0; clog((grasp ? '💔 Grasp Heart: ' : '☠ Death: ') + en.name + ' simply dies.', 'crit'); }
      else clog(en.name + ' resists instant death.', 'miss');
    },
    focus() {
      if (rt.phase !== 'fighting' || rt.focusCd > 0) return false;
      if (!MD.resources.spendMana(MD.sage.FOCUS_COST)) return false;
      rt.focusCd = MD.sage.FOCUS_CD;
      const g = MD.sage.analyze(rt.fight.enemy.id, MD.sage.FOCUS_AMOUNT);
      MD.state.abilities.greatSage.uses++;
      MD.between.onFocus(); // the analysis race against the Devourer
      clog(MD.evolution.uniqueName('greatSage') + ' focuses on ' + rt.fight.enemy.name + ' (+' + g.toFixed(1) + '% analysis).', 'sage');
      return true;
    },

    /** Does one hit of this ability carry enough to shatter the enemy's barrier (the same multiplier hitEnemy checks)? */
    breaksBarrier(id, en) {
      const tr = en.def.traits.barrier; if (!tr) return true;
      const info = MD.abilities.activeInfo(id); if (!info) return false;
      let mult = info.mult;
      if (id === 'explosion') mult *= 1 + MD.stats.get().explosionMult;
      mult *= MD.gintama.abilityMult(id);
      return mult >= tr.minMult;
    },
    /** Great Sage's auto-cast decision for one ability. */
    shouldAutoCast(id) {
      const st = MD.state, info = MD.abilities.activeInfo(id), act = Object.assign({}, info.active, { cost: info.cost }), en = rt.fight.enemy;
      if (en.def.atk === 0 && en.def.interval === 0) return false; // never waste mana on objects
      if (MD.sig.hold(id)) return false; // Explosion: wait for the charge
      const tags = act.tags || [], predict = MD.sage.has('prediction');
      // Barrier units (every realm): only a single hit of minMult × ATK breaks the barrier. Cast anything that hits that
      // hard, hold every weaker damage skill; buffs and other non-damage skills still follow the usual rules.
      const breaker = en.barrierUp && act.kind === 'damage' && info.mult > 0 ? C.breaksBarrier(id, en) : null;
      // keep mana for absorbing this target
      const reserve = st.predator.autoAbsorb && en.def.absorb && MD.predator.eligibility(en.id, null).reasons.filter(r => r.indexOf('finished') < 0).length === 0
        && st.player.mana - MD.alchemy.manaCost(id, act.cost) < MD.predator.manaCost(en.id);
      if (breaker === false) return false;
      if (breaker === true) return !reserve;
      { const u = MD.ultrakill.shouldAutoCast(id, en); if (u !== null) return u; } // ULTRAKILL: parry timing, Slam Storage, arms
      if (reserve) return false;
      if (tags.indexOf('interrupt') >= 0 || tags.indexOf('dodge') >= 0) {
        if (!predict) return true;
        if (!en.charging || !C.chargeVisible(en)) return false;
        if (tags.indexOf('dodge') >= 0) return en.charging.t < 1.2 && !has(rt.playerStatuses, 'evade');
        return true;
      }
      if (id === 'explosion') {
        // Only worth it against barriers (handled above), or big targets that will survive long enough to matter
        if (!en.barrierUp && (!(en.boss || rt.raid) || en.hp / en.maxHp < 0.4)) return false;
      }
      if (act.element && en.def.affinity[act.element] === 0 && MD.sage.tier(en.id) >= 2) return false;
      for (const sx of act.statuses || []) if (sx.id !== 'stun' && has(en.statuses, sx.id) && act.mult === 0) return false;
      if (predict && en.def.traits.reform && en.def.traits.reform.element === act.element) {
        const info = MD.abilities.activeInfo(id), s = MD.stats.get();
        const raw = s.atk * info.mult, est = raw * raw / (raw + en.armor) * (en.def.affinity[act.element] || 1) * 0.9;
        if (en.hp / en.maxHp > 0.5) return true;        // early: use for damage
        return en.hp <= est;                             // late: hold for the finishing blow
      }
      return true;
    },

    /* ---------- Simulation step ---------- */
    /* ---------- Offline calibration ----------
       The odds model only knows plain numbers; branches, synergies, auto-cast timing, X's Flattened and the like are not in
       it. While you farm a zone live, Great Sage compares real kills per second with the model and remembers the ratio
       per zone (state.combat.calib); offline time in that zone uses it. */
    CALIB_WINDOW: 90, CALIB_MIN: 0.3, CALIB_MAX: 3,
    calibKey(zi, realmId) { const r = realmId || MD.state.realm.current, z = MD.data.realms[r].zones[zi == null ? C.zi() : zi]; return r + ':' + (z ? z.id : '?'); },
    calibFarming() { return !rt.raid && !MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active() && !(rt.fight && rt.fight.enemy.boss); },
    calibTick(dt) {
      if (!C.calibFarming()) { rt.cal = null; return; }
      const key = C.calibKey();
      if (!rt.cal || rt.cal.key !== key) rt.cal = { key, t: 0, k: 0 };
      rt.cal.t += dt;
      if (rt.cal.t < C.CALIB_WINDOW) return;
      const est = C.zoneRates(C.zi()), model = Object.values(est.killRates).reduce((a, b) => a + b, 0);
      if (model > 0) {
        const ratio = Math.max(C.CALIB_MIN, Math.min(C.CALIB_MAX, (rt.cal.k / rt.cal.t) / model)), cb = MD.state.combat.calib = MD.state.combat.calib || {};
        cb[key] = cb[key] ? +(cb[key] * 0.6 + ratio * 0.4).toFixed(3) : +ratio.toFixed(3);
      }
      rt.cal = { key, t: 0, k: 0 };
    },
    calib(zi, realmId) { const cb = MD.state.combat.calib; return (cb && cb[C.calibKey(zi, realmId)]) || 1; },
    step(dt) {
      const s = MD.stats.get(), p = MD.state.player;
      C.calibTick(dt);
      for (const id in rt.cooldowns) rt.cooldowns[id] = Math.max(0, rt.cooldowns[id] - dt);
      for (const id in rt.modeCd) rt.modeCd[id] = Math.max(0, rt.modeCd[id] - dt);
      rt.focusCd = Math.max(0, rt.focusCd - dt);
      rt.potionCd = Math.max(0, rt.potionCd - dt);
      rt.bossRetry = Math.max(0, rt.bossRetry - dt);
      rt.advanceHold = Math.max(0, rt.advanceHold - dt);
      if (p.hp > s.maxHp) p.hp = s.maxHp;

      if (rt.phase === 'dungeon') {
        if (!MD.dungeons.active()) { rt.phase = 'resting'; rt.timer = 0.5; }
        return; // between dungeon rooms: waiting for your choice, no healing
      }
      if (rt.phase === 'resting') {
        if (!MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active()) C.healPlayer(s.maxHp * 0.12 * dt); // HP carries between dungeon rooms / tower floors
        rt.timer -= dt;
        if (rt.timer <= 0) C.nextEncounter();
        return;
      }
      if (rt.phase === 'recovering') {
        C.healPlayer(s.maxHp / RECOVER_TIME * dt);
        rt.timer -= dt;
        if (rt.timer <= 0) { p.hp = s.maxHp; rt.phase = 'resting'; rt.timer = 0.3; }
        return;
      }
      if (rt.phase !== 'fighting' || !rt.fight) { rt.phase = 'resting'; rt.timer = 0.5; return; }
      C.fightStep(dt, s, p);
    },

    fightStep(dt, s, p) {
      const f = rt.fight, en = f.enemy, tr = en.def.traits;
      f.elapsed += dt;

      // Player statuses
      for (let i = rt.playerStatuses.length - 1; i >= 0; i--) {
        const x = rt.playerStatuses[i];
        if (x.id === 'poison' || x.id === 'burn') {
          const res = s.resist[x.id === 'burn' ? 'fire' : 'poison'] || 0;
          p.hp -= x.power * x.srcAtk * dt * (1 - res);
        }
        x.t -= dt; if (x.t <= 0) rt.playerStatuses.splice(i, 1);
      }
      // Player regen + aura
      C.healPlayer(MD.sig.regen() * MD.ultrakill.regenMult() * (s.regen + s.regenPct * s.maxHp) * dt * (s.lowHpRegen ? 1 + s.lowHpRegen * Math.max(0, 1 - p.hp / s.maxHp) : 1)); // Perfect Cell: faster near death
      if (tr.aura) {
        const ae = tr.aura.element, ad = (f.adapt && f.adapt[ae]) || 0;
        p.hp -= en.atk * tr.aura.dps * dt * (1 - Math.min(0.9, (s.resist[ae] || 0) + ad));
        f.auraT = (f.auraT || 0) + dt; if (f.auraT >= 1) { f.auraT = 0; C.adapt(ae); }
      }

      // Enemy statuses
      for (let i = en.statuses.length - 1; i >= 0; i--) {
        const x = en.statuses[i];
        if (x.id === 'poison' || x.id === 'burn' || x.id === 'bleed') {
          const el = x.id === 'burn' ? 'fire' : x.id === 'bleed' ? 'physical' : 'poison', aff = en.def.affinity[el];
          const web = el === 'poison' && MD.evolution.synergy('toxicWeb') && has(en.statuses, 'slow') ? 1.5 : 1;
          C.dealEnemy(x.power * x.srcAtk * dt * (aff == null ? 1 : aff) * web * (el === 'poison' ? 1 + s.poisonPct : 1), el); // Monarch's Toxin
        }
        x.t -= dt; if (x.t <= 0) en.statuses.splice(i, 1);
      }
      if ((tr.regen || en.extraRegen) && en.hp > 0 && !en.cursedWound) en.hp = Math.min(en.maxHp, en.hp + en.maxHp * ((tr.regen || 0) + (en.extraRegen || 0)) * dt);
      if (en.timeLimit && f.elapsed >= en.timeLimit && en.hp > 0) { clog('⏳ Time is up on this floor.', 'danger'); p.hp = 0; C.defeat('the time limit'); return; }
      // Player dots from swallowing
      const sw = rt.playerStatuses.find(x => x.id === 'swallowed');
      if (sw) p.hp -= sw.power * sw.srcAtk * dt;
      // Death Sentence on the enemy
      const doom = en.statuses.find(x => x.id === 'doom');
      if (doom && doom.t <= dt) { const dd = en.maxHp * (en.boss ? 0.08 : doom.power); C.dealEnemy(dd, 'arcane', 'deathSentence'); clog('☠ The Death Sentence lands: ' + MD.fmt(dd) + ' damage.', 'crit'); }
      // Coronatite overheat: sitting on full mana burns
      if (s.overheat) {
        f.heat = p.mana >= s.maxMana - 0.5 ? (f.heat || 0) + dt : 0;
        if (f.heat > 5) { p.hp -= s.maxHp * 0.03 * dt; if (!f.heatWarned) { f.heatWarned = true; clog('Coronatite is overheating — spend your mana!', 'danger'); } }
      }
      // Raid: the Orc Lord's corpses
      if (rt.raid) MD.raids.tickCorpses(dt, en);
      if (tr.devour && rt.raid) {
        f.devourT = (f.devourT || 0) + dt;
        if (f.devourT >= tr.devour.every) {
          f.devourT = 0;
          if (rt.raid.corpses > 0) { rt.raid.corpses--; en.hp = Math.min(en.maxHp, en.hp + en.maxHp * tr.devour.heal); en.atkStacks += tr.devour.atkStack; clog(en.name + ' devours a fallen soldier! (+' + MD.fmtPct(tr.devour.heal) + ' HP, ATK ×' + (1 + en.atkStacks).toFixed(1) + ')', 'danger'); }
          else clog(en.name + ' reaches for a corpse — there are none left. He is starving.', 'good');
        }
      }
      // Deadlines (curses, timers) and fleeing enemies
      if (tr.deadline) {
        const limit = tr.deadline.sec * (tr.deadline.curse ? 1 + s.curseTime : 1);
        if (f.elapsed >= limit && en.hp > 0) { clog('⏳ ' + tr.deadline.text, 'danger'); p.hp = 0; C.defeat(tr.deadline.text); return; }
      }
      if (tr.flee && f.elapsed >= tr.flee.after && en.hp > 0) { C.escape(); return; }
      if (MD.loot.fleeCheck(f)) { MD.sage.analyze(en.id, en.def.analysisRate * 0.5); rt.fight = null; rt.phase = 'resting'; rt.timer = REST_TIME; return; } // a Named Monster runs
      if (tr.fearAura && en.hp > 0) {
        f.fearT = (f.fearT || 0) + dt;
        if (f.fearT >= tr.fearAura.every) {
          f.fearT = 0;
          if (s.mindProtection >= 1) { if (!f.fearNoted) { f.fearNoted = true; clog('Your mind holds firm against the fear aura.', 'good'); } }
          else if (!C.shrug('the fear')) { addStatus(rt.playerStatuses, 'fear', tr.fearAura.dur * (1 - s.statusTakenPct), 0, 0); clog('Fear grips you — you cannot move!', 'hurt'); }
        }
      }

      // Meltlilith (Level 999): Melt Virus drains you every few seconds
      if (tr.meltVirus && en.hp > 0) {
        const M = MD.data.meltConfig.drain; f.meltT = (f.meltT || 0) + dt;
        if (f.meltT >= M.every) { f.meltT = 0; if ((f.melted || 0) < M.max) { f.melted = (f.melted || 0) + 1; if (f.melted % 3 === 1) { const L = MD.data.meltLines.drain; clog('💧 Melt Virus: you are ' + Math.round(M.per * f.melted * 100) + '% less of yourself. ' + L[Math.floor(f.melted / 3) % L.length], 'hurt'); } } }
      }
      // Potion
      if (p.hp < s.maxHp * 0.3 && rt.potionCd <= 0 && MD.sage.has('potion') && MD.resources.spendItem('fullPotion', 1)) {
        C.healPlayer(s.maxHp * 0.6 * (MD.fate.quirk('numb') ? MD.data.meltConfig.potionMult : 1)); rt.potionCd = POTION_CD; // Meltlilith: you barely feel it
        clog('You drink a Full Potion.', 'good'); MD.achievements.captain.onPotion(f);
      }

      // Raphael: automatic Focus Analysis
      if (MD.evolution.raphael() && rt.focusCd <= 0 && MD.sage.analysis(en.id) < 100 && p.mana > s.maxMana * 0.6) C.focus();

      // Auto-cast
      if (MD.sage.has('autocast')) {
        for (const id of MD.state.loadout.concat([MD.state.stand, MD.state.hero, MD.state.arm])) {
          if (id && MD.state.autoCast[id] && C.canCast(id) && C.shouldAutoCast(id)) C.cast(id, false);
          if (en.hp <= 0) break;
        }
      }
      // Servant: Noble Phantasm when the gauge is full
      if (en.hp > 0) MD.fate.auto();

      // Named allies' assist skills (Tempest)
      if (en.hp > 0) MD.tempest.combatTick(dt, en);
      if (en.hp > 0) MD.shield.combatTick(dt, en); // Shield Hero: Raphtalia and Filo
      if (en.hp > 0) MD.fool.combatTick(dt); // Akashic Records: the Fool's World
      if (en.hp > 0) MD.pups.combatTick(dt, en);
      if (en.hp > 0) MD.sig.tick(dt); // signature effects: Amaterasu, the clock, Sheer Heart Attack
      if (en.hp > 0) MD.shadows.combatTick(dt, en); // Solo Leveling: the Shadow Army
      if (en.hp > 0) MD.between.combatTick(dt, en);
      if (en.hp > 0) MD.ultrakill.combatTick(dt, en); // ULTRAKILL: swords, orbs, Last Stand, V2's retreat // The Space Between: copied skills, the void's hunger, Veldora's roar

      // Player basic attack
      if (!disabled() && en.hp > 0) {
        rt.pTimer += dt;
        if (!C.autoAttack()) rt.pTimer = Math.min(rt.pTimer, s.interval); // auto-attack off: the swing waits for you (C.attack)
        else if (rt.pTimer >= s.interval) { rt.pTimer -= s.interval; if (C.hitEnemy(1, 'physical', { basic: true, canMiss: true }) > 0) MD.fate.onBasic(); }
      }

      // Enemy action
      if (en.def.interval > 0 && en.hp > 0 && !has(en.statuses, 'stun') && !has(en.statuses, 'timeStop') && !has(en.statuses, 'calmed') && !has(en.statuses, 'frozen') && !has(en.statuses, 'twoDim')) {
        let speed = (has(en.statuses, 'slow') ? 1 / 1.6 : 1) * (en.speedMult || 1);
        if (en.enraged && !has(en.statuses, 'weaken')) speed *= tr.enrage.speedMult;
        if (en.charging) {
          en.charging.t -= dt * speed;
          if (en.charging.t <= 0) { const c = en.charging; en.charging = null; MD.between.landed(c); f.erasing = !!c.erase; f.timeStopping = c.timeStop || 0; C.enemyAttack(c.mult, c.name, c.instantDeath); f.erasing = false; f.timeStopping = 0; }
        } else {
          en.timer += dt * speed;
          if (en.timer >= en.def.interval) {
            en.timer -= en.def.interval; en.attacks++;
            if (tr.charge && en.attacks % tr.charge.every === 0 && C.offerCracker(en)) { /* calmed instead */ }
            else if (tr.charge && en.attacks % tr.charge.every === 0 && MD.fool.canCharge(en) && !MD.sig.charge()) {
              const wind = tr.charge.windup * (1 + s.windupPct) * MD.ultrakill.windupMult(); // ULTRAKILL MUST DIE: shorter wind-ups
              en.charging = { name: tr.charge.name, t: wind, total: wind, mult: tr.charge.mult, instantDeath: !!tr.charge.instantDeath, erase: !!tr.charge.erase, timeStop: tr.charge.timeStop || 0 };
              if (C.chargeVisible(en)) clog('⚠ ' + en.name + ' is charging ' + tr.charge.name + '!', 'danger');
              MD.bus.emit('combat:telegraph', { name: tr.charge.name });
            } else if (MD.realms.has('deerLogic') && N.chance(C.DEER_LOGIC)) clog(en.name + ' gets distracted by something more interesting.', 'miss');
            else C.enemyAttack(1);
          }
        }
      }
      if (tr.domain) MD.jujutsu.step(dt, en); // Jujutsu Kaisen: Domain Expansion
      // Drop of Diablos (The Eminence in Shadow): heal once when losing — unless stunned, then the vial breaks
      if (tr.diablosDrop && !en.dropped && en.hp > 0 && en.hp / en.maxHp < tr.diablosDrop.below) {
        en.dropped = true;
        if (has(en.statuses, 'stun') || has(en.statuses, 'timeStop') || has(en.statuses, 'calmed')) clog(en.name + ' reaches for a Drop of Diablos — the vial shatters!', 'good');
        else { en.hp = Math.min(en.maxHp, en.hp + en.maxHp * tr.diablosDrop.heal); clog(en.name + ' drinks a Drop of Diablos and recovers!', 'danger'); }
      }
      // Enrage
      if (tr.enrage && !en.enraged && en.hp > 0 && en.hp / en.maxHp < tr.enrage.below) {
        en.enraged = true;
        clog(en.name + ' is enraged!' + (has(en.statuses, 'weaken') ? ' (suppressed while weakened)' : ''), 'danger');
      }

      // Gluttony: devour an enemy you could absorb once it is nearly dead
      const dv = MD.evolution.azathoth() ? (en.boss ? 0.12 : 0.25) : MD.evolution.beelzebuth() ? (en.boss ? 0.1 : 0.2) : (en.boss ? 0.05 : 0.1);
      if (MD.evolution.gluttony() && en.hp > 0 && en.hp / en.maxHp < dv + s.devourBonus && C.devourable(en)) {
        clog('Gluttony devours ' + en.name + ' whole!', 'absorb');
        en.killingElement = 'devour'; en.lastSource = 'predator'; en.hp = 0;
      }

      // Noko Shikanoko: nothing hurts her unless she is Calmed by a Deer Cracker (catches every way HP can drop)
      if (tr.crackerOnly) { if (has(en.statuses, 'calmed')) en.safeHp = en.hp; else if (en.safeHp != null && en.hp < en.safeHp) { en.hp = en.safeHp; C.crackerShield(en); } else en.safeHp = en.hp; }
      // Resolution — enemy death checked first
      if (en.hp <= 0 && tr.undying && !en.undyingUsed && en.killingElement !== 'steal') { en.undyingUsed = true; en.hp = 1; clog(en.name + ' refuses to die! (Undying)', 'danger'); }
      if (p.hp <= 0 && MD.admin.god()) p.hp = s.maxHp; // admin god mode
      if (p.hp <= 0 && en.hp > 0 && MD.rareFinds.immortal() && !f.immortalUsed) { f.immortalUsed = true; p.hp = 1; clog('♾ Shenron\'s wish holds: you cannot die. Not this time.', 'good'); }
      if (p.hp <= 0 && en.hp > 0) MD.simrun.lethal(p, s); // Simulated Run: Nanook's Pyre, Yaoshi's Gift
      if (p.hp <= 0 && en.hp > 0 && s.undying && !f.undyingUsed) { f.undyingUsed = true; p.hp = 1; clog('Undying: you endure the killing blow at 1 HP!', 'good'); }
      if (p.hp <= 0 && en.hp > 0) MD.sig.lethal(); // Gold Experience Requiem, God Hand
      if (p.hp <= 0 && en.hp > 0 && C.reviveReady()) { rt.reviveAt = MD.state.meta.playtime; p.hp = s.maxHp * Math.min(1, s.revive); clog('💫 The Resurrection Bracelet glows — you get back up!', 'good'); MD.bus.emit('player:revived'); }
      if (p.hp <= 0 && en.hp > 0 && MD.starrail.cocoon()) { p.hp = s.maxHp * MD.data.starrailConfig.castorice.hp; clog('🦋 A Mooncocoon closes around you — Castorice will not let you die yet. You get back up at full HP.', 'good'); }
      if (en.hp <= 0 && tr.possession && (en.possessions || 0) < tr.possession.times) {
        if (MD.sage.analysis(en.id) >= 100) { if (!en.trueBody) { en.trueBody = true; clog('Great Sage: "That is the true body." There is nowhere left to possess.', 'sage'); } }
        else { en.possessions = (en.possessions || 0) + 1; en.hp = en.maxHp * tr.possession.hpPct; en.charging = null; clog(en.name + ' laughs — and possesses another body! (' + en.possessions + '/' + tr.possession.times + ') Full analysis would reveal the true one.', 'danger'); return; }
      }
      if (en.hp <= 0) {
        if (tr.reform && en.killingElement !== tr.reform.element && !(en.killingElement === 'devour' && MD.evolution.azathoth()) && en.reforms < tr.reform.times) {
          en.reforms++; en.hp = en.maxHp * tr.reform.hpPct;
          clog(en.name + ' reforms from the flames! (' + en.reforms + '/' + tr.reform.times + ') Finish it with ' + MD.data.elements[tr.reform.element].name + '.', 'danger');
          return;
        }
        C.victory();
      } else if (p.hp <= 0) {
        if (MD.rareFinds.ainzSave()) { p.hp = 1; en.hp = 0; en.killingElement = 'plan'; C.victory(); } // Ainz's Script
        else if (!MD.sig.defeat()) C.defeat(); // Return by Death
      }
    },

    victory() {
      const st = MD.state, en = rt.fight.enemy, d = en.def, mult = rt.fight.zoneMult, s = MD.stats.get();
      const zi = C.zi(), z = C.zone(), prog = C.progress();
      MD.achievements.captain.onVictory(st.player.hp, s.maxHp); // Savvy? (before any on-kill heal)
      if (rt.cal && !en.boss) rt.cal.k++;
      MD.sig.kill();
      if (MD.realms.has('blood') && !MD.tower.active()) C.healPlayer(s.maxHp * 0.1); // Chainsaw Man: Blood
      if (s.killHealPct) C.healPlayer(s.maxHp * s.killHealPct); // Blood Devil's Hunger
      MD.ultrakill.rewardStart(en); // ULTRAKILL: the style meter multiplies Essence and XP
      const ess = MD.resources.add('essence', d.essence * mult * C.threatReward(mult) * (1 + s.essencePct) * en.rewardMult, 'combat');
      MD.resources.addXp(d.xp * mult * C.threatReward(mult) * (1 + s.xpPct) * en.rewardMult * (MD.shadows.active() ? 1 + MD.data.shadowConfig.xpBonus : 1)); // Solo Leveling: the System
      if (en.stolen > 0) { MD.resources.add('essence', en.stolen, 'combat'); clog('You recover ' + MD.fmt(en.stolen) + ' stolen Essence.', 'good'); }
      MD.equipment.rollDrops(d, { mult: MD.loot.dropMult(en) });
      MD.loot.onVictory(en); // Named Monsters, chests, Zone Trophies
      MD.tempest.onKill(); MD.pups.onKill(); MD.shadows.onVictory(en); MD.senshi.onVictory(en); MD.saiki.onVictory(en, rt.fight.elapsed); MD.ultrakill.onVictory(en, rt.fight.elapsed); MD.quartet.onVictory(); MD.gintama.onVictory(); MD.diaries.onVictory(); MD.codes.onVictory(en);
      st.stats.kills++; st.stats.killsBy[d.id] = (st.stats.killsBy[d.id] || 0) + 1; MD.statistics.onKill(en);
      if (en.lastSource && st.abilities[en.lastSource] && MD.data.abilities[en.lastSource].active) st.abilities[en.lastSource].kills++;
      MD.sage.analyze(d.id, d.analysisRate);
      for (const id in st.abilities) if (MD.abilities.passiveTrains(id)) MD.abilities.gainMastery(id, 1); // only passives that are working (heroes: only the one in the slot)
      clog('Defeated ' + d.name + '. +' + MD.fmt(ess, 1) + ' Essence.', 'victory');

      if (rt.raid) {
        MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss, raid: true });
        if (!MD.raids.onVictory()) { rt.fight = null; rt.phase = 'resting'; rt.timer = REST_TIME * 2; }
        return;
      }
      if (MD.tower.active()) {
        C.absorbAfterKill(d, mult, en);
        MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss, tower: true });
        MD.tower.onVictory();
        return;
      }
      if (MD.simrun.active()) {
        MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss, simrun: true });
        MD.simrun.onVictory();
        return;
      }
      if (MD.grailWar.active()) {
        MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss, grailWar: true });
        MD.grailWar.onVictory();
        return;
      }
      if (MD.dungeons.active()) {
        C.absorbAfterKill(d, mult, en);
        MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss, dungeon: true });
        MD.dungeons.onVictory(en);
        return;
      }
      if (d.boss) {
        if (!prog.bossesDefeated[z.id]) {
          prog.bossesDefeated[z.id] = true;
          MD.stats.invalidate();
          MD.log('Boss defeated: ' + d.name + '!', 'level');
          C.unlockNext(zi);
        }
        if (d.grantOnDefeat && !MD.abilities.owned(d.grantOnDefeat)) MD.abilities.acquire(d.grantOnDefeat, 'left behind by ' + d.name);
      } else {
        const before = C.kills(zi), after = C.addKills(zi, 1);
        if (before < z.killsToClear && after >= z.killsToClear) {
          if (z.boss) MD.log(z.name + ' explored. The boss ' + MD.data.enemies[z.boss].name + ' can now be challenged.', 'level');
          else { MD.log(z.name + ' cleared!', 'level'); if (!z.secret) C.unlockNext(zi); else MD.stats.invalidate(); }
        }
      }

      C.absorbAfterKill(d, mult, en);

      rt.consecutiveDefeats = 0;
      MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss });

      // Auto-advance
      // Only advances toward the frontier (next zone not yet cleared), so farming an older zone is left alone.
      const nxt = C.nextMain(zi);
      if (C.automation() && st.combat.autoAdvance && rt.advanceHold <= 0 && !z.secret && C.zoneCleared(zi) && nxt >= 0 && C.zoneOpen(nxt) && !C.zoneCleared(nxt)) {
        C.selectZone(nxt);
        MD.log('Combat Routine: advancing to ' + C.zone().name + '.', 'sage');
        return;
      }
      rt.fight = null; rt.phase = 'resting'; rt.timer = REST_TIME;
    },
    absorbAfterKill(d, mult, en) {
      const r = MD.predator.tryAbsorb(d.id, mult, { killingElement: en.killingElement });
      // The last unabsorbed body stays for the manual Absorb button (Combat tab, key B) until the next kill
      rt.corpse = !r.done && d.absorb && (r.reason === 'off' || r.reason.indexOf('Not enough mana') === 0) ? { id: d.id, name: d.name, mult, killingElement: en.killingElement } : null;
      if (!r.done && r.reason !== 'off') {
        if (rt.lastAbsorbMsg[d.id] !== r.reason) { MD.log('Predator could not absorb ' + d.name + ': ' + r.reason, 'warn'); rt.lastAbsorbMsg[d.id] = r.reason; }
        clog('Absorption failed: ' + r.reason, 'miss');
      } else if (r.done) { rt.lastAbsorbMsg[d.id] = null; clog('Predator absorbed ' + d.name + '.', 'absorb'); }
    },
    /** Manual absorb: Predator eats the last defeated enemy it did not absorb (auto-absorb off, or mana ran short). */
    canAbsorbCorpse() {
      const c = rt.corpse; if (!c) return false;
      return MD.predator.eligibility(c.id, { killingElement: c.killingElement }).ok && MD.state.player.mana >= MD.predator.manaCost(c.id);
    },
    absorbCorpse() {
      const c = rt.corpse; if (!c) return false;
      const r = MD.predator.tryAbsorb(c.id, c.mult, { killingElement: c.killingElement }, true);
      if (!r.done) { clog('Absorption failed: ' + r.reason, 'miss'); return false; }
      rt.corpse = null; rt.lastAbsorbMsg[c.id] = null;
      clog('Predator absorbed ' + c.name + '.', 'absorb');
      return true;
    },
    unlockNext(zi, realmId) {
      const r = realmId || MD.state.realm.current, prog = C.progress(r), zones = MD.data.realms[r].zones, nxt = C.nextMain(zi, r);
      if (nxt >= 0 && C.maxZone(r) < nxt) {
        prog.frontier = zones[nxt].id;
        MD.stats.invalidate();
        MD.log('New zone unlocked: ' + zones[nxt].name + '.', 'level');
        MD.bus.emit('zone:unlocked', { zone: nxt });
      } else if (nxt < 0) {
        MD.log(C.realm().name + ' conquered!', 'level');
      }
    },

    /** Encounter Learning: each defeat grants Insight against that enemy (capped). */
    gainInsight(en) {
      if (!C.learning()) return;
      const cap = MD.stats.get().insightCap, cur = MD.state.insight[en.id] || 0;
      if (cur >= cap) return;
      const nx = Math.min(cap, cur + MD.rareFinds.insightGain()); // Subaru's Tracksuit: double
      MD.state.insight[en.id] = nx;
      MD.log('Insight gained against ' + en.name + ' (' + nx + '/' + cap + '): you will hit harder and take less from it.', 'sage');
      MD.bus.emit('insight:gained', { id: en.id });
    },
    /** A fleeing enemy got away: no rewards, but Great Sage still learned something. */
    escape() {
      const en = rt.fight.enemy;
      MD.sage.analyze(en.id, en.def.analysisRate * 0.5);
      clog(en.name + ' got away!', 'miss');
      rt.fight = null; rt.phase = 'resting'; rt.timer = REST_TIME;
    },
    /* ---------- My Deer Friend Nokotan ---------- */
    DEER_LOGIC: 0.1, CRACKER_RESERVE: 25,
    /** An enemy with `cracker` is about to start a charged attack: offer a Deer Cracker if you carry one (zone enemies only
       while you keep more than CRACKER_RESERVE for raids and bosses). Returns true if it was calmed instead. */
    offerCracker(en) {
      const ck = en.def.traits.cracker; if (!ck) return false;
      const n = MD.resources.itemCount('deerCracker'), important = en.boss || !!rt.raid;
      if (n < 1 || (!important && n <= C.CRACKER_RESERVE)) return false;
      MD.resources.spendItem('deerCracker', 1);
      addStatus(en.statuses, 'calmed', ck.dur, 0, 0);
      clog('🍘 You offer a Deer Cracker. ' + en.name + ' eats it happily and calms down (' + ck.dur + 's, ×3 damage taken). ' + (n - 1) + ' left.', 'good');
      MD.state.flags.cracker = true; MD.bus.emit('combat:cracker', { id: en.id });
      return true;
    },
    /** Noko Shikanoko (`crackerOnly`): invincible unless Calmed. True when the damage is refused (logs now and then). */
    crackerShield(en) {
      if (!en || !en.def.traits.crackerOnly || has(en.statuses, 'calmed')) return false;
      const now = rt.fight ? rt.fight.elapsed : 0;
      if (!(en.shieldLogAt > now - 4)) { en.shieldLogAt = now; clog('🦌 ' + en.name + ' does not even notice. Nothing hurts her — unless she is busy with a Deer Cracker.', 'miss'); }
      return true;
    },
    /** Serious Punch on a Calmed Nokotan: the punch shatters her Deer Cracker. She takes nothing, and she is MAD. */
    crackerBreak(id) {
      const en = rt.fight && rt.fight.enemy;
      if (id !== 'seriousPunch' || !en || !en.def.traits.crackerOnly || !has(en.statuses, 'calmed')) return false;
      en.statuses = en.statuses.filter(x => x.id !== 'calmed'); en.charging = null;
      clog('👊 SERIOUS PUNCH — and it smashes the Deer Cracker right out of ' + en.name + '\'s hands.', 'crit');
      clog('🦌 ' + en.name + ' stares at the crumbs. She is MAD. You do not survive the next second. (She does not have a scratch.)', 'danger');
      MD.state.flags.crackerBroken = true;
      MD.state.player.hp = 0; C.defeat('Noko Shikanoko (you broke her Deer Cracker)');
      return true;
    },
    /** X's Flattened: stacks on the enemy (status power = stacks). */
    flatStacks(en) { const x = en && en.statuses.find(y => y.id === 'flattened'); return x ? x.power : 0; },
    /** Stacks needed to become two-dimensional: 10 at 0 Trust, 1 at full Trust. */
    flatNeed() { const n = MD.data.flattenConfig.need; return Math.max(1, Math.round(n[0] + (n[1] - n[0]) * MD.heroX.frac())); },
    flatten(en) {
      if (en.def.traits.crackerOnly) { clog('▱ ' + en.name + ' shrugs off being Flattened.', 'warn'); return; }
      const F = MD.data.flattenConfig, gain = F.base + Math.floor(MD.heroX.effective() / F.perTrust);
      let x = en.statuses.find(y => y.id === 'flattened');
      if (!x) { x = { id: 'flattened', t: F.dur, max: F.dur, power: 0, srcAtk: 0 }; en.statuses.push(x); }
      x.power = Math.min(F.max, x.power + gain); x.t = F.dur;
      const k = MD.heroX.frac(), lerp = a => a[0] + (a[1] - a[0]) * k, need = C.flatNeed();
      clog('▱ ' + en.name + ' is Flattened (' + x.power + '/' + need + ').', 'good');
      if (x.power < need) return;
      // Two-dimensional: a drawing cannot act (not CC: unstoppable enemies too)
      if (en.charging && !en.def.traits.unstoppable) { en.charging = null; en.timer = 0; }
      en.statuses = en.statuses.filter(y => y.id !== 'twoDim'); const pd = lerp(F.paper);
      en.statuses.push({ id: 'twoDim', t: pd, max: pd, power: 0, srcAtk: 0 });
      if (!en.boss && en.hp < en.maxHp * lerp(F.eraseBelow)) { clog('✦ ' + en.name + ' is folded into two dimensions — and is gone.', 'crit'); C.dealEnemy(en.hp, 'arcane', 'fingertipDimension'); }
      else { const d = en.maxHp * lerp(F.bossBurst); clog('✦ ' + en.name + ' becomes two-dimensional: ' + MD.fmt(d) + ' damage!', 'crit'); C.dealEnemy(d, 'arcane', 'fingertipDimension'); }
      x.power = Math.min(x.power, F.after);
      MD.state.flags.flattened = true;
      MD.bus.emit('combat:flattened', { enemy: en.id });
    },
    /** Resurrection Bracelet: revive once every REVIVE_CD seconds of play. */
    REVIVE_CD: 180,
    reviveReady() { const s = MD.stats.get(); return s.revive > 0 && (rt.reviveAt == null || MD.state.meta.playtime - rt.reviveAt >= C.REVIVE_CD || MD.state.meta.playtime < rt.reviveAt); },
    /** Dragon Ball's Zenkai: is this fight in the realm (zones or its raids)? */
    /** Siegfried's Balmung: is this enemy a dragon? */
    isDragon(def) { return !!(def && def.traits && def.traits.dragon); }, // traits.dragon (set for the dragons in data/draft.js)
    /** Jack the Ripper: night on your clock (20:00–6:00). */
    isNight(now) { const h = new Date(now || Date.now()).getHours(); return h >= 20 || h < 6; },
    zenkaiHere() { return MD.realms.has('zenkai') || !!(rt.raid && MD.data.raids[rt.raid.id].realm === 'dragonball'); },
    defeat(reason) {
      const st = MD.state, en = rt.fight.enemy;
      st.stats.deaths++; MD.statistics.onDefeat(en); MD.codes.onDefeat(); MD.styles.report(false, en); // BEING-X, IRONMAN, the Analysis Report
      if (C.zenkaiHere() && !MD.tower.active() && st.zenkai.stacks < MD.data.zenkaiConfig.max) { st.zenkai.stacks++; st.zenkai.best = Math.max(st.zenkai.best, st.zenkai.stacks); MD.stats.invalidate(); clog('💪 Zenkai! You come back stronger (' + st.zenkai.stacks + '/' + MD.data.zenkaiConfig.max + ').', 'good'); }
      C.gainInsight(en); MD.rareFinds.onDefeat();
      if (rt.raid) {
        MD.sage.analyze(en.id, en.def.analysisRate * MD.stats.get().defeatAnalysis * (C.learning() ? 3 : 1));
        MD.raids.fail(reason);
        clog('The raid is lost. Reforming…', 'danger');
        rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
        MD.bus.emit('combat:defeat', { id: en.id, raid: true });
        return;
      }
      MD.sage.analyze(en.id, en.def.analysisRate * 0.5 * MD.stats.get().defeatAnalysis * (C.learning() ? 3 : 1));
      if (MD.simrun.active()) {
        MD.simrun.fail(en.name);
        clog('The simulation ends. Reforming…', 'danger');
        rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
        MD.bus.emit('combat:defeat', { id: en.id, simrun: true });
        return;
      }
      if (MD.grailWar.active()) {
        MD.grailWar.fail(en.name);
        clog('You fall in the Holy Grail War. Reforming…', 'danger');
        rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
        MD.bus.emit('combat:defeat', { id: en.id, grailWar: true });
        return;
      }
      if (MD.tower.active()) {
        MD.tower.fail(en.name);
        clog('You fall in the Tower. Reforming…', 'danger');
        rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
        MD.bus.emit('combat:defeat', { id: en.id, tower: true });
        return;
      }
      if (MD.dungeons.active()) {
        MD.dungeons.fail('defeated by ' + en.name);
        clog('You fall in the dungeon. Reforming…', 'danger');
        rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
        MD.bus.emit('combat:defeat', { id: en.id, dungeon: true });
        return;
      }
      MD.log('Defeated by ' + en.name + '. Great Sage recorded what it learned.', 'warn');
      clog('You were defeated by ' + en.name + '. Reforming…', 'danger');
      if (en.boss) rt.bossRetry = BOSS_RETRY;
      rt.consecutiveDefeats++;
      if (C.automation() && st.combat.autoAdvance && rt.consecutiveDefeats >= 3 && C.zi() > 0 && !C.zone().secret) {
        let z = C.zi() - 1; while (z > 0 && C.zone(z).secret) z--;
        C.selectZone(z);
        rt.advanceHold = ADVANCE_HOLD;
        MD.log('Combat Routine: three defeats in a row. Retreating to ' + C.zone().name + ' to grow stronger (auto-advance paused ' + ADVANCE_HOLD / 60 + ' min).', 'sage');
      }
      rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
      st.player.hp = Math.max(0, st.player.hp);
      MD.bus.emit('combat:defeat', { id: en.id });
    },

    /* ---------- Estimation (Great Sage odds, offline progress) ---------- */
    /** Great Sage's odds model. power < 1 models a duplicate (damage and HP scaled). abilities=false ignores the loadout. */
    estimate(d, mult, power, opts) {
      if (d.traits && d.traits.devourer) return MD.between.estimate(d); // an exact copy of you: its own model
      const s = MD.stats.get(); power = power || 1; opts = opts || {};
      const ga = !MD.combat.rt.raid && !d.raid ? MD.gintama.def() : null; // Gintama: the current arc changes zone enemies
      const hc = MD.codes.enemyMult() * MD.ultrakill.enemyMult(), hp = d.hp * mult * hc * C.threatHp(mult, d) * (ga && ga.enemyHp || 1), atk = d.atk * mult * hc * C.threatAtk(mult, d) * (1 - s.enemyAtkReduce) * (ga && ga.enemyAtk || 1) * (!MD.combat.rt.raid && !d.raid ? MD.diaries.enemyAtk() : 1), armor = d.def * mult, tr = d.traits; // HARDCORE-SLIME
      if (MD.codes.sealed()) { opts = Object.assign({}, opts, { abilities: false }); } // ONE-PUNCH: no skills
      const pRaw = s.atk * power;
      const affOf = el => { const e = s.mimic ? C.mimicElement(d.affinity, el) : el; return d.affinity[e] == null ? 1 : d.affinity[e]; }; // Perfect Mimic
      const affPhys = s.archmage ? 0 : affOf('physical'); // Glass Archmage: basic attacks deal nothing
      const hitChance = 1 - Math.max(0, (tr.evasion || 0) - s.accuracy);
      const dmgMult = (1 + s.dmgPct + ((d.boss || opts.boss) ? s.bossDmgPct : 0)) * (MD.sage.analysis(d.id) >= 100 ? 1 + s.analysedBonus : 1);
      const bArmor = armor * (1 - (s.boneBreaker || 0)), brawl = (1 + 6 * (s.combo || 0)) * (s.heavyBlow ? 1 + 2 / s.heavyBlow : 1); // Brawler
      let pDps = pRaw * pRaw / (pRaw + bArmor) * brawl * affPhys * (1 + s.crit * (s.critMult - 1)) * hitChance * s.basicMult * dmgMult / s.interval * (tr.counter ? 1 - tr.counter.chance : 1) * (tr.trashBeast ? 0.5 : 1);
      const fs = MD.fool.share(), fist = MD.data.foolConfig.fist; if (fs) pDps *= 1 + fist * fs; // the Fool's World: fists hit harder while sealed
      if (MD.codes.sealed()) pDps *= 1 + (MD.data.challengeConfig.onePunch.mult * (pRaw + armor) / pRaw - 1) / MD.data.challengeConfig.onePunch.every; // every Nth basic: serious, ignores armour
      let counters = false;
      // Equipped damage abilities, assuming they are cast on cooldown at 70% uptime
      if (opts.abilities !== false) for (const id of MD.state.loadout.concat([MD.state.stand, MD.state.hero])) {
        if (!id) continue;
        const ad = MD.data.abilities[id], info = MD.abilities.activeInfo(id);
        if (!ad.active) continue;
        if ((info.active.tags || []).some(t => t === 'interrupt' || t === 'dodge') && !(tr.unstoppable && !(info.active.tags || []).includes('dodge'))) counters = true;
        if (ad.active.kind !== 'damage') continue;
        if (info.tier && tr.magicImmunity && info.tier + s.tierBonus <= tr.magicImmunity.maxTier) continue;
        const raw = pRaw * info.mult, aff = affOf(ad.active.element);
        pDps += 0.7 * raw * raw / (raw + armor * (1 - (info.active.pierce || 0))) * aff * dmgMult * (1 + 3 * (s.spellMomentum || 0)) * MD.gintama.abilityMult(id) / info.cooldown * (fs ? (MD.fool.isMagic(id) ? 1 - fs : 1 + fist * fs) : 1);
      }
      if (tr.fearAura && s.mindProtection < 1) pDps *= 1 - tr.fearAura.dur / tr.fearAura.every;
      const ins = C.insight(d.id);
      pDps *= 1 + 0.06 * ins;
      if (MD.shield.active()) pDps *= MD.data.shieldConfig.ownDmg; // Shield Hero: your own hits deal 10%
      { const ad = opts.solo ? 0 : MD.tempest.assistDps(d.affinity) + MD.pups.assistDps(d.affinity) + MD.shadows.assistDps(d.affinity) + MD.shield.assistDps(); if (ad > 0) pDps += ad * pRaw * pRaw / (pRaw + armor) * dmgMult * (1 + s.allyDmgPct); } // party assists (ad = Σ mult/cooldown)
      if (opts.abilities !== false && MD.fate.servant()) { const ad = MD.data.abilities[MD.fate.servant()], raw = pRaw * MD.abilities.activeInfo(ad.id).mult, aff = d.affinity[ad.active.element] == null ? 1 : d.affinity[ad.active.element]; pDps += MD.fate.npRate(s.interval) / Math.max(1e-9, MD.abilities.activeInfo(ad.id).mult) * raw * raw / (raw + armor * (1 - (ad.active.pierce || 0))) * aff * dmgMult; }
      if (tr.standUser && !MD.state.stand) pDps *= 0.5;
      const fa = tr.servantClass ? MD.fate.affinity(d) : null; if (fa) pDps *= fa.deal;
      const MC = MD.data.meltConfig, virus = MD.fate.quirk('meltVirus') ? MC.virus.per * MD.fate.virusCap() / 2 : 0, drained = tr.meltVirus ? MC.drain.per * MC.drain.max / 2 : 0; // Melt Virus: yours (average stacks) and hers
      pDps *= (1 + virus) * (1 - drained) * MD.starrail.estimateMult(d); // Weakness Break (rough)
      if (tr.charge && tr.charge.timeStop && MD.state.stand !== 'theWorld' && !counters) pDps *= 1 - tr.charge.timeStop / (d.interval * tr.charge.every + tr.charge.windup);
      const crackers = tr.cracker && tr.charge && MD.resources.itemCount('deerCracker') > ((d.boss || opts.boss || MD.combat.rt.raid) ? 0 : C.CRACKER_RESERVE);
      if (crackers) { counters = true; pDps *= tr.crackerOnly ? 3 * tr.cracker.dur / (d.interval * tr.charge.every + tr.cracker.dur) : 1 + 2 * tr.cracker.dur / (d.interval * tr.charge.every); }
      else if (tr.crackerOnly) pDps = 0; // Nokotan: no Deer Crackers, no damage
      if (MD.state.realm && MD.data.realms[MD.state.realm.current].modifiers && MD.realms.has('deerLogic')) pDps *= 1 + 2 * C.DEER_LOGIC;
      if (MD.realms.has('equivalentExchange') && !MD.tower.active()) pDps *= 1.15; // Equivalent Exchange: paid casts hit harder (rough)
      if (MD.realms.has('cursedEnergy') && !MD.tower.active()) pDps *= 1 + MD.data.jujutsuConfig.blackFlash.chance * (MD.data.jujutsuConfig.blackFlash.mult - 1); // Black Flash
      if (d.traits.manaReader && MD.realms.has('manaSuppression') && !MD.tower.active()) { pDps *= 1.08; } // Frieren: the first spell
      pDps -= hp * (tr.regen || 0);
      let eDps = 0;
      if (d.interval > 0) {
        const per = atk * atk / (atk + s.def) * (1 - (s.resist[d.element] || 0)) * (MD.data.realms[MD.state.realm.current].modifiers || []).reduce((m, x) => x.id === 'prepared' && MD.sage.analysis(d.id) < 50 ? m * 1.25 : m, 1);
        const ch = tr.charge && !crackers ? (tr.charge.every - 1 + tr.charge.mult * (1 - Math.min(0.6, s.chargeReduce))) / tr.charge.every : tr.charge ? (tr.charge.every - 1) / tr.charge.every * (1 - tr.cracker.dur / (d.interval * tr.charge.every + tr.cracker.dur)) : 1;
        eDps = per * ch / d.interval * (MD.realms.has('deerLogic') ? 1 - C.DEER_LOGIC : 1) * Math.max(0.2, 1 - 0.06 * ins) * ((tr.unseen || (tr.standUser && !MD.state.stand)) && s.spiritSight < 1 ? 1 : 1 - s.playerEvasion);
        if (tr.enrage) eDps *= 1 + (tr.enrage.atkMult * tr.enrage.speedMult - 1) * tr.enrage.below;
        if (tr.mirror) { const M = MD.data.betweenConfig.mirror; eDps *= 1 + M.est * (1 - Math.min(0.6, s.chargeReduce)) * d.interval / M.every; } // The Space Between: a mirror's copied skill
        if (fs && tr.caster && tr.charge) eDps *= 1 - fs * 0.5; // the Fool's World: casters' spells fizzle while sealed
        eDps *= 1 + s.dmgTakenPct; // Chronarch keystone trade-off
        if (tr.manaReader && MD.realms.has('manaSuppression') && !MD.tower.active()) eDps *= 0.95; // it underestimates you until your first spell
        if (tr.domain) { // Domain Expansion: share of the fight under the domain; your own domain cuts it short
          const ownDomain = MD.state.loadout.concat([MD.state.stand, MD.state.hero]).some(id => id && MD.data.abilities[id] && MD.data.abilities[id].active && (MD.abilities.activeInfo(id).active.tags || []).includes('domain'));
          const share = tr.domain.dur / (tr.domain.every + tr.domain.dur) * (ownDomain ? 0.4 : 1), m = 1 + (tr.domain.mult - 1) * Math.max(0, 1 - Math.min(1, s.simpleDomain || 0));
          eDps *= 1 + share * (m * (1 + ((s.simpleDomain || 0) < 1 ? s.playerEvasion : 0)) - 1); }
        if (fa) eDps *= fa.take;
        eDps *= (1 - virus) * (1 + drained);
        { const cm = MD.shield.counterMult(s); if (cm > 0) { const r = pRaw * cm; pDps += r * r / (r + armor) * dmgMult / d.interval; } eDps *= MD.shield.takenMult(); } // Shield Hero: counters, protection
        if (tr.drain) pDps -= eDps * tr.drain.pct;
      }
      if (tr.aura) eDps += atk * tr.aura.dps * (1 - (s.resist[tr.aura.element] || 0));
      if (tr.counter) { const per = atk * atk / (atk + s.def) * (1 - (s.resist[d.element] || 0)); eDps += tr.counter.chance * tr.counter.mult * per / s.interval; } // Water God Style counters
      const maxHp = s.maxHp * power;
      eDps -= (s.regen + s.regenPct * s.maxHp) * power;
      const hpMult = (tr.diablosDrop ? 1 + tr.diablosDrop.heal * (counters ? 0.5 : 1) : 1) * (tr.undying ? 1.05 : 1) * (tr.possession && MD.sage.analysis(d.id) < 100 ? 1 + tr.possession.times * tr.possession.hpPct : 1);
      const ttk = pDps > 0 ? hp * hpMult / pDps : Infinity;
      let tte = eDps > 0 ? (maxHp + (MD.fate.kaleido() ? s.maxHp * MD.data.kaleidoConfig.barrier * power : 0)) / eDps : Infinity; // Kaleido Liner's barrier
      if (tr.deadline) tte = Math.min(tte, tr.deadline.sec * (tr.deadline.curse ? 1 + s.curseTime : 1));
      if (tr.flee) tte = Math.min(tte, tr.flee.after);
      if (tr.curse) tte = Math.min(tte, Math.floor(tr.curse.limit * (1 + s.curseTime)) / tr.curse.chance * d.interval * (s.curseCleansing ? 3 : 1));
      if (tr.charge && tr.charge.instantDeath && s.deathResist < 1 && !counters) tte = Math.min(tte, d.interval * tr.charge.every + tr.charge.windup * (s.undying ? 2 : 1));
      if (tr.barrier && !MD.state.loadout.concat([MD.state.stand, MD.state.hero, MD.fate.servant()]).some(id => id && (MD.abilities.activeInfo(id) || {}).mult >= tr.barrier.minMult)) tte = 0;
      return { win: ttk < tte, ttk, tte, margin: tte / Math.max(ttk, 1e-6) };
    },
    /* ---------- Hunt (research Scent Tracking): most encounters in a zone become one chosen enemy ---------- */
    huntKey(z, realmId) { return (realmId || MD.state.realm.current) + ':' + z.id; },
    /** Can this enemy be hunted in this zone? Met before, in the zone's pool, not a boss, does not flee. */
    huntable(z, id) { const d = MD.data.enemies[id], st = MD.state;
      return !!(d && z.pool.some(p => p.enemy === id) && !d.boss && !d.traits.flee && ((st.stats.killsBy[id] || 0) > 0 || MD.sage.analysis(id) > 0)); },
    huntTarget(z, realmId) { const st = MD.state; if (!MD.sage.has('scentTracking') || !st.combat.hunt) return null;
      const id = st.combat.hunt[C.huntKey(z, realmId)]; return id && C.huntable(z, id) ? id : null; },
    huntShare() { const st = MD.state, wolf = st.tempest.party.indexOf('ranga') >= 0 || MD.pups.packed().some(p => p.traits.indexOf('keenNose') >= 0); return wolf ? 0.85 : 0.7; },
    setHunt(id) { const st = MD.state, z = C.zone(); if (!st.combat.hunt) st.combat.hunt = {}; const k = C.huntKey(z);
      if (!id) { delete st.combat.hunt[k]; MD.bus.emit('combat:hunt', { id: null }); return true; }
      if (!MD.sage.has('scentTracking') || !C.huntable(z, id)) return false;
      st.combat.hunt[k] = id; MD.bus.emit('combat:hunt', { id }); return true; },
    /** The encounter mix of a zone: its pool, or (hunting) the target at huntShare and the rest by their weights. */
    poolFor(z, realmId) {
      if (MD.tower.active() || rt.raid || MD.dungeons.active() || MD.grailWar.active() || MD.simrun.active()) return z.pool;
      const t = C.huntTarget(z, realmId); return t ? C.huntPool(z, t) : z.pool;
    },
    /** A zone's mix with target t at huntShare and the rest by their weights. */
    huntPool(z, t) {
      const rest = z.pool.filter(p => p.enemy !== t), rw = rest.reduce((a, p) => a + p.w, 0), sh = C.huntShare();
      if (!rest.length || rw <= 0) return [{ enemy: t, w: 1 }];
      return [{ enemy: t, w: sh }].concat(rest.map(p => ({ enemy: p.enemy, w: (1 - sh) * p.w / rw })));
    },
    /** A duplicate's encounter mix: its own hunt target (Scent Tracking), else the zone's pool. */
    dupPool(z, hunt) { return hunt && MD.sage.has('scentTracking') && C.huntable(z, hunt) ? C.huntPool(z, hunt) : z.pool; },
    /** Expected per-second gains while auto-fighting in a zone (no bosses). */
    zoneRates(zi, realmId, power, hunt) {
      const z = realmId ? MD.data.realms[realmId].zones[zi] : C.zone(zi), s = MD.stats.get(); let tw = 0;
      const pool = power && power < 1 ? C.dupPool(z, hunt) : C.poolFor(z, realmId); // your own fights follow your Hunt; a duplicate follows its own
      for (const e of pool) tw += e.w;
      let time = 0, ess = 0, xp = 0; const kills = {};
      for (const e of pool) {
        const d = MD.data.enemies[e.enemy], est = C.estimate(d, z.mult, power, { abilities: !power || power >= 1 }), w = e.w / tw;
        if (est.win) {
          time += w * (est.ttk + REST_TIME);
          ess += w * d.essence * z.mult * C.threatReward(z.mult) * (1 + s.essencePct);
          xp += w * d.xp * z.mult * C.threatReward(z.mult);
          kills[d.id] = w;
        } else time += w * (Math.min(est.tte, 60) + RECOVER_TIME);
      }
      const perSec = time > 0 ? 1 / time : 0;
      const killRates = {}; for (const id in kills) killRates[id] = kills[id] * perSec;
      return { encountersPerSec: perSec, essence: ess * perSec, xp: xp * perSec, killRates };
    },

    reset(keepLog) {
      const log = rt.clog;
      rt.raid = null;
      rt.phase = 'resting'; rt.timer = 0.5; rt.fight = null; rt.cooldowns = {}; rt.focusCd = 0; rt.potionCd = 0;
      rt.playerStatuses = []; rt.pTimer = 0; rt.consecutiveDefeats = 0; rt.bossRetry = 0; rt.advanceHold = 0; rt.lastAbsorbMsg = {}; rt.corpse = null; rt.clog = keepLog ? log : []; rt.modeCd = {};
    }
  };
})(window.MD);

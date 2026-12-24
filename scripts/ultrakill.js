/* scripts/ultrakill.js — the secret realm ULTRAKILL (data/ultrakill.js).
   Blood is Fuel: in the realm regeneration does nothing; basic attacks that land heal 2% max HP; lifesteal works.
   Style meter: points from hits, casts (repeating the same skill earns less), kills and style bonuses (+ PARRY, + RICOSHOT,
   + DISRESPECT, + FISTFUL OF DOLLAR, + INTERRUPTION, + FRIED); damage taken drains it; outside fights it decays 3%/s.
   Eight ranks from Destructive to ULTRAKILL multiply a win's Essence and XP (×1 to ×2.5). After Minos Prime the meter runs
   in every realm with 20% of the bonus. Hard Damage: a hit over 15% max HP also cuts 30% of itself off max HP for 5 s.
   The arm slot (state.arm, key G): Feedbacker (parry) or Knuckleblaster; usable only in Hell until Minos Prime falls.
   Weapons: loadout abilities with three variants (MD.data.ultrakillWeapons); the first is free, the rest are bought at the
   Terminal (in Hell). Outside Hell a weapon stays in its last variant until Minos Prime falls.
   P-Ranks: every win in a layer is graded D/C/B/A/S/P on time, damage taken and style; the best grade is kept per layer.
   Boss gimmicks: V2 retreats (a win), Gabriel's swords, Geryon's overheat / Emerald Barrier / Providence orbs, the Apostle's
   teleport, Minos's and Sisyphus's DEF pierce, Sisyphus's parry and undodgeable slams.
   state.ultrakill = { style, bestRank, darbyDry, pranks:{zone:grade}, minos, variants:{w:[ids]}, mode:{w:id}, lastCast,
   repeat, bloodSpent, flags:{}, difficulty, umdBosses, fishLog:{fish:n}, raw, cooked, cookedEver, eaten, fishing } (default-filled,
   kept on reincarnation). The live fight bits sit on the enemy (en.uk*).
   Part 2 (v1.90.0): difficulty in Hell (Harmless ×0.5 to Brutal ×1.5 on enemy HP/ATK and on Essence/XP), the ULTRAKILL-MUST-DIE
   challenge (×2 HP/ATK, 30% shorter wind-ups, +50% Essence/XP, Hell only), fishing in Wrath (cast, catch, cook at the bonfire,
   eat for a full heal and style) and the Terminal's bestiary (??? until met, full entry at 75% analysis). */
(function (MD) {
  'use strict';
  const CF = () => MD.data.ultrakillConfig;
  const has = (list, id) => list.some(x => x.id === id);
  const GRADES = ['D', 'C', 'B', 'A', 'S', 'P'];
  let hard = []; // Hard Damage chunks: { amt, t }
  let lastRank = 0;

  const UK = MD.ultrakill = {
    GRADES,
    st() { return MD.state.ultrakill; },
    ready() { return !!(MD.state && MD.state.ultrakill); },
    inRealm() { return !!(MD.state && MD.state.realm.current === 'ultrakill' && !MD.tower.active()); },
    minos() { return UK.ready() && !!UK.st().minos; },
    meterOn() { return UK.ready() && !MD.tower.active() && (UK.inRealm() || UK.minos()); },
    factor() { return UK.inRealm() ? 1 : CF().outside; },
    points() { return UK.ready() ? UK.st().style : 0; },
    rankIndex(p) { const R = CF().ranks; p = p == null ? UK.points() : p; let i = 0; while (i + 1 < R.length && p >= R[i + 1].pts) i++; return i; },
    rank() { return CF().ranks[UK.rankIndex()]; },
    /** The win's reward multiplier from the meter (1 when it is off). */
    rewardMult() { if (!UK.meterOn()) return 1; return 1 + (UK.rank().mult - 1) * UK.factor(); },
    gainMult() { const s = MD.stats.get(); return Math.max(0.1, 1 + (s.styleGainPct || 0)); },
    add(n, bonus) {
      if (!UK.meterOn() || !(n > 0)) return 0;
      const st = UK.st(), c = CF(), before = UK.rankIndex();
      const g = n * UK.gainMult();
      st.style = Math.min(c.cap, st.style + g);
      if (bonus) MD.combat.log(c.bonusName[bonus] + ' (+' + Math.round(g) + ' style)', 'good');
      const after = UK.rankIndex();
      if (after > before) {
        MD.combat.log('▲ ' + c.ranks[after].name.toUpperCase() + ' (rewards ×' + (1 + (c.ranks[after].mult - 1) * UK.factor()).toFixed(2) + ')', 'crit');
        if (after > st.bestRank) {
          st.bestRank = after;
          if (after >= c.ranks.length - 1 && UK.inRealm()) MD.log('Great Sage hears a voice from below the Gluttony layer: "Weak." The Prime Sanctum is open.', 'level');
        }
        if (UK.fight()) UK.fight().ukMaxRank = Math.max(UK.fight().ukMaxRank || 0, after);
      }
      return g;
    },
    bonus(kind) { return UK.add(CF().bonus[kind], kind); },
    drain(dmg, maxHp) {
      if (!UK.meterOn() || !(dmg > 0)) return;
      const st = UK.st(); st.style = Math.max(0, st.style - dmg / Math.max(1, maxHp) * CF().drain);
      const f = UK.fight(); if (f) f.ukMinRank = Math.min(f.ukMinRank == null ? 99 : f.ukMinRank, UK.rankIndex());
    },
    fight() { return MD.combat.rt.fight; },

    /* ---------- Blood is Fuel ---------- */
    regenMult() { return MD.realms.has('bloodIsFuel') && !MD.tower.active() ? 0 : 1; },
    onBasicHit(dmg) {
      if (!(dmg > 0)) return;
      if (MD.realms.has('bloodIsFuel') && !MD.tower.active()) MD.combat.healPlayer(MD.stats.get().maxHp * CF().basicHeal);
      UK.add(CF().pts.basic);
    },
    /* ---------- Hard Damage ---------- */
    hardDamage() { let n = 0; for (const h of hard) n += h.amt; return n; },
    hardApply(maxHp) { const n = UK.hardDamage(), out = n > 0 ? Math.max(maxHp * (1 - CF().hard.cap), maxHp - n) : maxHp; UK.hardCut = maxHp - out; UK.hardBase = maxHp; return out; },
    hardCut: 0, hardBase: 0,
    onHitTaken(dmg, s) {
      if (!(dmg > 0)) return;
      UK.drain(dmg, s.maxHp);
      if (!UK.inRealm()) return;
      const H = CF().hard;
      if (dmg > s.maxHp * H.over) {
        const room = Math.max(0, (UK.hardBase || s.maxHp) * H.cap - UK.hardDamage()); // never more than the cap in total
        const amt = Math.min(room, dmg * H.share * Math.max(0, 1 - Math.min(0.9, s.hardDmgReduce || 0)));
        if (amt > 0) { hard.push({ amt, t: H.dur }); MD.stats.invalidate(); MD.combat.log('🩸 Hard Damage: −' + MD.fmt(amt) + ' max HP for ' + H.dur + ' s.', 'hurt'); }
      }
    },
    resetHard() { if (hard.length) { hard = []; MD.stats.invalidate(); } },
    hardShown() { return UK.hardDamage() > 0 ? UK.hardCut : 0; },

    /* ---------- The arm slot ---------- */
    armUsable() { return UK.inRealm() || UK.minos(); },
    arms() { return Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].arm); },
    equipArm(id) { if (!MD.abilities.owned(id) || !MD.data.abilities[id].arm) return false; MD.state.arm = id; if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true; MD.bus.emit('arm:changed'); return true; },
    unequipArm() { MD.state.arm = null; MD.bus.emit('arm:changed'); return true; },
    castArm() { const id = MD.state.arm; if (!id || !UK.armUsable()) return false; return MD.combat.cast(id, true); },
    /** Parry: Feedbacker is up when the hit lands. */
    parry(en, label, mult) {
      const rt = MD.combat.rt, x = rt.playerStatuses.find(q => q.id === 'parry'); if (!x) return false;
      rt.playerStatuses.splice(rt.playerStatuses.indexOf(x), 1);
      const P = CF().parry, s = MD.stats.get();
      MD.combat.log('🤜 PARRY! ' + (label || en.name + '\'s attack') + ' goes straight back.', 'crit');
      MD.combat.hitEnemy(P.reflect * (mult || 1), 'physical', { name: 'The reflected blow hits', source: 'feedbacker', pierce: 0.5 });
      MD.combat.healPlayer(s.maxHp * P.heal);
      UK.bonus('parry');
      const a = MD.state.abilities.feedbacker; if (a) { a.procs++; MD.abilities.gainMastery('feedbacker', 2); }
      MD.state.stats.tempo++;
      UK.st().flags.parries = (UK.st().flags.parries || 0) + 1;
      return true;
    },
    autoParry(en) { return !!(en.charging && MD.combat.chargeVisible(en) && en.charging.t <= CF().parry.window); },
    shouldAutoCast(id, en) {
      const d = MD.data.abilities[id];
      if (id === 'feedbacker') return UK.autoParry(en);
      if (id === 'slamStorage') return !has(MD.combat.rt.playerStatuses, 'slamCharge');
      if (d && d.arm && (d.active.tags || []).indexOf('interrupt') >= 0) return !!en.charging;
      return null; // no opinion
    },

    /* ---------- Weapons ---------- */
    weapons() { return Object.keys(MD.data.ultrakillWeapons); },
    variants(id) { const v = UK.ready() && UK.st().variants[id]; return Array.isArray(v) ? v : []; },
    mode(id) { const v = UK.variants(id), m = UK.ready() && UK.st().mode[id]; return v.indexOf(m) >= 0 ? m : v[0] || null; },
    /** The active variant's definition (Hell-Forged Rocket doubles Freezeframe). */
    variantDef(id) {
      const list = MD.data.ultrakillWeapons[id]; if (!list) return null;
      const m = UK.mode(id), v = list.find(x => x.id === m); if (!v) return null;
      if (v.id === 'freezeframe' && MD.rareFinds.has('hellRocket')) return Object.assign({}, v, { mods: { addStatuses: [{ id: 'stun', dur: 4 }, { id: 'frozen', dur: 4 }] } });
      return v;
    },
    canSwitch(id) { return UK.inRealm() || UK.minos(); },
    setVariant(id, vid, auto) {
      if (UK.variants(id).indexOf(vid) < 0) return false;
      if (UK.mode(id) === vid) return true;
      if (!UK.canSwitch(id)) return false;
      const rt = MD.combat.rt, fighting = rt.phase === 'fighting';
      if (fighting && !auto && (rt.modeCd[id] || 0) > 0) return false;
      UK.st().mode[id] = vid;
      if (fighting && !auto) rt.modeCd[id] = 1;
      MD.stats.invalidate();
      const v = MD.data.ultrakillWeapons[id].find(x => x.id === vid);
      if (fighting) MD.combat.log((auto ? MD.evolution.uniqueName('greatSage') + ' switches ' : 'Switched ') + MD.data.abilities[id].name + ' to ' + v.name + '.', 'skill');
      MD.bus.emit('evolution:mode', { abilityId: id });
      return true;
    },
    cycleVariant(id) { const v = UK.variants(id); if (v.length < 2) return false; return UK.setVariant(id, v[(v.indexOf(UK.mode(id)) + 1) % v.length]); },
    /** Terminal: requirements and price of the next variant. */
    buyStatus(id, vid) {
      const list = MD.data.ultrakillWeapons[id], own = UK.variants(id), T = CF().terminal, why = [];
      if (!list || !MD.abilities.owned(id)) return { ok: false, why: ['Weapon not owned'] };
      const i = list.findIndex(x => x.id === vid); if (i < 0) return { ok: false, why: ['Unknown variant'] };
      if (own.indexOf(vid) >= 0) return { ok: false, owned: true, why: ['Owned'] };
      const tier = own.length >= 2 ? T.third : T.second, a = MD.state.abilities[id];
      if (!UK.inRealm()) why.push('The Terminal is in Hell');
      if (tier.kills && a.kills < tier.kills) why.push(tier.kills + ' finishing blows with it (have ' + a.kills + ')');
      if (tier.mastery && MD.abilities.masteryLevel(id) < tier.mastery) why.push('Mastery ' + tier.mastery + ' (have ' + MD.abilities.masteryLevel(id) + ')');
      for (const it in tier.cost) if (MD.resources.itemCount(it) < tier.cost[it]) why.push(tier.cost[it] + ' ' + MD.data.items[it].name + ' (have ' + MD.resources.itemCount(it) + ')');
      return { ok: why.length === 0, why, cost: tier.cost };
    },
    buy(id, vid) {
      const s = UK.buyStatus(id, vid); if (!s.ok) return false;
      for (const it in s.cost) MD.resources.spendItem(it, s.cost[it]);
      UK.st().variants[id] = UK.variants(id).concat(vid);
      const v = MD.data.ultrakillWeapons[id].find(x => x.id === vid);
      MD.log('🖥 Terminal: ' + MD.data.abilities[id].name + ' — ' + v.name + ' unlocked.', 'level');
      MD.bus.emit('evolution:changed', { kind: 'variant', abilityId: id });
      return true;
    },
    /** Raphael picks a variant per enemy (only between owned ones, and only where switching is allowed). */
    autoVariants(d) {
      if (!MD.evolution.raphael() || !MD.state.automation.autoModes || !UK.ready()) return;
      const tr = d.traits || {};
      const pref = {
        revolver: d.def >= 14 ? 'piercer' : d.boss ? 'marksman' : 'sharpshooter',
        shotgun: tr.regen ? 'sawedOn' : 'pumpCharge',
        nailgun: tr.regen ? 'attractor' : 'overheat',
        railcannon: d.boss ? 'electric' : 'screwdriver',
        rocketLauncher: tr.charge ? 'freezeframe' : 'firestarter'
      };
      for (const id of UK.weapons()) { const p = pref[id]; if (p && UK.variants(id).indexOf(p) >= 0 && UK.canSwitch(id)) UK.setVariant(id, p, true); }
    },
    onAcquired(id) {
      const list = MD.data.ultrakillWeapons[id]; if (!list || !UK.ready()) return;
      if (!UK.variants(id).length) { UK.st().variants[id] = [list[0].id]; UK.st().mode[id] = list[0].id; }
    },
    /** In Hell you are handed a revolver and a Feedbacker. */
    grantStarter() {
      if (!UK.inRealm()) return;
      for (const id of ['revolver', 'feedbacker']) if (!MD.abilities.owned(id)) MD.abilities.acquire(id, 'handed to you in Hell');
      if (!MD.state.arm && MD.abilities.owned('feedbacker')) UK.equipArm('feedbacker');
    },

    /* ---------- Combat hooks ---------- */
    onSpawn() {
      const en = UK.fight() && UK.fight().enemy; if (!en) return;
      if (en.def.traits.swords) en.barrierUp = false; // Gabriel: the swords come at half HP
      const f = UK.fight(); f.ukMinRank = UK.rankIndex(); f.ukMaxRank = UK.rankIndex();
      en.ukDiff = UK.diffReward(); // rewards follow the difficulty the enemy was spawned on (switching mid-fight changes nothing)
      UK.autoVariants(en.def);
    },
    onCast(id) {
      if (!UK.ready()) return;
      const st = UK.st(), c = CF();
      st.repeat = st.lastCast === id ? Math.min(c.repeat.length - 1, (st.repeat || 0) + 1) : 0; st.lastCast = id;
      UK.add(c.pts.cast * c.repeat[st.repeat]);
      UK.add(UK.weaponStyle(id)); // ULTRAKILL weapons: extra style on every shot (not cut by the repeat penalty)
      const v = UK.variantDef(id);
      if (v && v.id === 'sharpshooter') UK.bonus('ricoshot');
      if (v && v.selfDmg) { const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * v.selfDmg); }
      if (v && v.id === 'marksman') UK.add(c.bonus.fistful * 0.8);
    },
    /** Extra style a cast of this ability earns: every ULTRAKILL weapon, and the Knuckleblaster (the Feedbacker earns its style by parrying). */
    weaponStyle(id) { const d = MD.data.abilities[id]; return d && (d.weapon || (d.arm && id !== 'feedbacker')) ? CF().weaponStyle || 0 : 0; },
    /** Sisyphus Prime parries the first skill in every 10 s window. Returns true when the cast is wasted. */
    blocksCast(id) {
      const f = UK.fight(), en = f && f.enemy, pp = en && en.def.traits.primeParry; if (!pp) return false;
      if (en.ukParry != null && f.elapsed - en.ukParry < pp.every) return false;
      en.ukParry = f.elapsed;
      MD.combat.log('🪨 "NICE TRY!" Sisyphus Prime parries ' + MD.abilities.displayName(id) + '.', 'danger');
      return true;
    },
    /** Before a hit: false when it never lands (the Apostle's teleport, Geryon's Emerald Barrier). May raise opts.pierce. */
    preHit(en, opts) {
      const tr = en.def.traits, f = UK.fight(), src = opts.source;
      if (tr.teleport && src && src !== 'ally' && src !== 'basic' && !opts.basic && MD.data.abilities[src] && MD.data.abilities[src].active) {
        const tags = MD.data.abilities[src].active.tags || [];
        if (tags.indexOf('sureHit') < 0 && (en.ukTele == null || f.elapsed - en.ukTele >= tr.teleport.every)) { en.ukTele = f.elapsed; MD.combat.log('⚔ ' + en.name + ' teleports out of the way.', 'miss'); return false; }
      }
      if (tr.emerald && opts.basic && !has(en.statuses, 'overheated') && Math.random() < tr.emerald) { MD.combat.log('💚 The Emerald Barrier throws your blow back.', 'danger'); MD.combat.enemyAttack(0.5); return false; }
      if (has(MD.combat.rt.playerStatuses, 'lastStand')) opts.pierce = Math.max(opts.pierce || 0, 0.3);
      return true;
    },
    /** Damage multiplier for a landed hit (coin, Slam Storage, overheat, freeze, Last Stand). */
    dealMult(en, opts) {
      const rt = MD.combat.rt; let m = 1;
      if (opts.source !== 'ally') {
        const coin = rt.playerStatuses.find(x => x.id === 'coin');
        if (coin && !(opts.source && UK.mode(opts.source) === 'marksman' && MD.combat.rt.ukCoinFresh)) { rt.playerStatuses.splice(rt.playerStatuses.indexOf(coin), 1); m *= CF().coinCrit; en.ukCoin = true; MD.combat.log('🪙 The coin finds its mark: ×' + CF().coinCrit + '!', 'crit'); }
      }
      if (opts.basic) { const sc = rt.playerStatuses.find(x => x.id === 'slamCharge'); if (sc) { rt.playerStatuses.splice(rt.playerStatuses.indexOf(sc), 1); m *= 5; MD.combat.log('⏬ Slam Storage releases!', 'crit'); } }
      if (has(en.statuses, 'overheated')) m *= CF().geryon.taken;
      if (has(en.statuses, 'frozen') && MD.rareFinds.has('hellRocket')) m *= 1.5;
      if (has(rt.playerStatuses, 'lastStand')) m *= 1.3;
      return m;
    },
    onDealt(en, dmg) {
      if (!(dmg > 0) || !en.def.traits.overheat || has(en.statuses, 'overheated')) return;
      en.ukHeat = (en.ukHeat || 0) + dmg / (en.maxHp * CF().geryon.heatPer);
      if (en.ukHeat >= 1) {
        en.ukHeat = 0; const G = CF().geryon;
        MD.combat.addEnemyStatus('stun', G.stun); MD.combat.addEnemyStatus('overheated', G.stun);
        if (en.charging) en.charging = null;
        MD.combat.log('🌡 ' + en.name + ' OVERHEATS: stunned for ' + G.stun + ' s and takes ×' + G.taken + ' damage.', 'crit');
      }
    },
    defMult(en) { return 1 - Math.min(0.9, en.def.traits.defPierce || 0); },
    /** Per-step: Gabriel's swords, Geryon's Providence orbs, the Apostle's Last Stand for you, V2's retreat. */
    combatTick(dt, en) {
      const f = UK.fight(), tr = en.def.traits, p = MD.state.player, s = MD.stats.get();
      if (tr.swords && !en.ukSwords && en.hp / en.maxHp < tr.swords.below) { en.ukSwords = true; en.barrierUp = true; MD.combat.log('⚔ ' + en.name + ' summons his swords! A sword barrier rises (a hit of ' + tr.barrier.minMult + '× ATK breaks it).', 'danger'); }
      if (tr.providence) {
        en.ukOrb = (en.ukOrb || 0) + dt;
        if (en.ukOrb >= CF().geryon.orbEvery) { en.ukOrb = 0; if (has(en.statuses, 'stun')) MD.combat.log('👁 A Providence drops a healing orb, but ' + en.name + ' is in no state to take it.', 'good'); else { en.hp = Math.min(en.maxHp, en.hp + en.maxHp * CF().geryon.orbHeal); MD.combat.log('👁 A Providence drops a healing orb for ' + en.name + '.', 'danger'); } }
      }
      if (MD.abilities.owned('wrathOfApostle') && !f.ukLastStand && p.hp > 0 && p.hp < s.maxHp * 0.3) { f.ukLastStand = true; MD.combat.addPlayerStatus('lastStand', 10); MD.combat.log('🗡 Last Stand: 10 s of +30% damage that ignores 30% armour.', 'crit'); }
      if (tr.retreat && en.hp > 0 && en.hp / en.maxHp < tr.retreat.below) { MD.combat.log(tr.retreat.text, 'level'); en.retreated = true; en.killingElement = en.killingElement || 'physical'; en.hp = 0; }
    },
    onInterrupt() { UK.bonus('interruption'); },
    /** Before the rewards: the meter multiplies Essence and XP. */
    rewardStart(en) { const m = UK.rewardMult() * (en.ukDiff != null ? en.ukDiff : UK.diffReward()); if (m !== 1) en.rewardMult *= m; },
    onVictory(en, elapsed) {
      if (!UK.ready()) return;
      const st = UK.st(), c = CF(), f = UK.fight(), d = en.def, s = MD.stats.get();
      // The Marksman Coin: D'Arby carries one now and then (bad-luck protection after 60 dry kills)
      if (d.id === 'darby' && !MD.realms.unlocked('ultrakill')) {
        if (MD.resources.itemCount('marksmanCoin') > 0) st.darbyDry = 0;
        else if (MD.equipment.luckRoll(c.coin.chance, s.luck).n > 0) { st.darbyDry = 0; MD.resources.addItem('marksmanCoin', 1); MD.log('🪙 D\'Arby flips a coin and fumbles it. It rolls to your feet: a Marksman Coin, dented where a bullet bounced off it.', 'level'); }
        else if (++st.darbyDry >= c.coin.pity) { st.darbyDry = 0; MD.resources.addItem('marksmanCoin', 1); MD.log('🪙 D\'Arby drops a dented coin while shuffling. "That is not mine," he says, too quickly. (Marksman Coin)', 'level'); }
      }
      if (!UK.meterOn()) return;
      const rankAtKill = UK.rankIndex();
      if (en.charging) UK.bonus('disrespect');
      if (en.ukCoin && en.lastSource && en.lastSource !== 'ally') UK.bonus('fistful');
      if (en.killingElement === 'fire' && has(en.statuses, 'burn')) UK.bonus('fried');
      UK.add(d.boss ? c.pts.boss : c.pts.kill);
      if (UK.mustDie() && (d.boss || en.boss)) { st.umdBosses = (st.umdBosses || 0) + 1; if (d.id === 'sisyphusPrime') st.flags.umdSisyphus = true; }
      // Achievement flags
      const fl = st.flags;
      if (d.id === 'gabrielJudge' && (f.taken || 0) <= 0) fl.noHitGabriel = true;
      if (d.id === 'gabrielEnraged' && en.lastSource === 'basic') fl.apostleBasic = true;
      if (d.id === 'minosPrime' && (f.ukMinRank == null || f.ukMinRank >= 4) && rankAtKill >= 4) fl.minosSupreme = true;
      if (d.id === 'v2Limbo') fl.v2Limbo = true;
      // P-Ranks: only ordinary wins in a layer of Hell
      if (UK.inRealm() && !MD.combat.rt.raid && !MD.dungeons.active()) {
        const z = MD.combat.zone(), P = c.pRank, taken = (f.taken || 0) / Math.max(1, s.maxHp), par = d.boss ? P.bossPar : P.par;
        const score = (elapsed <= par ? 2 : elapsed <= par * 2 ? 1 : 0) + (taken < P.taken[0] ? 2 : taken < P.taken[1] ? 1 : 0) + (rankAtKill >= P.rank[0] ? 2 : rankAtKill >= P.rank[1] ? 1 : 0);
        const g = score >= 6 ? 5 : Math.max(0, score - 1);
        if (z && g > (st.pranks[z.id] == null ? -1 : st.pranks[z.id])) {
          st.pranks[z.id] = g;
          if (g === 5) MD.log('🅿 P-RANK in ' + z.name + '!' + (UK.pAll() ? ' Every layer of Hell: +' + Math.round(c.pRank.essence * 100) + '% Essence here.' : ''), 'level');
          MD.stats.invalidate();
        }
      }
    },
    grade(zoneId) { const g = UK.ready() ? UK.st().pranks[zoneId] : null; return g == null ? null : GRADES[g]; },
    mainLayers() { return MD.data.realms.ultrakill.zones.filter(z => !z.secret).map(z => z.id); },
    pAll() { return UK.ready() && UK.mainLayers().every(z => UK.st().pranks[z] === 5); },
    /** A Rainbow chest can hold the coin while the realm is still closed (and D'Arby is beaten). */
    chestCoin(rnd) {
      if (!UK.ready() || MD.realms.unlocked('ultrakill') || MD.resources.itemCount('marksmanCoin') > 0 || !MD.evolution.bossDefeated('darby')) return false;
      if ((rnd || Math.random)() >= CF().coin.chest) return false;
      MD.resources.addItem('marksmanCoin', 1); return true;
    },
    /** A hint on the coin while Reze still stands. */
    coinHint() { return MD.resources.itemCount('marksmanCoin') > 0 && !MD.realms.unlocked('ultrakill') && !MD.evolution.bossDefeated('reze') ? 'Something in Hell wants this coin back.' : ''; },
    tick(dt) {
      if (!UK.ready()) return;
      const st = UK.st(), rt = MD.combat.rt;
      if (UK.eatCd > 0) UK.eatCd = Math.max(0, UK.eatCd - dt);
      if (st.fishing > 0) { if (!UK.canFish()) { st.fishing = 0; MD.log('🎣 You reel the line in: no fishing outside Wrath.', 'info'); } else if ((st.fishing -= dt) <= 0) UK.catchFish(); }
      else if (st.autoFish && UK.canFish()) UK.fish(true); // Keep fishing: a new line goes out after every catch
      if (hard.length) { for (const h of hard) h.t -= dt; const n = hard.length; hard = hard.filter(h => h.t > 0); if (hard.length !== n) MD.stats.invalidate(); }
      if (st.style > 0 && rt.phase !== 'fighting') {
        const s = MD.stats.get(), k = Math.max(0, CF().decay * (1 + (s.styleDecayPct || 0)));
        st.style = Math.max(0, st.style - st.style * k * dt); if (st.style < 1) st.style = 0;
      }
      if (!UK.meterOn() && st.style > 0 && !UK.inRealm() && !UK.minos()) st.style = 0;
      const r = UK.rankIndex(); if (r !== lastRank) { lastRank = r; MD.bus.emit('ultrakill:rank', { rank: r }); }
      UK.grantStarter();
    },

    /* ---------- Difficulty and ULTRAKILL MUST DIE (part 2) ---------- */
    difficulty() { const D = CF().difficulties, id = UK.ready() ? UK.st().difficulty : 'standard'; return D.find(x => x.id === id) || D.find(x => x.id === 'standard'); },
    setDifficulty(id) {
      const d = CF().difficulties.find(x => x.id === id); if (!d || !UK.ready()) return false;
      if (UK.st().difficulty === id) return true;
      UK.st().difficulty = id;
      MD.log('💀 Hell\'s difficulty: ' + d.name + ' (enemy HP and attack ×' + d.mult + ', rewards ×' + d.mult + '). It takes effect from the next enemy.', 'info');
      MD.bus.emit('ultrakill:difficulty', { id });
      return true;
    },
    /** The ULTRAKILL-MUST-DIE challenge counts only inside Hell. */
    mustDie() { return UK.ready() && UK.inRealm() && MD.codes.on('mustDie'); },
    /** Enemy HP and ATK in Hell (combat.spawn and the fight estimate). */
    enemyMult() { if (!UK.ready() || !UK.inRealm()) return 1; return UK.difficulty().mult * (UK.mustDie() ? CF().mustDie.stats : 1); },
    /** Wind-ups in Hell under ULTRAKILL MUST DIE. */
    windupMult() { return UK.mustDie() ? CF().mustDie.windup : 1; },
    /** Essence and XP in Hell: the difficulty, and +50% under MUST DIE. */
    diffReward() { if (!UK.ready() || !UK.inRealm()) return 1; return UK.difficulty().mult * (UK.mustDie() ? 1 + CF().mustDie.reward : 1); },

    /* ---------- Fishing in Wrath (part 2) ---------- */
    canFish() { return UK.ready() && UK.inRealm() && !MD.combat.rt.raid && !MD.dungeons.active() && !!MD.combat.zone() && MD.combat.zone().id === 'wrath'; },
    fishing() { return UK.ready() && UK.st().fishing > 0; },
    /** Cast the line: a catch comes in after a few seconds (resolved in tick). */
    fish(quiet) {
      if (!UK.canFish() || UK.fishing()) return false;
      UK.st().fishing = CF().fishing.cast;
      if (!quiet) MD.log('🎣 You cast a line into the Styx…', 'info');
      MD.bus.emit('ultrakill:fish', { cast: true });
      return true;
    },
    pickFish(rnd) {
      const F = CF().fish, tot = F.reduce((a, f) => a + f.w, 0); let r = (rnd || Math.random)() * tot;
      for (const f of F) { r -= f.w; if (r < 0) return f; }
      return F[F.length - 1];
    },
    catchFish(rnd) {
      const st = UK.st(), f = UK.pickFish(rnd), cap = CF().fishing.cap, first = !st.fishLog[f.id];
      st.fishing = 0; st.fishLog[f.id] = (st.fishLog[f.id] || 0) + 1;
      if (!f.inedible) st.raw = Math.min(cap, (st.raw || 0) + 1);
      if (f.give) for (const it in f.give) MD.resources.addItem(it, f.give[it]);
      MD.log('🎣 ' + f.icon + ' You caught: ' + f.name + '!' + (first ? ' (new)' : '') + (f.inedible ? '' : ' A bonfire would make it edible.') + (f.give ? ' (' + Object.keys(f.give).map(k => '+' + f.give[k] + ' ' + MD.data.items[k].name).join(', ') + ')' : ''), first ? 'level' : 'good');
      MD.bus.emit('ultrakill:fish', { id: f.id });
      return f;
    },
    /** The bonfire in Wrath: a raw fish becomes a cooked fish. */
    canCook() { return UK.canFish() && UK.st().raw > 0 && UK.st().cooked < CF().fishing.cap; },
    cook() {
      if (!UK.canCook()) return false; const st = UK.st();
      const n = Math.min(st.raw, CF().fishing.cap - st.cooked);
      st.raw -= n; st.cooked += n; st.cookedEver = (st.cookedEver || 0) + n;
      MD.log('🔥 You hold ' + (n === 1 ? 'a fish' : n + ' fish') + ' over the bonfire. ' + (n === 1 ? 'It is now a Cooked Fish.' : 'They are now Cooked Fish.'), 'good');
      MD.bus.emit('ultrakill:fish', { cooked: true });
      return true;
    },
    eatCd: 0,
    canEat() { return UK.ready() && UK.inRealm() && UK.st().cooked > 0 && UK.eatCd <= 0 && MD.state.player.hp > 0; },
    /** Eat a cooked fish: full heal and some style (in Hell, once a minute). */
    eat() {
      if (!UK.canEat()) return false; const st = UK.st(), c = CF().fishing, s = MD.stats.get();
      st.cooked--; st.eaten = (st.eaten || 0) + 1; st.flags.cookedFish = true; UK.eatCd = c.eatCd;
      MD.combat.healPlayer(s.maxHp * c.heal);
      UK.add(c.style);
      MD.log('🐟 You eat the Cooked Fish. It tastes like blood and victory. (Full heal, +' + c.style + ' style.)', 'good');
      MD.bus.emit('ultrakill:fish', { eaten: true });
      return true;
    },
    toggleAutoFish() { if (!UK.ready()) return false; const st = UK.st(); st.autoFish = !st.autoFish; if (st.autoFish && !UK.fishing()) UK.fish(); MD.bus.emit('ultrakill:fish', { auto: true }); return st.autoFish; },
    allFish() { return UK.ready() && CF().fish.every(f => (UK.st().fishLog[f.id] || 0) > 0); },

    /* ---------- The Terminal's bestiary (part 2) ---------- */
    /** 0 = never met (???), 1 = encountered, 2 = full entry (75% analysis). */
    entryLevel(id) {
      const a = MD.sage.analysis(id), k = MD.state.stats.killsBy[id] || 0;
      if (a >= 75) return 2;
      return a > 0 || k > 0 ? 1 : 0;
    },
    /** Where an enemy of Hell is met: its layers, or the raid it guards. */
    whereFound(id) {
      const out = [];
      for (const z of MD.data.realms.ultrakill.zones) if (z.boss === id || (z.pool || []).some(p => p.enemy === id)) out.push(z.name + (z.boss === id ? ' (boss)' : ''));
      for (const r in MD.data.raids) { const R = MD.data.raids[r]; if (R.realm === 'ultrakill' && R.phases.some(ph => ph.enemy === id)) out.push(R.name + ' (raid)'); }
      return out;
    },
    bestiary() { return (MD.data.ultrakillEnemies || []).map(id => ({ id, def: MD.data.enemies[id], level: UK.entryLevel(id), kills: MD.state.stats.killsBy[id] || 0, analysis: MD.sage.analysis(id) })); },
    mods() {
      const out = {}; if (!UK.ready() || !UK.inRealm()) return out;
      if (MD.abilities.owned('bloodEngine')) out.lifesteal = 0.025; // Blood Engine: ×1.5 in Hell
      if (UK.pAll()) out.essencePct = CF().pRank.essence;
      return out;
    }
  };

  MD.bus.on('ability:acquired', p => UK.onAcquired(p.id));
  MD.bus.on('combat:spawn', () => { if (UK.ready()) UK.onSpawn(); });
  MD.bus.on('raid:complete', p => {
    if (!UK.ready()) return; const st = UK.st();
    if (p.id === 'minosPrime' && !st.minos) { st.minos = true; MD.log('💀 "Weak." Minos Prime falls. Your arms work in every realm now, weapons switch variants anywhere, and the style meter follows you (20% of the bonus).', 'level'); MD.stats.invalidate(); }
    if (p.id === 'v2Rematch') st.flags.v2Rematch = true;
    { const r = MD.data.raids[p.id]; if (r && r.realm === 'ultrakill' && UK.difficulty().id === 'brutal') st.flags.brutalRaid = true; }
  });
  MD.bus.on('realm:unlocked', p => { if (p.id === 'ultrakill' && MD.state.codes !== undefined) { /* nothing */ } });
  // A new zone (or realm) starts the meter from zero, like a new level in ULTRAKILL
  MD.bus.on('zone:changed', () => { if (UK.ready() && UK.st().style > 0) { UK.st().style = 0; lastRank = 0; MD.bus.emit('ultrakill:rank', { rank: 0 }); } });
  MD.bus.on('state:loaded', () => { hard = []; lastRank = 0; UK.eatCd = 0; });
  // Mankind Is Dead: count the Hellblood you spend, wherever it goes
  const baseSpend = MD.resources.spendItem;
  MD.resources.spendItem = function (id, n) { const ok = baseSpend.apply(this, arguments); if (ok && id === 'hellBlood' && UK.ready()) UK.st().bloodSpent = (UK.st().bloodSpent || 0) + (n || 1); return ok; };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.guard', 100, 'ultrakill.preHit', h => !MD.ultrakill.preHit(h.en, h.opts)); // the Apostle's teleport, Geryon's Emerald Barrier
    C.rule('hit.damage', 1800, 'ultrakill', h => { h.dmg *= MD.ultrakill.dealMult(h.en, h.opts); }); // coin, Slam Storage, overheat, Last Stand
    C.rule('attack.avoid', 500, 'ultrakill.parry', a => !a.hidden && MD.ultrakill.parry(a.en, a.label, a.mult)); // Feedbacker
    C.rule('attack.def', 100, 'ultrakill.primes', a => { a.defMult *= MD.ultrakill.defMult(a.en); }); // Primes hit through DEF
    C.rule('attack.taken', 300, 'ultrakill.hardDamage', a => MD.ultrakill.onHitTaken(a.dmg, a.s)); // Hard Damage, the meter drains
    C.rule('step.regen', 200, 'ultrakill', t => { t.mult *= MD.ultrakill.regenMult(); });
    C.rule('step.allies', 900, 'ultrakill', t => { if (t.en.hp > 0) MD.ultrakill.combatTick(t.dt, t.en); }); // swords, orbs, Last Stand, V2's retreat
    C.rule('charge.windup', 100, 'ultrakill.mustDie', t => { t.mult *= MD.ultrakill.windupMult(); }); // ULTRAKILL MUST DIE: shorter wind-ups
    C.rule('spawn.mult', 200, 'ultrakill.difficulty', c => { c.mult *= MD.ultrakill.enemyMult(); }); // Hell's difficulty and ULTRAKILL MUST DIE
    C.rule('victory.start', 400, 'ultrakill.style', v => MD.ultrakill.rewardStart(v.en)); // the style meter multiplies Essence and XP
    C.rule('victory.kill', 600, 'ultrakill', v => MD.ultrakill.onVictory(v.en, C.rt.fight.elapsed));
    C.rule('cast.block', 400, 'ultrakill.arms', c => !!(c.d.arm && !MD.ultrakill.armUsable())); // arms work outside Hell only after Minos Prime
    C.rule('cast.blocked', 100, 'ultrakill.niceTry', c => !!MD.ultrakill.blocksCast(c.id)); // Sisyphus Prime: "NICE TRY!"
    C.rule('cast.before', 100, 'ultrakill.style', c => { MD.ultrakill.onCast(c.id); C.rt.ukCoinFresh = true; }); // style; a fresh coin waits for the next hit
    C.rule('cast.after', 100, 'ultrakill.coin', () => { C.rt.ukCoinFresh = false; });
    C.rule('stun.interrupted', 100, 'ultrakill.style', () => MD.ultrakill.onInterrupt());
    C.rule('autocast.decide', 100, 'ultrakill', c => { const u = MD.ultrakill.shouldAutoCast(c.id, c.en); if (u !== null) { c.v = u; return true; } }); // parry timing, Slam Storage, arms
    C.rule('hit.dealt', 400, 'ultrakill.bloodIsFuel', h => { if (h.opts.basic) MD.ultrakill.onBasicHit(h.dmg); });
    C.rule('hit.dealt', 500, 'ultrakill.overheat', h => MD.ultrakill.onDealt(h.en, h.dmg)); // Geryon
  }
})(window.MD);

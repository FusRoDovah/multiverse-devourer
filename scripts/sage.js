/* sage.js — Great Sage: enemy analysis tiers, research projects, combat advice, Sage levelling. */
(function (MD) {
  'use strict';
  const N = MD.num;

  const S = MD.sage = {
    /** Research about a secret realm you have not found yet (its realm tag or a realm requirement): shown as ???. */
    spoiler(id) { const r = MD.data.research[id]; if (!r || MD.sage.has(id)) return false;
      if (r.realm && MD.realms.secretHidden(r.realm)) return true; return (r.needs || []).some(q => q.type === 'realm' && MD.realms.secretHidden(q.realm)); },
    TIERS: [0, 25, 50, 75, 100],
    TIER_TEXT: ['Unknown', 'Basic stats (approximate)', 'Exact stats, weaknesses & resistances', 'Mechanics & absorption requirements', 'Complete: hidden insight, bonus damage'],
    FOCUS_COST: 5, FOCUS_CD: 8, FOCUS_AMOUNT: 15,

    xpToLevel(l) { return Math.floor(40 * Math.pow(1.9, l - 1)); },
    has(researchId) { return !!MD.state.sage.research.done[researchId]; },
    /** Level of a repeatable research project (0 if never completed). */
    rlevel(id) { return (MD.state.sage.research.levels || {})[id] || 0; },
    cost(id) { const r = MD.data.research[id]; return r.repeatable ? Math.ceil(r.cost * Math.pow(r.repeatable.growth, S.rlevel(id))) : r.cost; },
    time(id) { const r = MD.data.research[id]; return r.repeatable ? r.time * Math.pow(r.repeatable.timeGrowth, S.rlevel(id)) : r.time; },
    needsStatus(id) { return MD.evolution.checkAll(MD.data.research[id].needs || []); },

    analysis(enemyId) { return MD.state.sage.analysis[enemyId] || 0; },
    tier(enemyId) { const a = S.analysis(enemyId); let t = 0; while (t < 4 && a >= S.TIERS[t + 1]) t++; return t; },
    analysisMult() { const s = MD.stats.get(); return (1 + 0.2 * (MD.state.sage.level - 1)) * (1 + s.analysisPct) * (MD.evolution.ciel() ? 3 : MD.evolution.raphael() ? 2 : 1); },

    /** Great Sage replicates skills of sapient beings it has fully understood. */
    copyCheck(enemyId) {
      const e = MD.data.enemies[enemyId], cp = e && e.copy;
      if (cp && S.analysis(enemyId) >= cp.analysis && !MD.abilities.owned(cp.ability)) MD.abilities.acquire(cp.ability, 'replicated by analysing ' + e.name);
    },
    /** Add analysis to an enemy. base is in percentage points before multipliers. */
    analyze(enemyId, base) {
      const st = MD.state, before = S.analysis(enemyId);
      if (before >= 100) { S.copyCheck(enemyId); return 0; } // a skill missed earlier is still replicated
      const gain = Math.min(100 - before, base * S.analysisMult());
      st.sage.analysis[enemyId] = before + gain;
      const tb = S.tierOf(before), ta = S.tier(enemyId);
      MD.resources.add('research', gain * 0.1 * (1 + MD.stats.get().researchPct), 'analysis'); // Research Data bonuses apply to analysis too
      S.copyCheck(enemyId);
      S.addXp(gain * 0.5);
      MD.abilities.gainMastery('greatSage', gain * 0.05);
      if (ta > tb) {
        const e = MD.data.enemies[enemyId];
        MD.log('Great Sage: ' + e.name + ' analysis ' + S.TIERS[ta] + '% — ' + S.TIER_TEXT[ta] + '.', 'sage');
        MD.bus.emit('sage:tier', { enemyId, tier: ta });
      }
      return gain;
    },
    tierOf(a) { let t = 0; while (t < 4 && a >= S.TIERS[t + 1]) t++; return t; },

    /** Sage XP that analysis has given: 0.5 per analysis point. The bestiary is never reset, so this is never lost. */
    analysisXp(sg) { sg = sg || MD.state.sage; let t = 0; for (const k in sg.analysis) t += sg.analysis[k] || 0; return t * 0.5; },
    /** Total Sage XP behind a level + xp. */
    totalXp(sg) { sg = sg || MD.state.sage; let t = sg.xp || 0; for (let l = 1; l < sg.level; l++) t += S.xpToLevel(l); return t; },
    /** Great Sage remembers its bestiary: if its level is below what the analysed entries are worth (after a reincarnation,
     *  or an old save that reincarnated before this), raise it to that level. Never lowers. Returns levels gained. */
    recall(sg) {
      sg = sg || MD.state.sage; const need = S.analysisXp(sg);
      if (S.totalXp(sg) >= need) return 0;
      let lvl = 1, xp = need; while (xp >= S.xpToLevel(lvl)) { xp -= S.xpToLevel(lvl); lvl++; }
      const gained = lvl - sg.level; sg.level = lvl; sg.xp = xp;
      return gained;
    },

    addXp(amount) {
      const sg = MD.state.sage; sg.xp += amount;
      while (sg.xp >= S.xpToLevel(sg.level)) {
        sg.xp -= S.xpToLevel(sg.level); sg.level++;
        MD.stats.invalidate();
        MD.log('Great Sage reached level ' + sg.level + '. Analysis and research are faster.', 'level');
        MD.bus.emit('sage:level', { level: sg.level });
      }
    },

    /* ---------- Research ---------- */
    researchSpeed() { return (1 + 0.1 * (MD.state.sage.level - 1)) * (MD.evolution.ciel() ? 2 : MD.evolution.raphael() ? 1.5 : 1) * (1 + MD.stats.get().researchSpeedPct); },
    slotCount() { return MD.evolution.ciel() ? 3 : MD.evolution.raphael() ? 2 : 1; },
    queueMax() { return S.has('researchQueue') ? 3 : 0; },
    /** Great Sage level a project needs. Realm projects are capped at REALM_SAGE_CAP: Sage XP grows ×1.9 per level, so the
        old 18–30 gates of the later realms were out of reach (Sage Lv 17 at the end of the main realms in the balance bot's
        48 h run); those projects stay gated by their realm and the previous realm's project. World Lines keep their levels. */
    REALM_SAGE_CAP: 16,
    sageReq(id) { const r = MD.data.research[id]; return r.realm ? Math.min(r.sage || 1, S.REALM_SAGE_CAP) : r.sage || 1; },
    researchState(id) {
      const r = MD.data.research[id], R = MD.state.sage.research, sg = MD.state.sage;
      if (R.done[id]) return 'done';
      if (R.slots.some(x => x.id === id)) return 'active';
      if (R.queue.indexOf(id) >= 0) return 'queued';
      if (sg.level < S.sageReq(id)) return 'lockedSage';
      if (r.req.some(q => !R.done[q] && !R.slots.some(x => x.id === q) && R.queue.indexOf(q) < 0)) return 'lockedReq';
      if (r.needs && !S.needsStatus(id).ok) return 'lockedNeeds';
      return 'available';
    },
    freeSlot() { return MD.state.sage.research.slots.length < S.slotCount(); },
    /** Can start now (free slot, prerequisites done) or queue (queue space; prerequisites may still be running). */
    canStart(id) {
      const r = MD.data.research[id], R = MD.state.sage.research;
      if (S.researchState(id) !== 'available' || !MD.resources.canAfford('research', S.cost(id))) return false;
      const reqDone = r.req.every(q => R.done[q]);
      if (S.freeSlot() && reqDone) return true;
      return R.queue.length < S.queueMax();
    },
    start(id) {
      if (!S.canStart(id)) return false;
      const r = MD.data.research[id], R = MD.state.sage.research, cost = S.cost(id);
      MD.resources.spend('research', cost);
      if (S.freeSlot() && r.req.every(q => R.done[q])) {
        R.slots.push({ id, progress: 0, time: S.time(id), cost });
        MD.log('Great Sage began researching ' + r.name + '.', 'sage');
      } else {
        R.queue.push(id);
        MD.log(r.name + ' queued.', 'sage');
      }
      MD.bus.emit('research:changed');
      return true;
    },
    /** Cancel an active project (50% refund) or a queued one (full refund). */
    cancel(id) {
      const R = MD.state.sage.research, r = MD.data.research[id];
      const qi = R.queue.indexOf(id);
      if (qi >= 0) { R.queue.splice(qi, 1); MD.resources.add('research', S.cost(id)); MD.log(r.name + ' removed from the queue (refunded).', 'warn'); }
      else {
        const si = R.slots.findIndex(x => x.id === id); if (si < 0) return false;
        const paid = R.slots[si].cost || S.cost(id);
        R.slots.splice(si, 1); MD.resources.add('research', paid * 0.5);
        MD.log('Research cancelled. 50% of the Research Data was recovered.', 'warn');
        // queued projects that depended on it go back to the pool, refunded
        for (const q of R.queue.slice()) if (MD.data.research[q].req.indexOf(id) >= 0) S.cancel(q);
        S.fillSlots();
      }
      MD.bus.emit('research:changed');
      return true;
    },
    /** Move queued projects into free slots when their prerequisites are done. */
    fillSlots() {
      const R = MD.state.sage.research;
      for (let i = 0; i < R.queue.length && S.freeSlot(); i++) {
        const id = R.queue[i];
        if (MD.data.research[id].req.every(q => R.done[q])) {
          R.queue.splice(i, 1); i--;
          R.slots.push({ id, progress: 0, time: S.time(id), cost: S.cost(id) });
          MD.log('Great Sage began queued research: ' + MD.data.research[id].name + '.', 'sage');
          MD.bus.emit('research:changed');
        }
      }
    },
    /** Advance research by dt seconds. Returns ids completed. */
    tickResearch(dt) {
      const sg = MD.state.sage, R = sg.research, done = [];
      if (!R.slots.length) { if (R.queue.length) S.fillSlots(); return done; }
      for (const act of R.slots.slice()) {
        const r = MD.data.research[act.id], total = act.time || S.time(act.id);
        act.progress += dt * S.researchSpeed();
        if (act.progress >= total) {
          R.slots.splice(R.slots.indexOf(act), 1);
          if (r.repeatable) { R.levels[act.id] = S.rlevel(act.id) + 1; }
          else R.done[act.id] = true;
          S.addXp(Math.min(act.cost || r.cost, 400 * Math.pow(1.5, MD.state.sage.level)) * (r.repeatable ? 0.2 : 0.5));
          MD.stats.invalidate();
          MD.log('Research complete: ' + r.name + (r.repeatable ? ' (level ' + R.levels[act.id] + ')' : '') + '.', 'sage');
          S.onResearchDone(act.id);
          MD.bus.emit('research:done', { id: r.id });
          done.push(r.id);
        }
      }
      if (done.length) { S.fillSlots(); MD.bus.emit('research:changed'); }
      return done;
    },

    /** Special effects of finishing a project (abilities, quest steps). */
    onResearchDone(id) {
      if (id === 'bodyDouble') MD.abilities.acquire('duplicate', 'Great Sage research');
      if (id === 'seal2') { MD.abilities.acquire('stormBlessing', 'the Storm Dragon\'s seal'); MD.log('A voice rumbles from inside the seal: "Kwahahaha! You are an interesting one, little slime!"', 'sage'); }
      if (id === 'seal3') { MD.abilities.acquire('blackLightning', 'the freed Storm Dragon'); MD.state.flags.veldoraFreed = true; MD.log('The Unlimited Imprisonment shatters. The Storm Dragon is free — and he calls you friend.', 'level'); MD.bus.emit('veldora:freed'); }
    },

    /* ---------- Combat advice ---------- */
    advise(fight) {
      const out = [];
      if (!fight || !fight.enemy) {
        out.push({ k: 'info', t: 'Awaiting the next encounter.' });
        return out;
      }
      const en = fight.enemy, e = en.def, t = S.tier(e.id), st = MD.state, s = MD.stats.get();
      const owned = id => MD.abilities.owned(id);
      const equipped = id => st.loadout.indexOf(id) >= 0 || st.stand === id || st.hero === id;
      const abilityName = id => MD.data.abilities[id].name;
      const ownedActives = Object.keys(st.abilities).filter(id => MD.data.abilities[id].active && !MD.data.abilities[id].stand && !MD.data.abilities[id].servant && !st.abilities[id].mergedInto);

      if (t === 0) out.push({ k: 'info', t: 'Insufficient data on ' + e.name + '. Analysis continues with every encounter. Focus Analysis speeds it up.' });
      if (MD.tes.madgod()) out.push({ k: 'info', t: '🧀 ' + MD.tes.cheeseTip() }); // your other adviser
      { const x = MD.tes.tip(fight); if (x) out.push(x); } // the house rule you are standing in (The Elder Scrolls): about the place, not the enemy

      if (t >= 2) {
        const weak = Object.keys(e.affinity).filter(el => e.affinity[el] > 1);
        for (const el of weak) {
          const have = ownedActives.filter(id => MD.data.abilities[id].active.element === el);
          if (have.length) out.push({ k: equipped(have[0]) ? 'good' : 'tip', t: 'Weak to ' + MD.data.elements[el].name + '. ' + (equipped(have[0]) ? abilityName(have[0]) + ' is equipped.' : 'Equip ' + abilityName(have[0]) + '.') });
          else out.push({ k: 'tip', t: 'Weak to ' + MD.data.elements[el].name + ', but you have no ' + MD.data.elements[el].name.toLowerCase() + ' ability yet.' });
        }
        const res = Object.keys(e.affinity).filter(el => e.affinity[el] < 1);
        if (res.length) out.push({ k: 'warn', t: 'Resists ' + res.map(el => MD.data.elements[el].name + (e.affinity[el] === 0 ? ' (immune)' : '')).join(', ') + '.' });
        const fe = MD.combat.rt.fight && MD.combat.rt.fight.enemy && MD.combat.rt.fight.enemy.id === e.id ? MD.combat.rt.fight.enemy : null;
        const armorNow = fe ? fe.armor : e.def * ((MD.combat.zone() && MD.combat.zone().mult) || 1);
        if (armorNow >= 0.5 * s.atk) out.push({ k: owned('poisonBreath') || owned('steelThread') ? 'tip' : 'warn', t: 'Heavy armour: it blocks ' + (armorNow / (s.atk + armorNow) >= 0.99 ? 'nearly all' : 'about ' + Math.round(100 * armorNow / (s.atk + armorNow)) + '%') + ' of your basic hits. ' + (owned('poisonBreath') || owned('steelThread') ? 'Poison and Steel Thread bypass it.' : 'Poison or armour-piercing skills would help.') });
      }
      if (t >= 3) {
        const tr = e.traits;
        if (tr.evasion) out.push({ k: s.accuracy > 0 ? 'good' : 'tip', t: 'Evades ' + MD.fmtPct(tr.evasion) + ' of attacks. ' + (s.accuracy > 0 ? 'Your accuracy offsets ' + MD.fmtPct(Math.min(tr.evasion, s.accuracy)) + '.' : 'Accuracy (Sense Heat) counters this.') });
        if (tr.charge) {
          const counters = ownedActives.filter(id => (MD.data.abilities[id].active.tags || []).some(g => g === 'interrupt' || g === 'dodge'));
          const eq = counters.filter(equipped), more = counters.filter(id => !equipped(id));
          const list = eq.length ? eq.map(abilityName).join(' or ') + ' (equipped)' : more.slice(0, 3).map(abilityName).join(', ') + (more.length > 3 ? ' or ' + (more.length - 3) + ' more' : '');
          out.push({ k: eq.length ? 'good' : counters.length ? 'tip' : 'warn', t: 'Telegraphs ' + tr.charge.name + ' (×' + tr.charge.mult + ' damage) every ' + tr.charge.every + ' attacks. ' + (counters.length ? 'Answer it with ' + list + '.' : 'Stun it or dodge it — you have no counter yet.') });
        }
        if (tr.enrage) out.push({ k: 'tip', t: 'Frenzies below ' + MD.fmtPct(tr.enrage.below) + ' health. ' + (owned('coercion') ? 'Coercion suppresses it.' : 'Burst it down quickly.') });
        if (tr.aura) { const ae = tr.aura.element || 'fire', an = (MD.data.elements[ae] || { name: ae }).name; out.push({ k: (s.resist[ae] || 0) > 0 ? 'tip' : 'warn', t: an + ' aura damages you every second. ' + ((s.resist[ae] || 0) > 0 ? 'Your ' + an.toLowerCase() + ' resistance (' + MD.fmtPct(s.resist[ae]) + ') reduces it.' : an + ' resistance would help.') }); }
        if (tr.onHit) out.push({ k: 'tip', t: 'Its attacks can inflict ' + MD.data.statuses[tr.onHit.status].name + ' (' + MD.fmtPct(tr.onHit.chance) + ').' });
        if (tr.reform) out.push({ k: 'warn', t: 'Reforms unless finished with ' + MD.data.elements[tr.reform.element].name + '. Save a ' + MD.data.elements[tr.reform.element].name.toLowerCase() + ' attack for the final blow.' });
        if (tr.deadline) out.push({ k: 'bad', t: (tr.deadline.curse ? 'Death curse: ' : 'Time limit: ') + tr.deadline.sec + 's. ' + (tr.deadline.curse ? 'Curse Ward and cursed armour extend it.' : 'Burst damage matters.') });
        if (tr.barrier) out.push({ k: owned('explosion') ? 'tip' : 'warn', t: 'Magic barrier: only a single hit of ' + tr.barrier.minMult + '× ATK or more breaks it. ' + (owned('explosion') ? 'Explosion will do it.' : 'You need a colossal attack.') });
        if (tr.flee) out.push({ k: 'tip', t: 'Flees after ' + tr.flee.after + 's. Kill it fast.' });
        if (tr.thief) out.push({ k: 'warn', t: 'Steals ' + MD.fmtPct(tr.thief.pct) + ' of your Essence per hit. Defeat it (or Steal) to get it back.' });
        if (tr.stealItem) out.push({ k: owned('steal') ? 'good' : 'tip', t: 'Carries something stealable: ' + MD.data.equipment[tr.stealItem.equip].name + '. ' + (tr.stealItem.completes ? 'Stealing it ends the fight.' : '') });
        if (tr.devour) out.push({ k: 'warn', t: 'Devours fallen allies to heal and grow stronger. Keep auto-absorb on so Predator eats the corpses first.' });
        if (tr.magicImmunity) out.push({ k: 'warn', t: 'Magic immunity: nullifies tier ' + tr.magicImmunity.maxTier + ' and below' + (s.tierBonus ? ' (your effective tier is +' + s.tierBonus + ')' : '') + '. Use physical skills or higher-tier magic.' });
        if (tr.undying) out.push({ k: 'tip', t: 'Undying: survives its first killing blow at 1 HP.' });
        if (tr.fearAura) out.push({ k: s.mindProtection >= 1 ? 'good' : 'bad', t: 'Fear aura every ' + tr.fearAura.every + 's. ' + (s.mindProtection >= 1 ? 'Your mind is protected.' : 'Research Mental Fortitude or wear a mind-protection amulet.') });
        if (tr.drain) out.push({ k: 'warn', t: 'Heals for ' + MD.fmtPct(tr.drain.pct) + ' of the damage it deals.' });
        if (tr.charge && tr.charge.instantDeath) out.push({ k: s.deathResist >= 1 ? 'good' : 'bad', t: tr.charge.name + ' is INSTANT DEATH. ' + (s.deathResist >= 1 ? 'Death Ward protects you.' : 'Interrupt or dodge it, carry Undying, or research Death Ward.') });
        if (tr.unseen) out.push({ k: s.spiritSight >= 1 ? 'good' : 'warn', t: 'Unseen attacks: they cannot be dodged' + (s.spiritSight >= 1 ? ' — but Spirit Sight lets you see them.' : ', and its charges stay invisible until 75% analysis (or Spirit Sight).') });
        if (tr.curse) out.push({ k: 'bad', t: 'Each bite may leave a Curse Mark; at ' + Math.floor(tr.curse.limit * (1 + s.curseTime)) + ' marks the curse kills. ' + (s.curseCleansing ? 'Curse Cleansing makes them fade.' : 'Curse Ward raises the limit; Curse Cleansing research makes them fade.') });
        if (tr.possession) out.push({ k: MD.sage.analysis(e.id) >= 100 ? 'good' : 'warn', t: 'Possession: jumps to another body ' + (tr.possession.times === 1 ? 'once' : tr.possession.times + ' times') + ' when killed. ' + (MD.sage.analysis(e.id) >= 100 ? 'Fully analysed — Great Sage will point out the true body.' : 'Full analysis reveals the true body.') });
        if (tr.charge && tr.charge.erase) out.push({ k: 'bad', t: tr.charge.name + ' erases your buffs, mana and cooldowns if it lands. Interrupt or dodge it.' });
        if (MD.combat.insight(e.id) > 0) out.push({ k: 'good', t: 'Insight ' + MD.combat.insight(e.id) + ': you hit it ' + (6 * MD.combat.insight(e.id)) + '% harder and take ' + (6 * MD.combat.insight(e.id)) + '% less.' });
        if (tr.standUser) out.push(MD.state.stand ? { k: 'good', t: 'A Stand user. Your Stand lets you see and hit theirs at full strength.' } : { k: 'warn', t: 'A Stand user: without a Stand of your own you deal half damage and cannot see its attacks. Fully analyse a Stand user to copy their Stand.' });
        if (tr.charge && tr.charge.timeStop) out.push({ k: 'warn', t: tr.charge.name + ' stops time: interrupt the wind-up, or you are frozen for ' + tr.charge.timeStop + 's.' + (MD.state.stand === 'theWorld' ? ' The World lets you move in stopped time.' : '') });
        if (e.copy) out.push({ k: 'tip', t: 'Its skill can be replicated at ' + e.copy.analysis + '% analysis: ' + MD.data.abilities[e.copy.ability].name + '.' });
        if (tr.counter) out.push({ k: 'warn', t: 'Parries ' + MD.fmtPct(tr.counter.chance) + ' of your basic attacks and answers with ×' + tr.counter.mult + '. Skills are never parried.' });
        if (tr.unstoppable) out.push({ k: 'bad', t: 'Unstoppable: no crowd control works (stun, slow, time stop, freeze, fear, blind, weaken, interrupts, Steal). Only dodging helps' + (tr.cracker ? ' — or a Deer Cracker.' : '.') });
        if (tr.crackerOnly) out.push({ k: 'bad', t: 'Invincible: takes no damage at all unless Calmed by a Deer Cracker. Do not Serious Punch her while she eats.' });
        if (tr.cracker) out.push({ k: MD.resources.itemCount('deerCracker') > 0 ? 'good' : 'warn', t: 'Offer a Deer Cracker when it winds up and it is Calmed instead (cannot act, takes ×3 damage). ' + (MD.resources.itemCount('deerCracker') > 0 ? 'You carry ' + MD.resources.itemCount('deerCracker') + '.' : 'You have none.') });
        if (tr.trashBeast) out.push({ k: 'warn', t: 'Trash Beast: your basic attacks deal half damage. Skills hit it normally.' });
        if (tr.domain) { const sd = s.simpleDomain || 0, own = MD.state.loadout.concat([MD.state.stand, MD.state.hero]).some(id => id && MD.data.abilities[id] && MD.data.abilities[id].active && (MD.data.abilities[id].active.tags || []).includes('domain'));
          out.push({ k: own || sd >= 1 ? 'tip' : 'bad', t: 'Domain Expansion (' + tr.domain.name + ') every ' + tr.domain.every + ' s for ' + tr.domain.dur + ' s: sure-hit attacks ×' + tr.domain.mult + '. ' + (own ? 'Open your own domain to collapse it.' : 'Equip a domain to answer it.') + (sd > 0 ? ' Simple Domain ' + Math.round(100 * Math.min(1, sd)) + '%' + (sd >= 1 ? ' — you can even dodge inside it.' : ' softens it.') : ' Simple Domain would soften it.') }); }
        if (MD.abyss.inRealm()) { const d = MD.abyss.depth(), l = MD.abyss.level(), r = MD.abyss.resist(), c = MD.data.abyssConfig;
          if (l) out.push({ k: 'bad', t: 'The strain of ascending (layer ' + l + '): −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP for ' + MD.fmtTime(MD.abyss.left()) + (MD.abyss.numb() ? '; your senses are gone — no telegraphs' : MD.abyss.bleeding() ? '; you are bleeding' : '') + '. Going deeper does not hurt.' });
          else if (d > 1) out.push({ k: r >= 1 ? 'good' : 'tip', t: 'Layer ' + d + ': +' + Math.round(100 * c.lootPerLayer * d) + '% Essence and materials. ' + (r >= 1 ? 'The curse cannot touch you.' : 'Climbing up from here costs −' + MD.fmtPct(c.strainPerLayer * d * (1 - r)) + ' damage and max HP for ' + MD.fmtTime(c.strainSec * d * (1 - r)) + (d >= c.numbFrom ? ' and your senses' : d >= c.bleedFrom ? ' and blood' : '') + '.') }); }
        if (MD.diaries.active()) { const s = MD.diaries.season(); out.push({ k: 'good', t: s.icon + ' ' + s.name + ' in Tempest: ' + s.desc + ' Next season in ' + MD.fmtTime(MD.diaries.left() / 1000) + '.' }); }
        if ((MD.realms.has('foolsWorld') || MD.realms.has('muscles')) && !MD.tower.active() && MD.stats.get().archmage)
          out.push({ k: 'bad', t: 'Glass Archmage leaves your fists empty — and this realm runs on fists. Consider another primary path here (Evolution).' });
        if ((MD.realms.has('foolsWorld') || MD.realms.has('muscles')) && !MD.tower.active() && MD.evolution.nodes('brawler') > 0 && !MD.evolution.pathOf('brawler'))
          out.push({ k: 'tip', t: 'Your Brawler nodes are dormant — this realm rewards fists. Put Brawler on a path (Evolution).' });
        if (MD.fool.active()) { const lo = MD.state.loadout.filter(Boolean), mg = lo.filter(id => MD.fool.isMagic(id)).length;
          out.push({ k: mg === lo.length && lo.length ? 'bad' : 'tip', t: 'The Fool\'s World: a third of every fight is sealed — magic waits, fists hit +' + Math.round(100 * MD.data.foolConfig.fist) + '%.' + (mg === lo.length && lo.length ? ' Your loadout is all magic: add a physical skill.' : '') + (en.def.traits.caster ? ' This enemy is a caster: its spells fizzle while sealed.' : '') }); }
        if (MD.shield.active()) out.push({ k: 'tip', t: 'Legendary Shield: your own hits deal only 10% here. You take −30% damage, answer every hit with a ×' + MD.shield.counterMult().toFixed(1) + ' ATK counter, and Raphtalia and Filo fight for you. Defence and counters win here — shield forms (' + MD.shield.forms().length + ') raise the counter.' });
        if (MD.kaguya.active()) out.push(MD.kaguya.quiet() ? { k: 'tip', t: 'Nobody is watching on the Moon: no fan bonus, no Encore — but +50% Essence and XP.' }
          : { k: MD.state.loadout.filter(Boolean).length > 1 ? 'tip' : 'warn', t: 'You are live as "' + MD.kaguya.rank().name + '" (' + MD.fmt(MD.state.kaguya.fans) + ' fans). Mix your skills: repeating one bores the chat, and a good show earns fans even if you lose.' + (en.id === 'lunarEnvoy' ? ' Interrupt Silence, or the hype is gone.' : '') });
        if (MD.gintama.active()) { const a = MD.gintama.arc(), d = MD.gintama.def();
          out.push({ k: a === 'serious' ? 'warn' : a === 'comedy' ? 'good' : 'tip', t: d.icon + ' ' + d.name + ': ' + d.desc + ' ' + MD.state.gintama.left + ' more wins until the next episode.' + (a === 'parody' ? ' Bring skills from other worlds.' : '') }); }
        if (MD.alchemy.active()) { const k = MD.alchemy.stone() ? null : MD.alchemy.material();
          out.push(MD.alchemy.stone() ? { k: 'good', t: 'Equivalent Exchange: the Philosopher\'s Stone pays for every cast (+50% damage). It is made of people. It does not complain.' }
            : k ? { k: 'good', t: 'Equivalent Exchange: skills cost no mana here; each cast is paid with ' + MD.data.items[k].name + ' (you have ' + MD.fmt(MD.resources.itemCount(k)) + ') and hits +50% harder.' }
            : { k: 'bad', t: 'Equivalent Exchange: you have no material to pay with — every skill costs double mana here. Absorb something.' }); }
        if (MD.quartet.active()) { const w = MD.quartet.worlds(), all = MD.data.quartetConfig.worlds, miss = all.filter(r => !w.includes(r));
          out.push({ k: w.length >= 3 ? 'good' : w.length >= 2 ? 'tip' : 'warn', t: 'Band Together! ' + w.length + '/4 worlds in your loadout (' + (w.length ? '+' : '') + Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1)) + '% damage here).' + (miss.length ? ' Missing: ' + miss.map(r => MD.data.realms[r].name).join(', ') + ' — equip a skill from there.' : ' All four: +30% XP and Essence too.') }); }
        if (MD.saiki.active()) { const a = MD.saiki.attention(); out.push({ k: a >= 100 ? 'bad' : a >= 60 ? 'warn' : 'good', t: 'Attention ' + Math.round(a) + '%: ' + (a >= 100 ? 'everyone noticed you (−50% damage). Lie low; it calms down by itself.' : '+' + Math.round(100 * MD.data.saikiConfig.dmg * (1 - MD.saiki.step() / 100)) + '% damage here. Quick wins and burst skills draw attention — slow, quiet wins keep you strong.') }); }
        if (tr.manaReader) out.push(MD.realms.has('manaSuppression') && !MD.tower.active() ? { k: 'good', t: 'A demon that judges you by your mana: it underestimates you (−' + Math.round(100 * MD.data.manaSuppression.unaware) + '% damage) until your first spell, and that spell hits ×' + MD.data.manaSuppression.release + ' and shocks it. Open with your strongest skill.' } : { k: 'info', t: 'It judges others by their mana.' });
        if (tr.wand) out.push(MD.realms.has('muscles') ? { k: 'good', t: 'A caster: each basic hit has a ' + Math.round(100 * MD.data.musclesConfig.wandSnap) + '% chance to snap its wand (−40% damage).' } : { k: 'info', t: 'A caster with a wand. In a world of muscles, wands snap.' });
        if (e.arise && MD.data.namedShadows[e.arise]) { const nm = MD.data.namedShadows[e.arise], have = MD.state.shadows && MD.state.shadows.named[e.arise]; out.push({ k: have ? 'good' : 'tip', t: have ? 'Its shadow already serves you as ' + nm.name + '.' : 'Defeat it here and its shadow may rise as a named shadow (' + MD.data.shadowConfig.tries + ' tries of ' + Math.round(100 * MD.data.shadowConfig.namedChance) + '%).' }); }
        if (e.taste && MD.data.tastes[e.taste] && MD.realms.has('dungeonHunger')) out.push({ k: 'info', t: 'Senshi: ' + MD.data.tastes[e.taste].name.toLowerCase() + ' (' + MD.data.tastes[e.taste].text + '). It goes in the pot.' });
        if (tr.diablosDrop) out.push({ k: 'tip', t: 'Drinks a Drop of Diablos below ' + MD.fmtPct(tr.diablosDrop.below) + ' health and heals ' + MD.fmtPct(tr.diablosDrop.heal) + '. Have it stunned at that moment and the vial shatters.' });
        if (tr.fear) out.push({ k: s.fearResist > 0 ? 'tip' : 'warn', t: 'Its hits can inflict Fear Erosion (' + MD.fmtPct(tr.fear.chance) + '): −5% damage per stack.' + (s.fearResist > 0 ? ' Your fear resistance lowers the chance.' : '') });
        if (tr.regen) out.push({ k: 'tip', t: 'Regenerates ' + MD.fmtPct(tr.regen, 0) + ' health per second. Sustained damage beats it.' });
        // Absorption
        const el = MD.predator.eligibility(e.id, null);
        if (e.absorb && el.hard) out.push({ k: 'info', t: el.reasons[0] });
        else if (e.absorb && el.reasons.length) out.push({ k: 'tip', t: 'Absorption: ' + el.reasons.join(' ') });
      }
      if (t >= 4 && e.hidden) out.push({ k: 'good', t: 'Insight: ' + e.hidden });

      // Odds (Sage level 2+)
      if (st.sage.level >= 2 && t >= 1) {
        const odds = MD.combat.estimate(e, fight.zoneMult);
        const label = odds.win ? (odds.margin > 2 ? 'Overwhelming' : odds.margin > 1.3 ? 'Favourable' : 'Narrow') : 'Unfavourable';
        out.push({ k: odds.win ? (odds.margin > 1.3 ? 'good' : 'warn') : 'bad', t: 'Projected outcome: ' + label + '.' + (odds.win ? '' : ' Consider upgrades or an earlier zone.') });
      }
      return out;
    }
  };
})(window.MD);

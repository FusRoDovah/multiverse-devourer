/* scripts/between.js — the final realm, The Space Between (data/between.js).
   - Echoes (realm rule `echoes`): an enemy with trait `echo` carries one realm rule into the fight (en.echoRules); MD.realms.has()
     answers true for it while that enemy is the current fight (MD.between.echoHas), so the original realm's code runs unchanged.
     Zones with `echoes: 2` add a second rule. Stats are recomputed at every spawn here.
   - Mirrors (trait `mirror`): the enemy copies one of your loadout skills as a charged attack (en.mirror).
   - The Graveyard (trait `hunger`): in long fights the void eats your buffs and some mana.
   - The Devourer (trait `devourer: { phase }`, betweenConfig.devourer[phase]): an exact copy of you that has nobody. Its HP is what
     you alone would need `fight` seconds to burn down; it would beat you alone in `fight × lead` seconds. Your party, pups, shadows,
     Command Seals and devouring its skills back are the difference. 40% of its damage comes as its copies of your skills (charged);
     interrupt one and Predator devours it back (gone for the fight, +10% damage to it). Phase options: `seal` (one loadout slot
     sealed for the fight), `behind` (it resists sources it saw in your build a moment ago, refreshed every few seconds; new ones hit
     harder), `race` (analysis race: whoever reads the other first gets +30%), `friends` (allies hit harder), `echoes` (Echo rules).
   - Skills and gear: Echo Step, Mirror Guard (reflect), Last Chapter, Void Hunger (heal on any cut-short charge), Veldora's Echo (roar),
     Imaginary Space (store and release), Parade's Memory, Devour the Multiverse (tag `devour`), Hollow Crown, The First Slime.
   state.between = { copies: { stat: n }, devouredBack, bestDevour, allBack, raceWon, raceLost, echoesSeen: { rule: true }, epilogue }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.betweenConfig;
  const R = () => MD.combat.rt;
  const has = (list, id) => list.some(x => x.id === id);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const BW = MD.between = {
    st() { const s = MD.state.between; return s && typeof s === 'object' ? s : (MD.state.between = { copies: {}, devouredBack: 0, bestDevour: 0, allBack: false, raceWon: 0, raceLost: 0, echoesSeen: {}, epilogue: false }); },
    inRealm() { return !!MD.state && MD.state.realm.current === 'between'; },
    /* ---------- Which worlds are finished (the unlock) ---------- */
    others() { return MD.data.realmOrder.filter(r => r !== 'between' && MD.data.realms[r].implemented); },
    finished(r) { const b = MD.avatars.bossOf(r); return !!b && MD.evolution.bossDefeated(b.boss); },
    finishedCount() { return BW.others().filter(BW.finished).length; },
    allDone() { return !!(MD.state.flags && MD.state.flags.betweenFound) || BW.finishedCount() >= BW.others().length; },
    /** Hunger Itself: every visible achievement, and every achievement of the secret worlds (not lore codes, challenges or other secrets). */
    achievementsLeft() { const A = MD.data.achievements, done = MD.state.achievements.done;
      return Object.keys(A).filter(id => id !== 'hungerItselfWin' && (!A[id].secret || (A[id].realm && MD.data.realms[A[id].realm] && MD.data.realms[A[id].realm].secret)) && !done[id]); },
    /* ---------- Echoes ---------- */
    echoHas(id) { const f = R().fight; const r = f && f.enemy && f.enemy.echoRules; return !!r && r.indexOf(id) >= 0; },
    echoRules() { const f = R().fight; return (f && f.enemy && f.enemy.echoRules) || []; },
    ruleInfo(rule) { const realm = C().rules[rule], R0 = MD.data.realms[realm]; const m = (R0.modifiers || []).find(x => x.id === rule) || { name: rule, desc: '' }; return { realm, realmName: R0.name, name: m.name, desc: m.desc }; },
    onSpawn(en) {
      const tr = en.def.traits, c = C(), f = R().fight, z = MD.combat.zone(), ph = tr.devourer && c.devourer[tr.devourer.phase];
      let rules = [];
      if (tr.echo) rules.push(tr.echo.rule || pick(Object.keys(c.rules)));
      const want = Math.max(rules.length && z && z.echoes && BW.inRealm() && !R().raid && !MD.dungeons.active() ? z.echoes : rules.length, ph && ph.echoes || 0);
      while (rules.length < want) { const r = pick(Object.keys(c.rules)); if (rules.indexOf(r) < 0) rules.push(r); }
      if (rules.length) { en.echoRules = rules; const seen = BW.st().echoesSeen; rules.forEach(r => { seen[r] = true; });
        MD.combat.clog('🔊 Echo — ' + rules.map(r => { const i = BW.ruleInfo(r); return i.name + ' (' + i.realmName + ')'; }).join(' + ') + '.', 'info'); }
      if (rules.length || BW._had) MD.stats.invalidate(); BW._had = rules.length > 0;
      if (tr.mirror) BW.setupMirror(en);
      if (tr.devourer) BW.setupDevourer(en, tr.devourer.phase);
      if (R().raid && R().raid.id === 'paradeOfEnds') { MD.state.player.hp = MD.stats.get().maxHp; MD.combat.clog('🎌 The parade waits until you are ready. The next champion steps forward.', 'info'); }
      f.lc = null; f.done = null;
    },
    /* ---------- Mirrors ---------- */
    sources() { const st = MD.state, out = [];
      for (const id of st.loadout.concat([st.stand, st.hero])) if (id && MD.data.abilities[id] && MD.data.abilities[id].active && out.indexOf(id) < 0) out.push(id);
      const sv = MD.fate.servant(); if (sv && out.indexOf(sv) < 0) out.push(sv); return out; },
    setupMirror(en) {
      const c = C().mirror, ids = MD.state.loadout.filter(id => id && MD.data.abilities[id] && MD.data.abilities[id].active), id = ids.length ? pick(ids) : null;
      const pol = 1 - 0.03 * (MD.state.upgrades.mirrorPolish || 0), m = id ? Math.min(c.max, c.base + c.perMult * MD.abilities.activeInfo(id).mult) : c.base;
      en.mirror = { id, name: id ? MD.abilities.displayName(id) : 'your stance', mult: m * pol, t: 2 };
      MD.combat.clog('🪞 ' + en.name + ' copies ' + en.mirror.name + '.', 'danger');
    },
    /* ---------- The Devourer ---------- */
    /** Your damage per second against a copy of yourself (armour = your DEF), alone (`solo`) or with everyone. */
    dps(solo) { const s = MD.stats.get(), d = { id: '_devourerCopy', name: 'copy', hp: 1, atk: 0, def: s.def, interval: Math.max(0.5, s.interval), element: 'arcane', affinity: {}, traits: {}, boss: true }; // interval: your shield counters count too
      const e = MD.combat.estimate(d, 1, 1, { solo: !!solo }); return e.ttk > 0 && isFinite(e.ttk) ? 1 / e.ttk : Math.max(1, s.atk); },
    setupDevourer(en, phase) {
      const c = C(), P = c.devourer[phase], s = MD.stats.get(), f = R().fight;
      const solo = BW.dps(true), full = BW.dps(false), hc = MD.codes.enemyMult();
      MD.state.player.hp = s.maxHp; // it wants a fair copy: it waits until you stand up again
      en.maxHp = en.hp = solo * P.fight * hc; en.armor = s.def;
      const ie = Math.max(0.5, s.interval); en.speedMult = 1 / ie;
      const eff = s.maxHp / (P.fight * P.lead) * hc, solve = D => (D + Math.sqrt(D * D + 4 * D * s.def)) / 2;
      en.atk = solve(eff * c.basicShare * ie);
      const copies = BW.sources().map(id => ({ key: id, name: MD.abilities.displayName(id) }));
      if (!copies.length) copies.push({ key: '_instinct', name: 'your instincts' });
      f.dv = { phase, copies, n: copies.length, devoured: 0, idx: 0, chargeT: 3, chargeMult: solve(eff * (1 - c.basicShare) * c.chargeEvery) / en.atk, solo, full,
        sealed: null, snap: null, snapT: 0, race: P.race ? { you: 0, it: 0, done: null } : null };
      if (P.seal) { const ids = MD.state.loadout.filter(id => id && MD.data.abilities[id] && MD.data.abilities[id].active); if (ids.length) f.dv.sealed = pick(ids); }
      if (P.behind) f.dv.snap = BW.sources();
      const path = MD.starrail.path && MD.starrail.path();
      MD.combat.clog('🕳 ' + en.name + ' copies you: ' + copies.map(x => x.name).join(', ') + (path ? ', the Path of ' + MD.data.starrailConfig.paths[path].name : '') + '. It is completely alone.', 'boss');
      if (f.dv.sealed) MD.combat.clog('🔒 It devours ' + MD.abilities.displayName(f.dv.sealed) + ' — sealed for this fight. Win to take it back.', 'danger');
      if (P.race) MD.combat.clog('👁 It starts reading you. Read it first (Focus Analysis).', 'sage');
    },
    sealed(id) { const f = R().fight; return !!(f && f.dv && f.dv.sealed === id); },
    devourer() { const f = R().fight; return f && f.dv ? f.dv : null; },
    onFocus() { const f = R().fight, r = f && f.dv && f.dv.race; if (!r || r.done) return; r.you += C().race.focus * BW.tierMult(); BW.raceCheck(f); },
    tierMult() { return C().race.tier[Math.min(2, MD.evolution.tier('greatSage'))]; },
    raceCheck(f) { const r = f.dv.race, st = BW.st(); if (r.done) return;
      if (r.you >= 100) { r.done = 'you'; st.raceWon++; MD.combat.clog('👁 ' + MD.evolution.uniqueName('greatSage') + ': "Analysis complete. I can see everything it is about to do." (+30% damage to it)', 'sage'); }
      else if (r.it >= 100) { r.done = 'it'; st.raceLost++; MD.combat.clog('👁 It has read you completely. It hits 30% harder now.', 'danger'); } },
    /* ---------- Per-step effects (combat.fightStep) ---------- */
    combatTick(dt, en) {
      const f = R().fight, c = C(), tr = en.def.traits, p = MD.state.player, s = MD.stats.get();
      if (!f) return;
      // A charged attack that vanished without landing was cut short (interrupt, erase, steal, a break…)
      if (f.lc && en.charging !== f.lc && f.done !== f.lc && en.hp > 0) BW.onInterrupt(en, f.lc);
      const held = has(en.statuses, 'stun') || has(en.statuses, 'timeStop') || has(en.statuses, 'calmed');
      // The Devourer's copied skills / a mirror's copy: charged attacks on their own timer
      if (en.hp > 0 && !en.charging && !held) {
        if (f.dv && f.dv.copies.length) { f.dv.chargeT -= dt; if (f.dv.chargeT <= 0) { const cp = f.dv.copies[f.dv.idx++ % f.dv.copies.length]; f.dv.chargeT = c.chargeEvery; BW.charge(en, 'Copied: ' + cp.name, c.chargeWindup, f.dv.chargeMult, cp.key); } }
        else if (en.mirror) { en.mirror.t -= dt; if (en.mirror.t <= 0) { en.mirror.t = c.mirror.every; BW.charge(en, 'Mirror: ' + en.mirror.name, c.mirror.windup, en.mirror.mult, null); } }
      }
      if (f.dv && f.dv.snap) { f.dv.snapT += dt; if (f.dv.snapT >= c.behind.refresh) { f.dv.snapT = 0; f.dv.snap = BW.sources(); MD.combat.clog('🕳 It catches up with the build you have now.', 'info'); } }
      if (f.dv && f.dv.race && !f.dv.race.done) { f.dv.race.it += c.race.its * dt; f.dv.race.you += c.race.yours * BW.tierMult() * dt; BW.raceCheck(f); }
      // The Graveyard: the void eats your buffs in long fights
      if (tr.hunger && en.hp > 0 && f.elapsed > c.hunger.after) { f.hungerT = (f.hungerT || 0) + dt;
        if (f.hungerT >= c.hunger.every) { f.hungerT = 0; const bad = ['poison', 'burn', 'curseMark', 'fear', 'stun', 'slow', 'blind', 'timeStop', 'swallowed', 'exhausted'];
          const before = R().playerStatuses.length; R().playerStatuses = R().playerStatuses.filter(x => bad.indexOf(x.id) >= 0); p.mana *= 1 - c.hunger.mana;
          MD.combat.clog('🌑 The void eats ' + (before > R().playerStatuses.length ? 'your buffs and ' : '') + 'some of your mana.', 'hurt'); } }
      // Veldora's Echo: once per fight, low on HP, the storm dragon roars
      if (MD.abilities.owned('veldorasEcho') && !f.roared && en.hp > 0 && p.hp > 0 && p.hp < s.maxHp * c.veldoraRoar.below) { f.roared = true;
        if (en.def.traits.unstoppable) MD.combat.clog('🐉 "Kwahahaha!" — ' + en.name + ' does not even notice.', 'miss');
        else { if (en.charging) { en.charging = null; en.timer = 0; } MD.combat.addEnemyStatus('stun', c.veldoraRoar.stun); MD.combat.clog('🐉 "Kwahahaha!" Veldora\'s echo roars — ' + en.name + ' is stunned.', 'good'); } }
      // Imaginary Space: release what was stored
      if (f.imag > 0 && !has(R().playerStatuses, 'imaginary') && en.hp > 0) { const d = f.imag; f.imag = 0; MD.combat.dealEnemy(d, 'arcane', 'imaginarySpace', 'Imaginary Space'); MD.combat.clog('🫧 Imaginary Space opens: ' + MD.fmt(d) + ' damage at once.', 'crit'); }
      f.lc = en.charging || null;
    },
    charge(en, name, windup, mult, copy) {
      const w = windup * (1 + MD.stats.get().windupPct);
      en.charging = { name, t: w, total: w, mult, copy };
      if (MD.combat.chargeVisible(en)) MD.combat.clog('⚠ ' + en.name + ' is charging ' + name + '!', 'danger');
      MD.bus.emit('combat:telegraph', { name });
    },
    /** combat.fightStep marks a charge that landed, so it does not count as cut short. */
    landed(c) { const f = R().fight; if (f) f.done = c; },
    onInterrupt(en, c) {
      const f = R().fight, st = BW.st(), s = MD.stats.get();
      if (MD.abilities.owned('voidHunger')) { MD.combat.healPlayer(s.maxHp * 0.05); MD.combat.clog('🌑 Void Hunger: you eat what was left of ' + c.name + '.', 'good'); }
      if (!f.dv || !c.copy) return;
      const i = f.dv.copies.findIndex(x => x.key === c.copy); if (i < 0) return;
      const cp = f.dv.copies.splice(i, 1)[0]; f.dv.devoured++; st.devouredBack++; st.bestDevour = Math.max(st.bestDevour, f.dv.devoured);
      MD.combat.clog('🍽 Predator devours ' + cp.name + ' back! It cannot use it any more (+' + Math.round(C().devourStack * 100 * f.dv.devoured) + '% damage to it' + (f.dv.copies.length ? ', ' + f.dv.copies.length + ' left)' : ')') + '.', 'absorb');
      if (!f.dv.copies.length) { st.allBack = true; MD.combat.clog('🕳 It has nothing of yours left to use.', 'good'); }
    },
    /* ---------- Hooks in combat.hitEnemy / enemyAttack ---------- */
    hitMult(en, opts) {
      const f = R().fight, c = C(); let m = 1; opts = opts || {};
      const n = (en.echoRules || []).length;
      if (n && MD.abilities.owned('echoStep')) m *= 1 + c.echoStep * n;
      if (n && MD.sage.has('echoReading')) m *= 1.15;
      if (f && f.dv) {
        m *= 1 + c.devourStack * f.dv.devoured;
        const src = opts.source; if (f.dv.snap && src && src !== 'ally' && src !== 'shield' && MD.data.abilities[src]) m *= f.dv.snap.indexOf(src) >= 0 ? c.behind.seen : c.behind.fresh;
        if (f.dv.race && f.dv.race.done === 'you') m *= 1 + c.race.win;
        const P = c.devourer[f.dv.phase]; if (P.friends && src === 'ally') m *= 1 + P.friends;
      }
      return m;
    },
    onDealt(dmg, opts) { const f = R().fight; if (f && dmg > 0 && (!opts || opts.source !== 'ally') && has(R().playerStatuses, 'imaginary')) f.imag = (f.imag || 0) + dmg * C().imaginary.share; },
    takenMult(en) {
      const f = R().fight, c = C(); let m = 1; const n = (en.echoRules || []).length;
      if (n && MD.abilities.owned('echoStep')) m *= Math.max(0.5, 1 - c.echoStep * n);
      if (f && f.dv && f.dv.race && f.dv.race.done === 'it') m *= 1 + c.race.win;
      return m;
    },
    /** Mirror Guard: a charged attack is reflected back (evolved: twice as hard, two in a row). */
    reflect(en, label, mult) {
      if (!label || label === 'Counter') return false; const L = R().playerStatuses, mg = L.find(x => x.id === 'mirrorGuard'); if (!mg) return false;
      const evolved = !!(MD.state.abilities.mirrorGuard && MD.state.abilities.mirrorGuard.stage);
      mg.used = (mg.used || 0) + 1; if (!evolved || mg.used >= 2) L.splice(L.indexOf(mg), 1);
      const raw = en.atk * mult * (evolved ? 2 : 1); MD.combat.dealEnemy(raw, 'arcane', 'mirrorGuard', 'Mirror Guard');
      MD.combat.clog('🪞 Mirror Guard reflects ' + label + ' back at ' + en.name + ' — ' + MD.fmt(raw) + ' damage.', 'crit');
      return true;
    },
    /** Devour the Multiverse (tag `devour`): below 25% (bosses 10%) the enemy is gone, and you keep a piece of its world. */
    devourHit(en) {
      if (en.hp <= 0 || en.hp / en.maxHp >= (en.boss ? 0.1 : 0.25)) return;
      en.killingElement = 'devour'; en.lastSource = 'predator'; en.hp = 0;
      const st = BW.st(), c = C(), total = Object.values(st.copies).reduce((a, b) => a + b, 0);
      let line = '🕳 Devour the Multiverse: ' + en.name + ' is simply gone.';
      if (total < c.devourMax) { const realm = MD.statistics.enemyRealm(en.id) || MD.state.realm.current, i = Math.max(0, MD.data.realmOrder.indexOf(realm)), stat = c.copyStats[i % c.copyStats.length];
        st.copies[stat] = (st.copies[stat] || 0) + 1; MD.stats.invalidate(); line += ' You keep a piece of ' + (MD.data.realms[realm] ? MD.data.realms[realm].name : 'it') + ' (+1% ' + (BW.STAT_NAMES[stat] || stat) + ', ' + (total + 1) + '/' + c.devourMax + ').'; }
      MD.combat.clog(line, 'absorb');
    },
    STAT_NAMES: { atkPct: 'ATK', hpPct: 'max HP', defPct: 'DEF', dmgPct: 'damage', essencePct: 'Essence', xpPct: 'XP', materialPct: 'materials', critMult: 'critical damage' },
    /* ---------- Stats ---------- */
    mods() {
      if (!MD.state) return {};
      const c = C(), out = {}, add = (k, v) => { out[k] = (out[k] || 0) + v; }, eq = MD.state.equipment.equipped, worn = id => Object.values(eq).indexOf(id) >= 0;
      if (MD.abilities.owned('lastChapter')) add('dmgPct', Math.min(c.lastChapterMax, c.lastChapter * BW.finishedCount()));
      if (MD.abilities.owned('paradesMemory')) add('bossDmgPct', Math.min(c.paradeMax, c.parade * Object.keys(MD.state.achievements.raidsEver || {}).length));
      if (worn('hollowCrown')) { const n = BW.echoRules().length * c.crown; if (n) ['atkPct', 'hpPct', 'defPct', 'dmgPct'].forEach(k => add(k, n)); }
      if (worn('firstSlime')) { const n = (MD.evolution.tier('greatSage') + MD.evolution.tier('predator')) * c.firstSlime; if (n) ['atkPct', 'hpPct', 'defPct', 'dmgPct'].forEach(k => add(k, n)); }
      const cp = BW.st().copies; for (const k in cp) add(k, c.copyPer * cp[k] * (k === 'critMult' ? 2 : 1));
      return out;
    },
    /* ---------- Odds model (combat.estimate) ---------- */
    estimate(d) {
      const c = C(), P = c.devourer[d.traits.devourer.phase], solo = BW.dps(true), full = BW.dps(false), s = MD.stats.get();
      const ids = BW.sources(), interrupts = ids.some(id => (MD.abilities.activeInfo(id).active.tags || []).some(t => t === 'interrupt')) || MD.tempest.assistDps({}) > 0;
      let adv = full / solo;
      if (interrupts) adv *= 1 + c.devourStack * Math.min(3, ids.length) * 0.5 + 0.4 * 0.5; // devouring some of its skills back: its damage drops, yours rises
      if (P.behind) adv *= (MD.state.presets || []).length >= 2 ? 1.05 : 0.85;
      if (P.race) adv *= BW.tierMult() >= 1.5 || MD.evolution.raphael() ? 1 + c.race.win : 1 / (1 + c.race.win);
      if (P.friends) adv *= 1 + P.friends * Math.max(0, 1 - solo / full);
      if (P.seal && ids.length > 1) adv *= 1 - 0.5 / ids.length;
      const tte = P.fight * P.lead, ttk = P.fight / adv; // its HP is your solo damage × fight
      return { win: ttk < tte, ttk, tte, margin: tte / Math.max(ttk, 1e-6) };
    },
  };
  MD.bus.on('realm:unlocked', p => { if (p && p.id === 'between' && MD.state) MD.state.flags.betweenFound = true; });
  MD.bus.on('raid:complete', p => { if (!p || p.id !== 'devourerUnbound') return; const st = BW.st(); if (!st.epilogue) { st.epilogue = true; MD.bus.emit('between:epilogue'); } });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.damage', 1100, 'between', h => { h.dmg *= MD.between.hitMult(h.en, h.opts); }); // Echo Step, devoured skills, one moment behind, the race
    C.rule('attack.avoid', 300, 'between.mirrorGuard', a => MD.between.reflect(a.en, a.label, a.mult));
    C.rule('attack.damage', 700, 'between', a => { a.dmg *= MD.between.takenMult(a.en); }); // Echo Step; the Devourer won the analysis race
    C.rule('step.allies', 800, 'between', t => { if (t.en.hp > 0) MD.between.combatTick(t.dt, t.en); }); // copied skills, the void's hunger, Veldora's roar
    C.rule('charge.land', 100, 'between', t => MD.between.landed(t.charge));
    C.rule('spawn.start', 100, 'between', c => MD.between.onSpawn(c.en)); // Echo rules, mirrors, the Devourer
    C.rule('cast.block', 200, 'between.sealed', c => !!MD.between.sealed(c.id)); // the Devourer ate this slot for the fight
    C.rule('ability.after', 100, 'between.devour', a => { if (a.tg.indexOf('devour') >= 0) MD.between.devourHit(a.en); }); // Devour the Multiverse
    C.rule('focus', 100, 'between', () => MD.between.onFocus()); // the analysis race against the Devourer
    C.rule('hit.dealt', 100, 'between.imaginarySpace', h => MD.between.onDealt(h.dmg, h.opts)); // Imaginary Space stores a share
  }
})(window.MD);

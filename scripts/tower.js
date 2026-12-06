/* tower.js — the Infinite Tower (Phase 4a).
   state.tower = { best: highest floor cleared, climbs, climb: null | { floor, start }, autoRetry: bool }
   A climb fights one enemy per floor through the normal combat engine. Between floors you recover a little
   (25% HP, 50% mana; more with research) — there is no resting heal. Defeat ends the climb; your record stays.
   Climbs start from floor 1 or any checkpoint up to your record. Active only: never progresses offline. */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.towerConfig;

  /** Small seeded PRNG so every floor is always the same. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  let poolCache = null, bossCache = null;

  const T = MD.tower = {
    st() { return MD.state.tower; },
    active() { return !!(MD.state && MD.state.tower && MD.state.tower.climb); },
    unlocked() { return MD.evolution.checkAll(CFG().unlock).ok; },
    R() { return MD.state.sage.research.done; },
    /** Penalty scale for floor rules (Rule Adaptation: 30% weaker). */
    k() { return T.R().ruleAdaptation ? 0.7 : 1; },
    checkpointEvery() { return T.R().towerCartography ? 5 : CFG().CHECKPOINT; },
    /** Floors a climb may start from: 1 and every checkpoint up to (record + 1). */
    starts() {
      const best = T.st().best, every = T.checkpointEvery(), out = [1];
      for (let f = every + 1; f <= best + 1; f += every) out.push(f);
      return out;
    },

    /* Realms added after the Tower existed carry `towerFrom`: their enemies only appear from that floor on, so the
       floors players already know stay exactly the same. */
    pool(f) {
      if (!poolCache) {
        const seen = {}; poolCache = [];
        for (const rid of MD.data.realmOrder) {
          const r = MD.data.realms[rid]; if (!r || !r.implemented || r.secret) continue; // secret realms stay out of the Tower (no spoilers, stable floors)
          for (const z of r.zones) if (!z.secret) for (const p of z.pool) if (!seen[p.enemy]) { seen[p.enemy] = 1; poolCache.push({ id: p.enemy, from: r.towerFrom || 0 }); }
        }
      }
      return poolCache.filter(x => !f || x.from <= f).map(x => x.id);
    },
    bosses(f) {
      if (!bossCache) {
        bossCache = []; const add = (id, from) => { if (!bossCache.some(x => x.id === id)) bossCache.push({ id, from }); };
        for (const rid of MD.data.realmOrder) { const r = MD.data.realms[rid]; if (r && r.implemented && !r.secret) for (const z of r.zones) if (z.boss) add(z.boss, r.towerFrom || 0); }
        for (const id in MD.data.raids) { const R = MD.data.realms[MD.data.raids[id].realm]; if (R.secret || MD.data.raids[id].duel) continue; const ph = MD.data.raids[id].phases; add(ph[ph.length - 1].enemy, R.towerFrom || 0); }
      }
      return bossCache.filter(x => !f || x.from <= f).map(x => x.id);
    },
    isBoss(f) { return f % CFG().BOSS_EVERY === 0; },
    /** Everything about floor f: { floor, enemy, mult, rules:[ruleId], boss } — deterministic. */
    floor(f) {
      const c = CFG(), r = rng(f * 9973 + 17), boss = T.isBoss(f);
      const list = boss ? T.bosses(f) : T.pool(f);
      const enemy = list[Math.floor(r() * list.length)];
      const mult = Math.round(c.BASE * Math.pow(c.GROWTH, f - 1) * (boss ? c.BOSS_MULT : 1));
      const n = f >= c.THREE_RULES_FROM ? 3 : f >= c.TWO_RULES_FROM ? 2 : f >= c.RULES_FROM ? 1 : 0;
      const ids = Object.keys(MD.data.towerRules), rules = [];
      while (rules.length < n) { const id = ids[Math.floor(r() * ids.length)]; if (rules.indexOf(id) < 0) rules.push(id); }
      return { floor: f, enemy, mult, rules, boss };
    },

    /** The floor being climbed: a Tower floor, or a Rift floor when the climb is a Rift run. */
    cur(f) { const c = T.st().climb; return c && c.rift ? MD.rift.floor(f, c.week) : T.floor(f); },
    rift() { const c = T.st().climb; return !!(c && c.rift); },
    /* ---------- Climb lifecycle ---------- */
    canStart(from) { return T.unlocked() && !T.active() && !MD.raids.active() && !MD.dungeons.active() && !MD.grailWar.active() && T.starts().indexOf(from || 1) >= 0; },
    start(from) {
      from = from || 1;
      if (!T.canStart(from)) return false;
      const st = MD.state;
      // Snapshot of analysis and decoding progress: abilities learned in the Tower are temporary, and so is the
      // progress towards them (otherwise they would be re-acquired instantly after the climb)
      st.tower.climb = { floor: from, start: from, snapshot: { analysis: Object.assign({}, st.sage.analysis), absorbed: Object.assign({}, st.predator.absorbed) } };
      st.tower.climbs++;
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5;
      MD.log('You begin climbing the Infinite Tower from floor ' + from + '.', 'boss');
      MD.bus.emit('tower:changed');
      return true;
    },
    leave(reason) {
      const c = T.st().climb; if (!c) return false;
      if (c.rift) MD.log('🌀 Rift run ended on floor ' + c.floor + (reason ? ' — ' + reason : '') + '. This week\'s best: floor ' + MD.rift.st().best + '.', reason ? 'warn' : 'info');
      else MD.log('Tower climb ended on floor ' + c.floor + (reason ? ' — ' + reason : '') + '. Record: floor ' + T.st().best + '.', reason ? 'warn' : 'info');
      T.endTemp(c);
      T.st().climb = null;
      MD.combat.reset(true);
      MD.stats.invalidate();
      MD.bus.emit('tower:changed');
      return true;
    },
    /** Called by combat when it needs the next enemy during a climb. */
    spawnPending() {
      const c = T.st().climb; if (!c) return;
      const fl = T.cur(c.floor), C = MD.combat;
      C.spawn(fl.enemy, fl.mult);
      T.applyRules(C.rt.fight.enemy, fl.rules);
      C.clog((c.rift ? '🌀 RIFT floor ' : 'TOWER floor ') + fl.floor + (fl.rules.length ? ' — ' + fl.rules.map(x => MD.data.towerRules[x].name).join(', ') : ''), 'boss');
      MD.stats.invalidate(); // player-side rules (Magic Seal, Glass Cannon)
    },
    applyRules(en, rules) {
      const k = T.k();
      for (const id of rules) {
        if (id === 'ironHide') en.armor *= 1 + k;
        else if (id === 'giant') { en.maxHp *= 1 + 0.8 * k; en.hp = en.maxHp; }
        else if (id === 'brutal') en.atk *= 1 + 0.4 * k;
        else if (id === 'swift') en.speedMult = (en.speedMult || 1) * (1 + 0.4 * k);
        else if (id === 'regenerating') en.extraRegen = (en.extraRegen || 0) + 0.01 * k;
        else if (id === 'timed') en.timeLimit = 45 / k;
        else if (id === 'glass') en.atk *= 1 + 0.5 * k;
        else if (id === 'fog') en.fog = k < 1 ? 'partial' : 'full';
      }
    },
    /** Player-side rule modifiers for the current floor (read by stats.js). */
    mods() {
      const out = {}; if (!T.active()) return out;
      const fl = T.cur(T.st().climb.floor), k = T.k();
      if (fl.rules.indexOf('sealed') >= 0) out.abilityDmgPct = -0.5 * k;
      if (fl.rules.indexOf('glass') >= 0) out.dmgPct = 0.5;
      return out;
    },
    onVictory() {
      const st = T.st(), c = st.climb, f = c.floor, fl = T.cur(f), d = MD.data.enemies[fl.enemy];
      if (c.rift) MD.rift.onVictory(c);
      else if (f > st.best) {
        st.best = f;
        const ess = d.essence * fl.mult * 3;
        MD.resources.add('essence', ess); MD.resources.add('fragments', fl.boss ? 3 : 1);
        if (fl.boss) { MD.resources.addItem('towerSeal', 1); MD.evolution.claim('tower:' + f, 2, 'Infinite Tower floor ' + f); }
        MD.log('Tower floor ' + f + ' cleared for the first time: +' + MD.fmt(ess) + ' Essence, +' + (fl.boss ? 3 : 1) + ' Realm Fragment' + (fl.boss ? 's, a Tower Seal and 2 EP' : '') + '.', 'level');
        MD.bus.emit('tower:record', { floor: f });
      }
      c.floor++;
      const s = MD.stats.get(), heal = c.rift ? MD.rift.heal() : T.R().ascentMomentum ? 0.5 : CFG().HEAL_BETWEEN;
      MD.combat.healPlayer(s.maxHp * heal);
      MD.resources.addMana(s.maxMana * CFG().MANA_BETWEEN);
      MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 1.2;
      MD.stats.invalidate();
      MD.bus.emit('tower:changed');
    },
    /** Defeat: the climb ends. With Climbing Routine (and the toggle on) a new climb starts from the best checkpoint. */
    fail(reason) {
      const c = T.st().climb; if (!c) return;
      const rift = !!c.rift;
      T.leave('defeated on floor ' + c.floor + (reason ? ' by ' + reason : ''));
      if (!rift && T.R().towerAutomation && T.st().autoRetry) T.retryAt = Date.now();
    },
    /** Called each combat step while not climbing: auto-retry once recovered. */
    tick() {
      if (!T.retryAt || T.active()) return;
      const rt = MD.combat.rt;
      if (rt.phase === 'recovering') return;
      T.retryAt = 0;
      // Highest checkpoint whose floor Great Sage expects to win; if none, stop instead of dying in a loop
      const starts = T.starts().slice().reverse();
      const from = starts.find(f => { const fl = T.floor(f); return MD.combat.estimate(MD.data.enemies[fl.enemy], fl.mult).win; });
      if (!from) { MD.log('Climbing Routine: Great Sage sees no checkpoint you can win right now. Grow stronger first.', 'sage'); return; }
      if (T.canStart(from)) { T.start(from); MD.log('Climbing Routine: starting again from floor ' + from + '.', 'sage'); }
    },
    /** Remove abilities learned during the climb, and roll back their sources' analysis/decoding to before the climb. */
    endTemp(c) {
      const st = MD.state, snap = (c && c.snapshot) || { analysis: {}, absorbed: {} }, gone = [];
      for (const id in st.abilities) {
        if (st.abilities[id].temp !== 'tower') continue;
        delete st.abilities[id]; delete st.autoCast[id]; gone.push(MD.data.abilities[id].name);
        st.loadout = st.loadout.map(x => x === id ? null : x);
        if (st.stand === id) st.stand = null;
        if (st.servant === id) { st.servant = null; MD.fate.np = 0; }
        for (const e of Object.values(MD.data.enemies)) {
          const src = (e.absorb && e.absorb.grants && e.absorb.grants.some(g => g.ability === id)) || (e.copy && e.copy.ability === id) || e.grantOnDefeat === id;
          if (!src) continue;
          if (snap.analysis[e.id] != null) st.sage.analysis[e.id] = snap.analysis[e.id]; else delete st.sage.analysis[e.id];
          if (snap.absorbed[e.id] != null) st.predator.absorbed[e.id] = snap.absorbed[e.id]; else delete st.predator.absorbed[e.id];
        }
      }
      if (gone.length) { MD.log('Leaving the Tower, the borrowed abilities fade: ' + gone.join(', ') + '.', 'warn'); MD.stats.invalidate(); MD.bus.emit('loadout:changed'); }
    },
    pause() {
      if (!T.active()) return;
      MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5;
    }
  };
})(window.MD);

/* rift.js — the Multiverse Rift: endless floors mixing enemies from every main realm, starting at the threat of the last
   main realm. Runs on the Tower's climb engine (state.tower.climb with rift: true), so every combat rule that applies to a
   Tower climb applies here (no realm rules, no resting heal, live play only). Each week (Monday 00:00 UTC) brings a new set:
   two Tower rules on every floor plus one boon, and a new weekly best. Floors give Rift Shards for the Rift shop.
   state.rift = { week, best (this week), bestEver, runs, shards, totalShards, bought: { id: n }, history: [{ week, best }] } */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.riftConfig, DAY = 86400000;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Enemies from early realms have high base stats for their low zone multipliers, so one multiplier for everyone would make
  // them absurd. Each enemy gets its own scale: reference power ÷ its power (√(HP × ATK ÷ interval)), so every floor is about as
  // hard as the last main realm's own enemies (regulars against its regulars, guardians against its final boss).
  let POOL = null;
  const power = d => Math.sqrt(Math.max(1e-9, d.hp) * Math.max(1e-9, d.atk) / Math.max(0.1, d.interval || 1));
  function pools() {
    if (POOL) return POOL; const E = MD.data.enemies, fb = MD.ascension.finalBoss(), R = MD.data.realms[fb.realm];
    const ok = id => { const d = E[id]; return d && d.atk > 0 && d.hp > 0 && d.kind !== 'object' && !d.traits.flee && !d.traits.thief; };
    const regs = MD.tower.pool(0).filter(ok), boss = MD.tower.bosses(0).filter(ok);
    const finalRegs = []; for (const z of R.zones) if (!z.secret) for (const p of z.pool) if (ok(p.enemy)) finalRegs.push(power(E[p.enemy]));
    finalRegs.sort((a, b) => a - b);
    const refReg = finalRegs[Math.floor(finalRegs.length / 2)], refBoss = power(E[fb.boss]);
    POOL = { regs, boss, scale: {} };
    for (const id of regs) POOL.scale[id] = refReg / power(E[id]);
    for (const id of boss) POOL.scale[id] = refBoss / power(E[id]);
    return POOL;
  }
  const RF = MD.rift = {
    scale(id) { return pools().scale[id] || 1; },
    st() { return MD.state.rift; },
    /** Week number: weeks since the Monday 1970-01-05 (UTC). */
    week(now) { return Math.floor(((now || Date.now()) - 4 * DAY) / (7 * DAY)); },
    weekStart(w) { return (w * 7 + 4) * DAY; },
    weekEnds() { return RF.weekStart(RF.week() + 1); },
    /** This week's set: { rules: [towerRuleId ×2], boon } — the same for everyone. */
    weekly(w) {
      if (w == null) w = RF.week(); const r = rng(w * 7919 + 101), ids = Object.keys(MD.data.towerRules).filter(id => id !== 'timed'), rules = [];
      while (rules.length < 2) { const id = ids[Math.floor(r() * ids.length)]; if (rules.indexOf(id) < 0) rules.push(id); }
      const bs = Object.keys(MD.data.riftBoons); return { rules, boon: bs[Math.floor(r() * bs.length)] };
    },
    unlocked() { const st = MD.state; if (!st) return false; if (st.flags.riftOpen || (st.dragon && st.dragon.count > 0)) return true;
      const fb = MD.ascension.finalBoss(), p = st.realm.progress[fb.realm]; return !!(p && p.bossesDefeated && p.bossesDefeated[fb.zone]); },
    active() { const c = MD.state && MD.state.tower && MD.state.tower.climb; return !!(c && c.rift); },
    base() { const fb = MD.ascension.finalBoss(), z = MD.data.realms[fb.realm].zones.find(x => x.id === fb.zone); return z.mult * CFG().BASE_SCALE; },
    /** Floor f of week w: { floor, enemy, mult, rules, boss } — deterministic per week. */
    floor(f, w) {
      if (w == null) w = RF.week(); const c = CFG(), r = rng(w * 100003 + f * 9973 + 7), boss = f % c.BOSS_EVERY === 0;
      const P = pools(), list = boss ? P.boss : P.regs, enemy = list[Math.floor(r() * list.length)];
      return { floor: f, enemy, mult: Math.max(1, Math.round(RF.base() * P.scale[enemy] * Math.pow(c.GROWTH, f - 1) * (boss ? c.BOSS_MULT : 1))), rules: RF.weekly(w).rules.slice(), boss, rift: true };
    },
    /** Roll the weekly record over when a new week starts. */
    roll() {
      const s = RF.st(), w = RF.week(); if (s.week === w) return;
      if (s.week >= 0 && s.best > 0) { s.history.unshift({ week: s.week, best: s.best }); s.history = s.history.slice(0, CFG().HISTORY); }
      s.week = w; s.best = 0;
    },
    starts() { const every = CFG().CHECKPOINT, out = [1]; for (let f = every + 1; f <= RF.st().best + 1; f += every) out.push(f); return out; },
    canStart(from) { return RF.unlocked() && !MD.tower.active() && !MD.raids.active() && !MD.dungeons.active() && !MD.grailWar.active() && !MD.simrun.active() && RF.starts().indexOf(from || 1) >= 0; },
    start(from) {
      RF.roll(); from = from || 1; if (!RF.canStart(from)) return false;
      const st = MD.state;
      st.tower.climb = { floor: from, start: from, rift: true, week: RF.week(), snapshot: { analysis: Object.assign({}, st.sage.analysis), absorbed: Object.assign({}, st.predator.absorbed) } };
      RF.st().runs++;
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5; MD.stats.invalidate();
      MD.log('🌀 You step into the Multiverse Rift at floor ' + from + '.', 'boss');
      MD.bus.emit('tower:changed'); MD.bus.emit('rift:changed');
      return true;
    },
    /** Called by tower.onVictory for a Rift floor (before the climb moves on). */
    onVictory(c) {
      const s = RF.st(), f = c.floor, fl = RF.floor(f, c.week), d = MD.data.enemies[fl.enemy], wk = RF.weekly(c.week);
      let sh = CFG().SHARDS(f) * (fl.boss ? CFG().BOSS_SHARDS : 1); if (wk.boon === 'bounty') sh = Math.ceil(sh * 1.5);
      s.shards += sh; s.totalShards += sh;
      MD.resources.add('essence', d.essence * fl.mult, 'combat');
      if (c.week === RF.week() && f > s.best) { s.best = f; if (f > s.bestEver) s.bestEver = f; MD.bus.emit('rift:record', { floor: f }); }
      MD.combat.clog('🌀 Rift floor ' + f + ' cleared: +' + sh + ' Rift Shard' + (sh === 1 ? '' : 's') + '.', 'good');
      MD.bus.emit('rift:changed');
    },
    heal() { return RF.weekly().boon === 'secondWind' ? 0.6 : CFG().HEAL_BETWEEN; },
    /** Player-side boon and Rift Resonance (stats.js sources; only during a Rift run). */
    mods() {
      const out = {}; if (!RF.active()) return out;
      const b = MD.data.riftBoons[RF.weekly(MD.state.tower.climb.week).boon]; if (b && b.mods) for (const k in b.mods) out[k] = (out[k] || 0) + b.mods[k];
      const l = RF.level('resonance'); if (l) { out.dmgPct = (out.dmgPct || 0) + 0.05 * l; out.hpPct = (out.hpPct || 0) + 0.05 * l; }
      return out;
    },
    // ---- shop ----
    level(id) { return (MD.state && MD.state.rift && MD.state.rift.bought[id]) || 0; },
    cost(id) { const it = MD.data.riftShop[id], n = RF.level(id); return typeof it.cost === 'function' ? it.cost(n) : it.cost; },
    soldOut(id) { const it = MD.data.riftShop[id]; return it.kind === 'gear' ? MD.equipment.owned(it.equip) : it.kind === 'title' ? RF.level(id) > 0 : it.kind === 'level' ? RF.level(id) >= it.max : false; },
    canBuy(id) { return !!MD.data.riftShop[id] && RF.unlocked() && !RF.soldOut(id) && RF.st().shards >= RF.cost(id); },
    buy(id) {
      if (!RF.canBuy(id)) return false; const it = MD.data.riftShop[id], s = RF.st();
      s.shards -= RF.cost(id); s.bought[id] = RF.level(id) + 1;
      if (it.kind === 'gear') MD.equipment.gain(it.equip, 'rift');
      if (it.kind === 'factor') { MD.state.dragon.factors += 1; MD.state.dragon.totalFactors += 1; }
      if (it.kind === 'title' && MD.achievements) MD.achievements.check(false);
      MD.stats.invalidate(); MD.bus.emit('rift:changed'); return true;
    },
    tick() { if (MD.state && MD.state.rift) RF.roll(); }
  };
  MD.bus.on('combat:victory', p => { if (!MD.state || MD.state.flags.riftOpen) return; const fb = MD.ascension.finalBoss(); if (p.id === fb.boss) { MD.state.flags.riftOpen = true; MD.log('🌀 Beyond the last realm, space tears open: the Multiverse Rift (Tower tab).', 'level'); } });
})(window.MD);

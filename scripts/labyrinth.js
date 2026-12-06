/* scripts/labyrinth.js — Ramiris' Labyrinth under Tempest (v1.67.0).
   state.labyrinth = { floors: [enemyId|null], masters: { id: true }, adventurers, earned }
   floors[i] is floor i+1's guardian (only fully analysed monsters; up to the Gate's level — floors above it rest until rebuilt).
   Adventurers accrue in tick(dt) (live) and offline(sec) (10-minute steps, festivals included). Masters stay through reincarnation;
   guardians stay too, but only floors the rebuilt Gate reaches count. */
(function (MD) {
  'use strict';
  const C = () => MD.data.labyrinthConfig;
  const LB = MD.labyrinth = {
    st() { return MD.state.labyrinth; },
    level() { return MD.tempest.level(C().building); },
    unlocked() { return !!MD.state && MD.tempest.unlocked() && LB.level() >= 1; },
    /** Guardians on the floors the Gate reaches. */
    guardians() { return LB.st().floors.slice(0, LB.level()).filter(id => id && MD.data.enemies[id]); },
    /** Monsters that can guard a floor: fully analysed, not already placed. */
    candidates() {
      const placed = new Set(LB.st().floors.filter(Boolean));
      return Object.keys(MD.state.sage.analysis).filter(id => MD.data.enemies[id] && MD.sage.analysis(id) >= 100 && !placed.has(id));
    },
    isBoss(id) {
      const D = MD.data; if (D.enemies[id] && D.enemies[id].boss) return true;
      for (const r of D.realmOrder) for (const z of D.realms[r].zones) if (z.boss === id) return true;
      return false;
    },
    /** Adventurer bonus of one guardian. */
    guardianBonus(id) {
      const c = C(), home = MD.statistics.enemyRealm(id), step = home && MD.data.realms[home] ? MD.data.realms[home].order || 0 : 0;
      return (c.guardianBase + c.guardianPerStep * step) * (LB.isBoss(id) ? c.bossFactor : 1);
    },
    place(floor, enemyId) {
      const st = LB.st(); if (!LB.unlocked() || floor < 0 || floor >= LB.level()) return false;
      if (!enemyId) { st.floors[floor] = null; MD.bus.emit('labyrinth:changed'); return true; }
      if (LB.candidates().indexOf(enemyId) < 0) return false;
      while (st.floors.length <= floor) st.floors.push(null);
      st.floors[floor] = enemyId; MD.bus.emit('labyrinth:changed'); return true;
    },
    /* ---------- Masters ---------- */
    master(id) { return !!LB.st().masters[id]; },
    masterWhy(id) { const m = MD.data.labyrinthMasters[id]; return m.req.map(q => MD.evolution.check(q)).filter(c => !c.ok).map(c => c.text); },
    canRecruit(id) { const m = MD.data.labyrinthMasters[id]; return !!m && LB.unlocked() && !LB.master(id) && !LB.masterWhy(id).length && MD.resources.canAfford('essence', m.cost); },
    recruit(id) {
      if (!LB.canRecruit(id)) return false;
      const m = MD.data.labyrinthMasters[id]; MD.resources.spend('essence', m.cost); LB.st().masters[id] = true;
      MD.log('🌀 ' + m.name + ', ' + m.title + ', takes up a post in the labyrinth.', 'level');
      MD.stats.invalidate(); MD.bus.emit('labyrinth:changed'); return true;
    },
    /** Masters' bonuses (stats.js; only while the Gate stands). */
    mods() {
      const out = {}; if (!LB.unlocked()) return out;
      for (const id in LB.st().masters) { const m = MD.data.labyrinthMasters[id]; if (!m) continue; for (const k in m.mods) out[k] = (out[k] || 0) + m.mods[k]; }
      return out;
    },
    /* ---------- Adventurers ---------- */
    bonus() { let b = 0; for (const g of LB.guardians()) b += LB.guardianBonus(g); return b + C().masterBonus * Object.keys(LB.st().masters).filter(k => MD.data.labyrinthMasters[k]).length; },
    adventurersPerHour(now) {
      if (!LB.unlocked()) return 0;
      let v = C().adventurersPerLevel * LB.level() * (1 + LB.bonus());
      if (MD.tourism.festivalOn(now)) v *= C().festival;
      return v;
    },
    fee() { return MD.tourism.spend() * C().feeShare / MD.data.tourismConfig.spendShare; },
    essencePerHour(now) { const v = LB.adventurersPerHour(now); return v > 0 ? v * LB.fee() : 0; },
    tick(dt, now) {
      if (!MD.state || !LB.unlocked()) return;
      const v = LB.adventurersPerHour(now) * dt / 3600; if (!(v > 0)) return;
      const st = LB.st(), e = v * LB.fee(); st.adventurers += v; st.earned += e; MD.resources.add('essence', e);
    },
    offline(sec, now) {
      if (!MD.state || !LB.unlocked() || !(sec > 0)) return 0;
      const end = now == null ? Date.now() : now, e0 = LB.st().earned, step = 600;
      for (let left = sec; left > 0; left -= step) { const d = Math.min(step, left); LB.tick(d, end - (left - d / 2) * 1000); }
      return LB.st().earned - e0;
    }
  };
})(window.MD);

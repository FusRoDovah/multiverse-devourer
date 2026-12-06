/* scripts/army.js — the Tempest Army: timed missions to other realms (v1.65.0).
   state.army = { units: { unitId: { xp, missions, routs } }, missions: [{ id, unit, realm, zone, hours, start, end, risk }],
                  log: [{ t, unit, realm, zone, hours, essence, items, routed }], done, routed, earned, nextId }
   A mission's risk is fixed when it leaves; the haul is worked out when it returns (live or after being away), from the zone's
   monsters at that time. Kept through reincarnation (a corps on the road still comes home). */
(function (MD) {
  'use strict';
  const C = () => MD.data.armyConfig, U = () => MD.data.armyUnits;
  const AR = MD.army = {
    st() { return MD.state.army; },
    barracks() { return MD.tempest.level(C().building); },
    unlocked() { return MD.tempest.unlocked() && AR.barracks() >= 1; },
    slots() { const l = AR.barracks(); return l < 1 ? 0 : C().slotsBase + Math.floor(l / C().slotEvery); },
    unit(id) { const u = AR.st().units[id]; return u || (AR.st().units[id] = { xp: 0, missions: 0, routs: 0 }); },
    /** A corps can march once its commander is named. */
    ready(id) { const d = U()[id]; return !!d && MD.tempest.named(d.commander); },
    busy(id) { return AR.st().missions.some(m => m.unit === id); },
    level(id) { return Math.min(C().maxLevel, Math.floor(Math.sqrt((AR.unit(id).xp || 0) / 2))); },
    evolved(id) { return MD.tempest.evolved(U()[id].commander); },
    /** Realm steps the corps handles without extra risk. */
    reach(id) { const d = U()[id]; return C().reachBase + Math.floor(AR.level(id) / 2) + (d.reach || 0) + (AR.evolved(id) ? C().evolvedReach : 0); },
    /** Realms a corps can be sent to: reached, not hidden. */
    targets() { return MD.data.realmOrder.filter(r => MD.realms.unlocked(r)); },
    /** The zone a mission fights in: the furthest main zone you have opened in that realm. */
    zoneOf(realm) {
      const R = MD.data.realms[realm], p = MD.state.realm.progress[realm];
      const main = R.zones.filter(z => !z.secret);
      if (!p) return main[0];
      const f = main.findIndex(z => z.id === p.frontier);
      return main[f >= 0 ? f : 0];
    },
    step(realm) { return MD.data.realms[realm].order || 0; },
    /** Chance of a rout for this corps, realm and length (0…riskMax). */
    risk(id, realm, hours) {
      const c = C(), d = U()[id], over = Math.max(0, AR.step(realm) - AR.reach(id));
      let r = (c.riskBase + c.riskPerStep * over) * (d.risk || 1) * (c.longMarch[hours] || 1);
      if (AR.evolved(id)) r *= c.evolvedRisk;
      return Math.min(c.riskMax, r);
    },
    /** Haul multiplier for Essence (corps, barracks, evolved commander). */
    lootMult(id) { return (U()[id].loot || 1) * (1 + C().lootPerBarracks * AR.barracks()) * (AR.evolved(id) ? C().evolvedLoot : 1); },
    matMult(id) { return (U()[id].mats || 1) * (1 + C().lootPerBarracks * AR.barracks()) * (AR.evolved(id) ? C().evolvedLoot : 1); },
    /** Expected haul of a full mission (no rout): { essence, items: { id: n } }. */
    haul(id, realm, hours) {
      const c = C(), d = U()[id], z = AR.zoneOf(realm), s = MD.stats.get();
      const kills = c.killsPerHour * (d.pace || 1) * hours;
      let tw = 0; for (const e of z.pool) tw += e.w;
      let ess = 0; const items = {};
      const matF = c.materialShare * AR.matMult(id) * (1 + (s.materialPct || 0));
      for (const e of z.pool) {
        const en = MD.data.enemies[e.enemy]; if (!en) continue; const w = e.w / tw;
        ess += w * en.essence * z.mult;
        const ab = en.absorb && en.absorb.items; if (!ab) continue;
        for (const it in ab) { const [lo, hi] = ab[it]; items[it] = (items[it] || 0) + kills * w * (lo + hi) / 2 * matF; }
      }
      if (d.rare && z.boss) { const b = MD.data.enemies[z.boss], ab = b && b.absorb && b.absorb.items; if (ab) for (const it in ab) items[it] = (items[it] || 0) + d.rare * hours * (ab[it][0] + ab[it][1]) / 2; }
      return { essence: ess * kills * c.essenceShare * (1 + (s.essencePct || 0)) * AR.lootMult(id), items };
    },
    canSend(id, realm, hours) {
      return AR.unlocked() && AR.ready(id) && !AR.busy(id) && AR.st().missions.length < AR.slots() &&
        C().hours.indexOf(hours) >= 0 && !!MD.data.realms[realm] && MD.realms.unlocked(realm);
    },
    /** Why a corps cannot be sent (empty = it can). */
    why(id, realm, hours) {
      const out = [];
      if (!AR.unlocked()) out.push('build the Barracks');
      else if (!AR.ready(id)) out.push('name ' + MD.data.allies[U()[id].commander].name);
      else if (AR.busy(id)) out.push('the corps is on a mission');
      else if (AR.st().missions.length >= AR.slots()) out.push('a free mission slot (' + AR.slots() + ')');
      if (realm && !MD.realms.unlocked(realm)) out.push('reach that realm');
      return out;
    },
    send(id, realm, hours, now) {
      if (!AR.canSend(id, realm, hours)) return null;
      const st = AR.st(), t = now == null ? Date.now() : now, z = AR.zoneOf(realm);
      const m = { id: st.nextId++, unit: id, realm, zone: z.id, hours, start: t, end: t + hours * 3600000, risk: AR.risk(id, realm, hours) };
      st.missions.push(m);
      MD.log(U()[id].icon + ' ' + U()[id].name + ' march on ' + MD.data.realms[realm].name + ' (' + z.name + ', ' + hours + 'h).', 'info');
      MD.bus.emit('army:changed');
      return m;
    },
    /** Call a mission back early: nothing is brought home. */
    recall(missionId) {
      const st = AR.st(), i = st.missions.findIndex(m => m.id === missionId); if (i < 0) return false;
      st.missions.splice(i, 1); MD.bus.emit('army:changed'); return true;
    },
    settle(m, rng) {
      const st = AR.st(), c = C(), u = AR.unit(m.unit), d = U()[m.unit];
      const routed = (rng || Math.random)() < m.risk, f = routed ? c.routKeep : 1;
      const h = AR.haul(m.unit, m.realm, m.hours), items = {};
      const essence = h.essence * f;
      for (const it in h.items) { const n = Math.floor(h.items[it] * f); if (n > 0 && MD.data.items[it]) { items[it] = n; MD.resources.addItem(it, n); } }
      if (essence > 0) MD.resources.add('essence', essence);
      u.xp += c.xpPerHour * m.hours * (routed ? 0.5 : 1) * (1 + 0.05 * MD.tempest.level('training')); u.missions++; if (routed) u.routs++;
      st.done++; st.earned += essence; if (routed) st.routed++;
      const entry = { t: m.end, unit: m.unit, realm: m.realm, zone: m.zone, hours: m.hours, essence, items, routed };
      st.log.unshift(entry); if (st.log.length > c.logSize) st.log.length = c.logSize;
      const it = Object.keys(items).map(k => items[k] + '× ' + MD.data.items[k].name).join(', ');
      MD.log(d.icon + ' ' + d.name + ' return from ' + MD.data.realms[m.realm].name + (routed ? ' — routed, they saved what they could' : '') + ': ◆ ' + MD.fmt(essence) + (it ? ', ' + it : '') + '.', routed ? 'warn' : 'good');
      return entry;
    },
    tick(now) {
      const st = AR.st(), t = now == null ? Date.now() : now; if (!st.missions.length) return;
      const done = st.missions.filter(m => m.end <= t); if (!done.length) return;
      st.missions = st.missions.filter(m => m.end > t);
      for (const m of done) AR.settle(m);
      MD.bus.emit('army:changed', { done: done.length });
    }
  };
})(window.MD);

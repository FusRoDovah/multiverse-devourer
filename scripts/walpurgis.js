/* walpurgis.js — the Walpurgis Banquet: a council of Demon Lords every few hours (real time).
   state.walpurgis = { period, sessions, favour:{ lord: favour + 100 }, current: null | { period, topics:[ids], idx, picks:[n] }, log:[…], duels:{ lord: wins } }
   Patronage (favour ≥ 25 / 50 / 75 with a lord) is a permanent bonus read by stats.js through MD.walpurgis.mods(). */
(function (MD) {
  'use strict';
  const C = () => MD.data.walpurgisConfig, L = () => MD.data.demonLords, T = () => MD.data.walpurgisTopics;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const WP = MD.walpurgis = {
    st() { return MD.state.walpurgis; },
    unlocked() { return MD.evolution.checkAll(C().unlock).ok; },
    period(now) { return Math.floor((now || Date.now()) / (C().periodH * 3600000)); },
    nextPeriod() { return (WP.period() + 1) * C().periodH * 3600000; },
    // stored as favour + 100 (0…200): saves keep numbers non-negative
    favour(lord) { const v = WP.st().favour[lord]; return v == null ? 0 : v - 100; },
    setFavour(lord, v) { WP.st().favour[lord] = Math.max(C().min, Math.min(C().max, Math.round(v))) + 100; },
    canConvene() { const st = WP.st(); return WP.unlocked() && !st.current && st.period !== WP.period(); },
    /** The debates of a banquet: the first ever opens with Clayman; the rest are drawn per period. */
    topicsFor(period, first) {
      const r = rng(period * 2654435761 + 7), ids = Object.keys(T()).filter(id => !T()[id].first), out = [];
      if (first) out.push('clayman');
      while (out.length < C().topics && ids.length) out.push(ids.splice(Math.floor(r() * ids.length), 1)[0]);
      return out;
    },
    convene() {
      if (!WP.canConvene()) return null;
      const st = WP.st(), P = WP.period();
      st.current = { period: P, topics: WP.topicsFor(P, st.sessions === 0), idx: 0, picks: [] };
      MD.log('🌙 The Walpurgis Banquet convenes. Eight seats; one of them is yours to argue for.', 'level');
      MD.bus.emit('walpurgis:changed');
      return st.current;
    },
    /** Favour change for every lord if you take this stance: { lord: delta }. */
    effect(topic, i) {
      const s = T()[topic].stances[i], out = {};
      for (const id in L()) { let d = 0; for (const tag of s.tags) d += (L()[id].likes[tag] || 0) * C().perPoint; if (d) out[id] = Math.round(d); }
      return out;
    },
    choose(i) {
      const st = WP.st(), cur = st.current; if (!cur) return null;
      const topic = cur.topics[cur.idx], def = T()[topic]; if (!def || !def.stances[i]) return null;
      const eff = WP.effect(topic, i), before = WP.mods(), tempted = MD.mgs.tempt(cur, eff);
      for (const id in eff) WP.setFavour(id, WP.favour(id) + eff[id]);
      cur.picks.push(i); cur.idx++;
      const changed = JSON.stringify(before) !== JSON.stringify(WP.mods()); if (changed) MD.stats.invalidate();
      let res = { topic, eff, tempted };
      if (cur.idx >= cur.topics.length) res = Object.assign(res, WP.finish());
      MD.bus.emit('walpurgis:changed');
      return res;
    },
    finish() {
      const st = WP.st(), cur = st.current, s = MD.stats.get();
      const essence = Math.max(1e6, s.essenceRate * 60 * C().essenceMinutes);
      MD.resources.add('essence', essence); MD.resources.addItem('walpurgisInvitation', 1 + MD.mgs.banquetSummons());
      st.sessions++; st.period = cur.period; st.current = null;
      st.log.unshift({ t: Date.now(), topics: cur.topics, picks: cur.picks }); if (st.log.length > 5) st.log.length = 5;
      MD.log('🌙 The banquet ends. +◆ ' + MD.fmt(essence) + ' and a Walpurgis Summons' + (st.sessions === 1 ? ' — Clayman\'s trial awaits (Raids).' : '.'), 'level');
      return { done: true, essence, first: st.sessions === 1 };
    },
    /* ---------- Duels (v1.72.0) ---------- */
    /** Wins against a lord so far (= the duel's rank: each win makes the next one ×rankGrowth harder). */
    duelRank(lord) { return (WP.st().duels && WP.st().duels[lord]) || 0; },
    duelRaid(lord) { const d = MD.data.duels[lord]; return d ? d.raid : null; },
    /** After a won duel (raid:complete): rank up, favour, extra sigils by rank. */
    onDuel(raidId) {
      const r = MD.data.raids[raidId]; if (!r || !r.duel) return;
      const lord = r.duel, st = WP.st(), C2 = MD.data.duelConfig, rank = WP.duelRank(lord);
      st.duels[lord] = rank + 1; WP.setFavour(lord, WP.favour(lord) + C2.favourPerWin);
      const extra = Math.floor(rank * C2.sigilsPerRank); if (extra > 0) MD.resources.addItem('octagramSigil', extra);
      MD.log('🌙 ' + L()[lord].name + ' accepts defeat' + (lord === 'milim' ? ' (and demands a rematch)' : '') + '. Duel rank ' + (rank + 1) + ' — the next one is harder.' + (extra ? ' +' + extra + ' extra Octagram Sigils.' : ''), 'level');
      MD.stats.invalidate(); MD.bus.emit('walpurgis:changed');
    },
    /** Patronage tiers a lord grants at their current favour. */
    tiers(lord) { const f = WP.favour(lord), p = L()[lord].patronage; return Object.keys(p).map(Number).filter(t => f >= t); },
    mods() {
      const out = {}; if (!MD.state || !MD.state.walpurgis) return out;
      for (const id in L()) for (const t of WP.tiers(id)) { const m = L()[id].patronage[t];
        for (const k in m) { if (k === 'resist') { out.resist = out.resist || {}; for (const e in m.resist) out.resist[e] = (out.resist[e] || 0) + m.resist[e]; } else out[k] = (out[k] || 0) + m[k]; } }
      return out;
    }
  };
  MD.bus.on('raid:complete', p => MD.walpurgis.onDuel(p.id));
})(window.MD);

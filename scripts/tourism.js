/* scripts/tourism.js — tourism and the Founder's Festival (v1.66.0).
   state.tourism = { visitors, earned, tournaments, wins, champions, lastFest, best, log:[{ t, ally, won, medals, essence }] }
   Visitors and their Essence accrue in `tick(dt)` (live and offline). The festival follows the clock; during it `mods()` adds the
   festival bonus (stats.js) and one tournament can be held (`lastFest` = the festival index it was held in). */
(function (MD) {
  'use strict';
  const C = () => MD.data.tourismConfig;
  let wasOn = null;
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  const TO = MD.tourism = {
    st() { return MD.state.tourism; },
    unlocked() { return !!MD.state && MD.tempest.unlocked() && MD.tempest.level(C().building) >= 1; },
    /* ---------- Visitors ---------- */
    visitorsPerHour(now) {
      if (!TO.unlocked()) return 0;
      const c = C(), TP = MD.tempest, s = MD.stats.get();
      let v = c.visitorsPerLevel * TP.level('hotSpring') * TP.postMult('hotSpring');
      v *= 1 + c.restaurantBonus * TP.level('restaurant') * TP.postMult('restaurant');
      v *= 1 + c.colosseumBonus * TP.level('colosseum');
      v *= 1 + (s.visitorPct || 0);
      if (TO.festivalOn(now)) v *= c.festival.visitors;
      v *= MD.utility.showMult(now); // Party Tricks: the festival opens with Aqua's show
      return v;
    },
    /** The zone whose monsters set the price of things: the furthest main zone opened in your furthest reached realm. */
    frontier() {
      let best = 'jura';
      for (const r of MD.data.realmOrder) if (MD.realms.unlocked(r) && !MD.data.realms[r].secret && (MD.data.realms[r].order || 0) >= (MD.data.realms[best].order || 0)) best = r;
      return { realm: best, zone: MD.army.zoneOf(best) };
    },
    /** Essence one visitor spends. */
    spend() {
      const z = TO.frontier().zone, s = MD.stats.get(); let tw = 0, ess = 0;
      for (const e of z.pool) tw += e.w;
      for (const e of z.pool) { const en = MD.data.enemies[e.enemy]; if (en) ess += e.w / tw * en.essence * z.mult; }
      return ess * C().spendShare * (1 + (s.essencePct || 0));
    },
    essencePerHour(now) { const v = TO.visitorsPerHour(now); return v > 0 ? v * TO.spend() : 0; },
    tick(dt, now, quiet) {
      if (!MD.state || !TO.unlocked()) return;
      const st = TO.st(), t = now == null ? Date.now() : now, on = TO.festivalOn(t);
      if (!quiet && wasOn !== null && on !== wasOn) { MD.stats.invalidate(); if (on) { MD.log('🎆 The Founder\'s Festival begins in Tempest! Visitors flood in, and the Martial Arts Tournament is open.', 'level'); MD.bus.emit('tourism:festival'); } MD.bus.emit('tempest:changed'); }
      if (!quiet) wasOn = on;
      const v = TO.visitorsPerHour(t) * dt / 3600; if (!(v > 0)) return;
      st.visitors += v; const e = v * TO.spend(); st.earned += e; MD.resources.add('essence', e); // exact rate, shown in the header via resources.income()
    },
    /** Time away: visitors hour by hour, festivals included. Returns the Essence earned. */
    offline(sec, now) {
      if (!MD.state || !TO.unlocked() || !(sec > 0)) return 0;
      const end = now == null ? Date.now() : now, e0 = TO.st().earned, step = 600;
      for (let left = sec; left > 0; left -= step) { const d = Math.min(step, left); TO.tick(d, end - (left - d / 2) * 1000, true); }
      return TO.st().earned - e0;
    },
    /* ---------- The Founder's Festival ---------- */
    period() { return C().festival.periodH * 3600000; },
    index(now) { const t = now == null ? Date.now() : now; return Math.floor((t - C().festival.offsetH * 3600000) / TO.period()); },
    start(k) { return k * TO.period() + C().festival.offsetH * 3600000; },
    festivalOn(now) { if (!TO.unlocked()) return false; const t = now == null ? Date.now() : now; return t - TO.start(TO.index(t)) < C().festival.durationMin * 60000; },
    endsAt(now) { const t = now == null ? Date.now() : now; return TO.start(TO.index(t)) + C().festival.durationMin * 60000; },
    nextStart(now) { const t = now == null ? Date.now() : now; return TO.festivalOn(t) ? TO.start(TO.index(t)) : TO.start(TO.index(t) + 1); },
    mods() { return TO.festivalOn() ? Object.assign({}, C().festival.mods) : {}; },
    /** The three opponents of this festival's tournament (deterministic, never your champion). */
    foes(ally, now) {
      const k = TO.index(now), list = MD.data.tournamentFoes.filter(f => !ally || f.ally !== ally);
      return list.map(f => ({ f, r: hash(f.id + ':' + k) })).sort((a, b) => a.r - b.r).slice(0, C().tournament.rounds).map(x => x.f);
    },
    /** Chance the champion wins round i (0-based). */
    chance(ally, i) {
      const c = C().tournament, a = MD.data.allies[ally]; if (!a) return 0;
      const p = c.base + c.perLevel * MD.tempest.allyLevel(ally) + c.perTier * Math.log10(a.cost) + (MD.tempest.evolved(ally) ? c.evolved : 0) - c.perRound * i;
      return Math.max(c.min, Math.min(c.max, p));
    },
    held(now) { return TO.st().lastFest === TO.index(now); },
    canHold(ally, now) { return TO.festivalOn(now) && !TO.held(now) && !!MD.data.allies[ally] && MD.tempest.active(ally); },
    /** Hold the tournament with this champion. Returns { won (rounds), foes, medals, essence, champion }. */
    hold(ally, rng, now) {
      if (!TO.canHold(ally, now)) return null;
      const c = C().tournament, r = rng || Math.random, st = TO.st(), foes = TO.foes(ally, now);
      let won = 0, chosen = false; while (won < c.rounds) { if (r() < TO.chance(ally, won)) won++; else if (MD.mgs.has('chosenOne') && !chosen) { chosen = true; won++; } else break; }
      let medals = 0; for (let i = 0; i < won; i++) medals += c.medals[i];
      const champion = won === c.rounds; if (champion) medals += c.champion;
      medals = Math.round(medals * MD.mgs.medalMult()); MD.mgs.onTournament(foes, won);
      if (chosen) MD.log('🏆 Chosen One: the crowd decides your champion won a round they clearly lost.', 'good');
      const essence = won * c.spendPerWin * TO.spend();
      if (medals) MD.resources.addItem('founderMedal', medals);
      if (essence > 0) MD.resources.add('essence', essence);
      st.lastFest = TO.index(now); st.tournaments++; st.wins += won; if (champion) st.champions++; st.best = Math.max(st.best || 0, won);
      st.log.unshift({ t: now == null ? Date.now() : now, ally, won, medals, essence }); if (st.log.length > 8) st.log.length = 8;
      const nm = MD.data.allies[ally].name;
      MD.log('🏆 Martial Arts Tournament: ' + nm + (champion ? ' wins the whole tournament!' : won ? ' wins ' + won + ' round' + (won > 1 ? 's' : '') + ', then loses to ' + foes[won].name + '.' : ' loses to ' + foes[0].name + ' in the first round.') + (medals ? ' +' + medals + ' Founder\'s Medal' + (medals > 1 ? 's' : '') + '.' : ''), champion ? 'level' : won ? 'good' : 'warn');
      MD.bus.emit('tempest:changed');
      return { won, foes, medals, essence, champion, chosen };
    }
  };
})(window.MD);

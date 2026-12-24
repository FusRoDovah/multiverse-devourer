/* trade.js — Cabbage Season (a timed KonoSuba event) and the Tempest Trade Caravans.
   state.cabbage = { checked, caught, seasons, lastSeason, consolation }
   state.caravans = { list:[{ id, dest, cargo, qty, ret, escort, start, end, cap }], log:[…], trips, earned, nextId } */
(function (MD) {
  'use strict';
  const CC = () => MD.data.cabbageConfig, KC = () => MD.data.caravanConfig;
  // small deterministic hash → [0,1)
  let wasActive = false;
  const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };

  /* ================= Cabbage Season ================= */
  const CB = MD.cabbage = {
    st() { return MD.state.cabbage; },
    unlocked() { return MD.evolution.checkAll(CC().unlock).ok; },
    period() { return CC().periodH * 3600000; },
    index(now) { return Math.floor((now || Date.now()) / CB.period()); },
    start(k) { return k * CB.period(); },
    active(now) { const t = now || Date.now(); return t - CB.start(CB.index(t)) < CC().durationMin * 60000; },
    endsAt(now) { const t = now || Date.now(); return CB.start(CB.index(t)) + CC().durationMin * 60000; },
    nextStart(now) { const t = now || Date.now(); return CB.active(t) ? CB.start(CB.index(t)) : CB.start(CB.index(t) + 1); },
    /** Combat hook: a Season's Cabbage instead of a normal KonoSuba encounter. */
    encounter(rng) {
      const st = MD.state; if (st.realm.current !== 'konosuba' || !CB.active()) return null;
      const z = MD.combat.zone(); if (!z || z.secret) return null;
      return (rng || Math.random)() < CC().share ? 'seasonCabbage' : null;
    },
    onSpawn(en) { if (en.def.season) en.rewardMult = (en.rewardMult || 1) * CC().rewardMult; },
    onCatch() { const s = CB.st(), k = CB.index(); s.caught++; if (s.lastSeason !== k) { s.lastSeason = k; s.seasons++; } },
    /** Seasons that ended since we last looked, without a single catch: a small consolation (offline too). */
    tick(now) {
      if (!CB.unlocked()) return;
      const s = CB.st(), t = now || Date.now(), k = CB.index(t), c = CC();
      const on = CB.active(t); if (on && !wasActive && s.checked != null && s.checked >= 0) MD.bus.emit('cabbage:season'); wasActive = on;
      if (s.checked == null || s.checked < 0) { s.checked = k; return; }
      if (k <= s.checked) return;
      // seasons checked … k−1 are over: each one without a single catch earns a small consolation
      let missed = 0; for (let i = s.checked; i < k; i++) if (s.lastSeason !== i) missed++;
      missed = Math.min(missed, c.missedCap);
      if (missed > 0) {
        const n = missed * c.missedHearts; MD.resources.addItem('cabbageHeart', n); s.consolation += n;
        MD.log('🥬 You missed ' + missed + ' Cabbage Season' + (missed > 1 ? 's' : '') + '. The guild saved you ' + n + ' Cabbage Hearts from cold storage.', 'info');
      }
      s.checked = k;
    }
  };
  MD.bus.on('combat:victory', p => { if (MD.state && p.id === 'seasonCabbage') CB.onCatch(); });

  /* ================= Tempest Trade Caravans ================= */
  const CV = MD.caravans = {
    st() { return MD.state.caravans; },
    marketLevel() { return MD.tempest.level(KC().building); },
    unlocked() { return MD.tempest.unlocked() && CV.marketLevel() >= 1; },
    slots() { const l = CV.marketLevel(); return l < 1 ? 0 : KC().slotsBase + Math.floor(l / KC().slotEvery) + Math.round(MD.stats.get().caravanSlots || 0); },
    routes() { return Object.keys(MD.data.caravanRoutes).filter(r => MD.data.realms[r] && MD.realms.unlocked(r)); },
    /** Goods you can sell or buy: tradable items whose home realm you have reached. */
    goods() { return Object.keys(MD.data.tradeGoods).filter(it => MD.realms.unlocked(MD.data.tradeGoods[it].realm)); },
    escortsFree() {
      const busy = new Set(CV.st().list.map(c => c.escort).filter(Boolean));
      return Object.keys(MD.data.escorts).filter(a => MD.tempest.active(a) && !busy.has(a));
    },
    esc(id) { return (id && MD.data.escorts[id]) || {}; },
    capacity(escort) { const c = KC(); return Math.floor((c.capacity + c.capacityPerLevel * CV.marketLevel()) * (CV.esc(escort).capacity || 1) * (1 + (MD.stats.get().caravanCapPct || 0))); }, // Trade Logistics
    duration(dest, escort) { return MD.data.caravanRoutes[dest].min * 60000 * (CV.esc(escort).time || 1); },
    risk(dest, escort) { const e = CV.esc(escort); return MD.data.caravanRoutes[dest].risk * (e.risk == null ? 1 : e.risk); },
    /** Price of one unit of `item` at `realm`'s market at time t (deterministic, drifts hourly). */
    price(item, realm, t) {
      const g = MD.data.tradeGoods[item]; if (!g) return 0;
      const c = KC(), order = r => MD.data.realms[r].order || 0;
      const dist = Math.abs(order(realm) - order(g.realm));
      const bias = realm === g.realm ? c.homeBias : Math.min(c.maxBias, 1 + c.perDistance * dist);
      const h = Math.floor((t || Date.now()) / 3600000), seed = hash(item + '@' + realm);
      const wave = 1 + c.wave * Math.sin(2 * Math.PI * (h / 24 + seed));
      const noise = 1 + c.noise * (hash(item + realm + h) * 2 - 1);
      return g.base * bias * wave * noise;
    },
    /** Trend over the next hour: +1 rising, −1 falling, 0 flat. */
    trend(item, realm) { const a = CV.price(item, realm), b = CV.price(item, realm, Date.now() + 3600000); return b > a * 1.02 ? 1 : b < a * 0.98 ? -1 : 0; },
    /** How many units of `ret` one unit of `cargo` buys at `realm`'s market today (sale bonus included). */
    rate(cargo, ret, realm, escort) { const b = CV.price(ret, realm); return b > 0 ? CV.price(cargo, realm) * CV.saleMult(escort) / b : 0; },
    saleMult(escort) { return 1 + KC().saleBonusPerLevel * CV.marketLevel() + (CV.esc(escort).sale || 0); },
    canSend(o) {
      if (!o || !CV.unlocked() || CV.st().list.length >= CV.slots()) return false;
      if (CV.routes().indexOf(o.dest) < 0 || CV.goods().indexOf(o.cargo) < 0) return false;
      if (o.ret && CV.goods().indexOf(o.ret) < 0) return false;
      if (o.escort && CV.escortsFree().indexOf(o.escort) < 0) return false;
      const q = Math.floor(o.qty); return q >= 1 && q <= CV.capacity(o.escort) && MD.resources.itemCount(o.cargo) >= q;
    },
    send(o) {
      if (!CV.canSend(o)) return null;
      const st = CV.st(), q = Math.floor(o.qty), now = Date.now();
      MD.resources.spendItem(o.cargo, q);
      const c = { id: st.nextId++, dest: o.dest, cargo: o.cargo, qty: q, ret: o.ret || null, escort: o.escort || null, start: now, end: now + CV.duration(o.dest, o.escort) };
      st.list.push(c);
      MD.log('🐎 A caravan leaves Tempest for ' + MD.data.caravanRoutes[o.dest].name + ' with ' + q + '× ' + MD.data.items[o.cargo].name + (c.escort ? ', escorted by ' + MD.data.allies[c.escort].name : '') + '.', 'info');
      MD.bus.emit('caravans:changed');
      return c;
    },
    /** Settle a caravan that has arrived. Returns the log entry. */
    settle(c, rng) {
      const r = rng || Math.random, st = CV.st(), e = CV.esc(c.escort);
      let mult = CV.saleMult(c.escort) + MD.utility.saleBonus(c), haggled = false; // Mitsugoshi caravans sell higher
      if (e.haggle && r() < e.haggle.chance) { mult += e.haggle.bonus; haggled = true; }
      let proceeds = c.qty * CV.price(c.cargo, c.dest, c.end) * mult;
      const ambushed = r() < CV.risk(c.dest, c.escort);
      if (ambushed) proceeds *= 1 - KC().ambushLoss;
      let bought = 0, essence = proceeds;
      if (c.ret) {
        const unit = CV.price(c.ret, c.dest, c.end);
        bought = Math.floor(proceeds / unit); // the full exchange value: no cap at the caravan's outbound capacity (that made trades look 1:1)
        essence = proceeds - bought * unit;
        if (bought > 0) MD.resources.addItem(c.ret, bought);
      }
      if (essence > 0) MD.resources.add('essence', essence);
      st.trips++; st.earned += proceeds; if (ambushed) st.ambushed = (st.ambushed || 0) + 1;
      const entry = { t: c.end, dest: c.dest, cargo: c.cargo, qty: c.qty, ret: c.ret, bought, essence, ambushed, haggled, escort: c.escort };
      st.log.unshift(entry); if (st.log.length > KC().logSize) st.log.length = KC().logSize;
      MD.log('🐎 Caravan back from ' + MD.data.caravanRoutes[c.dest].name + (ambushed ? ' — ambushed by ' + MD.data.caravanRoutes[c.dest].danger + ', it lost ' + Math.round(KC().ambushLoss * 100) + '%' : '') + (haggled ? ' — Shion "negotiated" a better price' : '') + ': ' +
        (bought ? bought + '× ' + MD.data.items[c.ret].name + (essence > 1 ? ' and ' : '') : '') + (essence > 1 ? '◆ ' + MD.fmt(essence) : '') + '.', ambushed ? 'warn' : 'good');
      return entry;
    },
    tick(now) {
      const st = CV.st(), t = now || Date.now(); if (!st.list.length) return;
      const done = st.list.filter(c => c.end <= t); if (!done.length) return;
      st.list = st.list.filter(c => c.end > t);
      for (const c of done) CV.settle(c);
      MD.bus.emit('caravans:changed', { done: done.length });
    }
  };
  /* Combat rules (MD.combat.rule): a Season's Cabbage */
  MD.combat.rule('spawn.pick', 200, 'konosuba.cabbage', c => { const x = MD.cabbage.encounter(); if (x) { c.id = x; return true; } });
  MD.combat.rule('spawn.start', 900, 'konosuba.cabbage', c => MD.cabbage.onSpawn(c.en));
})(window.MD);

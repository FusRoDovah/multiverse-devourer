/* supply.js — Just-in-Time Synthesis (research `jitSynth`, automation): when a Technology project, a craft or a raid key needs
   materials you do not have, but you know the recipes for them (and can afford those), Great Sage crafts what is missing first.
   plan(cost) works on a copy of your stock, recursively (Hero Alloy → Magisteel Alloy), so nothing changes until run(plan).
   The UI asks first with a have / used / left table (settings.supplyAsk; off = craft without asking). */
(function (MD) {
  'use strict';
  const RES = { essence: 1, research: 1, fragments: 1 }, MAX_DEPTH = 4;
  let cache = null;
  const SU = MD.supply = {
    RESEARCH: 'jitSynth',
    has() { return MD.sage.has(SU.RESEARCH); },
    /** A known recipe that makes this item (not gear), or null. */
    recipeFor(item) {
      const known = MD.state.equipment.recipes, n = Object.keys(known).length; // the map is rebuilt when a recipe is learned (or a new game starts)
      if (!cache || cache.n !== n || cache.known !== known) { cache = { n, known, map: {} }; for (const id in MD.data.recipes) { const o = MD.data.recipes[id].out; if (o.item && known[id] && !cache.map[o.item]) cache.map[o.item] = id; } }
      return cache.map[item] || null;
    },
    /** Plan the crafting a cost needs. { ok, crafts:[{ recipe, item, times, n }], rows:[{ k, have, crafted, used, left }], missing:{ k: n } }
        ok: everything is covered and at least one craft is needed. Works without the research too (for hints). */
    plan(cost) {
      const R = MD.resources, pool = {}, have0 = {}, crafted = {}, missing = {}, crafts = [], order = [];
      const get = k => { if (!(k in pool)) { pool[k] = RES[k] ? (MD.state.resources[k] || 0) : R.itemCount(k); have0[k] = pool[k]; order.push(k); } return pool[k]; };
      const take = (k, n, depth) => {
        if (!(n > 0)) return;
        if (!RES[k] && !MD.data.items[k]) return; // EP, Souls … are not this system's business
        const h = get(k);
        if (RES[k] || h >= n) { pool[k] = h - n; return; }
        const short = n - Math.max(0, h), rec = depth < MAX_DEPTH ? SU.recipeFor(k) : null;
        if (!rec) { missing[k] = (missing[k] || 0) + short; pool[k] = h - n; return; }
        const out = MD.data.recipes[rec].out.n || 1, times = Math.ceil(short / out), c = MD.equipment.costOf(rec);
        for (const ck in c) take(ck, c[ck] * times, depth + 1);
        crafts.push({ recipe: rec, item: k, times, n: times * out });
        crafted[k] = (crafted[k] || 0) + times * out;
        pool[k] = get(k) + times * out - n;
      };
      for (const k in cost || {}) take(k, cost[k], 0);
      for (const k of order) if (RES[k] && pool[k] < -1e-9) missing[k] = -pool[k];
      const rows = order.map(k => ({ k, have: have0[k], crafted: crafted[k] || 0, used: have0[k] + (crafted[k] || 0) - pool[k], left: pool[k] }));
      return { ok: !Object.keys(missing).length && crafts.length > 0, crafts, rows, missing };
    },
    /** Would Just-in-Time Synthesis cover this cost (research done, recipes known, everything affordable)? */
    covers(cost) { return SU.has() && SU.plan(cost).ok; },
    /** Do the crafting of a plan (re-checked against the current stock). Returns true when everything was made. */
    run(plan, forWhat) {
      const fresh = plan && plan.crafts ? plan : null; if (!fresh) return false;
      const made = [];
      for (const c of fresh.crafts) {
        for (let i = 0; i < c.times; i++) if (!MD.equipment.craft(c.recipe, null, true)) { MD.bus.emit('equipment:changed'); return false; }
        made.push(c.n + '× ' + MD.data.items[c.item].name);
      }
      if (made.length) MD.log('⚗ Great Sage synthesised ' + made.join(', ') + (forWhat ? ' for ' + forWhat : '') + '.', 'sage');
      MD.bus.emit('supply:crafted', { crafts: fresh.crafts });
      return true;
    },
    ask() { return MD.state.settings.supplyAsk !== false; }
  };
})(window.MD);

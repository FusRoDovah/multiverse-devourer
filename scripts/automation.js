/* automation.js — Great Sage automation that runs on its own once researched:
   auto-buy marked Essence upgrades (cheapest first) and auto-synthesise potions. Runs once per second. */
(function (MD) {
  'use strict';
  let acc = 0;
  const A = MD.automation = {
    canAutoBuy() { return MD.sage.has('autoBuy'); },
    canAutoSynth() { return MD.sage.has('autoSynth'); },
    toggleBuy(id) {
      const u = MD.data.upgrades[id]; if (!u || u.cost.item) return;
      const ab = MD.state.automation.autoBuy; ab[id] = !ab[id];
      MD.bus.emit('automation:changed');
    },
    /** Automated Quartermaster (balance pass 2026-12-09): Essence that Auto-Upgrade leaves alone so a raid key can be
        crafted. Only for a raid never cleared, whose recipe is known and whose other materials are already in hand;
        the cheapest such key. Without it, Auto-Upgrade spent every Essence each second and keys could never be afforded. */
    keyReserve() {
      const st = MD.state;
      if (!MD.sage.has('autoKeys') || st.automation.autoKeys === false) return 0;
      let need = 0;
      for (const rid in MD.data.raids) {
        const r = MD.data.raids[rid]; if (!r.key || !MD.raids.unlocked(rid) || st.raids.cleared[rid] || MD.resources.itemCount(r.key) > 0) continue;
        const rec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key);
        if (!rec || !MD.equipment.recipeKnown(rec)) continue;
        const c = MD.equipment.costOf(rec); if (!c.essence) continue;
        const rest = Object.keys(c).every(k => k === 'essence' || (k === 'fragments' || k === 'research' ? MD.resources.canAfford(k, c[k]) : MD.resources.itemCount(k) >= c[k]));
        if (rest && (!need || c.essence < need)) need = c.essence;
      }
      return need;
    },
    toggleSynth() { MD.state.automation.autoSynth = !MD.state.automation.autoSynth; MD.bus.emit('automation:changed'); },
    run() {
      const st = MD.state;
      if (A.canAutoSynth() && st.automation.autoSynth) while (MD.resources.canCraftPotion()) MD.resources.craftPotion();
      if (MD.sage.has('autoKeys') && st.automation.autoKeys !== false) {
        for (const rid in MD.data.raids) {
          const r = MD.data.raids[rid]; if (!MD.raids.unlocked(rid) || MD.resources.itemCount(r.key) > 0) continue;
          const rec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key);
          if (rec && MD.equipment.canCraft(rec)) MD.equipment.craft(rec);
        }
      }
      if (A.canAutoBuy()) {
        const reserve = A.keyReserve(); // never spend the Essence a pending raid key is waiting for
        for (let n = 0; n < 50; n++) {
          let best = null, bestCost = Infinity;
          for (const id in st.automation.autoBuy) {
            if (!st.automation.autoBuy[id] || !MD.data.upgrades[id] || !MD.resources.canBuyUpgrade(id)) continue;
            const c = MD.resources.upgradeCost(id);
            if (c < bestCost) { best = id; bestCost = c; }
          }
          if (!best || st.resources.essence - bestCost < reserve) break;
          MD.resources.buyUpgrade(best);
        }
      }
    },
    tick(dt) { acc += dt; if (acc < 1) return; acc = 0; A.run(); }
  };
})(window.MD);

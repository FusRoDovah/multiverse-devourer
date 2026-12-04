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
        for (let n = 0; n < 50; n++) {
          let best = null, bestCost = Infinity;
          for (const id in st.automation.autoBuy) {
            if (!st.automation.autoBuy[id] || !MD.data.upgrades[id] || !MD.resources.canBuyUpgrade(id)) continue;
            const c = MD.resources.upgradeCost(id);
            if (c < bestCost) { best = id; bestCost = c; }
          }
          if (!best) break;
          MD.resources.buyUpgrade(best);
        }
      }
    },
    tick(dt) { acc += dt; if (acc < 1) return; acc = 0; A.run(); }
  };
})(window.MD);

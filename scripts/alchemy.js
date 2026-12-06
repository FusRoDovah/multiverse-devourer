/* scripts/alchemy.js — Equivalent Exchange (realm Fullmetal Alchemist).
   In the realm, skills cost no mana: each cast is paid in materials — Great Sage pays with your most plentiful material
   (trade goods only, never raid keys or the reserved items in alchemyConfig.reserve), 1 unit per 10 mana of the skill's cost —
   and the paid cast hits +50% harder. With nothing to pay, the rebound costs double mana. A Philosopher's Stone (equipped)
   pays for every cast. Explosion keeps its own rules (Manatite). state.alchemy = { exchanges, stone, paid: { itemId: n } }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.alchemyConfig;
  const AL = MD.alchemy = {
    active() { return !!MD.state && MD.realms.has('equivalentExchange') && !MD.tower.active(); },
    stone() { return !!MD.state && MD.equipment.equippedIn(C().stone) != null; },
    /** Material units a skill costs here (1 per 10 mana, at least 1). */
    units(id) { const info = MD.abilities.activeInfo(id); return info ? Math.max(1, Math.ceil((info.cost || 0) / C().manaPerUnit)) : 1; },
    /** The material Great Sage would pay with (most plentiful trade good, not reserved), or null. */
    material(need) {
      const items = MD.state.items, res = C().reserve; let best = null, bestN = 0;
      for (const k in MD.data.tradeGoods) { if (res.includes(k)) continue; const n = items[k] || 0; if (n > bestN) { best = k; bestN = n; } }
      return best && bestN >= (need || 1) ? best : null;
    },
    /** Would this cast be paid by Equivalent Exchange (stone or materials)? */
    covers(id) { return AL.active() && id !== 'explosion' && (AL.stone() || !!AL.material(AL.units(id))); },
    /** Mana a cast needs here (0 when exchanged, double without materials). */
    manaCost(id, base) { if (!AL.active() || id === 'explosion') return base; return AL.covers(id) ? 0 : base * C().rebound; },
    /** Pay for a cast. Returns true when it was an exchange (the hit gets the boost). */
    pay(id) {
      if (!AL.covers(id)) return false;
      const st = MD.state.alchemy;
      if (AL.stone()) { st.stone++; st.exchanges++; return true; }
      const n = AL.units(id), k = AL.material(n); if (!k) return false;
      MD.resources.spendItem(k, n); st.exchanges++; st.paid[k] = (st.paid[k] || 0) + n;
      return true;
    },
    boost() { return C().boost; }
  };
})(window.MD);

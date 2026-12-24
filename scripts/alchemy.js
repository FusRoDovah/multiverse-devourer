/* scripts/alchemy.js — Equivalent Exchange (realm Fullmetal Alchemist).
   In the realm, skills cost no mana: each cast is paid in materials — Great Sage pays with your most plentiful material
   (trade goods only, never raid keys or the reserved items in alchemyConfig.reserve), 1 unit per 10 mana of the skill's cost —
   and the paid cast hits +50% harder. You can pick the material (state.alchemy.pick; it pays while it lasts, then the automatic
   choice takes over) and lock materials so the automatic choice never uses them (state.alchemy.locked). With nothing to pay, the
   rebound costs double mana. A Philosopher's Stone (equipped) pays for every cast. Explosion keeps its own rules (Manatite).
   state.alchemy = { exchanges, stone, paid: { itemId: n }, pick, locked: { itemId: true } }. */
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
      need = need || 1;
      const items = MD.state.items, a = MD.state.alchemy, lock = a.locked || {}, pick = a.pick;
      if (pick && AL.payable(pick) && (items[pick] || 0) >= need) return pick; // your choice first
      let best = null, bestN = 0;
      for (const k in MD.data.tradeGoods) { if (!AL.payable(k) || lock[k] || MD.utility.vaulted(k)) continue; /* Treasury Guardian: the vault is never spent */ const n = items[k] || 0; if (n > bestN) { best = k; bestN = n; } }
      return best && bestN >= need ? best : null;
    },
    /** Can this item ever pay (a trade good that is not reserved)? */
    payable(k) { return !!MD.data.tradeGoods[k] && !C().reserve.includes(k); },
    /** Choose what pays (null/'' = automatic: most plentiful unlocked material). */
    setPick(k) { if (k && !AL.payable(k)) return false; MD.state.alchemy.pick = k || ''; MD.bus.emit('alchemy:changed'); return true; },
    /** Lock a material so automatic payment never uses it (your explicit choice still can). */
    toggleLock(k) { if (!AL.payable(k)) return false; const l = MD.state.alchemy.locked || (MD.state.alchemy.locked = {}); if (l[k]) delete l[k]; else l[k] = true; MD.bus.emit('alchemy:changed'); return true; },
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
  /* Combat rules (MD.combat.rule): Equivalent Exchange */
  { const C = MD.combat;
    C.rule('cast.cost', 100, 'alchemy', c => { c.cost = AL.manaCost(c.id, c.cost); }); // covered skills cost nothing, others rebound
    C.rule('cast.pay', 100, 'alchemy', c => !!AL.pay(c.id)); // paid in materials
    C.rule('ability.boost', 100, 'alchemy', a => { if (C.rt.exchange && !a.echo) a.mult *= 1 + AL.boost(); }); // +50% for an exchange
  }
})(window.MD);

/* abilities.js — owned abilities: acquisition, levels, mastery, loadout and auto-cast flags. */
(function (MD) {
  'use strict';

  const MASTERY = [10, 25, 50, 90, 150, 240, 370, 550, 800, 1150]; // cumulative points for mastery 1..10

  const A = MD.abilities = {
    MASTERY_MAX: MASTERY.length,
    owned(id) { return !!MD.state.abilities[id]; },
    def(id) { return MD.data.abilities[id]; },
    list() { return Object.keys(MD.state.abilities); },

    acquire(id, via) {
      const d = MD.data.abilities[id];
      if (!d || A.owned(id)) return false;
      MD.state.abilities[id] = { level: 1, mastery: 0, uses: 0, acquired: Date.now() };
      // Auto-equip into a free slot so a new active is immediately usable
      if (d.slottable) {
        const free = MD.state.loadout.indexOf(null);
        if (free >= 0) MD.state.loadout[free] = id;
        if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true;
      }
      MD.stats.invalidate();
      MD.log('Great Sage: Analysis complete. Acquired ' + d.name + '!' + (via ? ' (' + via + ')' : ''), 'absorb');
      MD.bus.emit('ability:acquired', { id });
      return true;
    },

    masteryLevel(id) {
      const a = MD.state.abilities[id]; if (!a) return 0;
      let l = 0; while (l < MASTERY.length && a.mastery >= MASTERY[l]) l++;
      return l;
    },
    masteryProgress(id) {
      const a = MD.state.abilities[id], l = A.masteryLevel(id);
      if (l >= MASTERY.length) return { level: l, frac: 1, next: null };
      const prev = l ? MASTERY[l - 1] : 0, next = MASTERY[l];
      return { level: l, frac: (a.mastery - prev) / (next - prev), cur: a.mastery, next };
    },
    gainMastery(id, pts) {
      const a = MD.state.abilities[id]; if (!a) return;
      const before = A.masteryLevel(id);
      a.mastery += pts;
      const after = A.masteryLevel(id);
      if (after > before) {
        MD.stats.invalidate();
        MD.log(A.def(id).name + ' reached mastery ' + after + '.', 'level');
        MD.bus.emit('ability:mastery', { id, level: after });
      }
    },

    /* ---- Levels (bought with essence) ---- */
    levelCost(id) {
      const d = A.def(id), a = MD.state.abilities[id];
      if (!d.upgrade || !a) return Infinity;
      return Math.ceil(d.upgrade.base * Math.pow(d.upgrade.growth, a.level - 1));
    },
    canLevel(id) {
      const d = A.def(id), a = MD.state.abilities[id];
      return !!(d && d.upgrade && a && a.level < d.upgrade.maxLevel && MD.resources.canAfford('essence', A.levelCost(id)));
    },
    levelUp(id) {
      if (!A.canLevel(id)) return false;
      MD.resources.spend('essence', A.levelCost(id));
      MD.state.abilities[id].level++;
      MD.stats.invalidate();
      MD.bus.emit('ability:level', { id });
      return true;
    },

    /* ---- Loadout ---- */
    equip(id, slot) {
      const d = A.def(id), lo = MD.state.loadout;
      if (!d || !d.slottable || !A.owned(id)) return false;
      if (slot == null) slot = lo.indexOf(null);
      if (slot < 0 || slot >= lo.length) return false;
      const existing = lo.indexOf(id);
      if (existing >= 0) lo[existing] = null;
      lo[slot] = id;
      MD.bus.emit('loadout:changed');
      return true;
    },
    unequip(id) {
      const lo = MD.state.loadout, i = lo.indexOf(id);
      if (i < 0) return false;
      lo[i] = null; MD.bus.emit('loadout:changed'); return true;
    },
    toggleAutoCast(id) {
      if (!A.owned(id)) return;
      MD.state.autoCast[id] = !MD.state.autoCast[id];
      MD.bus.emit('loadout:changed');
    },

    /** Effective numbers for an active ability (used by combat and UI). */
    activeInfo(id) {
      const d = A.def(id); if (!d || !d.active) return null;
      const s = MD.stats.get(), pw = MD.stats.abilityPower(id);
      return {
        cost: d.active.cost,
        cooldown: d.active.cooldown * (1 - s.cooldownPct),
        mult: d.active.mult * pw,
        power: pw
      };
    }
  };
})(window.MD);

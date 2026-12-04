/* abilities.js — owned abilities: acquisition, levels, mastery, loadout and auto-cast flags. */
(function (MD) {
  'use strict';

  const MASTERY = [10, 25, 50, 90, 150, 240, 370, 550, 800, 1150]; // cumulative points for mastery 1..10

  /** Merge branch modifiers (only stackable passives ever have more than one active). */
  function combineMods(list) {
    if (list.length <= 1) return list[0] ? list[0].mods : {};
    const m = {};
    for (const b of list) for (const k in b.mods) {
      const v = b.mods[k];
      if (k === 'passive' || k === 'mult' || k === 'cooldown' || k === 'statusDur' || k === 'statusPower') m[k] = (m[k] || 1) * v;
      else if (k === 'passiveAdd') { m.passiveAdd = m.passiveAdd || {}; for (const x in v) { if (x === 'resist') { m.passiveAdd.resist = m.passiveAdd.resist || {}; for (const el in v.resist) m.passiveAdd.resist[el] = (m.passiveAdd.resist[el] || 0) + v.resist[el]; } else m.passiveAdd[x] = (m.passiveAdd[x] || 0) + v[x]; } }
      else if (k === 'passiveSet') m.passiveSet = Object.assign({}, m.passiveSet, v);
      else if (typeof v === 'number') m[k] = (m[k] || 0) + v;
      else m[k] = v;
    }
    return m;
  }

  const A = MD.abilities = {
    MASTERY_MAX: MASTERY.length,
    owned(id) { return !!MD.state.abilities[id]; },
    def(id) { return MD.data.abilities[id]; },
    list() { return Object.keys(MD.state.abilities); },

    acquire(id, via) {
      const d = MD.data.abilities[id];
      if (!d || A.owned(id)) return false;
      MD.state.abilities[id] = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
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
      a.mastery += pts * (MD.state.sage.research.done.masteryAccel ? 1.5 : 1);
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

    /** Display name, including the chosen evolution branch or unique-skill tier. */
    displayName(id) {
      if (id === 'predator' || id === 'greatSage') return MD.evolution.uniqueName(id);
      const d = A.def(id);
      if (MD.evolution.stacks(id)) return d.name + ' (Unified)';
      const b = MD.evolution.branch(id);
      return b ? b.name : d.name;
    },

    /** Definition with the chosen branch's modifiers applied: { active, passive }. Single source for combat, stats and UI. */
    effective(id) {
      const d = A.def(id); if (!d) return null;
      const list = MD.state && MD.state.abilities[id] ? MD.evolution.activeBranches(id) : [];
      const b = list[0] || null, m = combineMods(list);
      let active = null, passive = null;
      if (d.active) {
        const a = d.active;
        active = Object.assign({}, a, {
          mult: a.mult * (m.mult || 1),
          cost: Math.max(0, a.cost + (m.cost || 0)),
          cooldown: a.cooldown * (m.cooldown || 1),
          pierce: m.pierce != null ? m.pierce : (a.pierce || 0),
          hits: m.hits || 1,
          statuses: (a.statuses || []).map(x => Object.assign({}, x, { dur: x.dur * (m.statusDur || 1), power: (x.power || 0) * (m.statusPower || 1) })).concat((m.addStatuses || []).map(x => Object.assign({}, x))),
          selfStatuses: (a.selfStatuses || []).concat(m.addSelf || []),
          tags: a.tags || []
        });
      }
      if (d.passive) {
        passive = {};
        const f = m.passive || 1;
        for (const k in d.passive) {
          const v = d.passive[k];
          if (k === 'resist') { passive.resist = {}; for (const el in v) passive.resist[el] = v[el] * f; }
          else passive[k] = (k === 'speedPct') ? v : v * f;
        }
        if (m.passiveSet) Object.assign(passive, m.passiveSet);
        if (m.passiveAdd) for (const k in m.passiveAdd) {
          if (k === 'resist') { passive.resist = passive.resist || {}; for (const el in m.passiveAdd.resist) passive.resist[el] = (passive.resist[el] || 0) + m.passiveAdd.resist[el]; }
          else passive[k] = (passive[k] || 0) + m.passiveAdd[k];
        }
      }
      return { active, passive, branch: b, branches: list };
    },

    /** Effective numbers for an active ability (used by combat and UI). */
    activeInfo(id) {
      const eff = A.effective(id); if (!eff || !eff.active) return null;
      const s = MD.stats.get(), pw = MD.stats.abilityPower(id), a = eff.active;
      return {
        active: a,
        cost: a.cost * (1 - s.manaCostPct),
        cooldown: a.cooldown * (1 - s.cooldownPct) * (id === 'explosion' && MD.sage.has('manatiteRefine') ? 0.8 : 1),
        mult: a.mult * pw * (1 + s.abilityDmgPct + (A.def(id).tier ? s.tieredDmgPct : 0)),
        tier: A.def(id).tier || 0,
        power: pw,
        hits: a.hits
      };
    }
  };
})(window.MD);

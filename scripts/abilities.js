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

    /* ---- Tensura skill evolution & fusion ---- */
    stage(id) { const a = MD.state.abilities[id]; return a && a.stage ? a.stage : 0; },
    merged(id) { const a = MD.state.abilities[id]; return a ? a.mergedInto || null : null; },
    /** Definition as it currently is: base def, overridden by its evolved form when evolved. */
    view(id) {
      const d = MD.data.abilities[id]; if (!d) return null;
      const ev = MD.data.skillEvolutions[id];
      return ev && MD.state && A.stage(id) >= 1 ? Object.assign({}, d, ev) : d;
    },
    /** Skill class key (MD.data.skillClasses); unique skills follow their tier. */
    skillClass(id) {
      if (id === 'predator' || id === 'greatSage') return MD.data.uniques[id][MD.evolution.tier(id)].cls || 'unique';
      return A.view(id).rarity;
    },
    evolutionFor(id) { return A.stage(id) === 0 ? MD.data.skillEvolutions[id] || null : null; },
    canEvolveSkill(id) {
      const ev = A.evolutionFor(id), why = [];
      if (!ev || !A.owned(id) || A.merged(id)) return { ok: false, why: ['Not evolvable'] };
      if (ev.secretOnly) return { ok: false, why: ['Only a dungeon secret can do this (' + MD.data.dungeons[ev.secretOnly].name + ', floor ' + MD.data.dungeons[ev.secretOnly].deep.floor + ')'] };
      if (ev.arrowOnly) return { ok: false, why: ['Only the Stand Arrow can do this (Golden Spirit, with it summoned and at mastery ' + A.MASTERY_MAX + ')'] };
      if (A.masteryLevel(id) < A.MASTERY_MAX) why.push('Mastery ' + A.MASTERY_MAX + ' (now ' + A.masteryLevel(id) + ')');
      if (MD.evolution.ep() < ev.ep) why.push(ev.ep + ' EP');
      return { ok: !why.length, why };
    },
    evolveSkill(id) {
      if (!A.canEvolveSkill(id).ok) return false;
      const ev = MD.data.skillEvolutions[id], a = MD.state.abilities[id], old = A.def(id).name;
      MD.resources.spend('evoPoints', ev.ep);
      a.stage = 1; a.level = 1; a.mastery = 0;
      MD.stats.invalidate();
      MD.log(old + ' evolved into ' + ev.name + '!', 'level');
      MD.bus.emit('ability:evolved', { id });
      return true;
    },
    canSynthesise() { return A.owned('degenerate') || MD.evolution.raphael(); },
    fusionInputOk(inp) {
      if (!A.owned(inp.id) || A.merged(inp.id)) return false;
      return inp.evolved ? A.stage(inp.id) >= 1 : A.masteryLevel(inp.id) >= A.MASTERY_MAX;
    },
    canFuse(fid) {
      const f = MD.data.skillFusions[fid], why = [];
      if (!f || A.owned(fid)) return { ok: false, why: ['Already fused'] };
      if (!A.canSynthesise()) why.push('Degenerate (Synthesis)');
      for (const inp of f.inputs) if (!A.fusionInputOk(inp)) why.push(inp.evolved ? (MD.data.skillEvolutions[inp.id].name + ' (evolved ' + A.def(inp.id).name + ')') : A.def(inp.id).name + ' at mastery ' + A.MASTERY_MAX);
      if (MD.evolution.ep() < f.ep) why.push(f.ep + ' EP');
      return { ok: !why.length, why };
    },
    fuse(fid) {
      if (!A.canFuse(fid).ok) return false;
      const f = MD.data.skillFusions[fid];
      MD.resources.spend('evoPoints', f.ep);
      for (const inp of f.inputs) { MD.state.abilities[inp.id].mergedInto = fid; A.unequip(inp.id); }
      A.acquire(fid, 'Synthesis: ' + f.inputs.map(i => A.view(i.id).name).join(' + '));
      MD.bus.emit('ability:fused', { id: fid });
      return true;
    },

    acquire(id, via) {
      const d = MD.data.abilities[id];
      if (!d || A.owned(id)) return false;
      MD.state.abilities[id] = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
      // Anything learned inside the Infinite Tower is borrowed: it disappears when the climb ends (see MD.tower.endTemp)
      const temp = MD.tower && MD.tower.active();
      if (temp) MD.state.abilities[id].temp = 'tower';
      // A first Stand goes straight into the Stand slot
      if (d.stand) { if (!MD.state.stand) MD.state.stand = id; if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true; }
      if (d.hero) { if (!MD.state.hero) MD.state.hero = id; if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true; }
      // A first Servant answers the summons straight away
      if (d.servant) { if (!MD.state.servant) MD.state.servant = id; if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true; }
      // Auto-equip into a free slot so a new active is immediately usable
      if (d.slottable) {
        const free = MD.state.loadout.indexOf(null);
        if (free >= 0) MD.state.loadout[free] = id;
        if (!(id in MD.state.autoCast)) MD.state.autoCast[id] = true;
      }
      MD.stats.invalidate();
      MD.log('Great Sage: Analysis complete. Acquired ' + d.name + '!' + (via ? ' (' + via + ')' : '') + (temp ? ' — temporary: it only lasts while you are in the Tower.' : ''), 'absorb');
      MD.bus.emit('ability:acquired', { id });
      return true;
    },

    /** Does this owned ability's passive apply right now? Stands and Servants only while they are in their slot. */
    passiveActive(id) {
      const st = MD.state, d = A.def(id), eff = A.effective(id);
      if (!d || !eff || !eff.passive) return false;
      if (d.servant) return MD.fate.servant() === id; // only the Servant in the slot (in a Grail Draft: the one you sent, owned or not)
      if (!st.abilities[id]) return false;
      if (d.stand && st.stand !== id) return false;
      return true;
    },
    /** Does this passive train mastery from kills? Hero powers' passives always apply, but only the hero in the slot trains. */
    passiveTrains(id) {
      if (!A.passiveActive(id)) return false;
      const d = A.def(id); return !(d.hero && MD.state.hero !== id);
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
      a.mastery += pts * (MD.state.sage.research.done.masteryAccel ? 1.5 : 1) * (1 + MD.stats.get().masteryPct);
      const after = A.masteryLevel(id);
      if (after > before) {
        MD.stats.invalidate();
        MD.log(A.view(id).name + ' reached mastery ' + after + '.', 'level');
        MD.bus.emit('ability:mastery', { id, level: after });
      }
    },

    /* ---- Levels (bought with essence) ---- */
    /** Ability cost rework (v1.97.0): mana costs grow with your mana pool (+1× per 4,000 max mana above 500), so late-game
     *  casting draws on Mana Vessel / mana regen instead of being free. */
    MANA_SCALE: 4000,
    manaScale(s) { s = s || MD.stats.get(); return 1 + Math.max(0, (s.maxMana || 0) - 500) / A.MANA_SCALE; },
    levelCost(id) {
      const d = A.view(id), a = MD.state.abilities[id];
      if (!d.upgrade || !a) return Infinity;
      return Math.ceil(d.upgrade.base * Math.pow(d.upgrade.growth, a.level - 1));
    },
    canLevel(id) {
      const d = A.view(id), a = MD.state.abilities[id];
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
    /* ---- Stand slot (JoJo): one Stand at a time, separate from the loadout ---- */
    isStand(id) { const d = A.def(id); return !!(d && d.stand); },
    equipStand(id) {
      if (!A.isStand(id) || !A.owned(id)) return false;
      MD.state.stand = id; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true;
    },
    unequipStand() { if (!MD.state.stand) return false; MD.state.stand = null; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true; },
    toggleAutoCast(id) {
      if (!A.owned(id)) return;
      MD.state.autoCast[id] = !MD.state.autoCast[id];
      MD.bus.emit('loadout:changed');
    },

    /** A secret ability (hiddenUntilOwned) is '???' until you own it (Grail Draft: Miyu, Chloe, Kaleido Liner). */
    hidden(id) { const d = MD.data.abilities[id]; return !!(d && d.hiddenUntilOwned && !A.owned(id)); },
    shownName(id) { return A.hidden(id) ? '???' : A.view(id).name; },
    /** Display name, including the chosen evolution branch or unique-skill tier. */
    displayName(id) {
      if (id === 'predator' || id === 'greatSage') return MD.evolution.uniqueName(id);
      const d = A.view(id);
      if (MD.evolution.stacks(id)) return d.name + ' (Unified)';
      const b = MD.evolution.branch(id);
      return b ? b.name : d.name;
    },

    /** Definition with the chosen branch's modifiers applied: { active, passive }. Single source for combat, stats and UI. */
    effective(id) {
      const d = A.view(id); if (!d) return null;
      const list = MD.state && MD.state.abilities[id] ? MD.evolution.activeBranches(id) : [];
      const wv = d.weapon && MD.state && MD.ultrakill.variantDef(id); // ULTRAKILL: the weapon's variant
      const b = list[0] || null, m = combineMods(wv ? list.concat([wv]) : list);
      let active = null, passive = null;
      if (d.active) {
        const a = d.active;
        active = Object.assign({}, a, {
          mult: a.mult * (m.mult || 1),
          cost: Math.max(0, a.cost + (m.cost || 0)),
          cooldown: a.cooldown * (m.cooldown || 1),
          pierce: m.pierce != null ? m.pierce : (a.pierce || 0),
          hits: m.hits || a.hits || 1,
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
        cost: a.cost * (1 - s.manaCostPct) * A.manaScale(s),
        cooldown: a.cooldown * (1 - s.cooldownPct) * (id === 'explosion' && MD.sage.has('manatiteRefine') ? 0.8 : 1),
        mult: a.mult * pw * (1 + s.abilityDmgPct + (A.def(id).tier ? s.tieredDmgPct : 0)) * (A.isStand(id) ? 1 + s.standPowerPct : 1) * (A.def(id).hero ? MD.heroX.heroMult() : 1),
        tier: A.def(id).tier || 0,
        power: pw,
        hits: a.hits
      };
    }
  };
})(window.MD);

/* evolution.js — Phase 2 progression: Evolution Points, species, unique-skill chains,
   archetype nodes (with attunement + partial respec), ability branches and synergy discovery. */
(function (MD) {
  'use strict';
  const D = () => MD.data;
  let tickAcc = 0;

  const E = MD.evolution = {
    ev() { return MD.state.evolution; },
    ep() { return MD.state.resources.evoPoints; },

    /* ---------- Requirements ---------- */
    analysedFull() { const a = MD.state.sage.analysis; let n = 0; for (const k in a) if (a[k] >= 100) n++; return n; },
    bossDefeated(enemyId) {
      for (const rid in MD.state.realm.progress) {
        const r = MD.data.realms[rid], p = MD.state.realm.progress[rid];
        if (!r) continue;
        for (let i = 0; i < r.zones.length; i++) if (r.zones[i].boss === enemyId && p.bossesDefeated[i]) return true;
      }
      return false;
    },
    /** Returns { ok, text, have } for one requirement. */
    check(r) {
      const st = MD.state;
      switch (r.type) {
        case 'level': return { ok: st.player.level >= r.value, text: 'Level ' + r.value, have: st.player.level };
        case 'sageLevel': return { ok: st.sage.level >= r.value, text: 'Great Sage level ' + r.value, have: st.sage.level };
        case 'predatorLevel': return { ok: st.predator.level >= r.value, text: 'Predator level ' + r.value, have: st.predator.level };
        case 'absorbs': return { ok: st.stats.absorbs >= r.value, text: r.value + ' absorptions', have: st.stats.absorbs };
        case 'analysedFull': { const n = E.analysedFull(); return { ok: n >= r.value, text: r.value + ' enemies fully analysed', have: n }; }
        case 'boss': return { ok: E.bossDefeated(r.enemy), text: 'Defeat ' + MD.data.enemies[r.enemy].name };
        case 'owns': return { ok: MD.abilities.owned(r.ability), text: 'Own ' + MD.data.abilities[r.ability].name };
        case 'research': return { ok: MD.sage.has(r.id), text: 'Research ' + MD.data.research[r.id].name };
        case 'uniqueTier': return { ok: E.ev().uniques[r.skill] >= r.tier, text: MD.data.uniques[r.skill][r.tier].name };
        case 'species': return { ok: E.ev().species >= r.value, text: MD.data.species[r.value].name };
        case 'locked': return { ok: false, text: r.text, locked: true };
      }
      return { ok: false, text: 'Unknown requirement' };
    },
    checkAll(reqs) { const list = (reqs || []).map(E.check); return { ok: list.every(x => x.ok), list, locked: list.some(x => x.locked) }; },

    /* ---------- Evolution Points (idempotent one-time claims) ---------- */
    claim(key, amount, why) {
      const c = E.ev().claimed; if (c[key]) return false;
      c[key] = true;
      MD.resources.add('evoPoints', amount);
      MD.log('+' + amount + ' Evolution Point' + (amount > 1 ? 's' : '') + ': ' + why + '.', 'level');
      MD.bus.emit('evolution:ep', { amount });
      return true;
    },
    /** Grant every EP milestone already reached. Safe to call any time (old saves get retroactive EP). */
    claimAll() {
      const st = MD.state, src = MD.data.epSources;
      for (const rid in st.realm.progress) {
        const r = MD.data.realms[rid]; if (!r) continue;
        r.zones.forEach((z, i) => {
          if (MD.combat.zoneClearedIn(rid, i)) E.claim('zone:' + rid + ':' + i, src.zoneClear, z.name + ' cleared');
        });
      }
      for (const b in src.boss) if (E.bossDefeated(b)) E.claim('boss:' + b, src.boss[b], MD.data.enemies[b].name + ' defeated');
      for (let l = src.levelEvery; l <= st.player.level; l += src.levelEvery) E.claim('level:' + l, 1, 'reached level ' + l);
      for (let l = src.predatorEvery; l <= st.predator.level; l += src.predatorEvery) E.claim('pred:' + l, 1, 'Predator level ' + l);
      for (let l = src.sageEvery; l <= st.sage.level; l += src.sageEvery) E.claim('sage:' + l, 1, 'Great Sage level ' + l);
      for (const id in st.abilities) for (const m of src.masteryAt) if (MD.abilities.masteryLevel(id) >= m) E.claim('mastery:' + id + ':' + m, 1, MD.abilities.displayName(id) + ' mastery ' + m);
      for (const id in E.ev().synergies) E.claim('syn:' + id, src.synergy, 'synergy ' + MD.data.synergies[id].name + ' discovered');
    },

    /* ---------- Species ---------- */
    species() { return MD.data.species[E.ev().species]; },
    nextSpecies() { return MD.data.species[E.ev().species + 1] || null; },
    canEvolveSpecies() {
      const n = E.nextSpecies(); if (!n) return false;
      return E.checkAll(n.req).ok && E.ep() >= n.cost;
    },
    evolveSpecies() {
      if (!E.canEvolveSpecies()) return false;
      const n = E.nextSpecies();
      MD.resources.spend('evoPoints', n.cost);
      E.ev().species++;
      if (E.ev().species >= 2) while (MD.state.loadout.length < 4) MD.state.loadout.push(null);
      MD.stats.invalidate();
      MD.state.player.hp = MD.stats.get().maxHp;
      MD.log('You evolved into a ' + n.name + '!', 'level');
      MD.bus.emit('evolution:changed', { kind: 'species' });
      return true;
    },
    speciesBonus() {
      const out = { hpPct: 0, atkPct: 0, manaPct: 0 };
      for (let i = 1; i <= E.ev().species; i++) { const b = MD.data.species[i].bonus; for (const k in b) out[k] += b[k]; }
      return out;
    },
    slotCount() { return E.ev().species >= 2 ? 4 : 3; },

    /* ---------- Unique skills ---------- */
    tier(skill) { return E.ev().uniques[skill] || 0; },
    uniqueName(skill) { return MD.data.uniques[skill][E.tier(skill)].name; },
    nextUnique(skill) { return MD.data.uniques[skill][E.tier(skill) + 1] || null; },
    canEvolveUnique(skill) { const n = E.nextUnique(skill); return !!n && E.checkAll(n.req).ok && E.ep() >= n.cost; },
    evolveUnique(skill) {
      if (!E.canEvolveUnique(skill)) return false;
      const n = E.nextUnique(skill);
      MD.resources.spend('evoPoints', n.cost);
      E.ev().uniques[skill]++;
      MD.stats.invalidate();
      MD.log((skill === 'greatSage' ? 'Great Sage' : 'Predator') + ' evolved into ' + n.name + '!', 'level');
      if (skill === 'predator') MD.predator.recheckAll();
      if (skill === 'greatSage') { MD.sage.fillSlots(); E.discoverSynergies(); }
      MD.bus.emit('evolution:changed', { kind: 'unique', skill });
      return true;
    },
    raphael() { return E.tier('greatSage') >= 1; },
    gluttony() { return E.tier('predator') >= 1; },

    /* ---------- Archetypes ---------- */
    attunement(track) {
      const st = MD.state;
      switch (track) {
        case 'devourer': return st.stats.absorbs;
        case 'chronarch': return st.stats.tempo;
        case 'arcane': return st.stats.spellCasts;
        case 'chimera': return Object.keys(st.abilities).length;
        case 'architect': {
          let n = 0;
          for (const rid in st.realm.progress) { const r = MD.data.realms[rid]; if (!r) continue; r.zones.forEach((z, i) => { if (MD.combat.zoneClearedIn(rid, i)) n++; }); }
          for (const b in MD.data.epSources.boss) if (E.bossDefeated(b)) n++;
          for (const id of ['autocast', 'autoAdvance', 'prediction', 'autoSynth', 'researchQueue', 'autoBuy']) if (MD.sage.has(id)) n++;
          return n;
        }
      }
      return 0;
    },
    nodes(track) { return E.ev().nodes[track] || 0; },
    nodeStatus(track, i) {
      const a = MD.data.archetypes[track], have = E.nodes(track);
      if (i >= a.nodes.length) return { state: 'maxed' };
      if (i < have) return { state: 'owned' };
      if (i > have) return { state: 'later', why: 'Buy the previous node first' };
      if (E.attunement(track) < a.thresholds[i]) return { state: 'attune', why: 'Needs ' + a.thresholds[i] + ' ' + a.attune.label + ' (have ' + E.attunement(track) + ')' };
      if (i >= 3 && E.ev().species < 1) return { state: 'species', why: 'Needs the Demon Slime evolution' };
      if (E.ep() < a.nodes[i].cost) return { state: 'ep', why: 'Needs ' + a.nodes[i].cost + ' EP' };
      return { state: 'ready' };
    },
    buyNode(track) {
      const i = E.nodes(track);
      if (i >= 5 || E.nodeStatus(track, i).state !== 'ready') return false;
      const node = MD.data.archetypes[track].nodes[i];
      MD.resources.spend('evoPoints', node.cost);
      E.ev().nodes[track] = i + 1;
      MD.stats.invalidate();
      MD.log('Archetype node gained: ' + MD.data.archetypes[track].name + ' — ' + node.name + '.', 'level');
      MD.bus.emit('evolution:changed', { kind: 'node', track });
      return true;
    },
    respecCost() { return Math.ceil(400 * Math.pow(3, E.ev().respecs)); },
    canRespec(track) { return E.nodes(track) > 0 && MD.resources.canAfford('essence', E.respecCost()); },
    /** Partial respec: refunds one track's EP for Essence. Cost triples each time. */
    respec(track) {
      if (!E.canRespec(track)) return false;
      MD.resources.spend('essence', E.respecCost());
      const a = MD.data.archetypes[track]; let refund = 0;
      for (let i = 0; i < E.nodes(track); i++) refund += a.nodes[i].cost;
      E.ev().nodes[track] = 0; E.ev().respecs++;
      MD.resources.add('evoPoints', refund);
      MD.stats.invalidate();
      MD.log('Respec: ' + a.name + ' reset, ' + refund + ' EP refunded.', 'warn');
      MD.bus.emit('evolution:changed', { kind: 'respec' });
      return true;
    },
    /** Title from the two strongest tracks. Hybrid when they are close. */
    title() {
      const tr = Object.keys(MD.data.archetypes).map(k => ({ k, n: E.nodes(k) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
      if (!tr.length) return 'Unaligned';
      const A = MD.data.archetypes;
      if (tr.length > 1 && tr[0].n - tr[1].n <= 1) return A[tr[0].k].name + ' / ' + A[tr[1].k].name;
      return A[tr[0].k].name;
    },
    /** Sum of all owned node mods (read by stats.js). */
    nodeMods() {
      const out = {};
      for (const k in MD.data.archetypes) {
        const n = E.nodes(k), nodes = MD.data.archetypes[k].nodes;
        for (let i = 0; i < n; i++) for (const m in nodes[i].mods) out[m] = (out[m] || 0) + nodes[i].mods[m];
      }
      return out;
    },
    has(mod) { return !!E.nodeMods()[mod]; },

    /* ---------- Ability branches ---------- */
    branch(abilityId) {
      const id = E.ev().branches[abilityId]; if (!id) return null;
      return (MD.data.branches[abilityId] || []).find(b => b.id === id) || null;
    },
    branchStatus(abilityId, b) {
      const a = MD.state.abilities[abilityId];
      if (!a) return { ok: false, why: ['Ability not owned'] };
      if (E.ev().branches[abilityId]) return { ok: false, why: ['A branch is already chosen'] };
      const why = [], r = b.req;
      if (r.mastery && MD.abilities.masteryLevel(abilityId) < r.mastery) why.push('Mastery ' + r.mastery + ' (have ' + MD.abilities.masteryLevel(abilityId) + ')');
      if (r.kills && a.kills < r.kills) why.push(r.kills + ' finishing blows with it (have ' + a.kills + ')');
      if (r.procs && a.procs < r.procs) why.push(r.procs + ' successful ' + (abilityId === 'shadowMotion' ? 'dodges' : 'interrupts') + ' (have ' + a.procs + ')');
      if (r.manual && a.manual < r.manual) why.push(r.manual + ' manual casts (have ' + a.manual + ')');
      if (E.ep() < b.ep) why.push(b.ep + ' EP');
      return { ok: why.length === 0, why };
    },
    chooseBranch(abilityId, branchId) {
      const b = (MD.data.branches[abilityId] || []).find(x => x.id === branchId);
      if (!b || !E.branchStatus(abilityId, b).ok) return false;
      MD.resources.spend('evoPoints', b.ep);
      E.ev().branches[abilityId] = b.id;
      MD.stats.invalidate();
      MD.log(MD.data.abilities[abilityId].name + ' evolved: ' + b.name + '.', 'level');
      MD.bus.emit('evolution:changed', { kind: 'branch', abilityId });
      return true;
    },
    branchRespecCost() { return Math.ceil(250 * Math.pow(2, E.ev().branchRespecs)); },
    resetBranch(abilityId) {
      const b = E.branch(abilityId); if (!b || !MD.resources.canAfford('essence', E.branchRespecCost())) return false;
      MD.resources.spend('essence', E.branchRespecCost());
      delete E.ev().branches[abilityId]; E.ev().branchRespecs++;
      MD.resources.add('evoPoints', b.ep);
      MD.stats.invalidate();
      MD.log(MD.data.abilities[abilityId].name + ' reverted to its base form. ' + b.ep + ' EP refunded.', 'warn');
      MD.bus.emit('evolution:changed', { kind: 'branch', abilityId });
      return true;
    },

    /* ---------- Synergies ---------- */
    synergy(id) { return !!E.ev().synergies[id]; },
    synergyStatus(id) {
      const s = MD.data.synergies[id], st = MD.state;
      const owned = s.pair.every(a => MD.abilities.owned(a));
      const mastery = s.pair.reduce((t, a) => t + MD.abilities.masteryLevel(a), 0);
      return { owned, mastery, sageOk: st.sage.level >= 3 || E.raphael(), masteryOk: E.raphael() || mastery >= s.need };
    },
    discoverSynergies() {
      for (const id in MD.data.synergies) {
        if (E.synergy(id)) continue;
        const x = E.synergyStatus(id);
        if (x.owned && x.sageOk && x.masteryOk) {
          E.ev().synergies[id] = true;
          MD.stats.invalidate();
          MD.log('Great Sage: Synergy discovered — ' + MD.data.synergies[id].name + '. ' + MD.data.synergies[id].desc, 'sage');
          MD.bus.emit('evolution:synergy', { id });
        }
      }
    },

    /** Called by the loop; does the cheap periodic checks once per second. */
    tick(dt) {
      tickAcc += dt; if (tickAcc < 1) return; tickAcc = 0;
      E.discoverSynergies();
      E.claimAll();
    }
  };
})(window.MD);

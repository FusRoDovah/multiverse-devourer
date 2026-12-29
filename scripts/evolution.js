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
        for (const z of r.zones) if (z.boss === enemyId && p.bossesDefeated[z.id]) return true;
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
        case 'item': { const n = MD.resources.itemCount(r.item); return { ok: n >= (r.value || 1), text: 'Own ' + (r.value || 1) + '× ' + MD.data.items[r.item].name, have: n }; }
        case 'zoneCleared': { const R = MD.data.realms[r.realm], z = R && R.zones.find(x => x.id === r.zone), p = st.realm.progress[r.realm], k = (p && p.zoneKills && p.zoneKills[r.zone]) || 0; return { ok: !!z && (k >= z.killsToClear || !!(p && p.bossesDefeated && p.bossesDefeated[r.zone])), text: 'Clear ' + (z ? z.name : r.zone), have: k }; }
        case 'allRealms': { const n = MD.between.finishedCount(), t = MD.between.others().length; return { ok: MD.between.allDone(), text: 'Finish every other world (' + n + '/' + t + ' last bosses defeated)', have: n }; }
        case 'achievementsAll': { const n = MD.between.achievementsLeft().length; return { ok: n === 0, text: n ? 'Earn every achievement (' + n + ' left)' : 'Earn every achievement' }; }
        case 'draftTitle': { const t = (st.grailWar && st.grailWar.draft && st.grailWar.draft.titles) || 0; return { ok: t >= (r.value || 1), text: 'Win the Grail Draft', have: t }; }
        case 'raid': return { ok: !!(st.raids && st.raids.cleared[r.raid]), text: 'Clear the raid ' + MD.data.raids[r.raid].name };
        case 'towerFloor': return { ok: st.tower.best >= r.value, text: 'Clear Infinite Tower floor ' + r.value, have: st.tower.best };
        case 'dungeonFloor': { const b = Math.max(0, ...Object.values(st.dungeons.best)); return { ok: b >= r.value, text: 'Reach floor ' + r.value + ' in any dungeon', have: b }; }
        case 'raidsCleared': { const n = Object.keys(st.raids.cleared).filter(k => st.raids.cleared[k] > 0).length; return { ok: n >= r.value, text: 'Clear ' + r.value + ' different raids', have: n }; }
        case 'gearOwned': { const n = new Set(Object.keys(st.equipment.owned).concat(Object.keys(st.equipment.imprints || {}))).size; return { ok: n >= r.value, text: 'Own ' + r.value + ' pieces of gear (absorbed ones count)', have: n }; }
        case 'prestige': return { ok: MD.state.prestige.count >= r.value, text: r.value === 1 ? 'Reincarnate once' : 'Reincarnate ' + r.value + ' times', have: MD.state.prestige.count };
        case 'favour': { const f = MD.walpurgis.favour(r.lord), L = MD.data.demonLords[r.lord]; return { ok: f >= r.value, text: (L ? L.name : r.lord) + '\'s favour ' + r.value + '+', have: f }; }
        case 'walpurgis': return { ok: !!(st.walpurgis && st.walpurgis.sessions >= r.value), text: 'Attend the Walpurgis Banquet' };
        case 'tech': return { ok: !!(st.tech && st.tech.done[r.id]), text: 'Technology: ' + MD.data.techNodes[r.id].name };
        case 'alliesNamed': { const n = Object.keys((st.tempest && st.tempest.allies) || {}).length; return { ok: n >= r.value, text: r.value + ' allies named in Tempest', have: n }; }
        case 'stage': { const n = MD.abilities.owned(r.ability) ? MD.abilities.stage(r.ability) : -1; return { ok: n >= r.value, text: MD.abilities.stageDef(r.ability, r.value).name + ' (' + MD.data.abilities[r.ability].name + ')' }; }
        case 'gearHad': { const e = st.equipment; return { ok: !!(e.owned[r.item] || (e.imprints && e.imprints[r.item])), text: 'Own or absorb ' + MD.data.equipment[r.item].name }; }
        case 'abyssDeepest': { const d = (st.abyss && st.abyss.deepest) || 0; return { ok: d >= r.value, text: 'Reach layer ' + r.value + ' of the Abyss', have: d }; }
        case 'ally': return { ok: !!(st.tempest && st.tempest.allies[r.ally]), text: 'Name ' + MD.data.allies[r.ally].name + ' in Tempest' };
        case 'building': { const l = MD.tempest.level(r.id); return { ok: l >= r.value, text: MD.data.buildings[r.id].name + ' level ' + r.value + ' in Tempest', have: l }; }
        case 'realm': return { ok: !!st.realm.unlocked[r.realm], text: 'Reach ' + MD.data.realms[r.realm].name };
        case 'ultrakillRank': { const R = MD.data.ultrakillConfig.ranks, b = st.ultrakill ? st.ultrakill.bestRank : 0; return { ok: b >= r.value, text: 'Reach the style rank ' + R[r.value].name, have: b }; }
        case 'tes': return MD.tes.check(r); // The Elder Scrolls: worlds that open to a name
        case 'analysis': { const a = MD.sage.analysis(r.enemy); return { ok: a >= r.value, text: r.value + '% analysis of ' + MD.data.enemies[r.enemy].name, have: Math.floor(a) }; }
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
      while (MD.state.loadout.length < E.slotCount()) MD.state.loadout.push(null);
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
    slotCount() { return 3 + (E.ev().species >= 2 ? 1 : 0) + (MD.state.prestige && MD.state.prestige.tree.extraSlot ? 1 : 0) + MD.ascension.extraSlot(); },
    ciel() { return E.tier('greatSage') >= 2; },
    beelzebuth() { return E.tier('predator') >= 2; },
    azathoth() { return E.tier('predator') >= 3; },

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
      if (n.consumes && MD.state.abilities[n.consumes]) {
        MD.state.abilities[n.consumes].mergedInto = skill; // kept (effects still apply) but merged into the unique skill
        MD.abilities.unequip(n.consumes);
        MD.log(MD.data.abilities[n.consumes].name + ' was merged into ' + n.name + '.', 'absorb');
      }
      MD.stats.invalidate();
      MD.log((skill === 'greatSage' ? 'Great Sage' : 'Predator') + ' evolved into ' + n.name + '!', 'level');
      if (skill === 'predator') MD.predator.recheckAll();
      if (skill === 'greatSage') { MD.sage.fillSlots(); E.discoverSynergies(); E.grantRaphaelBranches(); }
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
        case 'commander': { let n = 0; const al = st.tempest && st.tempest.allies; for (const id in al || {}) n += al[id].kills || 0; return n; }
        case 'brawler': return st.stats.basicHits || 0;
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
      const P = E.paths(); // the first nodes you buy choose your paths (no re-attunement for an empty slot)
      if (!P.primary) P.primary = track; else if (!P.secondary && P.primary !== track) P.secondary = track;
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
      refund += E.rankSpent(track);
      E.ev().nodes[track] = 0; E.ev().ranks[track] = 0; E.ev().respecs++;
      MD.resources.add('evoPoints', refund);
      MD.stats.invalidate();
      MD.log('Respec: ' + a.name + ' reset, ' + refund + ' EP refunded.', 'warn');
      MD.bus.emit('evolution:changed', { kind: 'respec' });
      return true;
    },
    /* ---------- Attuned Paths (v1.75.0) ---------- */
    paths() { const ev = E.ev(); return ev.paths || (ev.paths = { primary: null, secondary: null, until: 0, changes: 0 }); },
    pathOf(track) { const P = E.paths(); return P.primary === track ? 'primary' : P.secondary === track ? 'secondary' : null; },
    reattuning(now) { return E.paths().until > (now == null ? Date.now() : now); },
    /** Put an archetype on a path ('primary' | 'secondary'; null track = empty). Taking the other path's archetype swaps them. */
    setPath(slot, track, now) {
      const P = E.paths(), A = MD.data.archetypes, other = slot === 'primary' ? 'secondary' : 'primary';
      if ((slot !== 'primary' && slot !== 'secondary') || (track && !A[track]) || P[slot] === track) return false;
      const had = P[slot];
      if (track && P[other] === track) P[other] = had || null;
      P[slot] = track || null;
      if (had) { P.until = (now == null ? Date.now() : now) + MD.data.archetypeConfig.reattuneMin * 60000; P.changes++; } // filling an empty path is free
      MD.stats.invalidate();
      MD.log('Attuned Paths: ' + (track ? A[track].name : 'nothing') + ' on your ' + slot + ' path' + (had ? ' — re-attuning for ' + MD.data.archetypeConfig.reattuneMin + ' minutes.' : '.'), 'info');
      MD.bus.emit('evolution:changed', { kind: 'path' });
      return true;
    },
    /** Game loop: refresh stats once re-attunement ends. */
    pathTick(now) {
      if (!MD.state) return; const P = E.paths(), on = E.reattuning(now);
      if (E._re && !on) { MD.stats.invalidate(); MD.log('Attuned Paths: re-attunement complete — your archetypes are at full strength.', 'good'); MD.bus.emit('evolution:changed', { kind: 'path' }); }
      E._re = on; return P;
    },
    /* Ranks: past the keystone, attunement keeps paying (primary only). */
    rank(track) { return E.ev().ranks[track] || 0; },
    rankNeed(track, r) { const a = MD.data.archetypes[track]; return Math.ceil(a.thresholds[4] * Math.pow(a.rankGrowth, r)); },
    rankCost(r) { const c = MD.data.archetypeConfig; return Math.ceil(c.rankCost * Math.pow(c.rankCostGrowth, r - 1)); },
    rankSpent(track) { let n = 0; for (let r = 1; r <= E.rank(track); r++) n += E.rankCost(r); return n; },
    rankStatus(track) {
      const r = E.rank(track) + 1, c = MD.data.archetypeConfig;
      if (r > c.rankMax) return { state: 'maxed' };
      if (E.nodes(track) < 5) return { state: 'later', why: 'Gain the keystone (node 5) first' };
      if (E.attunement(track) < E.rankNeed(track, r)) return { state: 'attune', why: 'Needs ' + MD.fmt(E.rankNeed(track, r)) + ' ' + MD.data.archetypes[track].attune.label + ' (have ' + MD.fmt(E.attunement(track)) + ')' };
      if (E.ep() < E.rankCost(r)) return { state: 'ep', why: 'Needs ' + E.rankCost(r) + ' EP' };
      return { state: 'ready' };
    },
    buyRank(track) {
      if (E.rankStatus(track).state !== 'ready') return false;
      const r = E.rank(track) + 1; MD.resources.spend('evoPoints', E.rankCost(r)); E.ev().ranks[track] = r;
      MD.stats.invalidate(); MD.log(MD.data.archetypes[track].name + ' rank ' + r + '.', 'level');
      MD.bus.emit('evolution:changed', { kind: 'rank', track }); return true;
    },
    /** Title from your paths (hybrid with a secondary). */
    title() {
      const P = E.paths(), A = MD.data.archetypes;
      if (!P.primary) return 'Unaligned';
      return A[P.primary].name + (P.secondary ? ' / ' + A[P.secondary].name : '');
    },
    /** How strongly each owned node applies (0 = dormant). */
    nodePower(track, i) {
      const c = MD.data.archetypeConfig, w = E.pathOf(track);
      if (w === 'primary') return 1;
      if (w === 'secondary' && i < c.secondaryNodes) return c.secondaryPower;
      return 0;
    },
    /** Mods of the active paths (read by stats.js). */
    nodeMods() {
      const out = {}, c = MD.data.archetypeConfig, flags = c.flags, re = E.reattuning() ? c.reattunePower : 1;
      const add = (m, f) => { for (const k in m) { const v = flags.indexOf(k) >= 0 ? m[k] : m[k] * f * re; out[k] = flags.indexOf(k) >= 0 ? Math.max(out[k] || 0, v) : (out[k] || 0) + v; } };
      for (const k in MD.data.archetypes) {
        const n = E.nodes(k), a = MD.data.archetypes[k];
        for (let i = 0; i < n; i++) { const f = E.nodePower(k, i); if (f > 0) add(a.nodes[i].mods, f); }
        if (E.pathOf(k) === 'primary' && E.rank(k)) { const rm = {}; for (const m in a.rankMods) rm[m] = a.rankMods[m] * E.rank(k); add(rm, 1); }
      }
      const cap = 0.25, realms = Object.keys(MD.state.realm.unlocked || {}).length; // scaling nodes (v1.77.0)
      if (out.livingArmour) out.defPct = (out.defPct || 0) + Math.min(0.4, out.livingArmour * Object.keys(MD.state.abilities).length);
      if (out.longAbsence) out.offlineEffAdd = (out.offlineEffAdd || 0) + Math.min(cap, out.longAbsence * realms);
      if (out.infrastructure) { const v = Math.min(cap, out.infrastructure * realms); out.upgradeCostPct = (out.upgradeCostPct || 0) + v; out.researchSpeedPct = (out.researchSpeedPct || 0) + v; }
      if (out.banner) { const TP = MD.tempest, n = (TP.st().party || []).filter(id => MD.data.allies[id] && TP.active(id)).length; out.atkPct = (out.atkPct || 0) + out.banner * n; out.hpPct = (out.hpPct || 0) + out.banner * n; }
      return out;
    },
    has(mod) { return !!E.nodeMods()[mod]; },

    /* ---------- Ability branches & modes ----------
       First branch: a choice (mastery/usage reqs + EP). Second branch: unlocked at mastery 10 (+ its reqs + EP),
       or granted free by Raphael. With both owned, actives and contradictory passives become switchable modes;
       compatible passives (MD.data.stackableBranches) simply apply both at once. */
    MODE_SWITCH_CD: 3,
    ownedBranches(abilityId) { return E.ev().branchOwned[abilityId] || []; },
    branch(abilityId) {
      const id = E.ev().branches[abilityId]; if (!id) return null;
      return (MD.data.branches[abilityId] || []).find(b => b.id === id) || null;
    },
    stacks(abilityId) { return (MD.data.stackableBranches.indexOf(abilityId) >= 0 || E.ciel()) && E.ownedBranches(abilityId).length >= 2; }, // Ciel fuses every pair
    hasModes(abilityId) { return E.ownedBranches(abilityId).length >= 2 && !E.stacks(abilityId); },
    /** Branch definitions currently in effect (both when stacking, otherwise the active mode). */
    activeBranches(abilityId) {
      if (E.stacks(abilityId)) return E.ownedBranches(abilityId).map(id => MD.data.branches[abilityId].find(b => b.id === id)).filter(Boolean);
      const b = E.branch(abilityId); return b ? [b] : [];
    },
    branchCost(abilityId, b) { return E.ownedBranches(abilityId).length && E.raphael() ? 0 : b.ep; },
    branchStatus(abilityId, b) {
      const a = MD.state.abilities[abilityId], owned = E.ownedBranches(abilityId);
      if (!a) return { ok: false, why: ['Ability not owned'] };
      if (owned.indexOf(b.id) >= 0) return { ok: false, owned: true, why: ['Already unlocked'] };
      const second = owned.length > 0, why = [];
      if (second && E.raphael()) return { ok: true, why: [], free: true };
      const r = b.req, ml = MD.abilities.masteryLevel(abilityId);
      const needMastery = second ? Math.max(10, r.mastery || 0) : r.mastery;
      if (needMastery && ml < needMastery) why.push('Mastery ' + needMastery + ' (have ' + ml + ')' + (second ? ' — or evolve Great Sage into Raphael' : ''));
      if (r.kills && a.kills < r.kills) why.push(r.kills + ' finishing blows with it (have ' + a.kills + ')');
      if (r.procs && a.procs < r.procs) why.push(r.procs + ' successful ' + (abilityId === 'shadowMotion' ? 'dodges' : 'interrupts') + ' (have ' + a.procs + ')');
      if (r.manual && a.manual < r.manual) why.push(r.manual + ' manual casts (have ' + a.manual + ')');
      if (E.ep() < b.ep) why.push(b.ep + ' EP');
      return { ok: why.length === 0, why };
    },
    chooseBranch(abilityId, branchId) {
      const b = (MD.data.branches[abilityId] || []).find(x => x.id === branchId);
      if (!b || !E.branchStatus(abilityId, b).ok) return false;
      const ev = E.ev(), cost = E.branchCost(abilityId, b), first = !E.ownedBranches(abilityId).length;
      MD.resources.spend('evoPoints', cost);
      ev.branchOwned[abilityId] = E.ownedBranches(abilityId).concat(b.id);
      ev.branchSpent[abilityId] = (ev.branchSpent[abilityId] || 0) + cost;
      if (first) ev.branches[abilityId] = b.id;
      MD.stats.invalidate();
      const name = MD.data.abilities[abilityId].name;
      if (first && E.raphael()) E.grantRaphaelBranches();
      if (first) MD.log(name + ' evolved: ' + b.name + '.', 'level');
      else MD.log(name + ': ' + b.name + ' unlocked. ' + (E.stacks(abilityId) ? 'Both forms are now active at once.' : 'Switch between modes freely.'), 'level');
      MD.bus.emit('evolution:changed', { kind: 'branch', abilityId });
      return true;
    },
    /** Raphael owns both branches of every evolved ability: grant the missing second branch for free. */
    grantRaphaelBranches() {
      if (!E.raphael()) return;
      const ev = E.ev();
      for (const id in ev.branchOwned) {
        const owned = ev.branchOwned[id];
        if (owned.length !== 1) continue;
        const other = MD.data.branches[id].find(b => b.id !== owned[0]);
        if (!other) continue;
        ev.branchOwned[id] = owned.concat(other.id);
        MD.log('Raphael: analysed ' + MD.data.abilities[id].name + ' and unlocked ' + other.name + '. ' + (E.stacks(id) ? 'Both forms now active.' : 'Modes available.'), 'sage');
      }
      MD.stats.invalidate();
    },
    /** Switch the active mode. Free outside combat; in combat each ability has a short switch cooldown. */
    setMode(abilityId, branchId, auto) {
      if (!E.hasModes(abilityId) || E.ownedBranches(abilityId).indexOf(branchId) < 0) return false;
      if (E.ev().branches[abilityId] === branchId) return true;
      const rt = MD.combat.rt, fighting = rt.phase === 'fighting';
      if (fighting && !auto && (rt.modeCd[abilityId] || 0) > 0) return false;
      E.ev().branches[abilityId] = branchId;
      if (fighting && !auto) rt.modeCd[abilityId] = E.MODE_SWITCH_CD;
      MD.stats.invalidate();
      const b = MD.data.branches[abilityId].find(x => x.id === branchId);
      if (fighting) MD.combat.clog((auto ? MD.evolution.uniqueName('greatSage') + ' switches ' : 'Switched ') + MD.data.abilities[abilityId].name + ' to ' + b.name + '.', 'skill');
      MD.bus.emit('evolution:mode', { abilityId });
      return true;
    },
    cycleMode(abilityId) {
      const o = E.ownedBranches(abilityId); if (o.length < 2) return false;
      return E.setMode(abilityId, o[(o.indexOf(E.ev().branches[abilityId]) + 1) % o.length]);
    },
    /** Raphael: choose the best mode for each ability against this enemy. Rules live in MD.data.modeRules. */
    autoModes(enemyDef) {
      if (!E.raphael() || !MD.state.automation.autoModes) return;
      for (const id in E.ev().branchOwned) {
        if (!E.hasModes(id)) continue;
        const rule = MD.data.modeRules[id]; if (!rule) continue;
        const pick = rule(enemyDef, MD.stats.get());
        if (pick) E.setMode(id, pick, true);
      }
    },
    branchRespecCost() { return Math.ceil(250 * (1 + 0.5 * E.ev().branchRespecs)); },
    resetBranch(abilityId) {
      if (!E.ownedBranches(abilityId).length || !MD.resources.canAfford('essence', E.branchRespecCost())) return false;
      MD.resources.spend('essence', E.branchRespecCost());
      const ev = E.ev(), refund = ev.branchSpent[abilityId] || 0;
      delete ev.branches[abilityId]; delete ev.branchOwned[abilityId]; delete ev.branchSpent[abilityId];
      ev.branchRespecs++;
      MD.resources.add('evoPoints', refund);
      MD.stats.invalidate();
      MD.log(MD.data.abilities[abilityId].name + ' reverted to its base form. ' + refund + ' EP refunded.', 'warn');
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
  // Devourer keystone (Gluttonous Form): every win feeds you
  MD.bus.on('combat:victory', () => {
    if (!MD.state) return; const s = MD.stats.get(); if (!s.gluttonous) return;
    const p = MD.state.player; p.hp = Math.min(s.maxHp, p.hp + s.maxHp * s.gluttonous); p.mana = Math.min(s.maxMana, p.mana + s.maxMana * s.gluttonous);
  });
})(window.MD);

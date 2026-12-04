/* stats.js — the single place derived player stats are computed.
   Sources: level, upgrades (with milestones), ability passives (level, mastery, branch), research,
   species, unique-skill tiers, archetype nodes and synergies. */
(function (MD) {
  'use strict';

  const BASE = { hp: 50, atk: 6, def: 1, interval: 1.6, crit: 0.05, critMult: 1.75, mana: 20, manaRegen: 0.5, essenceRate: 1, researchRate: 0.05 };
  const MILESTONES = [10, 25, 50, 100, 200, 400], MILESTONE_MULT = 1.25;
  let cache = null;

  /** Power multiplier for an owned ability: 1 + level & mastery scaling. */
  function abilityPower(id) {
    const def = MD.data.abilities[id], own = MD.state.abilities[id];
    if (!def || !own || !def.scaling) return 1;
    return 1 + def.scaling.perLevel * (own.level - 1) + def.scaling.perMastery * MD.abilities.masteryLevel(id);
  }
  /** Essence upgrades get ×1.25 of their effect at each milestone level (10, 25, 50, …). */
  function milestoneMult(lvl) { let m = 1; for (const x of MILESTONES) if (lvl >= x) m *= MILESTONE_MULT; return m; }
  function nextMilestone(lvl) { return MILESTONES.find(x => x > lvl) || null; }

  function compute() {
    const st = MD.state, L = st.player.level, E = MD.evolution;
    const s = {
      maxHp: BASE.hp + 12 * (L - 1), atk: BASE.atk + 2 * (L - 1), def: BASE.def + 0.6 * (L - 1),
      interval: BASE.interval, crit: BASE.crit, critMult: BASE.critMult, accuracy: 0, lifesteal: 0,
      regen: 0, regenPct: 0, maxMana: BASE.mana, manaRegen: BASE.manaRegen,
      essenceRate: BASE.essenceRate, essencePct: 0, researchRate: BASE.researchRate, researchPct: 0, materialPct: 0,
      absorbCostPct: 0, cooldownPct: 0, speedPct: 0, resist: {}, analysisPct: 0,
      // Phase 2
      absorbHealPct: 0, absorbMana: 0, feast: 0, decodeReduce: 0, devourChance: 0,
      windupPct: 0, stunDurPct: 0, foresight: 0, abilityDmgPct: 0, weaknessBonus: 0, manaCostPct: 0,
      spellEcho: 0, basicMult: 1, passivePowerPct: 0, statusTakenPct: 0, adaptation: 0,
      offlineCapH: 0, offlineEffAdd: 0, upgradeCostPct: 0, domain: 0, analysedBonus: 0.1,
      // Phase 3
      luck: 0, xpPct: 0, chargeReduce: 0, curseTime: 0, stealPct: 0, explosionMult: 0, devourBonus: 0, overheat: 0
    };
    let hpPct = 0, atkPct = 0, defPct = 0, manaPct = 0;

    // Archetype nodes (first: some of them scale passives below)
    const nm = E.nodeMods();
    for (const k in nm) {
      const v = nm[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'manaPct') manaPct += v;
      else if (k === 'basicPct') s.basicMult += v;
      else if (k === 'resistAll') { s.resist.fire = (s.resist.fire || 0) + v; s.resist.poison = (s.resist.poison || 0) + v; }
      else if (k in s) s[k] += v;
    }

    // Equipment, absorbed artifact traits and realm set bonuses
    let manaRegenPct = 0;
    const em = MD.equipment.mods();
    for (const k in em) {
      const v = em[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v; else if (k === 'manaPct') manaPct += v;
      else if (k === 'manaRegenPct') manaRegenPct += v;
      else if (k === 'basicPct') s.basicMult += v;
      else if (k === 'regenPct') s.regenPct += v;
      else if (k === 'resist') { for (const el in v) s.resist[el] = (s.resist[el] || 0) + v[el]; }
      else if (k in s) s[k] += v;
    }

    // Species
    const sb = E.speciesBonus();
    hpPct += sb.hpPct; atkPct += sb.atkPct; manaPct += sb.manaPct;

    // Upgrades (essence upgrades have milestones)
    for (const id in st.upgrades) {
      const lvl = st.upgrades[id], u = MD.data.upgrades[id];
      if (!u || !lvl) continue;
      const p = u.perLevel, eff = lvl * (u.cost.res === 'essence' && !u.maxLevel ? milestoneMult(lvl) : 1);
      if (p.hp) s.maxHp += p.hp * eff;
      if (p.atk) s.atk += p.atk * eff;
      if (p.def) s.def += p.def * eff;
      if (p.mana) s.maxMana += p.mana * eff;
      if (p.manaRegen) s.manaRegen += p.manaRegen * eff;
      if (p.essenceRate) s.essenceRate += p.essenceRate * eff;
      if (p.researchRate) s.researchRate += p.researchRate * eff;
      if (p.regen) s.regen += p.regen * eff;
      if (p.crit) s.crit += p.crit * eff;
      if (p.hpPct) hpPct += p.hpPct * eff;
      if (p.atkPct) atkPct += p.atkPct * eff;
      if (p.absorbCostPct) s.absorbCostPct += p.absorbCostPct * eff;
      if (p.materialPct) s.materialPct += p.materialPct * eff;
    }

    // Ability passives (branch-modified)
    for (const id in st.abilities) {
      const eff = MD.abilities.effective(id);
      if (!eff || !eff.passive) continue;
      const pw = abilityPower(id) * (1 + s.passivePowerPct), p = eff.passive;
      if (p.lifesteal) s.lifesteal += p.lifesteal * pw;
      if (p.accuracy) s.accuracy += p.accuracy * pw;
      if (p.crit) s.crit += p.crit * pw;
      if (p.critMult) s.critMult += p.critMult;
      if (p.def) s.def += p.def * pw;
      if (p.defPct) defPct += p.defPct * pw;
      if (p.speedPct && !(id === 'bodyArmor' && E.synergy('ironHide'))) s.speedPct += p.speedPct; // trade-offs do not scale
      if (p.regenPct) s.regenPct += p.regenPct * pw;
      if (p.essencePct) s.essencePct += p.essencePct * pw;
      if (p.manaPct) manaPct += p.manaPct;
      if (p.absorbHealPct) s.absorbHealPct += p.absorbHealPct;
      if (p.analysisPct) s.analysisPct += p.analysisPct;
      if (p.resist) for (const el in p.resist) s.resist[el] = (s.resist[el] || 0) + p.resist[el] * pw;
      if (p.chargeReduce) s.chargeReduce += p.chargeReduce * pw;
      if (p.xpPct) s.xpPct += p.xpPct * pw;
      if (p.luck) s.luck += p.luck * pw;
      if (p.curseTime) s.curseTime += p.curseTime * pw;
      if (p.materialPct) s.materialPct += p.materialPct * pw;
      if (p.explosionMult) s.explosionMult += p.explosionMult * pw;
      if (p.devourBonus) s.devourBonus += p.devourBonus;
    }

    // Research
    const R = st.sage.research.done;
    if (R.manaControl) s.manaRegen *= 1.5;
    if (R.thought) { s.speedPct += 0.15; s.cooldownPct += 0.10; }
    if (R.digestion) s.absorbCostPct -= 0.4;
    if (R.analysisOpt) s.analysisPct += 0.5;

    // Unique-skill tiers
    if (E.raphael()) { s.speedPct += 0.1; s.analysedBonus = 0.2; }
    if (E.gluttony()) { s.absorbCostPct -= 0.4; s.materialPct += 0.5; s.decodeReduce += 1; }

    // Synergies
    if (E.synergy('predatoryInstinct')) s.absorbHealPct += 0.15;
    if (E.synergy('ironHide')) s.regenPct *= 1.5;

    // Domain (Realm Architect capstone): per cleared zone in the current realm
    if (s.domain) {
      const r = MD.data.realms[st.realm.current]; let n = 0;
      r.zones.forEach((z, i) => { if (MD.combat.zoneClearedIn(st.realm.current, i)) n++; });
      atkPct += 0.05 * n; s.essencePct += 0.05 * n;
    }

    // Great Sage level: research rate
    s.researchRate *= (1 + 0.25 * (st.sage.level - 1)) * (1 + s.researchPct);

    s.maxHp *= Math.max(0.1, 1 + hpPct);
    s.atk *= Math.max(0.1, 1 + atkPct);
    s.def *= 1 + defPct;
    s.maxMana *= Math.max(0.1, 1 + manaPct);
    s.manaRegen *= 1 + manaRegenPct;
    s.interval = BASE.interval / Math.max(0.2, 1 + s.speedPct);
    s.crit = Math.min(0.75, s.crit);
    for (const el in s.resist) s.resist[el] = Math.min(0.8, s.resist[el]);
    s.absorbCostPct = Math.max(-0.85, s.absorbCostPct);
    s.cooldownPct = Math.min(0.6, s.cooldownPct);
    s.manaCostPct = Math.min(0.6, s.manaCostPct);
    s.statusTakenPct = Math.min(0.8, s.statusTakenPct);
    s.essenceRate *= Math.max(0.1, 1 + s.essencePct);
    return s;
  }

  MD.stats = {
    BASE, MILESTONES, MILESTONE_MULT, milestoneMult, nextMilestone,
    abilityPower,
    /** Cached derived stats. Call MD.stats.invalidate() whenever a stat source changes. */
    get() {
      if (!cache) cache = compute();
      return cache;
    },
    invalidate() { cache = null; MD.bus.emit('stats:changed'); },
    xpToLevel(level) { return Math.floor(20 * Math.pow(1.38, level - 1)); }
  };
  MD.bus.on('state:loaded', () => { cache = null; });
})(window.MD);

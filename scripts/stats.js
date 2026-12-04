/* stats.js — the single place derived player stats are computed.
   Sources: level, upgrades, ability passives (with level + mastery scaling), research. */
(function (MD) {
  'use strict';

  const BASE = { hp: 50, atk: 6, def: 1, interval: 1.6, crit: 0.05, critMult: 1.75, mana: 20, manaRegen: 0.5, essenceRate: 1, researchRate: 0.05 };
  let cache = null;

  /** Power multiplier for an owned ability: 1 + level & mastery scaling. */
  function abilityPower(id) {
    const def = MD.data.abilities[id], own = MD.state.abilities[id];
    if (!def || !own || !def.scaling) return 1;
    return 1 + def.scaling.perLevel * (own.level - 1) + def.scaling.perMastery * MD.abilities.masteryLevel(id);
  }

  function compute() {
    const st = MD.state, L = st.player.level;
    const s = {
      maxHp: BASE.hp + 12 * (L - 1), atk: BASE.atk + 2 * (L - 1), def: BASE.def + 0.6 * (L - 1),
      interval: BASE.interval, crit: BASE.crit, critMult: BASE.critMult, accuracy: 0, lifesteal: 0,
      regen: 0, regenPct: 0, maxMana: BASE.mana, manaRegen: BASE.manaRegen,
      essenceRate: BASE.essenceRate, essencePct: 0, researchRate: BASE.researchRate, materialPct: 0,
      absorbCostPct: 0, cooldownPct: 0, speedPct: 0, resist: {}, analysisPct: 0
    };
    let hpPct = 0, atkPct = 0, defPct = 0;

    // Upgrades
    for (const id in st.upgrades) {
      const lvl = st.upgrades[id], u = MD.data.upgrades[id];
      if (!u || !lvl) continue;
      const p = u.perLevel;
      if (p.hp) s.maxHp += p.hp * lvl;
      if (p.atk) s.atk += p.atk * lvl;
      if (p.def) s.def += p.def * lvl;
      if (p.mana) s.maxMana += p.mana * lvl;
      if (p.manaRegen) s.manaRegen += p.manaRegen * lvl;
      if (p.essenceRate) s.essenceRate += p.essenceRate * lvl;
      if (p.researchRate) s.researchRate += p.researchRate * lvl;
      if (p.regen) s.regen += p.regen * lvl;
      if (p.crit) s.crit += p.crit * lvl;
      if (p.hpPct) hpPct += p.hpPct * lvl;
      if (p.atkPct) atkPct += p.atkPct * lvl;
      if (p.absorbCostPct) s.absorbCostPct += p.absorbCostPct * lvl;
      if (p.materialPct) s.materialPct += p.materialPct * lvl;
    }

    // Ability passives
    for (const id in st.abilities) {
      const d = MD.data.abilities[id];
      if (!d || !d.passive) continue;
      const pw = abilityPower(id), p = d.passive;
      if (p.lifesteal) s.lifesteal += p.lifesteal * pw;
      if (p.accuracy) s.accuracy += p.accuracy * pw;
      if (p.crit) s.crit += p.crit * pw;
      if (p.def) s.def += p.def * pw;
      if (p.defPct) defPct += p.defPct * pw;
      if (p.speedPct) s.speedPct += p.speedPct; // trade-offs do not scale with power
      if (p.regenPct) s.regenPct += p.regenPct * pw;
      if (p.essencePct) s.essencePct += p.essencePct * pw;
      if (p.resist) for (const el in p.resist) s.resist[el] = (s.resist[el] || 0) + p.resist[el] * pw;
    }

    // Research
    const R = st.sage.research.done;
    if (R.manaControl) s.manaRegen *= 1.5;
    if (R.thought) { s.speedPct += 0.15; s.cooldownPct += 0.10; }
    if (R.digestion) s.absorbCostPct -= 0.4;
    if (R.analysisOpt) s.analysisPct += 0.5;

    // Great Sage level: research rate
    s.researchRate *= 1 + 0.25 * (st.sage.level - 1);

    s.maxHp *= 1 + hpPct;
    s.atk *= 1 + atkPct;
    s.def *= 1 + defPct;
    s.interval = BASE.interval / Math.max(0.2, 1 + s.speedPct);
    s.crit = Math.min(0.75, s.crit);
    for (const el in s.resist) s.resist[el] = Math.min(0.8, s.resist[el]);
    s.absorbCostPct = Math.max(-0.8, s.absorbCostPct);
    s.essenceRate *= 1 + s.essencePct;
    return s;
  }

  MD.stats = {
    BASE,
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

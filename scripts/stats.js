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
    if (MD.fate.drafted(id)) return MD.data.grailDraftConfig.power; // Grail Draft: every drafted Servant fights at the same fixed power
    const def = MD.abilities.view(id), own = MD.state.abilities[id];
    if (!def || !own || !def.scaling) return 1;
    const base = 1 + def.scaling.perLevel * (own.level - 1) + def.scaling.perMastery * MD.abilities.masteryLevel(id);
    const jinki = MD.realms.has('jinki') && !MD.tower.active() ? 1 + 0.03 * MD.abilities.masteryLevel(id) : 1; // Gachiakuta: Vital Instruments
    return (def.servant ? base * MD.fate.powerMult(id) : base) * jinki; // Masterwork Servants: ascension
  }
  /** Essence upgrades get ×1.25 of their effect at each milestone level (10, 25, 50, …). */
  function milestoneMult(lvl) { let m = 1; for (const x of MILESTONES) if (lvl >= x) m *= MILESTONE_MULT; return m; }
  /** [perLevel, levels] pairs of an upgrade at lvl: the base tier, then its `beyond` tier past beyond.from (v1.98.0). */
  function upgradeParts(u, lvl) {
    const b = u.beyond;
    if (b && lvl > b.from) return [[u.perLevel, b.from], [b.perLevel, lvl - b.from]];
    return [[u.perLevel, lvl * (u.cost.res === 'essence' && !u.maxLevel ? milestoneMult(lvl) : 1)]];
  }
  function nextMilestone(lvl) { return MILESTONES.find(x => x > lvl) || null; }

  const PASSIVE_HANDLED = ['lifesteal', 'accuracy', 'crit', 'critMult', 'def', 'defPct', 'speedPct', 'regen', 'regenPct', 'essencePct', 'manaPct', 'absorbHealPct', 'analysisPct', 'resist',
    'chargeReduce', 'xpPct', 'luck', 'curseTime', 'materialPct', 'explosionMult', 'devourBonus', 'atkPct', 'hpPct', 'undying', 'enemyAtkReduce', 'playerEvasion', 'spiritSight', 'mindProtection', 'statusTakenPct', 'absorbMana'];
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
      luck: 0, xpPct: 0, chargeReduce: 0, curseTime: 0, stealPct: 0, explosionMult: 0, devourBonus: 0, overheat: 0,
      // Phase 3b
      tierBonus: 0, tieredDmgPct: 0, mindProtection: 0, deathResist: 0, undying: 0, enemyAtkReduce: 0, dmgPct: 0, raidDmgPct: 0, visitorPct: 0, dungeonLootPct: 0, defeatAnalysis: 1, duplicatePower: 0,
      // Phase 3c
      playerEvasion: 0, spiritSight: 0, insightCap: 5, insightBonus: 0, curseCleansing: 0,
      // Phase 3d
      standPowerPct: 0, timeStopDmg: 0,
      // Phase 4a
      duplicateLoot: 0,
      // Phase 4b
      researchSpeedPct: 0,
      // Phase 4c
      masteryPct: 0, gearCostPct: 0, craftQuality: 0,
      // Fate
      npGainPct: 0, fearResist: 0, heroPowerPct: 0, bossDmgPct: 0, critOverflow: 0, revive: 0, shadowCap: 0, shadowPowerPct: 0, mealPowerPct: 0, simpleDomain: 0, attentionGainPct: 0, curseStrain: 0, shieldCounter: 0,
      // Attuned Paths: Commander and Brawler
      allyDmgPct: 0, allyCdPct: 0, vanguard: 0, banner: 0, boneBreaker: 0, combo: 0, heavyBlow: 0,
      // Keystones (v1.76.0)
      gluttonous: 0, clockwork: 0, dmgTakenPct: 0, archmage: 0, mimic: 0,
      // Nodes 3–4 rework (v1.77.0)
      tempoRefund: 0, spellMomentum: 0, shrug: 0, livingArmour: 0, infrastructure: 0, longAbsence: 0,
      // Later-realm fusions (v1.88.0)
      lowHpRegen: 0, killHealPct: 0, poisonPct: 0, basicSpell: 0,
      // ULTRAKILL (v1.89.0)
      styleGainPct: 0, styleDecayPct: 0, hardDmgReduce: 0, caravanCapPct: 0, caravanSlots: 0
    };
    let hpPct = 0, atkPct = 0, defPct = 0, manaPct = 0;

    // Separate multipliers (v1.97.0): archetype ATK/HP/DEF and meal ATK/HP/DEF multiply everything else instead of joining
    // the additive % pools, where +2% vanished next to +700%.
    const sep = { atk: 1, hp: 1, def: 1 };
    const sepAdd = (k, v) => { if (k === 'atkPct') sep.atk *= 1 + v; else if (k === 'hpPct') sep.hp *= 1 + v; else if (k === 'defPct') sep.def *= 1 + v; else return false; return true; };
    // Archetype nodes (first: some of them scale passives below)
    const nm = E.nodeMods();
    for (const k in nm) {
      const v = nm[k];
      if (sepAdd(k, v)) continue; else if (k === 'manaPct') manaPct += v;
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

    // Servant class skills (Fate: only while a Servant is summoned)
    const fm = MD.fate.mods();
    for (const k in fm) {
      const v = fm[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v; else if (k === 'manaPct') manaPct += v;
      else if (k === 'manaRegenPct') manaRegenPct += v;
      else if (k === 'resist') { for (const el in v) s.resist[el] = (s.resist[el] || 0) + v[el]; }
      else if (k in s) s[k] += v;
    }

    // Dungeon boons and Tower floor rules (only while active)
    const dm = Object.assign({}, MD.dungeons.mods()); const tm = MD.tower.mods(); for (const k in tm) dm[k] = (dm[k] || 0) + tm[k];
    for (const k in dm) {
      const v = dm[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'lootPct') continue;
      else if (k in s) s[k] += v;
    }

    // Achievement points: +1% Essence and damage per 10
    const acm = MD.achievements.mods(); for (const k in acm) s[k] += acm[k];
    // Tempest: buildings (with posted allies) and the party's auras
    const tpm = MD.tempest.mods();
    for (const k in tpm) {
      const v = tpm[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v;
      else if (k in s) s[k] += v;
    }
    // The System (code PLAYER): STR/VIT multiply like meals; job and title bonuses
    { const ym = MD.system.mods(); for (const k in ym) { if (sepAdd(k, ym[k])) continue; const v = ym[k]; if (k === 'manaPct') manaPct += v; else if (k in s) s[k] += v; } }
    // Simulated Run: the run's blessings (ATK/HP/DEF multiply like meals)
    { const rm = MD.simrun.mods(); for (const k in rm) { if (sepAdd(k, rm[k])) continue; const v = rm[k]; if (k === 'manaPct') manaPct += v; else if (k in s) s[k] += v; } }
    // Shion's Kitchen (meal) and the Grail Blessing
    { const km = MD.kitchen.mods(); for (const k in km) { if (sepAdd(k, km[k])) continue; const v = km[k]; if (k === 'manaRegenPct') manaRegenPct += v; else if (k in s) s[k] += v; } }
    for (const src of [MD.styles.maskMods(), MD.starrail.mods(), MD.between.mods(), MD.grailShop.mods(), MD.arrow.mods(), MD.heroX.mods(), MD.pups.mods(), MD.tech.mods(), MD.heroAssoc.mods(), MD.shadows.mods(), MD.senshi.mods(), MD.jujutsu.mods(), MD.saiki.mods(), MD.ultrakill.mods(), MD.abyss.mods(), MD.quartet.mods(), MD.gintama.mods(), MD.kaguya.mods(), MD.tes.mods(), MD.diaries.mods(), MD.tourism.mods(), MD.labyrinth.mods(), MD.diplomacy.mods(), MD.codes.mods(), MD.ascension.mods(), MD.rift.mods(), MD.rareFinds.mods(), MD.loot.mods()]) for (const k in src) {
      const v = src[k];
      if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v;
      else if (k === 'manaRegenPct') manaRegenPct += v; // technology (Magic Stone Engine) and others
      else if (k in s) s[k] += v;
    }
    // Walpurgis: the Demon Lords' patronage
    { const wm = MD.walpurgis.mods();
      for (const k in wm) { const v = wm[k];
        if (k === 'resist') { for (const e in v) s.resist[e] = (s.resist[e] || 0) + v[e]; }
        else if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v;
        else if (k in s) s[k] += v; } }
    // Soul Tree (reincarnation) and the highest unique-skill tiers
    const pm = MD.prestige.mods();
    for (const k in pm) { if (k === 'hpPct') hpPct += pm[k]; else if (k === 'atkPct') atkPct += pm[k]; else if (k in s) s[k] += pm[k]; }
    if (E.ciel()) s.dmgPct += 0.15;
    if (E.beelzebuth()) s.materialPct += 1;
    if (E.azathoth()) s.dmgPct += 0.25;

    // Axel guild rank
    const gb = MD.guild.bonus(); s.luck += gb.luck; s.essencePct += gb.essencePct;

    // Species
    const sb = E.speciesBonus();
    hpPct += sb.hpPct; atkPct += sb.atkPct; manaPct += sb.manaPct;

    // Upgrades (essence upgrades have milestones)
    for (const id in st.upgrades) {
      const lvl = st.upgrades[id], u = MD.data.upgrades[id];
      if (!u || !lvl) continue;
      for (const [p, eff] of upgradeParts(u, lvl)) {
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
        // Realm material upgrades: any other stat key
        for (const k in p) {
          if (['hp', 'atk', 'def', 'mana', 'manaRegen', 'essenceRate', 'researchRate', 'regen', 'crit', 'hpPct', 'atkPct', 'absorbCostPct', 'materialPct'].indexOf(k) >= 0) continue;
          if (k === 'defPct') defPct += p[k] * eff; else if (k === 'manaPct') manaPct += p[k] * eff;
          else if (k === 'manaRegenPct') manaRegenPct += p[k] * eff;
          else if (k in s && typeof s[k] === 'number') s[k] += p[k] * eff;
        }
      }
    }

    // Research that feeds passives
    if (st.sage.research.done.standTheory) s.standPowerPct += 0.2;
    s.standPowerPct += 0.05 * ((st.sage.research.levels || {}).standResonance || 0);
    if (st.sage.research.done.expeditionLogistics) s.duplicateLoot += 0.25;
    // Ability passives (branch-modified). A Stand's passive only applies while it is in the Stand slot.
    const passiveIds = Object.keys(st.abilities), dv = MD.fate.servant(); if (dv && !st.abilities[dv]) passiveIds.push(dv); // a borrowed draft Servant
    for (const id of passiveIds) {
      if (!MD.abilities.passiveActive(id)) continue; // Stands and Servants: only while in their slot
      const eff = MD.abilities.effective(id), isStand = MD.data.abilities[id].stand;
      const pw = abilityPower(id) * (1 + s.passivePowerPct) * (isStand ? 1 + s.standPowerPct : 1), p = eff.passive;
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
      if (p.atkPct) atkPct += p.atkPct * pw;
      if (p.hpPct) hpPct += p.hpPct * pw;
      if (p.undying) s.undying = 1;
      if (p.enemyAtkReduce) s.enemyAtkReduce += p.enemyAtkReduce * pw;
      if (p.playerEvasion) s.playerEvasion += p.playerEvasion * pw;
      if (p.spiritSight) s.spiritSight = Math.max(s.spiritSight, 1);
      if (p.mindProtection) s.mindProtection = Math.max(s.mindProtection, 1);
      if (p.statusTakenPct) s.statusTakenPct += p.statusTakenPct;
      if (p.absorbMana) s.absorbMana += p.absorbMana;
      // Any other stat key (newer skills): scales with power like the rest
      for (const k in p) if (PASSIVE_HANDLED.indexOf(k) < 0 && k in s && typeof s[k] === 'number') s[k] += p[k] * pw;
      if (p.manaRegenPct) manaRegenPct += p.manaRegenPct * pw; // was silently ignored before v1.60.1 (Infinite Energy Core, Semiramis, …)
    }

    // Chimera Lord (fusion): every beast species ever absorbed lives on in you
    if (MD.abilities.owned('chimeraLord')) {
      const bl = MD.data.abilities.chimeraLord.beastLord, n = Object.keys(st.predator.absorbed).filter(id => MD.data.enemies[id] && MD.data.enemies[id].kind === 'beast').length;
      atkPct += Math.min(bl.atkCap, bl.atk * n); s.playerEvasion += Math.min(bl.evasionCap, bl.evasion * n);
    }

    // Research
    const R = st.sage.research.done;
    if (R.manaControl) s.manaRegen *= 1.5;
    if (R.thought) { s.speedPct += 0.15; s.cooldownPct += 0.10; }
    if (R.digestion) s.absorbCostPct -= 0.4;
    if (R.analysisOpt) s.analysisPct += 0.5;
    // Phase 3b research
    if (R.magiculeSense) { s.accuracy += 0.1; s.crit += 0.03; }
    if (R.materialAnalysis) s.materialPct += 0.25;
    if (R.manaCompression) { s.manaRegen *= 1.25; manaPct += 0.15; }
    if (R.battleRecords) s.defeatAnalysis = 2;
    if (R.spatialStomach) { s.absorbCostPct -= 0.2; s.materialPct += 0.2; }
    if (R.raidSimulation) s.raidDmgPct += 0.1;
    if (R.manaSupply) s.npGainPct += 0.25;
    if (R.thought2) { s.speedPct += 0.1; s.cooldownPct += 0.05; }
    if (R.isolation2) { s.offlineCapH += 4; s.offlineEffAdd += 0.1; }
    if (R.probability) s.luck += 10;
    if (R.stealTheory) s.stealPct += 0.1;
    if (R.curseAnalysis) s.curseTime += 0.25;
    if (R.tierTheory) { s.tierBonus += 1; s.tieredDmgPct += 0.15; }
    if (R.mentalFortitude) s.mindProtection += 1;
    if (R.deathWard) s.deathResist += 1;
    if (R.duplicateRefine) s.duplicatePower += 0.15;
    if (R.spiritSight) s.spiritSight += 1;
    if (R.curseCleansing) s.curseCleansing = 1;
    if (R.adaptiveMemory) s.insightCap += 3;
    const RL = MD.sage.rlevel;
    s.dmgPct += 0.03 * RL('recursiveOpt');
    s.essencePct += 0.05 * RL('magiculeTheory');
    s.researchPct += 0.03 * RL('archiveExpansion');

    // Unique-skill tiers
    if (E.raphael()) { s.speedPct += 0.1; s.analysedBonus += 0.1; }
    if (E.gluttony()) { s.absorbCostPct -= 0.4; s.materialPct += 0.5; s.decodeReduce += 1; }

    // Synergies
    if (E.synergy('predatoryInstinct')) s.absorbHealPct += 0.15;
    if (E.synergy('ironHide')) s.regenPct *= 1.5;
    // Research with plain stat effects (minor nodes)
    for (const id in R) { const rs = MD.data.research[id]; if (!rs || !rs.mods) continue;
      for (const k in rs.mods) { const v = rs.mods[k];
        if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v; else if (k === 'manaPct') manaPct += v;
        else if (k === 'manaRegenPct') manaRegenPct += v; else if (k === 'basicPct') s.basicMult += v; else if (k in s) s[k] += v; } }
    // Repeatable research with per-level stat effects (`modsPer`, e.g. the realm repeatables)
    for (const id in MD.data.research) { const rs = MD.data.research[id]; if (!rs.modsPer) continue; const lv = RL(id); if (!lv) continue;
      for (const k in rs.modsPer) { const v = rs.modsPer[k] * lv;
        if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v; else if (k === 'manaPct') manaPct += v;
        else if (k === 'manaRegenPct') manaRegenPct += v; else if (k === 'basicPct') s.basicMult += v; else if (k in s) s[k] += v; } }
    // Synergies with plain stat effects
    for (const id in MD.data.synergies) { const sy = MD.data.synergies[id]; if (!sy.mods || !E.synergy(id)) continue;
      for (const k in sy.mods) { const v = sy.mods[k]; // the percentage stats are locals here (they were silently ignored before v1.62.0)
        if (k === 'hpPct') hpPct += v; else if (k === 'atkPct') atkPct += v; else if (k === 'defPct') defPct += v; else if (k === 'manaPct') manaPct += v;
        else if (k === 'manaRegenPct') manaRegenPct += v; else if (k === 'basicPct') s.basicMult += v;
        else if (k === 'resist' && v && typeof v === 'object') { for (const el in v) s.resist[el] = (s.resist[el] || 0) + v[el]; }
        else if (k in s && typeof s[k] === 'number') s[k] += v; } }

    // Domain (Realm Architect capstone): per cleared zone in the current realm
    if (s.domain) {
      const r = MD.data.realms[st.realm.current]; let n = 0;
      r.zones.forEach((z, i) => { if (MD.combat.zoneClearedIn(st.realm.current, i)) n++; });
      atkPct += 0.05 * n; s.essencePct += 0.05 * n;
    }

    // Great Sage level: research rate
    s.researchRate *= (1 + 0.25 * (st.sage.level - 1)) * (1 + s.researchPct);

    // Realm rules (before HP is finalised)
    if (MD.state.zenkai && MD.state.zenkai.stacks && MD.combat.zenkaiHere() && !MD.tower.active()) { const z = MD.state.zenkai.stacks * MD.data.zenkaiConfig.per; s.dmgPct += z; hpPct += z; } // Dragon Ball: Zenkai
    if (MD.realms.has('blood') && !MD.tower.active()) s.lifesteal += 0.1;
    if (MD.realms.has('elinium') && !MD.tower.active()) s.abilityDmgPct += 0.3; // Youjo Senki: Elinium Type 95
    if (MD.realms.has('turboCurse') && !MD.tower.active()) { s.speedPct += 0.2; hpPct -= 0.1; } // Dan Da Dan: Turbo Granny's Curse
    if (MD.realms.has('shadowGarden') && !MD.tower.active()) s.bossDmgPct += 0.25; // The Eminence in Shadow
    if (MD.senshi.hungry()) s.dmgPct -= MD.data.senshiConfig.hunger;
    if (MD.realms.has('muscles') && !MD.tower.active()) { s.basicMult += MD.data.musclesConfig.basic; s.abilityDmgPct += MD.data.musclesConfig.ability; } // Mashle: muscles, not magic // Delicious in Dungeon: fighting on an empty stomach
    { const am = MD.abyss.power(s.curseStrain); if (am) { s.dmgPct -= am; hpPct -= am; } } // Made in Abyss: the strain of ascending
    s.maxHp *= Math.max(0.1, 1 + hpPct);
    s.maxHp *= MD.codes.glassHp(); // GLASS-SLIME
    { const dm = MD.ascension.mult(); s.maxHp *= dm; } // Dragon Heart (multiplicative)
    s.maxHp *= sep.hp; // archetype + meal HP (separate multiplier)
    s.maxHp = MD.ultrakill.hardApply(s.maxHp); // ULTRAKILL: Hard Damage
    s.atk *= Math.max(0.1, 1 + atkPct); s.atk *= MD.ascension.mult(); // Dragon Heart
    s.def *= 1 + defPct;
    s.atk *= sep.atk; s.def *= sep.def; s.sepMult = sep;
    s.maxMana *= Math.max(0.1, 1 + manaPct);
    if (MD.realms.has('chantless') && !MD.tower.active()) { s.manaCostPct += 0.3; manaRegenPct += 0.5; } // Mushoku Tensei: Chantless Magic
    s.manaRegen *= 1 + manaRegenPct;
    s.interval = BASE.interval / Math.max(0.2, 1 + s.speedPct);
    if (MD.abilities.owned('swordSaint') && !MD.abilities.merged('swordSaint')) s.bossDmgPct += MD.data.abilities.swordSaint.reid; // Reid is drawn (flat, not scaled)
    if (MD.sig) MD.sig.stats(s); // signature effects that change stats (Lady Eris' luck, Manga Mastery)
    // Crit above the 75% cap is not wasted: every 1% over the cap becomes +0.02 crit damage
    if (s.crit > 0.75) { s.critOverflow = s.crit - 0.75; s.critMult += 2 * s.critOverflow; }
    s.crit = Math.min(0.75, s.crit);
    for (const el in s.resist) s.resist[el] = Math.min(0.8, s.resist[el]);
    s.absorbCostPct = Math.max(-0.85, s.absorbCostPct);
    s.cooldownPct = Math.min(0.6, s.cooldownPct);
    s.manaCostPct = Math.min(0.6, s.manaCostPct);
    s.statusTakenPct = Math.min(0.8, s.statusTakenPct);
    s.enemyAtkReduce = Math.min(0.3, s.enemyAtkReduce);
    s.playerEvasion = Math.min(0.4, s.playerEvasion);
    s.essenceRate *= Math.max(0.1, 1 + s.essencePct);
    // Regeneration cap (v1.97.0): at most REGEN_CAP of max HP per second from regen (flat + %), so enemy attacks matter again
    s.regenRaw = s.regen + s.regenPct * s.maxHp;
    { const cap = MD.stats.REGEN_CAP * s.maxHp; if (s.regenRaw > cap && s.regenRaw > 0) { const f = cap / s.regenRaw; s.regen *= f; s.regenPct *= f; s.regenCapped = true; } }
    return s;
  }

  MD.stats = {
    REGEN_CAP: 0.05, // regen (flat + % of max HP) per second, as a share of max HP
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

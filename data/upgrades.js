/* data/upgrades.js — upgrades, items and Great Sage research (pure data).
   upgrade.cost: { res:'essence'|'research', base, growth } or { item, base, growth }
   upgrade.perLevel: stat contributions per level, read by stats.js
   research.effect: flags/stats read by stats.js and other systems via MD.sage.has(id) */
(function (MD) {
  'use strict';

  MD.data.items = {
    hipokute: { id: 'hipokute', name: 'Hipokute Herb', icon: '🌿', desc: 'Medicinal herb. Used for Herbal Infusion and, once researched, Full Potions.' },
    magicOre: { id: 'magicOre', name: 'Magic Ore', icon: '💎', desc: 'Crystallised magicules. Used for Ore Reinforcement.' },
    spiderSilk: { id: 'spiderSilk', name: 'Spider Silk', icon: '🕸', desc: 'Tough silk. Used for Silk Weave.' },
    wolfFang: { id: 'wolfFang', name: 'Wolf Fang', icon: '🦷', desc: 'A dire wolf\'s fang. Used for Fang Edge.' },
    spiritCore: { id: 'spiritCore', name: 'Spirit Core', icon: '🔮', desc: 'The heart of a fire spirit. Used for Spirit Resonance. Will be the key to the next realm (Phase 3).' },
    salamanderScale: { id: 'salamanderScale', name: 'Salamander Scale', icon: '🔶', desc: 'Heat-proof scale. Used for fire-resistant armour.' },
    toadHide: { id: 'toadHide', name: 'Toad Hide', icon: '🟢', desc: 'Rubbery, smelly, surprisingly tough. Armour material.' },
    cursedSteel: { id: 'cursedSteel', name: 'Cursed Steel', icon: '⚙', desc: 'Steel from undead knights. Forges excellent weapons.' },
    manatite: { id: 'manatite', name: 'Manatite Crystal', icon: '💠', desc: 'Stored mana. Pays for Explosion in place of your own mana (used automatically). Also a crafting material.' },
    warBanner: { id: 'warBanner', name: 'War Banner', icon: '🚩', desc: 'Raid key: rally against the Orc Disaster. Consumed on entry.' },
    emergencyNotice: { id: 'emergencyNotice', name: 'Emergency Quest Notice', icon: '📜', desc: 'Raid key: "All adventurers to the gate!" Consumed on entry.' },
    orcTusk: { id: 'orcTusk', name: 'Orc Lord Tusk', icon: '🦴', desc: 'Raid material from the Orc Disaster. Upgrades raid gear.' },
    destroyerPlate: { id: 'destroyerPlate', name: 'Destroyer Plating', icon: '🔩', desc: 'Raid material from the Destroyer. Upgrades raid gear.' },
    fullPotion: { id: 'fullPotion', name: 'Full Potion', icon: '🧪', desc: 'Restores 60% health. Used automatically below 30% health in combat (10s cooldown). Max 5 carried.' }
  };

  MD.data.upgrades = {
    condensation: { id: 'condensation', name: 'Magicule Condensation', group: 'essence', desc: 'Passively condense ambient magicules into Essence.',
      cost: { res: 'essence', base: 10, growth: 1.2 }, perLevel: { essenceRate: 0.4 }, maxLevel: 0 },
    viscousStrike: { id: 'viscousStrike', name: 'Viscous Strike', group: 'essence', desc: 'Harden your body at the moment of impact.',
      cost: { res: 'essence', base: 15, growth: 1.25 }, perLevel: { atk: 2 }, maxLevel: 0 },
    membrane: { id: 'membrane', name: 'Membrane Hardening', group: 'essence', desc: 'A tougher outer membrane.',
      cost: { res: 'essence', base: 15, growth: 1.25 }, perLevel: { hp: 10, def: 0.5 }, maxLevel: 0 },
    manaVessel: { id: 'manaVessel', name: 'Mana Vessel', group: 'essence', desc: 'Hold and regenerate more mana.',
      cost: { res: 'essence', base: 30, growth: 1.28 }, perLevel: { mana: 8, manaRegen: 0.15 }, maxLevel: 0 },
    parallelProcessing: { id: 'parallelProcessing', name: 'Parallel Processing', group: 'essence', desc: 'Dedicate magicules to Great Sage\'s computations.',
      cost: { res: 'essence', base: 50, growth: 1.3 }, perLevel: { researchRate: 0.05 }, maxLevel: 0 },
    stomach: { id: 'stomach', name: 'Stomach Expansion', group: 'essence', desc: 'Predator\'s stomach grows. Cheaper absorption, more materials.',
      cost: { res: 'essence', base: 80, growth: 1.6 }, perLevel: { absorbCostPct: -0.08, materialPct: 0.1 }, maxLevel: 5 },

    oreReinforce: { id: 'oreReinforce', name: 'Ore Reinforcement', group: 'material', desc: 'Lace your body with refined ore.',
      cost: { item: 'magicOre', base: 2, growth: 1.6 }, perLevel: { atkPct: 0.04, def: 1 }, maxLevel: 0 },
    herbal: { id: 'herbal', name: 'Herbal Infusion', group: 'material', desc: 'Steep yourself in hipokute essence.',
      cost: { item: 'hipokute', base: 3, growth: 1.5 }, perLevel: { regen: 0.3 }, maxLevel: 0 },
    silkWeave: { id: 'silkWeave', name: 'Silk Weave', group: 'material', desc: 'Weave silk through your membrane.',
      cost: { item: 'spiderSilk', base: 2, growth: 1.5 }, perLevel: { hpPct: 0.06 }, maxLevel: 0 },
    fangEdge: { id: 'fangEdge', name: 'Fang Edge', group: 'material', desc: 'Grow fang-like edges for critical strikes.',
      cost: { item: 'wolfFang', base: 2, growth: 1.6 }, perLevel: { crit: 0.03 }, maxLevel: 5 },
    spiritResonance: { id: 'spiritResonance', name: 'Spirit Resonance', group: 'material', desc: 'Resonate with a spirit core.',
      cost: { item: 'spiritCore', base: 1, growth: 2 }, perLevel: { mana: 20, manaRegen: 0.5 }, maxLevel: 3 }
  };

  MD.data.research = {
    potion: { id: 'potion', name: 'Full Potion Synthesis', sage: 1, cost: 12, time: 45, req: [],
      desc: 'Unlocks crafting Full Potions from 3 Hipokute Herbs. Potions are used automatically below 30% health.' },
    analysisOpt: { id: 'analysisOpt', name: 'Analysis Optimisation', sage: 1, cost: 20, time: 60, req: [],
      desc: '+50% analysis gained from every encounter.' },
    autocast: { id: 'autocast', name: 'Parallel Thought: Auto-Cast', sage: 2, cost: 30, time: 90, req: [],
      desc: 'Automation. Great Sage may cast loadout abilities for you (toggle per slot). Without it, abilities are manual only.' },
    manaControl: { id: 'manaControl', name: 'Magicule Control', sage: 2, cost: 35, time: 100, req: [],
      desc: '+50% mana regeneration.' },
    digestion: { id: 'digestion', name: 'Predator: Digestion', sage: 2, cost: 45, time: 120, req: [],
      desc: 'Absorption costs 40% less mana and grants 50% more Predator XP.' },
    thought: { id: 'thought', name: 'Thought Acceleration', sage: 3, cost: 60, time: 150, req: ['autocast'],
      desc: '+15% attack speed and −10% ability cooldowns.' },
    autoAdvance: { id: 'autoAdvance', name: 'Combat Routine: Auto-Advance', sage: 3, cost: 75, time: 180, req: [],
      desc: 'Automation. Moves to the next zone when one is cleared and challenges bosses automatically (toggle in Combat). Retreats after 3 defeats in a row.' },
    prediction: { id: 'prediction', name: 'Combat Prediction', sage: 4, cost: 110, time: 240, req: ['autocast'],
      desc: 'Automation. Auto-cast holds interrupt and dodge skills for telegraphed attacks, and saves finishers for enemies that must be finished with a specific element.' },
    isolation: { id: 'isolation', name: 'Isolation Processing', sage: 4, cost: 140, time: 300, req: [],
      desc: 'Offline progress cap 8h → 12h and offline combat efficiency 50% → 75%.' },
    autoSynth: { id: 'autoSynth', name: 'Automated Synthesis', sage: 3, cost: 50, time: 120, req: ['potion'],
      desc: 'Automation. Great Sage synthesises Full Potions whenever you have the herbs and room (toggle in Inventory).' },
    researchQueue: { id: 'researchQueue', name: 'Research Scheduling', sage: 4, cost: 90, time: 200, req: [],
      desc: 'Automation. Queue up to 3 research projects; they start as soon as a slot frees up.' },
    autoBuy: { id: 'autoBuy', name: 'Parallel Processing: Auto-Upgrade', sage: 5, cost: 160, time: 300, req: ['autocast'],
      desc: 'Automation. Great Sage buys the Essence upgrades you mark, cheapest first (toggle per upgrade).' }
  };
})(window.MD);

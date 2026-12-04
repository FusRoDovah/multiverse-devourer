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
    stormCrystal: { id: 'stormCrystal', name: 'Storm Crystal', icon: '⚡', desc: 'Crystallised storm magicules from the secret Storm Cavern.' },
    mabeastHorn: { id: 'mabeastHorn', name: 'Mabeast Horn', icon: '🦴', desc: 'The horn that channels a mabeast\'s curse.' },
    guiltyloweMane: { id: 'guiltyloweMane', name: 'Guiltylowe Mane', icon: '🦁', desc: 'Thick, nearly cut-proof mane.' },
    gospelPage: { id: 'gospelPage', name: 'Gospel Page', icon: '📖', desc: 'A page from a Witch Cult Gospel. It describes things that have not happened yet.' },
    expeditionWrit: { id: 'expeditionWrit', name: 'Subjugation Writ', icon: '📜', desc: 'Raid key: join the White Whale subjugation. Consumed on entry.' },
    whaleBaleen: { id: 'whaleBaleen', name: 'Whale Baleen', icon: '🐋', desc: 'Raid material from the White Whale.' },
    boneDust: { id: 'boneDust', name: 'Bone Dust', icon: '🦴', desc: 'Ground undead bone. Overlord crafting base.' },
    angelFeather: { id: 'angelFeather', name: 'Angel Feather', icon: '🪶', desc: 'Still warm with summoned light.' },
    dragonBone: { id: 'dragonBone', name: 'Dragon Bone', icon: '🐉', desc: 'Magic-proof bone from a skeletal dragon.' },
    soulShard: { id: 'soulShard', name: 'Soul Shard', icon: '💜', desc: 'A splinter of a devoured soul.' },
    tombInvitation: { id: 'tombInvitation', name: 'Invitation to the Tomb', icon: '✉', desc: 'Raid key: the Great Tomb opens its doors. Consumed on entry.' },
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
      desc: 'Automation. Great Sage buys the Essence upgrades you mark, cheapest first (toggle per upgrade).' },

    /* ---- Advanced (Phase 3b). `needs` = generic requirements (evolution.check), `group` = UI section ---- */
    magiculeSense: { id: 'magiculeSense', name: 'Magicule Sense', group: 'advanced', sage: 3, cost: 80, time: 150, req: [],
      desc: '+10% accuracy and +3% critical chance.' },
    materialAnalysis: { id: 'materialAnalysis', name: 'Material Analysis', group: 'advanced', sage: 3, cost: 90, time: 160, req: [],
      desc: '+25% materials from absorbing.' },
    manaCompression: { id: 'manaCompression', name: 'Mana Compression', group: 'advanced', sage: 5, cost: 220, time: 300, req: ['manaControl'],
      desc: '+25% mana regeneration and +15% max mana.' },
    battleRecords: { id: 'battleRecords', name: 'Battle Records', group: 'advanced', sage: 5, cost: 240, time: 300, req: [],
      desc: 'Defeats teach Great Sage twice as much (analysis from losing ×2, raids included).' },
    spatialStomach: { id: 'spatialStomach', name: 'Spatial Stomach', group: 'advanced', sage: 5, cost: 260, time: 320, req: ['digestion'], needs: [{ type: 'predatorLevel', value: 10 }],
      desc: 'Absorption costs 20% less mana and yields 20% more materials.' },
    precisionCrafting: { id: 'precisionCrafting', name: 'Precision Crafting', group: 'advanced', sage: 5, cost: 300, time: 300, req: [],
      desc: 'Crafted gear rolls +0.05 quality.' },
    masteryAccel: { id: 'masteryAccel', name: 'Mastery Acceleration', group: 'advanced', sage: 6, cost: 350, time: 400, req: [],
      desc: 'All abilities gain mastery 50% faster.' },
    raidSimulation: { id: 'raidSimulation', name: 'Raid Simulation', group: 'advanced', sage: 6, cost: 500, time: 450, req: [], needs: [{ type: 'boss', enemy: 'flameSpirit' }],
      desc: 'Great Sage simulates raids: every phase briefing is revealed and you deal +10% damage in raids.' },
    autoKeys: { id: 'autoKeys', name: 'Automated Quartermaster', group: 'advanced', sage: 6, cost: 400, time: 300, req: ['autoSynth'],
      desc: 'Automation. Crafts a raid key whenever you have none and can afford it (toggle in Raids).' },
    thought2: { id: 'thought2', name: 'Thought Acceleration II', group: 'advanced', sage: 7, cost: 600, time: 500, req: ['thought'],
      desc: '+10% attack speed and −5% ability cooldowns.' },
    isolation2: { id: 'isolation2', name: 'Isolation Processing II', group: 'advanced', sage: 7, cost: 700, time: 600, req: ['isolation'],
      desc: 'Offline cap +4h and +10% offline combat efficiency.' },

    /* ---- Duplicate ---- */
    bodyDouble: { id: 'bodyDouble', name: 'Body Double', group: 'duplicate', sage: 5, cost: 300, time: 400, req: [], needs: [{ type: 'species', value: 1 }],
      desc: 'With a body that can take any shape, learn Duplicate: send copies of yourself on Expeditions to farm cleared zones.' },
    parallelBodies: { id: 'parallelBodies', name: 'Parallel Bodies', group: 'duplicate', sage: 7, cost: 900, time: 700, req: ['bodyDouble'],
      desc: '+1 duplicate slot.' },
    duplicateRefine: { id: 'duplicateRefine', name: 'Refined Duplicates', group: 'duplicate', sage: 8, cost: 1500, time: 900, req: ['bodyDouble'],
      desc: 'Duplicates fight at +15% of your power.' },

    /* ---- Veldora questline: analysing the Unlimited Imprisonment ---- */
    seal1: { id: 'seal1', name: 'Unlimited Imprisonment: Analysis I', group: 'veldora', sage: 4, cost: 200, time: 900, req: [], needs: [{ type: 'analysis', enemy: 'caveSpring', value: 100 }],
      desc: 'The magicules in the cave spring come from a sealed Storm Dragon. Begin analysing the seal.' },
    seal2: { id: 'seal2', name: 'Unlimited Imprisonment: Analysis II', group: 'veldora', sage: 6, cost: 800, time: 2400, req: ['seal1'],
      desc: 'Map the seal\'s structure. Great Sage receives a fragment of the dragon\'s power: Storm Dragon\'s Blessing.' },
    seal3: { id: 'seal3', name: 'Unlimited Imprisonment: Analysis III', group: 'veldora', sage: 8, cost: 2500, time: 5400, req: ['seal2'], needs: [{ type: 'boss', enemy: 'headlessKnight' }],
      desc: 'Break the seal from the inside. The Storm Dragon is freed: you gain Black Lightning.' },

    /* ---- Realm research ---- */
    probability: { id: 'probability', name: 'Probability Analysis', group: 'realm', sage: 6, cost: 1200, time: 600, req: [], needs: [{ type: 'realm', realm: 'konosuba' }],
      desc: '+10 luck.' },
    stealTheory: { id: 'stealTheory', name: 'Steal Theory', group: 'realm', sage: 6, cost: 1500, time: 600, req: [], needs: [{ type: 'owns', ability: 'steal' }],
      desc: '+10% steal chance and stolen Essence ×1.5.' },
    manatiteRefine: { id: 'manatiteRefine', name: 'Manatite Refinement', group: 'realm', sage: 7, cost: 2000, time: 800, req: [], needs: [{ type: 'owns', ability: 'explosion' }],
      desc: 'Explosion cooldown −20%; a Manatite Crystal has a 25% chance not to be consumed.' },
    curseAnalysis: { id: 'curseAnalysis', name: 'Curse Analysis', group: 'realm', sage: 7, cost: 1800, time: 700, req: [], needs: [{ type: 'boss', enemy: 'headlessKnight' }],
      desc: '+25% time against curses and deadlines.' },
    tierTheory: { id: 'tierTheory', name: 'Tiered Magic Theory', group: 'realm', sage: 7, cost: 3000, time: 900, req: [], needs: [{ type: 'realm', realm: 'overlord' }],
      desc: 'Understand the New World\'s tier system: abilities count as one tier higher against magic immunity, and tiered abilities deal +15%.' },
    mentalFortitude: { id: 'mentalFortitude', name: 'Mental Fortitude', group: 'realm', sage: 7, cost: 3500, time: 900, req: [], needs: [{ type: 'analysis', enemy: 'soulEater', value: 50 }],
      desc: 'Mind protection: fear auras can no longer stun you.' },
    deathWard: { id: 'deathWard', name: 'Death Ward', group: 'realm', sage: 8, cost: 5000, time: 1200, req: ['mentalFortitude'], needs: [{ type: 'analysis', enemy: 'soulEater', value: 100 }],
      desc: 'Instant-death magic no longer kills you outright (it still hits hard).' },

    spiritSight: { id: 'spiritSight', name: 'Spirit Sight', group: 'realm', sage: 9, cost: 8000, time: 1200, req: [], needs: [{ type: 'realm', realm: 'rezero' }],
      desc: 'See mana directly: telegraphs are always visible (even unseen ones) and unseen attacks can be dodged.' },
    curseCleansing: { id: 'curseCleansing', name: 'Curse Cleansing', group: 'realm', sage: 9, cost: 9000, time: 1200, req: [], needs: [{ type: 'analysis', enemy: 'mabeastWolgarm', value: 50 }],
      desc: 'Curse Marks fade after 12 seconds instead of lasting the whole fight.' },
    adaptiveMemory: { id: 'adaptiveMemory', name: 'Adaptive Memory', group: 'realm', sage: 10, cost: 15000, time: 1800, req: [], needs: [{ type: 'realm', realm: 'rezero' }],
      desc: 'Insight stacks cap at 8 instead of 5.' },

    /* ---- Repeatable: never runs out. Cost and time grow per level. ---- */
    recursiveOpt: { id: 'recursiveOpt', name: 'Recursive Optimisation', group: 'repeat', sage: 6, cost: 500, time: 300, req: [], repeatable: { growth: 1.6, timeGrowth: 1.2 },
      desc: 'Repeatable. +3% to all damage per level.' },
    magiculeTheory: { id: 'magiculeTheory', name: 'Magicule Theory', group: 'repeat', sage: 6, cost: 400, time: 300, req: [], repeatable: { growth: 1.6, timeGrowth: 1.2 },
      desc: 'Repeatable. +5% Essence income per level.' },
    archiveExpansion: { id: 'archiveExpansion', name: 'Archive Expansion', group: 'repeat', sage: 6, cost: 400, time: 300, req: [], repeatable: { growth: 1.6, timeGrowth: 1.2 },
      desc: 'Repeatable. +3% Research Data per level.' }
  };
})(window.MD);

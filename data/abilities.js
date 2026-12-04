/* data/abilities.js — ability definitions (pure data).
   Shape is documented in ARCHITECTURE.md §6. Runtime state lives in state.abilities. */
(function (MD) {
  'use strict';

  MD.data.rarities = {
    common: { name: 'Common', order: 0 },
    uncommon: { name: 'Uncommon', order: 1 },
    rare: { name: 'Rare', order: 2 },
    epic: { name: 'Epic', order: 3 },
    unique: { name: 'Unique', order: 4 },
    legendary: { name: 'Legendary', order: 5 }
  };

  MD.data.elements = {
    physical: { name: 'Physical', icon: '⚔' },
    water: { name: 'Water', icon: '💧' },
    poison: { name: 'Poison', icon: '☠' },
    fire: { name: 'Fire', icon: '🔥' },
    sonic: { name: 'Sonic', icon: '〰' },
    arcane: { name: 'Arcane', icon: '✺' }
  };

  // Status definitions used by abilities and enemies.
  // target: who it sits on. power meaning is per status (documented inline).
  MD.data.statuses = {
    poison: { name: 'Poison', icon: '☠', desc: 'Takes damage every second that ignores defence. power = fraction of the source\'s attack per second.' },
    burn: { name: 'Burn', icon: '🔥', desc: 'Takes fire damage every second. power = fraction of the source\'s attack per second.' },
    stun: { name: 'Stun', icon: '✦', desc: 'Cannot act. Stunning a charging enemy cancels its charged attack.' },
    slow: { name: 'Slow', icon: '🕸', desc: 'Acts 60% slower.' },
    weaken: { name: 'Weaken', icon: '▼', desc: 'Deals 30% less damage and cannot enrage.' },
    armorBreak: { name: 'Armor Break', icon: '⛨', desc: 'Defence halved.' },
    evade: { name: 'Evade', icon: '↯', desc: 'Dodges the next incoming attack, including charged attacks.' },
    soaked: { name: 'Soaked', icon: '💦', desc: 'Drenched by water. A fire attack turns it into a Steam Burst (needs the Steam Burst synergy).' },
    feast: { name: 'Feast', icon: '🍖', desc: '+15% ATK per stack (max 3) after absorbing. Devourer archetype.' },
    ambush: { name: 'Ambush', icon: '🗡', desc: 'Your next basic attack deals 2.5× damage.' },
    swallowed: { name: 'Swallowed', icon: '🐸', desc: 'Swallowed whole: cannot act and takes damage every second.' },
    exhausted: { name: 'Exhausted', icon: '💤', desc: 'Spent everything on one spell. Cannot act.' },
    disarmed: { name: 'Disarmed', icon: '🧤', desc: 'Its weapon was stolen: deals 40% less damage.' },
    doom: { name: 'Death Sentence', icon: '☠', desc: 'When this expires the target takes a large share of its max HP as damage.' }
  };

  MD.data.abilities = {
    predator: {
      id: 'predator', name: 'Predator', rarity: 'unique', category: 'absorption', element: null,
      description: 'Devour defeated foes and objects. Absorbed targets yield materials, and repeated absorption lets Great Sage decode their abilities.',
      source: { type: 'start' },
      active: null, passive: null, slottable: false,
      notes: ['Absorption costs mana. Toggle auto-absorb in Combat.', 'Levels up through absorption: lower mana cost, fewer absorptions needed, more materials.'],
      counters: [], synergies: ['greatSage'], restrictions: ['Target must be defeated', 'Some targets need analysis, Predator level or special conditions', 'Sapient beings cannot be absorbed'],
      evolutionBranches: [], upgrade: null
    },
    greatSage: {
      id: 'greatSage', name: 'Great Sage', rarity: 'unique', category: 'information', element: null,
      description: 'Analyses every enemy you fight, decodes absorbed abilities, runs research and advises you in combat.',
      source: { type: 'start' },
      active: null, passive: null, slottable: false,
      notes: ['Focus Analysis (Combat tab) spends mana for a burst of analysis.', 'Levels up from analysis and research: faster analysis, faster research, more Research Data.'],
      counters: [], synergies: ['predator'], restrictions: [],
      evolutionBranches: [], upgrade: null
    },

    waterBlade: {
      id: 'waterBlade', name: 'Water Blade', rarity: 'common', category: 'offensive', element: 'water',
      description: 'Fires a pressurised blade of water. Your first elemental attack.',
      source: { type: 'absorb', enemy: 'caveSpring' },
      active: { kind: 'damage', cost: 6, cooldown: 5, mult: 2.0, element: 'water', statuses: [], tags: ['finisher'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 40, growth: 1.55, maxLevel: 10 },
      counters: ['Fire creatures (weak to water)', 'Flame Spirit (must be finished with water)'], synergies: ['blackFlame'], restrictions: [],
      evolutionBranches: []
    },
    ultrasonic: {
      id: 'ultrasonic', name: 'Ultrasonic Waves', rarity: 'uncommon', category: 'utility', element: 'sonic',
      description: 'A piercing sonic burst. Weak damage, but it stuns — and a stun cancels a charging attack.',
      source: { type: 'absorb', enemy: 'giantBat' },
      active: { kind: 'damage', cost: 8, cooldown: 14, mult: 0.5, element: 'sonic', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.08, perMastery: 0.04 },
      upgrade: { base: 60, growth: 1.6, maxLevel: 10 },
      counters: ['Telegraphed charge attacks'], synergies: [], restrictions: ['Long cooldown: wasted if used when nothing is charging'],
      evolutionBranches: []
    },
    bloodDrain: {
      id: 'bloodDrain', name: 'Blood Drain', rarity: 'uncommon', category: 'passive', element: null,
      description: 'Heal for part of the damage your basic attacks deal.',
      source: { type: 'absorb', enemy: 'giantBat' },
      active: null, passive: { lifesteal: 0.06 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['Basic attacks only'],
      evolutionBranches: []
    },
    poisonBreath: {
      id: 'poisonBreath', name: 'Poisonous Breath', rarity: 'uncommon', category: 'offensive', element: 'poison',
      description: 'Exhale a toxic cloud. Poison damage ignores defence, making it the answer to armoured foes.',
      source: { type: 'absorb', enemy: 'blackSerpent' },
      active: { kind: 'damage', cost: 7, cooldown: 10, mult: 0.4, element: 'poison', statuses: [{ id: 'poison', dur: 6, power: 0.35 }], tags: ['dot'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 70, growth: 1.55, maxLevel: 10 },
      counters: ['High-defence enemies (Armorsaurus)'], synergies: [], restrictions: ['Useless against poison-immune enemies'],
      evolutionBranches: []
    },
    senseHeat: {
      id: 'senseHeat', name: 'Sense Heat', rarity: 'uncommon', category: 'information', element: null,
      description: 'Perceive body heat. Improves accuracy against evasive foes and finds weak points.',
      source: { type: 'absorb', enemy: 'blackSerpent' },
      active: null, passive: { accuracy: 0.15, crit: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: ['Evasive enemies (Giant Bat)'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    stickyThread: {
      id: 'stickyThread', name: 'Sticky Thread', rarity: 'common', category: 'utility', element: null,
      description: 'Entangle the enemy, slowing its attacks and charge build-up.',
      source: { type: 'absorb', enemy: 'blackSpider' },
      active: { kind: 'status', cost: 5, cooldown: 12, mult: 0, element: null, statuses: [{ id: 'slow', dur: 5 }], tags: ['control'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.08, perMastery: 0.04 },
      upgrade: { base: 50, growth: 1.55, maxLevel: 10 },
      counters: ['Fast attackers (Dire Wolf)'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    steelThread: {
      id: 'steelThread', name: 'Steel Thread', rarity: 'rare', category: 'offensive', element: 'physical',
      description: 'A razor-thin thread that slices through armour, ignoring 60% of defence.',
      source: { type: 'absorb', enemy: 'blackSpider' },
      active: { kind: 'damage', cost: 6, cooldown: 7, mult: 1.6, element: 'physical', pierce: 0.6, statuses: [], tags: [] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 90, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies'], synergies: [], restrictions: ['Physical: resisted by spirits'],
      evolutionBranches: []
    },
    bodyArmor: {
      id: 'bodyArmor', name: 'Body Armor', rarity: 'rare', category: 'defensive', element: null,
      description: 'Grow armoured scales. Much tougher, slightly slower.',
      source: { type: 'absorb', enemy: 'armorsaurus' },
      active: null, passive: { def: 3, defPct: 0.25, speedPct: -0.05 }, slottable: false,
      scaling: { perLevel: 0.12, perMastery: 0.04 },
      upgrade: { base: 120, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['−5% attack speed'],
      evolutionBranches: []
    },
    regeneration: {
      id: 'regeneration', name: 'Self-Regeneration', rarity: 'uncommon', category: 'defensive', element: null,
      description: 'Decoded from the restorative Hipokute herb. Recover a little health every second.',
      source: { type: 'absorb', enemy: 'hipokute' },
      active: null, passive: { regenPct: 0.006 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: ['Damage-over-time'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    oreSynthesis: {
      id: 'oreSynthesis', name: 'Magic Ore Synthesis', rarity: 'rare', category: 'resource', element: null,
      description: 'Your body learns to refine magicules like magic ore. Increases all Essence income.',
      source: { type: 'absorb', enemy: 'magicOre' },
      active: null, passive: { essencePct: 0.15 }, slottable: false,
      scaling: { perLevel: 0.2, perMastery: 0.05 },
      upgrade: { base: 150, growth: 1.65, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    shadowMotion: {
      id: 'shadowMotion', name: 'Shadow Motion', rarity: 'rare', category: 'mobility', element: null,
      description: 'Slip into shadow and dodge the next attack within 3 seconds — charged attacks included.',
      source: { type: 'absorb', enemy: 'direWolf' },
      active: { kind: 'defend', cost: 6, cooldown: 10, mult: 0, element: null, selfStatuses: [{ id: 'evade', dur: 3 }], statuses: [], tags: ['dodge'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.08, perMastery: 0.04 },
      upgrade: { base: 120, growth: 1.6, maxLevel: 10 },
      counters: ['Telegraphed charge attacks'], synergies: [], restrictions: ['Only the next hit within 3s'],
      evolutionBranches: []
    },
    coercion: {
      id: 'coercion', name: 'Coercion', rarity: 'epic', category: 'utility', element: null,
      description: 'The pack leader\'s overwhelming aura. Weakens the enemy and suppresses enrage.',
      source: { type: 'absorb', enemy: 'direWolfLeader' },
      active: { kind: 'status', cost: 10, cooldown: 18, mult: 0, element: null, statuses: [{ id: 'weaken', dur: 8 }], tags: ['control'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.08, perMastery: 0.04 },
      upgrade: { base: 200, growth: 1.65, maxLevel: 10 },
      counters: ['Enraging enemies'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    heatResist: {
      id: 'heatResist', name: 'Thermal Resistance', rarity: 'rare', category: 'defensive', element: null,
      description: 'Adapted from salamander hide. Halves fire damage, including burning auras.',
      source: { type: 'absorb', enemy: 'salamander' },
      active: null, passive: { resist: { fire: 0.5 } }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 },
      upgrade: { base: 200, growth: 1.7, maxLevel: 5 },
      counters: ['Fire auras', 'Flame Spirit'], synergies: [], restrictions: ['Fire resistance caps at 80%'],
      evolutionBranches: []
    },
    blackFlame: {
      id: 'blackFlame', name: 'Black Flame', rarity: 'epic', category: 'magical', element: 'fire',
      description: 'The Flame Spirit\'s dark fire. Massive damage and a lingering burn, at a steep mana cost.',
      source: { type: 'absorb', enemy: 'flameSpirit' },
      active: { kind: 'damage', cost: 14, cooldown: 9, mult: 2.8, element: 'fire', statuses: [{ id: 'burn', dur: 4, power: 0.3 }], tags: [] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 400, growth: 1.7, maxLevel: 10 },
      counters: ['Beasts and insects (weak to fire)'], synergies: ['waterBlade'], restrictions: ['Useless against fire-immune foes', 'High mana cost'],
      evolutionBranches: []
    },
    /* ---------------- KonoSuba ---------------- */
    steal: {
      id: 'steal', name: 'Steal', rarity: 'rare', category: 'utility', element: 'physical',
      description: 'Snatch something from the enemy. Weak as an attack, superb as a tool: Essence, weapons (Disarmed), rare equipment, even an enemy\'s core. Success scales with luck.',
      source: { type: 'copy', enemy: 'pickpocket' },
      active: { kind: 'damage', cost: 4, cooldown: 8, mult: 0.3, element: 'physical', statuses: [], tags: ['steal'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.08, perMastery: 0.04 },
      upgrade: { base: 3000, growth: 1.6, maxLevel: 10 },
      counters: ['Thieves (recover stolen Essence)', 'Enemies with a stealable item', 'Charging enemies (a successful steal interrupts)'], synergies: [], restrictions: ['Success is a luck roll (bosses halve it)'],
      evolutionBranches: []
    },
    explosion: {
      id: 'explosion', name: 'Explosion', rarity: 'epic', category: 'magical', element: 'arcane',
      description: 'The strongest attack magic there is. Needs at least 50 mana and spends all of it, then leaves you Exhausted. A Manatite Crystal can pay the cost instead.',
      source: { type: 'copy', enemy: 'crimsonMage' },
      active: { kind: 'damage', cost: 50, cooldown: 30, mult: 9, element: 'arcane', statuses: [], selfStatuses: [{ id: 'exhausted', dur: 6 }], tags: ['explosion', 'burst'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.06 },
      upgrade: { base: 6000, growth: 1.7, maxLevel: 10 },
      counters: ['Magic barriers (only a huge single hit breaks them)', 'Bosses with huge health'], synergies: [], restrictions: ['Consumes all mana (min 50)', 'Exhausted afterwards', 'Never auto-cast unless the enemy can survive the exhaustion window'],
      evolutionBranches: []
    },
    drainTouch: {
      id: 'drainTouch', name: 'Drain Touch', rarity: 'rare', category: 'magical', element: 'physical',
      description: 'A lich\'s touch that steals life and mana. Free to cast.',
      source: { type: 'absorb', enemy: 'lesserLich' },
      active: { kind: 'damage', cost: 0, cooldown: 7, mult: 0.9, element: 'physical', statuses: [], tags: ['drain'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.1, perMastery: 0.05 },
      upgrade: { base: 4000, growth: 1.6, maxLevel: 10 },
      counters: ['Long fights', 'Mana-hungry builds'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    elasticBody: {
      id: 'elasticBody', name: 'Elastic Body', rarity: 'uncommon', category: 'defensive', element: null,
      description: 'A toad\'s rubbery hide. Charged attacks bounce off for less damage.',
      source: { type: 'absorb', enemy: 'giantToad' },
      active: null, passive: { chargeReduce: 0.25 }, slottable: false,
      scaling: { perLevel: 0.06, perMastery: 0.03 },
      upgrade: { base: 3000, growth: 1.6, maxLevel: 10 },
      counters: ['Telegraphed charge attacks'], synergies: [], restrictions: ['Charge damage reduction caps at 60%'],
      evolutionBranches: []
    },
    freshHarvest: {
      id: 'freshHarvest', name: 'Fresh Harvest', rarity: 'uncommon', category: 'resource', element: null,
      description: 'Absorbing experience-rich cabbages taught your body to learn faster. More XP and luck.',
      source: { type: 'absorb', enemy: 'flyingCabbage' },
      active: null, passive: { xpPct: 0.15, luck: 5 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 3500, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    curseWard: {
      id: 'curseWard', name: 'Curse Ward', rarity: 'rare', category: 'defensive', element: null,
      description: 'Undead resilience. Curses and other deadlines take 50% longer to kill you.',
      source: { type: 'absorb', enemy: 'undeadKnight' },
      active: null, passive: { curseTime: 0.5 }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 },
      upgrade: { base: 5000, growth: 1.6, maxLevel: 5 },
      counters: ['Death curses', 'Timed fights'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    deathSentence: {
      id: 'deathSentence', name: 'Death Sentence', rarity: 'epic', category: 'magical', element: 'arcane',
      description: 'The headless knight\'s curse, turned around. After 12 seconds the target takes 25% of its max HP (8% for bosses).',
      source: { type: 'absorb', enemy: 'headlessKnight' },
      active: { kind: 'status', cost: 20, cooldown: 25, mult: 0, element: null, statuses: [{ id: 'doom', dur: 12, power: 0.25 }], tags: ['curse'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.06, perMastery: 0.03 },
      upgrade: { base: 9000, growth: 1.7, maxLevel: 10 },
      counters: ['Enemies with huge health'], synergies: [], restrictions: ['Wasted if the enemy dies first'],
      evolutionBranches: []
    },

    /* ---------------- Raid-exclusive (obtainable only by clearing raids) ---------------- */
    starved: {
      id: 'starved', name: 'Starved', rarity: 'legendary', category: 'absorption', element: null, raidOnly: 'orcDisaster',
      description: 'The Orc Lord\'s hunger, devoured by your own. Absorbing heals you and yields far more; with Gluttony, Devour triggers on healthier enemies.',
      source: { type: 'raid', raid: 'orcDisaster' },
      active: null, passive: { absorbHealPct: 0.1, materialPct: 0.25, devourBonus: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 },
      upgrade: { base: 8000, growth: 1.7, maxLevel: 10 },
      counters: [], synergies: ['predator'], restrictions: ['Raid-exclusive'],
      evolutionBranches: []
    },
    explosionOverload: {
      id: 'explosionOverload', name: 'Explosion: Overload', rarity: 'legendary', category: 'magical', element: null, raidOnly: 'destroyer',
      description: 'Learned from the Destroyer\'s overheating core. Explosion deals 50% more and no longer exhausts you — but it always burns every last drop of mana.',
      source: { type: 'raid', raid: 'destroyer' },
      active: null, passive: { explosionMult: 0.5 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 },
      upgrade: { base: 15000, growth: 1.7, maxLevel: 10 },
      counters: [], synergies: ['explosion'], restrictions: ['Raid-exclusive', 'Needs Explosion'],
      evolutionBranches: []
    }
  };
})(window.MD);

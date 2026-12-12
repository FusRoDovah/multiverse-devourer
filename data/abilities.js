/* data/abilities.js — ability definitions (pure data).
   Shape is documented in ARCHITECTURE.md §6. Runtime state lives in state.abilities. */
(function (MD) {
  'use strict';

  /* Skill classes, as in the novels. `order` sorts the Abilities tab (higher first). */
  MD.data.skillClasses = {
    common: { name: 'Common Skill', order: 0 },
    intrinsic: { name: 'Intrinsic Skill', order: 1 },
    extra: { name: 'Extra Skill', order: 2 },
    magic: { name: 'Magic', order: 2 },
    resistance: { name: 'Resistance', order: 3 },
    stand: { name: 'Stand', order: 4 },
    servant: { name: 'Heroic Spirit', order: 4.5 },
    unique: { name: 'Unique Skill', order: 5 },
    protection: { name: 'Divine Protection', order: 6 },
    ultimate: { name: 'Ultimate Skill', order: 7 },
    manas: { name: 'Manas', order: 8 }
  };
  MD.data.rarities = MD.data.skillClasses; // legacy alias

  /* Class power bands (ability overhaul, v1.99.0). A skill's class sets how hard it hits: `active` multiplies an active
     skill's damage, `passive` multiplies its scaling passive stats (PASSIVE_BAND_KEYS in scripts/abilities.js).
     Stands, Servants and hero skills have their own slots and power systems, so they stay at 1.
     Relic skills (dungeon secrets, or `relic: true`) sit one step above their class. */
  MD.data.classBands = {
    common: { active: 1, passive: 1 }, intrinsic: { active: 1, passive: 1 }, extra: { active: 1, passive: 1 },
    magic: { active: 1, passive: 1 }, resistance: { active: 1, passive: 1 },
    stand: { active: 1, passive: 1 }, servant: { active: 1, passive: 1 }, hero: { active: 1, passive: 1 },
    unique: { active: 1.6, passive: 1.3 }, protection: { active: 1.3, passive: 1.15 },
    ultimate: { active: 3, passive: 2 }, manas: { active: 3, passive: 2 }
  };
  MD.data.relicBand = { active: 1.5, passive: 1.25 };

  MD.data.elements = {
    physical: { name: 'Physical', icon: '⚔' },
    water: { name: 'Water', icon: '💧' },
    poison: { name: 'Poison', icon: '☠' },
    fire: { name: 'Fire', icon: '🔥' },
    sonic: { name: 'Sonic', icon: '〰' },
    arcane: { name: 'Arcane', icon: '✺' },
    holy: { name: 'Holy', icon: '✚' },
    lightning: { name: 'Lightning', icon: '⚡' }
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
    blind: { name: 'Shamak', icon: '🌫', desc: 'Engulfed in darkness: half of its attacks miss.' },
    curseMark: { name: 'Curse Marks', icon: '🩸', desc: 'Mabeast curse marks. Enough of them and the curse kills you outright. Curse Ward raises the limit; Curse Cleansing makes them fade.' },
    fear: { name: 'Fear', icon: '😱', desc: 'Paralysed by terror. Cannot act.' },
    flattened: { name: 'Flattened', icon: '▱', desc: 'X\'s Fingertip Dimension is folding it into two dimensions. Per stack: less armour, less damage dealt, more damage taken. Enough stacks (10, fewer with Trust: 1 at full Trust) and it becomes two-dimensional.' },
    twoDim: { name: 'Two-dimensional', icon: '▭', desc: 'Reduced to a drawing: cannot act. Not crowd control: even unstoppable enemies are flat while it lasts.' },
    timeStop: { name: 'Time Stop', icon: '⏱', desc: 'Frozen in stopped time: cannot act. A time-stopped enemy takes 50% more damage.' },
    domain: { name: 'Domain Expansion', icon: '🌀', desc: 'Your own domain: your attacks are sure-hit and deal 30% more; an enemy domain collapses or cannot open.' },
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
      tier: 1,
      id: 'waterBlade', name: 'Water Blade', rarity: 'extra', category: 'offensive', element: 'water',
      description: 'Fires a pressurised blade of water. Your first elemental attack.',
      source: { type: 'absorb', enemy: 'caveSpring' },
      active: { kind: 'damage', cost: 6, cooldown: 5, mult: 2.0, element: 'water', statuses: [], tags: ['finisher'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 40, growth: 1.55, maxLevel: 10 },
      counters: ['Fire creatures (weak to water)', 'Ifrit (must be finished with water)'], synergies: ['blackFlame'], restrictions: [],
      evolutionBranches: []
    },
    ultrasonic: {
      id: 'ultrasonic', name: 'Ultrasonic Waves', rarity: 'intrinsic', category: 'utility', element: 'sonic',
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
      id: 'bloodDrain', name: 'Blood Drain', rarity: 'intrinsic', category: 'passive', element: null,
      description: 'Heal for part of the damage your basic attacks deal.',
      source: { type: 'absorb', enemy: 'giantBat' },
      active: null, passive: { lifesteal: 0.06 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['Basic attacks only'],
      evolutionBranches: []
    },
    poisonBreath: {
      id: 'poisonBreath', name: 'Poisonous Breath', rarity: 'intrinsic', category: 'offensive', element: 'poison',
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
      id: 'senseHeat', name: 'Sense Heat', rarity: 'intrinsic', category: 'information', element: null,
      description: 'Perceive body heat. Improves accuracy against evasive foes and finds weak points.',
      source: { type: 'absorb', enemy: 'blackSerpent' },
      active: null, passive: { accuracy: 0.15, crit: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: ['Evasive enemies (Giant Bat)'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    stickyThread: {
      id: 'stickyThread', name: 'Sticky Thread', rarity: 'intrinsic', category: 'utility', element: null,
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
      id: 'steelThread', name: 'Steel Thread', rarity: 'intrinsic', category: 'offensive', element: 'physical',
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
      id: 'bodyArmor', name: 'Body Armor', rarity: 'intrinsic', category: 'defensive', element: null,
      description: 'Grow armoured scales. Much tougher, slightly slower.',
      source: { type: 'absorb', enemy: 'armorsaurus' },
      active: null, passive: { def: 3, defPct: 0.25, speedPct: -0.05 }, slottable: false,
      scaling: { perLevel: 0.12, perMastery: 0.04 },
      upgrade: { base: 120, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['−5% attack speed'],
      evolutionBranches: []
    },
    regeneration: {
      id: 'regeneration', name: 'Self-Regeneration', rarity: 'extra', category: 'defensive', element: null,
      description: 'Decoded from the restorative Hipokute herb. Recover a little health every second.',
      source: { type: 'absorb', enemy: 'hipokute' },
      active: null, passive: { regenPct: 0.006 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 80, growth: 1.6, maxLevel: 10 },
      counters: ['Damage-over-time'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    oreSynthesis: {
      id: 'oreSynthesis', name: 'Magic Ore Synthesis', rarity: 'common', category: 'resource', element: null,
      description: 'Your body learns to refine magicules like magic ore. Increases all Essence income.',
      source: { type: 'absorb', enemy: 'magicOre' },
      active: null, passive: { essencePct: 0.15 }, slottable: false,
      scaling: { perLevel: 0.2, perMastery: 0.05 },
      upgrade: { base: 150, growth: 1.65, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    shadowMotion: {
      id: 'shadowMotion', name: 'Shadow Motion', rarity: 'intrinsic', category: 'mobility', element: null,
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
      id: 'coercion', name: 'Coercion', rarity: 'intrinsic', category: 'utility', element: null,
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
      id: 'heatResist', name: 'Thermal Resistance', rarity: 'resistance', category: 'defensive', element: null,
      description: 'Adapted from salamander hide. Halves fire damage, including burning auras.',
      source: { type: 'absorb', enemy: 'salamander' },
      active: null, passive: { resist: { fire: 0.5 } }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 },
      upgrade: { base: 200, growth: 1.7, maxLevel: 5 },
      counters: ['Fire auras', 'Ifrit'], synergies: [], restrictions: ['Fire resistance caps at 80%'],
      evolutionBranches: []
    },
    blackFlame: {
      tier: 4,
      id: 'blackFlame', name: 'Black Flame', rarity: 'extra', category: 'magical', element: 'fire',
      description: 'Ifrit\'s dark fire. Massive damage and a lingering burn, at a steep mana cost.',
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
      id: 'steal', name: 'Steal', rarity: 'magic', category: 'utility', element: 'physical',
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
      tier: 9,
      id: 'explosion', name: 'Explosion', rarity: 'magic', category: 'magical', element: 'arcane',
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
      tier: 3,
      id: 'drainTouch', name: 'Drain Touch', rarity: 'extra', category: 'magical', element: 'physical',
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
      id: 'elasticBody', name: 'Elastic Body', rarity: 'intrinsic', category: 'defensive', element: null,
      description: 'A toad\'s rubbery hide. Charged attacks bounce off for less damage.',
      source: { type: 'absorb', enemy: 'giantToad' },
      active: null, passive: { chargeReduce: 0.25 }, slottable: false,
      scaling: { perLevel: 0.06, perMastery: 0.03 },
      upgrade: { base: 3000, growth: 1.6, maxLevel: 10 },
      counters: ['Telegraphed charge attacks'], synergies: [], restrictions: ['Charge damage reduction caps at 60%'],
      evolutionBranches: []
    },
    freshHarvest: {
      id: 'freshHarvest', name: 'Fresh Harvest', rarity: 'common', category: 'resource', element: null,
      description: 'Absorbing experience-rich cabbages taught your body to learn faster. More XP and luck.',
      source: { type: 'absorb', enemy: 'flyingCabbage' },
      active: null, passive: { xpPct: 0.15, luck: 5 }, slottable: false,
      scaling: { perLevel: 0.15, perMastery: 0.05 },
      upgrade: { base: 3500, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    curseWard: {
      id: 'curseWard', name: 'Curse Resistance', rarity: 'resistance', category: 'defensive', element: null,
      description: 'Undead resilience. Curses and other deadlines take 50% longer to kill you.',
      source: { type: 'absorb', enemy: 'undeadKnight' },
      active: null, passive: { curseTime: 0.5 }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 },
      upgrade: { base: 5000, growth: 1.6, maxLevel: 5 },
      counters: ['Death curses', 'Timed fights'], synergies: [], restrictions: [],
      evolutionBranches: []
    },
    deathSentence: {
      tier: 5,
      id: 'deathSentence', name: 'Death Sentence', rarity: 'magic', category: 'magical', element: 'arcane',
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
      id: 'starved', name: 'Starved', rarity: 'unique', category: 'absorption', element: null, raidOnly: 'orcDisaster',
      description: 'The Orc Lord\'s hunger, devoured by your own. Absorbing heals you and yields far more; with Gluttony, Devour triggers on healthier enemies.',
      source: { type: 'raid', raid: 'orcDisaster' },
      active: null, passive: { absorbHealPct: 0.1, materialPct: 0.25, devourBonus: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 },
      upgrade: { base: 8000, growth: 1.7, maxLevel: 10 },
      counters: [], synergies: ['predator'], restrictions: ['Raid-exclusive'],
      evolutionBranches: []
    },
    explosionOverload: {
      id: 'explosionOverload', name: 'Explosion: Overload', rarity: 'magic', category: 'magical', element: null, raidOnly: 'destroyer',
      description: 'Learned from the Destroyer\'s overheating core. Explosion deals 50% more and no longer exhausts you — but it always burns every last drop of mana.',
      source: { type: 'raid', raid: 'destroyer' },
      active: null, passive: { explosionMult: 0.5 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 },
      upgrade: { base: 15000, growth: 1.7, maxLevel: 10 },
      counters: [], synergies: ['explosion'], restrictions: ['Raid-exclusive', 'Needs Explosion'],
      evolutionBranches: []
    },

    /* ---------------- Phase 3b: Duplicate & Veldora ---------------- */
    duplicate: {
      id: 'duplicate', name: 'Duplicate', rarity: 'extra', category: 'utility', element: null,
      description: 'Split off body doubles and send them on Expeditions to farm zones you have cleared — even while you are away.',
      source: { type: 'research' },
      active: null, passive: null, slottable: false,
      scaling: { perLevel: 0, perMastery: 0.03 },
      notes: ['Duplicates fight at a share of your power (mastery, research and species raise it).', 'Mastery grows while duplicates are deployed.'],
      upgrade: null, counters: [], synergies: [], restrictions: ['Cannot fight bosses or raids'], evolutionBranches: []
    },
    goddessPanties: {
      id: 'goddessPanties', name: 'Luck Goddess\' Panties', rarity: 'protection', category: 'passive', element: null,
      description: 'Divine Protection. One Steal, one silver-haired thief, one very red face — and a goddess of fortune who decided that anyone with luck THIS absurd might as well be blessed. You are not allowed to talk about how you got it. Great Sage has filed it under "Do Not Analyse". Chris is still looking for you.',
      source: { type: 'steal', enemy: 'pickpocket' },
      active: null, passive: { luck: 50, stealPct: 0.1, crit: 0.03 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.03 },
      upgrade: { base: 5e5, growth: 1.7, maxLevel: 10 },
      counters: ['Fate itself'], synergies: [], restrictions: ['Only a successful Steal on a Pickpocket Thief (0.01%, more with luck)'], evolutionBranches: []
    },
    stormBlessing: {
      id: 'stormBlessing', name: 'Storm Dragon\'s Blessing', rarity: 'protection', category: 'passive', element: null,
      description: 'A fragment of Veldora\'s aura bleeds through the seal and settles in you. Somewhere in the cave a voice insists you address him properly: STORM DRAGON SAMA.',
      source: { type: 'quest', quest: 'veldora' },
      active: null, passive: { atkPct: 0.15, hpPct: 0.15, resist: { lightning: 0.3 } }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.03 },
      upgrade: { base: 20000, growth: 1.7, maxLevel: 10 },
      counters: [], synergies: ['blackLightning'], restrictions: [], evolutionBranches: []
    },
    blackLightning: {
      id: 'blackLightning', name: 'Black Lightning', rarity: 'extra', category: 'magical', element: 'lightning', tier: 8,
      description: 'The Storm Dragon\'s black lightning. Devastating, stuns, and almost nothing is immune to it.',
      source: { type: 'quest', quest: 'veldora' },
      active: { kind: 'damage', cost: 30, cooldown: 12, mult: 4.5, element: 'lightning', statuses: [{ id: 'stun', dur: 1.0 }], tags: ['interrupt', 'burst'] },
      passive: null, slottable: true,
      scaling: { perLevel: 0.12, perMastery: 0.05 },
      upgrade: { base: 30000, growth: 1.7, maxLevel: 10 },
      counters: ['Charged attacks (stun)', 'Magic immunity up to tier 7'], synergies: [], restrictions: ['High mana cost'], evolutionBranches: []
    },

    /* ---------------- Overlord ---------------- */
    fireball: {
      id: 'fireball', name: 'Fireball', rarity: 'magic', category: 'magical', element: 'fire', tier: 3,
      description: 'A 3rd-tier spell, the elder lich\'s favourite. Reliable fire damage and a burn.',
      source: { type: 'absorb', enemy: 'elderLich' },
      active: { kind: 'damage', cost: 12, cooldown: 6, mult: 2.4, element: 'fire', statuses: [{ id: 'burn', dur: 3, power: 0.2 }], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 15000, growth: 1.6, maxLevel: 10 },
      counters: ['Undead (fire weakness)'], synergies: [], restrictions: ['Tier 3: blocked by tier-3+ magic immunity'], evolutionBranches: []
    },
    holySmite: {
      id: 'holySmite', name: 'Holy Smite', rarity: 'magic', category: 'magical', element: 'holy', tier: 4,
      description: 'Light called down by an angel. Undead burn under it.',
      source: { type: 'absorb', enemy: 'archangelFlame' },
      active: { kind: 'damage', cost: 14, cooldown: 8, mult: 2.6, element: 'holy', statuses: [], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 16000, growth: 1.6, maxLevel: 10 },
      counters: ['Undead (×1.75)'], synergies: [], restrictions: ['Tier 4'], evolutionBranches: []
    },
    undying: {
      id: 'undying', name: 'Undying', rarity: 'intrinsic', category: 'defensive', element: null,
      description: 'The death knight\'s stubbornness. Once per fight, a lethal blow leaves you at 1 HP instead.',
      source: { type: 'absorb', enemy: 'deathKnight' },
      active: null, passive: { undying: 1 }, slottable: false, scaling: null, upgrade: null,
      counters: ['Instant death without Death Ward', 'Burst damage'], synergies: [], restrictions: ['Once per fight'], evolutionBranches: []
    },
    despairAura: {
      id: 'despairAura', name: 'Despair Aura', rarity: 'extra', category: 'utility', element: null,
      description: 'An aura of dread taken from a soul eater. Enemies hit 12% softer.',
      source: { type: 'absorb', enemy: 'soulEater' },
      active: null, passive: { enemyAtkReduce: 0.12 }, slottable: false, scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 25000, growth: 1.6, maxLevel: 5 },
      counters: [], synergies: [], restrictions: ['Caps at 30%'], evolutionBranches: []
    },
    magicResistance: {
      id: 'magicResistance', name: 'Magic Resistance', rarity: 'resistance', category: 'defensive', element: null,
      description: 'Bone that shrugs off spells, absorbed from a skeletal dragon.',
      source: { type: 'absorb', enemy: 'skeletalDragon' },
      active: null, passive: { resist: { fire: 0.15, arcane: 0.15, holy: 0.15, lightning: 0.15 } }, slottable: false, scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 25000, growth: 1.6, maxLevel: 5 },
      counters: ['Spellcasters'], synergies: [], restrictions: [], evolutionBranches: []
    },
    death: {
      id: 'death', name: 'Death', rarity: 'magic', category: 'magical', element: 'arcane', tier: 9,
      description: 'A 9th-tier instant-death spell. Ordinary foes below 40% HP may simply die (60%); bosses lose 10% of their max HP.',
      source: { type: 'absorb', enemy: 'thanatos' },
      active: { kind: 'status', cost: 40, cooldown: 30, mult: 0, element: 'arcane', statuses: [], tags: ['death'] },
      passive: null, slottable: true, scaling: { perLevel: 0.06, perMastery: 0.03 }, upgrade: { base: 60000, growth: 1.7, maxLevel: 10 },
      counters: ['Huge-HP enemies'], synergies: [], restrictions: ['Undead and death-resistant foes are immune to the kill (they still take the boss damage)'], evolutionBranches: []
    },
    graspHeart: {
      id: 'graspHeart', name: 'Grasp Heart', rarity: 'magic', category: 'magical', element: 'arcane', tier: 9, raidOnly: 'greatTomb',
      description: 'Raid-exclusive. Crush the target\'s heart. Ordinary foes below 50% HP die (80%); bosses lose 15% max HP and are stunned. The Great Tomb still whispers the name of the one who cast it first: AINZ OOAL GOWN.',
      source: { type: 'raid', raid: 'greatTomb' },
      active: { kind: 'status', cost: 35, cooldown: 25, mult: 0, element: 'arcane', statuses: [], tags: ['death', 'grasp'] },
      passive: null, slottable: true, scaling: { perLevel: 0.06, perMastery: 0.03 }, upgrade: { base: 90000, growth: 1.7, maxLevel: 10 },
      counters: ['Bosses'], synergies: [], restrictions: ['Raid-exclusive'], evolutionBranches: []
    },
    stormSaturation: {
      id: 'stormSaturation', name: 'Storm Saturation', rarity: 'intrinsic', category: 'resource', element: null,
      description: 'Absorbed storm-touched slimes left you brimming with magicules. More mana, faster regeneration.',
      source: { type: 'absorb', enemy: 'stormSlime' },
      active: null, passive: { manaPct: 0.2, essencePct: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 5000, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: ['blackLightning'], restrictions: ['Found only in a secret zone'], evolutionBranches: []
    },

    /* ---------------- Re:Zero ---------------- */
    shamak: {
      id: 'shamak', name: 'Shamak', rarity: 'magic', category: 'utility', element: null, tier: 2,
      description: 'Yin magic that swallows the target in darkness. For 5 seconds, half of its attacks miss.',
      source: { type: 'copy', enemy: 'cultFinger' },
      active: { kind: 'status', cost: 15, cooldown: 14, mult: 0, element: null, statuses: [{ id: 'blind', dur: 5 }], tags: ['control'] },
      passive: null, slottable: true, scaling: { perLevel: 0.08, perMastery: 0.04 }, upgrade: { base: 120000, growth: 1.6, maxLevel: 10 },
      counters: ['Hard-hitting attackers', 'Charged attacks (they can miss too)'], synergies: [], restrictions: ['Tier 2 magic'], evolutionBranches: []
    },
    unseenHand: {
      id: 'unseenHand', name: 'Unseen Hand', rarity: 'unique', category: 'offensive', element: 'physical',
      description: 'The Archbishop of Sloth\'s invisible hands, replicated by analysis. Cannot be evaded, crushes through half of the defence and grabs (interrupts) charging enemies.',
      source: { type: 'copy', enemy: 'archbishopSloth' },
      active: { kind: 'damage', cost: 25, cooldown: 9, mult: 3.0, element: 'physical', pierce: 0.5, statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 250000, growth: 1.7, maxLevel: 10 },
      counters: ['Evasive and armoured enemies', 'Magic immunity (it is not magic)'], synergies: [], restrictions: [], evolutionBranches: []
    },
    feralInstinct: {
      id: 'feralInstinct', name: 'Feral Instinct', rarity: 'extra', category: 'mobility', element: null,
      description: 'A wolgarm\'s reflexes. You dodge some attacks outright and move faster.',
      source: { type: 'absorb', enemy: 'mabeastWolgarm' },
      active: null, passive: { playerEvasion: 0.08, speedPct: 0.05 }, slottable: false, scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 100000, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['Unseen attacks cannot be dodged', 'Evasion caps at 40%'], evolutionBranches: []
    },
    erasingFog: {
      id: 'erasingFog', name: 'Erasing Fog', rarity: 'intrinsic', category: 'temporal', element: null, raidOnly: 'whiteWhale',
      description: 'Raid-exclusive. The White Whale\'s fog, turned on your enemy: it forgets what it was doing — charges cancelled, frenzy and buffs erased, stunned for 2 seconds.',
      source: { type: 'raid', raid: 'whiteWhale' },
      active: { kind: 'status', cost: 30, cooldown: 45, mult: 0, element: null, statuses: [{ id: 'stun', dur: 2 }], tags: ['interrupt', 'erase'] },
      passive: null, slottable: true, scaling: { perLevel: 0.05, perMastery: 0.03 }, upgrade: { base: 400000, growth: 1.7, maxLevel: 10 },
      counters: ['Everything that builds up: charges, enrage, devouring, gorging'], synergies: [], restrictions: ['Raid-exclusive', 'Long cooldown'], evolutionBranches: []
    },
    /* ---- Tensura overhaul: Shizu's legacy, the Harvest Festival, and fused skills ---- */
    degenerate: {
      id: 'degenerate', name: 'Degenerate', rarity: 'unique', category: 'utility', element: null,
      description: 'Shizu\'s Unique Skill, left behind when Ifrit falls: Synthesis and Separation. Lets you fuse fully evolved skills into new ones. Great Sage will one day merge with it to become Raphael.',
      source: { type: 'boss', enemy: 'flameSpirit' },
      active: null, passive: { analysisPct: 0.1, resist: { fire: 0.1 } }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 3000, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: ['greatSage'], restrictions: ['Consumed when Great Sage evolves into Raphael (Raphael keeps Synthesis)'], evolutionBranches: []
    },
    megiddo: {
      id: 'megiddo', name: 'Megiddo', rarity: 'magic', category: 'magical', element: 'holy', tier: 9, raidOnly: 'falmuth',
      description: 'Raid-exclusive. The magic you invented over Falmuth: water lenses gather sunlight into countless lances of light. Enormous, piercing damage.',
      source: { type: 'raid', raid: 'falmuth' },
      active: { kind: 'damage', cost: 60, cooldown: 30, mult: 9, element: 'holy', pierce: 0.6, statuses: [], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 150000, growth: 1.7, maxLevel: 10 },
      counters: ['Armoured bosses (60% armour pierce)', 'Undead (holy)'], synergies: ['waterBlade'], restrictions: ['Raid-exclusive', 'Tier 9: only blocked by tier-9+ immunity'], evolutionBranches: []
    },
    infiniteRegen: {
      id: 'infiniteRegen', name: 'Infinite Regeneration', rarity: 'extra', category: 'defensive', element: null,
      description: 'Ultraspeed Regeneration and Undying fused: as long as a single cell remains, you come back.',
      source: { type: 'fusion' },
      active: null, passive: { regenPct: 0.012, hpPct: 0.15 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 },
      counters: ['Attrition fights', 'Damage-over-time'], synergies: [], restrictions: [], evolutionBranches: []
    },
    universalDetection: {
      id: 'universalDetection', name: 'Universal Detection', rarity: 'extra', category: 'information', element: null,
      description: 'Magic Sense and Feral Instinct fused: you perceive everything around you, including attacks no one else can see.',
      source: { type: 'fusion' },
      active: null, passive: { accuracy: 0.1, crit: 0.05, analysisPct: 0.25, spiritSight: 1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 },
      counters: ['Unseen attacks (reveals every telegraph)', 'Evasive enemies'], synergies: [], restrictions: [], evolutionBranches: []
    },
    naturalNull: {
      id: 'naturalNull', name: 'Natural Effect Nullification', rarity: 'resistance', category: 'defensive', element: null,
      description: 'Thermal Fluctuation Nullification and the storm in your cells fused: heat, cold, lightning and water barely touch you.',
      source: { type: 'fusion' },
      active: null, passive: { resist: { fire: 0.15, lightning: 0.3, water: 0.25 } }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 5 },
      counters: ['Elemental auras and breath attacks'], synergies: [], restrictions: ['Resistances cap at 80%'], evolutionBranches: []
    },
    spiritualResist: {
      id: 'spiritualResist', name: 'Spiritual Attack Resistance', rarity: 'resistance', category: 'defensive', element: null,
      description: 'Curse Nullification and Magic Nullification fused: attacks on the soul slide off — curses, fear and holy or arcane power.',
      source: { type: 'fusion' },
      active: null, passive: { resist: { holy: 0.2, arcane: 0.2 }, curseTime: 0.5, statusTakenPct: 0.15, mindProtection: 1 }, slottable: false,
      scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 5 },
      counters: ['Fear auras', 'Curses', 'Holy and arcane magic'], synergies: [], restrictions: ['Resistances cap at 80%'], evolutionBranches: []
    },
    towerOfGray: {
      id: 'towerOfGray', name: 'Tower of Gray', rarity: 'stand', category: 'stand', element: 'physical', stand: true,
      description: 'A tiny, absurdly fast beetle Stand. Its tongue spear strikes before anyone can react.',
      source: { type: 'copy', enemy: 'grayFly' },
      active: { kind: 'damage', cost: 8, cooldown: 4, mult: 1.8, element: 'physical', statuses: [], tags: [] }, passive: { speedPct: 0.08, accuracy: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 150000, growth: 1.6, maxLevel: 10 },
      counters: ['Evasive enemies'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    yellowTemperance: {
      id: 'yellowTemperance', name: 'Yellow Temperance', rarity: 'stand', category: 'stand', element: 'physical', stand: true,
      description: 'A flesh-eating jelly Stand worn like armour. Blows sink into it, and whatever it touches it slowly devours.',
      source: { type: 'copy', enemy: 'rubberSoul' },
      active: { kind: 'status', cost: 10, cooldown: 10, mult: 0.8, element: 'physical', statuses: [{ id: 'poison', dur: 6, power: 0.4 }], tags: [] }, passive: { defPct: 0.3, enemyAtkReduce: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 150000, growth: 1.6, maxLevel: 10 },
      counters: ['Physical attackers'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    emperor: {
      id: 'emperor', name: 'Emperor', rarity: 'stand', category: 'stand', element: 'physical', stand: true,
      description: 'A revolver Stand. Its bullets are part of the Stand, so they curve after their target.',
      source: { type: 'copy', enemy: 'holHorse' },
      active: { kind: 'damage', cost: 10, cooldown: 6, mult: 1.1, hits: 3, element: 'physical', statuses: [], tags: [] }, passive: { crit: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 180000, growth: 1.6, maxLevel: 10 },
      counters: ['Evasive enemies (Stand bullets always hit)'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    hangedMan: {
      id: 'hangedMan', name: 'Hanged Man', rarity: 'stand', category: 'stand', element: 'physical', stand: true,
      description: 'A Stand that lives in reflections and strikes from inside them, through armour.',
      source: { type: 'copy', enemy: 'jGeil' },
      active: { kind: 'damage', cost: 14, cooldown: 9, mult: 2.8, pierce: 0.4, element: 'physical', statuses: [], tags: [] }, passive: { playerEvasion: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 180000, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    geb: {
      id: 'geb', name: 'Geb', rarity: 'stand', category: 'stand', element: 'water', stand: true,
      description: 'A water Stand that hunts by sound from four kilometres away.',
      source: { type: 'copy', enemy: 'ndoul' },
      active: { kind: 'damage', cost: 14, cooldown: 8, mult: 3, element: 'water', statuses: [], tags: [] }, passive: { accuracy: 0.15 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 },
      counters: ['Fire creatures', 'Vampires (water still cuts)'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    bastet: {
      id: 'bastet', name: 'Bastet', rarity: 'stand', category: 'stand', element: 'physical', stand: true,
      description: 'A magnetising socket Stand. Whatever it touches is pulled, pinned and dented.',
      source: { type: 'copy', enemy: 'mariah' },
      active: { kind: 'status', cost: 12, cooldown: 12, mult: 0.6, element: 'physical', statuses: [{ id: 'slow', dur: 6 }, { id: 'armorBreak', dur: 6 }], tags: [] }, passive: { chargeReduce: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 250000, growth: 1.6, maxLevel: 10 },
      counters: ['Fast and armoured enemies'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    sethan: {
      id: 'sethan', name: 'Sethan', rarity: 'stand', category: 'stand', element: 'arcane', stand: true,
      description: 'A shadow Stand: whoever its shadow touches regresses into a child — weaker, and forgetting their frenzy.',
      source: { type: 'copy', enemy: 'alessi' },
      active: { kind: 'status', cost: 14, cooldown: 14, mult: 0.5, element: 'arcane', statuses: [{ id: 'weaken', dur: 8 }], tags: [] }, passive: { enemyAtkReduce: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 250000, growth: 1.6, maxLevel: 10 },
      counters: ['Enraging bosses', 'Hard hitters'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    osiris: {
      id: 'osiris', name: 'Osiris', rarity: 'stand', category: 'stand', element: 'arcane', stand: true,
      description: 'D\'Arby\'s soul-gambling Stand. Fortune favours the bold, and it collects.',
      source: { type: 'copy', enemy: 'darby' },
      active: { kind: 'damage', cost: 16, cooldown: 10, mult: 2.6, element: 'arcane', statuses: [], tags: [] }, passive: { luck: 5, stealPct: 0.1, essencePct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 },
      counters: ['Everything, with enough luck'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    theWorld: {
      id: 'theWorld', name: 'The World', rarity: 'stand', category: 'stand', element: null, stand: true, raidOnly: 'dioMansion',
      description: 'Raid-exclusive. DIO\'s Stand: overwhelming power, and the ability to stop time. While time is stopped the enemy cannot act and takes 50% more damage; a charging enemy is interrupted. With The World equipped, DIO\'s own time stop cannot freeze you.',
      source: { type: 'raid', raid: 'dioMansion' },
      active: { kind: 'status', cost: 40, cooldown: 30, mult: 0, element: null, statuses: [{ id: 'timeStop', dur: 2.5 }], tags: ['interrupt', 'timeStop'] }, passive: { atkPct: 0.2, speedPct: 0.1, hpPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 500000, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (interrupts)', 'Bosses (free damage window)', 'DIO\'s time stop'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    /* ---- Content batch: secret zones and second raids ---- */
    lightOfSaber: {
      id: 'lightOfSaber', name: 'Light of Saber', rarity: 'magic', category: 'magical', element: 'arcane', tier: 6,
      description: 'Advanced Crimson Demon magic: a blade of light that cuts through almost anything. Pierces 40% of armour.',
      source: { type: 'copy', enemy: 'crimsonDemon' },
      active: { kind: 'damage', cost: 26, cooldown: 9, mult: 3.6, pierce: 0.4, element: 'arcane', statuses: [], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 40000, growth: 1.65, maxLevel: 10 },
      counters: ['Armoured enemies'], synergies: ['explosion'], restrictions: ['Tier 6 magic'], evolutionBranches: []
    },
    negativeBurst: {
      id: 'negativeBurst', name: 'Negative Burst', rarity: 'magic', category: 'magical', element: 'arcane', tier: 5,
      description: 'A wave of negative energy from the Orb of Death\'s cult. Damages and leaves the target Weakened for 5 seconds.',
      source: { type: 'copy', enemy: 'zuranonAcolyte' },
      active: { kind: 'damage', cost: 24, cooldown: 12, mult: 2.4, element: 'arcane', statuses: [{ id: 'weaken', dur: 5 }], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.08, perMastery: 0.04 }, upgrade: { base: 250000, growth: 1.6, maxLevel: 10 },
      counters: ['Enraging bosses (Weaken stops enrage)', 'Hard hitters'], synergies: [], restrictions: ['Tier 5 magic'], evolutionBranches: []
    },
    earthSpirit: {
      id: 'earthSpirit', name: 'Divine Protection of the Earth Spirit', rarity: 'protection', category: 'passive', element: null,
      description: 'Garfiel\'s blessing, replicated: while you stand on the ground it mends your wounds and hardens your body.',
      source: { type: 'copy', enemy: 'garfiel' },
      active: null, passive: { regenPct: 0.003, defPct: 0.15, hpPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.03 }, upgrade: { base: 2e6, growth: 1.7, maxLevel: 10 },
      counters: ['Long fights'], synergies: [], restrictions: [], evolutionBranches: []
    },
    death13: {
      id: 'death13', name: 'Death 13', rarity: 'stand', category: 'stand', element: 'arcane', stand: true,
      description: 'A grinning reaper Stand that strikes in dreams: the target falls asleep for 1.5 seconds (interrupting any charge) and takes the scythe.',
      source: { type: 'copy', enemy: 'mannish' },
      active: { kind: 'damage', cost: 18, cooldown: 12, mult: 2.4, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt'] }, passive: { crit: 0.06 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (interrupts)'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], evolutionBranches: []
    },
    deadlyPoison: {
      id: 'deadlyPoison', name: 'Deadly Poison', rarity: 'intrinsic', category: 'magical', element: 'poison', raidOnly: 'hansRaid',
      description: 'Raid-exclusive. Hans\'s body, turned into your weapon: a corrosive splash that poisons for 8 seconds, hard.',
      source: { type: 'raid', raid: 'hansRaid' },
      active: { kind: 'damage', cost: 20, cooldown: 10, mult: 1.8, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.8 }], tags: [] },
      passive: null, slottable: true, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 60000, growth: 1.65, maxLevel: 10 },
      counters: ['Regenerating and armoured enemies (poison ignores defence)'], synergies: [], restrictions: ['Raid-exclusive', 'Undead and constructs are immune to poison'], evolutionBranches: []
    },
    hellfire: {
      id: 'hellfire', name: 'Hellfire', rarity: 'extra', category: 'magical', element: 'fire', raidOnly: 'jaldabaoth',
      description: 'Raid-exclusive. Jaldabaoth\'s black flame: a small spark that swells into a pillar of fire and keeps burning for 6 seconds.',
      source: { type: 'raid', raid: 'jaldabaoth' },
      active: { kind: 'damage', cost: 38, cooldown: 18, mult: 5, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.6 }], tags: ['burst'] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 400000, growth: 1.7, maxLevel: 10 },
      counters: ['Bosses', 'Ice and beasts'], synergies: ['blackFlame'], restrictions: ['Raid-exclusive'], evolutionBranches: []
    },
    swarmInstinct: {
      id: 'swarmInstinct', name: 'Swarm Instinct', rarity: 'intrinsic', category: 'passive', element: null, raidOnly: 'greatRabbit',
      description: 'Raid-exclusive. The Great Rabbit\'s hunger, absorbed: you move faster and every hit feeds you.',
      source: { type: 'raid', raid: 'greatRabbit' },
      active: null, passive: { speedPct: 0.12, lifesteal: 0.03 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 6e6, growth: 1.7, maxLevel: 10 },
      counters: ['Long fights'], synergies: [], restrictions: ['Raid-exclusive'], evolutionBranches: []
    },
    sunlightOverdrive: {
      id: 'sunlightOverdrive', name: 'Sunlight Yellow Overdrive', rarity: 'extra', category: 'offensive', element: 'holy', raidOnly: 'pillarMen',
      description: 'Raid-exclusive. Hamon breathing taught by Lisa Lisa: a flurry of punches carrying the energy of the sun. Devastating against vampires and Pillar Men.',
      source: { type: 'raid', raid: 'pillarMen' },
      active: { kind: 'damage', cost: 30, cooldown: 11, mult: 1.5, hits: 3, element: 'holy', statuses: [{ id: 'stun', dur: 0.6 }], tags: ['interrupt'] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 2e6, growth: 1.7, maxLevel: 10 },
      counters: ['Vampires, undead and Pillar Men (holy)', 'Charged attacks'], synergies: [], restrictions: ['Raid-exclusive'], evolutionBranches: []
    },
    /* ---- Holy Grail War Tournament Servants (tournament-exclusive) ---- */
    artoria: {
      id: 'artoria', name: 'Artoria Pendragon', rarity: 'servant', category: 'servant', element: 'holy', servant: 'saber', np: 'Excalibur: Sword of Promised Victory', tournamentOnly: true,
      description: 'Tournament prize. Saber. The King of Knights. A torrent of golden light — and while she is summoned, the sheath\'s blessing mends your wounds.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 12, pierce: 0.3, element: 'holy', statuses: [], selfStatuses: [], tags: [] },
      passive: { regenPct: 0.004, atkPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 4e7, growth: 1.6, maxLevel: 10 },
      counters: ['Everything — especially undead and demons (holy)', 'Lancers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    mordred: {
      id: 'mordred', name: 'Mordred', rarity: 'servant', category: 'servant', element: 'lightning', servant: 'saber', np: 'Clarent Blood Arthur: Rebellion Against My Beautiful Father', tournamentOnly: true,
      description: 'Tournament prize. Saber. The Knight of Treachery. Red lightning poured down a stolen sword.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 11, element: 'lightning', statuses: [{ id: 'stun', dur: 1 }], selfStatuses: [], tags: ['interrupt'] },
      passive: { critMult: 0.3, atkPct: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 4e7, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (interrupts)', 'Lancers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    atalanta: {
      id: 'atalanta', name: 'Atalanta', rarity: 'servant', category: 'servant', element: 'physical', servant: 'archer', np: 'Phoebus Catastrophe: Complaint Message on the Arrow', tournamentOnly: true,
      description: 'Tournament prize. Archer. The chaste huntress prays to Apollo and Artemis — and the sky rains arrows.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 0.95, hits: 12, element: 'physical', statuses: [], selfStatuses: [], tags: [] },
      passive: { speedPct: 0.1, accuracy: 0.06 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 4e7, growth: 1.6, maxLevel: 10 },
      counters: ['Evasive enemies (many hits)', 'Sabers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    scathach: {
      id: 'scathach', name: 'Scáthach', rarity: 'servant', category: 'servant', element: 'physical', servant: 'lancer', np: 'Gáe Bolg Alternative: Piercing Spear of Death', tournamentOnly: true,
      description: 'Tournament prize. Lancer. The Queen of the Land of Shadows, teacher of Cú Chulainn. Two spears — and ordinary enemies below 40% HP may simply die.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 4, hits: 2, pierce: 0.6, element: 'physical', statuses: [], selfStatuses: [], tags: ['death'] },
      passive: { crit: 0.06, accuracy: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies', 'Archers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    karna: {
      id: 'karna', name: 'Karna', rarity: 'servant', category: 'servant', element: 'fire', servant: 'lancer', np: 'Vasavi Shakti: O Sun, Abide to Death', tournamentOnly: true,
      description: 'Tournament prize. Lancer. The son of the sun god gives up his golden armour for one spear of light. While summoned, Kavacha and Kundala protect you.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 16, pierce: 0.5, element: 'fire', statuses: [], selfStatuses: [], tags: [] },
      passive: { defPct: 0.2, hpPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 6e7, growth: 1.6, maxLevel: 10 },
      counters: ['Bosses (one enormous hit)', 'Archers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    iskandar: {
      id: 'iskandar', name: 'Iskandar', rarity: 'servant', category: 'servant', element: 'physical', servant: 'rider', np: 'Ionioi Hetairoi: Army of the King', tournamentOnly: true,
      description: 'Tournament prize. Rider. The King of Conquerors calls his whole army into a desert of his heart: ten blows from his companions.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 0.8, hits: 10, element: 'physical', statuses: [], selfStatuses: [], tags: [] },
      passive: { atkPct: 0.08, dmgPct: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Casters (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    gilles: {
      id: 'gilles', name: 'Gilles de Rais', rarity: 'servant', category: 'servant', element: 'poison', servant: 'caster', np: 'Prelati\'s Spellbook: Textbook of the Abyss', tournamentOnly: true,
      description: 'Tournament prize. Caster. Horrors pour from a book bound in human skin: heavy poison and weakness that keep eating.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 2, element: 'poison', statuses: [{ id: 'poison', dur: 10, power: 1.0 }, { id: 'weaken', dur: 8 }], selfStatuses: [], tags: [] },
      passive: { manaPct: 0.15, abilityDmgPct: 0.06 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Regenerating and enraging enemies', 'Assassins (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    semiramis: {
      id: 'semiramis', name: 'Semiramis', rarity: 'servant', category: 'servant', element: 'poison', servant: 'assassin', np: 'Hanging Gardens of Babylon: The Empty Garden', tournamentOnly: true,
      description: 'Tournament prize. Assassin. The Empress of poison raises her floating fortress: poison below, and a ward around you.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 3, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.8 }], selfStatuses: [{ id: 'evade', dur: 6 }], tags: [] },
      passive: { enemyAtkReduce: 0.06, manaRegenPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (the ward blocks one)', 'Riders (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    lancelotServant: {
      id: 'lancelotServant', name: 'Lancelot', rarity: 'servant', category: 'servant', element: 'physical', servant: 'berserker', np: 'Knight of Owner: For Someone\'s Glory', tournamentOnly: true,
      description: 'Tournament prize. Berserker. The fallen Knight of the Lake. Whatever he grabs becomes his weapon — including the enemy\'s strength: buffs, frenzy and regeneration are stripped.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 5, element: 'physical', statuses: [], selfStatuses: [], tags: ['erase'] },
      passive: { atkPct: 0.12, speedPct: 0.06 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Enraging and regenerating bosses'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    luBu: {
      id: 'luBu', name: 'Lu Bu Fengxian', rarity: 'servant', category: 'servant', element: 'physical', servant: 'berserker', np: 'God Force: Five Soldiers of the Tyrant', tournamentOnly: true,
      description: 'Tournament prize. Berserker. The strongest warrior of the Three Kingdoms and his transforming halberd.',
      source: { type: 'tournament' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 8, pierce: 0.3, element: 'physical', statuses: [], selfStatuses: [], tags: [] },
      passive: { hpPct: 0.1, critMult: 0.2 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: ['Everything — at a price (Berserker)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    jeanne: {
      id: 'jeanne', name: 'Jeanne d\'Arc', rarity: 'servant', category: 'servant', element: 'holy', servant: 'ruler', np: 'Luminosité Eternelle: God Is Here With Me', tournamentOnly: true,
      description: 'Champion\'s prize. Ruler — outside the class triangle. Her flag becomes a holy barrier: you heal and the next attacks are warded off.',
      source: { type: 'tournament' },
      active: { kind: 'defend', cost: 0, cooldown: 1, mult: 0, heal: 0.3, element: 'holy', statuses: [], selfStatuses: [{ id: 'evade', dur: 8 }], tags: [] },
      passive: { statusTakenPct: 0.1, hpPct: 0.12 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 8e7, growth: 1.6, maxLevel: 10 },
      counters: ['Every class (Ruler: neutral damage, less damage taken)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Holy Grail War Tournament'], evolutionBranches: []
    },
    /* ---- Fate: Servants (Servant slot) ---- */
    hassan: {
      id: 'hassan', name: 'Hassan of the Cursed Arm', rarity: 'servant', category: 'servant', element: 'arcane', servant: 'assassin', np: 'Zabaniya: Delusional Heartbeat',
      description: 'Assassin. A shadow with a demon\'s arm: he crushes a replica of the target\'s heart. Noble Phantasm ignores all armour.',
      source: { type: 'copy', enemy: 'hassan' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 5, pierce: 1, element: 'arcane', statuses: [], tags: [] },
      passive: { playerEvasion: 0.04 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 1.5e6, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    cuChulainn: {
      id: 'cuChulainn', name: 'Cú Chulainn', rarity: 'servant', category: 'servant', element: 'physical', servant: 'lancer', np: 'Gae Bolg: Barbed Spear that Pierces with Death',
      description: 'Lancer. The Hound of Culann. His spear reverses cause and effect: it has already pierced the heart before it is thrust.',
      source: { type: 'copy', enemy: 'lancerCu' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 6.5, pierce: 0.6, element: 'physical', statuses: [], tags: [] },
      passive: { hpPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 2e6, growth: 1.6, maxLevel: 10 },
      counters: ['Bosses', 'Archers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    medusa: {
      id: 'medusa', name: 'Medusa', rarity: 'servant', category: 'servant', element: 'physical', servant: 'rider', np: 'Bellerophon: Bridle of Chivalry',
      description: 'Rider. The Gorgon rides Pegasus as a falling star. Her Noble Phantasm is a single devastating charge.',
      source: { type: 'copy', enemy: 'riderMedusa' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 7.5, element: 'physical', statuses: [], tags: [] },
      passive: { speedPct: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 2.5e6, growth: 1.6, maxLevel: 10 },
      counters: ['Casters (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    medea: {
      id: 'medea', name: 'Medea', rarity: 'servant', category: 'servant', element: 'arcane', servant: 'caster', np: 'Rule Breaker: All Spells Must Be Broken',
      description: 'Caster. The Witch of Betrayal. Her crooked dagger severs contracts and dispels: the target forgets its charge, frenzy and regeneration.',
      source: { type: 'copy', enemy: 'casterMedea' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 3, element: 'arcane', statuses: [], tags: ['erase'] },
      passive: { manaPct: 0.2 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 3e6, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks', 'Enraging and regenerating enemies', 'Assassins (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    kojiro: {
      id: 'kojiro', name: 'Sasaki Kojirō', rarity: 'servant', category: 'servant', element: 'physical', servant: 'assassin', np: 'Tsubame Gaeshi: Swallow Reversal',
      description: 'Assassin. A swordsman who cut three arcs at the same instant. Three slashes that also interrupt.',
      source: { type: 'copy', enemy: 'kojiro' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 2.4, hits: 3, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: { accuracy: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 3e6, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks', 'Riders (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    heracles: {
      id: 'heracles', name: 'Heracles', rarity: 'servant', category: 'servant', element: 'physical', servant: 'berserker', np: 'Nine Lives: Shooting the Hundred Heads',
      description: 'Berserker. The greatest hero of Greece, made mad. Nine blows faster than sound.',
      source: { type: 'copy', enemy: 'heracles' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 0.95, hits: 9, element: 'physical', statuses: [], tags: [] },
      passive: { hpPct: 0.2, def: 4 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 6e6, growth: 1.6, maxLevel: 10 },
      counters: ['Everything — at a price (Berserker takes more from Servants)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    emiya: {
      id: 'emiya', name: 'EMIYA', rarity: 'servant', category: 'servant', element: 'physical', servant: 'archer', np: 'Unlimited Blade Works',
      description: 'Archer. A hero from a future that should not exist. His reality marble holds every blade he has ever seen: five strikes that shatter armour.',
      source: { type: 'copy', enemy: 'archerEmiya' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 1.6, hits: 5, element: 'physical', statuses: [{ id: 'armorBreak', dur: 6 }], tags: [] },
      passive: { crit: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 5e6, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies', 'Sabers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    gilgamesh: {
      id: 'gilgamesh', name: 'Gilgamesh', rarity: 'servant', raidOnly: 'fourthGrailWar', category: 'servant', element: 'arcane', servant: 'archer', np: 'Enuma Elish: The Star of Creation That Split Heaven and Earth',
      description: 'Raid-exclusive. Archer. The King of Heroes, owner of every treasure. Ea tears reality apart.',
      source: { type: 'raid', raid: 'fourthGrailWar' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 15, pierce: 0.5, element: 'arcane', statuses: [], tags: [] },
      passive: { essencePct: 0.3, dmgPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Everything'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    saberAlter: {
      id: 'saberAlter', name: 'Artoria Pendragon (Alter)', rarity: 'servant', raidOnly: 'grailCorruption', category: 'servant', element: 'physical', servant: 'saber', np: 'Excalibur Morgan: Sword of Promised Victory',
      description: 'Raid-exclusive. Saber. The King of Knights, blackened by the Grail\'s mud. A torrent of dark light.',
      source: { type: 'raid', raid: 'grailCorruption' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 13, pierce: 0.3, element: 'physical', statuses: [], tags: [] },
      passive: { atkPct: 0.15 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 3e7, growth: 1.6, maxLevel: 10 },
      counters: ['Everything', 'Lancers (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'], evolutionBranches: []
    },
    magicCircuits: {
      id: 'magicCircuits', name: 'Magic Circuits', rarity: 'intrinsic', category: 'passive', element: null,
      description: 'Absorbed from a dragon-tooth familiar: the nerve-like channels a magus uses to turn life force into mana.',
      source: { type: 'absorb', enemy: 'dragonToothWarrior' },
      active: null, passive: { manaPct: 0.2, npGainPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 8e5, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    adamantBody: {
      id: 'adamantBody', name: 'Adamantine Body', rarity: 'extra', category: 'defensive', element: null,
      description: 'Multilayer Barrier and the Earth Spirit\'s blessing fused: a body as hard as the ground it stands on, and as quick to mend.',
      source: { type: 'fusion' },
      active: null, passive: { def: 5, defPct: 0.35, hpPct: 0.15, regenPct: 0.004 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 3e6, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters'], synergies: [], restrictions: [], evolutionBranches: []
    },
    beastKing: {
      id: 'beastKing', name: 'Beast King\'s Instinct', rarity: 'extra', category: 'passive', element: null,
      description: 'Feral Instinct and the Great Rabbit\'s hunger fused: you move before the enemy does, and every bite feeds you.',
      source: { type: 'fusion' },
      active: null, passive: { playerEvasion: 0.1, speedPct: 0.18, lifesteal: 0.04 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 8e6, growth: 1.6, maxLevel: 10 },
      counters: ['Fast enemies'], synergies: [], restrictions: [], evolutionBranches: []
    },
    nightLord: {
      id: 'nightLord', name: 'Lord of the Night', rarity: 'extra', category: 'passive', element: null,
      description: 'Vampirism and Despair Aura fused: your presence drains the strength from your enemies — into you.',
      source: { type: 'fusion' },
      active: null, passive: { lifesteal: 0.08, enemyAtkReduce: 0.15 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 1e6, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters'], synergies: [], restrictions: [], evolutionBranches: []
    },
    fortuneEater: {
      id: 'fortuneEater', name: 'Fortune Eater', rarity: 'common', category: 'passive', element: null,
      description: 'Ore Synthesis and Fresh Harvest fused: everything you devour turns into more — Essence, experience and luck.',
      source: { type: 'fusion' },
      active: null, passive: { essencePct: 0.3, xpPct: 0.2, luck: 10 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 2e5, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    reactorCore: {
      id: 'reactorCore', name: 'Magicule Reactor', rarity: 'extra', category: 'passive', element: null,
      description: 'Magic Circuits and Storm Saturation fused: the storm runs through your circuits. Huge mana, stronger skills, a faster Noble Phantasm.',
      source: { type: 'fusion' },
      active: null, passive: { manaPct: 0.4, abilityDmgPct: 0.1, npGainPct: 0.2, essencePct: 0.05 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 5e6, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    /* ---- Later-realm fusions (v1.88.0): one or both ingredients from the realms after Fate ---- */
    perfectCell: {
      id: 'perfectCell', name: 'Perfect Cell', rarity: 'extra', category: 'passive', element: null,
      description: 'Namekian Regeneration and Monster Cell Body fused: a body that refuses to stay broken. It regenerates, and the closer you are to death the faster it does (×2.5 at the brink, more as the skill levels).',
      source: { type: 'fusion' },
      active: null, passive: { regenPct: 0.005, hpPct: 0.15, atkPct: 0.06, lowHpRegen: 1.5 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Long fights', 'Damage over time'], synergies: [], restrictions: [], evolutionBranches: []
    },
    bloodDevil: {
      id: 'bloodDevil', name: 'Blood Devil\'s Hunger', rarity: 'extra', category: 'passive', element: null,
      description: 'Leech Body and the Blood Queen\'s Thirst fused: every hit drinks, and every kill is a full meal. Big lifesteal, and each victory heals 5% of max HP.',
      source: { type: 'fusion' },
      active: null, passive: { lifesteal: 0.08, hpPct: 0.08, killHealPct: 0.05 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters'], synergies: [], restrictions: [], evolutionBranches: []
    },
    monarchToxin: {
      id: 'monarchToxin', name: 'Monarch\'s Toxin', rarity: 'extra', category: 'passive', element: null,
      description: 'Kasaka\'s Venom and Fear Eater fused: the venom carries dread. Your poison deals 40% more and lasts 40% longer, and your critical hits cut deeper.',
      source: { type: 'fusion' },
      active: null, passive: { poisonPct: 0.4, critMult: 0.2, fearResist: 0.2, resist: { poison: 0.15 } }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Bosses with lots of HP'], synergies: [], restrictions: [], evolutionBranches: []
    },
    muscleMagic: {
      id: 'muscleMagic', name: 'Muscle Magic', rarity: 'extra', category: 'passive', element: null,
      description: 'Golem-Grade Muscles and Elastic Body fused: who needs a wand? Your basic attacks hit much harder and count half of your ability-damage bonus, like a spell would.',
      source: { type: 'fusion' },
      active: null, passive: { basicMult: 0.3, defPct: 0.1, basicSpell: 0.5 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Everything (with fists)'], synergies: [], restrictions: ['The spell share of basic attacks caps at 100% of your ability-damage bonus'], evolutionBranches: []
    },
    treasureDevourer: {
      id: 'treasureDevourer', name: 'Treasure Devourer', rarity: 'extra', category: 'passive', element: null,
      description: 'Treasure Sense and Chalk Gulp fused: you can smell loot, and you eat what you cannot carry. More materials, more Essence, more luck, and absorbing tops up your mana.',
      source: { type: 'fusion' },
      active: null, passive: { materialPct: 0.3, luck: 15, essencePct: 0.1, absorbMana: 10 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    shadowDoppel: {
      id: 'shadowDoppel', name: 'Shadow Doppelgänger', rarity: 'extra', category: 'passive', element: null,
      description: 'Serpoian Cloning and Possession fused: your Duplicates are not copies any more, they are you. Stronger Duplicates that bring back more loot.',
      source: { type: 'fusion' },
      active: null, passive: { duplicatePower: 0.25, duplicateLoot: 0.25, atkPct: 0.06 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    cursedKing: {
      id: 'cursedKing', name: 'Cursed King\'s Aura', rarity: 'extra', category: 'passive', element: null,
      description: 'Cursed Spirit Manipulation and the Primal Fear of Darkness fused: enemies hit weaker, wind up their big attacks more slowly, and your shadows grow stronger.',
      source: { type: 'fusion' },
      active: null, passive: { enemyAtkReduce: 0.08, windupPct: 0.15, shadowPowerPct: 0.15, dmgPct: 0.05 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters', 'Telegraphed charge attacks'], synergies: [], restrictions: [], evolutionBranches: []
    },
    wrathShield: {
      id: 'wrathShield', name: 'Karmic Wrath Shield', rarity: 'extra', category: 'defensive', element: null,
      description: 'Karma Dog Shield and Defensive Shell fused: a shield that remembers every blow and returns it. A stronger shield counter, tougher hide, and curses take far longer to bite.',
      source: { type: 'fusion' },
      active: null, passive: { shieldCounter: 0.2, defPct: 0.12, hpPct: 0.08, curseTime: 0.5 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters', 'Curses'], synergies: [], restrictions: [], evolutionBranches: []
    },
    overclockedCore: {
      id: 'overclockedCore', name: 'Overclocked Core', rarity: 'extra', category: 'passive', element: null,
      description: 'Automaton Core and the Infinite Energy Core fused: a machine heart running past its limits. Much more mana regen, shorter cooldowns, faster attacks.',
      source: { type: 'fusion' },
      active: null, passive: { manaRegenPct: 0.4, cooldownPct: 0.08, speedPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: [], evolutionBranches: []
    },
    livingShell: {
      id: 'livingShell', name: 'Living Shell', rarity: 'extra', category: 'defensive', element: null,
      description: 'Mollusc Plating and Kusuke\'s Robot Plating fused: half armour, half animal, all shell. Large DEF and HP, and you shrug off the first harmful status of every fight.',
      source: { type: 'fusion' },
      active: null, passive: { defPct: 0.3, hpPct: 0.12, shrug: 1 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Hard hitters', 'Stuns and fear'], synergies: [], restrictions: [], evolutionBranches: []
    },
    chimeraLord: {
      id: 'chimeraLord', name: 'Chimera Lord', rarity: 'extra', category: 'passive', element: null,
      description: 'Chimera Graft and Splitjaw Hide fused: every beast you have eaten lives on in you. +1% ATK and +0.2% evasion for each kind of beast you have absorbed (up to +30% and +6%).',
      source: { type: 'fusion' },
      active: null, passive: { atkPct: 0.06, hpPct: 0.08 }, slottable: false, beastLord: { atk: 0.01, atkCap: 0.3, evasion: 0.002, evasionCap: 0.06 },
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['Counts each beast species once'], evolutionBranches: []
    },
    endlessGluttony: {
      id: 'endlessGluttony', name: 'Endless Gluttony', rarity: 'unique', category: 'passive', element: null,
      description: 'Void Hunger and Black Tide Hunger fused: two hungers that ate worlds, now one. Absorbing heals you, refills mana, and often counts twice.',
      source: { type: 'fusion' },
      active: null, passive: { absorbHealPct: 0.2, absorbMana: 25, devourChance: 0.25, lifesteal: 0.03, materialPct: 0.2 }, slottable: false,
      scaling: { perLevel: 0.08, perMastery: 0.03 }, upgrade: { base: 5e7, growth: 1.6, maxLevel: 10 },
      counters: [], synergies: [], restrictions: ['The chance to absorb twice caps at 75%'], evolutionBranches: []
    },
    /* ---- Dungeon secrets (deep floors, one time) ---- */
    spatialMotion: {
      id: 'spatialMotion', name: 'Spatial Motion', rarity: 'extra', category: 'mobility', element: null, dungeonOnly: 'labyrinth',
      description: 'Dungeon secret (Ramiris\' Labyrinth, floor 40). Teleport through space: dodge everything for 5 seconds, and your next basic attack lands from behind for 2.5×. Moving this way also makes you quicker.',
      source: { type: 'dungeon', dungeon: 'labyrinth' },
      active: { kind: 'defend', cost: 20, cooldown: 14, mult: 0, element: null, selfStatuses: [{ id: 'evade', dur: 5 }, { id: 'ambush', dur: 8 }], statuses: [], tags: ['dodge'] },
      passive: { speedPct: 0.08 }, slottable: true, scaling: { perLevel: 0.08, perMastery: 0.04 }, upgrade: { base: 2e5, growth: 1.6, maxLevel: 10 },
      counters: ['Telegraphed charge attacks', 'Instant-death charges'], synergies: [], restrictions: ['Dungeon secret'], evolutionBranches: []
    },
    realitySlash: {
      id: 'realitySlash', name: 'Reality Slash', rarity: 'magic', category: 'magical', element: 'arcane', tier: 10, dungeonOnly: 'katzeCatacombs',
      description: 'Dungeon secret (Katze Catacombs, floor 40). Tenth-tier magic that cuts space itself: armour means nothing.',
      source: { type: 'dungeon', dungeon: 'katzeCatacombs' },
      active: { kind: 'damage', cost: 60, cooldown: 22, mult: 7, pierce: 1, element: 'arcane', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 2e6, growth: 1.7, maxLevel: 10 },
      counters: ['Armoured bosses', 'Magic-immune enemies up to tier 9'], synergies: [], restrictions: ['Dungeon secret', 'Tier 10 magic'], evolutionBranches: []
    },
    swordSaint: {
      id: 'swordSaint', name: 'Divine Protection of the Sword Saint', rarity: 'protection', category: 'passive', element: null, dungeonOnly: 'watchtower',
      description: 'Dungeon secret (Pleiades Watchtower, floor 40). The blessing of the strongest swordsman alive: your blade finds every opening. Reid is drawn: +35% damage against bosses — the Dragon Sword only leaves its sheath for a worthy foe.',
      source: { type: 'dungeon', dungeon: 'watchtower' },
      active: null, passive: { crit: 0.08, critMult: 0.6, accuracy: 0.12, atkPct: 0.2 }, slottable: false, reid: 0.35,
      scaling: { perLevel: 0.1, perMastery: 0.03 }, upgrade: { base: 8e6, growth: 1.7, maxLevel: 10 },
      counters: ['Evasive enemies'], synergies: [], restrictions: ['Dungeon secret'], evolutionBranches: []
    },
    starPlatinum: {
      id: 'starPlatinum', name: 'Star Platinum', rarity: 'stand', category: 'stand', element: null, stand: true, dungeonOnly: 'cairoUnderground',
      description: 'Secret Stand (Cairo Underground, floor 50). Precise, fast and absurdly strong: ORA ORA ORA — seven blows in a heartbeat, the last one interrupting whatever the enemy was doing.',
      source: { type: 'dungeon', dungeon: 'cairoUnderground' },
      active: { kind: 'damage', cost: 30, cooldown: 12, mult: 0.9, hits: 7, element: 'physical', statuses: [{ id: 'stun', dur: 0.6 }], tags: ['interrupt'] },
      passive: { accuracy: 0.15, speedPct: 0.1, atkPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 2e7, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (interrupts)', 'Evasive enemies'], synergies: [], restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)', 'Dungeon secret'], evolutionBranches: []
    },
    fallenDown: {
      id: 'fallenDown', name: 'Fallen Down', rarity: 'magic', category: 'magical', element: 'holy', tier: 11, dungeonOnly: 'katzeCatacombs',
      description: 'Dungeon secret (Katze Catacombs, floor 100). Super-tier magic: a pillar of light that burns everything inside it to nothing. No magic immunity stops it, no armour matters — and it takes a long time to cast again.',
      source: { type: 'dungeon', dungeon: 'katzeCatacombs' },
      active: { kind: 'damage', cost: 80, cooldown: 90, mult: 16, pierce: 1, element: 'holy', statuses: [{ id: 'burn', dur: 6, power: 0.6 }], tags: ['burst'] },
      passive: null, slottable: true, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 5e8, growth: 1.7, maxLevel: 10 },
      counters: ['Everything that can be burned — tier 11 beats every magic immunity'], synergies: [], restrictions: ['Dungeon secret', 'Super-tier magic (tier 11)'], evolutionBranches: []
    },
    divineDragonBreath: {
      id: 'divineDragonBreath', name: 'Divine Dragon\'s Breath', rarity: 'extra', category: 'magical', element: 'fire', dungeonOnly: 'watchtower',
      description: 'Dungeon secret (Pleiades Watchtower, floor 100). Volcanica, the Divine Dragon at the top of the tower, lends you his breath: it burns away whatever the enemy was preparing, its frenzy and its regeneration.',
      source: { type: 'dungeon', dungeon: 'watchtower' },
      active: { kind: 'damage', cost: 45, cooldown: 28, mult: 5, hits: 2, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: ['interrupt', 'erase'] },
      passive: { resist: { fire: 0.25 }, hpPct: 0.1 }, slottable: true, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 3e8, growth: 1.7, maxLevel: 10 },
      counters: ['Charged attacks', 'Enraged and regenerating enemies'], synergies: [], restrictions: ['Dungeon secret'], evolutionBranches: []
    },
    merlin: {
      id: 'merlin', name: 'Merlin', rarity: 'servant', category: 'servant', element: 'arcane', servant: 'caster', dungeonOnly: 'grailCavern', np: 'Garden of Avalon',
      description: 'Secret Servant (Ryuudou Great Cavern, floor 100). Caster. The Mage of Flowers, the King-Maker — watching every story from his tower in Avalon. Garden of Avalon: flowers bloom, you heal, and your strikes grow sharper.',
      source: { type: 'dungeon', dungeon: 'grailCavern' },
      active: { kind: 'defend', cost: 0, cooldown: 1, mult: 0, heal: 0.35, element: 'arcane', statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: [] },
      passive: { regenPct: 0.004, npGainPct: 0.2, abilityDmgPct: 0.12, atkPct: 0.1 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 2e8, growth: 1.6, maxLevel: 10 },
      counters: ['Long fights (healing)', 'Assassins (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Dungeon secret'], evolutionBranches: []
    },
    astolfo: {
      id: 'astolfo', name: 'Astolfo', rarity: 'servant', category: 'servant', element: 'physical', servant: 'rider', dungeonOnly: 'grailCavern', np: 'Trap of Argalia: Down With a Touch!',
      description: 'Secret Servant (Ryuudou Great Cavern, floor 50). Rider. One of Charlemagne\'s Paladins — cheerful, reckless and very lucky. The golden lance knocks the enemy flat: three charges that stop any wind-up.',
      source: { type: 'dungeon', dungeon: 'grailCavern' },
      active: { kind: 'damage', cost: 0, cooldown: 1, mult: 2.8, hits: 3, element: 'physical', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt'] },
      passive: { luck: 15, playerEvasion: 0.05, speedPct: 0.06 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 3e7, growth: 1.6, maxLevel: 10 },
      counters: ['Charged attacks (interrupts)', 'Casters (class advantage)'], synergies: [], restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Dungeon secret'], evolutionBranches: []
    }
  };
})(window.MD);

/* data/mashle.js — the secret realm Mashle: Magic and Muscles (pure data). Lore: Hajime Komoto's manga.
   In a world where magic decides everything, Mash Burnedead was born with none. He trained instead. He now enters Easton
   Magic Academy to become a Divine Visionary — with his fists, a lot of push-ups and a love of cream puffs.
   Realm rule "Muscles" (secret realm): basic attacks ×3 (+200% basic damage), skills −50% damage; a basic hit has a 10%
   chance to snap a caster's wand (trait `wand` → Disarmed). Opens after Mahito when you carry a Cream Puff. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.musclesConfig = { basic: 2, ability: -0.5, wandSnap: 0.1, disarm: 10 };

  Object.assign(MD.data.items, {
    creamPuff: { id: 'creamPuff', name: 'Cream Puff', icon: '🧁', desc: 'Mash\'s favourite food. Somewhere a boy with no magic would do anything for one. Carry it. (A note on the box, in big letters: MUSCLES SOLVE EVERYTHING.)' },
    brokenWand: { id: 'brokenWand', name: 'Snapped Wand', icon: '🪄', desc: 'A wand, in two pieces. Mash did not mean to. Mostly.' },
    eastonCoin: { id: 'eastonCoin', name: 'Easton Coin', icon: '🪙', desc: 'Gold coins for great deeds. Collect enough and you become a Divine Visionary candidate.' },
    lupusMark: { id: 'lupusMark', name: 'Magia Lupus Mark', icon: '🐺', desc: 'The mark of Magia Lupus, the academy\'s secret club of the mark-obsessed.' },
    cellWarOrders: { id: 'cellWarOrders', name: 'Orders of the Cell War', icon: '📜', desc: 'Raid key: Innocent Zero\'s sons are coming to the academy. Consumed on entry.' },
    zeroSummons: { id: 'zeroSummons', name: 'Innocent Zero\'s Summons', icon: '⏳', desc: 'Raid key: the man who wants to live forever wants your heart. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    stoneMuscles: base({ id: 'stoneMuscles', name: 'Golem-Grade Muscles', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed an exam golem. Your muscles are now officially rock. Mash\'s were already.',
      source: { type: 'absorb', enemy: 'examGolem' }, active: null, passive: { defPct: 0.1, basicMult: 0.15 }, slottable: false,
      upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    gravityMagic: base({ id: 'gravityMagic', name: 'Gravity Magic', rarity: 'magic', category: 'control', element: 'arcane',
      description: 'Lance Crown\'s magic: everything gets heavier, especially the enemy. He does it for his sister.',
      source: { type: 'copy', enemy: 'lanceCrown' }, active: { kind: 'damage', cost: 24, cooldown: 10, mult: 3, element: 'arcane', statuses: [{ id: 'slow', dur: 6 }, { id: 'stun', dur: 1 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    explosionMagic: base({ id: 'explosionMagic', name: 'Dot\'s Explosion Magic', rarity: 'magic', category: 'magical', element: 'fire',
      description: 'Dot Barrett blows things up and then poses. Copied, minus the pose.',
      source: { type: 'copy', enemy: 'dotBarrett' }, active: { kind: 'damage', cost: 22, cooldown: 8, mult: 4.4, element: 'fire', statuses: [{ id: 'burn', dur: 4, power: 0.5 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    swordMagic: base({ id: 'swordMagic', name: 'Sword Magic', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Rayne Ames, Divine Visionary: a sky full of swords. Copied. Rayne would like it back.',
      source: { type: 'copy', enemy: 'rayneAmes' }, active: { kind: 'damage', cost: 28, cooldown: 9, mult: 1.1, hits: 8, element: 'physical', statuses: [{ id: 'armorBreak', dur: 4 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    headmasterApproval: base({ id: 'headmasterApproval', name: 'The Headmaster\'s Approval', rarity: 'unique', category: 'passive', element: null,
      description: 'Wahlberg Baigan, the strongest mage in the world, decided you are interesting. That counts for a lot.',
      source: { type: 'copy', enemy: 'wahlberg' }, active: null, passive: { dmgPct: 0.08, essencePct: 0.1, analysisPct: 0.1 }, slottable: false,
      upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    muscleSprint: base({ id: 'muscleSprint', name: 'Muscle Sprint', rarity: 'unique', category: 'defensive', element: null,
      description: 'Raid-exclusive. Running so fast that you walk on water, then on air, then through the enemy. Pure leg day.',
      source: { type: 'raid', raid: 'cellWar' }, active: { kind: 'defend', cost: 12, cooldown: 8, mult: 0, element: null, statuses: [{ id: 'stun', dur: 0.6 }], selfStatuses: [{ id: 'evade', dur: 3 }, { id: 'ambush', dur: 8 }], tags: ['dodge', 'interrupt'] },
      passive: { speedPct: 0.08, basicMult: 0.2 }, slottable: true, upgrade: { base: 4e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    justAPunch: base({ id: 'justAPunch', name: 'Just a Punch', rarity: 'ultimate', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. Innocent Zero stopped time and rewound it and made a sun. Mash punched it. It was just a punch.',
      source: { type: 'raid', raid: 'innocentZero' }, active: { kind: 'damage', cost: 30, cooldown: 25, mult: 18, pierce: 1, element: 'physical', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['burst', 'interrupt'] },
      passive: { basicMult: 0.4 }, slottable: true, upgrade: { base: 8e12, growth: 1.7, maxLevel: 10 }, counters: ['Everything, apparently'], restrictions: ['Raid-exclusive'] }),
    muscleFlight: base({ id: 'muscleFlight', name: 'Muscle Flight', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'eastonUnderground',
      description: 'Dungeon secret (Easton\'s Underground, floor 40). Everyone else rides a broom. You jump. Very, very high.',
      source: { type: 'dungeon', dungeon: 'eastonUnderground' }, active: null, passive: { playerEvasion: 0.06, speedPct: 0.1, basicMult: 0.25 }, slottable: false,
      upgrade: { base: 6e12, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Dungeon secret'] })
  });

  const W = { wand: true };
  Object.assign(MD.data.enemies, {
    examMage: { id: 'examMage', name: 'Entrance-Exam Mage', kind: 'sapient', icon: '🪄', desc: 'Applicants to Easton Magic Academy. They have two lines on their faces. You have muscles.',
      hp: 11.1, atk: 1.11, def: 9, interval: 1.2, element: 'arcane', xp: 60000, essence: 100000, affinity: {}, traits: Object.assign({ charge: { name: 'Attack Spell', every: 3, windup: 1.8, mult: 3.2 } }, W), analysisRate: 10,
      absorb: NEVER('An applicant.'), drops: [{ item: 'brokenWand', chance: 0.5 }], hidden: 'A caster: snap the wand.' },
    examGolem: { id: 'examGolem', name: 'Exam Golem', kind: 'construct', icon: '🗿', desc: 'The entrance exam\'s golem: supposed to be beaten with magic. Mash beat it with a punch.',
      hp: 8.9, atk: 0.89, def: 15, interval: 1.6, element: 'physical', xp: 60200, essence: 100400, affinity: {}, traits: { charge: { name: 'Stone Fist', every: 3, windup: 2.2, mult: 3.8 } }, analysisRate: 9,
      absorb: { mana: 220, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'stoneMuscles', req: 12 }], items: { brokenWand: [0, 1] } }, hidden: 'Heavy armour. Interrupt the fist.' },
    lanceCrown: { id: 'lanceCrown', name: 'Lance Crown', kind: 'sapient', icon: '⬇', desc: 'Adler\'s top student, two lines, gravity magic and a pendant with his sister\'s picture.',
      hp: 9.7, atk: 0.97, def: 11, interval: 1.1, element: 'arcane', xp: 60400, essence: 100800, affinity: {}, traits: Object.assign({ charge: { name: 'Gravitas', every: 3, windup: 2.0, mult: 3.6 } }, W), analysisRate: 8,
      absorb: NEVER('A dormmate.'), copy: { ability: 'gravityMagic', analysis: 100 }, drops: [{ item: 'eastonCoin', chance: 0.2 }], hidden: 'Interrupt the gravity spell; snap the wand.' },
    dotBarrett: { id: 'dotBarrett', name: 'Dot Barrett', kind: 'sapient', icon: '💥', desc: 'Explosion magic, a scar he gave himself and absolutely no luck with girls.',
      hp: 12.4, atk: 1.24, def: 10, interval: 1.2, element: 'fire', xp: 60400, essence: 100800, affinity: { water: 1.2 }, traits: Object.assign({ enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.2 } }, W), analysisRate: 8,
      absorb: NEVER('A dormmate.'), copy: { ability: 'explosionMagic', analysis: 100 }, drops: [{ item: 'eastonCoin', chance: 0.2 }], hidden: 'Enrages below 40%.' },
    rayneAmes: { id: 'rayneAmes', name: 'Rayne Ames', kind: 'sapient', icon: '⚔', desc: 'A Divine Visionary: three lines, a sky of swords, and a soft spot for rabbits.',
      hp: 8.6, atk: 0.86, def: 12, interval: 1.0, element: 'physical', xp: 60800, essence: 101600, affinity: {}, traits: Object.assign({ evasion: 0.1, charge: { name: 'Sword Rain', every: 4, windup: 2.0, mult: 4 } }, W), analysisRate: 7,
      absorb: NEVER('A Divine Visionary.'), copy: { ability: 'swordMagic', analysis: 100 }, drops: [{ item: 'eastonCoin', chance: 0.4 }], hidden: 'Interrupt the sword rain; snap the wand.' },
    lupusAgent: { id: 'lupusAgent', name: 'Magia Lupus Member', kind: 'sapient', icon: '🐺', desc: 'A member of the academy\'s secret club for people obsessed with marks. They want yours. You do not have one.',
      hp: 13.8, atk: 1.38, def: 10, interval: 1.1, element: 'arcane', xp: 60600, essence: 101200, affinity: {}, traits: Object.assign({ thief: { pct: 0.02 } }, W), analysisRate: 9,
      absorb: NEVER('A student.'), drops: [{ item: 'lupusMark', chance: 0.5 }], hidden: 'Thief; snap the wand.' },
    lupusPuppet: { id: 'lupusPuppet', name: 'Doll Puppet', kind: 'construct', icon: '🪆', desc: 'Abel Walker\'s dolls. Some of them used to be students.',
      hp: 10.9, atk: 1.09, def: 12, interval: 1.2, element: 'physical', xp: 60600, essence: 101200, affinity: {}, traits: { counter: { chance: 0.12, mult: 1.5 } }, analysisRate: 9,
      absorb: { mana: 220, conditions: [], grants: [], items: { lupusMark: [0, 1] } }, hidden: 'Counters basic attacks.' },
    abelWalker: { id: 'abelWalker', name: 'Abel Walker', kind: 'sapient', icon: '🎭', boss: true, desc: 'Boss. Head of Magia Lupus: three lines, puppet magic, and a mother he never stopped mourning.',
      hp: 8.3, atk: 0.83, def: 13, interval: 1.0, element: 'arcane', xp: 2400000, essence: 18000000, affinity: {}, traits: Object.assign({ possession: { times: 1, hpPct: 0.4 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Puppet Strings', every: 4, windup: 2.2, mult: 6.5 } }, W), analysisRate: 4,
      absorb: NEVER('A student, technically.'), drops: [{ item: 'lupusMark', chance: 1, n: 3 }, { item: 'eastonCoin', chance: 1, n: 2 }], hidden: 'A puppet body unless fully analysed; enrages below 35%. Snap the wand.' },
    // The Headmaster's Office (secret zone)
    wahlberg: { id: 'wahlberg', name: 'Wahlberg Baigan', kind: 'sapient', icon: '🧙', desc: 'The headmaster, and the strongest mage alive. He is testing you. He is smiling.',
      hp: 10.1, atk: 1.01, def: 13, interval: 1.0, element: 'arcane', xp: 61400, essence: 102800, affinity: {}, traits: Object.assign({ barrier: { minMult: 2.5 }, counter: { chance: 0.15, mult: 1.6 } }, W), analysisRate: 5,
      absorb: NEVER('The headmaster.'), copy: { ability: 'headmasterApproval', analysis: 100 }, drops: [{ item: 'eastonCoin', chance: 0.6 }], hidden: 'Barrier (×2.5 hit); counters.' },
    enchantedBroom: { id: 'enchantedBroom', name: 'Enchanted Broom', kind: 'construct', icon: '🧹', desc: 'A broom that flies on its own. It is faster than you. It is not faster than you jumping.',
      hp: 10.7, atk: 1.07, def: 9, interval: 0.8, element: 'physical', xp: 61000, essence: 102000, affinity: {}, traits: { evasion: 0.2 }, analysisRate: 9,
      absorb: { mana: 220, conditions: [], grants: [], items: { brokenWand: [1, 1] } }, hidden: 'Very evasive.' },
    // Raids
    cellSoldier: { id: 'cellSoldier', name: 'Cell War Soldier', kind: 'sapient', icon: '⚙', raid: true, desc: 'Innocent Zero\'s troops, with borrowed hearts.', hp: 12.2, atk: 1.22, def: 12, interval: 1.0, element: 'arcane', xp: 70000, essence: 120000, affinity: {}, traits: Object.assign({ evasion: 0.1 }, W), analysisRate: 8, absorb: null, hidden: 'Snap their wands.' },
    domina: { id: 'domina', name: 'Domina', kind: 'sapient', icon: '🩸', raid: true, boss: true, desc: 'One of Innocent Zero\'s sons, raised to be a tool. He wants his father to look at him once.',
      hp: 10.2, atk: 1.02, def: 15, interval: 0.95, element: 'arcane', xp: 3200000, essence: 24000000, affinity: {}, traits: Object.assign({ regen: 0.0012, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Blood Magic', every: 4, windup: 2.4, mult: 7.5 } }, W), analysisRate: 2, absorb: null,
      hidden: 'Regenerates; enrages below 30%. Interrupt the blood magic.' },
    zeroSon: { id: 'zeroSon', name: 'Son of Innocent Zero', kind: 'sapient', icon: '⏳', raid: true, desc: 'More of his sons. Each one was a spare heart.', hp: 11.5, atk: 1.15, def: 13, interval: 1.0, element: 'arcane', xp: 70000, essence: 120000, affinity: {}, traits: Object.assign({ counter: { chance: 0.12, mult: 1.5 } }, W), analysisRate: 7, absorb: null, hidden: 'Counters basic attacks.' },
    innocentZeroBoss: { id: 'innocentZeroBoss', name: 'Innocent Zero', kind: 'sapient', icon: '🌞', raid: true, boss: true, desc: 'The man who wants to live forever. Time magic, a thousand years of plans — and a boy with no magic in the way.',
      hp: 10.3, atk: 1.03, def: 16, interval: 0.95, element: 'arcane', xp: 5000000, essence: 40000000, affinity: {}, traits: Object.assign({ barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Chronostasis', every: 4, windup: 2.6, mult: 8.5, timeStop: 2 } }, W), analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit). Chronostasis stops time unless interrupted. Snap the wand.' }
  });

  MD.data.realms.mashle = {
    id: 'mashle', name: 'Mashle: Magic and Muscles', order: 19, implemented: true, secret: true,
    secretHint: 'Great Sage found a recipe for something sweet: a Cream Puff. Somewhere a boy with no magic would trade anything for one. (Defeat Mahito and carry a Cream Puff.)',
    tagline: 'Is this… magic? No. These are muscles.',
    desc: 'A world where magic decides your worth. A boy born without any decided to train instead, and enrolled at Easton Magic Academy. With a cream puff.',
    unlock: [{ type: 'boss', enemy: 'mahito' }, { type: 'item', item: 'creamPuff', value: 1 }],
    modifiers: [{ id: 'muscles', name: 'Muscles', desc: 'Magic is not the answer here: your basic attacks deal ×3 damage, your skills deal half. Every basic hit has a 10% chance to snap a caster\'s wand (Disarmed: −40% damage).' }],
    zones: [
      { id: 'entranceExam', name: 'The Entrance Exam', desc: 'Easton Magic Academy\'s entrance exam: magic, magic, magic, and one boy doing push-ups.', mult: 3900,
        pool: [{ enemy: 'examMage', w: 3 }, { enemy: 'examGolem', w: 2 }], killsToClear: 200, boss: null },
      { id: 'adlerDorm', name: 'Adler House', desc: 'The dorm of the eagle. Gravity in one room, explosions in the next.', mult: 3960,
        pool: [{ enemy: 'lanceCrown', w: 2 }, { enemy: 'dotBarrett', w: 2 }, { enemy: 'examMage', w: 1 }], killsToClear: 210, boss: null },
      { id: 'divineSelection', name: 'The Divine Visionary Selection', desc: 'Coins for great deeds. Collect enough and you might become a Divine Visionary — or at least annoy one.', mult: 4040,
        pool: [{ enemy: 'rayneAmes', w: 2 }, { enemy: 'lupusAgent', w: 3 }], killsToClear: 220, boss: null },
      { id: 'magiaLupus', name: 'Magia Lupus', desc: 'The secret club under the academy. Its head plays with dolls. Some of the dolls are students.', mult: 4200,
        pool: [{ enemy: 'lupusPuppet', w: 3 }, { enemy: 'lupusAgent', w: 2 }], killsToClear: 230, boss: 'abelWalker' },
      { id: 'headmaster', name: 'The Headmaster\'s Office', desc: 'Wahlberg Baigan wants a word. Several, actually, at high speed.', mult: 4120,
        secret: [{ type: 'analysis', enemy: 'rayneAmes', value: 100 }], secretHint: 'A Divine Visionary reports to someone. (Fully analyse Rayne Ames.)',
        pool: [{ enemy: 'wahlberg', w: 2 }, { enemy: 'enchantedBroom', w: 3 }], killsToClear: 120, boss: null }
    ]
  };
  MD.data.realmOrder.push('mashle');
  MD.data.epSources.boss.abelWalker = 40;

  Object.assign(MD.data.raids, {
    cellWar: { id: 'cellWar', realm: 'mashle', name: 'The Cell War: Domina', icon: '🩸',
      desc: 'Innocent Zero sends his sons to the academy. The first one wants his father\'s approval. He will not get it from you either.',
      unlock: [{ type: 'boss', enemy: 'abelWalker' }], key: 'cellWarOrders', mult: 4350,
      phases: [
        { name: 'The Soldiers', enemy: 'cellSoldier', waves: 4, briefing: 'Evasive casters: snap their wands.' },
        { name: 'Domina', enemy: 'domina', waves: 1, briefing: 'Regenerates; enrages below 30%. Interrupt the blood magic.' }
      ],
      exclusive: { abilities: ['muscleSprint'], equipment: ['visionaryCoat'] },
      repeat: { items: { eastonCoin: [3, 5], brokenWand: [4, 6], creamPuff: [1, 2] }, fragments: 160 } },
    innocentZero: { id: 'innocentZero', realm: 'mashle', name: 'Innocent Zero', icon: '🌞',
      desc: 'Time magic, a sun in the sky and a thousand years of plans. Mash has one plan. It is a punch.',
      unlock: [{ type: 'raid', raid: 'cellWar' }], key: 'zeroSummons', mult: 4550,
      phases: [
        { name: 'His Sons', enemy: 'zeroSon', waves: 3, briefing: 'They counter basic attacks — and basic attacks are what you have.' },
        { name: 'Innocent Zero', enemy: 'innocentZeroBoss', waves: 1, briefing: 'Barrier (×3 hit). Interrupt Chronostasis or time stops for you.' }
      ],
      exclusive: { abilities: ['justAPunch'], equipment: ['zeroClock'] },
      repeat: { items: { lupusMark: [4, 6], eastonCoin: [4, 6] }, fragments: 170 } }
  });

  MD.data.dungeons.eastonUnderground = { id: 'eastonUnderground', realm: 'mashle', name: 'Easton\'s Underground', icon: '🏫',
    desc: 'Under the academy: old classrooms, old traps and a lot of stairs. Good for leg day.',
    unlock: [{ type: 'boss', enemy: 'abelWalker' }], baseMult: 3950, growth: 1.05, relic: 'creamPuffBox',
    secret: { floor: 40, ability: 'muscleFlight', hint: 'Everyone down here has a broom except you. You notice the ceiling is very high.' },
    deep: { floor: 100, equip: 'regroDumbbell', hint: 'At the bottom: a dumbbell with a note. "Train every day. — Grandpa"' } };

  Object.assign(MD.data.equipment, {
    eastonUniform: { id: 'eastonUniform', name: 'Easton Uniform', slot: 'armor', rarity: 'legend', realm: 'mashle', source: 'craft',
      desc: 'Adler House colours. The sleeves are a little tight around the biceps.', mods: { hpPct: 0.32, defPct: 0.18, basicPct: 0.15 } },
    wandBreaker: { id: 'wandBreaker', name: 'Training Weights', slot: 'accessory', rarity: 'legend', realm: 'mashle', source: 'craft',
      desc: 'Ankle weights made from snapped wands. Wear them all day. Take them off before a fight.', mods: { basicPct: 0.3, speedPct: 0.06 } },
    visionaryCoat: { id: 'visionaryCoat', name: 'Divine Visionary Coat', slot: 'armor', rarity: 'god', realm: 'mashle', source: 'raid', raidOnly: 'cellWar',
      desc: 'Raid-exclusive. The coat of a Divine Visionary — awarded, technically, to a boy with no magic.', mods: { hpPct: 0.45, defPct: 0.25, basicPct: 0.25 } },
    zeroClock: { id: 'zeroClock', name: 'Innocent Zero\'s Clock', slot: 'artifact', rarity: 'god', realm: 'mashle', source: 'raid', raidOnly: 'innocentZero',
      desc: 'Raid-exclusive. The clock behind his time magic. It still ticks, a little faster for you.', mods: { speedPct: 0.15, cooldownPct: 0.1, timeStopDmg: 0.2 } },
    creamPuffBox: { id: 'creamPuffBox', name: 'Box of Cream Puffs', slot: 'accessory', rarity: 'legend', realm: 'mashle', source: 'dungeon', dungeonOnly: 'eastonUnderground',
      desc: 'Dungeon relic (Easton\'s Underground). A box that is never empty. Mash would give anything for it. So would you. Tell him it is magic and he will only answer: IS THAT SO.', mods: { regenPct: 0.006, hpPct: 0.15, mealPowerPct: 0.15 } },
    regroDumbbell: { id: 'regroDumbbell', name: 'Grandpa Regro\'s Dumbbell', slot: 'weapon', rarity: 'god', realm: 'mashle', source: 'dungeon', dungeonOnly: 'eastonUnderground',
      desc: 'Dungeon secret (Easton\'s Underground, floor 100). The dumbbell Mash trained with since he was small. It is very, very heavy.', mods: { atkPct: 0.6, basicPct: 0.5, critMult: 0.3 } }
  });
  Object.assign(MD.data.recipes, {
    creamPuff: { out: { item: 'creamPuff', n: 3 }, cost: { monsterMeat: 4, cabbageHeart: 2, essence: 2e15 }, discover: [{ type: 'boss', enemy: 'mahito' }] },
    cellWarOrders: { out: { item: 'cellWarOrders' }, cost: { lupusMark: 16, eastonCoin: 12, essence: 8e12 }, discover: [{ type: 'boss', enemy: 'abelWalker' }] },
    zeroSummons: { out: { item: 'zeroSummons' }, cost: { eastonCoin: 20, creamPuff: 6, essence: 1.5e13 }, discover: [{ type: 'raid', raid: 'cellWar' }] },
    eastonUniform: { out: { equip: 'eastonUniform' }, cost: { brokenWand: 20, eastonCoin: 4, essence: 4e15 }, discover: [{ type: 'realm', realm: 'mashle' }] },
    wandBreaker: { out: { equip: 'wandBreaker' }, cost: { brokenWand: 24, lupusMark: 6, essence: 5e15 }, discover: [{ type: 'analysis', enemy: 'examGolem', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    pushUps: { id: 'pushUps', name: 'One-Arm Handstand Push-ups', group: 'material', realm: 'mashle', desc: 'On one finger, eventually. Basic attacks hit harder.',
      cost: { item: 'brokenWand', base: 4, growth: 1.12 }, perLevel: { basicMult: 0.04, hpPct: 0.01 }, maxLevel: 60 },
    coinCollection: { id: 'coinCollection', name: 'Coin Collection', group: 'material', realm: 'mashle', desc: 'Gold coins for great deeds: the academy pays for your growth.',
      cost: { item: 'eastonCoin', base: 3, growth: 1.12 }, perLevel: { essencePct: 0.03, dmgPct: 0.01 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    muscleScience: { id: 'muscleScience', name: 'Muscle Science', group: 'realm', realm: 'mashle', sage: 23, cost: 4e9, time: 3600, req: ['jujutsuTheory'], needs: [{ type: 'realm', realm: 'mashle' }], mods: { basicMult: 0.15, hpPct: 0.05 },
      desc: 'Mashle. Great Sage tries to explain Mash scientifically and gives up halfway. +15% basic damage and +5% max HP everywhere.' },
    dailyTraining: { id: 'dailyTraining', name: 'Daily Training Menu', group: 'repeat', realm: 'mashle', sage: 23, cost: 4.4e9, time: 2400, req: ['muscleScience'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { basicMult: 0.03, dmgPct: 0.01 },
      desc: 'Repeatable (Mashle). Every day, no exceptions, then cream puffs. +3% basic damage and +1% damage per level.' }
  });
  MD.data.techNodes.proteinSynthesizer = { name: 'Protein Synthesizer', icon: '🧁', tier: 3, realms: ['mashle', 'jura', 'delicious'], req: ['magisteelAlloy'], min: 220,
    cost: { research: 4e9, essence: 6e15, eastonCoin: 20, magisteelAlloy: 18 }, out: { mods: { basicMult: 0.12, hpPct: 0.04 } },
    desc: 'Kaijin builds a machine that turns monster meat into cream puffs and muscle. Permanent: stronger basic attacks.' };
  MD.data.caravanRoutes.mashle = { name: 'Easton Magic Academy', icon: '🧁', min: 210, risk: 0.25, danger: 'a Magia Lupus ambush' };
  for (const it of ['brokenWand', 'eastonCoin', 'lupusMark']) MD.data.tradeGoods[it] = { realm: 'mashle', base: 3e15 };
  Object.assign(MD.data.ingredients, { creamPuff: 'lucky', brokenWand: 'crunchy', lupusMark: 'cursed' });
})(window.MD);

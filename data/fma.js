/* data/fma.js — the realm Fullmetal Alchemist (pure data). Lore: Hiromu Arakawa's manga.
   Amestris, a military state of alchemists. Alchemy is understanding, deconstruction and reconstruction — and it obeys the law of
   Equivalent Exchange: to obtain, something of equal value must be lost. The Elric brothers paid an arm, a leg and a body for one
   attempt at human transmutation; Edward saw the Truth and can transmute with a clap. Behind the state stand the Homunculi —
   Lust, Gluttony, Envy, Sloth, Wrath (King Bradley), Greed and Pride — and Father, who wants the whole country as a
   transmutation circle on the Promised Day. Philosopher's Stones break the law. They are made of people.
   Realm rule "Equivalent Exchange": in the realm your skills cost no mana. Each cast is paid in materials instead (Great Sage pays
   with your most plentiful one; 1 unit per 10 mana) and hits +50% harder. With nothing to pay, the rebound costs double mana.
   A Philosopher's Stone pays for everything. Logic: scripts/alchemy.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.alchemyConfig = { manaPerUnit: 10, boost: 0.5, rebound: 2, stone: 'philosopherStone',
    reserve: ['deerCracker', 'coffeeJelly', 'creamPuff', 'redButton', 'strawberryMilk', 'sukunaFinger', 'fullPotion', 'manatite', 'tarotCard', 'arrowFragment', 'grailShard', 'soulChip'] };

  Object.assign(MD.data.items, {
    automailPart: { id: 'automailPart', name: 'Automail Parts', icon: '🦾', desc: 'Rockbell-standard steel. Winry hits people who break them with a wrench. Edward breaks them a lot.' },
    alchemyNotes: { id: 'alchemyNotes', name: 'Encrypted Research Notes', icon: '📓', desc: 'State Alchemists hide their research in cookbooks. "Ten cups of rice" means something terrible.' },
    redStone: { id: 'redStone', name: 'Red Stone', icon: '🔺', desc: 'An incomplete Philosopher\'s Stone. It amplifies alchemy. You do not want to know what it is made of.' },
    briggsOrders: { id: 'briggsOrders', name: 'Olivier\'s Summons', icon: '🏔', desc: 'Raid key: Major General Armstrong wants every hand at the Briggs tunnel. Something is digging. Consumed on entry.' },
    eclipseChart: { id: 'eclipseChart', name: 'Eclipse Chart', icon: '🌑', desc: 'Raid key: the date of the Promised Day, when the sun goes dark over Amestris. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    chimeraGraft: base({ id: 'chimeraGraft', name: 'Chimera Graft', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a chimera: a beast transmuted from several. Its claws are its own; the rest is borrowed.',
      source: { type: 'absorb', enemy: 'chimera' }, active: null, passive: { atkPct: 0.1, hpPct: 0.08, speedPct: 0.04 }, slottable: false,
      upgrade: { base: 1.2e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    destructionArm: base({ id: 'destructionArm', name: 'Destruction Arm', rarity: 'unique', category: 'physical', element: 'arcane',
      description: 'Scar\'s right arm: the first two steps of alchemy and never the third. Understand, deconstruct — and stop. Copied.',
      source: { type: 'copy', enemy: 'scar' }, active: { kind: 'damage', cost: 26, cooldown: 9, mult: 4.8, pierce: 1, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 6 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.2e13, growth: 1.6, maxLevel: 10 }, counters: ['Armour', 'Constructs'], restrictions: [] }),
    soulBinding: base({ id: 'soulBinding', name: 'Blood Seal', rarity: 'extra', category: 'passive', element: null,
      description: 'Barry the Chopper\'s soul, bound to a suit of armour by a blood seal. He cannot sleep, eat or bleed. He misses only the third.',
      source: { type: 'absorb', enemy: 'barryChopper' }, active: null, passive: { defPct: 0.12, undying: 0.05, statusTakenPct: 0.08 }, slottable: false,
      upgrade: { base: 1.2e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    ultimateSpear: base({ id: 'ultimateSpear', name: 'Ultimate Spear', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Lust\'s fingernails stretch into blades that cut through anything. Copied — the nails, not the attitude.',
      source: { type: 'copy', enemy: 'lust' }, active: { kind: 'damage', cost: 30, cooldown: 10, mult: 1.6, hits: 5, pierce: 0.7, element: 'physical', statuses: [{ id: 'armorBreak', dur: 6 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    clapAlchemy: base({ id: 'clapAlchemy', name: 'Clap Alchemy', rarity: 'ultimate', category: 'passive', element: null,
      description: 'Whoever has seen the Truth needs no circle: the body is the circle. The toll for seeing it was steep. Copied at the Gate — the toll was waived. Probably.',
      source: { type: 'copy', enemy: 'truth' }, active: null, passive: { cooldownPct: 0.06, abilityDmgPct: 0.1, manaCostPct: 0.06 }, slottable: false,
      upgrade: { base: 2e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    strongArm: base({ id: 'strongArm', name: 'Strong Arm Alchemy', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. The Armstrong family\'s art, passed down for generations: punch a stone and it becomes a spear flying at the enemy. Sparkles included.',
      source: { type: 'raid', raid: 'briggs' }, active: { kind: 'damage', cost: 30, cooldown: 11, mult: 2.2, hits: 3, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt'] },
      passive: { basicMult: 0.1, atkPct: 0.06 }, slottable: true, upgrade: { base: 2e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    flameAlchemy: base({ id: 'flameAlchemy', name: 'Flame Alchemy', rarity: 'ultimate', category: 'magical', element: 'fire',
      description: 'Raid-exclusive. Roy Mustang\'s snap: a spark from the ignition cloth, oxygen arranged around the target. Useless in the rain. On the Promised Day, the sky was clear.',
      source: { type: 'raid', raid: 'promisedDay' }, active: { kind: 'damage', cost: 36, cooldown: 12, mult: 7.5, pierce: 0.6, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: ['burst'] },
      passive: { abilityDmgPct: 0.08 }, slottable: true, upgrade: { base: 2.5e13, growth: 1.7, maxLevel: 10 }, counters: ['Regeneration', 'Homunculi (eventually)'], restrictions: ['Raid-exclusive'] }),
    alkahestry: base({ id: 'alkahestry', name: 'Alkahestry', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'xerxes',
      description: 'Dungeon secret (The Ruins of Xerxes, floor 40). Xing\'s art reads the Dragon\'s Pulse, the flow of the earth, and heals with it. May Chang taught it to a panda first.',
      source: { type: 'dungeon', dungeon: 'xerxes' }, active: null, passive: { regenPct: 0.006, hpPct: 0.1, statusTakenPct: 0.1 }, slottable: false,
      upgrade: { base: 2.5e13, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    // Liore
    chimera: { id: 'chimera', name: 'Chimera', kind: 'beast', icon: '🐆', desc: 'Two or more beasts transmuted into one. In Liore the priest Cornello kept one as a "miracle".',
      hp: 9, atk: 0.9, def: 12, interval: 1.0, element: 'physical', xp: 112000, essence: 190000, affinity: { fire: 1.2 }, traits: { charge: { name: 'Pounce', every: 3, windup: 1.8, mult: 3.8 } }, analysisRate: 10,
      absorb: { mana: 280, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'chimeraGraft', req: 12 }], items: { automailPart: [0, 1] } }, hidden: 'Interrupt the pounce.' },
    lioreZealot: { id: 'lioreZealot', name: 'Zealot of Leto', kind: 'sapient', icon: '☀', desc: 'Cornello\'s faithful. They saw him bring flowers back to life with a red stone. They will not hear a word against him.',
      hp: 12.2, atk: 1.22, def: 10, interval: 0.9, element: 'holy', xp: 112200, essence: 190400, affinity: {}, traits: { enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 10,
      absorb: NEVER('A believer.'), drops: [{ item: 'redStone', chance: 0.08 }], hidden: 'Fanatic below 30%.' },
    // East City
    scar: { id: 'scar', name: 'Scar', kind: 'sapient', icon: '✝', desc: 'An Ishvalan with a tattooed right arm who hunts State Alchemists. He takes them apart and stops halfway.',
      hp: 9.5, atk: 0.95, def: 12, interval: 1.0, element: 'arcane', xp: 112400, essence: 190800, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.8 }, charge: { name: 'Destruction', every: 4, windup: 1.8, mult: 4.4 } }, analysisRate: 7,
      absorb: NEVER('A man of Ishval.'), copy: { ability: 'destructionArm', analysis: 100 }, drops: [{ item: 'alchemyNotes', chance: 0.2 }], hidden: 'Counters basic attacks. Interrupt the destruction.' },
    rogueAlchemist: { id: 'rogueAlchemist', name: 'Rogue Alchemist', kind: 'sapient', icon: '🧪', desc: 'Struck from the State Alchemist list for research nobody should do. Still doing it.',
      hp: 10.8, atk: 1.08, def: 10, interval: 1.0, element: 'fire', xp: 112400, essence: 190800, affinity: {}, traits: { charge: { name: 'Transmuted Spikes', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 9,
      absorb: NEVER('An alchemist.'), drops: [{ item: 'alchemyNotes', chance: 0.3 }], hidden: 'Interrupt the transmutation.' },
    // Laboratory 5
    barryChopper: { id: 'barryChopper', name: 'Barry the Chopper', kind: 'construct', icon: '🔪', desc: 'A butcher whose soul is bound to a suit of armour. He guards Laboratory 5 and wonders whether he is real.',
      hp: 11.5, atk: 1.15, def: 15, interval: 1.0, element: 'physical', xp: 112600, essence: 191200, affinity: {}, traits: { undying: { chance: 0.15 } }, analysisRate: 9,
      absorb: { mana: 280, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'soulBinding', req: 12 }], items: { automailPart: [1, 1] } }, hidden: 'Armour with a soul: sometimes refuses to fall.' },
    slicerArmor: { id: 'slicerArmor', name: 'Slicer Brothers', kind: 'construct', icon: '⚔', desc: 'Number 48: two brothers bound to one armour, one in the head and one in the body. Cut one, the other keeps going.',
      hp: 9.8, atk: 0.98, def: 14, interval: 0.9, element: 'physical', xp: 112600, essence: 191200, affinity: {}, traits: { possession: { times: 1, hpPct: 0.4 } }, analysisRate: 9,
      absorb: { mana: 280, conditions: [], grants: [], items: { automailPart: [1, 1] } }, hidden: 'Two souls: the second takes over once (unless fully analysed).' },
    // Central City
    envyH: { id: 'envyH', name: 'Envy', kind: 'sapient', icon: '🐍', desc: 'A homunculus who can look like anyone. Looking like your friends is the point.',
      hp: 10.3, atk: 1.03, def: 12, interval: 0.9, element: 'physical', xp: 112800, essence: 191600, affinity: { fire: 1.2 }, traits: { possession: { times: 1, hpPct: 0.5 }, evasion: 0.1 }, analysisRate: 8,
      absorb: NEVER('A homunculus.'), drops: [{ item: 'redStone', chance: 0.12 }], hidden: 'A Philosopher\'s Stone: comes back once unless fully analysed.' },
    gluttonyH: { id: 'gluttonyH', name: 'Gluttony', kind: 'sapient', icon: '👄', desc: 'A homunculus who eats. Lust tells him what he may eat. Lust is not here.',
      hp: 11.1, atk: 1.11, def: 11, interval: 1.2, element: 'physical', xp: 112800, essence: 191600, affinity: { fire: 1.2 }, traits: { charge: { name: 'Swallow Everything', every: 4, windup: 2, mult: 4.6 } }, analysisRate: 8,
      absorb: NEVER('Predator and Gluttony look at each other. Neither blinks.'), drops: [{ item: 'redStone', chance: 0.12 }], hidden: 'Interrupt the swallow.' },
    lust: { id: 'lust', name: 'Lust', kind: 'sapient', icon: '💋', boss: true, desc: 'Boss. The first homunculus, eldest of the seven, with the Ultimate Spear. Colonel Mustang has opinions about her.',
      hp: 7, atk: 0.7, def: 14, interval: 0.9, element: 'physical', xp: 4400000, essence: 33000000, affinity: { fire: 1.4 },
      traits: { possession: { times: 2, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Ultimate Spear', every: 4, windup: 2.2, mult: 7.5 } }, analysisRate: 4,
      absorb: NEVER('A homunculus.'), copy: { ability: 'ultimateSpear', analysis: 100 }, drops: [{ item: 'redStone', chance: 1, n: 3 }], hidden: 'Philosopher\'s Stone: comes back twice unless fully analysed. Fire hurts her most.' },
    // The Gate of Truth (secret)
    truth: { id: 'truth', name: 'Truth', kind: 'sapient', icon: '⬜', desc: '"I am what you call the world. Or perhaps the universe. Or perhaps God. Or perhaps Truth. I am all, and I am one. And I am also you."',
      hp: 9.6, atk: 0.96, def: 13, interval: 1.0, element: 'arcane', xp: 113600, essence: 193200, affinity: {}, traits: { barrier: { minMult: 2.5 }, charge: { name: 'The Toll', every: 4, windup: 2.2, mult: 5, erase: true } }, analysisRate: 5,
      absorb: NEVER('It smiles at Predator. It has your smile.'), copy: { ability: 'clapAlchemy', analysis: 100 }, hidden: 'Barrier (×2.5 hit). Interrupt the toll or lose your buffs.' },
    gateHands: { id: 'gateHands', name: 'Arms of the Gate', kind: 'construct', icon: '🖐', desc: 'Small black hands that pour out of the Gate and take what is owed.',
      hp: 13.3, atk: 1.33, def: 10, interval: 0.8, element: 'arcane', xp: 113200, essence: 192400, affinity: { holy: 1.3 }, traits: { evasion: 0.12 }, analysisRate: 9,
      absorb: { mana: 280, conditions: [], grants: [], items: { alchemyNotes: [0, 1] } }, hidden: 'Many and quick.' },
    // Raids
    briggsChimera: { id: 'briggsChimera', name: 'Tunnel Chimera', kind: 'beast', icon: '🐗', raid: true, desc: 'Chimeras that came up the tunnel under Fort Briggs. Olivier\'s soldiers have stopped being surprised.', hp: 13.4, atk: 1.34, def: 12, interval: 1.0, element: 'physical', xp: 120000, essence: 210000, affinity: { fire: 1.2 }, traits: { evasion: 0.08 }, analysisRate: 8, absorb: null, hidden: 'Tough and quick.' },
    sloth: { id: 'sloth', name: 'Sloth', kind: 'sapient', icon: '🦣', raid: true, boss: true, desc: 'The laziest homunculus, digging the tunnel for the nationwide circle. "What a pain." Also the fastest — when he finally bothers.',
      hp: 12.7, atk: 1.27, def: 18, interval: 1.3, element: 'physical', xp: 5600000, essence: 42000000, affinity: { fire: 1.2 }, traits: { barrier: { minMult: 3 }, enrage: { below: 0.35, atkMult: 1.4, speedMult: 2 }, charge: { name: 'Fastest Homunculus', every: 4, windup: 2.4, mult: 8.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit). Below 35% he finally hurries (double speed). Interrupt the charge.' },
    mannequin: { id: 'mannequin', name: 'Mannequin Soldier', kind: 'construct', icon: '🧟', raid: true, desc: 'Bodies without souls, built for the Promised Day. They eat. They do not stop.', hp: 13.5, atk: 1.35, def: 11, interval: 0.9, element: 'physical', xp: 120000, essence: 210000, affinity: { holy: 1.3 }, traits: { undying: { chance: 0.1 } }, analysisRate: 7, absorb: null, hidden: 'Sometimes refuse to fall.' },
    kingBradley: { id: 'kingBradley', name: 'King Bradley (Wrath)', kind: 'sapient', icon: '👁', raid: true, desc: 'The Führer of Amestris is a homunculus with one human life and the Ultimate Eye. He is sixty. He cuts tanks.', hp: 10.1, atk: 1.01, def: 14, interval: 0.75, element: 'physical', xp: 1200000, essence: 9000000, affinity: {}, traits: { evasion: 0.25, counter: { chance: 0.2, mult: 2 } }, analysisRate: 2, absorb: null, hidden: 'The Ultimate Eye: 25% evasion, counters basic attacks.' },
    father: { id: 'father', name: 'Father', kind: 'sapient', icon: '⚫', raid: true, boss: true, desc: 'The Dwarf in the Flask, who stole a country and an eclipse to swallow God. He holds the souls of Xerxes. He wanted to be perfect.',
      hp: 10.7, atk: 1.07, def: 17, interval: 0.9, element: 'arcane', xp: 8000000, essence: 60000000, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 3.5 }, possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'The Sun in His Hand', every: 4, windup: 2.6, mult: 9.5, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3.5 hit); a second life from his stone unless fully analysed. Interrupt the sun or lose your buffs.' }
  });

  MD.data.realms.fma = {
    id: 'fma', name: 'Fullmetal Alchemist', order: 24, implemented: true, towerFrom: 230,
    tagline: 'To obtain, something of equal value must be lost.',
    desc: 'Amestris: a country of alchemists and soldiers, two brothers who paid an arm, a leg and a body, and something waiting under the capital for an eclipse.',
    unlock: [{ type: 'raid', raid: 'ilblu' }],
    modifiers: [{ id: 'equivalentExchange', name: 'Equivalent Exchange', desc: 'Your skills cost no mana here: each cast is paid in materials (your most plentiful one, 1 unit per 10 mana) and hits +50% harder. With nothing to pay, the rebound costs double mana. A Philosopher\'s Stone pays for everything.' }],
    zones: [
      { id: 'liore', name: 'Liore', desc: 'A desert town that believes in Father Cornello\'s miracles. The miracles are a red stone.', mult: 5800,
        pool: [{ enemy: 'chimera', w: 3 }, { enemy: 'lioreZealot', w: 2 }], killsToClear: 270, boss: null },
      { id: 'eastCity', name: 'East City', desc: 'Colonel Mustang\'s headquarters. Someone is killing State Alchemists in the rain.', mult: 5880,
        pool: [{ enemy: 'scar', w: 2 }, { enemy: 'rogueAlchemist', w: 3 }], killsToClear: 280, boss: null },
      { id: 'lab5', name: 'Laboratory 5', desc: 'An abandoned prison where someone was making Philosopher\'s Stones. The guards are armour with souls.', mult: 5960,
        pool: [{ enemy: 'barryChopper', w: 3 }, { enemy: 'slicerArmor', w: 2 }], killsToClear: 290, boss: null },
      { id: 'centralCity', name: 'Central City', desc: 'The capital. Under it, a circle the size of a country. In it, the Homunculi.', mult: 6100,
        pool: [{ enemy: 'envyH', w: 2 }, { enemy: 'gluttonyH', w: 3 }], killsToClear: 300, boss: 'lust' },
      { id: 'gateOfTruth', name: 'The Gate of Truth', desc: 'White, endless, and a gate. A figure sits in front of it and grins with your mouth.', mult: 6020,
        secret: [{ type: 'analysis', enemy: 'barryChopper', value: 100 }], secretHint: 'Barry asks whether a soul in armour is a person. Answering it fully opens a door you should not open. (Fully analyse Barry the Chopper.)',
        pool: [{ enemy: 'truth', w: 2 }, { enemy: 'gateHands', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('fma');
  MD.data.epSources.boss.lust = 46;

  Object.assign(MD.data.raids, {
    briggs: { id: 'briggs', realm: 'fma', name: 'The Briggs Tunnel', icon: '🏔',
      desc: 'Something is digging under Fort Briggs. Major General Olivier Mira Armstrong would like it to stop.',
      unlock: [{ type: 'boss', enemy: 'lust' }], key: 'briggsOrders', mult: 6400,
      phases: [
        { name: 'The Tunnel Chimeras', enemy: 'briggsChimera', waves: 4, briefing: 'Chimeras from the tunnel. Tough and quick.' },
        { name: 'Sloth', enemy: 'sloth', waves: 1, briefing: 'Barrier (×3 hit). Below 35% he finally hurries. Interrupt his charge.' }
      ],
      exclusive: { abilities: ['strongArm'], equipment: ['briggsSabre'] },
      repeat: { items: { automailPart: [4, 6], alchemyNotes: [1, 2] }, fragments: 210 } },
    promisedDay: { id: 'promisedDay', realm: 'fma', name: 'The Promised Day', icon: '🌑',
      desc: 'The eclipse. Mannequin soldiers in the streets, the Führer at the gates, and Father under Central with a country-sized circle.',
      unlock: [{ type: 'raid', raid: 'briggs' }], key: 'eclipseChart', mult: 6700,
      phases: [
        { name: 'Mannequin Soldiers', enemy: 'mannequin', waves: 3, briefing: 'Soulless bodies that sometimes refuse to fall.' },
        { name: 'King Bradley', enemy: 'kingBradley', waves: 1, briefing: 'The Ultimate Eye: very hard to hit, counters basic attacks. Skills are safer.' },
        { name: 'Father', enemy: 'father', waves: 1, briefing: 'Barrier (×3.5 hit), a second life from his stone. Interrupt the sun.' }
      ],
      exclusive: { abilities: ['flameAlchemy'], equipment: ['philosopherStone'] },
      repeat: { items: { redStone: [2, 4], alchemyNotes: [2, 3] }, fragments: 220 } }
  });

  MD.data.dungeons.xerxes = { id: 'xerxes', realm: 'fma', name: 'The Ruins of Xerxes', icon: '🏛',
    desc: 'A city in the eastern desert that vanished in one night, four hundred years ago. Its people are inside a stone now. The ruins still have a circle in them.',
    unlock: [{ type: 'boss', enemy: 'lust' }], baseMult: 5900, growth: 1.05, relic: 'hohenheimNotes',
    secret: { floor: 40, ability: 'alkahestry', hint: 'A small panda sits on a kunai circle drawn in the sand. The sand is warm where the Dragon\'s Pulse runs.' },
    deep: { floor: 100, equip: 'fullmetalAutomail', hint: 'At the bottom: an automail arm with a wrench-shaped dent. Somebody broke it, and somebody fixed it.' } };

  Object.assign(MD.data.equipment, {
    stateCoat: { id: 'stateCoat', name: 'Red Coat', slot: 'armor', rarity: 'legend', realm: 'fma', source: 'craft',
      desc: 'A red coat with the Flamel cross on the back. Short people look tall in it. That is the only reason Edward wears it.', mods: { hpPct: 0.36, defPct: 0.2, abilityDmgPct: 0.06 } },
    silverWatch: { id: 'silverWatch', name: 'State Alchemist\'s Silver Watch', slot: 'accessory', rarity: 'legend', realm: 'fma', source: 'craft',
      desc: 'It amplifies alchemy and marks you as a dog of the military. Edward scratched a date inside: "Don\'t forget 3. Oct. 10".', mods: { abilityDmgPct: 0.16, manaCostPct: 0.06, atkPct: 0.12 } },
    briggsSabre: { id: 'briggsSabre', name: 'Briggs Sabre', slot: 'weapon', rarity: 'god', realm: 'fma', source: 'raid', raidOnly: 'briggs',
      desc: 'Raid-exclusive. The Armstrong family sabre, as carried by the Northern Wall. "Survival of the fittest" is engraved on the guard. It is not a suggestion.', mods: { atkPct: 0.62, basicPct: 0.2, bossDmgPct: 0.15 } },
    philosopherStone: { id: 'philosopherStone', name: 'Philosopher\'s Stone', slot: 'artifact', rarity: 'god', realm: 'fma', source: 'raid', raidOnly: 'promisedDay',
      desc: 'Raid-exclusive. A red stone that breaks the law of Equivalent Exchange: in Amestris it pays for every cast. It is made of people. They are still in there. Hohenheim talked to his.', mods: { abilityDmgPct: 0.3, dmgPct: 0.1, manaPct: 0.2 } },
    hohenheimNotes: { id: 'hohenheimNotes', name: 'Hohenheim\'s Notes', slot: 'accessory', rarity: 'legend', realm: 'fma', source: 'dungeon', dungeonOnly: 'xerxes',
      desc: 'Dungeon relic (The Ruins of Xerxes). The research of a man who was once Slave Number 23. He came home late. He always came home late.', mods: { abilityDmgPct: 0.12, analysisPct: 0.2, xpPct: 0.12 } },
    fullmetalAutomail: { id: 'fullmetalAutomail', name: 'Fullmetal Automail', slot: 'weapon', rarity: 'god', realm: 'fma', source: 'dungeon', dungeonOnly: 'xerxes',
      desc: 'Dungeon secret (The Ruins of Xerxes, floor 100). Winry\'s best work: a steel arm that turns into a blade with a clap. She will want it back in one piece.', mods: { atkPct: 0.55, abilityDmgPct: 0.2, speedPct: 0.08, critMult: 0.25 } }
  });
  Object.assign(MD.data.recipes, {
    briggsOrders: { out: { item: 'briggsOrders' }, cost: { automailPart: 24, redStone: 4, essence: 5e13 }, discover: [{ type: 'boss', enemy: 'lust' }] },
    eclipseChart: { out: { item: 'eclipseChart' }, cost: { alchemyNotes: 14, redStone: 10, essence: 1e14 }, discover: [{ type: 'raid', raid: 'briggs' }] },
    stateCoat: { out: { equip: 'stateCoat' }, cost: { automailPart: 20, alchemyNotes: 2, essence: 1.5e17 }, discover: [{ type: 'realm', realm: 'fma' }] },
    silverWatch: { out: { equip: 'silverWatch' }, cost: { alchemyNotes: 10, redStone: 2, essence: 2e17 }, discover: [{ type: 'analysis', enemy: 'scar', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    automailTuning: { id: 'automailTuning', name: 'Automail Tuning', group: 'material', realm: 'fma', desc: 'Rockbell Automail: lighter, stronger, and Winry only hits you a little.',
      cost: { item: 'automailPart', base: 4, growth: 1.12 }, perLevel: { atkPct: 0.02, speedPct: 0.008 }, maxLevel: 60 },
    cookbookCipher: { id: 'cookbookCipher', name: 'The Cookbook Cipher', group: 'material', realm: 'fma', desc: 'Read a State Alchemist\'s research disguised as recipes. Most of it is terrible. Some of it is genius.',
      cost: { item: 'alchemyNotes', base: 3, growth: 1.12 }, perLevel: { abilityDmgPct: 0.03, cooldownPct: 0.004 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    alchemyBasics: { id: 'alchemyBasics', name: 'Understanding, Deconstruction, Reconstruction', group: 'realm', realm: 'fma', sage: 26, cost: 5e10, time: 3600, req: ['delverTraining'], needs: [{ type: 'realm', realm: 'fma' }], mods: { abilityDmgPct: 0.08, cooldownPct: 0.03 },
      desc: 'Fullmetal Alchemist. The three steps of every transmutation, learned properly: +8% ability damage and −3% cooldowns everywhere.' },
    stateAssessment: { id: 'stateAssessment', name: 'State Alchemist Assessment', group: 'repeat', realm: 'fma', sage: 26, cost: 5.5e10, time: 2400, req: ['alchemyBasics'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { abilityDmgPct: 0.02, materialPct: 0.02 },
      desc: 'Repeatable (Fullmetal Alchemist). Pass the yearly assessment again — or lose your licence: +2% ability damage and +2% materials per level.' }
  });
  MD.data.techNodes.automailWorkshop = { name: 'Automail Workshop', icon: '🦾', tier: 3, realms: ['fma', 'jura', 'dragonball'], req: ['magisteelAlloy'], min: 250,
    cost: { research: 5e10, essence: 3e17, automailPart: 30, magisteelAlloy: 24 }, out: { mods: { atkPct: 0.05, speedPct: 0.04 } },
    desc: 'Winry Rockbell meets Kaijin\'s forge and Bulma\'s capsules. Magisteel automail, packable. Permanent: +5% ATK and +4% attack speed.' };
  MD.data.caravanRoutes.fma = { name: 'Central City', icon: '🏛', min: 240, risk: 0.3, danger: 'a "Führer\'s inspection"' };
  for (const it of ['automailPart', 'alchemyNotes', 'redStone']) MD.data.tradeGoods[it] = { realm: 'fma', base: 4e16 };
  Object.assign(MD.data.ingredients, { automailPart: 'crunchy', alchemyNotes: 'arcane' });
})(window.MD);

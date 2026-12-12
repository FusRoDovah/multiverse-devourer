/* data/mushoku.js — the realm Mushoku Tensei (pure data). Lore: the light novels (Rifujin na Magonote).
   After the Fittoa Displacement Incident, a reincarnated mage crosses the Demon Continent, the Great Forest and the Red Wyrm
   Mountains. Magic ranks, chantless casting and the three great sword styles (Sword God, Water God, North God).
   Realm rule "Chantless Magic": abilities cost 30% less mana and mana regenerates 50% faster here. New trait `counter`
   (Water God Style): a basic attack can be parried and answered — magic is never parried. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  /* ---------- Items ---------- */
  Object.assign(MD.data.items, {
    magicStone: { id: 'magicStone', name: 'Magic Stone', icon: '🔮', desc: 'The crystallised mana in a monster\'s body. Every magic item of the Six-Faced World runs on them.' },
    wyrmScale: { id: 'wyrmScale', name: 'Red Wyrm Scale', icon: '🐲', desc: 'A scale from the Red Wyrms of the Red Dragon\'s Upper Jaw. Arrows bounce off it; so do most spells.' },
    swordScroll: { id: 'swordScroll', name: 'Sword-Style Scroll', icon: '📜', desc: 'Notes on a sword style — Sword God, Water God or North God. Reading it does not make you a swordsman. It helps.' },
    treantHeart: { id: 'treantHeart', name: 'Treant Heartwood', icon: '🌳', desc: 'The living core of a treant from the Great Forest. It keeps growing in your pack.' },
    dragonGodScale: { id: 'dragonGodScale', name: 'Dragon God Scale', icon: '🐉', desc: 'A silver scale from the strongest being in the world. He did not notice he lost it.' },
    calamityCompass: { id: 'calamityCompass', name: 'Calamity Compass', icon: '🧭', desc: 'Raid key: points to the epicentre of the Fittoa Displacement Incident. Consumed on entry.' },
    dragonGodSummons: { id: 'dragonGodSummons', name: 'The Human-God\'s Prophecy', icon: '🗝', desc: 'Raid key: "Go to the Red Wyrm Mountains and you will meet him." A smiling voice in a white dream. Consumed on entry.' }
  });

  /* ---------- Skills ---------- */
  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    chantlessMagic: base({ id: 'chantlessMagic', name: 'Chantless Magic', rarity: 'extra', category: 'passive', element: null,
      description: 'Magic without an incantation — the way a certain mage taught himself as a child. Cheaper, faster, harder to read.',
      source: { type: 'copy', enemy: 'demonMage' }, active: null, passive: { manaCostPct: 0.15, abilityDmgPct: 0.08, cooldownPct: 0.05 }, slottable: false,
      upgrade: { base: 8e8, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'], restrictions: [] }),
    lightSword: base({ id: 'lightSword', name: 'Sword God Style: Sword of Light', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'The secret of the Sword God Style: one draw faster than light. The first strike decides everything.',
      source: { type: 'copy', enemy: 'swordGodDisciple' }, active: { kind: 'damage', cost: 14, cooldown: 6, mult: 3.4, pierce: 0.3, element: 'physical', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 9e8, growth: 1.6, maxLevel: 10 }, counters: ['Fragile enemies'], restrictions: [] }),
    waterGodFlow: base({ id: 'waterGodFlow', name: 'Water God Style: Flowing Sword', rarity: 'extra', category: 'defensive', element: null,
      description: 'The Water God Style never attacks first. It receives the blow — and returns it.',
      source: { type: 'copy', enemy: 'waterGodDisciple' }, active: { kind: 'defend', cost: 12, cooldown: 10, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: { playerEvasion: 0.04 }, slottable: true, upgrade: { base: 9e8, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    redWyrmBreath: base({ id: 'redWyrmBreath', name: 'Red Wyrm Breath', rarity: 'extra', category: 'magical', element: 'fire',
      description: 'Predator learned how a Red Wyrm burns a mountainside clean.',
      source: { type: 'absorb', enemy: 'redWyrm' }, active: { kind: 'damage', cost: 26, cooldown: 16, mult: 2.4, hits: 3, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.4 }], tags: [] },
      passive: { resist: { fire: 0.2 } }, slottable: true, upgrade: { base: 1e9, growth: 1.6, maxLevel: 10 }, counters: ['Enemies weak to fire'], restrictions: [] }),
    humanGodAdvice: base({ id: 'humanGodAdvice', name: 'The Human-God\'s Advice', rarity: 'unique', category: 'passive', element: null,
      description: 'A smiling voice in a white dream tells you what to do. It is always right — about what happens next. Whether you should trust it is another matter.',
      source: { type: 'copy', enemy: 'hitogamiApostle' }, active: null, passive: { foresight: 1, luck: 8, xpPct: 0.1 }, slottable: false,
      upgrade: { base: 2e9, growth: 1.6, maxLevel: 10 }, counters: ['The first charged attack of every fight'], restrictions: [] }),
    stoneCannon: base({ id: 'stoneCannon', name: 'Stone Cannon', rarity: 'magic', category: 'magical', element: 'physical',
      description: 'Raid-exclusive. Rudeus\'s signature spell: a spinning bullet of compressed stone, fired chantless. Simple — and terrifying at King rank.',
      source: { type: 'raid', raid: 'displacement' }, active: { kind: 'damage', cost: 16, cooldown: 5, mult: 3.8, pierce: 0.5, element: 'physical', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 3e9, growth: 1.6, maxLevel: 10 }, counters: ['Armoured enemies'], restrictions: ['Raid-exclusive'] }),
    disturbMagic: base({ id: 'disturbMagic', name: 'Disturb Magic', rarity: 'magic', category: 'control', element: 'arcane',
      description: 'Raid-exclusive. Scramble the mana around an enemy\'s spell until it falls apart. Rudeus learned it to survive Orsted.',
      source: { type: 'raid', raid: 'dragonGod' }, active: { kind: 'status', cost: 18, cooldown: 9, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 1.2 }, { id: 'weaken', dur: 5 }], tags: ['interrupt'] },
      passive: { enemyAtkReduce: 0.05 }, slottable: true, upgrade: { base: 5e9, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks', 'Casters'], restrictions: ['Raid-exclusive'] }),
    demonEye: base({ id: 'demonEye', name: 'Demon Eye of Foresight', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'teleportLabyrinth',
      description: 'Dungeon secret (Teleportation Labyrinth, floor 40). Kishirika Kishirisu, the Demon Empress, got lost down here again and pays her way out with an eye: you see a second into the future.',
      source: { type: 'dungeon', dungeon: 'teleportLabyrinth' }, active: null, passive: { foresight: 1, playerEvasion: 0.06, accuracy: 0.12, analysisPct: 0.15 }, slottable: false,
      upgrade: { base: 3e9, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks', 'Evasive enemies'], restrictions: ['Dungeon secret'] })
  });

  /* ---------- Enemies ---------- */
  const counter = { chance: 0.25, mult: 1.6 };
  Object.assign(MD.data.enemies, {
    terminateBoar: { id: 'terminateBoar', name: 'Terminate Boar', kind: 'beast', icon: '🐗', desc: 'A boar the size of a cart. Adventurers in Fittoa learn its name early — usually the hard way.',
      hp: 70, atk: 7.5, def: 9, interval: 1.6, element: 'physical', xp: 560, essence: 720, affinity: { fire: 1.3 }, traits: { charge: { name: 'Terminate Charge', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 9,
      absorb: { mana: 50, conditions: [], grants: [], items: { magicStone: [1, 1] } }, hidden: 'Interrupt the charge. Weak to fire.' },
    fittoaBandit: { id: 'fittoaBandit', name: 'Fittoa Looter', kind: 'sapient', icon: '🗡', desc: 'After the Displacement, the ruins of Fittoa filled with people looking for what was left.',
      hp: 70, atk: 8.5, def: 7, interval: 1.2, element: 'physical', xp: 520, essence: 700, affinity: {}, traits: { thief: { pct: 0.02 }, evasion: 0.1 }, analysisRate: 10,
      absorb: { mana: 40, conditions: [], grants: [], items: { swordScroll: [0, 1] } }, hidden: 'Kill it before it steals.' },
    calamityWisp: { id: 'calamityWisp', name: 'Mana Calamity Wisp', kind: 'beast', icon: '✴', desc: 'A knot of mana left over from the Displacement. Touch it and you might end up on another continent.',
      hp: 65, atk: 10, def: 5, interval: 1.4, element: 'arcane', xp: 540, essence: 720, affinity: { arcane: 0.5, holy: 1.3 }, traits: { charge: { name: 'Displacement Flare', every: 3, windup: 2.2, mult: 2.6, erase: true } }, analysisRate: 9,
      absorb: { mana: 80, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { magicStone: [1, 2] } }, hidden: 'Interrupt the flare or lose your buffs.' },
    rockTurtle: { id: 'rockTurtle', name: 'Rock Turtle', kind: 'beast', icon: '🐢', desc: 'Demon Continent fauna: a turtle with a boulder for a shell. Adventurers eat them. Slowly.',
      hp: 75, atk: 5, def: 18, interval: 2.0, element: 'physical', xp: 600, essence: 780, affinity: { water: 1.3 }, traits: { regen: 0.008 }, analysisRate: 8,
      absorb: { mana: 60, conditions: [], grants: [], items: { magicStone: [1, 1] } }, hidden: 'Armour: use pierce and magic.' },
    acidWolf: { id: 'acidWolf', name: 'Acid Wolf', kind: 'beast', icon: '🐺', desc: 'Demon Continent wolves that spit acid. They hunt in packs across the wasteland.',
      hp: 65, atk: 8.5, def: 6, interval: 1.1, element: 'poison', xp: 560, essence: 740, affinity: { fire: 1.2 }, traits: {}, analysisRate: 10,
      absorb: { mana: 40, conditions: [], grants: [], items: { wolfFang: [1, 2] } }, hidden: 'Fast. Poison resistance helps.' },
    demonMage: { id: 'demonMage', name: 'Demon Continent Mage', kind: 'sapient', icon: '🧙', desc: 'A demon adventurer who casts without chanting. Great Sage watches how — that is not supposed to be possible.',
      hp: 60, atk: 9.5, def: 6, interval: 1.6, element: 'arcane', xp: 600, essence: 800, affinity: {}, traits: { charge: { name: 'Chantless Fireball', every: 3, windup: 1.6, mult: 2.8 } }, analysisRate: 9,
      absorb: NEVER('A person, not prey. Great Sage studies their casting instead.'), copy: { ability: 'chantlessMagic', analysis: 100 }, drops: [{ item: 'magicStone', chance: 0.4 }], hidden: 'Short wind-up: interrupt early.' },
    treant: { id: 'treant', name: 'Treant', kind: 'beast', icon: '🌳', desc: 'A tree of the Great Forest that walks. Very slowly, until it does not.',
      hp: 85, atk: 6, def: 12, interval: 2.0, element: 'physical', xp: 640, essence: 820, affinity: { fire: 1.6 }, traits: { regen: 0.01 }, analysisRate: 8,
      absorb: { mana: 60, conditions: [], grants: [], items: { treantHeart: [1, 1] } }, hidden: 'Burn it — it regenerates.' },
    doldiaWarrior: { id: 'doldiaWarrior', name: 'Doldia Warrior', kind: 'sapient', icon: '🐈', desc: 'A beastfolk warrior of the Great Forest. They do not like humans who wander into their villages.',
      hp: 55, atk: 6.5, def: 8, interval: 1.2, element: 'sonic', xp: 620, essence: 820, affinity: {}, traits: { evasion: 0.15, charge: { name: 'Voice of the Beast', every: 4, windup: 1.8, mult: 2.4 } }, analysisRate: 9,
      absorb: NEVER('A person, not prey.'), drops: [{ item: 'wolfFang', chance: 0.5 }, { item: 'treantHeart', chance: 0.2 }], hidden: 'Evasive — bring accuracy.' },
    swordGodDisciple: { id: 'swordGodDisciple', name: 'Sword God Style Swordsman', kind: 'sapient', icon: '⚔', desc: 'An advanced student of the Sword God Style: attack first, attack fastest.',
      hp: 50, atk: 8, def: 7, interval: 1.0, element: 'physical', xp: 660, essence: 860, affinity: {}, traits: { firstStrike: true, evasion: 0.12 }, analysisRate: 9,
      absorb: NEVER('A swordsman. Great Sage studies the style instead.'), copy: { ability: 'lightSword', analysis: 100 }, drops: [{ item: 'swordScroll', chance: 0.5 }], hidden: 'Strikes first and fast. Defence and evasion.' },
    redWyrm: { id: 'redWyrm', name: 'Red Wyrm', kind: 'beast', icon: '🐉', desc: 'The Red Dragon\'s Upper Jaw is their mountain. Whole adventuring parties go up; bones come down.',
      hp: 60, atk: 4.5, def: 14, interval: 1.8, element: 'fire', xp: 760, essence: 980, affinity: { water: 1.4, fire: 0.3 }, traits: { charge: { name: 'Wyrm Breath', every: 3, windup: 2.4, mult: 3.4 } }, analysisRate: 7,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'redWyrmBreath', req: 8 }], items: { wyrmScale: [1, 2], magicStone: [1, 1] } }, hidden: 'Water hurts it. Resist fire, interrupt the breath.' },
    waterGodDisciple: { id: 'waterGodDisciple', name: 'Water God Style Swordsman', kind: 'sapient', icon: '🌊', desc: 'A Water God Style swordsman. Attack him with a sword and you will be the one who bleeds.',
      hp: 60, atk: 6, def: 9, interval: 1.6, element: 'water', xp: 700, essence: 900, affinity: {}, traits: { counter }, analysisRate: 8,
      absorb: NEVER('A swordsman. Great Sage studies the style instead.'), copy: { ability: 'waterGodFlow', analysis: 100 }, drops: [{ item: 'swordScroll', chance: 0.5 }], hidden: 'Counters basic attacks — use skills and magic.' },
    badigadi: { id: 'badigadi', name: 'Badigadi, the Immortal Demon King', kind: 'sapient', icon: '😈', boss: true, desc: 'Boss. Six arms, a laugh like a landslide, and a body that will not stay dead. He just wants a good fight.',
      hp: 85, atk: 3.5, def: 13, interval: 1.5, element: 'physical', xp: 40000, essence: 160000, affinity: { holy: 1.3 }, traits: { possession: { times: 3, hpPct: 0.2 }, regen: 0.004, charge: { name: 'Six-Armed Crush', every: 4, windup: 2.6, mult: 4.2 } }, analysisRate: 5,
      absorb: NEVER('An immortal Demon King. Even Predator cannot finish swallowing him.'), drops: [{ item: 'wyrmScale', chance: 1, n: 3 }], hidden: 'Comes back 3× unless fully analysed. Interrupt the crush.' },
    // The White Space (secret zone)
    hitogamiApostle: { id: 'hitogamiApostle', name: 'Apostle of the Human-God', kind: 'sapient', icon: '🎭', desc: 'Someone who listens to the smiling voice in the white dream. He knows what you will do next.',
      hp: 50, atk: 6.5, def: 8, interval: 1.3, element: 'arcane', xp: 720, essence: 940, affinity: {}, traits: { firstStrike: true, unseen: true, charge: { name: 'Foretold Strike', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: NEVER('A person — and someone else\'s pawn.'), copy: { ability: 'humanGodAdvice', analysis: 100 }, drops: [{ item: 'magicStone', chance: 0.5 }], hidden: 'Unseen attacks until analysed; strikes first.' },
    whiteEcho: { id: 'whiteEcho', name: 'Echo in the White', kind: 'beast', icon: '☁', desc: 'A shape in the white void. It looks a lot like you, twenty years older.',
      hp: 60, atk: 9, def: 7, interval: 1.4, element: 'arcane', xp: 700, essence: 920, affinity: { holy: 1.4 }, traits: { fearAura: { every: 6, dur: 1.2 } }, analysisRate: 8,
      absorb: { mana: 70, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { magicStone: [2, 2] } }, hidden: 'Fear aura: mind protection helps.' },
    // Raids
    displacementWisp: { id: 'displacementWisp', name: 'Displacement Surge', kind: 'beast', icon: '✴', raid: true, desc: 'The mana of the incident, still raging around its centre.',
      hp: 60, atk: 6, def: 6, interval: 1.3, element: 'arcane', xp: 1000, essence: 1800, affinity: { holy: 1.3 }, traits: { charge: { name: 'Teleport Flare', every: 3, windup: 2.0, mult: 2.6, erase: true } }, analysisRate: 10, absorb: null, hidden: 'Interrupt the flares.' },
    displacementCore: { id: 'displacementCore', name: 'The Displacement Core', kind: 'beast', icon: '🌀', raid: true, boss: true, desc: 'The heart of the Fittoa Displacement Incident: a sphere of light that threw a whole region across the world.',
      hp: 335, atk: 4.5, def: 10, interval: 1.6, element: 'arcane', xp: 45000, essence: 220000, affinity: { holy: 1.4 }, traits: { aura: { element: 'arcane', dps: 0.06 }, deadline: { sec: 100, text: 'The light swallows you — you wake up on another continent.' }, charge: { name: 'Mana Calamity', every: 4, windup: 2.6, mult: 4.5, erase: true } }, analysisRate: 5, absorb: null,
      hidden: '100 seconds. Burst it; interrupt the calamity.' },
    apostleRaid: { id: 'apostleRaid', name: 'Apostle of the Human-God', kind: 'sapient', icon: '🎭', raid: true, desc: 'The Human-God sends his pawns first. They know your moves.',
      hp: 45, atk: 4, def: 9, interval: 1.3, element: 'arcane', xp: 1200, essence: 2000, affinity: {}, traits: { firstStrike: true, charge: { name: 'Foretold Strike', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 9, absorb: null, hidden: 'They strike first.' },
    orsted: { id: 'orsted', name: 'Orsted, the Dragon God', kind: 'sapient', icon: '🐉', raid: true, boss: true, desc: 'The strongest being in the world, cursed so that everyone fears and hates him. He fights barehanded to save his mana — and still wins.',
      hp: 125, atk: 3, def: 14, interval: 1.2, element: 'physical', xp: 60000, essence: 320000, affinity: {}, traits: { fearAura: { every: 5, dur: 1.5 }, counter: { chance: 0.3, mult: 2 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Dragon God\'s Divine Art', every: 4, windup: 2.2, mult: 5.5 } }, analysisRate: 4, absorb: null,
      hidden: 'The curse: fear aura (mind protection). Water God counters basic attacks. Interrupt the Divine Art; he enrages below 30%.' }
  });

  /* ---------- The realm ---------- */
  MD.data.realms.mushoku = {
    id: 'mushoku', name: 'Mushoku Tensei', order: 7, implemented: true, towerFrom: 100,
    tagline: 'This time, I will live my life without regrets.',
    desc: 'The Six-Faced World. A region has just vanished in a flash of light and its people are scattered across every continent. Magic has ranks, swords have styles, and a god smiles in your dreams.',
    unlock: [{ type: 'raid', raid: 'grailCorruption' }],
    modifiers: [{ id: 'chantless', name: 'Chantless Magic', desc: 'Here magic needs no incantation: abilities cost 30% less mana and mana regenerates 50% faster. Water God Style swordsmen parry basic attacks — magic gets through.' }],
    zones: [
      { id: 'fittoaRuins', name: 'Fittoa Ruins', desc: 'Buena Village and the fields around it, emptied by the Displacement. Only monsters and looters are left.', mult: 470,
        pool: [{ enemy: 'terminateBoar', w: 3 }, { enemy: 'fittoaBandit', w: 2 }, { enemy: 'calamityWisp', w: 2 }], killsToClear: 90, boss: null },
      { id: 'demonContinent', name: 'Demon Continent', desc: 'Rikarisu and the wasteland around it. Mages cast without chanting here, and the food is rock turtle.', mult: 510,
        pool: [{ enemy: 'rockTurtle', w: 3 }, { enemy: 'acidWolf', w: 3 }, { enemy: 'demonMage', w: 2 }], killsToClear: 100, boss: null },
      { id: 'greatForest', name: 'The Great Forest', desc: 'Endless trees, the rainy season, and the beastfolk villages of the Doldia.', mult: 550,
        pool: [{ enemy: 'treant', w: 3 }, { enemy: 'doldiaWarrior', w: 2 }, { enemy: 'swordGodDisciple', w: 2 }], killsToClear: 110, boss: null },
      { id: 'redWyrmMountains', name: 'Red Dragon\'s Upper Jaw', desc: 'The mountain pass of the Red Wyrms. A Demon King with six arms is waiting at the top, laughing.', mult: 600,
        pool: [{ enemy: 'redWyrm', w: 3 }, { enemy: 'waterGodDisciple', w: 2 }], killsToClear: 120, boss: 'badigadi' },
      { id: 'whiteSpace', name: 'The White Space', desc: 'An endless white void. Someone with a blurred face is smiling at you.', mult: 580,
        secret: [{ type: 'analysis', enemy: 'calamityWisp', value: 100 }], secretHint: 'The Displacement was no accident. Somebody wanted it. (Fully analyse a Mana Calamity Wisp.)',
        pool: [{ enemy: 'hitogamiApostle', w: 3 }, { enemy: 'whiteEcho', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('mushoku');
  MD.data.epSources.boss.badigadi = 18;

  /* ---------- Raids ---------- */
  Object.assign(MD.data.raids, {
    displacement: { id: 'displacement', realm: 'mushoku', name: 'The Displacement Incident', icon: '🌀',
      desc: 'Go back to the moment Fittoa vanished. Fight through the surge to the core of the light — before it throws you across the world.',
      unlock: [{ type: 'boss', enemy: 'badigadi' }], key: 'calamityCompass', mult: 640,
      phases: [
        { name: 'The Surge', enemy: 'displacementWisp', waves: 5, briefing: 'Five waves of raw displacement mana. Interrupt the flares or lose your buffs.' },
        { name: 'The Core', enemy: 'displacementCore', waves: 1, briefing: '100 seconds before it teleports you away. Arcane aura; interrupt Mana Calamity (×4.5).' }
      ],
      exclusive: { abilities: ['stoneCannon'], equipment: ['paulSword'] },
      repeat: { items: { magicStone: [3, 5], swordScroll: [1, 2] }, fragments: 34 } },
    dragonGod: { id: 'dragonGod', realm: 'mushoku', name: 'Orsted, the Dragon God', icon: '🐉',
      desc: 'The Human-God says Orsted is your enemy. Orsted says the Human-God is lying. Only one of them will fight you himself.',
      unlock: [{ type: 'raid', raid: 'displacement' }], key: 'dragonGodSummons', mult: 740,
      phases: [
        { name: 'The Apostles', enemy: 'apostleRaid', waves: 3, briefing: 'Three of the Human-God\'s pawns. They strike first.' },
        { name: 'The Dragon God', enemy: 'orsted', waves: 1, briefing: 'His curse makes you afraid (mind protection). Water God Style counters basic attacks. Interrupt the Divine Art; enrages below 30%.' }
      ],
      exclusive: { abilities: ['disturbMagic'], equipment: ['magicArmor'] },
      repeat: { items: { dragonGodScale: [1, 2], wyrmScale: [2, 3] }, fragments: 38 } }
  });

  /* ---------- Dungeon ---------- */
  MD.data.dungeons.teleportLabyrinth = { id: 'teleportLabyrinth', realm: 'mushoku', name: 'The Teleportation Labyrinth', icon: '🌀',
    desc: 'The deadliest labyrinth on the Begaritt continent. Every few steps a circle throws you somewhere else; at the bottom, something made of crystal is guarded by a Hydra.',
    unlock: [{ type: 'boss', enemy: 'badigadi' }], baseMult: 500, growth: 1.05, relic: 'zenithCrystal',
    secret: { floor: 40, ability: 'demonEye', hint: 'A very small Demon Empress is lost on a deep floor. Again.' },
    deep: { floor: 100, equip: 'aquaHeartia', hint: 'A staff that once belonged to a water mage of the Migurd tribe waits at the very bottom.' } };

  /* ---------- Gear ---------- */
  Object.assign(MD.data.equipment, {
    migurdPendant: { id: 'migurdPendant', name: 'Migurd Pendant', slot: 'accessory', rarity: 'unique', realm: 'mushoku', source: 'craft',
      desc: 'A Migurd tribe pendant — a teacher\'s farewell gift. Demons who see it treat you as a friend.', mods: { manaPct: 0.25, manaRegenPct: 0.2, luck: 5 } },
    wyrmscaleMail: { id: 'wyrmscaleMail', name: 'Wyrmscale Mail', slot: 'armor', rarity: 'legend', realm: 'mushoku', source: 'craft',
      desc: 'Armour of Red Wyrm scales. Fire slides off; so do most swords.', mods: { hpPct: 0.25, defPct: 0.2, resist: { fire: 0.3, physical: 0.1 } } },
    paulSword: { id: 'paulSword', name: 'Paul\'s Sword', slot: 'weapon', rarity: 'legend', realm: 'mushoku', source: 'raid', raidOnly: 'displacement',
      desc: 'Raid-exclusive. The sword of a swordsman who mastered all three styles — Sword God, Water God and North God — at Advanced rank, and never stopped looking for his family.', mods: { atkPct: 0.3, crit: 0.06, accuracy: 0.1, playerEvasion: 0.03 } },
    magicArmor: { id: 'magicArmor', name: 'Magic Armor Version One', slot: 'armor', rarity: 'god', realm: 'mushoku', source: 'raid', raidOnly: 'dragonGod',
      desc: 'Raid-exclusive. Zanoba and Cliff built it to let a mage survive a fist fight with the Dragon God. It drinks mana — and it works.', mods: { hpPct: 0.4, atkPct: 0.15, defPct: 0.25, manaPct: -0.1, speedPct: -0.04 } },
    zenithCrystal: { id: 'zenithCrystal', name: 'Mana Crystal Shard', slot: 'artifact', rarity: 'legend', realm: 'mushoku', source: 'dungeon', dungeonOnly: 'teleportLabyrinth',
      desc: 'Dungeon relic (Teleportation Labyrinth). A splinter of the crystal at the bottom of the labyrinth. It feels faintly warm, like someone is inside.', mods: { manaPct: 0.3, regenPct: 0.003, hpPct: 0.1 } },
    aquaHeartia: { id: 'aquaHeartia', name: 'Aqua Heartia', slot: 'weapon', rarity: 'god', realm: 'mushoku', source: 'dungeon', dungeonOnly: 'teleportLabyrinth',
      desc: 'Dungeon secret (Teleportation Labyrinth, floor 100). The staff given to a water mage for coming of age: a great magic stone that amplifies every spell. Carved very small near the grip, in a familiar hand: ROXY IS GOD.', mods: { abilityDmgPct: 0.3, manaPct: 0.3, manaCostPct: 0.1, resist: { water: 0.2 } } }
  });
  Object.assign(MD.data.recipes, {
    calamityCompass: { out: { item: 'calamityCompass' }, cost: { magicStone: 14, swordScroll: 4, essence: 4e9 }, discover: [{ type: 'boss', enemy: 'badigadi' }] },
    dragonGodSummons: { out: { item: 'dragonGodSummons' }, cost: { magicStone: 18, wyrmScale: 8, essence: 6e9 }, discover: [{ type: 'raid', raid: 'displacement' }] },
    migurdPendant: { out: { equip: 'migurdPendant' }, cost: { magicStone: 10, treantHeart: 3, essence: 2.5e9 }, discover: [{ type: 'realm', realm: 'mushoku' }] },
    wyrmscaleMail: { out: { equip: 'wyrmscaleMail' }, cost: { wyrmScale: 10, magicStone: 6, essence: 4e9 }, discover: [{ type: 'analysis', enemy: 'redWyrm', value: 100 }] }
  });

  /* ---------- Material upgrades ---------- */
  Object.assign(MD.data.upgrades, {
    magicStoneInfusion: { id: 'magicStoneInfusion', name: 'Magic Stone Infusion', group: 'material', realm: 'mushoku', desc: 'Every magic item of the Six-Faced World runs on magic stones. So, now, do you.',
      cost: { item: 'magicStone', base: 3, growth: 1.12 }, perLevel: { abilityDmgPct: 0.03, manaPct: 0.02 }, maxLevel: 60 },
    swordStyleStudy: { id: 'swordStyleStudy', name: 'Three Great Styles', group: 'material', realm: 'mushoku', desc: 'Sword God, Water God, North God: a little of each, Paul-style.',
      cost: { item: 'swordScroll', base: 3, growth: 1.135 }, perLevel: { crit: 0.01, accuracy: 0.015, playerEvasion: 0.003 }, maxLevel: 60 }
  });

  /* ---------- Research (realm one-time + repeatable) ---------- */
  Object.assign(MD.data.research, {
    chantlessStudy: { id: 'chantlessStudy', name: 'Chantless Casting', group: 'realm', realm: 'mushoku', sage: 12, cost: 110000, time: 3000, req: ['worldLine5'], needs: [{ type: 'realm', realm: 'mushoku' }], mods: { manaCostPct: 0.1, cooldownPct: 0.03 },
      desc: 'Mushoku Tensei. Great Sage rebuilds magic without the incantation: abilities cost 10% less mana and cool down 3% faster, in every realm.' },
    magicRankTheory: { id: 'magicRankTheory', name: 'Magic Rank Theory', group: 'repeat', realm: 'mushoku', sage: 12, cost: 150000, time: 2400, req: ['chantlessStudy'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { manaPct: 0.05, abilityDmgPct: 0.02 },
      desc: 'Repeatable (Mushoku Tensei). Beginner, Intermediate, Advanced, Saint, King, Emperor, God — one more step: +5% max mana and +2% ability damage per level.' }
  });

  /* ---------- Technology ---------- */
  MD.data.techNodes.magicStoneEngine = { name: 'Magic Stone Engine', icon: '🔮', tier: 3, realms: ['mushoku', 'konosuba', 'overlord'], req: ['manaBattery'], min: 120,
    cost: { research: 250000, essence: 2e9, magicStone: 20, manaBattery: 3 }, out: { mods: { manaRegenPct: 0.25, abilityDmgPct: 0.05 } },
    desc: 'Magic stones from the Six-Faced World in a mana-battery housing: a generator for every spell you cast. Permanent.' };

  /* ---------- Trade, kitchen ---------- */
  MD.data.caravanRoutes.mushoku = { name: 'Rikarisu', icon: '🔮', min: 100, risk: 0.2, danger: 'a Terminate Boar' };
  for (const it of ['magicStone', 'wyrmScale', 'swordScroll', 'treantHeart']) MD.data.tradeGoods[it] = { realm: 'mushoku', base: 2.5e9 };
  Object.assign(MD.data.ingredients, { treantHeart: 'hearty', wyrmScale: 'spicy', magicStone: 'arcane', dragonGodScale: 'lucky' });
  MD.data.tradeGoods.dragonGodScale = { realm: 'mushoku', base: 2e10 }; // rare raid material: worth a lot at market
})(window.MD);

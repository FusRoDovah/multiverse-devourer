/* data/gachiakuta.js — the realm Gachiakuta (pure data). Lore: Kei Urana's manga.
   The Sphere floats above; the Pit below is where everyone dumps their trash — and their criminals. Trash Beasts form from
   Anima (accumulated thoughts and feelings) and regenerate; only Givers with Vital Instruments (Jinki: objects awakened by
   long love and use) can truly hurt them. Realm rule "Vital Instruments": everything you have used for a long time is
   stronger here (+3% power per mastery level). New trait `trashBeast`: plain basic attacks deal only half damage. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  Object.assign(MD.data.items, {
    scrapMetal: { id: 'scrapMetal', name: 'Pit Scrap', icon: '🔩', desc: 'Junk from the Pit. Rudo can see the value in it. Everyone else sees junk.' },
    animaShard: { id: 'animaShard', name: 'Anima Shard', icon: '💚', desc: 'Crystallised feelings left in thrown-away things. Trash Beasts are made of it.' },
    trashCore: { id: 'trashCore', name: 'Trash Beast Core', icon: '🗑', desc: 'The heart of a Trash Beast. Cleaners turn them in for pay.' },
    raiderIntel: { id: 'raiderIntel', name: 'Raider Intel', icon: '📁', desc: 'Raid key: where the Raiders keep their experiment. Consumed on entry.' },
    zodylMap: { id: 'zodylMap', name: 'Map to Zodyl', icon: '🧥', desc: 'Raid key: the Raiders\' leader, and his Watchman coat. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    electricHair: base({ id: 'electricHair', name: 'Electrified Hair', rarity: 'extra', category: 'magical', element: 'lightning',
      description: 'Noerde\'s comb makes her hair sharp and electric. Great Sage copied the trick. Slimes do not have hair. It works anyway.',
      source: { type: 'copy', enemy: 'noerde' }, active: { kind: 'damage', cost: 18, cooldown: 8, mult: 1.2, hits: 5, element: 'lightning', statuses: [{ id: 'stun', dur: 0.5 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    neurotoxinClaws: base({ id: 'neurotoxinClaws', name: 'Neurotoxin Claws', rarity: 'unique', category: 'physical', element: 'poison',
      description: 'Jabber\'s Jinki: claws that inject a neurotoxin. He likes strong opponents. He likes them less after this.',
      source: { type: 'copy', enemy: 'jabber' }, active: { kind: 'damage', cost: 20, cooldown: 8, mult: 2, hits: 3, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.9 }, { id: 'weaken', dur: 4 }], tags: ['dot'] },
      passive: null, slottable: true, upgrade: { base: 4e11, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'], restrictions: [] }),
    trashRegen: base({ id: 'trashRegen', name: 'Anima Regeneration', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a Trash Beast\'s Anima: you knit yourself back together from the feelings in the junk around you.',
      source: { type: 'absorb', enemy: 'trashHound' }, active: null, passive: { regenPct: 0.006, hpPct: 0.06 }, slottable: false,
      upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: ['Attrition'], restrictions: [] }),
    sixArms: base({ id: 'sixArms', name: 'Six Arms', rarity: 'extra', category: 'passive', element: null,
      description: 'Bundus\'s Jinki gives him six arms. Great Sage worked out how to give you some too. Metaphorically.',
      source: { type: 'copy', enemy: 'bundus' }, active: null, passive: { speedPct: 0.1, atkPct: 0.06 }, slottable: false,
      upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    umbreaker: base({ id: 'umbreaker', name: 'Umbreaker', rarity: 'unique', category: 'defensive', element: 'physical',
      description: 'Raid-exclusive. Enjin\'s umbrella: open it and nothing gets through; close it and it hits like a truck.',
      source: { type: 'raid', raid: 'artificialBeast' }, active: { kind: 'damage', cost: 22, cooldown: 9, mult: 5, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], selfStatuses: [{ id: 'evade', dur: 4 }], tags: ['interrupt'] },
      passive: { defPct: 0.1 }, slottable: true, upgrade: { base: 1.2e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    giveLife: base({ id: 'giveLife', name: 'Give Life', rarity: 'unique', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. Rudo\'s power: wake up what the world threw away. A pipe, a nail gun, a talisman — every one of them fights for you at once.',
      source: { type: 'raid', raid: 'zodyl' }, active: { kind: 'damage', cost: 36, cooldown: 16, mult: 2.2, hits: 7, element: 'arcane', statuses: [], tags: ['burst'] },
      passive: { abilityDmgPct: 0.08, masteryPct: 0.1 }, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: ['Everything that underestimates trash'], restrictions: ['Raid-exclusive'] }),
    tokushin: base({ id: 'tokushin', name: 'Tokushin', rarity: 'unique', category: 'control', element: 'arcane', dungeonOnly: 'trashMountain',
      description: 'Dungeon secret (The Trash Mountain, floor 40). Tamsy\'s distaff: it binds the enemy and spins it until it stops struggling.',
      source: { type: 'dungeon', dungeon: 'trashMountain' }, active: { kind: 'status', cost: 18, cooldown: 12, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }, { id: 'slow', dur: 6 }, { id: 'armorBreak', dur: 6 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 1.2e12, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks', 'Armour'], restrictions: ['Dungeon secret'] })
  });

  const tb = { trashBeast: true };
  Object.assign(MD.data.enemies, {
    trashling: { id: 'trashling', name: 'Trash Beast (Small)', kind: 'beast', icon: '🗑', desc: 'A Trash Beast the size of a dog, made of junk and somebody\'s grudge. It grows back.',
      hp: 16.1, atk: 1.61, def: 9, interval: 1.1, element: 'poison', xp: 12000, essence: 20000, affinity: { fire: 1.2 }, traits: Object.assign({ regen: 0.002 }, tb), analysisRate: 10,
      absorb: { mana: 120, conditions: [], grants: [], items: { trashCore: [0, 1], animaShard: [1, 1] } }, hidden: 'Trash Beast: basic attacks do half damage. Use skills.' },
    scavenger: { id: 'scavenger', name: 'Pit Scavenger', kind: 'sapient', icon: '🧤', desc: 'Someone who lives off what falls from the Sphere. They do not like competition.',
      hp: 15.7, atk: 1.57, def: 9, interval: 1.2, element: 'physical', xp: 12000, essence: 20000, affinity: {}, traits: { thief: { pct: 0.02 } }, analysisRate: 10,
      absorb: NEVER('A person of the Pit.'), drops: [{ item: 'scrapMetal', chance: 0.8 }], hidden: 'Thief.' },
    trashHound: { id: 'trashHound', name: 'Trash Beast (Hound)', kind: 'beast', icon: '🐕', desc: 'A pack-hunting Trash Beast that smells Anima on you.',
      hp: 16.1, atk: 1.61, def: 9, interval: 0.9, element: 'poison', xp: 12200, essence: 20200, affinity: { fire: 1.2 }, traits: Object.assign({ regen: 0.002, evasion: 0.12 }, tb), analysisRate: 9,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'trashRegen', req: 10 }], items: { animaShard: [1, 2] } }, hidden: 'Trash Beast; evasive.' },
    sludgeBeast: { id: 'sludgeBeast', name: 'Sludge Beast', kind: 'beast', icon: '🟤', desc: 'A Trash Beast made of everything that leaked out of the Sphere\'s pipes.',
      hp: 16.3, atk: 1.63, def: 12, interval: 1.6, element: 'poison', xp: 12400, essence: 20400, affinity: { fire: 1.4 }, traits: Object.assign({ regen: 0.003, aura: { element: 'poison', dps: 0.04 } }, tb), analysisRate: 9,
      absorb: { mana: 120, conditions: [], grants: [], items: { trashCore: [1, 1] } }, hidden: 'Trash Beast with a poison aura; burn it.' },
    raiderGrunt: { id: 'raiderGrunt', name: 'Raider', kind: 'sapient', icon: '💀', desc: 'One of Zodyl\'s Raiders. They hunt Givers and steal Vital Instruments.',
      hp: 15.7, atk: 1.57, def: 10, interval: 1.2, element: 'physical', xp: 12500, essence: 20600, affinity: {}, traits: { charge: { name: 'Jinki Ambush', every: 4, windup: 2.0, mult: 3.4 } }, analysisRate: 9,
      absorb: NEVER('A person.'), drops: [{ item: 'scrapMetal', chance: 0.5 }], hidden: 'Interrupt the ambush.' },
    noerde: { id: 'noerde', name: 'Noerde', kind: 'sapient', icon: '💇', desc: 'A Raider whose comb turns her hair into electrified blades.',
      hp: 15.7, atk: 1.57, def: 10, interval: 1.1, element: 'lightning', xp: 12800, essence: 21000, affinity: {}, traits: { evasion: 0.12, charge: { name: 'Razor Hair', every: 3, windup: 1.8, mult: 3.4 } }, analysisRate: 8,
      absorb: NEVER('A Raider.'), copy: { ability: 'electricHair', analysis: 100 }, drops: [{ item: 'animaShard', chance: 0.4 }], hidden: 'Interrupt the razor hair.' },
    bundus: { id: 'bundus', name: 'Bundus', kind: 'sapient', icon: '🦾', desc: 'A Raider with six arms, courtesy of his Jinki. He uses all of them.',
      hp: 15.7, atk: 1.57, def: 9, interval: 1.0, element: 'physical', xp: 13000, essence: 21400, affinity: {}, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 8,
      absorb: NEVER('A Raider.'), copy: { ability: 'sixArms', analysis: 100 }, drops: [{ item: 'scrapMetal', chance: 0.6 }], hidden: 'Enrages below 40%.' },
    jabber: { id: 'jabber', name: 'Jabber', kind: 'sapient', icon: '🔪', boss: true, desc: 'Boss. A Raider who lives for strong opponents. His claws carry a neurotoxin; his grin carries worse.',
      hp: 14.9, atk: 1.49, def: 11, interval: 1.0, element: 'poison', xp: 400000, essence: 2600000, affinity: {}, traits: { evasion: 0.15, enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Neurotoxin Rush', every: 4, windup: 2.0, mult: 6 } }, analysisRate: 4,
      absorb: NEVER('A Raider.'), copy: { ability: 'neurotoxinClaws', analysis: 100 }, drops: [{ item: 'animaShard', chance: 1, n: 3 }], hidden: 'Evasive; enrages below 40%. Interrupt the rush.' },
    // The Sphere (secret zone)
    sphereGuard: { id: 'sphereGuard', name: 'Sphere Guard', kind: 'sapient', icon: '🛡', desc: 'A guard of the floating city. To him you are tribesfolk, which is to say: trash.',
      hp: 15.7, atk: 1.57, def: 13, interval: 1.2, element: 'physical', xp: 13200, essence: 21800, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 8,
      absorb: NEVER('A guard.'), drops: [{ item: 'scrapMetal', chance: 0.5 }], hidden: 'Counters basic attacks.' },
    watchmanEcho: { id: 'watchmanEcho', name: 'Echo of the Watchman', kind: 'beast', icon: '👁', desc: 'Something guards the border between the Sphere and the Pit. You only ever see its echo.',
      hp: 15.7, atk: 1.57, def: 12, interval: 1.3, element: 'arcane', xp: 13400, essence: 22000, affinity: {}, traits: { unseen: true, fearAura: { every: 5, dur: 1.2 } }, analysisRate: 7,
      absorb: { mana: 140, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { animaShard: [2, 3] } }, hidden: 'Unseen attacks; fear aura.' },
    // Raids
    trashSwarm: { id: 'trashSwarm', name: 'Trash Beast Swarm', kind: 'beast', icon: '🗑', raid: true, desc: 'The Raiders let their failed experiments loose first.', hp: 19.5, atk: 1.95, def: 11, interval: 1.0, element: 'poison', xp: 18000, essence: 30000, affinity: {}, traits: Object.assign({ regen: 0.002 }, tb), analysisRate: 9, absorb: null, hidden: 'Trash Beasts: skills only.' },
    artificialBeast: { id: 'artificialBeast', name: 'The Artificial Trash Beast', kind: 'beast', icon: '🧟', raid: true, boss: true, desc: 'The Raiders\' masterpiece, built around a Watchman artifact. It is very large and very angry.',
      hp: 20.9, atk: 2.09, def: 16, interval: 1.4, element: 'poison', xp: 600000, essence: 4000000, affinity: { fire: 1.2 }, traits: Object.assign({ regen: 0.002, aura: { element: 'poison', dps: 0.05 }, charge: { name: 'Junk Avalanche', every: 4, windup: 2.6, mult: 7 } }, tb), analysisRate: 3, absorb: null,
      hidden: 'Trash Beast: basic attacks halved. Poison aura. Interrupt the avalanche.' },
    raiderElite: { id: 'raiderElite', name: 'Raider Elite', kind: 'sapient', icon: '💀', raid: true, desc: 'Zodyl\'s inner circle.', hp: 19, atk: 1.9, def: 12, interval: 1.1, element: 'physical', xp: 18000, essence: 30000, affinity: {}, traits: { evasion: 0.12 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' },
    zodylBoss: { id: 'zodylBoss', name: 'Zodyl Typhon', kind: 'sapient', icon: '🧥', raid: true, boss: true, desc: 'The Raiders\' leader, in a Watchman Series coat. He thinks the world deserves to be thrown away.',
      hp: 19.8, atk: 1.98, def: 18, interval: 1.0, element: 'arcane', xp: 900000, essence: 6000000, affinity: {}, traits: { barrier: { minMult: 3 }, counter: { chance: 0.25, mult: 2 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Watchman\'s Judgement', every: 4, windup: 2.6, mult: 8, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit). Counters basic attacks. Interrupt the Judgement or lose your buffs.' }
  });

  MD.data.realms.gachiakuta = {
    id: 'gachiakuta', name: 'Gachiakuta', order: 14, implemented: true, towerFrom: 160,
    tagline: 'One person\'s trash is another\'s treasure.',
    desc: 'Below the floating Sphere lies the Pit, where everyone dumps their trash — and their criminals. Trash Beasts rise from the junk; Cleaners fight them with the things they love.',
    unlock: [{ type: 'raid', raid: 'beingX' }],
    modifiers: [{ id: 'jinki', name: 'Vital Instruments', desc: 'What you have loved and used for a long time is stronger here: +3% power per mastery level of each ability. Trash Beasts regenerate and take only half damage from basic attacks.' }],
    zones: [
      { id: 'pitEdge', name: 'The Edge of the Pit', desc: 'A wasteland of junk under a sky that is someone else\'s floor.', mult: 2300,
        pool: [{ enemy: 'trashling', w: 3 }, { enemy: 'scavenger', w: 2 }], killsToClear: 150, boss: null },
      { id: 'canalTown', name: 'The Canal Town', desc: 'A hidden town of the Pit, near the Cleaners\' headquarters. The canals are full of Trash Beasts.', mult: 2350,
        pool: [{ enemy: 'trashHound', w: 3 }, { enemy: 'sludgeBeast', w: 2 }], killsToClear: 160, boss: null },
      { id: 'noMansLand', name: 'No Man\'s Land', desc: 'Lawless ground between the towns. Raiders hunt Givers here.', mult: 2400,
        pool: [{ enemy: 'raiderGrunt', w: 3 }, { enemy: 'noerde', w: 2 }], killsToClear: 170, boss: null },
      { id: 'raiderHideout', name: 'The Raiders\' Hideout', desc: 'Where the Raiders keep what they steal. Jabber is waiting, grinning.', mult: 2500,
        pool: [{ enemy: 'bundus', w: 2 }, { enemy: 'raiderGrunt', w: 2 }, { enemy: 'trashHound', w: 1 }], killsToClear: 180, boss: 'jabber' },
      { id: 'theSphere', name: 'The Sphere', desc: 'The floating city above the Pit. Clean streets, white walls, and people who threw you away.', mult: 2450,
        secret: [{ type: 'analysis', enemy: 'trashling', value: 100 }], secretHint: 'All this trash fell from somewhere. Look up. (Fully analyse a small Trash Beast.)',
        pool: [{ enemy: 'sphereGuard', w: 3 }, { enemy: 'watchmanEcho', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('gachiakuta');
  MD.data.epSources.boss.jabber = 32;

  Object.assign(MD.data.raids, {
    artificialBeast: { id: 'artificialBeast', realm: 'gachiakuta', name: 'The Artificial Trash Beast', icon: '🧟',
      desc: 'The Raiders built a Trash Beast around a Watchman artifact. The Cleaners are outnumbered. Enjin brought his umbrella.',
      unlock: [{ type: 'boss', enemy: 'jabber' }], key: 'raiderIntel', mult: 2600,
      phases: [
        { name: 'The Failed Experiments', enemy: 'trashSwarm', waves: 4, briefing: 'Trash Beasts: basic attacks do half damage. Use skills.' },
        { name: 'The Artificial Trash Beast', enemy: 'artificialBeast', waves: 1, briefing: 'Poison aura. Interrupt the Junk Avalanche (×7).' }
      ],
      exclusive: { abilities: ['umbreaker'], equipment: ['ripper'] },
      repeat: { items: { trashCore: [3, 5], animaShard: [2, 3] }, fragments: 92 } },
    zodyl: { id: 'zodyl', realm: 'gachiakuta', name: 'Zodyl Typhon', icon: '🧥',
      desc: 'The Raiders\' leader in his Watchman coat. He wants Rudo\'s gloves. He will settle for yours.',
      unlock: [{ type: 'raid', raid: 'artificialBeast' }], key: 'zodylMap', mult: 2700,
      phases: [
        { name: 'The Inner Circle', enemy: 'raiderElite', waves: 3, briefing: 'Evasive Raiders.' },
        { name: 'Zodyl Typhon', enemy: 'zodylBoss', waves: 1, briefing: 'Barrier: break it with a ×3 hit. Counters basic attacks. Interrupt the Watchman\'s Judgement or lose your buffs.' }
      ],
      exclusive: { abilities: ['giveLife'], equipment: ['watchmanGloves'] },
      repeat: { items: { animaShard: [3, 5], scrapMetal: [4, 6] }, fragments: 100 } }
  });

  MD.data.dungeons.trashMountain = { id: 'trashMountain', realm: 'gachiakuta', name: 'The Trash Mountain', icon: '⛰',
    desc: 'A mountain of everything the Sphere ever threw away. Dig deeper and the junk gets older — and angrier.',
    unlock: [{ type: 'boss', enemy: 'jabber' }], baseMult: 2350, growth: 1.05, relic: 'semiuGlasses',
    secret: { floor: 40, ability: 'tokushin', hint: 'A distaff is stuck in the junk, still spinning thread.' },
    deep: { floor: 100, equip: 'watchmanBoots', hint: 'At the bottom of the mountain: a pair of boots from the Watchman Series. They walk on their own.' } };

  Object.assign(MD.data.equipment, {
    cleanerUniform: { id: 'cleanerUniform', name: 'Cleaner\'s Uniform', slot: 'armor', rarity: 'legend', realm: 'gachiakuta', source: 'craft',
      desc: 'The Cleaners\' work clothes: gas-proof, junk-proof, Trash-Beast-proof (mostly).', mods: { hpPct: 0.3, resist: { poison: 0.3 }, defPct: 0.15 } },
    jinkiCharm: { id: 'jinkiCharm', name: 'Loved Keepsake', slot: 'accessory', rarity: 'legend', realm: 'gachiakuta', source: 'craft',
      desc: 'A little thing you have carried for a long time. In the Pit, that makes it a weapon.', mods: { masteryPct: 0.2, abilityDmgPct: 0.1 } },
    ripper: { id: 'ripper', name: 'Riyo\'s Ripper', slot: 'weapon', rarity: 'god', realm: 'gachiakuta', source: 'raid', raidOnly: 'artificialBeast',
      desc: 'Raid-exclusive. Riyo\'s scissors. They cut Trash Beasts, Raiders and the occasional bad attitude.', mods: { atkPct: 0.45, crit: 0.08, critMult: 0.4 } },
    watchmanGloves: { id: 'watchmanGloves', name: 'Watchman Gloves', slot: 'accessory', rarity: 'god', realm: 'gachiakuta', source: 'raid', raidOnly: 'zodyl',
      desc: 'Raid-exclusive. Rudo\'s gloves, from the Watchman Series: whatever they touch remembers it was once loved.', mods: { abilityDmgPct: 0.3, masteryPct: 0.25, atkPct: 0.15 } },
    semiuGlasses: { id: 'semiuGlasses', name: 'Semiu\'s Glasses', slot: 'accessory', rarity: 'legend', realm: 'gachiakuta', source: 'dungeon', dungeonOnly: 'trashMountain',
      desc: 'Dungeon relic (The Trash Mountain). A pair of glasses that show what someone is really like. Trash Beasts included.', mods: { analysisPct: 0.3, accuracy: 0.12, crit: 0.04 } },
    watchmanBoots: { id: 'watchmanBoots', name: 'Watchman Boots', slot: 'armor', rarity: 'god', realm: 'gachiakuta', source: 'dungeon', dungeonOnly: 'trashMountain',
      desc: 'Dungeon secret (The Trash Mountain, floor 100). Boots from the Watchman Series. You never have to stop moving again.', mods: { speedPct: 0.25, playerEvasion: 0.08, hpPct: 0.35, defPct: 0.2 } }
  });
  Object.assign(MD.data.recipes, {
    raiderIntel: { out: { item: 'raiderIntel' }, cost: { trashCore: 18, scrapMetal: 20, essence: 1e12 }, discover: [{ type: 'boss', enemy: 'jabber' }] },
    zodylMap: { out: { item: 'zodylMap' }, cost: { animaShard: 24, trashCore: 12, essence: 2e12 }, discover: [{ type: 'raid', raid: 'artificialBeast' }] },
    cleanerUniform: { out: { equip: 'cleanerUniform' }, cost: { scrapMetal: 20, trashCore: 6, essence: 3e13 }, discover: [{ type: 'realm', realm: 'gachiakuta' }] },
    jinkiCharm: { out: { equip: 'jinkiCharm' }, cost: { animaShard: 12, scrapMetal: 8, essence: 4e13 }, discover: [{ type: 'analysis', enemy: 'trashHound', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    animaTempering: { id: 'animaTempering', name: 'Anima Tempering', group: 'material', realm: 'gachiakuta', desc: 'Feelings left in junk, folded into your skills.',
      cost: { item: 'animaShard', base: 3, growth: 1.12 }, perLevel: { abilityDmgPct: 0.03, masteryPct: 0.01 }, maxLevel: 60 },
    scrapPlating: { id: 'scrapPlating', name: 'Scrap Plating', group: 'material', realm: 'gachiakuta', desc: 'Armour made from Pit scrap. It is ugly. It works.',
      cost: { item: 'scrapMetal', base: 4, growth: 1.12 }, perLevel: { defPct: 0.02, hpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    giverTraining: { id: 'giverTraining', name: 'Giver Training', group: 'realm', realm: 'gachiakuta', sage: 19, cost: 8e7, time: 3600, req: ['aerialDoctrine'], needs: [{ type: 'realm', realm: 'gachiakuta' }], mods: { masteryPct: 0.15, abilityDmgPct: 0.04 },
      desc: 'Gachiakuta. The Cleaners\' way: love your tools and they love you back. Abilities gain mastery 15% faster and deal 4% more damage everywhere.' },
    animaTheory: { id: 'animaTheory', name: 'Anima Theory', group: 'repeat', realm: 'gachiakuta', sage: 19, cost: 9e7, time: 2400, req: ['giverTraining'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { abilityDmgPct: 0.02, masteryPct: 0.02 },
      desc: 'Repeatable (Gachiakuta). Feelings are energy: +2% ability damage and +2% mastery gain per level.' }
  });
  MD.data.techNodes.jinkiForge = { name: 'Jinki Forge', icon: '🗑', tier: 3, realms: ['gachiakuta', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 180,
    cost: { research: 8e7, essence: 6e13, animaShard: 20, magisteelAlloy: 12 }, out: { mods: { masteryPct: 0.1, abilityDmgPct: 0.04 } },
    desc: 'Kaijin learns to forge things that can be loved into weapons. Faster mastery and stronger skills, permanently.' };
  MD.data.caravanRoutes.gachiakuta = { name: 'The Canal Town', icon: '🗑', min: 170, risk: 0.28, danger: 'a Trash Beast' };
  for (const it of ['scrapMetal', 'animaShard', 'trashCore']) MD.data.tradeGoods[it] = { realm: 'gachiakuta', base: 4e13 };
  Object.assign(MD.data.ingredients, { trashCore: 'cursed', animaShard: 'arcane', scrapMetal: 'crunchy' });
})(window.MD);

/* data/dragonball.js — the realm Dragon Ball (pure data). Lore: Dragon Ball / Dragon Ball Z (the manga).
   Red Ribbon Army, the Saiyans, Namek and Frieza, the Androids and Cell. Realm rule "Zenkai": a Saiyan comes back
   stronger from every beating — each defeat here gives a stack (+3% damage and HP in this realm, max 10). Reincarnation
   resets the stacks (a new body). Kaioken has recoil: it costs a slice of your own HP. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.zenkaiConfig = { max: 10, per: 0.03 };
  MD.data.statuses.zenkai = { name: 'Zenkai', icon: '💪', desc: 'Saiyan recovery: every defeat in Dragon Ball makes you stronger there.' };

  Object.assign(MD.data.items, {
    senzuBean: { id: 'senzuBean', name: 'Senzu Bean', icon: '🫘', desc: 'Korin grows them. One bean heals everything and fills you up for ten days.' },
    capsule: { id: 'capsule', name: 'Hoi-Poi Capsule', icon: '💊', desc: 'Capsule Corp\'s invention: press the button, throw it, and a house comes out.' },
    saiyanArmor: { id: 'saiyanArmor', name: 'Saiyan Armor Shard', icon: '🦺', desc: 'Frieza Force battle armour. It stretches — Great Ape stretch.' },
    ajisaFlower: { id: 'ajisaFlower', name: 'Ajisa Sprout', icon: '🌱', desc: 'The blue trees of Namek. Namekians plant them to bring their dying world back.' },
    namekCoordinates: { id: 'namekCoordinates', name: 'Namek Coordinates', icon: '🛸', desc: 'Raid key: a Capsule Corp ship and the way to Namek. Consumed on entry.' },
    cellInvitation: { id: 'cellInvitation', name: 'Cell Games Invitation', icon: '📺', desc: 'Raid key: the broadcast everyone saw. "Ten days from now. Come if you dare." Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    galickGun: base({ id: 'galickGun', name: 'Galick Gun', rarity: 'extra', category: 'magical', element: 'arcane',
      description: 'A Saiyan prince\'s beam, gathered in both hands. Great Sage copied it from a Saiyan scout who had seen it once.',
      source: { type: 'copy', enemy: 'saiyanScout' }, active: { kind: 'damage', cost: 22, cooldown: 9, mult: 4.4, element: 'arcane', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 5e9, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    ginyuPose: base({ id: 'ginyuPose', name: 'Ginyu Force Pose', rarity: 'extra', category: 'passive', element: null,
      description: 'The fighting poses of the Ginyu Force. Completely useless. You feel incredible.',
      source: { type: 'copy', enemy: 'ginyuSoldier' }, active: null, passive: { dmgPct: 0.06, luck: 6, critMult: 0.15 }, slottable: false,
      upgrade: { base: 5e9, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    infiniteEnergy: base({ id: 'infiniteEnergy', name: 'Infinite Energy Core', rarity: 'extra', category: 'passive', element: null,
      description: 'Android 17\'s reactor never runs down. Neither, now, do you.',
      source: { type: 'copy', enemy: 'android17' }, active: null, passive: { manaRegenPct: 0.5, manaPct: 0.2, speedPct: 0.05 }, slottable: false,
      upgrade: { base: 6e9, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'], restrictions: [] }),
    cellRegen: base({ id: 'cellRegen', name: 'Namekian Regeneration', rarity: 'extra', category: 'passive', element: null,
      description: 'Cell Jr. carries Piccolo\'s cells. As long as the core survives, the body grows back.',
      source: { type: 'absorb', enemy: 'cellJr' }, active: null, passive: { regenPct: 0.006, hpPct: 0.08 }, slottable: false,
      upgrade: { base: 6e9, growth: 1.6, maxLevel: 10 }, counters: ['Attrition'], restrictions: [] }),
    kaioken: base({ id: 'kaioken', name: 'Kaioken', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'King Kai\'s technique: multiply everything at once — times three, times ten, times twenty. Your body pays: 6% of your max HP per use.',
      source: { type: 'copy', enemy: 'kingKaiTrial' }, active: { kind: 'damage', cost: 20, cooldown: 10, mult: 1.3, hits: 5, element: 'physical', statuses: [{ id: 'stun', dur: 0.6 }], tags: ['interrupt', 'recoil'] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 6e9, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Recoil: 6% of your max HP per use'] }),
    superSaiyan: base({ id: 'superSaiyan', name: 'Super Saiyan', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. The legendary transformation, born of rage on a dying planet. Golden hair, green eyes, and a power that keeps rising.',
      source: { type: 'raid', raid: 'friezaNamek' }, active: null, passive: { atkPct: 0.25, speedPct: 0.1, hpPct: 0.1, critMult: 0.2 }, slottable: false,
      upgrade: { base: 2e10, growth: 1.6, maxLevel: 10 }, counters: ['Everything'], restrictions: ['Raid-exclusive'] }),
    kamehameha: base({ id: 'kamehameha', name: 'Father-Son Kamehameha', rarity: 'unique', category: 'magical', element: 'holy',
      description: 'Raid-exclusive. The Turtle School\'s wave, fired by a father\'s spirit and his son\'s power. It overpowered Cell.',
      source: { type: 'raid', raid: 'cellGames' }, active: { kind: 'damage', cost: 40, cooldown: 18, mult: 9, pierce: 0.4, element: 'holy', statuses: [], tags: ['burst'] },
      passive: { abilityDmgPct: 0.06 }, slottable: true, upgrade: { base: 3e10, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive'] }),
    spiritBomb: base({ id: 'spiritBomb', name: 'Spirit Bomb', rarity: 'unique', category: 'magical', element: 'holy', dungeonOnly: 'gravityChamber',
      description: 'Dungeon secret (Gravity Chamber, floor 40). Raise your hands and borrow a little energy from every living thing. It takes forever. It is worth it.',
      source: { type: 'dungeon', dungeon: 'gravityChamber' }, active: { kind: 'damage', cost: 70, cooldown: 60, mult: 18, element: 'holy', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: null, slottable: true, upgrade: { base: 4e10, growth: 1.7, maxLevel: 10 }, counters: ['Bosses', 'Evil hearts'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    redRibbonTrooper: { id: 'redRibbonTrooper', name: 'Red Ribbon Trooper', kind: 'sapient', icon: '🎖', desc: 'The Red Ribbon Army: the world\'s strongest army, with the world\'s worst luck against small boys with tails.',
      hp: 45, atk: 6, def: 9, interval: 1.3, element: 'physical', xp: 760, essence: 1000, affinity: {}, traits: { charge: { name: 'Bazooka', every: 4, windup: 2.0, mult: 2.8 } }, analysisRate: 9,
      absorb: { mana: 50, conditions: [], grants: [], items: { capsule: [1, 1] } }, hidden: 'Interrupt the bazooka.' },
    battleJacket: { id: 'battleJacket', name: 'Battle Jacket', kind: 'beast', icon: '🤖', desc: 'A Red Ribbon walking mech. Its pilot is very confident.',
      hp: 70, atk: 6, def: 16, interval: 1.8, element: 'physical', xp: 800, essence: 1080, affinity: { lightning: 1.5 }, traits: {}, analysisRate: 8,
      absorb: { mana: 60, conditions: [], grants: [], items: { capsule: [1, 2] } }, hidden: 'Armoured; weak to lightning.' },
    saibaman: { id: 'saibaman', name: 'Saibaman', kind: 'beast', icon: '🌱', desc: 'Grown from a seed in minutes. It grabs you and explodes — just ask Yamcha.',
      hp: 35, atk: 6, def: 6, interval: 1.0, element: 'poison', xp: 760, essence: 1000, affinity: { fire: 1.3 }, traits: { charge: { name: 'Self-Destruct', every: 5, windup: 2.4, mult: 5.0 } }, analysisRate: 10,
      absorb: { mana: 50, conditions: [], grants: [], items: { ajisaFlower: [0, 1] } }, hidden: 'INTERRUPT the self-destruct.' },
    saiyanScout: { id: 'saiyanScout', name: 'Saiyan Scout', kind: 'sapient', icon: '🐒', desc: 'A low-class Saiyan warrior with a scouter, sent to see what this planet is worth.',
      hp: 50, atk: 6.5, def: 9, interval: 1.2, element: 'arcane', xp: 820, essence: 1100, affinity: {}, traits: { enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 9,
      absorb: NEVER('A Saiyan. Great Sage studies its ki instead.'), copy: { ability: 'galickGun', analysis: 100 }, drops: [{ item: 'saiyanArmor', chance: 0.5 }], hidden: 'Enrages near death.' },
    friezaSoldier: { id: 'friezaSoldier', name: 'Frieza Force Soldier', kind: 'sapient', icon: '👽', desc: 'One of Frieza\'s countless soldiers. His scouter says your power level is low. His scouter is wrong.',
      hp: 50, atk: 7, def: 9, interval: 1.3, element: 'arcane', xp: 820, essence: 1100, affinity: {}, traits: {}, analysisRate: 9,
      absorb: { mana: 50, conditions: [], grants: [], items: { saiyanArmor: [1, 1] } }, hidden: 'Plain and tough.' },
    ginyuSoldier: { id: 'ginyuSoldier', name: 'Ginyu Force Member', kind: 'sapient', icon: '🕺', desc: 'An elite of Frieza\'s special squad. He poses before every fight. You let him.',
      hp: 40, atk: 4.5, def: 10, interval: 1.2, element: 'physical', xp: 880, essence: 1180, affinity: {}, traits: { evasion: 0.12, charge: { name: 'Ginyu Special', every: 4, windup: 2.4, mult: 3.2 } }, analysisRate: 8,
      absorb: NEVER('A member of the Ginyu Force. Great Sage studies the poses.'), copy: { ability: 'ginyuPose', analysis: 100 }, drops: [{ item: 'saiyanArmor', chance: 0.5 }], hidden: 'Evasive. Interrupt the special.' },
    cellJr: { id: 'cellJr', name: 'Cell Jr.', kind: 'beast', icon: '🧒', desc: 'Seven small blue copies of Cell. Each one is stronger than most heroes.',
      hp: 35, atk: 5, def: 8, interval: 0.9, element: 'physical', xp: 900, essence: 1200, affinity: {}, traits: { regen: 0.01 }, analysisRate: 9,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'cellRegen', req: 10 }], items: { senzuBean: [0, 1] } }, hidden: 'Fast; regenerates.' },
    android17: { id: 'android17', name: 'Android 17', kind: 'sapient', icon: '🧣', desc: 'Dr. Gero\'s android. Infinite energy, no patience for rules.',
      hp: 35, atk: 4, def: 11, interval: 1.2, element: 'arcane', xp: 920, essence: 1240, affinity: { lightning: 1.3 }, traits: { regen: 0.006, charge: { name: 'Power Blitz', every: 4, windup: 2.2, mult: 3.0 } }, analysisRate: 8,
      absorb: NEVER('An android with a human core.'), copy: { ability: 'infiniteEnergy', analysis: 100 }, drops: [{ item: 'capsule', chance: 0.5 }], hidden: 'Never tires: burst him down.' },
    perfectCell: { id: 'perfectCell', name: 'Perfect Cell', kind: 'sapient', icon: '🦗', boss: true, desc: 'Boss. Dr. Gero\'s masterpiece: the cells of every great fighter, perfected. He hosts tournaments now.',
      hp: 45, atk: 4.5, def: 13, interval: 1.3, element: 'arcane', xp: 50000, essence: 220000, affinity: { holy: 1.2 }, traits: { regen: 0.008, possession: { times: 1, hpPct: 0.3 }, charge: { name: 'Solar Kamehameha', every: 4, windup: 2.6, mult: 4.6 } }, analysisRate: 5,
      absorb: NEVER('Cell would very much like to absorb YOU.'), drops: [{ item: 'senzuBean', chance: 1, n: 3 }], hidden: 'Regenerates and comes back once from his core unless fully analysed. Interrupt the Kamehameha.' },
    // King Kai's planet (secret zone)
    kingKaiTrial: { id: 'kingKaiTrial', name: 'King Kai', kind: 'sapient', icon: '🕶', desc: 'He will teach you, if you make him laugh. Then he will make you catch his monkey under ten times gravity.',
      hp: 45, atk: 6.5, def: 9, interval: 1.2, element: 'physical', xp: 900, essence: 1200, affinity: {}, traits: { evasion: 0.15 }, analysisRate: 8,
      absorb: NEVER('A Kai. Great Sage studies the technique — and the jokes.'), copy: { ability: 'kaioken', analysis: 100 }, drops: [{ item: 'senzuBean', chance: 0.3 }], hidden: 'Evasive; accuracy.' },
    bubbles: { id: 'bubbles', name: 'Bubbles', kind: 'beast', icon: '🐵', desc: 'King Kai\'s monkey. Catch him under ten times gravity.',
      hp: 35, atk: 6.5, def: 6, interval: 0.8, element: 'physical', xp: 860, essence: 1150, affinity: {}, traits: { evasion: 0.3, flee: { after: 12 } }, analysisRate: 10,
      absorb: { mana: 40, conditions: [], grants: [], items: { senzuBean: [0, 1] } }, hidden: 'Very evasive and runs after 12 s.' },
    // Raids
    ginyuRaid: { id: 'ginyuRaid', name: 'The Ginyu Force', kind: 'sapient', icon: '🕺', raid: true, desc: 'Recoome, Burter, Jeice, Guldo — and the poses.', hp: 45, atk: 4.5, def: 10, interval: 1.2, element: 'physical', xp: 1400, essence: 2400, affinity: {}, traits: { evasion: 0.1 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' },
    frieza: { id: 'frieza', name: 'Frieza (Final Form)', kind: 'sapient', icon: '👿', raid: true, boss: true, desc: 'The emperor of the universe, at 100%. He has just blown a hole in Namek\'s core. Five minutes.',
      hp: 195, atk: 3, def: 14, interval: 1.1, element: 'arcane', xp: 70000, essence: 380000, affinity: {}, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 }, deadline: { sec: 120, text: 'Namek explodes.' }, charge: { name: 'Death Ball', every: 5, windup: 3.0, mult: 6, instantDeath: false } }, analysisRate: 4, absorb: null,
      hidden: '120 seconds before Namek explodes. Interrupt the Death Ball; he goes to 100% below 40%.' },
    cellJrRaid: { id: 'cellJrRaid', name: 'Cell Jr.', kind: 'beast', icon: '🧒', raid: true, desc: 'Cell\'s children, let loose on the Z Fighters.', hp: 35, atk: 3.5, def: 9, interval: 0.9, element: 'physical', xp: 1400, essence: 2400, affinity: {}, traits: { regen: 0.01 }, analysisRate: 9, absorb: null, hidden: 'Fast; regenerates.' },
    cellGamesCell: { id: 'cellGamesCell', name: 'Super Perfect Cell', kind: 'sapient', icon: '🦗', raid: true, boss: true, desc: 'He self-destructed and came back stronger — Saiyan cells, Zenkai and all.',
      hp: 55, atk: 5.5, def: 14, interval: 1.2, element: 'arcane', xp: 80000, essence: 420000, affinity: { holy: 1.3 }, traits: { regen: 0.006, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Solar Kamehameha', every: 4, windup: 2.4, mult: 6.5 } }, analysisRate: 4, absorb: null,
      hidden: 'Regenerates; holy hurts. Interrupt the Solar Kamehameha.' }
  });

  MD.data.realms.dragonball = {
    id: 'dragonball', name: 'Dragon Ball', order: 8, implemented: true, towerFrom: 110,
    tagline: 'Power levels are just numbers. Push past them.',
    desc: 'A world of martial artists, aliens and androids, where the strongest fighters get stronger every time they barely survive. Seven balls grant a wish.',
    unlock: [{ type: 'raid', raid: 'dragonGod' }],
    modifiers: [{ id: 'zenkai', name: 'Zenkai', desc: 'Like a Saiyan, you come back stronger from every beating: each defeat here gives +3% damage and +3% HP in this realm (max 10 stacks). Reincarnation resets them. Kaioken costs HP.' }],
    zones: [
      { id: 'redRibbonBase', name: 'Red Ribbon Base', desc: 'A muscle tower, a lot of soldiers and a commander who keeps asking for the Dragon Balls.', mult: 640,
        pool: [{ enemy: 'redRibbonTrooper', w: 3 }, { enemy: 'battleJacket', w: 2 }], killsToClear: 100, boss: null },
      { id: 'saiyanWasteland', name: 'Saiyan Landing Site', desc: 'Craters in the wasteland. Two Saiyan pods, and seeds that grow into Saibamen.', mult: 690,
        pool: [{ enemy: 'saibaman', w: 3 }, { enemy: 'saiyanScout', w: 2 }], killsToClear: 110, boss: null },
      { id: 'planetNamek', name: 'Planet Namek', desc: 'Three suns, green skies, and Frieza\'s soldiers hunting the Dragon Balls.', mult: 740,
        pool: [{ enemy: 'friezaSoldier', w: 3 }, { enemy: 'ginyuSoldier', w: 2 }], killsToClear: 120, boss: null },
      { id: 'cellGamesArena', name: 'Cell Games Arena', desc: 'A ring in the wasteland, built for a tournament nobody wanted. The host is waiting.', mult: 800,
        pool: [{ enemy: 'cellJr', w: 3 }, { enemy: 'android17', w: 2 }], killsToClear: 130, boss: 'perfectCell' },
      { id: 'kingKaiPlanet', name: 'King Kai\'s Planet', desc: 'A tiny planet at the end of Snake Way: ten times gravity, one house, one car, one monkey.', mult: 760,
        secret: [{ type: 'analysis', enemy: 'saibaman', value: 100 }], secretHint: 'Someone who lost to a Saibaman walked a very long road after it. (Fully analyse a Saibaman.)',
        pool: [{ enemy: 'kingKaiTrial', w: 2 }, { enemy: 'bubbles', w: 3 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('dragonball');
  MD.data.epSources.boss.perfectCell = 20;

  Object.assign(MD.data.raids, {
    friezaNamek: { id: 'friezaNamek', realm: 'dragonball', name: 'Frieza on Namek', icon: '👿',
      desc: 'The Ginyu Force first, then the emperor himself. Somewhere in the fight, a Saiyan\'s rage breaks a limit.',
      unlock: [{ type: 'boss', enemy: 'perfectCell' }], key: 'namekCoordinates', mult: 820,
      phases: [
        { name: 'The Ginyu Force', enemy: 'ginyuRaid', waves: 5, briefing: 'Five elites (with poses). Evasive — accuracy helps.' },
        { name: 'Frieza, 100%', enemy: 'frieza', waves: 1, briefing: '120 seconds before Namek explodes. Interrupt the Death Ball (×6); enrages below 40%.' }
      ],
      exclusive: { abilities: ['superSaiyan'], equipment: ['saiyanBattleArmor'] },
      repeat: { items: { saiyanArmor: [3, 5], ajisaFlower: [1, 2] }, fragments: 40 } },
    cellGames: { id: 'cellGames', realm: 'dragonball', name: 'The Cell Games', icon: '📺',
      desc: 'Cell\'s tournament. His children come first; then the host, back from his own self-destruction.',
      unlock: [{ type: 'raid', raid: 'friezaNamek' }], key: 'cellInvitation', mult: 900,
      phases: [
        { name: 'Cell Jr.', enemy: 'cellJrRaid', waves: 4, briefing: 'Four fast, regenerating copies. Burst them.' },
        { name: 'Super Perfect Cell', enemy: 'cellGamesCell', waves: 1, briefing: 'Regenerates; weak to holy. Interrupt the Solar Kamehameha (×6.5); enrages below 30%.' }
      ],
      exclusive: { abilities: ['kamehameha'], equipment: ['senzuPouch'] },
      repeat: { items: { senzuBean: [2, 4], capsule: [2, 3] }, fragments: 44 } }
  });

  MD.data.dungeons.gravityChamber = { id: 'gravityChamber', realm: 'dragonball', name: 'The Gravity Chamber', icon: '🌀',
    desc: 'Capsule Corp\'s training room. Every floor the gravity goes up — and so do the training droids.',
    unlock: [{ type: 'boss', enemy: 'perfectCell' }], baseMult: 680, growth: 1.05, relic: 'scouter',
    secret: { floor: 40, ability: 'spiritBomb', hint: 'At three hundred times gravity, everything alive seems to lend you a little energy.' },
    deep: { floor: 100, equip: 'fourStarBall', hint: 'An old man\'s keepsake: a ball with four stars, left where only the strongest would look.' } };

  Object.assign(MD.data.equipment, {
    turtleGi: { id: 'turtleGi', name: 'Turtle School Gi', slot: 'armor', rarity: 'unique', realm: 'dragonball', source: 'craft',
      desc: 'Orange training clothes with the Turtle Hermit\'s kanji. Weighted, of course. Someone wrote KAMEHAMEHA inside the collar, to practise the spelling.', mods: { hpPct: 0.2, xpPct: 0.15, speedPct: 0.05 } },
    capsuleKit: { id: 'capsuleKit', name: 'Hoi-Poi Capsule Kit', slot: 'artifact', rarity: 'legend', realm: 'dragonball', source: 'craft',
      desc: 'A case of capsules: a house, a lab, a motorbike. You carry everything you find home.', mods: { materialPct: 0.25, essencePct: 0.15, offlineEffAdd: 0.03 } },
    saiyanBattleArmor: { id: 'saiyanBattleArmor', name: 'Saiyan Battle Armor', slot: 'armor', rarity: 'god', realm: 'dragonball', source: 'raid', raidOnly: 'friezaNamek',
      desc: 'Raid-exclusive. Elite Frieza Force armour — the shoulder guards and everything.', mods: { hpPct: 0.35, defPct: 0.25, atkPct: 0.1 } },
    senzuPouch: { id: 'senzuPouch', name: 'Korin\'s Senzu Pouch', slot: 'accessory', rarity: 'god', realm: 'dragonball', source: 'raid', raidOnly: 'cellGames',
      desc: 'Raid-exclusive. A little bag that never quite runs out of beans.', mods: { regenPct: 0.006, hpPct: 0.2, statusTakenPct: 0.15 } },
    scouter: { id: 'scouter', name: 'Scouter', slot: 'artifact', rarity: 'legend', realm: 'dragonball', source: 'dungeon', dungeonOnly: 'gravityChamber',
      desc: 'Dungeon relic (Gravity Chamber). It reads power levels. It explodes when the reading is OVER 9000. This one has been upgraded.', mods: { analysisPct: 0.3, accuracy: 0.1, crit: 0.05 } },
    fourStarBall: { id: 'fourStarBall', noAbsorb: 'Shenron needs all seven Dragon Balls. This one stays whole.', name: 'Four-Star Dragon Ball', slot: 'artifact', rarity: 'god', realm: 'dragonball', source: 'dungeon', dungeonOnly: 'gravityChamber',
      desc: 'Dungeon secret (Gravity Chamber, floor 100). Grandpa Gohan\'s keepsake, one of the seven. Even alone it carries a little of Shenron\'s power.', mods: { atkPct: 0.2, hpPct: 0.2, dmgPct: 0.1, luck: 15, xpPct: 0.2 } }
  });
  Object.assign(MD.data.recipes, {
    namekCoordinates: { out: { item: 'namekCoordinates' }, cost: { capsule: 16, saiyanArmor: 6, essence: 1.2e10 }, discover: [{ type: 'boss', enemy: 'perfectCell' }] },
    cellInvitation: { out: { item: 'cellInvitation' }, cost: { senzuBean: 8, capsule: 12, essence: 1.5e10 }, discover: [{ type: 'raid', raid: 'friezaNamek' }] },
    turtleGi: { out: { equip: 'turtleGi' }, cost: { capsule: 10, saiyanArmor: 4, essence: 8e9 }, discover: [{ type: 'realm', realm: 'dragonball' }] },
    capsuleKit: { out: { equip: 'capsuleKit' }, cost: { capsule: 20, ajisaFlower: 4, essence: 1.5e10 }, discover: [{ type: 'analysis', enemy: 'battleJacket', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    senzuDiet: { id: 'senzuDiet', name: 'Senzu Diet', group: 'material', realm: 'dragonball', desc: 'One bean a day. Korin would be horrified.',
      cost: { item: 'senzuBean', base: 2, growth: 1.135 }, perLevel: { hpPct: 0.03, regenPct: 0.0003 }, maxLevel: 60 },
    gravityTraining: { id: 'gravityTraining', name: 'Gravity Training', group: 'material', realm: 'dragonball', desc: 'A capsule gravity room in your stomach. Every level adds another G.',
      cost: { item: 'capsule', base: 3, growth: 1.12 }, perLevel: { atkPct: 0.03, speedPct: 0.01 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    kiControl: { id: 'kiControl', name: 'Ki Control', group: 'realm', realm: 'dragonball', sage: 13, cost: 250000, time: 3600, req: ['chantlessStudy'], needs: [{ type: 'realm', realm: 'dragonball' }], mods: { dmgPct: 0.05, manaRegenPct: 0.1 },
      desc: 'Dragon Ball. Great Sage learns to sense and suppress ki: +5% damage and +10% mana regeneration everywhere.' },
    powerLevelTheory: { id: 'powerLevelTheory', name: 'Power Level Theory', group: 'repeat', realm: 'dragonball', sage: 13, cost: 300000, time: 2400, req: ['kiControl'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { atkPct: 0.03 },
      desc: 'Repeatable (Dragon Ball). It\'s over nine thousand: +3% ATK per level.' }
  });
  MD.data.techNodes.capsuleTech = { name: 'Capsule Technology', icon: '💊', tier: 3, realms: ['dragonball', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 120,
    cost: { research: 400000, essence: 1e10, capsule: 20, magisteelAlloy: 6 }, out: { mods: { materialPct: 0.1, offlineCapH: 1 } },
    desc: 'Dr. Briefs meets the dwarves: everything folds into a capsule. More materials and an hour more of offline time. Permanent.' };
  MD.data.caravanRoutes.dragonball = { name: 'West City', icon: '💊', min: 110, risk: 0.22, danger: 'the Red Ribbon Army' };
  for (const it of ['senzuBean', 'capsule', 'saiyanArmor', 'ajisaFlower']) MD.data.tradeGoods[it] = { realm: 'dragonball', base: 1.5e10 };
  Object.assign(MD.data.ingredients, { senzuBean: 'hearty', ajisaFlower: 'zesty', saiyanArmor: 'crunchy' });
})(window.MD);

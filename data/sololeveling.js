/* data/sololeveling.js — the realm Solo Leveling (pure data). Lore: Chugong's web novel / the manhwa and anime.
   Gates open between worlds; Hunters with ranks E to S close them. Sung Jinwoo, the weakest Hunter, survives the Double
   Dungeon and becomes a Player of the System — and, after the Job Change, the Necromancer who commands shadows: "Arise."
   Realm rule "Arise": defeated enemies in this realm can rise as shadow soldiers (named ones from special foes, three
   tries), and the System grants +50% XP here. The Shadow Army (scripts/shadows.js) fights beside you in every realm. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  MD.data.shadowConfig = {
    baseCap: 10, soldierChance: 0.08, namedChance: 0.4, tries: 3,
    army: { cd: 3, per: 0.06 },             // each soldier adds 0.06× ATK to a volley every 3 s
    xpBonus: 0.5                           // the System: +50% XP in the realm
  };
  /* Named shadows: where they rise from, how they fight, what they give while you command them. */
  MD.data.namedShadows = {
    igris: { name: 'Igris', icon: '🗡', title: 'Knight', from: 'igris', mult: 2.2, cd: 6, element: 'physical', mods: { crit: 0.04, critMult: 0.2 },
      desc: 'The Blood-Red Commander, kneeling now. Loyal, silent, very good with a sword.' },
    tank: { name: 'Tank', icon: '🐻', title: 'Elite', from: 'iceBearChief', mult: 1.6, cd: 7, element: 'physical', stun: 0.6, mods: { hpPct: 0.06, defPct: 0.06 },
      desc: 'The ice bear chief of the Red Gate. It takes hits so you do not.' },
    tusk: { name: 'Tusk', icon: '🔥', title: 'Elite', from: 'highOrcShaman', mult: 2.6, cd: 8, element: 'fire', mods: { abilityDmgPct: 0.05 },
      desc: 'A High Orc shaman who still casts fire from the shadows. Loud about it.' },
    kaisel: { name: 'Kaisel', icon: '🐉', title: 'Elite', from: 'baran', mult: 1.8, cd: 5, element: 'physical', mods: { speedPct: 0.06 },
      desc: 'Baran\'s wyvern, from the top of the Demon Castle. Now it carries you.' },
    beru: { name: 'Beru', icon: '🐜', title: 'Marshal', from: 'antKing', mult: 3.2, cd: 5, element: 'poison', mods: { atkPct: 0.08, lifesteal: 0.03 },
      desc: 'The Ant King of Jeju Island. He devoured Hunters; now he calls you "my king" and means it.' }
  };

  Object.assign(MD.data.items, {
    manaCrystal: { id: 'manaCrystal', name: 'Mana Crystal', icon: '💎', desc: 'Magic stones from Gate monsters. Hunters sell them; the Association weighs them.' },
    shadowEssence: { id: 'shadowEssence', name: 'Shadow Essence', icon: '🌑', desc: 'What is left when a shadow is pulled out of something. It wants to be a soldier.' },
    antCarapace: { id: 'antCarapace', name: 'Ant Carapace', icon: '🐜', desc: 'From the ants of Jeju Island. Harder than most armour Hunters can buy.' },
    demonSoul: { id: 'demonSoul', name: 'Demon Soul', icon: '👿', desc: 'Souls from the Demon Castle. Ten thousand of them make the Holy Water of Life.' },
    demonCastleKey: { id: 'demonCastleKey', name: 'Key to the Demon Castle', icon: '🗝', desc: 'Raid key: the Demon Castle, floor 100 and Baran. Consumed on entry.' },
    jejuPermit: { id: 'jejuPermit', name: 'Jeju Island Raid Order', icon: '📜', desc: 'Raid key: the joint Korea–Japan raid on the ant island. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    kasakaVenom: base({ id: 'kasakaVenom', name: 'Kasaka\'s Venom', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed the paralysing venom of a Kasaka. Your hits sting; poison stings you less.',
      source: { type: 'absorb', enemy: 'kasakaSpawn' }, active: null, passive: { resist: { poison: 0.15 }, atkPct: 0.05, critMult: 0.15 }, slottable: false,
      upgrade: { base: 5e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    bloodlust: base({ id: 'bloodlust', name: 'Bloodlust', rarity: 'extra', category: 'control', element: null,
      description: 'Killing intent so thick the enemy freezes. Copied from the knights of the Job Change.',
      source: { type: 'copy', enemy: 'bloodRedKnight' }, active: { kind: 'status', cost: 18, cooldown: 12, mult: 0, element: null, statuses: [{ id: 'weaken', dur: 6 }, { id: 'slow', dur: 6 }, { id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 5e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    stealth: base({ id: 'stealth', name: 'Stealth', rarity: 'extra', category: 'defensive', element: null,
      description: 'The ice elves hunt by not being there. Neither are you, for a few seconds — and then you are, behind them.',
      source: { type: 'copy', enemy: 'iceElfHunter' }, active: { kind: 'defend', cost: 16, cooldown: 11, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: { playerEvasion: 0.03 }, slottable: true, upgrade: { base: 8e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    igrisSword: base({ id: 'igrisSword', name: 'Blood-Red Swordsmanship', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Igris\'s sword style, analysed in the Hall of Knights. Fast, red and very final.',
      source: { type: 'copy', enemy: 'igris' }, active: { kind: 'damage', cost: 22, cooldown: 7, mult: 1.4, hits: 5, element: 'physical', statuses: [{ id: 'armorBreak', dur: 4 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1e12, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    daggerRush: base({ id: 'daggerRush', name: 'Dagger Rush', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. Jinwoo throws his daggers faster than eyes follow. The Demon King did not follow either.',
      source: { type: 'raid', raid: 'demonCastle' }, active: { kind: 'damage', cost: 26, cooldown: 9, mult: 1.2, hits: 8, element: 'physical', statuses: [{ id: 'stun', dur: 0.6 }], tags: ['interrupt'] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 1.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    rulersAuthority: base({ id: 'rulersAuthority', name: 'Ruler\'s Authority', rarity: 'unique', category: 'control', element: 'arcane',
      description: 'Raid-exclusive. An invisible hand that lifts, crushes and throws. The ants learned what it was the hard way.',
      source: { type: 'raid', raid: 'jejuIsland' }, active: { kind: 'damage', cost: 32, cooldown: 12, mult: 6, pierce: 0.5, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }, { id: 'armorBreak', dur: 5 }], tags: ['interrupt'] },
      passive: { shadowPowerPct: 0.1 }, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks', 'Armour'], restrictions: ['Raid-exclusive'] }),
    shadowExchange: base({ id: 'shadowExchange', name: 'Shadow Exchange', rarity: 'unique', category: 'defensive', element: null, dungeonOnly: 'gateRush',
      description: 'Dungeon secret (The Gate Rush, floor 40). Swap places with one of your shadows: the attack hits it, and you hit back.',
      source: { type: 'dungeon', dungeon: 'gateRush' }, active: { kind: 'defend', cost: 20, cooldown: 12, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: { shadowPowerPct: 0.1, playerEvasion: 0.03 }, slottable: true, upgrade: { base: 1.5e12, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    gateGoblin: { id: 'gateGoblin', name: 'Gate Goblin', kind: 'beast', icon: '👺', desc: 'The first thing every Hunter fights. Sometimes the last.',
      hp: 16.5, atk: 1.65, def: 9, interval: 1.0, element: 'physical', xp: 20000, essence: 34000, affinity: {}, traits: { evasion: 0.08 }, analysisRate: 10,
      absorb: { mana: 160, conditions: [], grants: [], items: { manaCrystal: [1, 1] } }, hidden: 'Weak alone. Never alone.' },
    gateHobgoblin: { id: 'gateHobgoblin', name: 'Hobgoblin', kind: 'beast', icon: '👹', desc: 'A goblin that ate its share and everyone else\'s.',
      hp: 13.9, atk: 1.39, def: 10, interval: 1.3, element: 'physical', xp: 20200, essence: 34400, affinity: {}, traits: { charge: { name: 'Club Smash', every: 3, windup: 1.8, mult: 3.2 } }, analysisRate: 10,
      absorb: { mana: 160, conditions: [], grants: [], items: { manaCrystal: [1, 2] } }, hidden: 'Interrupt the smash.' },
    kasakaSpawn: { id: 'kasakaSpawn', name: 'Kasaka', kind: 'beast', icon: '🐍', desc: 'A blue venom-fanged serpent. Its scales turn blades; its venom paralyses.',
      hp: 17.1, atk: 1.71, def: 12, interval: 1.2, element: 'poison', xp: 20400, essence: 34800, affinity: { fire: 1.2 }, traits: { onHit: { status: 'poison', chance: 0.25, dur: 4, power: 0.2 } }, analysisRate: 9,
      absorb: { mana: 160, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'kasakaVenom', req: 10 }], items: { manaCrystal: [1, 1] } }, hidden: 'Paralysing bites; armoured.' },
    highOrcShaman: { id: 'highOrcShaman', name: 'High Orc Shaman', kind: 'sapient', icon: '🔥', arise: 'tusk', desc: 'A High Orc who throws fire and curses. Shadows remember those who fought well.',
      hp: 16.1, atk: 1.61, def: 9, interval: 1.4, element: 'fire', xp: 20600, essence: 35200, affinity: { water: 1.2 }, traits: { charge: { name: 'Hellfire Chant', every: 3, windup: 2.2, mult: 3.6 } }, analysisRate: 8,
      absorb: NEVER('Its shadow is worth more.'), drops: [{ item: 'shadowEssence', chance: 0.3 }], hidden: 'Interrupt the chant. Can rise as Tusk.' },
    cartenonStatue: { id: 'cartenonStatue', name: 'Statue of the Cartenon Temple', kind: 'construct', icon: '🗿', desc: '"Worship the god. Praise the god. Prove your faith." Break the commandments and the statues move.',
      hp: 13.1, atk: 1.31, def: 14, interval: 1.6, element: 'physical', xp: 20800, essence: 35600, affinity: {}, traits: { charge: { name: 'Judgement', every: 3, windup: 2.4, mult: 4.2 } }, analysisRate: 8,
      absorb: { mana: 160, conditions: [], grants: [], items: { manaCrystal: [1, 2] } }, hidden: 'Heavily armoured. Interrupt the judgement.' },
    cartenonArcher: { id: 'cartenonArcher', name: 'Statue Archer', kind: 'construct', icon: '🏹', desc: 'The statues with bows. They never miss twice.',
      hp: 16.1, atk: 1.61, def: 11, interval: 1.0, element: 'physical', xp: 20800, essence: 35600, affinity: {}, traits: { firstStrike: true }, analysisRate: 9,
      absorb: { mana: 160, conditions: [], grants: [], items: { manaCrystal: [1, 1] } }, hidden: 'Always shoots first.' },
    bloodRedKnight: { id: 'bloodRedKnight', name: 'Knight of the Hall', kind: 'undead', icon: '⚔', desc: 'Armoured knights in the Job Change hall. They guard a throne for someone who will kneel later.',
      hp: 15.1, atk: 1.51, def: 12, interval: 1.1, element: 'physical', xp: 21000, essence: 36000, affinity: { holy: 1.3 }, traits: { counter: { chance: 0.12, mult: 1.5 } }, analysisRate: 8,
      absorb: NEVER('Its shadow is worth more.'), copy: { ability: 'bloodlust', analysis: 100 }, drops: [{ item: 'shadowEssence', chance: 0.4 }], hidden: 'Counters basic attacks.' },
    igris: { id: 'igris', name: 'Igris the Blood-Red', kind: 'undead', icon: '🗡', boss: true, arise: 'igris', desc: 'Boss. The Blood-Red Commander, the Job Change\'s final test. Defeat him and he may kneel.',
      hp: 11.9, atk: 1.19, def: 14, interval: 0.9, element: 'physical', xp: 700000, essence: 4500000, affinity: { holy: 1.2 }, traits: { evasion: 0.12, counter: { chance: 0.2, mult: 1.8 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Commander\'s Lunge', every: 4, windup: 2.0, mult: 6.5 } }, analysisRate: 4,
      absorb: NEVER('He will kneel instead.'), copy: { ability: 'igrisSword', analysis: 100 }, drops: [{ item: 'shadowEssence', chance: 1, n: 3 }], hidden: 'Counters basic attacks; enrages below 35%. Can rise as a shadow.' },
    // The Red Gate (secret zone)
    iceElfHunter: { id: 'iceElfHunter', name: 'Ice Elf Hunter', kind: 'sapient', icon: '🧝', desc: 'Ice elves of the Red Gate: they hunt humans in the snow, and you cannot see them until it is too late.',
      hp: 16, atk: 1.6, def: 10, interval: 1.0, element: 'water', xp: 21400, essence: 36800, affinity: { fire: 1.3 }, traits: { evasion: 0.15, unseen: true }, analysisRate: 7,
      absorb: NEVER('A person.'), copy: { ability: 'stealth', analysis: 100 }, drops: [{ item: 'shadowEssence', chance: 0.3 }], hidden: 'Unseen, evasive; weak to fire.' },
    iceBearChief: { id: 'iceBearChief', name: 'Ice Bear Chief', kind: 'beast', icon: '🐻', arise: 'tank', desc: 'The biggest bear in the Red Gate. A good shadow, eventually.',
      hp: 16, atk: 1.6, def: 13, interval: 1.4, element: 'water', xp: 21600, essence: 37200, affinity: { fire: 1.3 }, traits: { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 7,
      absorb: { mana: 160, conditions: [], grants: [], items: { manaCrystal: [2, 3] } }, hidden: 'Enrages below 40%. Can rise as Tank.' },
    // Raids
    demonNoble: { id: 'demonNoble', name: 'Demon Noble', kind: 'sapient', icon: '👿', raid: true, desc: 'The upper floors of the Demon Castle. Demons cannot rise as shadows — their souls are already taken.', hp: 18.2, atk: 1.82, def: 12, interval: 1.0, element: 'fire', xp: 26000, essence: 46000, affinity: { holy: 1.3 }, traits: { evasion: 0.1 }, analysisRate: 8, absorb: null, hidden: 'Evasive; weak to holy.' },
    baran: { id: 'baran', name: 'Baran, the Demon King', kind: 'sapient', icon: '⚡', raid: true, boss: true, arise: 'kaisel', desc: 'Floor 100 of the Demon Castle: the Demon King, on his wyvern, with lightning in both hands.',
      hp: 18, atk: 1.8, def: 16, interval: 0.95, element: 'lightning', xp: 1200000, essence: 9000000, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Lightning of the Demon King', every: 4, windup: 2.4, mult: 8, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit). Interrupt the lightning or lose your buffs. His wyvern can rise as a shadow.' },
    antSoldier: { id: 'antSoldier', name: 'Ant Soldier', kind: 'beast', icon: '🐜', raid: true, desc: 'Jeju Island\'s ants: S-rank Hunters died here twice.', hp: 14.1, atk: 1.41, def: 13, interval: 0.9, element: 'poison', xp: 26000, essence: 46000, affinity: { fire: 1.2 }, traits: { regen: 0.002 }, analysisRate: 8, absorb: null, hidden: 'Armoured; regenerates.' },
    antKing: { id: 'antKing', name: 'The Ant King', kind: 'beast', icon: '👑', raid: true, boss: true, arise: 'beru', desc: 'Born from the Queen to kill Hunters. He eats them to learn their skills. He is about to learn yours.',
      hp: 12.5, atk: 1.25, def: 15, interval: 0.85, element: 'poison', xp: 1600000, essence: 12000000, affinity: { fire: 1.2 }, traits: { regen: 0.003, devour: { every: 6, heal: 0.06, atkStack: 0.1 }, enrage: { below: 0.35, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Predation', every: 4, windup: 2.2, mult: 8.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Regenerates; enrages below 35%. Interrupt the predation. He can rise as a shadow.' }
  });

  MD.data.realms.sololeveling = {
    id: 'sololeveling', name: 'Solo Leveling', order: 16, implemented: true, towerFrom: 180,
    tagline: 'Arise.',
    desc: 'Gates open between worlds and Hunters close them. The weakest of them survived a dungeon that should have killed him — and woke up a Player.',
    unlock: [{ type: 'raid', raid: 'roundsTable' }],
    modifiers: [{ id: 'arise', name: 'Arise', desc: 'Defeated enemies here can rise as your shadow soldiers (8%); special foes can rise as named shadows (three tries). Your Shadow Army fights beside you in every realm. The System rewards a Player: +50% XP here.' }],
    zones: [
      { id: 'lowRankGate', name: 'A Low-Rank Gate', desc: 'An E-rank Gate in a Seoul back street. Goblins, mostly.', mult: 2900,
        pool: [{ enemy: 'gateGoblin', w: 3 }, { enemy: 'gateHobgoblin', w: 2 }], killsToClear: 200, boss: null },
      { id: 'kasakaCave', name: 'Kasaka\'s Cave', desc: 'A C-rank Gate where blue serpents nest and High Orcs keep their shamans.', mult: 2960,
        pool: [{ enemy: 'kasakaSpawn', w: 3 }, { enemy: 'highOrcShaman', w: 2 }], killsToClear: 210, boss: null },
      { id: 'doubleDungeon', name: 'The Double Dungeon', desc: 'A dungeon behind a dungeon. The statues of the Cartenon Temple watch whether you keep their commandments.', mult: 3020,
        pool: [{ enemy: 'cartenonStatue', w: 3 }, { enemy: 'cartenonArcher', w: 2 }], killsToClear: 220, boss: null },
      { id: 'jobChange', name: 'The Job Change: Hall of Knights', desc: 'The System\'s quest: survive the hall. At the end, a red knight on a throne.', mult: 3120,
        pool: [{ enemy: 'bloodRedKnight', w: 3 }, { enemy: 'cartenonStatue', w: 1 }], killsToClear: 230, boss: 'igris' },
      { id: 'redGate', name: 'The Red Gate', desc: 'A Gate that closed behind its raid party. Snow, ice elves, and no way out until the boss dies.', mult: 3080,
        secret: [{ type: 'analysis', enemy: 'cartenonStatue', value: 100 }], secretHint: 'Not every Gate stays blue. (Fully analyse a statue of the Cartenon Temple.)',
        pool: [{ enemy: 'iceElfHunter', w: 3 }, { enemy: 'iceBearChief', w: 2 }], killsToClear: 120, boss: null }
    ]
  };
  MD.data.realmOrder.push('sololeveling');
  MD.data.epSources.boss.igris = 36;

  Object.assign(MD.data.raids, {
    demonCastle: { id: 'demonCastle', realm: 'sololeveling', name: 'The Demon Castle', icon: '🏰',
      desc: 'A dungeon only the Player can enter: a hundred floors of demons, and the Demon King at the top. The Holy Water of Life is made from their souls.',
      unlock: [{ type: 'boss', enemy: 'igris' }], key: 'demonCastleKey', mult: 3250,
      phases: [
        { name: 'The Upper Floors', enemy: 'demonNoble', waves: 4, briefing: 'Demon nobles: evasive, weak to holy.' },
        { name: 'Baran, the Demon King', enemy: 'baran', waves: 1, briefing: 'Barrier: break it with a ×3 hit. Interrupt the lightning or lose your buffs.' }
      ],
      exclusive: { abilities: ['daggerRush'], equipment: ['demonKingsDaggers'] },
      repeat: { items: { demonSoul: [4, 6], manaCrystal: [3, 5] }, fragments: 110 } },
    jejuIsland: { id: 'jejuIsland', realm: 'sololeveling', name: 'The Jeju Island Raid', icon: '🐜',
      desc: 'The island the ants took. Korea and Japan send their best. The Ant King was born to kill exactly them.',
      unlock: [{ type: 'raid', raid: 'demonCastle' }], key: 'jejuPermit', mult: 3400,
      phases: [
        { name: 'The Swarm', enemy: 'antSoldier', waves: 4, briefing: 'Armoured ants that regenerate.' },
        { name: 'The Ant King', enemy: 'antKing', waves: 1, briefing: 'He devours fallen allies and enrages below 35%. Interrupt the predation.' }
      ],
      exclusive: { abilities: ['rulersAuthority'], equipment: ['kamishsWrath'] },
      repeat: { items: { antCarapace: [4, 6], shadowEssence: [3, 5] }, fragments: 120 } }
  });

  MD.data.dungeons.gateRush = { id: 'gateRush', realm: 'sololeveling', name: 'The Gate Rush', icon: '🌀',
    desc: 'Gate after Gate after Gate, each one a rank higher. The Association has stopped counting. You have not.',
    unlock: [{ type: 'boss', enemy: 'igris' }], baseMult: 2950, growth: 1.05, relic: 'kasakaFang',
    secret: { floor: 40, ability: 'shadowExchange', hint: 'One of your shadows is waiting in this Gate. It wants to trade places.' },
    deep: { floor: 100, equip: 'orbOfAvarice', hint: 'Behind the last Gate: an orb that wants more. It always wants more.' } };

  Object.assign(MD.data.equipment, {
    hunterGear: { id: 'hunterGear', name: 'S-Rank Hunter Gear', slot: 'armor', rarity: 'legend', realm: 'sololeveling', source: 'craft',
      desc: 'Guild-issue armour lined with mana-crystal weave. The Hunters Association approves.', mods: { hpPct: 0.3, defPct: 0.18, resist: { poison: 0.1 } } },
    hunterLicense: { id: 'hunterLicense', name: 'Hunter License', slot: 'accessory', rarity: 'legend', realm: 'sololeveling', source: 'craft',
      desc: 'Re-evaluated: S-rank. Everyone wants to know how. You are not telling.', mods: { xpPct: 0.2, shadowPowerPct: 0.1, essencePct: 0.1 } },
    demonKingsDaggers: { id: 'demonKingsDaggers', name: 'Demon King\'s Daggers', slot: 'weapon', rarity: 'god', realm: 'sololeveling', source: 'raid', raidOnly: 'demonCastle',
      desc: 'Raid-exclusive. Baran\'s twin daggers. They crackle when you throw them, and the lightning comes back with them.', mods: { atkPct: 0.5, speedPct: 0.08, crit: 0.06 } },
    kamishsWrath: { id: 'kamishsWrath', name: 'Kamish\'s Wrath', slot: 'weapon', rarity: 'god', realm: 'sololeveling', source: 'raid', raidOnly: 'jejuIsland',
      desc: 'Raid-exclusive. Daggers carved from the fang of Kamish, the dragon that killed a nation\'s Hunters. Sharper than anything else on Earth.', mods: { atkPct: 0.6, critMult: 0.5, bossDmgPct: 0.15 } },
    kasakaFang: { id: 'kasakaFang', name: 'Kasaka\'s Venom Fang', slot: 'weapon', rarity: 'legend', realm: 'sololeveling', source: 'dungeon', dungeonOnly: 'gateRush',
      desc: 'Dungeon relic (The Gate Rush). A dagger made from a Kasaka\'s fang. It paralyses — and it was Jinwoo\'s first real weapon.', mods: { atkPct: 0.3, crit: 0.05, resist: { poison: 0.1 } } },
    orbOfAvarice: { id: 'orbOfAvarice', name: 'Orb of Avarice', slot: 'artifact', rarity: 'god', realm: 'sololeveling', source: 'dungeon', dungeonOnly: 'gateRush',
      desc: 'Dungeon secret (The Gate Rush, floor 100). An orb that doubles magic and asks for more. Your shadows feel it too.', mods: { abilityDmgPct: 0.3, shadowPowerPct: 0.2, manaPct: 0.2 } }
  });
  Object.assign(MD.data.recipes, {
    demonCastleKey: { out: { item: 'demonCastleKey' }, cost: { manaCrystal: 24, shadowEssence: 12, essence: 2e12 }, discover: [{ type: 'boss', enemy: 'igris' }] },
    jejuPermit: { out: { item: 'jejuPermit' }, cost: { demonSoul: 20, manaCrystal: 20, essence: 4e12 }, discover: [{ type: 'raid', raid: 'demonCastle' }] },
    hunterGear: { out: { equip: 'hunterGear' }, cost: { manaCrystal: 20, shadowEssence: 6, essence: 2e14 }, discover: [{ type: 'realm', realm: 'sololeveling' }] },
    hunterLicense: { out: { equip: 'hunterLicense' }, cost: { manaCrystal: 16, shadowEssence: 10, essence: 3e14 }, discover: [{ type: 'analysis', enemy: 'kasakaSpawn', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    shadowLegion: { id: 'shadowLegion', name: 'Shadow Legion', group: 'material', realm: 'sololeveling', desc: 'Room for more shadows: +2 soldiers in your army per level, and they hit a little harder.',
      cost: { item: 'shadowEssence', base: 3, growth: 1.12 }, perLevel: { shadowCap: 2, shadowPowerPct: 0.02 }, maxLevel: 60 },
    manaCrystalInfusion: { id: 'manaCrystalInfusion', name: 'Mana Crystal Infusion', group: 'material', realm: 'sololeveling', desc: 'Raw mana from Gate crystals, taken in like a Player.',
      cost: { item: 'manaCrystal', base: 4, growth: 1.12 }, perLevel: { hpPct: 0.02, abilityDmgPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    systemInterface: { id: 'systemInterface', name: 'The System Interface', group: 'realm', realm: 'sololeveling', sage: 21, cost: 5e8, time: 3600, req: ['shadowGardenCodex'], needs: [{ type: 'realm', realm: 'sololeveling' }], mods: { xpPct: 0.15, shadowPowerPct: 0.15 },
      desc: 'Solo Leveling. Great Sage reverse-engineers the System\'s windows. +15% XP everywhere and +15% Shadow Army power.' },
    dailyQuest: { id: 'dailyQuest', name: 'Daily Quest: Strength Training', group: 'repeat', realm: 'sololeveling', sage: 21, cost: 5.5e8, time: 2400, req: ['systemInterface'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { shadowPowerPct: 0.04, dmgPct: 0.02 },
      desc: 'Repeatable (Solo Leveling). 100 push-ups, 100 sit-ups, 100 squats, 10 km. Every day. +4% Shadow Army power and +2% damage per level.' }
  });
  MD.data.techNodes.manaCrystalReactor = { name: 'Mana Crystal Reactor', icon: '💎', tier: 3, realms: ['sololeveling', 'jura', 'eminence'], req: ['magisteelAlloy'], min: 200,
    cost: { research: 5e8, essence: 5e14, manaCrystal: 24, magisteelAlloy: 14 }, out: { mods: { shadowPowerPct: 0.1, abilityDmgPct: 0.04 } },
    desc: 'Kaijin runs a reactor on Gate crystals and Shadow Garden slime. Your shadows are stronger, permanently.' };
  MD.data.caravanRoutes.sololeveling = { name: 'Seoul', icon: '🌀', min: 190, risk: 0.3, danger: 'a Gate break' };
  for (const it of ['manaCrystal', 'shadowEssence', 'antCarapace', 'demonSoul']) MD.data.tradeGoods[it] = { realm: 'sololeveling', base: 3e14 };
  Object.assign(MD.data.ingredients, { manaCrystal: 'arcane', antCarapace: 'crunchy', demonSoul: 'cursed' });
})(window.MD);

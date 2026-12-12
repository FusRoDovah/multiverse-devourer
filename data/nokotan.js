/* data/nokotan.js — the secret realm My Deer Friend Nokotan (pure data). Lore: Oshioshio's manga / the 2024 anime.
   Hino Minami High School, the Deer Club, the student council, Hino Zoo. Nobody reacts to anything Noko does — except
   Torako. Realm rule "Deer Logic": nothing here makes sense — 10% of your hits do ×3, 10% of enemy attacks never happen
   (a deer cracker was more interesting). Noko Shikanoko herself is ABSURDLY strong: she shrugs off every interrupt
   (trait `unstoppable`) and her song kills you outright. The only thing that works is a Deer Cracker (trait `cracker`):
   carry them and one is offered each time she starts something — she eats it, calms down and takes ×3 damage. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.statuses.calmed = { name: 'Calmed', icon: '🍘', desc: 'Happily munching a deer cracker: does nothing, takes ×3 damage.' };

  Object.assign(MD.data.items, {
    deerCracker: { id: 'deerCracker', name: 'Deer Cracker', icon: '🍘', desc: 'Shika senbei. Deer love them. One particular deer girl loves them more than anything — they are the only thing that calms her down. The packet has a song printed on it: SHIKANOKO NOKONOKO KOSHITANTAN.' },
    banana: { id: 'banana', name: 'Antler Banana', icon: '🍌', desc: 'Found inside a deer girl\'s antlers. Do not ask how it got there. Do not ask how many more there are.' },
    chalkDust: { id: 'chalkDust', name: 'Chalk Dust', icon: '🧂', desc: 'Tsucchi\'s favourite food. Collect it before Tsucchi does.' },
    deerClubForm: { id: 'deerClubForm', name: 'Deer Club Application', icon: '📝', desc: 'Raid key: a signed application to the Deer Club. The student council will object. Consumed on entry.' },
    nokoInvitation: { id: 'nokoInvitation', name: 'A Note from Nokotan', icon: '🦌', desc: 'Raid key: "come play :)" — with a drawing of a deer. Consumed on entry. Bring Deer Crackers. Lots.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    wannabeDeer: base({ id: 'wannabeDeer', name: 'Wannabe Deer', rarity: 'extra', category: 'passive', element: null,
      description: 'Meme Bashame wants to become a deer. Great Sage studied how she tries. It works a little.',
      source: { type: 'copy', enemy: 'memeBashame' }, active: null, passive: { speedPct: 0.08, luck: 6, xpPct: 0.1 }, slottable: false,
      upgrade: { base: 4e9, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    overthinking: base({ id: 'overthinking', name: 'Overthinking', rarity: 'extra', category: 'passive', element: null,
      description: 'Kinu Tanukikōji thinks through every possibility. So, now, does Great Sage — even more than usual.',
      source: { type: 'copy', enemy: 'tanuki' }, active: null, passive: { analysisPct: 0.25, chargeReduce: 0.1, windupPct: 0.1 }, slottable: false,
      upgrade: { base: 4e9, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    tsucchiChalk: base({ id: 'tsucchiChalk', name: 'Chalk Gulp', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator learned from Tsucchi: everything is food, especially chalk.',
      source: { type: 'absorb', enemy: 'tsucchi' }, active: null, passive: { materialPct: 0.2, absorbMana: 10 }, slottable: false,
      upgrade: { base: 4e9, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    exYankee: base({ id: 'exYankee', name: 'Ex-Yankee Mode', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. The model student council president was once the most feared delinquent around. Some habits come back.',
      source: { type: 'raid', raid: 'deerClubFounding' }, active: null, passive: { atkPct: 0.25, critMult: 0.3, enemyAtkReduce: 0.08, mindProtection: 1 }, slottable: false,
      upgrade: { base: 1.5e10, growth: 1.6, maxLevel: 10 }, counters: ['Everyone who underestimates you'], restrictions: ['Raid-exclusive'] }),
    shikanokoSong: base({ id: 'shikanokoSong', name: 'Shikanoko Nokonoko Koshitantan', rarity: 'unique', category: 'magical', element: 'holy',
      description: 'Raid-exclusive. THE song. Shikanoko nokonoko koshitantan — shikanoko nokonoko koshitantan. Whatever hears it stops what it is doing and is hit by something absurd.',
      source: { type: 'raid', raid: 'nokotanRaid' }, active: { kind: 'damage', cost: 40, cooldown: 30, mult: 9, hits: 4, pierce: 1, element: 'holy', statuses: [{ id: 'stun', dur: 3 }], tags: ['interrupt', 'burst'] },
      passive: { dmgPct: 0.15, luck: 15 }, slottable: true, upgrade: { base: 4e10, growth: 1.6, maxLevel: 10 }, counters: ['Literally everything'], restrictions: ['Raid-exclusive'] }),
    antlerSaber: base({ id: 'antlerSaber', name: 'Antler Saber', rarity: 'unique', category: 'physical', element: 'physical', dungeonOnly: 'antlerSpace',
      description: 'Dungeon secret (Inside the Antlers, floor 40). Noko takes off her antlers and swings them like a laser sword. You can do it too, apparently.',
      source: { type: 'dungeon', dungeon: 'antlerSpace' }, active: { kind: 'damage', cost: 22, cooldown: 6, mult: 5, pierce: 0.6, element: 'physical', statuses: [], tags: [] },
      passive: { critMult: 0.25 }, slottable: true, upgrade: { base: 2e10, growth: 1.7, maxLevel: 10 }, counters: ['Armour'], restrictions: ['Dungeon secret'] }),
    deerForm: base({ id: 'deerForm', name: 'Deer Form', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'antlerSpace',
      description: 'Dungeon secret (Inside the Antlers, floor 100). You become, briefly and completely, a deer. Everyone acts like this is normal. It is incredibly powerful.',
      source: { type: 'dungeon', dungeon: 'antlerSpace' }, active: null, passive: { atkPct: 0.3, hpPct: 0.3, speedPct: 0.2, playerEvasion: 0.08, luck: 20 }, slottable: false,
      upgrade: { base: 4e10, growth: 1.7, maxLevel: 10 }, counters: ['Everything'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    memeBashame: { id: 'memeBashame', name: 'Meme Bashame', kind: 'sapient', icon: '🍚', desc: 'A freshman who wants to become a deer. Bashame refers to herself in the third person. Bashame is hungry. Bashame wants rice.',
      hp: 40, atk: 5.5, def: 8, interval: 1.0, element: 'physical', xp: 2000, essence: 3200, affinity: {}, traits: { evasion: 0.15 }, analysisRate: 9,
      absorb: NEVER('A student. Great Sage studies her deer impression.'), copy: { ability: 'wannabeDeer', analysis: 100 }, drops: [{ item: 'deerCracker', chance: 0.15 }], hidden: 'Evasive. Bashame is fast.' },
    tanuki: { id: 'tanuki', name: 'Kinu Tanukikōji', kind: 'sapient', icon: '🦝', desc: 'The student council secretary. She has thought through 37 ways this fight could go wrong. Wind-ups take her a while.',
      hp: 40, atk: 5, def: 9, interval: 2.0, element: 'arcane', xp: 2000, essence: 3200, affinity: {}, traits: { charge: { name: 'Worst-Case Scenario', every: 2, windup: 3.2, mult: 4.2 } }, analysisRate: 9,
      absorb: NEVER('A student. Great Sage studies how she worries.'), copy: { ability: 'overthinking', analysis: 100 }, drops: [{ item: 'chalkDust', chance: 0.5 }], hidden: 'Long wind-ups — interrupt them all.' },
    tsucchi: { id: 'tsucchi', name: 'Tsucchi', kind: 'beast', icon: '⚪', desc: 'The Deer Club\'s pet: a ball with bendy antlers that eats chalk. Nobody knows what it is.',
      hp: 40, atk: 5.5, def: 7, interval: 1.2, element: 'physical', xp: 1900, essence: 3000, affinity: {}, traits: { regen: 0.01 }, analysisRate: 10,
      absorb: { mana: 80, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'tsucchiChalk', req: 10 }], items: { chalkDust: [1, 2] } }, hidden: 'It regenerates. Chalk does that.' },
    nekoNekoyamada: { id: 'nekoNekoyamada', name: 'Neko Nekoyamada', kind: 'sapient', icon: '🐱', desc: 'The student council vice-president. Very short; carries a step stool; is not going to lose to Torako.',
      hp: 30, atk: 5, def: 8, interval: 1.1, element: 'physical', xp: 2100, essence: 3300, affinity: {}, traits: { evasion: 0.25, charge: { name: 'Step-Stool Strike', every: 4, windup: 1.8, mult: 3.0 } }, analysisRate: 9,
      absorb: NEVER('A student.'), drops: [{ item: 'deerCracker', chance: 0.1 }, { item: 'chalkDust', chance: 0.4 }], hidden: 'Small target, hard to hit.' },
    tsubame: { id: 'tsubame', name: 'Chiharu Tsubameya', kind: 'sapient', icon: '🐦', desc: 'The student council treasurer. Aloof. Secretly the biggest Nokotan fan in the school.',
      hp: 40, atk: 6, def: 9, interval: 1.3, element: 'physical', xp: 2100, essence: 3300, affinity: {}, traits: {}, analysisRate: 9,
      absorb: NEVER('A student.'), drops: [{ item: 'deerCracker', chance: 0.3 }], hidden: 'She drops deer crackers — she always carries some.' },
    tsunoda: { id: 'tsunoda', name: 'Tsunoda', kind: 'beast', icon: '🦌', desc: 'A deer from Hino Zoo who sometimes visits the club room. He is extremely calm about all of this.',
      hp: 40, atk: 4, def: 11, interval: 1.6, element: 'physical', xp: 2200, essence: 3400, affinity: {}, traits: { cracker: { dur: 4 }, charge: { name: 'Antler Headbutt', every: 3, windup: 2.0, mult: 3.2 } }, analysisRate: 8,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { deerCracker: [0, 1], banana: [0, 1] } }, hidden: 'A Deer Cracker calms him.' },
    deerHerd: { id: 'deerHerd', name: 'Deer Herd', kind: 'beast', icon: '🦌', desc: 'Deer. Many deer. They heard there were crackers.',
      hp: 30, atk: 3.5, def: 9, interval: 1.0, element: 'physical', xp: 2200, essence: 3400, affinity: {}, traits: { cracker: { dur: 3 }, charge: { name: 'Stampede', every: 3, windup: 2.0, mult: 3.4 } }, analysisRate: 9,
      absorb: { mana: 80, conditions: [], grants: [], items: { deerCracker: [0, 1] } }, hidden: 'Deer Crackers calm them.' },
    ankoKoshi: { id: 'ankoKoshi', name: 'Anko Koshi', kind: 'sapient', icon: '🖤', desc: 'Torako\'s little sister. Obsessed with her. Very obsessed. She does not like deer, or you.',
      hp: 35, atk: 5, def: 9, interval: 1.2, element: 'arcane', xp: 2300, essence: 3500, affinity: {}, traits: { fearAura: { every: 5, dur: 1.4 } }, analysisRate: 8,
      absorb: NEVER('A student. A frightening one.'), drops: [{ item: 'chalkDust', chance: 0.5 }], hidden: 'Fear aura: mind protection helps.' },
    torako: { id: 'torako', name: 'Torako Koshi', kind: 'sapient', icon: '🐯', boss: true, desc: 'Boss. The student council president — a perfect model student. Until something pushes her too far. Then the delinquent comes back.',
      hp: 35, atk: 3, def: 14, interval: 1.2, element: 'physical', xp: 80000, essence: 420000, affinity: {}, traits: { enrage: { below: 0.5, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Delinquent Haymaker', every: 4, windup: 2.4, mult: 5 } }, analysisRate: 5,
      absorb: NEVER('Torako Koshi is the only sane person here. Leave her alone.'), drops: [{ item: 'deerCracker', chance: 1, n: 5 }], hidden: 'Ex-Yankee mode below 50%. Interrupt the haymaker.' },
    // Inside the antlers (secret zone)
    bananaAvalanche: { id: 'bananaAvalanche', name: 'Banana Avalanche', kind: 'beast', icon: '🍌', desc: 'Noko keeps bananas in her antlers. This is where they all are.',
      hp: 40, atk: 5.5, def: 6, interval: 0.9, element: 'physical', xp: 2200, essence: 3400, affinity: { fire: 1.3 }, traits: {}, analysisRate: 10,
      absorb: { mana: 60, conditions: [], grants: [], items: { banana: [1, 3] } }, hidden: 'They are bananas.' },
    antlerEcho: { id: 'antlerEcho', name: 'Antler Echo', kind: 'beast', icon: '🔆', desc: 'The light inside the antlers takes the shape of a deer. It hums a familiar song.',
      hp: 30, atk: 4.5, def: 9, interval: 1.2, element: 'holy', xp: 2300, essence: 3500, affinity: {}, traits: { unstoppable: true, charge: { name: 'Shikanoko Hum', every: 3, windup: 2.2, mult: 3.4 } }, analysisRate: 8,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { banana: [1, 1], deerCracker: [0, 1] } }, hidden: 'Cannot be interrupted. Dodge or tank it.' },
    // Raids
    studentCouncil: { id: 'studentCouncil', name: 'Student Council Member', kind: 'sapient', icon: '📋', raid: true, desc: 'The student council objects to the Deer Club. Formally. With force.', hp: 35, atk: 4, def: 10, interval: 1.2, element: 'physical', xp: 3000, essence: 5000, affinity: {}, traits: { evasion: 0.12 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' },
    torakoYankee: { id: 'torakoYankee', name: 'Torako (Ex-Yankee Mode)', kind: 'sapient', icon: '🐯', raid: true, boss: true, desc: 'The perfect student council president is gone. The delinquent of legend is back, and she has a brush.',
      hp: 80, atk: 3, def: 15, interval: 1.1, element: 'physical', xp: 120000, essence: 700000, affinity: {}, traits: { enrage: { below: 0.5, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Legendary Delinquent Combo', every: 4, windup: 2.4, mult: 6 } }, analysisRate: 4, absorb: null,
      hidden: 'Enrages below 50%. Interrupt the combo.' },
    deerStampede: { id: 'deerStampede', name: 'Deer Stampede', kind: 'beast', icon: '🦌', raid: true, desc: 'Every deer in the prefecture came to see Nokotan.', hp: 30, atk: 3, def: 10, interval: 1.0, element: 'physical', xp: 3000, essence: 5000, affinity: {}, traits: { cracker: { dur: 3 }, charge: { name: 'Stampede', every: 3, windup: 2.0, mult: 3.6 } }, analysisRate: 9, absorb: null, hidden: 'Deer Crackers calm them.' },
    nokoShikanoko: { id: 'nokoShikanoko', name: 'Noko Shikanoko', kind: 'sapient', icon: '🦌', raid: true, boss: true,
      desc: 'Nokotan. A deer girl. She is ridiculously, unreasonably, physics-ignoringly strong, and she just wants to play. Nothing stops her. Nothing interrupts her. Nothing hurts her. Her song kills on contact. Deer Crackers are the only thing in the multiverse she cannot resist — and the only time she can be hurt is while she is eating one. Do not get between Noko and her cracker.',
      hp: 480, atk: 4.8, def: 30, interval: 0.8, element: 'holy', xp: 1000000, essence: 5000000, affinity: {},
      traits: { unstoppable: true, crackerOnly: true, cracker: { dur: 6 }, regen: 0.003, possession: { times: 2, hpPct: 0.5 }, charge: { name: 'Shikanoko Nokonoko Koshitantan', every: 3, windup: 2.0, mult: 50, instantDeath: true } }, analysisRate: 1, absorb: null,
      hidden: 'She cannot be interrupted, stunned, slowed, frozen, feared, blinded or weakened, and she takes no damage at all — except while she munches a Deer Cracker. Her song is instant death. Carry Deer Crackers: every time she starts singing, one is offered — she eats it, stops, and takes ×3 damage for 6 seconds. Never Serious Punch her while she eats: it breaks the cracker, and she will not forgive you. She comes back twice (as a deer, then as a very big deer).' }
  });

  MD.data.realms.nokotan = {
    id: 'nokotan', name: 'My Deer Friend Nokotan', order: 10, implemented: true, secret: true,
    secretHint: 'Great Sage found a recipe it cannot explain: "Deer Cracker". Somewhere, a deer girl is waiting for one. (Defeat Boros and carry a Deer Cracker.)',
    tagline: 'Shikanoko nokonoko koshitantan.',
    desc: 'Hino Minami High School. A deer girl with antlers has transferred in and founded the Deer Club. Nobody finds this strange. Except Torako.',
    unlock: [{ type: 'raid', raid: 'borosShip' }, { type: 'item', item: 'deerCracker', value: 1 }],
    modifiers: [{ id: 'deerLogic', name: 'Deer Logic', desc: 'Nothing here makes sense, and nobody reacts: 10% of your hits do ×3, and 10% of enemy attacks never happen (something more interesting came up). Deer Crackers calm anything with antlers — and are the only thing that works on Noko.' }],
    zones: [
      { id: 'hinoHallways', name: 'Hino Minami Hallways', desc: 'A normal high school. A deer runs past. Nobody looks up.', mult: 980,
        pool: [{ enemy: 'memeBashame', w: 3 }, { enemy: 'tsucchi', w: 2 }, { enemy: 'tanuki', w: 2 }], killsToClear: 110, boss: null },
      { id: 'councilRoom', name: 'Student Council Room', desc: 'The council has views on the Deer Club. Neko has a step stool.', mult: 1040,
        pool: [{ enemy: 'nekoNekoyamada', w: 3 }, { enemy: 'tsubame', w: 2 }, { enemy: 'tanuki', w: 1 }], killsToClear: 120, boss: null },
      { id: 'hinoZoo', name: 'Hino Zoo', desc: 'Deer. Lots of deer. Bring crackers.', mult: 1100,
        pool: [{ enemy: 'tsunoda', w: 2 }, { enemy: 'deerHerd', w: 3 }], killsToClear: 130, boss: null },
      { id: 'deerClubRoom', name: 'The Deer Club Room', desc: 'The club room. Tsucchi eats the chalk. Anko watches from the window. Torako brushes everybody.', mult: 1180,
        pool: [{ enemy: 'ankoKoshi', w: 3 }, { enemy: 'memeBashame', w: 2 }], killsToClear: 140, boss: 'torako' },
      { id: 'insideAntlers', name: 'Inside the Antlers', desc: 'Noko keeps things in her antlers. Bananas, mostly. It is bigger in here.', mult: 1120,
        secret: [{ type: 'analysis', enemy: 'tsucchi', value: 100 }], secretHint: 'Tsucchi has antlers too. Where do things go when they go into antlers? (Fully analyse Tsucchi.)',
        pool: [{ enemy: 'bananaAvalanche', w: 3 }, { enemy: 'antlerEcho', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('nokotan');
  MD.data.epSources.boss.torako = 24;

  Object.assign(MD.data.raids, {
    deerClubFounding: { id: 'deerClubFounding', realm: 'nokotan', name: 'Founding the Deer Club', icon: '📝',
      desc: 'Hand in the Deer Club application. The student council objects; its president objects more — until the delinquent wakes up.',
      unlock: [{ type: 'boss', enemy: 'torako' }], key: 'deerClubForm', mult: 1250,
      phases: [
        { name: 'The Student Council', enemy: 'studentCouncil', waves: 3, briefing: 'Neko, Tanuki and Tsubame. Evasive.' },
        { name: 'Torako, Ex-Yankee Mode', enemy: 'torakoYankee', waves: 1, briefing: 'Enrages below 50%. Interrupt the Legendary Delinquent Combo (×6).' }
      ],
      exclusive: { abilities: ['exYankee'], equipment: ['torakoBrush'] },
      repeat: { items: { deerCracker: [3, 5], chalkDust: [2, 4] }, fragments: 56 } },
    nokotanRaid: { id: 'nokotanRaid', realm: 'nokotan', name: 'Nokotan', icon: '🦌',
      desc: 'She wants to play. That is the whole problem. Bring every Deer Cracker you own.',
      unlock: [{ type: 'raid', raid: 'deerClubFounding' }], key: 'nokoInvitation', mult: 1400,
      phases: [
        { name: 'The Stampede', enemy: 'deerStampede', waves: 5, briefing: 'Every deer in the prefecture. Deer Crackers calm them.' },
        { name: 'Noko Shikanoko', enemy: 'nokoShikanoko', waves: 1, briefing: 'ABSURDLY strong. Unstoppable — nothing interrupts her. Her song is instant death. Each Deer Cracker you carry is offered when she starts singing: she stops, eats, and takes ×3 damage for 6 s. She comes back twice.' }
      ],
      exclusive: { abilities: ['shikanokoSong'], equipment: ['nokoAntlers'] },
      repeat: { items: { banana: [3, 6], deerCracker: [5, 10] }, fragments: 80 } }
  });

  MD.data.dungeons.antlerSpace = { id: 'antlerSpace', realm: 'nokotan', name: 'Inside the Antlers', icon: '🦌',
    desc: 'The space inside Noko\'s antlers. Bananas, a lightsaber, the occasional deer. Every floor is less sensible than the last.',
    unlock: [{ type: 'boss', enemy: 'torako' }], baseMult: 1000, growth: 1.05, relic: 'tsucchiCharm',
    secret: { floor: 40, ability: 'antlerSaber', hint: 'Something in here glows like a laser sword. It is an antler.' },
    deep: { floor: 100, ability: 'deerForm', hint: 'At the bottom you understand. You were a deer all along.' } };

  Object.assign(MD.data.equipment, {
    deerClubBadge: { id: 'deerClubBadge', name: 'Deer Club Badge', slot: 'accessory', rarity: 'legend', realm: 'nokotan', source: 'craft',
      desc: 'Official member. Nobody knows what the Deer Club does. Membership seems to help.', mods: { luck: 12, xpPct: 0.15, dmgPct: 0.08 } },
    hinoUniform: { id: 'hinoUniform', name: 'Hino Minami Uniform', slot: 'armor', rarity: 'legend', realm: 'nokotan', source: 'craft',
      desc: 'A perfectly normal school uniform. Wearing it, nothing that happens seems strange.', mods: { hpPct: 0.3, statusTakenPct: 0.25, mindProtection: 1 } },
    torakoBrush: { id: 'torakoBrush', name: 'Torako\'s Brush', slot: 'accessory', rarity: 'god', realm: 'nokotan', source: 'raid', raidOnly: 'deerClubFounding',
      desc: 'Raid-exclusive. Torako brushes everyone in the club. It is weirdly relaxing and weirdly strengthening.', mods: { regenPct: 0.006, hpPct: 0.25, atkPct: 0.15 } },
    nokoAntlers: { id: 'nokoAntlers', name: 'Nokotan\'s Antlers', slot: 'weapon', rarity: 'god', realm: 'nokotan', source: 'raid', raidOnly: 'nokotanRaid',
      desc: 'Raid-exclusive. She gave you a spare pair. They are a laser sword, an explosive, a rope and a banana storage. Absurdly powerful, like their owner.', mods: { atkPct: 0.6, critMult: 0.6, crit: 0.08, dmgPct: 0.2, luck: 20 } },
    tsucchiCharm: { id: 'tsucchiCharm', name: 'Tsucchi', slot: 'artifact', rarity: 'legend', realm: 'nokotan', source: 'dungeon', dungeonOnly: 'antlerSpace',
      desc: 'Dungeon relic (Inside the Antlers). Tsucchi has decided to live in your pocket. It eats your chalk and finds things.', mods: { materialPct: 0.3, luck: 10, essencePct: 0.15 } }
  });
  Object.assign(MD.data.recipes, {
    deerCracker: { out: { item: 'deerCracker', n: 5 }, cost: { hipokute: 10, cabbageHeart: 2, essence: 1e10 }, discover: [{ type: 'raid', raid: 'borosShip' }] },
    deerClubForm: { out: { item: 'deerClubForm' }, cost: { chalkDust: 14, deerCracker: 10, essence: 4e10 }, discover: [{ type: 'boss', enemy: 'torako' }] },
    nokoInvitation: { out: { item: 'nokoInvitation' }, cost: { banana: 12, deerCracker: 20, essence: 8e10 }, discover: [{ type: 'raid', raid: 'deerClubFounding' }] },
    deerClubBadge: { out: { equip: 'deerClubBadge' }, cost: { deerCracker: 10, chalkDust: 8, essence: 1e11 }, discover: [{ type: 'realm', realm: 'nokotan' }] },
    hinoUniform: { out: { equip: 'hinoUniform' }, cost: { chalkDust: 12, banana: 6, essence: 1.5e11 }, discover: [{ type: 'analysis', enemy: 'tanuki', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    bananaStorage: { id: 'bananaStorage', name: 'Banana Storage', group: 'material', realm: 'nokotan', desc: 'Store bananas in your antlers. You do not have antlers. It works anyway.',
      cost: { item: 'banana', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.03, regenPct: 0.0003 }, maxLevel: 60 },
    chalkDiet: { id: 'chalkDiet', name: 'Chalk Diet', group: 'material', realm: 'nokotan', desc: 'Tsucchi seems healthy on it.',
      cost: { item: 'chalkDust', base: 3, growth: 1.135 }, perLevel: { materialPct: 0.04, luck: 1 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    deerLogicStudy: { id: 'deerLogicStudy', name: 'Deer Logic', group: 'realm', realm: 'nokotan', sage: 15, cost: 1.5e6, time: 3600, req: ['disasterLevels'], needs: [{ type: 'realm', realm: 'nokotan' }], mods: { luck: 10, critMult: 0.15 },
      desc: 'My Deer Friend Nokotan. Great Sage stops asking why. +10 luck and +0.15× crit damage everywhere.' },
    deerTheory: { id: 'deerTheory', name: 'Applied Deer Theory', group: 'repeat', realm: 'nokotan', sage: 15, cost: 2e6, time: 2400, req: ['deerLogicStudy'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { dmgPct: 0.025, luck: 1 },
      desc: 'Repeatable (My Deer Friend Nokotan). Shikanoko nokonoko koshitantan: +2.5% damage and +1 luck per level.' }
  });
  MD.data.techNodes.deerCrackerPress = { name: 'Deer Cracker Press', icon: '🍘', tier: 3, realms: ['nokotan', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 120,
    cost: { research: 2e6, essence: 3e11, deerCracker: 20, magisteelAlloy: 6 }, out: { mods: { essencePct: 0.15, luck: 5 } },
    desc: 'A magisteel press that makes perfect deer crackers. The deer of every realm approve: more Essence and luck. Permanent.' };
  MD.data.caravanRoutes.nokotan = { name: 'Hino City', icon: '🦌', min: 130, risk: 0.1, danger: 'a deer that smelled crackers' };
  for (const it of ['banana', 'chalkDust', 'deerCracker']) MD.data.tradeGoods[it] = { realm: 'nokotan', base: 2e11 };
  Object.assign(MD.data.ingredients, { banana: 'zesty', deerCracker: 'lucky', chalkDust: 'crunchy' });
})(window.MD);

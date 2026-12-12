/* data/diaries.js — the secret realm The Slime Diaries (pure data). Lore: the spin-off manga by Shiba (original story Fuse,
   character design Mitz Vah) and its 2021 anime. Rimuru keeps a diary of a peaceful year in Tempest: a day off with Gobta in
   spring, a heatwave and a day at the lake (swimsuit complaints included), a summer festival with fireworks, the Bon Festival,
   Milim's visit, the sweet-potato harvest that Shion and Milim turn into a contest, Benimaru as the mascot of the winter fire-safety
   campaign, Youm and his friends arriving (and avoiding Hakuro's training), the great snow clearing, Christmas, and a New Year's
   shrine where Rimuru ends up enshrined himself. Veldora reads manga.
   Realm rule "Seasons of Tempest": the seasons turn with the clock — each lasts an hour, the same for everyone. In the realm:
   Spring +30% XP and a little regeneration, Summer +30% Essence and +10% critical chance, Autumn +50% materials, Winter enemies
   −20% damage and you +20% max HP. Logic: scripts/diaries.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.diariesConfig = {
    seasonMs: 3600000,
    seasons: [
      { id: 'spring', name: 'Spring', icon: '🌸', desc: 'Cherry blossoms and a day off: +30% XP and a little regeneration.', mods: { xpPct: 0.3, regenPct: 0.003 } },
      { id: 'summer', name: 'Summer', icon: '🎆', desc: 'Festival season, fireworks every night: +30% Essence and +10% critical chance.', mods: { essencePct: 0.3, crit: 0.1 } },
      { id: 'autumn', name: 'Autumn', icon: '🍠', desc: 'Harvest time — dig up everything: +50% materials.', mods: { materialPct: 0.5 } },
      { id: 'winter', name: 'Winter', icon: '❄', desc: 'Snow up to the roofs: everyone is slow and cold — enemies deal −20% damage, you have +20% max HP.', mods: { hpPct: 0.2 }, enemyAtk: 0.8 }
    ]
  };

  Object.assign(MD.data.items, {
    blankDiary: { id: 'blankDiary', name: 'Blank Diary', icon: '📔', desc: 'A notebook with a slime drawn on the cover. Somebody suggested keeping a diary of all this. (Carry one.)' },
    sweetPotato: { id: 'sweetPotato', name: 'Sweet Potato', icon: '🍠', desc: 'From the autumn harvest. Milim and Shion dug up most of the field competing over who dug up more.' },
    festivalLantern: { id: 'festivalLantern', name: 'Festival Lantern', icon: '🏮', desc: 'From Tempest\'s summer festival. The goblins made a thousand. Rimuru asked for a hundred.' },
    kagamiMochi: { id: 'kagamiMochi', name: 'Kagami Mochi', icon: '🍡', desc: 'Two rice cakes and an orange, for the New Year\'s shrine. The shrine turned out to be for you.' },
    snowballNotice: { id: 'snowballNotice', name: 'Snow Clearing Notice', icon: '☃', desc: 'Raid key: "All residents report for snow clearing." Hakuro will supervise. Youm would rather train. He would not. Consumed on entry.' },
    santaList: { id: 'santaList', name: 'The List', icon: '🎁', desc: 'Raid key: a list of who has been good this year. Shion wrote it. Everyone is on it. Twice. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    gobtaDayOff: base({ id: 'gobtaDayOff', name: 'Gobta\'s Day Off', rarity: 'extra', category: 'passive', element: null,
      description: 'Gobta spends his rare free days wandering about, falling into things and somehow coming out fine. Copied: the "somehow".',
      source: { type: 'copy', enemy: 'gobtaQ' }, active: null, passive: { luck: 8, speedPct: 0.04, playerEvasion: 0.03 }, slottable: false,
      upgrade: { base: 2e5, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    shionCooking: base({ id: 'shionCooking', name: 'Shion\'s Cooking', rarity: 'unique', category: 'magical', element: 'poison',
      description: 'Shion made lunch. With love. Served at speed. Copied — Great Sage would like it noted that this was not his idea.',
      source: { type: 'copy', enemy: 'shionQ' }, active: { kind: 'damage', cost: 10, cooldown: 9, mult: 1.6, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.5 }, { id: 'weaken', dur: 6 }], tags: ['dot'] },
      passive: null, slottable: true, upgrade: { base: 2e5, growth: 1.6, maxLevel: 10 }, counters: ['Regeneration'], restrictions: [] }),
    hakuroTraining: base({ id: 'hakuroTraining', name: 'Hakuro\'s Training', rarity: 'extra', category: 'passive', element: null,
      description: 'The old swordmaster trains everyone in Tempest, whether they asked or not. Youm hid in the snow to avoid it. Copied in full.',
      source: { type: 'copy', enemy: 'hakuroQ' }, active: null, passive: { xpPct: 0.1, crit: 0.04, accuracy: 0.05 }, slottable: false,
      upgrade: { base: 2.5e5, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    snowBody: base({ id: 'snowBody', name: 'Snow Body', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a snowman the goblins built in front of town hall. It did not mind. It was a very calm snowman.',
      source: { type: 'absorb', enemy: 'snowmanQ' }, active: null, passive: { hpPct: 0.08, resist: { water: 0.15 }, regenPct: 0.002 }, slottable: false,
      upgrade: { base: 2e5, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    mangaMastery: base({ id: 'mangaMastery', name: 'Manga Mastery', rarity: 'unique', category: 'passive', element: null,
      description: 'Veldora read every manga in Rimuru\'s memories and now quotes them in battle. Some of it actually works. Copied, with spoilers.',
      source: { type: 'copy', enemy: 'veldoraQ' }, active: null, passive: { analysisPct: 0.15, xpPct: 0.08, critMult: 0.15 }, slottable: false,
      upgrade: { base: 3e5, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    snowballBarrage: base({ id: 'snowballBarrage', name: 'Snowball Barrage', rarity: 'unique', category: 'physical', element: 'water',
      description: 'Raid-exclusive. The snow clearing became a snowball fight. Hakuro\'s snowballs have a rock in them. As a lesson.',
      source: { type: 'raid', raid: 'snowDay' }, active: { kind: 'damage', cost: 12, cooldown: 8, mult: 0.7, hits: 5, element: 'water', statuses: [{ id: 'slow', dur: 4 }], tags: [] },
      passive: { hpPct: 0.04 }, slottable: true, upgrade: { base: 4e5, growth: 1.6, maxLevel: 10 }, counters: ['Fast enemies'], restrictions: ['Raid-exclusive'] }),
    presentDelivery: base({ id: 'presentDelivery', name: 'Present Delivery', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. Everyone in Tempest got a present. You know who brought them. You will not say. Presents keep arriving: more Essence and materials.',
      source: { type: 'raid', raid: 'christmas' }, active: null, passive: { essencePct: 0.1, materialPct: 0.1, luck: 6 }, slottable: false,
      upgrade: { base: 5e5, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: ['Raid-exclusive'] }),
    fireworks: base({ id: 'fireworks', name: 'Summer Fireworks', rarity: 'unique', category: 'magical', element: 'fire', dungeonOnly: 'diaryPages',
      description: 'Dungeon secret (Rimuru\'s Diary, floor 40). Benimaru lit the summer festival\'s fireworks with his own flames. Nobody has let him near the fire-safety posters since.',
      source: { type: 'dungeon', dungeon: 'diaryPages' }, active: { kind: 'damage', cost: 18, cooldown: 14, mult: 1.2, hits: 6, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.4 }], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 5e5, growth: 1.7, maxLevel: 10 }, counters: ['Groups of fun'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    // Spring in Tempest
    gobtaQ: { id: 'gobtaQ', name: 'Gobta (Day Off)', kind: 'sapient', icon: '👺', desc: 'Gobta has the day off. He would like to spar. He would also like a nap. He cannot decide.',
      hp: 118.1, atk: 11.81, def: 6, interval: 0.9, element: 'physical', xp: 130, essence: 170, affinity: {}, traits: { evasion: 0.15 }, analysisRate: 12,
      absorb: NEVER('A friend.'), copy: { ability: 'gobtaDayOff', analysis: 100 }, drops: [{ item: 'festivalLantern', chance: 0.1 }], hidden: 'Lucky dodges.' },
    rangaQ: { id: 'rangaQ', name: 'Ranga (Playing Fetch)', kind: 'beast', icon: '🐺', desc: 'Ranga is the size of a carriage and believes he is a lap dog. He brought the stick back. And the tree.',
      hp: 103.7, atk: 10.37, def: 7, interval: 1.0, element: 'lightning', xp: 130, essence: 170, affinity: {}, traits: { charge: { name: 'Overjoyed Tackle', every: 3, windup: 1.5, mult: 3.2 } }, analysisRate: 12,
      absorb: NEVER('A good boy.'), drops: [{ item: 'festivalLantern', chance: 0.1 }], hidden: 'Interrupt the tackle (he will not mind).' },
    // A Summer at the Lake
    shionQ: { id: 'shionQ', name: 'Shion (Lunch Is Ready)', kind: 'sapient', icon: '🍱', desc: 'Shion made lunch for the lake trip. She would like you to try it. She would like you to try all of it.',
      hp: 91.2, atk: 9.12, def: 7, interval: 1.0, element: 'poison', xp: 135, essence: 175, affinity: {}, traits: { charge: { name: 'Homemade Bento', every: 3, windup: 1.8, mult: 3.6 } }, analysisRate: 10,
      absorb: NEVER('Predator refuses. Politely.'), copy: { ability: 'shionCooking', analysis: 100 }, drops: [{ item: 'festivalLantern', chance: 0.15 }], hidden: 'Interrupt the bento. For your own sake.' },
    gabiruQ: { id: 'gabiruQ', name: 'Gabiru (Swimsuit Contest)', kind: 'sapient', icon: '🦎', desc: 'Gabiru entered the swimsuit contest. There was no swimsuit contest. He organised one.',
      hp: 109.3, atk: 10.93, def: 8, interval: 1.0, element: 'water', xp: 135, essence: 175, affinity: { lightning: 1.3 }, traits: { enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 11,
      absorb: NEVER('A friend, if a dramatic one.'), drops: [{ item: 'festivalLantern', chance: 0.2 }], hidden: 'Gets passionate below 30%.' },
    // The Autumn Harvest
    geldQ: { id: 'geldQ', name: 'Geld (Harvest Foreman)', kind: 'sapient', icon: '🐗', desc: 'Geld runs the harvest. He has a schedule. Milim and Shion do not.',
      hp: 100.7, atk: 8.63, def: 10, interval: 1.2, element: 'physical', xp: 140, essence: 180, affinity: {}, traits: { charge: { name: 'Full Basket', every: 3, windup: 1.8, mult: 3.4 } }, analysisRate: 10,
      absorb: NEVER('A friend.'), drops: [{ item: 'sweetPotato', chance: 0.3 }], hidden: 'Interrupt the basket.' },
    hakuroQ: { id: 'hakuroQ', name: 'Hakuro (Training Hour)', kind: 'sapient', icon: '🗡', desc: 'The old swordmaster says it is time to train. It is always time to train.',
      hp: 93, atk: 10.14, def: 8, interval: 0.85, element: 'physical', xp: 140, essence: 180, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.6 } }, analysisRate: 9,
      absorb: NEVER('Your teacher.'), copy: { ability: 'hakuroTraining', analysis: 100 }, drops: [{ item: 'sweetPotato', chance: 0.2 }], hidden: 'Counters careless basic attacks.' },
    // Snowbound Tempest
    snowmanQ: { id: 'snowmanQ', name: 'Town Hall Snowman', kind: 'construct', icon: '⛄', desc: 'The goblins built it. Then it got up. Nobody is quite sure whose magic did that. Probably Veldora\'s.',
      hp: 130.5, atk: 11.04, def: 10, interval: 1.2, element: 'water', xp: 145, essence: 185, affinity: { fire: 1.5 }, traits: { regen: 0.003 }, analysisRate: 10,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'snowBody', req: 10 }], items: { kagamiMochi: [0, 1] } }, hidden: 'Melts under fire; slowly rebuilds itself.' },
    benimaruQ: { id: 'benimaruQ', name: 'Benimaru (Fire Safety Mascot)', kind: 'sapient', icon: '🧯', desc: 'Benimaru is the face of the winter fire-safety campaign. His fire is very safe. Mostly.',
      hp: 84.1, atk: 9.11, def: 8, interval: 1.0, element: 'fire', xp: 145, essence: 185, affinity: { water: 1.3 }, traits: { charge: { name: 'Safety Demonstration', every: 3, windup: 1.8, mult: 3.8 } }, analysisRate: 9,
      absorb: NEVER('Your general.'), drops: [{ item: 'kagamiMochi', chance: 0.15 }], hidden: 'Interrupt the "demonstration".' },
    milimQ: { id: 'milimQ', name: 'Milim Nava (Visiting!)', kind: 'sapient', icon: '💗', boss: true, desc: 'Boss. The Destroyer, oldest of the Demon Lords, Rimuru\'s best friend. She came to play. Playing with Milim is a boss fight.',
      hp: 101.9, atk: 10.19, def: 12, interval: 0.8, element: 'arcane', xp: 10000, essence: 40000, affinity: {},
      traits: { enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Drago Nova (Just for Fun)', every: 4, windup: 2.4, mult: 7 } }, analysisRate: 4,
      absorb: NEVER('Best friends do not absorb each other.'), drops: [{ item: 'sweetPotato', chance: 1, n: 4 }], hidden: 'Gets excited below 40%. Interrupt Drago Nova.' },
    // The New Year's Shrine (secret)
    veldoraQ: { id: 'veldoraQ', name: 'Veldora (Manga Edition)', kind: 'sapient', icon: '🐉', desc: 'The Storm Dragon, in human form, holding a manga. He would like to demonstrate a technique he read about. It is from a cooking manga.',
      hp: 81.7, atk: 8.17, def: 10, interval: 1.0, element: 'lightning', xp: 150, essence: 195, affinity: {}, traits: { charge: { name: 'Technique From Chapter 112', every: 3, windup: 2, mult: 4.2 } }, analysisRate: 6,
      absorb: NEVER('He would never let you hear the end of it.'), copy: { ability: 'mangaMastery', analysis: 100 }, drops: [{ item: 'kagamiMochi', chance: 0.3 }], hidden: 'Interrupt the technique.' },
    mochiGolem: { id: 'mochiGolem', name: 'Mochi Golem', kind: 'construct', icon: '🍡', desc: 'A New Year\'s rice cake that got too much blessing at a shrine dedicated to a slime. It sticks.',
      hp: 133.7, atk: 10.5, def: 11, interval: 1.2, element: 'physical', xp: 150, essence: 195, affinity: { fire: 1.3 }, traits: { evasion: 0.05 }, analysisRate: 10,
      absorb: { mana: 30, conditions: [], grants: [], items: { kagamiMochi: [1, 1] } }, hidden: 'Sticky.' },
    // Raids
    snowSquad: { id: 'snowSquad', name: 'Hobgoblin Snow Squad', kind: 'sapient', icon: '❄', raid: true, desc: 'Gobta\'s squad was supposed to clear the snow. They built a fort instead.', hp: 102.5, atk: 10.25, def: 8, interval: 0.9, element: 'water', xp: 150, essence: 200, affinity: { fire: 1.2 }, traits: { evasion: 0.1 }, analysisRate: 9, absorb: null, hidden: 'Duck behind their fort.' },
    hakuroSnow: { id: 'hakuroSnow', name: 'Hakuro (Snowball Instructor)', kind: 'sapient', icon: '☃', raid: true, boss: true, desc: 'Hakuro has decided the snowball fight is training. Youm has decided to hide. Neither will work.',
      hp: 109.7, atk: 10.97, def: 12, interval: 0.8, element: 'water', xp: 14000, essence: 55000, affinity: { fire: 1.2 }, traits: { counter: { chance: 0.2, mult: 1.8 }, evasion: 0.12, charge: { name: 'Snowball With a Rock in It', every: 4, windup: 2.2, mult: 7.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Counters; evasive. Interrupt the "lesson".' },
    presentMimic: { id: 'presentMimic', name: 'Present That Is Moving', kind: 'construct', icon: '🎁', raid: true, desc: 'Somebody wrapped something that did not want to be wrapped.', hp: 76.7, atk: 7.67, def: 9, interval: 1.0, element: 'physical', xp: 150, essence: 200, affinity: { fire: 1.2 }, traits: { charge: { name: 'Surprise!', every: 3, windup: 1.4, mult: 3.4 } }, analysisRate: 8, absorb: null, hidden: 'Interrupt the surprise.' },
    santaVeldora: { id: 'santaVeldora', name: 'Santa Claus (Definitely Not Veldora)', kind: 'sapient', icon: '🎅', raid: true, boss: true, desc: 'A very large Santa with a very loud laugh and a sack of manga. He insists he is not a dragon. Kukukuku.',
      hp: 104.1, atk: 10.41, def: 13, interval: 0.9, element: 'lightning', xp: 18000, essence: 70000, affinity: {}, traits: { barrier: { minMult: 2.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Storm of Presents', every: 4, windup: 2.4, mult: 8 } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×2.5 hit). Interrupt the storm of presents.' }
  });

  MD.data.realms.diaries = {
    id: 'diaries', name: 'The Slime Diaries', order: 27, implemented: true, secret: true,
    secretHint: 'After the Walpurgis Banquet, Milim says Tempest is "the most fun place ever" and asks what you do there on normal days. You have never written it down. (Attend a Walpurgis Banquet, then carry a Blank Diary.)',
    tagline: 'A peaceful year in Tempest, one diary entry at a time.',
    desc: 'No wars, no Demon Lords (except Milim, visiting). Just the seasons in Tempest: blossoms, festivals, harvests, snow — and sparring with friends who never take it easy.',
    unlock: [{ type: 'walpurgis', value: 1 }, { type: 'item', item: 'blankDiary', value: 1 }],
    modifiers: [{ id: 'tempestSeasons', name: 'Seasons of Tempest', desc: 'The seasons turn with the clock — an hour each, the same for everyone. Spring: +30% XP and a little regeneration. Summer: +30% Essence, +10% critical chance. Autumn: +50% materials. Winter: enemies deal −20% damage, you have +20% max HP.' }],
    zones: [
      { id: 'springTempest', name: 'Spring in Tempest', desc: 'A rare day off. The blossoms are out, and Gobta wants to show you something he found.', mult: 150,
        pool: [{ enemy: 'gobtaQ', w: 3 }, { enemy: 'rangaQ', w: 2 }], killsToClear: 60, boss: null },
      { id: 'summerLake', name: 'A Summer at the Lake', desc: 'A heatwave, a lake trip, a lunch made with love. Bring a swimsuit. Bring antidotes.', mult: 160,
        pool: [{ enemy: 'shionQ', w: 2 }, { enemy: 'gabiruQ', w: 3 }], killsToClear: 65, boss: null },
      { id: 'autumnHarvest', name: 'The Autumn Harvest', desc: 'The sweet-potato fields. Somebody turned the harvest into a contest. Somebody always does.', mult: 172,
        pool: [{ enemy: 'geldQ', w: 3 }, { enemy: 'hakuroQ', w: 2 }], killsToClear: 70, boss: null },
      { id: 'winterTempest', name: 'Snowbound Tempest', desc: 'Snow up to the roofs, a fire-safety campaign, and a Demon Lord who came to play.', mult: 188,
        pool: [{ enemy: 'snowmanQ', w: 3 }, { enemy: 'benimaruQ', w: 2 }], killsToClear: 75, boss: 'milimQ' },
      { id: 'newYearShrine', name: 'The New Year\'s Shrine', desc: 'Tempest built a shrine for the first visit of the year. The god it is dedicated to looks familiar. It is you.', mult: 180,
        secret: [{ type: 'analysis', enemy: 'benimaruQ', value: 100 }], secretHint: 'Benimaru\'s campaign posters mention "the new shrine on the hill — no open flames". There is no shrine on your map. (Fully analyse Benimaru.)',
        pool: [{ enemy: 'veldoraQ', w: 2 }, { enemy: 'mochiGolem', w: 3 }], killsToClear: 40, boss: null }
    ]
  };
  MD.data.realmOrder.push('diaries');
  MD.data.epSources.boss.milimQ = 10;

  Object.assign(MD.data.raids, {
    snowDay: { id: 'snowDay', realm: 'diaries', name: 'The Great Snow Clearing', icon: '☃',
      desc: 'Heavy snow traps the town. Everyone reports to clear it. It becomes a snowball fight in about four minutes.',
      unlock: [{ type: 'boss', enemy: 'milimQ' }], key: 'snowballNotice', mult: 205,
      phases: [
        { name: 'The Snow Fort', enemy: 'snowSquad', waves: 4, briefing: 'Gobta\'s squad behind a snow fort. A little evasive.' },
        { name: 'Hakuro', enemy: 'hakuroSnow', waves: 1, briefing: 'Counters and dodges. Interrupt the snowball with a rock in it.' }
      ],
      exclusive: { abilities: ['snowballBarrage'], equipment: ['kurobeScarf'] },
      repeat: { items: { kagamiMochi: [2, 4], sweetPotato: [1, 2] }, fragments: 12 } },
    christmas: { id: 'christmas', realm: 'diaries', name: 'Where Is Santa Claus?', icon: '🎅',
      desc: 'Tempest celebrates Christmas: decorations, cake, presents, songs. And a Santa nobody hired.',
      unlock: [{ type: 'raid', raid: 'snowDay' }], key: 'santaList', mult: 235,
      phases: [
        { name: 'The Presents', enemy: 'presentMimic', waves: 3, briefing: 'Presents that move. Interrupt the surprise.' },
        { name: 'Santa Claus', enemy: 'santaVeldora', waves: 1, briefing: 'Barrier (×2.5 hit). Interrupt the storm of presents.' }
      ],
      exclusive: { abilities: ['presentDelivery'], equipment: ['santaHat'] },
      repeat: { items: { festivalLantern: [3, 5], kagamiMochi: [2, 3] }, fragments: 14 } }
  });

  MD.data.dungeons.diaryPages = { id: 'diaryPages', realm: 'diaries', name: 'Rimuru\'s Diary', icon: '📔',
    desc: 'Every page is a day in Tempest. Turn enough pages and you find the ones Rimuru never meant anyone to read.',
    unlock: [{ type: 'boss', enemy: 'milimQ' }], baseMult: 160, growth: 1.05, relic: 'slimeDiary',
    secret: { floor: 40, ability: 'fireworks', hint: 'A page with a burn mark and a note: "Benimaru, the fireworks are for the SKY."' },
    deep: { floor: 100, equip: 'tempestShrineCharm', hint: 'The last page: a drawing of a shrine with a slime in it, and a lucky charm taped to the paper.' } };

  Object.assign(MD.data.equipment, {
    festivalYukata: { id: 'festivalYukata', name: 'Festival Yukata', slot: 'armor', rarity: 'rare', realm: 'diaries', source: 'craft',
      desc: 'Shuna sewed one for everyone for the summer festival. Yours has little slimes on it.', mods: { hpPct: 0.14, defPct: 0.08, essencePct: 0.08 } },
    harvestBasket: { id: 'harvestBasket', name: 'Geld\'s Harvest Basket', slot: 'artifact', rarity: 'rare', realm: 'diaries', source: 'craft',
      desc: 'Holds an entire field of sweet potatoes. Geld weaves them himself, in the evenings.', mods: { materialPct: 0.15, regenPct: 0.002 } },
    kurobeScarf: { id: 'kurobeScarf', name: 'Winter Scarf', slot: 'accessory', rarity: 'unique', realm: 'diaries', source: 'raid', raidOnly: 'snowDay',
      desc: 'Raid-exclusive. Knitted for the snow clearing. Very warm, very long, very orange.', mods: { hpPct: 0.18, atkPct: 0.12, resist: { water: 0.15 } } },
    santaHat: { id: 'santaHat', name: 'Santa Hat', slot: 'accessory', rarity: 'legend', realm: 'diaries', source: 'raid', raidOnly: 'christmas',
      desc: 'Raid-exclusive. It fell off a very large Santa with a very familiar laugh. Presents seem to follow whoever wears it.', mods: { essencePct: 0.15, materialPct: 0.12, luck: 10, atkPct: 0.1 } },
    slimeDiary: { id: 'slimeDiary', name: 'Rimuru\'s Diary', slot: 'artifact', rarity: 'legend', realm: 'diaries', source: 'dungeon', dungeonOnly: 'diaryPages',
      desc: 'Dungeon relic (Rimuru\'s Diary). A year of peaceful days, written down. Reading it makes the next one go better.', mods: { xpPct: 0.15, essencePct: 0.1, hpPct: 0.1 } },
    tempestShrineCharm: { id: 'tempestShrineCharm', name: 'Tempest Shrine Charm', slot: 'accessory', rarity: 'god', realm: 'diaries', source: 'dungeon', dungeonOnly: 'diaryPages',
      desc: 'Dungeon secret (Rimuru\'s Diary, floor 100). A New Year\'s charm from the shrine dedicated to you. It works. You are not sure how to feel about that.', mods: { luck: 25, crit: 0.06, xpPct: 0.2, essencePct: 0.2 } }
  });
  Object.assign(MD.data.recipes, {
    blankDiary: { out: { item: 'blankDiary' }, cost: { spiderSilk: 10, hipokute: 20, essence: 3e6 }, discover: [{ type: 'walpurgis', value: 1 }] },
    snowballNotice: { out: { item: 'snowballNotice' }, cost: { kagamiMochi: 8, festivalLantern: 4, essence: 6e6 }, discover: [{ type: 'boss', enemy: 'milimQ' }] },
    santaList: { out: { item: 'santaList' }, cost: { festivalLantern: 10, sweetPotato: 10, essence: 1.2e7 }, discover: [{ type: 'raid', raid: 'snowDay' }] },
    festivalYukata: { out: { equip: 'festivalYukata' }, cost: { festivalLantern: 8, spiderSilk: 6, essence: 3e6 }, discover: [{ type: 'realm', realm: 'diaries' }] },
    harvestBasket: { out: { equip: 'harvestBasket' }, cost: { sweetPotato: 12, essence: 4e6 }, discover: [{ type: 'analysis', enemy: 'geldQ', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    potatoHarvest: { id: 'potatoHarvest', name: 'Sweet Potato Harvest', group: 'material', realm: 'diaries', desc: 'Roasted sweet potatoes for everyone, every autumn. Warm hands, full stomachs.',
      cost: { item: 'sweetPotato', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.02, regenPct: 0.0002 }, maxLevel: 60 },
    lanternFestival: { id: 'lanternFestival', name: 'Lantern Festival', group: 'material', realm: 'diaries', desc: 'More lanterns every summer. The goblins have stopped asking how many.',
      cost: { item: 'festivalLantern', base: 3, growth: 1.12 }, perLevel: { essencePct: 0.03, xpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    diaryKeeping: { id: 'diaryKeeping', name: 'Keeping a Diary', group: 'realm', realm: 'diaries', sage: 10, cost: 12000, time: 1200, req: ['spiritSight'], needs: [{ type: 'realm', realm: 'diaries' }], mods: { xpPct: 0.08, analysisPct: 0.1 },
      desc: 'The Slime Diaries. Write down what happened today — Great Sage remembers everything anyway, but it is not the same: +8% XP, +10% analysis speed.' },
    seasonalCalendar: { id: 'seasonalCalendar', name: 'Tempest\'s Seasonal Calendar', group: 'repeat', realm: 'diaries', sage: 10, cost: 14000, time: 900, req: ['diaryKeeping'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { essencePct: 0.02, xpPct: 0.02 },
      desc: 'Repeatable (The Slime Diaries). One more festival on the calendar: +2% Essence and +2% XP per level.' }
  });
  MD.data.techNodes.hotSpring = { name: 'Tempest Hot Spring', icon: '♨', tier: 2, realms: ['diaries', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 45,
    cost: { research: 15000, essence: 2e7, sweetPotato: 20, magisteelAlloy: 6 }, out: { mods: { regenPct: 0.002, hpPct: 0.04 } },
    desc: 'Magisteel pipes, Axel\'s hot-spring know-how and a winter of sweet potatoes for the workers. Everyone soaks. Permanent: more regeneration and max HP.' };
  MD.data.caravanRoutes.diaries = { name: 'Tempest (another season)', icon: '📔', min: 50, risk: 0.04, danger: 'a sweet-potato contest that got out of hand' };
  for (const it of ['sweetPotato', 'festivalLantern', 'kagamiMochi']) MD.data.tradeGoods[it] = { realm: 'diaries', base: 1e6 };
  Object.assign(MD.data.ingredients, { sweetPotato: 'hearty', kagamiMochi: 'savory', festivalLantern: 'lucky' });
})(window.MD);

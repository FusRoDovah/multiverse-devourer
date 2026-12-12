/* data/gintama.js — the secret realm Gintama (pure data). Lore: Hideaki Sorachi's manga.
   An alternate Edo: aliens (the Amanto) arrived, the shogunate gave in, and swords were banned. Gintoki Sakata — once the
   "Shiroyasha" of the Joui war, now a lazy odd-jobs man with a wooden sword bought from a TV shopping channel and a
   strawberry-milk habit — runs the Yorozuya with Shinpachi and Kagura (a Yato with an umbrella gun) and their giant dog
   Sadaharu, above Otose's snack bar in Kabukicho. The Shinsengumi (Kondo, mayonnaise-loving Hijikata, sadistic Okita with his
   bazooka) police Edo; Katsura ("It's not Zura") and Elizabeth plot; Takasugi's Kiheitai sail the Benizakura; Hosen, King of the
   Night, rules Yoshiwara; Utsuro waits at the end. The series flips from gag chapters to deadly serious arcs without warning, and
   censors itself with a bleep.
   Realm rule "Genre Shift": the realm runs in arcs. Every 12 wins in its zones the arc changes — Comedy (enemies −35% damage, you
   +20% damage, +25% Essence), Serious (enemies +50% HP and ATK, you +30% damage, double Essence/XP and materials) or Parody (skills
   from other worlds +40%, telegraphs are censored, names get a bleep). Logic: scripts/gintama.js. Every joke here is original. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.gintamaConfig = {
    episode: 12,
    arcs: {
      comedy: { name: 'Comedy Arc', icon: '😂', desc: 'Nobody takes it seriously: enemies deal −35% damage; you deal +20% and earn +25% Essence.', enemyAtk: 0.65, mods: { dmgPct: 0.2, essencePct: 0.25 } },
      serious: { name: 'Serious Arc', icon: '⚔', desc: 'The music changes. Enemies have +50% HP and ATK; you deal +30% damage and earn double Essence, XP and materials.', enemyHp: 1.5, enemyAtk: 1.5, reward: 2, mods: { dmgPct: 0.3, materialPct: 1 } },
      parody: { name: 'Parody Arc', icon: '📺', desc: 'Everything looks a little like something else: skills from other worlds hit +40% harder, but every telegraph is censored.', borrowed: 0.4 }
    }
  };

  Object.assign(MD.data.items, {
    strawberryMilk: { id: 'strawberryMilk', name: 'Strawberry Milk', icon: '🍓', desc: 'Gintoki\'s fuel, sugar level "doctor\'s warning". Somewhere a door to Kabukicho opens for whoever carries a carton. (Carry one.)' },
    mayonnaise: { id: 'mayonnaise', name: 'Mayonnaise', icon: '🧴', desc: 'Hijikata puts it on everything. Everything. Nobody has the courage to tell him.' },
    jumpIssue: { id: 'jumpIssue', name: 'Weekly Shōnen J█mp', icon: '📕', desc: 'Monday\'s issue. Gintoki reads it at thirty. He will fight you for it. The bleep is for legal reasons.' },
    yatoUmbrellaShard: { id: 'yatoUmbrellaShard', name: 'Umbrella Ribs', icon: '☂', desc: 'Part of a Yato umbrella: a parasol, a shield and a gun. The Yato need the shade. The rest is a hobby.' },
    benizakuraChart: { id: 'benizakuraChart', name: 'Kiheitai Ship Chart', icon: '🗺', desc: 'Raid key: where the Kiheitai\'s ship will anchor tonight. Katsura drew it. Elizabeth corrected it. Consumed on entry.' },
    finalArcScript: { id: 'finalArcScript', name: 'The Final Arc (Draft 7)', icon: '📜', desc: 'Raid key: the series keeps saying it is ending. This time it seems serious. Probably. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    sadisticBazooka: base({ id: 'sadisticBazooka', name: 'Sadistic Bazooka', rarity: 'unique', category: 'physical', element: 'fire',
      description: 'Okita\'s bazooka, aimed at criminals and — preferably — at his vice-commander. Copied. Aim is your own business.',
      source: { type: 'copy', enemy: 'okitaQ' }, active: { kind: 'damage', cost: 28, cooldown: 9, mult: 4.6, pierce: 0.5, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.4 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.2e13, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    mayoAddiction: base({ id: 'mayoAddiction', name: 'Mayonnaise Addiction', rarity: 'extra', category: 'passive', element: null,
      description: 'Hijikata\'s secret to stamina: a whole bottle on every meal. Copied. Your doctor would like a word.',
      source: { type: 'copy', enemy: 'hijikataQ' }, active: null, passive: { regenPct: 0.004, hpPct: 0.12, mealPowerPct: 0.1 }, slottable: false,
      upgrade: { base: 1.2e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    nightKingFist: base({ id: 'nightKingFist', name: 'Night King\'s Fist', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Hosen\'s fist, the strongest of the Yato, who hid from the sun in Yoshiwara for decades. Copied in the shade.',
      source: { type: 'copy', enemy: 'housen' }, active: { kind: 'damage', cost: 30, cooldown: 11, mult: 6.4, pierce: 0.6, element: 'physical', statuses: [{ id: 'stun', dur: 1.4 }], tags: ['interrupt'] },
      passive: { basicMult: 0.1 }, slottable: true, upgrade: { base: 2e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    shiroyashaSoul: base({ id: 'shiroyashaSoul', name: 'Soul of the Shiroyasha', rarity: 'ultimate', category: 'passive', element: null,
      description: 'The white demon of the Joui war, now asleep on a couch in Kabukicho. When something he cares about is in danger, he wakes up. Copied — the couch stays.',
      source: { type: 'copy', enemy: 'gintokiQ' }, active: null, passive: { atkPct: 0.15, crit: 0.05, critMult: 0.2, undying: 0.05 }, slottable: false,
      upgrade: { base: 2.5e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    elizabethSign: base({ id: 'elizabethSign', name: 'Elizabeth\'s Sign', rarity: 'unique', category: 'control', element: null,
      description: 'Raid-exclusive. Elizabeth never speaks; Elizabeth holds up a sign. Enemies stop to read it. Nobody knows what Elizabeth is.',
      source: { type: 'raid', raid: 'kiheitai' }, active: { kind: 'status', cost: 24, cooldown: 13, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2.4 }, { id: 'weaken', dur: 8 }], tags: ['interrupt'] },
      passive: { luck: 8 }, slottable: true, upgrade: { base: 2.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    silverSoul: base({ id: 'silverSoul', name: 'Silver Soul', rarity: 'ultimate', category: 'physical', element: 'holy',
      description: 'Raid-exclusive. The final arc\'s answer: a wooden sword, a soul that refuses to bend, and every friend he made showing up at once.',
      source: { type: 'raid', raid: 'silverSoulArc' }, active: { kind: 'damage', cost: 46, cooldown: 24, mult: 2.4, hits: 7, pierce: 0.8, element: 'holy', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['burst', 'interrupt'] },
      passive: { dmgPct: 0.08 }, slottable: true, upgrade: { base: 4e13, growth: 1.7, maxLevel: 10 }, counters: ['Immortals', 'Bosses'], restrictions: ['Raid-exclusive'] }),
    katsuraBomb: base({ id: 'katsuraBomb', name: 'It\'s Not a Bomb, It\'s Katsura', rarity: 'extra', category: 'magical', element: 'fire', dungeonOnly: 'undergroundArena',
      description: 'Dungeon secret (The Underground Arena, floor 40). Katsura always has a bomb. He insists on the correct name — his, not the bomb\'s.',
      source: { type: 'dungeon', dungeon: 'undergroundArena' }, active: { kind: 'damage', cost: 34, cooldown: 14, mult: 7.5, pierce: 0.4, element: 'fire', statuses: [{ id: 'stun', dur: 1 }], tags: ['burst'] },
      passive: { luck: 6 }, slottable: true, upgrade: { base: 4e13, growth: 1.7, maxLevel: 10 }, counters: ['Groups that should not stand so close'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    // Kabukicho
    amantoThug: { id: 'amantoThug', name: 'Amanto Thug', kind: 'sapient', icon: '👽', desc: 'An alien who came to Edo when the sky opened and decided the rules were for humans.',
      hp: 8.2, atk: 0.82, def: 11, interval: 1.0, element: 'physical', xp: 125000, essence: 210000, affinity: {}, traits: { charge: { name: 'Laser Blaster', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 10,
      absorb: NEVER('Even Predator has standards for what it eats on a Tuesday.'), drops: [{ item: 'jumpIssue', chance: 0.2 }], hidden: 'Interrupt the blaster.' },
    madao: { id: 'madao', name: 'Hasegawa (MADAO)', kind: 'sapient', icon: '🕶', desc: 'Once a shogunate official, now a Totally Useless Middle-Aged Man in sunglasses who lives in a cardboard box. He wins one fight a year.',
      hp: 13.8, atk: 1.38, def: 8, interval: 1.2, element: 'physical', xp: 125000, essence: 210000, affinity: {}, traits: { flee: { after: 12 } }, analysisRate: 10,
      absorb: NEVER('He has suffered enough.'), drops: [{ item: 'jumpIssue', chance: 0.3 }], hidden: 'Gives up and runs after a while. Understandable.' },
    // The Shinsengumi Barracks
    okitaQ: { id: 'okitaQ', name: 'Okita Sougo', kind: 'sapient', icon: '🎯', desc: 'The Shinsengumi\'s best swordsman, first division captain and most dedicated sadist. The bazooka is "for emergencies".',
      hp: 8.5, atk: 0.85, def: 10, interval: 0.9, element: 'fire', xp: 125200, essence: 210400, affinity: {}, traits: { evasion: 0.12, charge: { name: 'Bazooka "Accident"', every: 3, windup: 1.8, mult: 4.4 } }, analysisRate: 8,
      absorb: NEVER('A policeman. Technically.'), copy: { ability: 'sadisticBazooka', analysis: 100 }, drops: [{ item: 'mayonnaise', chance: 0.15 }], hidden: 'Evasive. Interrupt the "accident".' },
    hijikataQ: { id: 'hijikataQ', name: 'Hijikata Toushirou', kind: 'sapient', icon: '🧴', desc: 'The Demon Vice-Commander. Strict, chain-smoking, and the only man in Edo who drinks mayonnaise.',
      hp: 9.2, atk: 0.92, def: 12, interval: 1.0, element: 'physical', xp: 125200, essence: 210400, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.7 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.2 } }, analysisRate: 8,
      absorb: NEVER('A policeman.'), copy: { ability: 'mayoAddiction', analysis: 100 }, drops: [{ item: 'mayonnaise', chance: 0.35 }], hidden: 'Counters basic attacks; becomes a demon below 30%.' },
    // The Kiheitai Ship
    kiheitai: { id: 'kiheitai', name: 'Kiheitai Swordsman', kind: 'sapient', icon: '⛵', desc: 'Takasugi\'s radicals. They want to destroy the world that took their teacher. They are not here for jokes.',
      hp: 8.2, atk: 0.82, def: 12, interval: 1.0, element: 'physical', xp: 125400, essence: 210800, affinity: {}, traits: { charge: { name: 'Ship-Deck Slash', every: 3, windup: 1.7, mult: 4 } }, analysisRate: 9,
      absorb: NEVER('A samurai.'), drops: [{ item: 'yatoUmbrellaShard', chance: 0.1 }], hidden: 'Interrupt the slash.' },
    kiheitaiGunner: { id: 'kiheitaiGunner', name: 'Kiheitai Gunslinger', kind: 'sapient', icon: '🔫', desc: 'Two pistols and a very loud opinion about Takasugi. Do not argue the opinion.',
      hp: 10.9, atk: 1.09, def: 10, interval: 0.8, element: 'physical', xp: 125400, essence: 210800, affinity: {}, traits: { evasion: 0.15 }, analysisRate: 9,
      absorb: NEVER('A samurai, with guns.'), drops: [{ item: 'jumpIssue', chance: 0.2 }], hidden: 'Fast and hard to hit.' },
    // Yoshiwara
    hyakka: { id: 'hyakka', name: 'Hyakka Guard', kind: 'sapient', icon: '🗡', desc: 'Yoshiwara\'s guards, led by Tsukuyo. They throw kunai at anyone who causes trouble — and at Gintoki, as a rule.',
      hp: 8.8, atk: 0.88, def: 10, interval: 0.9, element: 'physical', xp: 125600, essence: 211200, affinity: {}, traits: { charge: { name: 'Kunai Volley', every: 3, windup: 1.5, mult: 3.6 } }, analysisRate: 9,
      absorb: NEVER('A guard of Yoshiwara.'), drops: [{ item: 'yatoUmbrellaShard', chance: 0.2 }], hidden: 'Interrupt the volley.' },
    yatoWarrior: { id: 'yatoWarrior', name: 'Yato Warrior', kind: 'sapient', icon: '☂', desc: 'The strongest warrior race of the Amanto. Pale, hungry, and holding an umbrella that is also a gun.',
      hp: 9.9, atk: 0.99, def: 12, interval: 1.0, element: 'physical', xp: 125600, essence: 211200, affinity: { holy: 1.2 }, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 8,
      absorb: NEVER('A Yato.'), drops: [{ item: 'yatoUmbrellaShard', chance: 0.35 }], hidden: 'Bloodlust takes over below 40%.' },
    housen: { id: 'housen', name: 'Hosen, King of the Night', kind: 'sapient', icon: '🌙', boss: true, desc: 'Boss. The Yato who rules Yoshiwara from underground, where the sun never reaches. He wanted to own the sun. He got a city of lanterns.',
      hp: 8, atk: 0.8, def: 16, interval: 1.0, element: 'physical', xp: 5000000, essence: 37000000, affinity: { holy: 1.3 },
      traits: { barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Night King\'s Fist', every: 4, windup: 2.2, mult: 8 } }, analysisRate: 4,
      absorb: NEVER('A Yato king.'), copy: { ability: 'nightKingFist', analysis: 100 }, drops: [{ item: 'yatoUmbrellaShard', chance: 1, n: 4 }], hidden: 'Barrier (×3 hit). Interrupt the fist. He hates the light.' },
    // The Yorozuya Office (secret)
    gintokiQ: { id: 'gintokiQ', name: 'Gintoki Sakata', kind: 'sapient', icon: '🍓', desc: 'Odd Jobs Gin. Will do any job for money, and most jobs for free if a friend asks. Silver hair, dead-fish eyes, wooden sword.',
      hp: 8.1, atk: 0.81, def: 13, interval: 0.9, element: 'physical', xp: 126400, essence: 212800, affinity: {}, traits: { counter: { chance: 0.2, mult: 2 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 } }, analysisRate: 5,
      absorb: NEVER('He would want rent for it.'), copy: { ability: 'shiroyashaSoul', analysis: 100 }, drops: [{ item: 'strawberryMilk', chance: 0.15 }], hidden: 'Counters often; serious below 30%.' },
    sadaharu: { id: 'sadaharu', name: 'Sadaharu', kind: 'beast', icon: '🐕', desc: 'The Yorozuya\'s dog. He is the size of a horse and greets people by biting their heads.',
      hp: 8.6, atk: 0.86, def: 11, interval: 1.1, element: 'physical', xp: 126000, essence: 212000, affinity: {}, traits: { charge: { name: 'Affectionate Head Bite', every: 3, windup: 1.8, mult: 4.2 } }, analysisRate: 9,
      absorb: { mana: 300, conditions: [], grants: [], items: { jumpIssue: [0, 1] } }, hidden: 'Interrupt the "greeting".' },
    // Raids
    kiheitaiElite: { id: 'kiheitaiElite', name: 'Kiheitai Elite', kind: 'sapient', icon: '⛵', raid: true, desc: 'Takasugi\'s inner circle. Serious arc music plays when they enter.', hp: 11.8, atk: 1.18, def: 12, interval: 1.0, element: 'physical', xp: 135000, essence: 230000, affinity: {}, traits: { evasion: 0.1 }, analysisRate: 8, absorb: null, hidden: 'Disciplined.' },
    nizoOkada: { id: 'nizoOkada', name: 'Nizo Okada (Benizakura)', kind: 'construct', icon: '🗡', raid: true, boss: true, desc: 'A blind assassin fused with the Benizakura, a sword that learns its wielder and eats him. The sword is winning.',
      hp: 10.6, atk: 1.06, def: 16, interval: 0.9, element: 'physical', xp: 6300000, essence: 47000000, affinity: { lightning: 1.2 }, traits: { barrier: { minMult: 3 }, counter: { chance: 0.15, mult: 1.8 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Benizakura Tendrils', every: 4, windup: 2.2, mult: 8.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit); counters. The sword learns — interrupt the tendrils.' },
    naraku: { id: 'naraku', name: 'Naraku Assassin', kind: 'sapient', icon: '🐦‍⬛', raid: true, desc: 'The shogunate\'s crows in straw hats. They kill quietly and come in numbers.', hp: 11.5, atk: 1.15, def: 12, interval: 0.85, element: 'physical', xp: 135000, essence: 230000, affinity: {}, traits: { evasion: 0.12 }, analysisRate: 7, absorb: null, hidden: 'Quick and hard to hit.' },
    utsuro: { id: 'utsuro', name: 'Utsuro', kind: 'sapient', icon: '🕯', raid: true, boss: true, desc: 'An immortal who has been killed so many times he wants the world to end. He was once the teacher of the boys who fight him.',
      hp: 8.2, atk: 0.82, def: 17, interval: 0.9, element: 'arcane', xp: 9000000, essence: 66000000, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 3.5 }, possession: { times: 2, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Altana Surge', every: 4, windup: 2.6, mult: 10, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Immortal: comes back twice unless fully analysed. Barrier (×3.5 hit). Interrupt the surge or lose your buffs.' }
  });

  MD.data.realms.gintama = {
    id: 'gintama', name: 'Gintama', order: 25, implemented: true, secret: true,
    secretHint: 'Someone in Amestris left an empty carton of strawberry milk and a note: "Rent\'s due. — Odd Jobs Gin". (Defeat Lust, then carry Strawberry Milk.)',
    tagline: 'If you have time to worry, run. Unless it is a comedy chapter.',
    desc: 'An Edo where aliens landed and swords were banned. A lazy samurai with a wooden sword does odd jobs above a snack bar. Next week it might be a tragedy.',
    unlock: [{ type: 'boss', enemy: 'lust' }, { type: 'item', item: 'strawberryMilk', value: 1 }],
    modifiers: [{ id: 'genreShift', name: 'Genre Shift', desc: 'This world runs in arcs. Every 12 wins in its zones, the arc changes: Comedy (enemies −35% damage; you +20% damage, +25% Essence), Serious (enemies +50% HP and ATK; you +30% damage, double Essence, XP and materials) or Parody (skills from other worlds +40%, but every telegraph is censored).' }],
    zones: [
      { id: 'kabukicho', name: 'Kabukicho', desc: 'Edo\'s red-light district: hostess clubs, snack bars, aliens and one useless middle-aged man.', mult: 6150,
        pool: [{ enemy: 'amantoThug', w: 3 }, { enemy: 'madao', w: 2 }], killsToClear: 270, boss: null },
      { id: 'shinsengumiHQ', name: 'The Shinsengumi Barracks', desc: 'The shogunate\'s police force. They are fighting each other, mostly over mayonnaise.', mult: 6230,
        pool: [{ enemy: 'okitaQ', w: 2 }, { enemy: 'hijikataQ', w: 3 }], killsToClear: 280, boss: null },
      { id: 'kiheitaiShip', name: 'The Kiheitai Ship', desc: 'A warship in the night sky over Edo. The music has changed. This is a serious arc.', mult: 6310,
        pool: [{ enemy: 'kiheitai', w: 3 }, { enemy: 'kiheitaiGunner', w: 2 }], killsToClear: 290, boss: null },
      { id: 'yoshiwara', name: 'Yoshiwara', desc: 'A city of lanterns under the ground, ruled by a Yato who hates the sun.', mult: 6450,
        pool: [{ enemy: 'hyakka', w: 2 }, { enemy: 'yatoWarrior', w: 3 }], killsToClear: 300, boss: 'housen' },
      { id: 'yorozuya', name: 'The Yorozuya Office', desc: 'Above Otose\'s snack bar. Rent is three months late. The boss is asleep under a magazine.', mult: 6380,
        secret: [{ type: 'analysis', enemy: 'madao', value: 100 }], secretHint: 'Hasegawa knows a guy who does odd jobs. He owes him money. (Fully analyse Hasegawa.)',
        pool: [{ enemy: 'gintokiQ', w: 2 }, { enemy: 'sadaharu', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('gintama');
  MD.data.epSources.boss.housen = 46;

  Object.assign(MD.data.raids, {
    kiheitai: { id: 'kiheitai', realm: 'gintama', name: 'The Benizakura Arc', icon: '🗡',
      desc: 'The Kiheitai\'s ship carries a sword that eats its wielder. Katsura went missing near it. Elizabeth is holding a sign that says "help".',
      unlock: [{ type: 'boss', enemy: 'housen' }], key: 'benizakuraChart', mult: 6700,
      phases: [
        { name: 'The Kiheitai', enemy: 'kiheitaiElite', waves: 4, briefing: 'Takasugi\'s inner circle. Disciplined, and the music is serious.' },
        { name: 'Nizo Okada', enemy: 'nizoOkada', waves: 1, briefing: 'Barrier (×3 hit); counters. Interrupt the Benizakura\'s tendrils.' }
      ],
      exclusive: { abilities: ['elizabethSign'], equipment: ['lakeToya'] },
      repeat: { items: { jumpIssue: [4, 6], yatoUmbrellaShard: [1, 2] }, fragments: 225 } },
    silverSoulArc: { id: 'silverSoulArc', realm: 'gintama', name: 'The Silver Soul Arc', icon: '🕯',
      desc: 'The final arc. For real this time. Probably. Everyone Gintoki ever helped shows up to help back.',
      unlock: [{ type: 'raid', raid: 'kiheitai' }], key: 'finalArcScript', mult: 7000,
      phases: [
        { name: 'The Naraku', enemy: 'naraku', waves: 3, briefing: 'Quick assassins in straw hats.' },
        { name: 'Utsuro', enemy: 'utsuro', waves: 1, briefing: 'Immortal: comes back twice unless fully analysed. Barrier (×3.5 hit). Interrupt the surge.' }
      ],
      exclusive: { abilities: ['silverSoul'], equipment: ['yatoUmbrella'] },
      repeat: { items: { mayonnaise: [3, 5], yatoUmbrellaShard: [2, 4] }, fragments: 235 } }
  });

  MD.data.dungeons.undergroundArena = { id: 'undergroundArena', realm: 'gintama', name: 'The Underground Arena', icon: '🥊',
    desc: 'Under Kabukicho, the rich bet on fighters who cannot leave. Gintoki entered once, for a job. Floors go down; so do the odds.',
    unlock: [{ type: 'boss', enemy: 'housen' }], baseMult: 6200, growth: 1.05, relic: 'jumpBackIssue',
    secret: { floor: 40, ability: 'katsuraBomb', hint: 'A man with long hair in a cardboard disguise. "It is not Zura." It is.' },
    deep: { floor: 100, equip: 'okitaBazooka', hint: 'A bazooka with a sticky note: "For the vice-commander. Do not touch. — S.O."' } };

  Object.assign(MD.data.equipment, {
    yorozuyaKimono: { id: 'yorozuyaKimono', name: 'Wave-Pattern Kimono', slot: 'armor', rarity: 'legend', realm: 'gintama', source: 'craft',
      desc: 'White with blue waves, worn off one shoulder. It looks lazy. That is the point.', mods: { hpPct: 0.38, defPct: 0.2, crit: 0.03 } },
    shinsengumiBadge: { id: 'shinsengumiBadge', name: 'Shinsengumi Armband', slot: 'accessory', rarity: 'legend', realm: 'gintama', source: 'craft',
      desc: 'Official police business. Comes with a strict code of conduct and a free bottle of mayonnaise you did not ask for.', mods: { atkPct: 0.2, regenPct: 0.003, mealPowerPct: 0.08 } },
    lakeToya: { id: 'lakeToya', name: 'Wooden Sword "Lake Toya"', slot: 'weapon', rarity: 'god', realm: 'gintama', source: 'raid', raidOnly: 'kiheitai',
      desc: 'Raid-exclusive. Bought from a TV shopping channel. It has cut through steel, cannons and an alien warship. "Lake Toya" is carved on the hilt; nobody remembers why.', mods: { atkPct: 0.65, basicPct: 0.25, critMult: 0.3 } },
    yatoUmbrella: { id: 'yatoUmbrella', name: 'Kagura\'s Umbrella', slot: 'artifact', rarity: 'god', realm: 'gintama', source: 'raid', raidOnly: 'silverSoulArc',
      desc: 'Raid-exclusive. A Yato\'s purple parasol: shade, shield and a machine gun in the shaft. She uses it to hit people, mostly.', mods: { atkPct: 0.35, defPct: 0.2, dmgPct: 0.12, playerEvasion: 0.05 } },
    jumpBackIssue: { id: 'jumpBackIssue', name: 'Jump Back Issue', slot: 'accessory', rarity: 'legend', realm: 'gintama', source: 'dungeon', dungeonOnly: 'undergroundArena',
      desc: 'Dungeon relic (The Underground Arena). A battered old issue Gintoki traded his lunch for. Friendship, effort, victory — the three rules, in print.', mods: { xpPct: 0.18, atkPct: 0.12, luck: 8 } },
    okitaBazooka: { id: 'okitaBazooka', name: 'Okita\'s Bazooka', slot: 'weapon', rarity: 'god', realm: 'gintama', source: 'dungeon', dungeonOnly: 'undergroundArena',
      desc: 'Dungeon secret (The Underground Arena, floor 100). Standard Shinsengumi issue, aimed at criminals. Mostly at Hijikata.', mods: { atkPct: 0.55, abilityDmgPct: 0.25, bossDmgPct: 0.15 } }
  });
  Object.assign(MD.data.recipes, {
    strawberryMilk: { out: { item: 'strawberryMilk', n: 3 }, cost: { automailPart: 2, monsterMeat: 4, essence: 3e17 }, discover: [{ type: 'boss', enemy: 'lust' }] },
    benizakuraChart: { out: { item: 'benizakuraChart' }, cost: { jumpIssue: 24, yatoUmbrellaShard: 4, essence: 5e13 }, discover: [{ type: 'boss', enemy: 'housen' }] },
    finalArcScript: { out: { item: 'finalArcScript' }, cost: { mayonnaise: 14, yatoUmbrellaShard: 12, essence: 1e14 }, discover: [{ type: 'raid', raid: 'kiheitai' }] },
    yorozuyaKimono: { out: { equip: 'yorozuyaKimono' }, cost: { jumpIssue: 20, mayonnaise: 2, essence: 2e17 }, discover: [{ type: 'realm', realm: 'gintama' }] },
    shinsengumiBadge: { out: { equip: 'shinsengumiBadge' }, cost: { mayonnaise: 10, jumpIssue: 6, essence: 2.5e17 }, discover: [{ type: 'analysis', enemy: 'hijikataQ', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    jumpEveryMonday: { id: 'jumpEveryMonday', name: 'Jump Every Monday', group: 'material', realm: 'gintama', desc: 'Friendship, effort, victory. Read it every week, even at thirty.',
      cost: { item: 'jumpIssue', base: 4, growth: 1.12 }, perLevel: { xpPct: 0.03, atkPct: 0.015 }, maxLevel: 60 },
    mayoDiet: { id: 'mayoDiet', name: 'The Mayonnaise Diet', group: 'material', realm: 'gintama', desc: 'Hijikata\'s regimen. Nobody else survives it. You might.',
      cost: { item: 'mayonnaise', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.02, regenPct: 0.0003 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    samuraiSoul: { id: 'samuraiSoul', name: 'A Samurai\'s Soul', group: 'realm', realm: 'gintama', sage: 26, cost: 6e10, time: 3600, req: ['alchemyBasics'], needs: [{ type: 'realm', realm: 'gintama' }], mods: { atkPct: 0.06, critMult: 0.1 },
      desc: 'Gintama. Swords are banned, but the soul is not: +6% ATK and +10% critical damage everywhere.' },
    episodeArchive: { id: 'episodeArchive', name: 'The Episode Archive', group: 'repeat', realm: 'gintama', sage: 26, cost: 6.5e10, time: 2400, req: ['samuraiSoul'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { xpPct: 0.02, essencePct: 0.02 },
      desc: 'Repeatable (Gintama). Three hundred and sixty-seven episodes, rewatched: +2% XP and +2% Essence per level.' }
  });
  MD.data.techNodes.strawberryMilkPlant = { name: 'Strawberry Milk Plant', icon: '🍓', tier: 3, realms: ['gintama', 'delicious', 'fma'], req: ['magisteelAlloy'], min: 260,
    cost: { research: 6e10, essence: 4e17, jumpIssue: 30, magisteelAlloy: 24 }, out: { mods: { mealPowerPct: 0.12, regenPct: 0.002, xpPct: 0.05 } },
    desc: 'Senshi\'s cooking, Amestrian engineering and a samurai\'s sweet tooth. Kaijin is worried about the sugar. Permanent.' };
  MD.data.caravanRoutes.gintama = { name: 'Kabukicho', icon: '🏮', min: 245, risk: 0.3, danger: 'an unpaid tab at a hostess club' };
  for (const it of ['jumpIssue', 'mayonnaise', 'yatoUmbrellaShard']) MD.data.tradeGoods[it] = { realm: 'gintama', base: 5e16 };
  Object.assign(MD.data.ingredients, { mayonnaise: 'hearty', jumpIssue: 'lucky' });
})(window.MD);

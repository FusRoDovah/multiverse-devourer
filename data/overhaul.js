/* data/overhaul.js — ability overhaul, phase 2 (v1.100.0): TenSura and Jura → Fate.
   New evolution stages (skillEvolutions[id].stages), the new Ultimates and Stand they lead to, skills that God items
   give when Predator absorbs them (equipment.absorbSkill), and the floor-200 `abyss` secrets of these realms' dungeons.
   The rules that make each skill one of a kind live in scripts/signatures.js. Loaded after every other data file. */
(function (MD) {
  'use strict';
  const D = MD.data, AB = D.abilities, EV = D.skillEvolutions;
  const SC = { perLevel: 0.1, perMastery: 0.04 };
  const up = (base, growth) => ({ base, growth: growth || 1.6, maxLevel: 10 });
  const skill = o => Object.assign({ element: null, active: null, passive: null, slottable: false, scaling: SC, counters: [], synergies: [], restrictions: [], evolutionBranches: [] }, o);

  /* ---------- New skills ---------- */
  Object.assign(AB, {
    goalOfDeath: skill({ id: 'goalOfDeath', name: 'The Goal of All Life is Death', rarity: 'ultimate', category: 'magical', element: 'arcane', dungeonOnly: 'katzeCatacombs',
      description: 'Dungeon secret (Katze Catacombs, floor 200). Ainz Ooal Gown\'s World-class skill, wrapped around a super-tier spell: a great clock appears behind the caster, and when its hand comes round twelve seconds later, everything in reach simply dies. There is no resisting it.',
      source: { type: 'dungeon', dungeon: 'katzeCatacombs' },
      active: { kind: 'status', cost: 80, cooldown: 90, mult: 0, element: null, statuses: [], tags: [] },
      passive: { tieredDmgPct: 0.2 }, slottable: true, upgrade: up(5e9, 1.7), restrictions: ['Dungeon-exclusive'] }),
    returnByDeath: skill({ id: 'returnByDeath', name: 'Return by Death', rarity: 'ultimate', category: 'passive', dungeonOnly: 'watchtower',
      description: 'Dungeon secret (Pleiades Watchtower, floor 200). The Witch of Envy\'s blessing — or curse. When you die, you wake up a little earlier, remembering everything. You cannot tell anyone. You can only do better.',
      source: { type: 'dungeon', dungeon: 'watchtower' },
      passive: { analysisPct: 0.25, hpPct: 0.1 }, upgrade: up(5e9, 1.7), restrictions: ['Dungeon-exclusive', 'Not in raids'] }),
    kingCrimson: skill({ id: 'kingCrimson', name: 'King Crimson', rarity: 'stand', category: 'stand', element: 'physical', stand: true, dungeonOnly: 'cairoUnderground',
      description: 'Dungeon secret (Cairo Underground, floor 200). Diavolo\'s Stand. It erases a few seconds of time: everything in them happens, but nobody experiences it — except King Crimson\'s user, whom Epitaph shows exactly what will happen.',
      source: { type: 'dungeon', dungeon: 'cairoUnderground' },
      active: { kind: 'damage', cost: 30, cooldown: 16, mult: 3.2, element: 'physical', statuses: [], tags: ['interrupt'] },
      passive: { playerEvasion: 0.08, crit: 0.06, critMult: 0.3 }, upgrade: up(5e8), restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)', 'Dungeon-exclusive'] }),

    // Skills that God items leave behind when Predator absorbs them
    ramirisBlessing: skill({ id: 'ramirisBlessing', name: 'Labyrinth Blessing', rarity: 'unique', category: 'passive',
      description: 'Absorbed from the Resurrection Bracelet. Ramiris\' labyrinth rule, now written into you: in a dungeon, nobody really dies.',
      source: { type: 'absorbItem', item: 'resurrectionBracelet' }, passive: { hpPct: 0.1, dungeonLootPct: 0.1 }, upgrade: up(2e7) }),
    lichPhylactery: skill({ id: 'lichPhylactery', name: 'Phylactery of the Arch-Wizard', rarity: 'unique', category: 'passive',
      description: 'Absorbed from Keele\'s Phylactery. Centuries of an arch-wizard\'s study, without the lich\'s loneliness.',
      source: { type: 'absorbItem', item: 'keelePhylactery' }, passive: { manaPct: 0.25, tieredDmgPct: 0.1 }, upgrade: up(2e7) }),
    staffOfAinz: skill({ id: 'staffOfAinz', name: 'Staff of Ainz Ooal Gown', rarity: 'unique', category: 'magical', element: 'fire',
      description: 'Absorbed from the Guild Weapon of the Great Tomb. Forty-one players built it together. One of its jewels summons a Primal Fire Elemental.',
      source: { type: 'absorbItem', item: 'guildStaff' }, slottable: true,
      active: { kind: 'damage', cost: 40, cooldown: 30, mult: 3, element: 'fire', statuses: [], tags: [] }, upgrade: up(5e8, 1.7) }),
    gateOfBabylon: skill({ id: 'gateOfBabylon', name: 'Gate of Babylon', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Absorbed from the Key of the King\'s Law. The King of Heroes\' treasury opens behind you: the prototype of every weapon, fired like arrows.',
      source: { type: 'absorbItem', item: 'babylonKey' }, slottable: true,
      active: { kind: 'damage', cost: 30, cooldown: 14, mult: 0.6, hits: 8, element: 'physical', statuses: [], tags: [] }, upgrade: up(5e8, 1.7) }),
    avalonUtopia: skill({ id: 'avalonUtopia', name: 'Avalon: Everdistant Utopia', rarity: 'unique', category: 'defensive',
      description: 'Absorbed from Avalon. The sheath of Excalibur unfolds into a fortress of fairyland that nothing from this world can reach.',
      source: { type: 'absorbItem', item: 'avalon' }, passive: { regenPct: 0.004, defPct: 0.2 }, upgrade: up(5e8) })
  });
  Object.assign(D.equipment.resurrectionBracelet, { absorbSkill: 'ramirisBlessing' });
  Object.assign(D.equipment.keelePhylactery, { absorbSkill: 'lichPhylactery' });
  Object.assign(D.equipment.guildStaff, { absorbSkill: 'staffOfAinz' });
  Object.assign(D.equipment.babylonKey, { absorbSkill: 'gateOfBabylon' });
  Object.assign(D.equipment.avalon, { absorbSkill: 'avalonUtopia' });
  Object.assign(D.equipment.demonLordMantle, { absorbSkill: 'demonLordHaki' }); // woven from the Haki of every lord you bested

  /* ---------- Evolution chains ---------- */
  EV.bodyArmor.stages = [
    { name: 'Absolute Defense', rarity: 'unique', ep: 5,
      description: 'Multilayer Barrier becomes Absolute Defense: a barrier that does not weaken, only waits. Every few seconds, one blow simply does not land.',
      passive: { def: 10, defPct: 0.7, speedPct: -0.02, enemyAtkReduce: 0.04, resist: { fire: 0.15, poison: 0.15 } }, scaling: { perLevel: 0.12, perMastery: 0.04 }, upgrade: up(2e6) },
    { name: 'Uriel, Lord of Vows', rarity: 'ultimate', ep: 0, secretOnly: 'labyrinth', secretWhich: 'abyss',
      description: 'Rimuru\'s Ultimate Skill of protection, born from the vow to protect everyone. Absolute Defense, infinite prison, spatial control — and whoever strikes the vow pays for it.',
      passive: { def: 20, defPct: 1.2, hpPct: 0.3, enemyAtkReduce: 0.1, resist: { fire: 0.25, poison: 0.25, lightning: 0.15, water: 0.15 } }, scaling: { perLevel: 0.12, perMastery: 0.04 }, upgrade: up(5e9) }
  ];
  EV.mangaMastery = { name: 'Investigator', rarity: 'unique', ep: 5,
    description: 'Veldora\'s reading became research: Investigator takes everything apart until he understands it. Fully understood enemies take more damage.',
    passive: { analysisPct: 0.3, xpPct: 0.12, critMult: 0.3 }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e6),
    stages: [{ name: 'Faust, Lord of Investigation', rarity: 'ultimate', ep: 0, secretOnly: 'diaryPages', secretWhich: 'abyss',
      description: 'Veldora\'s Ultimate Skill. Truth-seeking taken to its end: whatever appears in front of you is already read, to the last page.',
      passive: { analysisPct: 0.6, xpPct: 0.2, critMult: 0.6, crit: 0.08 }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e9) }] };
  EV.dragoNova = { name: 'Drago Buster', rarity: 'unique', ep: 6,
    description: 'Milim\'s other signature: a blast of compressed magicules that leaves even a Demon Lord reeling.',
    active: { kind: 'damage', cost: 120, cooldown: 70, mult: 28, element: 'arcane', pierce: 0.8, statuses: [], tags: ['burst'] }, scaling: SC, upgrade: up(5e6, 1.7),
    stages: [{ name: 'Satanael, Lord of Wrath', rarity: 'ultimate', ep: 10, gate: [{ type: 'favour', lord: 'milim', value: 100 }],
      description: 'Milim\'s Ultimate Skill, the Wrath that awakened when her little dragon died. Great Sage only reconstructs it for someone Milim truly calls a friend. The longer the fight, the angrier it gets.',
      active: { kind: 'damage', cost: 120, cooldown: 70, mult: 40, element: 'arcane', pierce: 0.9, statuses: [], tags: ['burst'] }, passive: { atkPct: 0.25 }, scaling: SC, upgrade: up(5e9, 1.7) }] };
  EV.fireworks = { name: 'Hell Flare', rarity: 'unique', ep: 6,
    description: 'Benimaru stopped holding back: a dome of black flame closes over the target and burns inside it.',
    active: { kind: 'damage', cost: 24, cooldown: 14, mult: 1.6, hits: 6, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: ['burst'] }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e6, 1.7),
    stages: [{ name: 'Amaterasu', rarity: 'ultimate', ep: 10, gate: [{ type: 'ally', ally: 'benimaru' }],
      description: 'Benimaru\'s Ultimate Skill, the heat of the sun itself. Only with Benimaru named and at your side does Great Sage dare to reproduce it.',
      active: { kind: 'damage', cost: 30, cooldown: 14, mult: 2.4, hits: 6, element: 'fire', statuses: [{ id: 'burn', dur: 8, power: 0.7 }], tags: ['burst'] }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e9, 1.7) }] };
  EV.explosion = { name: 'Daily Explosion', rarity: 'magic', ep: 4,
    description: 'One Explosion a day, every day, for years. Megumin\'s chant is shorter now — and her first one each fight seems to cost her nothing at all.',
    active: { kind: 'damage', cost: 50, cooldown: 30, mult: 10, element: 'arcane', statuses: [], selfStatuses: [{ id: 'exhausted', dur: 6 }], tags: ['explosion', 'burst'] }, scaling: { perLevel: 0.12, perMastery: 0.06 }, upgrade: up(6e5, 1.7),
    stages: [{ name: 'Crimson Demon\'s Pride', rarity: 'unique', ep: 0, secretOnly: 'keeleDungeon', secretWhich: 'abyss',
      description: '"My name is Megumin! Arch-wizard of the Crimson Demons, and wielder of Explosion magic!" The strongest offensive magic, perfected by someone who never learned anything else.',
      active: { kind: 'damage', cost: 50, cooldown: 30, mult: 14, element: 'arcane', statuses: [], selfStatuses: [{ id: 'exhausted', dur: 6 }], tags: ['explosion', 'burst'] }, scaling: { perLevel: 0.12, perMastery: 0.06 }, upgrade: up(5e8, 1.7) }] };

  // JoJo: Stands that grow with their users
  const act3 = Object.assign({}, EV.echoes); for (const k in EV.echoes) delete EV.echoes[k]; // same object (data files never replace each other's ids)
  Object.assign(EV.echoes, { name: 'Echoes ACT2', rarity: 'stand', ep: 2,
    description: 'Echoes sheds its shell. ACT2\'s tail writes sound effects that come true: stick "SIZZLE" on something, and it burns.',
    active: { kind: 'damage', cost: 12, cooldown: 8, mult: 1.3, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.4 }], tags: [] },
    passive: { analysisPct: 0.12, speedPct: 0.05 }, scaling: SC, upgrade: up(380000), stages: [act3] });
  EV.killerQueen = { name: 'Killer Queen: Sheer Heart Attack', rarity: 'stand', ep: 3,
    description: 'Killer Queen\'s second bomb: a little tank in its left hand that hunts the hottest thing around. "Look here!"',
    active: { kind: 'damage', cost: 20, cooldown: 12, mult: 4.6, element: 'fire', statuses: [], tags: [] }, passive: { crit: 0.08, critMult: 0.3 }, scaling: SC, upgrade: up(900000),
    stages: [{ name: 'Killer Queen: Bites the Dust', rarity: 'stand', ep: 5, gate: [{ type: 'item', item: 'arrowFragment', value: 10 }],
      description: 'Pierced by the Arrow, Kira\'s Stand gains a third bomb: whoever learns his secret blows up, and time rewinds an hour so it happens again.',
      active: { kind: 'damage', cost: 24, cooldown: 12, mult: 5.2, element: 'fire', statuses: [], tags: ['interrupt'] }, passive: { crit: 0.1, critMult: 0.4 }, scaling: SC, upgrade: up(5e6) }] };
  EV.silverChariot = { name: 'Chariot Requiem', rarity: 'stand', ep: 5, gate: [{ type: 'item', item: 'arrowFragment', value: 10 }],
    description: 'Polnareff pierced Silver Chariot with the Arrow. What came out swaps souls and wanders, guarding the Arrow, controlled by nobody.',
    active: { kind: 'damage', cost: 18, cooldown: 7, mult: 0.7, hits: 5, pierce: 0.3, element: 'physical', statuses: [], tags: [] },
    passive: { speedPct: 0.16, playerEvasion: 0.06, enemyAtkReduce: 0.05 }, scaling: SC, upgrade: up(3e6) };

  /* ---------- Floor 200: the abyss secrets ---------- */
  const DG = D.dungeons;
  DG.labyrinth.abyss = { floor: 200, evolve: 'bodyArmor', stage: 3, hint: 'Ramiris built her labyrinth around a promise. At the very bottom, the promise is waiting for whoever keeps it.' };
  DG.keeleDungeon.abyss = { floor: 200, evolve: 'explosion', stage: 2, hint: 'Scorch marks on every wall. A Crimson Demon came down here every day to practise. Every. Single. Day.' };
  DG.katzeCatacombs.abyss = { floor: 200, ability: 'goalOfDeath', hint: 'In the deepest crypt, a clock with no numbers is ticking.' };
  DG.watchtower.abyss = { floor: 200, ability: 'returnByDeath', hint: 'The guardian of the tower swears she has watched you die on this floor before. Many times.' };
  DG.cairoUnderground.abyss = { floor: 200, ability: 'kingCrimson', hint: 'Some floors down here seem to be skipped. You never remember walking them, yet here you are.' };
  DG.grailCavern.abyss = { floor: 200, wish: 'grail', name: 'The Holy Grail', hint: 'The Greater Grail itself. It grants one wish — and every Servant you have ever contracted knows exactly what it should be.',
    text: 'Every Servant can ascend one stage past Masterwork (★5).' };
  DG.diaryPages.abyss = { floor: 200, evolve: 'mangaMastery', stage: 2, hint: 'Veldora annotated the last page. Then the margins. Then a second notebook. Then a third.' };

  /* ================= Phase 3 (v1.101.0): To Be Hero X → Youjo Senki, and Being X ================= */
  Object.assign(AB, {
    magicArmor: skill({ id: 'magicArmor', name: 'Magic Armor: Version One', rarity: 'unique', category: 'defensive', dungeonOnly: 'teleportLabyrinth',
      description: 'Dungeon secret (Teleportation Labyrinth, floor 200). The suit Rudeus built with Zanoba and Cliff to face a god\'s champion: a mountain of steel run on mana, which it drinks without pause.',
      source: { type: 'dungeon', dungeon: 'teleportLabyrinth' }, passive: { defPct: 0.6, hpPct: 0.25, atkPct: 0.15 }, upgrade: up(2e12), restrictions: ['Dungeon-exclusive', 'Drains 1% of your max mana per second in a fight'] }),
    controlContract: skill({ id: 'controlContract', name: 'Control Devil\'s Contract', rarity: 'ultimate', category: 'passive', dungeonOnly: 'eternityHotel',
      description: 'Dungeon secret (The Eternity Hotel, floor 200). Makima\'s power, copied: whatever she considers beneath her becomes hers. Every enemy you defeat obeys you in the next fight.',
      source: { type: 'dungeon', dungeon: 'eternityHotel' }, passive: { atkPct: 0.2, allyDmgPct: 0.3 }, upgrade: up(2e12, 1.7), restrictions: ['Dungeon-exclusive'] })
  });

  // Dragon Ball: Super Saiyan to Ultra Instinct; Kaioken on top of Blue
  EV.superSaiyan.stages = [
    { name: 'Super Saiyan 3', rarity: 'unique', ep: 6, description: 'Hair to the waist, no eyebrows, and a power that eats your ki faster than you can make it. Goku against Majin Buu.',
      passive: { atkPct: 0.5, speedPct: 0.15, hpPct: 0.15, critMult: 0.45, crit: 0.05 }, scaling: SC, upgrade: up(2e11) },
    { name: 'Super Saiyan God', rarity: 'ultimate', ep: 8, gate: [{ type: 'alliesNamed', value: 5 }],
      description: 'The ritual needs six righteous Saiyans holding hands. Five named allies and you will have to do. Red hair, a calm god\'s ki.',
      passive: { atkPct: 0.45, speedPct: 0.2, hpPct: 0.3, critMult: 0.4, crit: 0.06, regenPct: 0.003 }, scaling: SC, upgrade: up(2e12) },
    { name: 'Super Saiyan Blue', rarity: 'ultimate', ep: 10,
      description: 'Super Saiyan God Super Saiyan: god ki inside a Super Saiyan body. Blue hair, perfect control — and no stamina to waste.',
      passive: { atkPct: 0.6, speedPct: 0.2, hpPct: 0.3, critMult: 0.5, crit: 0.08, manaCostPct: 0.1 }, scaling: SC, upgrade: up(2e13) },
    { name: 'Ultra Instinct', rarity: 'ultimate', ep: 0, secretOnly: 'gravityChamber', secretWhich: 'abyss',
      description: 'The secret of the gods of destruction: the body moves on its own, without a single thought behind it. Silver eyes. Even Beerus could not do it.',
      passive: { atkPct: 0.7, speedPct: 0.3, hpPct: 0.35, critMult: 0.6, crit: 0.1, playerEvasion: 0.1 }, scaling: SC, upgrade: up(2e14) }
  ];
  EV.kaioken.stages = [{ name: 'Super Saiyan Blue Kaioken', rarity: 'unique', ep: 8, gate: [{ type: 'stage', ability: 'superSaiyan', value: 4 }],
    description: 'Kaioken on top of Super Saiyan Blue, against Hit and then Jiren. It should not be possible. It shreds your body from the inside.',
    active: { kind: 'damage', cost: 30, cooldown: 10, mult: 3.4, hits: 6, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt', 'recoil'] },
    passive: { speedPct: 0.15, atkPct: 0.1 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: up(5e12), restrictions: ['Recoil: 12% of your max HP per use'] }];

  // One Punch Man: Normal Punch → Consecutive Normal Punches → Serious Series → Zero Punch
  EV.onePunch.stages = [
    { name: 'Serious Series', rarity: 'unique', ep: 8, gate: [{ type: 'owns', ability: 'seriousPunch' }],
      description: 'Serious Side Hops so fast the afterimages crowd the battlefield; a Serious Table Flip that turns the ground over. He is being serious, for once.',
      active: { kind: 'damage', cost: 1, cooldown: 120, mult: 16, hits: 6, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] }, passive: { atkPct: 0.2, playerEvasion: 0.05 }, scaling: SC, upgrade: up(2e12, 1.7) },
    { name: 'Zero Punch', rarity: 'ultimate', ep: 0, secretOnly: 'monsterLair', secretWhich: 'abyss',
      description: 'In the fight with Cosmic Garou, Saitama went back in time and punched first. It is a normal punch. It also undoes what the fight did to you.',
      active: { kind: 'damage', cost: 1, cooldown: 120, mult: 30, hits: 6, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] }, passive: { atkPct: 0.3, playerEvasion: 0.05 }, scaling: SC, upgrade: up(2e13, 1.7) }
  ];

  // Single new stages for floor-200 secrets
  EV.fingertipDimension = { name: 'X: The Number One', rarity: 'hero', ep: 0, secretOnly: 'heroTower', secretWhich: 'abyss',
    description: 'At the top of the Hero Tower everyone believes in X — and in this world, what people believe in becomes true. The dimension changes with a flick of his finger, and it stays changed.',
    active: { kind: 'damage', cost: 36, cooldown: 14, mult: 4.5, hits: 3, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt', 'erase', 'flatten'] },
    passive: { atkPct: 0.25, dmgPct: 0.2 }, scaling: SC, upgrade: up(5e7) };
  EV.railcannon = { name: 'Malicious Railcannon', rarity: 'unique', ep: 0, secretOnly: 'cyberGrind', secretWhich: 'abyss',
    description: 'The third variant: the railcannon fires a Malicious Face\'s beam and explodes where it lands. V1 is not bothered by the blast. You will be, a little.',
    active: { kind: 'damage', cost: 40, cooldown: 22, mult: 13, pierce: 1, element: 'lightning', statuses: [], tags: ['burst'] }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e12) };
  EV.shikanokoSong = { name: 'Shikanoko Nokonoko Koshitantan (Full Version)', rarity: 'unique', ep: 0, secretOnly: 'antlerSpace', secretWhich: 'abyss',
    description: 'The full song, all of it, including the part nobody remembers. It does not leave your head. It does not leave anyone\'s head.',
    active: { kind: 'damage', cost: 40, cooldown: 30, mult: 11, hits: 4, pierce: 1, element: 'holy', statuses: [{ id: 'stun', dur: 3 }], tags: ['interrupt', 'burst'] }, passive: { dmgPct: 0.2, luck: 20 }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(5e12) };
  EV.turboPower.stages = [{ name: 'Full Turbo', rarity: 'unique', ep: 0, secretOnly: 'ballHunt', secretWhich: 'abyss',
    description: 'Both golden balls back where they belong — and Turbo Granny, for once, on the same side. Faster than anything in the city.',
    passive: { speedPct: 0.5, playerEvasion: 0.12, atkPct: 0.25 }, scaling: SC, upgrade: up(1e13) }];

  // Youjo Senki: Being X's Miracle → Elinium Sync → Miracle of God
  Object.assign(AB.prayerOfFaith, { description: 'Copied from an angel of the being that calls itself God. It is very strong. It also wants you to pray. Holy skills fill your Faith; full Faith brings a Miracle. Every life you choose once: pray, or defy him.' });
  EV.prayerOfFaith = { name: 'Elinium Sync', rarity: 'unique', ep: 6, gate: [{ type: 'gearHad', item: 'type95' }],
    description: 'Your mana runs through the Elinium Type 95 as if it were made for you. It was: Being X made it for whoever would pray.',
    passive: { abilityDmgPct: 0.18, regenPct: 0.004, mindProtection: 1 }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(1e12),
    stages: [{ name: 'Miracle of God', rarity: 'ultimate', ep: 0, secretOnly: 'rhineTrenches', secretWhich: 'abyss',
      description: 'At the end of the Rhine trenches, Being X finally gets what he wanted: a prayer that means it. Or at least one that sounds like it.',
      passive: { abilityDmgPct: 0.3, regenPct: 0.005, mindProtection: 1 }, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: up(2e13) }] };

  DG.heroTower.abyss = { floor: 200, evolve: 'fingertipDimension', stage: 1, hint: 'The real top floor. Everyone in the city is watching it, and believing.' };
  DG.teleportLabyrinth.abyss = { floor: 200, ability: 'magicArmor', hint: 'Below the deepest teleport circle: a workshop, and a suit of armour taller than a house.' };
  DG.gravityChamber.abyss = { floor: 200, evolve: 'superSaiyan', stage: 5, hint: 'At this gravity you stop thinking about dodging. Then you stop thinking at all.' };
  DG.monsterLair.abyss = { floor: 200, evolve: 'onePunch', stage: 3, hint: 'A crater from a fight that has not happened yet.' };
  DG.antlerSpace.abyss = { floor: 200, evolve: 'shikanokoSong', stage: 1, hint: 'Deep inside the antlers, the song is still playing. All of it.' };
  DG.eternityHotel.abyss = { floor: 200, ability: 'controlContract', hint: 'On the last floor, a woman with ringed eyes is waiting. She says you are a good dog.' };
  DG.cyberGrind.abyss = { floor: 200, evolve: 'railcannon', stage: 1, hint: 'Wave 200. The arena is scorched in the shape of a face.' };
  DG.ballHunt.abyss = { floor: 200, evolve: 'turboPower', stage: 2, hint: 'The second golden ball, at the very end of the hunt. Turbo Granny wants it too.' };
  DG.rhineTrenches.abyss = { floor: 200, evolve: 'prayerOfFaith', stage: 2, hint: 'The last trench ends in a church. Someone is waiting at the altar, and he is very pleased to see you.' };

  // The Holy Grail's wish: a fifth ascension stage
  D.ascensionConfig.stages.push({ shards: 25, essence: 4e10, mats: { blackMud: 10, projectedSword: 12 }, mastery: 10, grail: true });
})(window.MD);

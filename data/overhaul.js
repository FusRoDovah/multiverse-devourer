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

  /* ================= Phase 4 (v1.102.0): Gachiakuta → The Space Between, the secret realms, and God items to absorb ================= */
  Object.assign(AB, {
    // New Ultimates and secrets
    limitless: skill({ id: 'limitless', name: 'Limitless: Infinity', rarity: 'unique', category: 'defensive', element: 'arcane',
      description: 'Absorbed from Gojo\'s Blindfold. The Gojo clan\'s inherited technique: an infinite series between you and everything else. Things slow down as they come closer, and never quite arrive.',
      source: { type: 'absorbItem', item: 'gojoBlindfold' }, slottable: true,
      active: { kind: 'defend', cost: 20, cooldown: 12, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 3 }], tags: ['dodge'] },
      passive: { defPct: 0.15, manaPct: 0.1 }, upgrade: up(4e12, 1.7) }),
    monarchOfShadows: skill({ id: 'monarchOfShadows', name: 'Monarch of Shadows', rarity: 'ultimate', category: 'passive', dungeonOnly: 'gateRush',
      description: 'Dungeon secret (The Gate Rush, floor 200). Ashborn\'s power, inherited whole: the Shadow Monarch\'s army has no end, and death itself answers when you call. "Arise."',
      source: { type: 'dungeon', dungeon: 'gateRush' }, passive: { shadowPowerPct: 0.4, atkPct: 0.15 }, upgrade: up(2e13, 1.7), restrictions: ['Dungeon-exclusive'] }),
    sevenShadows: skill({ id: 'sevenShadows', name: 'The Seven Shadows', rarity: 'ultimate', category: 'passive', dungeonOnly: 'cultLabs',
      description: 'Dungeon secret (The Cult\'s Laboratories, floor 200). Alpha, Beta, Gamma, Delta, Epsilon, Zeta and Eta: the founding members of Shadow Garden, who believe every word of the backstory you made up. One of them is always nearby.',
      source: { type: 'dungeon', dungeon: 'cultLabs' }, passive: { allyDmgPct: 0.2, essencePct: 0.15 }, upgrade: up(2e13, 1.7), restrictions: ['Dungeon-exclusive'] }),

    // Skills that God items leave behind when Predator absorbs them (Phase 3 and Phase 4 realms)
    seatOfX: skill({ id: 'seatOfX', name: 'Believed In', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'seatOfX' },
      description: 'Absorbed from the Seat of X. In this city, what people believe in becomes real. They believe in whoever sits here.', passive: { dmgPct: 0.06 }, upgrade: up(5e9) }),
    waterKingStaff: skill({ id: 'waterKingStaff', name: 'Water King\'s Teaching', rarity: 'unique', category: 'magical', element: 'water', source: { type: 'absorbItem', item: 'aquaHeartia' },
      description: 'Absorbed from Aqua Heartia. Roxy\'s staff, and with it the lessons a Water King-class mage gave a boy who was afraid to leave his room.',
      slottable: true, active: { kind: 'damage', cost: 26, cooldown: 10, mult: 4.2, element: 'water', statuses: [{ id: 'soaked', dur: 8 }], tags: [] }, upgrade: up(2e10, 1.7) }),
    dragonRadar: skill({ id: 'dragonRadar', name: 'Dragon Radar', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'fourStarBall' },
      description: 'Absorbed from the Four-Star Dragon Ball. Grandpa Gohan\'s keepsake hums near anything rare. Bulma would want her radar back.', passive: { luck: 15, materialPct: 0.1 }, upgrade: up(5e10) }),
    meteoricBurst: skill({ id: 'meteoricBurst', name: 'Meteoric Burst', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'borosArmor' },
      description: 'Absorbed from Boros\'s Seal Armor. The armour held back the Dominator of the Universe. Without it, his body ran faster than his life could keep up.', passive: { speedPct: 0.08 }, upgrade: up(5e10) }),
    antlerCatch: skill({ id: 'antlerCatch', name: 'Shikanoko Antlers', rarity: 'unique', category: 'defensive', source: { type: 'absorbItem', item: 'nokoAntlers' },
      description: 'Absorbed from Nokotan\'s Antlers. Deer antlers grow back every spring. Yours now catch whatever is thrown at you — and nobody questions why you have them.', passive: { defPct: 0.12, hpPct: 0.08 }, upgrade: up(5e10) }),
    pullTheCord: skill({ id: 'pullTheCord', name: 'Pull the Cord', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'starterCord' },
      description: 'Absorbed from the Chainsaw Starter Cord. Denji\'s heart is a devil, and a devil\'s heart starts on blood. Pull the cord, and you get back up.', passive: { hpPct: 0.1 }, upgrade: up(3e11) }),
    staminaDash: skill({ id: 'staminaDash', name: 'Stamina Dash', rarity: 'unique', category: 'defensive', source: { type: 'absorbItem', item: 'v1Core' },
      description: 'Absorbed from V1\'s Core. Three bars of stamina and a dash that clears a room\'s width before anything lands. V1 never stops moving; neither do you.', passive: { speedPct: 0.06 }, upgrade: up(5e11) }),
    manekiLuck: skill({ id: 'manekiLuck', name: 'Beckoning Cat', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'manekiNeko' },
      description: 'Absorbed from Turbo Granny\'s Maneki-Neko. The cat she was stuck in for a while beckons fortune. Some of it is still hers. It beckons anyway.', passive: { luck: 10, essencePct: 0.1 }, upgrade: up(8e11) }),
    devilOfRhine: skill({ id: 'devilOfRhine', name: 'Devil of the Rhine', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'goldenWings' },
      description: 'Absorbed from the Golden Wings Sword Diamond Badge. The Empire\'s highest decoration, for an aerial mage the enemy named after a devil. Untouched, she only gets worse.', passive: { crit: 0.04 }, upgrade: up(1e12) }),
    vitalInstrument: skill({ id: 'vitalInstrument', name: 'Jinki: 3R', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'watchmanGloves' },
      description: 'Absorbed from the Watchman Gloves. Reduce, Reuse, Recycle: Rudo\'s gloves turn whatever he holds into a Jinki. In your hands, nothing is ever really thrown away.', passive: { abilityDmgPct: 0.08 }, upgrade: up(2e12) }),
    slimeBodysuit: skill({ id: 'slimeBodysuit', name: 'Slime Bodysuit', rarity: 'unique', category: 'defensive', source: { type: 'absorbItem', item: 'slimeSword' },
      description: 'Absorbed from Shadow\'s Slime Sword. Cid trained the black slime into a sword, a coat, armour and a very long scarf. It reshapes itself before the blow arrives.', passive: { defPct: 0.15, speedPct: 0.05 }, upgrade: up(4e12) }),
    avarice: skill({ id: 'avarice', name: 'Avarice', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'orbOfAvarice' },
      description: 'Absorbed from the Orb of Avarice. The orb doubled magic and always wanted more. Now you want more, and you take it with every hit.', passive: { abilityDmgPct: 0.08 }, upgrade: up(5e12) }),
    kensukeBite: skill({ id: 'kensukeBite', name: 'Kensuke', rarity: 'unique', category: 'physical', element: 'physical', source: { type: 'absorbItem', item: 'kensuke' },
      description: 'Absorbed from Kensuke. The little living thing in Laios\'s sword hilt survived Predator. It lives in you now, and it still bites whoever gets close.', passive: { lifesteal: 0.02 }, upgrade: up(8e12) }),
    prisonSeal: skill({ id: 'prisonSeal', name: 'Gate Open: Prison Realm', rarity: 'unique', category: 'control', source: { type: 'absorbItem', item: 'prisonRealm' },
      description: 'Absorbed from the Prison Realm. Genshin\'s living barrier, made from a monk who wanted to seal his own soul. One minute of looking at it, and it closes.', passive: { simpleDomain: 0.2 }, upgrade: up(1e13) }),
    dailyTraining: skill({ id: 'dailyTraining', name: 'Daily Training', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'regroDumbbell' },
      description: 'Absorbed from Grandpa Regro\'s Dumbbell. A hundred push-ups, a hundred sit-ups, a hundred squats and a 10 km run. Every day. Then the cream puffs.', passive: { basicMult: 0.15 }, upgrade: up(1e13) }),
    manaConcealment: skill({ id: 'manaConcealment', name: 'Mana Concealment', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'flammeGrimoire' },
      description: 'Absorbed from Flamme\'s Grimoire. Flamme\'s first lesson to Frieren: hide your mana your whole life, so demons always think you are weaker than you are. Then kill them.', passive: { manaPct: 0.1 }, upgrade: up(2e13) }),
    stoneGaze: skill({ id: 'stoneGaze', name: 'Petrifying Gaze', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'greenGlasses' },
      description: 'Absorbed from Saiki\'s Green Glasses. The glasses were never for seeing better. Without them, whoever Saiki looks at turns to stone for a while.', passive: { crit: 0.03 }, upgrade: up(2e13) }),
    blazeReapSkill: skill({ id: 'blazeReapSkill', name: 'Blaze Reap', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'blazeReap' },
      description: 'Absorbed from Blaze Reap. Lyza the Annihilator\'s pickaxe: every swing sets off the everlasting gunpowder packed in its head.', passive: { basicMult: 0.1 }, upgrade: up(3e13) }),
    fieldDayChamp: skill({ id: 'fieldDayChamp', name: 'Win at All Costs', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'destroyerHeadband' },
      description: 'Absorbed from the Destroyer\'s Headband. Tanya grabbed it to win the cavalry battle for Class 2. She would have grabbed anything. Long fights only make her more determined.', passive: { bossDmgPct: 0.05 }, upgrade: up(3e13) }),
    philosophersStone: skill({ id: 'philosophersStone', name: 'Philosopher\'s Stone', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'philosopherStone' },
      description: 'Absorbed from the Philosopher\'s Stone. Equivalent Exchange says nothing comes from nothing. The stone pays the price for you — with what it is made of.', passive: { manaPct: 0.1 }, upgrade: up(4e13) }),
    lakeToya: skill({ id: 'lakeToya', name: 'Wooden Sword "Lake Toya"', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'lakeToya' },
      description: 'Absorbed from Lake Toya. A wooden sword from a TV shopping channel, carried by a man who swore to protect what is in front of him. It cuts anything he means to cut.', passive: { atkPct: 0.06 }, upgrade: up(5e13) }),
    shieldCompassionSkill: skill({ id: 'shieldCompassionSkill', name: 'Shield of Compassion', rarity: 'unique', category: 'defensive', source: { type: 'absorbItem', item: 'shieldCompassion' },
      description: 'Absorbed from the Shield of Compassion. The opposite of the curse series: it grows stronger protecting others, and calmer the less you are hurt.', passive: { regenPct: 0.002, defPct: 0.1 }, upgrade: up(5e13) }),
    theWorldCard: skill({ id: 'theWorldCard', name: 'Arcana: The World', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'worldCard' },
      description: 'Absorbed from the Arcana Card: The World. Celica Arfonia, immortal and all-knowing, knows the answer before the question. Some of that knowing stays with you.', passive: { analysisPct: 0.15 }, upgrade: up(6e13) }),
    trailblazerSwing: skill({ id: 'trailblazerSwing', name: 'Trailblazer\'s Swing', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'trailblazerBat' },
      description: 'Absorbed from the Trailblazer\'s Bat. It has hit a Doomsday Beast, a Lord Ravager and at least one trash can. The Stellaron inside you likes the swing.', passive: { basicMult: 0.1 }, upgrade: up(8e13) }),
    firstSlimeCore: skill({ id: 'firstSlimeCore', name: 'The First Slime', rarity: 'unique', category: 'passive', source: { type: 'absorbItem', item: 'firstSlime' },
      description: 'Absorbed from the First Slime. A small blue slime that says nothing at all. It was in the stomach before you were. Now there is more room in there.', passive: { regenPct: 0.002 }, upgrade: up(1e14) })
  });
  const absorbs = { seatOfX: 'seatOfX', aquaHeartia: 'waterKingStaff', fourStarBall: 'dragonRadar', borosArmor: 'meteoricBurst', nokoAntlers: 'antlerCatch', starterCord: 'pullTheCord',
    v1Core: 'staminaDash', manekiNeko: 'manekiLuck', goldenWings: 'devilOfRhine', watchmanGloves: 'vitalInstrument', slimeSword: 'slimeBodysuit', orbOfAvarice: 'avarice', kensuke: 'kensukeBite',
    gojoBlindfold: 'limitless', prisonRealm: 'prisonSeal', regroDumbbell: 'dailyTraining', flammeGrimoire: 'manaConcealment', greenGlasses: 'stoneGaze', blazeReap: 'blazeReapSkill',
    destroyerHeadband: 'fieldDayChamp', philosopherStone: 'philosophersStone', lakeToya: 'lakeToya', shieldCompassion: 'shieldCompassionSkill', worldCard: 'theWorldCard',
    trailblazerBat: 'trailblazerSwing', firstSlime: 'firstSlimeCore' };
  for (const it in absorbs) Object.assign(D.equipment[it], { absorbSkill: absorbs[it] });

  /* ---------- Evolution chains ---------- */
  // Jujutsu Kaisen: Limitless — Infinity → Blue → Red → Hollow Purple → Unlimited Void
  EV.limitless = { name: 'Cursed Technique Lapse: Blue', rarity: 'unique', ep: 6,
    description: 'Infinity, amplified: a point of negative space that pulls everything around it in. Gojo uses it to drag enemies into his fist.',
    active: { kind: 'damage', cost: 26, cooldown: 10, mult: 4, element: 'arcane', statuses: [{ id: 'slow', dur: 4 }], tags: [] }, passive: { defPct: 0.2, manaPct: 0.12 }, scaling: SC, upgrade: up(8e12, 1.7),
    stages: [
      { name: 'Cursed Technique Reversal: Red', rarity: 'unique', ep: 8, gate: [{ type: 'boss', enemy: 'mahito' }],
        description: 'Infinity, reversed with positive energy: a repelling force that blows the target away. It needs Reverse Cursed Technique — learned at the edge of death.',
        active: { kind: 'damage', cost: 30, cooldown: 10, mult: 6, element: 'arcane', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt'] }, passive: { defPct: 0.25, manaPct: 0.15, regenPct: 0.002 }, scaling: SC, upgrade: up(2e13, 1.7) },
      { name: 'Hollow Technique: Purple', rarity: 'ultimate', ep: 10, gate: [{ type: 'raid', raid: 'sukuna' }],
        description: 'Blue and Red, collided: imaginary mass that erases whatever it passes through. The Gojo clan\'s secret, known only to its heads.',
        active: { kind: 'damage', cost: 50, cooldown: 30, mult: 18, pierce: 1, element: 'arcane', statuses: [], tags: ['burst', 'erase'] }, passive: { defPct: 0.3, manaPct: 0.2, regenPct: 0.002 }, scaling: SC, upgrade: up(5e13, 1.7) },
      { name: 'Domain Expansion: Unlimited Void', rarity: 'ultimate', ep: 0, secretOnly: 'cullingGame', secretWhich: 'abyss',
        description: 'Gojo\'s domain: inside, the target receives everything — infinite information, forever — and so can do nothing at all. Opens your own domain.',
        active: { kind: 'damage', cost: 60, cooldown: 35, mult: 20, pierce: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'domain', dur: 10 }], tags: ['domain', 'burst', 'erase'] },
        passive: { defPct: 0.35, manaPct: 0.25, regenPct: 0.003 }, scaling: SC, upgrade: up(2e14, 1.7) }
    ] };
  // Shield Hero: Shield of Wrath I → IV
  Object.assign(AB.shieldOfWrath, { name: 'Shield of Wrath I' });
  EV.shieldOfWrath = { name: 'Shield of Wrath II', rarity: 'ultimate', ep: 8,
    description: 'The curse grows with the anger fed to it. At the second stage, it learns Iron Maiden: a coffin of spikes that closes over whatever made you this angry.',
    passive: { shieldCounter: 0.65, atkPct: 0.15, defPct: 0.15 }, scaling: SC, upgrade: up(6e13, 1.7),
    stages: [
      { name: 'Shield of Wrath III', rarity: 'ultimate', ep: 10, gate: [{ type: 'raid', raid: 'spiritTortoise' }],
        description: 'Fed by the Spirit Tortoise\'s ruin, the curse offers Blood Sacrifice: a giant bear trap of a jaw that closes on the enemy — paid for with your own blood, and your armour for the rest of the fight.',
        passive: { shieldCounter: 0.8, atkPct: 0.2, defPct: 0.2 }, scaling: SC, upgrade: up(1.2e14, 1.7) },
      { name: 'Shield of Wrath IV', rarity: 'ultimate', ep: 0, secretOnly: 'waveRift', secretWhich: 'abyss',
        description: 'The bottom of the curse. Most heroes are eaten by it here. Whoever holds it now burns hotter, and the shield remembers everyone it failed to protect.',
        passive: { shieldCounter: 1, atkPct: 0.25, defPct: 0.25 }, scaling: SC, upgrade: up(3e14, 1.7) }
    ] };
  // Made in Abyss: the Whistles, worn with the Blessing of the Abyss
  Object.assign(AB.abyssBlessing, { description: AB.abyssBlessing.description + ' Your Whistle shows how deep you have been: Red, Blue, Moon, Black — and White, for those who reached the bottom.' });
  EV.abyssBlessing = { name: 'Blessing of the Abyss: Blue Whistle', rarity: 'ultimate', ep: 4, gate: [{ type: 'abyssDeepest', value: 2 }],
    description: 'A Blue Whistle: an apprentice Delver, allowed down to the second layer. The strain of the climb back knows your name now.',
    passive: { curseStrain: 0.6, regenPct: 0.004, hpPct: 0.18, atkPct: 0.12 }, scaling: SC, upgrade: up(3e13, 1.7),
    stages: [
      { name: 'Blessing of the Abyss: Moon Whistle', rarity: 'ultimate', ep: 6, gate: [{ type: 'abyssDeepest', value: 3 }],
        description: 'A Moon Whistle: a Delver of the third layer, the Great Fault. Most Delvers stop here, and most of them are happy to.',
        passive: { curseStrain: 0.7, regenPct: 0.004, hpPct: 0.22, atkPct: 0.14 }, scaling: SC, upgrade: up(6e13, 1.7) },
      { name: 'Blessing of the Abyss: Black Whistle', rarity: 'ultimate', ep: 8, gate: [{ type: 'abyssDeepest', value: 4 }],
        description: 'A Black Whistle: a Delver past the fourth layer, where the climb back up makes you bleed from every pore. Few come back. You did.',
        passive: { curseStrain: 0.8, regenPct: 0.005, hpPct: 0.26, atkPct: 0.17 }, scaling: SC, upgrade: up(1e14, 1.7) },
      { name: 'Blessing of the Abyss: White Whistle', rarity: 'ultimate', ep: 0, secretOnly: 'finalMaelstrom', secretWhich: 'abyss',
        description: 'A White Whistle, made from a Cradle of Desire — from someone who loved you enough to become one. Only White Whistles may go to the sixth layer and beyond. The Abyss treats you as one of its own.',
        passive: { curseStrain: 1, regenPct: 0.005, hpPct: 0.3, atkPct: 0.2 }, scaling: SC, upgrade: up(3e14, 1.7) }
    ] };
  // Solo Leveling: Dagger Rush → Mutilation → Monarch's Domain
  EV.daggerRush.stages = [{ name: 'Monarch\'s Domain', rarity: 'ultimate', ep: 10, gate: [{ type: 'owns', ability: 'monarchOfShadows' }],
    description: 'The Shadow Monarch\'s territory: wherever his shadow spreads, his soldiers are stronger and faster, and he is everywhere in it at once.',
    active: { kind: 'damage', cost: 36, cooldown: 12, mult: 1.4, hits: 12, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }, { id: 'armorBreak', dur: 5 }], selfStatuses: [{ id: 'domain', dur: 8 }], tags: ['interrupt', 'domain'] },
    passive: { speedPct: 0.1, critMult: 0.3, shadowPowerPct: 0.2 }, scaling: SC, upgrade: up(3e13) }];
  // Single new stages for floor-200 secrets
  EV.giveLife.stages = [{ name: 'Give Life: Everything Was Loved', rarity: 'ultimate', ep: 0, secretOnly: 'trashMountain', secretWhich: 'abyss',
    description: 'At the bottom of the mountain of trash, every discarded thing remembers who loved it. Rudo asks them all at once. They all answer.',
    active: { kind: 'damage', cost: 44, cooldown: 15, mult: 3.4, hits: 10, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 6 }], tags: ['burst'] }, passive: { abilityDmgPct: 0.18, masteryPct: 0.2 }, scaling: SC, upgrade: up(2e13) }];
  EV.redDragonFlame.stages = [{ name: 'Chimera Falin\'s Breath', rarity: 'ultimate', ep: 0, secretOnly: 'dungeonDepths', secretWhich: 'abyss',
    description: 'Falin, bound to the red dragon by Thistle\'s magic, breathes the dragon\'s fire with her own gentleness. Laios brought her home. The flame came too.',
    active: { kind: 'damage', cost: 34, cooldown: 9, mult: 9, element: 'fire', statuses: [{ id: 'burn', dur: 8, power: 1 }, { id: 'armorBreak', dur: 5 }], tags: [] }, passive: { mealPowerPct: 0.2, regenPct: 0.002 }, scaling: SC, upgrade: up(3e13) }];
  EV.justAPunch.stages = [{ name: 'Just a Punch (Divine Visionary)', rarity: 'ultimate', ep: 0, secretOnly: 'eastonUnderground', secretWhich: 'abyss',
    description: 'The boy with no magic, now a Divine Visionary, who changed the law so that people without magic may live. He still solves everything with a punch.',
    active: { kind: 'damage', cost: 30, cooldown: 20, mult: 34, pierce: 1, element: 'physical', statuses: [{ id: 'stun', dur: 2.5 }], tags: ['burst', 'interrupt'] }, passive: { basicMult: 0.8, critMult: 0.3 }, scaling: SC, upgrade: up(5e13, 1.7) }];
  EV.manaRelease = { name: 'Frieren the Slayer', rarity: 'ultimate', ep: 0, secretOnly: 'northernRuins', secretWhich: 'abyss',
    description: 'The demons\' name for her: the mage who has killed more of them than anyone in history. She suppressed her mana for a thousand years to do it.',
    active: { kind: 'damage', cost: 60, cooldown: 36, mult: 24, pierce: 1, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] }, passive: { manaPct: 0.3, manaCostPct: 0.08 }, scaling: SC, upgrade: up(6e13, 1.7) };
  EV.psychokinesisFull = { name: 'Time Reversal', rarity: 'ultimate', ep: 0, secretOnly: 'dailyDisasters', secretWhich: 'abyss',
    description: 'Saiki once rewound the whole world by a year to undo a mistake. He was not proud of it. It worked.',
    active: { kind: 'damage', cost: 60, cooldown: 36, mult: 26, pierce: 1, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] }, passive: { dmgPct: 0.1 }, scaling: SC, upgrade: up(6e13, 1.7) };
  EV.godBlow.stages = [{ name: 'Sacred Turn Undead', rarity: 'ultimate', ep: 0, secretOnly: 'principalOffice', secretWhich: 'abyss',
    description: 'The only thing Aqua is reliably good at: purification. Undead, demons and anything unholy simply stop. She will remind you for weeks.',
    active: { kind: 'damage', cost: 46, cooldown: 24, mult: 24, pierce: 1, element: 'holy', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] }, passive: { bossDmgPct: 0.12 }, scaling: SC, upgrade: up(5e13) }];
  EV.clapAlchemy = { name: 'The Gate of Truth', rarity: 'ultimate', ep: 0, secretOnly: 'xerxes', secretWhich: 'abyss',
    description: 'Under Xerxes, where Hohenheim was made a Philosopher\'s Stone, the Gate stands open. Truth takes its toll — but it knows you have paid already.',
    passive: { cooldownPct: 0.1, abilityDmgPct: 0.16, manaCostPct: 0.1 }, scaling: SC, upgrade: up(8e13) };
  EV.shiroyashaSoul = { name: 'The White Demon', rarity: 'ultimate', ep: 0, secretOnly: 'undergroundArena', secretWhich: 'abyss',
    description: 'The Shiroyasha of the Joui war, fully awake, with every friend he made standing behind him. He is still lazy. He is just not lazy right now.',
    passive: { atkPct: 0.25, crit: 0.08, critMult: 0.3, undying: 0.08 }, scaling: SC, upgrade: up(1e14) };
  EV.extinctionRay = { name: 'Extinction Ray: Celica\'s Original', rarity: 'ultimate', ep: 0, secretOnly: 'academyArchives', secretWhich: 'abyss',
    description: 'Glenn\'s Extinction Ray is a copy Celica simplified for him. This is hers, from the Great Mage War: the same glyph, without the training wheels.',
    active: { kind: 'damage', cost: 150, cooldown: 50, mult: 34, pierce: 1, element: 'arcane', statuses: [], tags: ['burst'] }, scaling: SC, upgrade: up(1.5e14) };
  EV.imaginarySpace = { name: 'Stomach of the Multiverse', rarity: 'ultimate', ep: 0, secretOnly: 'insideStomach', secretWhich: 'abyss',
    description: 'At the very bottom of the stomach there is no bottom. Whatever goes in waits there, and comes back out when you want it to.',
    active: { kind: 'status', cost: 34, cooldown: 16, mult: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'imaginary', dur: 10 }], tags: ['burst'] }, passive: { abilityDmgPct: 0.1 }, scaling: SC, upgrade: up(2e14) };

  // Solo Leveling: shadow ranks, and Bellion, who only answers the Monarch
  MD.data.shadowRanks = ['Normal', 'Elite', 'Knight', 'Elite Knight', 'Commander', 'Marshal', 'Grand Marshal'];
  Object.assign(MD.data.shadowConfig, { rankCost: { essence: 20, growth: 2.2 }, rankMult: 0.35, rankMods: 0.25 });
  const NS = MD.data.namedShadows;
  Object.assign(NS.igris, { maxRank: 5 }); Object.assign(NS.tank, { maxRank: 3 }); Object.assign(NS.tusk, { maxRank: 3 });
  Object.assign(NS.kaisel, { maxRank: 3 }); Object.assign(NS.beru, { maxRank: 5 });
  NS.bellion = { name: 'Bellion', icon: '⚔', title: 'Grand Marshal', from: null, monarch: true, maxRank: 6, mult: 4.5, cd: 5, element: 'physical', mods: { atkPct: 0.1, critMult: 0.3, shadowPowerPct: 0.1 },
    desc: 'The Grand Marshal of the Shadow Monarch\'s army, Ashborn\'s strongest soldier. He only kneels to the Monarch.' };

  DG.trashMountain.abyss = { floor: 200, evolve: 'giveLife', stage: 2, hint: 'At the bottom of the mountain, everything that was ever thrown away is listening.' };
  DG.cultLabs.abyss = { floor: 200, ability: 'sevenShadows', hint: 'Seven women in black bodysuits are waiting in the last lab. They have been expecting you, Master Shadow.' };
  DG.gateRush.abyss = { floor: 200, ability: 'monarchOfShadows', hint: 'Behind the last Gate, a throne of shadow. The army kneeling around it is waiting for its king.' };
  DG.dungeonDepths.abyss = { floor: 200, evolve: 'redDragonFlame', stage: 2, hint: 'The deepest floor smells of roasting meat and a dragon\'s fire. Someone is humming Falin\'s song.' };
  DG.cullingGame.abyss = { floor: 200, evolve: 'limitless', stage: 4, hint: 'The last colony is perfectly empty. When you step into it, you understand everything at once.' };
  DG.eastonUnderground.abyss = { floor: 200, evolve: 'justAPunch', stage: 2, hint: 'A pedestal at the bottom, made for a Divine Visionary\'s medal. It has a dent the shape of a fist.' };
  DG.northernRuins.abyss = { floor: 200, evolve: 'manaRelease', stage: 1, hint: 'Ninety-nine demons\' graves, and a mage who has been suppressing her mana the whole time.' };
  DG.dailyDisasters.abyss = { floor: 200, evolve: 'psychokinesisFull', stage: 1, hint: 'Floor 200 looks exactly like floor 1. You have been here before. A year ago, maybe.' };
  DG.finalMaelstrom.abyss = { floor: 200, evolve: 'abyssBlessing', stage: 4, hint: 'The Netherworld\'s gate. Only a White Whistle goes past here — and yours is waiting.' };
  DG.principalOffice.abyss = { floor: 200, evolve: 'godBlow', stage: 2, hint: 'The principal\'s private chapel. It is full of undead. A blue-haired goddess is very angry about it.' };
  DG.xerxes.abyss = { floor: 200, evolve: 'clapAlchemy', stage: 1, hint: 'A transmutation circle as big as a country, and in the middle of it, a white door.' };
  DG.undergroundArena.abyss = { floor: 200, evolve: 'shiroyashaSoul', stage: 1, hint: 'The last fighter in the arena wears a white coat and holds a wooden sword. He looks bored. He is not.' };
  DG.waveRift.abyss = { floor: 200, evolve: 'shieldOfWrath', stage: 3, hint: 'Deep in the rift, the curse is waiting for whoever is angry enough to hold it.' };
  DG.academyArchives.abyss = { floor: 200, evolve: 'extinctionRay', stage: 1, hint: 'The forbidden stacks hold the original of a spell Glenn only ever copied.' };
  DG.simulatedUniverse.abyss = { floor: 200, wish: 'eidolon', name: 'Eidolon 6', hint: 'The last world of the Simulated Universe. Herta says nobody has seen it. She means nobody interesting.',
    text: 'Star Rail Ultimates can reach their sixth Eidolon.' };
  // Star Rail: which repeat clear raises each Ultimate's Eidolon (scripts/starrail.js, MD.eidolons)
  MD.data.eidolonSkills = { stardustAce: 'antimatterLegion', warFlamingLance: 'motherOfDeception', azureAqua: 'ambrosialArbor', voxHarmonique: 'harmoniousChoir',
    memosprite: 'irontomb', ahaInstant: 'voracity', hertaMagic: 'simulatedUniverse' };
  DG.insideStomach.abyss = { floor: 200, evolve: 'imaginarySpace', stage: 1, hint: 'At the bottom of the stomach, there is no bottom.' };
})(window.MD);

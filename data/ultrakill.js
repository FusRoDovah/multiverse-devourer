/* data/ultrakill.js — the secret realm ULTRAKILL (pure data). Lore: Arsi "Hakita" Patala's game (New Blood Interactive).
   Mankind is dead. Blood is fuel. Hell is full. Machines that run on blood tear through the layers of Hell, which
   follow Dante: Limbo, Lust, Gluttony, Greed, Wrath, Heresy, Violence, Fraud. Angels judge, husks shamble, Primes remember.
   Opens after Reze (Chainsaw Man) while carrying a Marksman Coin (Daniel J. D'Arby, JoJo: 5%, never more than 60 dry kills).
   Realm rule "Blood is Fuel" and the style meter live in scripts/ultrakill.js (state.ultrakill, state.arm).
   Weapons are loadout abilities with three variants each, bought at the Terminal (MD.data.ultrakillWeapons). */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  MD.data.ultrakillConfig = {
    ranks: [
      { name: 'Destructive', short: 'D', pts: 0, mult: 1.0 }, { name: 'Chaotic', short: 'C', pts: 100, mult: 1.1 },
      { name: 'Brutal', short: 'B', pts: 250, mult: 1.25 }, { name: 'Anarchic', short: 'A', pts: 450, mult: 1.4 },
      { name: 'Supreme', short: 'S', pts: 700, mult: 1.6 }, { name: 'SSadistic', short: 'SS', pts: 1000, mult: 1.8 },
      { name: 'SSShitstorm', short: 'SSS', pts: 1400, mult: 2.0 }, { name: 'ULTRAKILL', short: 'U', pts: 2000, mult: 2.5 }
    ],
    cap: 2600,               // the meter stops filling here
    decay: 0.03,             // share of the points lost per second outside fights
    outside: 0.2,            // after Minos Prime: the meter runs everywhere, with 20% of the reward bonus
    pts: { basic: 6, cast: 30, kill: 40, boss: 150 },
    weaponStyle: 20,         // every ULTRAKILL weapon (and the Knuckleblaster) earns this much extra style per cast, on top of pts.cast
    repeat: [1, 0.5, 0.25],  // the same ability again: half, then a quarter
    drain: 900,              // damage taken drains points: (damage / max HP) × this
    bonus: { parry: 60, ricoshot: 35, disrespect: 80, fistful: 50, interruption: 45, fried: 40 },
    bonusName: { parry: '+ PARRY', ricoshot: '+ RICOSHOT', disrespect: '+ DISRESPECT', fistful: '+ FISTFUL OF DOLLAR', interruption: '+ INTERRUPTION', fried: '+ FRIED' },
    basicHeal: 0.02,         // Blood is Fuel: every basic attack that lands heals 2% max HP
    hard: { over: 0.15, share: 0.3, dur: 5, cap: 0.5 }, // Hard Damage: hits over 15% max HP cut 30% of that hit from max HP for 5 s
    coin: { chance: 0.05, pity: 60, chest: 0.25 },
    parry: { window: 0.6, reflect: 2, heal: 0.25 },
    coinCrit: 3,             // Marksman: the next hit crits at ×3
    pRank: { par: 8, bossPar: 30, taken: [0.1, 0.35], rank: [6, 3], essence: 0.05 },
    terminal: { second: { kills: 50, cost: { hellBlood: 20, machineScrap: 15 } }, third: { mastery: 5, cost: { hellBlood: 40, machineScrap: 30, hellEnergy: 10 } } },
    geryon: { heatPer: 0.25, stun: 5, taken: 3, orbEvery: 12, orbHeal: 0.04 },
    apostle: { every: 6 },
    sisyphus: { every: 10 },
    intro: 'MANKIND IS DEAD. BLOOD IS FUEL. HELL IS FULL.',
    // Part 2 (v1.90.0): difficulty in Hell (enemy HP and ATK; rewards scale the same way), ULTRAKILL MUST DIE, fishing in Wrath
    difficulties: [
      { id: 'harmless', name: 'Harmless', mult: 0.5, desc: 'For people who want to see Hell, not fight it.' },
      { id: 'lenient', name: 'Lenient', mult: 0.75, desc: 'Hell, with the sharp corners filed off.' },
      { id: 'standard', name: 'Standard', mult: 1, desc: 'Hell as intended.' },
      { id: 'violent', name: 'Violent', mult: 1.25, desc: 'Hell, a little angrier.' },
      { id: 'brutal', name: 'Brutal', mult: 1.5, desc: 'Hell, and it remembers your name.' }
    ],
    mustDie: { stats: 2, windup: 0.7, reward: 0.5 },   // ULTRAKILL MUST DIE: enemies here ×2 HP/ATK, 30% shorter wind-ups; +50% Essence/XP here
    fishing: { cast: 6, heal: 1, style: 60, eatCd: 60, cap: 99 },   // a cooked fish: full heal + 60 style (in Hell, once a minute)
    fish: [
      { id: 'funnyFish', name: 'Funny Stupid Fish (Friend)', icon: '🐟', w: 36, desc: 'It looks at you. It does not know where it is. Neither do you, really.' },
      { id: 'trout', name: 'Trout', icon: '🐠', w: 24, desc: 'A trout. In Hell. It seems fine with it.' },
      { id: 'metalFish', name: 'Metal Fish', icon: '🔩', w: 14, desc: 'Bolted together from scrap. It swims on blood like everything else down here. You would break a tooth on it.', inedible: true, give: { machineScrap: 2 } },
      { id: 'bloodFish', name: 'Bloodfish', icon: '🩸', w: 12, desc: 'Full of Hellblood. Squeeze gently.', give: { hellBlood: 3 } },
      { id: 'dopeFish', name: 'Dope Fish', icon: '🐡', w: 9, desc: 'Big, green, buck-toothed and very pleased with itself.' },
      { id: 'frog', name: 'A Frog (?)', icon: '🐸', w: 4, desc: 'This is not a fish. You caught it anyway. It is counted. You are not eating it.', inedible: true },
      { id: 'stuffedFish', name: 'Stuffed Fish Trophy', icon: '🏆', w: 1, desc: 'Somebody mounted this on a plank and threw it into the Styx. It sings when you hold it.', inedible: true, give: { hellEnergy: 3 } }
    ]
  };

  Object.assign(MD.data.items, {
    marksmanCoin: { id: 'marksmanCoin', name: 'Marksman Coin', icon: '🪙', desc: 'A coin with a dent where a bullet bounced off it. Flip it, shoot it, and watch it find a head. Great Sage has stopped asking how. It smells of blood and gun oil, and it is not legal tender in Tempest. (Kept through reincarnation.)' },
    hellBlood: { id: 'hellBlood', name: 'Hellblood', icon: '🩸', desc: 'Blood from the layers of Hell, still warm. The machines down there drink it. So does your armour, now.' },
    machineScrap: { id: 'machineScrap', name: 'Machine Scrap', icon: '⚙', desc: 'Plating, servos and a little blood-powered motor that keeps twitching.' },
    hellEnergy: { id: 'hellEnergy', name: 'Hell Energy', icon: '🔥', desc: 'Raw power from the deeper layers. The Terminal accepts it as payment.' },
    holyFragment: { id: 'holyFragment', name: 'Holy Fragment', icon: '✨', desc: 'A splinter of an angel\'s light. It hums when you hold it. It does not like you.' },
    primeSoul: { id: 'primeSoul', name: 'Prime Soul', icon: '💀', desc: 'A piece of a soul strong enough to remember who it was. It is very angry about it.' },
    v2Feather: { id: 'v2Feather', name: 'Bloodstained Feather', icon: '🪶', desc: 'Raid key: a scrap of V2\'s wing. It is looking for the rest of its machine. Consumed on entry.' },
    gabrielChallenge: { id: 'gabrielChallenge', name: 'Gabriel\'s Challenge', icon: '📜', desc: 'Raid key: "Machine, I will cut you down, break you apart, splay the gore of your profane form across the stars!" Consumed on entry.' },
    redSoulOrb: { id: 'redSoulOrb', name: 'Red Soul Orb', icon: '🔴', desc: 'Raid key: a soul that once judged the dead. The flesh around it wants it back. Consumed on entry.' },
    blueSoulOrb: { id: 'blueSoulOrb', name: 'Blue Soul Orb', icon: '🔵', desc: 'Raid key: a soul that led an insurrection against Heaven and was buried for it. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 }, counters: [], restrictions: [] }, o);
  const UP = (b, g) => ({ base: b, growth: g || 1.6, maxLevel: 10 });
  Object.assign(MD.data.abilities, {
    bloodEngine: base({ id: 'bloodEngine', name: 'Blood Engine', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed the thing that makes Filth move: a heart that pumps other people\'s blood. +5% lifesteal everywhere, half again in Hell.',
      source: { type: 'absorb', enemy: 'filth' }, active: null, passive: { lifesteal: 0.05 }, slottable: false, upgrade: UP(3e10), counters: ['Attrition'] }),
    statueStomp: base({ id: 'statueStomp', name: 'Statue Stomp', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'Cerberus brought its whole stone weight down on the floor. Now you do too: a stomp that knocks anything off its feet.',
      source: { type: 'absorb', enemy: 'cerberus' }, active: { kind: 'damage', cost: 18, cooldown: 7, mult: 2, element: 'physical', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: UP(3e10), counters: ['Charged attacks'] }),
    hardPlating: base({ id: 'hardPlating', name: 'Hard Plating', rarity: 'extra', category: 'passive', element: null,
      description: 'The Hideous Mass wears its armour on the outside. So do you now. +12% DEF, and Hard Damage only takes half as much of your max HP.',
      source: { type: 'absorb', enemy: 'hideousMass' }, active: null, passive: { defPct: 0.12, hardDmgReduce: 0.5 }, slottable: false, upgrade: UP(3e10) }),
    styleSense: base({ id: 'styleSense', name: 'Style Sense', rarity: 'extra', category: 'passive', element: null,
      description: 'Mindflayers dance while they kill. Predator kept the rhythm: +25% style points, and the meter drains half as fast.',
      source: { type: 'absorb', enemy: 'mindflayer' }, active: null, passive: { styleGainPct: 0.25, styleDecayPct: -0.5 }, slottable: false, upgrade: UP(3e10) }),
    ukJudgement: base({ id: 'ukJudgement', name: 'Judgement', rarity: 'unique', category: 'magical', element: 'holy',
      description: 'Gabriel\'s sentence on the guilty: a spear of light that does not care how thick your armour is. "THY END IS NOW."',
      source: { type: 'copy', enemy: 'gabrielJudge' }, active: { kind: 'damage', cost: 30, cooldown: 14, mult: 6, pierce: 0.3, element: 'holy', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: UP(6e10), counters: ['Armoured enemies'] }),
    ferrymanOar: base({ id: 'ferrymanOar', name: 'Ferryman\'s Oar', rarity: 'extra', category: 'passive', element: null,
      description: 'The Ferryman blocks with his oar and answers with it. Copied: you counter a little more often and slip a little more.',
      source: { type: 'copy', enemy: 'ferryman' }, active: null, passive: { shieldCounter: 0.08, playerEvasion: 0.05 }, slottable: false, upgrade: UP(3e10) }),
    slamStorage: base({ id: 'slamStorage', name: 'Slam Storage', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. V2 taught you the trick by doing it to you: store the momentum of a ground slam, then let it all out in one blow. A 6-second charge, then your next basic attack hits for 5×.',
      source: { type: 'raid', raid: 'v2Rematch' }, active: { kind: 'status', cost: 16, cooldown: 12, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'slamCharge', dur: 6 }], tags: [] },
      passive: null, slottable: true, upgrade: UP(1.2e11), restrictions: ['Raid-exclusive'] }),
    // Arms: the arm slot (key G). Feedbacker comes with the realm; Knuckleblaster is V2's arm.
    feedbacker: base({ id: 'feedbacker', name: 'Feedbacker', rarity: 'extra', category: 'defensive', element: null, arm: true,
      description: 'A blue arm made for one thing: punching an attack back where it came from. Raise it in time (0.6 s) and the hit is gone, reflected at double strength; you heal 25% of your max HP. Auto-cast only catches charged attacks; your own timing can catch anything.',
      source: { type: 'realm', realm: 'ultrakill' }, active: { kind: 'defend', cost: 0, cooldown: 6, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'parry', dur: 0.6 }], tags: [] },
      passive: null, slottable: false, upgrade: UP(3e10), counters: ['Charged attacks', 'Projectiles'], restrictions: ['Arm slot', 'Outside Hell only after Minos Prime'] }),
    knuckleblaster: base({ id: 'knuckleblaster', name: 'Knuckleblaster', rarity: 'unique', category: 'physical', element: 'physical', arm: true,
      description: 'Raid-exclusive. You ripped it off V2. It still works: a punch with a shotgun in it, hard enough to break a wind-up and knock the enemy back.',
      source: { type: 'raid', raid: 'v2Rematch' }, active: { kind: 'damage', cost: 20, cooldown: 8, mult: 4, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: null, slottable: false, upgrade: UP(1.2e11), counters: ['Charged attacks'], restrictions: ['Raid-exclusive', 'Arm slot', 'Outside Hell only after Minos Prime'] }),
    wrathOfApostle: base({ id: 'wrathOfApostle', name: 'Wrath of the Apostle', rarity: 'ultimate', category: 'physical', element: 'holy',
      description: 'Raid-exclusive. Great Sage copied Gabriel as he fell the second time, twin blades and all. Twin Blades: a teleport strike that cannot miss, an 8× holy combo that ignores 30% armour. Passive: +12% ATK, +8% crit. Last Stand: once per fight below 30% HP, 10 s of +30% damage that ignores 30% armour.',
      source: { type: 'raid', raid: 'apostleGabriel' }, active: { kind: 'damage', cost: 40, cooldown: 25, mult: 2, hits: 4, pierce: 0.3, element: 'holy', statuses: [], tags: ['burst', 'sureHit'] },
      passive: { atkPct: 0.12, crit: 0.08 }, slottable: true, upgrade: UP(3e11, 1.7), counters: ['Evasive enemies'], restrictions: ['Raid-exclusive'] }),
    whiplash: base({ id: 'whiplash', name: 'Whiplash', rarity: 'unique', category: 'physical', element: 'physical', dungeonOnly: 'cyberGrind',
      description: 'Dungeon secret (The Cyber Grind, wave 40). A hook on a chain: pull the enemy to you mid-wind-up and hit it while it is off balance.',
      source: { type: 'dungeon', dungeon: 'cyberGrind' }, active: { kind: 'damage', cost: 12, cooldown: 6, mult: 1.5, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }, { id: 'armorBreak', dur: 4 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: UP(1.2e11, 1.7), counters: ['Charged attacks'], restrictions: ['Dungeon secret'] }),
    // Weapons: loadout abilities with three variants each (MD.data.ultrakillWeapons, scripts/ultrakill.js)
    revolver: base({ id: 'revolver', name: 'Revolver', rarity: 'extra', category: 'physical', element: 'physical', weapon: true,
      description: 'Six chambers, one hand. The first gun you get in Hell, and the one you keep coming back to.',
      source: { type: 'realm', realm: 'ultrakill' }, active: { kind: 'damage', cost: 10, cooldown: 3, mult: 2.2, element: 'physical', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: UP(3e10) }),
    shotgun: base({ id: 'shotgun', name: 'Shotgun', rarity: 'extra', category: 'physical', element: 'physical', weapon: true,
      description: 'Swordsmachine kept one for close quarters. Four pellets to the face; everything after that is a variant.',
      source: { type: 'absorb', enemy: 'swordsmachine' }, active: { kind: 'damage', cost: 18, cooldown: 6, mult: 1, hits: 4, element: 'physical', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: UP(3e10) }),
    nailgun: base({ id: 'nailgun', name: 'Nailgun', rarity: 'extra', category: 'physical', element: 'physical', weapon: true,
      description: 'Pulled out of a Schism, still loaded. A stream of nails that keeps the enemy busy.',
      source: { type: 'absorb', enemy: 'schism' }, active: { kind: 'damage', cost: 14, cooldown: 4, mult: 0.45, hits: 8, element: 'physical', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: UP(3e10) }),
    railcannon: base({ id: 'railcannon', name: 'Railcannon', rarity: 'unique', category: 'physical', element: 'lightning', weapon: true,
      description: 'The Malicious Face\'s eye, rewired. A long charge, one beam, and nothing left standing in the way.',
      source: { type: 'absorb', enemy: 'maliciousFace' }, active: { kind: 'damage', cost: 40, cooldown: 22, mult: 10, pierce: 1, element: 'lightning', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: UP(6e10) }),
    rocketLauncher: base({ id: 'rocketLauncher', name: 'Rocket Launcher', rarity: 'unique', category: 'physical', element: 'fire', weapon: true,
      description: 'Guttertanks carry them for a reason. Point, fire, and enjoy the next two seconds.',
      source: { type: 'absorb', enemy: 'guttertank' }, active: { kind: 'damage', cost: 24, cooldown: 10, mult: 4, element: 'fire', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: UP(6e10) })
  });

  /* Weapon variants: the first is free, the second costs 50 finishing blows with that weapon plus materials, the third
     mastery 5 plus more. Bought at the Terminal (only in Hell). `mods` use the branch-mod keys (abilities.effective). */
  MD.data.ultrakillWeapons = {
    revolver: [
      { id: 'piercer', name: 'Piercer', icon: '🔵', desc: 'Charge the shot: 60% armour pierce and ×1.2 damage.', mods: { pierce: 0.6, mult: 1.2 } },
      { id: 'marksman', name: 'Marksman', icon: '🪙', desc: 'Flip a coin and shoot it: your next hit within 8 s crits at ×3, and +40 style (+ FISTFUL OF DOLLAR if it kills).', mods: { addSelf: [{ id: 'coin', dur: 8 }] } },
      { id: 'sharpshooter', name: 'Sharpshooter', icon: '🔴', desc: 'The shot ricochets twice: three hits of 55% each (+ RICOSHOT).', mods: { hits: 3, mult: 0.55 } }
    ],
    shotgun: [
      { id: 'coreEject', name: 'Core Eject', icon: '💥', desc: 'Lob the core and shoot it: an explosion ×1.6 that sets the target burning.', mods: { mult: 1.6, addStatuses: [{ id: 'burn', dur: 3, power: 0.3 }] } },
      { id: 'pumpCharge', name: 'Pump Charge', icon: '⏫', desc: 'Pump it three times: ×1.5 for 6× in total. Overpumped guns are not covered by warranty.', mods: { mult: 1.5 } },
      { id: 'sawedOn', name: 'Sawed-On', icon: '🪚', desc: 'A chainsaw bolted under the barrel: the pellets open wounds that bleed for 5 s.', mods: { addStatuses: [{ id: 'bleed', dur: 5, power: 0.5 }] } }
    ],
    nailgun: [
      { id: 'attractor', name: 'Attractor', icon: '🧲', desc: 'Throw a magnet first: the nails stick and keep cutting (bleed).', mods: { addStatuses: [{ id: 'bleed', dur: 6, power: 0.4 }] } },
      { id: 'overheat', name: 'Overheat', icon: '🌡', desc: 'Run it hot: the nails come out burning (+ FRIED if the burn finishes it).', mods: { addStatuses: [{ id: 'burn', dur: 5, power: 0.5 }] } },
      { id: 'jumpStart', name: 'JumpStart', icon: '⚡', desc: 'Jump-start the motor: half the cooldown and 4 MP cheaper, for when you just want more nails.', mods: { cooldown: 0.5, cost: -4 } }
    ],
    railcannon: [
      { id: 'electric', name: 'Electric', icon: '⚡', desc: 'The plain beam: 10× ATK through every inch of armour.', mods: {} },
      { id: 'screwdriver', name: 'Screwdriver', icon: '🔩', desc: 'Fires a drill that stays in: ×0.6 on impact, then a long bleed.', mods: { mult: 0.6, addStatuses: [{ id: 'bleed', dur: 8, power: 1.2 }] } },
      { id: 'malicious', name: 'Malicious', icon: '☢', desc: 'The Malicious Face\'s own beam: ×1.3 and a big explosion. 5% of your max HP goes with it.', mods: { mult: 1.3, pierce: 0.5 }, selfDmg: 0.05 }
    ],
    rocketLauncher: [
      { id: 'freezeframe', name: 'Freezeframe', icon: '❄', desc: 'Freeze the enemy for 2 s; it cannot act and its wind-up breaks.', mods: { addStatuses: [{ id: 'stun', dur: 2 }, { id: 'frozen', dur: 2 }] } },
      { id: 'srs', name: 'S.R.S. Cannon', icon: '💣', desc: 'A cannonball instead of a rocket: ×1.3 and a 1.5 s stun.', mods: { mult: 1.3, addStatuses: [{ id: 'stun', dur: 1.5 }] } },
      { id: 'firestarter', name: 'Firestarter', icon: '⛽', desc: 'Douse it in fuel and light it: a heavy burn for 6 s (+ FRIED).', mods: { addStatuses: [{ id: 'burn', dur: 6, power: 0.8 }] } }
    ]
  };

  Object.assign(MD.data.statuses, {
    parry: { name: 'Parry', icon: '🤜', desc: 'Feedbacker is raised: the next hit is negated and reflected at 2×, and you heal 25% of your max HP.' },
    coin: { name: 'Coin', icon: '🪙', desc: 'A coin in the air: your next hit crits at ×3.' },
    slamCharge: { name: 'Slam Storage', icon: '⏬', desc: 'Stored momentum: your next basic attack hits for 5×.' },
    bleed: { name: 'Bleed', icon: '🩸', desc: 'Takes physical damage every second. power = fraction of the source\'s attack per second.' },
    frozen: { name: 'Freezeframe', icon: '❄', desc: 'Frozen in place by a rocket\'s freeze: cannot act.' },
    overheated: { name: 'Overheated', icon: '🌡', desc: 'Its systems are overloaded: stunned, and takes 3× damage.' }
  });

  const E = (o) => Object.assign({ affinity: {}, traits: {}, kind: 'undead', element: 'physical' }, o);
  const ukEnemies = {
    // Limbo
    filth: E({ id: 'filth', name: 'Filth', icon: '🧟', desc: 'The lowest husk in Hell: a body that remembers how to bite and nothing else. They come in crowds.',
      hp: 26, atk: 4.6, def: 8, interval: 1.1, xp: 4200, essence: 6800, affinity: { holy: 1.3 }, analysisRate: 10,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'bloodEngine', req: 12 }], items: { hellBlood: [1, 1] } }, hidden: 'Weak and many. Blood is fuel: hit it to heal.' }),
    stray: E({ id: 'stray', name: 'Stray', icon: '🧌', desc: 'A husk that throws balls of hellfire from a distance and is very surprised when you close it.',
      hp: 22, atk: 3.4, def: 8, interval: 1.4, element: 'fire', xp: 4250, essence: 6900, affinity: { water: 1.3, holy: 1.2 }, traits: { charge: { name: 'Hell Orb', every: 3, windup: 1.8, mult: 2.8 } }, analysisRate: 10,
      absorb: { mana: 90, conditions: [], grants: [], items: { hellBlood: [1, 1] } }, hidden: 'Its orb is a charged attack: parry it back.' }),
    v2Limbo: E({ id: 'v2Limbo', name: 'V2', kind: 'construct', icon: '🤖', boss: true, desc: 'Boss. A red machine, newer than you, and it has come down here for the same reason you did. It runs when it loses. It will remember.',
      hp: 34, atk: 2, def: 13, interval: 0.9, element: 'physical', xp: 140000, essence: 820000, affinity: { lightning: 1.2 }, traits: { evasion: 0.12, retreat: { below: 0.25, text: 'V2 retreats. It will remember this.' }, charge: { name: 'Coin Ricochet', every: 4, windup: 1.6, mult: 4.5 } }, analysisRate: 5,
      absorb: NEVER('It flies off before you can touch it.'), drops: [{ item: 'machineScrap', chance: 1, n: 4 }], hidden: 'Evasive. At 25% HP it retreats: that counts as a win. Parry the ricochet.' }),
    // Lust
    schism: E({ id: 'schism', name: 'Schism', icon: '🗡', desc: 'A husk with a beam for a hand. It sweeps the room in two directions; you are in one of them.',
      hp: 27, atk: 3.9, def: 9, interval: 1.3, xp: 4300, essence: 7000, affinity: { holy: 1.3 }, traits: { charge: { name: 'Split Beam', every: 3, windup: 2, mult: 3.2 } }, analysisRate: 9,
      absorb: { mana: 100, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'nailgun', req: 12 }], items: { hellBlood: [1, 1] } }, hidden: 'Interrupt or parry the beam.' }),
    streetcleaner: E({ id: 'streetcleaner', name: 'Streetcleaner', kind: 'construct', icon: '🔥', desc: 'A machine with a flamethrower and a fuel tank on its back. Shoot the tank.',
      hp: 24, atk: 4, def: 10, interval: 1.0, element: 'fire', xp: 4350, essence: 7050, affinity: { water: 1.4, lightning: 1.3 }, traits: { aura: { element: 'fire', dps: 0.04 }, evasion: 0.1 }, analysisRate: 9,
      absorb: { mana: 100, conditions: [], grants: [], items: { machineScrap: [1, 1] } }, hidden: 'Fire aura; it dodges. Lightning and water help.' }),
    // Gluttony
    hideousMass: E({ id: 'hideousMass', name: 'Hideous Mass', kind: 'beast', icon: '🐌', desc: 'A colossal armoured worm of flesh that lobs harpoons and mortars. Its armour is on the outside; its weak spot is on the inside.',
      hp: 34, atk: 3.6, def: 14, interval: 1.6, xp: 4500, essence: 7200, affinity: { fire: 1.2 }, traits: { charge: { name: 'Mortar Volley', every: 3, windup: 2.4, mult: 4 } }, analysisRate: 8,
      absorb: { mana: 110, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'hardPlating', req: 10 }], items: { hellBlood: [1, 2] } }, hidden: 'Heavy armour: pierce it. The volley hurts (Hard Damage).' }),
    maliciousFace: E({ id: 'maliciousFace', name: 'Malicious Face', kind: 'beast', icon: '😈', desc: 'A floating stone head with one big eye and a beam behind it. It is called that for a reason.',
      hp: 28, atk: 4.4, def: 12, interval: 1.4, element: 'arcane', xp: 4550, essence: 7300, affinity: { holy: 1.3 }, traits: { charge: { name: 'Malicious Beam', every: 3, windup: 2.2, mult: 3.8 } }, analysisRate: 8,
      absorb: { mana: 110, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'railcannon', req: 12 }], items: { hellEnergy: [1, 1] } }, hidden: 'Parry the beam back into its face.' }),
    gabrielJudge: E({ id: 'gabrielJudge', name: 'Gabriel, Judge of Hell', kind: 'spirit', icon: '👼', boss: true, desc: 'Boss. The Council\'s judge, sent to stop the machine that threatens Heaven\'s order. "THY END IS NOW." At half HP he summons his swords.',
      hp: 30, atk: 2.1, def: 14, interval: 0.9, element: 'holy', xp: 150000, essence: 900000, affinity: { holy: 0.5, arcane: 1.2 }, traits: { barrier: { minMult: 2 }, swords: { below: 0.5 }, enrage: { below: 0.5, atkMult: 1.4, speedMult: 1.25 }, charge: { name: 'Judgement', every: 4, windup: 2.0, mult: 5.5 } }, analysisRate: 5,
      absorb: NEVER('An angel. Great Sage copies his Judgement instead.'), copy: { ability: 'ukJudgement', analysis: 100 }, drops: [{ item: 'holyFragment', chance: 1, n: 3 }], hidden: 'At 50% HP: a sword barrier (a hit of 2× ATK breaks it) and he enrages. Interrupt or parry Judgement.' }),
    // Greed
    drone: E({ id: 'drone', name: 'Drone', kind: 'construct', icon: '🛸', desc: 'A flying eye with guns. It explodes when it dies, usually near you.',
      hp: 20, atk: 3.6, def: 9, interval: 0.9, element: 'lightning', xp: 4600, essence: 7400, affinity: { lightning: 1.3, water: 1.2 }, traits: { evasion: 0.18 }, analysisRate: 10,
      absorb: { mana: 100, conditions: [], grants: [], items: { machineScrap: [1, 2] } }, hidden: 'Evasive.' }),
    mindflayer: E({ id: 'mindflayer', name: 'Mindflayer', kind: 'construct', icon: '🦑', desc: 'A machine that floats, dances and fires homing orbs. Graceful, deadly, and fond of a melee spin when you get close.',
      hp: 26, atk: 4.6, def: 11, interval: 1.1, element: 'arcane', xp: 4650, essence: 7500, affinity: { lightning: 1.2 }, traits: { evasion: 0.12, charge: { name: 'Homing Orbs', every: 3, windup: 1.8, mult: 3.6 } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'styleSense', req: 12 }], items: { machineScrap: [1, 1], hellEnergy: [1, 1] } }, hidden: 'Evasive and fast. Parry the orbs.' }),
    // Wrath
    ferryman: E({ id: 'ferryman', name: 'Ferryman', icon: '🛶', desc: 'The husk who used to ferry the damned across the Styx. He blocks with his oar and hits like he means it.',
      hp: 26, atk: 4.2, def: 12, interval: 1.0, element: 'water', xp: 4700, essence: 7600, affinity: { lightning: 1.3 }, traits: { counter: { chance: 0.18, mult: 1.8 } }, analysisRate: 8,
      absorb: NEVER('He has a job to do. Great Sage copies his oar work.'), copy: { ability: 'ferrymanOar', analysis: 100 }, drops: [{ item: 'hellBlood', chance: 0.5 }], hidden: 'Counters basic attacks.' }),
    sisyphean: E({ id: 'sisyphean', name: 'Sisyphean Insurrectionist', kind: 'beast', icon: '🗿', desc: 'A giant stitched together from rebel bodies, still carrying a boulder. It jumps. The floor does not enjoy it.',
      hp: 36, atk: 4.4, def: 13, interval: 1.5, xp: 4750, essence: 7700, affinity: { arcane: 1.2 }, traits: { charge: { name: 'Leaping Slam', every: 3, windup: 2.4, mult: 4.4 } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { hellBlood: [1, 2] } }, hidden: 'Its slam is Hard Damage: parry or interrupt it.' }),
    leviathan: E({ id: 'leviathan', name: 'The Leviathan', kind: 'beast', icon: '🐉', boss: true, desc: 'Boss. A sea serpent the size of a layer, coiled under the Styx. It surfaces, it bites, it dives.',
      hp: 38, atk: 2, def: 15, interval: 1.2, element: 'water', xp: 160000, essence: 950000, affinity: { lightning: 1.3 }, traits: { regen: 0.004, charge: { name: 'Tail Sweep', every: 3, windup: 2.4, mult: 5 } }, analysisRate: 5,
      absorb: NEVER('Too big. Predator tried.'), drops: [{ item: 'hellEnergy', chance: 1, n: 3 }], hidden: 'Regenerates; lightning helps. Parry the sweep.' }),
    // Heresy
    virtue: E({ id: 'virtue', name: 'Virtue', kind: 'spirit', icon: '😇', desc: 'An angel shaped like a ring of light. It calls down pillars of holy fire on wherever you are standing.',
      hp: 22, atk: 4.6, def: 11, interval: 1.4, element: 'holy', xp: 4800, essence: 7800, affinity: { holy: 0.3, arcane: 1.3 }, traits: { evasion: 0.15, charge: { name: 'Holy Pillar', every: 2, windup: 1.6, mult: 2.8 } }, analysisRate: 8,
      absorb: NEVER('An angel.'), drops: [{ item: 'holyFragment', chance: 0.3 }], hidden: 'Pillars every other attack. Holy barely hurts it.' }),
    stalker: E({ id: 'stalker', name: 'Stalker', icon: '🫥', desc: 'A husk that sanctifies other enemies with a cloud of holy smoke, then walks into you and explodes.',
      hp: 24, atk: 3.6, def: 11, interval: 1.6, element: 'holy', xp: 4850, essence: 7850, affinity: { arcane: 1.3 }, traits: { charge: { name: 'Sand Explosion', every: 4, windup: 2.6, mult: 5, instantDeath: false } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { holyFragment: [1, 1] } }, hidden: 'Kill it before it reaches you.' }),
    // Violence
    gutterman: E({ id: 'gutterman', name: 'Gutterman', kind: 'construct', icon: '🛡', desc: 'A husk in a riot shield with a gatling gun. Bullets bounce off the front.',
      hp: 30, atk: 4.2, def: 16, interval: 0.9, xp: 4900, essence: 8000, affinity: { lightning: 1.2 }, traits: { barrier: { minMult: 2.5 } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [], grants: [], items: { machineScrap: [1, 2] } }, hidden: 'Shield (a hit of 2.5× ATK breaks it). Heavy armour.' }),
    guttertank: E({ id: 'guttertank', name: 'Guttertank', kind: 'construct', icon: '🚀', desc: 'A husk in a walking tank with a rocket launcher and landmines. It trips on its own mines sometimes.',
      hp: 32, atk: 4.6, def: 14, interval: 1.3, element: 'fire', xp: 4950, essence: 8100, affinity: { water: 1.2 }, traits: { charge: { name: 'Rocket', every: 3, windup: 2.0, mult: 4.2 } }, analysisRate: 8,
      absorb: { mana: 130, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'rocketLauncher', req: 12 }], items: { machineScrap: [1, 2], hellEnergy: [1, 1] } }, hidden: 'Parry the rocket back at it.' }),
    earthmover: E({ id: 'earthmover', name: '1000-THR "Earthmover"', kind: 'construct', icon: '🏗', boss: true, desc: 'Boss. A war machine the size of a city block, built to flatten anything. Hell keeps it as a landmark.',
      hp: 40, atk: 2.2, def: 17, interval: 1.4, element: 'fire', xp: 170000, essence: 1000000, affinity: { lightning: 1.3, water: 1.2 }, traits: { barrier: { minMult: 3 }, charge: { name: 'Tower Rocket', every: 3, windup: 2.6, mult: 6 } }, analysisRate: 4,
      absorb: NEVER('It is a building.'), drops: [{ item: 'machineScrap', chance: 1, n: 6 }], hidden: 'Barrier (×3 hit). Interrupt or parry the rocket.' }),
    // Fraud
    providence: E({ id: 'providence', name: 'Providence', kind: 'spirit', icon: '👁', desc: 'An angel that is mostly eyes. It sees through lies, and through you. It drops healing orbs for its allies.',
      hp: 24, atk: 4.4, def: 12, interval: 1.2, element: 'holy', xp: 5000, essence: 8200, affinity: { holy: 0.3, arcane: 1.3 }, traits: { regen: 0.006, evasion: 0.12 }, analysisRate: 8,
      absorb: NEVER('An angel.'), drops: [{ item: 'holyFragment', chance: 0.4 }], hidden: 'It heals itself. Burst it.' }),
    deathcatcher: E({ id: 'deathcatcher', name: 'Deathcatcher', kind: 'beast', icon: '🕸', desc: 'A demon that catches souls in a net of flesh. It is not supposed to be this far up.',
      hp: 30, atk: 4.6, def: 13, interval: 1.2, element: 'arcane', xp: 5050, essence: 8300, affinity: { holy: 1.3 }, traits: { drain: { pct: 0.25 }, fearAura: { every: 6, dur: 1 } }, analysisRate: 8,
      absorb: { mana: 130, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { hellEnergy: [1, 2] } }, hidden: 'It drinks your blood. Fear aura.' }),
    geryon: E({ id: 'geryon', name: 'Geryon, Watcher of the Skies', kind: 'beast', icon: '🦂', boss: true, desc: 'Boss. The beast that guards the descent from Fraud: a face of honesty on a body of lies. An Emerald Barrier throws half your swings back; Providences keep him topped up. Overheat him.',
      hp: 42, atk: 2.2, def: 17, interval: 1.0, element: 'arcane', xp: 190000, essence: 1150000, affinity: { holy: 1.2 }, traits: { overheat: true, emerald: 0.5, providence: true, charge: { name: 'Sting of Fraud', every: 4, windup: 2.4, mult: 6.5 } }, analysisRate: 3,
      absorb: NEVER('A liar of a beast. Predator does not trust it.'), drops: [{ item: 'hellEnergy', chance: 1, n: 5 }], hidden: 'Fill the overheat bar with damage: 5 s stunned, 3× damage taken. The Emerald Barrier reflects half your basic attacks; skills go through. Providences heal him every 12 s unless he is stunned.' }),
    // Prime Sanctum (secret)
    cerberus: E({ id: 'cerberus', name: 'Cerberus', kind: 'beast', icon: '🗿', desc: 'A statue that wakes up when you walk past. Orbs, a charge, and a stomp that shakes the whole sanctum.',
      hp: 36, atk: 4.8, def: 16, interval: 1.4, element: 'physical', xp: 5200, essence: 8600, affinity: { lightning: 1.2 }, traits: { charge: { name: 'Stomp', every: 3, windup: 2.2, mult: 4.6 } }, analysisRate: 7,
      absorb: { mana: 140, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'statueStomp', req: 12 }], items: { hellEnergy: [1, 2] } }, hidden: 'Stone: heavy armour. Parry the stomp.' }),
    swordsmachine: E({ id: 'swordsmachine', name: 'Swordsmachine', kind: 'construct', icon: '⚔', desc: 'A machine with a chainsword and a shotgun, both of which it is happy to use. It enrages when you take its arm.',
      hp: 30, atk: 4.6, def: 13, interval: 1.0, xp: 5150, essence: 8500, affinity: { lightning: 1.2 }, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Chainsword Throw', every: 4, windup: 2.0, mult: 4 } }, analysisRate: 7,
      absorb: { mana: 140, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'shotgun', req: 12 }], items: { machineScrap: [2, 3] } }, hidden: 'Enrages below 40%. Parry the chainsword.' }),
    // Raids
    v2Drone: E({ id: 'v2Drone', name: 'Drone Swarm', kind: 'construct', icon: '🛸', raid: true, desc: 'V2 sends the drones ahead to soften you up.', hp: 20, atk: 2, def: 10, interval: 0.9, element: 'lightning', xp: 5600, essence: 9000, affinity: { lightning: 1.3 }, traits: { evasion: 0.15 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' }),
    v2Boss: E({ id: 'v2Boss', name: 'V2', kind: 'construct', icon: '🤖', raid: true, boss: true, desc: 'Back for round two, and it brought every weapon it owns. It is not running this time.',
      hp: 60, atk: 2, def: 14, interval: 0.8, xp: 170000, essence: 1000000, affinity: { lightning: 1.2 }, traits: { evasion: 0.15, charge: { name: 'Coin Ricochet', every: 3, windup: 1.4, mult: 5 } }, analysisRate: 4, absorb: null, hidden: 'Evasive and fast. Parry the ricochet.' }),
    v2Whiplash: E({ id: 'v2Whiplash', name: 'V2, Arm Torn Off', kind: 'construct', icon: '🦾', raid: true, boss: true, desc: 'It lost an arm. It has a hook on a chain instead and it is furious about it.',
      hp: 40, atk: 2.1, def: 14, interval: 0.7, xp: 230000, essence: 1400000, affinity: { lightning: 1.2 }, traits: { evasion: 0.15, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Whiplash Pull', every: 3, windup: 1.4, mult: 5.5 } }, analysisRate: 3, absorb: null, hidden: 'Enrages below 30%. Short wind-ups.' }),
    virtueRaid: E({ id: 'virtueRaid', name: 'Virtues', kind: 'spirit', icon: '😇', raid: true, desc: 'The Council sends its Virtues first.', hp: 22, atk: 2.2, def: 11, interval: 1.2, element: 'holy', xp: 5600, essence: 9000, affinity: { holy: 0.3, arcane: 1.3 }, traits: { evasion: 0.12 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' }),
    gabrielApostle: E({ id: 'gabrielApostle', name: 'Gabriel, Apostle of Hate', kind: 'spirit', icon: '⚔', raid: true, boss: true, desc: 'Stripped of the Light, he has only hatred left, and he is faster for it. He teleports out of the first blow of every combo. "May your woes be many, and your days few."',
      hp: 44, atk: 2.1, def: 15, interval: 0.7, element: 'holy', xp: 250000, essence: 1500000, affinity: { holy: 0.5, arcane: 1.2 }, traits: { teleport: { every: 6 }, charge: { name: 'Twin Blade Combo', every: 4, windup: 1.6, mult: 6 } }, analysisRate: 3, absorb: null, hidden: 'Teleports out of the first skill hit every 6 s; sure-hit skills ignore it.' }),
    gabrielEnraged: E({ id: 'gabrielEnraged', name: 'Gabriel, Last Stand', kind: 'spirit', icon: '🗡', raid: true, boss: true, desc: 'Twin blades out, wings burning. Below 30% he stops defending entirely.',
      hp: 30, atk: 2.2, def: 15, interval: 0.6, element: 'holy', xp: 280000, essence: 1700000, affinity: { holy: 0.5, arcane: 1.2 }, traits: { teleport: { every: 6 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Sword Storm', every: 3, windup: 1.4, mult: 6.5 } }, analysisRate: 2, absorb: null, hidden: 'Last Stand below 30%. Finish him with a basic attack for a surprise.' }),
    fleshPrison: E({ id: 'fleshPrison', name: 'Flesh Prison', kind: 'beast', icon: '🫀', raid: true, boss: true, desc: 'A prison of meat around a single eye, built to hold a king. Insignificant things orbit it and heal it.',
      hp: 40, atk: 1.8, def: 14, interval: 1.2, element: 'arcane', xp: 220000, essence: 1300000, affinity: { holy: 1.3 }, traits: { regen: 0.008, barrier: { minMult: 2.5 }, charge: { name: 'Eye Beam', every: 4, windup: 2.4, mult: 5 } }, analysisRate: 3, absorb: null, hidden: 'Barrier (×2.5 hit); fast regeneration. Burst it.' }),
    minosHand: E({ id: 'minosHand', name: 'Minos\'s Hand', kind: 'undead', icon: '✋', raid: true, boss: true, desc: 'The corpse of King Minos is the floor of Lust. His hand comes down on you. "JUDGEMENT."',
      hp: 34, atk: 2, def: 15, interval: 1.4, element: 'arcane', xp: 220000, essence: 1300000, affinity: { holy: 1.2 }, traits: { charge: { name: 'The Hand of Minos', every: 2, windup: 2.6, mult: 7 } }, analysisRate: 3, absorb: null, hidden: 'Every other attack is a huge slam. Parry it.' }),
    minosPrime: E({ id: 'minosPrime', name: 'Minos Prime', kind: 'undead', icon: '💀', raid: true, boss: true, desc: 'The soul of the king, freed from the prison of his flesh, and furious. "Thy end is now." "DIE!" "CRUSH!" His wind-ups are almost not there.',
      hp: 48, atk: 2.3, def: 16, interval: 0.7, element: 'arcane', xp: 350000, essence: 2200000, affinity: { holy: 1.2 }, traits: { defPierce: 0.5, charge: { name: 'JUDGEMENT!', every: 3, windup: 0.9, mult: 6.5 } }, analysisRate: 2, absorb: null, hidden: 'Hits through half your DEF. Wind-ups under a second: parry by hand or interrupt early.' }),
    fleshPanopticon: E({ id: 'fleshPanopticon', name: 'Flesh Panopticon', kind: 'beast', icon: '👁', raid: true, boss: true, desc: 'A prison of meat with a hundred eyes, built to hold a rebel. It sees everything you do.',
      hp: 44, atk: 1.9, def: 15, interval: 1.1, element: 'arcane', xp: 250000, essence: 1500000, affinity: { holy: 1.3 }, traits: { regen: 0.008, barrier: { minMult: 3 }, fearAura: { every: 6, dur: 1.2 }, charge: { name: 'Panopticon Gaze', every: 4, windup: 2.2, mult: 5.5 } }, analysisRate: 2, absorb: null, hidden: 'Barrier (×3 hit); regenerates; fear aura.' }),
    sisyphusPrime: E({ id: 'sisyphusPrime', name: 'Sisyphus Prime', kind: 'undead', icon: '🪨', raid: true, boss: true, desc: 'The king of the insurrection, free at last. "NICE TRY!" He parries the first skill you cast every 10 s, and nothing you have can dodge his slams. "BE GONE!"',
      hp: 52, atk: 2.4, def: 17, interval: 0.75, element: 'physical', xp: 420000, essence: 2600000, affinity: { holy: 1.2 }, traits: { defPierce: 0.3, primeParry: { every: 10 }, undodgeable: true, charge: { name: 'EXPLOSIVE SLAM!', every: 3, windup: 1.2, mult: 7 } }, analysisRate: 1, absorb: null, hidden: 'Parries your first skill every 10 s (bait it with a cheap one). His slams cannot be dodged, only parried or interrupted.' })
  };
  Object.assign(MD.data.enemies, ukEnemies);
  MD.data.ultrakillEnemies = Object.keys(ukEnemies); // the Terminal's bestiary, in data order

  const LAYER = (id, name, desc, mult, pool, boss, kills) => ({ id, name, desc, mult, pool, killsToClear: kills, boss: boss || null });
  MD.data.realms.ultrakill = {
    id: 'ultrakill', name: 'ULTRAKILL', order: 11.5, implemented: true, secret: true,
    secretHint: 'Great Sage notes that D\'Arby cheats with more than cards: sometimes he carries a strange coin. And something in Hell wants it back. (Defeat Reze and carry a Marksman Coin.)',
    tagline: 'Mankind is dead. Blood is fuel. Hell is full.',
    desc: 'The layers of Hell, after mankind. Machines that run on blood descend through them, killing everything, for style points.',
    unlock: [{ type: 'boss', enemy: 'reze' }, { type: 'item', item: 'marksmanCoin', value: 1 }],
    modifiers: [{ id: 'bloodIsFuel', name: 'Blood is Fuel', desc: 'Regeneration does nothing here. You heal by lifesteal and 2% of your max HP for every basic attack that lands. A style meter (D to ULTRAKILL) multiplies Essence and XP up to ×2.5; repeating a skill earns less, getting hit drains it. Hard Damage: a hit over 15% of your max HP also takes 30% of itself off your max HP for 5 s.' }],
    zones: [
      LAYER('limbo', 'Layer 1: Limbo', 'A castle in eternal golden afternoon, full of the souls of the virtuous unbaptised. Now full of husks.', 1500, [{ enemy: 'filth', w: 3 }, { enemy: 'stray', w: 2 }], 'v2Limbo', 120),
      LAYER('lust', 'Layer 2: Lust', 'A city of red light, built on a giant corpse. The corpse is a king. He is not quite dead.', 1520, [{ enemy: 'schism', w: 3 }, { enemy: 'streetcleaner', w: 2 }], null, 130),
      LAYER('gluttony', 'Layer 3: Gluttony', 'The inside of something enormous, wet and still digesting. A judge waits at the bottom.', 1545, [{ enemy: 'hideousMass', w: 2 }, { enemy: 'maliciousFace', w: 3 }], 'gabrielJudge', 140),
      LAYER('greed', 'Layer 4: Greed', 'Golden sand, tombs full of treasure and a pyramid that does not like visitors.', 1565, [{ enemy: 'drone', w: 3 }, { enemy: 'mindflayer', w: 2 }], null, 140),
      LAYER('wrath', 'Layer 5: Wrath', 'The river Styx, a ferry, a shipwreck and a sea serpent under all of it.', 1585, [{ enemy: 'ferryman', w: 2 }, { enemy: 'sisyphean', w: 3 }], 'leviathan', 150),
      LAYER('heresy', 'Layer 6: Heresy', 'A cathedral of flesh where the heretics burn. The angels here are not on your side.', 1605, [{ enemy: 'virtue', w: 3 }, { enemy: 'stalker', w: 2 }], null, 150),
      LAYER('violence', 'Layer 7: Violence', 'A garden, a river of boiling blood and a war machine the size of a city.', 1625, [{ enemy: 'gutterman', w: 2 }, { enemy: 'guttertank', w: 3 }], 'earthmover', 160),
      LAYER('fraud', 'Layer 8: Fraud', 'A city of lies, where every street is a trick and the sky is watching. The descent is guarded.', 1650, [{ enemy: 'providence', w: 3 }, { enemy: 'deathcatcher', w: 2 }], 'geryon', 160),
      Object.assign(LAYER('primeSanctum', 'Prime Sanctum', 'Below Gluttony, a sanctum of statues and machines, kept for souls too strong to stay dead.', 1580, [{ enemy: 'cerberus', w: 2 }, { enemy: 'swordsmachine', w: 3 }], null, 100),
        { secret: [{ type: 'ultrakillRank', value: 7 }], secretHint: 'Great Sage hears a voice from below the Gluttony layer: "Weak." (Reach the style rank ULTRAKILL once.)' })
    ]
  };
  MD.data.realmOrder.push('ultrakill');
  Object.assign(MD.data.epSources.boss, { v2Limbo: 24, gabrielJudge: 26, leviathan: 26, earthmover: 28, geryon: 30 });

  Object.assign(MD.data.raids, {
    v2Rematch: { id: 'v2Rematch', realm: 'ultrakill', name: 'V2, Second Encounter', icon: '🤖',
      desc: 'V2 remembered. It waits in Greed with every drone it could find, and this time it is not running.',
      unlock: [{ type: 'zoneCleared', realm: 'ultrakill', zone: 'greed' }], key: 'v2Feather', mult: 1620,
      phases: [
        { name: 'The Drones', enemy: 'v2Drone', waves: 4, briefing: 'Evasive drones.' },
        { name: 'V2', enemy: 'v2Boss', waves: 1, briefing: 'Evasive and fast; parry the ricochet (×5).' },
        { name: 'V2 with Whiplash', enemy: 'v2Whiplash', waves: 1, briefing: 'One arm short and furious. Enrages below 30%.' }
      ],
      exclusive: { abilities: ['slamStorage', 'knuckleblaster'], equipment: ['v2Core'] },
      repeat: { items: { machineScrap: [4, 6], hellEnergy: [1, 2] }, fragments: 64 } },
    apostleGabriel: { id: 'apostleGabriel', realm: 'ultrakill', name: 'Gabriel, Apostle of Hate', icon: '⚔',
      desc: 'The Council took his Light. Gabriel wants to take something from you in return. His Virtues come first.',
      unlock: [{ type: 'zoneCleared', realm: 'ultrakill', zone: 'heresy' }], key: 'gabrielChallenge', mult: 1680,
      phases: [
        { name: 'The Virtues', enemy: 'virtueRaid', waves: 3, briefing: 'Evasive angels.' },
        { name: 'The Apostle', enemy: 'gabrielApostle', waves: 1, briefing: 'He teleports out of your first skill every 6 s. Parry the combo (×6).' },
        { name: 'Last Stand', enemy: 'gabrielEnraged', waves: 1, briefing: 'Twin blades; Last Stand below 30%.' }
      ],
      exclusive: { abilities: ['wrathOfApostle'], equipment: ['gabrielSword'] },
      repeat: { items: { holyFragment: [3, 5] }, fragments: 68 } },
    minosPrime: { id: 'minosPrime', realm: 'ultrakill', name: 'Minos Prime', icon: '💀',
      desc: 'Under Lust, a prison of flesh holds a king\'s soul. Break it and he is free, and he will thank you by trying to kill you.',
      unlock: [{ type: 'raid', raid: 'v2Rematch' }, { type: 'raid', raid: 'apostleGabriel' }, { type: 'zoneCleared', realm: 'ultrakill', zone: 'primeSanctum' }], key: 'redSoulOrb', mult: 1760,
      phases: [
        { name: 'The Flesh Prison', enemy: 'fleshPrison', waves: 1, briefing: 'Barrier (×2.5 hit); fast regeneration.' },
        { name: 'Minos\'s Corpse', enemy: 'minosHand', waves: 1, briefing: 'Every other attack is the hand (×7). Parry it.' },
        { name: 'Minos Prime', enemy: 'minosPrime', waves: 1, briefing: 'Hits through half your DEF. Wind-ups under a second.' }
      ],
      exclusive: { abilities: [], equipment: ['minosCrown'] },
      repeat: { items: { primeSoul: [1, 1], hellEnergy: [2, 3] }, fragments: 72 } },
    sisyphusPrime: { id: 'sisyphusPrime', realm: 'ultrakill', name: 'Sisyphus Prime', icon: '🪨',
      desc: 'The rebels are still fighting for him. The Panopticon still watches him. Free him, and find out why Heaven buried him.',
      unlock: [{ type: 'raid', raid: 'minosPrime' }], key: 'blueSoulOrb', mult: 1840,
      phases: [
        { name: 'The Insurrection', enemy: 'sisyphean', waves: 3, briefing: 'Leaping slams. Parry them.' },
        { name: 'The Flesh Panopticon', enemy: 'fleshPanopticon', waves: 1, briefing: 'Barrier (×3 hit); regenerates; fear aura.' },
        { name: 'Sisyphus Prime', enemy: 'sisyphusPrime', waves: 1, briefing: 'Parries your first skill every 10 s. His slams cannot be dodged.' }
      ],
      exclusive: { abilities: [], equipment: ['sisyphusBoulder'] },
      repeat: { items: { primeSoul: [1, 2], hellEnergy: [2, 4] }, fragments: 76 } }
  });

  MD.data.dungeons.cyberGrind = { id: 'cyberGrind', realm: 'ultrakill', name: 'The Cyber Grind', icon: '🌀',
    desc: 'An arena in cyberspace with endless waves. Every wave is a little worse. The leaderboard remembers.',
    unlock: [{ type: 'boss', enemy: 'earthmover' }], baseMult: 1560, growth: 1.05, relic: 'grindScore',
    secret: { floor: 40, ability: 'whiplash', hint: 'At wave 40 a hook on a chain lies in the middle of the arena. Someone else was here first.' },
    deep: { floor: 100, equip: 'v1Core', hint: 'At wave 100 the arena goes quiet. In the middle: a blue machine\'s core, still running on blood.' } };

  Object.assign(MD.data.equipment, {
    v1Plating: { id: 'v1Plating', name: 'V1 Plating', slot: 'armor', rarity: 'legend', realm: 'ultrakill', source: 'craft',
      desc: 'Scrap from a dozen machines, hammered into something that fits a slime. It drinks blood to repair itself.', mods: { hpPct: 0.3, defPct: 0.2, lifesteal: 0.03 } },
    styleChip: { id: 'styleChip', name: 'Style Processor', slot: 'accessory', rarity: 'legend', realm: 'ultrakill', source: 'craft',
      desc: 'A chip that counts how cool you are. It is generous.', mods: { styleGainPct: 0.2, essencePct: 0.12, crit: 0.03 } },
    v2Core: { id: 'v2Core', name: 'V2\'s Cracked Core', slot: 'artifact', rarity: 'god', realm: 'ultrakill', source: 'raid', raidOnly: 'v2Rematch',
      desc: 'Raid-exclusive. V2 fell. Its core kept running for a while, and then it kept running for you.', mods: { atkPct: 0.35, speedPct: 0.1, lifesteal: 0.04 } },
    gabrielSword: { id: 'gabrielSword', name: 'Sword of the Apostle', slot: 'weapon', rarity: 'god', realm: 'ultrakill', source: 'raid', raidOnly: 'apostleGabriel',
      desc: 'Raid-exclusive. One of Gabriel\'s summoned blades. It did not fade when he left. It hates you, and it cuts anyway.', mods: { atkPct: 0.45, crit: 0.08, critMult: 0.35 } },
    minosCrown: { id: 'minosCrown', name: 'Crown of King Minos', slot: 'accessory', rarity: 'god', realm: 'ultrakill', source: 'raid', raidOnly: 'minosPrime',
      desc: 'Raid-exclusive. The king of Lust, who judged the dead. "Weak." He meant it as a compliment, probably.', mods: { dmgPct: 0.2, bossDmgPct: 0.15, styleGainPct: 0.15 } },
    sisyphusBoulder: { id: 'sisyphusBoulder', name: 'The Boulder', slot: 'artifact', rarity: 'god', realm: 'ultrakill', source: 'raid', raidOnly: 'sisyphusPrime',
      desc: 'Raid-exclusive. He pushed it up the hill forever. One must imagine Sisyphus happy; he says he is.', mods: { hpPct: 0.35, defPct: 0.25, atkPct: 0.2 } },
    grindScore: { id: 'grindScore', name: 'Cyber Grind High Score', slot: 'accessory', rarity: 'legend', realm: 'ultrakill', source: 'dungeon', dungeonOnly: 'cyberGrind',
      desc: 'Dungeon relic (The Cyber Grind). Your name at the top of the board, for now.', mods: { essencePct: 0.2, xpPct: 0.15, dmgPct: 0.06 } },
    v1Core: { id: 'v1Core', name: 'V1\'s Core', slot: 'artifact', rarity: 'god', realm: 'ultrakill', source: 'dungeon', dungeonOnly: 'cyberGrind',
      desc: 'Dungeon secret (The Cyber Grind, wave 100). The heart of a machine that came down here to kill everything and did. It still runs on blood.', mods: { atkPct: 0.35, lifesteal: 0.06, styleGainPct: 0.25 } }
  });
  Object.assign(MD.data.recipes, {
    v2Feather: { out: { item: 'v2Feather' }, cost: { machineScrap: 18, hellBlood: 10, essence: 1.5e11 }, discover: [{ type: 'zoneCleared', realm: 'ultrakill', zone: 'greed' }] },
    gabrielChallenge: { out: { item: 'gabrielChallenge' }, cost: { holyFragment: 16, hellBlood: 12, essence: 2e11 }, discover: [{ type: 'zoneCleared', realm: 'ultrakill', zone: 'heresy' }] },
    redSoulOrb: { out: { item: 'redSoulOrb' }, cost: { hellEnergy: 16, holyFragment: 10, essence: 2.5e11 }, discover: [{ type: 'raid', raid: 'apostleGabriel' }] },
    blueSoulOrb: { out: { item: 'blueSoulOrb' }, cost: { hellEnergy: 24, primeSoul: 1, essence: 4e11 }, discover: [{ type: 'raid', raid: 'minosPrime' }] },
    v1Plating: { out: { equip: 'v1Plating' }, cost: { machineScrap: 14, hellBlood: 10, essence: 5e11 }, discover: [{ type: 'realm', realm: 'ultrakill' }] },
    styleChip: { out: { equip: 'styleChip' }, cost: { machineScrap: 10, hellEnergy: 8, essence: 6e11 }, discover: [{ type: 'analysis', enemy: 'mindflayer', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    bloodRefining: { id: 'bloodRefining', name: 'Blood Refining', group: 'material', realm: 'ultrakill', desc: 'Blood is fuel. Better fuel, better machine.',
      cost: { item: 'hellBlood', base: 3, growth: 1.225 }, perLevel: { lifesteal: 0.005, hpPct: 0.02 }, maxLevel: 30 },
    scrapArmour: { id: 'scrapArmour', name: 'Scrap Armour', group: 'material', realm: 'ultrakill', desc: 'Bolt another machine\'s plating onto your own.',
      cost: { item: 'machineScrap', base: 3, growth: 1.126 }, perLevel: { defPct: 0.025, atkPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    bloodMetabolism: { id: 'bloodMetabolism', name: 'Blood Metabolism', group: 'realm', realm: 'ultrakill', sage: 17, cost: 6e6, time: 3600, req: ['devilHunting'], needs: [{ type: 'realm', realm: 'ultrakill' }], mods: { lifesteal: 0.02, killHealPct: 0.01 },
      desc: 'ULTRAKILL. Great Sage learns to run on blood like the machines do: +2% lifesteal and 1% max HP back on every kill, everywhere.' },
    hardDamageShielding: { id: 'hardDamageShielding', name: 'Hard Damage Shielding', group: 'realm', realm: 'ultrakill', sage: 17, cost: 7e6, time: 3600, req: ['bloodMetabolism'], needs: [{ type: 'realm', realm: 'ultrakill' }], mods: { hardDmgReduce: 0.3, defPct: 0.05 },
      desc: 'ULTRAKILL. Reinforced plating where it counts: Hard Damage takes 30% less of your max HP, and +5% DEF everywhere.' },
    styleTheory: { id: 'styleTheory', name: 'Style Theory', group: 'repeat', realm: 'ultrakill', sage: 17, cost: 7e6, time: 2400, req: ['bloodMetabolism'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { styleGainPct: 0.05, dmgPct: 0.01 },
      desc: 'Repeatable (ULTRAKILL). It is not about winning; it is about winning with style. +5% style points and +1% damage per level.' }
  });
  MD.data.techNodes.bloodRefinery = { name: 'Blood Refinery', icon: '🩸', tier: 3, realms: ['ultrakill', 'jura', 'chainsaw'], req: ['magisteelAlloy'], min: 155,
    cost: { research: 6e6, essence: 1.5e12, hellBlood: 20, magisteelAlloy: 12 }, out: { mods: { lifesteal: 0.02, hpPct: 0.04 } },
    desc: 'Kaijin builds a refinery for Hell\'s blood and Tempest\'s magisteel. Permanent: +2% lifesteal and +4% max HP.' };
  MD.data.caravanRoutes.ultrakill = { name: 'The Layers of Hell', icon: '🩸', min: 150, risk: 0.3, danger: 'a Streetcleaner on the road' };
  for (const it of ['hellBlood', 'machineScrap', 'hellEnergy', 'holyFragment']) MD.data.tradeGoods[it] = { realm: 'ultrakill', base: 1.2e12 };
  Object.assign(MD.data.ingredients, { hellBlood: 'spicy', hellEnergy: 'arcane' });

  // Cross-realm synergy and a skill evolution (the later-realm wiring)
  MD.data.synergies.bloodIsFuel = { name: 'Blood Is Fuel', pair: ['bloodEngine', 'leechBody'], need: 6,
    desc: 'A Blood Engine and a leech\'s thirst: +4% lifesteal and +6% damage.', mods: { lifesteal: 0.04, dmgPct: 0.06 } };
  // id ukJudgement: 'judgement' is the Stand from the Gamblers' Den (Cameo)
  MD.data.skillEvolutions.ukJudgement = { name: 'Judgement: Sword of the Council', rarity: 'unique', ep: 5,
    description: 'Gabriel\'s full sentence, the one he gives to Heaven\'s enemies: a storm of light-swords and then the spear. ×9 holy, half the armour ignored.',
    active: { kind: 'damage', cost: 34, cooldown: 14, mult: 3, hits: 3, pierce: 0.5, element: 'holy', statuses: [], tags: ['burst'] },
    passive: { dmgPct: 0.05 }, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 1.5e11, growth: 1.6, maxLevel: 10 } };
})(window.MD);

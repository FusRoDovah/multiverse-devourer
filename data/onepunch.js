/* data/onepunch.js — the realm One Punch Man (pure data). Lore: ONE's webcomic and the Murata manga.
   The Hero Association ranks heroes C → B → A → S; monsters get Disaster Levels (Wolf, Tiger, Demon, Dragon, God).
   Realm rule "Hero Association": wins in the realm earn hero points (bosses and raids far more); your class gives
   +4% damage and HP everywhere per class above C. Reincarnation resets the points (best class remembered). */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  const SP = { ability: 'seriousPunch', chance: 0.0001 }; // Serious Punch: 0.01% from every regular monster of the realm (luck raises it: +2% of the chance per point)
  MD.data.heroAssocConfig = { classes: [{ id: 'C', at: 0 }, { id: 'B', at: 300 }, { id: 'A', at: 1200 }, { id: 'S', at: 4000 }], per: 0.04, perKill: 1, perBoss: 25, perRaid: 60 };

  Object.assign(MD.data.items, {
    monsterCell: { id: 'monsterCell', name: 'Monster Cell', icon: '🧫', desc: 'The Monster Association hands these out: eat one and become a monster. Predator has a better idea.' },
    seafolkScale: { id: 'seafolkScale', name: 'Seafolk Scale', icon: '🐟', desc: 'From the Deep Sea King\'s clan. It stays wet on dry land.' },
    heroBadge: { id: 'heroBadge', name: 'Hero Badge', icon: '🏅', desc: 'A Hero Association badge, picked up after a fight. Somebody\'s rank is going to drop.' },
    darkMatter: { id: 'darkMatter', name: 'Dark Matter Shard', icon: '🌑', desc: 'Debris from the Dark Matter Thieves\' mothership. Heavy for its size. Very heavy.' },
    borosSignal: { id: 'borosSignal', name: 'Mothership Coordinates', icon: '🛸', desc: 'Raid key: where the Dark Matter Thieves\' ship will land — on A-City. Consumed on entry.' },
    garouBounty: { id: 'garouBounty', name: 'Hero Hunter Bounty', icon: '📋', desc: 'Raid key: the Hero Association\'s file on Garou. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    speedOfSound: base({ id: 'speedOfSound', name: 'Speed-o\'-Sound Ninjutsu', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'Sonic\'s afterimages: ten of you strike from ten directions. He will be back, by the way.',
      source: { type: 'copy', enemy: 'sonic' }, active: { kind: 'damage', cost: 20, cooldown: 8, mult: 0.7, hits: 8, element: 'physical', statuses: [], selfStatuses: [{ id: 'evade', dur: 3 }], tags: [] },
      passive: { speedPct: 0.08, playerEvasion: 0.03 }, slottable: true, upgrade: { base: 4e10, growth: 1.6, maxLevel: 10 }, counters: ['Evasive enemies'], restrictions: [] }),
    kingEngine: base({ id: 'kingEngine', name: 'King Engine', rarity: 'unique', category: 'passive', element: null,
      description: 'The strongest man on Earth\'s heartbeat. Monsters hear it and lose their nerve. Nobody needs to know he plays video games.',
      source: { type: 'copy', enemy: 'king' }, active: null, passive: { enemyAtkReduce: 0.1, luck: 10, mindProtection: 1 }, slottable: false,
      upgrade: { base: 4e10, growth: 1.6, maxLevel: 10 }, counters: ['Everything that can be scared'], restrictions: [] }),
    waterStream: base({ id: 'waterStream', name: 'Water Stream Rock Smashing Fist', rarity: 'extra', category: 'defensive', element: 'physical',
      description: 'Silver Fang\'s martial art: flow like water around the attack and break it like rock.',
      source: { type: 'copy', enemy: 'monsterCadre' }, active: { kind: 'damage', cost: 18, cooldown: 9, mult: 2.4, hits: 2, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }], selfStatuses: [{ id: 'evade', dur: 2 }], tags: ['interrupt'] },
      passive: { playerEvasion: 0.04, defPct: 0.06 }, slottable: true, upgrade: { base: 5e10, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    monsterCellBody: base({ id: 'monsterCellBody', name: 'Monster Cell Body', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator digested a monster cell instead of becoming a monster. The good parts stayed.',
      source: { type: 'absorb', enemy: 'awakenedCockroach' }, active: null, passive: { atkPct: 0.08, regenPct: 0.003, hpPct: 0.06 }, slottable: false,
      upgrade: { base: 5e10, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    collapsingStar: base({ id: 'collapsingStar', name: 'Collapsing Star Roaring Cannon', rarity: 'unique', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. Boros\'s ultimate attack: enough energy to wipe a planet\'s surface, focused into one beam.',
      source: { type: 'raid', raid: 'borosShip' }, active: { kind: 'damage', cost: 60, cooldown: 30, mult: 14, pierce: 0.5, element: 'arcane', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive'] }),
    heroHunter: base({ id: 'heroHunter', name: 'Martial Arts Adaptation', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. Garou\'s gift: every technique used against him becomes his. You learn while you are being hit.',
      source: { type: 'raid', raid: 'cosmicGarou' }, active: null, passive: { adaptation: 1, atkPct: 0.15, defPct: 0.15, critMult: 0.2 }, slottable: false,
      upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: ['Elemental attackers (adaptation)'], restrictions: ['Raid-exclusive'] }),
    seriousPunch: base({ id: 'seriousPunch', name: 'Serious Punch', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Serious Series: Serious Punch. For once, he means it. It split the sky above a planet-sized fight. 1000× ATK. A one-in-ten-thousand drop from One Punch Man\'s monsters — the bald man must have dropped it.',
      source: { type: 'drop', realm: 'onepunch' }, active: { kind: 'damage', cost: 100, cooldown: 300, mult: 1000, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 1e12, growth: 1.8, maxLevel: 10 }, counters: ['Anything, once every five minutes'], restrictions: ['0.01% drop from One Punch Man\'s monsters (more with luck)'] }),
    machineGunBlow: base({ id: 'machineGunBlow', name: 'Machine Gun Blow', rarity: 'extra', category: 'physical', element: 'fire', dungeonOnly: 'monsterLair',
      description: 'Dungeon secret (Monster Association Lair, floor 40). Genos\'s spare arm, left behind after a fight: a flurry of rocket-boosted punches.',
      source: { type: 'dungeon', dungeon: 'monsterLair' }, active: { kind: 'damage', cost: 28, cooldown: 10, mult: 0.9, hits: 10, element: 'fire', statuses: [{ id: 'burn', dur: 4, power: 0.3 }], tags: [] },
      passive: { speedPct: 0.06 }, slottable: true, upgrade: { base: 2e11, growth: 1.7, maxLevel: 10 }, counters: ['Swarms'], restrictions: ['Dungeon secret'] }),
    onePunch: base({ id: 'onePunch', name: 'Normal Punch', rarity: 'unique', category: 'physical', element: 'physical', dungeonOnly: 'monsterLair',
      description: 'Dungeon secret (Monster Association Lair, floor 100). A bald man in a cape left a note: "100 push-ups, 100 sit-ups, 100 squats, 10 km running. Every day." It is just a normal punch.',
      source: { type: 'dungeon', dungeon: 'monsterLair' }, active: { kind: 'damage', cost: 1, cooldown: 120, mult: 60, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] },
      passive: { atkPct: 0.1 }, slottable: true, upgrade: { base: 5e11, growth: 1.7, maxLevel: 10 }, counters: ['Literally everything, once every two minutes'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    mosquitoSwarm: { id: 'mosquitoSwarm', name: 'Mosquito Girl\'s Swarm', kind: 'beast', icon: '🦟', desc: 'Demon level. A cloud of mosquitoes that drains a whole town — and feeds it to their queen.',
      hp: 29.1, atk: 2.91, def: 6, interval: 0.8, element: 'poison', xp: 1100, essence: 1600, affinity: { fire: 1.5 }, traits: { drain: { pct: 0.3 }, evasion: 0.2 }, drops: [SP], analysisRate: 10,
      absorb: { mana: 60, conditions: [], grants: [], items: { monsterCell: [0, 1] } }, hidden: 'Evasive and draining; burn it.' },
    subterranean: { id: 'subterranean', name: 'Subterranean', kind: 'beast', icon: '🦔', desc: 'Tiger level. The underground people decided it was time to take the surface. Then they met a bald man.',
      hp: 38.8, atk: 4.37, def: 10, interval: 1.4, element: 'physical', xp: 1100, essence: 1600, affinity: { water: 1.3 }, traits: { charge: { name: 'Burrow Strike', every: 4, windup: 2.0, mult: 2.8 } }, drops: [SP], analysisRate: 9,
      absorb: { mana: 60, conditions: [], grants: [], items: { monsterCell: [1, 1] } }, hidden: 'Interrupt the burrow strike.' },
    seafolkWarrior: { id: 'seafolkWarrior', name: 'Seafolk Warrior', kind: 'sapient', icon: '🐟', desc: 'Demon level. The Deep Sea King\'s clan came up with the rain.',
      hp: 33.9, atk: 3.88, def: 9, interval: 1.3, element: 'water', xp: 1150, essence: 1700, affinity: { lightning: 1.5 }, traits: { regen: 0.006 }, drops: [SP], analysisRate: 9,
      absorb: { mana: 70, conditions: [], grants: [], items: { seafolkScale: [1, 2] } }, hidden: 'Weak to lightning.' },
    vaccineMan: { id: 'vaccineMan', name: 'Vaccine Man', kind: 'sapient', icon: '🦠', desc: 'Demon level. Born from the Earth\'s anger at pollution. Gives speeches.',
      hp: 38.8, atk: 4.85, def: 8, interval: 1.5, element: 'poison', xp: 1200, essence: 1750, affinity: { holy: 1.3 }, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.2 } }, drops: [SP], analysisRate: 9,
      absorb: { mana: 70, conditions: [], grants: [], items: { monsterCell: [1, 1] } }, hidden: 'Enrages below 40%.' },
    awakenedCockroach: { id: 'awakenedCockroach', name: 'Awakened Cockroach', kind: 'beast', icon: '🪳', desc: 'Dragon level. A cockroach that ate a monster cell. Its speed is the stuff of nightmares.',
      hp: 29.1, atk: 4.37, def: 8, interval: 0.8, element: 'physical', xp: 1250, essence: 1800, affinity: { fire: 1.4 }, traits: { evasion: 0.25 }, drops: [SP], analysisRate: 9,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 75 }], grants: [{ ability: 'monsterCellBody', req: 10 }], items: { monsterCell: [1, 2] } }, hidden: 'Fast and evasive.' },
    monsterCadre: { id: 'monsterCadre', name: 'Monster Association Cadre', kind: 'sapient', icon: '👹', desc: 'Dragon level. An executive of the Monster Association. He used to be a martial artist from Bang\'s dojo.',
      hp: 29.1, atk: 2.91, def: 11, interval: 1.2, element: 'physical', xp: 1300, essence: 1900, affinity: {}, traits: { counter: { chance: 0.2, mult: 1.5 }, charge: { name: 'Rock Smash', every: 4, windup: 2.2, mult: 3.2 } }, analysisRate: 8,
      absorb: NEVER('A former martial artist. Great Sage studies the style instead.'), copy: { ability: 'waterStream', analysis: 100 }, drops: [SP, { item: 'heroBadge', chance: 0.4 }], hidden: 'Counters basic attacks; interrupt the smash.' },
    gouketsu: { id: 'gouketsu', name: 'Gouketsu', kind: 'sapient', icon: '🥋', desc: 'Dragon level. A martial arts champion who ate a monster cell to become the strongest. He became a monster.',
      hp: 29.1, atk: 2.91, def: 12, interval: 1.3, element: 'physical', xp: 1350, essence: 2000, affinity: {}, traits: { charge: { name: 'Monster Fist', every: 4, windup: 2.4, mult: 3.6 } }, drops: [SP], analysisRate: 8,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { monsterCell: [1, 2], heroBadge: [0, 1] } }, hidden: 'Interrupt the monster fist.' },
    orochi: { id: 'orochi', name: 'Orochi, the Monster King', kind: 'beast', icon: '🐉', boss: true, desc: 'Boss. Dragon level, and more. The king of the Monster Association: dragon heads, fire breath and stone skin.',
      hp: 29.1, atk: 2.91, def: 15, interval: 1.4, element: 'fire', xp: 60000, essence: 260000, affinity: { water: 1.2 }, traits: { regen: 0.006, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Dragon Heads', every: 4, windup: 2.6, mult: 5 } }, analysisRate: 5,
      absorb: NEVER('Orochi is a monster you defeat, not one you swallow.'), drops: [{ item: 'monsterCell', chance: 1, n: 4 }], hidden: 'Regenerates; enrages below 30%. Interrupt the heads.' },
    // Z-City Ghost Town (secret zone)
    sonic: { id: 'sonic', name: 'Speed-o\'-Sound Sonic', kind: 'sapient', icon: '🥷', desc: 'A ninja who wants to fight a bald man in a cape. He will settle for you.',
      hp: 29.1, atk: 3.4, def: 9, interval: 0.8, element: 'physical', xp: 1300, essence: 1900, affinity: {}, traits: { evasion: 0.3, firstStrike: true, flee: { after: 20 } }, analysisRate: 8,
      absorb: NEVER('A ninja. Great Sage studies his speed.'), copy: { ability: 'speedOfSound', analysis: 100 }, drops: [SP, { item: 'heroBadge', chance: 0.3 }], hidden: 'Very evasive; leaves after 20 seconds.' },
    king: { id: 'king', name: 'King', kind: 'sapient', icon: '😐', desc: 'S-Class rank 7, "the strongest man on Earth". The thumping you hear is his heart. He would really like to go home.',
      hp: 58.2, atk: 3.88, def: 6, interval: 2.0, element: 'physical', xp: 1200, essence: 2200, affinity: {}, traits: { fearAura: { every: 4, dur: 1.5 } }, analysisRate: 8,
      absorb: NEVER('A hero — technically.'), copy: { ability: 'kingEngine', analysis: 100 }, drops: [SP, { item: 'heroBadge', chance: 0.6 }], hidden: 'The King Engine terrifies you. He does not actually fight.' },
    // Raids
    darkMatterThief: { id: 'darkMatterThief', name: 'Dark Matter Thief', kind: 'sapient', icon: '👾', raid: true, desc: 'One of Boros\'s raiders from across the universe.', hp: 29.1, atk: 2.91, def: 10, interval: 1.2, element: 'arcane', xp: 2000, essence: 3200, affinity: {}, traits: { regen: 0.006 }, analysisRate: 9, absorb: null, hidden: 'Regenerates.' },
    boros: { id: 'boros', name: 'Boros, Dominator of the Universe', kind: 'sapient', icon: '👁', raid: true, boss: true, desc: 'He crossed the universe because a prophecy promised him an equal. He is about to be very disappointed — or very happy.',
      hp: 33.9, atk: 3.4, def: 15, interval: 1.1, element: 'arcane', xp: 90000, essence: 500000, affinity: {}, traits: { regen: 0.006, enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Collapsing Star Roaring Cannon', every: 5, windup: 3.0, mult: 7 } }, analysisRate: 4, absorb: null,
      hidden: 'Meteoric Burst below 40%. Interrupt the Roaring Cannon (×7).' },
    psykorochi: { id: 'psykorochi', name: 'Psykorochi', kind: 'beast', icon: '🧠', raid: true, boss: true, desc: 'Psykos fused with Orochi: psychic power inside a dragon.', hp: 126.1, atk: 2.91, def: 13, interval: 1.4, element: 'arcane', xp: 60000, essence: 320000, affinity: {}, traits: { barrier: { minMult: 3 }, charge: { name: 'Psychic Crush', every: 4, windup: 2.4, mult: 4.5 } }, analysisRate: 5, absorb: null, hidden: 'Barrier: break it with a ×3 hit.' },
    cosmicGarou: { id: 'cosmicGarou', name: 'Garou (Cosmic Fear Mode)', kind: 'sapient', icon: '🌌', raid: true, boss: true, desc: 'The Hero Hunter, a monster by choice, who copied a bald man\'s moves — including the one where time goes backwards.',
      hp: 53.4, atk: 2.91, def: 15, interval: 1.0, element: 'arcane', xp: 110000, essence: 600000, affinity: {}, traits: { counter: { chance: 0.3, mult: 2 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Gamma Ray Burst', every: 4, windup: 2.6, mult: 7, erase: true } }, analysisRate: 3, absorb: null,
      hidden: 'Counters basic attacks; interrupt the Gamma Ray Burst or lose your buffs.' }
  });

  MD.data.realms.onepunch = {
    id: 'onepunch', name: 'One Punch Man', order: 9, implemented: true, towerFrom: 120,
    tagline: 'I\'m just a guy who\'s a hero for fun.',
    desc: 'A world of Disaster Levels and hero rankings, where monsters attack a city every week — and somewhere in Z-City lives a bald man who ends every fight in one punch.',
    unlock: [{ type: 'raid', raid: 'cellGames' }],
    modifiers: [{ id: 'heroAssoc', name: 'Hero Association', desc: 'Wins here earn hero points (bosses 25, raids 60). Class B at 300, A at 1,200, S at 4,000: +4% damage and HP everywhere per class above C. Reincarnation resets the points (best class remembered).' }],
    zones: [
      { id: 'cityZOutskirts', name: 'City Z Outskirts', desc: 'The monster-infested edge of City Z. Rent is very cheap.', mult: 900,
        pool: [{ enemy: 'mosquitoSwarm', w: 3 }, { enemy: 'subterranean', w: 3 }], killsToClear: 110, boss: null },
      { id: 'cityJ', name: 'City J in the Rain', desc: 'The Deep Sea King\'s clan came up with the storm. The shelter is full.', mult: 960,
        pool: [{ enemy: 'seafolkWarrior', w: 3 }, { enemy: 'vaccineMan', w: 2 }], killsToClear: 120, boss: null },
      { id: 'heroHQ', name: 'Hero Association HQ', desc: 'The headquarters is under attack. The S-Class are busy.', mult: 1020,
        pool: [{ enemy: 'awakenedCockroach', w: 3 }, { enemy: 'monsterCadre', w: 2 }], killsToClear: 130, boss: null },
      { id: 'monsterLairZone', name: 'Monster Association Lair', desc: 'An underground city beneath Z-City. At the bottom sits the Monster King.', mult: 1100,
        pool: [{ enemy: 'gouketsu', w: 2 }, { enemy: 'awakenedCockroach', w: 2 }, { enemy: 'monsterCadre', w: 2 }], killsToClear: 140, boss: 'orochi' },
      { id: 'ghostTown', name: 'Z-City Ghost Town', desc: 'An abandoned district. One apartment still has its lights on.', mult: 1050,
        secret: [{ type: 'analysis', enemy: 'subterranean', value: 100 }], secretHint: 'The Subterraneans all ran from the same neighbourhood. (Fully analyse a Subterranean.)',
        pool: [{ enemy: 'sonic', w: 3 }, { enemy: 'king', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('onepunch');
  MD.data.epSources.boss.orochi = 22;

  Object.assign(MD.data.raids, {
    borosShip: { id: 'borosShip', realm: 'onepunch', name: 'The Dark Matter Thieves', icon: '🛸',
      desc: 'A mothership lands on A-City. Its captain crossed the universe for a fight worth having.',
      unlock: [{ type: 'boss', enemy: 'orochi' }], key: 'borosSignal', mult: 1150,
      phases: [
        { name: 'The Crew', enemy: 'darkMatterThief', waves: 4, briefing: 'Four regenerating raiders. Keep up the pressure.' },
        { name: 'Boros', enemy: 'boros', waves: 1, briefing: 'Meteoric Burst below 40%. Interrupt the Collapsing Star Roaring Cannon (×7).' }
      ],
      exclusive: { abilities: ['collapsingStar'], equipment: ['borosArmor'] },
      repeat: { items: { darkMatter: [2, 4], monsterCell: [2, 3] }, fragments: 48 } },
    cosmicGarou: { id: 'cosmicGarou', realm: 'onepunch', name: 'The Hero Hunter', icon: '🌌',
      desc: 'The Monster Association\'s last trick, and then the man who wanted to be the ultimate monster — after he watched a bald man fight.',
      unlock: [{ type: 'raid', raid: 'borosShip' }], key: 'garouBounty', mult: 1260,
      phases: [
        { name: 'Psykorochi', enemy: 'psykorochi', waves: 1, briefing: 'A psychic barrier: break it with a ×3 hit.' },
        { name: 'Garou, Cosmic Fear Mode', enemy: 'cosmicGarou', waves: 1, briefing: 'Counters basic attacks (use skills). Interrupt the Gamma Ray Burst; enrages below 30%.' }
      ],
      exclusive: { abilities: ['heroHunter'], equipment: ['heroLicenseS'] },
      repeat: { items: { monsterCell: [3, 5], heroBadge: [2, 3] }, fragments: 52 } }
  });

  MD.data.dungeons.monsterLair = { id: 'monsterLair', realm: 'onepunch', name: 'Monster Association Lair', icon: '👹',
    desc: 'The underground city of the Monster Association: floor after floor of Disaster-level monsters and heroes who got lost.',
    unlock: [{ type: 'boss', enemy: 'orochi' }], baseMult: 950, growth: 1.05, relic: 'genosCore',
    secret: { floor: 40, ability: 'machineGunBlow', hint: 'Somebody\'s spare arm is lying in a crater. It still twitches.' },
    deep: { floor: 100, ability: 'onePunch', hint: 'At the very bottom, a bald man in a cape looks around for someone strong. He seems bored.' } };

  Object.assign(MD.data.equipment, {
    silverFangGi: { id: 'silverFangGi', name: 'Silver Fang\'s Gi', slot: 'armor', rarity: 'legend', realm: 'onepunch', source: 'craft',
      desc: 'The dojo uniform of the Water Stream Rock Smashing Fist. Bang would want it back.', mods: { hpPct: 0.25, playerEvasion: 0.05, defPct: 0.15 } },
    heroLicenseCard: { id: 'heroLicenseCard', name: 'Hero License', slot: 'accessory', rarity: 'unique', realm: 'onepunch', source: 'craft',
      desc: 'Officially registered. Sponsors pay more for registered heroes.', mods: { essencePct: 0.2, xpPct: 0.1, luck: 5 } },
    borosArmor: { id: 'borosArmor', name: 'Boros\'s Seal Armor', slot: 'armor', rarity: 'god', realm: 'onepunch', source: 'raid', raidOnly: 'borosShip',
      desc: 'Raid-exclusive. Armour that held back a dominator\'s power. It holds back blows, too.', mods: { hpPct: 0.45, defPct: 0.3, regenPct: 0.004 } },
    heroLicenseS: { id: 'heroLicenseS', name: 'S-Class Hero License', slot: 'artifact', rarity: 'god', realm: 'onepunch', source: 'raid', raidOnly: 'cosmicGarou',
      desc: 'Raid-exclusive. There are only a handful. Now there is one more.', mods: { atkPct: 0.25, dmgPct: 0.15, bossDmgPct: 0.15 } },
    genosCore: { id: 'genosCore', name: 'Genos\'s Spare Core', slot: 'artifact', rarity: 'legend', realm: 'onepunch', source: 'dungeon', dungeonOnly: 'monsterLair',
      desc: 'Dungeon relic (Monster Association Lair). Dr. Kuseno builds them in batches. This one is still warm.', mods: { atkPct: 0.2, speedPct: 0.08, resist: { fire: 0.2 } } }
  });
  Object.assign(MD.data.recipes, {
    borosSignal: { out: { item: 'borosSignal' }, cost: { monsterCell: 16, heroBadge: 6, essence: 2e10 }, discover: [{ type: 'boss', enemy: 'orochi' }] },
    garouBounty: { out: { item: 'garouBounty' }, cost: { heroBadge: 12, darkMatter: 6, essence: 4e10 }, discover: [{ type: 'raid', raid: 'borosShip' }] },
    silverFangGi: { out: { equip: 'silverFangGi' }, cost: { heroBadge: 8, seafolkScale: 8, essence: 3e10 }, discover: [{ type: 'analysis', enemy: 'monsterCadre', value: 100 }] },
    heroLicenseCard: { out: { equip: 'heroLicenseCard' }, cost: { heroBadge: 10, monsterCell: 4, essence: 2e10 }, discover: [{ type: 'realm', realm: 'onepunch' }] }
  });
  Object.assign(MD.data.upgrades, {
    monsterCellInfusion: { id: 'monsterCellInfusion', name: 'Monster Cell Infusion', group: 'material', realm: 'onepunch', desc: 'Not eating them — Predator digests them properly.',
      cost: { item: 'monsterCell', base: 3, growth: 1.4 }, perLevel: { atkPct: 0.03, hpPct: 0.02 }, maxLevel: 15 },
    heroTraining: { id: 'heroTraining', name: 'The Workout', group: 'material', realm: 'onepunch', desc: '100 push-ups, 100 sit-ups, 100 squats, 10 km running. Every single day. Hero badges keep you honest.',
      cost: { item: 'heroBadge', base: 3, growth: 1.45 }, perLevel: { speedPct: 0.01, hpPct: 0.02, critMult: 0.03 }, maxLevel: 15 }
  });
  Object.assign(MD.data.research, {
    disasterLevels: { id: 'disasterLevels', name: 'Disaster Level Analysis', group: 'realm', realm: 'onepunch', sage: 14, cost: 600000, time: 3600, req: ['kiControl'], needs: [{ type: 'realm', realm: 'onepunch' }], mods: { bossDmgPct: 0.08, analysedBonus: 0.05 },
      desc: 'One Punch Man. Wolf, Tiger, Demon, Dragon, God: Great Sage grades every threat. +8% damage against bosses and +5% against fully analysed enemies.' },
    limiterTheory: { id: 'limiterTheory', name: 'Limiter Theory', group: 'repeat', realm: 'onepunch', sage: 14, cost: 700000, time: 2400, req: ['disasterLevels'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { dmgPct: 0.02, hpPct: 0.02 },
      desc: 'Repeatable (One Punch Man). Everyone has a limit. Some people train until it breaks: +2% damage and +2% HP per level.' }
  });
  MD.data.techNodes.cyborgRetrofit = { name: 'Cyborg Retrofit', icon: '🦾', tier: 3, realms: ['onepunch', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 150,
    cost: { research: 900000, essence: 5e10, monsterCell: 10, magisteelAlloy: 8 }, out: { mods: { speedPct: 0.05, defPct: 0.05 } },
    desc: 'Dr. Kuseno\'s designs, built in magisteel. Faster and tougher, permanently.' };
  MD.data.caravanRoutes.onepunch = { name: 'Z-City', icon: '👊', min: 120, risk: 0.24, danger: 'a Demon-level monster' };
  for (const it of ['monsterCell', 'seafolkScale', 'heroBadge', 'darkMatter']) MD.data.tradeGoods[it] = { realm: 'onepunch', base: 8e10 };
  Object.assign(MD.data.ingredients, { seafolkScale: 'savory', monsterCell: 'cursed', heroBadge: 'lucky' });
})(window.MD);

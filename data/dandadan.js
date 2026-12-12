/* data/dandadan.js — the realm Dan Da Dan (pure data). Lore: Yukinobu Tatsu's manga.
   Momo Ayase believes in ghosts, Okarun believes in aliens — both are right. Turbo Granny cursed Okarun with her speed (and
   took his… golden balls), the Serpoians clone everything, Acrobatic Silky haunts a seaside town, the Evil Eye sleeps in a
   hot-spring village. Realm rule "Turbo Granny's Curse": +20% attack speed here, but −10% max HP. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  Object.assign(MD.data.items, {
    yokaiTalisman: { id: 'yokaiTalisman', name: 'Yokai Talisman', icon: '🧧', desc: 'Seiko Ayase\'s paper charms. They work. She also charges for them.' },
    serpoTech: { id: 'serpoTech', name: 'Serpoian Tech', icon: '👽', desc: 'Parts from the Serpoians\' gear. Everything in it is a clone of something else.' },
    acroHair: { id: 'acroHair', name: 'Silky Hair', icon: '🎀', desc: 'A strand of Acrobatic Silky\'s hair. It still moves on its own, very gracefully.' },
    goldenBall: { id: 'goldenBall', name: 'Golden Ball', icon: '🟡', desc: 'One of Okarun\'s. Turbo Granny took them. Do not ask further. Please return it.' },
    tunnelMap: { id: 'tunnelMap', name: 'Turbo Tunnel Map', icon: '🗺', desc: 'Raid key: the tunnel where Turbo Granny hunts. Consumed on entry.' },
    kaijuSignal: { id: 'kaijuSignal', name: 'Kaiju Alert', icon: '📡', desc: 'Raid key: something enormous is walking towards Kito village. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    silkyRibbon: base({ id: 'silkyRibbon', name: 'Acrobatic Silky\'s Hair', rarity: 'extra', category: 'control', element: 'arcane',
      description: 'The yokai\'s hair binds and drags. Great Sage copied the movement — and some of the sadness in it.',
      source: { type: 'copy', enemy: 'acroSilky' }, active: { kind: 'status', cost: 16, cooldown: 10, mult: 0, element: 'arcane', statuses: [{ id: 'slow', dur: 5 }, { id: 'weaken', dur: 5 }, { id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: { playerEvasion: 0.03 }, slottable: true, upgrade: { base: 1.2e11, growth: 1.6, maxLevel: 10 }, counters: ['Hard hitters'], restrictions: [] }),
    evilGlare: base({ id: 'evilGlare', name: 'Evil Eye\'s Glare', rarity: 'unique', category: 'passive', element: null,
      description: 'The Evil Eye\'s grudge, copied: whoever meets your gaze falters. It wants to play with you, too.',
      source: { type: 'copy', enemy: 'evilEyeShade' }, active: null, passive: { enemyAtkReduce: 0.08, critMult: 0.25, dmgPct: 0.06 }, slottable: false,
      upgrade: { base: 1.2e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    flatwoodsGas: base({ id: 'flatwoodsGas', name: 'Flatwoods Gas', rarity: 'extra', category: 'magical', element: 'poison',
      description: 'Predator absorbed the Flatwoods Monster\'s nausea gas. It works on aliens, ghosts and very rude people.',
      source: { type: 'absorb', enemy: 'flatwoods' }, active: { kind: 'damage', cost: 18, cooldown: 10, mult: 1, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.8 }], tags: ['dot'] },
      passive: null, slottable: true, upgrade: { base: 1.2e11, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'], restrictions: [] }),
    serpoClone: base({ id: 'serpoClone', name: 'Serpoian Cloning', rarity: 'extra', category: 'passive', element: null,
      description: 'The Serpoians clone everything. Predator learned how — your duplicates come out better.',
      source: { type: 'absorb', enemy: 'serpoian' }, active: null, passive: { duplicatePower: 0.08, duplicateLoot: 0.15 }, slottable: false,
      upgrade: { base: 1.2e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    turboPower: base({ id: 'turboPower', name: 'Turbo Granny\'s Curse', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. Okarun\'s power: Turbo Granny\'s speed, when you let her in. She is not a nice tenant.',
      source: { type: 'raid', raid: 'turboGranny' }, active: null, passive: { speedPct: 0.25, playerEvasion: 0.06, atkPct: 0.1, hpPct: -0.05 }, slottable: false,
      upgrade: { base: 5e11, growth: 1.6, maxLevel: 10 }, counters: ['Everything slower than you'], restrictions: ['Raid-exclusive', 'Curse: −5% max HP'] }),
    psychokinesis: base({ id: 'psychokinesis', name: 'Psychokinesis', rarity: 'unique', category: 'control', element: 'arcane',
      description: 'Raid-exclusive. Momo\'s aura hands: grab the enemy, lift it, slam it. They got a lot bigger after the kaiju.',
      source: { type: 'raid', raid: 'kitoKaiju' }, active: { kind: 'damage', cost: 30, cooldown: 12, mult: 7, hits: 2, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['interrupt'] },
      passive: { abilityDmgPct: 0.08 }, slottable: true, upgrade: { base: 6e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    mantisPunch: base({ id: 'mantisPunch', name: 'Mantis Shrimp Punch', rarity: 'unique', category: 'physical', element: 'physical', dungeonOnly: 'ballHunt',
      description: 'Dungeon secret (The Golden Ball Hunt, floor 40). A mantis-shrimp alien\'s punch: fast enough to boil water. It hits twice — the second time from the shockwave.',
      source: { type: 'dungeon', dungeon: 'ballHunt' }, active: { kind: 'damage', cost: 20, cooldown: 6, mult: 3.5, hits: 2, pierce: 0.5, element: 'physical', statuses: [], tags: [] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 4e11, growth: 1.7, maxLevel: 10 }, counters: ['Armour'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    tunnelGhost: { id: 'tunnelGhost', name: 'Tunnel Ghost', kind: 'beast', icon: '👻', desc: 'Something that lives in the abandoned tunnel. It runs faster than cars.',
      hp: 23.2, atk: 3.26, def: 8, interval: 0.9, element: 'arcane', xp: 5000, essence: 8000, affinity: { holy: 1.5 }, traits: { evasion: 0.2 }, analysisRate: 10,
      absorb: { mana: 90, conditions: [], grants: [], items: { yokaiTalisman: [0, 1] } }, hidden: 'Fast; weak to holy.' },
    serpoian: { id: 'serpoian', name: 'Serpoian', kind: 'sapient', icon: '👽', desc: 'Aliens in suits. They want to study you — and clone the results.',
      hp: 23.2, atk: 3.26, def: 9, interval: 1.3, element: 'lightning', xp: 5100, essence: 8200, affinity: {}, traits: { charge: { name: 'Cloning Beam', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 9,
      absorb: { mana: 100, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'serpoClone', req: 10 }], items: { serpoTech: [1, 1] } }, hidden: 'Interrupt the beam.' },
    acroSilky: { id: 'acroSilky', name: 'Acrobatic Silky', kind: 'sapient', icon: '🎀', desc: 'A yokai of the seaside town: long hair, red dress, inhuman grace. She is looking for her daughter.',
      hp: 18.6, atk: 2.33, def: 10, interval: 1.2, element: 'arcane', xp: 5300, essence: 8400, affinity: { holy: 1.3 }, traits: { evasion: 0.15, charge: { name: 'Hair Bind', every: 3, windup: 2.0, mult: 3.2 } }, analysisRate: 8,
      absorb: NEVER('A grieving yokai. Great Sage copies the hair, gently.'), copy: { ability: 'silkyRibbon', analysis: 100 }, drops: [{ item: 'acroHair', chance: 0.5 }], hidden: 'Evasive. Interrupt the bind.' },
    flatwoods: { id: 'flatwoods', name: 'Flatwoods Monster', kind: 'beast', icon: '🛸', desc: 'Spade-headed, tall, and gassy. It came out of a UFO and nobody has invited it back in.',
      hp: 23.2, atk: 2.79, def: 10, interval: 1.4, element: 'poison', xp: 5200, essence: 8300, affinity: { lightning: 1.3 }, traits: { aura: { element: 'poison', dps: 0.05 } }, analysisRate: 9,
      absorb: { mana: 100, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'flatwoodsGas', req: 8 }], items: { serpoTech: [1, 1] } }, hidden: 'Poison aura.' },
    evilEyeShade: { id: 'evilEyeShade', name: 'Evil Eye (Shade)', kind: 'sapient', icon: '👁', desc: 'A shadow of the Evil Eye: a boy\'s grudge that became a yokai. It wants a friend to play with. Forever.',
      hp: 18.6, atk: 2.79, def: 10, interval: 1.2, element: 'arcane', xp: 5500, essence: 8600, affinity: { holy: 1.3 }, traits: { fearAura: { every: 5, dur: 1.3 } }, analysisRate: 8,
      absorb: NEVER('A cursed child\'s grudge.'), copy: { ability: 'evilGlare', analysis: 100 }, drops: [{ item: 'yokaiTalisman', chance: 0.4 }], hidden: 'Fear aura.' },
    kashimotoCultist: { id: 'kashimotoCultist', name: 'Kito Villager', kind: 'sapient', icon: '🏮', desc: 'A villager of the hot-spring town who keeps the old rituals — the ones that created the Evil Eye.',
      hp: 23.2, atk: 3.26, def: 9, interval: 1.3, element: 'physical', xp: 5400, essence: 8500, affinity: {}, traits: { curse: { chance: 0.2, limit: 5 } }, analysisRate: 9,
      absorb: NEVER('A person.'), drops: [{ item: 'yokaiTalisman', chance: 0.5 }, { item: 'goldenBall', chance: 0.01 }], hidden: 'Curse marks.' },
    mantisShrimp: { id: 'mantisShrimp', name: 'Mantis Shrimp Alien', kind: 'sapient', icon: '🦐', desc: 'An alien with a mantis shrimp\'s punch: it boils the water around its fist.',
      hp: 18.6, atk: 1.86, def: 10, interval: 1.0, element: 'physical', xp: 5600, essence: 8800, affinity: { lightning: 1.3 }, traits: { firstStrike: true, charge: { name: 'Cavitation Punch', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 8,
      absorb: { mana: 100, conditions: [], grants: [], items: { serpoTech: [1, 2], goldenBall: [0, 1] } }, hidden: 'Short wind-up.' },
    evilEyeJiji: { id: 'evilEyeJiji', name: 'Jiji (Evil Eye)', kind: 'sapient', icon: '😈', boss: true, desc: 'Boss. Momo\'s childhood friend, possessed by the Evil Eye. It just wants to play. Its idea of play is murder.',
      hp: 18.6, atk: 1.86, def: 14, interval: 1.1, element: 'arcane', xp: 180000, essence: 1100000, affinity: { holy: 1.3 }, traits: { possession: { times: 1, hpPct: 0.4 }, fearAura: { every: 5, dur: 1.3 }, charge: { name: 'Death Glare', every: 4, windup: 2.4, mult: 5.5 } }, analysisRate: 5,
      absorb: NEVER('Jiji is still in there. Get him out — do not eat him.'), drops: [{ item: 'goldenBall', chance: 1, n: 1 }], hidden: 'Comes back once unless fully analysed. Interrupt the glare; fear aura.' },
    // Serpo Mothership (secret zone)
    serpoCloneArmy: { id: 'serpoCloneArmy', name: 'Serpoian Clone', kind: 'sapient', icon: '🧑‍🔬', desc: 'One of a thousand identical Serpoians. You beat one. Here comes the next.',
      hp: 23.2, atk: 2.33, def: 9, interval: 1.1, element: 'lightning', xp: 5600, essence: 8800, affinity: {}, traits: { regen: 0.006 }, analysisRate: 9,
      absorb: { mana: 100, conditions: [], grants: [], items: { serpoTech: [1, 2] } }, hidden: 'They regenerate.' },
    // Raids
    tunnelRaid: { id: 'tunnelRaid', name: 'Tunnel Spirit', kind: 'beast', icon: '👻', raid: true, desc: 'The tunnel\'s ghosts, racing ahead of their granny.', hp: 18.6, atk: 2.33, def: 10, interval: 0.9, element: 'arcane', xp: 8000, essence: 13000, affinity: { holy: 1.3 }, traits: { evasion: 0.2 }, analysisRate: 9, absorb: null, hidden: 'Fast.' },
    turboGrannyBoss: { id: 'turboGrannyBoss', name: 'Turbo Granny', kind: 'sapient', icon: '👵', raid: true, boss: true, desc: 'A yokai who runs at 100 km/h and has Okarun\'s golden balls. "If you want them back, catch me!"',
      hp: 51.2, atk: 1.86, def: 14, interval: 0.7, element: 'arcane', xp: 260000, essence: 1600000, affinity: { holy: 1.3 }, traits: { evasion: 0.35, deadline: { sec: 90, text: 'Turbo Granny laughs and disappears into the tunnel.' }, charge: { name: 'Turbo Dash', every: 4, windup: 1.8, mult: 5 } }, analysisRate: 4, absorb: null,
      hidden: '90 seconds before she gets away. Very evasive: accuracy. Interrupt the dash.' },
    serpoRaid: { id: 'serpoRaid', name: 'Serpoian Shock Trooper', kind: 'sapient', icon: '👽', raid: true, desc: 'The Serpoians want the kaiju too.', hp: 18.6, atk: 2.33, def: 11, interval: 1.1, element: 'lightning', xp: 8000, essence: 13000, affinity: {}, traits: {}, analysisRate: 9, absorb: null, hidden: 'Plain and tough.' },
    spaceKaiju: { id: 'spaceKaiju', name: 'The Space Kaiju', kind: 'beast', icon: '🦖', raid: true, boss: true, desc: 'A kaiju from space, as tall as the mountains around Kito. Great Kinta (a giant robot) is on the way. Probably.',
      hp: 69.8, atk: 1.86, def: 16, interval: 1.6, element: 'fire', xp: 400000, essence: 2400000, affinity: { lightning: 1.2 }, traits: { aura: { element: 'fire', dps: 0.06 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Atomic Breath', every: 4, windup: 2.8, mult: 7 } }, analysisRate: 3, absorb: null,
      hidden: 'Fire aura; interrupt the breath; enrages below 30%.' }
  });

  MD.data.realms.dandadan = {
    id: 'dandadan', name: 'Dan Da Dan', order: 12, implemented: true, towerFrom: 140,
    tagline: 'Ghosts AND aliens. Both real. Both rude.',
    desc: 'A girl who believes in ghosts, a boy who believes in aliens, and a town where both turn out to be true — loudly, and all at once.',
    unlock: [{ type: 'raid', raid: 'controlDevil' }],
    modifiers: [{ id: 'turboCurse', name: 'Turbo Granny\'s Curse', desc: 'The granny\'s curse is in the air: +20% attack speed here, but −10% max HP. And keep an eye out for golden balls.' }],
    zones: [
      { id: 'turboTunnel', name: 'The Abandoned Tunnel', desc: 'The tunnel where Turbo Granny hunts. Something is running faster than your car.', mult: 1600,
        pool: [{ enemy: 'tunnelGhost', w: 3 }, { enemy: 'serpoian', w: 2 }], killsToClear: 130, boss: null },
      { id: 'seasideTown', name: 'The Seaside Town', desc: 'A quiet coastal town. A woman in a red dress waits on the stairs of an apartment block.', mult: 1680,
        pool: [{ enemy: 'acroSilky', w: 2 }, { enemy: 'flatwoods', w: 3 }], killsToClear: 140, boss: null },
      { id: 'kitoVillage', name: 'Kito Hot Springs', desc: 'A hot-spring village with an old ritual nobody wants to talk about. Look at the house on the hill.', mult: 1760,
        pool: [{ enemy: 'kashimotoCultist', w: 3 }, { enemy: 'evilEyeShade', w: 2 }], killsToClear: 150, boss: null },
      { id: 'evilEyeHouse', name: 'The House of the Evil Eye', desc: 'Jiji\'s family home. The Evil Eye has woken up — inside Jiji.', mult: 1850,
        pool: [{ enemy: 'mantisShrimp', w: 3 }, { enemy: 'evilEyeShade', w: 2 }], killsToClear: 160, boss: 'evilEyeJiji' },
      { id: 'serpoShip', name: 'The Serpo Mothership', desc: 'An alien ship full of identical aliens, all very interested in your body.', mult: 1800,
        secret: [{ type: 'analysis', enemy: 'serpoian', value: 100 }], secretHint: 'The Serpoians came from somewhere. Their ship cannot be far. (Fully analyse a Serpoian.)',
        pool: [{ enemy: 'serpoCloneArmy', w: 3 }, { enemy: 'mantisShrimp', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('dandadan');
  MD.data.epSources.boss.evilEyeJiji = 28;

  Object.assign(MD.data.raids, {
    turboGranny: { id: 'turboGranny', realm: 'dandadan', name: 'Turbo Granny', icon: '👵',
      desc: 'Down the tunnel at 100 km/h. Catch her and she gives back what she took. Probably.',
      unlock: [{ type: 'boss', enemy: 'evilEyeJiji' }], key: 'tunnelMap', mult: 1950,
      phases: [
        { name: 'The Tunnel', enemy: 'tunnelRaid', waves: 4, briefing: 'Fast tunnel spirits.' },
        { name: 'Turbo Granny', enemy: 'turboGrannyBoss', waves: 1, briefing: '90 seconds before she escapes. Very evasive (accuracy!). Interrupt the Turbo Dash.' }
      ],
      exclusive: { abilities: ['turboPower'], equipment: ['manekiNeko'] },
      repeat: { items: { yokaiTalisman: [3, 5], goldenBall: [0, 1] }, fragments: 70 } },
    kitoKaiju: { id: 'kitoKaiju', realm: 'dandadan', name: 'The Space Kaiju', icon: '🦖',
      desc: 'Something enormous walks towards Kito village. The Serpoians want it; so does everyone else.',
      unlock: [{ type: 'raid', raid: 'turboGranny' }], key: 'kaijuSignal', mult: 2100,
      phases: [
        { name: 'The Serpoians', enemy: 'serpoRaid', waves: 3, briefing: 'Shock troopers in the way.' },
        { name: 'The Kaiju', enemy: 'spaceKaiju', waves: 1, briefing: 'Fire aura. Interrupt the Atomic Breath (×7). Enrages below 30%.' }
      ],
      exclusive: { abilities: ['psychokinesis'], equipment: ['kintaCockpit'] },
      repeat: { items: { serpoTech: [3, 5], goldenBall: [0, 1] }, fragments: 76 } }
  });

  MD.data.dungeons.ballHunt = { id: 'ballHunt', realm: 'dandadan', name: 'The Golden Ball Hunt', icon: '🟡',
    desc: 'Okarun\'s golden balls are scattered across the occult underworld. Every floor brings you closer. Nobody asks what they are.',
    unlock: [{ type: 'boss', enemy: 'evilEyeJiji' }], baseMult: 1700, growth: 1.05, relic: 'seikoCharm',
    secret: { floor: 40, ability: 'mantisPunch', hint: 'A shrimp-shaped alien is guarding one of them. It punches very hard.' },
    deep: { floor: 100, equip: 'goldenPair', hint: 'At the bottom: both of them. Together at last.' } };

  Object.assign(MD.data.equipment, {
    occultJacket: { id: 'occultJacket', name: 'Occult Club Jacket', slot: 'armor', rarity: 'legend', realm: 'dandadan', source: 'craft',
      desc: 'Talismans sewn into the lining and an alien alloy zip. For people who believe in everything.', mods: { hpPct: 0.3, statusTakenPct: 0.2, resist: { arcane: 0.2 } } },
    silkyComb: { id: 'silkyComb', name: 'Acrobatic Comb', slot: 'accessory', rarity: 'legend', realm: 'dandadan', source: 'craft',
      desc: 'A comb made with Silky\'s hair. It makes you graceful. It also makes you sad when you look at it too long.', mods: { playerEvasion: 0.06, speedPct: 0.08, critMult: 0.15 } },
    manekiNeko: { id: 'manekiNeko', name: 'Turbo Granny\'s Maneki-Neko', slot: 'artifact', rarity: 'god', realm: 'dandadan', source: 'raid', raidOnly: 'turboGranny',
      desc: 'Raid-exclusive. The lucky cat Turbo Granny lives in now. It waves. It brings luck. It talks back.', mods: { luck: 25, essencePct: 0.25, speedPct: 0.08 } },
    kintaCockpit: { id: 'kintaCockpit', name: 'Great Kinta\'s Cockpit', slot: 'armor', rarity: 'god', realm: 'dandadan', source: 'raid', raidOnly: 'kitoKaiju',
      desc: 'Raid-exclusive. Kinta built a giant robot to fight the kaiju. Mostly he wanted to pilot it. The cockpit fits you.', mods: { hpPct: 0.45, defPct: 0.3, atkPct: 0.1 } },
    seikoCharm: { id: 'seikoCharm', name: 'Seiko\'s Charm', slot: 'accessory', rarity: 'legend', realm: 'dandadan', source: 'dungeon', dungeonOnly: 'ballHunt',
      desc: 'Dungeon relic (The Golden Ball Hunt). Momo\'s grandmother sells these. This one is free. She will invoice you.', mods: { statusTakenPct: 0.2, fearResist: 0.2, hpPct: 0.15 } },
    goldenPair: { id: 'goldenPair', name: 'Okarun\'s Golden Balls', slot: 'artifact', rarity: 'god', realm: 'dandadan', source: 'dungeon', dungeonOnly: 'ballHunt',
      desc: 'Dungeon secret (The Golden Ball Hunt, floor 100). Both of them. They glow. They hum. Okarun would like them back, but they are incredibly powerful and you are not giving them up.', mods: { atkPct: 0.35, hpPct: 0.35, luck: 30, speedPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    tunnelMap: { out: { item: 'tunnelMap' }, cost: { yokaiTalisman: 18, acroHair: 6, essence: 3e11 }, discover: [{ type: 'boss', enemy: 'evilEyeJiji' }] },
    kaijuSignal: { out: { item: 'kaijuSignal' }, cost: { serpoTech: 20, goldenBall: 2, essence: 6e11 }, discover: [{ type: 'raid', raid: 'turboGranny' }] },
    occultJacket: { out: { equip: 'occultJacket' }, cost: { yokaiTalisman: 12, serpoTech: 6, essence: 2e12 }, discover: [{ type: 'realm', realm: 'dandadan' }] },
    silkyComb: { out: { equip: 'silkyComb' }, cost: { acroHair: 10, yokaiTalisman: 4, essence: 2.5e12 }, discover: [{ type: 'analysis', enemy: 'acroSilky', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    talismanWard: { id: 'talismanWard', name: 'Talisman Ward', group: 'material', realm: 'dandadan', desc: 'Seiko\'s charms, sewn into your membrane. Ghosts slide off.',
      cost: { item: 'yokaiTalisman', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.02, statusTakenPct: 0.015, fearResist: 0.01 }, maxLevel: 60 },
    serpoUpgrade: { id: 'serpoUpgrade', name: 'Serpoian Augment', group: 'material', realm: 'dandadan', desc: 'Alien parts, cloned into you. Faster thinking, faster casting.',
      cost: { item: 'serpoTech', base: 3, growth: 1.135 }, perLevel: { abilityDmgPct: 0.03, cooldownPct: 0.004 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    occultPhysics: { id: 'occultPhysics', name: 'Occult Physics', group: 'realm', realm: 'dandadan', sage: 17, cost: 1e7, time: 3600, req: ['devilHunting'], needs: [{ type: 'realm', realm: 'dandadan' }], mods: { analysisPct: 0.1, abilityDmgPct: 0.05 },
      desc: 'Dan Da Dan. Ghosts and aliens in one equation: +10% analysis and +5% ability damage everywhere.' },
    auraTraining: { id: 'auraTraining', name: 'Aura Training', group: 'repeat', realm: 'dandadan', sage: 17, cost: 1.2e7, time: 2400, req: ['occultPhysics'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { abilityDmgPct: 0.02, speedPct: 0.005 },
      desc: 'Repeatable (Dan Da Dan). Momo\'s aura hands get bigger with practice: +2% ability damage and +0.5% attack speed per level.' }
  });
  MD.data.techNodes.serpoReverse = { name: 'Serpoian Reverse Engineering', icon: '👽', tier: 3, realms: ['dandadan', 'herox', 'konosuba'], req: ['manaBattery'], min: 150,
    cost: { research: 1.2e7, essence: 4e12, serpoTech: 20, manaBattery: 6 }, out: { mods: { cooldownPct: 0.03, abilityDmgPct: 0.04 } },
    desc: 'Cloning tech, taken apart by dwarves and a Glimmer Lab scientist. Faster cooldowns and stronger skills, permanently.' };
  MD.data.caravanRoutes.dandadan = { name: 'Kito', icon: '👻', min: 150, risk: 0.24, danger: 'a ghost who runs at 100 km/h' };
  for (const it of ['yokaiTalisman', 'serpoTech', 'acroHair']) MD.data.tradeGoods[it] = { realm: 'dandadan', base: 3e12 };
  Object.assign(MD.data.ingredients, { acroHair: 'zesty', serpoTech: 'arcane', yokaiTalisman: 'lucky' });
})(window.MD);

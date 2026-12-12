/* data/abyss.js — the realm Made in Abyss (pure data). Lore: Akihito Tsukushi's manga.
   The Abyss is a vast pit on the island of Orth, layer after layer of strange life and priceless relics. Cave Raiders are ranked
   by their whistles (Red → Blue → Moon → Black → White). Going down is easy. Coming back up is not: the force field of the Abyss
   punishes every ascent — the Curse of the Abyss, the "strain of ascending" — and it grows worse with every layer: dizziness,
   nausea, hallucinations, bleeding, the loss of the senses, and below the sixth layer, the loss of your humanity.
   Realm rule "Curse of the Abyss": each zone is a layer (`depth`). The deeper you fight, the richer the Abyss (+8% Essence and
   materials per layer). Moving to a shallower layer, or leaving the realm, brings the strain of the layer you left: −7% damage and
   max HP per layer for 25 s per layer (real time); from the 4th layer you bleed, from the 5th your senses go (telegraphs hidden).
   Stat `curseStrain` (0…1) shortens and softens it. Logic: scripts/abyss.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.abyssConfig = {
    lootPerLayer: 0.08, strainPerLayer: 0.07, strainSec: 25, bleedFrom: 4, bleedPct: 0.004, numbFrom: 5,
    layers: { 1: 'dizziness and light nausea', 2: 'heavy nausea, headache and numb limbs', 3: 'nausea, numbness and hallucinations',
      4: 'agonising pain and bleeding from every orifice', 5: 'the loss of all your senses', 6: 'the loss of your humanity' }
  };

  Object.assign(MD.data.items, {
    relicShard: { id: 'relicShard', name: 'Fourth-Grade Relic', icon: '🪨', desc: 'A strange object from the Abyss. The Guild grades it fourth: nobody knows what it does, but it sells.' },
    eternalFortune: { id: 'eternalFortune', name: 'Eternal Fortunes', icon: '🌸', desc: 'A flower that only blooms on the fourth layer. Delvers leave it on the graves of those who did not come back up.' },
    narehateIchor: { id: 'narehateIchor', name: 'Narehate Ichor', icon: '🫧', desc: 'What the sixth-layer curse leaves of a person. Nanachi says to handle it gently. It used to be someone.' },
    idofrontToken: { id: 'idofrontToken', name: 'Ido Front Elevator Token', icon: '🛗', desc: 'Raid key: the Guild\'s pass to Bondrewd\'s elevator on the fifth layer. White Whistles only — and their guests. Consumed on entry.' },
    ilbluValue: { id: 'ilbluValue', name: 'Value', icon: '🔶', desc: 'Raid key: Ilblu\'s currency. In the village of the Narehate, everything — even a life — has a Value. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    splitjawHide: base({ id: 'splitjawHide', name: 'Splitjaw Hide', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a Crimson Splitjaw, the serpent that hunts Red Whistles on the first layer. Its scales close over bites.',
      source: { type: 'absorb', enemy: 'crimsonSplitjaw' }, active: null, passive: { defPct: 0.12, hpPct: 0.08, curseStrain: 0.05 }, slottable: false,
      upgrade: { base: 8e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    weeperCall: base({ id: 'weeperCall', name: 'Corpse-Weeper\'s Call', rarity: 'extra', category: 'control', element: 'sonic',
      description: 'The Corpse-Weeper cries in the voice of someone it ate, and something comes to look. Predator learned the voice. It is unsettling.',
      source: { type: 'absorb', enemy: 'corpseWeeper' }, active: { kind: 'status', cost: 22, cooldown: 12, mult: 0.6, element: 'sonic', statuses: [{ id: 'stun', dur: 1.6 }, { id: 'weaken', dur: 6 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 8e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    thousandMenPinion: base({ id: 'thousandMenPinion', name: 'Thousand-Men Pinion', rarity: 'unique', category: 'passive', element: null,
      description: 'Ozen the Immovable\'s relic: the strength of a thousand men in one body. She broke Reg\'s arm with it during a "test". Copied.',
      source: { type: 'copy', enemy: 'ozen' }, active: null, passive: { atkPct: 0.18, basicMult: 0.2, defPct: 0.08 }, slottable: false,
      upgrade: { base: 1e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    piercerBarb: base({ id: 'piercerBarb', name: 'Piercer\'s Barb', rarity: 'extra', category: 'physical', element: 'poison',
      description: 'The Orbed Piercer\'s tail barb. It hunts by seeing a moment into the future; its poison nearly killed Riko. Absorbed, painfully.',
      source: { type: 'absorb', enemy: 'orbedPiercer' }, active: { kind: 'damage', cost: 24, cooldown: 9, mult: 3.4, pierce: 0.5, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.6 }], tags: ['dot'] },
      passive: null, slottable: true, upgrade: { base: 1e13, growth: 1.6, maxLevel: 10 }, counters: ['Regeneration'], restrictions: [] }),
    gangway: base({ id: 'gangway', name: 'Gangway', rarity: 'unique', category: 'magical', element: 'holy',
      description: 'Raid-exclusive. Bondrewd\'s relic "Ascend to the Morning Star": a band of light from the mask that cuts through every target and leaves the floor untouched.',
      source: { type: 'raid', raid: 'idofront' }, active: { kind: 'damage', cost: 30, cooldown: 12, mult: 1.9, hits: 4, pierce: 0.8, element: 'holy', statuses: [], tags: [] },
      passive: { abilityDmgPct: 0.06 }, slottable: true, upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Armour', 'Barriers'], restrictions: ['Raid-exclusive'] }),
    abyssBlessing: base({ id: 'abyssBlessing', name: 'Blessing of the Abyss', rarity: 'ultimate', category: 'passive', element: null,
      description: 'Raid-exclusive. Faputa, Princess of the Narehate, does not forgive Ilblu. She lets you go. The Abyss keeps a little of you — and gives something back.',
      source: { type: 'raid', raid: 'ilblu' }, active: null, passive: { curseStrain: 0.5, regenPct: 0.004, hpPct: 0.15, atkPct: 0.1 }, slottable: false,
      upgrade: { base: 2e13, growth: 1.7, maxLevel: 10 }, counters: ['The Curse of the Abyss'], restrictions: ['Raid-exclusive'] }),
    incinerator: base({ id: 'incinerator', name: 'Incinerator', rarity: 'ultimate', category: 'magical', element: 'fire', dungeonOnly: 'finalMaelstrom',
      description: 'Dungeon secret (The Final Maelstrom, floor 40). Reg\'s palm cannon: a beam that erases everything in a line. Afterwards he passes out for two hours. You get off lightly.',
      source: { type: 'dungeon', dungeon: 'finalMaelstrom' }, active: { kind: 'damage', cost: 70, cooldown: 120, mult: 24, pierce: 1, element: 'fire', statuses: [], selfStatuses: [{ id: 'exhausted', dur: 8 }], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 2e13, growth: 1.7, maxLevel: 10 }, counters: ['Bosses', 'Barriers'], restrictions: ['Dungeon secret', 'You pass out afterwards'] })
  });

  Object.assign(MD.data.enemies, {
    // 1st layer — the Edge of the Abyss
    crimsonSplitjaw: { id: 'crimsonSplitjaw', name: 'Crimson Splitjaw', kind: 'beast', icon: '🐍', desc: 'A huge red serpent of the first layer. It ate more Red Whistles than any other creature. It still tries.',
      hp: 10.4, atk: 1.04, def: 12, interval: 1.2, element: 'physical', xp: 100000, essence: 170000, affinity: { fire: 1.2 }, traits: { charge: { name: 'Split Jaw', every: 3, windup: 1.9, mult: 3.8 } }, analysisRate: 10,
      absorb: { mana: 260, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'splitjawHide', req: 12 }], items: { relicShard: [0, 1] } }, hidden: 'Interrupt the bite.' },
    hammerbeak: { id: 'hammerbeak', name: 'Hammerbeak', kind: 'beast', icon: '🐦', desc: 'A long-beaked bird that hammers prey out of crevices. A flock is worse.',
      hp: 13.1, atk: 1.31, def: 10, interval: 0.9, element: 'physical', xp: 100200, essence: 170400, affinity: { sonic: 1.2 }, traits: { evasion: 0.15 }, analysisRate: 10,
      absorb: { mana: 260, conditions: [], grants: [], items: { relicShard: [0, 1] } }, hidden: 'Hard to hit.' },
    // 2nd layer — the Forest of Temptation
    corpseWeeper: { id: 'corpseWeeper', name: 'Corpse-Weeper', kind: 'beast', icon: '🦉', desc: 'A bird that cries in human voices — the last words of people it ate — to lure the next delver.',
      hp: 9.9, atk: 0.99, def: 10, interval: 1.0, element: 'sonic', xp: 100400, essence: 170800, affinity: { fire: 1.2 }, traits: { unseen: true, charge: { name: 'A Familiar Voice', every: 3, windup: 1.8, mult: 4 } }, analysisRate: 9,
      absorb: { mana: 260, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'weeperCall', req: 12 }], items: { relicShard: [0, 1] } }, hidden: 'Its lure is hard to see coming until you know the voice (75% analysis).' },
    inbyo: { id: 'inbyo', name: 'Inbyo', kind: 'beast', icon: '🦍', desc: 'A hulking, near-human creature of the second layer. It loses its temper long before it loses a fight.',
      hp: 13.3, atk: 1.33, def: 13, interval: 1.3, element: 'physical', xp: 100400, essence: 170800, affinity: { fire: 1.3 }, traits: { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 260, conditions: [], grants: [], items: { relicShard: [1, 1] } }, hidden: 'Goes berserk below 40%.' },
    // the Seeker Camp (secret)
    ozen: { id: 'ozen', name: 'Ozen the Immovable', kind: 'sapient', icon: '🗿', desc: 'A White Whistle who has lived at the Seeker Camp for decades. Lyza\'s teacher. She "tests" visitors by nearly killing them.',
      hp: 11.8, atk: 1.18, def: 15, interval: 1.2, element: 'physical', xp: 101400, essence: 172800, affinity: {}, traits: { barrier: { minMult: 2.5 }, counter: { chance: 0.15, mult: 1.8 } }, analysisRate: 5,
      absorb: NEVER('Immovable.'), copy: { ability: 'thousandMenPinion', analysis: 100 }, drops: [{ item: 'eternalFortune', chance: 0.3 }], hidden: 'Barrier (×2.5 hit); counters basic attacks.' },
    seekerGuard: { id: 'seekerGuard', name: 'Seeker Camp Delver', kind: 'sapient', icon: '🧗', desc: 'One of Ozen\'s people. Her tests are their tests. They take them seriously.',
      hp: 9.8, atk: 0.98, def: 12, interval: 1.0, element: 'physical', xp: 101000, essence: 172000, affinity: {}, traits: { charge: { name: 'Pickaxe Swing', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 9,
      absorb: NEVER('A delver.'), drops: [{ item: 'relicShard', chance: 0.4 }], hidden: 'Interrupt the swing.' },
    // 3rd layer — the Great Fault
    madokajack: { id: 'madokajack', name: 'Madokajack', kind: 'beast', icon: '🦎', desc: 'A climbing beast of the vertical third layer. It attacks from above. Everything on the third layer attacks from above.',
      hp: 12, atk: 1.2, def: 12, interval: 1.0, element: 'physical', xp: 100600, essence: 171200, affinity: { lightning: 1.2 }, traits: { enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 9,
      absorb: { mana: 260, conditions: [], grants: [], items: { relicShard: [1, 1] } }, hidden: 'Enrages below 30%.' },
    narehate: { id: 'narehate', name: 'Narehate', kind: 'beast', icon: '🫥', desc: 'A Hollow: what remains of a person who ascended from the sixth layer. Some still remember their name.',
      hp: 15.5, atk: 1.55, def: 11, interval: 1.1, element: 'arcane', xp: 100800, essence: 171600, affinity: { holy: 1.3 }, traits: { undying: { chance: 0.12 } }, analysisRate: 8,
      absorb: { mana: 260, conditions: [], grants: [], items: { narehateIchor: [1, 1] } }, hidden: 'Sometimes refuses to fall; holy light reaches what is left of them.' },
    // 4th layer — the Goblets of Giants
    goblet: { id: 'goblet', name: 'Goblet Swarm', kind: 'beast', icon: '🦟', desc: 'Things that live in the hot water of the giant goblets. Individually small. Never individually.',
      hp: 13.1, atk: 1.31, def: 10, interval: 0.8, element: 'water', xp: 101000, essence: 172000, affinity: { lightning: 1.3 }, traits: { evasion: 0.1 }, analysisRate: 9,
      absorb: { mana: 260, conditions: [], grants: [], items: { eternalFortune: [0, 1] } }, hidden: 'Fast and slippery.' },
    orbedPiercer: { id: 'orbedPiercer', name: 'Orbed Piercer', kind: 'beast', icon: '🦔', boss: true, desc: 'Boss. The Tamaugachi of the fourth layer: it sees a moment into the future and strikes with a poisoned barb. Reg\'s arm barely held.',
      hp: 9.5, atk: 0.95, def: 16, interval: 1.0, element: 'poison', xp: 3900000, essence: 29000000, affinity: { fire: 1.2 },
      traits: { evasion: 0.15, counter: { chance: 0.18, mult: 1.8 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Poison Barb', every: 4, windup: 2.2, mult: 7.5 } }, analysisRate: 4,
      absorb: { mana: 300, conditions: [{ type: 'analysis', value: 100 }], grants: [{ ability: 'piercerBarb', req: 1 }], items: { eternalFortune: [2, 3] } }, hidden: 'Foresight (15% evasion, counters basic attacks). Interrupt the barb.' },
    // Raids
    umbraHand: { id: 'umbraHand', name: 'Umbra Hand', kind: 'sapient', icon: '🎭', raid: true, desc: 'Bondrewd\'s masked followers. Through Zoaholic, a little of him lives in each of them.', hp: 14.2, atk: 1.42, def: 12, interval: 1.0, element: 'physical', xp: 110000, essence: 190000, affinity: {}, traits: { evasion: 0.1 }, analysisRate: 8, absorb: null, hidden: 'Disciplined. Fast.' },
    bondrewd: { id: 'bondrewd', name: 'Bondrewd the Novel', kind: 'sapient', icon: '🌅', raid: true, boss: true, desc: 'The Sovereign of Dawn, White Whistle, master of the Ido Front. He loves the children he experiments on. That is the worst part.',
      hp: 12.1, atk: 1.21, def: 16, interval: 1.0, element: 'holy', xp: 5000000, essence: 38000000, affinity: {}, traits: { barrier: { minMult: 3 }, possession: { times: 2, hpPct: 0.5 }, charge: { name: 'Sparagmos', every: 4, windup: 2.2, mult: 8.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Zoaholic: comes back in another body twice unless fully analysed. Barrier (×3 hit). Interrupt Sparagmos.' },
    ilbluNarehate: { id: 'ilbluNarehate', name: 'Villager of Ilblu', kind: 'beast', icon: '🫥', raid: true, desc: 'Narehate of the village where everything has a Value. They are not hostile. Faputa is coming, and they are in the way.', hp: 16, atk: 1.6, def: 12, interval: 1.0, element: 'arcane', xp: 110000, essence: 190000, affinity: { holy: 1.3 }, traits: { undying: { chance: 0.12 } }, analysisRate: 7, absorb: null, hidden: 'Sometimes refuses to fall.' },
    faputa: { id: 'faputa', name: 'Faputa, Princess of the Narehate', kind: 'sapient', icon: '👑', raid: true, boss: true, desc: 'Born of a wish and many sacrifices, she has waited a thousand years to destroy Ilblu. You are standing between her and it.',
      hp: 14.1, atk: 1.41, def: 15, interval: 0.85, element: 'arcane', xp: 7200000, essence: 53000000, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 3 }, enrage: { below: 0.35, atkMult: 1.6, speedMult: 1.4 }, charge: { name: 'Thousand-Year Grudge', every: 4, windup: 2.4, mult: 9, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit); enrages. Interrupt the grudge or lose your buffs.' }
  });

  MD.data.realms.abyss = {
    id: 'abyss', name: 'Made in Abyss', order: 22, implemented: true, towerFrom: 220,
    tagline: 'A vast hole on an island. Nobody who reached the bottom has come back.',
    desc: 'The town of Orth sits on the rim of the Abyss. Cave Raiders go down for relics. Going down is easy.',
    unlock: [{ type: 'raid', raid: 'serieReplica' }],
    modifiers: [{ id: 'abyssCurse', name: 'Curse of the Abyss', desc: 'Each zone is a layer. The deeper you fight, the richer the Abyss: +8% Essence and materials per layer. Going back up — to a shallower layer, or out of the realm — brings the strain of the layer you leave: −7% damage and max HP per layer for 25 s per layer. From the 4th layer you bleed; from the 5th you lose your senses (no telegraphs). Curse resistance shortens and softens it.' }],
    zones: [
      { id: 'edgeOfAbyss', name: 'The Edge of the Abyss', depth: 1, desc: 'Layer 1 (to 1,350 m). The Red Whistles\' training ground. Going back up just makes you dizzy.', mult: 4800,
        pool: [{ enemy: 'crimsonSplitjaw', w: 2 }, { enemy: 'hammerbeak', w: 3 }], killsToClear: 260, boss: null },
      { id: 'forestTemptation', name: 'The Forest of Temptation', depth: 2, desc: 'Layer 2 (to 2,600 m). Upside-down trees, and birds that call you by name.', mult: 4880,
        pool: [{ enemy: 'corpseWeeper', w: 3 }, { enemy: 'inbyo', w: 2 }], killsToClear: 270, boss: null },
      { id: 'greatFault', name: 'The Great Fault', depth: 3, desc: 'Layer 3 (to 7,000 m). A vertical world of holes and cliffs. Coming up from here, delvers see things.', mult: 4960,
        pool: [{ enemy: 'madokajack', w: 3 }, { enemy: 'narehate', w: 2 }], killsToClear: 280, boss: null },
      { id: 'gobletsGiants', name: 'The Goblets of Giants', depth: 4, desc: 'Layer 4 (to 12,000 m). Giant cups of hot water and something with a barb. Going back up from here makes you bleed.', mult: 5100,
        pool: [{ enemy: 'goblet', w: 3 }, { enemy: 'narehate', w: 2 }], killsToClear: 290, boss: 'orbedPiercer' },
      { id: 'seekerCamp', name: 'The Seeker Camp', depth: 2, desc: 'Ozen\'s camp at 2,450 m, by the great tree. She has news of Lyza. She will test you first.', mult: 5020,
        secret: [{ type: 'analysis', enemy: 'corpseWeeper', value: 100 }], secretHint: 'One of the voices in the forest is not a dead delver\'s. It says: "Come to the camp. Ozen is waiting." (Fully analyse a Corpse-Weeper.)',
        pool: [{ enemy: 'ozen', w: 2 }, { enemy: 'seekerGuard', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('abyss');
  MD.data.epSources.boss.orbedPiercer = 44;

  Object.assign(MD.data.raids, {
    idofront: { id: 'idofront', realm: 'abyss', name: 'The Ido Front', icon: '🌅',
      desc: 'Bondrewd\'s base on the fifth layer, the Sea of Corpses. He welcomes you warmly. He would like to know how you work.',
      unlock: [{ type: 'boss', enemy: 'orbedPiercer' }], key: 'idofrontToken', mult: 5300,
      phases: [
        { name: 'The Umbra Hands', enemy: 'umbraHand', waves: 4, briefing: 'Masked followers who share his mind. Fast and hard to hit.' },
        { name: 'Bondrewd the Novel', enemy: 'bondrewd', waves: 1, briefing: 'Barrier (×3 hit). He comes back in new bodies twice unless fully analysed. Interrupt Sparagmos.' }
      ],
      exclusive: { abilities: ['gangway'], equipment: ['prushkaWhistle'] },
      repeat: { items: { relicShard: [4, 6], eternalFortune: [1, 2] }, fragments: 190 } },
    ilblu: { id: 'ilblu', realm: 'abyss', name: 'The Capital of the Unreturned', icon: '👑',
      desc: 'The sixth layer, the Last Dive. Below it lies Ilblu, the village of the Narehate — and Faputa has come for it.',
      unlock: [{ type: 'raid', raid: 'idofront' }], key: 'ilbluValue', mult: 5550,
      phases: [
        { name: 'The Village of Ilblu', enemy: 'ilbluNarehate', waves: 3, briefing: 'Narehate who sometimes refuse to fall.' },
        { name: 'Faputa', enemy: 'faputa', waves: 1, briefing: 'Barrier (×3 hit); enrages. Interrupt her grudge or lose your buffs.' }
      ],
      exclusive: { abilities: ['abyssBlessing'], equipment: ['unheardBell'] },
      repeat: { items: { narehateIchor: [3, 5], eternalFortune: [2, 3] }, fragments: 200 } }
  });

  MD.data.dungeons.finalMaelstrom = { id: 'finalMaelstrom', realm: 'abyss', name: 'The Final Maelstrom', icon: '🌀',
    desc: 'The seventh layer. Lyza\'s notes say it goes on. Nobody knows how far. Every floor is deeper than anyone has come back from.',
    unlock: [{ type: 'boss', enemy: 'orbedPiercer' }], baseMult: 4850, growth: 1.05, relic: 'starCompass',
    secret: { floor: 40, ability: 'incinerator', hint: 'A boy-shaped relic lies here, palm open. Something in the palm is still warm.' },
    deep: { floor: 100, equip: 'blazeReap', hint: 'A pickaxe stands in the rock where a White Whistle left it. Its head is still hot.' } };

  Object.assign(MD.data.equipment, {
    raiderHarness: { id: 'raiderHarness', name: 'Cave Raider\'s Harness', slot: 'armor', rarity: 'legend', realm: 'abyss', source: 'craft',
      desc: 'Ropes, hooks, a pack and a whistle cord. The Belchero Orphanage teaches you to pack it before you can read.', mods: { hpPct: 0.34, defPct: 0.18, curseStrain: 0.1 } },
    moonWhistle: { id: 'moonWhistle', name: 'Moon Whistle', slot: 'accessory', rarity: 'legend', realm: 'abyss', source: 'craft',
      desc: 'The rank of Habo and Leader: allowed down to the fourth layer. Blow it once for "help", twice for "found something".', mods: { atkPct: 0.2, materialPct: 0.12, curseStrain: 0.08 } },
    prushkaWhistle: { id: 'prushkaWhistle', noAbsorb: 'Prushka is still in there. Predator will not eat her.', name: 'Prushka', slot: 'accessory', rarity: 'god', realm: 'abyss', source: 'raid', raidOnly: 'idofront',
      desc: 'Raid-exclusive. A White Whistle made from a girl who loved her papa and wanted to go on an adventure. She is going on one now.', mods: { atkPct: 0.35, hpPct: 0.25, curseStrain: 0.25, dmgPct: 0.1 } },
    unheardBell: { id: 'unheardBell', name: 'The Unheard Bell', slot: 'artifact', rarity: 'god', realm: 'abyss', source: 'raid', raidOnly: 'ilblu',
      desc: 'Raid-exclusive. A relic of the sixth layer. It rings, and only the person holding it does not hear it.', mods: { abilityDmgPct: 0.3, hpPct: 0.2, regenPct: 0.003, curseStrain: 0.2 } },
    starCompass: { id: 'starCompass', name: 'Star Compass', slot: 'accessory', rarity: 'legend', realm: 'abyss', source: 'dungeon', dungeonOnly: 'finalMaelstrom',
      desc: 'Dungeon relic (The Final Maelstrom). It always points to the centre of the Abyss. Riko\'s mother had one. It never pointed home.', mods: { hpPct: 0.15, materialPct: 0.15, xpPct: 0.15 } },
    blazeReap: { id: 'blazeReap', name: 'Blaze Reap', slot: 'weapon', rarity: 'god', realm: 'abyss', source: 'dungeon', dungeonOnly: 'finalMaelstrom',
      desc: 'Dungeon secret (The Final Maelstrom, floor 100). Lyza the Annihilator\'s pickaxe: everything it strikes explodes. Riko cannot lift it yet. You can.', mods: { atkPct: 0.6, basicPct: 0.25, critMult: 0.3, bossDmgPct: 0.15 } }
  });
  Object.assign(MD.data.recipes, {
    idofrontToken: { out: { item: 'idofrontToken' }, cost: { relicShard: 24, eternalFortune: 4, essence: 3e13 }, discover: [{ type: 'boss', enemy: 'orbedPiercer' }] },
    ilbluValue: { out: { item: 'ilbluValue' }, cost: { narehateIchor: 12, eternalFortune: 12, essence: 6e13 }, discover: [{ type: 'raid', raid: 'idofront' }] },
    raiderHarness: { out: { equip: 'raiderHarness' }, cost: { relicShard: 20, narehateIchor: 2, essence: 3e16 }, discover: [{ type: 'realm', realm: 'abyss' }] },
    moonWhistle: { out: { equip: 'moonWhistle' }, cost: { relicShard: 12, eternalFortune: 6, essence: 4e16 }, discover: [{ type: 'boss', enemy: 'orbedPiercer' }] }
  });
  Object.assign(MD.data.upgrades, {
    relicAppraisal: { id: 'relicAppraisal', name: 'Relic Appraisal', group: 'material', realm: 'abyss', desc: 'The Guild grades every relic. Learn what they look for.',
      cost: { item: 'relicShard', base: 4, growth: 1.12 }, perLevel: { materialPct: 0.03, essencePct: 0.03 }, maxLevel: 60 },
    fortuneGarden: { id: 'fortuneGarden', name: 'Garden of Eternal Fortunes', group: 'material', realm: 'abyss', desc: 'Flowers for the ones who did not come back. Walking past them, you breathe easier.',
      cost: { item: 'eternalFortune', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.02, curseStrain: 0.03 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    delverTraining: { id: 'delverTraining', name: 'Belchero Delver Training', group: 'realm', realm: 'abyss', sage: 25, cost: 2e10, time: 3600, req: ['manaConcealment'], needs: [{ type: 'realm', realm: 'abyss' }], mods: { curseStrain: 0.25, materialPct: 0.08 },
      desc: 'Made in Abyss. How to climb slowly, how to breathe, how to never ascend in a hurry: the strain of ascending −25%, +8% materials.' },
    lyzaNotes: { id: 'lyzaNotes', name: 'Lyza\'s Notes', group: 'repeat', realm: 'abyss', sage: 25, cost: 2.2e10, time: 2400, req: ['delverTraining'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { materialPct: 0.02, essencePct: 0.02 },
      desc: 'Repeatable (Made in Abyss). One more page of a White Whistle\'s notes about the layers below: +2% materials and +2% Essence per level.' }
  });
  MD.data.techNodes.ascentStabilizer = { name: 'Ascent Stabilizer', icon: '🧭', tier: 3, realms: ['abyss', 'rezero', 'jura'], req: ['magisteelAlloy'], min: 240,
    cost: { research: 2e10, essence: 8e16, relicShard: 30, magisteelAlloy: 22 }, out: { mods: { curseStrain: 0.2, materialPct: 0.08 } },
    desc: 'A magisteel frame that holds a body steady against the force field, tuned with spirit arts from Re:Zero. Permanent: the strain of ascending −20%, +8% materials.' };
  MD.data.caravanRoutes.abyss = { name: 'Orth', icon: '🕳', min: 230, risk: 0.3, danger: 'a voice from the forest that sounds like someone you know' };
  for (const it of ['relicShard', 'eternalFortune', 'narehateIchor']) MD.data.tradeGoods[it] = { realm: 'abyss', base: 1.5e16 };
  Object.assign(MD.data.ingredients, { relicShard: 'savory', eternalFortune: 'hearty' });
})(window.MD);

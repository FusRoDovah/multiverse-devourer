/* data/shield.js — the realm The Rising of the Shield Hero (pure data). Lore: Aneko Yusagi's light novels (illustrations Seira Minami).
   Naofumi Iwatani is summoned to Melromarc as one of the Four Cardinal Heroes — the one with the Legendary Shield, which cannot
   attack. Framed and robbed in his first week, he fights with what the shield can do: block, counter, and absorb monsters and
   materials into new shield forms (the Orange Small Shield first, the Shield of Wrath from the curse series later). Raphtalia, a
   raccoon demi-human, becomes his sword; Filo, a filolial who outgrew a wagon, his kick. Waves of Catastrophe open over the
   land; the Dragon Hourglass counts them down. Glass comes through one from another world; Filo eats a zombie dragon's core;
   the Spirit Tortoise wakes.
   Realm rule "Legendary Shield": in the realm your own attacks and skills deal only 10% damage. The shield protects (−30% damage
   taken), counters every hit you take with a blow of 1.8× your ATK (+ shield-form bonuses), and Raphtalia and Filo fight for you.
   Shield forms (abilities with `shieldForm`) carry the stat `shieldCounter`, which also counters outside Melromarc. scripts/shield.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.shieldConfig = { ownDmg: 0.1, taken: 0.7, counter: 0.6, counterMult: 3,
    party: [{ id: 'raphtalia', name: 'Raphtalia', icon: '🗡', mult: 1.3, every: 2.5, text: 'Raphtalia cuts' }, { id: 'filo', name: 'Filo', icon: '🐤', mult: 2, every: 4, text: 'Filo kicks' }] };

  Object.assign(MD.data.items, {
    waveCrystal: { id: 'waveCrystal', name: 'Wave Crystal', icon: '💠', desc: 'What a Wave of Catastrophe leaves behind when it closes. The Legendary Shield hums when it is near.' },
    filolialFeather: { id: 'filolialFeather', name: 'Filolial Feather', icon: '🪶', desc: 'From a bird that loves pulling wagons more than anything. A queen\'s feather is pink.' },
    karmaFur: { id: 'karmaFur', name: 'Karma Fur', icon: '🐾', desc: 'From the Karma family of Cal Mira: dogs, rabbits, penguins and a squirrel, all very determined.' },
    plagueReport: { id: 'plagueReport', name: 'Plague Report', icon: '☣', desc: 'Raid key: a village in the east is sick from a dragon\'s rotting corpse. The dragon is not entirely dead. Consumed on entry.' },
    tortoiseSeal: { id: 'tortoiseSeal', name: 'Broken Seal of the Spirit Tortoise', icon: '🐢', desc: 'Raid key: a mountain started walking. The seal on it was a lie. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    orangeShield: base({ id: 'orangeShield', name: 'Orange Small Shield', rarity: 'extra', category: 'passive', element: null, shieldForm: true,
      description: 'Shield form. Naofumi\'s first: absorb enough orange balloons and the shield turns orange. It is not impressive. It is a start.',
      source: { type: 'absorb', enemy: 'orangeBalloon' }, active: null, passive: { defPct: 0.1, shieldCounter: 0.08 }, slottable: false,
      upgrade: { base: 1e21, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    karmaShield: base({ id: 'karmaShield', name: 'Karma Dog Shield', rarity: 'extra', category: 'passive', element: null, shieldForm: true,
      description: 'Shield form from Cal Mira\'s Karma family. Its bonus: everything that bites you gets bitten back.',
      source: { type: 'absorb', enemy: 'karmaDog' }, active: null, passive: { hpPct: 0.1, shieldCounter: 0.12 }, slottable: false,
      upgrade: { base: 1e21, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    soulEaterShield: base({ id: 'soulEaterShield', name: 'Soul Eater Shield', rarity: 'unique', category: 'passive', element: null, shieldForm: true,
      description: 'Shield form from the Soul Eater of the Cal Mira wave. It eats a little of whatever strikes it — mana, mostly.',
      source: { type: 'absorb', enemy: 'waveSoulEater' }, active: null, passive: { manaRegenPct: 0.2, shieldCounter: 0.15, enemyAtkReduce: 0.04 }, slottable: false,
      upgrade: { base: 1.2e21, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    circleDance: base({ id: 'circleDance', name: 'Circle Dance: Zero Order', rarity: 'unique', category: 'physical', element: 'arcane',
      description: 'Glass, the fan-wielding hero of another world, dances, and everything in the circle is cut. Copied between waves.',
      source: { type: 'copy', enemy: 'glass' }, active: { kind: 'damage', cost: 32, cooldown: 10, mult: 1.4, hits: 6, pierce: 0.6, element: 'arcane', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.5e21, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    filolialKick: base({ id: 'filolialKick', name: 'Filolial Kick', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Fitoria, queen of the filolials and older than the heroes, kicks. Copied with her permission — she wanted to see what you would do with it.',
      source: { type: 'copy', enemy: 'fitoria' }, active: { kind: 'damage', cost: 24, cooldown: 7, mult: 4.4, pierce: 0.4, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt'] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 1.5e21, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    shieldOfWrath: base({ id: 'shieldOfWrath', name: 'Shield of Wrath', rarity: 'ultimate', category: 'passive', element: null, shieldForm: true,
      description: 'Raid-exclusive. The curse series: rage given a shape, from the zombie dragon\'s remains. Every blow it takes comes back burning. It wants more. Do not give it more.',
      source: { type: 'raid', raid: 'zombieDragon' }, active: null, passive: { shieldCounter: 0.5, atkPct: 0.1, defPct: 0.1 }, slottable: false,
      upgrade: { base: 2e21, growth: 1.7, maxLevel: 10 }, counters: ['Anything that hits you'], restrictions: ['Raid-exclusive', 'Curse series'] }),
    tortoiseShield: base({ id: 'tortoiseShield', name: 'Spirit Tortoise Shield', rarity: 'ultimate', category: 'passive', element: null, shieldForm: true,
      description: 'Raid-exclusive. Made from the Spirit Tortoise\'s shell after it was laid to rest. A mountain\'s patience, on your arm.',
      source: { type: 'raid', raid: 'spiritTortoise' }, active: null, passive: { shieldCounter: 0.35, hpPct: 0.2, enemyAtkReduce: 0.06 }, slottable: false,
      upgrade: { base: 3e21, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Raid-exclusive'] }),
    airStrikeShield: base({ id: 'airStrikeShield', name: 'Air Strike Shield', rarity: 'unique', category: 'defensive', element: null, dungeonOnly: 'waveRift',
      description: 'Dungeon secret (The Wave Rift, floor 40). A shield conjured in mid-air between you and the next blow. Then a second one.',
      source: { type: 'dungeon', dungeon: 'waveRift' }, active: { kind: 'defend', cost: 18, cooldown: 12, mult: 0, element: null, selfStatuses: [{ id: 'evade', dur: 4 }], tags: ['dodge'] },
      passive: { shieldCounter: 0.1 }, slottable: true, upgrade: { base: 3e21, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    // Melromarc Countryside
    orangeBalloon: { id: 'orangeBalloon', name: 'Orange Balloon', kind: 'beast', icon: '🎈', desc: 'A round orange monster that bites. Naofumi wore several on his first day, by accident. The shield ate them.',
      hp: 14.4, atk: 1.44, def: 10, interval: 0.9, element: 'physical', xp: 140000, essence: 235000, affinity: { fire: 1.2 }, traits: { evasion: 0.08 }, analysisRate: 10,
      absorb: { mana: 320, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'orangeShield', req: 12 }], items: { waveCrystal: [0, 1] } }, hidden: 'Bounces about.' },
    usapil: { id: 'usapil', name: 'Usapil', kind: 'beast', icon: '🐇', desc: 'A rabbit monster that headbutts. Raphtalia\'s first kill. She cried; then she got very good at it.',
      hp: 10.8, atk: 1.08, def: 10, interval: 1.0, element: 'physical', xp: 140200, essence: 235400, affinity: {}, traits: { charge: { name: 'Headbutt', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 10,
      absorb: { mana: 320, conditions: [], grants: [], items: { filolialFeather: [0, 1] } }, hidden: 'Interrupt the headbutt.' },
    // The First Wave (Riyute)
    waveBee: { id: 'waveBee', name: 'Wave Bee', kind: 'beast', icon: '🐝', desc: 'The first wave pours them over Riyute village. The other heroes ran to the boss. Naofumi stayed with the villagers.',
      hp: 14.5, atk: 1.45, def: 10, interval: 0.8, element: 'poison', xp: 140400, essence: 235800, affinity: { fire: 1.3 }, traits: { evasion: 0.12 }, analysisRate: 9,
      absorb: { mana: 320, conditions: [], grants: [], items: { waveCrystal: [1, 1] } }, hidden: 'Fast, many, and poisonous.' },
    waveZombie: { id: 'waveZombie', name: 'Wave Zombie', kind: 'undead', icon: '🧟', desc: 'The dead of the wave walk toward the village. Slowly. They do not stop.',
      hp: 15, atk: 1.5, def: 12, interval: 1.3, element: 'physical', xp: 140400, essence: 235800, affinity: { holy: 1.5, fire: 1.2 }, traits: { undying: { chance: 0.12 } }, analysisRate: 9,
      absorb: { mana: 320, conditions: [], grants: [], items: { waveCrystal: [1, 1] } }, hidden: 'Sometimes refuses to fall; holy works.' },
    // Cal Mira Islands
    karmaDog: { id: 'karmaDog', name: 'Karma Dog', kind: 'beast', icon: '🐕', desc: 'One of the Karma family monsters of Cal Mira, where experience flows faster during the activation event.',
      hp: 13.2, atk: 1.32, def: 12, interval: 1.0, element: 'physical', xp: 140600, essence: 236200, affinity: {}, traits: { enrage: { below: 0.35, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 320, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'karmaShield', req: 12 }], items: { karmaFur: [1, 1] } }, hidden: 'Fierce below 35%.' },
    karmaPenguin: { id: 'karmaPenguin', name: 'Karma Penguin', kind: 'beast', icon: '🐧', desc: 'A penguin of the Karma family. It throws itself at you belly-first, at speed.',
      hp: 10.6, atk: 1.06, def: 11, interval: 0.9, element: 'water', xp: 140600, essence: 236200, affinity: { lightning: 1.3 }, traits: { charge: { name: 'Belly Slide', every: 3, windup: 1.5, mult: 3.8 } }, analysisRate: 9,
      absorb: { mana: 320, conditions: [], grants: [], items: { karmaFur: [0, 1] } }, hidden: 'Interrupt the slide.' },
    // The Wave of Cal Mira
    waveSoulEater: { id: 'waveSoulEater', name: 'Soul Eater', kind: 'spirit', icon: '👻', desc: 'A serpent of souls that came through the wave over the sea. It eats what is inside you and leaves the rest.',
      hp: 11.9, atk: 1.19, def: 11, interval: 1.0, element: 'arcane', xp: 140800, essence: 236600, affinity: { holy: 1.4 }, traits: { evasion: 0.08, charge: { name: 'Soul Bite', every: 3, windup: 1.8, mult: 4 } }, analysisRate: 8,
      absorb: { mana: 320, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'soulEaterShield', req: 10 }], items: { waveCrystal: [1, 2] } }, hidden: 'Slippery. Interrupt the bite.' },
    ghostCrew: { id: 'ghostCrew', name: 'Spectral Ship Crew', kind: 'undead', icon: '☠', desc: 'A ghost ship rose with the wave. Its crew still follows orders from a captain who is not there.',
      hp: 16.7, atk: 1.67, def: 11, interval: 1.0, element: 'arcane', xp: 140800, essence: 236600, affinity: { holy: 1.5 }, traits: { evasion: 0.1 }, analysisRate: 8,
      absorb: { mana: 320, conditions: [], grants: [], items: { waveCrystal: [0, 1] } }, hidden: 'Hard to pin down; holy works.' },
    glass: { id: 'glass', name: 'Glass', kind: 'sapient', icon: '🪭', boss: true, desc: 'Boss. A hero of another world, with a fan that is a vassal weapon. She came through the wave to kill this world\'s heroes so hers can live.',
      hp: 8.9, atk: 0.89, def: 15, interval: 0.85, element: 'arcane', xp: 5600000, essence: 41000000, affinity: { holy: 1.2 },
      traits: { evasion: 0.12, possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Circle Dance: Zero Order', every: 4, windup: 2.2, mult: 8 } }, analysisRate: 4,
      absorb: NEVER('A hero, from somewhere else.'), copy: { ability: 'circleDance', analysis: 100 }, drops: [{ item: 'waveCrystal', chance: 1, n: 4 }], hidden: 'Evasive; her vassal weapon brings her back once unless fully analysed. Interrupt the dance.' },
    // Fitoria's Sanctuary (secret)
    fitoria: { id: 'fitoria', name: 'Fitoria, Filolial Queen', kind: 'sapient', icon: '👑', desc: 'The legendary filolial raised by a hero long ago. She tests the new heroes. She does not like what she has seen so far.',
      hp: 12, atk: 1.2, def: 13, interval: 0.85, element: 'physical', xp: 141600, essence: 238200, affinity: {}, traits: { evasion: 0.15, counter: { chance: 0.15, mult: 1.6 } }, analysisRate: 5,
      absorb: NEVER('A queen.'), copy: { ability: 'filolialKick', analysis: 100 }, drops: [{ item: 'filolialFeather', chance: 0.4 }], hidden: 'Evasive; counters basic attacks.' },
    wildFilolial: { id: 'wildFilolial', name: 'Wild Filolial', kind: 'beast', icon: '🐤', desc: 'A filolial that never pulled a wagon. It would like to. It will race you for it.',
      hp: 14.7, atk: 1.47, def: 10, interval: 0.8, element: 'physical', xp: 141200, essence: 237400, affinity: {}, traits: { evasion: 0.18 }, analysisRate: 9,
      absorb: { mana: 320, conditions: [], grants: [], items: { filolialFeather: [1, 1] } }, hidden: 'Very fast.' },
    // Raids
    dragonSpawn: { id: 'dragonSpawn', name: 'Plague Ghoul', kind: 'undead', icon: '🦴', raid: true, desc: 'The zombie dragon\'s miasma raised the dead around its corpse.', hp: 15.1, atk: 1.51, def: 12, interval: 1.1, element: 'poison', xp: 150000, essence: 255000, affinity: { holy: 1.5, fire: 1.2 }, traits: { undying: { chance: 0.1 } }, analysisRate: 8, absorb: null, hidden: 'Sometimes refuse to fall.' },
    zombieDragon: { id: 'zombieDragon', name: 'Zombie Dragon', kind: 'undead', icon: '🐉', raid: true, boss: true, desc: 'A dragon a hero killed and left to rot. It got up. Its core is still inside, and something hungry is looking at it.',
      hp: 14, atk: 1.4, def: 17, interval: 1.2, element: 'poison', xp: 7000000, essence: 52000000, affinity: { holy: 1.4, fire: 1.2 }, traits: { aura: { dps: 0.04, element: 'poison' }, undying: { chance: 0.1 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Rotting Breath', every: 4, windup: 2.4, mult: 9 } }, analysisRate: 2, absorb: null,
      hidden: 'Poison aura; sometimes refuses to fall. Interrupt the breath.' },
    tortoiseFamiliar: { id: 'tortoiseFamiliar', name: 'Spirit Tortoise Familiar', kind: 'beast', icon: '🦇', raid: true, desc: 'Bat-like familiars that pour off the walking mountain and gather souls for it.', hp: 16.3, atk: 1.63, def: 12, interval: 0.85, element: 'arcane', xp: 150000, essence: 255000, affinity: { lightning: 1.2 }, traits: { evasion: 0.12 }, analysisRate: 7, absorb: null, hidden: 'Quick.' },
    spiritTortoise: { id: 'spiritTortoise', name: 'The Spirit Tortoise', kind: 'beast', icon: '🐢', raid: true, boss: true, desc: 'A guardian beast the size of a mountain range, woken early and used. It was meant to protect the world. It still might.',
      hp: 11.7, atk: 1.17, def: 20, interval: 1.4, element: 'physical', xp: 10000000, essence: 74000000, affinity: { lightning: 1.2 }, traits: { possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Mountain Cannon', every: 4, windup: 2.8, mult: 10, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Its heart beats on once unless fully analysed. Interrupt the cannon or lose your buffs.' }
  });

  MD.data.realms.shield = {
    id: 'shield', name: 'The Rising of the Shield Hero', order: 26, implemented: true, towerFrom: 240,
    tagline: 'A hero who cannot attack. A shield that remembers everything it has eaten.',
    desc: 'Melromarc summoned four heroes to stop the Waves of Catastrophe. The one with the shield was framed in a week. He protects people anyway.',
    unlock: [{ type: 'raid', raid: 'promisedDay' }],
    modifiers: [{ id: 'legendaryShield', name: 'Legendary Shield', desc: 'Your own attacks and skills deal only 10% damage here. The shield protects you (−30% damage taken) and counters every hit you take with a blow of 1.8× your ATK — more with shield forms — and Raphtalia and Filo fight for you.' }],
    zones: [
      { id: 'melromarc', name: 'The Melromarc Countryside', desc: 'Fields, rabbits and orange balloons. Naofumi\'s first day as a hero went badly.', mult: 6900,
        pool: [{ enemy: 'orangeBalloon', w: 3 }, { enemy: 'usapil', w: 2 }], killsToClear: 280, boss: null },
      { id: 'riyuteWave', name: 'The First Wave (Riyute)', desc: 'The Dragon Hourglass ran out. The sky cracked over Riyute. The other heroes went for the boss.', mult: 6980,
        pool: [{ enemy: 'waveBee', w: 3 }, { enemy: 'waveZombie', w: 2 }], killsToClear: 290, boss: null },
      { id: 'calMira', name: 'The Cal Mira Islands', desc: 'Islands where experience flows faster during the activation event. The Karma family lives here.', mult: 7060,
        pool: [{ enemy: 'karmaDog', w: 2 }, { enemy: 'karmaPenguin', w: 3 }], killsToClear: 300, boss: null },
      { id: 'calMiraWave', name: 'The Wave of Cal Mira', desc: 'A wave over the sea, a ghost ship, a soul-eating serpent — and a woman with a fan who came through it on purpose.', mult: 7200,
        pool: [{ enemy: 'waveSoulEater', w: 3 }, { enemy: 'ghostCrew', w: 2 }], killsToClear: 310, boss: 'glass' },
      { id: 'fitoriaSanctuary', name: 'Fitoria\'s Sanctuary', desc: 'A forest where filolials live as they did before wagons. Their queen wants a word with the heroes.', mult: 7120,
        secret: [{ type: 'analysis', enemy: 'usapil', value: 100 }], secretHint: 'A rabbit hops into the woods; a giant feather drifts out. Something wants to meet the hero. (Fully analyse a Usapil.)',
        pool: [{ enemy: 'fitoria', w: 2 }, { enemy: 'wildFilolial', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('shield');
  MD.data.epSources.boss.glass = 48;

  Object.assign(MD.data.raids, {
    zombieDragon: { id: 'zombieDragon', realm: 'shield', name: 'The Zombie Dragon', icon: '🐉',
      desc: 'A village is dying of plague from a dragon\'s corpse that another hero left to rot. The corpse got up. Its core is still inside.',
      unlock: [{ type: 'boss', enemy: 'glass' }], key: 'plagueReport', mult: 7550,
      phases: [
        { name: 'The Plague Ghouls', enemy: 'dragonSpawn', waves: 4, briefing: 'The risen dead around the corpse. Sometimes they refuse to fall.' },
        { name: 'The Zombie Dragon', enemy: 'zombieDragon', waves: 1, briefing: 'Poison aura; it sometimes refuses to fall. Interrupt the rotting breath.' }
      ],
      exclusive: { abilities: ['shieldOfWrath'], equipment: ['dragonCore'] },
      repeat: { items: { waveCrystal: [4, 6], karmaFur: [1, 2] }, fragments: 240 } },
    spiritTortoise: { id: 'spiritTortoise', realm: 'shield', name: 'The Spirit Tortoise', icon: '🐢',
      desc: 'A mountain range starts walking toward the capitals. Its seal was never real. Someone from another world is steering it.',
      unlock: [{ type: 'raid', raid: 'zombieDragon' }], key: 'tortoiseSeal', mult: 7950,
      phases: [
        { name: 'The Familiars', enemy: 'tortoiseFamiliar', waves: 3, briefing: 'Quick familiars gathering souls.' },
        { name: 'The Spirit Tortoise', enemy: 'spiritTortoise', waves: 1, briefing: 'Its heart beats on once unless fully analysed. Interrupt the cannon.' }
      ],
      exclusive: { abilities: ['tortoiseShield'], equipment: ['raphtaliaKatana'] },
      repeat: { items: { waveCrystal: [3, 5], filolialFeather: [2, 4] }, fragments: 250 } }
  });

  MD.data.dungeons.waveRift = { id: 'waveRift', realm: 'shield', name: 'The Wave Rift', icon: '⏳',
    desc: 'Step through a closing wave and keep going. Every floor is another world\'s edge. The Dragon Hourglass keeps counting.',
    unlock: [{ type: 'boss', enemy: 'glass' }], baseMult: 7000, growth: 1.05, relic: 'hourglassPendant',
    secret: { floor: 40, ability: 'airStrikeShield', hint: 'A shield of light hangs in the air between two worlds, waiting for a blow.' },
    deep: { floor: 100, equip: 'shieldCompassion', hint: 'Deep in the rift, a shield that only blocks for others. It has been waiting for someone kind.' } };

  Object.assign(MD.data.equipment, {
    barbarianArmor: { id: 'barbarianArmor', name: 'Barbarian Armour', slot: 'armor', rarity: 'legend', realm: 'shield', source: 'craft',
      desc: 'The armour the old weapon-shop owner made for Naofumi. Everyone says he looks like a bandit in it. It is very good armour.', mods: { hpPct: 0.4, defPct: 0.24, shieldCounter: 0.08 } },
    filoWagon: { id: 'filoWagon', name: 'Filo\'s Wagon Harness', slot: 'artifact', rarity: 'legend', realm: 'shield', source: 'craft',
      desc: 'Filo pulls the wagon. Filo loves pulling the wagon. This is the harness, a little feathery.', mods: { speedPct: 0.08, materialPct: 0.12, xpPct: 0.1 } },
    dragonCore: { id: 'dragonCore', name: 'Dragon Core Fragment', slot: 'artifact', rarity: 'god', realm: 'shield', source: 'raid', raidOnly: 'zombieDragon',
      desc: 'Raid-exclusive. Filo ate most of the zombie dragon\'s core. This is the part she did not like.', mods: { atkPct: 0.3, hpPct: 0.25, shieldCounter: 0.15, dmgPct: 0.08 } },
    raphtaliaKatana: { id: 'raphtaliaKatana', name: 'Raphtalia\'s Katana', slot: 'weapon', rarity: 'god', realm: 'shield', source: 'raid', raidOnly: 'spiritTortoise',
      desc: 'Raid-exclusive. The vassal katana chose her in another world. She is still Naofumi\'s sword first.', mods: { atkPct: 0.6, critMult: 0.3, bossDmgPct: 0.15 } },
    hourglassPendant: { id: 'hourglassPendant', name: 'Hourglass Pendant', slot: 'accessory', rarity: 'legend', realm: 'shield', source: 'dungeon', dungeonOnly: 'waveRift',
      desc: 'Dungeon relic (The Wave Rift). A sliver of the Dragon Hourglass\'s sand. It tells you how long until the next wave. You will be ready.', mods: { defPct: 0.15, shieldCounter: 0.1, xpPct: 0.12 } },
    shieldCompassion: { id: 'shieldCompassion', name: 'Shield of Compassion', slot: 'accessory', rarity: 'god', realm: 'shield', source: 'dungeon', dungeonOnly: 'waveRift',
      desc: 'Dungeon secret (The Wave Rift, floor 100). The opposite of the curse series: a shield that grows stronger protecting others. It suits a slime who devours for its friends.', mods: { hpPct: 0.3, defPct: 0.2, shieldCounter: 0.25, regenPct: 0.003 } }
  });
  Object.assign(MD.data.recipes, {
    plagueReport: { out: { item: 'plagueReport' }, cost: { waveCrystal: 24, karmaFur: 4, essence: 1.2e18 }, discover: [{ type: 'boss', enemy: 'glass' }] },
    tortoiseSeal: { out: { item: 'tortoiseSeal' }, cost: { waveCrystal: 16, filolialFeather: 12, essence: 2.4e18 }, discover: [{ type: 'raid', raid: 'zombieDragon' }] },
    barbarianArmor: { out: { equip: 'barbarianArmor' }, cost: { karmaFur: 16, waveCrystal: 4, essence: 6e17 }, discover: [{ type: 'realm', realm: 'shield' }] },
    filoWagon: { out: { equip: 'filoWagon' }, cost: { filolialFeather: 12, karmaFur: 4, essence: 8e17 }, discover: [{ type: 'analysis', enemy: 'karmaDog', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    shieldTree: { id: 'shieldTree', name: 'The Shield Tree', group: 'material', realm: 'shield', desc: 'Feed the Legendary Shield wave crystals; new branches of forms unlock.',
      cost: { item: 'waveCrystal', base: 4, growth: 1.4 }, perLevel: { defPct: 0.02, shieldCounter: 0.02 }, maxLevel: 15 },
    filolialRacing: { id: 'filolialRacing', name: 'Filolial Racing', group: 'material', realm: 'shield', desc: 'Filo wins races. Filo wins prize money. Filo spends it on food.',
      cost: { item: 'filolialFeather', base: 3, growth: 1.4 }, perLevel: { speedPct: 0.006, essencePct: 0.03 }, maxLevel: 15 }
  });
  Object.assign(MD.data.research, {
    cardinalHeroes: { id: 'cardinalHeroes', name: 'The Four Cardinal Heroes', group: 'realm', realm: 'shield', sage: 27, cost: 1.2e11, time: 3600, req: ['alchemyBasics'], needs: [{ type: 'realm', realm: 'shield' }], mods: { shieldCounter: 0.1, defPct: 0.06 },
      desc: 'The Rising of the Shield Hero. Sword, spear, bow and shield — and what each can do: +10% shield counters and +6% DEF everywhere.' },
    powerUpMethods: { id: 'powerUpMethods', name: 'Sharing Power-Up Methods', group: 'repeat', realm: 'shield', sage: 27, cost: 1.3e11, time: 2400, req: ['cardinalHeroes'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { defPct: 0.02, hpPct: 0.02 },
      desc: 'Repeatable (Shield Hero). The heroes finally share how their weapons grow — and every method works for all of them: +2% DEF and +2% max HP per level.' }
  });
  MD.data.techNodes.vassalForge = { name: 'Vassal Weapon Forge', icon: '🛡', tier: 3, realms: ['shield', 'fma', 'fate'], req: ['magisteelAlloy'], min: 270,
    cost: { research: 1.2e11, essence: 1.2e18, waveCrystal: 30, magisteelAlloy: 26 }, out: { mods: { shieldCounter: 0.15, defPct: 0.05 } },
    desc: 'Noble Phantasms, alchemical arrays and wave crystals: Kaijin forges a replica of a vassal weapon. It is not legendary. It counters. Permanent.' };
  MD.data.caravanRoutes.shield = { name: 'Melromarc', icon: '🛡', min: 250, risk: 0.32, danger: 'a princess who will accuse you of something' };
  for (const it of ['waveCrystal', 'filolialFeather', 'karmaFur']) MD.data.tradeGoods[it] = { realm: 'shield', base: 1.2e17 };
  Object.assign(MD.data.ingredients, { karmaFur: 'hearty', filolialFeather: 'zesty' });
})(window.MD);

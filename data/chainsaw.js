/* data/chainsaw.js — the realm Chainsaw Man (pure data). Lore: Tatsuki Fujimoto's manga, Part 1 (Public Safety saga).
   Devils are born from human fears — the more a name is feared, the stronger its devil. Devil Hunters make contracts and pay
   for them. Realm rule "Blood": a hybrid heals on blood — +10% lifesteal in the realm and every win restores 10% HP.
   Contract skills here are strong and have a price (negative stats, or the `recoil` tag). */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  Object.assign(MD.data.items, {
    devilFlesh: { id: 'devilFlesh', name: 'Devil Flesh', icon: '🥩', desc: 'A chunk of a devil. Public Safety pays for these. Some people eat them.' },
    bloodVial: { id: 'bloodVial', name: 'Blood Vial', icon: '🩸', desc: 'A hybrid\'s best friend. Power says it is hers.' },
    fiendHorn: { id: 'fiendHorn', name: 'Fiend Horn', icon: '😈', desc: 'Fiends are devils in human corpses. The horns give them away.' },
    cursedNail: { id: 'cursedNail', name: 'Curse Nail', icon: '📌', desc: 'One of the Curse Devil\'s nails. Stab something three times and it dies. Using it costs you, too.' },
    gunFlesh: { id: 'gunFlesh', name: 'Gun Devil Flesh', icon: '🔫', desc: 'Raid key: a piece of the Gun Devil. It pulls towards the rest of its body. Consumed on entry.' },
    makimaLeash: { id: 'makimaLeash', name: 'A Leash', icon: '🦮', desc: 'Raid key: "Good boy." Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    quickDraw: base({ id: 'quickDraw', name: 'Samurai Sword: Quick Draw', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'Katana Man\'s draw: the blade is out, the target is in two, the blade is back. Very fast, very rude.',
      source: { type: 'copy', enemy: 'katanaMan' }, active: { kind: 'damage', cost: 16, cooldown: 5, mult: 3.8, pierce: 0.4, element: 'physical', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 3e10, growth: 1.6, maxLevel: 10 }, counters: ['Fragile enemies'], restrictions: [] }),
    curseContract: base({ id: 'curseContract', name: 'Curse Devil Contract', rarity: 'extra', category: 'magical', element: 'arcane',
      description: 'A contract with the Curse Devil: three nails, one dead enemy. The price is years of your life — here, 6% of your max HP each time.',
      source: { type: 'copy', enemy: 'curseDevil' }, active: { kind: 'damage', cost: 30, cooldown: 20, mult: 14, element: 'arcane', statuses: [], tags: ['recoil', 'burst'] },
      passive: null, slottable: true, upgrade: { base: 3e10, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Contract: costs 6% of your max HP per use'] }),
    sharkDash: base({ id: 'sharkDash', name: 'Shark Dash', rarity: 'extra', category: 'physical', element: 'water',
      description: 'Beam swims through floors and walls and comes out biting. Great Sage learned the trick.',
      source: { type: 'copy', enemy: 'sharkFiend' }, active: { kind: 'damage', cost: 18, cooldown: 8, mult: 1.6, hits: 3, element: 'water', statuses: [], selfStatuses: [{ id: 'evade', dur: 3 }], tags: [] },
      passive: { speedPct: 0.06 }, slottable: true, upgrade: { base: 3e10, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    leechBody: base({ id: 'leechBody', name: 'Leech Body', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed the Leech Devil\'s talent for drinking blood. You heal when you hit.',
      source: { type: 'absorb', enemy: 'leechDevil' }, active: null, passive: { lifesteal: 0.06, hpPct: 0.06 }, slottable: false,
      upgrade: { base: 3e10, growth: 1.6, maxLevel: 10 }, counters: ['Attrition'], restrictions: [] }),
    darknessFear: base({ id: 'darknessFear', name: 'Primal Fear of Darkness', rarity: 'unique', category: 'passive', element: null,
      description: 'A fear older than humanity, copied from a Primal Devil in Hell. Enemies hesitate before they strike. Its price: you see less clearly yourself.',
      source: { type: 'copy', enemy: 'darknessDevil' }, active: null, passive: { enemyAtkReduce: 0.12, dmgPct: 0.1, accuracy: -0.05 }, slottable: false,
      upgrade: { base: 6e10, growth: 1.6, maxLevel: 10 }, counters: ['Everything that fears the dark'], restrictions: ['Contract price: −5% accuracy'] }),
    foxContract: base({ id: 'foxContract', name: 'Fox Devil: Kon!', rarity: 'unique', category: 'magical', element: 'physical',
      description: 'Raid-exclusive. Aki\'s first contract: one hand sign, "Kon!", and a giant fox head bites the enemy. The Fox Devil only comes for people it likes.',
      source: { type: 'raid', raid: 'gunDevil' }, active: { kind: 'damage', cost: 26, cooldown: 12, mult: 8, pierce: 0.6, element: 'physical', statuses: [{ id: 'stun', dur: 1.2 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 1.5e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    chainsawMan: base({ id: 'chainsawMan', name: 'Chainsaw Man', rarity: 'unique', category: 'passive', element: null,
      description: 'Raid-exclusive. Pull the cord. The Hero of Hell — the devil that devours other devils, and whose name is erased from the world when it eats them. Pochita lives in your heart now.',
      source: { type: 'raid', raid: 'controlDevil' }, active: null, passive: { atkPct: 0.3, lifesteal: 0.08, hpPct: 0.15, critMult: 0.3, devourBonus: 0.1 }, slottable: false,
      upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: ['Devils'], restrictions: ['Raid-exclusive'] }),
    bloodHammer: base({ id: 'bloodHammer', name: 'Blood Fiend: Blood Hammer', rarity: 'unique', category: 'physical', element: 'physical', dungeonOnly: 'eternityHotel',
      description: 'Dungeon secret (The Eternity Hotel, floor 40). Power\'s trick: shape your own blood into a giant hammer. She says she invented it. She also says she is the greatest.',
      source: { type: 'dungeon', dungeon: 'eternityHotel' }, active: { kind: 'damage', cost: 24, cooldown: 9, mult: 6, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt', 'recoil'] },
      passive: { lifesteal: 0.04 }, slottable: true, upgrade: { base: 1.5e11, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Dungeon secret', 'Costs 6% max HP (your own blood)'] })
  });

  Object.assign(MD.data.enemies, {
    zombieDevilHorde: { id: 'zombieDevilHorde', name: 'Zombie Devil\'s Horde', kind: 'beast', icon: '🧟', desc: 'Everyone in the yakuza warehouse became a zombie. Denji\'s first night as a hybrid.',
      hp: 28.5, atk: 4.27, def: 8, interval: 1.2, element: 'poison', xp: 3200, essence: 5200, affinity: { fire: 1.4, holy: 1.4 }, traits: {}, analysisRate: 10,
      absorb: { mana: 80, conditions: [], grants: [], items: { devilFlesh: [1, 1] } }, hidden: 'Burn them.' },
    leechDevil: { id: 'leechDevil', name: 'Leech Devil', kind: 'beast', icon: '🪱', desc: 'She drinks blood and wants revenge for the Bat Devil. People are afraid of leeches — a little.',
      hp: 23.8, atk: 2.38, def: 8, interval: 1.3, element: 'poison', xp: 3300, essence: 5300, affinity: { fire: 1.3 }, traits: { drain: { pct: 0.3 } }, analysisRate: 9,
      absorb: { mana: 90, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'leechBody', req: 10 }], items: { bloodVial: [1, 1] } }, hidden: 'She heals on your blood.' },
    eternityFlesh: { id: 'eternityFlesh', name: 'Eternity Devil (Flesh)', kind: 'beast', icon: '🏨', desc: 'The eighth floor of the hotel loops forever. Its walls are the Eternity Devil. It wants Denji.',
      hp: 28.5, atk: 2.85, def: 10, interval: 1.6, element: 'arcane', xp: 3400, essence: 5400, affinity: {}, traits: { regen: 0.006 }, analysisRate: 8,
      absorb: { mana: 90, conditions: [], grants: [], items: { devilFlesh: [1, 2] } }, hidden: 'It regenerates fast: burst it.' },
    curseDevil: { id: 'curseDevil', name: 'Curse Devil', kind: 'beast', icon: '📌', desc: 'Summoned by a contract. Three stabs with its nail and you are dead — unless it stabs its contractor first.',
      hp: 33.2, atk: 4.75, def: 9, interval: 1.5, element: 'arcane', xp: 3500, essence: 5500, affinity: { holy: 1.3 }, traits: { curse: { chance: 0.3, limit: 3 } }, analysisRate: 8,
      absorb: NEVER('A contract devil. Great Sage copies the contract instead.'), copy: { ability: 'curseContract', analysis: 100 }, drops: [{ item: 'cursedNail', chance: 0.4 }], hidden: 'Three curse marks kill you. Curse resistance.' },
    katanaMan: { id: 'katanaMan', name: 'Katana Man', kind: 'sapient', icon: '🗡', desc: 'A Samurai Sword hybrid. He wants revenge for his grandfather — the yakuza Denji killed. His draw is very fast.',
      hp: 19, atk: 2.38, def: 10, interval: 1.0, element: 'physical', xp: 3600, essence: 5600, affinity: {}, traits: { firstStrike: true, charge: { name: 'Quick Draw', every: 3, windup: 1.4, mult: 3.4 } }, analysisRate: 8,
      absorb: NEVER('A hybrid. Great Sage copies his draw.'), copy: { ability: 'quickDraw', analysis: 100 }, drops: [{ item: 'fiendHorn', chance: 0.3 }], hidden: 'Very short wind-up: interrupt early.' },
    violenceFiend: { id: 'violenceFiend', name: 'Violence Fiend', kind: 'sapient', icon: '😷', desc: 'He wears a mask that keeps his strength down. Ask him nicely and he keeps it on.',
      hp: 28.5, atk: 2.38, def: 12, interval: 1.5, element: 'physical', xp: 3700, essence: 5800, affinity: {}, traits: { enrage: { below: 0.5, atkMult: 1.7, speedMult: 1.2 } }, analysisRate: 8,
      absorb: NEVER('A fiend with a good heart.'), drops: [{ item: 'fiendHorn', chance: 0.6 }], hidden: 'Below half HP, the mask comes off.' },
    sharkFiend: { id: 'sharkFiend', name: 'Beam (Shark Fiend)', kind: 'sapient', icon: '🦈', desc: 'A Shark fiend who swims through concrete. He is the Chainsaw Man\'s biggest fan.',
      hp: 23.8, atk: 3.32, def: 9, interval: 1.0, element: 'water', xp: 3700, essence: 5800, affinity: { lightning: 1.4 }, traits: { evasion: 0.2 }, analysisRate: 9,
      absorb: NEVER('A fiend — and a big fan.'), copy: { ability: 'sharkDash', analysis: 100 }, drops: [{ item: 'fiendHorn', chance: 0.4 }], hidden: 'Evasive; weak to lightning.' },
    reze: { id: 'reze', name: 'Reze (Bomb Hybrid)', kind: 'sapient', icon: '💣', boss: true, desc: 'Boss. The girl from the café in the rain. Pull the pin in her neck and she becomes a bomb. She would have liked to go to school.',
      hp: 33.2, atk: 1.9, def: 13, interval: 1.2, element: 'fire', xp: 120000, essence: 700000, affinity: { water: 1.3 }, traits: { possession: { times: 1, hpPct: 0.4 }, charge: { name: 'Pin Pull', every: 4, windup: 2.4, mult: 5.5 } }, analysisRate: 5,
      absorb: NEVER('A hybrid. Pochita would eat her; Predator will not.'), drops: [{ item: 'devilFlesh', chance: 1, n: 4 }], hidden: 'Comes back once unless fully analysed. Interrupt the pin. Water helps.' },
    // Hell (secret zone)
    darknessDevil: { id: 'darknessDevil', name: 'The Darkness Devil', kind: 'beast', icon: '🌑', desc: 'A Primal Devil — a fear older than humanity, one that has never died. In Hell, it simply happens to you.',
      hp: 28.5, atk: 2.85, def: 12, interval: 1.4, element: 'arcane', xp: 4000, essence: 6400, affinity: { holy: 1.3 }, traits: { unseen: true, fearAura: { every: 4, dur: 1.6 } }, analysisRate: 7,
      absorb: NEVER('A Primal Devil. Great Sage copies the fear.'), copy: { ability: 'darknessFear', analysis: 100 }, drops: [{ item: 'devilFlesh', chance: 0.6 }], hidden: 'Unseen attacks; fear aura.' },
    hellAstronaut: { id: 'hellAstronaut', name: 'Hell\'s Astronauts', kind: 'sapient', icon: '🧑‍🚀', desc: 'Astronauts, arranged in a line, without arms. The Darkness Devil\'s idea of a door. Do not look too closely.',
      hp: 28.5, atk: 3.32, def: 10, interval: 1.4, element: 'arcane', xp: 3900, essence: 6200, affinity: {}, traits: { fearAura: { every: 5, dur: 1.2 } }, analysisRate: 8,
      absorb: { mana: 100, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { devilFlesh: [1, 2] } }, hidden: 'Fear aura: mind protection.' },
    // Raids
    gunFleshRaid: { id: 'gunFleshRaid', name: 'Gun Devil Flesh', kind: 'beast', icon: '🔫', raid: true, desc: 'Pieces of the Gun Devil, pulling back towards the body.', hp: 19, atk: 1.9, def: 10, interval: 1.1, element: 'physical', xp: 5000, essence: 8000, affinity: {}, traits: { regen: 0.008 }, analysisRate: 9, absorb: null, hidden: 'They regenerate.' },
    gunFiend: { id: 'gunFiend', name: 'The Gun Fiend', kind: 'sapient', icon: '🎯', raid: true, boss: true, desc: 'Someone you knew, now wearing the Gun Devil. Snowball fights, he remembers.', hp: 71.2, atk: 1.9, def: 13, interval: 0.9, element: 'physical', xp: 150000, essence: 900000, affinity: {}, traits: { charge: { name: 'Hail of Bullets', every: 4, windup: 2.2, mult: 6 } }, analysisRate: 5, absorb: null, hidden: 'Interrupt the hail. It hurts in more ways than one.' },
    gunDevilBoss: { id: 'gunDevilBoss', name: 'The Gun Devil', kind: 'beast', icon: '💥', raid: true, boss: true, desc: 'In five minutes it killed 1.2 million people. The whole world fears guns. It is very strong.',
      hp: 47.5, atk: 1.9, def: 15, interval: 0.8, element: 'physical', xp: 220000, essence: 1300000, affinity: {}, traits: { fearAura: { every: 5, dur: 1.4 }, deadline: { sec: 120, text: 'The Gun Devil reaches the city.' }, charge: { name: 'Massacre', every: 4, windup: 2.6, mult: 7.5 } }, analysisRate: 3, absorb: null,
      hidden: '120 seconds. Fear aura; interrupt the massacre.' },
    angelDevilRaid: { id: 'angelDevilRaid', name: 'Makima\'s Devils', kind: 'sapient', icon: '😇', raid: true, desc: 'The devils and fiends Makima controls — the Angel, the Spear, the Sword…', hp: 23.8, atk: 2.38, def: 11, interval: 1.2, element: 'holy', xp: 5000, essence: 8000, affinity: {}, traits: {}, analysisRate: 9, absorb: null, hidden: 'Controlled. Not their fault.' },
    makima: { id: 'makima', name: 'Makima, the Control Devil', kind: 'sapient', icon: '⛓', raid: true, boss: true, desc: 'She controls everyone she considers beneath her — which is everyone. Damage done to her is paid by a random Japanese citizen. She wants the Chainsaw Man.',
      hp: 33.2, atk: 1.9, def: 16, interval: 1.0, element: 'arcane', xp: 300000, essence: 1800000, affinity: {}, traits: { possession: { times: 2, hpPct: 0.3 }, fearAura: { every: 5, dur: 1.5 }, counter: { chance: 0.25, mult: 2 }, charge: { name: 'Bang', every: 4, windup: 2.4, mult: 7, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'She comes back twice unless fully analysed (the pact). Counters basic attacks; "Bang" erases your buffs — interrupt it. Fear aura.' }
  });

  MD.data.realms.chainsaw = {
    id: 'chainsaw', name: 'Chainsaw Man', order: 11, implemented: true, towerFrom: 130,
    tagline: 'Devils are born from human fears.',
    desc: 'Japan, with devils. Public Safety Devil Hunters make contracts and pay with their lives; a boy with a chainsaw in his heart just wants bread with jam.',
    unlock: [{ type: 'raid', raid: 'cosmicGarou' }],
    modifiers: [{ id: 'blood', name: 'Blood', desc: 'Hybrids live on blood: +10% lifesteal here and every win restores 10% of your HP. Contract skills from this world are strong — and have a price.' }],
    zones: [
      { id: 'tokyoAlleys', name: 'Tokyo Back Alleys', desc: 'A yakuza warehouse, a zombie devil, and the night a boy and his chainsaw dog died and came back.', mult: 1250,
        pool: [{ enemy: 'zombieDevilHorde', w: 3 }, { enemy: 'leechDevil', w: 2 }], killsToClear: 120, boss: null },
      { id: 'eternityFloor', name: 'The Eighth Floor', desc: 'A hotel floor that loops forever. The stairs lead back to the corridor. The corridor leads back to the stairs.', mult: 1320,
        pool: [{ enemy: 'eternityFlesh', w: 3 }, { enemy: 'curseDevil', w: 2 }], killsToClear: 130, boss: null },
      { id: 'safetyHQ', name: 'Public Safety, Division 4', desc: 'The attack on Division 4: hybrids, fiends and a man with a sword in his arm.', mult: 1400,
        pool: [{ enemy: 'katanaMan', w: 3 }, { enemy: 'violenceFiend', w: 2 }], killsToClear: 140, boss: null },
      { id: 'typhoonCity', name: 'The Café in the Rain', desc: 'A café during a storm. The girl behind the counter laughs at your jokes. Then the city explodes.', mult: 1480,
        pool: [{ enemy: 'sharkFiend', w: 3 }, { enemy: 'katanaMan', w: 2 }], killsToClear: 150, boss: 'reze' },
      { id: 'hell', name: 'Hell', desc: 'Doors in the sky, a field of flowers, and the Darkness Devil. Nobody comes back from here without losing an arm.', mult: 1450,
        secret: [{ type: 'analysis', enemy: 'eternityFlesh', value: 100 }], secretHint: 'Something outside the loop on the eighth floor was watching. (Fully analyse the Eternity Devil.)',
        pool: [{ enemy: 'darknessDevil', w: 2 }, { enemy: 'hellAstronaut', w: 3 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('chainsaw');
  MD.data.epSources.boss.reze = 26;

  Object.assign(MD.data.raids, {
    gunDevil: { id: 'gunDevil', realm: 'chainsaw', name: 'The Gun Devil', icon: '🔫',
      desc: 'Every piece of the Gun Devil wants to be whole again. The Gun Fiend comes first, wearing a face you know. Then the devil itself.',
      unlock: [{ type: 'boss', enemy: 'reze' }], key: 'gunFlesh', mult: 1550,
      phases: [
        { name: 'The Flesh', enemy: 'gunFleshRaid', waves: 4, briefing: 'Regenerating pieces of the devil.' },
        { name: 'The Gun Fiend', enemy: 'gunFiend', waves: 1, briefing: 'Interrupt the Hail of Bullets (×6).' },
        { name: 'The Gun Devil', enemy: 'gunDevilBoss', waves: 1, briefing: '120 seconds. Fear aura (mind protection). Interrupt the massacre (×7.5).' }
      ],
      exclusive: { abilities: ['foxContract'], equipment: ['akiSword'] },
      repeat: { items: { devilFlesh: [3, 5], bloodVial: [2, 3] }, fragments: 60 } },
    controlDevil: { id: 'controlDevil', realm: 'chainsaw', name: 'Makima', icon: '⛓',
      desc: 'Her devils first. Then Makima, who has a contract with the Prime Minister — and who has wanted the Chainsaw Man all along.',
      unlock: [{ type: 'raid', raid: 'gunDevil' }], key: 'makimaLeash', mult: 1700,
      phases: [
        { name: 'Makima\'s Devils', enemy: 'angelDevilRaid', waves: 3, briefing: 'Her controlled devils.' },
        { name: 'The Control Devil', enemy: 'makima', waves: 1, briefing: 'Two extra lives unless fully analysed. Counters basic attacks; "Bang" (×7) erases buffs — interrupt it. Fear aura.' }
      ],
      exclusive: { abilities: ['chainsawMan'], equipment: ['starterCord'] },
      repeat: { items: { fiendHorn: [2, 4], devilFlesh: [3, 5] }, fragments: 66 } }
  });

  MD.data.dungeons.eternityHotel = { id: 'eternityHotel', realm: 'chainsaw', name: 'The Eternity Hotel', icon: '🏨',
    desc: 'The hotel where the eighth floor never ends. Every floor is the eighth floor. Every floor is a little worse.',
    unlock: [{ type: 'boss', enemy: 'reze' }], baseMult: 1300, growth: 1.05, relic: 'publicSafetyBadge',
    secret: { floor: 40, ability: 'bloodHammer', hint: 'Somebody very loud left a puddle of blood shaped like a hammer.' },
    deep: { floor: 100, equip: 'pochitaHeart', hint: 'At the very bottom of the loop, something small and orange is wagging its tail.' } };

  Object.assign(MD.data.equipment, {
    devilHunterCoat: { id: 'devilHunterCoat', name: 'Devil Hunter\'s Suit', slot: 'armor', rarity: 'legend', realm: 'chainsaw', source: 'craft',
      desc: 'Public Safety\'s black suit and tie. Devils find it intimidating; so do landlords.', mods: { hpPct: 0.3, defPct: 0.2, fearResist: 0.2 } },
    jamBread: { id: 'jamBread', name: 'Bread with Jam', slot: 'accessory', rarity: 'unique', realm: 'chainsaw', source: 'craft',
      desc: 'Denji\'s dream: bread with jam, every day. Simple pleasures make you strong.', mods: { regenPct: 0.004, xpPct: 0.15, essencePct: 0.1 } },
    akiSword: { id: 'akiSword', name: 'Aki\'s Cursed Sword', slot: 'weapon', rarity: 'god', realm: 'chainsaw', source: 'raid', raidOnly: 'gunDevil',
      desc: 'Raid-exclusive. The sword with the Curse Devil\'s nail in its blade. Three cuts and anything dies.', mods: { atkPct: 0.45, crit: 0.08, critMult: 0.4 } },
    starterCord: { id: 'starterCord', name: 'Chainsaw Starter Cord', slot: 'artifact', rarity: 'god', realm: 'chainsaw', source: 'raid', raidOnly: 'controlDevil',
      desc: 'Raid-exclusive. Pull it. VRRRRRRM. Somewhere, a small devil dog answers: WOOF.', mods: { atkPct: 0.3, dmgPct: 0.2, lifesteal: 0.05 } },
    publicSafetyBadge: { id: 'publicSafetyBadge', name: 'Public Safety Badge', slot: 'accessory', rarity: 'legend', realm: 'chainsaw', source: 'dungeon', dungeonOnly: 'eternityHotel',
      desc: 'Dungeon relic (The Eternity Hotel). Devil Hunter, Division 4. The pay is bad; the bonuses are good.', mods: { essencePct: 0.2, bossDmgPct: 0.1, hpPct: 0.1 } },
    pochitaHeart: { id: 'pochitaHeart', noAbsorb: 'Pochita is a devil with a heart of his own. Predator does not eat friends.', name: 'Pochita', slot: 'artifact', rarity: 'god', realm: 'chainsaw', source: 'dungeon', dungeonOnly: 'eternityHotel',
      desc: 'Dungeon secret (The Eternity Hotel, floor 100). A small orange devil dog with a chainsaw on his head. In exchange for your dream, he will be your heart.', mods: { atkPct: 0.35, hpPct: 0.35, regenPct: 0.005, lifesteal: 0.05 } }
  });
  Object.assign(MD.data.recipes, {
    gunFlesh: { out: { item: 'gunFlesh' }, cost: { devilFlesh: 18, fiendHorn: 6, essence: 1.5e11 }, discover: [{ type: 'boss', enemy: 'reze' }] },
    makimaLeash: { out: { item: 'makimaLeash' }, cost: { devilFlesh: 24, cursedNail: 8, essence: 2.5e11 }, discover: [{ type: 'raid', raid: 'gunDevil' }] },
    devilHunterCoat: { out: { equip: 'devilHunterCoat' }, cost: { devilFlesh: 12, fiendHorn: 6, essence: 4e11 }, discover: [{ type: 'realm', realm: 'chainsaw' }] },
    jamBread: { out: { equip: 'jamBread' }, cost: { bloodVial: 6, devilFlesh: 6, essence: 3e11 }, discover: [{ type: 'analysis', enemy: 'zombieDevilHorde', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    bloodTransfusion: { id: 'bloodTransfusion', name: 'Blood Transfusion', group: 'material', realm: 'chainsaw', desc: 'A hybrid needs blood. You have vials.',
      cost: { item: 'bloodVial', base: 3, growth: 1.225 }, perLevel: { lifesteal: 0.005, hpPct: 0.02 }, maxLevel: 30 },
    devilMeat: { id: 'devilMeat', name: 'Devil Meat', group: 'material', realm: 'chainsaw', desc: 'Public Safety does not recommend it. Predator does.',
      cost: { item: 'devilFlesh', base: 3, growth: 1.12 }, perLevel: { atkPct: 0.03, devourBonus: 0.005 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    devilHunting: { id: 'devilHunting', name: 'Devil Hunting', group: 'realm', realm: 'chainsaw', sage: 16, cost: 4e6, time: 3600, req: ['deerLogicStudy'], needs: [{ type: 'realm', realm: 'chainsaw' }], mods: { dmgPct: 0.05, fearResist: 0.1, mindProtection: 1 },
      desc: 'Chainsaw Man. Public Safety\'s field manual, memorised by Great Sage: +5% damage, +10% fear resistance and mind protection everywhere.' },
    fearTheory: { id: 'fearTheory', name: 'Fear Theory', group: 'repeat', realm: 'chainsaw', sage: 16, cost: 5e6, time: 2400, req: ['devilHunting'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { dmgPct: 0.02, lifesteal: 0.002 },
      desc: 'Repeatable (Chainsaw Man). The more a name is feared, the stronger its devil — so make yours feared: +2% damage and +0.2% lifesteal per level.' }
  });
  MD.data.techNodes.chainsawMod = { name: 'Chainsaw Modification', icon: '⛓', tier: 3, realms: ['chainsaw', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 150,
    cost: { research: 5e6, essence: 1e12, devilFlesh: 20, magisteelAlloy: 10 }, out: { mods: { atkPct: 0.05, critMult: 0.1 } },
    desc: 'Magisteel chains, devil-flesh drive: a chainsaw that never dulls. +5% ATK and +0.1× crit damage, permanently.' };
  MD.data.caravanRoutes.chainsaw = { name: 'Tokyo', icon: '⛓', min: 140, risk: 0.26, danger: 'a devil born of road accidents' };
  for (const it of ['devilFlesh', 'bloodVial', 'fiendHorn', 'cursedNail']) MD.data.tradeGoods[it] = { realm: 'chainsaw', base: 8e11 };
  Object.assign(MD.data.ingredients, { devilFlesh: 'spicy', bloodVial: 'hearty', fiendHorn: 'cursed' });
})(window.MD);

/* data/eminence.js — the realm The Eminence in Shadow (pure data). Lore: Daisuke Aizawa's light novels.
   Cid Kagenou wants to be the mastermind who works from the shadows. He made up a secret enemy, the Cult of Diablos,
   for Shadow Garden to fight. The Cult turned out to be real: the twelve Knights of the Round take Drops of Diablos to
   stay young, the Children are its trained killers, the Possession curses elves. The Seven Shadows (Alpha … Eta) wear
   slime bodysuits; Gamma funds everything through Mitsugoshi. Realm rule "Shadow Garden": every fight opens with a strike
   from the shadows, and bosses take +25% damage. New trait `diablosDrop`: once, below a threshold, the enemy drinks a
   Drop of Diablos and heals — unless it is stunned at that moment, then the vial breaks. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  Object.assign(MD.data.items, {
    slimeGel: { id: 'slimeGel', name: 'Shadow Garden Slime', icon: '🫧', desc: 'The slime Shadow Garden makes its bodysuits and swords from. You feel a bit judged by it.' },
    diablosDrop: { id: 'diablosDrop', name: 'Drop of Diablos', icon: '🩸', desc: 'The Cult\'s elixir of youth, made from the demon\'s blood. The Knights of the Round get one a year.' },
    cultInsignia: { id: 'cultInsignia', name: 'Cult Insignia', icon: '🔱', desc: 'The mark of the Cult of Diablos. Cid still thinks he invented it.' },
    mitsugoshiNote: { id: 'mitsugoshiNote', name: 'Mitsugoshi Banknote', icon: '💴', desc: 'Money from Mitsugoshi, Gamma\'s company. Chocolate and ballpoint pens did this.' },
    sanctuaryKey: { id: 'sanctuaryKey', name: 'Sanctuary Pass', icon: '🗝', desc: 'Raid key: the way into the Sanctuary\'s core. Consumed on entry.' },
    roundsSummons: { id: 'roundsSummons', name: 'Summons of the Rounds', icon: '📜', desc: 'Raid key: the Knights of the Round are gathering. Shadow is invited. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    childrenTraining: base({ id: 'childrenTraining', name: 'Children\'s Training', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'The Cult raises the Children as killers from birth. Great Sage copied the drill without the childhood.',
      source: { type: 'copy', enemy: 'secondChild' }, active: { kind: 'damage', cost: 16, cooldown: 6, mult: 1.6, hits: 3, element: 'physical', statuses: [{ id: 'weaken', dur: 3 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 2.5e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    possession: base({ id: 'possession', name: 'Possession', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed the curse that rots elves from the inside. On a slime it just makes you stronger. Probably.',
      source: { type: 'absorb', enemy: 'possessedElf' }, active: null, passive: { atkPct: 0.08, hpPct: 0.06, resist: { arcane: 0.1 } }, slottable: false,
      upgrade: { base: 2.5e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    bloodQueen: base({ id: 'bloodQueen', name: 'Blood Queen\'s Thirst', rarity: 'unique', category: 'passive', element: null,
      description: 'Elizabeth\'s blood, analysed. You heal from what you hit, and you are a little more dramatic about it.',
      source: { type: 'copy', enemy: 'elizabeth' }, active: null, passive: { lifesteal: 0.06, regenPct: 0.004, critMult: 0.15 }, slottable: false,
      upgrade: { base: 8e11, growth: 1.6, maxLevel: 10 }, counters: ['Attrition'], restrictions: [] }),
    roundsBlade: base({ id: 'roundsBlade', name: 'Blade of the Rounds', rarity: 'unique', category: 'physical', element: 'arcane',
      description: 'Mordred\'s sword style, copied. A Knight of the Round has had centuries to practise; you had one fight.',
      source: { type: 'copy', enemy: 'mordred' }, active: { kind: 'damage', cost: 24, cooldown: 9, mult: 3.4, hits: 2, pierce: 0.3, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 5 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 8e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks', 'Armour'], restrictions: [] }),
    recoveryAtomic: base({ id: 'recoveryAtomic', name: 'Recovery Atomic', rarity: 'unique', category: 'defensive', element: 'arcane',
      description: 'Raid-exclusive. The gentle version of the atomic: a blue-violet light that undoes curses and wounds. Shadow uses it to fix things. He calls it a side effect.',
      source: { type: 'raid', raid: 'sanctuary' }, active: { kind: 'defend', cost: 30, cooldown: 18, mult: 0, heal: 0.3, element: 'arcane', statuses: [], selfStatuses: [{ id: 'evade', dur: 3 }], tags: [] },
      passive: { regenPct: 0.004, resist: { arcane: 0.15 } }, slottable: true, upgrade: { base: 1.2e12, growth: 1.6, maxLevel: 10 }, counters: ['Curses', 'Attrition'], restrictions: ['Raid-exclusive'] }),
    iAmAtomic: base({ id: 'iAmAtomic', name: 'I Am Atomic', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. "I am… atomic." Everything in the blast turns to atoms. The line took Cid two lifetimes to rehearse.',
      source: { type: 'raid', raid: 'roundsTable' }, active: { kind: 'damage', cost: 80, cooldown: 90, mult: 30, pierce: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'exhausted', dur: 4 }], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 2e12, growth: 1.7, maxLevel: 10 }, counters: ['Barriers', 'Bosses with huge health'], restrictions: ['Raid-exclusive', 'Exhausted afterwards'] }),
    mundaneMann: base({ id: 'mundaneMann', name: 'Mundane Mann', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'cultLabs',
      description: 'Dungeon secret (The Cult\'s Laboratories, floor 40). Gamma\'s slime makeup gives you a forgettable face. Heavy armour; unnaturally fast. Nobody suspects a thing.',
      source: { type: 'dungeon', dungeon: 'cultLabs' }, active: null, passive: { defPct: 0.15, speedPct: 0.12, playerEvasion: 0.05 }, slottable: false,
      upgrade: { base: 1.2e12, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Dungeon secret'] })
  });

  const drop = { diablosDrop: { below: 0.35, heal: 0.35 } };
  Object.assign(MD.data.enemies, {
    cultAssassin: { id: 'cultAssassin', name: 'Cult Assassin', kind: 'sapient', icon: '🗡', desc: 'The Cult sends assassins after Princess Alexia. They did not expect a nameless student to be in the way.',
      hp: 15.6, atk: 1.56, def: 9, interval: 1.1, element: 'physical', xp: 15000, essence: 26000, affinity: {}, traits: { evasion: 0.08, charge: { name: 'Throat Cut', every: 4, windup: 1.8, mult: 3.4 } }, analysisRate: 9,
      absorb: NEVER('A person.'), drops: [{ item: 'cultInsignia', chance: 0.6 }], hidden: 'Evasive. Interrupt the throat cut.' },
    fakeShadowGarden: { id: 'fakeShadowGarden', name: 'Fake Shadow Garden', kind: 'sapient', icon: '🎭', desc: 'Cult agents in black bodysuits, pretending to be Shadow Garden. Shadow Garden is not amused.',
      hp: 15.6, atk: 1.56, def: 9, interval: 1.2, element: 'arcane', xp: 15000, essence: 26000, affinity: {}, traits: {}, analysisRate: 10,
      absorb: NEVER('A person.'), drops: [{ item: 'cultInsignia', chance: 0.5 }, { item: 'slimeGel', chance: 0.2 }], hidden: 'No tricks. Just bad cosplay.' },
    possessedElf: { id: 'possessedElf', name: 'Possessed', kind: 'beast', icon: '🧝', desc: 'An elf whose body is rotting from the Possession — Diablos\'s curse. The Cult hunts them; Shadow Garden saves them.',
      hp: 15.9, atk: 1.59, def: 9, interval: 1.2, element: 'arcane', xp: 15300, essence: 26400, affinity: { holy: 1.3 }, traits: { regen: 0.002, enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 150, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'possession', req: 10 }], items: { slimeGel: [0, 1] } }, hidden: 'Regenerates; enrages below 40%.' },
    secondChild: { id: 'secondChild', name: 'Second Child', kind: 'sapient', icon: '🥷', desc: 'One of the Cult\'s Children, raised to kill. The Second Children are the better ones. They drink Drops of Diablos.',
      hp: 15.6, atk: 1.56, def: 9, interval: 1.0, element: 'physical', xp: 15500, essence: 26800, affinity: {}, traits: Object.assign({ evasion: 0.1 }, drop), analysisRate: 8,
      absorb: NEVER('A person.'), copy: { ability: 'childrenTraining', analysis: 100 }, drops: [{ item: 'diablosDrop', chance: 0.3 }], hidden: 'Drinks a Drop of Diablos below 35%: stun it then.' },
    olivierMemory: { id: 'olivierMemory', name: 'Memory of a Hero', kind: 'spirit', icon: '⚔', desc: 'The Sanctuary keeps the memories of heroes. This one still fights for whoever holds the core.',
      hp: 15.6, atk: 1.56, def: 10, interval: 1.1, element: 'holy', xp: 15600, essence: 27000, affinity: {}, traits: { counter: { chance: 0.1, mult: 1.6 }, charge: { name: 'Hero\'s Strike', every: 4, windup: 2.0, mult: 3.6 } }, analysisRate: 8,
      absorb: { mana: 150, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { slimeGel: [1, 1] } }, hidden: 'Counters basic attacks.' },
    orianaGuard: { id: 'orianaGuard', name: 'Oriana Royal Guard', kind: 'sapient', icon: '🛡', desc: 'Guards of the Oriana palace, now taking orders from the Cult\'s man, Duke Doem.',
      hp: 15.6, atk: 1.56, def: 10, interval: 1.3, element: 'physical', xp: 15800, essence: 27400, affinity: {}, traits: { charge: { name: 'Halberd Sweep', every: 3, windup: 2.0, mult: 3.2 } }, analysisRate: 8,
      absorb: NEVER('A guard.'), drops: [{ item: 'mitsugoshiNote', chance: 0.4 }], hidden: 'Interrupt the sweep.' },
    lawlessThug: { id: 'lawlessThug', name: 'Lawless City Thug', kind: 'sapient', icon: '🔪', desc: 'The Lawless City belongs to no kingdom. Its thugs belong to whoever pays.',
      hp: 15.6, atk: 1.56, def: 9, interval: 1.0, element: 'physical', xp: 16000, essence: 27800, affinity: {}, traits: { thief: { pct: 0.02 } }, analysisRate: 9,
      absorb: NEVER('A person.'), drops: [{ item: 'mitsugoshiNote', chance: 0.6 }], hidden: 'Thief.' },
    ghoul: { id: 'ghoul', name: 'Ghoul', kind: 'undead', icon: '🧟', desc: 'The Blood Queen\'s thralls. Recovery Atomic could make them human again. You will have to make do with fists.',
      hp: 16.5, atk: 1.65, def: 9, interval: 1.2, element: 'arcane', xp: 16000, essence: 27800, affinity: { holy: 1.5, fire: 1.2 }, traits: { drain: { pct: 0.08 } }, analysisRate: 9,
      absorb: { mana: 150, conditions: [], grants: [], items: { diablosDrop: [0, 1] } }, hidden: 'Drains your HP; holy hurts.' },
    mordred: { id: 'mordred', name: 'Mordred of the Rounds', kind: 'sapient', icon: '🗡', boss: true, desc: 'Boss. A Knight of the Round, centuries old on Drops of Diablos. He came to the Lawless City for the Blood Queen. He found Shadow.',
      hp: 16.1, atk: 1.61, def: 12, interval: 1.0, element: 'arcane', xp: 500000, essence: 3200000, affinity: {}, traits: Object.assign({ evasion: 0.12, counter: { chance: 0.2, mult: 1.8 }, charge: { name: 'Round Table Strike', every: 4, windup: 2.2, mult: 6.5 } }, { diablosDrop: { below: 0.35, heal: 0.4 } }), analysisRate: 4,
      absorb: NEVER('A Knight of the Round.'), copy: { ability: 'roundsBlade', analysis: 100 }, drops: [{ item: 'diablosDrop', chance: 1, n: 3 }], hidden: 'Drinks a Drop of Diablos below 35% (stun him then). Counters basic attacks.' },
    // The Crimson Tower (secret zone)
    elizabeth: { id: 'elizabeth', name: 'Elizabeth, the Blood Queen', kind: 'undead', icon: '🩸', desc: 'An ancient vampire queen, woken in the Crimson Tower on the night of the red moon. Hungry.',
      hp: 15.8, atk: 1.58, def: 10, interval: 1.1, element: 'arcane', xp: 17000, essence: 29000, affinity: { holy: 1.4 }, traits: { regen: 0.001, fearAura: { every: 6, dur: 1.0 } }, analysisRate: 6,
      absorb: NEVER('A queen.'), copy: { ability: 'bloodQueen', analysis: 100 }, hidden: 'Regenerates; fear aura.' },
    crimsonBat: { id: 'crimsonBat', name: 'Crimson Familiar', kind: 'beast', icon: '🦇', desc: 'A swarm of bats with the red moon in their eyes.',
      hp: 15.6, atk: 1.56, def: 8, interval: 0.8, element: 'arcane', xp: 16500, essence: 28400, affinity: { holy: 1.3 }, traits: { evasion: 0.2 }, analysisRate: 9,
      absorb: { mana: 150, conditions: [], grants: [], items: { diablosDrop: [0, 1] } }, hidden: 'Very evasive.' },
    // Raids
    sanctuaryMemory: { id: 'sanctuaryMemory', name: 'Sanctuary Wraith', kind: 'spirit', icon: '👻', raid: true, desc: 'Memories the Sanctuary keeps, sent against intruders.', hp: 20.7, atk: 2.07, def: 10, interval: 1.1, element: 'holy', xp: 20000, essence: 36000, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 9, absorb: null, hidden: 'Counters basic attacks.' },
    nelson: { id: 'nelson', name: 'Archbishop Nelson', kind: 'sapient', icon: '⛪', raid: true, boss: true, desc: 'The Cult\'s archbishop in Lindwurm. Inside the Sanctuary, he controls its core and every hero it remembers.',
      hp: 23.7, atk: 2.37, def: 14, interval: 1.2, element: 'holy', xp: 700000, essence: 4800000, affinity: {}, traits: { barrier: { minMult: 3 }, possession: { times: 1, hpPct: 0.5 }, charge: { name: 'Memory of Olivier', every: 4, windup: 2.6, mult: 7.5 } }, analysisRate: 3, absorb: null,
      hidden: 'Barrier (×3 hit). Summons a hero\'s memory once (a second life) unless fully analysed. Interrupt the memory.' },
    roundsKnight: { id: 'roundsKnight', name: 'Knight of the Round', kind: 'sapient', icon: '⚜', raid: true, desc: 'Twelve seats. Drops of Diablos every year. A lot of arrogance.', hp: 18.8, atk: 1.88, def: 10, interval: 1.0, element: 'arcane', xp: 22000, essence: 40000, affinity: {}, traits: Object.assign({ evasion: 0.1 }, drop), analysisRate: 8, absorb: null, hidden: 'Drinks a Drop of Diablos below 35%.' },
    fenrir: { id: 'fenrir', name: 'Fenrir of the Rounds', kind: 'sapient', icon: '🐺', raid: true, boss: true, desc: 'One of the oldest Knights of the Round, and one of the strongest. He knows what Shadow is. He came anyway.',
      hp: 19.5, atk: 1.95, def: 14, interval: 1.0, element: 'arcane', xp: 1000000, essence: 7000000, affinity: {}, traits: { diablosDrop: { below: 0.35, heal: 0.5 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, counter: { chance: 0.15, mult: 2 }, charge: { name: 'Wolf of the Rounds', every: 4, windup: 2.6, mult: 8, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'Drinks a Drop of Diablos below 35% (stun him then). Counters basic attacks. Interrupt the charge or lose your buffs.' }
  });

  MD.data.realms.eminence = {
    id: 'eminence', name: 'The Eminence in Shadow', order: 15, implemented: true, towerFrom: 170,
    tagline: 'I am… atomic.',
    desc: 'A world where a boy who wanted to be the mastermind behind everything invented an evil cult to fight. The cult was real. Nobody has told him.',
    unlock: [{ type: 'raid', raid: 'zodyl' }],
    modifiers: [{ id: 'shadowGarden', name: 'Shadow Garden', desc: 'You work from the shadows: every fight opens with an ambush (next basic attack ×2.5), and bosses take +25% damage — the climax always goes your way. Cult fighters drink a Drop of Diablos when they are losing: stun them at that moment and the vial breaks.' }],
    zones: [
      { id: 'midgarAcademy', name: 'Midgar Academy', desc: 'A school for magic swordsmen. Cid is a perfectly average student here. Perfectly.', mult: 2550,
        pool: [{ enemy: 'cultAssassin', w: 3 }, { enemy: 'fakeShadowGarden', w: 2 }], killsToClear: 180, boss: null },
      { id: 'lindwurm', name: 'Lindwurm, the Holy Land', desc: 'A pilgrimage town around the Sanctuary, where the Goddess\'s Trial is held.', mult: 2600,
        pool: [{ enemy: 'possessedElf', w: 3 }, { enemy: 'olivierMemory', w: 2 }], killsToClear: 190, boss: null },
      { id: 'oriana', name: 'The Oriana Kingdom', desc: 'The kingdom of art, where Princess Rose\'s wedding is a Cult coup in a nice dress.', mult: 2650,
        pool: [{ enemy: 'orianaGuard', w: 3 }, { enemy: 'secondChild', w: 2 }], killsToClear: 200, boss: null },
      { id: 'lawlessCity', name: 'The Lawless City', desc: 'A city that belongs to no kingdom, under a red moon. A Knight of the Round is here.', mult: 2750,
        pool: [{ enemy: 'lawlessThug', w: 2 }, { enemy: 'ghoul', w: 2 }, { enemy: 'secondChild', w: 1 }], killsToClear: 210, boss: 'mordred' },
      { id: 'crimsonTower', name: 'The Crimson Tower', desc: 'The Blood Queen\'s tower in the Lawless City. On the night of the red moon, she wakes.', mult: 2700,
        secret: [{ type: 'analysis', enemy: 'ghoul', value: 100 }], secretHint: 'The ghouls all walk towards the same red tower. (Fully analyse a Ghoul.)',
        pool: [{ enemy: 'elizabeth', w: 2 }, { enemy: 'crimsonBat', w: 3 }], killsToClear: 100, boss: null }
    ]
  };
  MD.data.realmOrder.push('eminence');
  MD.data.epSources.boss.mordred = 34;

  Object.assign(MD.data.raids, {
    sanctuary: { id: 'sanctuary', realm: 'eminence', name: 'The Sanctuary', icon: '⛪',
      desc: 'Under Lindwurm lies the Sanctuary, which keeps the memories of heroes — and a Witch of Calamity sealed in red. Archbishop Nelson holds its core.',
      unlock: [{ type: 'boss', enemy: 'mordred' }], key: 'sanctuaryKey', mult: 2900,
      phases: [
        { name: 'The Memories', enemy: 'sanctuaryMemory', waves: 4, briefing: 'Wraiths of heroes: they counter basic attacks.' },
        { name: 'Archbishop Nelson', enemy: 'nelson', waves: 1, briefing: 'Barrier: break it with a ×3 hit. He calls a hero\'s memory once unless fully analysed.' }
      ],
      exclusive: { abilities: ['recoveryAtomic'], equipment: ['oliviersSword'] },
      repeat: { items: { slimeGel: [3, 5], cultInsignia: [3, 5] }, fragments: 96 } },
    roundsTable: { id: 'roundsTable', realm: 'eminence', name: 'The Knights of the Round', icon: '⚜',
      desc: 'The Rounds gather to deal with Shadow Garden. Shadow walks in through the front door, in a long coat, at exactly the right moment.',
      unlock: [{ type: 'raid', raid: 'sanctuary' }], key: 'roundsSummons', mult: 2950,
      phases: [
        { name: 'The Twelve Seats', enemy: 'roundsKnight', waves: 3, briefing: 'Knights drink a Drop of Diablos when losing: stun them then.' },
        { name: 'Fenrir of the Rounds', enemy: 'fenrir', waves: 1, briefing: 'Drop of Diablos below 35% (heals half). Counters basic attacks. Interrupt the Wolf or lose your buffs.' }
      ],
      exclusive: { abilities: ['iAmAtomic'], equipment: ['shadowCoat'] },
      repeat: { items: { diablosDrop: [3, 5], mitsugoshiNote: [4, 6] }, fragments: 104 } }
  });

  MD.data.dungeons.cultLabs = { id: 'cultLabs', realm: 'eminence', name: 'The Cult\'s Laboratories', icon: '🧪',
    desc: 'Secret Cult facilities where the Children are made and Drops of Diablos are brewed. Shadow Garden burns them one by one.',
    unlock: [{ type: 'boss', enemy: 'mordred' }], baseMult: 2600, growth: 1.05, relic: 'mitsugoshiCard',
    secret: { floor: 40, ability: 'mundaneMann', hint: 'A locker with a heavy suit of armour and a jar of slime makeup. Someone was planning a disguise.' },
    deep: { floor: 100, equip: 'slimeSword', hint: 'At the bottom: a puddle of black slime that becomes a sword when you reach for it.' } };

  Object.assign(MD.data.equipment, {
    slimeBodysuit: { id: 'slimeBodysuit', name: 'Slime Bodysuit', slot: 'armor', rarity: 'legend', realm: 'eminence', source: 'craft',
      desc: 'Shadow Garden\'s uniform: black slime that moves with you and turns magic into strength.', mods: { hpPct: 0.3, defPct: 0.15, speedPct: 0.08 } },
    seventhShadowRing: { id: 'seventhShadowRing', name: 'Seven Shadows\' Signet', slot: 'accessory', rarity: 'legend', realm: 'eminence', source: 'craft',
      desc: 'Alpha, Beta, Gamma, Delta, Epsilon, Zeta, Eta. Each name is engraved. You are not sure who made you an honorary member. On the inside, smaller: we are SHADOW GARDEN.', mods: { atkPct: 0.15, crit: 0.05, bossDmgPct: 0.1 } },
    oliviersSword: { id: 'oliviersSword', name: 'Olivier\'s Sword', slot: 'weapon', rarity: 'god', realm: 'eminence', source: 'raid', raidOnly: 'sanctuary',
      desc: 'Raid-exclusive. The sword of the hero who cut off Diablos\'s left arm. The Sanctuary kept it. You are taking it.', mods: { atkPct: 0.45, bossDmgPct: 0.2, resist: { arcane: 0.2 } } },
    shadowCoat: { id: 'shadowCoat', name: 'Shadow\'s Long Coat', slot: 'armor', rarity: 'god', realm: 'eminence', source: 'raid', raidOnly: 'roundsTable',
      desc: 'Raid-exclusive. Black, long, dramatic. The coat of someone who arrives at exactly the right moment.', mods: { hpPct: 0.4, defPct: 0.25, crit: 0.06, critMult: 0.3 } },
    mitsugoshiCard: { id: 'mitsugoshiCard', name: 'Mitsugoshi Black Card', slot: 'accessory', rarity: 'legend', realm: 'eminence', source: 'dungeon', dungeonOnly: 'cultLabs',
      desc: 'Dungeon relic (The Cult\'s Laboratories). Gamma\'s company pays for everything. Now it pays for you.', mods: { essencePct: 0.25, materialPct: 0.15 } },
    slimeSword: { id: 'slimeSword', name: 'Shadow\'s Slime Sword', slot: 'weapon', rarity: 'god', realm: 'eminence', source: 'dungeon', dungeonOnly: 'cultLabs',
      desc: 'Dungeon secret (The Cult\'s Laboratories, floor 100). Black slime shaped into a blade by sheer chuunibyou. It is a sword, a whip, and a statement.', mods: { atkPct: 0.55, crit: 0.08, critMult: 0.5, abilityDmgPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    sanctuaryKey: { out: { item: 'sanctuaryKey' }, cost: { cultInsignia: 20, slimeGel: 12, essence: 2e12 }, discover: [{ type: 'boss', enemy: 'mordred' }] },
    roundsSummons: { out: { item: 'roundsSummons' }, cost: { diablosDrop: 20, cultInsignia: 14, essence: 4e12 }, discover: [{ type: 'raid', raid: 'sanctuary' }] },
    slimeBodysuit: { out: { equip: 'slimeBodysuit' }, cost: { slimeGel: 18, cultInsignia: 6, essence: 8e13 }, discover: [{ type: 'realm', realm: 'eminence' }] },
    seventhShadowRing: { out: { equip: 'seventhShadowRing' }, cost: { mitsugoshiNote: 16, diablosDrop: 6, essence: 1e14 }, discover: [{ type: 'analysis', enemy: 'secondChild', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    slimeTailoring: { id: 'slimeTailoring', name: 'Slime Tailoring', group: 'material', realm: 'eminence', desc: 'Shadow Garden slime, cut to fit. It tightens when you need it to.',
      cost: { item: 'slimeGel', base: 3, growth: 1.12 }, perLevel: { defPct: 0.02, speedPct: 0.01 }, maxLevel: 60 },
    diablosDistillate: { id: 'diablosDistillate', name: 'Diablos Distillate', group: 'material', realm: 'eminence', desc: 'Eta purified the Cult\'s elixir. It still tastes like a demon.',
      cost: { item: 'diablosDrop', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.02, bossDmgPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    shadowGardenCodex: { id: 'shadowGardenCodex', name: 'Shadow Garden Codex', group: 'realm', realm: 'eminence', sage: 20, cost: 2e8, time: 3600, req: ['giverTraining'], needs: [{ type: 'realm', realm: 'eminence' }], mods: { bossDmgPct: 0.15, crit: 0.03 },
      desc: 'The Eminence in Shadow. Beta wrote down everything Shadow ever said. Most of it is nonsense; some of it is genius. +15% damage to bosses, +3% crit everywhere.' },
    mitsugoshiFinance: { id: 'mitsugoshiFinance', name: 'Mitsugoshi Finance', group: 'repeat', realm: 'eminence', sage: 20, cost: 2.2e8, time: 2400, req: ['shadowGardenCodex'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { essencePct: 0.04, bossDmgPct: 0.02 },
      desc: 'Repeatable (The Eminence in Shadow). Gamma reinvests everything: +4% Essence and +2% damage to bosses per level.' }
  });
  MD.data.techNodes.atomicTheory = { name: 'Atomic Theory', icon: '☢', tier: 3, realms: ['eminence', 'konosuba', 'overlord'], req: ['magisteelAlloy'], min: 190,
    cost: { research: 2e8, essence: 2e14, slimeGel: 20, magisteelAlloy: 12 }, out: { mods: { abilityDmgPct: 0.05, bossDmgPct: 0.05 } },
    desc: 'Megumin\'s Explosion, Overlord\'s super-tier magic and Shadow\'s atomic, compared. Kaijin draws diagrams. Permanent: stronger skills and bigger finales.' };
  MD.data.caravanRoutes.eminence = { name: 'Midgar', icon: '☢', min: 180, risk: 0.3, danger: 'Cult assassins' };
  for (const it of ['slimeGel', 'diablosDrop', 'cultInsignia', 'mitsugoshiNote']) MD.data.tradeGoods[it] = { realm: 'eminence', base: 1e14 };
  Object.assign(MD.data.ingredients, { diablosDrop: 'cursed', slimeGel: 'hearty', mitsugoshiNote: 'savory' });
})(window.MD);

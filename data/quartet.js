/* data/quartet.js — the secret realm Isekai Quartet (pure data). Lore: the chibi crossover anime (Studio Puyukai, Kadokawa).
   Mysterious red buttons pull the casts of KonoSuba, Overlord, Re:Zero and The Saga of Tanya the Evil into one school.
   Principal Kurt von Rudersdorf, homeroom teacher Roswaal L. Mathers, assistant teacher Erich von Rerugen. A talent show
   (Megumin explodes something), the class rep drawn by lot (Emilia; Ainz and Albedo as vice reps), a beach trip, Field Day
   with its cavalry battle (the teachers join; Tanya wins it for Class 2 wearing Destroyer's headband), Yunyun alone as Class 3,
   sneaking into the principal's office (giant toads), dodgeball, the Destroyer breaking out during the school festival and
   Aqua's God Blow ending it, while Class 2 performs Cinderella. In season 2 Naofumi transfers in.
   Realm rule "Band Together! Quartet": the four worlds share a classroom here. In the realm, every one of those four home worlds
   (KonoSuba, Overlord, Re:Zero, Youjo Senki) among the abilities in your loadout is +20% damage, counted from the second one
   (none: −20%); all four also give +30% XP and Essence. Logic: scripts/quartet.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.quartetConfig = { worlds: ['konosuba', 'overlord', 'rezero', 'youjo'], perWorld: 0.2, allFour: { xpPct: 0.3, essencePct: 0.3 } };

  Object.assign(MD.data.items, {
    redButton: { id: 'redButton', name: 'Mysterious Red Button', icon: '🔴', desc: 'It turned up in your pocket. It is red, it is round, and it very clearly wants to be pressed. Do not press it. (Carry one.)' },
    goldStar: { id: 'goldStar', name: 'Gold Star Sticker', icon: '⭐', desc: 'Roswaal hands them out for good behaviour. Kazuma has never received one. Demiurge has a drawer full.' },
    cafeteriaTicket: { id: 'cafeteriaTicket', name: 'Cafeteria Special Ticket', icon: '🎫', desc: 'For the legendary special menu. Visha worked three part-time jobs for one. It is a normal lunch. A big one.' },
    destroyerScrap: { id: 'destroyerScrap', name: 'Destroyer Scrap', icon: '⚙', desc: 'A piece of the Mobile Fortress Destroyer that dug itself out under the school. It is still trying to walk.' },
    fieldDayProgramme: { id: 'fieldDayProgramme', name: 'Field Day Programme', icon: '📋', desc: 'Raid key: Roswaal announces Field Day. Class 1 against Class 2 — and a cavalry battle at the end. Consumed on entry.' },
    detentionSlip: { id: 'detentionSlip', name: 'Detention Slip', icon: '📝', desc: 'Raid key: "See me after class." — R. L. Mathers. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    shamelessTactics: base({ id: 'shamelessTactics', name: 'Shameless Tactics', rarity: 'extra', category: 'passive', element: null,
      description: 'Kazuma\'s school strategy: steal the answers, steal the lunch, steal the win. Copied — he did not even notice. He would be proud.',
      source: { type: 'copy', enemy: 'kazumaQ' }, active: null, passive: { stealPct: 0.08, luck: 10, crit: 0.03 }, slottable: false,
      upgrade: { base: 1e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    demiurgeCommand: base({ id: 'demiurgeCommand', name: 'Demiurge\'s Command', rarity: 'unique', category: 'control', element: 'arcane',
      description: '"Kneel." Demiurge uses it to keep the hallway orderly for Lord Ainz. The hallway has never been so orderly.',
      source: { type: 'copy', enemy: 'demiurgeQ' }, active: { kind: 'status', cost: 22, cooldown: 14, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2.2 }, { id: 'weaken', dur: 8 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 1e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    classThree: base({ id: 'classThree', name: 'Class 3, Party of One', rarity: 'extra', category: 'passive', element: null,
      description: 'Yunyun is Class 3. All of Class 3. She performed The Little Match Girl alone at the festival and the audience cried. Copied, with a hug.',
      source: { type: 'copy', enemy: 'yunyunQ' }, active: null, passive: { dmgPct: 0.08, xpPct: 0.1, hpPct: 0.06 }, slottable: false,
      upgrade: { base: 1.2e11, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    cavalryCharge: base({ id: 'cavalryCharge', name: 'Cavalry Battle', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. Field Day\'s final event: three carry one, and the one on top grabs headbands. The teachers joined. It got out of hand.',
      source: { type: 'raid', raid: 'fieldDay' }, active: { kind: 'damage', cost: 24, cooldown: 10, mult: 1.6, hits: 3, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt'] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 2e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    sixElements: base({ id: 'sixElements', name: 'Roswaal\'s Six Elements', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. The court magician of Lugunica uses every element at once — in a classroom. "Class is in session."',
      source: { type: 'raid', raid: 'detention' }, active: { kind: 'damage', cost: 40, cooldown: 18, mult: 1.4, hits: 6, element: 'arcane', statuses: [{ id: 'burn', dur: 5, power: 0.4 }, { id: 'slow', dur: 5 }], tags: [] },
      passive: { abilityDmgPct: 0.08, manaPct: 0.1 }, slottable: true, upgrade: { base: 2.5e11, growth: 1.7, maxLevel: 10 }, counters: ['Every weakness at once'], restrictions: ['Raid-exclusive'] }),
    godBlow: base({ id: 'godBlow', name: 'God Blow', rarity: 'unique', category: 'physical', element: 'holy', dungeonOnly: 'principalOffice',
      description: 'Dungeon secret (The Principal\'s Office, floor 40). Aqua\'s sacred fist, full of a goddess\'s anger and sorrow. It ended the Destroyer during the school festival. She has never let anyone forget.',
      source: { type: 'dungeon', dungeon: 'principalOffice' }, active: { kind: 'damage', cost: 40, cooldown: 30, mult: 12, pierce: 1, element: 'holy', statuses: [{ id: 'stun', dur: 1.5 }], tags: ['burst', 'interrupt'] },
      passive: null, slottable: true, upgrade: { base: 2.5e11, growth: 1.7, maxLevel: 10 }, counters: ['Undead', 'Destroyers'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    // Homeroom
    kazumaQ: { id: 'kazumaQ', name: 'Kazuma (Class 1)', kind: 'sapient', icon: '🧤', desc: 'Late on his first day, a rival to Subaru by the second. He has a plan for every test. None of them are allowed.',
      hp: 16.5, atk: 1.65, def: 9, interval: 1.0, element: 'physical', xp: 9500, essence: 15500, affinity: {}, traits: { thief: { pct: 0.02 }, evasion: 0.1 }, analysisRate: 10,
      absorb: NEVER('A classmate.'), copy: { ability: 'shamelessTactics', analysis: 100 }, drops: [{ item: 'goldStar', chance: 0.2 }], hidden: 'Steals a little Essence. Hard to pin down.' },
    subaruQ: { id: 'subaruQ', name: 'Subaru (Class 1)', kind: 'sapient', icon: '🧥', desc: 'Not allowed to talk about Return by Death. In this school, he could. He does not.',
      hp: 16.9, atk: 1.69, def: 9, interval: 1.1, element: 'physical', xp: 9500, essence: 15500, affinity: {}, traits: { undying: { chance: 0.2 } }, analysisRate: 10,
      absorb: NEVER('A classmate.'), drops: [{ item: 'goldStar', chance: 0.2 }], hidden: 'Sometimes comes back from a hit that should have ended it.' },
    // The Talent Show
    meguminQ: { id: 'meguminQ', name: 'Megumin (Class 1)', kind: 'sapient', icon: '💥', desc: 'Her talent is Explosion. Her only talent is Explosion. The school gym has been rebuilt twice.',
      hp: 13.7, atk: 1.37, def: 8, interval: 1.2, element: 'fire', xp: 9600, essence: 15700, affinity: {}, traits: { charge: { name: 'EXPLOSION!', every: 5, windup: 3, mult: 8 } }, analysisRate: 9,
      absorb: NEVER('A classmate.'), drops: [{ item: 'goldStar', chance: 0.2 }], hidden: 'One enormous spell, slowly. Interrupt it.' },
    aquaQ: { id: 'aquaQ', name: 'Aqua (Class 1)', kind: 'sapient', icon: '💧', desc: 'A goddess, as she will tell you. Her talent show act was party tricks. They were genuinely impressive.',
      hp: 14.6, atk: 1.46, def: 10, interval: 1.0, element: 'water', xp: 9600, essence: 15700, affinity: { lightning: 1.3 }, traits: { enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.2 } }, analysisRate: 9,
      absorb: NEVER('A goddess (she says).'), drops: [{ item: 'cafeteriaTicket', chance: 0.15 }], hidden: 'Cries, then gets angry below 30%.' },
    // Field Day
    demiurgeQ: { id: 'demiurgeQ', name: 'Demiurge (Class 2)', kind: 'sapient', icon: '👓', desc: 'Keeps the school rules so Lord Ainz never has to. Reads every rule as an order. Reads every order as a scheme.',
      hp: 15.9, atk: 1.59, def: 11, interval: 1.0, element: 'fire', xp: 9700, essence: 15900, affinity: { holy: 1.3 }, traits: { counter: { chance: 0.15, mult: 1.6 } }, analysisRate: 8,
      absorb: NEVER('A classmate.'), copy: { ability: 'demiurgeCommand', analysis: 100 }, drops: [{ item: 'goldStar', chance: 0.25 }], hidden: 'Counters basic attacks.' },
    cavalryTeam: { id: 'cavalryTeam', name: 'Class 2 Cavalry Team', kind: 'sapient', icon: '🐎', desc: 'Three carry one; the one on top grabs headbands. Class 2 trains in secret. Visha brings snacks.',
      hp: 11.9, atk: 1.19, def: 11, interval: 1.0, element: 'physical', xp: 9700, essence: 15900, affinity: {}, traits: { evasion: 0.12, charge: { name: 'Headband Grab', every: 3, windup: 1.6, mult: 3.6 } }, analysisRate: 9,
      absorb: NEVER('Classmates.'), drops: [{ item: 'cafeteriaTicket', chance: 0.15 }], hidden: 'Interrupt the grab.' },
    // The School Festival
    albedoQ: { id: 'albedoQ', name: 'Albedo (Vice Rep)', kind: 'sapient', icon: '🖤', desc: 'Second vice class rep, first in devotion to Lord Ainz. Stand between them and find out how a Guardian defends.',
      hp: 14.6, atk: 1.46, def: 14, interval: 1.0, element: 'physical', xp: 9800, essence: 16100, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 2 } }, analysisRate: 8,
      absorb: NEVER('A classmate.'), drops: [{ item: 'destroyerScrap', chance: 0.15 }], hidden: 'Barrier (×2 hit).' },
    tanyaQ: { id: 'tanyaQ', name: 'Tanya (Class 2)', kind: 'sapient', icon: '🎖', desc: 'Suspects Ainz of being Being X. Suspects Aqua of being worse. Wins Field Day for Class 2 out of pure spite.',
      hp: 12.1, atk: 1.21, def: 10, interval: 0.9, element: 'arcane', xp: 9800, essence: 16100, affinity: {}, traits: { charge: { name: 'Explosion Formula', every: 3, windup: 1.6, mult: 4 } }, analysisRate: 8,
      absorb: NEVER('A classmate.'), drops: [{ item: 'goldStar', chance: 0.2 }], hidden: 'Interrupt the formula.' },
    festivalDestroyer: { id: 'festivalDestroyer', name: 'Destroyer (Festival Edition)', kind: 'construct', icon: '🕷', boss: true, desc: 'Boss. The Mobile Fortress Destroyer, buried under the school, digs itself out during the school festival. The play must go on.',
      hp: 13.1, atk: 1.31, def: 18, interval: 1.2, element: 'physical', xp: 380000, essence: 1900000, affinity: { holy: 1.3, lightning: 1.2 },
      traits: { barrier: { minMult: 2.5 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Stampede Through the Gym', every: 4, windup: 2.4, mult: 7 } }, analysisRate: 4,
      absorb: NEVER('Too much school festival in it.'), drops: [{ item: 'destroyerScrap', chance: 1, n: 3 }], hidden: 'Barrier (×2.5 hit). Interrupt the stampede. Holy hits hard (ask Aqua).' },
    // Class 3 (secret)
    yunyunQ: { id: 'yunyunQ', name: 'Yunyun (Class 3)', kind: 'sapient', icon: '🌩', desc: 'The whole of Class 3. She would like to be friends. She would like to be rivals. She would like anyone to talk to her.',
      hp: 12.4, atk: 1.24, def: 10, interval: 1.0, element: 'lightning', xp: 9900, essence: 16300, affinity: {}, traits: { charge: { name: 'Light of Saber', every: 3, windup: 1.8, mult: 4.2 } }, analysisRate: 7,
      absorb: NEVER('A friend (finally).'), copy: { ability: 'classThree', analysis: 100 }, drops: [{ item: 'cafeteriaTicket', chance: 0.3 }], hidden: 'Interrupt the Light of Saber.' },
    chomusukeQ: { id: 'chomusukeQ', name: 'Chomusuke', kind: 'beast', icon: '🐈‍⬛', desc: 'Megumin\'s cat. Transferred into Class 2. Has wings, sometimes. Do not ask what is sealed inside it.',
      hp: 16.8, atk: 1.68, def: 8, interval: 0.8, element: 'fire', xp: 9900, essence: 16300, affinity: {}, traits: { evasion: 0.2, flee: { after: 14 } }, analysisRate: 9,
      absorb: { mana: 120, conditions: [], grants: [], items: { goldStar: [0, 1] } }, hidden: 'Very hard to hit; leaves after a while.' },
    // Raids
    classOneCavalry: { id: 'classOneCavalry', name: 'Class 1 Cavalry Team', kind: 'sapient', icon: '🐎', raid: true, desc: 'Kazuma on top, Subaru, Darkness and Ainz underneath. The plan was Kazuma\'s. The plan was bad.', hp: 18.3, atk: 1.83, def: 11, interval: 1.0, element: 'physical', xp: 11000, essence: 18000, affinity: {}, traits: { evasion: 0.1 }, analysisRate: 8, absorb: null, hidden: 'A little evasive.' },
    teachersCavalry: { id: 'teachersCavalry', name: 'The Teachers\' Cavalry', kind: 'sapient', icon: '🤡', raid: true, boss: true, desc: 'Roswaal on top, Rerugen and Principal Kurt carrying. The teachers join the final cavalry battle. Nobody asked them to.',
      hp: 21.1, atk: 2.11, def: 15, interval: 0.9, element: 'arcane', xp: 480000, essence: 2400000, affinity: {}, traits: { barrier: { minMult: 2.5 }, counter: { chance: 0.15, mult: 1.6 }, charge: { name: 'Faculty Headband Grab', every: 4, windup: 2.2, mult: 7.5 } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×2.5 hit); counters. Interrupt the grab.' },
    hallMonitor: { id: 'hallMonitor', name: 'Hall Monitor', kind: 'sapient', icon: '📏', raid: true, desc: 'The discipline committee: Demiurge, Ram and Weiss. They take the job far too seriously.', hp: 17, atk: 1.7, def: 12, interval: 1.0, element: 'physical', xp: 11000, essence: 18000, affinity: {}, traits: { counter: { chance: 0.12, mult: 1.5 } }, analysisRate: 7, absorb: null, hidden: 'Counters basic attacks.' },
    roswaalQ: { id: 'roswaalQ', name: 'Roswaal L. Mathers, Homeroom Teacher', kind: 'sapient', icon: '🃏', raid: true, boss: true, desc: 'Court magician of Lugunica, user of all six elements, and your homeroom teacher. Detention with him is not a metaphor.',
      hp: 18.5, atk: 1.85, def: 15, interval: 0.85, element: 'arcane', xp: 650000, essence: 3300000, affinity: {}, traits: { barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Al Goa — Every Element', every: 4, windup: 2.6, mult: 8.5, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit). Interrupt Al Goa or lose your buffs.' }
  });

  MD.data.realms.quartet = {
    id: 'quartet', name: 'Isekai Quartet', order: 23, implemented: true, secret: true,
    secretHint: 'A red button keeps turning up in every world you have been to — Axel, Nazarick, Lugunica, the Empire. (Reach all four, and carry a Mysterious Red Button.)',
    tagline: 'Four other worlds, one classroom.',
    desc: 'Somebody pressed a red button. Now the adventurers of Axel, the Guardians of Nazarick, Subaru\'s friends and the 203rd Aerial Mage Battalion go to school together. Roswaal is the teacher.',
    unlock: [{ type: 'realm', realm: 'konosuba' }, { type: 'realm', realm: 'overlord' }, { type: 'realm', realm: 'rezero' }, { type: 'realm', realm: 'youjo' }, { type: 'item', item: 'redButton', value: 1 }],
    modifiers: [{ id: 'quartetBond', name: 'Band Together! Quartet', desc: 'Four worlds share this classroom. Every one of KonoSuba, Overlord, Re:Zero and Youjo Senki among the abilities in your loadout gives +20% damage here, from the second on (none: −20%). All four: also +30% XP and Essence.' }],
    zones: [
      { id: 'homeroom', name: 'Homeroom', desc: 'First day. Roswaal sets the school rules. Aqua tries to purify Ainz anyway.', mult: 2350,
        pool: [{ enemy: 'kazumaQ', w: 3 }, { enemy: 'subaruQ', w: 2 }], killsToClear: 170, boss: null },
      { id: 'talentShow', name: 'The Talent Show', desc: 'Ainz makes it snow. Megumin makes a crater. The gym is closed for repairs.', mult: 2400,
        pool: [{ enemy: 'meguminQ', w: 2 }, { enemy: 'aquaQ', w: 3 }], killsToClear: 175, boss: null },
      { id: 'fieldDayGrounds', name: 'Field Day', desc: 'Class 1 against Class 2. Ten points in it before the cavalry battle.', mult: 2460,
        pool: [{ enemy: 'demiurgeQ', w: 2 }, { enemy: 'cavalryTeam', w: 3 }], killsToClear: 180, boss: null },
      { id: 'schoolFestival', name: 'The School Festival', desc: 'Class 2 performs Cinderella. Something huge is digging its way up under the stage.', mult: 2550,
        pool: [{ enemy: 'albedoQ', w: 2 }, { enemy: 'tanyaQ', w: 3 }], killsToClear: 190, boss: 'festivalDestroyer' },
      { id: 'classThreeRoom', name: 'Class 3', desc: 'A classroom with one desk. Yunyun is rehearsing The Little Match Girl. For herself.', mult: 2500,
        secret: [{ type: 'analysis', enemy: 'meguminQ', value: 100 }], secretHint: 'Megumin keeps mentioning her "rival in Class 3". There is no Class 3 on the map. (Fully analyse Megumin.)',
        pool: [{ enemy: 'yunyunQ', w: 3 }, { enemy: 'chomusukeQ', w: 2 }], killsToClear: 120, boss: null }
    ]
  };
  MD.data.realmOrder.push('quartet');
  MD.data.epSources.boss.festivalDestroyer = 30;

  Object.assign(MD.data.raids, {
    fieldDay: { id: 'fieldDay', realm: 'quartet', name: 'Field Day: The Cavalry Battle', icon: '🐎',
      desc: 'The final event. Class 1 leads by ten points. Then the teachers join in.',
      unlock: [{ type: 'boss', enemy: 'festivalDestroyer' }], key: 'fieldDayProgramme', mult: 2650,
      phases: [
        { name: 'Class 1\'s Cavalry', enemy: 'classOneCavalry', waves: 4, briefing: 'Kazuma\'s team. A little evasive, a lot of plans.' },
        { name: 'The Teachers\' Cavalry', enemy: 'teachersCavalry', waves: 1, briefing: 'Barrier (×2.5 hit); counters. Interrupt the faculty\'s headband grab.' }
      ],
      exclusive: { abilities: ['cavalryCharge'], equipment: ['fieldDayMedal'] },
      repeat: { items: { goldStar: [4, 6], cafeteriaTicket: [1, 2] }, fragments: 90 } },
    detention: { id: 'detention', realm: 'quartet', name: 'Detention with Roswaal', icon: '🃏',
      desc: 'Kazuma\'s group snuck into the principal\'s office. You were standing nearby. Everybody gets detention.',
      unlock: [{ type: 'raid', raid: 'fieldDay' }], key: 'detentionSlip', mult: 2800,
      phases: [
        { name: 'The Discipline Committee', enemy: 'hallMonitor', waves: 3, briefing: 'Hall monitors who counter basic attacks.' },
        { name: 'Roswaal L. Mathers', enemy: 'roswaalQ', waves: 1, briefing: 'Barrier (×3 hit). Interrupt Al Goa or lose your buffs.' }
      ],
      exclusive: { abilities: ['sixElements'], equipment: ['roswaalPointer'] },
      repeat: { items: { goldStar: [3, 5], destroyerScrap: [2, 4] }, fragments: 100 } }
  });

  MD.data.dungeons.principalOffice = { id: 'principalOffice', realm: 'quartet', name: 'The Principal\'s Office', icon: '🚪',
    desc: 'Kazuma is sure there is "red stuff" in there that sends everyone home. There are certainly giant toads in there.',
    unlock: [{ type: 'boss', enemy: 'festivalDestroyer' }], baseMult: 2400, growth: 1.05, relic: 'classRepArmband',
    secret: { floor: 40, ability: 'godBlow', hint: 'A dent in the wall the shape of a small, angry fist. It glows faintly holy.' },
    deep: { floor: 100, equip: 'destroyerHeadband', hint: 'In the principal\'s desk: a headband with a spider on it. Tanya wore it to win Field Day.' } };

  Object.assign(MD.data.equipment, {
    schoolBlazer: { id: 'schoolBlazer', name: 'School Blazer', slot: 'armor', rarity: 'legend', realm: 'quartet', source: 'craft',
      desc: 'Regulation uniform. Ainz wears his over his robe. Darkness asked if it came with a stricter dress code.', mods: { hpPct: 0.26, defPct: 0.16, xpPct: 0.08 } },
    cafeteriaBento: { id: 'cafeteriaBento', name: 'Special Menu Bento', slot: 'artifact', rarity: 'legend', realm: 'quartet', source: 'craft',
      desc: 'The cafeteria special, boxed. A normal lunch, but a big one. Visha says it was worth every shift.', mods: { atkPct: 0.18, essencePct: 0.15, regenPct: 0.002 } },
    fieldDayMedal: { id: 'fieldDayMedal', name: 'Field Day Medal', slot: 'accessory', rarity: 'god', realm: 'quartet', source: 'raid', raidOnly: 'fieldDay',
      desc: 'Raid-exclusive. Class 2 won. Tanya was furious anyway — the prize was not a promotion.', mods: { atkPct: 0.3, speedPct: 0.08, crit: 0.04, xpPct: 0.15 } },
    roswaalPointer: { id: 'roswaalPointer', name: 'Roswaal\'s Pointer', slot: 'weapon', rarity: 'god', realm: 'quartet', source: 'raid', raidOnly: 'detention',
      desc: 'Raid-exclusive. A teacher\'s pointer that is also, somehow, a six-element staff. He taps the board; the board catches fire.', mods: { atkPct: 0.4, abilityDmgPct: 0.3, manaPct: 0.2 } },
    classRepArmband: { id: 'classRepArmband', name: 'Class Rep Armband', slot: 'accessory', rarity: 'legend', realm: 'quartet', source: 'dungeon', dungeonOnly: 'principalOffice',
      desc: 'Dungeon relic (The Principal\'s Office). Emilia won it by lot and took it terribly seriously. It suits her. It suits you, a little.', mods: { hpPct: 0.15, xpPct: 0.15, essencePct: 0.1 } },
    destroyerHeadband: { id: 'destroyerHeadband', name: 'Destroyer\'s Headband', slot: 'accessory', rarity: 'god', realm: 'quartet', source: 'dungeon', dungeonOnly: 'principalOffice',
      desc: 'Dungeon secret (The Principal\'s Office, floor 100). Tanya grabbed it to win the cavalry battle for Class 2. It has a little spider on it.', mods: { atkPct: 0.35, dmgPct: 0.12, bossDmgPct: 0.15 } }
  });
  Object.assign(MD.data.recipes, {
    redButton: { out: { item: 'redButton' }, cost: { toadHide: 10, boneDust: 10, mabeastHorn: 10, medal: 4, essence: 1e13 }, discover: [{ type: 'boss', enemy: 'marySue' }] },
    fieldDayProgramme: { out: { item: 'fieldDayProgramme' }, cost: { goldStar: 20, cafeteriaTicket: 4, essence: 5e11 }, discover: [{ type: 'boss', enemy: 'festivalDestroyer' }] },
    detentionSlip: { out: { item: 'detentionSlip' }, cost: { goldStar: 24, destroyerScrap: 10, essence: 8e11 }, discover: [{ type: 'raid', raid: 'fieldDay' }] },
    schoolBlazer: { out: { equip: 'schoolBlazer' }, cost: { goldStar: 16, cafeteriaTicket: 2, essence: 1e13 }, discover: [{ type: 'realm', realm: 'quartet' }] },
    cafeteriaBento: { out: { equip: 'cafeteriaBento' }, cost: { cafeteriaTicket: 8, goldStar: 6, essence: 1.2e13 }, discover: [{ type: 'analysis', enemy: 'aquaQ', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    schoolRules: { id: 'schoolRules', name: 'School Rules', group: 'material', realm: 'quartet', desc: 'Roswaal\'s rules, followed to the letter (Demiurge insists). Gold stars for everyone.',
      cost: { item: 'goldStar', base: 3, growth: 1.12 }, perLevel: { defPct: 0.02, hpPct: 0.02 }, maxLevel: 60 },
    specialMenu: { id: 'specialMenu', name: 'Special Menu Diet', group: 'material', realm: 'quartet', desc: 'A normal lunch, but a big one. Every day.',
      cost: { item: 'cafeteriaTicket', base: 2, growth: 1.135 }, perLevel: { xpPct: 0.03, essencePct: 0.03 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    isekaiOrientation: { id: 'isekaiOrientation', name: 'Isekai Orientation', group: 'realm', realm: 'quartet', sage: 18, cost: 4e7, time: 3600, req: ['aerialDoctrine'], needs: [{ type: 'realm', realm: 'quartet' }], mods: { xpPct: 0.1, dmgPct: 0.04 },
      desc: 'Isekai Quartet. What every transfer student needs to know: the rules, the classrooms, which classmate is secretly a goddess. +10% XP and +4% damage.' },
    festivalRehearsals: { id: 'festivalRehearsals', name: 'Festival Rehearsals', group: 'repeat', realm: 'quartet', sage: 18, cost: 4.5e7, time: 2400, req: ['isekaiOrientation'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { xpPct: 0.03, essencePct: 0.02 },
      desc: 'Repeatable (Isekai Quartet). Cinderella, again, from the top: +3% XP and +2% Essence per level.' }
  });
  MD.data.techNodes.quartetExchange = { name: 'Inter-World Exchange Programme', icon: '🔴', tier: 3, realms: ['quartet', 'konosuba', 'overlord', 'rezero'], req: ['magisteelAlloy'], min: 180,
    cost: { research: 4e7, essence: 2e13, goldStar: 20, magisteelAlloy: 8 }, out: { mods: { xpPct: 0.08, dmgPct: 0.03 } },
    desc: 'Kaijin studies the red buttons. He does not press one. Probably. Permanent: +8% XP and +3% damage.' };
  MD.data.caravanRoutes.quartet = { name: 'The School', icon: '🏫', min: 165, risk: 0.2, danger: 'a goddess who wants to "help" carry things' };
  for (const it of ['goldStar', 'cafeteriaTicket', 'destroyerScrap']) MD.data.tradeGoods[it] = { realm: 'quartet', base: 1.2e13 };
  Object.assign(MD.data.ingredients, { cafeteriaTicket: 'savory', goldStar: 'lucky' });
})(window.MD);

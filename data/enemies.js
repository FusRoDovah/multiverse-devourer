/* data/enemies.js — enemy definitions (pure data).
   Stats are base values; the zone's `mult` scales hp/atk/def/essence/xp.
   affinity: damage multiplier taken per element (default 1). <1 resist, 0 immune, >1 weak.
   traits (interpreted by combat.js):
     evasion: chance to dodge basic attacks/abilities (reduced by player accuracy)
     onHit: { status, chance, dur, power }   status applied to the player when it hits
     charge: { name, every, windup, mult }    every Nth attack is a telegraphed big hit
     enrage: { below, atkMult, speedMult }     below hp fraction becomes stronger
     aura: { element, dps }                    constant damage to the player (fraction of atk per second)
     regen: fraction of max hp per second
     firstStrike: attacks immediately when the fight starts
     reform: { element, times, hpPct }         if not finished with `element`, reforms with hpPct hp
     flee: { after }                           escapes after `after` seconds (no rewards)
     thief: { pct }                            each hit steals pct of your Essence; returned if you win
     deadline: { sec, text, curse }            you lose the fight when time runs out (curses are slowed by Curse Ward)
     barrier: { minMult }                      takes no damage until a single hit of ≥ minMult × ATK breaks it
     stealItem: { equip, completes }           Steal can take this equipment; `completes` ends the fight on success
     devour: { every, heal, atkStack }         raid: eats a fallen ally every N s (heals, stacks ATK)
     magicImmunity: { maxTier }               nullifies abilities of magic tier ≤ maxTier (untiered/physical skills pass)
     undying: true                             survives the first lethal blow at 1 HP
     fearAura: { every, dur }                  periodically paralyses you with fear (Mental Fortitude prevents it)
     drain: { pct }                            heals for pct of the damage it deals
     standUser: true                           JoJo: without a Stand equipped you deal 50% less to it and cannot see its charges
     charge.timeStop: sec                      freezes you (cannot act or dodge) unless interrupted or you wear The World
     charge.instantDeath                       the charged attack kills outright unless dodged, interrupted, Death Ward or Undying
     unseen: true                              its attacks cannot be dodged; its charges are invisible until 75% analysis or Spirit Sight
     curse: { chance, limit }                  hits add Curse Marks; at the limit the curse kills (Curse Ward raises it)
     possession: { times, hpPct }              on death possesses another body unless Great Sage has fully analysed it
     erase: true                               (charges) a hit wipes your buffs, mana and resets your cooldowns
   copy: { ability, analysis }                 Great Sage replicates this sapient's skill at that analysis %
   drops: [{ equip, chance }]                  equipment dropped on defeat (chance scaled by luck)
   absorb: { mana, conditions:[...], grants:[{ability, req}], items:{ id:[min,max] } } or null
     condition types: analysis(value) predatorLevel(value) killingBlow(element) never(text)
   hidden: text Great Sage reveals at 100% analysis. */
(function (MD) {
  'use strict';
  MD.data.enemies = {
    caveSpring: {
      id: 'caveSpring', name: 'Cave Spring', kind: 'object', icon: '💧',
      desc: 'Clear, magicule-rich water pooling in the sealed cave.',
      hp: 12, atk: 0, def: 0, interval: 0, element: null, xp: 2, essence: 2,
      affinity: {}, traits: {}, analysisRate: 35,
      absorb: { mana: 2, conditions: [], grants: [{ ability: 'waterBlade', req: 3 }], items: {} },
      hidden: 'The water holds traces of a sealed storm dragon\'s magicules.'
    },
    hipokute: {
      id: 'hipokute', name: 'Hipokute Herb Patch', kind: 'object', icon: '🌿',
      desc: 'A medicinal herb that grows only where magicules are dense.',
      hp: 10, atk: 0, def: 0, interval: 0, element: null, xp: 1, essence: 2,
      affinity: {}, traits: {}, analysisRate: 30,
      absorb: { mana: 2, conditions: [], grants: [{ ability: 'regeneration', req: 8 }], items: { hipokute: [1, 2] } },
      hidden: 'Refined correctly, three herbs make one Full Potion.'
    },
    magicOre: {
      id: 'magicOre', name: 'Magic Ore Vein', kind: 'object', icon: '💎',
      desc: 'Crystallised magicules. Too hard to break without some force.',
      hp: 30, atk: 0, def: 4, interval: 0, element: null, xp: 3, essence: 5,
      affinity: { poison: 0 }, traits: {}, analysisRate: 25,
      absorb: { mana: 4, conditions: [{ type: 'predatorLevel', value: 2 }], grants: [{ ability: 'oreSynthesis', req: 5 }], items: { magicOre: [1, 1] } },
      hidden: 'Ore density rises the deeper the vein runs. Absorbing it trains Predator\'s digestion.'
    },
    giantBat: {
      id: 'giantBat', name: 'Giant Bat', kind: 'beast', icon: '🦇',
      desc: 'Flits around in the dark, hard to hit.',
      hp: 22, atk: 4, def: 0, interval: 1.4, element: 'physical', xp: 5, essence: 4,
      affinity: { fire: 1.5 }, traits: { evasion: 0.3 }, analysisRate: 14,
      absorb: { mana: 4, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'ultrasonic', req: 4 }, { ability: 'bloodDrain', req: 7 }], items: {} },
      hidden: 'Navigates by sound. Its evasion collapses against heat-sensing attacks.'
    },
    blackSerpent: {
      id: 'blackSerpent', name: 'Black Serpent', kind: 'beast', icon: '🐍',
      desc: 'A venomous snake that senses prey by body heat.',
      hp: 40, atk: 6, def: 1, interval: 2.0, element: 'physical', xp: 7, essence: 6,
      affinity: { poison: 0.2, fire: 1.3 }, traits: { onHit: { status: 'poison', chance: 0.35, dur: 5, power: 0.25 } }, analysisRate: 12,
      absorb: { mana: 5, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'poisonBreath', req: 4 }, { ability: 'senseHeat', req: 6 }], items: {} },
      hidden: 'Its venom gland is the source of Poisonous Breath.'
    },
    blackSpider: {
      id: 'blackSpider', name: 'Black Spider', kind: 'beast', icon: '🕷',
      desc: 'Spits webbing that binds its prey in place.',
      hp: 35, atk: 5, def: 1, interval: 1.5, element: 'physical', xp: 6, essence: 5,
      affinity: { fire: 1.5 }, traits: { onHit: { status: 'stun', chance: 0.2, dur: 1.2 } }, analysisRate: 12,
      absorb: { mana: 5, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'stickyThread', req: 4 }, { ability: 'steelThread', req: 7 }], items: { spiderSilk: [1, 1] } },
      hidden: 'Its silk glands produce two kinds of thread: sticky and steel.'
    },
    armorsaurus: {
      id: 'armorsaurus', name: 'Armorsaurus', kind: 'beast', icon: '🦎',
      desc: 'A heavily armoured lizard. Basic attacks barely scratch it.',
      hp: 75, atk: 7, def: 12, interval: 2.2, element: 'physical', xp: 12, essence: 12,
      affinity: {}, traits: { charge: { name: 'Tail Slam', every: 4, windup: 2.0, mult: 2.5 } }, analysisRate: 10,
      absorb: { mana: 8, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 2 }], grants: [{ ability: 'bodyArmor', req: 5 }], items: {} },
      hidden: 'Its scales do nothing against toxins or piercing thread.'
    },
    goblin: {
      id: 'goblin', name: 'Goblin Scout', kind: 'sapient', icon: '👺',
      desc: 'A wary goblin. It strikes first from ambush.',
      hp: 30, atk: 6, def: 2, interval: 1.6, element: 'physical', xp: 8, essence: 10,
      affinity: {}, traits: { firstStrike: true }, analysisRate: 15,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'Goblins are sapient. Great Sage advises against absorbing potential allies.' }], grants: [], items: {} },
      hidden: 'The goblin village is besieged by dire wolves. (Allies arrive in a later phase.)'
    },
    direWolf: {
      id: 'direWolf', name: 'Dire Wolf', kind: 'beast', icon: '🐺',
      desc: 'Fast and relentless. Becomes frenzied when wounded.',
      hp: 55, atk: 8, def: 2, interval: 1.2, element: 'physical', xp: 12, essence: 12,
      affinity: { fire: 1.3 }, traits: { enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 10,
      absorb: { mana: 7, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 2 }], grants: [{ ability: 'shadowMotion', req: 6 }], items: { wolfFang: [1, 1] } },
      hidden: 'Weakening it before it drops low stops the frenzy.'
    },
    direWolfLeader: {
      id: 'direWolfLeader', name: 'Dire Wolf Leader', kind: 'beast', icon: '🐺', boss: true,
      desc: 'Boss. Commands the pack with a crushing aura. Telegraphs a devastating pounce.',
      hp: 260, atk: 10.5, def: 4, interval: 1.3, element: 'physical', xp: 80, essence: 150,
      affinity: { fire: 1.2 }, traits: { enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Howling Pounce', every: 5, windup: 2.2, mult: 3.2 } }, analysisRate: 20,
      absorb: { mana: 12, conditions: [{ type: 'analysis', value: 25 }, { type: 'predatorLevel', value: 2 }], grants: [{ ability: 'coercion', req: 1 }], items: { wolfFang: [2, 3] } },
      hidden: 'Interrupt or dodge the pounce; weaken it before it frenzies.'
    },
    salamander: {
      id: 'salamander', name: 'Salamander', kind: 'beast', icon: '🦎',
      desc: 'A fire lizard wreathed in heat. Standing near it burns.',
      hp: 80, atk: 9, def: 3, interval: 1.6, element: 'fire', xp: 16, essence: 18,
      affinity: { fire: 0, water: 1.75 }, traits: { aura: { element: 'fire', dps: 0.15 }, regen: 0.01 }, analysisRate: 9,
      absorb: { mana: 9, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 3 }], grants: [{ ability: 'heatResist', req: 5 }], items: { salamanderScale: [0, 1] } },
      hidden: 'Its regeneration cannot keep up with sustained water damage.'
    },
    flameSpirit: {
      id: 'flameSpirit', name: 'Ifrit', kind: 'spirit', icon: '🔥', boss: true,
      desc: 'Boss. Ifrit, the greater fire spirit, broken loose. Physical blows pass through it; poison means nothing to it.',
      hp: 900, atk: 17, def: 5, interval: 1.6, element: 'fire', xp: 250, essence: 600,
      affinity: { physical: 0.4, poison: 0, fire: 0, water: 2.0 },
      traits: { aura: { element: 'fire', dps: 0.2 }, charge: { name: 'Flame Burst', every: 4, windup: 2.5, mult: 3.5 }, reform: { element: 'water', times: 2, hpPct: 0.2 } },
      analysisRate: 18,
      absorb: { mana: 15, conditions: [{ type: 'analysis', value: 75 }, { type: 'predatorLevel', value: 3 }, { type: 'killingBlow', element: 'water' }], grants: [{ ability: 'blackFlame', req: 1 }], items: { spiritCore: [1, 1] } },
      grantOnDefeat: 'degenerate',
      hidden: 'Only water can stop it reforming. A spirit core remains when it is finished properly. Defeating it frees what Shizu left behind: Degenerate.'
    },


    /* ======================= Jura: after the Orc war, towards Falmuth ======================= */
    starvingOrc: {
      id: 'starvingOrc', name: 'Orc Remnant', kind: 'beast', icon: '🐗',
      desc: 'A survivor of the Orc Lord\'s horde, still starving. It drinks the life of whatever it bites.',
      hp: 130, atk: 11, def: 5, interval: 1.6, element: 'physical', xp: 60, essence: 70,
      affinity: { fire: 1.2 }, traits: { drain: { pct: 0.3 } }, analysisRate: 8,
      absorb: { mana: 12, conditions: [{ type: 'analysis', value: 25 }], grants: [], items: { orcTusk: [0, 1] } },
      hidden: 'Its hunger is the Orc Lord\'s, thinned out. Burst it before it heals.'
    },
    orcKnight: {
      id: 'orcKnight', name: 'High Orc Straggler', kind: 'beast', icon: '🛡',
      desc: 'An armoured high orc who never stopped marching. Tower shield, telegraphed bash.',
      hp: 170, atk: 11, def: 7, interval: 1.9, element: 'physical', xp: 90, essence: 110,
      affinity: { fire: 1.2, poison: 1.3 }, traits: { charge: { name: 'Shield Bash', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 14, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { orcTusk: [1, 1], magicOre: [1, 2] } },
      hidden: 'Pierce or poison the shield; interrupt the bash.'
    },
    megalodon: {
      id: 'megalodon', name: 'Megalodon', kind: 'beast', icon: '🦈',
      desc: 'A flying shark shed from Charybdis\' scales. Fast, evasive and always first to bite.',
      hp: 120, atk: 10, def: 5, interval: 1.4, element: 'physical', xp: 100, essence: 120,
      affinity: { lightning: 1.4, water: 0.6 }, traits: { evasion: 0.2, firstStrike: true }, analysisRate: 8,
      absorb: { mana: 14, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { charybdisScale: [0, 1] } },
      hidden: 'Lightning grounds it. Accuracy helps against its weaving.'
    },
    charybdis: {
      id: 'charybdis', name: 'Charybdis', kind: 'beast', icon: '🐋', boss: true,
      desc: 'Boss. A calamity-class sky leviathan. Its scales scatter magic and it regenerates almost endlessly.',
      hp: 420, atk: 7, def: 5, interval: 1.8, element: 'physical', xp: 900, essence: 2500,
      affinity: { lightning: 1.5, water: 0.5 },
      traits: { regen: 0.001, magicImmunity: { maxTier: 4 }, charge: { name: 'Tempest Scales', every: 4, windup: 2.5, mult: 3.0 } },
      analysisRate: 16,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { charybdisScale: [2, 3] } },
      hidden: 'Magic Interference nullifies tier ≤4 spells. Out-damage the regeneration with skills and lightning.'
    },
    falmuthKnight: {
      id: 'falmuthKnight', name: 'Falmuth Knight', kind: 'sapient', icon: '🏇',
      desc: 'A knight of the Kingdom of Falmuth, sent to "purge the monster nation". Heavy armour, heavier lance.',
      hp: 120, atk: 10, def: 7, interval: 1.8, element: 'physical', xp: 120, essence: 150,
      affinity: { lightning: 1.2 }, traits: { charge: { name: 'Lance Charge', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 16, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { falmuthInsignia: [1, 1] } },
      hidden: 'Their armour is built against beasts, not against piercing or lightning.'
    },
    crusader: {
      id: 'crusader', name: 'Church Crusader', kind: 'sapient', icon: '✝',
      desc: 'A Western Holy Church crusader inside the Holy Field. Holy light burns monsters standing near them.',
      hp: 110, atk: 10, def: 6, interval: 1.6, element: 'holy', xp: 120, essence: 150,
      affinity: { holy: 0.4, fire: 1.2 }, traits: { aura: { element: 'holy', dps: 0.1 } }, analysisRate: 8,
      absorb: { mana: 16, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { falmuthInsignia: [0, 1] } },
      hidden: 'Holy resistance blunts the aura. Kill them fast.'
    },
    shogo: {
      id: 'shogo', name: 'Shogo Taguchi', kind: 'sapient', icon: '😤', boss: true,
      desc: 'Boss. An Otherworlder hired by Falmuth. His Unique Skill Berserker makes him stronger the more he is hurt.',
      hp: 460, atk: 7, def: 7, interval: 1.4, element: 'physical', xp: 1500, essence: 4000,
      affinity: {}, traits: { firstStrike: true, regen: 0.002, enrage: { below: 0.5, atkMult: 1.5, speedMult: 1.25 } },
      analysisRate: 16,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { falmuthInsignia: [2, 3] } },
      hidden: 'Berserker triggers below half health. Save your burst for that moment.'
    },
    kyoya: {
      id: 'kyoya', name: 'Kyoya Tachibana', kind: 'sapient', icon: '🗡', raid: true, boss: true,
      desc: 'Raid. An Otherworlder swordsman whose Heaven\'s Eye reads every movement.',
      hp: 420, atk: 9, def: 6, interval: 1.3, element: 'physical', xp: 800, essence: 2000,
      affinity: {}, traits: { evasion: 0.25, firstStrike: true, charge: { name: 'Heaven\'s Eye Strike', every: 3, windup: 1.6, mult: 3.2 } }, analysisRate: 20, absorb: null,
      hidden: 'Evasive and fast. Accuracy, stuns and interrupts.'
    },
    kirara: {
      id: 'kirara', name: 'Kirara Mizutani', kind: 'sapient', icon: '💋', raid: true, boss: true,
      desc: 'Raid. An Otherworlder whose voice charms the weak-willed into freezing in place.',
      hp: 360, atk: 8, def: 5, interval: 1.4, element: 'arcane', xp: 800, essence: 2000,
      affinity: {}, traits: { fearAura: { every: 5, dur: 1.5 } }, analysisRate: 20, absorb: null,
      hidden: 'Her charm is mind control: mind protection ignores it.'
    },
    falmuthSoldier: {
      id: 'falmuthSoldier', name: 'Falmuth Soldier', kind: 'sapient', icon: '⚔', raid: true,
      desc: 'One of twenty thousand. Every one that falls is a soul for the Harvest Festival.',
      hp: 70, atk: 8, def: 5, interval: 1.4, element: 'physical', xp: 40, essence: 50,
      affinity: {}, traits: {}, analysisRate: 10, absorb: null, hidden: 'Numbers are their only strength.'
    },
    folgen: {
      id: 'folgen', name: 'Folgen, Knight Commander', kind: 'sapient', icon: '👑', raid: true, boss: true,
      desc: 'Raid. Commander of the Falmuth army, blessed by the Church. His holy lance charges in plain sight.',
      hp: 680, atk: 9, def: 8, interval: 1.8, element: 'holy', xp: 3000, essence: 8000,
      affinity: { holy: 0.5 }, traits: { charge: { name: 'Holy Lance', every: 3, windup: 2.5, mult: 3.5 }, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 20, absorb: null,
      hidden: 'Interrupt the lance. He hits harder when cornered.'
    },
    /* ======================= KonoSuba ======================= */
    giantToad: {
      id: 'giantToad', name: 'Giant Toad', kind: 'beast', icon: '🐸',
      desc: 'Swallows prey whole. Its blubber shrugs off blunt hits.',
      hp: 70, atk: 9, def: 2, interval: 2.0, element: 'physical', xp: 18, essence: 16,
      affinity: { physical: 0.75, fire: 1.4 }, traits: { onHit: { status: 'swallowed', chance: 0.3, dur: 2.5, power: 0.3 } }, analysisRate: 9,
      absorb: { mana: 10, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'elasticBody', req: 6 }], items: { toadHide: [1, 2] } },
      hidden: 'Fire makes it let go faster. Elastic Body comes from its hide.'
    },
    flyingCabbage: {
      id: 'flyingCabbage', name: 'Flying Cabbage', kind: 'beast', icon: '🥬',
      desc: 'An experience-rich vegetable that flies away if you are too slow.',
      hp: 30, atk: 3, def: 0, interval: 1.0, element: 'physical', xp: 60, essence: 30,
      affinity: {}, traits: { evasion: 0.35, flee: { after: 6 } }, analysisRate: 10,
      absorb: { mana: 6, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'freshHarvest', req: 8 }], items: {} },
      hidden: 'Kill it fast: burst damage and accuracy matter more than toughness.'
    },
    pickpocket: {
      id: 'pickpocket', name: 'Pickpocket Thief', kind: 'sapient', icon: '🦹',
      desc: 'A light-fingered adventurer. Every hit lifts some of your Essence.',
      hp: 60, atk: 8, def: 3, interval: 1.2, element: 'physical', xp: 20, essence: 24,
      affinity: {}, traits: { thief: { pct: 0.01 }, evasion: 0.15, stealRare: { ability: 'goddessPanties', chance: 0.0001 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A person, not prey. Great Sage can still copy their skill by analysing them fully.' }], grants: [], items: {} },
      copy: { ability: 'steal', analysis: 100 },
      drops: [{ equip: 'thiefGloves', chance: 0.02 }],
      hidden: 'Defeating it returns everything it stole.'
    },
    undeadKnight: {
      id: 'undeadKnight', name: 'Undead Knight', kind: 'undead', icon: '💀',
      desc: 'A cursed knight of the abandoned castle. Rises again unless burned.',
      hp: 100, atk: 11, def: 4, interval: 1.8, element: 'physical', xp: 30, essence: 30,
      affinity: { poison: 0, fire: 1.4, water: 1.3 }, traits: { reform: { element: 'fire', times: 1, hpPct: 0.3 } }, analysisRate: 7,
      absorb: { mana: 14, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'curseWard', req: 6 }], items: { cursedSteel: [1, 1] } },
      hidden: 'Fire stops it rising. Its cursed steel forges well.'
    },
    lesserLich: {
      id: 'lesserLich', name: 'Lesser Lich', kind: 'undead', icon: '🧟',
      desc: 'Drains life and mana with a touch. Fragile, but slippery.',
      hp: 70, atk: 10, def: 3, interval: 1.5, element: 'physical', xp: 32, essence: 34,
      affinity: { poison: 0, fire: 1.5 }, traits: { onHit: { status: 'weaken', chance: 0.25, dur: 4 }, regen: 0.015 }, analysisRate: 7,
      absorb: { mana: 14, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 12 }], grants: [{ ability: 'drainTouch', req: 5 }], items: { manatite: [0, 1] } },
      hidden: 'Its body crystallises manatite as it dies.'
    },
    crimsonMage: {
      id: 'crimsonMage', name: 'Crimson Demon Archwizard', kind: 'sapient', icon: '🧙',
      desc: 'Rare. Red-eyed, theatrical, and carrying the strongest spell there is.',
      hp: 120, atk: 18, def: 3, interval: 2.4, element: 'fire', xp: 80, essence: 90,
      affinity: {}, traits: { charge: { name: 'EXPLOSION!', every: 3, windup: 3.0, mult: 6 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'Crimson Demons are people. Analyse their magic instead.' }], grants: [], items: {} },
      copy: { ability: 'explosion', analysis: 100 },
      hidden: 'After casting, it collapses — but interrupting the chant is safer.'
    },
    headlessKnight: {
      id: 'headlessKnight', name: 'Headless Knight', kind: 'undead', icon: '🪖', boss: true,
      desc: 'Boss. A Demon King general carrying his own head. Curses you to die in 60 seconds. Hates water.',
      hp: 450, atk: 6, def: 6, interval: 1.8, element: 'physical', xp: 900, essence: 2500,
      affinity: { poison: 0, water: 2.0, fire: 1.2 },
      traits: { deadline: { sec: 60, text: 'The death curse claims you.', curse: true }, charge: { name: 'Cursed Greatsword', every: 4, windup: 2.2, mult: 3.2 }, stealItem: { equip: 'knightArmor' } },
      analysisRate: 15,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 12 }], grants: [{ ability: 'deathSentence', req: 1 }], items: { cursedSteel: [2, 3] } },
      drops: [{ equip: 'knightArmor', chance: 0.05 }],
      hidden: 'Flood him with water. Steal can take his armour.'
    },

    /* ======================= Raid enemies ======================= */
    orcSoldier: {
      id: 'orcSoldier', name: 'Orc Soldier', kind: 'beast', icon: '🐗', raid: true,
      desc: 'One of a starving horde. Every one that falls feeds the Orc Lord.',
      hp: 60, atk: 9, def: 4, interval: 1.5, element: 'physical', xp: 20, essence: 20,
      affinity: { fire: 1.2 }, traits: {}, analysisRate: 10, absorb: null, hidden: 'Leave no corpses for the Lord.'
    },
    highOrc: {
      id: 'highOrc', name: 'Orc General', kind: 'beast', icon: '🐗', raid: true, boss: true,
      desc: 'Raid. A hulking general behind a tower shield.',
      hp: 350, atk: 11, def: 8, interval: 1.7, element: 'physical', xp: 100, essence: 200,
      affinity: { fire: 1.2 }, traits: { charge: { name: 'Shield Bash', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 20, absorb: null,
      hidden: 'Pierce or poison the shield.'
    },
    orcLord: {
      id: 'orcLord', name: 'Orc Lord', kind: 'beast', icon: '👹', raid: true, boss: true,
      desc: 'Raid boss. Starved — he eats his own fallen soldiers to heal and grow stronger.',
      hp: 900, atk: 11, def: 8, interval: 1.6, element: 'physical', xp: 800, essence: 2000,
      affinity: { fire: 1.2 }, traits: { devour: { every: 8, heal: 0.05, atkStack: 0.08 }, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 20, absorb: null,
      hidden: 'Predator can devour the corpses first. Starve the Starved.'
    },
    destroyerBarrier: {
      id: 'destroyerBarrier', name: 'Destroyer: Magic Barrier', kind: 'construct', icon: '🛡', raid: true, boss: true,
      desc: 'Raid. An anti-magic barrier around the walking fortress. Only one colossal hit can break it — before it reaches the town.',
      hp: 300, atk: 6, def: 0, interval: 2.0, element: 'physical', xp: 100, essence: 300,
      affinity: {}, traits: { barrier: { minMult: 5 }, deadline: { sec: 75, text: 'The Destroyer tramples the town.' } }, analysisRate: 25, absorb: null,
      hidden: 'Explosion breaks it. Nothing small will.'
    },
    destroyerLeg: {
      id: 'destroyerLeg', name: 'Destroyer Leg', kind: 'construct', icon: '🦿', raid: true,
      desc: 'Raid. A giant mechanical leg stamping down.',
      hp: 260, atk: 7, def: 6, interval: 1.4, element: 'physical', xp: 60, essence: 150,
      affinity: { arcane: 1.5, poison: 0 }, traits: { charge: { name: 'Stomp', every: 3, windup: 1.8, mult: 2.6 } }, analysisRate: 20, absorb: null,
      hidden: 'Interrupt or dodge the stomps.'
    },
    destroyerGolem: {
      id: 'destroyerGolem', name: 'Guardian Golem', kind: 'construct', icon: '🗿', raid: true,
      desc: 'Raid. Heavily armoured defenders on the fortress deck.',
      hp: 300, atk: 6, def: 12, interval: 1.9, element: 'physical', xp: 70, essence: 160,
      affinity: { poison: 0, water: 1.3 }, traits: {}, analysisRate: 20, absorb: null,
      hidden: 'Armour-piercing or water.'
    },
    destroyerCore: {
      id: 'destroyerCore', name: 'Overheating Core', kind: 'construct', icon: '🔆', raid: true, boss: true,
      desc: 'Raid. The Coronatite core is melting down. Destroy it or steal it before it explodes.',
      hp: 1200, atk: 8, def: 4, interval: 0, element: 'fire', xp: 900, essence: 3000,
      affinity: { fire: 0, poison: 0 }, traits: { aura: { element: 'fire', dps: 0.3 }, deadline: { sec: 45, text: 'The core detonates.' }, stealItem: { equip: 'coronatite', completes: true } }, analysisRate: 25, absorb: null,
      hidden: 'A successful Steal pulls the core out entirely.'
    },

    /* ======================= Overlord ======================= */
    skeletonWarrior: {
      id: 'skeletonWarrior', name: 'Skeleton Warrior', kind: 'undead', icon: '💀',
      desc: 'Low-tier undead in endless supply. Holy light shatters them.',
      hp: 80, atk: 9, def: 5, interval: 1.6, element: 'physical', xp: 40, essence: 40,
      affinity: { poison: 0, holy: 1.75, fire: 1.2 }, traits: {}, analysisRate: 8,
      absorb: { mana: 16, conditions: [{ type: 'analysis', value: 25 }], grants: [], items: { boneDust: [1, 2] } },
      hidden: 'Their bones make good crafting dust.'
    },
    theocracyKnight: {
      id: 'theocracyKnight', name: 'Theocracy Knight', kind: 'sapient', icon: '⚜',
      desc: 'A zealot of the Slane Theocracy. Disciplined, armoured, with a telegraphed holy lance.',
      hp: 95, atk: 10, def: 8, interval: 1.7, element: 'holy', xp: 45, essence: 50,
      affinity: {}, traits: { charge: { name: 'Holy Lance', every: 4, windup: 2.0, mult: 2.8 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A human soldier. Great Sage studies their tactics instead.' }], grants: [], items: {} },
      hidden: 'Interrupt the lance.'
    },
    archangelFlame: {
      id: 'archangelFlame', name: 'Archangel Flame', kind: 'spirit', icon: '👼',
      desc: 'A summoned angel of the 3rd tier. Immune to fire and holy, fragile to raw magic.',
      hp: 100, atk: 10, def: 4, interval: 1.5, element: 'holy', xp: 45, essence: 45,
      affinity: { fire: 0, holy: 0, arcane: 1.4, lightning: 1.3 }, traits: { regen: 0.01 }, analysisRate: 9,
      absorb: { mana: 16, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'holySmite', req: 6 }], items: { angelFeather: [1, 1] } },
      hidden: 'Its light can be taken for yourself.'
    },
    elderLich: {
      id: 'elderLich', name: 'Elder Lich', kind: 'undead', icon: '🧙‍♂️',
      desc: 'An undead caster hurling Fireballs. Shrugs off 1st- and 2nd-tier magic.',
      hp: 90, atk: 12, def: 3, interval: 2.2, element: 'fire', xp: 55, essence: 60,
      affinity: { poison: 0, holy: 1.75, fire: 0.5 }, traits: { magicImmunity: { maxTier: 2 } }, analysisRate: 8,
      absorb: { mana: 18, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'fireball', req: 5 }], items: { boneDust: [1, 1] } },
      hidden: 'Water Blade (tier 1) does nothing to it. Steel and holy light do.'
    },
    deathKnight: {
      id: 'deathKnight', name: 'Death Knight', kind: 'undead', icon: '🛡',
      desc: 'A towering undead knight. Survives one killing blow, every time.',
      hp: 160, atk: 12, def: 10, interval: 1.8, element: 'physical', xp: 70, essence: 80,
      affinity: { poison: 0, holy: 1.6 }, traits: { undying: true, charge: { name: 'Flamberge Cleave', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 7,
      absorb: { mana: 20, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 14 }], grants: [{ ability: 'undying', req: 5 }], items: { boneDust: [1, 2], cursedSteel: [0, 1] } },
      hidden: 'It always stands back up once. Plan for two kills.'
    },
    skeletalDragon: {
      id: 'skeletalDragon', name: 'Skeletal Dragon', kind: 'undead', icon: '🦴',
      desc: 'Immune to all magic of the 6th tier and below. Bring steel — or something far stronger.',
      hp: 200, atk: 14, def: 8, interval: 2.0, element: 'physical', xp: 90, essence: 100,
      affinity: { poison: 0, holy: 1.3 }, traits: { magicImmunity: { maxTier: 6 } }, analysisRate: 7,
      absorb: { mana: 22, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 14 }], grants: [{ ability: 'magicResistance', req: 4 }], items: { dragonBone: [1, 1] } },
      hidden: 'Only tier 7+ magic (Black Lightning, Explosion, Death) or physical skills hurt it.'
    },
    soulEater: {
      id: 'soulEater', name: 'Soul Eater', kind: 'undead', icon: '👁',
      desc: 'A bone horse that radiates fear. Without mental protection you freeze.',
      hp: 150, atk: 13, def: 5, interval: 1.5, element: 'physical', xp: 80, essence: 90,
      affinity: { poison: 0, holy: 1.6 }, traits: { fearAura: { every: 6, dur: 1.5 } }, analysisRate: 7,
      absorb: { mana: 22, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'despairAura', req: 5 }], items: { soulShard: [1, 1] } },
      hidden: 'Mental Fortitude research, or an amulet, ends the fear.'
    },
    thanatos: {
      id: 'thanatos', name: 'Grim Reaper Thanatos', kind: 'undead', icon: '⚰', boss: true,
      desc: 'Boss. A 10th-tier summon of death. Immune to magic up to the 7th tier, and its long chant kills outright.',
      hp: 480, atk: 7, def: 8, interval: 2.0, element: 'arcane', xp: 3000, essence: 9000,
      affinity: { poison: 0, holy: 1.5 },
      traits: { magicImmunity: { maxTier: 7 }, charge: { name: 'The Goal of All Life Is Death', every: 3, windup: 4.0, mult: 2.0, instantDeath: true } },
      analysisRate: 15,
      absorb: { mana: 40, conditions: [{ type: 'analysis', value: 75 }, { type: 'predatorLevel', value: 15 }], grants: [{ ability: 'death', req: 1 }], items: { soulShard: [3, 4] } },
      hidden: 'Interrupt or dodge the chant — or research Death Ward. Undying also saves you once.'
    },

    /* ---- Raid: Assault on the Great Tomb ---- */
    bloodfallen: {
      id: 'bloodfallen', name: 'Floor Guardian: Bloodfallen Ancestor', kind: 'undead', icon: '🧛', raid: true, boss: true,
      desc: 'Raid. A true vampire who drinks every wound she deals. Holy light burns her.',
      hp: 380, atk: 9, def: 8, interval: 1.4, element: 'physical', xp: 800, essence: 3000,
      affinity: { poison: 0, holy: 2.0 }, traits: { drain: { pct: 0.5 }, magicImmunity: { maxTier: 4 }, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.3 } }, analysisRate: 20, absorb: null,
      hidden: 'Out-damage the drain. Holy and tier-5+ magic work.'
    },
    frostWarlord: {
      id: 'frostWarlord', name: 'Floor Guardian: Frost Warlord', kind: 'beast', icon: '🧊', raid: true, boss: true,
      desc: 'Raid. A four-armed insect warrior in frost armour. Physical blows barely land.',
      hp: 480, atk: 10, def: 16, interval: 2.0, element: 'physical', xp: 900, essence: 3500,
      affinity: { physical: 0.5, fire: 1.6 }, traits: { charge: { name: 'Frozen Sky Slash', every: 3, windup: 2.4, mult: 3.2 } }, analysisRate: 20, absorb: null,
      hidden: 'Fire and armour-piercing; interrupt the slash.'
    },
    tombOverlord: {
      id: 'tombOverlord', name: 'The Overlord of Death', kind: 'undead', icon: '☠', raid: true, boss: true,
      desc: 'Raid boss. The master of the Great Tomb. Casts super-tier magic on a timer and reaches for your heart.',
      hp: 700, atk: 8, def: 8, interval: 2.2, element: 'arcane', xp: 5000, essence: 15000,
      affinity: { poison: 0, holy: 1.5 },
      traits: { magicImmunity: { maxTier: 5 }, fearAura: { every: 8, dur: 1.5 }, deadline: { sec: 120, text: 'Super-tier magic completes: Fallen Down.' }, charge: { name: 'Grasp Heart', every: 4, windup: 3.0, mult: 2.0, instantDeath: true } },
      analysisRate: 20, absorb: null,
      hidden: 'Fear, instant death and a two-minute clock: every Overlord lesson at once.'
    },

    /* ---- Secret zone: Storm Cavern (Jura) ---- */
    stormSlime: {
      id: 'stormSlime', name: 'Storm-Touched Slime', kind: 'beast', icon: '🫧',
      desc: 'A slime soaked in the dragon\'s leaking magicules. Slippery and crackling.',
      hp: 60, atk: 7, def: 2, interval: 1.2, element: 'lightning', xp: 30, essence: 40,
      affinity: { lightning: 0, physical: 0.8 }, traits: { evasion: 0.25 }, analysisRate: 10,
      absorb: { mana: 8, conditions: [{ type: 'analysis', value: 25 }], grants: [{ ability: 'stormSaturation', req: 8 }], items: { stormCrystal: [0, 1] } },
      hidden: 'A fellow slime. Absorbing them saturates you with storm magicules.'
    },
    tempestSerpent: {
      id: 'tempestSerpent', name: 'Tempest Serpent', kind: 'beast', icon: '🐉',
      desc: 'A serpent grown huge on storm magicules. Its bite stuns.',
      hp: 110, atk: 10, def: 5, interval: 1.6, element: 'lightning', xp: 45, essence: 60,
      affinity: { lightning: 0, water: 1.4 }, traits: { onHit: { status: 'stun', chance: 0.2, dur: 1.0 }, charge: { name: 'Thunder Coil', every: 4, windup: 2.0, mult: 2.8 } }, analysisRate: 9,
      absorb: { mana: 12, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { stormCrystal: [1, 1] } },
      hidden: 'Its crystals make a charm that channels the storm.'
    },

    /* ======================= Re:Zero ======================= */
    bowelHunter: {
      id: 'bowelHunter', name: 'Bowel Hunter', kind: 'sapient', icon: '🗡',
      desc: 'A smiling assassin with a curved blade. Strikes first, dodges a lot, bleeds you.',
      hp: 120, atk: 13, def: 4, interval: 1.1, element: 'physical', xp: 120, essence: 160,
      affinity: {}, traits: { firstStrike: true, evasion: 0.25, onHit: { status: 'poison', chance: 0.3, dur: 4, power: 0.3 } }, analysisRate: 7,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'An assassin, not prey.' }], grants: [], items: {} },
      drops: [{ equip: 'assassinKukri', chance: 0.02 }],
      hidden: 'Accuracy and unevadable attacks beat her footwork.'
    },
    mabeastWolgarm: {
      id: 'mabeastWolgarm', name: 'Wolgarm', kind: 'beast', icon: '🐕',
      desc: 'A mabeast pup whose bite leaves a curse mark. Too many marks and the curse kills.',
      hp: 130, atk: 11, def: 5, interval: 1.3, element: 'physical', xp: 110, essence: 140,
      affinity: { holy: 1.4, fire: 1.2 }, traits: { curse: { chance: 0.35, limit: 5 } }, analysisRate: 7,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'feralInstinct', req: 6 }], items: { mabeastHorn: [1, 1] } },
      hidden: 'Kill it fast or blind it; Curse Ward and Curse Cleansing buy time.'
    },
    guiltylowe: {
      id: 'guiltylowe', name: 'Guiltylowe', kind: 'beast', icon: '🦁',
      desc: 'A huge lion-like mabeast with a crushing pounce.',
      hp: 210, atk: 13, def: 9, interval: 2.0, element: 'physical', xp: 220, essence: 300,
      affinity: { fire: 1.3 }, traits: { charge: { name: 'Pounce', every: 3, windup: 2.0, mult: 3.0 }, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 7,
      absorb: { mana: 35, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 18 }], grants: [], items: { guiltyloweMane: [1, 1], mabeastHorn: [0, 1] } },
      hidden: 'Its mane makes formidable armour.'
    },
    cultFinger: {
      id: 'cultFinger', name: 'Witch Cult Finger', kind: 'sapient', icon: '🧥',
      desc: 'A hooded zealot of the Witch Cult. Strikes with hands you cannot see.',
      hp: 130, atk: 11, def: 6, interval: 1.5, element: 'physical', xp: 150, essence: 200,
      affinity: { holy: 1.3 }, traits: { unseen: true, charge: { name: 'Unseen Hand', every: 3, windup: 2.0, mult: 2.5 } }, analysisRate: 7,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A cultist. Great Sage studies their magic instead.' }], grants: [], items: {} },
      copy: { ability: 'shamak', analysis: 100 },
      drops: [{ item: 'gospelPage', chance: 0.2 }],
      hidden: 'They carry pages of their Gospel.'
    },
    archbishopSloth: {
      id: 'archbishopSloth', name: 'Archbishop of Sloth', kind: 'sapient', icon: '🤪', boss: true,
      desc: 'Boss. A twitching archbishop who fights with invisible hands and jumps to another body when killed — unless Great Sage knows which body is really him.',
      hp: 380, atk: 9, def: 6, interval: 1.6, element: 'physical', xp: 8000, essence: 30000,
      affinity: { holy: 1.5 },
      traits: { unseen: true, charge: { name: 'Unseen Hands', every: 3, windup: 2.5, mult: 3.0 }, possession: { times: 3, hpPct: 0.4 } },
      analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'Not a meal. Replicate his authority by analysing him fully.' }], grants: [], items: {} },
      copy: { ability: 'unseenHand', analysis: 100 },
      drops: [{ item: 'gospelPage', chance: 1 }],
      hidden: 'Full analysis lets you destroy the true body the first time.'
    },

    /* ---- Raid: Subjugation of the White Whale ---- */
    fogWhale: {
      id: 'fogWhale', name: 'Fog Clone', kind: 'beast', icon: '🌫', raid: true,
      desc: 'Raid. A copy of the whale made of mist. Its breath erases.',
      hp: 300, atk: 9, def: 6, interval: 1.8, element: 'physical', xp: 300, essence: 600,
      affinity: { fire: 1.3 }, traits: { unseen: true, charge: { name: 'Mist Breath', every: 3, windup: 2.2, mult: 1.6, erase: true } }, analysisRate: 20, absorb: null,
      hidden: 'Interrupt the breath or lose everything you built up.'
    },
    whiteWhale: {
      id: 'whiteWhale', name: 'The White Whale', kind: 'beast', icon: '🐋', raid: true, boss: true,
      desc: 'Raid boss. One of the Three Great Mabeasts. Its fog erases buffs, mana and memory alike.',
      hp: 1000, atk: 10, def: 9, interval: 2.0, element: 'physical', xp: 6000, essence: 20000,
      affinity: { fire: 1.2, holy: 1.2 }, traits: { charge: { name: 'Erasing Fog', every: 4, windup: 3.0, mult: 1.5, erase: true }, drain: { pct: 0.2 } }, analysisRate: 15, absorb: null,
      hidden: 'Each failed attempt teaches you (Insight). Keep an interrupt ready for the fog.'
    },
    whaleFrenzy: {
      id: 'whaleFrenzy', name: 'The White Whale (Frenzied)', kind: 'beast', icon: '🐋', raid: true, boss: true,
      desc: 'Raid. Wounded and desperate, the whale thrashes. It will flee into the fog if you are too slow.',
      hp: 600, atk: 13, def: 8, interval: 1.4, element: 'physical', xp: 6000, essence: 20000,
      affinity: { fire: 1.2, holy: 1.2 }, traits: { enrage: { below: 0.5, atkMult: 1.3, speedMult: 1.3 }, deadline: { sec: 60, text: 'The whale vanishes into the fog.' } }, analysisRate: 20, absorb: null,
      hidden: 'Pure burst. Sixty seconds.'
    },
    /* ======================= JoJo: Stardust Crusaders ======================= */
    grayFly: {
      id: 'grayFly', name: 'Gray Fly', kind: 'sapient', icon: '🪲',
      desc: 'Stand user (Tower of Gray). A tiny, impossibly fast Stand that rips out tongues.',
      hp: 90, atk: 10, def: 4, interval: 1.1, element: 'physical', xp: 150, essence: 200,
      affinity: {}, traits: { standUser: true, evasion: 0.3 }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'towerOfGray', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Accuracy beats its speed. Without a Stand you cannot even see it.'
    },
    rubberSoul: {
      id: 'rubberSoul', name: 'Rubber Soul', kind: 'sapient', icon: '🟡',
      desc: 'Stand user (Yellow Temperance). Wears a flesh-eating jelly that swallows blows.',
      hp: 160, atk: 10, def: 10, interval: 1.8, element: 'physical', xp: 170, essence: 220,
      affinity: { fire: 1.2 }, traits: { standUser: true, onHit: { status: 'poison', chance: 0.3, dur: 4, power: 0.3 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'yellowTemperance', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Its armour soaks hits; fire and piercing get through.'
    },
    holHorse: {
      id: 'holHorse', name: 'Hol Horse', kind: 'sapient', icon: '🤠',
      desc: 'Stand user (Emperor). A gunslinger whose bullets turn in mid-air.',
      hp: 120, atk: 10, def: 6, interval: 1.5, element: 'physical', xp: 180, essence: 240,
      affinity: {}, traits: { standUser: true, firstStrike: true, charge: { name: 'Emperor: Homing Shot', every: 3, windup: 1.8, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'emperor', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Interrupt the aimed shot.'
    },
    jGeil: {
      id: 'jGeil', name: 'J. Geil', kind: 'sapient', icon: '🪞',
      desc: 'Stand user (Hanged Man). Strikes from inside reflections.',
      hp: 110, atk: 10, def: 6, interval: 1.6, element: 'physical', xp: 180, essence: 240,
      affinity: {}, traits: { standUser: true, charge: { name: 'Hanged Man: Mirror Slash', every: 3, windup: 2.0, mult: 3.2 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'hangedMan', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'With a Stand of your own, you can see the reflection move.'
    },
    ndoul: {
      id: 'ndoul', name: 'N\'Doul', kind: 'sapient', icon: '💧',
      desc: 'Stand user (Geb). Blind, patient, and listening for you from four kilometres away.',
      hp: 110, atk: 10, def: 6, interval: 2.0, element: 'water', xp: 200, essence: 260,
      affinity: { lightning: 1.3 }, traits: { standUser: true, charge: { name: 'Geb: Water Claw', every: 3, windup: 1.6, mult: 2.8 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'geb', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Every second attack is a water claw. Lightning carries along the water.'
    },
    fleshBudZombie: {
      id: 'fleshBudZombie', name: 'Flesh-bud Zombie', kind: 'undead', icon: '🧟',
      desc: 'One of DIO\'s vampiric servants. It drinks your blood and its wounds close on their own.',
      hp: 120, atk: 9, def: 7, interval: 1.6, element: 'physical', xp: 160, essence: 210,
      affinity: { holy: 2.0, fire: 1.3 }, traits: { drain: { pct: 0.2 }, regen: 0.004 }, analysisRate: 8,
      absorb: { mana: 18, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { stoneMaskShard: [0, 1] } },
      hidden: 'Holy light and fire. Kill it fast before it heals.'
    },
    mariah: {
      id: 'mariah', name: 'Mariah', kind: 'sapient', icon: '🔌',
      desc: 'Stand user (Bastet). Touch her socket and everything metal is drawn to you — at speed.',
      hp: 110, atk: 9, def: 5, interval: 1.5, element: 'physical', xp: 220, essence: 280,
      affinity: {}, traits: { standUser: true, charge: { name: 'Bastet: Magnetic Crush', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'bastet', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Interrupt the crush; the pull itself is harmless.'
    },
    alessi: {
      id: 'alessi', name: 'Alessi', kind: 'sapient', icon: '🌑',
      desc: 'Stand user (Sethan). His shadow turns you back into a child — erasing what you had prepared.',
      hp: 120, atk: 9, def: 6, interval: 1.6, element: 'physical', xp: 220, essence: 280,
      affinity: {}, traits: { standUser: true, charge: { name: 'Sethan: Shadow Regression', every: 4, windup: 2.5, mult: 2.0, erase: true } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'sethan', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'arrowFragment', chance: 0.05 }],
      hidden: 'Interrupt the regression or lose your buffs, mana and cooldowns.'
    },
    darby: {
      id: 'darby', name: 'Daniel J. D\'Arby', kind: 'sapient', icon: '🃏', boss: true,
      desc: 'Boss. A professional gambler (Osiris). Lose the bet and he keeps your soul.',
      hp: 280, atk: 7, def: 6, interval: 1.6, element: 'arcane', xp: 6000, essence: 20000,
      affinity: {}, traits: { standUser: true, deadline: { sec: 90, text: 'You lose the bet. D\'Arby takes your soul.', curse: true }, charge: { name: 'Osiris: Called Bluff', every: 3, windup: 2.2, mult: 3.0 } }, analysisRate: 16,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'osiris', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 1, n: 2 }, { item: 'arrowFragment', chance: 0.3 }],
      hidden: 'Ninety seconds to win. Curse time stretches the deadline.'
    },
    petShop: {
      id: 'petShop', name: 'Pet Shop', kind: 'sapient', icon: '🦅', raid: true, boss: true,
      desc: 'Raid. The mansion\'s guard falcon (Horus). Ice spears, and it strikes first.',
      hp: 220, atk: 7, def: 5, interval: 1.2, element: 'water', xp: 3000, essence: 9000,
      affinity: { fire: 1.3 }, traits: { standUser: true, evasion: 0.3, firstStrike: true, charge: { name: 'Horus: Ice Spears', every: 3, windup: 1.8, mult: 3.0 } }, analysisRate: 20,
      absorb: null,
      hidden: 'Fast and evasive. Accuracy and interrupts.'
    },
    vanillaIce: {
      id: 'vanillaIce', name: 'Vanilla Ice', kind: 'sapient', icon: '🕳', raid: true, boss: true,
      desc: 'Raid. Cream swallows him and everything in its path into the void.',
      hp: 280, atk: 7, def: 8, interval: 1.6, element: 'arcane', xp: 4000, essence: 12000,
      affinity: {}, traits: { standUser: true, charge: { name: 'Cream: Void', every: 3, windup: 2.5, mult: 3.5, erase: true } }, analysisRate: 20,
      absorb: null,
      hidden: 'The void erases buffs, mana and cooldowns. Interrupt it.'
    },
    dio: {
      id: 'dio', name: 'DIO', kind: 'sapient', icon: '🧛', raid: true, boss: true,
      desc: 'Raid. The vampire and his Stand, The World. ZA WARUDO stops time — and you with it.',
      hp: 340, atk: 7, def: 9, interval: 1.3, element: 'physical', xp: 12000, essence: 40000,
      affinity: { holy: 2.0, fire: 1.2 }, traits: { standUser: true, regen: 0.001, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'ZA WARUDO', every: 4, windup: 2.5, mult: 3.2, timeStop: 2.5 } }, analysisRate: 20,
      absorb: null,
      hidden: 'Interrupt ZA WARUDO during the wind-up, or be frozen for 2.5 seconds. With The World equipped, stopped time cannot hold you.'
    },
    /* ======================= Secret zones (content batch) ======================= */
    crimsonDemon: {
      id: 'crimsonDemon', name: 'Crimson Demon Villager', kind: 'sapient', icon: '🧣',
      desc: 'Every Crimson Demon introduces themselves with a pose. Then the Light of Saber cuts you in half. One shy girl only whispers her name — YUNYUN — and asks if you would like to be friends.',
      hp: 110, atk: 15, def: 3, interval: 2.0, element: 'arcane', xp: 90, essence: 110,
      affinity: {}, traits: { charge: { name: 'Light of Saber', every: 3, windup: 1.8, mult: 3.2 } }, analysisRate: 10,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A person. Great Sage studies their magic instead.' }], grants: [], items: {} },
      copy: { ability: 'lightOfSaber', analysis: 100 },
      drops: [{ item: 'crimsonCloth', chance: 0.3 }],
      hidden: 'Interrupt the pose — the blade comes right after it.'
    },
    mageKiller: {
      id: 'mageKiller', name: 'Mage-Killer', kind: 'construct', icon: '🤖',
      desc: 'An ancient anti-magic weapon, kept as a toy. No tiered magic touches it.',
      hp: 170, atk: 11, def: 10, interval: 2.0, element: 'physical', xp: 100, essence: 130,
      affinity: { physical: 1.2 }, traits: { magicImmunity: { maxTier: 10 } }, analysisRate: 9,
      absorb: { mana: 20, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { antiMagicCore: [1, 1] } },
      hidden: 'Tiered magic is useless. Steel, Stands and untiered skills are not.'
    },
    zuranonAcolyte: {
      id: 'zuranonAcolyte', name: 'Zurrernorn Acolyte', kind: 'sapient', icon: '🕯',
      desc: 'A death cultist feeding negative energy into the Orb of Death.',
      hp: 100, atk: 13, def: 4, interval: 2.0, element: 'arcane', xp: 70, essence: 80,
      affinity: { holy: 1.4 }, traits: { charge: { name: 'Negative Burst', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A person. Great Sage studies their magic instead.' }], grants: [], items: {} },
      copy: { ability: 'negativeBurst', analysis: 100 },
      drops: [{ item: 'orbFragment', chance: 0.25 }],
      hidden: 'They carry fragments of the Orb of Death.'
    },
    boneVulture: {
      id: 'boneVulture', name: 'Bone Vulture', kind: 'undead', icon: '🦅',
      desc: 'A skeletal bird summoned in flocks. Hard to hit, easy to break.',
      hp: 80, atk: 12, def: 2, interval: 1.3, element: 'physical', xp: 55, essence: 70,
      affinity: { poison: 0, holy: 1.8, physical: 1.2 }, traits: { evasion: 0.25 }, analysisRate: 9,
      absorb: { mana: 14, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { vultureFeather: [1, 1], boneDust: [0, 1] } },
      hidden: 'Accuracy helps. Holy light shatters it.'
    },
    garfiel: {
      id: 'garfiel', name: 'Garfiel Tinsel', kind: 'sapient', icon: '🐯',
      desc: 'The Sanctuary\'s guardian. While his feet touch the ground the earth itself heals him.',
      hp: 170, atk: 12, def: 9, interval: 1.7, element: 'physical', xp: 300, essence: 380,
      affinity: {}, traits: { regen: 0.003, enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 }, charge: { name: 'Beast Transformation', every: 4, windup: 2.2, mult: 3.4 } }, analysisRate: 7,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'He is a person (mostly). Great Sage studies his Divine Protection instead.' }], grants: [], items: {} },
      copy: { ability: 'earthSpirit', analysis: 100 },
      drops: [{ item: 'sanctuaryStone', chance: 0.35 }],
      hidden: 'Burst him down before the earth heals him. Interrupt the transformation.'
    },
    trialShade: {
      id: 'trialShade', name: 'Shade of the Trial', kind: 'spirit', icon: '👤',
      desc: 'Your own past, given a shape. It knows exactly what you were planning.',
      hp: 150, atk: 12, def: 5, interval: 1.8, element: 'arcane', xp: 200, essence: 260,
      affinity: { holy: 1.5 }, traits: { charge: { name: 'Regret', every: 4, windup: 2.4, mult: 2.0, erase: true } }, analysisRate: 8,
      absorb: { mana: 24, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { sanctuaryStone: [1, 1] } },
      hidden: 'Interrupt Regret or lose your buffs, mana and cooldowns.'
    },
    mannish: {
      id: 'mannish', name: 'Mannish Boy', kind: 'sapient', icon: '👶',
      desc: 'Stand user (Death 13). A baby. A terrifying baby. He kills you in your dreams.',
      hp: 90, atk: 10, def: 4, interval: 1.6, element: 'arcane', xp: 240, essence: 300,
      affinity: {}, traits: { standUser: true, unseen: true, charge: { name: 'Death 13: Lali-ho!', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} },
      copy: { ability: 'death13', analysis: 100 },
      drops: [{ item: 'tarotCard', chance: 0.25 }, { item: 'dreamSand', chance: 0.3 }],
      hidden: 'His scythe comes from nowhere. Spirit Sight or a high analysis shows it.'
    },
    dreamPhantom: {
      id: 'dreamPhantom', name: 'Nightmare Clown', kind: 'spirit', icon: '🤡',
      desc: 'A carnival figure from Death 13\'s dream. Fear is how it eats.',
      hp: 130, atk: 11, def: 5, interval: 1.7, element: 'arcane', xp: 220, essence: 280,
      affinity: { holy: 1.5 }, traits: { fearAura: { every: 10, dur: 1.2 }, evasion: 0.15 }, analysisRate: 9,
      absorb: { mana: 22, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { dreamSand: [1, 1] } },
      hidden: 'Mental Fortitude stops the fear.'
    },

    /* ---- Raid: Hans, the Deadly Poison Slime (KonoSuba) ---- */
    poisonSlime: {
      id: 'poisonSlime', name: 'Poison Sludge', kind: 'beast', icon: '🟣', raid: true,
      desc: 'Raid. Bits of Hans seeping out of the hot springs. Every touch poisons.',
      hp: 120, atk: 8, def: 3, interval: 1.6, element: 'poison', xp: 40, essence: 80,
      affinity: { fire: 1.5, poison: 0 }, traits: { onHit: { status: 'poison', chance: 0.5, dur: 4, power: 0.25 } }, analysisRate: 20, absorb: null,
      hidden: 'Fire boils it away. Poison does nothing.'
    },
    hans: {
      id: 'hans', name: 'Hans', kind: 'beast', icon: '🧔', raid: true, boss: true,
      desc: 'Raid. A Demon King general posing as a guest at the hot springs. His grip melts flesh.',
      hp: 360, atk: 10, def: 7, interval: 1.6, element: 'poison', xp: 600, essence: 2500,
      affinity: { fire: 1.4, poison: 0 }, traits: { onHit: { status: 'poison', chance: 0.4, dur: 5, power: 0.3 }, charge: { name: 'Corrosive Grab', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 20, absorb: null,
      hidden: 'Interrupt the grab. Fire.'
    },
    hansTrue: {
      id: 'hansTrue', name: 'Hans, Deadly Poison Slime', kind: 'beast', icon: '🟪', raid: true, boss: true,
      desc: 'Raid. A slime the size of a mountain, swallowing everything. You know a thing or two about that.',
      hp: 750, atk: 9, def: 4, interval: 1.8, element: 'poison', xp: 2000, essence: 6000,
      affinity: { fire: 1.5, poison: 0, arcane: 1.3 }, traits: { aura: { element: 'poison', dps: 0.08 }, regen: 0.002, deadline: { sec: 90, text: 'Hans reaches the hot springs. Alcanretia is poisoned.' } }, analysisRate: 20, absorb: null,
      hidden: 'Ninety seconds. Burn it, or blow it up.'
    },
    /* ---- Raid: Jaldabaoth (Overlord) ---- */
    evilInsect: {
      id: 'evilInsect', name: 'Gate of Flames Insect', kind: 'beast', icon: '🪲', raid: true,
      desc: 'Raid. Demonic insects pour out of the wall of hellfire around the capital.',
      hp: 110, atk: 9, def: 6, interval: 1.4, element: 'fire', xp: 60, essence: 120,
      affinity: { fire: 0.3, water: 1.5 }, traits: { onHit: { status: 'burn', chance: 0.3, dur: 3, power: 0.2 } }, analysisRate: 20, absorb: null,
      hidden: 'They live in fire. Water drowns them.'
    },
    maidDemon: {
      id: 'maidDemon', name: 'Demonic Maid', kind: 'sapient', icon: '🎭', raid: true,
      desc: 'Raid. Masked maids serving Jaldabaoth. Graceful, evasive, merciless.',
      hp: 200, atk: 10, def: 7, interval: 1.4, element: 'physical', xp: 300, essence: 900,
      affinity: {}, traits: { evasion: 0.25, charge: { name: 'Cleaning Up', every: 3, windup: 1.8, mult: 3.0 } }, analysisRate: 20, absorb: null,
      hidden: 'Accuracy and interrupts.'
    },
    jaldabaoth: {
      id: 'jaldabaoth', name: 'Jaldabaoth', kind: 'sapient', icon: '😈', raid: true, boss: true,
      desc: 'Raid. A demon emperor in a mask. His voice commands, and his hellfire burns souls.',
      hp: 420, atk: 8, def: 9, interval: 1.8, element: 'fire', xp: 5000, essence: 16000,
      affinity: { holy: 1.6, fire: 0.3 }, traits: { magicImmunity: { maxTier: 4 }, fearAura: { every: 9, dur: 1.2 }, onHit: { status: 'burn', chance: 0.4, dur: 4, power: 0.3 }, enrage: { below: 0.3, atkMult: 1.3, speedMult: 1.2 }, charge: { name: 'Hellfire', every: 4, windup: 2.6, mult: 3.5 } }, analysisRate: 18, absorb: null,
      hidden: 'Fire barely touches him. Holy light, mind protection and an interrupt for Hellfire.'
    },
    /* ---- Raid: The Great Rabbit (Re:Zero) ---- */
    rabbitSwarm: {
      id: 'rabbitSwarm', name: 'Horned Rabbits', kind: 'beast', icon: '🐇', raid: true,
      desc: 'Raid. Small, fast, endless. They eat everything — including each other.',
      hp: 70, atk: 8, def: 2, interval: 0.9, element: 'physical', xp: 30, essence: 70,
      affinity: { fire: 1.4 }, traits: { drain: { pct: 0.3 } }, analysisRate: 25, absorb: null,
      hidden: 'Kill them fast; every bite heals them.'
    },
    rabbitTide: {
      id: 'rabbitTide', name: 'Rabbit Tide', kind: 'beast', icon: '🌊', raid: true, boss: true,
      desc: 'Raid. Ten thousand rabbits moving as one mouth.',
      hp: 520, atk: 7, def: 4, interval: 1.0, element: 'physical', xp: 1200, essence: 4000,
      affinity: { fire: 1.5, lightning: 1.3 }, traits: { aura: { element: 'physical', dps: 0.08 }, regen: 0.002 }, analysisRate: 18, absorb: null,
      hidden: 'Area damage — fire and lightning — thins it out. Do not let it heal.'
    },
    rabbitMother: {
      id: 'rabbitMother', name: 'The Great Rabbit', kind: 'beast', icon: '🐰', raid: true, boss: true,
      desc: 'Raid. One of the Three Great Mabeasts. The original — every other rabbit is her copy.',
      hp: 420, atk: 9, def: 6, interval: 1.2, element: 'physical', xp: 6000, essence: 20000,
      affinity: { fire: 1.3 }, traits: { drain: { pct: 0.15 }, enrage: { below: 0.5, atkMult: 1.3, speedMult: 1.3 }, deadline: { sec: 90, text: 'The swarm multiplies past counting. You are eaten.' }, charge: { name: 'Feeding Frenzy', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 18, absorb: null,
      hidden: 'Ninety seconds. Kill the original and the swarm dies with her.'
    },
    /* ---- Raid: Awakening of the Pillar Men (JoJo) ---- */
    esidisi: {
      id: 'esidisi', name: 'Esidisi', kind: 'sapient', icon: '🔥', raid: true, boss: true,
      desc: 'Raid. A Pillar Man whose blood boils at 500 degrees. Then he cries, and calms down.',
      hp: 240, atk: 8, def: 7, interval: 1.5, element: 'fire', xp: 3000, essence: 9000,
      affinity: { holy: 2.0, fire: 0.5 }, traits: { onHit: { status: 'burn', chance: 0.4, dur: 4, power: 0.3 }, charge: { name: 'Heat Mode: Boiling Blood', every: 3, windup: 2.0, mult: 3.0 } }, analysisRate: 20, absorb: null,
      hidden: 'Sunlight — holy damage — is what Pillar Men fear.'
    },
    wamuu: {
      id: 'wamuu', name: 'Wamuu', kind: 'sapient', icon: '🌪', raid: true, boss: true,
      desc: 'Raid. The warrior of the Pillar Men. His Divine Sandstorm is a tornado fired from his arms.',
      hp: 280, atk: 8, def: 8, interval: 1.3, element: 'physical', xp: 3500, essence: 11000,
      affinity: { holy: 2.0 }, traits: { evasion: 0.25, firstStrike: true, charge: { name: 'Wind Mode: Divine Sandstorm', every: 3, windup: 2.2, mult: 3.6 } }, analysisRate: 20, absorb: null,
      hidden: 'An honourable warrior — and a fast one. Interrupt the Sandstorm.'
    },
    kars: {
      id: 'kars', name: 'Kars', kind: 'sapient', icon: '🗿', raid: true, boss: true,
      desc: 'Raid. The leader of the Pillar Men, chasing the Red Stone of Aja to become the Ultimate Life Form.',
      hp: 360, atk: 8, def: 9, interval: 1.3, element: 'physical', xp: 12000, essence: 40000,
      affinity: { holy: 2.2 }, traits: { regen: 0.002, enrage: { below: 0.3, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Light Mode: Shining Blades', every: 3, windup: 2.0, mult: 3.4 } }, analysisRate: 20, absorb: null,
      hidden: 'Holy light (sunlight) and Hamon. Do not let him regenerate.'
    },
    /* ======================= Fate/stay night ======================= */
    dragonToothWarrior: {
      id: 'dragonToothWarrior', name: 'Dragon Tooth Warrior', kind: 'construct', icon: '💀',
      desc: 'A skeleton familiar grown from a dragon\'s tooth. A Caster makes them by the hundred.',
      hp: 100, atk: 10, def: 8, interval: 1.6, element: 'physical', xp: 260, essence: 320,
      affinity: { holy: 1.5, physical: 0.8, poison: 0 }, traits: {}, analysisRate: 10,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'magicCircuits', req: 6 }], items: { dragonTooth: [1, 2] } },
      hidden: 'Absorb a few: their circuits are worth having.'
    },
    hassan: {
      id: 'hassan', name: 'Hassan of the Cursed Arm', kind: 'sapient', icon: '🗡',
      desc: 'Servant · Assassin. A skull mask in the dark, and an arm that should not exist.',
      hp: 95, atk: 10, def: 4, interval: 1.4, element: 'arcane', xp: 320, essence: 420,
      affinity: { holy: 1.3 }, traits: { servantClass: 'assassin', unseen: true, evasion: 0.15, charge: { name: 'Zabaniya', every: 4, windup: 2.4, mult: 3.4 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'hassan', analysis: 100 },
      hidden: 'Unseen strikes. A Servant of your own — and Spirit Sight — make this fair.'
    },
    lancerCu: {
      id: 'lancerCu', name: 'Lancer (Cú Chulainn)', kind: 'sapient', icon: '🔱',
      desc: 'Servant · Lancer. Fast, cheerful, and ordered to fight but not to win. He still might.',
      hp: 75, atk: 7, def: 6, interval: 1.2, element: 'physical', xp: 380, essence: 500,
      affinity: {}, traits: { servantClass: 'lancer', evasion: 0.15, undying: true, charge: { name: 'Gae Bolg', every: 4, windup: 2.4, mult: 3.8 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'cuChulainn', analysis: 100 },
      drops: [{ item: 'familiarFeather', chance: 0.2 }],
      hidden: 'Battle Continuation: he survives one lethal blow. Interrupt Gae Bolg.'
    },
    ironBird: {
      id: 'ironBird', name: 'Shtilfliege', kind: 'construct', icon: '🐦',
      desc: 'A bird of wire and hair, sent by a little girl in white. It fires needles of mana.',
      hp: 85, atk: 11, def: 4, interval: 1.0, element: 'arcane', xp: 240, essence: 300,
      affinity: { lightning: 1.5, poison: 0 }, traits: { evasion: 0.2 }, analysisRate: 10,
      absorb: { mana: 26, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { familiarFeather: [1, 2] } },
      hidden: 'Fast and evasive. Lightning shorts it out.'
    },
    casterMedea: {
      id: 'casterMedea', name: 'Caster (Medea)', kind: 'sapient', icon: '📖',
      desc: 'Servant · Caster. The temple on the mountain is her workshop. Her spells are older than tiered magic.',
      hp: 120, atk: 11, def: 4, interval: 2.2, element: 'arcane', xp: 420, essence: 560,
      affinity: { physical: 1.3 }, traits: { servantClass: 'caster', barrier: { minMult: 3 }, charge: { name: 'Divine Words', every: 3, windup: 2.6, mult: 3.4 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'medea', analysis: 100 },
      drops: [{ item: 'jewelGem', chance: 0.2 }],
      hidden: 'Break her barrier with one strong hit (3× ATK or more). She is fragile up close.'
    },
    kojiro: {
      id: 'kojiro', name: 'Assassin (Sasaki Kojirō)', kind: 'sapient', icon: '🌙',
      desc: 'Servant · Assassin. A nameless swordsman guarding the temple gate, who learned to cut a swallow out of the air.',
      hp: 80, atk: 7, def: 5, interval: 1.4, element: 'physical', xp: 420, essence: 560,
      affinity: {}, traits: { servantClass: 'assassin', evasion: 0.3, firstStrike: true, charge: { name: 'Tsubame Gaeshi', every: 3, windup: 1.8, mult: 3.6 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'kojiro', analysis: 100 },
      hidden: 'A third of your blows miss. Accuracy, and a Rider is a poor choice here.'
    },
    homunculus: {
      id: 'homunculus', name: 'Einzbern Homunculus', kind: 'sapient', icon: '🤍',
      desc: 'A maid made in a flask, carrying a halberd far too large for her.',
      hp: 70, atk: 8, def: 8, interval: 1.7, element: 'physical', xp: 360, essence: 460,
      affinity: {}, traits: { charge: { name: 'Halberd Sweep', every: 3, windup: 2.0, mult: 2.8 } }, analysisRate: 9,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'An artificial person. Great Sage declines.' }], grants: [], items: {} },
      drops: [{ item: 'jewelGem', chance: 0.25 }],
      hidden: 'Interrupt the sweep.'
    },
    riderMedusa: {
      id: 'riderMedusa', name: 'Rider (Medusa)', kind: 'sapient', icon: '🐍',
      desc: 'Servant · Rider. Chains, a blindfold — and behind it, eyes that turn the world to stone.',
      hp: 60, atk: 7, def: 5, interval: 1.2, element: 'physical', xp: 440, essence: 600,
      affinity: {}, traits: { servantClass: 'rider', evasion: 0.15, fearAura: { every: 11, dur: 1.4 }, charge: { name: 'Bellerophon', every: 5, windup: 2.8, mult: 4.2 } }, analysisRate: 8,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'medusa', analysis: 100 },
      hidden: 'Mystic Eyes of Petrification: Mental Fortitude keeps you moving. Interrupt Bellerophon.'
    },
    heracles: {
      id: 'heracles', name: 'Berserker (Heracles)', kind: 'sapient', icon: '💢', boss: true,
      desc: 'Servant · Berserker. A mountain of muscle that does not stop. God Hand: he has died before, and come back.',
      hp: 115, atk: 5, def: 9, interval: 1.6, element: 'physical', xp: 15000, essence: 50000,
      affinity: {}, traits: { servantClass: 'berserker', possession: { times: 3, hpPct: 0.25 }, enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Nine Lives', every: 4, windup: 2.4, mult: 3.8 } }, analysisRate: 6,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'heracles', analysis: 100 },
      drops: [{ item: 'grailShard', chance: 0.5 }],
      hidden: 'God Hand revives him unless Great Sage has fully analysed him. A Berserker takes and deals extra damage with every class.'
    },
    archerEmiya: {
      id: 'archerEmiya', name: 'Archer (EMIYA)', kind: 'sapient', icon: '🏹',
      desc: 'Servant · Archer. Red coat, white hair, two swords — and a hill of thousands more behind him.',
      hp: 70, atk: 10, def: 7, interval: 1.4, element: 'physical', xp: 520, essence: 700,
      affinity: {}, traits: { servantClass: 'archer', regen: 0.002, charge: { name: 'Caladbolg II', every: 4, windup: 2.6, mult: 4.0 } }, analysisRate: 7,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit. Predator cannot hold it — Great Sage studies its legend instead.' }], grants: [], items: {} },
      copy: { ability: 'emiya', analysis: 100 },
      drops: [{ item: 'projectedSword', chance: 0.35 }],
      hidden: 'A Lancer has the advantage; a Saber is at a disadvantage. Interrupt the broken phantasm.'
    },
    projectedBlade: {
      id: 'projectedBlade', name: 'Projected Blades', kind: 'construct', icon: '⚔',
      desc: 'Swords rain from the sky of the reality marble — copies, but sharp ones. Their cuts keep bleeding.',
      hp: 65, atk: 9, def: 9, interval: 1.1, element: 'physical', xp: 320, essence: 420,
      affinity: { lightning: 1.3, poison: 0 }, traits: { onHit: { status: 'poison', chance: 0.3, dur: 4, power: 0.2 } }, analysisRate: 10,
      absorb: { mana: 30, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { projectedSword: [1, 1] } },
      hidden: 'They are armoured. Pierce them.'
    },

    /* ---- Raid: The Fourth Holy Grail War (Fate) ---- */
    kingsArmy: {
      id: 'kingsArmy', name: 'Ionioi Hetairoi Soldiers', kind: 'sapient', icon: '🛡', raid: true,
      desc: 'Raid. The King of Conquerors\' army, summoned into a desert of his own heart.',
      hp: 135, atk: 8, def: 8, interval: 1.4, element: 'physical', xp: 200, essence: 600,
      affinity: {}, traits: {}, analysisRate: 20, absorb: null,
      hidden: 'Wave after wave. Pace your mana.'
    },
    lancelot: {
      id: 'lancelot', name: 'Berserker (Lancelot)', kind: 'sapient', icon: '🖤', raid: true, boss: true,
      desc: 'Raid. A black knight who turns anything he holds into his Noble Phantasm.',
      hp: 175, atk: 6, def: 9, interval: 1.2, element: 'physical', xp: 4000, essence: 14000,
      affinity: {}, traits: { servantClass: 'berserker', enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Arondight', every: 4, windup: 2.2, mult: 3.8 } }, analysisRate: 18, absorb: null,
      hidden: 'Berserker: both of you hit harder. Interrupt Arondight.'
    },
    gilgameshBoss: {
      id: 'gilgameshBoss', name: 'Archer (Gilgamesh)', kind: 'sapient', icon: '👑', raid: true, boss: true,
      desc: 'Raid. The King of Heroes. The Gate of Babylon opens behind him — and he has not even drawn Ea yet.',
      hp: 290, atk: 8, def: 10, interval: 1.0, element: 'arcane', xp: 15000, essence: 50000,
      affinity: {}, traits: { servantClass: 'archer', firstStrike: true, magicImmunity: { maxTier: 6 }, charge: { name: 'Enuma Elish', every: 6, windup: 3.0, mult: 5.5 } }, analysisRate: 16, absorb: null,
      hidden: 'A Lancer beats an Archer. Interrupt Enuma Elish — or answer it with a Command Seal.'
    },
    /* ---- Raid: The Corrupted Grail (Fate) ---- */
    shadowServant: {
      id: 'shadowServant', name: 'Shadow Servant', kind: 'spirit', icon: '🌑', raid: true,
      desc: 'Raid. A Servant eaten by the black mud, wearing its shape.',
      hp: 130, atk: 9, def: 7, interval: 1.4, element: 'arcane', xp: 600, essence: 2000,
      affinity: { holy: 1.6 }, traits: { servantClass: 'rider', curse: { chance: 0.25, limit: 8 } }, analysisRate: 20, absorb: null,
      hidden: 'Curse marks build up. Holy light burns it.'
    },
    saberAlterBoss: {
      id: 'saberAlterBoss', name: 'Saber Alter', kind: 'sapient', icon: '⚫', raid: true, boss: true,
      desc: 'Raid. The King of Knights, corrupted. Her dark Excalibur cuts through the cavern.',
      hp: 115, atk: 5, def: 10, interval: 1.4, element: 'arcane', xp: 15000, essence: 60000,
      affinity: { holy: 1.4 }, traits: { servantClass: 'saber', magicImmunity: { maxTier: 7 }, enrage: { below: 0.3, atkMult: 1.3, speedMult: 1.2 }, charge: { name: 'Excalibur Morgan', every: 5, windup: 3.0, mult: 5.0 } }, analysisRate: 16, absorb: null,
      hidden: 'Magic Resistance stops tier ≤7 magic. An Archer has the class advantage.'
    },
    angraMainyu: {
      id: 'angraMainyu', name: 'Angra Mainyu', kind: 'spirit', icon: '🕳', raid: true, boss: true,
      desc: 'Raid. All the World\'s Evils, waiting to be born from the Grail.',
      hp: 545, atk: 8, def: 6, interval: 1.5, element: 'arcane', xp: 25000, essence: 90000,
      affinity: { holy: 1.8 }, traits: { aura: { element: 'arcane', dps: 0.08 }, curse: { chance: 0.3, limit: 8 }, deadline: { sec: 100, text: 'The Grail overflows. Fuyuki drowns in black mud.' } }, analysisRate: 16, absorb: null,
      hidden: '100 seconds. Holy damage, Curse Ward and every Noble Phantasm you have.'
    },
    /* ---- Holy Grail War Tournament (tournament-only opponents; their Servants are won, not copied) ---- */
    gwArtoria: {
      id: 'gwArtoria', name: 'Saber (Artoria)', kind: 'sapient', icon: '⚔', tournament: true, boss: true,
      desc: 'Tournament. The King of Knights. Excalibur takes a long breath — interrupt it.',
      hp: 120, atk: 7, def: 10, interval: 1.5, element: 'holy', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'saber', charge: { name: 'Excalibur', every: 5, windup: 3.0, mult: 5.0 }, regen: 0.002 }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'A Lancer is at a disadvantage here; an Archer has the advantage.'
    },
    gwMordred: {
      id: 'gwMordred', name: 'Saber (Mordred)', kind: 'sapient', icon: '🗡', tournament: true, boss: true,
      desc: 'Tournament. Reckless and furious; her red lightning grows wilder below half health.',
      hp: 95, atk: 7, def: 9, interval: 1.3, element: 'lightning', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'saber', enrage: { below: 0.5, atkMult: 1.4, speedMult: 1.2 }, charge: { name: 'Clarent Blood Arthur', every: 4, windup: 2.4, mult: 4.2 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'Archers beat Sabers. Weaken stops her rage.'
    },
    gwAtalanta: {
      id: 'gwAtalanta', name: 'Archer (Atalanta)', kind: 'sapient', icon: '🏹', tournament: true, boss: true,
      desc: 'Tournament. Fast as the wind, and a rain of arrows on a telegraph.',
      hp: 95, atk: 7, def: 7, interval: 1.0, element: 'physical', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'archer', evasion: 0.2, charge: { name: 'Phoebus Catastrophe', every: 5, windup: 2.6, mult: 4.4 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'A Lancer beats an Archer. Accuracy helps.'
    },
    gwScathach: {
      id: 'gwScathach', name: 'Lancer (Scáthach)', kind: 'sapient', icon: '🔱', tournament: true, boss: true,
      desc: 'Tournament. The teacher of heroes. Her second spear does not miss.',
      hp: 100, atk: 7, def: 9, interval: 1.3, element: 'physical', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'lancer', evasion: 0.15, charge: { name: 'Gáe Bolg Alternative', every: 4, windup: 2.2, mult: 4.4 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'A Saber beats a Lancer. Interrupt her spear.'
    },
    gwKarna: {
      id: 'gwKarna', name: 'Lancer (Karna)', kind: 'sapient', icon: '☀', tournament: true, boss: true,
      desc: 'Tournament. Golden armour halves what reaches him; his spear of light ends fights.',
      hp: 115, atk: 7, def: 14, interval: 1.5, element: 'fire', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'lancer', charge: { name: 'Vasavi Shakti', every: 6, windup: 3.2, mult: 5.6 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'Armour: piercing helps. A Saber has the advantage.'
    },
    gwIskandar: {
      id: 'gwIskandar', name: 'Rider (Iskandar)', kind: 'sapient', icon: '🐂', tournament: true, boss: true,
      desc: 'Tournament. The King of Conquerors charges on his chariot — then calls his army.',
      hp: 105, atk: 7, def: 10, interval: 1.4, element: 'lightning', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'rider', charge: { name: 'Via Expugnatio', every: 4, windup: 2.6, mult: 4.4 }, enrage: { below: 0.3, atkMult: 1.3, speedMult: 1.3 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'An Assassin beats a Rider.'
    },
    gwGilles: {
      id: 'gwGilles', name: 'Caster (Gilles de Rais)', kind: 'sapient', icon: '📕', tournament: true, boss: true,
      desc: 'Tournament. Summoned horrors regenerate him while the spellbook is open.',
      hp: 225, atk: 7, def: 6, interval: 1.6, element: 'arcane', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'caster', regen: 0.004, onHit: { status: 'poison', chance: 0.4, dur: 5, power: 0.3 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'A Rider beats a Caster. Burst him before the horrors mend him.'
    },
    gwSemiramis: {
      id: 'gwSemiramis', name: 'Assassin (Semiramis)', kind: 'sapient', icon: '🐍', tournament: true, boss: true,
      desc: 'Tournament. Poison everywhere, and a magic barrier in her garden.',
      hp: 245, atk: 7, def: 7, interval: 1.5, element: 'poison', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'assassin', barrier: { minMult: 3 }, onHit: { status: 'poison', chance: 0.5, dur: 6, power: 0.35 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'A Caster beats an Assassin. Break the barrier with one strong hit.'
    },
    gwLancelot: {
      id: 'gwLancelot', name: 'Berserker (Lancelot)', kind: 'sapient', icon: '🖤', tournament: true, boss: true,
      desc: 'Tournament. The Black Knight. Anything he holds becomes a Noble Phantasm.',
      hp: 70, atk: 7, def: 10, interval: 1.2, element: 'physical', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'berserker', enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Arondight', every: 4, windup: 2.2, mult: 4.0 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'Berserkers take more damage from every class — and deal more.'
    },
    gwLuBu: {
      id: 'gwLuBu', name: 'Berserker (Lu Bu)', kind: 'sapient', icon: '⚡', tournament: true, boss: true,
      desc: 'Tournament. The strongest of the Three Kingdoms. God Force cuts through anything.',
      hp: 80, atk: 8, def: 9, interval: 1.4, element: 'physical', xp: 8000, essence: 30000,
      affinity: {}, traits: { servantClass: 'berserker', enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.2 }, charge: { name: 'God Force', every: 5, windup: 2.6, mult: 4.8 } }, analysisRate: 12,
      absorb: { mana: 0, conditions: [{ type: 'never', text: 'A Heroic Spirit fighting for its Master. Only the tournament can win it over.' }], grants: [], items: {} },
      hidden: 'Interrupt God Force; Weaken stops his rage.'
    }
  };
})(window.MD);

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
      absorb: { mana: 9, conditions: [{ type: 'analysis', value: 50 }, { type: 'predatorLevel', value: 3 }], grants: [{ ability: 'heatResist', req: 5 }], items: {} },
      hidden: 'Its regeneration cannot keep up with sustained water damage.'
    },
    flameSpirit: {
      id: 'flameSpirit', name: 'Flame Spirit', kind: 'spirit', icon: '🔥', boss: true,
      desc: 'Boss. A greater fire spirit. Physical blows pass through it; poison means nothing to it.',
      hp: 900, atk: 17, def: 5, interval: 1.6, element: 'fire', xp: 250, essence: 600,
      affinity: { physical: 0.4, poison: 0, fire: 0, water: 2.0 },
      traits: { aura: { element: 'fire', dps: 0.2 }, charge: { name: 'Flame Burst', every: 4, windup: 2.5, mult: 3.5 }, reform: { element: 'water', times: 2, hpPct: 0.2 } },
      analysisRate: 18,
      absorb: { mana: 15, conditions: [{ type: 'analysis', value: 75 }, { type: 'predatorLevel', value: 3 }, { type: 'killingBlow', element: 'water' }], grants: [{ ability: 'blackFlame', req: 1 }], items: { spiritCore: [1, 1] } },
      hidden: 'Only water can stop it reforming. A spirit core remains when it is finished properly.'
    }
  };
})(window.MD);

/* data/realms.js — realm and zone definitions (pure data).
   zone: { id, name, desc, mult, pool:[{enemy, w}], killsToClear, boss|null }
   Realms with `implemented:false` are shown in the Realms tab as upcoming and cannot be entered. */
(function (MD) {
  'use strict';
  MD.data.realms = {
    jura: {
      id: 'jura', name: 'Jura Forest', order: 0, implemented: true,
      tagline: 'Where a nameless slime first opens its… well, it has no eyes.',
      desc: 'A sealed cave beneath a vast forest. Learn to absorb, analyse and survive.',
      unlock: [],
      modifiers: [],
      zones: [
        { id: 'sealedCave', name: 'Sealed Cave', desc: 'Damp darkness. Springs, herbs and the odd bat.', mult: 1,
          pool: [{ enemy: 'caveSpring', w: 3 }, { enemy: 'hipokute', w: 3 }, { enemy: 'giantBat', w: 2 }], killsToClear: 15, boss: null },
        { id: 'caveDepths', name: 'Cave Depths', desc: 'Serpents, spiders, ore veins and something armoured.', mult: 2.5,
          pool: [{ enemy: 'giantBat', w: 2 }, { enemy: 'blackSerpent', w: 3 }, { enemy: 'blackSpider', w: 3 }, { enemy: 'magicOre', w: 2 }, { enemy: 'armorsaurus', w: 1.5 }], killsToClear: 50, boss: null },
        { id: 'forestEdge', name: 'Forest Edge', desc: 'Goblin scouts watch from the trees.', mult: 5.5,
          pool: [{ enemy: 'goblin', w: 3 }, { enemy: 'blackSpider', w: 2 }, { enemy: 'hipokute', w: 2 }, { enemy: 'armorsaurus', w: 2 }, { enemy: 'direWolf', w: 1 }], killsToClear: 70, boss: null },
        { id: 'wolfTerritory', name: 'Wolf Territory', desc: 'The dire wolf pack hunts here. Their leader waits.', mult: 9.5,
          pool: [{ enemy: 'direWolf', w: 4 }, { enemy: 'goblin', w: 2 }, { enemy: 'magicOre', w: 1.5 }], killsToClear: 70, boss: 'direWolfLeader' },
        { id: 'burningRuins', name: 'Burning Ruins', desc: 'Scorched stone where a fire spirit has run wild.', mult: 13,
          pool: [{ enemy: 'salamander', w: 4 }, { enemy: 'direWolf', w: 1 }, { enemy: 'magicOre', w: 2 }], killsToClear: 100, boss: 'flameSpirit' }
      ]
    },
    konosuba: { id: 'konosuba', name: 'KonoSuba', order: 1, implemented: false, tagline: 'Luck, chaos and one very loud explosion.', desc: 'Utility, Steal, luck manipulation and comedic encounter rules.', unlock: [{ text: 'Defeat the Flame Spirit and absorb its Spirit Core' }], zones: [] },
    overlord: { id: 'overlord', name: 'Overlord', order: 2, implemented: false, tagline: 'Preparation is everything.', desc: 'Tiered magic, resistances and bosses that punish the unprepared.', unlock: [{ text: 'Clear KonoSuba' }], zones: [] },
    rezero: { id: 'rezero', name: 'Re:Zero', order: 3, implemented: false, tagline: 'Learn from every failure.', desc: 'Encounter learning: defeats reveal information and unlock counters.', unlock: [{ text: 'Clear Overlord' }], zones: [] },
    jojo: { id: 'jojo', name: "JoJo's Bizarre Adventure", order: 4, implemented: false, tagline: 'Rules, matchups and stands.', desc: 'Rule-based abilities, tactical counters and a very rare time stop.', unlock: [{ text: 'Clear Re:Zero' }], zones: [] }
  };
  MD.data.realmOrder = ['jura', 'konosuba', 'overlord', 'rezero', 'jojo'];
})(window.MD);

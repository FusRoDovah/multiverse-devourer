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
        { id: 'caveDepths', name: 'Cave Depths', desc: 'Serpents, spiders, ore veins and something armoured.', mult: 3,
          pool: [{ enemy: 'giantBat', w: 2 }, { enemy: 'blackSerpent', w: 3 }, { enemy: 'blackSpider', w: 3 }, { enemy: 'magicOre', w: 2 }, { enemy: 'armorsaurus', w: 1.5 }], killsToClear: 50, boss: null },
        { id: 'forestEdge', name: 'Forest Edge', desc: 'Goblin scouts watch from the trees.', mult: 8,
          pool: [{ enemy: 'goblin', w: 3 }, { enemy: 'blackSpider', w: 2 }, { enemy: 'hipokute', w: 2 }, { enemy: 'armorsaurus', w: 2 }, { enemy: 'direWolf', w: 1 }], killsToClear: 70, boss: null },
        { id: 'wolfTerritory', name: 'Wolf Territory', desc: 'The dire wolf pack hunts here. Their leader waits.', mult: 18,
          pool: [{ enemy: 'direWolf', w: 4 }, { enemy: 'goblin', w: 2 }, { enemy: 'magicOre', w: 1.5 }], killsToClear: 70, boss: 'direWolfLeader' },
        { id: 'burningRuins', name: 'Burning Ruins', desc: 'Scorched stone where a fire spirit has run wild.', mult: 36,
          pool: [{ enemy: 'salamander', w: 4 }, { enemy: 'direWolf', w: 1 }, { enemy: 'magicOre', w: 2 }], killsToClear: 150, boss: 'flameSpirit' }
      ]
    },
    konosuba: {
      id: 'konosuba', name: 'KonoSuba', order: 1, implemented: true,
      tagline: 'Luck, chaos and one very loud explosion.',
      desc: 'A beginner town where nothing goes to plan. Luck matters, Steal is king, and Explosion is a commitment.',
      unlock: [{ type: 'boss', enemy: 'flameSpirit' }, { type: 'item', item: 'spiritCore', value: 1 }],
      modifiers: [{ id: 'chaos', name: 'Fortune & Chaos', desc: '12% of encounters trigger a random event — a jackpot, an extra-tough foe, or a lucky opening. Luck tilts the odds your way.' }],
      zones: [
        { id: 'axelPlains', name: 'Axel Plains', desc: 'Giant toads, and adventurers with sticky fingers.', mult: 38,
          pool: [{ enemy: 'giantToad', w: 4 }, { enemy: 'pickpocket', w: 2 }, { enemy: 'flyingCabbage', w: 1 }], killsToClear: 40, boss: null },
        { id: 'cabbageSeason', name: 'Cabbage Season', desc: 'The vegetables are flying. Catch them before they escape.', mult: 44,
          pool: [{ enemy: 'flyingCabbage', w: 4 }, { enemy: 'giantToad', w: 2 }, { enemy: 'pickpocket', w: 1 }], killsToClear: 50, boss: null },
        { id: 'castleRoad', name: 'Castle Road', desc: 'Undead patrol the road. Something chants in red.', mult: 52,
          pool: [{ enemy: 'undeadKnight', w: 3 }, { enemy: 'lesserLich', w: 2 }, { enemy: 'crimsonMage', w: 0.7 }], killsToClear: 60, boss: null },
        { id: 'abandonedCastle', name: 'Abandoned Castle', desc: 'The headless knight\'s keep. He curses visitors.', mult: 60,
          pool: [{ enemy: 'undeadKnight', w: 3 }, { enemy: 'lesserLich', w: 1.5 }, { enemy: 'crimsonMage', w: 0.5 }], killsToClear: 70, boss: 'headlessKnight' }
      ]
    },
    overlord: { id: 'overlord', name: 'Overlord', order: 2, implemented: false, tagline: 'Preparation is everything.', desc: 'Tiered magic, resistances and bosses that punish the unprepared.', unlock: [{ type: 'locked', text: 'Clear KonoSuba (arrives in Phase 3b)' }], zones: [] },
    rezero: { id: 'rezero', name: 'Re:Zero', order: 3, implemented: false, tagline: 'Learn from every failure.', desc: 'Encounter learning: defeats reveal information and unlock counters.', unlock: [{ type: 'locked', text: 'Clear Overlord (arrives in Phase 3b)' }], zones: [] },
    jojo: { id: 'jojo', name: "JoJo's Bizarre Adventure", order: 4, implemented: false, tagline: 'Rules, matchups and stands.', desc: 'Rule-based abilities, tactical counters and a very rare time stop.', unlock: [{ type: 'locked', text: 'Clear Re:Zero (arrives in Phase 3c)' }], zones: [] }
  };
  MD.data.realmOrder = ['jura', 'konosuba', 'overlord', 'rezero', 'jojo'];
})(window.MD);

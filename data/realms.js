/* data/realms.js — realm and zone definitions (pure data).
   zone: { id, name, desc, mult, pool:[{enemy, w}], killsToClear, boss|null, secret?:[req], secretHint?, gate?:[req], gateText? }
   Progress is saved by zone id, so zones may be inserted or reordered. Secret zones sit outside the unlock chain and
   open when their requirements are met.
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
        { id: 'stormCavern', name: 'Storm Cavern', desc: 'A hidden chamber beside the dragon\'s seal. Magicules crackle in the air.', mult: 26,
          secret: [{ type: 'research', id: 'seal1' }], secretHint: 'Great Sage senses something deep in the Sealed Cave. (Analyse the sealed dragon.)',
          pool: [{ enemy: 'stormSlime', w: 3 }, { enemy: 'tempestSerpent', w: 2 }], killsToClear: 40, boss: null },
        { id: 'caveDepths', name: 'Cave Depths', desc: 'Serpents, spiders, ore veins and something armoured.', mult: 3,
          pool: [{ enemy: 'giantBat', w: 2 }, { enemy: 'blackSerpent', w: 3 }, { enemy: 'blackSpider', w: 3 }, { enemy: 'magicOre', w: 2 }, { enemy: 'armorsaurus', w: 1.5 }], killsToClear: 50, boss: null },
        { id: 'forestEdge', name: 'Forest Edge', desc: 'Goblin scouts watch from the trees.', mult: 8,
          pool: [{ enemy: 'goblin', w: 3 }, { enemy: 'blackSpider', w: 2 }, { enemy: 'hipokute', w: 2 }, { enemy: 'armorsaurus', w: 2 }, { enemy: 'direWolf', w: 1 }], killsToClear: 70, boss: null },
        { id: 'wolfTerritory', name: 'Wolf Territory', desc: 'The dire wolf pack hunts here. Their leader waits.', mult: 18,
          pool: [{ enemy: 'direWolf', w: 4 }, { enemy: 'goblin', w: 2 }, { enemy: 'magicOre', w: 1.5 }], killsToClear: 70, boss: 'direWolfLeader' },
        { id: 'burningRuins', name: 'Burning Ruins', desc: 'Scorched stone where a fire spirit has run wild.', mult: 36,
          pool: [{ enemy: 'salamander', w: 4 }, { enemy: 'direWolf', w: 1 }, { enemy: 'magicOre', w: 2 }], killsToClear: 150, boss: 'flameSpirit' },
        { id: 'lizardmanMarsh', name: 'Lizardman Marshlands', desc: 'The battlefield of the Orc Disaster. Starving stragglers still roam the reeds.', mult: 48,
          gate: [{ type: 'raid', raid: 'orcDisaster' }], gateText: 'Opens after the Orc Disaster raid.',
          pool: [{ enemy: 'starvingOrc', w: 4 }, { enemy: 'orcKnight', w: 2 }, { enemy: 'salamander', w: 1 }], killsToClear: 120, boss: null },
        { id: 'seaOfTrees', name: 'Sea of Trees', desc: 'Megalodons circle above the forest canopy. Something enormous is waking.', mult: 62,
          pool: [{ enemy: 'megalodon', w: 4 }, { enemy: 'orcKnight', w: 1 }], killsToClear: 140, boss: 'charybdis' },
        { id: 'falmuthBorder', name: 'Falmuth Border', desc: 'Falmuth\'s army and the Church\'s Holy Field close in on Tempest. The Battle of Falmuth is near.', mult: 80,
          pool: [{ enemy: 'falmuthKnight', w: 4 }, { enemy: 'crusader', w: 3 }], killsToClear: 160, boss: 'shogo' }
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
          pool: [{ enemy: 'undeadKnight', w: 3 }, { enemy: 'lesserLich', w: 1.5 }, { enemy: 'crimsonMage', w: 0.5 }], killsToClear: 70, boss: 'headlessKnight' },
        { id: 'crimsonVillage', name: 'Crimson Demon Village', desc: 'Home of the red-eyed archwizards — and the anti-magic golem they keep for target practice.', mult: 58,
          secret: [{ type: 'analysis', enemy: 'crimsonMage', value: 100 }], secretHint: 'Great Sage could trace the Crimson Demons home. (Fully analyse a Crimson Demon Archwizard.)',
          pool: [{ enemy: 'crimsonDemon', w: 3 }, { enemy: 'mageKiller', w: 2 }], killsToClear: 60, boss: null }
      ]
    },
    overlord: {
      id: 'overlord', name: 'Overlord', order: 2, implemented: true,
      tagline: 'Preparation is everything.',
      desc: 'A world of tiered magic, undead legions and magic immunities. Walk in unprepared and you die.',
      unlock: [{ type: 'boss', enemy: 'headlessKnight' }, { type: 'raid', raid: 'destroyer' }],
      modifiers: [{ id: 'prepared', name: 'Preparation Is Everything', desc: 'Enemies Great Sage has analysed below 50% deal +25% damage. Magic immunities block low-tier spells.' }],
      zones: [
        { id: 'carneVillage', name: 'Carne Village', desc: 'Theocracy knights and summoned angels raid a frontier village.', mult: 75,
          pool: [{ enemy: 'skeletonWarrior', w: 3 }, { enemy: 'theocracyKnight', w: 2 }, { enemy: 'archangelFlame', w: 2 }], killsToClear: 50, boss: null },
        { id: 'katzePlains', name: 'Katze Plains', desc: 'An undead-infested fog plain. Elder liches and worse.', mult: 92,
          pool: [{ enemy: 'skeletonWarrior', w: 2 }, { enemy: 'elderLich', w: 3 }, { enemy: 'skeletalDragon', w: 1.5 }, { enemy: 'deathKnight', w: 1 }], killsToClear: 60, boss: null },
        { id: 'tombSurface', name: 'Tomb Surface', desc: 'The mausoleum grounds. Fear hangs in the air.', mult: 105,
          pool: [{ enemy: 'deathKnight', w: 2 }, { enemy: 'soulEater', w: 2 }, { enemy: 'elderLich', w: 2 }, { enemy: 'skeletalDragon', w: 1 }], killsToClear: 70, boss: null },
        { id: 'tombEntrance', name: 'Tomb Entrance', desc: 'Where the reaper waits.', mult: 120,
          pool: [{ enemy: 'soulEater', w: 3 }, { enemy: 'deathKnight', w: 2 }, { enemy: 'skeletalDragon', w: 1.5 }], killsToClear: 80, boss: 'thanatos' },
        { id: 'eRantelCemetery', name: 'E-Rantel Cemetery', desc: 'The Zurrernorn cult performs its Dance of Death below the city walls. Bone vultures circle the crypts.', mult: 115,
          secret: [{ type: 'research', id: 'tierTheory' }], secretHint: 'Great Sage reads a ritual in the tiered magic. (Research Tiered Magic Theory.)',
          pool: [{ enemy: 'zuranonAcolyte', w: 3 }, { enemy: 'boneVulture', w: 2 }], killsToClear: 70, boss: null }
      ]
    },
    rezero: {
      id: 'rezero', name: 'Re:Zero', order: 3, implemented: true,
      tagline: 'Learn from every failure.',
      desc: 'The Kingdom of Lugunica. Hidden mechanics, cursed mabeasts and a cult that strikes unseen. Every defeat teaches you something.',
      unlock: [{ type: 'boss', enemy: 'thanatos' }],
      modifiers: [{ id: 'learning', name: 'Encounter Learning', desc: 'Telegraphs are hidden until Great Sage reaches 50% analysis. Defeats teach three times as much, and each defeat by an enemy grants Insight against it (+6% damage dealt, −6% taken per stack).' }],
      zones: [
        { id: 'capitalSlums', name: 'Capital Slums', desc: 'Back alleys of the royal capital. Someone is hunting here.', mult: 125,
          pool: [{ enemy: 'bowelHunter', w: 2 }, { enemy: 'mabeastWolgarm', w: 2 }], killsToClear: 50, boss: null },
        { id: 'earlhamForest', name: 'Mansion Forest', desc: 'The woods by a noble\'s mansion. Mabeasts everywhere.', mult: 145,
          pool: [{ enemy: 'mabeastWolgarm', w: 4 }, { enemy: 'guiltylowe', w: 1.5 }], killsToClear: 60, boss: null },
        { id: 'cultApproach', name: 'Cult Hideout Approach', desc: 'Hooded figures move between the trees.', mult: 170,
          pool: [{ enemy: 'cultFinger', w: 3 }, { enemy: 'guiltylowe', w: 1 }, { enemy: 'mabeastWolgarm', w: 1 }], killsToClear: 70, boss: null },
        { id: 'cultCave', name: 'Witch Cult Cave', desc: 'The Archbishop of Sloth waits, twitching, in the dark.', mult: 190,
          pool: [{ enemy: 'cultFinger', w: 3 }, { enemy: 'bowelHunter', w: 1 }], killsToClear: 80, boss: 'archbishopSloth' },
        { id: 'sanctuary', name: 'The Sanctuary', desc: 'A barrier-sealed village where the Trial shows you your past. Its half-beast guardian bites first and asks later.', mult: 185,
          secret: [{ type: 'analysis', enemy: 'archbishopSloth', value: 100 }], secretHint: 'The Gospel mentions a sanctuary. (Fully analyse the Archbishop of Sloth.)',
          pool: [{ enemy: 'garfiel', w: 2 }, { enemy: 'trialShade', w: 3 }], killsToClear: 70, boss: null }
      ]
    },
    jojo: {
      id: 'jojo', name: "JoJo's Bizarre Adventure", order: 4, implemented: true,
      tagline: 'Stand users are drawn to each other.',
      desc: 'The road from Singapore to Cairo, lined with DIO\'s assassins. Every one of them has a Stand — and only a Stand can face a Stand.',
      unlock: [{ type: 'boss', enemy: 'archbishopSloth' }],
      modifiers: [{ id: 'standRules', name: 'Stand Rules', desc: 'Stand users fight through their Stands. Without a Stand of your own in the Stand slot you deal 50% less damage to them and cannot see their Stand attacks coming. Great Sage copies a Stand once its user is fully analysed.' }],
      zones: [
        { id: 'singapore', name: 'Singapore Harbour', desc: 'The first assassins board your ship and stalk the docks.', mult: 200,
          pool: [{ enemy: 'grayFly', w: 3 }, { enemy: 'rubberSoul', w: 2 }], killsToClear: 50, boss: null },
        { id: 'calcutta', name: 'Calcutta Streets', desc: 'A gunslinger and a man who lives in mirrors share a contract.', mult: 230,
          pool: [{ enemy: 'holHorse', w: 3 }, { enemy: 'jGeil', w: 2 }], killsToClear: 70, boss: null },
        { id: 'desert', name: 'Egyptian Desert', desc: 'Sand, sun, and something listening from the dunes. DIO\'s servants wait for nightfall.', mult: 260,
          pool: [{ enemy: 'ndoul', w: 3 }, { enemy: 'fleshBudZombie', w: 2 }], killsToClear: 90, boss: null },
        { id: 'cairo', name: 'Cairo', desc: 'DIO\'s city. Magnets, shadows — and a gambler in a back-alley bar.', mult: 300,
          pool: [{ enemy: 'mariah', w: 2 }, { enemy: 'alessi', w: 2 }, { enemy: 'fleshBudZombie', w: 1 }], killsToClear: 110, boss: 'darby' },
        { id: 'deathDream', name: 'Death 13\'s Dream', desc: 'Fall asleep in the desert and wake up in a nightmare carnival. Only a Stand can fight here.', mult: 290,
          secret: [{ type: 'analysis', enemy: 'ndoul', value: 100 }], secretHint: 'Something waits in your dreams. (Fully analyse N\'Doul.)',
          pool: [{ enemy: 'mannish', w: 2 }, { enemy: 'dreamPhantom', w: 3 }], killsToClear: 80, boss: null }
      ]
    },
    fate: {
      id: 'fate', name: 'Fate/stay night', order: 5, implemented: true,
      tagline: 'Seven Masters. Seven Servants. One Grail.',
      desc: 'Fuyuki City, during the Fifth Holy Grail War. Heroic Spirits fight as Servants — and a slime has wandered into the contract.',
      unlock: [{ type: 'boss', enemy: 'darby' }, { type: 'raid', raid: 'dioMansion' }],
      modifiers: [{ id: 'grailWar', name: 'Holy Grail War', desc: 'Servants can only truly be fought by a Master with a Servant. Without one in the Servant slot you deal 50% damage to them. With one, class affinity applies: Saber > Lancer > Archer > Saber, Rider > Caster > Assassin > Rider (×1.5 dealt, ×0.7 taken; reversed when outmatched); a Berserker deals and takes more with every class. Great Sage replicates a Servant once it is fully analysed. A Ruler stands outside the triangle.' }],
      zones: [
        { id: 'fuyukiStreets', name: 'Fuyuki Night Streets', desc: 'The city sleeps under a gas-leak curfew. Familiars walk the alleys, and something without a shadow watches.', mult: 330,
          pool: [{ enemy: 'dragonToothWarrior', w: 4 }, { enemy: 'hassan', w: 2 }], killsToClear: 60, boss: null },
        { id: 'miyamaRiverside', name: 'Miyama Riverside', desc: 'A blue Lancer waits by the bridge, and white-haired birds of wire circle overhead.', mult: 360,
          pool: [{ enemy: 'lancerCu', w: 2 }, { enemy: 'ironBird', w: 3 }], killsToClear: 75, boss: null },
        { id: 'ryuudouTemple', name: 'Ryuudou Temple', desc: 'The mountain temple is a Caster\'s fortress. A swordsman guards the gate on the stairs.', mult: 390,
          pool: [{ enemy: 'casterMedea', w: 2 }, { enemy: 'kojiro', w: 2 }, { enemy: 'dragonToothWarrior', w: 2 }], killsToClear: 90, boss: null },
        { id: 'einzbernForest', name: 'Einzbern Forest', desc: 'A castle in a forest that should not be there. The girl in white has brought her Berserker.', mult: 430,
          pool: [{ enemy: 'homunculus', w: 3 }, { enemy: 'riderMedusa', w: 2 }], killsToClear: 110, boss: 'heracles' },
        { id: 'unlimitedBladeWorks', name: 'Unlimited Blade Works', desc: 'A red sky, turning gears, and a hill of swords that goes on forever. You are inside someone\'s heart.', mult: 410,
          secret: [{ type: 'analysis', enemy: 'casterMedea', value: 100 }], secretHint: 'A Caster\'s notes mention a reality marble. (Fully analyse Caster.)',
          pool: [{ enemy: 'archerEmiya', w: 2 }, { enemy: 'projectedBlade', w: 3 }], killsToClear: 80, boss: null }
      ]
    }
  };
  MD.data.realmOrder = ['jura', 'konosuba', 'overlord', 'rezero', 'jojo', 'fate'];
})(window.MD);

/* data/equipment.js — equipment, artifacts, crafting recipes and realm set bonuses (pure data).
   equipment: { id, name, slot: weapon|armor|accessory|artifact, rarity, realm, source, desc, mods:{...},
                hidden?: { text, mods } revealed by Great Sage analysis, absorbTrait?: { text, mods } (Predator can
                absorb the item to keep this permanently instead of wearing it), raidOnly? }
   mods keys are read by stats.js (atkPct, hpPct, defPct, crit, critMult, luck, regenPct, manaPct, manaRegenPct, resist{},
   statusTakenPct, chargeReduce, lifesteal, basicPct, abilityDmgPct, curseTime, stealPct, essencePct, xpPct, materialPct,
   accuracy, speedPct, absorbHealPct, cooldownPct) plus special flags handled in combat (overheat). */
(function (MD) {
  'use strict';
  /* Item grades, as in the novels (Low → God). */
  MD.data.gearGrades = {
    low: { name: 'Low Grade', order: 0 }, normal: { name: 'Normal Grade', order: 1 }, special: { name: 'Special Grade', order: 2 },
    rare: { name: 'Rare Grade', order: 3 }, unique: { name: 'Unique Grade', order: 4 }, legend: { name: 'Legend Grade', order: 5 }, god: { name: 'God Grade', order: 6 }
  };
  MD.data.equipSlots = { weapon: 'Weapon', armor: 'Armour', accessory: 'Accessory', accessory2: 'Accessory', artifact: 'Artifact' };

  MD.data.equipment = {
    /* ---- Jura Forest ---- */
    magisteelBlade: { id: 'magisteelBlade', name: 'Magisteel Blade', slot: 'weapon', rarity: 'rare', realm: 'jura', source: 'craft',
      desc: 'Magic ore folded into steel. It grows with your magicules.', mods: { atkPct: 0.15 },
      hidden: { text: 'Resonates with Black Flame and Water Blade', mods: { abilityDmgPct: 0.08 } } },
    fangBlade: { id: 'fangBlade', name: 'Dire Wolf Fang Blade', slot: 'weapon', rarity: 'rare', realm: 'jura', source: 'craft',
      desc: 'A serrated blade of wolf fangs.', mods: { atkPct: 0.08, crit: 0.08 } },
    silkCloak: { id: 'silkCloak', name: 'Spider Silk Cloak', slot: 'armor', rarity: 'special', realm: 'jura', source: 'craft',
      desc: 'Light, tough, and sheds poison and webs.', mods: { hpPct: 0.12, statusTakenPct: 0.15 } },
    salamanderMail: { id: 'salamanderMail', name: 'Salamander Scale Mail', slot: 'armor', rarity: 'rare', realm: 'jura', source: 'craft',
      desc: 'Heat-proof scales stitched over hide.', mods: { defPct: 0.15, resist: { fire: 0.25 } } },
    hipokuteCharm: { id: 'hipokuteCharm', name: 'Hipokute Charm', slot: 'accessory', rarity: 'special', realm: 'jura', source: 'craft',
      desc: 'Dried herbs in a woven pouch.', mods: { regenPct: 0.004 } },
    spiritPendant: { id: 'spiritPendant', name: 'Spirit Core Pendant', slot: 'artifact', rarity: 'unique', realm: 'jura', source: 'craft',
      desc: 'Ifrit\'s core, bound in silver.', mods: { manaPct: 0.25, resist: { fire: 0.15 } },
      hidden: { text: 'The spirit remembers: fire abilities +15% damage', mods: { abilityDmgPct: 0.05 } },
      absorbTrait: { text: 'Absorb it: permanently +15% max mana', mods: { manaPct: 0.15 } } },
    orcCleaver: { id: 'orcCleaver', name: 'Orc Lord\'s Cleaver', slot: 'weapon', rarity: 'legend', realm: 'jura', source: 'raid', raidOnly: 'orcDisaster',
      desc: 'Raid-exclusive. A butcher\'s blade the size of a door. Heavy hits feed you.', mods: { atkPct: 0.3, basicPct: 0.15, lifesteal: 0.05 } },

    stormCharm: { id: 'stormCharm', name: 'Storm Crystal Charm', slot: 'accessory', rarity: 'unique', realm: 'jura', source: 'craft',
      desc: 'Crackles faintly. Found only in a secret place.', mods: { crit: 0.05, speedPct: 0.05, resist: { lightning: 0.3 } } },

    /* ---- KonoSuba ---- */
    toadLeather: { id: 'toadLeather', name: 'Toad Leather Armour', slot: 'armor', rarity: 'special', realm: 'konosuba', source: 'craft',
      desc: 'Smells awful. Bounces blows.', mods: { hpPct: 0.15, chargeReduce: 0.1 } },
    chunchunmaru: { id: 'chunchunmaru', name: 'Chunchunmaru', slot: 'weapon', rarity: 'unique', realm: 'konosuba', source: 'craft',
      desc: 'A katana with a ridiculous name. Luck makes it sing.', mods: { atkPct: 0.2, luck: 10 },
      hidden: { text: 'Every point of luck also adds a little critical damage', mods: { critMult: 0.25 } } },
    thiefGloves: { id: 'thiefGloves', name: 'Thief\'s Gloves', slot: 'accessory', rarity: 'rare', realm: 'konosuba', source: 'drop',
      desc: 'Dropped by pickpockets. Nimble fingers.', mods: { luck: 8, stealPct: 0.15 } },
    knightArmor: { id: 'knightArmor', name: 'Headless Knight\'s Armour', slot: 'armor', rarity: 'unique', realm: 'konosuba', source: 'steal',
      desc: 'Stolen off a Demon King general. Curses slide off it.', mods: { defPct: 0.3, curseTime: 0.5 },
      absorbTrait: { text: 'Absorb it: permanently +30% curse/deadline time', mods: { curseTime: 0.3 } } },
    adventurerCard: { id: 'adventurerCard', name: 'Adventurer\'s Card', slot: 'accessory', rarity: 'special', realm: 'konosuba', source: 'craft',
      desc: 'Registered at the Axel guild. Tracks your feats.', mods: { xpPct: 0.15, luck: 3 } },
    coronatite: { id: 'coronatite', name: 'Coronatite', slot: 'artifact', rarity: 'legend', realm: 'konosuba', source: 'raid', raidOnly: 'destroyer',
      desc: 'Raid-exclusive. The Destroyer\'s endless power core. Doubles mana regeneration — but if you sit on full mana it overheats and burns you.',
      mods: { manaRegenPct: 1.0, abilityDmgPct: 0.1, overheat: 1 } }
,

    /* ---- Overlord ---- */
    ringSustenance: { id: 'ringSustenance', name: 'Ring of Sustenance', slot: 'accessory', rarity: 'rare', realm: 'overlord', source: 'craft',
      desc: 'No need to eat, drink or sleep. Statuses slide off.', mods: { regenPct: 0.004, statusTakenPct: 0.2 } },
    mindAmulet: { id: 'mindAmulet', name: 'Amulet of Mental Fortitude', slot: 'accessory', rarity: 'unique', realm: 'overlord', source: 'craft',
      desc: 'Protects the mind from fear and charm.', mods: { mindProtection: 1, curseTime: 0.1 } },
    deathKnightPlate: { id: 'deathKnightPlate', name: 'Death Knight Plate', slot: 'armor', rarity: 'unique', realm: 'overlord', source: 'craft',
      desc: 'Black plate that refuses to fall.', mods: { defPct: 0.35, hpPct: 0.1 } },
    dragonboneBlade: { id: 'dragonboneBlade', name: 'Dragonbone Blade', slot: 'weapon', rarity: 'unique', realm: 'overlord', source: 'craft',
      desc: 'Carved from magic-proof bone; your spells pass through immunities more easily.', mods: { atkPct: 0.25, tierBonus: 1 },
      hidden: { text: 'The bone remembers the dragon: +0.3× critical damage', mods: { critMult: 0.3 } } },
    guildStaff: { id: 'guildStaff', name: 'Guild Weapon of the Great Tomb', slot: 'weapon', rarity: 'god', realm: 'overlord', source: 'raid', raidOnly: 'greatTomb',
      desc: 'Raid-exclusive. A staff of seven jewelled serpents. Enormous magical power, hungry for mana.',
      mods: { atkPct: 0.3, abilityDmgPct: 0.25, tierBonus: 2, manaCostPct: -0.15 } }
,

    /* ---- Re:Zero ---- */
    assassinKukri: { id: 'assassinKukri', name: 'Bowel Hunter\'s Kukri', slot: 'weapon', rarity: 'unique', realm: 'rezero', source: 'drop',
      desc: 'A curved blade that finds the soft parts.', mods: { atkPct: 0.25, crit: 0.1, critMult: 0.2 } },
    mabeastCharm: { id: 'mabeastCharm', name: 'Mabeast Horn Charm', slot: 'accessory', rarity: 'rare', realm: 'rezero', source: 'craft',
      desc: 'Horns arranged to turn curses back.', mods: { curseTime: 0.4, playerEvasion: 0.05 } },
    guiltyloweCloak: { id: 'guiltyloweCloak', name: 'Guiltylowe Mantle', slot: 'armor', rarity: 'unique', realm: 'rezero', source: 'craft',
      desc: 'A mane mantle nearly nothing cuts through.', mods: { hpPct: 0.25, defPct: 0.2 } },
    charybdisMail: { id: 'charybdisMail', name: 'Charybdis Scale Armour', slot: 'armor', rarity: 'unique', realm: 'jura', source: 'craft',
      desc: 'Kaijin\'s work from the leviathan\'s scales. Spells scatter off it.', mods: { defPct: 0.35, resist: { arcane: 0.15, lightning: 0.15 } },
      hidden: { text: 'Leviathan hide: +10% max HP', mods: { hpPct: 0.1 } } },
    crusaderCrest: { id: 'crusaderCrest', name: 'Crusader\'s Crest', slot: 'accessory', rarity: 'rare', realm: 'jura', source: 'craft',
      desc: 'A Church crest, turned inside out by a monster. It now wards off holy light.', mods: { resist: { holy: 0.25 }, atkPct: 0.08 } },
    stoneMask: { id: 'stoneMask', name: 'Stone Mask', slot: 'artifact', rarity: 'legend', realm: 'jojo', source: 'craft',
      desc: 'Pierce your brain with its bone spikes and become a vampire: far tougher and self-healing — but sunlight and holy power burn you.', mods: { hpPct: 0.3, regenPct: 0.006, resist: { holy: -0.4 } } },
    standArrow: { id: 'standArrow', name: 'Stand Arrow', slot: 'artifact', rarity: 'unique', realm: 'jojo', source: 'craft',
      desc: 'An arrow of meteorite stone. It strengthens the Stand of whoever it chooses.', mods: { standPowerPct: 0.25 },
      hidden: { text: 'The arrow chooses you: Stand power +10% more', mods: { standPowerPct: 0.1 } } },
    dioKnives: { id: 'dioKnives', name: 'DIO\'s Knife Set', slot: 'weapon', rarity: 'legend', realm: 'jojo', source: 'raid', raidOnly: 'dioMansion',
      desc: 'Raid-exclusive. A ring of throwing knives, meant for stopped time: time-stopped enemies take another +50% damage.', mods: { atkPct: 0.25, crit: 0.08, timeStopDmg: 0.5 } },
    /* ---- Dungeon relics: only from reaching floor 10 of their dungeon (boss floors past 10 can drop them again) ---- */
    ramirisCharm: { id: 'ramirisCharm', name: 'Ramiris\' Labyrinth Charm', slot: 'accessory', rarity: 'legend', realm: 'jura', source: 'dungeon', dungeonOnly: 'labyrinth',
      desc: 'Dungeon-exclusive. The fairy\'s token: the Labyrinth recognises you, and so does everything in it.', mods: { hpPct: 0.15, dmgPct: 0.1 } },
    keeleRing: { id: 'keeleRing', name: 'Keele\'s Ring', slot: 'accessory', rarity: 'legend', realm: 'konosuba', source: 'dungeon', dungeonOnly: 'keeleDungeon',
      desc: 'Dungeon-exclusive. The lich Keele\'s ring, still warm with mana.', mods: { manaPct: 0.25, manaRegenPct: 0.25, luck: 4 } },
    boneDragonTalisman: { id: 'boneDragonTalisman', name: 'Bone Dragon Talisman', slot: 'accessory', rarity: 'legend', realm: 'overlord', source: 'dungeon', dungeonOnly: 'katzeCatacombs',
      desc: 'Dungeon-exclusive. Carved from a skeletal dragon: spells slide off it.', mods: { resist: { arcane: 0.2, holy: 0.15, fire: 0.1 }, defPct: 0.15 } },
    shaulaTail: { id: 'shaulaTail', name: 'Shaula\'s Stinger', slot: 'weapon', rarity: 'legend', realm: 'rezero', source: 'dungeon', dungeonOnly: 'watchtower',
      desc: 'Dungeon-exclusive. The tower guardian\'s scorpion tail. It remembers every foe — +1 Insight everywhere.', mods: { atkPct: 0.3, insightBonus: 1 } },
    redStoneOfAja: { id: 'redStoneOfAja', name: 'Red Stone of Aja', slot: 'accessory', rarity: 'legend', realm: 'jojo', source: 'dungeon', dungeonOnly: 'cairoUnderground',
      desc: 'Dungeon-exclusive. A flawless red stone that focuses light into a beam: abilities hit far harder.', mods: { abilityDmgPct: 0.25, resist: { fire: 0.15 } } },
    climberBand: { id: 'climberBand', name: 'Climber\'s Band', slot: 'accessory', rarity: 'legend', realm: 'jura', source: 'craft',
      desc: 'Woven from Tower Seals. Each floor you stand on feels lighter.', mods: { hpPct: 0.12, atkPct: 0.12, regenPct: 0.004 } },
    summitCrown: { id: 'summitCrown', name: 'Crown of the Summit', slot: 'artifact', rarity: 'god', realm: 'jura', source: 'craft',
      desc: 'Only those who climbed far enough can forge it. Everything you are, a little more.', mods: { hpPct: 0.2, atkPct: 0.2, defPct: 0.2, manaPct: 0.2 },
      hidden: { text: 'The summit remembers: +10% all damage', mods: { dmgPct: 0.1 } } },
    witchGospel: { id: 'witchGospel', name: 'Gospel of the Witch', slot: 'artifact', rarity: 'unique', realm: 'rezero', source: 'craft',
      desc: 'Its pages show what will happen. Great Sage reads them avidly.', mods: { analysisPct: 0.5, spiritSight: 1 },
      hidden: { text: 'The Gospel remembers your failures: Insight caps +2', mods: { insightCap: 2 } } },
    whaleHorn: { id: 'whaleHorn', name: 'White Whale\'s Horn', slot: 'accessory', rarity: 'legend', realm: 'rezero', source: 'raid', raidOnly: 'whiteWhale',
      desc: 'Raid-exclusive. The fog cannot erase what it touches. Everything you face counts as 2 Insight stacks more familiar.', mods: { insightBonus: 2, analysisPct: 0.5 } },
    /* ---- Content batch: secret-zone crafts and second-raid exclusives ---- */
    crimsonCloak: { id: 'crimsonCloak', name: 'Crimson Demon Cloak', slot: 'armor', rarity: 'rare', realm: 'konosuba', source: 'craft',
      desc: 'Woven in the Crimson Demon Village, with a cape that flutters dramatically on cue.', mods: { manaPct: 0.2, abilityDmgPct: 0.1, hpPct: 0.08 } },
    antiMagicWard: { id: 'antiMagicWard', name: 'Anti-Magic Ward', slot: 'accessory', rarity: 'unique', realm: 'konosuba', source: 'craft',
      desc: 'A Mage-Killer core set in a brooch. Spells lose their bite against you.', mods: { resist: { arcane: 0.2, fire: 0.15, lightning: 0.15 } } },
    orbOfDeath: { id: 'orbOfDeath', name: 'Orb of Death', slot: 'artifact', rarity: 'unique', realm: 'overlord', source: 'craft',
      desc: 'An intelligent item that hungers for negative energy. It amplifies every spell you cast.', mods: { abilityDmgPct: 0.18, manaRegenPct: 0.2 },
      hidden: { text: 'Its will bends to yours: abilities count one magic tier higher against immunities', mods: { tierBonus: 1 } } },
    boneFeatherCloak: { id: 'boneFeatherCloak', name: 'Bone Feather Cloak', slot: 'armor', rarity: 'rare', realm: 'overlord', source: 'craft',
      desc: 'Light as a vulture\'s wing. Blows glance off it.', mods: { playerEvasion: 0.06, hpPct: 0.12 } },
    garfielGauntlets: { id: 'garfielGauntlets', name: 'Garfiel\'s Shield Gauntlets', slot: 'weapon', rarity: 'unique', realm: 'rezero', source: 'craft',
      desc: 'Shields worn as fists, the way the Sanctuary\'s guardian fights.', mods: { atkPct: 0.26, defPct: 0.12, regenPct: 0.002 } },
    dreamHourglass: { id: 'dreamHourglass', name: 'Dream Hourglass', slot: 'accessory', rarity: 'unique', realm: 'jojo', source: 'craft',
      desc: 'Sand from Death 13\'s dream. Time runs differently for whoever holds it.', mods: { cooldownPct: 0.1, curseTime: 0.25 } },
    hansCore: { id: 'hansCore', name: 'Hans\'s Venom Core', slot: 'accessory', rarity: 'legend', realm: 'konosuba', source: 'raid', raidOnly: 'hansRaid',
      desc: 'Raid-exclusive. The deadly slime\'s nucleus, crystallised. Poison becomes something you give, not something you take.', mods: { resist: { poison: 0.5 }, statusTakenPct: 0.25, lifesteal: 0.03 } },
    jaldabaothMask: { id: 'jaldabaothMask', name: 'Jaldabaoth\'s Mask', slot: 'artifact', rarity: 'legend', realm: 'overlord', source: 'raid', raidOnly: 'jaldabaoth',
      desc: 'Raid-exclusive. The demon emperor\'s mask. Nothing reaches the mind behind it.', mods: { dmgPct: 0.12, mindProtection: 1, resist: { fire: 0.2 } } },
    rabbitFootCharm: { id: 'rabbitFootCharm', name: 'Great Rabbit\'s Foot', slot: 'accessory', rarity: 'legend', realm: 'rezero', source: 'raid', raidOnly: 'greatRabbit',
      desc: 'Raid-exclusive. From the original. Very, very lucky — for you, not for her.', mods: { luck: 15, speedPct: 0.1, materialPct: 0.2 } },
    lisaLisaScarf: { id: 'lisaLisaScarf', name: 'Satiporoja Scarf', slot: 'armor', rarity: 'legend', realm: 'jojo', source: 'raid', raidOnly: 'pillarMen',
      desc: 'Raid-exclusive. Lisa Lisa\'s Hamon-conducting silk. It hardens with every breath you take.', mods: { hpPct: 0.2, defPct: 0.2, regenPct: 0.004, resist: { fire: 0.15 } } }
  };

  // Realm set bonuses: wearing N pieces from the same realm
  MD.data.equipSets = { 2: { atkPct: 0.05, hpPct: 0.05 }, 3: { atkPct: 0.1, hpPct: 0.1, essencePct: 0.05 } };

  /* Recipes. discover: requirements checked by MD.evolution.check (+ 'analysis' {enemy,value}, 'item' {item,value}, 'raid').
     Crafting gear you already own reforges it (keeps the better quality). */
  MD.data.recipes = {
    magisteelBlade: { out: { equip: 'magisteelBlade' }, cost: { magicOre: 10, essence: 2000 }, discover: [{ type: 'analysis', enemy: 'magicOre', value: 100 }] },
    fangBlade: { out: { equip: 'fangBlade' }, cost: { wolfFang: 8, magicOre: 4, essence: 1500 }, discover: [{ type: 'analysis', enemy: 'direWolf', value: 100 }] },
    silkCloak: { out: { equip: 'silkCloak' }, cost: { spiderSilk: 10, essence: 800 }, discover: [{ type: 'analysis', enemy: 'blackSpider', value: 100 }] },
    salamanderMail: { out: { equip: 'salamanderMail' }, cost: { salamanderScale: 8, essence: 4000 }, discover: [{ type: 'analysis', enemy: 'salamander', value: 100 }] },
    hipokuteCharm: { out: { equip: 'hipokuteCharm' }, cost: { hipokute: 15, essence: 500 }, discover: [{ type: 'research', id: 'potion' }] },
    spiritPendant: { out: { equip: 'spiritPendant' }, cost: { spiritCore: 2, magicOre: 10, essence: 8000 }, discover: [{ type: 'analysis', enemy: 'flameSpirit', value: 100 }] },
    stormCharm: { out: { equip: 'stormCharm' }, cost: { stormCrystal: 6, magicOre: 10, essence: 20000 }, discover: [{ type: 'analysis', enemy: 'tempestSerpent', value: 100 }] },
    warBanner: { out: { item: 'warBanner' }, cost: { wolfFang: 4, magicOre: 8, salamanderScale: 2, essence: 5000 }, discover: [{ type: 'boss', enemy: 'flameSpirit' }] },
    toadLeather: { out: { equip: 'toadLeather' }, cost: { toadHide: 12, essence: 30000 }, discover: [{ type: 'analysis', enemy: 'giantToad', value: 100 }] },
    adventurerCard: { out: { equip: 'adventurerCard' }, cost: { toadHide: 4, essence: 20000 }, discover: [{ type: 'realm', realm: 'konosuba' }] },
    chunchunmaru: { out: { equip: 'chunchunmaru' }, cost: { manatite: 3, cursedSteel: 6, magicOre: 20, essence: 80000 }, discover: [{ type: 'analysis', enemy: 'undeadKnight', value: 100 }] },
    ringSustenance: { out: { equip: 'ringSustenance' }, cost: { soulShard: 4, angelFeather: 3, essence: 300000 }, discover: [{ type: 'analysis', enemy: 'archangelFlame', value: 100 }] },
    mindAmulet: { out: { equip: 'mindAmulet' }, cost: { soulShard: 6, angelFeather: 2, essence: 400000 }, discover: [{ type: 'analysis', enemy: 'soulEater', value: 100 }] },
    deathKnightPlate: { out: { equip: 'deathKnightPlate' }, cost: { boneDust: 20, cursedSteel: 6, essence: 500000 }, discover: [{ type: 'analysis', enemy: 'deathKnight', value: 100 }] },
    dragonboneBlade: { out: { equip: 'dragonboneBlade' }, cost: { dragonBone: 8, boneDust: 10, essence: 700000 }, discover: [{ type: 'analysis', enemy: 'skeletalDragon', value: 100 }] },
    tombInvitation: { out: { item: 'tombInvitation' }, cost: { boneDust: 12, soulShard: 3, dragonBone: 2, essence: 400000 }, discover: [{ type: 'boss', enemy: 'thanatos' }] },
        mabeastCharm: { out: { equip: 'mabeastCharm' }, cost: { mabeastHorn: 10, essence: 3e6 }, discover: [{ type: 'analysis', enemy: 'mabeastWolgarm', value: 100 }] },
    guiltyloweCloak: { out: { equip: 'guiltyloweCloak' }, cost: { guiltyloweMane: 6, mabeastHorn: 6, essence: 5e6 }, discover: [{ type: 'analysis', enemy: 'guiltylowe', value: 100 }] },
    charybdisMail: { out: { equip: 'charybdisMail' }, cost: { charybdisScale: 10, magicOre: 20, essence: 1.5e6 }, discover: [{ type: 'boss', enemy: 'charybdis' }] },
    crusaderCrest: { out: { equip: 'crusaderCrest' }, cost: { falmuthInsignia: 8, essence: 1.5e6 }, discover: [{ type: 'analysis', enemy: 'crusader', value: 100 }] },
    warDeclaration: { out: { item: 'warDeclaration' }, cost: { falmuthInsignia: 10, charybdisScale: 3, essence: 2.5e6 }, discover: [{ type: 'boss', enemy: 'shogo' }] },
    stoneMask: { out: { equip: 'stoneMask' }, cost: { stoneMaskShard: 12, essence: 2e7 }, discover: [{ type: 'analysis', enemy: 'fleshBudZombie', value: 100 }] },
    standArrow: { out: { equip: 'standArrow' }, cost: { arrowFragment: 6, tarotCard: 6, essence: 2e7 }, discover: [{ type: 'realm', realm: 'jojo' }] },
    mansionKey: { out: { item: 'mansionKey' }, cost: { tarotCard: 9, arrowFragment: 2, essence: 1.5e7 }, discover: [{ type: 'boss', enemy: 'darby' }] },
    climberBand: { out: { equip: 'climberBand' }, cost: { towerSeal: 2, essence: 5e6 }, discover: [{ type: 'towerFloor', value: 20 }] },
    summitCrown: { out: { equip: 'summitCrown' }, cost: { towerSeal: 6, essence: 5e7 }, discover: [{ type: 'towerFloor', value: 50 }] },
    witchGospel: { out: { equip: 'witchGospel' }, cost: { gospelPage: 12, essence: 6e6 }, discover: [{ type: 'analysis', enemy: 'cultFinger', value: 100 }] },
    expeditionWrit: { out: { item: 'expeditionWrit' }, cost: { mabeastHorn: 10, guiltyloweMane: 4, gospelPage: 4, essence: 4e6 }, discover: [{ type: 'boss', enemy: 'archbishopSloth' }] },
    emergencyNotice: { out: { item: 'emergencyNotice' }, cost: { toadHide: 6, cursedSteel: 3, manatite: 1, essence: 60000 }, discover: [{ type: 'boss', enemy: 'headlessKnight' }] },
    crimsonCloak: { out: { equip: 'crimsonCloak' }, cost: { crimsonCloth: 8, manatite: 2, essence: 150000 }, discover: [{ type: 'analysis', enemy: 'crimsonDemon', value: 100 }] },
    antiMagicWard: { out: { equip: 'antiMagicWard' }, cost: { antiMagicCore: 6, cursedSteel: 4, essence: 200000 }, discover: [{ type: 'analysis', enemy: 'mageKiller', value: 100 }] },
    orbOfDeath: { out: { equip: 'orbOfDeath' }, cost: { orbFragment: 8, soulShard: 3, essence: 900000 }, discover: [{ type: 'analysis', enemy: 'zuranonAcolyte', value: 100 }] },
    boneFeatherCloak: { out: { equip: 'boneFeatherCloak' }, cost: { vultureFeather: 8, boneDust: 10, essence: 800000 }, discover: [{ type: 'analysis', enemy: 'boneVulture', value: 100 }] },
    garfielGauntlets: { out: { equip: 'garfielGauntlets' }, cost: { sanctuaryStone: 8, guiltyloweMane: 2, essence: 8e6 }, discover: [{ type: 'analysis', enemy: 'garfiel', value: 100 }] },
    dreamHourglass: { out: { equip: 'dreamHourglass' }, cost: { dreamSand: 8, tarotCard: 2, essence: 3e7 }, discover: [{ type: 'analysis', enemy: 'dreamPhantom', value: 100 }] },
    hotSpringNotice: { out: { item: 'hotSpringNotice' }, cost: { toadHide: 6, cursedSteel: 4, destroyerPlate: 1, essence: 150000 }, discover: [{ type: 'raid', raid: 'destroyer' }] },
    demonSigil: { out: { item: 'demonSigil' }, cost: { boneDust: 12, soulShard: 4, dragonBone: 2, essence: 700000 }, discover: [{ type: 'raid', raid: 'greatTomb' }] },
    rabbitBounty: { out: { item: 'rabbitBounty' }, cost: { mabeastHorn: 12, whaleBaleen: 2, guiltyloweMane: 3, essence: 8e6 }, discover: [{ type: 'raid', raid: 'whiteWhale' }] },
    pillarRelic: { out: { item: 'pillarRelic' }, cost: { stoneMaskShard: 8, tarotCard: 6, essence: 2.5e7 }, discover: [{ type: 'raid', raid: 'dioMansion' }] }
  };
})(window.MD);

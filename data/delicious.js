/* data/delicious.js — the realm Delicious in Dungeon (pure data). Lore: Ryoko Kui's manga Dungeon Meshi.
   Under an island lies a dungeon over a Golden Kingdom, kept alive by the lunatic magician Thistle. Laios's party went down
   to save his sister Falin from a Red Dragon — with no money for food, they ate the monsters, guided by the dwarf Senshi.
   Realm rule "Dungeon Hunger": Senshi cooks what you defeat (scripts/senshi.js); without a meal you fight at −15% damage here.
   Each edible monster has a `taste` (Shion's tastes) and a `dishName`. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  MD.data.senshiConfig = { winsPerMeal: 12, duration: 600, mult: 1.5, hunger: 0.15,
    dishes: ['Hot Pot', 'Full Course', 'Omelette', 'Kakiage', 'Stew', 'Tart', 'Skewers', 'Pie'] };

  Object.assign(MD.data.items, {
    monsterMeat: { id: 'monsterMeat', name: 'Monster Meat', icon: '🍖', desc: 'Senshi says almost everything is edible if you cook it right. He is mostly right.' },
    mandrakeRoot: { id: 'mandrakeRoot', name: 'Mandrake Root', icon: '🥕', desc: 'Pull it out without hearing the scream. Senshi uses a dog. You use a rope and hope.' },
    armorShell: { id: 'armorShell', name: 'Living Armour Shell', icon: '🛡', desc: 'Living armour is a colony of molluscs in a suit. The suit is useful. So are the molluscs.' },
    dragonMeat: { id: 'dragonMeat', name: 'Red Dragon Meat', icon: '🥩', desc: 'The Red Dragon\'s meat. It tastes like victory and a little like regret.' },
    rescuePlan: { id: 'rescuePlan', name: 'Falin\'s Rescue Plan', icon: '📜', desc: 'Raid key: Marcille\'s notes on ancient magic. Consumed on entry.' },
    lionsBook: { id: 'lionsBook', name: 'The Sealed Book', icon: '📕', desc: 'Raid key: the book the Winged Lion was sealed in. It is getting warm. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    molluscPlating: base({ id: 'molluscPlating', name: 'Mollusc Plating', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a living armour — molluscs and all. Your body learned to grow its own suit.',
      source: { type: 'absorb', enemy: 'livingArmor' }, active: null, passive: { defPct: 0.12, hpPct: 0.05 }, slottable: false,
      upgrade: { base: 8e11, growth: 1.6, maxLevel: 10 }, counters: ['Physical attacks'], restrictions: [] }),
    sirenSong: base({ id: 'sirenSong', name: 'Siren Song', rarity: 'extra', category: 'control', element: 'water',
      description: 'The mermaids of the underground lake sing you into the water. Great Sage copied the melody; the enemy hears it now.',
      source: { type: 'copy', enemy: 'mermaid' }, active: { kind: 'status', cost: 20, cooldown: 12, mult: 0, element: 'water', statuses: [{ id: 'stun', dur: 1.6 }, { id: 'weaken', dur: 5 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 8e11, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    shapeshift: base({ id: 'shapeshift', name: 'Shapeshift', rarity: 'unique', category: 'defensive', element: null,
      description: 'The Shapeshifter becomes what you remember. Copied: for a moment, the enemy is not sure which one is you.',
      source: { type: 'copy', enemy: 'shapeshifter' }, active: { kind: 'defend', cost: 18, cooldown: 11, mult: 0, element: null, statuses: [{ id: 'blind', dur: 3 }], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: null, slottable: true, upgrade: { base: 1e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    redDragonFlame: base({ id: 'redDragonFlame', name: 'Red Dragon Flame', rarity: 'unique', category: 'magical', element: 'fire',
      description: 'The breath of the Red Dragon that ate Falin. Laios studied every dragon in his bestiary for this moment; Great Sage needed one fight.',
      source: { type: 'copy', enemy: 'redDragon' }, active: { kind: 'damage', cost: 26, cooldown: 9, mult: 4.4, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.5 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Fire-weak enemies'], restrictions: [] }),
    ancientMagic: base({ id: 'ancientMagic', name: 'Ancient Magic: Revival', rarity: 'unique', category: 'defensive', element: 'holy',
      description: 'Raid-exclusive. Marcille\'s forbidden magic: bones, blood and a dragon\'s meat brought Falin back. On you it is gentler — mostly.',
      source: { type: 'raid', raid: 'falinChimera' }, active: { kind: 'defend', cost: 34, cooldown: 20, mult: 0, heal: 0.4, element: 'holy', statuses: [], selfStatuses: [{ id: 'evade', dur: 3 }], tags: [] },
      passive: { regenPct: 0.004, hpPct: 0.06 }, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: ['Attrition'], restrictions: ['Raid-exclusive'] }),
    devourDemon: base({ id: 'devourDemon', name: 'Eat the Demon', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. Laios wished to eat the demon. He did. You bite into the enemy\'s very desire to exist, and it gets smaller.',
      source: { type: 'raid', raid: 'wingedLion' }, active: { kind: 'damage', cost: 50, cooldown: 30, mult: 14, pierce: 0.6, heal: 0.15, element: 'arcane', statuses: [{ id: 'weaken', dur: 8 }], tags: ['burst'] },
      passive: { lifesteal: 0.04, materialPct: 0.1 }, slottable: true, upgrade: { base: 2.5e12, growth: 1.7, maxLevel: 10 }, counters: ['Demons', 'Bosses'], restrictions: ['Raid-exclusive'] }),
    golemFarm: base({ id: 'golemFarm', name: 'Golem Farm', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'dungeonDepths',
      description: 'Dungeon secret (The Dungeon Depths, floor 40). Senshi grows vegetables on the backs of golems. So do you, now. Meals are better.',
      source: { type: 'dungeon', dungeon: 'dungeonDepths' }, active: null, passive: { mealPowerPct: 0.25, regenPct: 0.004, materialPct: 0.1 }, slottable: false,
      upgrade: { base: 2e12, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Dungeon secret'] })
  });

  const eat = (taste, dishName) => ({ taste, dishName });
  Object.assign(MD.data.enemies, {
    walkingMushroom: Object.assign({ id: 'walkingMushroom', name: 'Walking Mushroom', kind: 'beast', icon: '🍄', desc: 'A mushroom with legs. Cut the legs off — that is the tasty part.',
      hp: 15.2, atk: 1.52, def: 9, interval: 1.3, element: 'poison', xp: 30000, essence: 52000, affinity: { fire: 1.3 }, traits: { regen: 0.002 }, analysisRate: 10,
      absorb: { mana: 180, conditions: [], grants: [], items: { monsterMeat: [1, 1] } }, hidden: 'Regenerates; fire cooks it.' }, eat('hearty', 'Walking Mushroom')),
    giantScorpion: Object.assign({ id: 'giantScorpion', name: 'Giant Scorpion', kind: 'beast', icon: '🦂', desc: 'Boil it whole. Senshi swears it tastes like crab.',
      hp: 11.1, atk: 1.11, def: 12, interval: 1.2, element: 'poison', xp: 30200, essence: 52400, affinity: {}, traits: { onHit: { status: 'poison', chance: 0.25, dur: 4, power: 0.2 }, charge: { name: 'Stinger', every: 3, windup: 1.8, mult: 3.4 } }, analysisRate: 9,
      absorb: { mana: 180, conditions: [], grants: [], items: { monsterMeat: [1, 2] } }, hidden: 'Poison sting. Interrupt it.' }, eat('spicy', 'Giant Scorpion')),
    kelpie: Object.assign({ id: 'kelpie', name: 'Kelpie', kind: 'beast', icon: '🐴', desc: 'A water horse that drags riders under. Its saddle is made of water. Its meat is not.',
      hp: 12, atk: 1.2, def: 10, interval: 1.1, element: 'water', xp: 30400, essence: 52800, affinity: { lightning: 1.3 }, traits: { evasion: 0.1, charge: { name: 'Drag Under', every: 4, windup: 2.0, mult: 3.6 } }, analysisRate: 9,
      absorb: { mana: 180, conditions: [], grants: [], items: { monsterMeat: [1, 1] } }, hidden: 'Interrupt the drag.' }, eat('zesty', 'Kelpie')),
    mermaid: { id: 'mermaid', name: 'Mermaid', kind: 'sapient', icon: '🧜', desc: 'The underground lake\'s mermaids sing until you walk into the water. Senshi does not cook mermaids.',
      hp: 15.9, atk: 1.59, def: 9, interval: 1.2, element: 'water', xp: 30400, essence: 52800, affinity: { lightning: 1.3 }, traits: { fearAura: { every: 6, dur: 1.2 } }, analysisRate: 8,
      absorb: NEVER('Not food. Senshi was very clear.'), copy: { ability: 'sirenSong', analysis: 100 }, drops: [{ item: 'mandrakeRoot', chance: 0.3 }], hidden: 'Fear aura (the song).' },
    livingArmor: Object.assign({ id: 'livingArmor', name: 'Living Armour', kind: 'construct', icon: '🛡', desc: 'An empty suit of armour that fights. Inside: molluscs. Steamed with butter, apparently.',
      hp: 13.9, atk: 1.39, def: 15, interval: 1.4, element: 'physical', xp: 30600, essence: 53200, affinity: { lightning: 1.2 }, traits: { counter: { chance: 0.12, mult: 1.5 } }, analysisRate: 8,
      absorb: { mana: 180, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'molluscPlating', req: 12 }], items: { armorShell: [1, 1] } }, hidden: 'Heavy armour; counters basic attacks.' }, eat('crunchy', 'Living Armour')),
    hauntedGhost: { id: 'hauntedGhost', name: 'Castle Ghost', kind: 'spirit', icon: '👻', desc: 'Ghosts of the Golden Kingdom\'s castle. Holy water keeps them off the food.',
      hp: 17.8, atk: 1.78, def: 8, interval: 1.1, element: 'arcane', xp: 30600, essence: 53200, affinity: { holy: 1.5 }, traits: { unseen: true, evasion: 0.15 }, analysisRate: 8,
      absorb: { mana: 180, conditions: [], grants: [], items: { mandrakeRoot: [0, 1] } }, hidden: 'Unseen; weak to holy.' },
    mandrake: Object.assign({ id: 'mandrake', name: 'Mandrake', kind: 'beast', icon: '🥕', desc: 'Its scream kills. Its root, with basilisk, makes an excellent omelette.',
      hp: 15.6, atk: 1.56, def: 9, interval: 1.6, element: 'arcane', xp: 30800, essence: 53600, affinity: { fire: 1.2 }, traits: { charge: { name: 'Death Scream', every: 3, windup: 2.4, mult: 4 } }, analysisRate: 9,
      absorb: { mana: 180, conditions: [], grants: [], items: { mandrakeRoot: [1, 2] } }, hidden: 'Interrupt the scream.' }, eat('arcane', 'Mandrake')),
    basilisk: Object.assign({ id: 'basilisk', name: 'Basilisk', kind: 'beast', icon: '🐓', desc: 'Half rooster, half snake. The rooster half is the omelette; the snake half is bacon.',
      hp: 12.8, atk: 1.28, def: 11, interval: 1.0, element: 'poison', xp: 31000, essence: 54000, affinity: {}, traits: { onHit: { status: 'poison', chance: 0.3, dur: 4, power: 0.25 }, enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 180, conditions: [], grants: [], items: { monsterMeat: [1, 2] } }, hidden: 'Poison; enrages below 40%.' }, eat('savory', 'Basilisk')),
    redDragon: { id: 'redDragon', name: 'The Red Dragon', kind: 'beast', icon: '🐉', boss: true, desc: 'Boss. It ate Falin. Laios has read every book about dragons. Now he is going to cook one.',
      hp: 12, atk: 1.2, def: 15, interval: 1.1, element: 'fire', xp: 1100000, essence: 8000000, affinity: { water: 1.2 }, taste: 'spicy', dishName: 'Red Dragon',
      traits: { aura: { element: 'fire', dps: 0.05 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Dragon Breath', every: 4, windup: 2.4, mult: 7.5 } }, analysisRate: 4,
      absorb: NEVER('Falin is inside. Cook it, do not absorb it.'), copy: { ability: 'redDragonFlame', analysis: 100 }, drops: [{ item: 'dragonMeat', chance: 1, n: 3 }], hidden: 'Fire aura; enrages below 35%. Interrupt the breath.' },
    // The Snowfield (secret zone)
    shapeshifter: { id: 'shapeshifter', name: 'The Shapeshifter', kind: 'beast', icon: '❄', desc: 'In the snow, it becomes the people you remember — badly. Which Marcille is the real one?',
      hp: 12.9, atk: 1.29, def: 10, interval: 1.1, element: 'water', xp: 31400, essence: 54800, affinity: { fire: 1.3 }, traits: { evasion: 0.18, possession: { times: 1, hpPct: 0.5 } }, analysisRate: 6,
      absorb: NEVER('It would only become you.'), copy: { ability: 'shapeshift', analysis: 100 }, drops: [{ item: 'monsterMeat', chance: 0.5 }], hidden: 'Evasive; a second body unless fully analysed.' },
    yeti: Object.assign({ id: 'yeti', name: 'Snow Yeti', kind: 'beast', icon: '🦍', desc: 'Big, furry and, according to Senshi, mostly gamey.',
      hp: 15, atk: 1.5, def: 11, interval: 1.3, element: 'water', xp: 31200, essence: 54400, affinity: { fire: 1.3 }, traits: { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 8,
      absorb: { mana: 180, conditions: [], grants: [], items: { monsterMeat: [1, 2] } }, hidden: 'Enrages below 40%.' }, eat('hearty', 'Yeti')),
    // Raids
    dungeonSwarm: { id: 'dungeonSwarm', name: 'Falin\'s Brood', kind: 'beast', icon: '🦅', raid: true, desc: 'Harpies and chimeric things that follow the Chimera.', hp: 16.9, atk: 1.69, def: 11, interval: 1.0, element: 'arcane', xp: 38000, essence: 66000, affinity: { fire: 1.2 }, traits: { evasion: 0.12 }, analysisRate: 8, absorb: null, hidden: 'Evasive.' },
    falinChimera: { id: 'falinChimera', name: 'Falin, the Chimera', kind: 'beast', icon: '🦅', raid: true, boss: true, desc: 'Thistle brought Falin back fused with the Red Dragon. She is still in there. Bring her back.',
      hp: 10.2, atk: 1.02, def: 16, interval: 0.95, element: 'fire', xp: 1800000, essence: 13000000, affinity: {}, traits: { regen: 0.003, possession: { times: 1, hpPct: 0.5 }, aura: { element: 'fire', dps: 0.05 }, charge: { name: 'Chimera Flame', every: 4, windup: 2.4, mult: 8 } }, analysisRate: 2, absorb: null,
      hidden: 'Regenerates; fire aura; a second form unless fully analysed. Interrupt the flame.' },
    thistleArmy: { id: 'thistleArmy', name: 'Thistle\'s Guardians', kind: 'construct', icon: '🌿', raid: true, desc: 'The dungeon lord\'s monsters, made to keep the Golden Kingdom forever.', hp: 15.8, atk: 1.58, def: 13, interval: 1.1, element: 'arcane', xp: 38000, essence: 66000, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 8, absorb: null, hidden: 'Counters basic attacks.' },
    wingedLion: { id: 'wingedLion', name: 'The Winged Lion', kind: 'spirit', icon: '🦁', raid: true, boss: true, desc: 'The demon from the book. It grants wishes and eats the desire behind them. It wants yours.',
      hp: 15.2, atk: 1.52, def: 16, interval: 0.95, element: 'arcane', xp: 2400000, essence: 18000000, affinity: { holy: 1.2 }, traits: { barrier: { minMult: 3 }, fearAura: { every: 6, dur: 1.2 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Devour Desire', every: 4, windup: 2.6, mult: 9, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit); fear aura. Interrupt Devour Desire or lose your buffs.' }
  });

  MD.data.realms.delicious = {
    id: 'delicious', name: 'Delicious in Dungeon', order: 17, implemented: true, towerFrom: 190,
    tagline: 'Eat well, or be eaten.',
    desc: 'A dungeon under an island, over a Golden Kingdom. A party with no money for food went down to save a sister from a dragon — and ate their way through.',
    unlock: [{ type: 'raid', raid: 'jejuIsland' }],
    modifiers: [{ id: 'dungeonHunger', name: 'Dungeon Hunger', desc: 'Senshi cooks what you defeat: every ' + MD.data.senshiConfig.winsPerMeal + ' monsters eaten here become a meal (the two you ate most; 10 minutes, works everywhere). Without a meal you fight at −15% damage in this realm.' }],
    zones: [
      { id: 'firstFloor', name: 'The Ruined Town', desc: 'The first floors: a buried town where adventurers buy supplies they will not need, because they will eat the monsters.', mult: 3300,
        pool: [{ enemy: 'walkingMushroom', w: 3 }, { enemy: 'giantScorpion', w: 2 }], killsToClear: 220, boss: null },
      { id: 'undergroundLake', name: 'The Underground Lake', desc: 'Kelpies, mermaids and a lot of water to fall into.', mult: 3360,
        pool: [{ enemy: 'kelpie', w: 3 }, { enemy: 'mermaid', w: 2 }], killsToClear: 230, boss: null },
      { id: 'hauntedCastle', name: 'The Golden Castle', desc: 'The castle of the Golden Kingdom: living armour in the halls, ghosts in the kitchen.', mult: 3420,
        pool: [{ enemy: 'livingArmor', w: 3 }, { enemy: 'hauntedGhost', w: 2 }, { enemy: 'mandrake', w: 1 }], killsToClear: 240, boss: null },
      { id: 'dragonsLair', name: 'The Fifth Floor', desc: 'Basilisks in the gardens. Somewhere below, a Red Dragon sleeps off its meal.', mult: 3550,
        pool: [{ enemy: 'basilisk', w: 3 }, { enemy: 'mandrake', w: 2 }], killsToClear: 250, boss: 'redDragon' },
      { id: 'snowfield', name: 'The Snowfield', desc: 'A floor of snow and familiar faces. Do not trust the familiar faces.', mult: 3480,
        secret: [{ type: 'analysis', enemy: 'livingArmor', value: 100 }], secretHint: 'Every suit of living armour walks to the same cold door. (Fully analyse a Living Armour.)',
        pool: [{ enemy: 'shapeshifter', w: 2 }, { enemy: 'yeti', w: 3 }], killsToClear: 130, boss: null }
    ]
  };
  MD.data.realmOrder.push('delicious');
  MD.data.epSources.boss.redDragon = 38;

  Object.assign(MD.data.raids, {
    falinChimera: { id: 'falinChimera', realm: 'delicious', name: 'Falin, the Chimera', icon: '🦅',
      desc: 'Thistle answered Marcille\'s forbidden magic his own way. Laios has to fight his sister — and then cook part of her.',
      unlock: [{ type: 'boss', enemy: 'redDragon' }], key: 'rescuePlan', mult: 3700,
      phases: [
        { name: 'The Brood', enemy: 'dungeonSwarm', waves: 4, briefing: 'Evasive chimeric things.' },
        { name: 'Falin, the Chimera', enemy: 'falinChimera', waves: 1, briefing: 'Regenerates, fire aura, a second form unless fully analysed. Interrupt the Chimera Flame.' }
      ],
      exclusive: { abilities: ['ancientMagic'], equipment: ['kensuke'] },
      repeat: { items: { dragonMeat: [3, 5], monsterMeat: [4, 6] }, fragments: 130 } },
    wingedLion: { id: 'wingedLion', realm: 'delicious', name: 'The Winged Lion', icon: '🦁',
      desc: 'The demon that made the Golden Kingdom immortal comes out of its book. Laios knows what he wants. The demon wants to eat it.',
      unlock: [{ type: 'raid', raid: 'falinChimera' }], key: 'lionsBook', mult: 3850,
      phases: [
        { name: 'Thistle\'s Guardians', enemy: 'thistleArmy', waves: 3, briefing: 'Guardians that counter basic attacks.' },
        { name: 'The Winged Lion', enemy: 'wingedLion', waves: 1, briefing: 'Barrier (×3 hit), fear aura. Interrupt Devour Desire or lose your buffs.' }
      ],
      exclusive: { abilities: ['devourDemon'], equipment: ['lionsBookRelic'] },
      repeat: { items: { armorShell: [3, 5], mandrakeRoot: [4, 6] }, fragments: 140 } }
  });

  MD.data.dungeons.dungeonDepths = { id: 'dungeonDepths', realm: 'delicious', name: 'The Dungeon Depths', icon: '🍲',
    desc: 'The dungeon keeps going down. Senshi keeps cooking. Nobody has gone hungry yet.',
    unlock: [{ type: 'boss', enemy: 'redDragon' }], baseMult: 3350, growth: 1.05, relic: 'adamantitePot',
    secret: { floor: 40, ability: 'golemFarm', hint: 'A golem shuffles past with cabbages growing on its back. Someone planted those.' },
    deep: { floor: 100, equip: 'marcilleStaff', hint: 'At the bottom: a staff that grows little branches when it is happy.' } };

  Object.assign(MD.data.equipment, {
    adventurerPack: { id: 'adventurerPack', name: 'Adventurer\'s Pack', slot: 'armor', rarity: 'legend', realm: 'delicious', source: 'craft',
      desc: 'Laios\'s party\'s gear: dented armour, a frying pan, more pockets than sense.', mods: { hpPct: 0.32, defPct: 0.18, regenPct: 0.003 } },
    monsterBestiary: { id: 'monsterBestiary', name: 'Laios\'s Bestiary', slot: 'accessory', rarity: 'legend', realm: 'delicious', source: 'craft',
      desc: 'A notebook of every monster, with notes on how each one tastes.', mods: { analysisPct: 0.3, mealPowerPct: 0.2, weaknessBonus: 0.15 } },
    kensuke: { id: 'kensuke', name: 'Kensuke', slot: 'weapon', rarity: 'god', realm: 'delicious', source: 'raid', raidOnly: 'falinChimera',
      desc: 'Raid-exclusive. Laios\'s sword is alive — a mimic-like creature lives in the hilt. Laios named it. It bites.', mods: { atkPct: 0.6, lifesteal: 0.05, crit: 0.06 } },
    lionsBookRelic: { id: 'lionsBookRelic', name: 'The Winged Lion\'s Book', slot: 'artifact', rarity: 'god', realm: 'delicious', source: 'raid', raidOnly: 'wingedLion',
      desc: 'Raid-exclusive. The book that held the demon. Empty now — but it remembers every wish it ate.', mods: { abilityDmgPct: 0.3, bossDmgPct: 0.15, essencePct: 0.2 } },
    adamantitePot: { id: 'adamantitePot', name: 'Senshi\'s Adamantite Pot', slot: 'accessory', rarity: 'legend', realm: 'delicious', source: 'dungeon', dungeonOnly: 'dungeonDepths',
      desc: 'Dungeon relic (The Dungeon Depths). Senshi\'s cooking pot is an adamantite shield. Or his shield is a pot. Both. The handle is stamped DUNGEON MESHI.', mods: { defPct: 0.2, mealPowerPct: 0.25, hpPct: 0.1 } },
    marcilleStaff: { id: 'marcilleStaff', name: 'Marcille\'s Staff', slot: 'weapon', rarity: 'god', realm: 'delicious', source: 'dungeon', dungeonOnly: 'dungeonDepths',
      desc: 'Dungeon secret (The Dungeon Depths, floor 100). An elf\'s staff of living wood. It grows when she is happy and when you cast.', mods: { atkPct: 0.4, abilityDmgPct: 0.25, manaPct: 0.25, tieredDmgPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    rescuePlan: { out: { item: 'rescuePlan' }, cost: { dragonMeat: 12, mandrakeRoot: 20, essence: 4e12 }, discover: [{ type: 'boss', enemy: 'redDragon' }] },
    lionsBook: { out: { item: 'lionsBook' }, cost: { dragonMeat: 16, armorShell: 20, essence: 8e12 }, discover: [{ type: 'raid', raid: 'falinChimera' }] },
    adventurerPack: { out: { equip: 'adventurerPack' }, cost: { monsterMeat: 24, armorShell: 6, essence: 8e14 }, discover: [{ type: 'realm', realm: 'delicious' }] },
    monsterBestiary: { out: { equip: 'monsterBestiary' }, cost: { mandrakeRoot: 16, monsterMeat: 12, essence: 1e15 }, discover: [{ type: 'analysis', enemy: 'basilisk', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    senshiRecipes: { id: 'senshiRecipes', name: 'Senshi\'s Recipes', group: 'material', realm: 'delicious', desc: 'Senshi teaches you to cook monsters properly. Meals hit harder.',
      cost: { item: 'monsterMeat', base: 4, growth: 1.12 }, perLevel: { mealPowerPct: 0.05, regenPct: 0.0005 }, maxLevel: 60 },
    armorPolish: { id: 'armorPolish', name: 'Mollusc-Shell Polish', group: 'material', realm: 'delicious', desc: 'Living-armour shells, ground and polished into your scales.',
      cost: { item: 'armorShell', base: 3, growth: 1.12 }, perLevel: { defPct: 0.02, hpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    dungeonEcology: { id: 'dungeonEcology', name: 'Dungeon Ecology', group: 'realm', realm: 'delicious', sage: 22, cost: 1.2e9, time: 3600, req: ['systemInterface'], needs: [{ type: 'realm', realm: 'delicious' }], mods: { materialPct: 0.15, mealPowerPct: 0.15 },
      desc: 'Delicious in Dungeon. Laios\'s life\'s work: what eats what, and how it tastes. +15% materials and +15% meal power.' },
    monsterCuisine: { id: 'monsterCuisine', name: 'Monster Cuisine', group: 'repeat', realm: 'delicious', sage: 22, cost: 1.3e9, time: 2400, req: ['dungeonEcology'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { mealPowerPct: 0.04, dmgPct: 0.02 },
      desc: 'Repeatable (Delicious in Dungeon). One more recipe: +4% meal power and +2% damage per level.' }
  });
  MD.data.techNodes.adamantiteCookware = { name: 'Adamantite Cookware', icon: '🍳', tier: 3, realms: ['delicious', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 210,
    cost: { research: 1.2e9, essence: 1.5e15, armorShell: 20, magisteelAlloy: 16 }, out: { mods: { mealPowerPct: 0.15, hpPct: 0.05 } },
    desc: 'Kaijin forges Senshi a pot that is also a shield. Senshi\'s meals are stronger, permanently.' };
  MD.data.caravanRoutes.delicious = { name: 'The Island Town', icon: '🍲', min: 200, risk: 0.3, danger: 'a hungry dungeon' };
  for (const it of ['monsterMeat', 'mandrakeRoot', 'armorShell', 'dragonMeat']) MD.data.tradeGoods[it] = { realm: 'delicious', base: 8e14 };
  Object.assign(MD.data.ingredients, { monsterMeat: 'hearty', mandrakeRoot: 'arcane', armorShell: 'crunchy', dragonMeat: 'spicy' });
})(window.MD);

/* data/tech.js — the Technology tree (pure data). Separate from Great Sage's research: Kaijin, Vester and the dwarves of the
   Research Institute combine materials and knowledge from two or more realms. Projects run in real time (offline too).
   A project can produce: a new material (its synthesis recipe), a gear recipe, a new skill, or a permanent bonus.
   Every realm takes part in at least one project (checked by the realm checklist test). */
(function (MD) {
  'use strict';
  MD.data.techConfig = {
    unlock: [{ type: 'realm', realm: 'konosuba' }], building: 'institute', buildingLevel: 1,
    slots: 1, slotAt: 5,              // +1 workshop at Research Institute level 5
    speedPerLevel: 0.04               // −4% time per Research Institute level
  };

  /* New materials made in the workshop (crafted in Gear & Crafting once their project is done). */
  Object.assign(MD.data.items, {
    magisteelAlloy: { id: 'magisteelAlloy', name: 'Magisteel Alloy', icon: '🔩', desc: 'Jura\'s magic ore folded with Axel\'s cursed steel. It drinks magicules and never forgets a shape.' },
    manaBattery: { id: 'manaBattery', name: 'Mana Battery', icon: '🔋', desc: 'Manatite charged with soul shards. It stores a spell\'s worth of mana — and gives it back on demand.' },
    spiritThread: { id: 'spiritThread', name: 'Spirit Thread', icon: '🧵', desc: 'Spider silk spun through rabbit fur from the Re:Zero woods. Spirits like to rest on it.' },
    soulGem: { id: 'soulGem', name: 'Soul Gem', icon: '💠', desc: 'A jewel from Fuyuki that holds a soul shard from the Great Tomb. Mages of both worlds would kill for one.' },
    heroAlloy: { id: 'heroAlloy', name: 'Hero Alloy', icon: '🛡', desc: 'Alien alloy from the Ruins, tempered with magisteel. Light, unbreakable — and very photogenic.' }
  });
  Object.assign(MD.data.recipes, {
    magisteelAlloy: { out: { item: 'magisteelAlloy' }, cost: { magicOre: 6, cursedSteel: 2, essence: 2e5 }, discover: [{ type: 'tech', id: 'magisteelAlloy' }] },
    manaBattery: { out: { item: 'manaBattery' }, cost: { manatite: 2, soulShard: 2, essence: 1e6 }, discover: [{ type: 'tech', id: 'manaBattery' }] },
    spiritThread: { out: { item: 'spiritThread' }, cost: { spiderSilk: 6, rabbitFur: 3, essence: 3e6 }, discover: [{ type: 'tech', id: 'spiritThread' }] },
    soulGem: { out: { item: 'soulGem' }, cost: { jewelGem: 2, soulShard: 3, essence: 2e7 }, discover: [{ type: 'tech', id: 'soulGem' }] },
    heroAlloy: { out: { item: 'heroAlloy' }, cost: { alienAlloy: 2, magisteelAlloy: 2, essence: 2e8 }, discover: [{ type: 'tech', id: 'heroAlloy' }] },
    batteryCoat: { out: { equip: 'batteryCoat' }, cost: { manaBattery: 4, toadHide: 20, essence: 5e6 }, discover: [{ type: 'tech', id: 'batteryCoat' }] },
    hamonSteelBlade: { out: { equip: 'hamonSteelBlade' }, cost: { magisteelAlloy: 6, stoneMaskShard: 6, pillarStone: 3, essence: 5e7 }, discover: [{ type: 'tech', id: 'hamonSteel' }] },
    heroAlloyPlate: { out: { equip: 'heroAlloyPlate' }, cost: { heroAlloy: 5, spiritThread: 6, essence: 8e8 }, discover: [{ type: 'tech', id: 'heroAlloy' }] }
  });
  Object.assign(MD.data.equipment, {
    batteryCoat: { id: 'batteryCoat', name: 'Battery-Weave Coat', slot: 'armor', rarity: 'unique', realm: 'overlord', source: 'craft',
      desc: 'Toad hide lined with mana batteries. Every spell you cast leaves a little charge behind.', mods: { hpPct: 0.15, manaPct: 0.3, manaRegenPct: 0.25, cooldownPct: 0.05 } },
    hamonSteelBlade: { id: 'hamonSteelBlade', name: 'Hamon Steel Blade', slot: 'weapon', rarity: 'legend', realm: 'jojo', source: 'craft',
      desc: 'Magisteel quenched in sunlight breathing. It sings when it cuts the undead.', mods: { atkPct: 0.3, weaknessBonus: 0.25, crit: 0.05, resist: { holy: 0.1 } } },
    heroAlloyPlate: { id: 'heroAlloyPlate', name: 'Hero Alloy Plate', slot: 'armor', rarity: 'legend', realm: 'herox', source: 'craft',
      desc: 'Armour fit for a ranked hero: alien alloy, spirit-thread lining, a cape that looks good on camera.', mods: { hpPct: 0.3, defPct: 0.2, fearResist: 0.2, heroPowerPct: 0.1 } }
  });

  /* Skills invented in the workshop. */
  Object.assign(MD.data.abilities, {
    magiculeRailgun: { id: 'magiculeRailgun', name: 'Magicule Railgun', rarity: 'extra', category: 'magical', element: 'lightning',
      description: 'Technology. A magisteel rail charged with storm crystals: the shot leaves before the sound does, and armour is a suggestion.',
      source: { type: 'tech' }, active: { kind: 'damage', cost: 30, cooldown: 14, mult: 6, pierce: 0.8, element: 'lightning', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: null, slottable: true, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 4e6, growth: 1.6, maxLevel: 10 },
      counters: ['Armoured enemies', 'Charged attacks'], synergies: [], restrictions: ['Technology'], evolutionBranches: [] },
    spiritCannon: { id: 'spiritCannon', name: 'Spirit Cannon', rarity: 'extra', category: 'magical', element: 'arcane',
      description: 'Technology. Soul gems discharged through a mana battery: a single beam that burns enemies\' magic barriers along with the rest of them.',
      source: { type: 'tech' }, active: { kind: 'damage', cost: 50, cooldown: 24, mult: 9.5, pierce: 0.4, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 6 }], tags: ['burst'] },
      passive: null, slottable: true, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 6e7, growth: 1.6, maxLevel: 10 },
      counters: ['Bosses', 'Magic barriers'], synergies: [], restrictions: ['Technology'], evolutionBranches: [] },
    alchemicalBody: { id: 'alchemicalBody', name: 'Alchemical Body', rarity: 'extra', category: 'passive', element: null,
      description: 'Technology. Hipokute essence and Re:Zero gospel ink worked into your membrane: you mend constantly and shrug off what ails you.',
      source: { type: 'tech' }, active: null, passive: { regenPct: 0.004, statusTakenPct: 0.15, hpPct: 0.08 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 2e6, growth: 1.6, maxLevel: 10 }, counters: ['Attrition', 'Status effects'], synergies: [], restrictions: ['Technology'], evolutionBranches: [] },
    fearReactor: { id: 'fearReactor', name: 'Fear Reactor', rarity: 'extra', category: 'passive', element: null,
      description: 'Technology. A mana battery that runs on Fear Particles. The more the world is afraid, the harder you hit — and the less it gets to you.',
      source: { type: 'tech' }, active: null, passive: { fearResist: 0.25, dmgPct: 0.08, manaRegenPct: 0.2 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 2e8, growth: 1.6, maxLevel: 10 }, counters: ['Fear Erosion'], synergies: [], restrictions: ['Technology'], evolutionBranches: [] },
    omniCore: { id: 'omniCore', name: 'Omni-Realm Core', rarity: 'unique', category: 'passive', element: null,
      description: 'Technology capstone. Every world\'s materials in one heart: soul gem, hero alloy, spirit thread, magisteel. It makes you better at everything.',
      source: { type: 'tech' }, active: null, passive: { atkPct: 0.12, hpPct: 0.12, abilityDmgPct: 0.1, essencePct: 0.15, materialPct: 0.15 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 1e9, growth: 1.6, maxLevel: 10 }, counters: [], synergies: [], restrictions: ['Technology'], evolutionBranches: [] }
  });

  /* Projects. realms = what they combine; req = earlier projects; cost = Research Data, Essence, materials; min = minutes (real time).
     out: { item } (material recipe) · { recipe } (gear recipe) · { ability } · { mods } (permanent) — several allowed. */
  MD.data.techNodes = {
    magisteelAlloy: { name: 'Magisteel Alloy', icon: '🔩', tier: 1, realms: ['jura', 'konosuba'], req: [], min: 20,
      cost: { research: 3000, essence: 5e5, magicOre: 20, cursedSteel: 6 }, out: { item: 'magisteelAlloy' }, desc: 'Fold magic ore and cursed steel together: a metal that remembers its shape.' },
    manaBattery: { name: 'Mana Battery', icon: '🔋', tier: 1, realms: ['konosuba', 'overlord'], req: [], min: 30,
      cost: { research: 6000, essence: 3e6, manatite: 4, soulShard: 6 }, out: { item: 'manaBattery' }, desc: 'Manatite holds mana; soul shards hold it still. Together they make a battery.' },
    spiritThread: { name: 'Spirit Thread', icon: '🧵', tier: 1, realms: ['jura', 'rezero'], req: [], min: 30,
      cost: { research: 9000, essence: 8e6, spiderSilk: 15, rabbitFur: 8 }, out: { item: 'spiritThread' }, desc: 'Spin Jura\'s spider silk through fur from the Great Rabbit\'s woods.' },
    alchemy: { name: 'Hipokute Alchemy', icon: '⚗', tier: 2, realms: ['jura', 'rezero'], req: ['spiritThread'], min: 45,
      cost: { research: 15000, essence: 2e7, hipokute: 60, gospelPage: 6 }, out: { ability: 'alchemicalBody' }, desc: 'Gospel ink and hipokute essence, stitched into your membrane with spirit thread.' },
    railgun: { name: 'Magicule Railgun', icon: '⚡', tier: 2, realms: ['jura', 'konosuba', 'jojo'], req: ['magisteelAlloy'], min: 60,
      cost: { research: 25000, essence: 5e7, magisteelAlloy: 6, stormCrystal: 10, dreamSand: 4 }, out: { ability: 'magiculeRailgun' }, desc: 'A magisteel rail, storm-crystal charge, and a trigger made of Death 13\'s dream sand.' },
    batteryCoat: { name: 'Battery-Weave Coat', icon: '🧥', tier: 2, realms: ['konosuba', 'overlord'], req: ['manaBattery'], min: 45,
      cost: { research: 20000, essence: 3e7, manaBattery: 2, toadHide: 20 }, out: { recipe: 'batteryCoat' }, desc: 'Line a toad-hide coat with mana batteries.' },
    soulGem: { name: 'Soul Gem', icon: '💠', tier: 2, realms: ['overlord', 'fate'], req: ['manaBattery'], min: 60,
      cost: { research: 40000, essence: 1e8, jewelGem: 4, soulShard: 10 }, out: { item: 'soulGem' }, desc: 'Rin Tohsaka\'s jewel craft meets the Great Tomb\'s soul shards.' },
    hamonSteel: { name: 'Hamon Steel', icon: '☀', tier: 2, realms: ['jojo', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 60,
      cost: { research: 35000, essence: 8e7, magisteelAlloy: 4, stoneMaskShard: 8 }, out: { recipe: 'hamonSteelBlade' }, desc: 'Quench magisteel while breathing like a Hamon master.' },
    tempestEngine: { name: 'Tempest Magicule Engine', icon: '⚙', tier: 3, realms: ['jura', 'konosuba', 'overlord'], req: ['manaBattery', 'magisteelAlloy'], min: 90,
      cost: { research: 60000, essence: 2e8, manaBattery: 4, magisteelAlloy: 6, stormCrystal: 6 }, out: { mods: { essencePct: 0.15, offlineEffAdd: 0.05, duplicatePower: 0.05 } },
      desc: 'An engine at the heart of Tempest: more Essence, better offline gains, sturdier duplicates. Permanent.' },
    spiritCannon: { name: 'Spirit Cannon', icon: '💥', tier: 3, realms: ['overlord', 'fate', 'konosuba'], req: ['soulGem'], min: 90,
      cost: { research: 90000, essence: 4e8, soulGem: 3, manaBattery: 3 }, out: { ability: 'spiritCannon' }, desc: 'Discharge soul gems through a mana battery.' },
    fearReactor: { name: 'Fear Reactor', icon: '☢', tier: 3, realms: ['herox', 'konosuba', 'overlord'], req: ['manaBattery'], min: 120,
      cost: { research: 150000, essence: 1e9, fearParticle: 20, manaBattery: 4 }, out: { ability: 'fearReactor' }, desc: 'A battery that runs on Fear Particles.' },
    heroAlloy: { name: 'Hero Alloy', icon: '🛡', tier: 3, realms: ['herox', 'jura', 'konosuba'], req: ['magisteelAlloy'], min: 120,
      cost: { research: 200000, essence: 1.5e9, alienAlloy: 6, magisteelAlloy: 6 }, out: { item: 'heroAlloy', recipe: 'heroAlloyPlate' }, desc: 'Temper the Ruins\' alien alloy with magisteel.' },
    omniCore: { name: 'Omni-Realm Core', icon: '🌐', tier: 4, realms: ['jura', 'konosuba', 'overlord', 'rezero', 'jojo', 'fate', 'herox'], req: ['soulGem', 'heroAlloy', 'alchemy', 'railgun'], min: 240,
      cost: { research: 600000, essence: 5e9, soulGem: 4, heroAlloy: 4, spiritThread: 10, magisteelAlloy: 10 }, out: { ability: 'omniCore' }, desc: 'Every world in one heart. The workshop\'s masterpiece.' }
  };
})(window.MD);

/* data/trade.js — Cabbage Season (KonoSuba event) and the Tempest Trade Caravans (pure data). */
(function (MD) {
  'use strict';

  /* ---------- Cabbage Season ----------
     Every `periodH` hours (real time, the same for everyone) the cabbages of Axel take to the sky for `durationMin`
     minutes. During the season a share of KonoSuba encounters are Season's Cabbages: fast, slippery and worth a
     Cabbage Heart. Seasons you miss entirely leave a small consolation share in the guild's cold storage. */
  MD.data.cabbageConfig = {
    unlock: [{ type: 'realm', realm: 'konosuba' }],
    periodH: 4, durationMin: 30,
    share: 0.4,              // share of KonoSuba encounters during the season
    rewardMult: 5,           // XP/Essence of a Season's Cabbage
    missedHearts: 2, missedCap: 6
  };
  MD.data.items.cabbageHeart = { id: 'cabbageHeart', name: 'Cabbage Heart', icon: '🥬', desc: 'The crunchy core of a cabbage that flew. Adventurers swear it is full of experience. Cooks swear at it.' };
  MD.data.enemies.seasonCabbage = { id: 'seasonCabbage', name: 'Season\'s Cabbage', kind: 'beast', icon: '🥬', desc: 'Cabbage Season! It came to be eaten by someone strong — but it will not make it easy.',
    hp: 34, atk: 3, def: 1, interval: 0.9, element: 'physical', xp: 120, essence: 60, affinity: {}, traits: { evasion: 0.4, flee: { after: 7 } }, analysisRate: 12, season: true,
    absorb: { mana: 6, conditions: [], grants: [], items: { cabbageHeart: [1, 1] } }, drops: [{ item: 'cabbageHeart', chance: 1, n: 1 }],
    hidden: 'Burst damage and accuracy. It flies off after 7 seconds.' };
  MD.data.ingredients.cabbageHeart = 'hearty';
  MD.data.upgrades.cabbageDiet = { id: 'cabbageDiet', name: 'Cabbage Diet', group: 'material', realm: 'konosuba', desc: 'Adventurers of Axel swear by it: every cabbage you catch is pure experience.',
    cost: { item: 'cabbageHeart', base: 2, growth: 1.105 }, perLevel: { xpPct: 0.04 }, maxLevel: 80 };
  MD.data.equipment.goldenCabbage = { id: 'goldenCabbage', name: 'Golden Cabbage', slot: 'artifact', rarity: 'unique', realm: 'konosuba', source: 'craft',
    desc: 'A cabbage so ripe it glows. It still tries to fly away when you are not looking.', mods: { xpPct: 0.2, luck: 6, speedPct: 0.05 } };
  MD.data.recipes.goldenCabbage = { out: { equip: 'goldenCabbage' }, cost: { cabbageHeart: 25, manatite: 2, essence: 5e6 }, discover: [{ type: 'item', item: 'cabbageHeart', value: 5 }] };

  /* ---------- Tempest Trade Caravans ----------
     Send materials from Tempest to another realm: they sell at that realm's market price when the caravan arrives, and
     the money comes back as Essence — or buys that realm's goods. Prices drift every hour (the same for everyone).
     A material is cheap where it comes from and dearer the further away it travels. Caravans run in real time,
     offline too. Named allies can escort them. Needs the Market District. */
  MD.data.caravanConfig = {
    building: 'market', slotsBase: 1, slotEvery: 5,           // +1 caravan at Market District 5 and 10
    capacity: 50, capacityPerLevel: 25,
    saleBonusPerLevel: 0.03,                                  // Market District: better prices
    homeBias: 0.7, perDistance: 0.12, maxBias: 1.7,           // price vs. distance from the goods' home realm
    wave: 0.25, noise: 0.1,                                   // hourly drift
    ambushLoss: 0.4, logSize: 8
  };
  MD.data.caravanRoutes = {
    jura: { name: 'Forest villages', icon: '🌲', min: 15, risk: 0.04, danger: 'wolves' },
    konosuba: { name: 'Axel', icon: '🏰', min: 25, risk: 0.06, danger: 'a giant toad' },
    overlord: { name: 'E-Rantel', icon: '💀', min: 35, risk: 0.09, danger: 'Death Knights' },
    rezero: { name: 'the Royal Capital', icon: '👑', min: 45, risk: 0.11, danger: 'the Witch Cult' },
    jojo: { name: 'Cairo', icon: '🃏', min: 60, risk: 0.13, danger: 'a Stand user' },
    fate: { name: 'Fuyuki', icon: '🏆', min: 75, risk: 0.16, danger: 'a stray Servant' },
    herox: { name: 'District 6', icon: '⭐', min: 90, risk: 0.18, danger: 'a Fear Split' }
  };
  const V = { jura: 3e3, konosuba: 2e4, overlord: 1.5e5, rezero: 1e6, jojo: 8e6, fate: 6e7, herox: 4e8 };
  const goods = {
    jura: ['hipokute', 'magicOre', 'spiderSilk', 'wolfFang', 'salamanderScale', 'stormCrystal', 'charybdisScale'],
    konosuba: ['toadHide', 'cursedSteel', 'manatite', 'crimsonCloth', 'cabbageHeart'],
    overlord: ['boneDust', 'soulShard', 'dragonBone', 'orbFragment', 'vultureFeather'],
    rezero: ['mabeastHorn', 'guiltyloweMane', 'gospelPage', 'sanctuaryStone', 'rabbitFur'],
    jojo: ['tarotCard', 'stoneMaskShard', 'dreamSand', 'pillarStone'],
    fate: ['dragonTooth', 'familiarFeather', 'jewelGem'],
    herox: ['fearParticle', 'trustToken', 'alienAlloy']
  };
  /** Tradable goods: { item: { realm, base } } (base = Essence value at its home market). */
  MD.data.tradeGoods = {};
  for (const r in goods) for (const it of goods[r]) if (MD.data.items[it]) MD.data.tradeGoods[it] = { realm: r, base: V[r] };
  /** Research: carry more, run more caravans (v1.95.4). Stats caravanCapPct / caravanSlots (also open to gear and meals). */
  Object.assign(MD.data.research, {
    tradeLogistics: { id: 'tradeLogistics', name: 'Trade Logistics', group: 'repeat', sage: 6, cost: 2000, time: 900, req: ['recursion'],
      needs: [{ type: 'building', id: 'market', value: 1 }], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { caravanCapPct: 0.25 },
      desc: 'Repeatable. Great Sage packs the wagons properly: +25% caravan capacity per level.' },
    tradeNetwork: { id: 'tradeNetwork', name: 'Trade Network', group: 'realm', sage: 8, cost: 15000, time: 2400, req: ['tradeLogistics'],
      needs: [{ type: 'building', id: 'market', value: 3 }], mods: { caravanSlots: 1 },
      desc: 'Tempest\'s merchants open more routes at once: +1 caravan on the road.' }
  });
  /** Escorts: named allies who travel with a caravan (one caravan each). */
  MD.data.escorts = {
    ranga: { time: 0.85, risk: 0.6, text: 'runs ahead through the shadows: −15% time, −40% risk' },
    souei: { time: 0.75, text: 'knows every shortcut: −25% time' },
    benimaru: { risk: 0.3, text: 'nobody attacks a caravan he guards: −70% risk' },
    shion: { risk: 0.5, haggle: { chance: 0.15, bonus: 0.25 }, text: '−50% risk; sometimes "negotiates" a better price (+25%)' },
    hakurou: { risk: 0.4, text: '−60% risk' },
    geld: { capacity: 1.5, risk: 0.7, text: 'carries more: +50% capacity, −30% risk' },
    gabiru: { time: 0.8, risk: 1.2, sale: 0.1, text: 'charismatic and fast (−20% time, +10% sale) — and a little reckless (+20% risk)' },
    diablo: { risk: 0, sale: 0.2, text: 'flawless: no ambushes, +20% sale' }
  };
})(window.MD);

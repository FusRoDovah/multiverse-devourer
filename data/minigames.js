/* data/minigames.js — Kaijin's Forge (crafting timing), Shion's Kitchen (meals), the Grail Shard shop (pure data). */
(function (MD) {
  'use strict';

  /* ---------- Kaijin's Forge ----------
     Crafting or reforging gear by hand: a marker sweeps across the bar, you strike three times. Each strike in the
     sweet spot adds to the quality roll. Faster sweeps for higher grades; wider sweet spots from the Forge building,
     Kaijin (named) and Kaijin posted at the Forge. Three perfect strikes also lift the quality cap. */
  MD.data.forgeConfig = {
    strikes: 3,
    perfect: 0.03, good: 0.01, miss: -0.01,   // added to the quality roll per strike
    perfectCapBonus: 0.05,                     // all perfect: quality cap 1.25 → 1.30
    perfectHalf: 0.035,                        // half-width of the perfect zone (bar = 0..1)
    goodMult: 2.6,                             // good zone = perfect zone × this
    perSmithyLevel: 0.003, kaijinNamed: 0.008, kaijinPosted: 0.012,
    speedBase: 0.55, speedPerGrade: 0.13       // sweeps per second (there and back = 2 sweeps)
  };

  /* ---------- Shion's Kitchen ----------
     Shion cooks with whatever you hand her: pick three ingredients (3 units each). Each ingredient has a taste; the meal's
     buff is the sum of its tastes (three of the same: ×1.5). Shion is a disaster in the kitchen: a share of meals goes
     wrong and the buff turns into a debuff — unless Gluttony devours the evidence. Shuna (named) helps her; every meal
     teaches her a little; after `chefAt` meals she awakens the Unique Skill Chef and can rewrite how a meal turns out. */
  MD.data.kitchenConfig = {
    unlock: [{ type: 'ally', ally: 'shion' }],
    units: 3, slots: 3, mealMin: 20, debuffMin: 5,
    disasterBase: 0.5, minChance: 0.12, perMeal: 0.008, shuna: 0.15, cursedAdd: 0.15,
    focusMult: 1.5, cursedMult: 1.5, gluttonyShare: 0.5, chefAt: 40
  };
  MD.data.tastes = {
    hearty: { name: 'Hearty', icon: '🍖', stat: 'hpPct', per: 0.06, fmt: 'pct', text: 'max HP (multiplies)' },
    spicy: { name: 'Spicy', icon: '🌶', stat: 'atkPct', per: 0.06, fmt: 'pct', text: 'ATK (multiplies)' },
    crunchy: { name: 'Crunchy', icon: '🥨', stat: 'defPct', per: 0.08, fmt: 'pct', text: 'DEF (multiplies)' },
    arcane: { name: 'Arcane', icon: '✨', stat: 'abilityDmgPct', per: 0.08, fmt: 'pct', text: 'ability damage' },
    zesty: { name: 'Zesty', icon: '🍋', stat: 'speedPct', per: 0.05, fmt: 'pct', text: 'attack speed' },
    lucky: { name: 'Lucky', icon: '🍀', stat: 'luck', per: 4, fmt: 'flat', text: 'luck' },
    savory: { name: 'Savory', icon: '🍲', stat: 'essencePct', per: 0.08, fmt: 'pct', text: 'Essence' },
    cursed: { name: 'Cursed', icon: '☠', stat: null, per: 0, text: 'stronger meal, more likely to go wrong' }
  };
  /** What each material tastes like when Shion cooks it. Unlisted materials cannot be cooked. */
  MD.data.ingredients = {
    hipokute: 'hearty', toadHide: 'hearty', whaleBaleen: 'hearty', charybdisScale: 'hearty', rabbitFur: 'hearty',
    wolfFang: 'spicy', salamanderScale: 'spicy', dragonTooth: 'spicy', demonHorn: 'spicy', mabeastHorn: 'spicy',
    magicOre: 'crunchy', boneDust: 'crunchy', dragonBone: 'crunchy', sanctuaryStone: 'crunchy', pillarStone: 'crunchy',
    spiritCore: 'arcane', stormCrystal: 'arcane', manatite: 'arcane', jewelGem: 'arcane', gospelPage: 'arcane', orbFragment: 'arcane',
    spiderSilk: 'zesty', guiltyloweMane: 'zesty', vultureFeather: 'zesty', familiarFeather: 'zesty',
    angelFeather: 'lucky', tarotCard: 'lucky', crimsonCloth: 'lucky',
    dreamSand: 'savory', soulShard: 'savory', orcTusk: 'savory',
    hansGel: 'cursed', blackMud: 'cursed', goddessShard: 'arcane', stoneMaskShard: 'cursed', cursedSteel: 'cursed'
  };
  MD.data.disasterNames = ['Purple Surprise', 'Stew That Moves', 'Charcoal Deluxe', 'Mystery Bento', 'Soup of Regret', 'Glowing Omelette', 'Ogre-Strength Curry'];

  /* ---------- Grail Shard shop (Raids & Quests, next to the tournament) ---------- */
  MD.data.grailShop = {
    seal: { name: 'Command Seal', icon: '✋', cost: 3, text: 'Restore one Command Seal right away.' },
    reroll: { name: 'Re-draw the Bracket', icon: '🎲', cost: 5, text: 'A new bracket (and grand prize) for this rotation. Once per rotation, not during a run.' },
    draftReroll: { name: 'Redraw the Draft Pool', icon: '🎴', cost: 5, text: 'A new Grail Draft pool of six for this rotation. Once per rotation, not during a run.' },
    manual: { name: 'Throne Records', icon: '📜', cost: 4, text: 'The contracted Servant gains 120 mastery.' },
    blessing: { name: 'Grail Blessing', icon: '🏆', cost: 10, growth: 5, max: 10, text: 'Permanent: +2% ATK and +2% max HP per level (kept through reincarnation).' },
    fragments: { name: 'Shatter a Shard', icon: '✦', cost: 1, text: 'Turn 1 Grail Shard into 6 Realm Fragments.' }
  };
})(window.MD);

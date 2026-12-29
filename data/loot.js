/* data/loot.js — Named Monsters, Treasure Chests, Zone Trophies, the Loot Ledger and Pristine Materials (v1.86.0, pure data).
   Logic: scripts/loot.js. */
(function (MD) {
  'use strict';
  const D = MD.data;

  D.lootConfig = {
    named: { chance: 0.01, streakStep: 0.0025, maxChance: 0.03, hp: 3, atk: 1.5, flee: 15, loot: 10, essence: 10, absorb: 5, analysis: 5 },
    chest: { chance: 0.02, mimic: 0.05, mimicBite: 0.1, woodenFloor: 0.1,
      tiers: {
        wooden: { icon: '🪵', name: 'Wooden', weight: 70, mats: 3, essence: 2 },
        silver: { icon: '🥈', name: 'Silver', weight: 22, mats: 10, essence: 10, fragments: [10, 30], key: 0.1 },
        gold: { icon: '🥇', name: 'Gold', weight: 7, mats: 15, essence: 25, gear: true, gearFallback: 50 },
        rainbow: { icon: '🌈', name: 'Rainbow', weight: 1, mats: 15, essence: 0, rareMult: 100, treat: ['grimoirePage', 'coffeeJelly', 'walkingMushroom'] }
      } },
    trophy: { kills: 1000, essencePct: 0.005, materialPct: 0.005, luckEvery: 10 },
    pristine: { chance: 0.05, quality: 0.03, maxQuality: 0.15 }
  };

  D.namedNames = ['Gerald', 'Brunhilde', 'Sir Reginald', 'Big Steve', 'Princess Mittens', 'Lord Fluffington', 'Gary', 'Duke Chompers', 'Madame Bitey', 'Kevin',
    'Captain Wobbles', 'Old Man Gnash', 'Sparkles', 'Doug', 'Count Nibbles', 'Beatrix', 'Sir Hopsalot', 'Agatha', 'Bartholomew', 'Little Timmy', 'Grumbles', 'Baroness Snarl'];
  /* Realm flavour for a Named Monster: how its name is shown and the line when it appears. {N} = its name, {E} = the enemy. */
  D.namedFlavour = {
    konosuba: { name: 'Golden {E} "{N}"', line: 'A Golden {E} — it glitters, it shrieks, and it is already trying to fly away like a cabbage in season.' },
    dragonball: { name: 'Super Saiyan {N} the {E}', line: '{N} the {E} screams. Its hair turns gold. Its power level is… still over nine thousand? Unclear.' },
    jojo: { name: '「{N}」 the {E}', line: 'ゴゴゴゴゴ 「{N}」 the {E} strikes a pose. It is menacing.' },
    overlord: { name: '{N}, Nazarick-Ranked {E}', line: '{N}, Nazarick-Ranked {E}, appears. Ainz wanted to recruit this one.' },
    onepunch: { name: '{N} the {E} (Threat Level: Dragon)', line: 'The Hero Association rates {N} the {E} as Threat Level: Dragon. They may have overreacted.' },
    rezero: { name: '{N} the Witch-Scented {E}', line: '{N} the {E} smells of the Witch. It recognises you from a loop you do not remember.' },
    elderscrolls: { name: '{N}, Thane of Somewhere ({E})', line: '{N} the {E} has just been made Thane of a town that is on fire. It would like to be addressed properly.' },
    jura: { name: '{N} the Named {E}', line: 'Someone named this {E} "{N}". It grew stronger. Rimuru did not do it this time.' }
  };
  D.namedEscapeLines = ['«Probability of catching it was 94%. You missed anyway.»', '«It escaped. Recording this in the Loot Ledger under "regrets".»', '«Notice: it was faster than expected. So was the disappointment.»'];

  /* Chest names per realm (flavour only). */
  D.chestNames = { jura: 'Tempest Supply Crate', konosuba: 'Cabbage Crate', overlord: 'Nazarick Treasury Box', rezero: 'Roswaal\'s Sealed Box', jojo: 'Speedwagon Foundation Case',
    fate: 'Holy Grail Reliquary', dragonball: 'Hoi-Poi Capsule', onepunch: 'Supermarket Bargain Bag', frieren: 'Totally Real Treasure Chest', delicious: 'Dungeon Lunchbox',
    chainsaw: 'Public Safety Locker', mushoku: 'Adventurer\'s Satchel', saiki: 'Coffee Jelly Box', ultrakill: 'Terminal Supply Drop', gintama: 'Yorozuya Delivery', kaguya: 'Fan Mail Crate', elderscrolls: 'Barrel, Slightly Looted', between: 'Box From Nowhere' };

  /* Great Sage on your luck (Loot Ledger), by got/expected. */
  D.ledgerLines = [
    { min: 3, text: '«Deviation: +{P}%. Recommend buying a lottery ticket. Recommend not telling Aqua.»' },
    { min: 1.5, text: '«Deviation: +{P}%. The dice appear to like you. Analysis: suspicious.»' },
    { min: 0.9, text: '«Deviation: {P}%. Statistically ordinary. Disappointing, for a demon lord.»' },
    { min: 0, text: '«Deviation: {P}%. Are you secretly Aqua?»' }
  ];
})(window.MD);

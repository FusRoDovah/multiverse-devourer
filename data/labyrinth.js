/* data/labyrinth.js — Ramiris' Labyrinth under Tempest (v1.67.0, pure data).
   Lore (light novels, the Founder's Festival arc onward): Ramiris moves her labyrinth beneath Tempest. Monsters guard its floors,
   adventurers pay to delve (and are revived by Resurrection Bracelets when they fall), and the Labyrinth Masters — Apito the
   queen bee, Kumara the nine-tailed beast, Adalmann the lich and his Death Dragon, and Zegion, Veldora's insect disciple — rule
   its depths.
   Build the Labyrinth Gate (a Tempest building; needs floor 10 of Ramiris' Labyrinth dungeon). Each level opens a floor; place a
   fully analysed monster on it as its guardian. Adventurers come every hour (offline too) and pay: more and stronger guardians
   draw more of them. Masters join once their requirements are met (Essence) and add their own bonus. */
(function (MD) {
  'use strict';
  MD.data.labyrinthConfig = {
    building: 'labyrinthGate',
    adventurersPerLevel: 12,     // adventurers an hour per Gate level (before guardians)
    guardianBase: 0.05,          // each guardian: +5% adventurers …
    guardianPerStep: 0.01,       // … +1% per realm step of its home realm …
    bossFactor: 2,               // … ×2 for a boss
    masterBonus: 0.25,           // each Labyrinth Master: +25% adventurers
    feeShare: 0.1,               // an adventurer pays 10% of what a monster of your frontier is worth (tourism.spend() × 2)
    festival: 2                  // during the Founder's Festival: ×2 adventurers
  };

  MD.data.labyrinthMasters = {
    apito:   { name: 'Apito', icon: '🐝', title: 'Queen of the Insects', cost: 5e6,
      req: [{ type: 'building', id: 'labyrinthGate', value: 2 }],
      desc: 'A queen bee who rules the insect floors. Her honey is famous among adventurers — and her stinger more so.', mods: { materialPct: 0.1 } },
    kumara:  { name: 'Kumara', icon: '🦊', title: 'Nine-Headed Beast', cost: 2e7,
      req: [{ type: 'building', id: 'labyrinthGate', value: 4 }, { type: 'walpurgis', value: 1 }],
      desc: 'A young nine-tailed beast who grew up in the labyrinth. Her eight tails are eight beasts of their own.', mods: { atkPct: 0.1 } },
    adalmann: { name: 'Adalmann', icon: '💀', title: 'Lich of the Undead Floors', cost: 1e8,
      req: [{ type: 'building', id: 'labyrinthGate', value: 6 }, { type: 'raid', raid: 'walpurgisTrial' }],
      desc: 'Once Clayman\'s puppet, now a devout lich with a Death Dragon and a knight at his side. He preaches to the adventurers he defeats.', mods: { hpPct: 0.1, regenPct: 0.001 } },
    zegion:  { name: 'Zegion', icon: '🪲', title: 'Guardian of the Deepest Floor', cost: 5e8,
      req: [{ type: 'building', id: 'labyrinthGate', value: 8 }, { type: 'ally', ally: 'veldora' }],
      desc: 'An insect raised and trained by Veldora himself. Quiet, polite, and the strongest thing in the labyrinth.', mods: { dmgPct: 0.15 } }
  };

  MD.data.buildings.labyrinthGate = { name: 'Labyrinth Gate', icon: '🌀', max: 10, cost: { essence: 40000, growth: 2.3, mats: { magicOre: 5, spiderSilk: 3 } },
    req: [{ type: 'dungeonFloor', value: 10 }],
    desc: 'Ramiris moved her labyrinth under Tempest. Every level opens a floor for a guardian — and adventurers pay to come in.',
    effect: l => ({ dungeonLootPct: 0.05 * l }), text: l => l + ' guardian floor' + (l > 1 ? 's' : '') + ', ' + (12 * l) + ' adventurers an hour (before guardians), dungeon loot +' + (5 * l) + '%' };
})(window.MD);

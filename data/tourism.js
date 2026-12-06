/* data/tourism.js — tourism and the Founder's Festival (v1.66.0, pure data).
   Lore (light novels, the Founder's Festival arc): after the Walpurgis Banquet, Tempest opens to the world — hot-spring inns,
   Shuna's cooking and Tempest cuisine, visitors from every nation, and the Founder's Festival with its Martial Arts Tournament
   (where "Masayuki the Chosen Hero" won a reputation he did not earn).
   Visitors arrive every hour (real time, offline too) and each spends a little: tourism Essence = visitors × spend, where spend
   is a share of what a monster in your furthest zone of your furthest realm is worth. The Founder's Festival comes every
   `periodH` hours for `durationMin` minutes (the same for everyone): triple visitors, more Essence and XP everywhere, and one
   Martial Arts Tournament per festival — send a named ally as your champion (3 rounds) for Founder's Medals. */
(function (MD) {
  'use strict';
  MD.data.tourismConfig = {
    building: 'hotSpring',
    visitorsPerLevel: 20,            // visitors/hour per Hot Spring Inn level
    restaurantBonus: 0.1,            // +10% visitors per Restaurant Street level
    colosseumBonus: 0.05,            // +5% per Colosseum level (people come for the fights)
    spendShare: 0.05,                // a visitor spends 5% of what a monster at your frontier is worth
    festival: { periodH: 12, offsetH: 6, durationMin: 60, visitors: 3, mods: { essencePct: 0.25, xpPct: 0.25 } },
    tournament: { rounds: 3, base: 0.15, perLevel: 0.02, perTier: 0.04, evolved: 0.15, perRound: 0.08, min: 0.05, max: 0.95,
      medals: [1, 2, 3], champion: 3, spendPerWin: 300 }
  };
  // Opponents are flavour only (the champion's odds come from the ally). Allies you send are never their own opponent.
  MD.data.tournamentFoes = [
    { id: 'masayuki', name: 'Masayuki, the Chosen Hero', desc: 'Everyone is sure he is unbeatable. Nobody has seen him actually hit anything.' },
    { id: 'gobta', name: 'Gobta and Ranga', desc: 'A goblin rider and a very large wolf. They practise "Shadow Wolf Fusion".', ally: 'gobta' },
    { id: 'gabiru', name: 'Gabiru the Dragonewt', desc: 'He entered under his own name, then under a mask, then under his own name again.', ally: 'gabiru' },
    { id: 'jinrai', name: 'Jinrai the Swordsman', desc: 'Masayuki\'s companion — and the one doing the actual fighting.' },
    { id: 'adventurer', name: 'An A-rank Adventurer', desc: 'A Free Guild veteran who came for the hot springs and stayed for the prize money.' },
    { id: 'fanClub', name: 'Captain of the Purple Corps', desc: 'Trained by Shion personally. Survived it. Very hard to scare.' },
    { id: 'dwarf', name: 'A Dwarven Champion', desc: 'From Dwargon, with an axe Kaijin swears he did not make.' },
    { id: 'beastman', name: 'A Beastman Warrior of Eurazania', desc: 'Sent by Carillon "to see what Rimuru\'s people are made of".' }
  ];

  MD.data.items.founderMedal = { id: 'founderMedal', name: 'Founder\'s Medal', icon: '🎖', desc: 'Awarded at the Founder\'s Festival Martial Arts Tournament. Visitors ask to touch it for luck.' };

  MD.data.buildings.hotSpring = { name: 'Hot Spring Inn', icon: '♨', max: 10, cost: { essence: 15000, growth: 2.25, mats: { magicOre: 3, hipokute: 4 } },
    desc: 'Tempest\'s famous hot springs and the inns around them. Visitors come from every nation — and spend.',
    effect: l => ({ hpPct: 0.01 * l }), text: l => (20 * l) + ' visitors an hour, +' + l + '% max HP' };
  MD.data.buildings.restaurant = { name: 'Restaurant Street', icon: '🍜', max: 10, cost: { essence: 15000, growth: 2.25, mats: { hipokute: 4, spiderSilk: 3 } },
    desc: 'Shuna\'s recipes, served all day. Tempest cuisine is why visitors stay one more night.',
    effect: l => ({ essencePct: 0.02 * l }), text: l => '+' + (10 * l) + '% visitors, +' + (2 * l) + '% Essence' };

  MD.data.upgrades.festivalFame = { id: 'festivalFame', name: 'Festival Fame', group: 'material', realm: 'jura',
    desc: 'Tales of the Founder\'s Festival travel far. More visitors every year, and they come with fuller purses.',
    cost: { item: 'founderMedal', base: 2, growth: 1.3 }, perLevel: { essencePct: 0.03, visitorPct: 0.05 }, maxLevel: 20 };
})(window.MD);

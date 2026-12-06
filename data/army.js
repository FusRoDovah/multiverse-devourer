/* data/army.js — the Tempest Army (v1.65.0, pure data).
   Each corps follows its commander: name the commander and the corps can march. Send a corps on a timed mission to a realm you
   have reached (1, 4 or 8 real hours, offline too): it clears that realm's furthest zone you have opened and brings back a share
   of the Essence and the materials of its monsters. Every corps gains experience; a corps that marches beyond its reach risks a
   rout (it comes back with a fraction of the haul). The Barracks (a Tempest building) opens the army and adds mission slots.
   Lore: the Federation's army after the Orc Disaster — Gobta's Goblin Riders on their tempest wolves, Benimaru's Kurenai,
   Shion's Purple Corps (the "Shion Fan Club"), Geld's Yellow Numbers (builders and an iron wall), Gabiru's Hiryu (flying
   dragonewts) and Souei's covert agents. */
(function (MD) {
  'use strict';
  MD.data.armyConfig = {
    building: 'barracks',
    slotsBase: 1, slotEvery: 3,          // missions at once: 1 + floor(barracks level / 3)
    hours: [1, 4, 8],
    killsPerHour: 180,                   // monsters a corps clears per hour (before the corps' own pace)
    essenceShare: 0.25,                  // of the Essence those kills are worth to you
    materialShare: 0.12,                 // of the materials Predator would have taken from them
    lootPerBarracks: 0.04,               // +4% haul per Barracks level
    riskBase: 0.03, riskPerStep: 0.07, riskMax: 0.75,
    longMarch: { 1: 1, 4: 1.1, 8: 1.25 }, // risk factor by mission length
    routKeep: 0.3,                       // a routed corps brings back 30% of its haul
    xpPerHour: 10, maxLevel: 30,          // level = floor(sqrt(xp / 2)), +1 reach per 2 levels
    reachBase: 2,                        // realm steps (realm order) a level-0 corps can handle safely
    evolvedReach: 2, evolvedRisk: 0.5, evolvedLoot: 1.25, // a commander evolved at the Harvest Festival
    logSize: 12
  };

  /* corps: { name, icon, commander (ally id), desc, pace (kills ×), loot (Essence ×), mats (materials ×), risk (×), reach (+steps) } */
  MD.data.armyUnits = {
    goblinRiders:  { name: 'Goblin Riders', icon: '🏇', commander: 'gobta', pace: 1.35, loot: 0.9, mats: 0.9, risk: 1, reach: 0,
      desc: 'Hobgoblins on tempest wolves. The fastest corps in the Federation — somehow nobody falls off.' },
    kurenai:       { name: 'Kurenai', icon: '🔥', commander: 'benimaru', pace: 1, loot: 1.15, mats: 1, risk: 0.85, reach: 2,
      desc: 'Benimaru\'s crimson guard, hand-picked hobgoblins. They go where the fighting is hardest.' },
    purpleCorps:   { name: 'Purple Corps', icon: '💜', commander: 'shion', pace: 1.1, loot: 1.4, mats: 0.8, risk: 1.25, reach: 1,
      desc: 'Shion\'s devoted (a fan club, really). They do not retreat, which is brave and occasionally a problem.' },
    yellowNumbers: { name: 'Yellow Numbers', icon: '🛡', commander: 'geld', pace: 0.85, loot: 0.9, mats: 1.4, risk: 0.5, reach: 1,
      desc: 'Geld\'s high orcs: builders by day, an iron wall by night. Slow, careful, and they bring everything home.' },
    hiryu:         { name: 'Hiryu', icon: '🦎', commander: 'gabiru', pace: 1.25, loot: 1, mats: 1.15, risk: 1.1, reach: 1,
      desc: 'Gabiru\'s flying dragonewts. They strike from the sky and leave with the loot before anyone looks up.' },
    darkAgents:    { name: 'Souei\'s Agents', icon: '🗡', commander: 'souei', pace: 0.9, loot: 1, mats: 1.25, risk: 0.6, reach: 2, rare: 0.15,
      desc: 'Souei\'s covert operatives. Rarely seen, rarely caught — and they find what others miss (a chance of a realm boss\'s materials).' }
  };

  MD.data.buildings.barracks = { name: 'Barracks', icon: '🏯', max: 10, cost: { essence: 12000, growth: 2.25, mats: { wolfFang: 3, orcTusk: 1, magicOre: 3 } },
    desc: 'Drill grounds and quarters for the Federation\'s army. Name a commander and their corps can take missions to other worlds.',
    effect: l => ({ atkPct: 0.01 * l }), text: l => (1 + Math.floor(l / 3)) + ' mission' + (l >= 3 ? 's' : '') + ' at once, +' + (4 * l) + '% haul, +' + l + '% ATK' };
})(window.MD);

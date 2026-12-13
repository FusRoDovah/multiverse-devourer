/* data/utility.js — utility skills (v1.111.0): skills that take a chore off your hands instead of adding power.
   Each one has its own rule, run by scripts/utility.js (MD.utility); the ✦ line on its card comes from MD.sig.SIG.
   Food Chain (`source.type: 'foodChain'`): with Predator at Gluttony or higher, a named Tempest ally who has evolved
   (Harvest Festival) and woken up teaches you their Unique Skill — in the novels, Gluttony's Food Chain lets Rimuru use the
   skills of the subordinates linked to him. Loaded after data/overhaul.js. */
(function (MD) {
  'use strict';
  const D = MD.data, AB = D.abilities;
  const SC = { perLevel: 0.1, perMastery: 0.04 };
  const up = (base, growth) => ({ base, growth: growth || 1.6, maxLevel: 10 });
  const skill = o => Object.assign({ category: 'utility', element: null, active: null, passive: null, slottable: false, scaling: SC, counters: [], synergies: [], restrictions: [], evolutionBranches: [], utility: true }, o);

  /** Food Chain: ally id → the Unique Skill they teach once evolved and awake (needs Gluttony). */
  D.foodChain = { shuna: 'analyst' };

  D.utilityConfig = {
    trailMult: 1.5,                    // Analyst: a duplicate in the trailed zone brings the trailed material ×1.5
    bankPerHour: 600, bankCap: 4 * 3600, // Room of Spirit and Time: 10 minutes stored per hour of play, up to 4 h (owner's pick)
    vaultCarry: 0.1, vaultCarryNode: 0.25, // Treasury Guardian: share of the vault material kept through reincarnation
    keepDefault: 0.5,                  // Mitsugoshi: share of each good it never sends away
    mitsugoshiSale: 0.1,               // Mitsugoshi caravans sell 10% higher (the brand)
    showMin: 10, showMult: 3,          // Party Tricks: the festival opens with a show (×3 visitors for 10 minutes)
    litterSpeed: 0.5,                  // Monster User Shield: litters take half the time
    eggRare: { alpha: 0.8, starWolf: 0.2 }, // the egg lottery's rare trait
    polish: 0.03, polishCap: 1.25,     // Remove Rust: +0.03 quality a day to your least polished gear, up to Masterwork 1.25
    rpsWins: 25                        // Party Tricks: rock-paper-scissors wins against Aqua
  };

  Object.assign(AB, {
    analyst: skill({ id: 'analyst', name: 'Analyst', rarity: 'unique',
      description: 'Shuna\'s Unique Skill, shared through Food Chain once she awakens as a Mystic Oni. She uses it to take apart anything she touches — cloth, steel, a spell — and know exactly what it is made of and where to find more.',
      source: { type: 'foodChain', ally: 'shuna' }, passive: { materialPct: 0.08, analysisPct: 0.05 }, upgrade: up(1e6) }),
    gospelInstructions: skill({ id: 'gospelInstructions', name: 'Gospel\'s Instructions', rarity: 'extra',
      description: 'Absorbed from the Gospel of the Witch. Every member of the Witch Cult carries one; its pages write themselves with what you must do next. Petelgeuse never questioned his. Great Sage reads yours — and mostly agrees.',
      source: { type: 'absorbItem', item: 'witchGospel' }, passive: { researchPct: 0.05 }, upgrade: up(5e5) }),
    mitsugoshiCompany: skill({ id: 'mitsugoshiCompany', name: 'Mitsugoshi Company', rarity: 'unique',
      description: 'Absorbed from the Mitsugoshi Black Card. Gamma\'s trading company sells chocolate, ballpoint pens and "Shadow\'s wisdom" to the whole kingdom, and every coin funds Shadow Garden. Now its merchants run your caravans too.',
      source: { type: 'absorbItem', item: 'mitsugoshiCard' }, passive: { essencePct: 0.05 }, upgrade: up(1e12, 1.7) }),
    spiritTimeRoom: skill({ id: 'spiritTimeRoom', name: 'Room of Spirit and Time', rarity: 'unique', raidOnly: 'cellGames',
      description: 'Raid-exclusive (The Cell Games). The room on Kami\'s Lookout where a day outside is a year inside. Goku and Gohan trained there for the Cell Games and came out ready. The air is thin and the gravity heavy, and time is whatever you need it to be.',
      source: { type: 'raid', raid: 'cellGames' }, passive: { xpPct: 0.08, masteryPct: 0.05 }, upgrade: up(2e10), restrictions: ['Raid-exclusive'] }),
    treasuryGuardian: skill({ id: 'treasuryGuardian', name: 'Treasury Guardian', rarity: 'unique', raidOnly: 'greatTomb',
      description: 'Raid-exclusive (Assault on the Great Tomb). On the way out of Nazarick, Pandora\'s Actor — the Treasury\'s guardian, in uniform, with a salute and a great deal of German — insists on minding your valuables. He means it. Nothing leaves his vault without his say.',
      source: { type: 'raid', raid: 'greatTomb' }, passive: { materialPct: 0.05 }, upgrade: up(2e5, 1.7), restrictions: ['Raid-exclusive'] }),
    partyTricks: skill({ id: 'partyTricks', name: 'Party Tricks', rarity: 'extra',
      description: 'Aqua\'s pride: party tricks. Fans that sprout flowers, water that dances, a hat with a pigeon in it. She lost twenty-five games of rock-paper-scissors to you and taught them to you to make up for it. They are useless in a fight. Crowds love them.',
      source: { type: 'den', game: 'rps' }, passive: { visitorPct: 0.25, luck: 3 }, upgrade: up(5e4) }),
    monsterUserShield: skill({ id: 'monsterUserShield', name: 'Monster User Shield', rarity: 'extra',
      description: 'Predator decoded a Wild Filolial. The Shield Hero bought Filo as an egg from a monster tamer\'s lottery and raised her into a Filolial Queen; this shield remembers how. It does not block anything. It raises monsters.',
      source: { type: 'absorb', enemy: 'wildFilolial' }, passive: { defPct: 0.04 }, upgrade: up(1.5e13) }),
    removeRust: skill({ id: 'removeRust', name: 'Spell to Remove Rust from Bronze Statues', rarity: 'magic', raidOnly: 'qual',
      description: 'Raid-exclusive (Qual the Corruptor). The village under Qual\'s seal keeps a bronze statue of Himmel. Frieren cleaned it, as she has cleaned every statue of him for eighty years, with a spell nobody else would bother to learn. The chief gave it to you for the help.',
      source: { type: 'raid', raid: 'qual' }, passive: { luck: 4 }, upgrade: up(8e12), restrictions: ['Raid-exclusive'] })
  });

  // Where the new skills come from
  D.raids.cellGames.exclusive.abilities.push('spiritTimeRoom');
  D.raids.greatTomb.exclusive.abilities.push('treasuryGuardian');
  D.raids.qual.exclusive.abilities.push('removeRust');
  D.equipment.witchGospel.absorbSkill = 'gospelInstructions';
  D.equipment.mitsugoshiCard.absorbSkill = 'mitsugoshiCompany';
  { const a = D.enemies.wildFilolial.absorb; a.conditions = [{ type: 'analysis', value: 50 }]; a.grants = [{ ability: 'monsterUserShield', req: 15 }]; }
})(window.MD);

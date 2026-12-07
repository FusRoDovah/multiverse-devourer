/* data/melt.js — Meltlilith (Meltryllis), Alter Ego of the Sakura Five, and her secret raid: The Sakura Labyrinth (Fate).
   Lore (TYPE-MOON wiki, FGO's Servant page, Dec 2026): BB built her from the goddess data of Artemis, Leviathan and Saraswati.
   Melt Virus liquefies a target's experience and capacity and absorbs it — she began at level 999 before BB removed her
   invincibility. She has lost nearly all sense of touch in her hands. Crime Ballet: a dancer's fighting style on huge bladed legs.
   Noble Phantasm Saraswati Meltout strips the target's buffs (FGO; its upgrade strips them before the blow). Sadistic Streak:
   more ATK, less DEF. In CCC and SE.RA.PH she grows attached to her Master — here, her heart (state.melt.heart).
   Her lore's suggestive framing is left out on purpose: she is a proud, sharp-tongued goddess composite.
   Mechanics: scripts/fate.js (heart, Melt Virus, numbness, Crime Ballet) and scripts/combat.js (hooks). */
(function (MD) {
  'use strict';
  const D = MD.data;
  D.meltConfig = { heartMax: 10, heartPerBoss: 25, npPerHeart: 0.05, virus: { per: 0.01, cap: 15, capHunger: 30 }, ballet: 2, potionMult: 0.5,
    drain: { per: 0.04, max: 15, every: 4, cleanse: 3 } };

  D.abilities.meltlilith = { id: 'meltlilith', name: 'Meltlilith', rarity: 'servant', category: 'servant', element: 'water', servant: 'alterEgo',
    np: 'Saraswati Meltout', npHeart: 'Saraswati Meltout (Heart)', raidOnly: 'sakuraLabyrinth', draftHidden: true, numb: true, ballet: true, meltVirus: true,
    description: 'Raid-exclusive. Alter Ego of the Sakura Five, built from three goddesses: Artemis, Leviathan and Saraswati. Melt Virus liquefies what your enemies are and pours it into you; Crime Ballet dances past two attacks a fight. She cannot feel a thing — stuns and fear slide off you, but potions barely register. Saraswati Meltout strips the enemy\'s strength.',
    source: { type: 'raid', raid: 'sakuraLabyrinth' },
    active: { kind: 'damage', cost: 0, cooldown: 1, mult: 13, pierce: 0.3, element: 'water', statuses: [], selfStatuses: [], tags: ['erase'] },
    passive: { atkPct: 0.15, defPct: -0.08, critMult: 0.3, xpPct: 0.25, materialPct: 0.1 }, slottable: false,
    scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 9e7, growth: 1.6, maxLevel: 10 },
    counters: ['Riders, Casters and Assassins (Alter Ego)', 'Enraging and regenerating bosses (strips buffs)'], synergies: [],
    restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Raid-exclusive: The Sakura Labyrinth', 'Sadistic Streak: −8% DEF while summoned'], evolutionBranches: [] };

  D.enemies.labyrinthProgram = { id: 'labyrinthProgram', name: 'Labyrinth Program', kind: 'construct', icon: '🌸', raid: true,
    desc: 'Raid. A guardian routine of the Sakura Labyrinth on the far side of the Moon. It dissolves at the edges.',
    hp: 150, atk: 9, def: 8, interval: 1.3, element: 'arcane', xp: 700, essence: 2400,
    affinity: { holy: 1.3 }, traits: { regen: 0.004, evasion: 0.1 }, analysisRate: 20, absorb: null };
  D.enemies.meltlilithBoss = { id: 'meltlilithBoss', name: 'Meltlilith (Level 999)', kind: 'sapient', icon: '💧', raid: true, boss: true,
    desc: 'Raid. "Kneel, if you can still feel your knees." An Alter Ego at level 999, and every second she takes a little more of you.',
    hp: 480, atk: 6.6, def: 7, interval: 1.2, element: 'water', xp: 30000, essence: 110000,
    affinity: { fire: 0.8 }, traits: { servantClass: 'alterEgo', evasion: 0.2, meltVirus: true,
      charge: { name: 'Saraswati Meltout', every: 5, windup: 2.6, mult: 4.4, erase: true } }, analysisRate: 14, absorb: null,
    hidden: 'Melt Virus drains your strength every few seconds; interrupting Saraswati Meltout or stripping her buffs (erase) gives some of it back. A Saber, Archer or Lancer has the class advantage.' };

  D.items.moonCellKey = { id: 'moonCellKey', name: 'Moon Cell Access Key', icon: '🌙', desc: 'Raid key: a path to the far side of the Moon, where BB keeps her labyrinth. Consumed on entry.' };
  D.items.goddessShard = { id: 'goddessShard', name: 'Goddess Data Shard', icon: '💠', desc: 'A splinter of the goddess data the Sakura Five were built from.' };
  D.recipes.moonCellKey = { out: { item: 'moonCellKey' }, cost: { grailShard: 8, blackMud: 4, jewelGem: 8, essence: 2e9 }, discover: [{ type: 'raid', raid: 'grailCorruption' }, { type: 'draftTitle', value: 1 }] };

  D.raids.sakuraLabyrinth = { id: 'sakuraLabyrinth', realm: 'fate', name: 'The Sakura Labyrinth', icon: '🌸', secret: true,
    secretHint: 'Something waits on the far side of the Moon — for a Master who has won both a Grail War and a Grail Draft.',
    desc: 'On the far side of the Moon Cell, BB\'s labyrinth descends into the dark. At its bottom, an Alter Ego at level 999 is bored.',
    unlock: [{ type: 'raid', raid: 'grailCorruption' }, { type: 'draftTitle', value: 1 }], key: 'moonCellKey', mult: 520,
    phases: [
      { name: 'The Labyrinth', enemy: 'labyrinthProgram', waves: 4, briefing: 'Four guardian programs. They regenerate and dodge a little.' },
      { name: 'Level 999', enemy: 'meltlilithBoss', waves: 1, briefing: 'Melt Virus drains your strength every few seconds. Interrupt Saraswati Meltout or strip her buffs to win some of it back. Knights have the advantage.' }
    ],
    exclusive: { abilities: ['meltlilith'], equipment: [] },
    repeat: { items: { grailShard: [2, 4], goddessShard: [1, 2] }, fragments: 26 } };

  // Melt Virus + Predator: two kinds of hunger (doubles her drain cap; scripts/combat.js reads the synergy)
  D.synergies.twoHungers = { name: 'Two Kinds of Hunger', pair: ['meltlilith', 'predator'], need: 8,
    desc: 'Melt Virus and Predator: what she liquefies, you devour. Melt Virus stacks twice as high, +10% materials.', mods: { materialPct: 0.1 } };
})(window.MD);

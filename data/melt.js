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

  // Her voice: haughty, sadistic, a teasing Master-and-Servant game, a heart she denies (scripts/fate.js, scripts/combat.js)
  D.meltLines = {
    heart: [
      '"Do not get the wrong idea. You are merely tolerable."',
      '"You are still here? …Hmph. Persistent."',
      '"Stop staring at my legs. They are blades, not decorations."',
      '"If you fall, I will be very annoyed. Do not fall."',
      '"I let you stand next to me. That is all. Do not make it into anything."',
      '"You smell like the labyrinth. …No, I did not come closer to check."',
      '"Your hand was cold. I could not feel it, of course. I simply knew."',
      '"Someone else touched my Master. I dissolved them. Is that a problem?"',
      '"…Do not look at me like that. I said nothing."',
      '"Don\'t misunderstand. I only refuse to let anyone else dissolve you." Saraswati Meltout holds nothing back now.'],
    drain: ['"Melting already? How disappointing."', '"Look at you. Becoming part of me, one drop at a time."', '"Struggle a little more. It is more fun for me."', '"You were so little to begin with."', '"Soon there will be nothing left but a pretty puddle."'],
    ballet: ['"Clumsy."', '"Too slow. Again."', '"Do not touch me."', '"You call that a step?"'],
    take: '"…Hmph. You took that back. Rude."',
    contract: '"…Fine. I will be your Servant. You had better not bore me."',
    summon: ['"Finally. I was getting bored."', '"Try to keep up, Master."', '"Who are we dissolving today?"'],
    np: ['"The finale. Applaud."', '"Melt."', '"Watch closely. You will not see it twice."']
  };
  D.abilities.meltlilith = { id: 'meltlilith', name: 'Meltlilith', rarity: 'servant', category: 'servant', element: 'water', servant: 'alterEgo',
    np: 'Saraswati Meltout', npHeart: 'Saraswati Meltout (Heart)', raidOnly: 'sakuraLabyrinth', draftHidden: true, numb: true, ballet: true, meltVirus: true,
    description: 'Raid-exclusive. Alter Ego of the Sakura Five, built from three goddesses — Artemis, Leviathan and Saraswati — and she will not let you forget it. \"You may call me your Servant. You may not call me cute.\" Melt Virus dissolves your enemies and pours what they were into you. Crime Ballet dances past two attacks a fight: she refuses to be touched by anything clumsy. She feels nothing, so stuns and fear slide off you, and potions barely register. Saraswati Meltout is the prima ballerina\'s finale.',
    source: { type: 'raid', raid: 'sakuraLabyrinth' },
    active: { kind: 'damage', cost: 0, cooldown: 1, mult: 13, pierce: 0.3, element: 'water', statuses: [], selfStatuses: [], tags: ['erase'] },
    passive: { atkPct: 0.15, defPct: -0.08, critMult: 0.3, xpPct: 0.25, materialPct: 0.1 }, slottable: false,
    scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 9e7, growth: 1.6, maxLevel: 10 },
    counters: ['Riders, Casters and Assassins (Alter Ego)', 'Enraging and regenerating bosses (strips buffs)'], synergies: [],
    restrictions: ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Raid-exclusive: The Sakura Labyrinth', 'Sadistic Streak: −8% DEF while summoned'], evolutionBranches: [] };

  D.enemies.labyrinthProgram = { id: 'labyrinthProgram', name: 'Labyrinth Program', kind: 'construct', icon: '🌸', raid: true,
    desc: 'Raid. One of BB\'s guardian routines on the far side of the Moon. Meltlilith calls them "furniture" and steps over them.',
    hp: 150, atk: 9, def: 8, interval: 1.3, element: 'arcane', xp: 700, essence: 2400,
    affinity: { holy: 1.3 }, traits: { regen: 0.004, evasion: 0.1 }, analysisRate: 20, absorb: null };
  D.enemies.meltlilithBoss = { id: 'meltlilithBoss', name: 'Meltlilith (Level 999)', kind: 'sapient', icon: '💧', raid: true, boss: true,
    desc: 'Raid. "On your knees. Oh — you still have knees? How quaint." Level 999, bored, and delighted to have a new toy. Every second she dissolves a little more of you, and she watches the whole time.',
    hp: 480, atk: 6.6, def: 7, interval: 1.2, element: 'water', xp: 30000, essence: 110000,
    affinity: { fire: 0.8 }, traits: { servantClass: 'alterEgo', evasion: 0.2, meltVirus: true,
      charge: { name: 'Saraswati Meltout', every: 5, windup: 2.6, mult: 4.4, erase: true } }, analysisRate: 14, absorb: null,
    hidden: 'Melt Virus drains your strength every few seconds; interrupting Saraswati Meltout or stripping her buffs (erase) gives some of it back. A Saber, Archer or Lancer has the class advantage.' };

  D.items.moonCellKey = { id: 'moonCellKey', name: 'Moon Cell Access Key', icon: '🌙', desc: 'Raid key: a path to the far side of the Moon, where BB keeps her labyrinth. Consumed on entry.' };
  D.items.goddessShard = { id: 'goddessShard', name: 'Goddess Data Shard', icon: '💠', desc: 'A splinter of the goddess data the Sakura Five were built from.' };
  D.recipes.moonCellKey = { out: { item: 'moonCellKey' }, cost: { grailShard: 8, blackMud: 4, jewelGem: 8, essence: 2e9 }, discover: [{ type: 'raid', raid: 'grailCorruption' }, { type: 'draftTitle', value: 1 }] };

  D.raids.sakuraLabyrinth = { id: 'sakuraLabyrinth', realm: 'fate', name: 'The Sakura Labyrinth', icon: '🌸', secret: true,
    secretHint: 'Something waits on the far side of the Moon — for a Master who has won both a Grail War and a Grail Draft.',
    desc: 'On the far side of the Moon Cell, BB\'s labyrinth descends into the dark. At its bottom an Alter Ego at level 999 has been waiting for someone worth dissolving. She doubts it is you.',
    unlock: [{ type: 'raid', raid: 'grailCorruption' }, { type: 'draftTitle', value: 1 }], key: 'moonCellKey', mult: 520,
    phases: [
      { name: 'The Labyrinth', enemy: 'labyrinthProgram', waves: 4, briefing: 'Four guardian programs. They regenerate and dodge a little.' },
      { name: 'Level 999', enemy: 'meltlilithBoss', waves: 1, briefing: '"Dance with me. Try to keep up." Melt Virus drains your strength every few seconds. Interrupt Saraswati Meltout or strip her buffs to win some of it back. Knights have the advantage.' }
    ],
    exclusive: { abilities: ['meltlilith'], equipment: [] },
    repeat: { items: { grailShard: [2, 4], goddessShard: [1, 2] }, fragments: 26 } };

  // Melt Virus + Predator: two kinds of hunger (doubles her drain cap; scripts/combat.js reads the synergy)
  D.synergies.twoHungers = { name: 'Two Kinds of Hunger', pair: ['meltlilith', 'predator'], need: 8,
    desc: '"You are hungry too? How vulgar. …Fine. We share." What she dissolves, you devour: Melt Virus stacks twice as high, +10% materials.', mods: { materialPct: 0.1 } };
})(window.MD);

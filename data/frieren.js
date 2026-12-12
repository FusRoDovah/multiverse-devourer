/* data/frieren.js — the realm Frieren: Beyond Journey's End (pure data). Lore: Kanehito Yamada & Tsukasa Abe's manga.
   Eighty years after the hero Himmel's party slew the Demon King, the elf mage Frieren travels north again with her apprentice
   Fern and the warrior Stark. Demons judge everything by the mana they can see; Frieren has suppressed hers for a thousand
   years so that, at the decisive moment, they misjudge her. Realm rule "Mana Suppression": demons (trait `manaReader`)
   underestimate you (−30% damage to you) until your first spell in the fight — that spell releases your true mana: ×3 damage
   and the demon is stunned in shock. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.manaSuppression = { unaware: 0.3, release: 3, shock: 1.2 };

  Object.assign(MD.data.items, {
    grimoirePage: { id: 'grimoirePage', name: 'Grimoire Page', icon: '📜', desc: 'A page of an old grimoire. Frieren accepts these as payment. Even the useless spells. Especially those.' },
    mageCrest: { id: 'mageCrest', name: 'First-Class Mage Crest', icon: '🎖', desc: 'Proof of passing the First-Class Mage Exam. Serie grants one privilege per crest.' },
    goldenShard: { id: 'goldenShard', name: 'Shard of Weise', icon: '🟨', desc: 'A piece of the city Macht turned into gold. It was a house, once.' },
    qualSeal: { id: 'qualSeal', name: 'Qual\'s Broken Seal', icon: '🔓', desc: 'Raid key: the seal Frieren put on Qual eighty years ago is failing. Consumed on entry.' },
    spiegelMirror: { id: 'spiegelMirror', name: 'Mirror of Spiegel', icon: '🪞', desc: 'Raid key: the water mirror in the exam dungeon. It makes copies. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    treasureSense: base({ id: 'treasureSense', name: 'Treasure Sense', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed a mimic. Frieren would say the chest might still hold a grimoire. She is in the mimic again.',
      source: { type: 'absorb', enemy: 'mimic' }, active: null, passive: { materialPct: 0.12, luck: 8 }, slottable: false,
      upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    reelseiden: base({ id: 'reelseiden', name: 'Reelseiden', rarity: 'magic', category: 'magical', element: 'arcane', tier: 8,
      description: 'Übel\'s cutting magic: if she can imagine cutting it, it is cut. Copied. Imagination is the hard part.',
      source: { type: 'copy', enemy: 'ubel' }, active: { kind: 'damage', cost: 24, cooldown: 8, mult: 4.6, pierce: 1, element: 'arcane', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: [] }),
    waldgose: base({ id: 'waldgose', name: 'Waldgose', rarity: 'magic', category: 'magical', element: 'sonic', tier: 8,
      description: 'Denken\'s storm: a whirlwind that grinds everything inside it. He is an old man; he hits like one who never gave up.',
      source: { type: 'copy', enemy: 'denken' }, active: { kind: 'damage', cost: 26, cooldown: 9, mult: 1.2, hits: 5, element: 'sonic', statuses: [{ id: 'slow', dur: 5 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    diagolze: base({ id: 'diagolze', name: 'Diagolze', rarity: 'unique', category: 'control', element: 'arcane',
      description: 'Macht\'s curse: whatever it touches turns to gold. Nobody alive can undo it. Copied anyway.',
      source: { type: 'copy', enemy: 'macht' }, active: { kind: 'status', cost: 30, cooldown: 16, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2.5 }, { id: 'armorBreak', dur: 8 }, { id: 'slow', dur: 8 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 5e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks', 'Armour'], restrictions: [] }),
    scalesOfObedience: base({ id: 'scalesOfObedience', name: 'Scales of Obedience', rarity: 'unique', category: 'control', element: 'arcane',
      description: 'Aura\'s scales weigh two souls\' mana; the lighter one obeys. Aura never thought someone might hide theirs. Copied, carefully.',
      source: { type: 'copy', enemy: 'aura' }, active: { kind: 'status', cost: 28, cooldown: 14, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }, { id: 'weaken', dur: 8 }], tags: ['interrupt'] },
      passive: { manaPct: 0.1 }, slottable: true, upgrade: { base: 5e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    zoltraak: base({ id: 'zoltraak', name: 'Zoltraak', rarity: 'magic', category: 'magical', element: 'arcane', tier: 7,
      description: 'Raid-exclusive. Qual\'s "Magic for Killing People" — once unstoppable, now called Ordinary Offensive Magic because humans studied it for eighty years. You study it too.',
      source: { type: 'raid', raid: 'qual' }, active: { kind: 'damage', cost: 14, cooldown: 3, mult: 2.6, pierce: 0.5, element: 'arcane', statuses: [], tags: [] },
      passive: { abilityDmgPct: 0.05 }, slottable: true, upgrade: { base: 8e12, growth: 1.6, maxLevel: 10 }, counters: ['Everything that has not studied defensive magic'], restrictions: ['Raid-exclusive'] }),
    manaRelease: base({ id: 'manaRelease', name: 'Release of a Thousand Years', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. A thousand years of suppressed mana, let go all at once. Even Serie\'s replica flinched.',
      source: { type: 'raid', raid: 'serieReplica' }, active: { kind: 'damage', cost: 60, cooldown: 40, mult: 16, pierce: 1, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: { manaPct: 0.2, manaCostPct: 0.05 }, slottable: true, upgrade: { base: 1.2e13, growth: 1.7, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive'] }),
    flowerField: base({ id: 'flowerField', name: 'Spell to Make a Field of Flowers', rarity: 'magic', category: 'passive', element: null, dungeonOnly: 'northernRuins',
      description: 'Dungeon secret (The Northern Ruins, floor 40). Himmel\'s favourite. It does nothing useful in a fight. You feel better anyway — and so does everything near you.',
      source: { type: 'dungeon', dungeon: 'northernRuins' }, active: null, passive: { regenPct: 0.006, hpPct: 0.08, xpPct: 0.1, luck: 6 }, slottable: false,
      upgrade: { base: 1e13, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Dungeon secret'] })
  });

  const MR = { manaReader: true };
  Object.assign(MD.data.enemies, {
    lesserDemon: { id: 'lesserDemon', name: 'Demon', kind: 'sapient', icon: '😈', desc: 'Demons speak human words to hunt humans. They do not understand what the words mean. They do understand mana.',
      hp: 13.4, atk: 1.34, def: 10, interval: 1.1, element: 'arcane', xp: 90000, essence: 150000, affinity: { holy: 1.3 }, traits: Object.assign({ charge: { name: 'Demon Magic', every: 3, windup: 1.8, mult: 3.4 } }, MR), analysisRate: 10,
      absorb: NEVER('Its words mean nothing; neither would its power.'), drops: [{ item: 'grimoirePage', chance: 0.3 }], hidden: 'Judges you by your mana: your first spell shocks it.' },
    mimic: { id: 'mimic', name: 'Mimic', kind: 'beast', icon: '🧰', desc: 'A treasure chest that eats mages. Frieren has been eaten by several. She keeps checking anyway: 99% are mimics, 1% are grimoires.',
      hp: 11.2, atk: 1.12, def: 14, interval: 1.4, element: 'physical', xp: 90200, essence: 150400, affinity: {}, traits: { charge: { name: 'Swallow', every: 3, windup: 2.0, mult: 3.8 } }, analysisRate: 9,
      absorb: { mana: 240, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'treasureSense', req: 12 }], items: { grimoirePage: [0, 1] } }, hidden: 'Armoured. Interrupt the swallow.' },
    ubel: { id: 'ubel', name: 'Übel', kind: 'sapient', icon: '✂', desc: 'A Second-Class mage who cuts anything she can imagine cutting. She is very curious about you.',
      hp: 11.9, atk: 1.19, def: 10, interval: 1.0, element: 'arcane', xp: 90400, essence: 150800, affinity: {}, traits: { evasion: 0.12, charge: { name: 'Reelseiden', every: 3, windup: 1.6, mult: 3.8 } }, analysisRate: 8,
      absorb: NEVER('An examinee.'), copy: { ability: 'reelseiden', analysis: 100 }, drops: [{ item: 'mageCrest', chance: 0.15 }], hidden: 'Interrupt the cut.' },
    denken: { id: 'denken', name: 'Denken', kind: 'sapient', icon: '🌪', desc: 'An old court mage who fought his way up from nothing. He will not give up. He will punch, if he has to.',
      hp: 13.8, atk: 1.38, def: 12, interval: 1.2, element: 'sonic', xp: 90400, essence: 150800, affinity: {}, traits: { enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 8,
      absorb: NEVER('An examinee.'), copy: { ability: 'waldgose', analysis: 100 }, drops: [{ item: 'mageCrest', chance: 0.15 }], hidden: 'Refuses to give up below 30%.' },
    spiegelCopy: { id: 'spiegelCopy', name: 'Replica of Spiegel', kind: 'construct', icon: '🪞', desc: 'The dungeon\'s water mirror copies whoever enters — magic, habits and all. Including you.',
      hp: 14.4, atk: 1.44, def: 11, interval: 1.1, element: 'water', xp: 90600, essence: 151200, affinity: { lightning: 1.3 }, traits: { counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 9,
      absorb: { mana: 240, conditions: [], grants: [], items: { grimoirePage: [1, 1] } }, hidden: 'Counters basic attacks — it fights like you do.' },
    headlessSoldier: { id: 'headlessSoldier', name: 'Headless Soldier', kind: 'undead', icon: '🪖', desc: 'Aura\'s army: soldiers who lost to her Scales and obey even after death. Heiter\'s comrades among them.',
      hp: 15.6, atk: 1.56, def: 12, interval: 1.2, element: 'physical', xp: 90800, essence: 151600, affinity: { holy: 1.5 }, traits: { undying: { chance: 0.15 } }, analysisRate: 9,
      absorb: { mana: 240, conditions: [], grants: [], items: { grimoirePage: [0, 1] } }, hidden: 'Sometimes refuses to fall; holy hurts.' },
    linie: { id: 'linie', name: 'Linie', kind: 'sapient', icon: '🪓', desc: 'Aura\'s follower. She copies the movements of warriors she has seen — Eisen\'s, mostly.',
      hp: 11.4, atk: 1.14, def: 11, interval: 0.9, element: 'physical', xp: 91000, essence: 152000, affinity: { holy: 1.2 }, traits: Object.assign({ charge: { name: 'Eisen\'s Strike', every: 4, windup: 1.8, mult: 4.2 } }, MR), analysisRate: 8,
      absorb: NEVER('A demon.'), drops: [{ item: 'grimoirePage', chance: 0.4 }], hidden: 'Interrupt the borrowed strike. Your first spell shocks her.' },
    aura: { id: 'aura', name: 'Aura the Guillotine', kind: 'sapient', icon: '⚖', boss: true, desc: 'Boss. One of the Seven Sages of the Demon King. She has lived five hundred years and weighed thousands of souls. Never one that was hiding.',
      hp: 12.3, atk: 1.23, def: 14, interval: 1.0, element: 'arcane', xp: 3500000, essence: 26000000, affinity: { holy: 1.2 },
      traits: Object.assign({ barrier: { minMult: 2.5 }, enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Scales of Obedience', every: 4, windup: 2.4, mult: 7.5, erase: true } }, MR), analysisRate: 4,
      absorb: NEVER('"Aura… kill yourself."'), copy: { ability: 'scalesOfObedience', analysis: 100 }, drops: [{ item: 'grimoirePage', chance: 1, n: 4 }], hidden: 'Judges your mana — your first spell shocks her. Barrier (×2.5 hit). Interrupt the Scales or lose your buffs.' },
    // The Golden Land of Weise (secret zone)
    macht: { id: 'macht', name: 'Macht of Golden Land', kind: 'sapient', icon: '🟨', desc: 'A Sage of the Demon King who turned a whole city to gold to understand what humans call guilt. He still does not.',
      hp: 14.7, atk: 1.47, def: 13, interval: 1.0, element: 'arcane', xp: 92000, essence: 154000, affinity: { holy: 1.2 }, traits: Object.assign({ barrier: { minMult: 2.5 }, counter: { chance: 0.12, mult: 1.6 } }, MR), analysisRate: 5,
      absorb: NEVER('A Sage of Destruction.'), copy: { ability: 'diagolze', analysis: 100 }, drops: [{ item: 'goldenShard', chance: 0.5 }], hidden: 'Barrier (×2.5 hit); counters. Your first spell shocks him.' },
    goldenGolem: { id: 'goldenGolem', name: 'Golden Golem', kind: 'construct', icon: '🗿', desc: 'Guardians of a city that has been gold for fifty years. They never noticed.',
      hp: 11.3, atk: 1.13, def: 15, interval: 1.5, element: 'physical', xp: 91600, essence: 153200, affinity: { lightning: 1.2 }, traits: { charge: { name: 'Golden Fist', every: 3, windup: 2.2, mult: 4 } }, analysisRate: 9,
      absorb: { mana: 240, conditions: [], grants: [], items: { goldenShard: [1, 2] } }, hidden: 'Very heavily armoured.' },
    // Raids
    demonArmy: { id: 'demonArmy', name: 'Qual\'s Vanguard', kind: 'sapient', icon: '😈', raid: true, desc: 'Demons waking with their master.', hp: 17, atk: 1.7, def: 12, interval: 1.0, element: 'arcane', xp: 100000, essence: 170000, affinity: { holy: 1.3 }, traits: Object.assign({ evasion: 0.1 }, MR), analysisRate: 8, absorb: null, hidden: 'Your first spell shocks each of them.' },
    qualBoss: { id: 'qualBoss', name: 'Qual the Corruptor', kind: 'sapient', icon: '💀', raid: true, boss: true, desc: 'The demon who invented Zoltraak. Sealed for eighty years, he wakes to find his killing spell taught in schools.',
      hp: 17.7, atk: 1.77, def: 15, interval: 1.0, element: 'arcane', xp: 4500000, essence: 34000000, affinity: { holy: 1.2 }, traits: Object.assign({ barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Zoltraak Volley', every: 4, windup: 2.2, mult: 8 } }, MR), analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit). Interrupt the volley. He misjudges your mana until your first spell.' },
    replicaParty: { id: 'replicaParty', name: 'Replica of an Examinee', kind: 'construct', icon: '🪞', raid: true, desc: 'Spiegel copies the strongest people in the dungeon. You are in the dungeon.', hp: 14, atk: 1.4, def: 13, interval: 1.0, element: 'water', xp: 100000, essence: 170000, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 7, absorb: null, hidden: 'Counters basic attacks.' },
    serieReplica: { id: 'serieReplica', name: 'Replica of Serie', kind: 'construct', icon: '👑', raid: true, boss: true, desc: 'Spiegel copied the Great Mage Serie, who has seen every spell humans ever made. The copy has too.',
      hp: 14.8, atk: 1.48, def: 16, interval: 0.9, element: 'arcane', xp: 6500000, essence: 48000000, affinity: {}, traits: { barrier: { minMult: 3 }, counter: { chance: 0.2, mult: 2 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Every Spell Ever Made', every: 4, windup: 2.6, mult: 9, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit); counters. Interrupt her or lose your buffs.' }
  });

  MD.data.realms.frieren = {
    id: 'frieren', name: 'Frieren: Beyond Journey\'s End', order: 20, implemented: true, towerFrom: 210,
    tagline: 'Magic is the world of imagination.',
    desc: 'The hero\'s party slew the Demon King eighty years ago. The hero is gone; the elf who travelled with him walks north again, collecting useless spells and learning what humans were.',
    unlock: [{ type: 'raid', raid: 'sukuna' }],
    modifiers: [{ id: 'manaSuppression', name: 'Mana Suppression', desc: 'Demons judge you by the mana you show: until your first spell in a fight they underestimate you (−30% damage to you). That spell releases your true mana — ×3 damage, and the demon is stunned in shock.' }],
    zones: [
      { id: 'northernPlateau', name: 'The Northern Plateau', desc: 'The road north. Demons on the road; chests in the ruins. Frieren checks every chest.', mult: 4250,
        pool: [{ enemy: 'lesserDemon', w: 3 }, { enemy: 'mimic', w: 2 }], killsToClear: 250, boss: null },
      { id: 'mageExam', name: 'The First-Class Mage Exam', desc: 'Serie\'s exam: teams, a dungeon, and mages who would rather not fight you. Some would.', mult: 4320,
        pool: [{ enemy: 'ubel', w: 2 }, { enemy: 'denken', w: 2 }, { enemy: 'mimic', w: 1 }], killsToClear: 260, boss: null },
      { id: 'spiegelDungeon', name: 'The Dungeon of Spiegel', desc: 'The exam\'s last stage: a dungeon whose mirror makes copies of whoever enters.', mult: 4400,
        pool: [{ enemy: 'spiegelCopy', w: 3 }, { enemy: 'mimic', w: 2 }], killsToClear: 270, boss: null },
      { id: 'granat', name: 'Graf Granat\'s Domain', desc: 'Aura\'s headless army marches on a town that once made peace with demons. Frieren remembers that.', mult: 4550,
        pool: [{ enemy: 'headlessSoldier', w: 3 }, { enemy: 'linie', w: 2 }], killsToClear: 280, boss: 'aura' },
      { id: 'weise', name: 'The Golden Land of Weise', desc: 'A city turned to gold by a demon who wanted to understand guilt. It has been quiet for fifty years.', mult: 4480,
        secret: [{ type: 'analysis', enemy: 'mimic', value: 100 }], secretHint: 'One of the chests is not a mimic. It holds a map — to somewhere golden. (Fully analyse a Mimic.)',
        pool: [{ enemy: 'macht', w: 2 }, { enemy: 'goldenGolem', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('frieren');
  MD.data.epSources.boss.aura = 42;

  Object.assign(MD.data.raids, {
    qual: { id: 'qual', realm: 'frieren', name: 'Qual the Corruptor', icon: '💀',
      desc: 'The seal Frieren set eighty years ago breaks. Qual wakes, casts his killing spell — and humanity has learned to block it.',
      unlock: [{ type: 'boss', enemy: 'aura' }], key: 'qualSeal', mult: 4700,
      phases: [
        { name: 'The Vanguard', enemy: 'demonArmy', waves: 4, briefing: 'Demons who misjudge your mana: open with a spell.' },
        { name: 'Qual the Corruptor', enemy: 'qualBoss', waves: 1, briefing: 'Barrier (×3 hit). Interrupt the Zoltraak volley.' }
      ],
      exclusive: { abilities: ['zoltraak'], equipment: ['starkAxe'] },
      repeat: { items: { grimoirePage: [4, 6], mageCrest: [1, 2] }, fragments: 175 } },
    serieReplica: { id: 'serieReplica', realm: 'frieren', name: 'The Replica of Serie', icon: '👑',
      desc: 'Spiegel copies the strongest mage in history. Frieren says it is a perfect copy with one flaw. Find it.',
      unlock: [{ type: 'raid', raid: 'qual' }], key: 'spiegelMirror', mult: 4900,
      phases: [
        { name: 'The Replicas', enemy: 'replicaParty', waves: 3, briefing: 'Copies that counter basic attacks.' },
        { name: 'The Replica of Serie', enemy: 'serieReplica', waves: 1, briefing: 'Barrier (×3 hit); counters. Interrupt Every Spell Ever Made.' }
      ],
      exclusive: { abilities: ['manaRelease'], equipment: ['frierenStaff'] },
      repeat: { items: { mageCrest: [2, 4], goldenShard: [2, 4] }, fragments: 185 } }
  });

  MD.data.dungeons.northernRuins = { id: 'northernRuins', realm: 'frieren', name: 'The Northern Ruins', icon: '🏛',
    desc: 'Ruins from before the Demon King. Every floor has a chest. Every chest is probably a mimic.',
    unlock: [{ type: 'boss', enemy: 'aura' }], baseMult: 4300, growth: 1.05, relic: 'mirrorLotusRing',
    secret: { floor: 40, ability: 'flowerField', hint: 'A grimoire with a pressed flower inside. The spell is useless. Himmel loved it.' },
    deep: { floor: 100, equip: 'flammeGrimoire', hint: 'At the bottom: a grimoire with Flamme\'s handwriting. "To my apprentice, who will take her time."' } };

  Object.assign(MD.data.equipment, {
    travelCloak: { id: 'travelCloak', name: 'Northern Travelling Cloak', slot: 'armor', rarity: 'legend', realm: 'frieren', source: 'craft',
      desc: 'Warm, plain and patched. Frieren\'s had the same one for a very long time.', mods: { hpPct: 0.32, defPct: 0.18, manaPct: 0.1 } },
    mageStaff: { id: 'mageStaff', name: 'First-Class Mage Staff', slot: 'weapon', rarity: 'legend', realm: 'frieren', source: 'craft',
      desc: 'Issued with the crest. Most first-class mages replace it within a week. It is fine.', mods: { atkPct: 0.3, abilityDmgPct: 0.15, manaCostPct: 0.05 } },
    starkAxe: { id: 'starkAxe', name: 'Stark\'s Axe', slot: 'weapon', rarity: 'god', realm: 'frieren', source: 'raid', raidOnly: 'qual',
      desc: 'Raid-exclusive. Eisen\'s student\'s axe. Stark is scared of everything and hits like a dragon anyway.', mods: { atkPct: 0.6, basicPct: 0.2, bossDmgPct: 0.15 } },
    frierenStaff: { id: 'frierenStaff', name: 'Frieren\'s Staff', slot: 'weapon', rarity: 'god', realm: 'frieren', source: 'raid', raidOnly: 'serieReplica',
      desc: 'Raid-exclusive. The staff Frieren carried with the hero\'s party. A thousand years of quiet magic in it.', mods: { atkPct: 0.45, abilityDmgPct: 0.35, manaPct: 0.25, tieredDmgPct: 0.15 } },
    mirrorLotusRing: { id: 'mirrorLotusRing', name: 'Mirror Lotus Ring', slot: 'accessory', rarity: 'legend', realm: 'frieren', source: 'dungeon', dungeonOnly: 'northernRuins',
      desc: 'Dungeon relic (The Northern Ruins). Himmel chose it from a market stall. The flower means eternal love. Frieren did not know that. She knows now. When she is unsure, she asks what HIMMEL WOULD DO.', mods: { hpPct: 0.15, regenPct: 0.004, xpPct: 0.15 } },
    flammeGrimoire: { id: 'flammeGrimoire', name: 'Flamme\'s Grimoire', slot: 'artifact', rarity: 'god', realm: 'frieren', source: 'dungeon', dungeonOnly: 'northernRuins',
      desc: 'Dungeon secret (The Northern Ruins, floor 100). The founder of human magic left notes for her apprentice. They are mostly about taking your time.', mods: { abilityDmgPct: 0.3, manaCostPct: 0.1, analysisPct: 0.3, tieredDmgPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    qualSeal: { out: { item: 'qualSeal' }, cost: { grimoirePage: 24, mageCrest: 4, essence: 1.2e13 }, discover: [{ type: 'boss', enemy: 'aura' }] },
    spiegelMirror: { out: { item: 'spiegelMirror' }, cost: { mageCrest: 12, goldenShard: 12, essence: 2.5e13 }, discover: [{ type: 'raid', raid: 'qual' }] },
    travelCloak: { out: { equip: 'travelCloak' }, cost: { grimoirePage: 20, mageCrest: 2, essence: 1e16 }, discover: [{ type: 'realm', realm: 'frieren' }] },
    mageStaff: { out: { equip: 'mageStaff' }, cost: { mageCrest: 6, grimoirePage: 12, essence: 1.2e16 }, discover: [{ type: 'analysis', enemy: 'ubel', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    grimoireStudy: { id: 'grimoireStudy', name: 'Grimoire Study', group: 'material', realm: 'frieren', desc: 'Even useless spells teach something. Frieren insists.',
      cost: { item: 'grimoirePage', base: 4, growth: 1.12 }, perLevel: { abilityDmgPct: 0.03, manaPct: 0.02 }, maxLevel: 60 },
    goldenWard: { id: 'goldenWard', name: 'Golden Ward', group: 'material', realm: 'frieren', desc: 'Shards of Weise, set into a ward. Gold does not break easily.',
      cost: { item: 'goldenShard', base: 3, growth: 1.12 }, perLevel: { defPct: 0.02, hpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    manaConcealment: { id: 'manaConcealment', name: 'Mana Concealment', group: 'realm', realm: 'frieren', sage: 24, cost: 8e9, time: 3600, req: ['jujutsuTheory'], needs: [{ type: 'realm', realm: 'frieren' }], mods: { abilityDmgPct: 0.08, manaCostPct: 0.05 },
      desc: 'Frieren: Beyond Journey\'s End. A thousand years of practice, compressed into a lesson: +8% ability damage and −5% mana costs everywhere.' },
    grimoireCollection: { id: 'grimoireCollection', name: 'Grimoire Collection', group: 'repeat', realm: 'frieren', sage: 24, cost: 8.8e9, time: 2400, req: ['manaConcealment'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { abilityDmgPct: 0.02, tieredDmgPct: 0.02 },
      desc: 'Repeatable (Frieren). One more grimoire, one more spell nobody needs: +2% ability damage and +2% tiered-magic damage per level.' }
  });
  MD.data.techNodes.grimoireLibrary = { name: 'Grimoire Library', icon: '📚', tier: 3, realms: ['frieren', 'overlord', 'mushoku'], req: ['magisteelAlloy'], min: 230,
    cost: { research: 8e9, essence: 3e16, grimoirePage: 30, magisteelAlloy: 20 }, out: { mods: { abilityDmgPct: 0.06, manaCostPct: 0.04 } },
    desc: 'Tiered magic, chantless magic and human magic on the same shelf. Kaijin builds the shelves. Permanent: stronger, cheaper spells.' };
  MD.data.caravanRoutes.frieren = { name: 'The Northern Lands', icon: '🏛', min: 220, risk: 0.3, danger: 'a demon who speaks very politely' };
  for (const it of ['grimoirePage', 'mageCrest', 'goldenShard']) MD.data.tradeGoods[it] = { realm: 'frieren', base: 6e15 };
  Object.assign(MD.data.ingredients, { grimoirePage: 'arcane', goldenShard: 'savory' });
})(window.MD);

/* data/walpurgis.js — the Walpurgis Banquet: a council of Demon Lords (pure data).
   Once you are a True Demon Lord the council convenes every `periodH` hours (real time). Each banquet is three debates;
   your stance in each shifts every Demon Lord's favour according to what they value. Favour unlocks their patronage
   (permanent bonuses). The first banquet always opens with Clayman's accusation — and ends in a trial by combat. */
(function (MD) {
  'use strict';
  MD.data.walpurgisConfig = {
    unlock: [{ type: 'species', value: 3 }],
    periodH: 8, topics: 3, perPoint: 6, min: -100, max: 100,
    essenceMinutes: 20 // reward per banquet: this many minutes of passive Essence income (at least 1M)
  };

  /* What each Demon Lord values (tag → weight). A stance's tags × weight × perPoint = favour change. */
  MD.data.demonLords = {
    guy: { name: 'Guy Crimson', title: 'Lord of Darkness', icon: '😈', likes: { might: 1, order: 1, chaos: -0.5, rest: -0.5 },
      patronage: { 25: { crit: 0.03 }, 50: { critMult: 0.2 }, 75: { dmgPct: 0.05 } }, line: 'The oldest Demon Lord, amused by anyone strong enough to be interesting.' },
    milim: { name: 'Milim Nava', title: 'Destroyer', icon: '🌸', likes: { friendship: 2, might: 1, chaos: 1, order: -1, rest: -0.5 },
      patronage: { 25: { atkPct: 0.05 }, 50: { atkPct: 0.05 }, 75: { dmgPct: 0.08 } }, line: 'Your best friend. Probably. She would like more honey.' },
    ramiris: { name: 'Ramiris', title: 'Labyrinth Fairy', icon: '🧚', likes: { friendship: 1, chaos: 1, mercy: 0.5, cunning: -0.5 },
      patronage: { 25: { materialPct: 0.1 }, 50: { xpPct: 0.1 }, 75: { essencePct: 0.1 } }, line: 'Tiny, loud, and very serious about her labyrinth.' },
    dagruel: { name: 'Dagruel', title: 'Earth Giant', icon: '⛰', likes: { might: 2, cunning: -1, rest: -0.5 },
      patronage: { 25: { hpPct: 0.05 }, 50: { defPct: 0.08 }, 75: { hpPct: 0.08 } }, line: 'A giant who guards the heavens\' gate and loves a good fight.' },
    luminous: { name: 'Luminous Valentine', title: 'Queen of the Night', icon: '🦇', likes: { order: 1, mercy: 1, chaos: -1 },
      patronage: { 25: { regenPct: 0.002 }, 50: { resist: { holy: 0.2, arcane: 0.1 } }, 75: { lifesteal: 0.03 } }, line: 'Ruler of the vampires — and, secretly, the god of the Holy Church.' },
    leon: { name: 'Leon Cromwell', title: 'Platinum Devil', icon: '⚜', likes: { cunning: 1, order: 0.5, friendship: -0.5 },
      patronage: { 25: { abilityDmgPct: 0.05 }, 50: { cooldownPct: 0.04 }, 75: { abilityDmgPct: 0.08 } }, line: 'Shizu\'s summoner. Cold, precise, searching for someone.' },
    deeno: { name: 'Deeno', title: 'Sloth', icon: '💤', likes: { rest: 2, might: -1 },
      patronage: { 25: { offlineEffAdd: 0.05 }, 50: { offlineCapH: 1 }, 75: { offlineEffAdd: 0.05 } }, line: 'A fallen angel whose ambition is a long nap.' }
  };

  /* Debates. Each stance has tags (see `likes`). */
  MD.data.walpurgisTopics = {
    clayman: { name: 'Clayman\'s Accusation', first: true, text: 'Clayman stands and points at you: Tempest provoked the war, and Milim is on his side. Milim says nothing — and winks.',
      stances: [{ text: 'Present Souei\'s evidence of his schemes', tags: ['cunning', 'order'] }, { text: 'Challenge him to settle it here and now', tags: ['might', 'chaos'] }, { text: 'Ask Milim what really happened', tags: ['friendship'] }] },
    falmuth: { name: 'The Falmuth Problem', text: 'The kingdom that attacked Tempest is leaderless. What becomes of it?',
      stances: [{ text: 'Install a friendly king and rebuild it', tags: ['cunning', 'order'] }, { text: 'Leave the humans alone', tags: ['mercy'] }, { text: 'Take the land — they started it', tags: ['might'] }] },
    veldora: { name: 'The Storm Dragon Walks', text: 'Veldora is free and calls you his friend. The council is nervous.',
      stances: [{ text: 'Vouch for him personally', tags: ['friendship'] }, { text: 'Keep him busy in a labyrinth', tags: ['order', 'mercy'] }, { text: 'Offer to spar with him to prove he is tame', tags: ['might', 'chaos'] }] },
    labyrinth: { name: 'Ramiris\' Funding Request', text: 'Ramiris wants money, monsters and a new floor for her labyrinth. Right now.',
      stances: [{ text: 'Fund it generously', tags: ['friendship', 'mercy'] }, { text: 'Pretend you did not hear', tags: ['rest'] }, { text: 'Fund it — as a training ground for your army', tags: ['might', 'cunning'] }] },
    church: { name: 'The Holy Church', text: 'The Western Holy Church preaches against monsters. Someone at this table knows more than she says.',
      stances: [{ text: 'Honour a treaty of non-aggression', tags: ['order', 'mercy'] }, { text: 'Make fun of their god', tags: ['chaos'] }, { text: 'Investigate quietly', tags: ['cunning'] }] },
    borders: { name: 'Territory Lines', text: 'With Clayman\'s lands up for grabs, the map needs redrawing.',
      stances: [{ text: 'Agree on fixed borders', tags: ['order'] }, { text: 'The strongest keeps what they hold', tags: ['might'] }, { text: 'Too much paperwork — later', tags: ['rest'] }] },
    summoning: { name: 'Otherworlders', text: 'Leon summons people from another world. So did Falmuth. So, in a way, did fate with you.',
      stances: [{ text: 'Demand an end to summoning children', tags: ['mercy'] }, { text: 'Ask how the ritual works', tags: ['cunning'] }, { text: 'Not my business', tags: ['rest'] }] },
    empire: { name: 'The Eastern Empire', text: 'An empire in the east is gathering an army that dwarfs everything at this table.',
      stances: [{ text: 'Propose an alliance of Demon Lords', tags: ['order', 'friendship'] }, { text: 'Strike first', tags: ['might', 'chaos'] }, { text: 'Send spies', tags: ['cunning'] }] },
    name: { name: 'A Name for Eight', text: 'With a new member, the Demon Lords need a new name for themselves.',
      stances: [{ text: '"Octagram" — dignified', tags: ['order'] }, { text: '"The Super Ultimate Demon Lord Squad"', tags: ['chaos', 'friendship'] }, { text: 'Whatever, I am sleepy', tags: ['rest'] }] },
    honey: { name: 'Milim\'s Honey', text: 'Milim wants a lifetime supply of Tempest honey. Everyone is watching how you answer.',
      stances: [{ text: 'Give her plenty, she is a friend', tags: ['friendship', 'mercy'] }, { text: 'Trade it for a favour', tags: ['cunning'] }, { text: 'Fight her for it', tags: ['might', 'chaos'] }] }
  };

  /* ---------- The trial: Clayman (raid, Jura) ---------- */
  MD.data.items.walpurgisInvitation = { id: 'walpurgisInvitation', name: 'Walpurgis Summons', icon: '🌙', desc: 'Raid key: the right to settle a quarrel by combat in front of the council. Every banquet sends one.' };
  Object.assign(MD.data.enemies, {
    cursedPuppet: { id: 'cursedPuppet', name: 'Cursed Puppet', kind: 'sapient', icon: '🪆', raid: true, desc: 'Someone Clayman owns, body and soul. Their strings glow.',
      hp: 70, atk: 4.5, def: 7, interval: 1.5, element: 'arcane', xp: 600, essence: 900, affinity: { holy: 1.4 }, traits: {}, analysisRate: 12, absorb: null, hidden: 'Holy damage cuts the strings.' },
    clayman: { id: 'clayman', name: 'Clayman', kind: 'sapient', icon: '🎭', raid: true, boss: true, desc: 'The Marionette Master. Everyone is a puppet to him — until they are not.',
      hp: 465, atk: 5, def: 8, interval: 1.5, element: 'arcane', xp: 12000, essence: 30000, affinity: { holy: 1.3 },
      traits: { charge: { name: 'Puppet Strings', every: 3, windup: 2.2, mult: 3.2 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, fearAura: { every: 7, dur: 1.2 } }, analysisRate: 18, absorb: null,
      hidden: 'Interrupt the strings; mind protection helps; he panics below 30%.' }
  });
  MD.data.abilities.demonLordHaki = { id: 'demonLordHaki', name: 'Demon Lord\'s Haki', rarity: 'unique', category: 'aura', element: null,
    description: 'The pressure of a True Demon Lord, released in front of the council. Lesser beings flinch; equals take note.',
    source: { type: 'raid', raid: 'walpurgisTrial' }, active: null, passive: { enemyAtkReduce: 0.1, atkPct: 0.1, mindProtection: 1 },
    scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 5e5, growth: 1.6, maxLevel: 10 }, counters: ['Everything that flinches'], synergies: [], restrictions: [], evolutionBranches: [] };
  MD.data.raids.walpurgisTrial = { id: 'walpurgisTrial', realm: 'jura', name: 'Walpurgis: The Trial', icon: '🌙',
    desc: 'In front of the assembled Demon Lords, Clayman sends his puppets — and then himself. Win, and the council has eight members.',
    unlock: [{ type: 'walpurgis', value: 1 }], key: 'walpurgisInvitation', mult: 140,
    phases: [
      { name: 'The Puppets', enemy: 'cursedPuppet', waves: 4, briefing: 'Four of Clayman\'s puppets. Holy damage cuts their strings.' },
      { name: 'The Marionette Master', enemy: 'clayman', waves: 1, briefing: 'Interrupt Puppet Strings (×3.2). Fear aura — mind protection helps. He enrages below 30%.' }
    ],
    exclusive: { abilities: ['demonLordHaki'], equipment: [] },
    repeat: { items: { soulShard: [2, 3], boneDust: [2, 4] }, fragments: 12 } };

  /* ---------- Demon Lord duels (v1.72.0) ----------
     Lore: Demon Lords "spar" as often as they talk — Milim tests anyone interesting, Guy copies any skill he watches, Dagruel's
     Magic Nullification cancels spells, Ramiris fights from behind her labyrinth and Beretta (the arch doll Rimuru built her),
     Luminous drains with Embracing Drain, Leon fights with light (Purity King Metatron), and Deeno (Dino) dozes until he draws
     his blade. A duel is a raid against one Demon Lord, opened by favour 50+ with them and paid with a Walpurgis Summons.
     First win: Great Sage copies a signature technique (a fragment of an ultimate skill at most). Every win raises that lord's
     rank: the next duel is ×rankGrowth harder and pays more Octagram Sigils and favour. */
  MD.data.duelConfig = { favour: 50, rankGrowth: 1.3, maxRank: 30, sigils: [1, 2], sigilsPerRank: 0.5, favourPerWin: 5 };
  MD.data.items.octagramSigil = { id: 'octagramSigil', name: 'Octagram Sigil', icon: '🔯', desc: 'A Demon Lord\'s seal, given to whoever earns their respect in a duel. Eight points, eight egos.' };
  const D = (id, o) => ({ id, kind: 'sapient', raid: true, boss: true, element: 'arcane', analysisRate: 14, absorb: null, affinity: {}, xp: 20000, essence: 50000, ...o });
  Object.assign(MD.data.enemies, {
    duelBeretta: D('duelBeretta', { name: 'Beretta, the Arch Doll', icon: '🤖', element: 'physical', desc: 'The magisteel arch doll Rimuru built for Ramiris. Polite, sturdy, and in the way.',
      hp: 536, atk: 3.71, def: 14, interval: 1.6, traits: { barrier: { minMult: 2 }, counter: { chance: 0.15, mult: 1.6 } }, hidden: 'Heavy armour and a barrier: strong hits only.' }),
    duelRamiris: D('duelRamiris', { name: 'Ramiris', icon: '🧚', desc: 'Inside her labyrinth she is far stronger than she looks. Outside, she hides behind Beretta.',
      hp: 312, atk: 4.16, def: 6, interval: 1.4, traits: { evasion: 0.35, charge: { name: 'Illusion Maze', every: 4, windup: 2, mult: 3 } }, hidden: 'Illusions: she dodges a third of everything. Accuracy helps.' }),
    duelDeeno: D('duelDeeno', { name: 'Deeno', icon: '💤', element: 'holy', desc: 'A fallen angel who would rather be asleep. Then he draws Crumbling Fang.',
      hp: 450, atk: 3.79, def: 9, interval: 2.6, traits: { enrage: { below: 0.5, atkMult: 1.4, speedMult: 2 }, charge: { name: 'Crumbling Fang', every: 3, windup: 2.4, mult: 3.6 } }, hidden: 'Slow — until half his health is gone. Then he is very awake.' }),
    duelDagruel: D('duelDagruel', { name: 'Dagruel', icon: '⛰', element: 'physical', desc: 'The earth giant. His Magic Nullification cancels spells; his true form, the Ashura, has six arms.',
      hp: 518, atk: 3.16, def: 12, interval: 1.8, traits: { magicImmunity: { maxTier: 8 }, enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.4 } }, hidden: 'Magic Nullification: tiered magic up to tier 8 does nothing. Bring your fists.' }),
    duelLuminous: D('duelLuminous', { name: 'Luminous Valentine', icon: '🦇', element: 'holy', desc: 'Queen of the Night — and the god of the Holy Church. Her Embracing Drain hurts the soul.',
      hp: 504, atk: 4.02, def: 9, interval: 1.5, affinity: { holy: 0.5 }, traits: { drain: { pct: 0.25 }, regen: 0.004, charge: { name: 'Embracing Drain', every: 4, windup: 2.2, mult: 3.4 } }, hidden: 'She heals from every hit she lands. Holy barely touches her.' }),
    duelLeon: D('duelLeon', { name: 'Leon Cromwell', icon: '⚜', element: 'holy', desc: 'The Platinum Devil, a former hero. He fights only when he is sure to win.',
      hp: 552, atk: 4.35, def: 11, interval: 1.4, traits: { barrier: { minMult: 2.4 }, counter: { chance: 0.2, mult: 2 }, charge: { name: 'Light of Metatron', every: 3, windup: 2, mult: 3.8 } }, hidden: 'Barrier and counters: hit hard, not often.' }),
    duelGuy: D('duelGuy', { name: 'Guy Crimson', icon: '😈', element: 'fire', desc: 'The oldest Demon Lord. Prideful King Lucifer copies any skill he watches — so do not show him too many.',
      hp: 551, atk: 3.92, def: 12, interval: 1.4, traits: { counter: { chance: 0.25, mult: 2.2 }, fearAura: { every: 8, dur: 1.2 }, charge: { name: 'Napalm Burst', every: 3, windup: 2.2, mult: 4 } }, hidden: 'He counters a quarter of your basic attacks; Napalm Burst keeps burning. Interrupt it.' }),
    duelMilim: D('duelMilim', { name: 'Milim Nava', icon: '🌸', element: 'arcane', desc: 'Your best friend. She is holding back. A little.',
      hp: 597, atk: 4.39, def: 10, interval: 1.2, traits: { enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Drago Nova', every: 4, windup: 2.6, mult: 5.5 } }, hidden: 'Drago Nova (×5.5): interrupt it or dodge it. Below 30% she stops holding back.' })
  });
  const A = (id, o) => ({ id, rarity: 'unique', element: null, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 8e5, growth: 1.7, maxLevel: 10 }, counters: [], synergies: [], restrictions: ['Duel-exclusive: Walpurgis'], evolutionBranches: [], ...o });
  Object.assign(MD.data.abilities, {
    dragoNova: A('dragoNova', { name: 'Drago Nova', category: 'magical', element: 'arcane', source: { type: 'raid', raid: 'duelMilim' },
      description: 'Milim\'s signature blast — Great Sage could only copy a sliver of it, and it still levels a mountain. Enormous damage, a long cooldown.',
      active: { kind: 'damage', cost: 120, cooldown: 75, mult: 22, element: 'arcane', pierce: 0.8, statuses: [], tags: ['burst'] }, passive: null, slottable: true }),
    napalmBurst: A('napalmBurst', { name: 'Napalm Burst', category: 'magical', element: 'fire', source: { type: 'raid', raid: 'duelGuy' },
      description: 'Guy\'s fire magic: it keeps burning after the cast ends.', active: { kind: 'damage', cost: 70, cooldown: 24, mult: 6, element: 'fire', statuses: [{ id: 'burn', dur: 8 }], tags: [] }, passive: null, slottable: true }),
    illusionMaze: A('illusionMaze', { name: 'Illusion Maze', category: 'magical', element: 'arcane', source: { type: 'raid', raid: 'duelRamiris' },
      description: 'Ramiris\' illusion magic: the enemy loses its way and its target.', active: { kind: 'status', cost: 40, cooldown: 20, statuses: [{ id: 'blind', dur: 6 }], tags: [] }, passive: { playerEvasion: 0.05 }, slottable: true }),
    ashuraForm: A('ashuraForm', { name: 'Ashura Form', category: 'body', source: { type: 'raid', raid: 'duelDagruel' },
      description: 'Dagruel showed you his true form — three heads, six arms. Your body remembers.', active: null, passive: { hpPct: 0.12, defPct: 0.08, atkPct: 0.06 } }),
    embracingDrain: A('embracingDrain', { name: 'Embracing Drain', category: 'magical', element: 'holy', source: { type: 'raid', raid: 'duelLuminous' },
      description: 'Luminous\' embrace drains magicules — and sends the pain to the soul.', active: { kind: 'damage', cost: 55, cooldown: 18, mult: 5, element: 'arcane', heal: 0.08, statuses: [], tags: [] }, passive: null, slottable: true }),
    metatronLight: A('metatronLight', { name: 'Light of Metatron', category: 'magical', element: 'holy', source: { type: 'raid', raid: 'duelLeon' },
      description: 'A fragment of Leon\'s Purity King Metatron: a blade of pure light.', active: { kind: 'damage', cost: 65, cooldown: 20, mult: 7, element: 'holy', pierce: 0.5, statuses: [], tags: [] }, passive: null, slottable: true }),
    slothfulRest: A('slothfulRest', { name: 'Slothful Rest', category: 'body', source: { type: 'raid', raid: 'duelDeeno' },
      description: 'Deeno taught you the most important technique of all: resting. You recover faster — even while away.', active: null, passive: { regenPct: 0.003, offlineEffAdd: 0.05 } })
  });
  MD.data.duels = {
    ramiris: { mult: 180, phases: [{ name: 'Beretta, the Arch Doll', enemy: 'duelBeretta', briefing: 'Heavy armour and a barrier — only strong hits get through.' }, { name: 'Ramiris', enemy: 'duelRamiris', briefing: 'Illusions: she dodges a third of your attacks.' }], skill: 'illusionMaze',
      desc: 'Ramiris insists she can win. Inside her labyrinth, with Beretta in front of her, she might.' },
    deeno: { mult: 220, phases: [{ name: 'Deeno', enemy: 'duelDeeno', briefing: 'Slow at first. Below half health he wakes up — twice as fast.' }], skill: 'slothfulRest',
      desc: 'Deeno agreed to a duel so he could stop being asked. He might fall asleep halfway.' },
    dagruel: { mult: 260, phases: [{ name: 'Dagruel', enemy: 'duelDagruel', briefing: 'Magic Nullification: tiered magic up to tier 8 does nothing. Enrages below 40%.' }], skill: 'ashuraForm',
      desc: 'The giant who guards the heavens\' gate loves a good fight. He does not believe in magic.' },
    luminous: { mult: 300, phases: [{ name: 'Luminous Valentine', enemy: 'duelLuminous', briefing: 'She heals from every hit she lands and shrugs off holy. Interrupt Embracing Drain.' }], skill: 'embracingDrain',
      desc: 'A Demon Lord who rules both the night and the Church. She duels with elegance — and teeth.' },
    leon: { mult: 340, phases: [{ name: 'Leon Cromwell', enemy: 'duelLeon', briefing: 'A barrier against weak hits and counters. Interrupt the Light of Metatron.' }], skill: 'metatronLight',
      desc: 'Leon only fights when he is sure to win. He accepted your challenge. Think about that.' },
    guy: { mult: 400, phases: [{ name: 'Guy Crimson', enemy: 'duelGuy', briefing: 'He counters basic attacks and burns with Napalm Burst. Fear aura.' }], skill: 'napalmBurst',
      desc: 'The oldest Demon Lord watches every skill you use — and keeps the ones he likes.' },
    milim: { mult: 440, phases: [{ name: 'Milim Nava', enemy: 'duelMilim', briefing: 'Drago Nova (×5.5): interrupt or dodge. Below 30% she stops holding back.' }], skill: 'dragoNova',
      desc: 'Milim wants to play. Nobody else at the table will spar with her any more.' }
  };
  Object.assign(MD.data.equipment, {
    octagramSignet: { id: 'octagramSignet', name: 'Octagram Signet', slot: 'accessory', rarity: 'legend', realm: 'jura', source: 'craft',
      desc: 'Eight points for eight Demon Lords. Wearing it says: "I sit at that table."', mods: { dmgPct: 0.1, critMult: 0.25, enemyAtkReduce: 0.04 } },
    demonLordMantle: { id: 'demonLordMantle', name: 'Demon Lord\'s Mantle', slot: 'armor', rarity: 'god', realm: 'jura', source: 'craft',
      desc: 'Woven from the Haki of every lord you have bested. Lesser beings flinch before you enter the room.', mods: { hpPct: 0.25, defPct: 0.15, atkPct: 0.12, mindProtection: 1 } }
  });
  Object.assign(MD.data.recipes, {
    octagramSignet: { out: { equip: 'octagramSignet' }, cost: { octagramSigil: 8, walpurgisInvitation: 1, essence: 5e8 }, discover: [{ type: 'raid', raid: 'duelRamiris' }] },
    demonLordMantle: { out: { equip: 'demonLordMantle' }, cost: { octagramSigil: 30, soulShard: 20, essence: 5e10 }, discover: [{ type: 'raid', raid: 'duelMilim' }] }
  });
  for (const lord in MD.data.duels) {
    const d = MD.data.duels[lord], L = MD.data.demonLords[lord], id = 'duel' + lord[0].toUpperCase() + lord.slice(1), base = d.mult;
    d.raid = id;
    MD.data.raids[id] = { id, duel: lord, realm: 'jura', name: 'Duel: ' + L.name, icon: L.icon, desc: d.desc,
      unlock: [{ type: 'species', value: 3 }, { type: 'favour', lord, value: MD.data.duelConfig.favour }], key: 'walpurgisInvitation',
      get mult() { const w = MD.state && MD.state.walpurgis && MD.state.walpurgis.duels ? MD.state.walpurgis.duels[lord] || 0 : 0; return Math.round(base * Math.pow(MD.data.duelConfig.rankGrowth, Math.min(w, MD.data.duelConfig.maxRank))); },
      phases: d.phases.map(p => Object.assign({ waves: 1 }, p)),
      exclusive: { abilities: [d.skill], equipment: [] }, repeat: { items: { octagramSigil: MD.data.duelConfig.sigils }, fragments: 15 } };
  }
})(window.MD);

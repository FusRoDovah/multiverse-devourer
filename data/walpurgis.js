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
})(window.MD);

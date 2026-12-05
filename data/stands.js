/* data/stands.js — more Stands: the Stand Arrow's Awakening Trials and Avdol's tarot readings (pure data).
   Arrow Stands (later Parts) come only from the Arrow. Tarot Stands (Part 3) are copied from their users, who only appear
   in JoJo zones once their tarot card has been drawn often enough ("fated encounters"). */
(function (MD) {
  'use strict';
  const STAND = (o) => Object.assign({ rarity: 'stand', category: 'stand', stand: true, slottable: false, synergies: [], evolutionBranches: [],
    restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'] }, o);
  const NEVER = { mana: 0, conditions: [{ type: 'never', text: 'A Stand user. Great Sage studies their Stand instead.' }], grants: [], items: {} };

  /* ---------- New Stands ---------- */
  Object.assign(MD.data.abilities, {
    // Tarot (Part 3) — copied from their users at 100% analysis
    magiciansRed: STAND({ id: 'magiciansRed', name: "Magician's Red", element: 'fire', description: 'A bird-headed Stand of living flame. Crossfire Hurricane: an ankh of fire that keeps burning.',
      source: { type: 'copy', enemy: 'avdolTrial', via: 'tarot' },
      active: { kind: 'damage', cost: 16, cooldown: 9, mult: 2.4, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: [] }, passive: { resist: { fire: 0.3 }, atkPct: 0.06 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Enemies weak to fire'] }),
    hierophantGreen: STAND({ id: 'hierophantGreen', name: 'Hierophant Green', element: 'physical', description: 'A long-range Stand that unravels into tentacles. Emerald Splash: a barrage of energy shards.',
      source: { type: 'copy', enemy: 'kakyoinBud', via: 'tarot' },
      active: { kind: 'damage', cost: 14, cooldown: 8, mult: 0.45, hits: 6, element: 'physical', statuses: [], tags: [] }, passive: { accuracy: 0.1, analysisPct: 0.15 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Evasive enemies'] }),
    silverChariot: STAND({ id: 'silverChariot', name: 'Silver Chariot', element: 'physical', description: 'A knight with a rapier, fast enough to leave afterimages — faster still with its armour off.',
      source: { type: 'copy', enemy: 'polnareffBud', via: 'tarot' },
      active: { kind: 'damage', cost: 14, cooldown: 7, mult: 0.5, hits: 5, pierce: 0.2, element: 'physical', statuses: [], tags: [] }, passive: { speedPct: 0.12, playerEvasion: 0.04 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Armoured enemies'] }),
    justice: STAND({ id: 'justice', name: 'Justice', element: 'arcane', description: 'A Stand of fog. Every wound it finds becomes a string, and the wounded become puppets.',
      source: { type: 'copy', enemy: 'enya', via: 'tarot' },
      active: { kind: 'status', cost: 16, cooldown: 14, mult: 0.6, element: 'arcane', statuses: [{ id: 'weaken', dur: 7 }, { id: 'slow', dur: 7 }], tags: [] }, passive: { enemyAtkReduce: 0.05 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Hard-hitting enemies'] }),
    lovers: STAND({ id: 'lovers', name: 'Lovers', element: 'poison', description: 'A Stand smaller than a cell. It crawls inside and makes the pain grow from within.',
      source: { type: 'copy', enemy: 'steelyDan', via: 'tarot' },
      active: { kind: 'status', cost: 12, cooldown: 10, mult: 0.4, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 0.6 }], tags: [] }, passive: { lifesteal: 0.03 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Enemies without poison immunity'] }),
    sun: STAND({ id: 'sun', name: 'Sun', element: 'fire', description: 'A miniature sun hanging in the sky. The heat never stops; the beams come from nowhere.',
      source: { type: 'copy', enemy: 'arabiaFats', via: 'tarot' },
      active: { kind: 'damage', cost: 15, cooldown: 9, mult: 2.0, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.4 }], tags: [] }, passive: { hpPct: 0.08, resist: { fire: 0.2 } },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Enemies weak to fire'] }),
    wheelOfFortune: STAND({ id: 'wheelOfFortune', name: 'Wheel of Fortune', element: 'physical', description: 'A Stand that is a car — and can grow into a monster truck when it needs to run you over.',
      source: { type: 'copy', enemy: 'zz', via: 'tarot' },
      active: { kind: 'damage', cost: 16, cooldown: 10, mult: 2.6, element: 'physical', statuses: [{ id: 'armorBreak', dur: 6 }], tags: [] }, passive: { defPct: 0.15 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Armoured enemies'] }),
    strength: STAND({ id: 'strength', name: 'Strength', element: 'physical', description: 'A Stand that is a whole ship — and the orangutan who owns it is very strong.',
      source: { type: 'copy', enemy: 'forever', via: 'tarot' },
      active: { kind: 'damage', cost: 16, cooldown: 11, mult: 2.2, element: 'physical', statuses: [{ id: 'stun', dur: 1.0 }], tags: ['interrupt'] }, passive: { hpPct: 0.12, defPct: 0.08 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 220000, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks (stun interrupts)'] }),
    // Arrow (later Parts) — only from the Stand Arrow
    echoes: STAND({ id: 'echoes', name: 'Echoes ACT1', element: 'arcane', description: 'A young Stand that sticks sound effects onto its target. It grows with its user (evolves into ACT3).',
      source: { type: 'arrow' },
      active: { kind: 'status', cost: 10, cooldown: 9, mult: 0.7, element: 'arcane', statuses: [{ id: 'slow', dur: 5 }], tags: [] }, passive: { analysisPct: 0.1, speedPct: 0.04 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Fast enemies'] }),
    stickyFingers: STAND({ id: 'stickyFingers', name: 'Sticky Fingers', element: 'physical', description: 'Puts zippers on anything — through armour, or open a door in the floor to slip away.',
      source: { type: 'arrow' },
      active: { kind: 'damage', cost: 14, cooldown: 9, mult: 2.4, pierce: 0.5, element: 'physical', statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }], tags: [] }, passive: { playerEvasion: 0.06 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Armoured enemies', 'Charged attacks (zip away)'] }),
    heavensDoor: STAND({ id: 'heavensDoor', name: "Heaven's Door", element: 'arcane', description: 'Turns people into books. Read them — or write "you cannot attack" in the margin.',
      source: { type: 'arrow' },
      active: { kind: 'status', cost: 18, cooldown: 14, mult: 0, element: 'arcane', statuses: [{ id: 'stun', dur: 2.5 }], tags: ['interrupt'] }, passive: { analysisPct: 0.3 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'] }),
    crazyDiamond: STAND({ id: 'crazyDiamond', name: 'Crazy Diamond', element: 'physical', description: 'A barrage of DORA — and what it breaks, it can restore. Including you.',
      source: { type: 'arrow' },
      active: { kind: 'damage', cost: 18, cooldown: 11, mult: 0.6, hits: 5, element: 'physical', heal: 0.12, statuses: [], tags: [] }, passive: { regenPct: 0.004, atkPct: 0.06 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'] }),
    killerQueen: STAND({ id: 'killerQueen', name: 'Killer Queen', element: 'fire', description: 'Anything it touches can become a bomb. It only wants to live a quiet life.',
      source: { type: 'arrow' },
      active: { kind: 'damage', cost: 20, cooldown: 12, mult: 4.2, element: 'fire', statuses: [], tags: [] }, passive: { crit: 0.06, critMult: 0.2 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Single big targets'] }),
    goldExperience: STAND({ id: 'goldExperience', name: 'Gold Experience', element: 'physical', description: 'Gives life — to objects, and to wounds that close themselves. The Arrow could take it further.',
      source: { type: 'arrow' },
      active: { kind: 'damage', cost: 16, cooldown: 9, mult: 1.8, element: 'physical', heal: 0.1, statuses: [], tags: [] }, passive: { regenPct: 0.003, lifesteal: 0.04 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 300000, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'] })
  });

  /* ---------- Stand evolutions (same id, view override) ---------- */
  Object.assign(MD.data.skillEvolutions, {
    starPlatinum: { name: 'Star Platinum: The World', rarity: 'stand', ep: 0, secretOnly: 'cairoUnderground',
      description: 'Floor 100 of the Cairo Underground: Star Platinum is as fast as The World — and now it can stop time too. ORA ORA ORA in a world where only you move.',
      active: { kind: 'damage', cost: 36, cooldown: 14, mult: 1.0, hits: 7, element: 'physical', statuses: [{ id: 'timeStop', dur: 2.5 }], tags: ['interrupt'] },
      passive: { accuracy: 0.2, speedPct: 0.15, atkPct: 0.2, timeStopDmg: 0.25 }, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 2e8, growth: 1.6, maxLevel: 10 } },
    echoes: { name: 'Echoes ACT3', rarity: 'stand', ep: 3,
      description: 'ACT3 speaks, swears and drops 3 FREEZE: whatever it hits becomes unbearably heavy.',
      active: { kind: 'damage', cost: 16, cooldown: 10, mult: 1.6, element: 'physical', statuses: [{ id: 'slow', dur: 6 }, { id: 'weaken', dur: 6 }], tags: ['interrupt'] },
      passive: { analysisPct: 0.15, speedPct: 0.06, enemyAtkReduce: 0.05 }, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 450000, growth: 1.6, maxLevel: 10 } },
    goldExperience: { name: 'Gold Experience Requiem', rarity: 'stand', ep: 0, arrowOnly: true,
      description: 'Pierced by the Arrow, Gold Experience transcends. Every action against you returns to zero — and nothing reaches the truth of its end.',
      active: { kind: 'damage', cost: 30, cooldown: 14, mult: 1.4, hits: 4, element: 'arcane', heal: 0.15, statuses: [{ id: 'stun', dur: 1.2 }], tags: ['interrupt', 'erase'] },
      passive: { atkPct: 0.2, regenPct: 0.005, lifesteal: 0.05, enemyAtkReduce: 0.08 }, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 900000, growth: 1.6, maxLevel: 10 } }
  });

  /* ---------- Tarot Stand users (fated encounters in JoJo zones) ---------- */
  const user = (o) => Object.assign({ kind: 'sapient', element: 'physical', interval: 1.5, xp: 240, essence: 320, affinity: {}, analysisRate: 8, absorb: NEVER, fated: true,
    drops: [{ item: 'tarotCard', chance: 0.5 }, { item: 'arrowFragment', chance: 0.08 }] }, o);
  Object.assign(MD.data.enemies, {
    avdolTrial: user({ id: 'avdolTrial', name: 'Muhammad Avdol', icon: '🔥', desc: 'Stand user (Magician\'s Red). He is testing you — the way he dragged Jotaro out of his cell.', hp: 125, atk: 10, def: 5,
      traits: { standUser: true, charge: { name: 'Crossfire Hurricane', every: 3, windup: 2.2, mult: 3.0 } }, copy: { ability: 'magiciansRed', analysis: 100 }, hidden: 'Interrupt the Crossfire Hurricane, or resist fire.' }),
    kakyoinBud: user({ id: 'kakyoinBud', name: 'Noriaki Kakyoin (flesh bud)', icon: '🍒', desc: 'Stand user (Hierophant Green), controlled by one of DIO\'s flesh buds.', hp: 105, atk: 9, def: 4, interval: 1.3,
      traits: { standUser: true, charge: { name: 'Emerald Splash', every: 3, windup: 1.8, mult: 2.6 } }, copy: { ability: 'hierophantGreen', analysis: 100 }, hidden: 'Fragile up close.' }),
    polnareffBud: user({ id: 'polnareffBud', name: 'J. P. Polnareff (flesh bud)', icon: '⚔', desc: 'Stand user (Silver Chariot), a swordsman with a flesh bud in his head.', hp: 120, atk: 10, def: 6, interval: 1.2,
      traits: { standUser: true, evasion: 0.15, charge: { name: 'Armour Off', every: 4, windup: 2.0, mult: 2.8 } }, copy: { ability: 'silverChariot', analysis: 100 }, hidden: 'Evasive; accuracy helps.' }),
    enya: user({ id: 'enya', name: 'Enya the Hag', icon: '🌫', desc: 'Stand user (Justice). DIO\'s devoted servant, and the hag who found him his Stand users.', hp: 115, atk: 9, def: 5, element: 'arcane',
      traits: { standUser: true, charge: { name: 'Justice: Puppet Strings', every: 3, windup: 2.4, mult: 2.4 } }, copy: { ability: 'justice', analysis: 100 }, hidden: 'Interrupt the strings.' }),
    steelyDan: user({ id: 'steelyDan', name: 'Steely Dan', icon: '💋', desc: 'Stand user (Lovers). Smug, because whatever you do to him happens to you.', hp: 95, atk: 9, def: 4, element: 'poison',
      traits: { standUser: true, charge: { name: 'Lovers: Pain Bomb', every: 3, windup: 2.0, mult: 2.6 } }, copy: { ability: 'lovers', analysis: 100 }, hidden: 'Fragile — end it quickly.' }),
    arabiaFats: user({ id: 'arabiaFats', name: 'Arabia Fats', icon: '☀', desc: 'Stand user (Sun). Hides behind a mirror on a rock, roasting the desert.', hp: 130, atk: 10, def: 5, element: 'fire',
      traits: { standUser: true, charge: { name: 'Sun: Heat Beam', every: 4, windup: 2.2, mult: 3.0 } }, copy: { ability: 'sun', analysis: 100 }, hidden: 'Resist fire.' }),
    zz: user({ id: 'zz', name: 'ZZ', icon: '🚗', desc: 'Stand user (Wheel of Fortune). You never see him — only the car.', hp: 140, atk: 10, def: 8,
      traits: { standUser: true, charge: { name: 'Wheel of Fortune: Ram', every: 4, windup: 2.4, mult: 3.2 } }, copy: { ability: 'wheelOfFortune', analysis: 100 }, hidden: 'Armoured; pierce or break its armour.' }),
    forever: user({ id: 'forever', name: 'Forever', icon: '🦧', desc: 'Stand user (Strength). An orangutan with a ship for a Stand.', hp: 150, atk: 11, def: 6, interval: 1.7,
      traits: { standUser: true, charge: { name: 'Strength: Crushing Grip', every: 3, windup: 2.4, mult: 3.0 } }, copy: { ability: 'strength', analysis: 100 }, hidden: 'Interrupt the grip.' })
  });

  /* ---------- The Stand Arrow: Awakening Trials ---------- */
  MD.data.arrowConfig = {
    unlock: [{ type: 'realm', realm: 'jojo' }],
    resolve: [
      { id: 'calm', name: 'Calm', icon: '🍃', fragments: 3, essence: 2e7, success: 0.7, rejectMin: 10,
        weights: { echoes: 34, stickyFingers: 34, heavensDoor: 12, crazyDiamond: 10, killerQueen: 10, goldExperience: 0 } },
      { id: 'determined', name: 'Determined', icon: '🔥', fragments: 5, essence: 5e7, success: 0.55, rejectMin: 20,
        weights: { echoes: 20, stickyFingers: 20, heavensDoor: 18, crazyDiamond: 17, killerQueen: 17, goldExperience: 8 } },
      { id: 'golden', name: 'Golden Spirit', icon: '✨', fragments: 8, essence: 1.2e8, success: 0.4, rejectMin: 30,
        weights: { echoes: 8, stickyFingers: 8, heavensDoor: 20, crazyDiamond: 20, killerQueen: 22, goldExperience: 22 } }
    ],
    pity: 3,             // after this many rejections in a row, the next piercing always awakens something
    arrowBonus: 0.1,     // + success with the Stand Arrow equipped
    rejectDmg: -0.2,     // "Rejected": damage dealt while it lasts
    ownedWeight: 0.25,   // a Stand you already own is less likely to come up again…
    dupMastery: 150      // …and if it does, the Arrow strengthens it instead
  };

  /* ---------- Avdol's Tarot Readings ---------- */
  // Major Arcana. stand: a Stand copied from a fated user (tarot batch); owned: an existing Stand (mastery when owned);
  // omen: a small effect.
  MD.data.majorArcana = [
    { id: 'fool', n: '0', name: 'The Fool', omen: 'refund', text: 'Iggy sniffs at the deck and steals coffee gum. 2 Tarot Cards come back.' },
    { id: 'magician', n: 'I', name: 'The Magician', stand: 'magiciansRed', user: 'avdolTrial' },
    { id: 'priestess', n: 'II', owned: 'highPriestess', name: 'The High Priestess', omen: 'research', text: 'A hidden truth: Research Data.' },
    { id: 'empress', n: 'III', owned: 'empress', name: 'The Empress', omen: 'essence', text: 'Abundance: Essence.' },
    { id: 'emperor', n: 'IV', name: 'The Emperor', owned: 'emperor' },
    { id: 'hierophant', n: 'V', name: 'The Hierophant', stand: 'hierophantGreen', user: 'kakyoinBud' },
    { id: 'lovers', n: 'VI', name: 'The Lovers', stand: 'lovers', user: 'steelyDan' },
    { id: 'chariot', n: 'VII', name: 'The Chariot', stand: 'silverChariot', user: 'polnareffBud' },
    { id: 'strength', n: 'VIII', name: 'Strength', stand: 'strength', user: 'forever' },
    { id: 'hermit', n: 'IX', name: 'The Hermit', omen: 'research', text: 'Hermit Purple traces a map: Research Data.' },
    { id: 'wheel', n: 'X', name: 'Wheel of Fortune', stand: 'wheelOfFortune', user: 'zz' },
    { id: 'justice', n: 'XI', name: 'Justice', stand: 'justice', user: 'enya' },
    { id: 'hanged', n: 'XII', name: 'The Hanged Man', owned: 'hangedMan' },
    { id: 'death', n: 'XIII', name: 'Death', owned: 'death13' },
    { id: 'temperance', n: 'XIV', name: 'Temperance', owned: 'yellowTemperance' },
    { id: 'devil', n: 'XV', owned: 'ebonyDevil', name: 'The Devil', omen: 'none', text: 'A bad omen… nothing happens. This time.' },
    { id: 'tower', n: 'XVI', name: 'The Tower', owned: 'towerOfGray' },
    { id: 'star', n: 'XVII', name: 'The Star', owned: 'starPlatinum' },
    { id: 'moon', n: 'XVIII', owned: 'darkBlueMoon', name: 'The Moon', omen: 'fragment', text: 'Moonlight on the sea: an Arrow Fragment washes up.' },
    { id: 'sun', n: 'XIX', name: 'The Sun', stand: 'sun', user: 'arabiaFats' },
    { id: 'judgement', n: 'XX', owned: 'judgement', name: 'Judgement', omen: 'redraw', text: 'Judgement: draw one more card.' },
    { id: 'world', n: 'XXI', name: 'The World', owned: 'theWorld' }
  ];
  MD.data.tarotConfig = {
    unlock: [{ type: 'realm', realm: 'jojo' }],
    cost: { tarotCard: 2, essence: 1e7 },
    need: 3,                // card points for a fated encounter; the "future" card counts double
    ownedMastery: 60,       // a drawn card of a Stand you own trains it
    recurChance: 0.3,       // after the first meeting, a fated user keeps appearing until you copy their Stand
    essenceOmen: 4e6, researchOmen: 3000
  };
})(window.MD);

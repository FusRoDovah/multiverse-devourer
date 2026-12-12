/* data/herox.js — the secret realm To Be Hero X (pure data).
   Heroes draw their power from public Trust; Fear Particles corrode people. Hero powers live in their own Hero slot
   (`hero: true`): the active is cast from the slot and scales with your Trust Value; their passives always apply. */
(function (MD) {
  'use strict';
  const HERO = (o) => Object.assign({ rarity: 'hero', category: 'hero', hero: true, slottable: false, synergies: [], evolutionBranches: [],
    restrictions: ['Hero Power: equip it in the Hero slot (one at a time); its passive always applies, but only the hero in the slot trains mastery from kills'], scaling: { perLevel: 0.1, perMastery: 0.04 },
    upgrade: { base: 2e6, growth: 1.6, maxLevel: 10 } }, o);
  const SPAR = { mana: 0, conditions: [{ type: 'never', text: 'A hero. Great Sage studies their power instead.' }], grants: [], items: {} };

  MD.data.skillClasses.hero = { name: 'Hero Power', order: 4.7 };
  MD.data.statuses.erosion = { name: 'Fear Erosion', icon: '🌑', desc: 'Fear Particles eat at you: −5% damage dealt per stack (max 8). Fear resistance protects you.' };

  /* X's unique debuff. Fingertip Dimension adds Flattened stacks: base + 1 per `perTrust` Trust (the number one hero's power
     is the public's belief in him). Per stack the target loses armour, deals less and takes more damage. At `need` stacks
     (10 at 0 Trust, 1 at full Trust) it becomes two-dimensional: a drawing cannot act for `paper` seconds (not CC, so
     unstoppable enemies too; others lose their wind-up), and anything that is not a boss below `eraseBelow` HP is
     erased; a boss takes `bossBurst` of its max HP instead. Each [a, b] pair goes from 0 Trust to full Trust. Noko Shikanoko
     cannot be Flattened. Then the stacks fall back to `after`. */
  MD.data.flattenConfig = { base: 1, perTrust: 250, max: 10, dur: 15, armor: 0.05, dmgTaken: 0.03, dmgDealt: 0.03,
    eraseBelow: [0.3, 1], bossBurst: [0.06, 0.15], need: [10, 1], paper: [2, 3], after: 5 }; // [at 0 Trust, at full Trust]
  MD.data.trustConfig = {
    max: 1000,
    perKill: 1, perFearKill: 2, perBoss: 30, perRaid: 60, perDefeat: -40,
    realmDmg: [-0.3, 0.5],      // damage dealt in this realm from 0 to full Trust
    realmHp: [-0.15, 0.25],     // max HP in this realm from 0 to full Trust
    heroPower: [0.6, 1.5],      // the Hero slot's active, anywhere
    erosionMax: 8, erosionPer: 0.05
  };

  /* ---------- Items ---------- */
  Object.assign(MD.data.items, {
    fearParticle: { id: 'fearParticle', name: 'Fear Particle', icon: '🌑', desc: 'Condensed fear. It whispers. Glimmer Lab would pay a fortune to study it.' },
    trustToken: { id: 'trustToken', name: 'Trust Token', icon: '🤝', desc: 'A fan\'s token of gratitude. Heroes trade them like currency.' },
    alienAlloy: { id: 'alienAlloy', name: 'Alien Alloy', icon: '🛸', desc: 'Hull plating from the wreck in the ruins. Fear does not seem to touch it.' },
    ruinsCoordinates: { id: 'ruinsCoordinates', name: 'Ruins Coordinates', icon: '🗺', desc: 'Raid key: Glimmer Lab\'s expedition to the alien wreck. Consumed on entry.' },
    tournamentPass: { id: 'tournamentPass', name: 'Tournament Pass', icon: '🎫', desc: 'Raid key: a seat in the Hero Ranking Tournament. Consumed on entry.' }
  });

  /* ---------- Hero powers ---------- */
  Object.assign(MD.data.abilities, {
    lifeLick: HERO({ id: 'lifeLick', name: 'Life Lick', element: null, description: 'Ahu becomes what the people who trust him expect: a healer, a protector. A lick, and the wound closes.',
      source: { type: 'copy', enemy: 'ahuSpar' }, active: { kind: 'defend', cost: 18, cooldown: 14, mult: 0, heal: 0.25, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }], tags: [] },
      passive: { fearResist: 0.15, regenPct: 0.003 }, counters: ['Long fights'] }),
    lightningPunch: HERO({ id: 'lightningPunch', name: 'Lightning Punch', element: 'lightning', description: 'E-Soul\'s finisher: a punch at the speed of lightning.',
      source: { type: 'copy', enemy: 'eSoulSpar' }, active: { kind: 'damage', cost: 20, cooldown: 10, mult: 3.2, element: 'lightning', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt'] },
      passive: { speedPct: 0.08 }, counters: ['Charged attacks'] }),
    homeRun: HERO({ id: 'homeRun', name: 'Home Run', element: 'physical', description: 'Loli\'s battlesuit loads a baseball bat. One swing.',
      source: { type: 'copy', enemy: 'loliSpar' }, active: { kind: 'damage', cost: 22, cooldown: 12, mult: 4.0, element: 'physical', statuses: [], tags: [] },
      passive: { defPct: 0.1 }, counters: ['Single big targets'] }),
    bigJohnny: HERO({ id: 'bigJohnny', name: 'Big Johnny', element: 'physical', description: 'Little Johnny\'s other half: a berserk giant with armoured skin who smashes everything near him.',
      source: { type: 'copy', enemy: 'johnnySpar' }, active: { kind: 'damage', cost: 22, cooldown: 12, mult: 0.9, hits: 5, element: 'physical', statuses: [], tags: [] },
      passive: { hpPct: 0.1 }, counters: ['Swarms of weak hits'] }),
    wildFlail: HERO({ id: 'wildFlail', name: 'Commoner\'s Flail', element: 'physical', description: 'Lin Ling never learned to fight. He just flails — fast, and with a lot of heart.',
      source: { type: 'copy', enemy: 'linLingSpar' }, active: { kind: 'damage', cost: 16, cooldown: 9, mult: 0.32, hits: 10, element: 'physical', statuses: [], tags: [] },
      passive: { luck: 3, crit: 0.03 }, counters: ['Evasive enemies (many hits)'] }),
    perfectFlight: HERO({ id: 'perfectFlight', name: 'Perfect Flight', element: 'physical', description: 'Nice was believed to be perfect — so he was. Perfect combat, perfect flight.',
      source: { type: 'raid', raid: 'ruinsIncident' }, active: { kind: 'damage', cost: 24, cooldown: 11, mult: 2.0, hits: 3, element: 'physical', statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }], tags: [] },
      passive: { atkPct: 0.1, speedPct: 0.06, playerEvasion: 0.04 }, upgrade: { base: 4e6, growth: 1.6, maxLevel: 10 }, counters: ['Everything'] }),
    shadowlessBlade: HERO({ id: 'shadowlessBlade', name: 'Shadowless Blade', element: 'physical', description: 'Ghostblade\'s cuts arrive before their shadow does.',
      source: { type: 'copy', enemy: 'ghostbladeT' }, active: { kind: 'damage', cost: 20, cooldown: 9, mult: 0.8, hits: 6, pierce: 0.3, element: 'physical', statuses: [], tags: [] },
      passive: { crit: 0.06, critMult: 0.25 }, counters: ['Armoured enemies'] }),
    unload: HERO({ id: 'unload', name: 'Unload', element: 'physical', description: 'Dragon Boy takes the hits, stores them (Overload) — and lets everything out in one blow.',
      source: { type: 'copy', enemy: 'dragonBoyT' }, active: { kind: 'damage', cost: 40, cooldown: 24, mult: 9.0, element: 'physical', statuses: [], tags: [] },
      passive: { hpPct: 0.12, defPct: 0.08 }, counters: ['Bosses'] }),
    lawOfAllThings: HERO({ id: 'lawOfAllThings', name: 'Law of All Things', element: 'arcane', description: 'Queen\'s barrier: inside it, she writes the rules. Time itself stops when she says so.',
      source: { type: 'copy', enemy: 'queenT' }, active: { kind: 'status', cost: 30, cooldown: 20, mult: 0, element: 'arcane', statuses: [{ id: 'timeStop', dur: 2 }, { id: 'weaken', dur: 6 }], tags: ['interrupt'] },
      passive: { enemyAtkReduce: 0.08, statusTakenPct: 0.15 }, counters: ['Charged attacks', 'Hard-hitting enemies'] }),
    fingertipDimension: HERO({ id: 'fingertipDimension', name: 'Fingertip Dimension', element: 'arcane', description: 'X snaps his fingers and the dimension of the world changes. Whatever was coming at you never arrives. Each snap Flattens the target — more with every point of Trust the world puts in its number one hero. Flatten it completely and it is reduced to two dimensions.',
      source: { type: 'raid', raid: 'heroTournament' }, active: { kind: 'damage', cost: 36, cooldown: 16, mult: 3.0, hits: 3, element: 'arcane', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt', 'erase', 'flatten'] },
      passive: { atkPct: 0.15, dmgPct: 0.1 }, upgrade: { base: 8e6, growth: 1.6, maxLevel: 10 }, counters: ['Everything'] }),
    absoluteLuck: HERO({ id: 'absoluteLuck', name: 'Absolute Luck', element: null, description: 'Lucky Cyan survived a plane crash on the blessings of everyone aboard. Her luck is absolute — and can be shared.',
      source: { type: 'dungeon', dungeon: 'heroTower' }, active: { kind: 'defend', cost: 14, cooldown: 12, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 6 }, { id: 'ambush', dur: 8 }], tags: [] },
      passive: { luck: 25, crit: 0.05 }, counters: ['Charged attacks'] }),
    // An ordinary passive: Predator devours Fear itself
    fearEater: { id: 'fearEater', name: 'Fear Eater', rarity: 'extra', category: 'resistance', element: null,
      description: 'Predator devoured enough Fear Splits to digest Fear itself. It no longer erodes you — it feeds you.',
      source: { type: 'absorb', enemy: 'fearSplit' }, active: null, passive: { fearResist: 0.3, atkPct: 0.05 },
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 1e6, growth: 1.6, maxLevel: 10 }, counters: ['Fear enemies'], synergies: [], restrictions: [], evolutionBranches: [] }
  });

  /* ---------- Enemies ---------- */
  const fear = { chance: 0.35 };
  Object.assign(MD.data.enemies, {
    fearSplit: { id: 'fearSplit', name: 'Fear Split', kind: 'beast', icon: '👤', desc: 'A shadow made of Fear Particles. It wears the outline of whoever it fed on.',
      hp: 65, atk: 7.5, def: 7, interval: 1.4, element: 'arcane', xp: 420, essence: 540, affinity: { holy: 1.5 }, traits: { fear }, analysisRate: 9,
      absorb: { mana: 40, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'fearEater', req: 10 }], items: { fearParticle: [1, 2] } }, hidden: 'Weak to holy. Its hits erode you with Fear.' },
    maskedMan: { id: 'maskedMan', name: 'Man in Black', kind: 'sapient', icon: '🎭', desc: 'One of the masked enforcers. Cut one down and two more step out of the alley.',
      hp: 55, atk: 5.5, def: 8, interval: 1.5, element: 'physical', xp: 440, essence: 560, affinity: {}, traits: { fear, charge: { name: 'Split Strike', every: 4, windup: 2.0, mult: 2.6 } }, analysisRate: 9,
      absorb: { mana: 40, conditions: [], grants: [], items: { fearParticle: [1, 1] } }, drops: [{ item: 'trustToken', chance: 0.15 }], hidden: 'Interrupt the split strike.' },
    hypnoFan: { id: 'hypnoFan', name: 'Hypnotised Fan', kind: 'sapient', icon: '🎧', desc: 'Someone at DJ Shindig\'s concert. The music is still playing in their head.',
      hp: 55, atk: 6.5, def: 6, interval: 1.2, element: 'physical', xp: 380, essence: 500, affinity: {}, traits: { thief: { pct: 0.02 } }, analysisRate: 10,
      absorb: { mana: 30, conditions: [], grants: [], items: { trustToken: [0, 1] } }, hidden: 'Knock them out — gently. Rescues raise your Trust.' },
    searchlightAgent: { id: 'searchlightAgent', name: 'Spotlight Agent', kind: 'sapient', icon: '🔦', desc: 'A member of the secret society that wants to weaponise Fear.',
      hp: 60, atk: 6.5, def: 8, interval: 1.5, element: 'arcane', xp: 480, essence: 600, affinity: {}, traits: { fear, charge: { name: 'Fear Injection', every: 3, windup: 2.2, mult: 2.4, erase: true } }, analysisRate: 9,
      absorb: { mana: 45, conditions: [], grants: [], items: { fearParticle: [1, 2], alienAlloy: [0, 1] } }, hidden: 'Interrupt the injection or lose your buffs.' },
    pova: { id: 'pova', name: 'Pova (Fear-corroded)', kind: 'sapient', icon: '💢', desc: 'A DOS hero the Fear Particles got to. He still wears his smile on the posters.',
      hp: 70, atk: 6, def: 9, interval: 1.6, element: 'physical', xp: 520, essence: 680, affinity: { holy: 1.3 }, traits: { fear, enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 8,
      absorb: { mana: 60, conditions: [{ type: 'analysis', value: 75 }], grants: [], items: { trustToken: [1, 1], fearParticle: [1, 1] } }, hidden: 'Enrages below 40%.' },
    carnival: { id: 'carnival', name: 'DJ Shindig (Carnival)', kind: 'sapient', icon: '🎛', boss: true, desc: 'Boss. A former number one hero, fallen and remixed by Fear. His music makes puppets of whoever hears it.',
      hp: 155, atk: 4.5, def: 9, interval: 1.4, element: 'arcane', xp: 30000, essence: 120000, affinity: { holy: 1.3 }, traits: { fear: { chance: 0.5 }, aura: { element: 'arcane', dps: 0.05 }, charge: { name: 'Mind-Control Drop', every: 4, windup: 2.4, mult: 4.2 } }, analysisRate: 14, absorb: null,
      drops: [{ item: 'alienAlloy', chance: 1, n: 2 }], hidden: 'Interrupt the drop. Fear resistance makes this fight.' },
    // Glimmer Lab (secret zone)
    fearAlpha: { id: 'fearAlpha', name: 'Fear Split Alpha', kind: 'beast', icon: '🌘', desc: 'A Fear Split grown in a Spotlight tank. It remembers being a person.',
      hp: 85, atk: 7.5, def: 8, interval: 1.4, element: 'arcane', xp: 560, essence: 720, affinity: { holy: 1.5 }, traits: { fear: { chance: 0.5 } }, analysisRate: 8,
      absorb: { mana: 60, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { fearParticle: [2, 3] } }, hidden: 'Fear resistance.' },
    labHusk: { id: 'labHusk', name: 'Spotlight Experiment', kind: 'sapient', icon: '🧪', desc: 'A volunteer — or not — injected with Fear. The lab never switched off the machines.',
      hp: 60, atk: 6.5, def: 7, interval: 1.3, element: 'poison', xp: 540, essence: 700, affinity: {}, traits: { fear, charge: { name: 'Overflow', every: 4, windup: 2.0, mult: 3.0 } }, analysisRate: 9,
      absorb: { mana: 50, conditions: [], grants: [], items: { alienAlloy: [1, 1], fearParticle: [1, 1] } }, hidden: 'Interrupt the overflow.' },
    // Hero Tower sparring partners (dungeon) — Great Sage replicates their powers at 100% analysis
    ahuSpar: { id: 'ahuSpar', name: 'Ahu', kind: 'sapient', icon: '🐶', desc: 'Hero rank 8. Becomes whatever the people who trust him expect. Sparring, gladly.',
      hp: 45, atk: 4.5, def: 8, interval: 1.4, element: 'physical', xp: 600, essence: 800, affinity: {}, traits: { regen: 0.01 }, analysisRate: 7, absorb: SPAR, copy: { ability: 'lifeLick', analysis: 100 }, drops: [{ item: 'trustToken', chance: 0.4 }], hidden: 'He heals. Out-damage it.' },
    eSoulSpar: { id: 'eSoulSpar', name: 'E-Soul', kind: 'sapient', icon: '⚡', desc: 'Hero rank 9. Lightning and speed.', hp: 40, atk: 3.5, def: 7, interval: 0.9, element: 'lightning', xp: 600, essence: 800, affinity: {},
      traits: { charge: { name: 'Lightning Punch', every: 4, windup: 1.6, mult: 3.0 } }, analysisRate: 7, absorb: SPAR, copy: { ability: 'lightningPunch', analysis: 100 }, drops: [{ item: 'trustToken', chance: 0.4 }], hidden: 'Fast. Interrupt the punch.' },
    loliSpar: { id: 'loliSpar', name: 'Loli', kind: 'sapient', icon: '🦾', desc: 'Hero rank 6, in her new battlesuit. She loads a bat.', hp: 45, atk: 3.5, def: 11, interval: 1.6, element: 'physical', xp: 620, essence: 820, affinity: { lightning: 1.3 },
      traits: { charge: { name: 'Home Run', every: 4, windup: 2.4, mult: 3.6 } }, analysisRate: 7, absorb: SPAR, copy: { ability: 'homeRun', analysis: 100 }, drops: [{ item: 'trustToken', chance: 0.4 }], hidden: 'Armoured; weak to lightning.' },
    johnnySpar: { id: 'johnnySpar', name: 'Little Johnny', kind: 'sapient', icon: '🐾', desc: 'Hero rank 5. Talks to animals. Do not make him cry — Big Johnny hears it.', hp: 50, atk: 3.5, def: 8, interval: 1.4, element: 'physical', xp: 620, essence: 820, affinity: {},
      traits: { enrage: { below: 0.5, atkMult: 1.6, speedMult: 1.2 } }, analysisRate: 7, absorb: SPAR, copy: { ability: 'bigJohnny', analysis: 100 }, drops: [{ item: 'trustToken', chance: 0.4 }], hidden: 'Below half HP, Big Johnny takes over.' },
    linLingSpar: { id: 'linLingSpar', name: 'Lin Ling', kind: 'sapient', icon: '👊', desc: 'The man who wore Nice\'s suit. No technique, all heart.', hp: 50, atk: 4.5, def: 6, interval: 1.1, element: 'physical', xp: 560, essence: 760, affinity: {},
      traits: {}, analysisRate: 8, absorb: SPAR, copy: { ability: 'wildFlail', analysis: 100 }, drops: [{ item: 'trustToken', chance: 0.4 }], hidden: 'Just keep hitting.' },
    // Raids
    maskedHorde: { id: 'maskedHorde', name: 'Men in Black', kind: 'sapient', icon: '🕴', raid: true, desc: 'They keep multiplying.', hp: 75, atk: 7, def: 8, interval: 1.4, element: 'physical', xp: 900, essence: 1500, affinity: {}, traits: { fear }, analysisRate: 12, absorb: null },
    niceFear: { id: 'niceFear', name: 'Nice (Fear-fuelled)', kind: 'sapient', icon: '✨', raid: true, boss: true, desc: 'The perfect hero, running on Fear instead of Trust. Still perfect.',
      hp: 210, atk: 6, def: 10, interval: 1.2, element: 'physical', xp: 30000, essence: 150000, affinity: {}, traits: { fear: { chance: 0.5 }, evasion: 0.15, enrage: { below: 0.35, atkMult: 1.4, speedMult: 1.3 }, charge: { name: 'Perfect Strike', every: 4, windup: 2.0, mult: 4.0 } }, analysisRate: 14, absorb: null, hidden: 'Accuracy; interrupt the perfect strike.' },
    fearColossus: { id: 'fearColossus', name: 'Fear Colossus', kind: 'beast', icon: '🌑', raid: true, boss: true, desc: 'Every particle of Fear in the ruins, in one body.',
      hp: 460, atk: 8, def: 8, interval: 1.6, element: 'arcane', xp: 40000, essence: 200000, affinity: { holy: 1.6 }, traits: { fear: { chance: 0.6 }, aura: { element: 'arcane', dps: 0.06 }, deadline: { sec: 110, text: 'The Fear spills out of the ruins and swallows the city.' } }, analysisRate: 14, absorb: null, hidden: 'Holy damage; fear resistance.' },
    ghostbladeT: { id: 'ghostbladeT', name: 'Ghostblade', kind: 'sapient', icon: '🗡', raid: true, boss: true, desc: 'Hero rank 4. You do not see the blade; you see the wound.',
      hp: 195, atk: 6.5, def: 9, interval: 1.0, element: 'physical', xp: 30000, essence: 150000, affinity: {}, traits: { evasion: 0.25, unseen: true, charge: { name: 'Shadowless Blade', every: 4, windup: 1.6, mult: 3.4 } }, analysisRate: 12, absorb: null, copy: { ability: 'shadowlessBlade', analysis: 100 }, hidden: 'Evasive, unseen attacks — analysis and accuracy.' },
    dragonBoyT: { id: 'dragonBoyT', name: 'Dragon Boy', kind: 'sapient', icon: '🐉', raid: true, boss: true, desc: 'Hero rank 3. Every hit he takes, he stores. Then he Unloads.',
      hp: 260, atk: 5.5, def: 12, interval: 1.7, element: 'physical', xp: 35000, essence: 170000, affinity: {}, traits: { charge: { name: 'Unload', every: 5, windup: 3.2, mult: 9, instantDeath: false } }, analysisRate: 12, absorb: null, copy: { ability: 'unload', analysis: 100 }, hidden: 'Interrupt or dodge Unload — it is nearly a one-hit kill.' },
    queenT: { id: 'queenT', name: 'Queen', kind: 'sapient', icon: '👑', raid: true, boss: true, desc: 'Hero rank 2. Inside her barrier, she writes the law.',
      hp: 290, atk: 7, def: 10, interval: 1.4, element: 'arcane', xp: 40000, essence: 190000, affinity: {}, traits: { barrier: { minMult: 2.5 }, charge: { name: 'Law: Time Stops', every: 5, windup: 2.4, mult: 2.0, timeStop: 2.0 } }, analysisRate: 12, absorb: null, copy: { ability: 'lawOfAllThings', analysis: 100 }, hidden: 'Break the barrier with a big hit (×2.5); interrupt the time stop.' },
    heroX: { id: 'heroX', name: 'X', kind: 'sapient', icon: '✖', raid: true, boss: true, desc: 'Hero rank 1. He snaps his fingers.',
      hp: 305, atk: 6, def: 10, interval: 1.2, element: 'arcane', xp: 60000, essence: 300000, affinity: {}, traits: { firstStrike: true, charge: { name: 'Fingertip Dimension', every: 4, windup: 2.6, mult: 4.5, erase: true }, deadline: { sec: 120, text: 'X wins the tournament. Again.' } }, analysisRate: 14, absorb: null, hidden: 'Interrupt the snap or lose buffs, mana and cooldowns. 120 seconds.' }
  });

  /* ---------- The realm ---------- */
  MD.data.realms.herox = {
    id: 'herox', name: 'To Be Hero X', order: 6, implemented: true, secret: true,
    secretHint: 'A flyer from Gambling City lies on Terence\'s table: "Hero Ranking Tournament — Trust decides everything." (Beat Terence and clear the Corrupted Grail.)',
    tagline: 'If people believe you can fly, you can fly.',
    desc: 'A city of heroes ranked by Trust. Agencies sell them; Fear Particles corrode them. A slime nobody has heard of has zero Trust.',
    unlock: [{ type: 'owns', ability: 'atum' }, { type: 'raid', raid: 'grailCorruption' }],
    modifiers: [{ id: 'trust', name: 'Trust & Fear', desc: 'Your Trust Value (0–1000) is your power here: from −30% to +50% damage and −15% to +25% HP. Victories and rescues raise it; defeats cost 40. Fear enemies stack Fear Erosion on you (−5% damage per stack) unless you resist Fear. Your Hero slot\'s power scales with Trust everywhere.' }],
    zones: [
      { id: 'district6', name: 'District 6', desc: 'Neon, screens and a concert that never ends. Every billboard shows a hero\'s Trust Value.', mult: 460,
        pool: [{ enemy: 'hypnoFan', w: 4 }, { enemy: 'fearSplit', w: 2 }], killsToClear: 80, boss: null },
      { id: 'portArea', name: 'Port Area', desc: 'Containers, cranes and masked men moving something heavy at night.', mult: 500,
        pool: [{ enemy: 'maskedMan', w: 3 }, { enemy: 'fearSplit', w: 2 }], killsToClear: 95, boss: null },
      { id: 'ghostTown', name: 'Industrial Ghost Town', desc: 'Factories nobody works in. Spotlight works in them.', mult: 540,
        pool: [{ enemy: 'searchlightAgent', w: 3 }, { enemy: 'pova', w: 2 }, { enemy: 'maskedMan', w: 1 }], killsToClear: 110, boss: null },
      { id: 'alienRuins', name: 'The Alien Ruins', desc: 'A crashed ship outside the city. Fear pools around it like water.', mult: 590,
        pool: [{ enemy: 'fearSplit', w: 3 }, { enemy: 'searchlightAgent', w: 2 }], killsToClear: 120, boss: 'carnival' },
      { id: 'glimmerLab', name: 'Glimmer Lab', desc: 'Professor Luo\'s laboratory, sealed after the attack. The Fear tanks are still running.', mult: 560,
        secret: [{ type: 'analysis', enemy: 'fearSplit', value: 100 }], secretHint: 'Glimmer Lab studies Fear Particles. (Fully analyse a Fear Split.)',
        pool: [{ enemy: 'fearAlpha', w: 3 }, { enemy: 'labHusk', w: 2 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('herox');

  /* ---------- Raids ---------- */
  Object.assign(MD.data.raids, {
    ruinsIncident: { id: 'ruinsIncident', realm: 'herox', name: 'The Ruins Incident', icon: '🛸',
      desc: 'Glimmer Lab\'s expedition reaches the alien wreck. The Men in Black are waiting — and so is the perfect hero, fuelled by Fear.',
      unlock: [{ type: 'boss', enemy: 'carnival' }], key: 'ruinsCoordinates', mult: 620,
      phases: [
        { name: 'Men in Black', enemy: 'maskedHorde', waves: 4, briefing: 'Four waves of masked enforcers. Each hit can erode you with Fear.' },
        { name: 'The Perfect Hero', enemy: 'niceFear', waves: 1, briefing: 'Nice, running on Fear: evasive (accuracy helps), enrages below 35%, interrupt Perfect Strike.' },
        { name: 'Fear Colossus', enemy: 'fearColossus', waves: 1, briefing: '110 seconds before the Fear spills into the city. Weak to holy; Fear resistance matters.' }
      ],
      exclusive: { abilities: ['perfectFlight'], equipment: ['alienHull'] },
      repeat: { items: { fearParticle: [2, 4], alienAlloy: [1, 2] }, fragments: 28 } },
    heroTournament: { id: 'heroTournament', realm: 'herox', name: 'The Hero Ranking Tournament', icon: '🏟',
      desc: 'Every two years the Federation re-ranks its heroes. This year a slime nobody has heard of has a seat.',
      unlock: [{ type: 'raid', raid: 'ruinsIncident' }], key: 'tournamentPass', mult: 700,
      phases: [
        { name: 'Rank 4 — Ghostblade', enemy: 'ghostbladeT', waves: 1, briefing: 'Evasive and unseen: analyse him and bring accuracy.' },
        { name: 'Rank 3 — Dragon Boy', enemy: 'dragonBoyT', waves: 1, briefing: 'He stores every hit. Interrupt or dodge Unload (×9).' },
        { name: 'Rank 2 — Queen', enemy: 'queenT', waves: 1, briefing: 'Her barrier needs a ×2.5 hit to break. Interrupt the time stop.' },
        { name: 'Rank 1 — X', enemy: 'heroX', waves: 1, briefing: 'Strikes first. Fingertip Dimension erases your buffs, mana and cooldowns — interrupt it. 120 seconds.' }
      ],
      exclusive: { abilities: ['fingertipDimension'], equipment: ['seatOfX'] },
      repeat: { items: { trustToken: [3, 5], alienAlloy: [1, 2] }, fragments: 32 } }
  });

  /* ---------- Dungeon ---------- */
  MD.data.dungeons.heroTower = { id: 'heroTower', realm: 'herox', name: 'The Hero Tower', icon: '🏙',
    desc: 'Heroes live here by rank: the higher the floor, the higher the hero. Today the residents want to see what the newcomer can do.',
    unlock: [{ type: 'boss', enemy: 'carnival' }], baseMult: 480, growth: 1.05, relic: 'heroPass',
    pool: ['ahuSpar', 'eSoulSpar', 'loliSpar', 'johnnySpar', 'linLingSpar', 'pova'],
    secret: { floor: 40, ability: 'absoluteLuck', hint: 'Someone on a high floor never loses at anything. She is willing to share.' },
    deep: { floor: 100, equip: 'numberOneBand', hint: 'The top floor belongs to the number one hero. He left the door open.' } };

  /* ---------- Gear ---------- */
  Object.assign(MD.data.equipment, {
    heroWristband: { id: 'heroWristband', name: 'Hero Wristband', slot: 'accessory', rarity: 'unique', realm: 'herox', source: 'craft',
      desc: 'Shows your Trust Value to anyone who looks. Being seen makes you stronger.', mods: { dmgPct: 0.08, critMult: 0.2 } },
    searchlightVisor: { id: 'searchlightVisor', name: 'Spotlight Visor', slot: 'armor', rarity: 'unique', realm: 'herox', source: 'craft',
      desc: 'Stolen Spotlight tech: it filters Fear Particles out of what you see.', mods: { fearResist: 0.4, accuracy: 0.1, defPct: 0.1 } },
    alienHull: { id: 'alienHull', name: 'Alien Hull Plate', slot: 'armor', rarity: 'legend', realm: 'herox', source: 'raid', raidOnly: 'ruinsIncident',
      desc: 'Raid-exclusive. Plating from the wreck. Fear slides off it.', mods: { fearResist: 0.6, hpPct: 0.3, defPct: 0.2 } },
    numberOneBand: { id: 'numberOneBand', name: 'Number One\'s Wristband', slot: 'accessory', rarity: 'god', realm: 'herox', source: 'dungeon', dungeonOnly: 'heroTower',
      desc: 'Dungeon secret (The Hero Tower, floor 100). The wristband from the top floor: it never shows less than the trust of a top-ranked hero. Your Hero slot and the realm bonus count Trust as at least 600.', mods: { heroPowerPct: 0.15, dmgPct: 0.08, luck: 8 } },
    seatOfX: { id: 'seatOfX', name: 'Seat of X', slot: 'artifact', rarity: 'god', realm: 'herox', source: 'raid', raidOnly: 'heroTournament',
      desc: 'Raid-exclusive. The title of the number one hero, made into a crest.', mods: { atkPct: 0.25, dmgPct: 0.15, luck: 10 } },
    heroPass: { id: 'heroPass', name: 'Hero Tower Pass', slot: 'artifact', rarity: 'legend', realm: 'herox', source: 'dungeon', dungeonOnly: 'heroTower',
      desc: 'Dungeon relic (Hero Tower). A resident\'s keycard — the city treats you like one of them.', mods: { essencePct: 0.2, xpPct: 0.15, hpPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    ruinsCoordinates: { out: { item: 'ruinsCoordinates' }, cost: { fearParticle: 12, alienAlloy: 4, essence: 2e9 }, discover: [{ type: 'boss', enemy: 'carnival' }] },
    tournamentPass: { out: { item: 'tournamentPass' }, cost: { trustToken: 15, alienAlloy: 6, essence: 5e9 }, discover: [{ type: 'raid', raid: 'ruinsIncident' }] },
    heroWristband: { out: { equip: 'heroWristband' }, cost: { trustToken: 8, alienAlloy: 3, essence: 1.5e9 }, discover: [{ type: 'realm', realm: 'herox' }] },
    searchlightVisor: { out: { equip: 'searchlightVisor' }, cost: { fearParticle: 10, alienAlloy: 4, essence: 1.5e9 }, discover: [{ type: 'analysis', enemy: 'searchlightAgent', value: 100 }] }
  });

  /* ---------- Realm material upgrades ---------- */
  Object.assign(MD.data.upgrades, {
    publicImage: { id: 'publicImage', name: 'Public Image', group: 'material', realm: 'herox', desc: 'Fans, posters, a jingle. Trust turns into Essence.',
      cost: { item: 'trustToken', base: 3, growth: 1.12 }, perLevel: { essencePct: 0.04 }, maxLevel: 60 },
    fearInoculation: { id: 'fearInoculation', name: 'Fear Inoculation', group: 'material', realm: 'herox', desc: 'Small, controlled doses of Fear. The big ones stop working on you.',
      cost: { item: 'fearParticle', base: 3, growth: 1.135 }, perLevel: { fearResist: 0.04 }, maxLevel: 40 }
  });
  MD.data.epSources.boss.carnival = 16;
})(window.MD);

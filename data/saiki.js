/* data/saiki.js — the secret realm The Disastrous Life of Saiki K. (pure data). Lore: Shūichi Asō's manga.
   Kusuo Saiki can do anything — telepathy, psychokinesis, teleportation, x-ray vision, precognition, petrification (hence the
   green glasses), resurrection — and wants only a normal, quiet life at PK Academy, with coffee jelly. His limiter antennae keep
   him from destroying the world by accident. His classmates make quiet impossible.
   Realm rule "Keep a Low Profile" (scripts/saiki.js): an attention gauge. Opens after Aura while carrying a Coffee Jelly. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.saikiConfig = { fast: 4, medium: 8, gainFast: 6, gainMedium: 3, gainSlow: 1, gainFlashy: 3, decay: 0.25, quiet: 20,
    dmg: 2, essence: 1, noticedPenalty: 0.5 };

  Object.assign(MD.data.items, {
    coffeeJelly: { id: 'coffeeJelly', name: 'Coffee Jelly', icon: '☕', desc: 'Somewhere a psychic who can do anything would trade anything for one. Carry it.' },
    limiterShard: { id: 'limiterShard', name: 'Limiter Fragment', icon: '📡', desc: 'A piece of the antennae that keep a psychic from ending the world by accident. Handle gently.' },
    festivalTicket: { id: 'festivalTicket', name: 'Festival Ticket', icon: '🎟', desc: 'PK Academy\'s school festival. Teruhashi\'s class is doing a café. Everyone is going. Everyone.' },
    reunionBadge: { id: 'reunionBadge', name: 'Dark Reunion Badge', icon: '🦇', desc: 'Kaidou insists the Dark Reunion is real. This badge is from a dollar store.' },
    reunionLetter: { id: 'reunionLetter', name: 'A Challenge from the Dark Reunion', icon: '✉', desc: 'Raid key: "Jet-Black Wings, we know who you are." Consumed on entry.' },
    fujiForecast: { id: 'fujiForecast', name: 'Mount Fuji Forecast', icon: '🌋', desc: 'Raid key: the volcano a psychic has been quietly holding back for years. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    robotPlating: base({ id: 'robotPlating', name: 'Kusuke\'s Robot Plating', rarity: 'extra', category: 'passive', element: null,
      description: 'Predator absorbed one of Kusuke\'s robots. It was designed to beat a psychic. You are a slime.',
      source: { type: 'absorb', enemy: 'kusukeRobot' }, active: null, passive: { defPct: 0.12, hpPct: 0.05, attentionGainPct: -0.05 }, slottable: false,
      upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    unreadableMind: base({ id: 'unreadableMind', name: 'Unreadable Mind', rarity: 'extra', category: 'passive', element: null,
      description: 'Nendou\'s mind is empty. Saiki cannot read it. Neither can fear. Copied — somehow.',
      source: { type: 'copy', enemy: 'nendou' }, active: null, passive: { fearResist: 0.2, hpPct: 0.06, attentionGainPct: -0.1 }, slottable: false,
      upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Fear'], restrictions: [] }),
    jetBlackWings: base({ id: 'jetBlackWings', name: 'Jet-Black Wings', rarity: 'extra', category: 'magical', element: 'arcane',
      description: 'Kaidou\'s "dark power": a pose, a speech about the Dark Reunion and a bandaged right arm. Copied. It works better for you than for him.',
      source: { type: 'copy', enemy: 'kaidou' }, active: { kind: 'damage', cost: 20, cooldown: 7, mult: 3.4, element: 'arcane', statuses: [{ id: 'weaken', dur: 4 }], selfStatuses: [{ id: 'ambush', dur: 6 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: ['Dramatic'] }),
    spiritMedium: base({ id: 'spiritMedium', name: 'Spirit Medium', rarity: 'extra', category: 'passive', element: null,
      description: 'Toritsuka sees ghosts and uses them for terrible things. You only use the seeing part.',
      source: { type: 'copy', enemy: 'toritsuka' }, active: null, passive: { spiritSight: 0.5, analysisPct: 0.1 }, slottable: false,
      upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Unseen attacks'], restrictions: [] }),
    deduction: base({ id: 'deduction', name: 'Deduction', rarity: 'unique', category: 'passive', element: null,
      description: 'Akechi is sure there is something odd about you. Copied his deductive habit: you see weak points coming.',
      source: { type: 'copy', enemy: 'akechi' }, active: null, passive: { analysisPct: 0.2, weaknessBonus: 0.12, crit: 0.03 }, slottable: false,
      upgrade: { base: 5e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    geniusInventions: base({ id: 'geniusInventions', name: 'Genius Inventions', rarity: 'unique', category: 'passive', element: null,
      description: 'Kusuke builds a machine for every problem, mostly the problem of beating his little brother. Copied: everything you own works a bit better.',
      source: { type: 'copy', enemy: 'kusuke' }, active: null, passive: { cooldownPct: 0.08, abilityDmgPct: 0.08, attentionGainPct: -0.1 }, slottable: false,
      upgrade: { base: 5e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    teleportation: base({ id: 'teleportation', name: 'Teleportation', rarity: 'unique', category: 'defensive', element: null,
      description: 'Raid-exclusive. Anywhere within a few hundred metres, once every three minutes for Saiki. For you, a little more often.',
      source: { type: 'raid', raid: 'darkReunion' }, active: { kind: 'defend', cost: 14, cooldown: 10, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: { playerEvasion: 0.04, attentionGainPct: -0.1 }, slottable: true, upgrade: { base: 8e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    psychokinesisFull: base({ id: 'psychokinesisFull', name: 'Psychokinesis: No Limiters', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. Saiki held a volcano shut for years. Here is what happens when he stops holding back. Very, very noticeable.',
      source: { type: 'raid', raid: 'mountFuji' }, active: { kind: 'damage', cost: 60, cooldown: 40, mult: 20, pierce: 1, element: 'arcane', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: { dmgPct: 0.06 }, slottable: true, upgrade: { base: 1.5e13, growth: 1.7, maxLevel: 10 }, counters: ['Volcanoes'], restrictions: ['Raid-exclusive', 'Draws a lot of attention'] }),
    astralProjection: base({ id: 'astralProjection', name: 'Astral Projection', rarity: 'unique', category: 'passive', element: null, dungeonOnly: 'dailyDisasters',
      description: 'Dungeon secret (Saiki\'s Daily Disasters, floor 40). Leave your body for a moment and see everything — just do not leave it too long.',
      source: { type: 'dungeon', dungeon: 'dailyDisasters' }, active: null, passive: { spiritSight: 0.5, playerEvasion: 0.05, analysisPct: 0.15 }, slottable: false,
      upgrade: { base: 1e13, growth: 1.7, maxLevel: 10 }, counters: ['Unseen attacks'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    nendou: { id: 'nendou', name: 'Riki Nendou', kind: 'sapient', icon: '😎', desc: 'Your "best friend". Mind completely empty. Strong, cheerful, and impossible to get rid of.',
      hp: 15.4, atk: 1.54, def: 12, interval: 1.2, element: 'physical', xp: 120000, essence: 200000, affinity: {}, traits: { charge: { name: 'Bro Hug', every: 3, windup: 2.0, mult: 3.6 } }, analysisRate: 9,
      absorb: NEVER('He would just say "huh?"'), copy: { ability: 'unreadableMind', analysis: 100 }, drops: [{ item: 'festivalTicket', chance: 0.3 }], hidden: 'Interrupt the hug.' },
    kaidou: { id: 'kaidou', name: 'Shun Kaidou', kind: 'sapient', icon: '🦇', desc: '"The Jet-Black Wings." A boy fighting an imaginary evil organisation. He means well. Loudly.',
      hp: 18.6, atk: 1.86, def: 9, interval: 1.0, element: 'arcane', xp: 120000, essence: 200000, affinity: {}, traits: { evasion: 0.15, charge: { name: 'Dark Reunion Speech', every: 4, windup: 2.4, mult: 3.2 } }, analysisRate: 8,
      absorb: NEVER('His mother would worry.'), copy: { ability: 'jetBlackWings', analysis: 100 }, drops: [{ item: 'reunionBadge', chance: 0.4 }], hidden: 'Evasive; the speech is long — interrupt it.' },
    delinquent: { id: 'delinquent', name: 'Delinquent', kind: 'sapient', icon: '🧢', desc: 'A local delinquent. He heard someone at PK Academy is "the strongest". It is not Nendou.',
      hp: 21.3, atk: 2.13, def: 10, interval: 1.0, element: 'physical', xp: 120200, essence: 200400, affinity: {}, traits: { thief: { pct: 0.02 } }, analysisRate: 10,
      absorb: NEVER('A local.'), drops: [{ item: 'festivalTicket', chance: 0.2 }], hidden: 'Thief.' },
    kuboyasu: { id: 'kuboyasu', name: 'Aren Kuboyasu', kind: 'sapient', icon: '👊', desc: 'The strongest delinquent in the area, pretending to be a model student. Badly.',
      hp: 16.6, atk: 1.66, def: 11, interval: 0.9, element: 'physical', xp: 120400, essence: 200800, affinity: {}, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 } }, analysisRate: 8,
      absorb: NEVER('A local.'), drops: [{ item: 'limiterShard', chance: 0.2 }], hidden: 'Enrages below 40%.' },
    teruhashiFan: { id: 'teruhashiFan', name: 'Teruhashi\'s Admirers', kind: 'sapient', icon: '💖', desc: '"Oh~?" Kokomi Teruhashi is perfect, and her fan club is everywhere. They are annoyed you have not fallen for her.',
      hp: 20.7, atk: 2.07, def: 9, interval: 0.9, element: 'physical', xp: 120400, essence: 200800, affinity: {}, traits: { fearAura: { every: 6, dur: 1 } }, analysisRate: 10,
      absorb: NEVER('A crowd.'), drops: [{ item: 'festivalTicket', chance: 0.5 }], hidden: 'The crowd flusters you (fear aura).' },
    toritsuka: { id: 'toritsuka', name: 'Reita Toritsuka', kind: 'sapient', icon: '👻', desc: 'A spirit medium. He uses ghosts to peek at things he should not. Saiki has stopped him many times.',
      hp: 23.6, atk: 2.36, def: 10, interval: 1.1, element: 'arcane', xp: 120600, essence: 201200, affinity: {}, traits: { unseen: true }, analysisRate: 8,
      absorb: NEVER('No.'), copy: { ability: 'spiritMedium', analysis: 100 }, drops: [{ item: 'limiterShard', chance: 0.25 }], hidden: 'His ghosts attack unseen.' },
    kusukeRobot: { id: 'kusukeRobot', name: 'Anti-Psychic Robot', kind: 'construct', icon: '🤖', desc: 'Kusuke built it to beat his little brother. It is excellent. It still loses.',
      hp: 17.1, atk: 1.71, def: 15, interval: 1.4, element: 'lightning', xp: 120800, essence: 201600, affinity: { water: 1.3 }, traits: { charge: { name: 'Psychic Jammer', every: 3, windup: 2.2, mult: 4 } }, analysisRate: 9,
      absorb: { mana: 260, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'robotPlating', req: 12 }], items: { limiterShard: [1, 1] } }, hidden: 'Armoured. Interrupt the jammer.' },
    kusuke: { id: 'kusuke', name: 'Kusuke Saiki', kind: 'sapient', icon: '🧪', boss: true, desc: 'Boss. The older brother: a genius inventor who has spent his whole life trying to beat a psychic. Today he has a new machine.',
      hp: 16.5, atk: 1.65, def: 14, interval: 1.0, element: 'lightning', xp: 4800000, essence: 36000000, affinity: { water: 1.2 }, traits: { barrier: { minMult: 2.5 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Mind Control Device', every: 4, windup: 2.4, mult: 7.5, erase: true } }, analysisRate: 4,
      absorb: NEVER('Mum would be upset.'), copy: { ability: 'geniusInventions', analysis: 100 }, drops: [{ item: 'limiterShard', chance: 1, n: 4 }], hidden: 'Barrier (×2.5 hit). Interrupt the device or lose your buffs.' },
    // The Transfer Student (secret zone)
    akechi: { id: 'akechi', name: 'Touma Akechi', kind: 'sapient', icon: '🔍', desc: 'A childhood acquaintance who always noticed something odd about Saiki. He is back. He is noticing.',
      hp: 18.8, atk: 1.88, def: 11, interval: 1.0, element: 'physical', xp: 121400, essence: 202800, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.6 } }, analysisRate: 6,
      absorb: NEVER('He would deduce it.'), copy: { ability: 'deduction', analysis: 100 }, drops: [{ item: 'limiterShard', chance: 0.4 }], hidden: 'Counters basic attacks. Fighting him draws attention.' },
    hairo: { id: 'hairo', name: 'Kineshi Hairo', kind: 'sapient', icon: '🔥', desc: 'The student council president-to-be. He does everything at 120% and wants you to as well.',
      hp: 17.9, atk: 1.79, def: 11, interval: 0.9, element: 'fire', xp: 121200, essence: 202400, affinity: {}, traits: { enrage: { below: 0.5, atkMult: 1.4, speedMult: 1.3 } }, analysisRate: 8,
      absorb: NEVER('Too much energy.'), drops: [{ item: 'festivalTicket', chance: 0.4 }], hidden: 'Gets even more passionate below half.' },
    // Raids
    reunionGrunt: { id: 'reunionGrunt', name: 'Dark Reunion Agent', kind: 'sapient', icon: '🦇', raid: true, desc: 'Kaidou was right? These men in black really are called the Dark Reunion. They are mostly confused.', hp: 22.3, atk: 2.23, def: 12, interval: 1.0, element: 'arcane', xp: 130000, essence: 220000, affinity: {}, traits: { evasion: 0.12 }, analysisRate: 8, absorb: null, hidden: 'Evasive.' },
    reunionBoss: { id: 'reunionBoss', name: 'The Dark Reunion\'s Leader', kind: 'sapient', icon: '🎩', raid: true, boss: true, desc: 'He named his gang after a middle-schooler\'s fantasy without knowing. He is not having a good day.',
      hp: 22, atk: 2.2, def: 15, interval: 1.0, element: 'arcane', xp: 6000000, essence: 45000000, affinity: {}, traits: { barrier: { minMult: 3 }, counter: { chance: 0.2, mult: 1.8 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Very Serious Threat', every: 4, windup: 2.4, mult: 8 } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit); counters. Interrupt the threat.' },
    magmaFlow: { id: 'magmaFlow', name: 'Magma Flow', kind: 'spirit', icon: '🔥', raid: true, desc: 'The first signs of the eruption.', hp: 23.9, atk: 2.39, def: 13, interval: 1.1, element: 'fire', xp: 130000, essence: 220000, affinity: { water: 1.3 }, traits: { aura: { element: 'fire', dps: 0.05 } }, analysisRate: 7, absorb: null, hidden: 'Fire aura.' },
    mountFujiBoss: { id: 'mountFujiBoss', name: 'Mount Fuji\'s Eruption', kind: 'spirit', icon: '🌋', raid: true, boss: true, desc: 'A psychic has been holding this volcano shut for years with part of his power. Today it wants out.',
      hp: 25.6, atk: 2.56, def: 17, interval: 1.0, element: 'fire', xp: 9000000, essence: 64000000, affinity: { water: 1.3 }, traits: { barrier: { minMult: 3 }, aura: { element: 'fire', dps: 0.07 }, deadline: { sec: 150 }, charge: { name: 'Pyroclastic Surge', every: 4, windup: 2.6, mult: 9, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit); fire aura; 150 seconds before it erupts. Interrupt the surge.' }
  });

  MD.data.realms.saiki = {
    id: 'saiki', name: 'The Disastrous Life of Saiki K.', order: 21, implemented: true, secret: true,
    secretHint: 'Great Sage found a recipe: Coffee Jelly. Somewhere there is a psychic who wants only a quiet life — and one of these. (Defeat Aura and carry a Coffee Jelly.)',
    tagline: 'Good grief.',
    desc: 'A boy who can do anything wants nothing except a normal life and coffee jelly. His classmates have other plans.',
    unlock: [{ type: 'boss', enemy: 'aura' }, { type: 'item', item: 'coffeeJelly', value: 1 }],
    modifiers: [{ id: 'lowProfile', name: 'Keep a Low Profile', desc: 'You are absurdly strong here — as long as nobody notices. Quick wins (+6, +3 under 8 s, +1 otherwise; bosses double) and flashy burst skills (+3) raise Attention. At 0 attention: +200% damage and +100% Essence here; it shrinks as attention grows; at 100 everyone has noticed (−50% damage). Attention calms down by itself (−1 every 4 s).' }],
    zones: [
      { id: 'class21', name: 'PK Academy: Class 2-1', desc: 'Your class. Nendou sits behind you. Kaidou sits in front. This is your life.', mult: 4300,
        pool: [{ enemy: 'nendou', w: 3 }, { enemy: 'kaidou', w: 2 }], killsToClear: 250, boss: null },
      { id: 'shoppingStreet', name: 'The Shopping Street', desc: 'The way home, past the café with the good coffee jelly. Delinquents hang out here.', mult: 4380,
        pool: [{ enemy: 'delinquent', w: 3 }, { enemy: 'kuboyasu', w: 2 }], killsToClear: 260, boss: null },
      { id: 'festival', name: 'The School Festival', desc: 'Teruhashi\'s café, a haunted house run by a real medium, and nowhere to hide.', mult: 4450,
        pool: [{ enemy: 'teruhashiFan', w: 3 }, { enemy: 'toritsuka', w: 2 }], killsToClear: 270, boss: null },
      { id: 'saikiHouse', name: 'The Saiki Household', desc: 'Home. Mum, Dad, and your brother\'s newest robot in the living room.', mult: 4600,
        pool: [{ enemy: 'kusukeRobot', w: 3 }, { enemy: 'nendou', w: 1 }], killsToClear: 280, boss: 'kusuke' },
      { id: 'transferStudent', name: 'The Transfer Student', desc: 'A new student in class. He knew you as a child, and he remembers that something was off.', mult: 4520,
        secret: [{ type: 'analysis', enemy: 'kaidou', value: 100 }], secretHint: 'Kaidou mentions a new transfer student who "sees through everything". (Fully analyse Kaidou.)',
        pool: [{ enemy: 'akechi', w: 2 }, { enemy: 'hairo', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('saiki');
  MD.data.epSources.boss.kusuke = 42;

  Object.assign(MD.data.raids, {
    darkReunion: { id: 'darkReunion', realm: 'saiki', name: 'The Dark Reunion', icon: '🦇',
      desc: 'Kaidou\'s imaginary enemy turns out to exist — sort of. Somebody has to deal with it quietly.',
      unlock: [{ type: 'boss', enemy: 'kusuke' }], key: 'reunionLetter', mult: 4750,
      phases: [
        { name: 'The Agents', enemy: 'reunionGrunt', waves: 4, briefing: 'Evasive agents. Win slowly if you want to stay unnoticed.' },
        { name: 'The Leader', enemy: 'reunionBoss', waves: 1, briefing: 'Barrier (×3 hit); counters. Interrupt the threat.' }
      ],
      exclusive: { abilities: ['teleportation'], equipment: ['limiterAntennae'] },
      repeat: { items: { reunionBadge: [4, 6], limiterShard: [2, 4], coffeeJelly: [1, 2] }, fragments: 190 } },
    mountFuji: { id: 'mountFuji', realm: 'saiki', name: 'Mount Fuji', icon: '🌋',
      desc: 'The volcano is going to erupt. Saiki could stop it — and lose his powers, or worse, be noticed. You help.',
      unlock: [{ type: 'raid', raid: 'darkReunion' }], key: 'fujiForecast', mult: 4950,
      phases: [
        { name: 'The Magma', enemy: 'magmaFlow', waves: 3, briefing: 'Fire aura.' },
        { name: 'The Eruption', enemy: 'mountFujiBoss', waves: 1, briefing: 'Barrier (×3 hit); fire aura; 150 seconds. Interrupt the surge.' }
      ],
      exclusive: { abilities: ['psychokinesisFull'], equipment: ['greenGlasses'] },
      repeat: { items: { limiterShard: [3, 5], festivalTicket: [4, 6] }, fragments: 200 } }
  });

  MD.data.dungeons.dailyDisasters = { id: 'dailyDisasters', realm: 'saiki', name: 'Saiki\'s Daily Disasters', icon: '☕',
    desc: 'Every day, something. Every floor, someone else who wants your attention.',
    unlock: [{ type: 'boss', enemy: 'kusuke' }], baseMult: 4350, growth: 1.05, relic: 'ultimateJelly',
    secret: { floor: 40, ability: 'astralProjection', hint: 'Your body is sitting very still on this floor. You are standing next to it.' },
    deep: { floor: 100, equip: 'kusukeLimiter', hint: 'At the bottom: a box from Kusuke. "Upgraded limiters. Don\'t tell Mum."' } };

  Object.assign(MD.data.equipment, {
    pkUniform: { id: 'pkUniform', name: 'PK Academy Uniform', slot: 'armor', rarity: 'legend', realm: 'saiki', source: 'craft',
      desc: 'Perfectly average. Nobody looks twice. That is the point.', mods: { hpPct: 0.32, defPct: 0.18, attentionGainPct: -0.15 } },
    festivalHappi: { id: 'festivalHappi', name: 'Festival Happi Coat', slot: 'accessory', rarity: 'legend', realm: 'saiki', source: 'craft',
      desc: 'Blend into the crowd. The crowd is very loud.', mods: { essencePct: 0.2, playerEvasion: 0.04, attentionGainPct: -0.1 } },
    limiterAntennae: { id: 'limiterAntennae', name: 'Limiter Antennae', slot: 'accessory', rarity: 'god', realm: 'saiki', source: 'raid', raidOnly: 'darkReunion',
      desc: 'Raid-exclusive. Kusuke\'s hairpins: they hold a psychic\'s power down. On you they hold attention down too.', mods: { attentionGainPct: -0.35, dmgPct: 0.1, hpPct: 0.15 } },
    greenGlasses: { id: 'greenGlasses', name: 'Saiki\'s Green Glasses', slot: 'accessory', rarity: 'god', realm: 'saiki', source: 'raid', raidOnly: 'mountFuji',
      desc: 'Raid-exclusive. Without them, everyone Saiki looks at turns to stone. With them, you see exactly what you need.', mods: { accuracy: 0.15, crit: 0.07, critMult: 0.4, analysisPct: 0.2 } },
    ultimateJelly: { id: 'ultimateJelly', name: 'The Ultimate Coffee Jelly', slot: 'accessory', rarity: 'legend', realm: 'saiki', source: 'dungeon', dungeonOnly: 'dailyDisasters',
      desc: 'Dungeon relic (Saiki\'s Daily Disasters). Limited edition, one per customer, sold out in seconds. You have one. Someone pink-haired sighs behind you: YARE YARE.', mods: { regenPct: 0.005, essencePct: 0.2, hpPct: 0.1 } },
    kusukeLimiter: { id: 'kusukeLimiter', name: 'Kusuke\'s Limiter Mk. II', slot: 'artifact', rarity: 'god', realm: 'saiki', source: 'dungeon', dungeonOnly: 'dailyDisasters',
      desc: 'Dungeon secret (Saiki\'s Daily Disasters, floor 100). Upgraded limiters: they hold back just enough. Probably.', mods: { dmgPct: 0.15, attentionGainPct: -0.25, cooldownPct: 0.08 } }
  });
  Object.assign(MD.data.recipes, {
    coffeeJelly: { out: { item: 'coffeeJelly', n: 3 }, cost: { goldenShard: 2, monsterMeat: 4, essence: 1e16 }, discover: [{ type: 'boss', enemy: 'aura' }] },
    reunionLetter: { out: { item: 'reunionLetter' }, cost: { reunionBadge: 16, limiterShard: 10, essence: 1.2e13 }, discover: [{ type: 'boss', enemy: 'kusuke' }] },
    fujiForecast: { out: { item: 'fujiForecast' }, cost: { limiterShard: 20, coffeeJelly: 6, essence: 2.5e13 }, discover: [{ type: 'raid', raid: 'darkReunion' }] },
    pkUniform: { out: { equip: 'pkUniform' }, cost: { festivalTicket: 20, limiterShard: 4, essence: 3e16 }, discover: [{ type: 'realm', realm: 'saiki' }] },
    festivalHappi: { out: { equip: 'festivalHappi' }, cost: { festivalTicket: 24, reunionBadge: 6, essence: 3e16 }, discover: [{ type: 'analysis', enemy: 'nendou', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    limiterTuning: { id: 'limiterTuning', name: 'Limiter Tuning', group: 'material', realm: 'saiki', desc: 'Hold back a little better: less attention, a little more power everywhere.',
      cost: { item: 'limiterShard', base: 3, growth: 1.12 }, perLevel: { attentionGainPct: -0.02, dmgPct: 0.01 }, maxLevel: 60 },
    blendIn: { id: 'blendIn', name: 'Blending In', group: 'material', realm: 'saiki', desc: 'Practice being forgettable at every school event.',
      cost: { item: 'festivalTicket', base: 4, growth: 1.12 }, perLevel: { essencePct: 0.03, hpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    psychicCamouflage: { id: 'psychicCamouflage', name: 'Psychic Camouflage', group: 'realm', realm: 'saiki', sage: 24, cost: 9e9, time: 3600, req: ['manaConcealment'], needs: [{ type: 'realm', realm: 'saiki' }], mods: { attentionGainPct: -0.2, dmgPct: 0.05 },
      desc: 'The Disastrous Life of Saiki K. Great Sage learns to look perfectly average. −20% attention gained and +5% damage everywhere.' },
    coffeeJellyStudy: { id: 'coffeeJellyStudy', name: 'Coffee Jelly Appreciation', group: 'repeat', realm: 'saiki', sage: 24, cost: 9.6e9, time: 2400, req: ['psychicCamouflage'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { essencePct: 0.04, dmgPct: 0.01 },
      desc: 'Repeatable (Saiki K.). One more café, one more jelly: +4% Essence and +1% damage per level.' }
  });
  MD.data.techNodes.limiterLab = { name: 'Limiter Lab', icon: '📡', tier: 3, realms: ['saiki', 'jura', 'dandadan'], req: ['magisteelAlloy'], min: 230,
    cost: { research: 9e9, essence: 4e16, limiterShard: 24, magisteelAlloy: 20 }, out: { mods: { cooldownPct: 0.04, attentionGainPct: -0.1 } },
    desc: 'Kaijin and an absent-minded genius brother compare notes on holding power back. Permanent: shorter cooldowns, less attention.' };
  MD.data.caravanRoutes.saiki = { name: 'PK Academy', icon: '☕', min: 220, risk: 0.2, danger: 'Nendou wanting to hang out' };
  for (const it of ['limiterShard', 'festivalTicket', 'reunionBadge']) MD.data.tradeGoods[it] = { realm: 'saiki', base: 8e15 };
  Object.assign(MD.data.ingredients, { coffeeJelly: 'lucky', festivalTicket: 'savory' });
})(window.MD);

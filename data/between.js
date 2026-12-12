/* data/between.js — the final realm: The Space Between (pure data; logic in scripts/between.js). An original world, not from any series:
   the void between every world you have visited. Something has been eating worlds there — the Devourer, a version of you from a world
   where nobody stopped you. Secret, with its own border style, and it opens only once every other world is finished (the last main
   boss of each realm defeated, secret realms included; requirement type `allRealms`; once found it stays found, `flags.betweenFound`).
   Realm rule Echoes: every Echo carries the rule of the world it came from into the fight (MD.realms.has sees it while the Echo
   lives). The Devourer (zone boss and raids) is an exact copy of you that has nobody — no party, no pups, no shadows, no Command Seals.
   Interrupt one of its copied skills and Predator devours it back. Owner's design, Dec 7 2026 (CHECKPOINT.md ideas list). */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  /* Echo rules: realm rules that work fight by fight, so an Echo can carry them anywhere (scripts/between.js). */
  const ECHO_RULES = {
    muscles: 'mashle', elinium: 'youjo', blood: 'chainsaw', turboCurse: 'dandadan', shadowGarden: 'eminence', chantless: 'mushoku',
    deerLogic: 'nokotan', cursedEnergy: 'jujutsu', foolsWorld: 'akashic', weaknessBreak: 'starrail', legendaryShield: 'shield',
    prepared: 'overlord', learning: 'rezero', jinki: 'gachiakuta'
  };
  MD.data.betweenConfig = {
    rules: ECHO_RULES,
    // The Devourer: `fight` = seconds it would take you alone to beat it (its HP comes from your own solo damage), `lead` = how much
    // sooner it would beat you alone (<1: alone, you lose; your friends are the difference). 60% of its damage is basic attacks, 40%
    // its copied skills (charged, telegraphed; interrupt one and Predator devours it back).
    devourer: {
      throne: { name: 'The Devourer', fight: 40, lead: 0.92 },
      unbound1: { name: 'The Devourer Unbound: the Hollow', fight: 45, lead: 0.92, seal: 1 },
      unbound2: { name: 'The Devourer Unbound: One Moment Behind', fight: 50, lead: 0.9, behind: true, race: true },
      unbound3: { name: 'The Devourer Unbound: All of You', fight: 55, lead: 0.88, friends: 0.5 },
      hunger: { name: 'Hunger Itself', fight: 60, lead: 0.8, seal: 1, behind: true, race: true, echoes: 2 }
    },
    basicShare: 0.6, chargeEvery: 6, chargeWindup: 2.2, devourStack: 0.1, // each skill devoured back: +10% damage to it
    behind: { refresh: 15, seen: 0.6, fresh: 1.3 },                       // phase 2: it fights the build you had a moment ago
    race: { its: 2.4, yours: 1, focus: 12, tier: [1, 1.5, 2], win: 0.3 }, // the analysis race (% per second; per Focus; tier mult; winner's edge)
    mirror: { every: 5, windup: 1.8, base: 2.5, perMult: 0.35, max: 6, est: 4 }, // Hall of Broken Mirrors: a copied skill as a charge (est: assumed mult in the odds model)
    hunger: { after: 15, every: 6, mana: 0.1 },                           // Graveyard: the void eats your buffs in long fights
    lastChapter: 0.01, lastChapterMax: 0.3, parade: 0.05, paradeMax: 0.5, crown: 0.1, firstSlime: 0.03,
    devourMax: 20, echoStep: 0.08, veldoraRoar: { below: 0.3, stun: 2 }, imaginary: { share: 0.3 },
    copyStats: ['atkPct', 'hpPct', 'defPct', 'dmgPct', 'essencePct', 'xpPct', 'materialPct', 'critMult'], copyPer: 0.01
  };

  Object.assign(MD.data.items, {
    voidShard: { id: 'voidShard', name: 'Void Shard', icon: '🔳', desc: 'A splinter of nothing. It is heavier than it should be, and colder.' },
    mirrorGlass: { id: 'mirrorGlass', name: 'Mirror Glass', icon: '🪞', desc: 'A shard of a mirror that showed you someone else. It still does, a little.' },
    echoFragment: { id: 'echoFragment', name: 'Echo Fragment', icon: '🔊', desc: 'What is left of an Echo: a rule from another world, still humming.' },
    paradeBanner: { id: 'paradeBanner', name: 'Banner of the Parade', icon: '🎌', desc: 'Raid key: every world you saved sends one champion — as an echo. Consumed on entry.' },
    hollowKey: { id: 'hollowKey', name: 'Key to the Hollow Throne', icon: '🗝', desc: 'Raid key: it opens the Devourer\'s throne room, where it waits at full strength. Consumed on entry.' },
    lastBite: { id: 'lastBite', name: 'The Last Bite', icon: '🕳', desc: 'Raid key: something is still hungry after everything. This tells it you are here. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    echoStep: base({ id: 'echoStep', name: 'Echo Step', rarity: 'unique', category: 'passive', element: null,
      description: 'Copied from a Wandering Echo: you learn to walk between worlds\' rules. For every Echo rule in a fight, you deal 8% more damage and take 8% less.',
      source: { type: 'copy', enemy: 'wanderingEcho' }, active: null, passive: { accuracy: 0.05 }, slottable: false,
      upgrade: { base: 1.2e22, growth: 1.7, maxLevel: 10 }, counters: ['Echo rules'], restrictions: [] }),
    mirrorGuard: base({ id: 'mirrorGuard', name: 'Mirror Guard', rarity: 'unique', category: 'defensive', element: 'arcane',
      description: 'Copied from your own reflection: for 4 seconds, the next charged attack aimed at you is reflected back at its owner.',
      source: { type: 'copy', enemy: 'mirrorSelf' }, active: { kind: 'status', cost: 26, cooldown: 14, mult: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'mirrorGuard', dur: 4 }], tags: ['ward'] },
      passive: null, slottable: true, upgrade: { base: 1.2e22, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks', 'Your own copied skills'], restrictions: [] }),
    lastChapter: base({ id: 'lastChapter', name: 'Last Chapter', rarity: 'unique', category: 'passive', element: null,
      description: 'Copied from the Last Witness of a world that ended: every world you saw through to its end makes you stronger — +1% damage for each realm whose last boss you have defeated (up to +30%).',
      source: { type: 'copy', enemy: 'lastWitness' }, active: null, passive: { xpPct: 0.08 }, slottable: false,
      upgrade: { base: 1.4e22, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: [] }),
    voidHunger: base({ id: 'voidHunger', name: 'Void Hunger', rarity: 'unique', category: 'passive', element: null,
      description: 'Absorbed from a World Husk: the void\'s appetite, turned around. Whenever an enemy\'s charged attack is cut short — interrupted, erased, stolen — you heal 5% of your max HP.',
      source: { type: 'absorb', enemy: 'worldHusk' }, active: null, passive: { lifesteal: 0.03 }, slottable: false,
      upgrade: { base: 1.4e22, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    veldorasEcho: { id: 'veldorasEcho', name: 'Veldora\'s Echo', rarity: 'protection', category: 'passive', element: null,
      description: 'Divine Protection. In the empty cave where it all began, the echo of a laugh. Veldora is not here — but he was, and he is still on your side: +10% max HP and +8% damage, and once per fight, when you fall below 30% HP, a storm dragon\'s roar stuns the enemy for 2 seconds. "Kwahahaha!"',
      source: { type: 'copy', enemy: 'veldoraEcho' }, active: null, passive: { hpPct: 0.1, dmgPct: 0.08, resist: { lightning: 0.15, sonic: 0.15 } }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 1.6e22, growth: 1.6, maxLevel: 10 }, counters: [], synergies: [], restrictions: ['Fully analyse the echo in the Empty Cave'], evolutionBranches: [] },
    imaginarySpace: base({ id: 'imaginarySpace', name: 'Imaginary Space', rarity: 'ultimate', category: 'magical', element: 'arcane', dungeonOnly: 'insideStomach',
      description: 'Dungeon secret (Inside the Stomach, floor 40). Predator\'s storage, opened on purpose: for 8 seconds, 30% of every hit you land is kept aside — then released at once as one hit that ignores armour.',
      source: { type: 'dungeon', dungeon: 'insideStomach' }, active: { kind: 'status', cost: 34, cooldown: 18, mult: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'imaginary', dur: 8 }], tags: ['burst'] },
      passive: { abilityDmgPct: 0.06 }, slottable: true, upgrade: { base: 1.5e22, growth: 1.7, maxLevel: 10 }, counters: ['Bosses (pair it with your strongest skills)'], restrictions: ['Dungeon secret'] }),
    paradesMemory: base({ id: 'paradesMemory', name: 'Parade\'s Memory', rarity: 'ultimate', category: 'passive', element: null,
      description: 'Raid-exclusive (The Parade of Ends). Every raid you ever cleared marches with you: +5% damage to bosses for each different raid (up to +50%).',
      source: { type: 'raid', raid: 'paradeOfEnds' }, active: null, passive: { hpPct: 0.06 }, slottable: false,
      upgrade: { base: 1.8e22, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Raid-exclusive'] }),
    devourMultiverse: base({ id: 'devourMultiverse', name: 'Devour the Multiverse', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive (The Devourer Unbound). What Predator was always becoming. A heavy hit — and if it leaves the enemy below 25% HP (bosses 10%), the enemy is simply gone. Each time it devours something, you keep a small piece of that enemy\'s world for good (+1% to a stat of its realm, up to 20 pieces).',
      source: { type: 'raid', raid: 'devourerUnbound' }, active: { kind: 'damage', cost: 50, cooldown: 24, mult: 12, pierce: 0.5, element: 'arcane', statuses: [], tags: ['burst', 'devour'] },
      passive: { materialPct: 0.1 }, slottable: true, upgrade: { base: 2e22, growth: 1.7, maxLevel: 10 }, counters: ['Everything, eventually'], restrictions: ['Raid-exclusive'] })
  });

  // ---------- Enemies ----------
  const E = (id, name, icon, desc, hp, atk, def, interval, element, aff, traits, extra) => Object.assign({ id, name, kind: 'spirit', icon, desc, hp, atk, def, interval, element,
    xp: 240000, essence: 400000, affinity: aff, traits, analysisRate: 6, absorb: NEVER('There is nothing in it to eat. That is the point.') }, extra || {});
  Object.assign(MD.data.enemies, {
    // The Threshold
    wanderingEcho: E('wanderingEcho', 'Wandering Echo', '👣', 'An Echo that has walked between so many worlds it forgot which one it came from. It brings a different rule every time.',
      9.6, 0.96, 12, 1.0, 'arcane', { holy: 1.25 }, { echo: { any: true }, evasion: 0.1 }, { copy: { ability: 'echoStep', analysis: 100 }, drops: [{ item: 'echoFragment', chance: 0.25 }], hidden: 'Carries a random Echo rule.' }),
    // The Hall of Broken Mirrors
    mirrorSelf: E('mirrorSelf', 'Your Reflection', '🪞', 'It has your face, your stance and one of your skills. It is a little late with all of them.',
      9.4, 0.94, 12, 1.0, 'arcane', { physical: 1.25 }, { mirror: true }, { kind: 'sapient', copy: { ability: 'mirrorGuard', analysis: 100 }, drops: [{ item: 'mirrorGlass', chance: 0.3 }], hidden: 'Copies one of your loadout skills as a charged attack. Interrupt it.' }),
    mirrorShard: E('mirrorShard', 'Shard Walker', '🔷', 'A splinter of a mirror that learned to walk. It throws your own reflection at you.',
      9.0, 0.9, 11, 0.9, 'arcane', { physical: 1.25, sonic: 1.25 }, { mirror: true, evasion: 0.12 }, { kind: 'construct', drops: [{ item: 'mirrorGlass', chance: 0.25 }], hidden: 'Evasive. Copies one of your skills.' }),
    // The Archive of Endings
    lastWitness: E('lastWitness', 'The Last Witness', '📜', 'The only one left in a world the Devourer finished. It keeps the record of how it ended, and will not let you read it.',
      9.8, 0.98, 13, 1.0, 'holy', { arcane: 1.25 }, { echo: { any: true }, charge: { name: 'The Final Page', every: 4, windup: 2.2, mult: 5.5 } }, { kind: 'sapient', copy: { ability: 'lastChapter', analysis: 100 }, drops: [{ item: 'echoFragment', chance: 0.3 }], hidden: 'Carries an Echo rule. Interrupt the page.' }),
    // The Graveyard of Worlds
    worldHusk: E('worldHusk', 'World Husk', '🌑', 'The shell of a world after the Devourer was done with it. Something inside still remembers being hungry.',
      10.4, 1.04, 14, 1.1, 'arcane', { holy: 1.25, fire: 1.25 }, { hunger: true, regen: 0.003 }, { kind: 'construct', absorb: { mana: 600, conditions: [], grants: [{ ability: 'voidHunger', req: 40 }], items: { voidShard: [0, 1] } }, drops: [{ item: 'voidShard', chance: 0.25 }], hidden: 'In long fights the void eats your buffs.' }),
    hollowWalker: E('hollowWalker', 'Hollow Walker', '🚶', 'It walks out of the Graveyard every night and back in every morning. Nobody has seen its face, because it does not have one.',
      10.0, 1.0, 13, 1.0, 'arcane', { holy: 1.25, lightning: 1.25 }, { hunger: true, enrage: { below: 0.35, atkMult: 1.4, speedMult: 1.2 } }, { drops: [{ item: 'voidShard', chance: 0.3 }], hidden: 'Enrages. The void eats your buffs in long fights.' }),
    // The Hollow Throne
    hollowGuard: E('hollowGuard', 'Hollow Guard', '🛡', 'The Devourer\'s honour guard: Echoes that kneel, then copy whoever comes near the throne.',
      10.6, 1.06, 15, 1.1, 'arcane', { holy: 1.25 }, { echo: { any: true }, mirror: true, barrier: { minMult: 3 } }, { drops: [{ item: 'voidShard', chance: 0.3 }, { item: 'mirrorGlass', chance: 0.2 }], hidden: 'Barrier (×3 hit). Carries an Echo rule and copies a skill.' }),
    voidMaw: E('voidMaw', 'Void Maw', '👄', 'A mouth in the dark, with nothing around it.',
      12.8, 1.28, 13, 1.0, 'arcane', { holy: 1.25, fire: 1.25 }, { echo: { any: true }, drain: { pct: 0.12 } }, { drops: [{ item: 'voidShard', chance: 0.35 }], hidden: 'Carries an Echo rule. It heals by biting.' }),
    devourerThrone: E('devourerThrone', 'The Devourer', '🕳', 'Boss. You, from a world where nobody stopped you. It wears your loadout, your Stand, your Servant and your Path — and it is completely alone.',
      10, 1, 0, 1, 'arcane', {}, { devourer: { phase: 'throne' } }, { boss: true, kind: 'sapient', analysisRate: 2, xp: 1.6e7, essence: 1.2e8, drops: [{ item: 'voidShard', chance: 1, n: 4 }], hidden: 'An exact copy of you, without friends. Interrupt its copied skills to devour them back.' }),
    // The Empty Cave (secret)
    veldoraEcho: E('veldoraEcho', 'Veldora\'s Echo', '🐉', 'Where the seal used to be: a laugh, a storm and a voice that does not quite reach you. "So you came back after all. Kwahaha!"',
      10.8, 1.08, 15, 1.1, 'lightning', { holy: 1.25 }, { aura: { element: 'lightning', dps: 0.05 }, charge: { name: 'Storm Dragon\'s Roar', every: 4, windup: 2.2, mult: 6 } }, { kind: 'sapient', analysisRate: 4, copy: { ability: 'veldorasEcho', analysis: 100 }, hidden: 'A storm aura. Interrupt the roar.' }),
    firstSlimeEcho: E('firstSlimeEcho', 'A Small Blue Echo', '💧', 'A slime-shaped echo, bouncing on the spot where you woke up. It does not attack. Much.',
      8.4, 0.84, 10, 0.9, 'water', { fire: 1.25 }, { regen: 0.004 }, { kind: 'slime', drops: [{ item: 'echoFragment', chance: 0.4 }], hidden: 'It regenerates. It looks familiar.' }),
    // Raid enemies: The Devourer Unbound, Hunger Itself
    devourerUnbound1: E('devourerUnbound1', 'The Devourer Unbound: the Hollow', '🕳', 'It has eaten the multiverse. First it takes one of your skills away from you.', 10, 1, 0, 1, 'arcane', {}, { devourer: { phase: 'unbound1' } }, { raid: true, boss: true, kind: 'sapient', analysisRate: 1, xp: 1.8e7, essence: 1.4e8, absorb: null, hidden: 'Seals one of your loadout slots for the fight. Devour its copied skills back.' }),
    devourerUnbound2: E('devourerUnbound2', 'The Devourer Unbound: One Moment Behind', '🕳', 'It copies the build you had a moment ago, and it is racing to read you before you read it.', 10, 1, 0, 1, 'arcane', {}, { devourer: { phase: 'unbound2' } }, { raid: true, boss: true, kind: 'sapient', analysisRate: 1, xp: 1.8e7, essence: 1.4e8, absorb: null, hidden: 'Resists what you used a moment ago — change presets, modes or your Servant. Win the analysis race with Focus.' }),
    devourerUnbound3: E('devourerUnbound3', 'The Devourer Unbound: All of You', '🕳', 'Everything it took, it now uses at once. It is still alone. You are not.', 10, 1, 0, 1, 'arcane', {}, { devourer: { phase: 'unbound3' } }, { raid: true, boss: true, kind: 'sapient', analysisRate: 1, xp: 2.2e7, essence: 1.7e8, absorb: null, hidden: 'Your allies, pups and shadows hit 50% harder here.' }),
    hungerItself: E('hungerItself', 'Hunger Itself', '⚫', 'Not a person any more. Not a copy. The appetite that was left when the Devourer stopped.', 10, 1, 0, 1, 'arcane', {}, { devourer: { phase: 'hunger' } }, { raid: true, boss: true, kind: 'spirit', analysisRate: 1, xp: 3e7, essence: 2.4e8, absorb: null, hidden: 'Everything at once: a sealed slot, one moment behind, the analysis race, two Echo rules.' })
  });

  // Echoes of other worlds: one per Echo rule, built from a regular of that realm (its name, look, element and weaknesses; normalised stats).
  // The parade: echoes of earlier worlds' raid bosses, in order.
  const KEEP = ['charge', 'evasion', 'regen', 'onHit', 'enrage', 'counter', 'barrier', 'fearAura', 'drain', 'aura'];
  const traitsOf = (src, extra) => { const t = {}; for (const k of KEEP) if (src.traits[k]) t[k] = JSON.parse(JSON.stringify(src.traits[k]));
    if (t.charge) { delete t.charge.instantDeath; delete t.charge.timeStop; t.charge.mult = Math.min(t.charge.mult, 9); }
    if (t.evasion) t.evasion = Math.min(0.15, t.evasion); if (t.regen) t.regen = Math.min(0.004, t.regen); if (t.barrier) t.barrier.minMult = Math.min(3, t.barrier.minMult);
    return Object.assign(t, extra); };
  const ECHO_SOURCES = { muscles: 'lanceCrown', elinium: 'republicMage', blood: 'katanaMan', turboCurse: 'acroSilky', shadowGarden: 'cultAssassin', chantless: 'demonMage',
    deerLogic: 'tsunoda', cursedEnergy: 'eso', foolsWorld: 'jinGanis', weaknessBreak: 'srSilvermane', legendaryShield: 'karmaDog', prepared: 'deathKnight', learning: 'guiltylowe', jinki: 'raiderGrunt' };
  MD.data.betweenEchoes = {};
  for (const rule in ECHO_SOURCES) {
    const src = MD.data.enemies[ECHO_SOURCES[rule]], id = 'echo_' + rule, realm = ECHO_RULES[rule];
    MD.data.enemies[id] = E(id, 'Echo of ' + src.name, src.icon, 'An Echo out of ' + MD.data.realms[realm].name + ': ' + src.desc.replace(/\.$/, '') + ' — and it brought its world\'s rule with it.',
      10, 1, 13, Math.min(1.3, Math.max(0.85, src.interval || 1)), src.element, Object.assign({}, src.affinity), traitsOf(src, { echo: { rule } }),
      { kind: src.kind || 'spirit', echoOf: src.id, drops: [{ item: 'echoFragment', chance: 0.2 }, { item: 'voidShard', chance: 0.1 }], hidden: 'Brings ' + (MD.data.realms[realm].modifiers.find(m => m.id === rule) || {}).name + ' into the fight.' });
    MD.data.betweenEchoes[rule] = id;
  }
  // Tuned with the odds model (scratchpad parade.js): from about 4× at the start of the parade to 2× at the end, for a reference build that
  // beats the Voracity at 1.2×. The parade lets you recover fully before each champion (scripts/between.js).
  const PARADE_K = { orcLord: 1.35, dio: 1.09, angraMainyu: 1.47, orsted: 0.64, cellGamesCell: 0.9, makima: 0.68, sukunaBoss: 0.63, father: 0.74, srVoracity: 0.83 };
  const PARADE = Object.keys(PARADE_K);
  for (const b of PARADE) {
    const src = MD.data.enemies[b], k = PARADE_K[b];
    MD.data.enemies['parade_' + b] = E('parade_' + b, src.name + ' (Echo)', src.icon, 'The Parade of Ends: ' + src.desc, 10.4 * k, 1.04 * k, 16, Math.min(1.3, Math.max(0.9, src.interval || 1)), src.element, Object.assign({}, src.affinity),
      traitsOf(src, {}), { raid: true, boss: true, kind: src.kind || 'sapient', analysisRate: 2, xp: 1.2e7, essence: 9e7, absorb: null, echoOf: src.id, hidden: 'An echo of a raid boss you once beat. Weaker than the original was — but you have not fought it in a while.' });
  }

  // ---------- The realm ----------
  const Z = (id, name, desc, mult, pool, kills, boss, extra) => Object.assign({ id, name, desc, mult, pool: pool.map(([enemy, w]) => ({ enemy, w })), killsToClear: kills, boss: boss || null }, extra || {});
  const ECH = Object.keys(ECHO_SOURCES).map(r => 'echo_' + r);
  MD.data.realms.between = {
    id: 'between', name: 'The Space Between', order: 29, implemented: true, secret: true, finale: true,
    secretHint: 'Every world you finish leaves a crack behind. Finish them all — every one, even the hidden ones — and the cracks meet.',
    tagline: 'Every world you visited. And the one that ate the rest.',
    desc: 'The void between every world you have visited. Something has been eating worlds here: you — from a world where nobody stopped you. Great Sage has been very quiet about it.',
    unlock: [{ type: 'allRealms' }],
    modifiers: [{ id: 'echoes', name: 'Echoes', desc: 'Every enemy here is an Echo of another world and brings that world\'s rule into the fight — the Fool\'s World, Weakness Break, Muscles, Blood… Great Sage names the rule when the Echo appears. Your whole collection matters here.' }],
    zones: [
      Z('threshold', 'The Threshold', 'Torn pieces of the worlds you know, drifting together. Every Echo here brings one rule with it.', 10200, ECH.slice(0, 7).map(e => [e, 2]).concat([['wanderingEcho', 3]]), 400),
      Z('brokenMirrors', 'The Hall of Broken Mirrors', 'Every mirror shows you. Some of them step out. They take one of your skills with them.', 10350, [['mirrorSelf', 3], ['mirrorShard', 3], ['echo_muscles', 1], ['echo_elinium', 1]], 400),
      Z('archiveOfEndings', 'The Archive of Endings', 'The record of every world the Devourer won. An empty Tempest. A silent Express. Two rules at once.', 10900, ECH.slice(7).map(e => [e, 2]).concat([['lastWitness', 3]]), 420, null, { echoes: 2 }),
      Z('graveyardOfWorlds', 'The Graveyard of Worlds', 'Husks of eaten worlds. The longer a fight lasts here, the more the void eats of you.', 11600, [['worldHusk', 3], ['hollowWalker', 3], ['echo_blood', 1], ['echo_chantless', 1]], 420),
      Z('hollowThrone', 'The Hollow Throne', 'At the centre of everything, a throne made of nothing. Someone is sitting on it, and it has your face.', 11800, [['hollowGuard', 3], ['voidMaw', 3]], 440, 'devourerThrone'),
      Z('emptyCave', 'The Empty Cave', 'The cave where you woke up as a slime. Nobody is here. The seal is gone. Somebody is laughing anyway.', 11000, [['veldoraEcho', 2], ['firstSlimeEcho', 3]], 200, null,
        { secret: [{ type: 'analysis', enemy: 'mirrorSelf', value: 100 }], secretHint: 'In one of the mirrors, for a moment: a dark cave and a small blue slime. (Fully analyse your own Reflection.)' })
    ]
  };
  MD.data.realmOrder.push('between');
  MD.data.epSources.boss.devourerThrone = 60;

  // ---------- Raids ----------
  Object.assign(MD.data.raids, {
    paradeOfEnds: { id: 'paradeOfEnds', realm: 'between', name: 'The Parade of Ends', icon: '🎌',
      desc: 'Every world you saved sends one champion to the Space Between: an echo of a raid boss you once beat, one after another, in the order you met them. A lap of honour, and an exam.',
      unlock: [{ type: 'zoneCleared', realm: 'between', zone: 'graveyardOfWorlds' }], key: 'paradeBanner', mult: 10800,
      phases: PARADE.map(b => ({ name: MD.data.enemies[b].name + ' (Echo)', enemy: 'parade_' + b, waves: 1, briefing: 'An echo of ' + MD.data.enemies[b].name + '.' })),
      exclusive: { abilities: ['paradesMemory'], equipment: [] }, repeat: { items: { echoFragment: [5, 8], voidShard: [2, 3] }, fragments: 380 } },
    devourerUnbound: { id: 'devourerUnbound', realm: 'between', name: 'The Devourer Unbound', icon: '🕳',
      desc: 'The Devourer, after it has eaten the multiverse. Three phases: it takes a skill away; it fights the you of a moment ago while racing to read you; then it uses everything at once. It is alone. You are not.',
      unlock: [{ type: 'boss', enemy: 'devourerThrone' }, { type: 'raid', raid: 'paradeOfEnds' }], key: 'hollowKey', mult: 11200,
      phases: [
        { name: 'The Hollow', enemy: 'devourerUnbound1', waves: 1, briefing: 'It seals one of your loadout slots. Win the phase to take it back.' },
        { name: 'One Moment Behind', enemy: 'devourerUnbound2', waves: 1, briefing: 'It resists what you used a moment ago: switch presets, modes or your Servant. And use Focus — whoever reads the other first wins.' },
        { name: 'All of You', enemy: 'devourerUnbound3', waves: 1, briefing: 'Everything it took, at once. Your allies, pups and shadows hit 50% harder.' }],
      exclusive: { abilities: ['devourMultiverse'], equipment: [] }, repeat: { items: { voidShard: [4, 6], mirrorGlass: [2, 3] }, fragments: 420 } },
    hungerItself: { id: 'hungerItself', realm: 'between', name: 'Hunger Itself', icon: '⚫',
      desc: 'Optional, and the very last thing. The appetite that was left over. No reward but the knowledge that you stopped it — and a title.',
      unlock: [{ type: 'raid', raid: 'devourerUnbound' }, { type: 'achievementsAll' }], key: 'lastBite', mult: 12000,
      phases: [{ name: 'Hunger Itself', enemy: 'hungerItself', waves: 1, briefing: 'Everything at once: a sealed slot, one moment behind, the analysis race and two Echo rules.' }],
      exclusive: { abilities: [], equipment: [] }, repeat: { items: { voidShard: [3, 5] }, fragments: 300 } }
  });

  MD.data.dungeons.insideStomach = { id: 'insideStomach', realm: 'between', name: 'Inside the Stomach', icon: '🫧',
    desc: 'Predator\'s stomach, from the inside. Everything you ever absorbed is here — every world\'s Echo floats past. You are not the guest here. You are the host.',
    unlock: [{ type: 'zoneCleared', realm: 'between', zone: 'brokenMirrors' }], baseMult: 10300, growth: 1.05, relic: 'stomachKey', pool: ECH.concat(['wanderingEcho', 'mirrorShard', 'worldHusk']),
    secret: { floor: 40, ability: 'imaginarySpace', hint: 'A shelf in the dark, stacked with things you ate and forgot. One of them is a room.' },
    deep: { floor: 100, equip: 'firstSlime', hint: 'At the very bottom, something small and blue that says nothing at all.' } };

  Object.assign(MD.data.equipment, {
    hollowCrown: { id: 'hollowCrown', name: 'Hollow Crown', slot: 'accessory', rarity: 'god', realm: 'between', source: 'craft',
      desc: 'The Devourer\'s crown, remade from Void Shards. It feeds on rules: +10% ATK, HP, DEF and damage for every Echo rule in the fight.', mods: { atkPct: 0.2, luck: 6 } },
    mirrorMail: { id: 'mirrorMail', name: 'Mirror Mail', slot: 'armor', rarity: 'legend', realm: 'between', source: 'craft',
      desc: 'Armour of polished Mirror Glass. Whatever hits it sees itself, and hesitates.', mods: { hpPct: 0.45, defPct: 0.25, chargeReduce: 0.08 } },
    stomachKey: { id: 'stomachKey', name: 'The Stomach\'s Key', slot: 'artifact', rarity: 'legend', realm: 'between', source: 'dungeon', dungeonOnly: 'insideStomach',
      desc: 'Dungeon relic (Inside the Stomach). The host keeps the key: +25% materials, and the stomach\'s guests hit you a little less.', mods: { materialPct: 0.25, dmgPct: 0.1, enemyAtkReduce: 0.05 } },
    firstSlime: { id: 'firstSlime', name: 'The First Slime', slot: 'artifact', rarity: 'god', realm: 'between', source: 'dungeon', dungeonOnly: 'insideStomach',
      desc: 'Dungeon secret (Inside the Stomach, floor 100). A small blue slime. It says nothing at all, and does a lot: +3% ATK, HP, DEF and damage for every unique-skill evolution you have reached (Great Sage and Predator).', mods: { regenPct: 0.003 } }
  });
  Object.assign(MD.data.recipes, {
    paradeBanner: { out: { item: 'paradeBanner' }, cost: { echoFragment: 24, voidShard: 8, essence: 8e13 }, discover: [{ type: 'zoneCleared', realm: 'between', zone: 'graveyardOfWorlds' }] },
    hollowKey: { out: { item: 'hollowKey' }, cost: { voidShard: 24, mirrorGlass: 12, essence: 1e14 }, discover: [{ type: 'raid', raid: 'paradeOfEnds' }] },
    lastBite: { out: { item: 'lastBite' }, cost: { voidShard: 30, echoFragment: 30, mirrorGlass: 10, essence: 1.5e14 }, discover: [{ type: 'raid', raid: 'devourerUnbound' }] },
    hollowCrown: { out: { equip: 'hollowCrown' }, cost: { voidShard: 40, mirrorGlass: 20, echoFragment: 20, essence: 1.2e19 }, discover: [{ type: 'boss', enemy: 'devourerThrone' }] },
    mirrorMail: { out: { equip: 'mirrorMail' }, cost: { mirrorGlass: 24, voidShard: 6, essence: 7e18 }, discover: [{ type: 'realm', realm: 'between' }] }
  });
  Object.assign(MD.data.upgrades, {
    voidTempering: { id: 'voidTempering', name: 'Void Tempering', group: 'material', realm: 'between', desc: 'Quench yourself in nothing. It hurts, and it works.',
      cost: { item: 'voidShard', base: 4, growth: 1.4 }, perLevel: { atkPct: 0.015, hpPct: 0.01 }, maxLevel: 15 },
    mirrorPolish: { id: 'mirrorPolish', name: 'Mirror Polish', group: 'material', realm: 'between', desc: 'Polish the glass until the reflections cannot quite hold on to you: mirrors copy your skills 3% weaker per level.',
      cost: { item: 'mirrorGlass', base: 3, growth: 1.4 }, perLevel: { enemyAtkReduce: 0.003 }, maxLevel: 15 }
  });
  Object.assign(MD.data.research, {
    echoReading: { id: 'echoReading', name: 'Echo Reading', group: 'realm', realm: 'between', sage: 30, cost: 1.6e11, time: 3600, req: ['trailblazing'], needs: [{ type: 'realm', realm: 'between' }], mods: { analysisPct: 0.2 },
      desc: 'Great Sage reads the Echoes before they finish speaking: Echoes take +15% damage from you, and +20% analysis speed everywhere.' },
    devourerStudy: { id: 'devourerStudy', name: 'Know Thyself', group: 'repeat', realm: 'between', sage: 30, cost: 1.7e11, time: 2400, req: ['echoReading'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { dmgPct: 0.02, hpPct: 0.02 },
      desc: 'Repeatable. Study the one enemy you know best: +2% damage and +2% max HP per level.' }
  });
  MD.data.techNodes.voidEngine = { name: 'Void Engine', icon: '🕳', tier: 3, realms: ['between', 'starrail', 'akashic'], req: ['magisteelAlloy'], min: 300,
    cost: { research: 1.6e11, essence: 8e18, voidShard: 30, magisteelAlloy: 40 }, out: { mods: { dmgPct: 0.06, hpPct: 0.06, offlineEffAdd: 0.05 } },
    desc: 'An engine that runs on the space between things. The dwarves will not stand near it, but they built it. Permanent.' };
  MD.data.caravanRoutes.between = { name: 'The Space Between', icon: '🕳', min: 320, risk: 0.35, danger: 'an Echo that wants your cargo and does not remember why' };
  for (const it of ['voidShard', 'mirrorGlass', 'echoFragment']) MD.data.tradeGoods[it] = { realm: 'between', base: 4e17 };
  Object.assign(MD.data.ingredients, { echoFragment: 'arcane', voidShard: 'cursed' });
  Object.assign(MD.data.statuses, {
    mirrorGuard: { name: 'Mirror Guard', icon: '🪞', desc: 'The next charged attack aimed at you is reflected back.' },
    imaginary: { name: 'Imaginary Space', icon: '🫧', desc: '30% of every hit is stored, then released at once.' }
  });

  // Skill evolution and a cross-realm synergy (with Predator)
  MD.data.skillEvolutions.mirrorGuard = { name: 'Mirror Guard: Infinite Reflection', rarity: 'ultimate', ep: 6,
    description: 'A mirror facing a mirror: the next two charged attacks aimed at you within 6 seconds are reflected back, twice as hard.',
    active: { kind: 'status', cost: 26, cooldown: 14, mult: 1, element: 'arcane', statuses: [], selfStatuses: [{ id: 'mirrorGuard', dur: 6, power: 2 }], tags: ['ward'] },
    passive: { chargeReduce: 0.05 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 1.5e22, growth: 1.6, maxLevel: 10 } };
  MD.data.synergies.endlessAppetite = { name: 'Endless Appetite', pair: ['devourMultiverse', 'voidHunger'], need: 8,
    desc: 'The void\'s hunger and Predator\'s last form agree on everything: +12% damage and +8% lifesteal.', mods: { dmgPct: 0.12, lifesteal: 0.08 } };

  // Profile emblems (experimental): the realm's (a cracked mirror) and Hungerless (half slime, half void)
  const K = '#141022';
  Object.assign(MD.data.avatars, {
    between: { name: 'Cracked Mirror', realm: 'between', pal: { k: K, s: '#c7cbe0', w: '#ffffff', v: '#3a2a66', p: '#a46bff' }, px: [
      '................', '....kkkkkkkk....', '...kssssssssk...', '..kssswssssssk..', '..ksssw.pssssk..', '..kssssw.psssk..', '..ksssssw.pssk..', '..kssssspw.ssk..',
      '..ksssspvvw.sk..', '..ksssspv.ksssk.', '..kssspv..kssk..', '..ksspv....ssk..', '...kpv....ssk...', '....kkkkkkkk....', '......kkkk......', '................'] },
    hungerless: { name: 'Hungerless', realm: null, achievement: 'hungerItself', secretRealm: 'between', pal: { k: K, b: '#46b7ff', c: '#bfe7ff', w: '#ffffff', v: '#1a1030', p: '#a46bff' }, px: [
      '................', '.......kkk......', '.....kkbbbkkk...', '....kbbbbbvvvk..', '...kbcwbbbvvpvk.', '...kbwkbbbvkvvk.', '..kbbbbbbbvvvvvk', '..kbbbbbbvvpvvvk',
      '..kbbkbbbvvvkvvk', '..kbbbkkbvvkvvvk', '...kbbbbbvvvvvk.', '....kkbbbvvvkk..', '......kkkkkk....', '................', '................', '................'] }
  });
})(window.MD);

/* data/starrail.js — the secret realm Honkai: Star Rail (pure data). Lore: HoYoverse's game (researched Dec 2026: Fandom wiki,
   TV Tropes recap, Icy Veins, Game8, Noisy Pixel). The Astral Express travels the Star Rail between worlds, following the Path of the
   Trailblaze. Its newest passenger, the Trailblazer, carries a Stellaron. Six arcs, in order:
   Herta Space Station (the Antimatter Legion's attack, the Doomsday Beast) · Jarilo-VI (Belobog under the Eternal Freeze; Cocolia, the
   Supreme Guardian, deceived by the Stellaron; Everwinter Hill) · the Xianzhou Luofu (Starskiff Haven, the Alchemy Commission,
   Scalegorge Waterscape; Phantylia the Undying, a Lord Ravager posing as Tingyun) · Penacony (the Dreamscape, the Golden Hour, the
   Dreamjolt Troupe; Sunday's Charmony — "Harmonious Choir: The Great Septimus") · Amphoreus (Okhema, Castrum Kremnos, the Black Tide;
   the simulated world inside Irontomb, Lord Ravager of Nanook) · Planarcadia (Aha's arcade world of Elation: Duomension City, Graphia
   Academy, Dovebrook District and the Synwish Syndicate, the Phantasmoon Games; the finale aboard the Starfroster against the Voracity,
   v4.7, Nov 2026). Enemy names are the game's; their weaknesses map onto this game's elements: Ice → water, Wind → sonic,
   Quantum → arcane, Imaginary → holy (Physical, Fire and Lightning stay).
   Realm rule Weakness Break (scripts/starrail.js): enemies have Toughness that only their weak elements wear down; breaking it stuns
   them and they take more damage. The nine playable Paths are walked one at a time (an Aeon's blessing everywhere). Silver Wolf
   LV.999's Divine Protection "God Mode" is the strongest there is. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  const W = (...els) => { const a = {}; for (const e of els) a[e] = 1.25; return a; }; // weaknesses (affinity > 1 wears Toughness down)

  MD.data.starrailConfig = {
    toughness: 100, basicHit: 10, abilityHit: 25, breakStun: 2.5, brokenFor: 6, brokenDmg: 0.25,
    // The nine playable Paths: walked one at a time; the Aeon's blessing applies everywhere. `from`: the raid that lights it (Destruction: the Trailblazer's first)
    paths: {
      destruction: { name: 'Destruction', aeon: 'Nanook', icon: '💥', from: null, mods: { atkPct: 0.18, dmgTakenPct: 0.06 }, text: '+18% ATK, but +6% damage taken' },
      erudition: { name: 'Erudition', aeon: 'Nous', icon: '📐', from: 'antimatterLegion', mods: { abilityDmgPct: 0.2, analysisPct: 0.3 }, text: '+20% ability damage, +30% analysis speed' },
      preservation: { name: 'Preservation', aeon: 'Qlipoth', icon: '🛡', from: 'motherOfDeception', mods: { defPct: 0.25, hpPct: 0.1 }, text: '+25% DEF, +10% max HP' },
      hunt: { name: 'The Hunt', aeon: 'Lan', icon: '🏹', from: 'ambrosialArbor', mods: { crit: 0.1, bossDmgPct: 0.2 }, text: '+10% critical chance, +20% damage to bosses' },
      abundance: { name: 'Abundance', aeon: 'Yaoshi', icon: '🌿', from: 'ambrosialArbor', mods: { regenPct: 0.006, lifesteal: 0.03 }, text: 'regenerate 0.6% max HP per second, +3% lifesteal' },
      harmony: { name: 'Harmony', aeon: 'Xipe', icon: '🎶', from: 'harmoniousChoir', mods: { allyDmgPct: 0.3, dmgPct: 0.06 }, text: 'allies, shadows and pups +30% damage, you +6%' },
      nihility: { name: 'Nihility', aeon: 'IX', icon: '🕳', from: 'harmoniousChoir', mods: { enemyAtkReduce: 0.1, stunDurPct: 0.2 }, text: 'enemies deal 10% less, your stuns last 20% longer' },
      remembrance: { name: 'Remembrance', aeon: 'Fuli', icon: '🪞', from: 'irontomb', mods: { xpPct: 0.2, masteryPct: 0.2 }, text: '+20% XP, +20% mastery gained' },
      elation: { name: 'Elation', aeon: 'Aha', icon: '🎭', from: 'voracity', mods: { luck: 15, critMult: 0.3 }, text: '+15 luck, +0.3× critical damage — Aha laughs' }
    },
    godMode: { achievements: true, floor: 100 }, // Silver Wolf LV.999: every Star Rail achievement and floor 100 of the Simulated Universe
    ahaFavourite: { dmgPct: 0.1, luck: 10, critMult: 0.2, text: 'God Mode on the Path of Elation: +10% damage, +10 luck, +0.2× critical damage — Aha\'s favourite player' },
    /* Castorice's Mooncocoon: a killing blow wraps you in a cocoon and you get back up at full HP, once every `cooldown` seconds of play
       (−`perLevel` per level above 1, never below `min`). Its own timer, separate from the Resurrection Bracelet. Castorice finds you when
       you fall in Amphoreus after the Irontomb raid (`zones`). */
    castorice: { cooldown: 600, perLevel: 30, min: 330, hp: 1, zones: ['okhema', 'castrumKremnos', 'blackTideShore'], raid: 'irontomb', achieve: 25 }
  };

  Object.assign(MD.data.items, {
    astralTicket: { id: 'astralTicket', name: 'Astral Express Ticket', icon: '🎫', desc: 'A ticket punched by a very small, very serious conductor. "This train is going somewhere new." (Carry one.)' },
    antimatterShard: { id: 'antimatterShard', name: 'Antimatter Shard', icon: '🟣', desc: 'Left behind when a Voidranger breaks apart. It hums the way the Doomsday Beast did.' },
    geomarrow: { id: 'geomarrow', name: 'Geomarrow', icon: '🟠', desc: 'Jarilo-VI\'s warm ore. Belobog lives on it — the underworld digs it, the overworld burns it.' },
    dreamflux: { id: 'dreamflux', name: 'Dreamflux Bubble', icon: '🫧', desc: 'A drop of Penacony\'s Dreamscape. Pop it and you remember a party you never went to.' },
    coreflame: { id: 'coreflame', name: 'Coreflame', icon: '🔥', desc: 'Amphoreus\'s sacred fire, carried by the Chrysos Heirs. Twelve flames, one return.' },
    pixcoin: { id: 'pixcoin', name: 'Pixcoin', icon: '🪙', desc: 'Planarcadia\'s arcade token. Aha insists it is worth exactly one laugh.' },
    hertaPass: { id: 'hertaPass', name: 'Herta Space Station Pass', icon: '🛰', desc: 'Raid key: clearance to the station\'s sealed zones. Signed by a puppet. Consumed on entry.' },
    belobogWrit: { id: 'belobogWrit', name: 'Writ of the Supreme Guardian', icon: '❄', desc: 'Raid key: an audience with Belobog\'s Supreme Guardian. She has been expecting you. Consumed on entry.' },
    jadeTalisman: { id: 'jadeTalisman', name: 'Cloud Knights Jade Talisman', icon: '🟢', desc: 'Raid key: the way to the Ambrosial Arbor, where the Luofu\'s oldest tree grows. Consumed on entry.' },
    dreamTicket: { id: 'dreamTicket', name: 'Charmony Festival Invitation', icon: '🎟', desc: 'Raid key: the Family\'s Charmony Festival. Everyone is invited to the perfect dream. Consumed on entry.' },
    titanKeystone: { id: 'titanKeystone', name: 'Titan Keystone', icon: '🗿', desc: 'Raid key: the last Coreflame\'s path to what lies under Amphoreus. Consumed on entry.' },
    starfrosterCake: { id: 'starfrosterCake', name: 'Starfroster Boarding Slice', icon: '🍰', desc: 'Raid key: a slice of a cake-shaped ship. Aha baked it to lure something very hungry. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    voidRend: base({ id: 'voidRend', name: 'Void Rend', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'A Voidranger: Reaver\'s scything blade, copied mid-swing. The Antimatter Legion does not ask; neither do you.',
      source: { type: 'copy', enemy: 'srReaver' }, active: { kind: 'damage', cost: 26, cooldown: 7, mult: 4.2, hits: 2, pierce: 0.3, element: 'physical', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Physical-weak enemies'], restrictions: [] }),
    automatonCore: base({ id: 'automatonCore', name: 'Automaton Core', rarity: 'intrinsic', category: 'passive', element: null,
      description: 'The servo heart of a Belobog Automaton Hound, absorbed. It never gets tired, and now neither do your legs.',
      source: { type: 'absorb', enemy: 'srHound' }, active: null, passive: { speedPct: 0.1, resist: { water: 0.2 } }, slottable: false,
      upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    shapeShift: base({ id: 'shapeShift', name: 'Abundance\'s Shapeshift', rarity: 'unique', category: 'physical', element: 'sonic',
      description: 'A Disciple of Sanctus Medicus grows claws from the Abundance it begged for. Copied — the claws, not the begging.',
      source: { type: 'copy', enemy: 'srShifter' }, active: { kind: 'damage', cost: 30, cooldown: 9, mult: 5.6, element: 'sonic', statuses: [{ id: 'weaken', dur: 6 }], tags: [] },
      passive: { regenPct: 0.002 }, slottable: true, upgrade: { base: 2.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Sonic-weak enemies'], restrictions: [] }),
    dreamBubble: base({ id: 'dreamBubble', name: 'Dream Bubble', rarity: 'extra', category: 'control', element: 'holy',
      description: 'A Dreamjolt Troupe Bubble Hound\'s trick, copied: wrap the enemy in a dream it does not want to leave.',
      source: { type: 'copy', enemy: 'srBubbleHound' }, active: { kind: 'status', cost: 22, cooldown: 12, mult: 1.2, element: 'holy', statuses: [{ id: 'stun', dur: 2.2 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 2.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    blackTideHunger: base({ id: 'blackTideHunger', name: 'Black Tide Hunger', rarity: 'unique', category: 'passive', element: null,
      description: 'The Black Tide eats Amphoreus a little at a time. Absorbed from a Corroded Daemon — the hunger came with it.',
      source: { type: 'absorb', enemy: 'srDaemon' }, active: null, passive: { lifesteal: 0.04, atkPct: 0.08 }, slottable: false,
      upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    canvasColor: base({ id: 'canvasColor', name: 'Canvas of Colour', rarity: 'unique', category: 'magical', element: 'arcane',
      description: 'A Canvas Peacock paints itself in whatever colour hurts you. Copied: you paint the enemy in whatever colour hurts it — every element counts as its weakness for a while.',
      source: { type: 'copy', enemy: 'srPeacock' }, active: { kind: 'damage', cost: 28, cooldown: 14, mult: 3.4, element: 'arcane', statuses: [], tags: ['implant'] },
      passive: null, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Enemies with odd weaknesses'], restrictions: [] }),
    kafkaStrings: base({ id: 'kafkaStrings', name: 'Kafka\'s Strings', rarity: 'unique', category: 'magical', element: 'lightning',
      description: 'The Stellaron Hunter\'s shock, copied while she was busy following Elio\'s script. "Listen." The strings tighten.',
      source: { type: 'copy', enemy: 'srKafka' }, active: { kind: 'damage', cost: 32, cooldown: 10, mult: 3, element: 'lightning', statuses: [{ id: 'burn', dur: 8, power: 0.9 }], tags: [] },
      passive: { stunDurPct: 0.1 }, slottable: true, upgrade: { base: 4e13, growth: 1.6, maxLevel: 10 }, counters: ['Long fights (damage over time)'], restrictions: [] }),
    allowChanges: base({ id: 'allowChanges', name: 'Allow Changes?', rarity: 'unique', category: 'control', element: 'holy',
      description: 'Silver Wolf hacks reality like a game save: she implants a weakness and breaks the enemy\'s armour. Copied. Do not ask how.',
      source: { type: 'copy', enemy: 'srSilverWolf' }, active: { kind: 'status', cost: 24, cooldown: 12, mult: 1.6, element: 'holy', statuses: [{ id: 'armorBreak', dur: 8 }], tags: ['implant'] },
      passive: { luck: 6 }, slottable: true, upgrade: { base: 4e13, growth: 1.6, maxLevel: 10 }, counters: ['Armoured enemies', 'Enemies with no weakness'], restrictions: [] }),
    // Raid-exclusive: one signature per arc
    stardustAce: base({ id: 'stardustAce', name: 'Stardust Ace', rarity: 'ultimate', category: 'physical', element: 'physical',
      description: 'Raid-exclusive (Herta Space Station). The Trailblazer\'s first Path: Destruction, a Stellaron and a baseball bat. "Home run."',
      source: { type: 'raid', raid: 'antimatterLegion' }, active: { kind: 'damage', cost: 40, cooldown: 16, mult: 9.5, pierce: 0.5, element: 'physical', statuses: [{ id: 'stun', dur: 1 }], tags: ['burst', 'interrupt'] },
      passive: { atkPct: 0.06 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive'] }),
    warFlamingLance: base({ id: 'warFlamingLance', name: 'War-Flaming Lance', rarity: 'ultimate', category: 'defensive', element: 'fire',
      description: 'Raid-exclusive (Jarilo-VI). The Trailblazer\'s Preservation: a lance of fire that is also a wall. Belobog remembers who held the line.',
      source: { type: 'raid', raid: 'motherOfDeception' }, active: { kind: 'damage', cost: 36, cooldown: 14, mult: 6, element: 'fire', statuses: [], selfStatuses: [{ id: 'evade', dur: 6 }], tags: [] },
      passive: { defPct: 0.12 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Charged attacks (a ward)'], restrictions: ['Raid-exclusive'] }),
    azureAqua: base({ id: 'azureAqua', name: 'Azure\'s Aqua Ablutes All', rarity: 'ultimate', category: 'magical', element: 'water',
      description: 'Raid-exclusive (the Xianzhou Luofu). Imbibitor Lunae\'s ultimate: the Vidyadhara High Elder\'s water, in three rising strikes.',
      source: { type: 'raid', raid: 'ambrosialArbor' }, active: { kind: 'damage', cost: 44, cooldown: 18, mult: 4.4, hits: 3, pierce: 0.4, element: 'water', statuses: [], tags: ['burst'] },
      passive: { critMult: 0.15 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive'] }),
    voxHarmonique: base({ id: 'voxHarmonique', name: 'Vox Harmonique, Opus Cosmique', rarity: 'ultimate', category: 'passive', element: null,
      description: 'Raid-exclusive (Penacony). Robin\'s song: while it plays, everyone fights in tempo. Your allies, shadows and pups hit much harder.',
      source: { type: 'raid', raid: 'harmoniousChoir' }, active: null, passive: { allyDmgPct: 0.25, speedPct: 0.08, dmgPct: 0.06 }, slottable: false,
      upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Raid-exclusive'] }),
    memosprite: base({ id: 'memosprite', name: 'Mem, the Memosprite', rarity: 'ultimate', category: 'passive', element: null,
      description: 'Raid-exclusive (Amphoreus). The Trailblazer\'s Remembrance gave a memory a body. Mem tags along, remembers everything you learn and charges back in.',
      source: { type: 'raid', raid: 'irontomb' }, active: null, passive: { xpPct: 0.15, analysisPct: 0.25, allyDmgPct: 0.15 }, slottable: false,
      upgrade: { base: 6e13, growth: 1.7, maxLevel: 10 }, counters: [], restrictions: ['Raid-exclusive'] }),
    ahaInstant: base({ id: 'ahaInstant', name: 'Aha Instant', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive (Planarcadia). The Aeon of Elation steps into the turn order to laugh. Everything after that is funnier — for you.',
      source: { type: 'raid', raid: 'voracity' }, active: { kind: 'damage', cost: 46, cooldown: 20, mult: 1.6, hits: 8, element: 'arcane', statuses: [{ id: 'stun', dur: 1.2 }], tags: ['burst', 'interrupt'] },
      passive: { luck: 10, critMult: 0.2 }, slottable: true, upgrade: { base: 8e13, growth: 1.7, maxLevel: 10 }, counters: ['Everything that takes itself too seriously'], restrictions: ['Raid-exclusive'] }),
    // Dungeon secret (The Simulated Universe, floor 40)
    hertaMagic: base({ id: 'hertaMagic', name: 'It\'s Magic, I Added Some Magic', rarity: 'ultimate', category: 'magical', element: 'water', dungeonOnly: 'simulatedUniverse',
      description: 'Dungeon secret (The Simulated Universe, floor 40). Madam Herta\'s ultimate — she did not explain it, because you would not understand it. Spin.',
      source: { type: 'dungeon', dungeon: 'simulatedUniverse' }, active: { kind: 'damage', cost: 38, cooldown: 15, mult: 2.1, hits: 4, element: 'water', statuses: [{ id: 'slow', dur: 4 }], tags: ['burst'] },
      passive: { abilityDmgPct: 0.06 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Groups'], restrictions: ['Dungeon secret'] }),
    // Castorice (Amphoreus): found by falling there after the Irontomb raid
    castorice: base({ id: 'castorice', name: 'Castorice: Mooncocoon', rarity: 'ultimate', category: 'passive', element: null,
      description: 'The Chrysos Heir of Death, the Maiden of Aidonia, whose touch no living thing survives — so she holds you without touching. When a blow would kill you, a Mooncocoon closes around you and you get back up at full HP. Once every 10 minutes of play (30 s shorter per level, 5.5 minutes at level 10). Its own timer: it works alongside the Resurrection Bracelet.',
      source: { type: 'castorice' }, hiddenUntilOwned: true, active: null, passive: { hpPct: 0.08 }, slottable: false,
      upgrade: { base: 6e13, growth: 1.7, maxLevel: 10 }, counters: ['Killing blows'], restrictions: ['Fall in Amphoreus after the Irontomb raid'] }),
    // The strongest Divine Protection
    silverWolf999: { id: 'silverWolf999', name: 'Silver Wolf LV.999: God Mode', rarity: 'protection', category: 'passive', element: null,
      description: 'Divine Protection — the strongest there is. An invincible player who has cleared the universe and unlocked every achievement came back for one more run, and decided you were on her team. God Mode: crowd control does nothing to you, every hit you land counts as a weakness (Weakness Break follows you into every world), and the numbers are simply higher. "Trust me, this is tier 0."',
      source: { type: 'godMode' }, active: null, passive: { atkPct: 0.3, crit: 0.1, critMult: 0.8, accuracy: 0.2, dmgPct: 0.15, bossDmgPct: 0.3 }, slottable: false,
      scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 8e13, growth: 1.6, maxLevel: 10 }, counters: [], synergies: [],
      restrictions: ['Earn every Honkai: Star Rail achievement and reach floor 100 of the Simulated Universe'], evolutionBranches: [] }
  });

  const E = (id, name, icon, desc, hp, atk, def, interval, element, aff, traits, extra) => Object.assign({ id, name, kind: 'sapient', icon, desc, hp, atk, def, interval, element,
    xp: 160000, essence: 270000, affinity: aff, traits, analysisRate: 9, absorb: NEVER('It is not from this universe\'s food chain.') }, extra || {});
  const X = (o, xpm) => { o.xp = Math.round(o.xp * xpm); o.essence = Math.round(o.essence * xpm); return o; };
  Object.assign(MD.data.enemies, {
    // Herta Space Station
    srReaver: E('srReaver', 'Voidranger: Reaver', '🗡', 'A blade-armed soldier of the Antimatter Legion. It came for the Stellaron; the station was in the way.',
      9.2, 0.92, 11, 1.0, 'physical', W('physical', 'lightning'), { charge: { name: 'Hunting Blade', every: 3, windup: 1.7, mult: 3.8 } }, { kind: 'construct', copy: { ability: 'voidRend', analysis: 100 }, drops: [{ item: 'antimatterShard', chance: 0.25 }], hidden: 'Weak to physical and lightning. Interrupt the blade.' }),
    srFlamespawn: E('srFlamespawn', 'Flamespawn', '🔥', 'A spark of the Fragmentum, burning in a corridor that should not be on fire.',
      8.4, 0.84, 9, 0.9, 'fire', W('physical', 'water'), { onHit: { status: 'burn', chance: 0.3, dur: 4, power: 0.25 } }, { kind: 'spirit', absorb: { mana: 400, conditions: [], grants: [], items: { antimatterShard: [0, 1] } }, hidden: 'Burns. Weak to physical and water.' }),
    srDistorter: E('srDistorter', 'Voidranger: Distorter', '🌀', 'Bends space around itself and walks out of the bend behind you.',
      9.6, 0.96, 11, 1.0, 'arcane', W('lightning', 'holy'), { evasion: 0.12 }, { kind: 'construct', drops: [{ item: 'antimatterShard', chance: 0.3 }], hidden: 'Evasive. Weak to lightning and holy.' }),
    srFrostspawn: E('srFrostspawn', 'Frostspawn', '❄', 'The Fragmentum\'s cold, given a body and an attitude.',
      9, 0.9, 10, 1.0, 'water', W('fire', 'physical'), { onHit: { status: 'slow', chance: 0.25, dur: 3 } }, { kind: 'spirit', hidden: 'Slows you. Weak to fire and physical.' }),
    // Jarilo-VI
    srSilvermane: X(E('srSilvermane', 'Silvermane Soldier', '🛡', 'Belobog\'s guard, loyal to the Supreme Guardian, freezing in the plains.',
      9.4, 0.94, 12, 1.0, 'physical', W('fire', 'sonic'), { charge: { name: 'Shield Bash', every: 3, windup: 1.6, mult: 3.6 } }, { drops: [{ item: 'geomarrow', chance: 0.2 }], hidden: 'Weak to fire and sonic.' }), 1.03),
    srHound: X(E('srHound', 'Automaton Hound', '🐺', 'A clockwork dog of the old Architects. It still guards a city that forgot it.',
      8.6, 0.86, 10, 0.85, 'lightning', W('lightning', 'physical'), { evasion: 0.1 }, { kind: 'construct', absorb: { mana: 450, conditions: [], grants: [{ ability: 'automatonCore', req: 30 }], items: { geomarrow: [0, 1] } }, hidden: 'Fast. Weak to lightning and physical.' }), 1.03),
    srVagrant: X(E('srVagrant', 'Vagrant', '🧊', 'A Fragmentum creature that walked out of the snow and kept walking.',
      9.8, 0.98, 11, 1.1, 'water', W('fire', 'lightning'), { regen: 0.003 }, { kind: 'spirit', drops: [{ item: 'geomarrow', chance: 0.25 }], hidden: 'Regenerates. Weak to fire and lightning.' }), 1.05),
    srCannoneer: X(E('srCannoneer', 'Silvermane Cannoneer', '💣', 'A Silvermane with a cannon and too much faith in the Guardian\'s orders.',
      9.1, 0.91, 12, 1.1, 'fire', W('holy', 'sonic'), { charge: { name: 'Frost Shell', every: 3, windup: 2, mult: 4.2 } }, { drops: [{ item: 'geomarrow', chance: 0.3 }], hidden: 'Interrupt the shell. Weak to holy and sonic.' }), 1.05),
    srGrizzly: X(E('srGrizzly', 'Automaton Grizzly', '🐻', 'An Architect war machine, three times your height, with a missile pod where its patience should be.',
      10.6, 1.06, 13, 1.2, 'physical', W('sonic', 'holy'), { barrier: { minMult: 3 }, charge: { name: 'Missile Barrage', every: 4, windup: 2.2, mult: 5.6 } }, { kind: 'construct', drops: [{ item: 'geomarrow', chance: 0.4, n: 2 }], hidden: 'Barrier (×3 hit). Weak to sonic and holy.' }), 1.08),
    srIceSpace: X(E('srIceSpace', 'Ice Out of Space', '🌨', 'The Stellaron\'s cold, made solid on Everwinter Hill.',
      9.7, 0.97, 11, 1.0, 'water', W('fire', 'physical'), { aura: { element: 'water', dps: 0.05 } }, { kind: 'spirit', hidden: 'A freezing aura. Weak to fire and physical.' }), 1.08),
    // The Xianzhou Luofu
    srMaraSoldier: X(E('srMaraSoldier', 'Mara-Struck Soldier', '⚔', 'A Cloud Knight whose long life turned against him. The mara took the rest.',
      9.6, 0.96, 12, 1.0, 'sonic', W('fire', 'holy'), { enrage: { below: 0.35, atkMult: 1.4, speedMult: 1.2 } }, { drops: [{ item: 'antimatterShard', chance: 0.15 }], hidden: 'Enrages below 35%. Weak to fire and holy.' }), 1.11),
    srGatekeeper: X(E('srGatekeeper', 'Aurumaton Gatekeeper', '🗿', 'A golden guardian of the Luofu. It does not move from the gate, and you do not get through it.',
      11, 1.1, 14, 1.2, 'physical', W('lightning', 'holy'), { barrier: { minMult: 3 } }, { kind: 'construct', hidden: 'Barrier (×3 hit). Weak to lightning and holy.' }), 1.11),
    srAlchemist: X(E('srAlchemist', 'Internal Alchemist', '⚗', 'A Disciple of Sanctus Medicus who brews immortality and drinks the side effects.',
      8.9, 0.89, 10, 1.0, 'arcane', W('holy', 'arcane'), { regen: 0.004, onHit: { status: 'poison', chance: 0.3, dur: 5, power: 0.3 } }, { hidden: 'Poisons and regenerates. Weak to holy and arcane.' }), 1.13),
    srShifter: X(E('srShifter', 'Shape Shifter', '🦌', 'A Disciple of Sanctus Medicus who prayed to Abundance and got antlers, claws and an appetite.',
      10.4, 1.04, 12, 1.1, 'sonic', W('fire', 'sonic'), { charge: { name: 'Abundant Lunge', every: 3, windup: 1.8, mult: 4.6 } }, { kind: 'beast', copy: { ability: 'shapeShift', analysis: 100 }, hidden: 'Interrupt the lunge. Weak to fire and sonic.' }), 1.13),
    srEnvoy: X(E('srEnvoy', 'Aurumaton Spectral Envoy', '👻', 'A ghostly aurumaton drifting over Scalegorge\'s water, delivering messages from the dead.',
      9.3, 0.93, 11, 0.95, 'water', W('physical', 'lightning'), { evasion: 0.15 }, { kind: 'construct', hidden: 'Evasive. Weak to physical and lightning.' }), 1.16),
    srMaleficApe: X(E('srMaleficApe', 'Abundance Sprite: Malefic Ape', '🦍', 'Abundance gave a monkey too much life. It is still growing.',
      10.8, 1.08, 12, 1.1, 'physical', W('fire', 'arcane'), { regen: 0.003, enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 } }, { kind: 'beast', hidden: 'Regenerates and rages. Weak to fire and arcane.' }), 1.16),
    // Penacony
    srGorilla: X(E('srGorilla', 'Dreamjolt Troupe\'s Sweet Gorilla', '🦍', 'A dream mascot that went sour. It throws candy. Hard.',
      10.2, 1.02, 12, 1.1, 'arcane', W('fire', 'arcane'), { charge: { name: 'Candy Bombardment', every: 4, windup: 2, mult: 4.8 } }, { kind: 'construct', drops: [{ item: 'dreamflux', chance: 0.25 }], hidden: 'Interrupt the bombardment. Weak to fire and arcane.' }), 1.19),
    srBubbleHound: X(E('srBubbleHound', 'Dreamjolt Troupe\'s Bubble Hound', '🐶', 'It blows dream bubbles at strangers. Stepping in one is a bad idea.',
      9, 0.9, 10, 0.9, 'holy', W('sonic', 'holy'), { evasion: 0.1 }, { kind: 'construct', copy: { ability: 'dreamBubble', analysis: 100 }, drops: [{ item: 'dreamflux', chance: 0.2 }], hidden: 'Weak to sonic and holy.' }), 1.19),
    srOvercooked: X(E('srOvercooked', 'Dreamjolt Troupe\'s Beyond Overcooked', '🍳', 'A Dreamscape chef that has been cooking the same dish for a thousand dreams.',
      10.4, 1.04, 12, 1.1, 'fire', W('water', 'lightning'), { onHit: { status: 'burn', chance: 0.35, dur: 4, power: 0.3 } }, { kind: 'construct', drops: [{ item: 'dreamflux', chance: 0.25 }], hidden: 'Burns. Weak to water and lightning.' }), 1.22),
    srPastCaged: X(E('srPastCaged', 'The Past Confined and Caged', '⏳', 'A memory that refuses to stay in the past, wearing a birdcage as a crown.',
      9.6, 0.96, 12, 1.0, 'arcane', W('lightning', 'arcane'), { fearAura: { every: 12, dur: 1.2 } }, { kind: 'spirit', hidden: 'A fear aura. Weak to lightning and arcane.' }), 1.22),
    srPresent: X(E('srPresent', 'The Present Inebriated in Revelry', '🥂', 'Tonight never ends in Penacony. It made sure of it.',
      10, 1, 11, 0.95, 'fire', W('fire', 'holy'), { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.3 } }, { kind: 'spirit', drops: [{ item: 'dreamflux', chance: 0.3 }], hidden: 'Enrages. Weak to fire and holy.' }), 1.25),
    srTomorrow: X(E('srTomorrow', 'Tomorrow in Harmonious Chords', '🎼', 'A future the Family composed. Everyone sings the same note.',
      9.8, 0.98, 12, 1.0, 'sonic', W('sonic', 'physical'), { charge: { name: 'Chorus of Order', every: 4, windup: 2.2, mult: 5 } }, { kind: 'spirit', hidden: 'Interrupt the chorus. Weak to sonic and physical.' }), 1.25),
    // Amphoreus
    srGryphon: X(E('srGryphon', 'Noontide Gryphon', '🦅', 'Okhema\'s sky beast, gilded by a Titan that is not answering prayers any more.',
      9.8, 0.98, 11, 0.9, 'holy', W('fire', 'sonic'), { evasion: 0.15 }, { kind: 'beast', drops: [{ item: 'coreflame', chance: 0.2 }], hidden: 'Evasive. Weak to fire and sonic.' }), 1.28),
    srWallbreaker: X(E('srWallbreaker', 'Greatsword Guardian: Vanguard Wallbreaker', '🗡', 'A Kremnoan veteran with a sword taller than you. The wall it broke was a city\'s.',
      11.2, 1.12, 14, 1.2, 'physical', W('physical', 'lightning'), { barrier: { minMult: 3 }, charge: { name: 'Wallbreaker Cleave', every: 4, windup: 2.2, mult: 5.6 } }, { drops: [{ item: 'coreflame', chance: 0.3 }], hidden: 'Barrier (×3 hit). Weak to physical and lightning.' }), 1.28),
    srBTChampion: X(E('srBTChampion', 'Black Tide\'s Champion', '⚫', 'A warrior the Black Tide swallowed and sent back. It still fights for Castrum Kremnos — just for the wrong side.',
      10.6, 1.06, 13, 1.1, 'arcane', W('holy', 'fire'), { enrage: { below: 0.35, atkMult: 1.5, speedMult: 1.2 }, charge: { name: 'Tide Strike', every: 3, windup: 1.8, mult: 4.4 } }, { kind: 'undead', hidden: 'Interrupt the strike. Weak to holy and fire.' }), 1.31),
    srPraetor: X(E('srPraetor', 'Furiae Praetor', '🔱', 'A praetor of Strife who forgot why he was angry and stayed angry anyway.',
      10, 1, 12, 1.0, 'water', W('water', 'arcane'), { counter: { chance: 0.15, mult: 1.7 } }, { drops: [{ item: 'coreflame', chance: 0.25 }], hidden: 'Counters. Weak to water and arcane.' }), 1.31),
    srDaemon: X(E('srDaemon', 'Black Tide\'s Corroded Daemon', '🦠', 'Where the Black Tide flows, things melt into this.',
      10.2, 1.02, 12, 1.1, 'poison', W('holy', 'lightning'), { onHit: { status: 'poison', chance: 0.35, dur: 5, power: 0.35 } }, { kind: 'undead', absorb: { mana: 500, conditions: [], grants: [{ ability: 'blackTideHunger', req: 40 }], items: { coreflame: [0, 1] } }, hidden: 'Poisons. Weak to holy and lightning.' }), 1.34),
    srDarkGryphon: X(E('srDarkGryphon', 'Dark Sun Gryphon', '🌑', 'The Noontide Gryphon\'s shadow, flying under a sun that went black.',
      10.4, 1.04, 12, 0.9, 'arcane', W('water', 'holy'), { evasion: 0.15, charge: { name: 'Eclipse Dive', every: 4, windup: 2, mult: 5 } }, { kind: 'beast', hidden: 'Evasive; interrupt the dive. Weak to water and holy.' }), 1.34),
    // Planarcadia
    srDoggo: X(E('srDoggo', 'Security Doggo', '🐕', 'Duomension City\'s guard dog. It throws itself in front of whoever it was told to protect.',
      9.6, 0.96, 12, 0.95, 'physical', W('fire', 'physical'), { regen: 0.002 }, { kind: 'construct', drops: [{ item: 'pixcoin', chance: 0.25 }], hidden: 'Weak to fire and physical.' }), 1.37),
    srWand: X(E('srWand', 'Autonomous Wand', '🪄', 'A wand that decided it did not need a wizard. It acts the moment you touch it.',
      8.8, 0.88, 10, 0.85, 'arcane', W('physical', 'sonic'), { firstStrike: true, evasion: 0.1 }, { kind: 'construct', drops: [{ item: 'pixcoin', chance: 0.2 }], hidden: 'Strikes first. Weak to physical and sonic.' }), 1.37),
    srBook: X(E('srBook', 'Aggressive Reading Material', '📕', 'A Graphia Academy textbook that bites. It gets tougher the longer nobody reads it properly.',
      10, 1, 13, 1.0, 'physical', W('fire', 'lightning'), { barrier: { minMult: 2.5 } }, { kind: 'construct', drops: [{ item: 'pixcoin', chance: 0.25 }], hidden: 'Barrier (×2.5 hit). Weak to fire and lightning.' }), 1.4),
    srGraffiti: X(E('srGraffiti', 'Assistant Graffiti: Rusher', '🎨', 'Wall art the Imagenae brought to life. It runs at you in spray paint.',
      9.2, 0.92, 11, 0.85, 'sonic', W('fire', 'arcane'), { evasion: 0.12 }, { kind: 'spirit', hidden: 'Fast. Weak to fire and arcane.' }), 1.4),
    srRebel: X(E('srRebel', 'Rocking Rebel', '🎸', 'A Synwish Syndicate rocker. The encore is a blast that hits everything.',
      10.8, 1.08, 12, 1.1, 'fire', W('water', 'holy'), { charge: { name: 'Encore Blast', every: 4, windup: 2.2, mult: 5.4 } }, { drops: [{ item: 'pixcoin', chance: 0.3 }], hidden: 'Interrupt the encore. Weak to water and holy.' }), 1.43),
    srJournalist: X(E('srJournalist', 'Furbo Journalist', '📸', 'A photographer who wants the shot of your last moment. Do not give it to them.',
      9.4, 0.94, 11, 0.9, 'holy', W('lightning', 'sonic'), { evasion: 0.15 }, { kind: 'beast', drops: [{ item: 'pixcoin', chance: 0.25 }], hidden: 'Evasive. Weak to lightning and sonic.' }), 1.43),
    srPeacock: X(E('srPeacock', 'Canvas Peacock', '🦚', 'A painted bird with no weakness at all — it paints itself in whatever colour you are not.',
      10.6, 1.06, 13, 1.1, 'arcane', {}, { counter: { chance: 0.12, mult: 1.6 } }, { kind: 'beast', copy: { ability: 'canvasColor', analysis: 100 }, hidden: 'No weakness: Toughness only breaks if something gives it one (Canvas of Colour, Allow Changes?).' }), 1.46),
    srStreamer: X(E('srStreamer', 'Live Stream Assistant', '📡', 'Boss. The Phantasmoon Games are live, and this is the host. Its viewers decide how hard it hits.',
      9.4, 0.94, 15, 1.0, 'arcane', W('fire', 'holy', 'arcane'), { barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Get On the Mic!', every: 4, windup: 2.4, mult: 8 } }, { boss: true, kind: 'construct', analysisRate: 3, drops: [{ item: 'pixcoin', chance: 1, n: 4 }], hidden: 'Barrier (×3 hit). Interrupt the mic. Weak to fire, holy and arcane.' }), 30),
    // The Stellaron Hunters' Hideout (secret)
    srKafka: X(E('srKafka', 'Kafka', '🕷', 'A Stellaron Hunter in a long coat. She is following a script only Elio has read, and you are in it.',
      9, 0.9, 12, 0.9, 'lightning', W('physical', 'holy'), { evasion: 0.1, onHit: { status: 'burn', chance: 0.3, dur: 5, power: 0.3 } }, { analysisRate: 5, copy: { ability: 'kafkaStrings', analysis: 100 }, hidden: 'Shocks over time. Weak to physical and holy.' }), 1.4),
    srSilverWolf: X(E('srSilverWolf', 'Silver Wolf', '🎮', 'A Stellaron Hunter who treats reality as a game she is speedrunning. You are a side quest.',
      8.6, 0.86, 11, 0.85, 'holy', W('fire', 'sonic'), { evasion: 0.15, charge: { name: 'Force Quit Program', every: 3, windup: 1.6, mult: 4 } }, { analysisRate: 5, copy: { ability: 'allowChanges', analysis: 100 }, hidden: 'Interrupt the hack. Weak to fire and sonic.' }), 1.4),
    // Raid enemies
    srTrampler: E('srTrampler', 'Voidranger: Trampler', '🦏', 'The Antimatter Legion\'s siege beast. It does not stop for walls.', 11.8, 1.18, 13, 1.1, 'arcane', W('physical', 'holy'), { barrier: { minMult: 3 } }, { raid: true, kind: 'construct', xp: 170000, essence: 290000, absorb: null, hidden: 'Barrier (×3 hit).' }),
    srDoomsday: E('srDoomsday', 'Doomsday Beast', '🐉', 'The Antimatter Legion\'s monster, sent for the Stellaron. It is the size of the corridor, and the corridor is large.', 10.4, 1.04, 16, 1.0, 'arcane', W('physical', 'lightning', 'holy'),
      { barrier: { minMult: 3 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Impending Doom', every: 4, windup: 2.4, mult: 9 } }, { raid: true, boss: true, kind: 'beast', xp: 7e6, essence: 5.2e7, analysisRate: 2, absorb: null, hidden: 'Barrier (×3 hit). Interrupt Impending Doom.' }),
    srLieutenant: E('srLieutenant', 'Silvermane Lieutenant', '🎖', 'An officer of Belobog who follows the Guardian\'s orders all the way.', 12, 1.2, 13, 1.1, 'physical', W('fire', 'holy'), { counter: { chance: 0.12, mult: 1.6 } }, { raid: true, xp: 175000, essence: 300000, absorb: null, hidden: 'Counters.' }),
    srCocolia: E('srCocolia', 'Cocolia, Mother of Deception', '❄', 'Belobog\'s Supreme Guardian. The Stellaron promised her a way to save the city. It lied; she believed it anyway.', 10.8, 1.08, 16, 1.0, 'water', W('fire', 'physical', 'holy'),
      { barrier: { minMult: 3 }, possession: { times: 1, hpPct: 0.5 }, charge: { name: 'Glacial Lance', every: 4, windup: 2.4, mult: 9.5 } }, { raid: true, boss: true, xp: 7.6e6, essence: 5.6e7, analysisRate: 2, absorb: null, hidden: 'Rises once more unless fully analysed. Interrupt the lance.' }),
    srPhantylia: E('srPhantylia', 'Phantylia the Undying', '🌳', 'A Lord Ravager of Destruction who wore Tingyun\'s face for years. At the Ambrosial Arbor she stops pretending.', 11.2, 1.12, 17, 1.0, 'sonic', W('fire', 'holy', 'water'),
      { barrier: { minMult: 3.5 }, regen: 0.004, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Undying Roots', every: 4, windup: 2.4, mult: 10 } }, { raid: true, boss: true, kind: 'spirit', xp: 8.3e6, essence: 6.1e7, analysisRate: 2, absorb: null, hidden: 'Barrier (×3.5 hit); regenerates. Interrupt the roots.' }),
    srSunday: E('srSunday', 'Harmonious Choir: The Great Septimus', '🎻', 'Sunday\'s perfect dream given a voice: every soul in Penacony singing in tune, forever.', 10.6, 1.06, 17, 1.0, 'holy', W('sonic', 'holy', 'fire'),
      { barrier: { minMult: 3.5 }, fearAura: { every: 11, dur: 1.2 }, charge: { name: 'Hymn of Order', every: 4, windup: 2.6, mult: 10.5, erase: true } }, { raid: true, boss: true, kind: 'spirit', xp: 9e6, essence: 6.6e7, analysisRate: 2, absorb: null, hidden: 'Barrier (×3.5 hit); a fear aura. Interrupt the hymn or lose your buffs.' }),
    srIrontomb: E('srIrontomb', 'Irontomb, Lord Ravager', '⛓', 'A headless giant of Destruction that housed a whole simulated world — and wanted to eat its way to Nous.', 10, 1.0, 18, 1.1, 'arcane', W('holy', 'fire', 'lightning'),
      { barrier: { minMult: 4 }, possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Destruction Equation', every: 4, windup: 2.6, mult: 11 } }, { raid: true, boss: true, kind: 'construct', xp: 9.8e6, essence: 7.2e7, analysisRate: 1, absorb: null, hidden: 'Barrier (×4 hit); rises once more unless fully analysed. Interrupt the equation.' }),
    srCaustide: E('srCaustide', 'Caustide', '🎤', 'The Synwish Syndicate\'s underboss. Every attack is a show; every show ends in a blast.', 12.2, 1.22, 14, 1.1, 'fire', W('water', 'holy'), { charge: { name: 'Hype Blast', every: 4, windup: 2.2, mult: 5.6 } }, { raid: true, xp: 190000, essence: 330000, absorb: null, hidden: 'Interrupt the blast.' }),
    srVoracity: E('srVoracity', 'The Voracity', '🐋', 'A leviathan Aha sealed under the Phantasmoon Games for a thousand Amber Eras. It woke up hungry, and the Starfroster is cake.', 10.2, 1.02, 18, 1.1, 'arcane', W('holy', 'arcane', 'sonic'),
      { barrier: { minMult: 4 }, drain: { pct: 0.15 }, enrage: { below: 0.3, atkMult: 1.7, speedMult: 1.3 }, charge: { name: 'Devouring Maw', every: 4, windup: 2.6, mult: 12 } }, { raid: true, boss: true, kind: 'beast', xp: 1.1e7, essence: 8e7, analysisRate: 1, absorb: null, hidden: 'Barrier (×4 hit); it heals by biting you. Interrupt the maw.' })
  });
  MD.data.enemies.srStreamer.xp = 6.4e6; MD.data.enemies.srStreamer.essence = 4.8e7;

  const Z = (id, name, desc, mult, pool, kills, boss) => ({ id, name, desc, mult, pool: pool.map(([enemy, w]) => ({ enemy, w })), killsToClear: kills, boss: boss || null });
  MD.data.realms.starrail = {
    id: 'starrail', name: 'Honkai: Star Rail', order: 28, implemented: true, secret: true,
    secretHint: 'A train whistle somewhere above Alzano, and a ticket stub on the lecture-hall floor: "Next stop: everywhere." (Defeat Jatice, then carry an Astral Express Ticket.)',
    tagline: 'May this journey lead us starward.',
    desc: 'The Astral Express runs the Star Rail between worlds. Its newest passenger carries a Stellaron, a baseball bat and no memories — and the next stop is always somewhere in trouble.',
    unlock: [{ type: 'boss', enemy: 'jatice' }, { type: 'item', item: 'astralTicket', value: 1 }],
    modifiers: [{ id: 'weaknessBreak', name: 'Weakness Break', desc: 'Enemies here have Toughness. Hits with an element they are weak to wear it down; when it breaks they are stunned and take +25% damage for a few seconds. Walk a Path for an Aeon\'s blessing (it follows you everywhere).' }],
    zones: [
      // Herta Space Station
      Z('hertaBase', 'Herta Space Station: Base Zone', 'Herta\'s research station, under attack. The Antimatter Legion came for the Stellaron in its vault.', 8100, [['srReaver', 3], ['srFlamespawn', 2]], 300),
      Z('hertaStorage', 'Herta Space Station: Storage Zone', 'The corridors of the sealed zone, warped by the Fragmentum. Voidrangers fold space here.', 8180, [['srDistorter', 3], ['srFrostspawn', 2]], 300),
      // Jarilo-VI
      Z('snowPlains', 'Jarilo-VI: Outlying Snow Plains', 'Outside Belobog\'s walls, the Eternal Freeze. The Silvermane Guards stop strangers from coming in.', 8260, [['srSilvermane', 3], ['srHound', 2]], 310),
      Z('greatMine', 'Jarilo-VI: The Great Mine', 'The underworld digs Geomarrow while the overworld pretends it does not exist.', 8340, [['srVagrant', 3], ['srCannoneer', 2]], 310),
      Z('everwinterHill', 'Jarilo-VI: Everwinter Hill', 'The battlefield of the old war, frozen mid-charge. Something cold walked out of the Stellaron here.', 8420, [['srGrizzly', 2], ['srIceSpace', 3]], 320),
      // The Xianzhou Luofu
      Z('starskiffHaven', 'The Luofu: Starskiff Haven', 'The flagship\'s port, full of skiffs, merchants and Cloud Knights on edge.', 8500, [['srMaraSoldier', 3], ['srGatekeeper', 2]], 320),
      Z('alchemyCommission', 'The Luofu: Alchemy Commission', 'Healers and alchemists — and the Disciples of Sanctus Medicus hiding among them.', 8580, [['srAlchemist', 3], ['srShifter', 2]], 330),
      Z('scalegorge', 'The Luofu: Scalegorge Waterscape', 'The Vidyadhara\'s sacred waters. Envoys drift over them; something old is growing.', 8660, [['srEnvoy', 3], ['srMaleficApe', 2]], 330),
      // Penacony
      Z('goldenHour', 'Penacony: The Golden Hour', 'The Dreamscape\'s city of eternal night-life. The party is perfect. That is the problem.', 8740, [['srGorilla', 2], ['srBubbleHound', 3]], 340),
      Z('dreamsEdge', 'Penacony: Dream\'s Edge', 'Where the dream frays. Memories walk around here that should have stayed memories.', 8820, [['srOvercooked', 3], ['srPastCaged', 2]], 340),
      Z('grandTheater', 'Penacony: The Grand Theater', 'The Charmony Festival\'s stage. Every seat is taken; every voice is in tune.', 8900, [['srPresent', 3], ['srTomorrow', 2]], 350),
      // Amphoreus
      Z('okhema', 'Amphoreus: Okhema', 'The last holy city under the Titans\' protection. The Chrysos Heirs gather here to carry the Coreflames.', 8980, [['srGryphon', 3], ['srWallbreaker', 2]], 350),
      Z('castrumKremnos', 'Amphoreus: Castrum Kremnos', 'The warrior city of Strife, lost to the Black Tide. Its champions still fight.', 9060, [['srBTChampion', 3], ['srPraetor', 2]], 360),
      Z('blackTideShore', 'Amphoreus: The Black Tide', 'Where the world melts. The sun went dark over it a long time ago.', 9140, [['srDaemon', 3], ['srDarkGryphon', 2]], 360),
      // Planarcadia
      Z('duomensionCity', 'Planarcadia: Duomension City', 'Aha\'s arcade world: neon, Pixcoins and guard dogs. Everyone is playing a game; not everyone knows the rules.', 9220, [['srDoggo', 3], ['srWand', 2]], 370),
      Z('graphiaAcademy', 'Planarcadia: Graphia Academy', 'An academy of Imagenesis, where drawings come to life and the textbooks bite.', 9300, [['srBook', 3], ['srGraffiti', 2]], 370),
      Z('dovebrook', 'Planarcadia: Dovebrook District', 'The Synwish Syndicate\'s turf. The music is loud; the bosses are louder.', 9380, [['srRebel', 2], ['srJournalist', 3]], 380),
      Z('phantasmoonCourtyard', 'Planarcadia: Phantasmoon Courtyard', 'Under the full moon, the Phantasmoon Games go live. The host is waiting for its audience.', 9500, [['srPeacock', 2], ['srJournalist', 3]], 380, 'srStreamer'),
      // Secret: The Stellaron Hunters' Hideout
      Object.assign(Z('hunterHideout', 'The Stellaron Hunters\' Hideout', 'A safehouse between stops. Somebody is playing a handheld console very loudly. Somebody else is reading a script.', 9180, [['srKafka', 2], ['srSilverWolf', 3]], 160),
        { secret: [{ type: 'analysis', enemy: 'srDistorter', value: 100 }], secretHint: 'A Voidranger: Distorter folds space toward a place that is not on any map. (Fully analyse a Distorter.)' })
    ]
  };
  MD.data.realmOrder.push('starrail');
  MD.data.epSources.boss.srStreamer = 52;

  // One raid per arc boss; each opens when its arc is cleared (and the one before it is done)
  const R = (id, name, icon, desc, unlock, key, mult, adds, n, boss, br, ability, rep, frag) => ({ id, realm: 'starrail', name, icon, desc, unlock, key, mult,
    phases: [{ name: adds[0], enemy: adds[1], waves: n, briefing: adds[2] }, { name: MD.data.enemies[boss].name, enemy: boss, waves: 1, briefing: br }],
    exclusive: { abilities: [ability], equipment: [] }, repeat: { items: rep, fragments: frag } });
  Object.assign(MD.data.raids, {
    antimatterLegion: R('antimatterLegion', 'The Antimatter Legion', '🐉', 'The Legion broke into Herta Space Station for the Stellaron. Its Doomsday Beast is in the corridor, and the corridor is the only way out.',
      [{ type: 'zoneCleared', realm: 'starrail', zone: 'hertaStorage' }], 'hertaPass', 8500, ['Voidranger: Tramplers', 'srTrampler', 'Siege beasts behind a barrier (×3 hit).'], 3,
      'srDoomsday', 'Barrier (×3 hit). Interrupt Impending Doom. Weak to physical, lightning and holy.', 'stardustAce', { antimatterShard: [4, 6] }, 280),
    motherOfDeception: R('motherOfDeception', 'The Mother of Deception', '❄', 'At the top of Belobog, the Supreme Guardian has made a deal with the Stellaron. She calls it saving the city.',
      [{ type: 'zoneCleared', realm: 'starrail', zone: 'everwinterHill' }, { type: 'raid', raid: 'antimatterLegion' }], 'belobogWrit', 8800, ['The Silvermane Lieutenants', 'srLieutenant', 'Officers who counter.'], 3,
      'srCocolia', 'She rises once more unless fully analysed. Interrupt the Glacial Lance. Weak to fire, physical and holy.', 'warFlamingLance', { geomarrow: [4, 6] }, 290),
    ambrosialArbor: R('ambrosialArbor', 'The Ambrosial Arbor', '🌳', 'At the heart of the Luofu grows the oldest tree of Abundance. Tingyun walks toward it. Tingyun is not Tingyun.',
      [{ type: 'zoneCleared', realm: 'starrail', zone: 'scalegorge' }, { type: 'raid', raid: 'motherOfDeception' }], 'jadeTalisman', 9100, ['The Malefic Apes', 'srMaleficApe', 'Sprites of Abundance that keep growing.'], 3,
      'srPhantylia', 'Barrier (×3.5 hit); regenerates. Interrupt the roots. Weak to fire, holy and water.', 'azureAqua', { antimatterShard: [2, 3], geomarrow: [2, 3] }, 300),
    harmoniousChoir: R('harmoniousChoir', 'The Harmonious Choir', '🎻', 'Sunday has written Penacony a perfect dream, and everyone will sing in it forever. The Trailblazer would like to wake up.',
      [{ type: 'zoneCleared', realm: 'starrail', zone: 'grandTheater' }, { type: 'raid', raid: 'ambrosialArbor' }], 'dreamTicket', 9350, ['The Dreamjolt Troupe', 'srGorilla', 'Sweet Gorillas: interrupt the candy.'], 3,
      'srSunday', 'Barrier (×3.5 hit); a fear aura. Interrupt the hymn or lose your buffs. Weak to sonic, holy and fire.', 'voxHarmonique', { dreamflux: [4, 6] }, 310),
    irontomb: R('irontomb', 'Irontomb', '⛓', 'Amphoreus was never a world. It was the inside of a Lord Ravager. The last Coreflame opens the way to its body.',
      [{ type: 'zoneCleared', realm: 'starrail', zone: 'blackTideShore' }, { type: 'raid', raid: 'harmoniousChoir' }], 'titanKeystone', 9650, ['The Black Tide\'s Champions', 'srBTChampion', 'Swallowed warriors: interrupt the strike.'], 3,
      'srIrontomb', 'Barrier (×4 hit); rises once more unless fully analysed. Interrupt the equation. Weak to holy, fire and lightning.', 'memosprite', { coreflame: [4, 6] }, 320),
    voracity: R('voracity', 'The Final Phantasmoon Games', '🐋', 'Aha baked a ship shaped like a cake to lure the Voracity out of its thousand-era sleep. You are on the ship.',
      [{ type: 'boss', enemy: 'srStreamer' }, { type: 'raid', raid: 'irontomb' }], 'starfrosterCake', 10000, ['Caustide', 'srCaustide', 'The Synwish underboss: interrupt the blast.'], 2,
      'srVoracity', 'Barrier (×4 hit); it heals by biting. Interrupt the maw. Weak to holy, arcane and sonic.', 'ahaInstant', { pixcoin: [4, 6], coreflame: [1, 2] }, 340)
  });

  MD.data.dungeons.simulatedUniverse = { id: 'simulatedUniverse', realm: 'starrail', name: 'The Simulated Universe', icon: '🌌',
    desc: 'Madam Herta\'s simulation: every world the Express has visited, rebuilt and remixed. Each run is different. The Aeons are watching.',
    unlock: [{ type: 'raid', raid: 'antimatterLegion' }], baseMult: 8300, growth: 1.05, relic: 'aeonCurio',
    secret: { floor: 40, ability: 'hertaMagic', hint: 'A puppet in a purple dress, spinning on the spot. "I added some magic."' },
    deep: { floor: 100, equip: 'trailblazerBat', hint: 'Leaning against the final door: a baseball bat with a Stellaron-shaped dent.' } };

  Object.assign(MD.data.equipment, {
    trailblazerCoat: { id: 'trailblazerCoat', name: 'Trailblazer\'s Coat', slot: 'armor', rarity: 'legend', realm: 'starrail', source: 'craft',
      desc: 'Pom-Pom insists you wear it on the Express. It has seen four worlds and one very large leviathan.', mods: { hpPct: 0.4, defPct: 0.22, speedPct: 0.05 } },
    expressBadge: { id: 'expressBadge', name: 'Astral Express Badge', slot: 'accessory', rarity: 'legend', realm: 'starrail', source: 'craft',
      desc: 'A Nameless\'s pin. Everyone on the Express wears one; nobody remembers who made the first.', mods: { atkPct: 0.2, xpPct: 0.12, luck: 6 } },
    aeonCurio: { id: 'aeonCurio', name: 'Curio of the Aeons', slot: 'artifact', rarity: 'legend', realm: 'starrail', source: 'dungeon', dungeonOnly: 'simulatedUniverse',
      desc: 'Dungeon relic (The Simulated Universe). A trinket the simulation keeps dropping. Herta says it is "statistically interesting".', mods: { dmgPct: 0.12, analysisPct: 0.25, crit: 0.03 } },
    trailblazerBat: { id: 'trailblazerBat', name: 'The Trailblazer\'s Bat', slot: 'weapon', rarity: 'god', realm: 'starrail', source: 'dungeon', dungeonOnly: 'simulatedUniverse',
      desc: 'Dungeon secret (The Simulated Universe, floor 100). A baseball bat that has hit a Doomsday Beast, a Lord Ravager and at least one trash can. Home run.', mods: { atkPct: 0.6, basicPct: 0.25, bossDmgPct: 0.18 } }
  });
  Object.assign(MD.data.recipes, {
    astralTicket: { out: { item: 'astralTicket' }, cost: { academyNotes: 20, gemCatalyst: 2, essence: 2e18 }, discover: [{ type: 'boss', enemy: 'jatice' }] },
    hertaPass: { out: { item: 'hertaPass' }, cost: { antimatterShard: 24, essence: 6e13 }, discover: [{ type: 'zoneCleared', realm: 'starrail', zone: 'hertaStorage' }] },
    belobogWrit: { out: { item: 'belobogWrit' }, cost: { geomarrow: 24, antimatterShard: 6, essence: 8e13 }, discover: [{ type: 'raid', raid: 'antimatterLegion' }] },
    jadeTalisman: { out: { item: 'jadeTalisman' }, cost: { geomarrow: 18, antimatterShard: 12, essence: 8e13 }, discover: [{ type: 'raid', raid: 'motherOfDeception' }] },
    dreamTicket: { out: { item: 'dreamTicket' }, cost: { dreamflux: 24, geomarrow: 6, essence: 1e14 }, discover: [{ type: 'raid', raid: 'ambrosialArbor' }] },
    titanKeystone: { out: { item: 'titanKeystone' }, cost: { coreflame: 24, dreamflux: 6, essence: 1e14 }, discover: [{ type: 'raid', raid: 'harmoniousChoir' }] },
    starfrosterCake: { out: { item: 'starfrosterCake' }, cost: { pixcoin: 24, coreflame: 8, essence: 1.2e14 }, discover: [{ type: 'raid', raid: 'irontomb' }] },
    trailblazerCoat: { out: { equip: 'trailblazerCoat' }, cost: { geomarrow: 20, antimatterShard: 8, essence: 2.5e18 }, discover: [{ type: 'realm', realm: 'starrail' }] },
    expressBadge: { out: { equip: 'expressBadge' }, cost: { dreamflux: 12, pixcoin: 8, essence: 4e18 }, discover: [{ type: 'raid', raid: 'harmoniousChoir' }] }
  });
  Object.assign(MD.data.upgrades, {
    trailblazePower: { id: 'trailblazePower', name: 'Trailblaze Power', group: 'material', realm: 'starrail', desc: 'Geomarrow keeps the Express\'s engine warm. Spend it on the next stop.',
      cost: { item: 'geomarrow', base: 4, growth: 1.12 }, perLevel: { atkPct: 0.015, speedPct: 0.01 }, maxLevel: 60 },
    dreamscapeMemory: { id: 'dreamscapeMemory', name: 'Dreamscape Memory', group: 'material', realm: 'starrail', desc: 'Pop a Dreamflux bubble and keep what you dreamed.',
      cost: { item: 'dreamflux', base: 3, growth: 1.12 }, perLevel: { xpPct: 0.03, analysisPct: 0.03 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    trailblazing: { id: 'trailblazing', name: 'The Path of the Trailblaze', group: 'realm', realm: 'starrail', sage: 29, cost: 1.2e11, time: 3600, req: ['alchemyBasics'], needs: [{ type: 'realm', realm: 'starrail' }], mods: { dmgPct: 0.06, speedPct: 0.04 },
      desc: 'Honkai: Star Rail. Akivili\'s Path, the one the Express follows: +6% damage and +4% attack speed everywhere.' },
    simulatedRuns: { id: 'simulatedRuns', name: 'Simulated Universe Runs', group: 'repeat', realm: 'starrail', sage: 29, cost: 1.3e11, time: 2400, req: ['trailblazing'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { dmgPct: 0.02, xpPct: 0.02 },
      desc: 'Repeatable (Honkai: Star Rail). Herta\'s simulation, run again: +2% damage and +2% XP per level.' }
  });
  MD.data.techNodes.astralEngine = { name: 'Astral Express Engine', icon: '🚂', tier: 3, realms: ['starrail', 'akashic', 'herox'], req: ['magisteelAlloy'], min: 280,
    cost: { research: 1.2e11, essence: 5e18, geomarrow: 30, magisteelAlloy: 30 }, out: { mods: { speedPct: 0.05, xpPct: 0.06, essencePct: 0.08 } },
    desc: 'Geomarrow fuel, academy theory and a hero\'s trust, bolted into the Express\'s old engine. Pom-Pom approves. Permanent.' };
  MD.data.caravanRoutes.starrail = { name: 'The Astral Express', icon: '🚂', min: 280, risk: 0.3, danger: 'a Stellaron Hunter who wants your cargo for a speedrun' };
  for (const it of ['geomarrow', 'dreamflux', 'coreflame', 'pixcoin']) MD.data.tradeGoods[it] = { realm: 'starrail', base: 2e17 };
  Object.assign(MD.data.ingredients, { dreamflux: 'arcane', geomarrow: 'crunchy', coreflame: 'spicy' });

  // Skill evolution and a cross-realm synergy
  MD.data.skillEvolutions.dreamBubble = { name: 'Dream Bubble: Clockie\'s Encore', rarity: 'unique', ep: 5,
    description: 'Penacony\'s mascot would be proud: the bubble wraps the enemy, plays a cartoon and pops loudly. Longer, and it hurts.',
    active: { kind: 'status', cost: 22, cooldown: 11, mult: 3.4, element: 'holy', statuses: [{ id: 'stun', dur: 3 }, { id: 'weaken', dur: 6 }], tags: ['interrupt'] },
    passive: null, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 5e13, growth: 1.6, maxLevel: 10 } };
  MD.data.synergies.imbibitorWaters = { name: 'Imbibitor of the Waters', pair: ['azureAqua', 'waterBlade'], need: 8,
    desc: 'A Vidyadhara High Elder\'s water and a slime\'s first blade: +15% water damage resistance and +10% ability damage.', mods: { resist: { water: 0.15 }, abilityDmgPct: 0.1 } };
})(window.MD);

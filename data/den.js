/* data/den.js — the Gamblers' Den (JoJo, after D'Arby): poker with Daniel J. D'Arby, Terence T. D'Arby's game room,
   and the Soul Chip counter (pure data). */
(function (MD) {
  'use strict';
  const STAND = (o) => Object.assign({ rarity: 'stand', category: 'stand', stand: true, slottable: false, synergies: [], evolutionBranches: [],
    restrictions: ['Stand: equip it in the Stand slot (one Stand at a time)'], scaling: { perLevel: 0.1, perMastery: 0.04 },
    upgrade: { base: 260000, growth: 1.6, maxLevel: 10 } }, o);

  MD.data.denConfig = {
    unlock: [{ type: 'boss', enemy: 'darby' }],
    /* Poker: one card each (1–13). Great Sage reads a tell; D'Arby sometimes cheats with Osiris. */
    stakes: [1e7, 1e8, 1e9],
    handsPerHour: 20,          // D'Arby's patience; one hand back every 3 minutes
    cheatChance: 0.2, cheatBoost: 3,
    tellBase: 0.5, tellPerAnalysis: 0.35, // tell accuracy: 50% + up to 35% from analysing D'Arby
    catchBase: 0.15, catchPerAnalysis: 0.35, catchStarPlatinum: 1, // chance to catch a cheat (Star Platinum always sees it)
    foldWeak: 0.6,             // after your raise D'Arby folds a weak hand this often (never when he cheated)
    streakChip: 3,             // a Soul Chip for every 3 hands won in a row
    /* Terence's game room: best of 5 rounds of Strike / Guard / Feint against Atum's soul reading. */
    entry: 5e7,
    readBase: 0.5, readPerDoll: 0.03, readMind: 0.15, readPerSageTier: 0.08,  // Atum reading you
    hintBase: 0.4, hintPerSageTier: 0.12, hintLuck: 0.003, hintMax: 0.85,      // Great Sage predicting Terence
    winChips: 3, firstWinChips: 5
  };
  /* ---------- More Den games (v1.70.0) ----------
     Lore: before poker, D'Arby bet Polnareff on which piece of salmon his cat would eat (the cat was his, and it knew), and
     Joseph on coins dropped into a glass of liquor filled to the brim (Joseph cheated — D'Arby cheated better). Terence beat
     Kakyoin at the racing game F-MEGA and lost to Jotaro at "Oh! That's a Baseball!" when the pitches stopped being Jotaro's own
     choices (Joseph was playing through Hermit Purple). In KonoSuba, Kazuma has never lost at rock-paper-scissors: his luck is
     absurd, and Aqua keeps betting against it anyway. */
  MD.data.denGames = {
    /* The cat bet: three plates of salmon. You pick a plate; D'Arby has his. If the cat eats yours: ×payout. Sometimes it is
       his trained cat (rigged): it always eats from his plate — call it out to win (Great Sage may notice). */
    cat: { stakes: [5e6, 5e7, 5e8], payout: 3, rigChance: 0.35, accuseWin: 3, nobodyChance: 0.25 },
    /* The coin glass: drop coins in turn; whoever spills loses. Each coin raises the spill chance. You may "cheat" (a
       steadier drop, but D'Arby may see it); he cheats too — Great Sage or Star Platinum may catch him. */
    coin: { stakes: [1e7, 1e8, 1e9], payout: 2, spillBase: 0.02, spillPer: 0.035, cheatFactor: 0.35, cheatSeen: 0.3, hisCheat: 0.25, giveUpKeep: 0.5, maxCoins: 30 },
    /* Kazuma's table: rock-paper-scissors with Aqua (needs KonoSuba). Her purse refills over time. Luck turns some losses
       into draws; Great Sage reads her habits. */
    rps: { unlock: [{ type: 'realm', realm: 'konosuba' }], stakes: [1e6, 1e7, 1e8], payout: 2, purse: 12, perHour: 12, luckSave: 0.004, luckSaveMax: 0.6,
      hintBase: 0.35, hintPerSageTier: 0.1, hintMax: 0.8, streakChip: 5 },
    /* Terence's second floor: needs Terence himself beaten. Entry like the game room. */
    floor2: { entry: 2e8, firstWinChips: 6, winChips: 4 },
    /* F-MEGA: five corners — boost on the line (timing bar). perfect 2, good 1, miss 0; beat Terence's lap score. */
    fmega: { corners: 5, need: 7, speed: 1.35, perfect: 0.045, good: 0.11 },
    /* Baseball: you pitch, Terence bats. Atum reads your pitch (then he hits it); otherwise he guesses. 3 hits and he wins;
       6 strikes and you do. A few pitches can be thrown by your Stand — choices you never made, so Atum cannot read them. */
    baseball: { hitsToLose: 3, strikesToWin: 6, standPitches: 3, read: 0.55, readMind: 0.15, readPerSageTier: 0.08 }
  };
  /* High-Roller Night (v1.71.0): every win in the Den this week (Monday 00:00 UTC, like the Rift) earns points; milestones pay
     Soul Chips once per week. Kazuma's table counts at most `rpsCap` points a week (Aqua's purse is generous). */
  MD.data.highRoller = { points: { poker: 1, pokerCaught: 2, cat: 1, catCaught: 2, coin: 2, coinCaught: 3, doll: 3, fmega: 3, baseball: 3, rps: 1 },
    rpsCap: 15, milestones: [{ at: 10, chips: 3 }, { at: 25, chips: 6 }, { at: 50, chips: 12 }], history: 8 };
  MD.data.rpsMoves = { rock: { name: 'Rock', icon: '✊', beats: 'scissors' }, paper: { name: 'Paper', icon: '✋', beats: 'rock' }, scissors: { name: 'Scissors', icon: '✌', beats: 'paper' } };
  MD.data.pitches = { fastball: { name: 'Fastball', icon: '💨' }, curve: { name: 'Curveball', icon: '🌀' }, changeup: { name: 'Change-up', icon: '🐢' } };
  MD.data.denMoves = { strike: { name: 'Strike', icon: '👊', beats: 'feint' }, guard: { name: 'Guard', icon: '🛡', beats: 'strike' }, feint: { name: 'Feint', icon: '🌀', beats: 'guard' } };
  /** Terence's soul dolls, in order. Freeing one gives you the Stand of the soul inside. The last match is Terence himself. */
  MD.data.soulDolls = [
    { id: 'midler', name: 'Rose (Midler)', stand: 'highPriestess', icon: '💄' },
    { id: 'nena', name: 'Nena', stand: 'empress', icon: '👄' },
    { id: 'devo', name: 'Devo the Cursed', stand: 'ebonyDevil', icon: '🪆' },
    { id: 'tennille', name: 'The false Captain Tennille', stand: 'darkBlueMoon', icon: '🌊' },
    { id: 'cameo', name: 'Cameo', stand: 'judgement', icon: '🧞' },
    { id: 'oingo', name: 'Oingo', stand: 'khnum', icon: '🎭' },
    { id: 'boingo', name: 'Boingo', stand: 'thoth', icon: '📖' },
    { id: 'terence', name: 'Terence T. D\'Arby', stand: 'atum', icon: '🎮', final: true }
  ];
  MD.data.denShop = {
    tarot: { name: '3 Tarot Cards', icon: '🃏', cost: 2, give: { item: 'tarotCard', n: 3 } },
    arrow: { name: '2 Arrow Fragments', icon: '🏹', cost: 3, give: { item: 'arrowFragment', n: 2 } },
    dice: { name: 'Loaded Dice', icon: '🎲', cost: 12, give: { equip: 'loadedDice' } },
    doll: { name: 'Empty Soul Doll', icon: '🪆', cost: 20, give: { equip: 'emptySoulDoll' } },
    // v1.71.0: a bigger counter
    fragments: { name: '10 Realm Fragments', icon: '✦', cost: 2, give: { fragments: 10 } },
    patience: { name: 'A Fresh Deck (D\'Arby\'s patience refilled)', icon: '🂠', cost: 3, give: { refill: 'patience' } },
    purse: { name: 'Aqua\'s Allowance (her purse refilled)', icon: '💧', cost: 2, give: { refill: 'purse' } },
    deck: { name: 'D\'Arby\'s Marked Deck', icon: '🃏', cost: 25, give: { equip: 'darbyDeck' } },
    emblem: { name: 'Profile emblem: Soul Chip', icon: '🪙', cost: 10, give: { flag: 'emblem' }, lab: true },
    titleGambler: { name: 'Title: The Gambler', icon: '🎲', cost: 15, give: { flag: 'titleGambler' } },
    titlePlayer: { name: 'Title: The Player', icon: '🎮', cost: 40, give: { flag: 'titlePlayer' } }
  };

  MD.data.items.soulChip = { id: 'soulChip', name: 'Soul Chip', icon: '🪙', desc: 'D\'Arby\'s poker chips — each one, he says, is someone\'s soul. Spent at the Gamblers\' Den counter.' };

  Object.assign(MD.data.equipment, {
    darbyDeck: { id: 'darbyDeck', name: 'D\'Arby\'s Marked Deck', slot: 'artifact', rarity: 'legend', realm: 'jojo', source: 'den',
      desc: 'Every card is marked, and only you know how. Luck is a skill.', mods: { luck: 10, crit: 0.05, essencePct: 0.1 } },
    fmegaCartridge: { id: 'fmegaCartridge', name: 'F-MEGA Cartridge', slot: 'artifact', rarity: 'legend', realm: 'jojo', source: 'den',
      desc: 'Terence\'s favourite racing game. Your reflexes have never been this sharp.', mods: { speedPct: 0.1, accuracy: 0.05, luck: 4 } },
    terenceBaseball: { id: 'terenceBaseball', name: 'Terence\'s Baseball', slot: 'accessory', rarity: 'legend', realm: 'jojo', source: 'den',
      desc: 'Signed "you could not read me". Every throw finds its mark.', mods: { crit: 0.05, critMult: 0.2, analysisPct: 0.1 } },
    loadedDice: { id: 'loadedDice', name: 'Loaded Dice', slot: 'accessory', rarity: 'legend', realm: 'jojo', source: 'den',
      desc: 'D\'Arby swears they are fair. Luck bends around them.', mods: { luck: 12, crit: 0.04, stealPct: 0.08 } },
    emptySoulDoll: { id: 'emptySoulDoll', name: 'Empty Soul Doll', slot: 'artifact', rarity: 'legend', realm: 'jojo', source: 'den',
      desc: 'One of Terence\'s dolls, freed of its soul. It still listens.', mods: { essencePct: 0.12, xpPct: 0.08, analysisPct: 0.1 } }
  });

  /* ---------- Stands from Terence's soul dolls ---------- */
  Object.assign(MD.data.abilities, {
    highPriestess: STAND({ id: 'highPriestess', name: 'High Priestess', element: 'physical', description: 'A Stand that becomes any mineral or metal — a razor in a mirror, teeth in the seabed.',
      source: { type: 'den', doll: 'midler' }, active: { kind: 'damage', cost: 14, cooldown: 9, mult: 2.2, pierce: 0.3, element: 'physical', statuses: [{ id: 'armorBreak', dur: 5 }], tags: [] }, passive: { accuracy: 0.06 }, counters: ['Armoured enemies'] }),
    empress: STAND({ id: 'empress', name: 'Empress', element: 'poison', description: 'A parasitic growth that feeds on its host and talks back.',
      source: { type: 'den', doll: 'nena' }, active: { kind: 'status', cost: 12, cooldown: 11, mult: 0.5, element: 'poison', statuses: [{ id: 'poison', dur: 7, power: 0.5 }, { id: 'weaken', dur: 5 }], tags: [] }, passive: { lifesteal: 0.02 }, counters: ['Tough enemies'] }),
    ebonyDevil: STAND({ id: 'ebonyDevil', name: 'Ebony Devil', element: 'physical', description: 'A Stand that possesses a doll and runs on its user\'s grudge. The more you hurt him, the worse it gets.',
      source: { type: 'den', doll: 'devo' }, active: { kind: 'damage', cost: 14, cooldown: 9, mult: 2.6, element: 'physical', statuses: [], tags: [] }, passive: { atkPct: 0.08 }, counters: ['Single targets'] }),
    darkBlueMoon: STAND({ id: 'darkBlueMoon', name: 'Dark Blue Moon', element: 'water', description: 'A water Stand with razor scales and a whirlpool to drag you under.',
      source: { type: 'den', doll: 'tennille' }, active: { kind: 'damage', cost: 14, cooldown: 8, mult: 0.55, hits: 4, element: 'water', statuses: [{ id: 'slow', dur: 4 }], tags: [] }, passive: { resist: { water: 0.3 }, playerEvasion: 0.03 }, counters: ['Enemies weak to water'] }),
    judgement: STAND({ id: 'judgement', name: 'Judgement', element: 'arcane', description: 'A genie that grants three wishes — and makes clay copies of what you wished for.',
      source: { type: 'den', doll: 'cameo' }, active: { kind: 'damage', cost: 16, cooldown: 11, mult: 1.6, element: 'arcane', statuses: [{ id: 'stun', dur: 1.0 }], tags: ['interrupt'] }, passive: { essencePct: 0.08 }, counters: ['Charged attacks'] }),
    khnum: STAND({ id: 'khnum', name: 'Khnum', element: 'physical', description: 'Lets its user wear anyone\'s face. Nobody sees the next blow coming.',
      source: { type: 'den', doll: 'oingo' }, active: { kind: 'defend', cost: 10, cooldown: 12, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 5 }, { id: 'ambush', dur: 6 }], tags: [] }, passive: { playerEvasion: 0.05 }, counters: ['Charged attacks'] }),
    thoth: STAND({ id: 'thoth', name: 'Thoth', element: 'arcane', description: 'A comic book that draws the future. Its prophecies always come true — just not how you think.',
      source: { type: 'den', doll: 'boingo' }, active: { kind: 'defend', cost: 12, cooldown: 14, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 8 }], tags: [] }, passive: { chargeReduce: 0.1, luck: 4 }, counters: ['Charged attacks'] }),
    atum: STAND({ id: 'atum', name: 'Atum', element: 'arcane', description: 'Terence\'s Stand reads the soul: every yes and no you think. Then it takes the soul.',
      source: { type: 'den', doll: 'terence' }, active: { kind: 'status', cost: 18, cooldown: 13, mult: 0.8, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }, { id: 'weaken', dur: 6 }], tags: ['interrupt'] }, passive: { analysisPct: 0.25, crit: 0.05 },
      upgrade: { base: 400000, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'] })
  });
})(window.MD);

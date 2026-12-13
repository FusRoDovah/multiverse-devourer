/* data/cards.js — Great Sage's Card Table (v1.103.0): four card games played with skill cards (pure data).
   Every ability can become a card. Its class sets its power (an Ultimate beats a Common); mastery, evolution stages and
   the Relic step add a little. The rules are original: no existing card game is copied.
   - Skill Deck Duel: your real collection as a 20-card deck, against the deck of a realm's final boss.
   - Predator Draft: a roguelike run with borrowed cards; Predator eats a card from each beaten enemy.
   - Great Sage's Gamble: Higher or Lower, and Twenty-One against Great Sage. Luck shaves the house edge, never past even.
   - Realm Conquest: a 3×3 board of realms; a stronger card flips weaker neighbours. */
(function (MD) {
  'use strict';

  MD.data.cardConfig = {
    unlockAbilities: 8,                 // own this many skills and Great Sage opens the table
    deckSize: 20, copies: 2,            // a deck holds 20 cards, at most 2 copies of one skill
    filler: { name: 'Slime Body Slam', p: 1, el: 'physical', k: 'attack' }, // fills a deck you cannot fill yet
    // Card power by skill class (Relic +1, mastery +1 per 4 levels, +1 per evolution stage up to +2)
    classPower: { common: 2, intrinsic: 2, extra: 3, magic: 3, resistance: 3, stand: 4, servant: 4, hero: 4, protection: 5, unique: 5, ultimate: 7, manas: 8 },
    relicPower: 1, masteryStep: 4, masteryMax: 2, stageMax: 2,
    dailyRewards: 6,                    // rewarded wins per day, shared by Duel, Draft and Conquest
    duel: { hp: 20, hand: 5, turns: 20, maxDmg: 10, advantage: 2, hexPower: 1, auraPower: 1, guardHeal: 2,
      bossCurve: { base: 2.8, span: 6.1, scale: 12 } }, // enemy card power at realm i (realm order) = base + span × (1 − e^(−i/scale)): 2.8 → ≈8.5
    draft: { floors: 8, hp: 14, hand: 4, turns: 16, start: 5, offer: 3, devour: 3,
      curve: { base: 2.0, per: 0.3 },    // enemy card power on floor f (1-based) = base + per × (f − 1)
      offerAbove: 2 },                   // offers sit around the floor's power + this
    enemyClassBias: 0.35,               // enemy cards: ±0.35 power per class step away from Stand-level (4)
    conquest: { hand: 5, cellBonus: 1 },
    /* Rewards grow with the realm (×1.25 Realm Fragments and ×1.3 materials per realm in realm order, so a rewarded win is
       about 1% of what a player there has saved up) plus minutes of current Essence income. The realm step is capped at the
       furthest main (non-secret) realm you have reached, so a secret realm found early does not pay ahead of your progress.
       Small on purpose: the games are for fun and cosmetics, not a new farm. Draft rewards use the furthest realm reached. */
    rewards: { fragGrowth: 1.25, matGrowth: 1.3,
      duelFirst: { frags: 4, mats: 2, mins: 30 },     // first win against each boss (outside the daily limit)
      win: { frags: 2, mats: 1, mins: 10 },           // a rewarded Duel or Conquest win
      draftFloor: { frags: 1, mats: 0, mins: 2 },     // per floor cleared in a rewarded Draft run
      draftClear: { frags: 4, mats: 2, mins: 10 } },  // on top, for all 8 floors
    gamble: {
      stakes: [1, 5, 15],                // minutes of current Essence income
      minStake: 50,
      edge: { base: 0.04, perLuck: 0.00007, min: 0.005 }, // Higher or Lower: house edge after luck
      hl: { ranks: 13, maxSteps: 10, maxMult: 50 },
      bj: { values: 11, dealerStands: 17, natural: 1.5, trick: 5, saveBase: 0, savePerLuck: 0.00006, saveMax: 0.03 }
      // Twenty-One with these rules returns ≈98.9% of stakes with perfect play (99.6% at the luck cap): checked in tests
    }
  };

  /* Great Sage's Wheel: each element overpowers the next one in the ring (+2 power when it meets it). */
  MD.data.cardWheel = ['water', 'fire', 'poison', 'physical', 'sonic', 'lightning', 'holy', 'arcane'];
  MD.data.cardWheelText = {
    water: 'douses fire', fire: 'burns poison away', poison: 'seeps through armour (physical)', physical: 'smothers sound (sonic)',
    sonic: 'scatters lightning', lightning: 'strikes the righteous (holy)', holy: 'dispels arcane', arcane: 'bends water'
  };

  /* What a card does besides its power, from the skill it shows. */
  MD.data.cardKinds = {
    attack: { name: 'Strike', icon: '⚔', text: 'Plain clash: the higher card deals the difference + 1.' },
    guard: { name: 'Guard', icon: '🛡', text: 'Losing, you take half. Winning, it deals only 1 but heals 2.' },
    hex: { name: 'Hex', icon: '☄', text: 'Win or lose, the enemy\'s next card gets −1.' },
    aura: { name: 'Aura', icon: '✧', text: 'Win or lose, your next card gets +1.' }
  };

  /* Card backs: cosmetic only. A realm's back comes from your first Duel win against its final boss. */
  MD.data.cardBacks = {
    slime: { name: 'Sealed Cave', emblem: 'slime', bg: 'linear-gradient(135deg,#1b2a4a,#2b6fd6)', text: 'Every slime starts here.' },
    stomach: { name: 'Inside the Stomach', emblem: 'slime', bg: 'linear-gradient(135deg,#2a0f3a,#7a2bd6)', text: 'Clear all 8 floors of a Predator Draft.' },
    sage: { name: 'Great Sage\'s Ledger', emblem: 'slime', bg: 'linear-gradient(135deg,#0f2a2a,#2bb3a0)', text: 'Climb all 10 steps of Higher or Lower.' },
    conqueror: { name: 'Nine Worlds', emblem: 'slime', bg: 'linear-gradient(135deg,#3a2a0f,#d6a02b)', text: 'Win Realm Conquest holding all 9 realms.' }
  };

  MD.data.achievementCats.cards = 'Card Table';
  Object.assign(MD.data.achievements, {
    cardDuel1: { cat: 'cards', name: 'Analysis Complete: You Lose', desc: 'Win a Skill Deck Duel.', pts: 5, check: st => !!(st.cards && st.cards.duel.wins >= 1) },
    cardDuel10: { cat: 'cards', name: 'Deck Devourer', desc: 'Beat 10 different realm bosses in Skill Deck Duels.', pts: 15, title: 'Duelist', check: st => !!(st.cards && Object.keys(st.cards.duel.beat).length >= 10), progress: st => [Math.min(10, Object.keys(st.cards.duel.beat).length), 10] },
    cardDraft: { cat: 'cards', name: 'Eat Your Opponent\'s Hand', desc: 'Clear all 8 floors of a Predator Draft.', pts: 10, title: 'Glutton of the Draft', check: st => !!(st.cards && st.cards.draft.clears >= 1) },
    cardGamble: { cat: 'cards', name: 'Calculated', desc: 'Climb all 10 steps of Higher or Lower, or win Twenty-One with five cards.', pts: 10, check: st => !!(st.cards && (st.cards.gamble.hlBest >= 10 || st.cards.gamble.tricks >= 1)) },
    cardConquest: { cat: 'cards', name: 'Nine Worlds', desc: 'Win a game of Realm Conquest holding all 9 realms.', pts: 10, title: 'Conqueror of Worlds', check: st => !!(st.cards && st.cards.conquest.sweeps >= 1) }
  });
})(window.MD);

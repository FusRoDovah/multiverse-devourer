/* data/minigameskills.js — minigame skills (v1.112.0): five Unique Skills that change how a minigame plays, plus riders —
   a minigame rule added to skills you already have. scripts/minigameskills.js (MD.mgs) runs every rule; the minigames call in.
   None of them play a minigame for you (owner's pick, 2026-12-13): each one changes a rule while you play. Loaded after data/utility.js. */
(function (MD) {
  'use strict';
  const D = MD.data, AB = D.abilities;
  const SC = { perLevel: 0.1, perMastery: 0.04 };
  const up = (base, growth) => ({ base, growth: growth || 1.6, maxLevel: 10 });
  const skill = o => Object.assign({ category: 'utility', element: null, active: null, passive: null, slottable: false, scaling: SC, counters: [], synergies: [], restrictions: [], evolutionBranches: [], utility: true, minigame: true }, o);

  // Food Chain: two more allies teach their Unique once evolved and awake
  Object.assign(D.foodChain, { kurobe: 'researcher', diablo: 'tempter' });

  D.minigameConfig = {
    researcherSlow: 0.7,           // Researcher: the forge marker sweeps at 70% speed on strikes 2 and 3
    telepathyPatience: 2,          // Telepathy: each game costs D'Arby 2 patience instead of 1
    chosenWins: 3,                 // beat Masayuki 3 times at the Founder's Festival tournament for Chosen One
    chosenMedals: 0.25,            // Chosen One: +25% Founder's Medals
    foolsWorldOnce: 1,
    lightning: { chain: 2, chainRange: 3.5 },
    thought: { secs: 3, cd: 12, slow: 0.25 },
    explosion: { catches: 10, hearts: 10, essenceMin: 5 },
    exploitSecs: 5, exploitRuns: 2,
    trainingMult: 2, penaltySpeed: 1.25
  };

  Object.assign(AB, {
    researcher: skill({ id: 'researcher', name: 'Researcher', rarity: 'unique',
      description: 'Kurobe\'s Unique Skill, shared through Food Chain once he awakens as a Mystic Oni. The swordsmith of Tempest studies every blade he makes until he knows it better than its owner — and then he can make it again, half asleep.',
      source: { type: 'foodChain', ally: 'kurobe' }, passive: { crit: 0.03, essencePct: 0.03 }, upgrade: up(4e6) }),
    tempter: skill({ id: 'tempter', name: 'Tempter', rarity: 'unique',
      description: 'Diablo\'s Unique Skill, shared through Food Chain once he becomes a Devil Lord. The Primordial of Black speaks, and the listener finds that they always agreed with Rimuru. Demon Lords are harder. Not impossible.',
      source: { type: 'foodChain', ally: 'diablo' }, passive: { luck: 5, essencePct: 0.04 }, upgrade: up(5e10, 1.7) }),
    telepathy: skill({ id: 'telepathy', name: 'Telepathy', rarity: 'unique',
      description: 'Saiki Kusuo hears every thought within 200 metres and cannot turn it off. He finds it exhausting. Win a boss fight in his realm without drawing any attention, and he lends it to you — mostly so you will leave quietly.',
      source: { type: 'saiki' }, passive: { analysisPct: 0.1, playerEvasion: 0.02 }, upgrade: up(3e9, 1.7) }),
    chosenOne: skill({ id: 'chosenOne', name: 'Chosen One', rarity: 'unique',
      description: 'Masayuki\'s Unique Skill. Nobody has seen him land a hit, yet everyone is sure he won — and somehow, when he is near, the outcome agrees. Beat him three times in front of his fans and the skill decides you are the hero now.',
      source: { type: 'festival', foe: 'masayuki' }, passive: { luck: 8, visitorPct: 0.1 }, upgrade: up(2e8) }),
    justAsPlanned: skill({ id: 'justAsPlanned', name: 'Just as Planned', rarity: 'unique', raidOnly: 'jaldabaoth',
      description: 'Raid-exclusive (Jaldabaoth\'s Invasion). Demiurge plays every game five moves ahead, and when a move fails he explains that it was part of the plan. Usually it was. Taken from the mask of the "demon emperor" after his invasion.',
      source: { type: 'raid', raid: 'jaldabaoth' }, passive: { crit: 0.04, analysisPct: 0.05 }, upgrade: up(5e12, 1.7), restrictions: ['Raid-exclusive'] })
  });
  D.raids.jaldabaoth.exclusive.abilities.push('justAsPlanned');

  /** Riders: a minigame rule on a skill you already have. The ability's card shows the text; MD.mgs runs the rule. */
  D.minigameRiders = {
    greatSage: { game: 'Great Sage\'s Gamble', text: 'Twenty-One shows the chance that your next card busts. As Raphael it also reads Great Sage\'s hidden card; as Ciel, one wrong Higher or Lower guess a game becomes a push' },
    foolsWorld: { game: 'Skill Deck Duel', text: 'Once per duel, stop time for a turn: every hex and aura fails, on both sides' },
    predator: { game: 'Predator Draft and Demon Purge', text: 'As Beelzebuth you eat two cards from every beaten enemy and devour Demon Purge bosses whole; as Azathoth the offer always holds the enemy\'s strongest card' },
    blackLightning: { game: 'Demon Purge', text: 'A fourth weapon (key 4): hitscan black lightning that chains to two more demons, fed by acid' },
    thought: { game: 'Demon Purge', text: 'Hold Shift for 3 s of bullet time (demons at quarter speed), 12 s to recharge' },
    hertaMagic: { game: 'Simulated Run', text: 'One free blessing reroll per fight, and every run starts with a free 1★ blessing of your Path' },
    explosion: { game: 'Cabbage Season', text: 'Once per season, EXPLOSION! catches the whole flock at once (10 cabbages)' },
    silverWolf999: { game: 'Exploit', text: 'Exploit gives you 5 more seconds, and works twice per boss' },
    dailyTraining: { game: 'System Daily Quests', text: '100 push-ups, every day: the Defeat enemies quest counts double, and the Penalty Zone clock runs 25% faster' }
  };
})(window.MD);

/* data/simrun.js — Simulated Run (v1.107.0, PATHSTRIDER's style feature): a 12-fight roguelite run modelled on Herta's
   Simulated Universe. After each fight you take one of three blessings of your Path; three of one Path wake its Resonance.
   Blessings last for the run only. Logic: scripts/simrun.js (MD.simrun). Pure data. */
(function (MD) {
  'use strict';
  MD.data.simrunConfig = {
    fights: 12, elites: [5, 11], boss: 12,
    // Difficulty levels, as in the Simulated Universe: level 1 matches your frontier zone's enemies (by EP); each level is
    // ×`step` stronger. Clearing a level opens the next. Players soon outgrow their zones, so the levels climb fast at first.
    step: 3,
    ramp: [1, 2.5],              // regular fights from fight 1 to fight 12, × the level's EP
    eliteX: 2, bossX: 3,         // elites and the boss, × the ramp at their fight
    eliteHeal: 0.3,              // HP back after an elite
    restHeal: 0.1,               // HP back between other fights
    choices: 3, otherPath: 0.25, // chance per offered slot to show another Path's blessing
    odds: { 3: 0.1, 2: 0.3 },    // star odds of an offered blessing (the rest are 1★)
    eliteOdds: { 3: 0.25, 2: 0.5 },
    resonanceAt: 3,
    autoPickAfter: 60,
    maxFight: 120,               // seconds: a fight the simulation cannot resolve counts as a win           // seconds: an open pick resolves itself (the leftmost) so an idle run never stalls
    perWin: { mins: 1, frags: 2, mats: 1 },       // given at the end, × fights won
    clearBox: { mins: 20, frags: 30, mats: 6 },   // the first full clear each day; ×2 on the first clear each week, ×1.5 with Fuli's Archive
    weeklyMult: 2,
    lowLevel: 0.25               // rewards on a level more than one below your highest open level (no farming easy levels)
  };

  // Path Resonance: switched on by holding `resonanceAt` blessings of one Path (one per run, the first to get there).
  MD.data.simrunResonance = {
    destruction: { name: 'Resonance: Nanook\'s Pyre', text: 'Below 50% HP, deal +40% damage. Once per run, a lethal hit leaves you at 1 HP instead.' },
    erudition: { name: 'Resonance: Nous\' Theorem', text: 'Every 5th skill hit is echoed: +60% damage.' },
    preservation: { name: 'Resonance: Qlipoth\'s Amber', text: 'Overflow healing becomes a shield, up to 30% of max HP.' },
    hunt: { name: 'Resonance: Lan\'s Mark', text: 'Each crit on an elite or boss adds +3% damage against it, up to 15 stacks.' },
    abundance: { name: 'Resonance: Yaoshi\'s Bloom', text: 'Lifesteal works on skill hits too. Healing above full HP adds +1% damage per 10% overheal, up to +10% (this fight).' },
    harmony: { name: 'Resonance: Xipe\'s Chorus', text: 'Each different ally, shadow or pup that has struck this fight gives you +4% damage, up to +40%.' },
    nihility: { name: 'Resonance: IX\'s Void', text: 'Each debuff on an enemy (stun, slow, poison, weaken, frozen, armour break, burn) makes it take +8% damage.' },
    remembrance: { name: 'Resonance: Fuli\'s Record', text: 'A kill freezes the next enemy for 2 s. A frozen enemy takes +25% damage.' },
    elation: { name: 'Resonance: Aha\'s Punchline', text: 'Crits have a 15% chance to strike again at once.' }
  };

  const B = (path, star, name, text, mods, fx) => ({ path, star, name, text, mods: mods || {}, fx: fx || null });
  MD.data.simrunBlessings = {
    // Destruction (Nanook)
    rage: B('destruction', 1, 'Rage', '+15% ATK', { atkPct: 0.15 }),
    recklessness: B('destruction', 1, 'Recklessness', '+12% damage, +5% damage taken', { dmgPct: 0.12, dmgTakenPct: 0.05 }),
    bloodletting: B('destruction', 2, 'Bloodletting', 'Each of your hits costs 0.5% HP (never below 1); +25% damage', { dmgPct: 0.25 }, 'bloodletting'),
    lastStand: B('destruction', 2, 'Last Stand', 'Below 30% HP, +30% damage', null, 'lastStand'),
    nanookIre: B('destruction', 3, 'Nanook\'s Ire', 'Crits deal +1× damage while you are below 50% HP', null, 'nanookIre'),
    // Erudition (Nous)
    focus: B('erudition', 1, 'Focus', '+15% ability damage', { abilityDmgPct: 0.15 }),
    insight: B('erudition', 1, 'Insight', '−10% skill cooldowns', { cooldownPct: 0.1 }),
    chainThought: B('erudition', 2, 'Chain Thought', 'Skill hits echo for 40% more damage', null, 'chainThought'),
    overflow: B('erudition', 2, 'Overflow', '+20% max mana, skills cost 15% less', { manaPct: 0.2, manaCostPct: 0.15 }),
    nousEquation: B('erudition', 3, 'Nous\' Equation', 'The first skill hit of each fight deals ×3', null, 'nousEquation'),
    // Preservation (Qlipoth)
    bulwark: B('preservation', 1, 'Bulwark', '+20% DEF', { defPct: 0.2 }),
    fortitude: B('preservation', 1, 'Fortitude', '+12% max HP', { hpPct: 0.12 }),
    amberShell: B('preservation', 2, 'Amber Shell', 'Start each fight with a shield of 15% max HP', null, 'amberShell'),
    counterweight: B('preservation', 2, 'Counterweight', '20% of the damage your DEF blocks is dealt back', null, 'counterweight'),
    qlipothWall: B('preservation', 3, 'Qlipoth\'s Wall', 'Once per fight, a hit over 25% of max HP is cut in half', null, 'qlipothWall'),
    // The Hunt (Lan)
    sharpshot: B('hunt', 1, 'Sharpshot', '+8% crit chance', { crit: 0.08 }),
    tracking: B('hunt', 1, 'Tracking', '+15% damage to bosses and elites', null, 'tracking'),
    swiftKill: B('hunt', 2, 'Swift Kill', '+20% attack speed for 5 s after a crit', null, 'swiftKill'),
    weakPoint: B('hunt', 2, 'Weak Point', 'Crits ignore 30% of the enemy\'s DEF', null, 'weakPoint'),
    lansArrow: B('hunt', 3, 'Lan\'s Arrow', 'The first hit of each fight always crits, for ×2', null, 'lansArrow'),
    // Abundance (Yaoshi)
    bloom: B('abundance', 1, 'Bloom', 'Regenerate 0.4% max HP per second', { regenPct: 0.004 }),
    sap: B('abundance', 1, 'Sap', '+3% lifesteal', { lifesteal: 0.03 }),
    secondWind: B('abundance', 2, 'Second Wind', 'Heal 15% after each fight', null, 'secondWind'),
    overgrowth: B('abundance', 2, 'Overgrowth', 'Healing +30%', null, 'overgrowth'),
    yaoshiGift: B('abundance', 3, 'Yaoshi\'s Gift', 'Once per run, survive a lethal hit and heal to 50%', null, 'yaoshiGift'),
    // Harmony (Xipe)
    chorus: B('harmony', 1, 'Chorus', 'Allies, shadows and pups +20% damage', { allyDmgPct: 0.2 }),
    rhythm: B('harmony', 1, 'Rhythm', '+5% damage', { dmgPct: 0.05 }),
    encore: B('harmony', 2, 'Encore', 'Allies, shadows and pups act 20% sooner', { allyCdPct: 0.2 }),
    crescendo: B('harmony', 2, 'Crescendo', '+2% damage per fight won this run, up to +20%', null, 'crescendo'),
    xipeSong: B('harmony', 3, 'Xipe\'s Song', 'Allies, shadows and pups +40% damage; you regenerate 0.5% max HP per second', { allyDmgPct: 0.4, regenPct: 0.005 }),
    // Nihility (IX)
    dread: B('nihility', 1, 'Dread', 'Enemies deal 8% less', { enemyAtkReduce: 0.08 }),
    wither: B('nihility', 1, 'Wither', 'Your hits poison the enemy for 4 s', null, 'wither'),
    hollow: B('nihility', 2, 'Hollow', 'Stuns last 30% longer', { stunDurPct: 0.3 }),
    entropy: B('nihility', 2, 'Entropy', 'Enemies below 30% HP take +20% damage', null, 'entropy'),
    ixSilence: B('nihility', 3, 'IX\'s Silence', 'Elites and bosses start each fight weakened: −15% ATK, −15% DEF', null, 'ixSilence'),
    // Remembrance (Fuli)
    recall: B('remembrance', 1, 'Recall', '+20% XP and Essence', { xpPct: 0.2, essencePct: 0.2 }),
    frostMemory: B('remembrance', 1, 'Frost Memory', '10% chance on hit to slow the enemy for 2 s', null, 'frostMemory'),
    echo: B('remembrance', 2, 'Echo', 'Each kill gives +5% damage for the next fight', null, 'echo'),
    keepsake: B('remembrance', 2, 'Keepsake', 'Blessing picks show 4 choices instead of 3', null, 'keepsake'),
    fuliArchive: B('remembrance', 3, 'Fuli\'s Archive', 'This run\'s rewards are 50% bigger', null, 'fuliArchive'),
    // Elation (Aha)
    fortune: B('elation', 1, 'Fortune', '+15 luck', { luck: 15 }),
    punchline: B('elation', 1, 'Punchline', '+0.2× crit damage', { critMult: 0.2 }),
    wildCard: B('elation', 2, 'Wild Card', 'Each fight, a random stat gets +25% (ATK, HP, DEF, damage or speed)', null, 'wildCard'),
    pieInTheFace: B('elation', 2, 'Pie in the Face', '10% chance to stun on crit', null, 'pieInTheFace'),
    ahaEncore: B('elation', 3, 'Aha\'s Encore', 'Each blessing you take after this also gives a random 1★ from any Path', null, 'ahaEncore')
  };
})(window.MD);

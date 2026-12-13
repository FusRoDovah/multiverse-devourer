/* data/system.js — the System (pure data): code PLAYER awakens the slime as a Player (Solo Leveling's System, v1.104.0).
   A second level track fed by kills and bosses (and absorptions as a Devourer), five stats you place yourself, Daily Quests
   with the Penalty Zone, the Job Change trial and hidden quests that grant System titles. Logic: scripts/system.js (MD.system). */
(function (MD) {
  'use strict';

  MD.data.systemConfig = {
    // Player XP: from the lifetime counters, so offline progress counts too
    xp: { kill: 1, boss: 50, absorb: 1 },        // absorb: only as a Devourer
    need: L => Math.round(20 * Math.pow(L, 1.5)), // XP from level L to L + 1
    maxLevel: 200,
    pointsPerLevel: 3,
    soft: 150,                                   // effective points = p / (1 + p / soft)
    daily: { count: 4, points: 3, box: { mins: 10, frags: 30, mats: 6 }, penaltySecs: 240, penaltyMult: 1.5, penaltyPoints: 1, penaltyBox: { mins: 5, frags: 15, mats: 3 } },
    job: { level: 40, kills: 30, monarchLevel: 80, changeMins: 60 }
  };

  /* The five stats: `per` is the bonus per effective point. STR and VIT multiply everything else (like meals), the rest add. */
  MD.data.systemStats = {
    str: { short: 'STR', name: 'Strength', icon: '💪', per: { atkPct: 0.002 }, text: '+0.2% ATK per point (multiplies all other ATK bonuses)' },
    vit: { short: 'VIT', name: 'Vitality', icon: '❤', per: { hpPct: 0.0025 }, text: '+0.25% max HP per point (multiplies all other HP bonuses)' },
    agi: { short: 'AGI', name: 'Agility', icon: '💨', per: { speedPct: 0.002, playerEvasion: 0.0005 }, text: '+0.2% attack speed and +0.05% evasion per point' },
    int: { short: 'INT', name: 'Intelligence', icon: '🔷', per: { manaPct: 0.003, abilityDmgPct: 0.003 }, text: '+0.3% max mana and ability damage per point' },
    sense: { short: 'SENSE', name: 'Sense', icon: '👁', per: { crit: 0.001, windupPct: 0.002 }, text: '+0.1% crit chance and +0.2% longer enemy wind-ups per point' }
  };

  /* Daily Quests: progress is a lifetime counter (state.stats, or state.system.counters) minus its value at the start of the day. */
  MD.data.systemQuests = {
    kills: { name: 'Defeat enemies', icon: '⚔', stat: 'kills', n: 1500 },
    absorbs: { name: 'Absorb with Predator', icon: '🫧', stat: 'absorbs', n: 1000 },
    casts: { name: 'Cast skills', icon: '✦', stat: 'spellCasts', n: 300 },
    bosses: { name: 'Defeat bosses', icon: '★', stat: 'bossKills', n: 5 },
    crits: { name: 'Land critical hits', icon: '💥', stat: 'crits', n: 500 },
    raid: { name: 'Clear a raid', icon: '⚑', stat: 'raidClears', n: 1, needs: st => Object.keys(st.raids.cleared || {}).length > 0 },
    floors: { name: 'Clear dungeon floors', icon: '⛬', counter: 'floors', n: 3, needs: st => (st.dungeons.runs || 0) > 0 }
  };

  /* Jobs: one passive each and one rule (scripts/system.js). `mods(e)` gets the effective points of every stat. */
  MD.data.systemJobs = {
    necromancer: { name: 'Necromancer', icon: '💀', needs: 'Command a Shadow Army (Solo Leveling)',
      text: 'Shadow soldiers grow with INT (+0.5% Shadow Army power per effective INT point) and +10 shadow cap.',
      mods: e => ({ shadowCap: 10, shadowPowerPct: 0.005 * e.int }) },
    monarch: { name: 'Shadow Monarch', icon: '👑', from: 'necromancer', needs: 'Necromancer, Player Level 80 and The Jeju Island Raid cleared',
      text: 'The second Job Change: +1% Shadow Army power per effective INT point, +25 shadow cap and +5% damage.',
      mods: e => ({ shadowCap: 25, shadowPowerPct: 0.01 * e.int, dmgPct: 0.05 }) },
    devourer: { name: 'Devourer', icon: '🫧', needs: '—',
      text: 'The TenSura job: every absorption also gives Player XP, and Predator\'s stomach holds 5 more imprints.',
      mods: () => ({}) },
    assassin: { name: 'Assassin', icon: '🗡', needs: '—',
      text: 'Your first hit on every enemy is a guaranteed critical hit, +0.5% stronger per effective AGI and SENSE point.',
      mods: () => ({}) }
  };

  /* Hidden quests: surprise System windows. `check(st, S)` is a pure function of the state (S = MD.state.system).
     Each grants a System title with one small effect (one title equipped at a time). */
  const kb = (st, ids) => ids.reduce((a, id) => a + ((st.stats.killsBy || {})[id] || 0), 0);
  MD.data.systemHidden = {
    wolfSlayer: { title: 'Wolf Slayer', text: 'Defeat 1,000 wolves.', check: st => kb(st, ['direWolf', 'direWolfLeader', 'acidWolf']) >= 1000, mods: { atkPct: 0.02 }, eff: '+2% ATK' },
    adversity: { title: 'One Who Overcame Adversity', text: 'Win a fight with less than 1% HP left.', check: (st, S) => (S.counters.clutch || 0) >= 1, mods: { lowHpRegen: 0.01 }, eff: 'Below 30% HP: regenerate 1% max HP per second' },
    stubborn: { title: 'The Stubborn', text: 'Lose to the same enemy 10 times.', check: st => Object.values(st.stats.deathsBy || {}).some(n => n >= 10), mods: { bossDmgPct: 0.05 }, eff: '+5% damage to bosses' },
    weakest: { title: 'The Weakest Hunter', text: 'Be defeated 100 times.', check: st => st.stats.deaths >= 100, mods: { hpPct: 0.03 }, eff: '+3% max HP' },
    demonHunter: { title: 'Demon Hunter', text: 'Defeat 500 demons.', check: st => kb(st, ['crimsonDemon', 'maidDemon', 'demonMage', 'demonNoble', 'lesserDemon', 'baran']) >= 500, mods: { dmgPct: 0.03 }, eff: '+3% damage' },
    godEater: { title: 'Eater of Gods', text: 'Let Predator devour a God-grade item.', check: st => Object.keys((st.equipment && st.equipment.imprints) || {}).some(id => MD.data.equipment[id] && MD.data.equipment[id].rarity === 'god'), mods: { materialPct: 0.1 }, eff: '+10% materials' },
    glutton: { title: 'Bottomless', text: 'Absorb 100,000 times.', check: st => st.stats.absorbs >= 100000, mods: { essencePct: 0.05 }, eff: '+5% Essence' },
    caster: { title: 'Ten Thousand Spells', text: 'Cast 10,000 skills.', check: st => (st.stats.spellCasts || 0) >= 10000, mods: { abilityDmgPct: 0.03 }, eff: '+3% ability damage' },
    critical: { title: 'Vital Point Seeker', text: 'Land 100,000 critical hits.', check: st => (st.stats.crits || 0) >= 100000, mods: { critMult: 0.1 }, eff: '+0.1× critical damage' },
    raider: { title: 'Raid Regular', text: 'Clear 100 raids.', check: st => (st.stats.raidClears || 0) >= 100, mods: { raidDmgPct: 0.05 }, eff: '+5% raid damage' },
    legion: { title: 'Lord of a Legion', text: 'Command 100 shadow soldiers.', check: st => (st.shadows.soldiers || 0) >= 100, mods: { shadowPowerPct: 0.05 }, eff: '+5% Shadow Army power' },
    walker: { title: 'World Walker', text: 'Reach 15 realms.', check: st => Object.keys(st.realm.unlocked || {}).length >= 15, mods: { xpPct: 0.05 }, eff: '+5% XP' },
    reborn: { title: 'Reborn', text: 'Reincarnate for the first time.', check: st => st.prestige.count >= 1, mods: { essencePct: 0.03 }, eff: '+3% Essence' },
    climber: { title: 'Tower Climber', text: 'Reach floor 100 of the Infinite Tower.', check: st => (st.tower.best || 0) >= 100, mods: { defPct: 0.03 }, eff: '+3% DEF' },
    nightOwl: { title: 'Night Owl', text: 'Play between 2 and 4 in the morning.', check: (st, S) => !!S.counters.nightOwl, mods: { luck: 5 }, eff: '+5 luck' },
    grinder: { title: 'Daily Grinder', text: 'Finish the Daily Quests 7 days in a row.', check: (st, S) => S.daily.best >= 7, mods: { xpPct: 0.03 }, eff: '+3% XP' },
    survivor: { title: 'Penalty Survivor', text: 'Survive the Penalty Zone.', check: (st, S) => (S.counters.penalties || 0) >= 1, mods: { playerEvasion: 0.01 }, eff: '+1% evasion' },
    awakened: { title: 'Player', text: 'Reach Player Level 50.', check: (st, S) => S.level >= 50, mods: { dmgPct: 0.02 }, eff: '+2% damage' },
    sLevel: { title: 'National Level Hunter', text: 'Reach Player Level 100.', check: (st, S) => S.level >= 100, mods: { dmgPct: 0.04, hpPct: 0.02 }, eff: '+4% damage, +2% max HP' },
    changed: { title: 'One Who Changed', text: 'Complete the Job Change.', check: (st, S) => !!S.job, mods: { masteryPct: 0.1 }, eff: '+10% mastery gain' }
  };
})(window.MD);

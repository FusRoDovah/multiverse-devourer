/* data/tower.js — the Infinite Tower (Phase 4a, pure data).
   Floors are deterministic: floor N always has the same enemy and the same rules (seeded by N), so records mean
   something. Threat = BASE × GROWTH^(N−1). Every BOSS_EVERY floors is a boss (zone bosses and raid bosses).
   Rules start at RULES_FROM, a second one at TWO_RULES_FROM, a third at THREE_RULES_FROM. */
(function (MD) {
  'use strict';
  MD.data.towerConfig = {
    BASE: 40, GROWTH: 1.05, BOSS_EVERY: 10, BOSS_MULT: 1.3, CHECKPOINT: 10,
    RULES_FROM: 5, TWO_RULES_FROM: 25, THREE_RULES_FROM: 60,
    HEAL_BETWEEN: 0.25, MANA_BETWEEN: 0.5,
    unlock: [{ type: 'raid', raid: 'destroyer' }, { type: 'realm', realm: 'overlord' }]
  };

  /* Floor rules. `k` scales every penalty (Rule Adaptation research lowers it). Effects are applied in scripts/tower.js. */
  MD.data.towerRules = {
    ironHide: { name: 'Iron Hide', icon: '⛨', text: k => 'Enemy armour +' + Math.round(100 * k) + '%' },
    giant: { name: 'Giant', icon: '⬆', text: k => 'Enemy HP +' + Math.round(80 * k) + '%' },
    brutal: { name: 'Brutal', icon: '💢', text: k => 'Enemy ATK +' + Math.round(40 * k) + '%' },
    swift: { name: 'Swift', icon: '💨', text: k => 'Enemy acts ' + Math.round(40 * k) + '% faster' },
    regenerating: { name: 'Regenerating', icon: '✚', text: k => 'Enemy regenerates ' + (1 * k).toFixed(1) + '% HP per second' },
    timed: { name: 'Time Limit', icon: '⏳', text: k => 'Win within ' + Math.round(45 / k) + ' seconds' },
    sealed: { name: 'Magic Seal', icon: '🚫', text: k => 'Your abilities deal ' + Math.round(50 * k) + '% less damage' },
    glass: { name: 'Glass Cannon', icon: '🍷', text: k => 'You deal +50% damage but take +' + Math.round(50 * k) + '%' },
    fog: { name: 'Fog', icon: '🌫', text: k => k < 1 ? 'Telegraphs hidden until 50% analysis' : 'Telegraphs are hidden (Spirit Sight still sees them)' }
  };
})(window.MD);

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

  /* Floor events (v1.72.1… v1.73.0): after clearing some floors, something happens on the stairs before the next fight. Which floors
     have an event — and which one — is deterministic (seeded by the floor), never around a boss floor, never in the Rift. The fights
     themselves are unchanged, so records keep their meaning. `value` = what one monster of the next floor is worth (Essence). */
  MD.data.towerEventConfig = { from: 5, chance: 0.14, autoAfter: 60, raphaelAfter: 3 };
  MD.data.towerEvents = {
    merchant: { name: 'A Wandering Merchant', icon: '🧳', text: 'A merchant from Blumund has somehow set up shop on the stairs. "Climbers always need something."',
      options: [{ id: 'draught', label: 'Healing draught', cost: 2, desc: 'Restore all HP and mana.' }, { id: 'whetstone', label: 'Magisteel whetstone', cost: 3, desc: '+25% damage for the next 5 floors.' }, { id: 'leave', label: 'Walk on', desc: 'Keep your Essence.' }] },
    treasure: { name: 'A Cursed Treasure', icon: '💀', text: 'A chest glows on the landing. Great Sage notes a curse woven into the lock.',
      options: [{ id: 'take', label: 'Open it', desc: 'Essence (×6 a monster here) and, from floor 20, a Tower Seal — but the next 3 floors\' enemies hit 30% harder.' }, { id: 'leave', label: 'Leave it', desc: 'Some things are better left closed.' }] },
    shortcut: { name: 'A Hidden Shortcut', icon: '🕳', text: 'A crack in the wall leads up — past the next floors. The climb through it looks rough.',
      options: [{ id: 'take', label: 'Squeeze through', desc: 'Skip up to 2 floors (never a guardian floor) but lose 15% HP. Skipped floors give no first-clear rewards.' }, { id: 'leave', label: 'Take the stairs', desc: 'The long way.' }] },
    shrine: { name: 'A Quiet Room', icon: '🕯', text: 'A small room with a lit candle. Nothing attacks you here.',
      options: [{ id: 'rest', label: 'Rest', desc: 'Restore 50% HP and all mana.' }, { id: 'meditate', label: 'Meditate', desc: '+150 mastery for every ability in your loadout and 15% HP.' }] },
    echo: { name: 'A Fallen Climber', icon: '📜', text: 'Someone climbed this far before you. They left notes — and a pack.',
      options: [{ id: 'notes', label: 'Read the notes', desc: '+10% damage for the rest of this climb; Great Sage studies the next 3 floors\' enemies (+25% analysis).' }, { id: 'pack', label: 'Take the pack', desc: 'Restore 30% HP and Essence (×3 a monster here).' }] }
  };
})(window.MD);

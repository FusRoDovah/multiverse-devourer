/* data/fate.js — the Holy Grail War: Servant classes and the Servant slot (Fate realm, pure data).
   A Servant is an ability with `servant: classId`. It lives in its own slot (state.servant), never in the loadout.
   While summoned: the class skills (mods) and the Servant's own passive apply, and its active is the Noble Phantasm,
   released when the NP gauge reaches 100%. Command Seals fill the gauge at once.
   Class affinity (deal / take) applies against enemies with `traits.servantClass` while you have a Servant summoned. */
(function (MD) {
  'use strict';
  MD.data.fateConfig = {
    npPerBasic: 5,        // NP gauge per basic attack that lands
    npPerCast: 8,         // per ability cast
    npPerHitTaken: 3,     // per hit taken
    seals: 3,             // Command Seals (max)
    sealRegenSec: 1200,   // one Seal returns every 20 minutes (offline too)
    advantage: { deal: 1.5, take: 0.7 }, disadvantage: { deal: 0.7, take: 1.5 },
    berserker: { deal: 1.5, take: 1.4 }, // a Berserker deals and takes more against every class
    grailRule: 0.5        // Holy Grail War: damage to a Servant without one of your own
  };

  MD.data.servantClasses = {
    saber: { name: 'Saber', icon: '⚔', beats: 'lancer', skill: 'Magic Resistance', mods: { dmgPct: 0.06, resist: { arcane: 0.2, fire: 0.1, lightning: 0.1 } },
      text: '+6% damage, resist magic (arcane 20%, fire and lightning 10%)' },
    archer: { name: 'Archer', icon: '🏹', beats: 'saber', skill: 'Independent Action', mods: { cooldownPct: 0.08, crit: 0.04 },
      text: '−8% cooldowns, +4% critical chance' },
    lancer: { name: 'Lancer', icon: '🔱', beats: 'archer', skill: 'Battle Continuation', mods: { speedPct: 0.08, accuracy: 0.06, hpPct: 0.05 },
      text: '+8% attack speed, +6% accuracy, +5% HP' },
    rider: { name: 'Rider', icon: '🐎', beats: 'caster', skill: 'Riding', mods: { playerEvasion: 0.05, speedPct: 0.06 },
      text: '+5% evasion, +6% attack speed' },
    caster: { name: 'Caster', icon: '📖', beats: 'assassin', skill: 'Territory Creation', mods: { abilityDmgPct: 0.12, manaRegenPct: 0.15 },
      text: '+12% ability damage, +15% mana regeneration' },
    assassin: { name: 'Assassin', icon: '🗡', beats: 'rider', skill: 'Presence Concealment', mods: { crit: 0.08, critMult: 0.2 },
      text: '+8% critical chance, +0.2× critical damage' },
    berserker: { name: 'Berserker', icon: '💢', beats: null, skill: 'Mad Enhancement', mods: { atkPct: 0.25 },
      text: '+25% ATK; deals ×1.5 to every class but takes ×1.4 from them' }
  };
})(window.MD);

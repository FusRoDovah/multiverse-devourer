/* data/pups.js — Ranga's Pups: tempest wolves you breed, raise and take along as minor allies (pure data).
   Once Ranga is named, he can sire litters. A litter costs Essence and Wolf Fangs and takes real time. Pups inherit their
   parents' traits (each parent trait has a chance to pass on) and may mutate a new one. Up to `packSize` pups run with you:
   their traits apply as stats (scaled by the pup's level) and each one bites in every fight. Only pups in the pack level up. */
(function (MD) {
  'use strict';
  MD.data.pupConfig = {
    unlock: [{ type: 'ally', ally: 'ranga' }],
    kennel: 8, packSize: 2, packSizeTempest: 3,   // +1 pack slot with Council Hall level 5
    breedMin: 30, cost: { essence: 2e5, wolfFang: 12 }, costGrowth: 1.35,  // per litter bred
    litter: [1, 3], inherit: 0.6, mutate: 0.15, maxTraits: 3,
    maxLevel: 20, xpPerKill: 1, xpBase: 25, xpGrowth: 1.18, perLevel: 0.06,
    bite: { mult: 0.35, cd: 6 },
    names: ['Ash', 'Bolt', 'Cinder', 'Dusk', 'Echo', 'Fang', 'Gale', 'Haze', 'Iris', 'Jinx', 'Koro', 'Luna', 'Mist', 'Nova', 'Onyx', 'Pip',
      'Quill', 'Rune', 'Sable', 'Tempest', 'Umbra', 'Vex', 'Wisp', 'Yuki', 'Zephyr', 'Kuro', 'Shiro', 'Arashi', 'Kaze', 'Hoshi']
  };
  /** Traits: per-trait stat bonus at level 1 (× 1 + perLevel × (level − 1)). `w` = mutation weight; `rare` traits only by mutation. */
  MD.data.pupTraits = {
    swift: { name: 'Swift', icon: '💨', mods: { speedPct: 0.03 }, w: 10, text: 'Faster attacks' },
    fang: { name: 'Sharp Fang', icon: '🦷', mods: { atkPct: 0.03 }, w: 10, text: 'More ATK' },
    thickFur: { name: 'Thick Fur', icon: '🧥', mods: { hpPct: 0.04 }, w: 10, text: 'More max HP' },
    shadow: { name: 'Shadow Step', icon: '🌑', mods: { playerEvasion: 0.01 }, w: 7, text: 'Evasion (Shadow Motion runs in the family)' },
    keenNose: { name: 'Keen Nose', icon: '👃', mods: { materialPct: 0.05 }, w: 8, text: 'Sniffs out more materials' },
    lucky: { name: 'Lucky Paw', icon: '🍀', mods: { luck: 2 }, w: 7, text: 'Luck' },
    howl: { name: 'Black Howl', icon: '🌀', mods: { enemyAtkReduce: 0.01 }, w: 6, text: 'Enemies deal less damage' },
    storm: { name: 'Storm Blood', icon: '⚡', mods: { dmgPct: 0.02 }, w: 5, biteElement: 'lightning', text: 'More damage; its bite crackles with lightning' },
    alpha: { name: 'Alpha', icon: '👑', mods: { atkPct: 0.03, hpPct: 0.03 }, w: 2, rare: true, biteMult: 1.6, text: 'Leads the pack: ATK, HP and a stronger bite' },
    starWolf: { name: 'Star Wolf', icon: '🌟', mods: { atkPct: 0.04, speedPct: 0.03, dmgPct: 0.03 }, w: 1, rare: true, biteMult: 2, text: 'Ranga\'s true heir — rare' }
  };
  /** Ranga himself is the first parent: his traits are always offered to the first litters. */
  MD.data.pupFounder = { name: 'Ranga', traits: ['swift', 'fang', 'shadow', 'storm'] };
  /** Ranga's pack: the Tempest Wolves who followed him (and Rimuru) from the start. One of them is always there as a mate
      (parent id −1), so the very first litter needs nothing but Ranga. */
  MD.data.pupPackWolf = { name: 'a Tempest Wolf of Ranga\'s pack', short: 'Pack wolf', traits: ['thickFur', 'keenNose'] };
})(window.MD);

/* data/rift.js — the Multiverse Rift (endgame): weekly modifiers, Rift gear and the Rift Shard shop (pure data). */
(function (MD) {
  'use strict';
  MD.data.riftConfig = {
    GROWTH: 1.045, BOSS_EVERY: 5, BOSS_MULT: 0.8, CHECKPOINT: 10, HEAL_BETWEEN: 0.3, MANA_BETWEEN: 0.5,
    BASE_SCALE: 1.0,   // floor 1 threat = the final main zone's multiplier × this
    SHARDS: f => 1 + Math.floor(f / 10), BOSS_SHARDS: 3, HISTORY: 8
  };
  // Weekly boons: one is drawn each week next to two Tower rules (the rules make enemies harder; the boon helps you)
  MD.data.riftBoons = {
    bounty: { name: 'Bounty Week', icon: '💰', text: '+50% Rift Shards' },
    focus: { name: 'Focused Mind', icon: '🔮', text: 'Your abilities deal +30% damage in the Rift', mods: { abilityDmgPct: 0.3 } },
    secondWind: { name: 'Second Wind', icon: '🌬', text: 'Recover 60% HP between floors (instead of 30%)' },
    overflow: { name: 'Overflow', icon: '⚡', text: '+25% damage in the Rift', mods: { dmgPct: 0.25 } },
    sturdy: { name: 'Dragon Scales', icon: '🛡', text: '+40% max HP in the Rift', mods: { hpPct: 0.4 } }
  };
  // Rift gear: bought with Rift Shards (no other source)
  Object.assign(MD.data.equipment, {
    riftBlade: { id: 'riftBlade', name: 'Rift-Torn Blade', slot: 'weapon', rarity: 'god', source: 'rift', riftOnly: true,
      desc: 'Forged from the edge between two worlds. It cuts things that are not entirely here.', mods: { atkPct: 0.6, critMult: 0.5, bossDmgPct: 0.15 } },
    riftMantle: { id: 'riftMantle', name: 'Mantle of Many Skies', slot: 'armor', rarity: 'god', source: 'rift', riftOnly: true,
      desc: 'Woven from the weather of twenty worlds. It is always raining on one side.', mods: { hpPct: 0.6, defPct: 0.4, playerEvasion: 0.05 } },
    riftCore: { id: 'riftCore', name: 'Heart of the Multiverse', slot: 'artifact', rarity: 'god', source: 'rift', riftOnly: true,
      desc: 'A shard of the space between realms, still humming. Great Sage says it is "mostly harmless".', mods: { dmgPct: 0.25, essencePct: 0.5, xpPct: 0.3 } }
  });
  // Shop: gear (once), titles (once; earned as achievements), Ascension boosts (repeatable), Rift Resonance (levels)
  MD.data.riftShop = {
    riftBlade: { kind: 'gear', equip: 'riftBlade', cost: 60 },
    riftMantle: { kind: 'gear', equip: 'riftMantle', cost: 60 },
    riftCore: { kind: 'gear', equip: 'riftCore', cost: 100 },
    titleWalker: { kind: 'title', name: 'Title: Rift Walker', cost: 30 },
    titleDevourer: { kind: 'title', name: 'Title: Multiverse Devourer', cost: 200 },
    dragonEssence: { kind: 'factor', name: 'Dragon Essence', text: '+1 Dragon Factor', cost: n => Math.ceil(25 * Math.pow(1.5, n)) },
    resonance: { kind: 'level', name: 'Rift Resonance', text: l => '+' + (5 * l) + '% damage and max HP in the Rift', max: 10, cost: n => Math.ceil(15 * Math.pow(1.4, n)) }
  };
})(window.MD);

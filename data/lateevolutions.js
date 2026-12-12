/* data/lateevolutions.js — evolved forms for signature skills of the later realms (pure data).
   Same rules as every skill evolution: mastery 10 + EP, Abilities tab; the evolved form keeps the id and replaces the
   definition (level and mastery restart). Loaded after the realm files. */
(function (MD) {
  'use strict';
  const S = (lvl, mas) => ({ perLevel: lvl, perMastery: mas });
  Object.assign(MD.data.skillEvolutions, {
    // Mushoku Tensei
    stoneCannon: { name: 'Stone Cannon: Rudeus\'s Variant', rarity: 'magic', ep: 4,
      description: 'Harder, faster, spinning: Rudeus\'s own Stone Cannon, the one that made a Demon King\'s guards very quiet. Ignores most armour.',
      active: { kind: 'damage', cost: 18, cooldown: 5, mult: 5.2, pierce: 0.8, element: 'physical', statuses: [{ id: 'armorBreak', dur: 4 }], tags: [] },
      passive: { tieredDmgPct: 0.05 }, scaling: S(0.12, 0.05), upgrade: { base: 6e9, growth: 1.6, maxLevel: 10 } },
    waterGodFlow: { name: 'Water God Style: Flowing Severance', rarity: 'extra', ep: 3,
      description: 'The secret of the Water God Style: you do not block the strike, you return it. Dodges now leave you a longer, deadlier opening.',
      active: { kind: 'defend', cost: 12, cooldown: 9, mult: 0, element: null, statuses: [{ id: 'weaken', dur: 4 }], selfStatuses: [{ id: 'evade', dur: 4.5 }, { id: 'ambush', dur: 10 }], tags: ['dodge'] },
      passive: { playerEvasion: 0.07, critMult: 0.2 }, scaling: S(0.1, 0.04), upgrade: { base: 2e9, growth: 1.6, maxLevel: 10 } },
    // Dragon Ball
    kaioken: { name: 'Kaioken ×20', rarity: 'extra', ep: 4,
      description: '"Kaioken… times TWENTY!" Goku\'s gamble against Frieza. Hits far harder; your body still pays for it.',
      active: { kind: 'damage', cost: 26, cooldown: 10, mult: 2.4, hits: 6, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt', 'recoil'] },
      passive: { speedPct: 0.1, atkPct: 0.05 }, scaling: S(0.12, 0.05), upgrade: { base: 1.2e10, growth: 1.6, maxLevel: 10 }, restrictions: ['Recoil: 6% of your max HP per use'] },
    superSaiyan: { name: 'Super Saiyan 2', rarity: 'unique', ep: 5,
      description: 'Lightning crackles around you. Gohan at the Cell Games: the anger finally has somewhere to go.',
      passive: { atkPct: 0.35, speedPct: 0.15, hpPct: 0.15, critMult: 0.35, crit: 0.04 }, scaling: S(0.1, 0.04), upgrade: { base: 4e10, growth: 1.6, maxLevel: 10 } },
    // One Punch Man
    onePunch: { name: 'Consecutive Normal Punches', rarity: 'unique', ep: 6,
      description: 'A lot of normal punches, very quickly. It is still technically a normal punch. Ignores armour; cooldown two minutes.',
      active: { kind: 'damage', cost: 1, cooldown: 120, mult: 9, hits: 10, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] },
      passive: { atkPct: 0.15 }, scaling: S(0.1, 0.04), upgrade: { base: 4e10, growth: 1.7, maxLevel: 10 } },
    // Chainsaw Man
    chainsawMan: { name: 'Chainsaw Man: Hero of Hell', rarity: 'unique', ep: 6,
      description: 'Pochita\'s true form, the one devils pray to and fear. Whatever it eats disappears from the world.',
      passive: { atkPct: 0.4, lifesteal: 0.1, hpPct: 0.2, critMult: 0.4, devourBonus: 0.15, bossDmgPct: 0.1 }, scaling: S(0.1, 0.04), upgrade: { base: 4e11, growth: 1.6, maxLevel: 10 } },
    // Dan Da Dan
    turboPower: { name: 'Turbo Form', rarity: 'unique', ep: 5,
      description: 'Okarun stops holding back the curse: white hair, a mask of teeth, and a speed even Turbo Granny respects.',
      passive: { speedPct: 0.35, playerEvasion: 0.09, atkPct: 0.15, hpPct: -0.05 }, scaling: S(0.1, 0.04), upgrade: { base: 1e12, growth: 1.6, maxLevel: 10 }, restrictions: ['Curse: −5% max HP'] },
    // Youjo Senki
    explosionFormula: { name: 'Four-Core Explosion Formula', rarity: 'magic', ep: 5,
      description: 'Four synchronised cores, one formula, and a prayer you did not mean. A battalion-sized explosion from a single mage.',
      active: { kind: 'damage', cost: 34, cooldown: 11, mult: 12, element: 'fire', statuses: [{ id: 'stun', dur: 1.2 }, { id: 'burn', dur: 5, power: 0.5 }], tags: ['interrupt', 'burst'] },
      passive: { abilityDmgPct: 0.05 }, scaling: S(0.12, 0.05), upgrade: { base: 1e12, growth: 1.6, maxLevel: 10 } },
    // Gachiakuta
    giveLife: { name: 'Give Life: Awakened', rarity: 'unique', ep: 6,
      description: 'Rudo stops asking the junk to help and starts trusting it. Everything around you fights, and it remembers how much it was loved.',
      active: { kind: 'damage', cost: 40, cooldown: 15, mult: 3, hits: 8, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 5 }], tags: ['burst'] },
      passive: { abilityDmgPct: 0.12, masteryPct: 0.15 }, scaling: S(0.1, 0.05), upgrade: { base: 4e12, growth: 1.6, maxLevel: 10 } },
    // The Eminence in Shadow
    iAmAtomic: { name: 'I Am All-Range Atomic', rarity: 'ultimate', ep: 8,
      description: '"I am… all-range… atomic." The blast reaches everything at once. Cid has been saving this line.',
      active: { kind: 'damage', cost: 90, cooldown: 80, mult: 42, pierce: 1, element: 'arcane', statuses: [{ id: 'stun', dur: 1.5 }], selfStatuses: [{ id: 'exhausted', dur: 3 }], tags: ['burst', 'interrupt'] },
      passive: { bossDmgPct: 0.05 }, scaling: S(0.1, 0.04), upgrade: { base: 4e12, growth: 1.7, maxLevel: 10 } },
    // Solo Leveling
    daggerRush: { name: 'Dagger Rush: Mutilation', rarity: 'unique', ep: 6,
      description: 'Jinwoo stops throwing and starts cutting: a storm of slashes too fast to count. Every hit staggers.',
      active: { kind: 'damage', cost: 30, cooldown: 9, mult: 1.3, hits: 12, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }, { id: 'armorBreak', dur: 4 }], tags: ['interrupt'] },
      passive: { speedPct: 0.08, critMult: 0.2 }, scaling: S(0.1, 0.04), upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 } },
    // Delicious in Dungeon
    redDragonFlame: { name: 'Red Dragon Flame (Well Done)', rarity: 'unique', ep: 6,
      description: 'Laios learned the dragon from the inside. The flame now sears the enemy and roasts it evenly — Senshi approves.',
      active: { kind: 'damage', cost: 30, cooldown: 9, mult: 6.2, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.8 }, { id: 'armorBreak', dur: 4 }], tags: [] },
      passive: { mealPowerPct: 0.1 }, scaling: S(0.12, 0.05), upgrade: { base: 2.5e12, growth: 1.6, maxLevel: 10 } },
    // Jujutsu Kaisen
    blackFlash: { name: 'Black Flash: The Zone', rarity: 'unique', ep: 6,
      description: 'After a Black Flash, a sorcerer is in the zone: cursed energy flows like breathing. Bigger, faster, and it keeps going.',
      active: { kind: 'damage', cost: 26, cooldown: 7, mult: 8.5, element: 'arcane', statuses: [{ id: 'stun', dur: 1 }], selfStatuses: [{ id: 'ambush', dur: 6 }], tags: ['interrupt', 'burst'] },
      passive: { critMult: 0.4, crit: 0.03 }, scaling: S(0.12, 0.05), upgrade: { base: 8e12, growth: 1.6, maxLevel: 10 } },
    // Akashic Records
    lightningPierce: { name: 'Lightning Pierce: "Bang!"', rarity: 'magic', ep: 8,
      description: 'Three phrases, one phrase, one word. You chant it the way Jin Ganis did — and it is gone before anyone hears the word.',
      active: { kind: 'damage', cost: 26, cooldown: 5, mult: 7, pierce: 0.8, element: 'lightning', statuses: [{ id: 'stun', dur: 0.5 }], tags: ['interrupt'] },
      passive: { cooldownPct: 0.03 }, scaling: S(0.12, 0.05), upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 } },
    // Mashle
    justAPunch: { name: 'Just a Punch (Full Power)', rarity: 'ultimate', ep: 8,
      description: 'Mash stops holding back. It is still just a punch. The sun Innocent Zero made would like a word, but it is gone.',
      active: { kind: 'damage', cost: 30, cooldown: 22, mult: 26, pierce: 1, element: 'physical', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: { basicMult: 0.6, critMult: 0.2 }, scaling: S(0.1, 0.04), upgrade: { base: 1.5e13, growth: 1.7, maxLevel: 10 } },
    // Frieren
    zoltraak: { name: 'Zoltraak: Volley', rarity: 'magic', ep: 6,
      description: 'Ordinary Offensive Magic, the way Fern casts it: fast, many, and every one aimed. Eighty years of study in each bolt.',
      active: { kind: 'damage', cost: 18, cooldown: 3, mult: 1.1, hits: 4, pierce: 0.6, element: 'arcane', statuses: [], tags: [] },
      passive: { abilityDmgPct: 0.08, manaCostPct: 0.03 }, scaling: S(0.12, 0.05), upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 } },
    // Fullmetal Alchemist
    destructionArm: { name: 'Destruction and Reconstruction', rarity: 'unique', ep: 6,
      description: 'Scar finally learns his brother\'s left arm: the third step of alchemy. Take it apart, and build it back as something that hurts.',
      active: { kind: 'damage', cost: 32, cooldown: 9, mult: 3.2, hits: 2, pierce: 1, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 8 }, { id: 'stun', dur: 1 }], tags: ['interrupt'] },
      passive: { abilityDmgPct: 0.06 }, scaling: S(0.12, 0.05), upgrade: { base: 8e13, growth: 1.7, maxLevel: 10 } },
    // The Slime Diaries
    shionCooking: { name: 'Shion\'s Cooking: Chef Edition', rarity: 'unique', ep: 4,
      description: 'Shion awakened the skill Chef: whatever she makes now turns out the way she wants it to. She wants it to hurt.',
      active: { kind: 'damage', cost: 12, cooldown: 8, mult: 2.4, element: 'poison', statuses: [{ id: 'poison', dur: 10, power: 0.7 }, { id: 'weaken', dur: 8 }, { id: 'slow', dur: 4 }], tags: ['dot'] },
      passive: { mealPowerPct: 0.1 }, scaling: S(0.12, 0.05), upgrade: { base: 8e5, growth: 1.7, maxLevel: 10 } },
    // The Rising of the Shield Hero
    filolialKick: { name: 'Haikuikku', rarity: 'unique', ep: 6,
      description: 'Filo\'s high-speed mode: for a moment she is everywhere at once, kicking. Fitoria taught her; she taught you.',
      active: { kind: 'damage', cost: 30, cooldown: 7, mult: 1.6, hits: 5, pierce: 0.5, element: 'physical', statuses: [{ id: 'stun', dur: 1.2 }], tags: ['interrupt'] },
      passive: { speedPct: 0.1 }, scaling: S(0.12, 0.05), upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 } },
    // Gintama
    sadisticBazooka: { name: 'Sadistic Bazooka: Full Clip', rarity: 'unique', ep: 6,
      description: 'Okita reloads before anyone can stop him. Several shells, one target, and a very satisfied smile.',
      active: { kind: 'damage', cost: 34, cooldown: 9, mult: 2.2, hits: 3, pierce: 0.6, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: [] },
      passive: { critMult: 0.15 }, scaling: S(0.12, 0.05), upgrade: { base: 4e13, growth: 1.7, maxLevel: 10 } },
    // Isekai Quartet
    godBlow: { name: 'God Requiem', rarity: 'unique', ep: 5,
      description: 'Aqua\'s other sacred technique: the God Blow\'s big sister, delivered with a staff, a song and considerably more anger. Do not call her useless while she is charging it.',
      active: { kind: 'damage', cost: 46, cooldown: 26, mult: 18, pierce: 1, element: 'holy', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: { bossDmgPct: 0.08 }, scaling: S(0.12, 0.05), upgrade: { base: 5e11, growth: 1.7, maxLevel: 10 } },
    // Made in Abyss
    incinerator: { name: 'Incinerator: Full Output', rarity: 'ultimate', ep: 6,
      description: 'Reg stops holding back and fires with everything in his arm. The beam reaches the far wall of the layer. He still passes out — a little sooner than before.',
      active: { kind: 'damage', cost: 80, cooldown: 100, mult: 36, pierce: 1, element: 'fire', statuses: [{ id: 'stun', dur: 2 }], selfStatuses: [{ id: 'exhausted', dur: 6 }], tags: ['burst', 'interrupt'] },
      passive: { bossDmgPct: 0.08 }, scaling: S(0.12, 0.05), upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 } },
    // The Disastrous Life of Saiki K.
    teleportation: { name: 'Apportation', rarity: 'unique', ep: 6,
      description: 'Swap two things of the same size, anywhere you can see. Saiki uses it to fix problems quietly. The enemy\'s weapon becomes a stick of celery.',
      active: { kind: 'defend', cost: 16, cooldown: 9, mult: 0, element: null, statuses: [{ id: 'disarmed', dur: 6 }, { id: 'stun', dur: 0.6 }], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge', 'interrupt'] },
      passive: { playerEvasion: 0.06, attentionGainPct: -0.15 }, scaling: S(0.1, 0.04), upgrade: { base: 1.5e13, growth: 1.6, maxLevel: 10 } },
    // My Deer Friend Nokotan
    wannabeDeer: { name: 'Actual Deer (Probably)', rarity: 'extra', ep: 3,
      description: 'Great Sage is no longer sure you are a slime. Neither are you. The deer accept you anyway.',
      passive: { speedPct: 0.12, luck: 12, xpPct: 0.15, playerEvasion: 0.03 }, scaling: S(0.1, 0.04), upgrade: { base: 1e10, growth: 1.6, maxLevel: 10 } }
  });
})(window.MD);

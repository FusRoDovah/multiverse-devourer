/* data/evolution.js — Phase 2 progression data (pure data).
   - species:      body evolutions bought with Evolution Points (EP)
   - uniques:      unique-skill chains (Great Sage → Raphael → Ciel; Predator → Gluttony → Beelzebuth → Azathoth)
   - archetypes:   five tracks of nodes bought with EP; each node also needs playstyle attunement
   - branches:     per-ability evolution choices (one per ability, with trade-offs)
   - synergies:    ability pairs Great Sage can discover; effects interpreted by combat/stats
   - epSources:    how Evolution Points are earned (all one-time claims)
   Requirement types (evaluated in scripts/evolution.js):
     level, sageLevel, predatorLevel, absorbs, analysedFull (enemies at 100%), boss (defeated), owns (ability),
     research, uniqueTier {skill, tier}, species (index), locked {text} — content not in the game yet. */
(function (MD) {
  'use strict';

  MD.data.species = [
    { id: 'slime', name: 'Slime', cost: 0, req: [], bonus: {},
      desc: 'A humble slime. Formless, but it can become anything.' },
    { id: 'demonSlime', name: 'Demon Slime', cost: 5,
      req: [{ type: 'level', value: 15 }, { type: 'boss', enemy: 'direWolfLeader' }],
      bonus: { hpPct: 0.25, atkPct: 0.25, manaPct: 0.2 },
      desc: 'Naming the wolf pack floods you with magicules. A body that can take shape at will.',
      unlocks: ['+25% HP and ATK, +20% max mana', 'Archetype nodes 4 and 5 can be bought'] },
    { id: 'demonLordSeed', name: 'Demon Lord Seed', cost: 10,
      req: [{ type: 'raid', raid: 'orcDisaster' }, { type: 'level', value: 24 }, { type: 'owns', ability: 'blackFlame' }, { type: 'uniqueTier', skill: 'predator', tier: 1 }],
      bonus: { hpPct: 0.4, atkPct: 0.4, manaPct: 0.3 },
      desc: 'You devoured the Orc Disaster and his hunger with him. The seed of a Demon Lord takes root.',
      unlocks: ['+40% HP and ATK, +30% max mana', 'A 4th loadout slot'] },
    { id: 'trueDemonLord', name: 'True Demon Lord', cost: 25,
      req: [{ type: 'raid', raid: 'falmuth' }, { type: 'level', value: 40 }, { type: 'absorbs', value: 4000 }],
      bonus: { hpPct: 1, atkPct: 1, manaPct: 0.5 },
      desc: 'Twenty thousand souls from the Battle of Falmuth. The Harvest Festival begins, and you awaken as a true Demon Lord.',
      unlocks: ['+100% HP and ATK, +50% max mana', 'Great Sage can merge with Degenerate and become Raphael', 'Predator can become Beelzebuth', 'Diablo answers your summons (Tempest)'] },
    { id: 'spiritLifeform', name: 'Spiritual Lifeform', cost: 30,
      req: [{ type: 'prestige', value: 1 }, { type: 'level', value: 60 }, { type: 'absorbs', value: 8000 }],
      bonus: { hpPct: 1.5, atkPct: 1.5, manaPct: 1 },
      desc: 'A soul that has already died once no longer needs a body. You become a being of pure magicules.',
      unlocks: ['+150% HP and ATK, +100% max mana', 'Needs at least one reincarnation'] }
  ];

  MD.data.uniques = {
    greatSage: [
      { name: 'Great Sage', title: 'Unique Skill', cls: 'unique', cost: 0, req: [], effects: ['Analysis, research and combat advice'] },
      { name: 'Raphael', title: 'Ultimate Skill · Lord of Wisdom', cls: 'ultimate', cost: 6, consumes: 'degenerate',
        req: [{ type: 'species', value: 3 }, { type: 'owns', ability: 'degenerate' }, { type: 'sageLevel', value: 6 }, { type: 'analysedFull', value: 10 }, { type: 'research', id: 'prediction' }],
        effects: ['Born at the Harvest Festival: Great Sage merges with Degenerate (Degenerate\'s effects are kept, and so is Skill Fusion)', 'Analysis ×2 and research speed ×1.5', 'Two research projects at once', 'Automatically uses Focus Analysis when mana is above 60%',
          'Fully analysed enemies take +20% damage (was +10%)', 'Discovers synergies without mastery requirements', '+10% attack speed (Thought Acceleration)',
          'Owns both evolution branches of every evolved ability, and switches modes for you per enemy'] },
      { name: 'Ciel', title: 'Manas · Wisdom given form', cls: 'manas', cost: 20,
        req: [{ type: 'uniqueTier', skill: 'greatSage', tier: 1 }, { type: 'prestige', value: 1 }, { type: 'sageLevel', value: 12 }, { type: 'analysedFull', value: 40 }],
        effects: ['Raphael gains a name and a self: analysis ×3 and research speed ×2 (Raphael: ×2 / ×1.5)', 'Three research projects at once',
          'Fuses both evolved forms of every ability: no more modes, both always apply', '+15% all damage'] }
    ],
    predator: [
      { name: 'Predator', title: 'Unique Skill', cls: 'unique', cost: 0, req: [], effects: ['Absorb defeated targets for materials and abilities'] },
      { name: 'Gluttony', title: 'Unique Skill', cls: 'unique', cost: 6, consumes: 'starved',
        req: [{ type: 'owns', ability: 'starved' }, { type: 'predatorLevel', value: 10 }, { type: 'absorbs', value: 300 }],
        effects: ['Predator devours Starved, the Orc Lord\'s hunger (Starved\'s effects are kept)', 'Absorption costs 40% less mana and yields +50% materials', 'Absorptions needed to decode abilities −1',
          'Devour: enemies below 10% HP (bosses 5%) that you could absorb are devoured instantly',
          'Not for enemies that must be finished with a specific element'] },
      { name: 'Beelzebuth', title: 'Ultimate Skill · Lord of Gluttony', cls: 'ultimate', cost: 15,
        req: [{ type: 'uniqueTier', skill: 'predator', tier: 1 }, { type: 'species', value: 3 }, { type: 'predatorLevel', value: 25 }, { type: 'absorbs', value: 10000 }],
        effects: ['Devour triggers at twice the HP (20%, bosses 10%)', 'Every absorption counts double (decoding and materials)', '+100% materials', '+20% Souls when you reincarnate'] },
      { name: 'Azathoth', title: 'Ultimate Skill · Void God', cls: 'ultimate', cost: 40,
        req: [{ type: 'uniqueTier', skill: 'predator', tier: 2 }, { type: 'uniqueTier', skill: 'greatSage', tier: 2 }, { type: 'prestige', value: 3 }],
        effects: ['Devour anything below 25% HP (bosses 12%) — element and finishing requirements no longer matter', '+25% all damage', '+50% Souls when you reincarnate'] }
    ]
  };

  // Attunement thresholds gate each node (index = node number). Nodes 4–5 also need Demon Slime.
  MD.data.archetypes = {
    devourer: {
      name: 'Devourer', color: '#4fd6e8', attune: { label: 'absorptions' }, thresholds: [10, 60, 200, 500, 1200],
      desc: 'Absorption is power. Feeds on everything it defeats.',
      nodes: [
        { name: 'Wide Maw', cost: 1, mods: { materialPct: 0.15, absorbCostPct: -0.1 }, text: '+15% materials, −10% absorb cost' },
        { name: 'Nourishment', cost: 2, mods: { absorbHealPct: 0.1, absorbMana: 3 }, text: 'Absorbing heals 10% HP and restores 3 mana' },
        { name: 'Feast', cost: 2, mods: { feast: 1 }, text: 'Absorbing grants Feast: +15% ATK for 12s, stacks 3×' },
        { name: 'Instinctive Decoding', cost: 3, mods: { decodeReduce: 1 }, text: 'Absorptions needed to decode −1' },
        { name: 'Gluttonous Form', cost: 4, mods: { gluttonous: 0.08, devourChance: 0.15 }, text: 'Every win restores 8% HP and mana, and 15% of absorptions count double (decoding and materials) · trade-off: every ability cast costs 2% max HP' }
      ]
    },
    chronarch: {
      name: 'Chronarch', color: '#ffb547', attune: { label: 'interrupts, dodges, stuns & slows' }, thresholds: [5, 25, 70, 160, 320],
      desc: 'Controls the tempo of battle. Sees attacks coming and never wastes a moment.',
      nodes: [
        { name: 'Quickened Mind', cost: 1, mods: { speedPct: 0.08 }, text: '+8% attack speed' },
        { name: 'Tempo', cost: 2, mods: { cooldownPct: 0.1 }, text: '−10% ability cooldowns' },
        { name: 'Slowed Perception', cost: 2, mods: { windupPct: 0.35 }, text: 'Enemy charged attacks take 35% longer to wind up' },
        { name: 'Frozen Moment', cost: 3, mods: { stunDurPct: 0.2, tempoRefund: 2 }, text: 'Every interrupt and dodge takes 2 s off all your ability cooldowns; stuns you inflict last 20% longer' },
        { name: 'Stopped Clock', cost: 4, mods: { foresight: 1, clockwork: 1, dmgTakenPct: 0.15 }, text: 'You see every wind-up (fog, unseen attacks, hidden Stands, numbness and censorship included), your interrupts stun for at least 2 s and the first charged attack each fight is dodged · trade-off: +15% damage taken' }
      ]
    },
    arcane: {
      name: 'Arcane Sovereign', color: '#b98cff', attune: { label: 'damaging ability casts' }, thresholds: [20, 100, 300, 700, 1500],
      desc: 'Masters abilities over brute force. Huge spells, fragile body.',
      nodes: [
        { name: 'Spell Focus', cost: 1, mods: { abilityDmgPct: 0.15 }, text: '+15% ability damage' },
        { name: 'Deep Reserves', cost: 2, mods: { manaPct: 0.2 }, text: '+20% max mana' },
        { name: 'Elemental Insight', cost: 2, mods: { weaknessBonus: 0.25 }, text: 'Hitting a weakness deals +0.25× extra' },
        { name: 'Spell Momentum', cost: 3, mods: { manaCostPct: 0.1, spellMomentum: 0.05 }, text: 'Each damaging cast in a fight makes the next ones +5% stronger (max 6 stacks); abilities cost 10% less mana' },
        { name: 'Glass Archmage', cost: 4, mods: { spellEcho: 0.3, abilityDmgPct: 0.25, archmage: 0.03 }, text: 'Damaging abilities hit +25% and echo (cast again for free) 30% of the time; every basic attack restores 3% max mana · trade-off: basic attacks deal no damage' }
      ]
    },
    chimera: {
      name: 'Adaptive Chimera', color: '#6ee7a8', attune: { label: 'abilities owned' }, thresholds: [4, 6, 8, 10, 12],
      desc: 'Becomes whatever it must. Many traits, all a little stronger.',
      nodes: [
        { name: 'Grafted Traits', cost: 1, mods: { passivePowerPct: 0.1 }, text: 'Passive abilities +10% stronger' },
        { name: 'Dense Body', cost: 2, mods: { hpPct: 0.15 }, text: '+15% max HP' },
        { name: 'Living Armour', cost: 2, mods: { resistAll: 0.1, livingArmour: 0.005 }, text: '+0.5% DEF for every ability you own (max +40%), +10% fire and poison resistance' },
        { name: 'Shrug Off', cost: 3, mods: { statusTakenPct: 0.3, shrug: 1 }, text: 'The first harmful status each fight does not take hold; the rest last 30% shorter' },
        { name: 'Perfect Mimic', cost: 4, mods: { mimic: 1, adaptation: 1, atkPct: -0.1 }, text: 'Your hits take the element the enemy is weakest to, and each elemental hit you take grants +5% resistance to it for the fight (max +30%) · trade-off: −10% ATK' }
      ]
    },
    architect: {
      name: 'Realm Architect', color: '#f2c35b', attune: { label: 'zones cleared, bosses and automation researched' }, thresholds: [1, 3, 5, 7, 9],
      desc: 'Builds an empire, not a body. Economy, research and conquest.',
      nodes: [
        { name: 'Prosperity', cost: 1, mods: { essencePct: 0.15 }, text: '+15% Essence income' },
        { name: 'Archives', cost: 2, mods: { researchPct: 0.25 }, text: '+25% Research Data' },
        { name: 'Long Absence', cost: 2, mods: { offlineCapH: 4, longAbsence: 0.01 }, text: 'Offline cap +4h; +1% offline efficiency for every realm you have reached (max +25%)' },
        { name: 'Infrastructure', cost: 3, mods: { infrastructure: 0.01 }, text: 'For every realm you have reached: Essence upgrades −1% cost and research +1% faster (max 25%)' },
        { name: 'Empire Builder', cost: 4, mods: { essencePct: 1, duplicatePower: 0.2, domain: 1, dmgPct: -0.2 }, text: '+100% Essence, duplicates fight with +20% power, and +5% ATK and Essence per cleared zone in the current realm · trade-off: −20% damage' }
      ]
    },
    commander: {
      name: 'Commander', color: '#ff7a6b', attune: { label: 'kills by your party allies' }, thresholds: [10, 100, 500, 2000, 6000],
      desc: 'Leads from the front of an army: named allies, shadows and the pack fight harder under you.',
      nodes: [
        { name: 'Rally', cost: 1, mods: { allyDmgPct: 0.2 }, text: 'Allies, shadows and pups deal +20% damage' },
        { name: 'Chain of Command', cost: 2, mods: { shadowPowerPct: 0.15, duplicatePower: 0.05 }, text: '+15% Shadow Army power, duplicates fight with +5% power' },
        { name: 'Vanguard', cost: 2, mods: { vanguard: 1 }, text: 'Every party ally uses their assist the moment a fight begins' },
        { name: 'Banner of Tempest', cost: 3, mods: { banner: 0.04 }, text: '+4% ATK and max HP for every active ally in your party' },
        { name: 'Sovereign of the Federation', cost: 4, mods: { allyDmgPct: 0.5, allyCdPct: 0.2, basicPct: -0.25 }, text: 'Allies +50% damage and assist cooldowns −20% · trade-off: −25% basic attack damage' }
      ]
    },
    brawler: {
      name: 'Brawler', color: '#e8e4d8', attune: { label: 'basic attacks landed' }, thresholds: [200, 2000, 10000, 40000, 120000],
      desc: 'No chant, no circle, no mana. Just fists — and a lot of them.',
      nodes: [
        { name: 'Iron Fists', cost: 1, mods: { basicPct: 0.2 }, text: '+20% basic attack damage' },
        { name: 'Footwork', cost: 2, mods: { speedPct: 0.06, playerEvasion: 0.03 }, text: '+6% attack speed and +3% evasion' },
        { name: 'Bone Breaker', cost: 2, mods: { boneBreaker: 0.25 }, text: 'Basic attacks ignore 25% of armour' },
        { name: 'Combo', cost: 3, mods: { combo: 0.04 }, text: 'Each basic hit in a fight adds +4% basic damage (max 10 stacks)' },
        { name: 'One-Inch Punch', cost: 4, mods: { heavyBlow: 5, abilityDmgPct: -0.25 }, text: 'Every 5th basic hit is a heavy blow: ×3 damage and it interrupts a wind-up · trade-off: −25% ability damage' }
      ]
    }
  };

  /* Attuned Paths (v1.75.0): owned nodes only apply on your active paths.
     Primary: every owned node (the 5th is its keystone) plus its ranks. Secondary: the first `secondaryNodes` nodes at
     `secondaryPower` (switches such as Feast or Vanguard stay whole). Changing a path re-attunes for `reattuneMin` minutes (real
     time) with every archetype effect at `reattunePower`. Ranks: bought with EP once attunement reaches
     thresholds[4] × rankGrowth^rank; each rank adds `rankMods`; only the primary's ranks apply. */
  MD.data.archetypeConfig = {
    secondaryNodes: 3, secondaryPower: 0.5, reattuneMin: 10, reattunePower: 0.5,
    rankMax: 20, rankCost: 4, rankCostGrowth: 1.2,
    flags: ['feast', 'foresight', 'decodeReduce', 'adaptation', 'domain', 'vanguard', 'heavyBlow', 'clockwork', 'mimic', 'shrug']
  };
  const RANKS = {
    devourer: { growth: 1.6, mods: { materialPct: 0.05, atkPct: 0.02 }, text: '+5% materials, ATK ×1.02 (multiplies)' },
    chronarch: { growth: 1.6, mods: { speedPct: 0.02, hpPct: 0.02 }, text: '+2% attack speed, max HP ×1.02 (multiplies)' },
    arcane: { growth: 1.6, mods: { abilityDmgPct: 0.04 }, text: '+4% ability damage' },
    chimera: { growth: 1.25, mods: { hpPct: 0.03, passivePowerPct: 0.02 }, text: 'max HP ×1.03 (multiplies), passives +2%' },
    architect: { growth: 1.25, mods: { essencePct: 0.08, researchPct: 0.05 }, text: '+8% Essence, +5% Research Data' },
    commander: { growth: 1.6, mods: { allyDmgPct: 0.06 }, text: 'allies +6% damage' },
    brawler: { growth: 1.6, mods: { basicPct: 0.05 }, text: '+5% basic attack damage' }
  };
  for (const k in RANKS) Object.assign(MD.data.archetypes[k], { rankGrowth: RANKS[k].growth, rankMods: RANKS[k].mods, rankText: RANKS[k].text });

  /* Ability evolution branches. One choice per ability, refundable (respec costs Essence).
     req: mastery (level), kills (finishing blows with it), procs (successful interrupts/dodges), manual (manual casts)
     mods: mult×, cost+, cooldown×, pierce=, hits=, statusDur×, statusPower×, addStatuses[], addSelf[], passive× (whole passive), passiveAdd{}, passiveSet{} */
  MD.data.branches = {
    waterBlade: [
      { id: 'current', name: 'Water Current Control', ep: 1, req: { mastery: 4 }, style: 'efficiency',
        desc: 'Cheap, fast water. Better for sustained fights and auto-cast.', mods: { cost: -2, cooldown: 0.65, mult: 0.8 } },
      { id: 'lance', name: 'Pressure Lance', ep: 1, req: { mastery: 4, kills: 25 }, style: 'burst',
        desc: 'A piercing high-pressure lance. Earned by finishing enemies with Water Blade.', mods: { mult: 1.6, cost: 6, pierce: 0.5 } }
    ],
    ultrasonic: [
      { id: 'paralysis', name: 'Paralysing Frequency', ep: 1, req: { mastery: 4, procs: 10 }, style: 'control',
        desc: 'Longer stuns. Earned by interrupting charged attacks.', mods: { statusDur: 1.7, cooldown: 1.15 } },
      { id: 'resonance', name: 'Resonance Wave', ep: 1, req: { mastery: 4 }, style: 'offense',
        desc: 'Shatters armour as it stuns, but the stun is shorter.', mods: { statusDur: 0.7, mult: 1.5, addStatuses: [{ id: 'armorBreak', dur: 6 }] } }
    ],
    poisonBreath: [
      { id: 'corrosive', name: 'Corrosive Breath', ep: 1, req: { mastery: 4 }, style: 'offense',
        desc: 'Acidic venom that also breaks armour.', mods: { statusPower: 1.25, addStatuses: [{ id: 'armorBreak', dur: 6 }], cost: 3 } },
      { id: 'paralytic', name: 'Paralysing Breath', ep: 1, req: { mastery: 4, manual: 15 }, style: 'control',
        desc: 'Weaker venom that briefly stuns. Earned by casting it by hand.', mods: { statusPower: 0.6, addStatuses: [{ id: 'stun', dur: 1.0 }] } }
    ],
    stickyThread: [
      { id: 'binding', name: 'Binding Web', ep: 1, req: { mastery: 4 }, style: 'control',
        desc: 'A web that also stuns briefly. Costs more.', mods: { statusDur: 1.4, cost: 3, addStatuses: [{ id: 'stun', dur: 0.8 }] } },
      { id: 'feather', name: 'Feather Thread', ep: 1, req: { mastery: 4 }, style: 'efficiency',
        desc: 'Thin, cheap thread you can throw constantly.', mods: { cost: -3, cooldown: 0.55, statusDur: 0.8 } }
    ],
    steelThread: [
      { id: 'garrote', name: 'Garrote', ep: 2, req: { mastery: 5 }, style: 'burst',
        desc: 'Ignores all defence.', mods: { pierce: 1.0, mult: 1.15 } },
      { id: 'storm', name: 'Thread Storm', ep: 2, req: { mastery: 5, kills: 20 }, style: 'multi-hit',
        desc: 'Three weaker cuts that each roll for critical hits. Earned by finishing enemies with Steel Thread.', mods: { hits: 3, mult: 0.45, pierce: 0.4 } }
    ],
    shadowMotion: [
      { id: 'step', name: 'Shadow Step', ep: 2, req: { mastery: 4, procs: 15 }, style: 'counter',
        desc: 'After a dodge, your next basic attack deals 2.5× damage. Earned by dodging attacks.', mods: {} },
      { id: 'veil', name: 'Lingering Shadow', ep: 2, req: { mastery: 4 }, style: 'efficiency',
        desc: 'Comes back much faster, but costs more.', mods: { cooldown: 0.6, cost: 3 } }
    ],
    coercion: [
      { id: 'dominate', name: 'Dominate', ep: 2, req: { mastery: 3 }, style: 'control',
        desc: 'The aura also stuns for a moment.', mods: { addStatuses: [{ id: 'stun', dur: 1.2 }], cost: 4 } },
      { id: 'aura', name: 'Overbearing Aura', ep: 2, req: { mastery: 3 }, style: 'sustain',
        desc: 'Weakens for twice as long.', mods: { statusDur: 2, cooldown: 1.2 } }
    ],
    blackFlame: [
      { id: 'hellfire', name: 'Hellfire', ep: 2, req: { mastery: 3 }, style: 'burst',
        desc: 'Even more destructive, even more expensive.', mods: { mult: 1.45, cost: 8 } },
      { id: 'smoulder', name: 'Smouldering Flame', ep: 2, req: { mastery: 3 }, style: 'damage over time',
        desc: 'Less impact, a much nastier burn.', mods: { mult: 0.7, statusPower: 2.2, statusDur: 1.5 } }
    ],
    steal: [
      { id: 'pilfer', name: 'Pilfer', ep: 3, req: { mastery: 4 }, style: 'greed',
        desc: '+20% steal chance and steals twice as much Essence.', mods: {} },
      { id: 'disarm', name: 'Disarm', ep: 3, req: { mastery: 4, procs: 20 }, style: 'control',
        desc: 'Every successful steal Disarms for 15s (−40% enemy damage) and always cancels a charge. Earned by stealing successfully.', mods: {} }
    ],
    explosion: [
      { id: 'concentrated', name: 'Concentrated Explosion', ep: 4, req: { mastery: 3 }, style: 'burst',
        desc: 'Pours more in: ×1.3 damage, costs 20 more mana.', mods: { mult: 1.3, cost: 20 } },
      { id: 'rapidChant', name: 'Rapid Chant', ep: 4, req: { mastery: 3, manual: 15 }, style: 'tempo',
        desc: 'A shorter chant: cheaper, faster, weaker, shorter exhaustion. Earned by casting it by hand.', mods: { mult: 0.75, cost: -15, cooldown: 0.7 } }
    ],
    drainTouch: [
      { id: 'lifeDrain', name: 'Life Drain', ep: 3, req: { mastery: 4 }, style: 'sustain',
        desc: 'Heals for all damage dealt.', mods: { mult: 1.1 } },
      { id: 'manaDrain', name: 'Mana Drain', ep: 3, req: { mastery: 4 }, style: 'fuel',
        desc: 'Restores mana equal to 60% of damage dealt (capped at 25% of max mana), heals less.', mods: {} }
    ],
  };

  /* Passive skill evolution (Tensura style): once a passive is fully mastered (mastery 10), it evolves into ONE combined
     skill that replaces it — same id (so synergies and saves keep working), new name, class and numbers, level and
     mastery reset, upgradeable again. Fields override the base definition while state.abilities[id].stage === 1. */
  MD.data.skillEvolutions = {
    senseHeat: { name: 'Magic Sense', rarity: 'extra', ep: 3,
      description: 'Sense Heat becomes Magic Sense: you perceive magicules themselves. Weak points, movement and the flow of magic are all laid bare.',
      passive: { accuracy: 0.3, crit: 0.1, critMult: 0.5, analysisPct: 0.25 }, scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 8000, growth: 1.6, maxLevel: 10 } },
    bodyArmor: { name: 'Multilayer Barrier', rarity: 'extra', ep: 3,
      description: 'Body Armor becomes Multilayer Barrier: layered scales and a magicule film. Much tougher, barely slower, and it shrugs off fire and poison.',
      passive: { def: 6, defPct: 0.45, speedPct: -0.03, resist: { fire: 0.1, poison: 0.1 } }, scaling: { perLevel: 0.12, perMastery: 0.04 }, upgrade: { base: 12000, growth: 1.6, maxLevel: 10 } },
    regeneration: { name: 'Ultraspeed Regeneration', rarity: 'extra', ep: 3,
      description: 'Self-Regeneration becomes Ultraspeed Regeneration: wounds close in moments, and every absorption knits you back together.',
      passive: { regenPct: 0.015, absorbHealPct: 0.1 }, scaling: { perLevel: 0.15, perMastery: 0.05 }, upgrade: { base: 8000, growth: 1.6, maxLevel: 10 } },
    bloodDrain: { name: 'Vampirism', rarity: 'extra', ep: 2,
      description: 'Blood Drain becomes Vampirism: every blow feeds you, and absorbing a victim restores mana.',
      passive: { lifesteal: 0.12, absorbMana: 3 }, scaling: { perLevel: 0.15, perMastery: 0.05 }, upgrade: { base: 8000, growth: 1.6, maxLevel: 10 } },
    heatResist: { name: 'Thermal Fluctuation Nullification', rarity: 'resistance', ep: 3,
      description: 'Thermal Resistance becomes Thermal Fluctuation Nullification: heat and cold all but stop mattering.',
      passive: { resist: { fire: 0.7, water: 0.1 } }, scaling: { perLevel: 0.04, perMastery: 0.01 }, upgrade: { base: 20000, growth: 1.7, maxLevel: 5 } },
    curseWard: { name: 'Curse Nullification', rarity: 'resistance', ep: 3,
      description: 'Curse Resistance becomes Curse Nullification: curses and deadlines take far longer to bite, and curse marks need many more stacks.',
      passive: { curseTime: 1.2 }, scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 200000, growth: 1.6, maxLevel: 5 } },
    magicResistance: { name: 'Magic Nullification', rarity: 'resistance', ep: 3,
      description: 'Magic Resistance becomes Magic Nullification: hostile spells unravel on contact.',
      passive: { resist: { fire: 0.25, arcane: 0.3, holy: 0.25, lightning: 0.25 } }, scaling: { perLevel: 0.05, perMastery: 0.02 }, upgrade: { base: 500000, growth: 1.6, maxLevel: 5 } }
  };

  /* Skill Fusion (needs Degenerate, or Raphael which inherits it): fully evolved / fully mastered passives fuse into a
     new skill. The ingredients are merged into it — hidden from the list but still applying — and the fused skill adds
     its own effects on top. `evolved: true` = the ingredient must be evolved (stage 1); otherwise mastery 10. */
  MD.data.skillFusions = {
    infiniteRegen: { ep: 5, inputs: [{ id: 'regeneration', evolved: true }, { id: 'undying' }] },
    universalDetection: { ep: 5, inputs: [{ id: 'senseHeat', evolved: true }, { id: 'feralInstinct' }] },
    naturalNull: { ep: 5, inputs: [{ id: 'heatResist', evolved: true }, { id: 'stormSaturation' }] },
    spiritualResist: { ep: 6, inputs: [{ id: 'curseWard', evolved: true }, { id: 'magicResistance', evolved: true }] },
    // Realm-independent fusions: ingredients from different worlds
    adamantBody: { ep: 6, inputs: [{ id: 'bodyArmor', evolved: true }, { id: 'earthSpirit' }] },
    beastKing: { ep: 6, inputs: [{ id: 'feralInstinct' }, { id: 'swarmInstinct' }] },
    nightLord: { ep: 5, inputs: [{ id: 'bloodDrain', evolved: true }, { id: 'despairAura' }] },
    fortuneEater: { ep: 4, inputs: [{ id: 'oreSynthesis' }, { id: 'freshHarvest' }] },
    reactorCore: { ep: 6, inputs: [{ id: 'magicCircuits' }, { id: 'stormSaturation' }] },
    // Later realms (v1.88.0): every ingredient at mastery 10
    perfectCell: { ep: 6, inputs: [{ id: 'cellRegen' }, { id: 'monsterCellBody' }] },
    bloodDevil: { ep: 6, inputs: [{ id: 'leechBody' }, { id: 'bloodQueen' }] },
    monarchToxin: { ep: 5, inputs: [{ id: 'kasakaVenom' }, { id: 'fearEater' }] },
    muscleMagic: { ep: 5, inputs: [{ id: 'stoneMuscles' }, { id: 'elasticBody' }] },
    treasureDevourer: { ep: 5, inputs: [{ id: 'treasureSense' }, { id: 'tsucchiChalk' }] },
    shadowDoppel: { ep: 6, inputs: [{ id: 'serpoClone' }, { id: 'possession' }] },
    cursedKing: { ep: 6, inputs: [{ id: 'curseManipulation' }, { id: 'darknessFear' }] },
    wrathShield: { ep: 6, inputs: [{ id: 'karmaShield' }, { id: 'defensiveShell' }] },
    overclockedCore: { ep: 6, inputs: [{ id: 'automatonCore' }, { id: 'infiniteEnergy' }] },
    livingShell: { ep: 5, inputs: [{ id: 'molluscPlating' }, { id: 'robotPlating' }] },
    chimeraLord: { ep: 6, inputs: [{ id: 'chimeraGraft' }, { id: 'splitjawHide' }] },
    endlessGluttony: { ep: 8, inputs: [{ id: 'voidHunger' }, { id: 'blackTideHunger' }] }
  };

  /* Passive abilities whose two branches do not contradict each other: owning both applies both at once.
     Every other ability with two owned branches gets switchable modes instead. */
  MD.data.stackableBranches = []; // passives no longer branch: they evolve into one combined skill (MD.data.skillEvolutions)

  /* Raphael's automatic mode choice per enemy: (enemyDef, playerStats) → branch id. Simple, readable heuristics. */
  const armoured = (e, s) => e.def * 2 >= s.atk * 0.25 || e.def >= 8;
  const charges = e => !!e.traits.charge;
  MD.data.modeRules = {
    waterBlade: (e, s) => (armoured(e, s) || e.boss) ? 'lance' : 'current',
    ultrasonic: e => charges(e) ? 'paralysis' : 'resonance',
    poisonBreath: e => charges(e) ? 'paralytic' : 'corrosive',
    stickyThread: e => charges(e) || e.traits.enrage ? 'binding' : 'feather',
    steelThread: (e, s) => armoured(e, s) ? 'garrote' : 'storm',
    shadowMotion: e => charges(e) || e.boss ? 'step' : 'veil',
    coercion: e => charges(e) ? 'dominate' : 'aura',
    blackFlame: e => (e.boss || e.traits.regen) ? 'smoulder' : 'hellfire',
    steal: e => (e.traits.stealItem || e.traits.thief) ? 'pilfer' : (e.boss || charges(e) ? 'disarm' : 'pilfer'),
    explosion: e => (e.boss || e.traits.barrier) ? 'concentrated' : 'rapidChant',
    drainTouch: e => e.boss ? 'manaDrain' : 'lifeDrain'
  };

  /* Synergies Great Sage can discover. Discovery needs both abilities, Great Sage level 3,
     and combined mastery of the pair ≥ need (Raphael ignores mastery). Effects are hard-coded by id. */
  MD.data.synergies = {
    steamBurst: { name: 'Steam Burst', pair: ['waterBlade', 'blackFlame'], need: 4,
      desc: 'Water attacks leave enemies Soaked. Fire hitting a Soaked enemy explodes for 1.5× ATK extra (ignores defence) and breaks armour.' },
    toxicWeb: { name: 'Toxic Web', pair: ['poisonBreath', 'stickyThread'], need: 4,
      desc: 'Poison deals 50% more to slowed enemies.' },
    echoHunter: { name: 'Echo Hunter', pair: ['ultrasonic', 'senseHeat'], need: 4,
      desc: '+25% critical chance against stunned enemies; Ultrasonic Waves stuns 0.5s longer.' },
    predatoryInstinct: { name: 'Predatory Instinct', pair: ['predator', 'bloodDrain'], need: 3,
      desc: 'Absorbing heals 15% of max HP.' },
    ironHide: { name: 'Iron Hide', pair: ['bodyArmor', 'regeneration'], need: 4,
      desc: 'Regeneration ×1.5 and Body Armor no longer slows you.' },
    shadowFang: { name: 'Shadow Fang', pair: ['shadowMotion', 'coercion'], need: 4,
      desc: 'Every dodge Weakens the enemy for 3 seconds.' },
    analyticalDevourer: { name: 'Analytical Devourer', pair: ['predator', 'greatSage'], need: 6,
      desc: 'Absorbing a fully analysed enemy counts as two absorptions.' },
    /* Realm-independent synergies: their effect is a plain stat bonus (`mods`), applied by stats.js while discovered. */
    crimsonThunder: { name: 'Crimson Thunder', pair: ['lightOfSaber', 'blackLightning'], need: 6,
      desc: 'Crimson Demon light and the Storm Dragon\'s lightning: +15% damage with tiered magic and +8% ability damage.', mods: { tieredDmgPct: 0.15, abilityDmgPct: 0.08 } },
    thiefOfTime: { name: 'Thief of Time', pair: ['steal', 'theWorld'], need: 6,
      desc: 'Steal in stopped time: +25% steal chance and +25% damage to time-stopped enemies.', mods: { stealPct: 0.25, timeStopDmg: 0.25 } },
    sunAndHoly: { name: 'Sunlight and Prayer', pair: ['holySmite', 'sunlightOverdrive'], need: 6,
      desc: 'Holy magic and Hamon: hits against a weakness deal +30% more.', mods: { weaknessBonus: 0.3 } },
    fogOfShadow: { name: 'Fog of Shadow', pair: ['shamak', 'shadowMotion'], need: 5,
      desc: 'Blinding darkness and shadow steps: +5% evasion and +5% critical chance.', mods: { playerEvasion: 0.05, crit: 0.05 } },
    venomAndDeath: { name: 'Venom and Death', pair: ['deadlyPoison', 'negativeBurst'], need: 5,
      desc: 'Corrosion and negative energy: +10% ability damage and enemies hit 6% softer.', mods: { abilityDmgPct: 0.1, enemyAtkReduce: 0.06 } },
    heartAndHeart: { name: 'Heart Collector', pair: ['graspHeart', 'hassan'], need: 6,
      desc: 'Two ways to crush a heart: +20% damage against fully analysed enemies.', mods: { analysedBonus: 0.2 } },
    projectionMagic: { name: 'Projection', pair: ['emiya', 'steelThread'], need: 6,
      desc: 'Trace on: your threads become blades. +0.3× critical damage, +5% critical chance.', mods: { critMult: 0.3, crit: 0.05 } },
    kingsTreasury: { name: 'King\'s Treasury', pair: ['gilgamesh', 'predator'], need: 8,
      desc: 'The Gate of Babylon meets an endless stomach: +30% materials and +20% Essence.', mods: { materialPct: 0.3, essencePct: 0.2 } },
    // Later realms (Mushoku Tensei → The Eminence in Shadow): one cross-realm pair each
    chantlessExplosion: { name: 'Chantless Explosion', pair: ['chantlessMagic', 'explosion'], need: 6,
      desc: 'Megumin would never skip the chant. You do: −10% mana costs and +20% Explosion damage.', mods: { manaCostPct: 0.1, explosionMult: 0.2 } },
    perfectAbsorption: { name: 'Perfect Absorption', pair: ['cellRegen', 'predator'], need: 6,
      desc: 'Cell absorbs to get stronger; so do you. +20% materials and +10% mastery gain.', mods: { materialPct: 0.2, masteryPct: 0.1 } },
    flowingRock: { name: 'Flowing Rock', pair: ['waterStream', 'waterGodFlow'], need: 6,
      desc: 'Bang\'s Water Stream Rock Smashing Fist and the Water God Style: +5% evasion and +0.3× critical damage.', mods: { playerEvasion: 0.05, critMult: 0.3 } },
    bloodPact: { name: 'Blood Pact', pair: ['bloodHammer', 'bloodDrain'], need: 6,
      desc: 'Power\'s blood and a slime\'s thirst: +4% lifesteal and +8% damage.', mods: { lifesteal: 0.04, dmgPct: 0.08 } },
    fasterThanSound: { name: 'Faster Than Sound', pair: ['turboPower', 'speedOfSound'], need: 6,
      desc: 'Turbo Granny against Speed-o\'-Sound Sonic. Nobody wins; you get faster. +10% attack speed, +3% evasion.', mods: { speedPct: 0.1, playerEvasion: 0.03 } },
    unwillingFaith: { name: 'Unwilling Faith', pair: ['prayerOfFaith', 'holySmite'], need: 6,
      desc: 'Tanya prays because the orb makes her. It works anyway: +15% damage against weaknesses and +6% ability damage.', mods: { weaknessBonus: 0.15, abilityDmgPct: 0.06 } },
    nothingIsTrash: { name: 'Nothing Is Trash', pair: ['giveLife', 'predator'], need: 8,
      desc: 'Rudo sees value in junk; Predator eats it. +25% materials and +10% mastery gain.', mods: { materialPct: 0.25, masteryPct: 0.1 } },
    iAmExplosion: { name: 'I Am… Explosion', pair: ['iAmAtomic', 'explosion'], need: 8,
      desc: 'Shadow and Megumin argue about who has the better finisher. You win: +15% damage to bosses and +30% Explosion damage.', mods: { bossDmgPct: 0.15, explosionMult: 0.3 } },
    knightsOath: { name: 'Knight\'s Oath', pair: ['igrisSword', 'swordSaint'], need: 8,
      desc: 'Igris kneels to the Sword Saint\'s blessing: +5% critical chance and +12% damage to bosses.', mods: { crit: 0.05, bossDmgPct: 0.12 } },
    twoStomachs: { name: 'Two Bottomless Stomachs', pair: ['devourDemon', 'predator'], need: 8,
      desc: 'Laios ate a demon. Predator eats everything. Together: +25% materials, +5% lifesteal.', mods: { materialPct: 0.25, lifesteal: 0.05 } },
    bestFriends: { name: 'Brothers in Swapping', pair: ['boogieWoogie', 'shadowExchange'], need: 8,
      desc: 'Todo claps, a shadow swaps: nobody knows where you are any more. +6% evasion and +5% critical chance.', mods: { playerEvasion: 0.06, crit: 0.05 } },
    muscleBros: { name: 'Normal Punch, Muscle Punch', pair: ['justAPunch', 'onePunch'], need: 8,
      desc: 'A bald hero and a boy with no magic agree: it is just a punch. +30% basic damage and +0.3× critical damage.', mods: { basicMult: 0.3, critMult: 0.3 } },
    thousandYears: { name: 'A Thousand Years of Practice', pair: ['zoltraak', 'chantlessMagic'], need: 8,
      desc: 'Rudeus never chants; Frieren never shows her mana. Spells cost 8% less and hit 10% harder.', mods: { manaCostPct: 0.08, abilityDmgPct: 0.1 } },
    ironStomach: { name: 'Iron Stomach', pair: ['shionCooking', 'predator'], need: 6,
      desc: 'Predator has eaten Shion\'s cooking and lived. Nothing on any battlefield will ever be worse. +15% poison resistance, +10% max HP, +5% damage.', mods: { hpPct: 0.1, dmgPct: 0.05, resist: { poison: 0.15 } } },
    twoFools: { name: 'Magic Off, Muscles On', pair: ['foolsWorld', 'justAPunch'], need: 8,
      desc: 'Glenn switches every spell off; Mash never needed one. Basic attacks +30%, +8% ATK.', mods: { basicPct: 0.3, atkPct: 0.08 } },
    shellInShell: { name: 'A Shell Within a Shell', pair: ['tortoiseShield', 'bodyArmor'], need: 8,
      desc: 'A slime\'s armour inside a mountain\'s shell. Very little gets through, and what does comes back. −8% damage taken, shield counters +20%.', mods: { enemyAtkReduce: 0.08, shieldCounter: 0.2 } },
    napSwordsmen: { name: 'Swordsmen Who Would Rather Nap', pair: ['shiroyashaSoul', 'swordSaint'], need: 8,
      desc: 'Reinhard and Gintoki: one the strongest knight alive, the other asleep under a magazine. Both cut you when it matters. +12% ATK and +5% critical chance.', mods: { atkPct: 0.12, crit: 0.05 } },
    noCircleNoChant: { name: 'No Circle, No Chant', pair: ['clapAlchemy', 'chantlessMagic'], need: 8,
      desc: 'Edward claps; Rudeus does not even speak. Neither waits for anything. −8% cooldowns and +10% ability damage.', mods: { cooldownPct: 0.08, abilityDmgPct: 0.1 } },
    uselessParty: { name: 'A Goddess and an Explosion', pair: ['godBlow', 'explosion'], need: 6,
      desc: 'Kazuma\'s party, in one classroom: a goddess who punches and a girl who explodes. +15% ability damage and +10% critical damage — Kazuma would like a normal party.', mods: { abilityDmgPct: 0.15, critMult: 0.1 } },
    ancientMachines: { name: 'Ancient Machines', pair: ['incinerator', 'infiniteEnergy'], need: 8,
      desc: 'A relic boy from the bottom of the Abyss and an android with a core that never runs dry. +12% ability damage, +15% mana regen.', mods: { abilityDmgPct: 0.12, manaRegenPct: 0.15 } },
    twoPsychics: { name: 'Two Psychics', pair: ['psychokinesisFull', 'psychokinesis'], need: 8,
      desc: 'Momo lifts a car with her mind; Saiki holds back a volcano. Together: +10% ability damage and +6% damage.', mods: { abilityDmgPct: 0.1, dmgPct: 0.06 } },
    deerThoughts: { name: 'Deep Deer Thoughts', pair: ['overthinking', 'greatSage'], need: 6,
      desc: 'Great Sage, overthinking: +15% analysis speed and +10% XP. Nobody knows why.', mods: { analysisPct: 0.15, xpPct: 0.1 } }
  };

  MD.data.epSources = {
    zoneClear: 1, boss: { direWolfLeader: 4, flameSpirit: 5, headlessKnight: 6, charybdis: 6, thanatos: 8, shogo: 8, archbishopSloth: 10, darby: 12, heracles: 14 }, levelEvery: 5, masteryAt: [10],
    predatorEvery: 5, sageEvery: 3, synergy: 1
  };
})(window.MD);

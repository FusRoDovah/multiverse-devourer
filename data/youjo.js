/* data/youjo.js — the realm Youjo Senki / The Saga of Tanya the Evil (pure data). Lore: Carlo Zen's light novels.
   An alternate-history Great War. The Empire fights everyone at once; aerial mages fly with computation orbs. Tanya
   Degurechaff, reincarnated by "Being X" for not believing in him, wants a safe desk job and keeps getting medals instead.
   Realm rule "Elinium Type 95": the cursed orb answers prayers — +30% ability damage here, but every ability cast costs 1% of
   your max HP (mental pollution). */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  Object.assign(MD.data.items, {
    orbShard: { id: 'orbShard', name: 'Computation Orb Shard', icon: '🔮', desc: 'A piece of an aerial mage\'s computation orb. The good ones are made by a mad engineer called Schugel.' },
    medal: { id: 'medal', name: 'Military Medal', icon: '🎖', desc: 'Awarded for valour. Tanya has a lot of them and wanted none.' },
    manaBullet: { id: 'manaBullet', name: 'Mana Bullet', icon: '🔹', desc: 'A rifle round loaded with a spell formula. Standard issue for the 203rd.' },
    nordenOrders: { id: 'nordenOrders', name: 'Norden Sortie Orders', icon: '📜', desc: 'Raid key: the General Staff\'s orders for the Norden front. Consumed on entry.' },
    divineSummons: { id: 'divineSummons', name: 'A Voice Between Moments', icon: '✨', desc: 'Raid key: "Believe in me." Consumed on entry. Tanya would refuse.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    opticalCamo: base({ id: 'opticalCamo', name: 'Optical Camouflage Formula', rarity: 'magic', category: 'defensive', element: null,
      description: 'An aerial mage\'s concealment formula: bend the light, vanish from the gun sights, then strike from where they are not looking.',
      source: { type: 'copy', enemy: 'ententeMage' }, active: { kind: 'defend', cost: 14, cooldown: 11, mult: 0, element: null, statuses: [], selfStatuses: [{ id: 'evade', dur: 4 }, { id: 'ambush', dur: 8 }], tags: ['dodge'] },
      passive: { playerEvasion: 0.03 }, slottable: true, upgrade: { base: 1e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    defensiveShell: base({ id: 'defensiveShell', name: 'Defensive Shell', rarity: 'magic', category: 'passive', element: null,
      description: 'Every aerial mage\'s first spell: a shell of mana and a protective film over it. Great Sage made yours thicker.',
      source: { type: 'copy', enemy: 'republicMage' }, active: null, passive: { defPct: 0.12, hpPct: 0.08, statusTakenPct: 0.08 }, slottable: false,
      upgrade: { base: 1e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    artilleryBarrage: base({ id: 'artilleryBarrage', name: 'Artillery Barrage', rarity: 'extra', category: 'magical', element: 'fire',
      description: 'Predator digested a whole battery. Now you call in the shells yourself.',
      source: { type: 'absorb', enemy: 'artillery' }, active: { kind: 'damage', cost: 30, cooldown: 14, mult: 1.4, hits: 6, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.4 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1e13, growth: 1.6, maxLevel: 10 }, counters: ['Swarms'], restrictions: [] }),
    prayerOfFaith: base({ id: 'prayerOfFaith', name: 'Being X\'s Miracle', rarity: 'unique', category: 'passive', element: null,
      description: 'Copied from an angel of the being that calls itself God. It is very strong. It also wants you to pray. You will not.',
      source: { type: 'copy', enemy: 'beingXAngel' }, active: null, passive: { abilityDmgPct: 0.12, regenPct: 0.003, mindProtection: 1 }, slottable: false,
      upgrade: { base: 2e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    explosionFormula: base({ id: 'explosionFormula', name: 'Explosion Formula', rarity: 'magic', category: 'magical', element: 'fire',
      description: 'Raid-exclusive. The Rusted Silver\'s favourite: a formula on a mana bullet, fired into the middle of a mage company. Efficient. Rational. Loud.',
      source: { type: 'raid', raid: 'norden' }, active: { kind: 'damage', cost: 26, cooldown: 10, mult: 8, element: 'fire', statuses: [{ id: 'stun', dur: 1 }], tags: ['interrupt', 'burst'] },
      passive: null, slottable: true, upgrade: { base: 5e13, growth: 1.6, maxLevel: 10 }, counters: ['Groups', 'Charged attacks'], restrictions: ['Raid-exclusive'] }),
    deusLoVult: base({ id: 'deusLoVult', name: 'Deus Lo Vult', rarity: 'unique', category: 'magical', element: 'holy',
      description: 'Raid-exclusive. The Elinium Type 95\'s prayer, spoken against your will: "God wills it." The light is enormous — and so is the mental pollution (6% of your max HP per cast).',
      source: { type: 'raid', raid: 'beingX' }, active: { kind: 'damage', cost: 40, cooldown: 20, mult: 16, pierce: 0.5, element: 'holy', statuses: [], tags: ['burst', 'recoil'] },
      passive: { abilityDmgPct: 0.08 }, slottable: true, upgrade: { base: 8e13, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: ['Raid-exclusive', 'Recoil: 6% max HP'] }),
    snipingFormula: base({ id: 'snipingFormula', name: 'Long-Range Sniping Formula', rarity: 'magic', category: 'magical', element: 'physical', dungeonOnly: 'rhineTrenches',
      description: 'Dungeon secret (The Rhine Trenches, floor 40). A mana bullet guided by a sniping formula — from beyond the range of anything that could shoot back.',
      source: { type: 'dungeon', dungeon: 'rhineTrenches' }, active: { kind: 'damage', cost: 20, cooldown: 7, mult: 6, pierce: 0.9, element: 'physical', statuses: [], tags: [] },
      passive: { accuracy: 0.1 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Armour', 'Evasive enemies'], restrictions: ['Dungeon secret'] })
  });

  Object.assign(MD.data.enemies, {
    ententeMage: { id: 'ententeMage', name: 'Entente Aerial Mage', kind: 'sapient', icon: '🧙', desc: 'An Entente Alliance mage over Norden. Brave, outnumbered, and about to meet the 203rd.',
      hp: 18.4, atk: 1.84, def: 9, interval: 1.2, element: 'arcane', xp: 8000, essence: 13000, affinity: {}, traits: { evasion: 0.15, charge: { name: 'Mana Bullet Volley', every: 3, windup: 1.8, mult: 3 } }, analysisRate: 9,
      absorb: NEVER('A soldier. Great Sage copies the formula.'), copy: { ability: 'opticalCamo', analysis: 100 }, drops: [{ item: 'orbShard', chance: 0.4 }], hidden: 'Evasive; interrupt the volley.' },
    ententeRifleman: { id: 'ententeRifleman', name: 'Entente Rifleman', kind: 'sapient', icon: '🪖', desc: 'Infantry in the snow. They have never seen an aerial mage this small.',
      hp: 18.4, atk: 2.76, def: 10, interval: 1.4, element: 'physical', xp: 8000, essence: 13000, affinity: {}, traits: {}, analysisRate: 10,
      absorb: NEVER('A soldier.'), drops: [{ item: 'manaBullet', chance: 0.6 }], hidden: 'Plain infantry.' },
    dacianSoldier: { id: 'dacianSoldier', name: 'Dacian Infantry', kind: 'sapient', icon: '🪖', desc: 'Dacia sent a whole army with no anti-air. Tanya called it a training exercise.',
      hp: 18.4, atk: 2.76, def: 8, interval: 1.3, element: 'physical', xp: 8100, essence: 13200, affinity: {}, traits: {}, analysisRate: 10,
      absorb: NEVER('A soldier.'), drops: [{ item: 'manaBullet', chance: 0.6 }, { item: 'medal', chance: 0.1 }], hidden: 'Many. Weak. Embarrassing for Dacia.' },
    republicMage: { id: 'republicMage', name: 'Republic Aerial Mage', kind: 'sapient', icon: '🇫🇷', desc: 'A François Republic mage on the Rhine. Their shells are good. Not good enough.',
      hp: 18.4, atk: 1.84, def: 9, interval: 1.2, element: 'arcane', xp: 8300, essence: 13500, affinity: {}, traits: { charge: { name: 'Formation Barrage', every: 4, windup: 2.0, mult: 3.4 } }, analysisRate: 8,
      absorb: NEVER('A soldier.'), copy: { ability: 'defensiveShell', analysis: 100 }, drops: [{ item: 'orbShard', chance: 0.4 }], hidden: 'Interrupt the barrage.' },
    artillery: { id: 'artillery', name: 'Artillery Battery', kind: 'beast', icon: '💥', desc: 'The Rhine front is a war of artillery. This battery has your coordinates.',
      hp: 18.4, atk: 1.84, def: 14, interval: 2.2, element: 'fire', xp: 8400, essence: 13600, affinity: { lightning: 1.3 }, traits: { charge: { name: 'Fire for Effect', every: 3, windup: 3.0, mult: 4 } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'artilleryBarrage', req: 8 }], items: { manaBullet: [1, 2] } }, hidden: 'Slow, huge shells: interrupt or dodge.' },
    federationMage: { id: 'federationMage', name: 'Federation Mage', kind: 'sapient', icon: '❄', desc: 'A mage of the Federation — the communist state Tanya despises on principle.',
      hp: 18.4, atk: 1.84, def: 11, interval: 1.2, element: 'water', xp: 8500, essence: 13800, affinity: {}, traits: { regen: 0.0015 }, analysisRate: 8,
      absorb: NEVER('A soldier.'), drops: [{ item: 'orbShard', chance: 0.4 }, { item: 'medal', chance: 0.15 }], hidden: 'Regenerates slowly.' },
    drakeMarine: { id: 'drakeMarine', name: 'Commonwealth Marine Mage', kind: 'sapient', icon: '⚓', desc: 'Albion\'s marine mages — professionals, led by a colonel called Drake.',
      hp: 18.4, atk: 1.84, def: 9, interval: 1.1, element: 'water', xp: 8600, essence: 14000, affinity: {}, traits: { evasion: 0.12, counter: { chance: 0.15, mult: 1.5 } }, analysisRate: 8,
      absorb: NEVER('A soldier.'), drops: [{ item: 'medal', chance: 0.3 }], hidden: 'Professional: counters basic attacks.' },
    marySue: { id: 'marySue', name: 'Mary Sue', kind: 'sapient', icon: '😇', boss: true, desc: 'Boss. Anson Sue\'s daughter, blessed by Being X with absurd mana. She wants revenge for her father. She has no idea what she is doing — and it does not matter.',
      hp: 15, atk: 1.5, def: 9, interval: 1.0, element: 'holy', xp: 250000, essence: 1600000, affinity: {}, traits: { regen: 0.002, possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.4, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Divine Bombardment', every: 4, windup: 2.4, mult: 6 } }, analysisRate: 4,
      absorb: NEVER('Being X would be so pleased. No.'), drops: [{ item: 'medal', chance: 1, n: 3 }], hidden: 'Blessed: regenerates, gets up once unless fully analysed, enrages below 40%. Interrupt the bombardment.' },
    // Between moments (secret zone)
    beingXAngel: { id: 'beingXAngel', name: 'Angel of Being X', kind: 'sapient', icon: '👼', desc: 'Time has stopped. An angel asks whether you believe now.',
      hp: 18.4, atk: 2.3, def: 12, interval: 1.2, element: 'holy', xp: 8800, essence: 14500, affinity: { arcane: 1.3 }, traits: { barrier: { minMult: 2.5 } }, analysisRate: 7,
      absorb: NEVER('An angel of something that calls itself God.'), copy: { ability: 'prayerOfFaith', analysis: 100 }, drops: [{ item: 'orbShard', chance: 0.5 }], hidden: 'A barrier: break it with a ×2.5 hit.' },
    frozenMoment: { id: 'frozenMoment', name: 'Frozen Moment', kind: 'beast', icon: '⏸', desc: 'A soldier caught between one second and the next. Being X uses them as mouthpieces.',
      hp: 18.4, atk: 2.3, def: 10, interval: 1.3, element: 'arcane', xp: 8600, essence: 14200, affinity: {}, traits: { fearAura: { every: 5, dur: 1.2 } }, analysisRate: 8,
      absorb: { mana: 120, conditions: [{ type: 'analysis', value: 50 }], grants: [], items: { orbShard: [1, 2] } }, hidden: 'Fear aura.' },
    // Raids
    ententeCompany: { id: 'ententeCompany', name: 'Entente Mage Company', kind: 'sapient', icon: '🧙', raid: true, desc: 'A full company over Norden.', hp: 18.4, atk: 1.84, def: 11, interval: 1.1, element: 'arcane', xp: 12000, essence: 20000, affinity: {}, traits: { evasion: 0.12 }, analysisRate: 9, absorb: null, hidden: 'Evasive.' },
    ansonSue: { id: 'ansonSue', name: 'Colonel Anson Sue', kind: 'sapient', icon: '🎖', raid: true, boss: true, desc: 'The Entente\'s ace mage. He has a daughter at home. He will not see her again.',
      hp: 32.2, atk: 1.84, def: 15, interval: 1.0, element: 'arcane', xp: 380000, essence: 2400000, affinity: {}, traits: { enrage: { below: 0.4, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Last Stand Formula', every: 4, windup: 2.4, mult: 7 } }, analysisRate: 3, absorb: null, hidden: 'Interrupt the formula; enrages below 40%.' },
    federationDivision: { id: 'federationDivision', name: 'Federation Mage Division', kind: 'sapient', icon: '❄', raid: true, desc: 'Being X answers his champion\'s prayers with reinforcements.', hp: 18.4, atk: 1.84, def: 8, interval: 1.1, element: 'water', xp: 12000, essence: 20000, affinity: {}, traits: { regen: 0.0015 }, analysisRate: 9, absorb: null, hidden: 'They regenerate.' },
    beingXChampion: { id: 'beingXChampion', name: 'Mary Sue, Champion of Being X', kind: 'sapient', icon: '✨', raid: true, boss: true, desc: 'Being X has poured everything into her. Behind her, something smiles. "Believe in me."',
      hp: 18.4, atk: 1.84, def: 10, interval: 0.9, element: 'holy', xp: 600000, essence: 3600000, affinity: {}, traits: { regen: 0.002, possession: { times: 2, hpPct: 0.4 }, barrier: { minMult: 3 }, fearAura: { every: 5, dur: 1.4 }, charge: { name: 'Miracle', every: 4, windup: 2.6, mult: 8, erase: true } }, analysisRate: 2, absorb: null,
      hidden: 'Barrier (×3 hit), two extra lives unless fully analysed, fear aura. "Miracle" erases your buffs — interrupt it.' }
  });

  MD.data.realms.youjo = {
    id: 'youjo', name: 'Youjo Senki', order: 13, implemented: true, towerFrom: 150,
    tagline: 'Rational choices. Irrational God.',
    desc: 'A world at total war, where children fly with rifles and computation orbs. The Empire fights on every front; a little girl with silver hair wants a desk job and keeps winning battles.',
    unlock: [{ type: 'raid', raid: 'kitoKaiju' }],
    modifiers: [{ id: 'elinium', name: 'Elinium Type 95', desc: 'The cursed orb answers prayers: +30% ability damage here — but every ability you cast costs 1% of your max HP (mental pollution).' }],
    zones: [
      { id: 'nordenFront', name: 'The Norden Front', desc: 'Snow, Entente mages, and a very small Imperial mage who swore at God.', mult: 2200,
        pool: [{ enemy: 'ententeMage', w: 3 }, { enemy: 'ententeRifleman', w: 2 }], killsToClear: 140, boss: null },
      { id: 'dacia', name: 'Dacia', desc: 'An army with no anti-air. Practice targets, the 203rd called it.', mult: 2300,
        pool: [{ enemy: 'dacianSoldier', w: 4 }, { enemy: 'ententeRifleman', w: 1 }], killsToClear: 150, boss: null },
      { id: 'rhineFront', name: 'The Rhine Front', desc: 'Trenches, mud and artillery. The meat grinder of the Great War.', mult: 2400,
        pool: [{ enemy: 'republicMage', w: 3 }, { enemy: 'artillery', w: 2 }], killsToClear: 160, boss: null },
      { id: 'federationSkies', name: 'Over Moskva', desc: 'A raid on the Federation capital. Somewhere in the clouds, a girl with Being X\'s blessing is hunting for you.', mult: 2500,
        pool: [{ enemy: 'federationMage', w: 3 }, { enemy: 'drakeMarine', w: 2 }], killsToClear: 170, boss: 'marySue' },
      { id: 'betweenMoments', name: 'Between Moments', desc: 'Time has stopped. Everyone is frozen. A voice from everywhere asks you to believe.', mult: 2450,
        secret: [{ type: 'analysis', enemy: 'republicMage', value: 100 }], secretHint: 'Every mage on the Rhine prays before battle. Somebody is listening. (Fully analyse a Republic mage.)',
        pool: [{ enemy: 'beingXAngel', w: 2 }, { enemy: 'frozenMoment', w: 3 }], killsToClear: 90, boss: null }
    ]
  };
  MD.data.realmOrder.push('youjo');
  MD.data.epSources.boss.marySue = 30;

  Object.assign(MD.data.raids, {
    norden: { id: 'norden', realm: 'youjo', name: 'Norden: The Rusted Silver', icon: '🎖',
      desc: 'The Entente\'s mage company over Norden, and its colonel. History remembers the battle; Anson Sue\'s daughter remembers more.',
      unlock: [{ type: 'boss', enemy: 'marySue' }], key: 'nordenOrders', mult: 2600,
      phases: [
        { name: 'The Mage Company', enemy: 'ententeCompany', waves: 3, briefing: 'Evasive mages.' },
        { name: 'Colonel Anson Sue', enemy: 'ansonSue', waves: 1, briefing: 'Interrupt the Last Stand Formula (×7); enrages below 40%.' }
      ],
      exclusive: { abilities: ['explosionFormula'], equipment: ['silverWings'] },
      repeat: { items: { orbShard: [3, 5], medal: [1, 2] }, fragments: 80 } },
    beingX: { id: 'beingX', realm: 'youjo', name: 'Being X\'s Champion', icon: '✨',
      desc: 'Being X wants you to believe. He sends a division, then his champion, then something like a miracle.',
      unlock: [{ type: 'raid', raid: 'norden' }], key: 'divineSummons', mult: 2800,
      phases: [
        { name: 'The Division', enemy: 'federationDivision', waves: 3, briefing: 'Regenerating mages.' },
        { name: 'Mary Sue, Champion of Being X', enemy: 'beingXChampion', waves: 1, briefing: 'Barrier: break it with a ×3 hit. Two extra lives unless fully analysed. Fear aura. Interrupt "Miracle" or lose your buffs.' }
      ],
      exclusive: { abilities: ['deusLoVult'], equipment: ['type95'] },
      repeat: { items: { orbShard: [4, 6], medal: [2, 3] }, fragments: 88 } }
  });

  MD.data.dungeons.rhineTrenches = { id: 'rhineTrenches', realm: 'youjo', name: 'The Rhine Trenches', icon: '🪖',
    desc: 'Trench after trench of the Rhine front. Every line you take, there is another one behind it.',
    unlock: [{ type: 'boss', enemy: 'marySue' }], baseMult: 2300, growth: 1.05, relic: 'type97',
    secret: { floor: 40, ability: 'snipingFormula', hint: 'A sniper\'s nest, abandoned in a hurry. The formula is still written on the wall.' },
    deep: { floor: 100, equip: 'goldenWings', hint: 'At the end of the trenches, the highest decoration the Empire has. Nobody alive has ever received it.' } };

  Object.assign(MD.data.equipment, {
    mageUniform: { id: 'mageUniform', name: '203rd Battalion Uniform', slot: 'armor', rarity: 'legend', realm: 'youjo', source: 'craft',
      desc: 'The uniform of the 203rd Aerial Mage Battalion. It comes with a reputation.', mods: { hpPct: 0.3, defPct: 0.2, speedPct: 0.06 } },
    officerCoffee: { id: 'officerCoffee', name: 'Real Coffee', slot: 'accessory', rarity: 'legend', realm: 'youjo', source: 'craft',
      desc: 'Not the ersatz stuff. Tanya would trade a medal for it. She has many medals.', mods: { cooldownPct: 0.06, manaRegenPct: 0.3, xpPct: 0.1 } },
    silverWings: { id: 'silverWings', name: 'Silver Wings Assault Badge', slot: 'artifact', rarity: 'god', realm: 'youjo', source: 'raid', raidOnly: 'norden',
      desc: 'Raid-exclusive. Awarded to living heroes who saved their comrades. It earned its bearer the name "the Rusted Silver".', mods: { atkPct: 0.25, dmgPct: 0.15, hpPct: 0.15 } },
    type95: { id: 'type95', name: 'Elinium Type 95', slot: 'artifact', rarity: 'god', realm: 'youjo', source: 'raid', raidOnly: 'beingX',
      desc: 'Raid-exclusive. Schugel\'s masterpiece: four cores synchronised by a miracle. It works only if you pray. It makes you say things. Mostly DEUS LO VULT, at volume.', mods: { abilityDmgPct: 0.4, manaPct: 0.4, hpPct: -0.1 } },
    type97: { id: 'type97', name: 'Elinium Type 97', slot: 'artifact', rarity: 'legend', realm: 'youjo', source: 'dungeon', dungeonOnly: 'rhineTrenches',
      desc: 'Dungeon relic (The Rhine Trenches). The production model: two cores, no prayers required. Reliable.', mods: { abilityDmgPct: 0.2, manaPct: 0.2, speedPct: 0.05 } },
    goldenWings: { id: 'goldenWings', name: 'Golden Wings Sword Diamond Badge', slot: 'accessory', rarity: 'god', realm: 'youjo', source: 'dungeon', dungeonOnly: 'rhineTrenches',
      desc: 'Dungeon secret (The Rhine Trenches, floor 100). The Empire\'s highest military honour. Its bearer will never be allowed a quiet desk job again.', mods: { atkPct: 0.35, critMult: 0.4, dmgPct: 0.15, luck: 15 } }
  });
  Object.assign(MD.data.recipes, {
    nordenOrders: { out: { item: 'nordenOrders' }, cost: { orbShard: 20, medal: 6, essence: 1.5e13 }, discover: [{ type: 'boss', enemy: 'marySue' }] },
    divineSummons: { out: { item: 'divineSummons' }, cost: { orbShard: 28, medal: 10, essence: 3e13 }, discover: [{ type: 'raid', raid: 'norden' }] },
    mageUniform: { out: { equip: 'mageUniform' }, cost: { medal: 8, manaBullet: 20, essence: 8e12 }, discover: [{ type: 'realm', realm: 'youjo' }] },
    officerCoffee: { out: { equip: 'officerCoffee' }, cost: { medal: 6, orbShard: 6, essence: 1e13 }, discover: [{ type: 'analysis', enemy: 'dacianSoldier', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    orbTuning: { id: 'orbTuning', name: 'Orb Tuning', group: 'material', realm: 'youjo', desc: 'Schugel would be proud. Or insane. Probably both.',
      cost: { item: 'orbShard', base: 3, growth: 1.4 }, perLevel: { abilityDmgPct: 0.03, manaPct: 0.02 }, maxLevel: 15 },
    mageDiscipline: { id: 'mageDiscipline', name: 'Battalion Drill', group: 'material', realm: 'youjo', desc: 'The 203rd trained in the mountains with live artillery. So now do you.',
      cost: { item: 'medal', base: 2, growth: 1.45 }, perLevel: { defPct: 0.02, crit: 0.005, speedPct: 0.006 }, maxLevel: 15 }
  });
  Object.assign(MD.data.research, {
    aerialDoctrine: { id: 'aerialDoctrine', name: 'Aerial Mage Doctrine', group: 'realm', realm: 'youjo', sage: 18, cost: 3e7, time: 3600, req: ['occultPhysics'], needs: [{ type: 'realm', realm: 'youjo' }], mods: { speedPct: 0.03, abilityDmgPct: 0.04, manaRegenPct: 0.1 },
      desc: 'Youjo Senki. Lieutenant Colonel Degurechaff\'s doctrine, memorised: faster, sharper casting everywhere.' },
    marketEconomics: { id: 'marketEconomics', name: 'Market Economics', group: 'repeat', realm: 'youjo', sage: 18, cost: 3.5e7, time: 2400, req: ['aerialDoctrine'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { essencePct: 0.04, materialPct: 0.02 },
      desc: 'Repeatable (Youjo Senki). Tanya\'s one true faith: the free market. +4% Essence and +2% materials per level.' }
  });
  MD.data.techNodes.orbSync = { name: 'Orb Core Synchronisation', icon: '🔮', tier: 3, realms: ['youjo', 'overlord', 'fate'], req: ['soulGem'], min: 180,
    cost: { research: 3e7, essence: 1.5e13, orbShard: 20, soulGem: 4 }, out: { mods: { abilityDmgPct: 0.05, manaPct: 0.1 } },
    desc: 'Schugel\'s four-core synchronisation, without the miracle: soul gems do the work. Permanent.' };
  MD.data.caravanRoutes.youjo = { name: 'Berun', icon: '🎖', min: 160, risk: 0.28, danger: 'an artillery barrage' };
  for (const it of ['orbShard', 'medal', 'manaBullet']) MD.data.tradeGoods[it] = { realm: 'youjo', base: 1e13 };
  Object.assign(MD.data.ingredients, { manaBullet: 'spicy', medal: 'crunchy', orbShard: 'arcane' });
})(window.MD);

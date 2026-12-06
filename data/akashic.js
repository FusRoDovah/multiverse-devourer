/* data/akashic.js — the realm Akashic Records of Bastard Magic Instructor (pure data). Lore: Tarō Hitsuji's light novels
   (illustrations Kurone Mishima; manga Aosa Tsunemi; anime Liden Films, 2017). Glenn Radars, a lazy substitute teacher at the
   Alzano Imperial Magic Academy in Fejite, is a former Imperial Court Mage Corps assassin, codename "The Fool". His original
   magic, The Fool's World, cancels the activation of every spell in an area — his own included — so he fights with his fists
   (and a "Magical Punch"). Shock Bolt is the academy's first spell (Glenn chants it "Well, anyway, paralyze"); Lightning Pierce
   is its military-grade cousin (Jin Ganis of the Researchers of Divine Wisdom chants it "Bang!"); Extinction Ray, Celica
   Arfonia's invention from the Great Mage War, reduces what it touches to atoms — Glenn needs a gemstone catalyst and seven
   phrases to cast it. Sistine Fibel dreams of Megalius' Sky Castle ("Magician of Melgalius"); Rumia Tingel is the hidden
   princess Ermiana with the "Amplifier"; Re=L Rayford ("The Chariot") alchemises greatswords; Albert Frazer ("The Star") is the
   Corps' sniper; Celica ("The World") is immortal. The Researchers of Divine Wisdom (Jatice Lowfan and his justice, Eleanor
   Chalet the necromancer) want Rumia; Project Revive Life makes people from copies; the Magic Competition and the queen's
   conditional cursed necklace; the field trip to Saineria Island.
   Realm rule "The Fool's World": the field seals magic for both sides — every `period` s, for `sealed` s. While sealed you cannot
   cast magic (category 'magical' or tiered spells), your basic attacks and physical skills hit ×(1 + fist), and enemy casters'
   spells fizzle (charges cancelled, no new ones). scripts/akashic.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.foolConfig = { period: 18, sealed: 6, first: 10, fist: 0.6 };

  Object.assign(MD.data.items, {
    gemCatalyst: { id: 'gemCatalyst', name: 'Gemstone Catalyst', icon: '💎', desc: 'A red crystal full of mana. Glenn cannot cast Extinction Ray without one. Expensive. Very.' },
    academyNotes: { id: 'academyNotes', name: 'Lecture Notes', icon: '📓', desc: 'Glenn\'s lecture notes: half magic theory, half complaints about his salary. The theory is excellent.' },
    skyCastleStone: { id: 'skyCastleStone', name: 'Sky Castle Stone', icon: '🏯', desc: 'A fragment from the ruins below Megalius\' Sky Castle. Sistine would trade a week of homework for it.' },
    competitionPass: { id: 'competitionPass', name: 'Magic Competition Entry', icon: '🏅', desc: 'Raid key: a class entry for the Magic Competition. The queen is watching. So is someone else. Consumed on entry.' },
    saineriaPermit: { id: 'saineriaPermit', name: 'Saineria Field-Trip Permit', icon: '🏝', desc: 'Raid key: a class trip to Saineria Island, where a laboratory studies "life". Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    shockBolt: base({ id: 'shockBolt', name: 'Shock Bolt', rarity: 'magic', category: 'magical', element: 'lightning', tier: 3,
      description: 'The first spell every Alzano student learns. It paralyses. Glenn\'s chant: "Well, anyway, paralyze." Copied from a hired magician.',
      source: { type: 'copy', enemy: 'hiredMagician' }, active: { kind: 'damage', cost: 14, cooldown: 4, mult: 1.6, element: 'lightning', statuses: [{ id: 'stun', dur: 0.6 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 1.6e21, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Magic: sealed by the Fool\'s World'] }),
    lightningPierce: base({ id: 'lightningPierce', name: 'Lightning Pierce', rarity: 'magic', category: 'magical', element: 'lightning', tier: 6,
      description: 'Military-grade black magic: faster, further and far more piercing than Shock Bolt — and lethal. Jin Ganis chants it in one word.',
      source: { type: 'copy', enemy: 'jinGanis' }, active: { kind: 'damage', cost: 30, cooldown: 8, mult: 5.2, pierce: 0.6, element: 'lightning', statuses: [], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.6e21, growth: 1.6, maxLevel: 10 }, counters: ['Armour'], restrictions: ['Magic: sealed by the Fool\'s World'] }),
    blazeBurst: base({ id: 'blazeBurst', name: 'Blaze Burst', rarity: 'magic', category: 'magical', element: 'fire', tier: 7,
      description: 'Celica Arfonia\'s idea of a warm-up: a blast of fire that fills a lecture hall. Copied from the immortal herself — she let you.',
      source: { type: 'copy', enemy: 'celica' }, active: { kind: 'damage', cost: 40, cooldown: 11, mult: 7.5, element: 'fire', statuses: [{ id: 'burn', dur: 6 }], tags: [] },
      passive: null, slottable: true, upgrade: { base: 1.8e21, growth: 1.6, maxLevel: 10 }, counters: ['Undead', 'Clones'], restrictions: ['Magic: sealed by the Fool\'s World'] }),
    magicalPunch: base({ id: 'magicalPunch', name: 'Magical Punch', rarity: 'extra', category: 'physical', element: 'physical',
      description: 'It is not magical. It is a punch, a feint and a kick. Glenn named it to annoy magicians. Absorbed from a golem he taught it to.',
      source: { type: 'absorb', enemy: 'practiceGolem' }, active: { kind: 'damage', cost: 12, cooldown: 5, mult: 3.4, element: 'physical', statuses: [], tags: [] },
      passive: { basicMult: 0.1 }, slottable: true, upgrade: { base: 1.5e21, growth: 1.6, maxLevel: 10 }, counters: ['Mages', 'The Fool\'s World'], restrictions: [] }),
    reviveCells: base({ id: 'reviveCells', name: 'Revive Life Cells', rarity: 'extra', category: 'passive', element: null,
      description: 'Project Revive Life copies a person, body and mind. Predator copied the copying. You recover a little faster.',
      source: { type: 'absorb', enemy: 'reviveClone' }, active: null, passive: { regenPct: 0.002, hpPct: 0.06 }, slottable: false,
      upgrade: { base: 1.5e21, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    foolsWorld: base({ id: 'foolsWorld', name: 'The Fool\'s World', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. Glenn\'s arcana card: every spell in the area fails to activate — including yours. Cast it and the field is sealed at once; what is left is fists. Outside Alzano it simply cancels a spell being cast.',
      source: { type: 'raid', raid: 'magicCompetition' }, active: { kind: 'status', cost: 20, cooldown: 30, mult: 0, element: null, statuses: [{ id: 'stun', dur: 1.2 }], tags: ['interrupt', 'foolsWorld'] },
      passive: { basicMult: 0.15 }, slottable: true, upgrade: { base: 2e21, growth: 1.7, maxLevel: 10 }, counters: ['Casters', 'Charged spells'], restrictions: ['Raid-exclusive'] }),
    penetrator: base({ id: 'penetrator', name: 'Penetrator', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'Raid-exclusive. Glenn\'s gun and its one perfect shot, magic soaked into the gunpowder. It is not a spell, so the Fool\'s World cannot stop it.',
      source: { type: 'raid', raid: 'reviveLife' }, active: { kind: 'damage', cost: 36, cooldown: 16, mult: 11, pierce: 1, element: 'physical', statuses: [], tags: ['burst'] },
      passive: { critMult: 0.15 }, slottable: true, upgrade: { base: 2.5e21, growth: 1.7, maxLevel: 10 }, counters: ['Armour', 'Bosses'], restrictions: ['Raid-exclusive'] }),
    extinctionRay: base({ id: 'extinctionRay', name: 'Extinction Ray', rarity: 'ultimate', category: 'magical', element: 'arcane', tier: 10, dungeonOnly: 'academyArchives',
      description: 'Dungeon secret (The Academy Archives, floor 40). Celica\'s spell from the Great Mage War: a five-layer glyph, and what it touches becomes atoms. You need a moment — and all your mana.',
      source: { type: 'dungeon', dungeon: 'academyArchives' }, active: { kind: 'damage', cost: 150, cooldown: 60, mult: 24, pierce: 1, element: 'arcane', statuses: [], tags: ['burst'] },
      passive: null, slottable: true, upgrade: { base: 3e21, growth: 1.7, maxLevel: 10 }, counters: ['Everything'], restrictions: ['Dungeon secret', 'Magic: sealed by the Fool\'s World'] })
  });

  const E = o => Object.assign({ kind: 'sapient', element: 'arcane', affinity: {}, analysisRate: 9, xp: 149000, essence: 250000 }, o);
  Object.assign(MD.data.enemies, {
    // Alzano Imperial Magic Academy
    practiceGolem: E({ id: 'practiceGolem', name: 'Practice Golem', kind: 'construct', icon: '🗿', element: 'physical', desc: 'The academy\'s training golem. It has been hit by every first-year\'s Shock Bolt. It is very tired of it.',
      hp: 10.4, atk: 0.91, def: 16, interval: 1.3, affinity: { lightning: 0.8 }, traits: {}, absorb: { mana: 330, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'magicalPunch', req: 12 }], items: { academyNotes: [0, 1] } }, hidden: 'Armoured. Not a caster.' }),
    jinGanis: E({ id: 'jinGanis', name: 'Jin Ganis', icon: '⚡', desc: 'A Researcher of Divine Wisdom who broke into the academy. He chants Lightning Pierce in one word: "Bang!"',
      hp: 7, atk: 0.93, def: 11, interval: 0.95, element: 'lightning', traits: { caster: true, charge: { name: 'Lightning Pierce ("Bang!")', every: 3, windup: 1.6, mult: 4.2 } }, analysisRate: 7,
      absorb: NEVER('A person, and a nasty one.'), copy: { ability: 'lightningPierce', analysis: 100 }, drops: [{ item: 'academyNotes', chance: 0.4 }], hidden: 'A caster: the Fool\'s World cancels his spell. Interrupt "Bang!".' }),
    // Fejite
    hiredMagician: E({ id: 'hiredMagician', name: 'Hired Magician', icon: '🧙', desc: 'A magician hired for dirty work in Fejite. Knows three spells. Shock Bolt is two of them.',
      hp: 9.3, atk: 0.93, def: 11, interval: 1.0, element: 'lightning', traits: { caster: true, charge: { name: 'Shock Bolt', every: 3, windup: 1.4, mult: 3.2 } },
      absorb: NEVER('A person.'), copy: { ability: 'shockBolt', analysis: 100 }, drops: [{ item: 'gemCatalyst', chance: 0.06 }], hidden: 'A caster.' }),
    angelDustAddict: E({ id: 'angelDustAddict', name: 'Angel Dust Addict', kind: 'undead', icon: '🧟', element: 'poison', desc: 'Angel Dust turns its victims into puppets that feel nothing. They keep coming.',
      hp: 12.4, atk: 1.09, def: 10, interval: 1.2, affinity: { holy: 1.4, fire: 1.2 }, traits: { undying: { chance: 0.12 } }, absorb: { mana: 330, conditions: [], grants: [], items: { gemCatalyst: [0, 1] } }, hidden: 'Sometimes refuses to fall. Not a caster.' }),
    // Saineria Island
    reviveClone: E({ id: 'reviveClone', name: 'Revive Life Clone', kind: 'construct', icon: '🧬', desc: 'Project Revive Life: someone\'s copy, made in a laboratory on Saineria Island. It does not know it is a copy.',
      hp: 10.3, atk: 1, def: 12, interval: 1.0, element: 'arcane', affinity: { fire: 1.3 }, traits: { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, absorb: { mana: 330, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'reviveCells', req: 12 }], items: { academyNotes: [1, 1] } }, hidden: 'Fiercer below 40%. Fire works.' }),
    ruinGuardian: E({ id: 'ruinGuardian', name: 'Ruin Guardian', kind: 'construct', icon: '🛡', element: 'physical', desc: 'A guardian left by the mages who built the ruins of Saineria. Its orders are older than the Empire.',
      hp: 12.8, atk: 0.96, def: 15, interval: 1.4, traits: { barrier: { minMult: 2 } }, absorb: { mana: 330, conditions: [], grants: [], items: { skyCastleStone: [1, 1] } }, hidden: 'A barrier blocks weak hits.' }),
    // The Researchers of Divine Wisdom
    researcherCultist: E({ id: 'researcherCultist', name: 'Researcher of Divine Wisdom', icon: '🕯', desc: 'A member of the organisation that seeks the Akashic Records — and Rumia. Its ranks are named after a tree.',
      hp: 8.3, atk: 0.95, def: 12, interval: 1.0, traits: { caster: true, charge: { name: 'Black Magic', every: 3, windup: 1.6, mult: 4 } }, absorb: NEVER('A person.'), drops: [{ item: 'skyCastleStone', chance: 0.3 }], hidden: 'A caster.' }),
    eleanorUndead: E({ id: 'eleanorUndead', name: 'Eleanor\'s Puppet', kind: 'undead', icon: '💀', element: 'arcane', desc: 'Eleanor Chalet\'s necromancy: the dead walk for the organisation, politely.',
      hp: 14, atk: 1.15, def: 11, interval: 1.2, affinity: { holy: 1.5 }, traits: { undying: { chance: 0.1 } }, absorb: { mana: 330, conditions: [], grants: [], items: { skyCastleStone: [0, 1] } }, hidden: 'Holy works.' }),
    jatice: E({ id: 'jatice', name: 'Jatice Lowfan', icon: '⚖', boss: true, desc: 'Boss. A Researcher who serves only his own idea of justice — and has calculated how this fight ends. He thinks.',
      hp: 7.7, atk: 0.81, def: 15, interval: 0.9, xp: 6000000, essence: 44000000, traits: { caster: true, counter: { chance: 0.15, mult: 1.8 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Justice', every: 4, windup: 2.2, mult: 8 } }, analysisRate: 4,
      absorb: NEVER('He would call it injustice.'), drops: [{ item: 'skyCastleStone', chance: 1, n: 4 }], hidden: 'A caster — seal the field and his Justice fizzles. Counters basic attacks.' }),
    // Celica's Mansion (secret)
    celica: E({ id: 'celica', name: 'Celica Arfonia', icon: '🍷', desc: '"The World". Immortal, a professor, Glenn\'s teacher, and bored. She would like to see what you can do.',
      hp: 6.5, atk: 0.81, def: 14, interval: 0.85, element: 'fire', traits: { caster: true, evasion: 0.12, charge: { name: 'Blaze Burst', every: 3, windup: 1.8, mult: 4.4 } }, analysisRate: 5,
      absorb: NEVER('Immortal, and amused.'), copy: { ability: 'blazeBurst', analysis: 100 }, drops: [{ item: 'gemCatalyst', chance: 0.3 }], hidden: 'A caster; evasive.' }),
    mansionFamiliar: E({ id: 'mansionFamiliar', name: 'Mansion Familiar', kind: 'beast', icon: '🐈‍⬛', element: 'arcane', desc: 'Celica keeps familiars. They keep the mansion. Neither keeps the hours.',
      hp: 10.9, atk: 1.09, def: 10, interval: 0.85, traits: { evasion: 0.15 }, absorb: { mana: 330, conditions: [], grants: [], items: { gemCatalyst: [0, 1] } }, hidden: 'Quick.' }),
    // Raids
    royalGuard: E({ id: 'royalGuard', name: 'Royal Guard', icon: '💂', raid: true, element: 'physical', desc: 'The queen\'s guard, ordered to arrest Rumia. Someone gave the order who should not have.',
      hp: 10.3, atk: 1, def: 13, interval: 1.0, traits: {}, absorb: null, hidden: 'Not casters.' }),
    eleanor: E({ id: 'eleanor', name: 'Eleanor Chalet', icon: '🎀', raid: true, boss: true, desc: 'The queen\'s maid — and a Researcher of Divine Wisdom. The necklace was her idea. So were the dead.',
      hp: 11.1, atk: 1.11, def: 15, interval: 1.0, xp: 7400000, essence: 54000000, affinity: { holy: 1.3 }, traits: { caster: true, possession: { times: 1, hpPct: 0.5 }, fearAura: { every: 8, dur: 1 }, charge: { name: 'Conditional Curse', every: 4, windup: 2.4, mult: 9 } }, analysisRate: 2, absorb: null,
      hidden: 'A caster: seal the field. Necromancy brings her back once unless fully analysed.' }),
    reviveSoldier: E({ id: 'reviveSoldier', name: 'Failed Revive Life Clone', kind: 'construct', icon: '🧪', raid: true, desc: 'The laboratory\'s mistakes. They are angry about it.',
      hp: 11.2, atk: 1.15, def: 12, interval: 0.9, affinity: { fire: 1.3 }, traits: { undying: { chance: 0.1 } }, absorb: null, hidden: 'Sometimes refuse to fall. Fire works.' }),
    reviveMaster: E({ id: 'reviveMaster', name: 'The Revive Life Prototype', kind: 'construct', icon: '🧬', raid: true, boss: true, desc: 'The project\'s first "success": a copy of a great magician with none of his restraint.',
      hp: 10.2, atk: 1.07, def: 17, interval: 1.1, xp: 10500000, essence: 76000000, affinity: { fire: 1.2 }, traits: { caster: true, possession: { times: 1, hpPct: 0.4 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Overloaded Spell', every: 4, windup: 2.6, mult: 10, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'A caster that rebuilds itself once unless fully analysed. Seal the field, or interrupt the overloaded spell before it erases your buffs.' })
  });

  MD.data.realms.akashic = {
    id: 'akashic', name: 'Akashic Records of Bastard Magic Instructor', order: 27, implemented: true, towerFrom: 250,
    tagline: 'A magic academy, a lazy teacher, and a card that turns every spell off.',
    desc: 'At the Alzano Imperial Magic Academy the substitute teacher is a disgrace. He is also a former assassin of the Imperial Court Mage Corps — "The Fool".',
    unlock: [{ type: 'raid', raid: 'spiritTortoise' }],
    modifiers: [{ id: 'foolsWorld', name: 'The Fool\'s World', desc: 'Every 18 s the field is sealed for 6 s: nobody can cast magic. Your magic skills wait, your basic attacks and physical skills hit +60%, and enemy casters\' spells fizzle.' }],
    zones: [
      { id: 'alzanoAcademy', name: 'Alzano Imperial Magic Academy', desc: 'Lecture halls, training golems — and today, intruders from the Researchers of Divine Wisdom.', mult: 7700,
        pool: [{ enemy: 'practiceGolem', w: 3 }, { enemy: 'jinGanis', w: 2 }], killsToClear: 320, boss: null },
      { id: 'fejite', name: 'The Streets of Fejite', desc: 'The academy\'s town. Somebody is selling Angel Dust, and somebody else is paying magicians.', mult: 7780,
        pool: [{ enemy: 'hiredMagician', w: 3 }, { enemy: 'angelDustAddict', w: 2 }], killsToClear: 330, boss: null },
      { id: 'saineria', name: 'Saineria Island', desc: 'A field trip to the ruins and the laboratory. The laboratory studies "life".', mult: 7860,
        pool: [{ enemy: 'reviveClone', w: 3 }, { enemy: 'ruinGuardian', w: 2 }], killsToClear: 340, boss: null },
      { id: 'researchersHideout', name: 'The Researchers\' Hideout', desc: 'Where the Researchers of Divine Wisdom plan their next move — and where one of them waits with his justice.', mult: 8000,
        pool: [{ enemy: 'researcherCultist', w: 3 }, { enemy: 'eleanorUndead', w: 2 }], killsToClear: 350, boss: 'jatice' },
      { id: 'celicaMansion', name: 'Celica\'s Mansion', desc: 'The immortal\'s house on the edge of Fejite. The wine is older than the Empire. So is she.', mult: 7920,
        secret: [{ type: 'analysis', enemy: 'jinGanis', value: 100 }], secretHint: 'Somebody who chants in one word knows where "The World" lives. (Fully analyse Jin Ganis.)',
        pool: [{ enemy: 'celica', w: 2 }, { enemy: 'mansionFamiliar', w: 3 }], killsToClear: 150, boss: null }
    ]
  };
  MD.data.realmOrder.push('akashic');
  MD.data.epSources.boss.jatice = 50;

  Object.assign(MD.data.raids, {
    magicCompetition: { id: 'magicCompetition', realm: 'akashic', name: 'The Magic Competition', icon: '🏅',
      desc: 'Class 2 is winning the Magic Competition. Then the queen\'s guard tries to arrest Rumia, and the queen wears a necklace that kills if she takes it off.',
      unlock: [{ type: 'boss', enemy: 'jatice' }], key: 'competitionPass', mult: 8350,
      phases: [
        { name: 'The Royal Guard', enemy: 'royalGuard', waves: 4, briefing: 'Ordered to arrest Rumia. Not casters — your fists work as well as your spells.' },
        { name: 'Eleanor Chalet', enemy: 'eleanor', waves: 1, briefing: 'A caster: seal the field and her curse fizzles. She comes back once unless fully analysed.' }
      ],
      exclusive: { abilities: ['foolsWorld'], equipment: ['foolCard'] },
      repeat: { items: { academyNotes: [4, 6], gemCatalyst: [1, 2] }, fragments: 260 } },
    reviveLife: { id: 'reviveLife', realm: 'akashic', name: 'Project Revive Life', icon: '🧬',
      desc: 'On Saineria Island the field trip finds the laboratory — and the reason Re=L exists. Its prototype is still running.',
      unlock: [{ type: 'raid', raid: 'magicCompetition' }], key: 'saineriaPermit', mult: 8750,
      phases: [
        { name: 'The Failed Clones', enemy: 'reviveSoldier', waves: 3, briefing: 'They sometimes refuse to fall; fire works.' },
        { name: 'The Revive Life Prototype', enemy: 'reviveMaster', waves: 1, briefing: 'A caster that rebuilds itself once. Seal the field or interrupt the overloaded spell.' }
      ],
      exclusive: { abilities: ['penetrator'], equipment: ['releGreatsword'] },
      repeat: { items: { skyCastleStone: [3, 5], gemCatalyst: [1, 3] }, fragments: 270 } }
  });

  MD.data.dungeons.academyArchives = { id: 'academyArchives', realm: 'akashic', name: 'The Academy Archives', icon: '📚',
    desc: 'Under the Alzano academy the archives go down further than the building goes up. The deeper shelves hold forbidden magic — and things that guard it.',
    unlock: [{ type: 'boss', enemy: 'jatice' }], baseMult: 7800, growth: 1.05, relic: 'melgaliusBook',
    secret: { floor: 40, ability: 'extinctionRay', hint: 'A five-layer glyph is carved on a lectern. A red crystal lies beside it.' },
    deep: { floor: 100, equip: 'worldCard', hint: 'At the bottom, an arcana card with a single word on it. It is not yours — yet.' } };

  Object.assign(MD.data.equipment, {
    lecturerCoat: { id: 'lecturerCoat', name: 'Lecturer\'s Coat', slot: 'armor', rarity: 'legend', realm: 'akashic', source: 'craft',
      desc: 'Glenn wears it badly, collar crooked, sleeves rolled. It is still the uniform of someone who teaches magic.', mods: { hpPct: 0.38, defPct: 0.22, abilityDmgPct: 0.1 } },
    competitionMedal: { id: 'competitionMedal', name: 'Magic Competition Medal', slot: 'accessory', rarity: 'legend', realm: 'akashic', source: 'craft',
      desc: 'Class 2 won with the "worst" students in the academy. Glenn bet his salary on them.', mods: { crit: 0.05, xpPct: 0.12, basicPct: 0.15 } },
    foolCard: { id: 'foolCard', name: 'Arcana Card: The Fool', slot: 'artifact', rarity: 'god', realm: 'akashic', source: 'raid', raidOnly: 'magicCompetition',
      desc: 'Raid-exclusive. Operative Number 0. The card that switches magic off. In your hand it switches you on.', mods: { basicPct: 0.4, atkPct: 0.25, dmgPct: 0.08 } },
    releGreatsword: { id: 'releGreatsword', name: 'Re=L\'s Greatsword', slot: 'weapon', rarity: 'god', realm: 'akashic', source: 'raid', raidOnly: 'reviveLife',
      desc: 'Raid-exclusive. "The Chariot" alchemises a greatsword out of the ground in a heartbeat and throws it. This one she let you keep.', mods: { atkPct: 0.6, critMult: 0.3, bossDmgPct: 0.12 } },
    melgaliusBook: { id: 'melgaliusBook', name: 'Magician of Melgalius', slot: 'artifact', rarity: 'legend', realm: 'akashic', source: 'dungeon', dungeonOnly: 'academyArchives',
      desc: 'Dungeon relic (The Academy Archives). The fairy tale about Megalius\' Sky Castle that made Sistine want to study magic. The margins are full of her notes.', mods: { abilityDmgPct: 0.12, researchPct: 0.1, analysisPct: 0.1 } },
    worldCard: { id: 'worldCard', name: 'Arcana Card: The World', slot: 'accessory', rarity: 'god', realm: 'akashic', source: 'dungeon', dungeonOnly: 'academyArchives',
      desc: 'Dungeon secret (The Academy Archives, floor 100). Celica\'s codename. Immortal, all-knowing — and still, somehow, the one who taught a fool to teach.', mods: { abilityDmgPct: 0.2, cooldownPct: 0.06, hpPct: 0.2 } }
  });
  Object.assign(MD.data.recipes, {
    competitionPass: { out: { item: 'competitionPass' }, cost: { academyNotes: 24, gemCatalyst: 4, essence: 1.5e18 }, discover: [{ type: 'boss', enemy: 'jatice' }] },
    saineriaPermit: { out: { item: 'saineriaPermit' }, cost: { skyCastleStone: 16, academyNotes: 12, essence: 3e18 }, discover: [{ type: 'raid', raid: 'magicCompetition' }] },
    lecturerCoat: { out: { equip: 'lecturerCoat' }, cost: { academyNotes: 16, skyCastleStone: 4, essence: 8e17 }, discover: [{ type: 'realm', realm: 'akashic' }] },
    competitionMedal: { out: { equip: 'competitionMedal' }, cost: { gemCatalyst: 8, academyNotes: 8, essence: 1e18 }, discover: [{ type: 'analysis', enemy: 'hiredMagician', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    chantAbbreviation: { id: 'chantAbbreviation', name: 'Chant Abbreviation', group: 'material', realm: 'akashic', desc: 'Three phrases, then one, then a single word. Study the notes and your spells come faster.',
      cost: { item: 'academyNotes', base: 4, growth: 1.4 }, perLevel: { cooldownPct: 0.004, abilityDmgPct: 0.02 }, maxLevel: 15 },
    catalystRefining: { id: 'catalystRefining', name: 'Catalyst Refining', group: 'material', realm: 'akashic', desc: 'Grind gemstone catalysts finer; every spell draws a little more from them.',
      cost: { item: 'gemCatalyst', base: 3, growth: 1.4 }, perLevel: { tieredDmgPct: 0.03, critMult: 0.02 }, maxLevel: 15 }
  });
  Object.assign(MD.data.research, {
    alzanoCurriculum: { id: 'alzanoCurriculum', name: 'The Alzano Curriculum', group: 'realm', realm: 'akashic', sage: 28, cost: 1.5e11, time: 3600, req: ['cardinalHeroes'], needs: [{ type: 'realm', realm: 'akashic' }], mods: { abilityDmgPct: 0.06, basicPct: 0.1 },
      desc: 'Akashic Records of Bastard Magic Instructor. Glenn\'s lectures: magic is a theory, not a gift — and a punch is a punch: +6% ability damage and +10% basic attacks everywhere.' },
    magicTheory: { id: 'magicTheory', name: 'Glenn\'s Magic Theory', group: 'repeat', realm: 'akashic', sage: 28, cost: 1.6e11, time: 2400, req: ['alzanoCurriculum'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { abilityDmgPct: 0.02, basicPct: 0.02 },
      desc: 'Repeatable (Akashic Records). Every lecture makes the theory clearer: +2% ability damage and +2% basic attacks per level.' }
  });
  MD.data.techNodes.catalystFurnace = { name: 'Gemstone Catalyst Furnace', icon: '💎', tier: 3, realms: ['akashic', 'fma', 'mushoku'], req: ['magisteelAlloy'], min: 280,
    cost: { research: 1.5e11, essence: 1.5e18, gemCatalyst: 30, magisteelAlloy: 28 }, out: { mods: { tieredDmgPct: 0.1, abilityDmgPct: 0.05 } },
    desc: 'Magic stones from Mushoku Tensei, transmutation circles from Amestris, Alzano\'s gemstone catalysts: the dwarves grow catalysts in a furnace. Permanent.' };
  MD.data.caravanRoutes.akashic = { name: 'Fejite', icon: '📚', min: 260, risk: 0.3, danger: 'a substitute teacher who "borrows" your cargo money' };
  for (const it of ['gemCatalyst', 'academyNotes', 'skyCastleStone']) MD.data.tradeGoods[it] = { realm: 'akashic', base: 1.5e17 };
  Object.assign(MD.data.ingredients, { academyNotes: 'arcane', gemCatalyst: 'lucky' });
})(window.MD);

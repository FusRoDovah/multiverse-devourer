/* data/jujutsu.js — the realm Jujutsu Kaisen (pure data). Lore: Gege Akutami's manga.
   Negative emotions become cursed energy; cursed energy becomes curses; jujutsu sorcerers exorcise them. Yuji Itadori ate one
   of the twenty fingers of Ryomen Sukuna, the King of Curses. Domain Expansions trap the enemy in a sure-hit barrier; Simple
   Domain (New Shadow Style) shields against them; Black Flash strikes within a millionth of a second of cursed energy.
   Realm rule "Cursed Energy": Black Flash (5% of your hits ×2.5). Enemy trait `domain`, Sukuna's fingers: scripts/jujutsu.js. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  MD.data.jujutsuConfig = { blackFlash: { chance: 0.05, mult: 2.5 }, domainDmg: 0.3, maxFingers: 20,
    finger: { dmgPct: 0.02, hpPct: 0.01, kingAtkPct: 0.1 } };

  Object.assign(MD.data.items, {
    cursedResidue: { id: 'cursedResidue', name: 'Cursed Energy Residue', icon: '🟣', desc: 'What a curse leaves behind when it is exorcised. Sorcerers file reports about it.' },
    cursedToolShard: { id: 'cursedToolShard', name: 'Cursed Tool Fragment', icon: '🔪', desc: 'A piece of a weapon that holds cursed energy on its own. Toji would have liked it.' },
    curseCore: { id: 'curseCore', name: 'Curse Core', icon: '🧿', desc: 'The knot of hate at the centre of a grade-one curse.' },
    sukunaFinger: { id: 'sukunaFinger', name: 'Sukuna\'s Finger', icon: '☝', desc: 'One of twenty. A special-grade cursed object. Predator eats it the moment you pick it up — it does not ask.' },
    curseLure: { id: 'curseLure', name: 'Disaster Curse Lure', icon: '🌋', desc: 'Raid key: a cursed object the disaster curses cannot resist. Consumed on entry.' },
    shibuyaVeil: { id: 'shibuyaVeil', name: 'The Shibuya Veil', icon: '🌃', desc: 'Raid key: Halloween, Shibuya, a veil over the station. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    curseManipulation: base({ id: 'curseManipulation', name: 'Cursed Spirit Manipulation', rarity: 'unique', category: 'passive', element: null,
      description: 'Geto swallowed curses to command them. Predator was doing that already; now the curses work for you.',
      source: { type: 'absorb', enemy: 'grade2Curse' }, active: null, passive: { shadowPowerPct: 0.1, atkPct: 0.06, resist: { arcane: 0.1 } }, slottable: false,
      upgrade: { base: 1.5e12, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    rotTechnique: base({ id: 'rotTechnique', name: 'Rot Technique: Decay', rarity: 'extra', category: 'magical', element: 'poison',
      description: 'The Death Paintings\' blood rots whatever it touches. Copied from Eso. Wash your hands afterwards.',
      source: { type: 'copy', enemy: 'eso' }, active: { kind: 'damage', cost: 22, cooldown: 8, mult: 2.4, element: 'poison', statuses: [{ id: 'poison', dur: 8, power: 1.0 }, { id: 'armorBreak', dur: 5 }], tags: ['dot'] },
      passive: null, slottable: true, upgrade: { base: 1.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Long fights', 'Armour'], restrictions: [] }),
    boogieWoogie: base({ id: 'boogieWoogie', name: 'Boogie Woogie', rarity: 'unique', category: 'defensive', element: null,
      description: 'Todo claps; you swap places with whatever he likes. Copied. "What kind of woman is your type?"',
      source: { type: 'copy', enemy: 'aoiTodo' }, active: { kind: 'defend', cost: 16, cooldown: 9, mult: 0, element: null, statuses: [{ id: 'stun', dur: 0.8 }], selfStatuses: [{ id: 'evade', dur: 3 }, { id: 'ambush', dur: 8 }], tags: ['dodge', 'interrupt'] },
      passive: null, slottable: true, upgrade: { base: 2e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    simpleDomainArt: base({ id: 'simpleDomainArt', name: 'Simple Domain', rarity: 'extra', category: 'passive', element: null,
      description: 'New Shadow Style: a small circle where a domain\'s sure-hit does not reach. Miwa taught it by being very earnest about it.',
      source: { type: 'copy', enemy: 'miwa' }, active: null, passive: { simpleDomain: 0.5, playerEvasion: 0.02 }, slottable: false,
      upgrade: { base: 1.5e12, growth: 1.6, maxLevel: 10 }, counters: ['Domain Expansion'], restrictions: [] }),
    selfEmbodiment: base({ id: 'selfEmbodiment', name: 'Domain: Self-Embodiment of Perfection', rarity: 'unique', category: 'magical', element: 'arcane',
      description: 'Mahito\'s domain, copied: inside, you touch the shape of the enemy\'s soul — and change it. Opens your own domain.',
      source: { type: 'copy', enemy: 'mahito' }, active: { kind: 'damage', cost: 40, cooldown: 30, mult: 4, hits: 2, element: 'arcane', statuses: [{ id: 'weaken', dur: 8 }], selfStatuses: [{ id: 'domain', dur: 8 }], tags: ['domain', 'burst'] },
      passive: null, slottable: true, upgrade: { base: 3e12, growth: 1.6, maxLevel: 10 }, counters: ['Domain Expansion'], restrictions: ['Opens a domain (8 s)'] }),
    blackFlash: base({ id: 'blackFlash', name: 'Black Flash', rarity: 'unique', category: 'physical', element: 'arcane',
      description: 'Raid-exclusive. Itadori\'s timing, learned the hard way: a punch with cursed energy inside a millionth of a second. Space bends black.',
      source: { type: 'raid', raid: 'disasterCurses' }, active: { kind: 'damage', cost: 24, cooldown: 8, mult: 6.5, element: 'arcane', statuses: [{ id: 'stun', dur: 0.8 }], tags: ['interrupt', 'burst'] },
      passive: { critMult: 0.25 }, slottable: true, upgrade: { base: 4e12, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: ['Raid-exclusive'] }),
    malevolentShrine: base({ id: 'malevolentShrine', name: 'Domain: Malevolent Shrine', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. Sukuna\'s domain without a barrier: Dismantle and Cleave, endlessly, over everything inside. Opens your own domain.',
      source: { type: 'raid', raid: 'sukuna' }, active: { kind: 'damage', cost: 60, cooldown: 35, mult: 2.4, hits: 12, pierce: 0.5, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 8 }], selfStatuses: [{ id: 'domain', dur: 10 }], tags: ['domain', 'burst'] },
      passive: { dmgPct: 0.05 }, slottable: true, upgrade: { base: 8e12, growth: 1.7, maxLevel: 10 }, counters: ['Domain Expansion', 'Everything'], restrictions: ['Raid-exclusive', 'Opens a domain (10 s)'] }),
    chimeraGarden: base({ id: 'chimeraGarden', name: 'Domain: Chimera Shadow Garden', rarity: 'unique', category: 'magical', element: 'arcane', dungeonOnly: 'cullingGame',
      description: 'Dungeon secret (The Culling Game, floor 40). Megumi\'s domain floods the ground with shadow: shikigami everywhere, and your Shadow Army too. Opens your own domain.',
      source: { type: 'dungeon', dungeon: 'cullingGame' }, active: { kind: 'damage', cost: 36, cooldown: 28, mult: 1.6, hits: 6, element: 'arcane', statuses: [{ id: 'slow', dur: 6 }], selfStatuses: [{ id: 'domain', dur: 8 }, { id: 'evade', dur: 3 }], tags: ['domain'] },
      passive: { shadowPowerPct: 0.15 }, slottable: true, upgrade: { base: 6e12, growth: 1.7, maxLevel: 10 }, counters: ['Domain Expansion'], restrictions: ['Dungeon secret', 'Opens a domain (8 s)'] })
  });

  const finger = { item: 'sukunaFinger', chance: 0.004 };
  Object.assign(MD.data.enemies, {
    flyHead: { id: 'flyHead', name: 'Fly Head', kind: 'spirit', icon: '🪰', desc: 'A grade-4 curse: a fly with a head. Everyone sees them once they can see curses. Nobody likes it.',
      hp: 17.4, atk: 1.74, def: 8, interval: 0.9, element: 'arcane', xp: 44000, essence: 76000, affinity: { holy: 1.3 }, traits: { evasion: 0.15 }, analysisRate: 10,
      absorb: { mana: 200, conditions: [], grants: [], items: { cursedResidue: [1, 1] } }, drops: [finger], hidden: 'Evasive.' },
    grade2Curse: { id: 'grade2Curse', name: 'Grade-2 Curse', kind: 'spirit', icon: '👁', desc: 'A curse born of schoolyard fear. Grade 2: enough to kill most people, not enough to scare a sorcerer.',
      hp: 13.9, atk: 1.39, def: 10, interval: 1.2, element: 'arcane', xp: 44200, essence: 76400, affinity: { holy: 1.3 }, traits: { charge: { name: 'Cursed Lash', every: 3, windup: 1.8, mult: 3.4 } }, analysisRate: 9,
      absorb: { mana: 200, conditions: [{ type: 'analysis', value: 50 }], grants: [{ ability: 'curseManipulation', req: 12 }], items: { cursedResidue: [1, 2] } }, drops: [finger], hidden: 'Interrupt the lash.' },
    detentionCurse: { id: 'detentionCurse', name: 'Womb Curse', kind: 'spirit', icon: '🥚', desc: 'In the Eishu Juvenile Detention Center, a cursed womb hatched. What came out was special grade.',
      hp: 14.3, atk: 1.43, def: 11, interval: 1.3, element: 'arcane', xp: 44400, essence: 76800, affinity: { holy: 1.3 }, traits: { regen: 0.002, enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 200, conditions: [], grants: [], items: { curseCore: [0, 1] } }, drops: [finger], hidden: 'Regenerates; enrages below 40%.' },
    cursedCorpse: { id: 'cursedCorpse', name: 'Cursed Corpse', kind: 'construct', icon: '🧸', desc: 'Principal Yaga\'s cursed corpses: stuffed toys with a heartbeat of cursed energy.',
      hp: 15, atk: 1.5, def: 12, interval: 1.1, element: 'physical', xp: 44400, essence: 76800, affinity: {}, traits: { counter: { chance: 0.12, mult: 1.5 } }, analysisRate: 9,
      absorb: { mana: 200, conditions: [], grants: [], items: { cursedToolShard: [1, 1] } }, hidden: 'Counters basic attacks.' },
    eso: { id: 'eso', name: 'Eso', kind: 'sapient', icon: '🩸', desc: 'Death Painting number two: half curse, half human, all brother. His blood rots.',
      hp: 17.3, atk: 1.73, def: 10, interval: 1.1, element: 'poison', xp: 44600, essence: 77200, affinity: { holy: 1.2 }, traits: { onHit: { status: 'poison', chance: 0.3, dur: 5, power: 0.3 } }, analysisRate: 8,
      absorb: NEVER('A brother, of sorts.'), copy: { ability: 'rotTechnique', analysis: 100 }, drops: [{ item: 'curseCore', chance: 0.3 }], hidden: 'Rotting blood: poison.' },
    kechizu: { id: 'kechizu', name: 'Kechizu', kind: 'sapient', icon: '🤢', desc: 'Death Painting number three. Spits rotting blood and complains about it.',
      hp: 17.6, atk: 1.76, def: 10, interval: 1.2, element: 'poison', xp: 44600, essence: 77200, affinity: { holy: 1.2 }, traits: { aura: { element: 'poison', dps: 0.04 } }, analysisRate: 9,
      absorb: NEVER('A brother, of sorts.'), drops: [{ item: 'curseCore', chance: 0.25 }], hidden: 'Poison aura.' },
    transfigured: { id: 'transfigured', name: 'Transfigured Human', kind: 'beast', icon: '🧟', desc: 'Mahito reshaped their souls and their bodies followed. There is no way back for them.',
      hp: 15, atk: 1.5, def: 9, interval: 1.0, element: 'physical', xp: 44800, essence: 77600, affinity: { holy: 1.2 }, traits: { enrage: { below: 0.5, atkMult: 1.3, speedMult: 1.2 } }, analysisRate: 9,
      absorb: { mana: 200, conditions: [], grants: [], items: { cursedResidue: [1, 2] } }, drops: [finger], hidden: 'Enrages below half.' },
    mahito: { id: 'mahito', name: 'Mahito', kind: 'spirit', icon: '🪡', boss: true, desc: 'Boss. A curse born from humans\' hatred of humans. He touches souls and reshapes them, and he is having fun.',
      hp: 10.3, atk: 1.03, def: 13, interval: 0.9, element: 'arcane', xp: 2000000, essence: 15000000, affinity: { holy: 1.2 }, traits: { possession: { times: 1, hpPct: 0.4 }, domain: { name: 'Self-Embodiment of Perfection', every: 14, dur: 5, mult: 2.4 }, charge: { name: 'Idle Transfiguration', every: 4, windup: 2.2, mult: 7 } }, analysisRate: 4,
      absorb: NEVER('A curse that touches souls touches back.'), copy: { ability: 'selfEmbodiment', analysis: 100 }, drops: [{ item: 'sukunaFinger', chance: 0.5 }, { item: 'curseCore', chance: 1, n: 3 }], hidden: 'Domain every 14 s (sure-hit ×2.4): answer with your own domain or Simple Domain. A second body unless fully analysed.' },
    // The Goodwill Event (secret zone)
    aoiTodo: { id: 'aoiTodo', name: 'Aoi Todo', kind: 'sapient', icon: '👏', desc: 'Kyoto\'s grade one. He will ask what kind of woman is your type. Answer carefully.',
      hp: 11, atk: 1.1, def: 12, interval: 1.0, element: 'physical', xp: 45200, essence: 78400, affinity: {}, traits: { counter: { chance: 0.15, mult: 1.6 }, charge: { name: 'Clap', every: 4, windup: 1.6, mult: 3.6 } }, analysisRate: 7,
      absorb: NEVER('Your best friend now, apparently.'), copy: { ability: 'boogieWoogie', analysis: 100 }, drops: [{ item: 'cursedToolShard', chance: 0.3 }], hidden: 'Counters; interrupt the clap.' },
    miwa: { id: 'miwa', name: 'Kasumi Miwa', kind: 'sapient', icon: '⚔', desc: 'Kyoto\'s second-year. New Shadow Style, Simple Domain, and a very poor salary.',
      hp: 12.5, atk: 1.25, def: 10, interval: 1.1, element: 'physical', xp: 45000, essence: 78000, affinity: {}, traits: { charge: { name: 'Battōjutsu', every: 3, windup: 1.6, mult: 3.4 } }, analysisRate: 8,
      absorb: NEVER('A student.'), copy: { ability: 'simpleDomainArt', analysis: 100 }, drops: [{ item: 'cursedToolShard', chance: 0.25 }], hidden: 'Interrupt the draw.' },
    // Raids
    disasterSpirit: { id: 'disasterSpirit', name: 'Cursed Spirit', kind: 'spirit', icon: '👹', raid: true, desc: 'Curses that follow the disaster curses around.', hp: 14.4, atk: 1.44, def: 11, interval: 1.0, element: 'arcane', xp: 52000, essence: 90000, affinity: { holy: 1.3 }, traits: { regen: 0.002 }, analysisRate: 8, absorb: null, hidden: 'Regenerates.' },
    jogo: { id: 'jogo', name: 'Jogo', kind: 'spirit', icon: '🌋', raid: true, boss: true, desc: 'A disaster curse born of the fear of volcanoes. Short-tempered, very hot, convinced curses are the true humans.',
      hp: 15.1, atk: 1.51, def: 15, interval: 1.0, element: 'fire', xp: 2800000, essence: 20000000, affinity: { water: 1.2 }, traits: { aura: { element: 'fire', dps: 0.06 }, domain: { name: 'Coffin of the Iron Mountain', every: 15, dur: 5, mult: 2.4 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'Maximum: Meteor', every: 4, windup: 2.6, mult: 8 } }, analysisRate: 2, absorb: null,
      hidden: 'Fire aura; domain every 15 s (sure-hit ×2.4). Interrupt the meteor.' },
    mahoraga: { id: 'mahoraga', name: 'Mahoraga', kind: 'spirit', icon: '☸', raid: true, desc: 'The Eight-Handled Sword Divergent Sila Divine General. Every time the wheel turns, it adapts.', hp: 10.3, atk: 1.03, def: 14, interval: 1.0, element: 'holy', xp: 52000, essence: 90000, affinity: {}, traits: { regen: 0.003, enrage: { below: 0.5, atkMult: 1.4, speedMult: 1.3 } }, analysisRate: 6, absorb: null, hidden: 'It adapts: regenerates and frenzies.' },
    sukunaBoss: { id: 'sukunaBoss', name: 'Ryomen Sukuna', kind: 'spirit', icon: '👑', raid: true, boss: true, desc: 'The King of Curses, in a body that is not his. Twenty fingers\' worth of contempt.',
      hp: 12.4, atk: 1.24, def: 16, interval: 0.9, element: 'arcane', xp: 4000000, essence: 30000000, affinity: {}, traits: { barrier: { minMult: 3 }, domain: { name: 'Malevolent Shrine', every: 12, dur: 6, mult: 2.8 }, counter: { chance: 0.2, mult: 2 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Dismantle and Cleave', every: 4, windup: 2.4, mult: 9, erase: true } }, analysisRate: 1, absorb: null,
      hidden: 'Barrier (×3 hit); Malevolent Shrine every 12 s (sure-hit ×2.8); counters. Interrupt Dismantle and Cleave or lose your buffs.' }
  });

  MD.data.realms.jujutsu = {
    id: 'jujutsu', name: 'Jujutsu Kaisen', order: 18, implemented: true, towerFrom: 200,
    tagline: 'Throughout heaven and earth, I alone am the honoured one.',
    desc: 'Human fear becomes curses; sorcerers exorcise them. A boy ate a finger of the King of Curses, and nineteen are still out there.',
    unlock: [{ type: 'raid', raid: 'wingedLion' }],
    modifiers: [{ id: 'cursedEnergy', name: 'Cursed Energy', desc: 'Black Flash: 5% of your hits land within a millionth of a second of cursed energy (×2.5). Strong curses expand Domains: their attacks become sure-hit and stronger for a few seconds — answer with your own domain or Simple Domain. Curses can carry Sukuna\'s fingers: Predator eats every one you find (max 20, kept for good).' }],
    zones: [
      { id: 'sugisawa', name: 'Sugisawa Third High', desc: 'A school at night where a special-grade cursed object sat in a box. The curses came for it.', mult: 3750,
        pool: [{ enemy: 'flyHead', w: 3 }, { enemy: 'grade2Curse', w: 2 }], killsToClear: 240, boss: null },
      { id: 'eishu', name: 'Eishu Detention Center', desc: 'A cursed womb in a juvenile detention center. Three first-years were sent in. That was a mistake.', mult: 3820,
        pool: [{ enemy: 'detentionCurse', w: 3 }, { enemy: 'grade2Curse', w: 2 }], killsToClear: 250, boss: null },
      { id: 'yasohachi', name: 'Yasohachi Bridge', desc: 'A bridge where curses cross over. Two of the Death Paintings are waiting for their little brother.', mult: 3900,
        pool: [{ enemy: 'eso', w: 2 }, { enemy: 'kechizu', w: 2 }, { enemy: 'cursedCorpse', w: 1 }], killsToClear: 260, boss: null },
      { id: 'shibuya', name: 'Shibuya Station', desc: 'October 31st. A veil over Shibuya. Transfigured people in the tunnels, and Mahito smiling at the bottom.', mult: 4050,
        pool: [{ enemy: 'transfigured', w: 3 }, { enemy: 'detentionCurse', w: 1 }], killsToClear: 270, boss: 'mahito' },
      { id: 'goodwill', name: 'The Goodwill Event', desc: 'Tokyo against Kyoto, students against students. Todo is here. He has a question.', mult: 3980,
        secret: [{ type: 'analysis', enemy: 'eso', value: 100 }], secretHint: 'The Death Paintings talk about Kyoto. (Fully analyse Eso.)',
        pool: [{ enemy: 'aoiTodo', w: 2 }, { enemy: 'miwa', w: 3 }], killsToClear: 140, boss: null }
    ]
  };
  MD.data.realmOrder.push('jujutsu');
  MD.data.epSources.boss.mahito = 40;

  Object.assign(MD.data.raids, {
    disasterCurses: { id: 'disasterCurses', realm: 'jujutsu', name: 'The Disaster Curses', icon: '🌋',
      desc: 'Jogo, Hanami and Dagon want curses to inherit the earth. Jogo is first, and he is already very angry.',
      unlock: [{ type: 'boss', enemy: 'mahito' }], key: 'curseLure', mult: 4200,
      phases: [
        { name: 'Their Followers', enemy: 'disasterSpirit', waves: 4, briefing: 'Regenerating cursed spirits.' },
        { name: 'Jogo', enemy: 'jogo', waves: 1, briefing: 'Fire aura. Domain every 15 s: sure-hit ×2.4 unless your own domain is up or Simple Domain holds. Interrupt the meteor.' }
      ],
      exclusive: { abilities: ['blackFlash'], equipment: ['strawDollHammer'] },
      repeat: { items: { curseCore: [3, 5], cursedResidue: [4, 6], sukunaFinger: [0, 1] }, fragments: 150 } },
    sukuna: { id: 'sukuna', realm: 'jujutsu', name: 'Ryomen Sukuna', icon: '👑',
      desc: 'The King of Curses takes the vessel for a while. First he summons the shikigami nobody survives. Then he opens his shrine.',
      unlock: [{ type: 'raid', raid: 'disasterCurses' }], key: 'shibuyaVeil', mult: 4400,
      phases: [
        { name: 'Mahoraga', enemy: 'mahoraga', waves: 2, briefing: 'It adapts: regenerates, frenzies below half.' },
        { name: 'Ryomen Sukuna', enemy: 'sukunaBoss', waves: 1, briefing: 'Barrier (×3 hit); Malevolent Shrine every 12 s (sure-hit ×2.8); counters. Interrupt Dismantle and Cleave.' }
      ],
      exclusive: { abilities: ['malevolentShrine'], equipment: ['invertedSpear'] },
      repeat: { items: { cursedToolShard: [4, 6], sukunaFinger: [1, 1] }, fragments: 160 } }
  });

  MD.data.dungeons.cullingGame = { id: 'cullingGame', realm: 'jujutsu', name: 'The Culling Game', icon: '🎲',
    desc: 'Colonies across Japan where sorcerers must kill to score points. Every floor is another colony; every rule is someone\'s trap.',
    unlock: [{ type: 'boss', enemy: 'mahito' }], baseMult: 3800, growth: 1.05, relic: 'gojoBlindfold',
    secret: { floor: 40, ability: 'chimeraGarden', hint: 'Shadows pool on this floor like water. A shikigami watches from them.' },
    deep: { floor: 100, equip: 'prisonRealm', hint: 'At the very bottom: a small cube that once held the strongest sorcerer alive.' } };

  Object.assign(MD.data.equipment, {
    jujutsuUniform: { id: 'jujutsuUniform', name: 'Jujutsu High Uniform', slot: 'armor', rarity: 'legend', realm: 'jujutsu', source: 'craft',
      desc: 'Tailored by the school: you can ask for alterations. Itadori asked for a hood.', mods: { hpPct: 0.32, defPct: 0.18, simpleDomain: 0.2 } },
    cursedToolBlade: { id: 'cursedToolBlade', name: 'Grade-1 Cursed Tool', slot: 'weapon', rarity: 'legend', realm: 'jujutsu', source: 'craft',
      desc: 'A blade with cursed energy of its own. Anyone can use it; few should.', mods: { atkPct: 0.35, crit: 0.05, bossDmgPct: 0.08 } },
    strawDollHammer: { id: 'strawDollHammer', name: 'Straw Doll Hammer and Nails', slot: 'accessory', rarity: 'god', realm: 'jujutsu', source: 'raid', raidOnly: 'disasterCurses',
      desc: 'Raid-exclusive. Nobara\'s Resonance: hit a nail, and whatever the nail is connected to feels it.', mods: { abilityDmgPct: 0.3, crit: 0.06, weaknessBonus: 0.2 } },
    invertedSpear: { id: 'invertedSpear', name: 'Inverted Spear of Heaven', slot: 'weapon', rarity: 'god', realm: 'jujutsu', source: 'raid', raidOnly: 'sukuna',
      desc: 'Raid-exclusive. Toji\'s cursed tool: it cancels the technique of whatever it touches — even the strongest sorcerer\'s Limitless.', mods: { atkPct: 0.6, simpleDomain: 0.4, bossDmgPct: 0.15 } },
    gojoBlindfold: { id: 'gojoBlindfold', name: 'Gojo\'s Blindfold', slot: 'accessory', rarity: 'legend', realm: 'jujutsu', source: 'dungeon', dungeonOnly: 'cullingGame',
      desc: 'Dungeon relic (The Culling Game). The Six Eyes see too much; the blindfold helps. You see exactly enough. Its owner liked to say: THROUGHOUT HEAVEN AND EARTH, I alone am the honoured one.', mods: { analysisPct: 0.4, accuracy: 0.15, manaCostPct: 0.1 } },
    prisonRealm: { id: 'prisonRealm', name: 'The Prison Realm', slot: 'artifact', rarity: 'god', realm: 'jujutsu', source: 'dungeon', dungeonOnly: 'cullingGame',
      desc: 'Dungeon secret (The Culling Game, floor 100). A living barrier that seals anything for long enough. The strongest sorcerer sat in it; now it sits with you.', mods: { simpleDomain: 0.5, enemyAtkReduce: 0.08, hpPct: 0.25, bossDmgPct: 0.1 } }
  });
  Object.assign(MD.data.recipes, {
    curseLure: { out: { item: 'curseLure' }, cost: { curseCore: 14, cursedResidue: 24, essence: 8e12 }, discover: [{ type: 'boss', enemy: 'mahito' }] },
    shibuyaVeil: { out: { item: 'shibuyaVeil' }, cost: { curseCore: 20, cursedToolShard: 20, essence: 1.5e13 }, discover: [{ type: 'raid', raid: 'disasterCurses' }] },
    jujutsuUniform: { out: { equip: 'jujutsuUniform' }, cost: { cursedResidue: 24, cursedToolShard: 6, essence: 2e15 }, discover: [{ type: 'realm', realm: 'jujutsu' }] },
    cursedToolBlade: { out: { equip: 'cursedToolBlade' }, cost: { cursedToolShard: 16, curseCore: 6, essence: 3e15 }, discover: [{ type: 'analysis', enemy: 'cursedCorpse', value: 100 }] }
  });
  Object.assign(MD.data.upgrades, {
    cursedEnergyFlow: { id: 'cursedEnergyFlow', name: 'Cursed Energy Flow', group: 'material', realm: 'jujutsu', desc: 'Negative emotion, refined: it flows into every technique.',
      cost: { item: 'cursedResidue', base: 4, growth: 1.12 }, perLevel: { abilityDmgPct: 0.03, dmgPct: 0.01 }, maxLevel: 60 },
    cursedToolSmithing: { id: 'cursedToolSmithing', name: 'Cursed Tool Smithing', group: 'material', realm: 'jujutsu', desc: 'Cursed-tool fragments set into your scales.',
      cost: { item: 'cursedToolShard', base: 3, growth: 1.12 }, perLevel: { defPct: 0.02, hpPct: 0.02 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    jujutsuTheory: { id: 'jujutsuTheory', name: 'Jujutsu Theory: Barriers', group: 'realm', realm: 'jujutsu', sage: 23, cost: 3e9, time: 3600, req: ['dungeonEcology'], needs: [{ type: 'realm', realm: 'jujutsu' }], mods: { simpleDomain: 0.25, abilityDmgPct: 0.05 },
      desc: 'Jujutsu Kaisen. Great Sage studies how barriers work — and how to stand inside someone else\'s. +0.25 Simple Domain and +5% ability damage everywhere.' },
    reverseCursed: { id: 'reverseCursed', name: 'Reverse Cursed Technique', group: 'repeat', realm: 'jujutsu', sage: 23, cost: 3.2e9, time: 2400, req: ['jujutsuTheory'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { regenPct: 0.0005, dmgPct: 0.02 },
      desc: 'Repeatable (Jujutsu Kaisen). Negative times negative: cursed energy that heals. +0.05% HP regeneration and +2% damage per level.' }
  });
  MD.data.techNodes.cursedToolForge = { name: 'Cursed Tool Forge', icon: '🔪', tier: 3, realms: ['jujutsu', 'jura', 'sololeveling'], req: ['magisteelAlloy'], min: 220,
    cost: { research: 3e9, essence: 4e15, cursedToolShard: 24, magisteelAlloy: 18 }, out: { mods: { atkPct: 0.06, simpleDomain: 0.1 } },
    desc: 'Kaijin learns to bind cursed energy into magisteel. Stronger weapons and a little Simple Domain, permanently.' };
  MD.data.caravanRoutes.jujutsu = { name: 'Tokyo Jujutsu High', icon: '🌀', min: 210, risk: 0.3, danger: 'a special-grade curse' };
  for (const it of ['cursedResidue', 'cursedToolShard', 'curseCore']) MD.data.tradeGoods[it] = { realm: 'jujutsu', base: 2e15 };
  Object.assign(MD.data.ingredients, { cursedResidue: 'cursed', curseCore: 'arcane', cursedToolShard: 'crunchy' });
})(window.MD);

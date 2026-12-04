/* data/raids.js — raids: multi-phase set-piece fights (pure data).
   raid: { id, realm, name, desc, unlock:[req], key: itemId, mult, phases:[{ name, enemy, waves, briefing }],
           exclusive: { abilities:[], equipment:[] }  — obtainable ONLY here (first clear)
           repeat: { items:{id:[min,max]}, fragments } }
   Raids are active-only: they never progress offline. HP and mana carry between phases (short breather: +20% HP).
   Failing keeps Great Sage's analysis of every phase reached; the key is consumed either way. */
(function (MD) {
  'use strict';
  MD.data.raids = {
    orcDisaster: {
      id: 'orcDisaster', realm: 'jura', name: 'The Orc Disaster', icon: '👹',
      desc: 'A starving horde marches on the forest. Its lord devours his own fallen to grow stronger — a Predator against a Predator.',
      unlock: [{ type: 'boss', enemy: 'flameSpirit' }], key: 'warBanner', mult: 36,
      phases: [
        { name: 'The Vanguard', enemy: 'orcSoldier', waves: 6, briefing: 'Six waves of soldiers. Every corpse left behind feeds the Orc Lord later.' },
        { name: 'The General', enemy: 'highOrc', waves: 1, briefing: 'Heavy armour and a telegraphed Shield Bash. Pierce, poison or interrupt.' },
        { name: 'The Orc Lord', enemy: 'orcLord', waves: 1, briefing: 'Every 8 seconds he eats a corpse: heals 5% and gains 8% ATK. Reinforcements add a corpse every 20s. With auto-absorb on, Predator devours corpses first (5 mana each).' }
      ],
      exclusive: { abilities: ['starved'], equipment: ['orcCleaver'] },
      repeat: { items: { orcTusk: [1, 2] }, fragments: 3 }
    },
    falmuth: {
      id: 'falmuth', realm: 'jura', name: 'The Battle of Falmuth', icon: '☀',
      desc: 'Falmuth marched on Tempest and killed your people. Answer the Otherworlders, then the twenty thousand. Their souls will be the Harvest Festival.',
      unlock: [{ type: 'boss', enemy: 'shogo' }], key: 'warDeclaration', mult: 86,
      phases: [
        { name: 'Heaven\'s Eye', enemy: 'kyoya', waves: 1, briefing: 'Kyoya dodges 25% of attacks and strikes first. Accuracy, stuns and interrupts.' },
        { name: 'The Charmer', enemy: 'kirara', waves: 1, briefing: 'Kirara\'s voice freezes you every few seconds. Mind protection ignores it.' },
        { name: 'The Twenty Thousand', enemy: 'falmuthSoldier', waves: 10, briefing: 'Ten waves of soldiers. Fast kills keep your health; every soul counts.' },
        { name: 'The Knight Commander', enemy: 'folgen', waves: 1, briefing: 'Folgen\'s Holy Lance charges in plain sight — interrupt it. Enrages below 30%.' }
      ],
      exclusive: { abilities: ['megiddo'], equipment: [] },
      repeat: { items: { falmuthInsignia: [2, 4], charybdisScale: [1, 2] }, fragments: 6 }
    },
    destroyer: {
      id: 'destroyer', realm: 'konosuba', name: 'Mobile Fortress Destroyer', icon: '🕷',
      desc: 'A walking fortress the size of a town is heading for Axel. Break its barrier, cripple it, and deal with its melting core.',
      unlock: [{ type: 'boss', enemy: 'headlessKnight' }], key: 'emergencyNotice', mult: 55,
      phases: [
        { name: 'Anti-Magic Barrier', enemy: 'destroyerBarrier', waves: 1, briefing: 'Only a single hit of 5× ATK or more breaks it (Explosion). You have 75 seconds.' },
        { name: 'The Legs', enemy: 'destroyerLeg', waves: 4, briefing: 'Four legs, each stomping on a telegraph. Arcane damage hits hard.' },
        { name: 'Deck Guardians', enemy: 'destroyerGolem', waves: 2, briefing: 'Very heavy armour. Bring piercing, water or Explosion.' },
        { name: 'The Core', enemy: 'destroyerCore', waves: 1, briefing: '45 seconds to destroy it — or Steal it outright. Its heat burns you every second.' }
      ],
      exclusive: { abilities: ['explosionOverload'], equipment: ['coronatite'] },
      repeat: { items: { destroyerPlate: [1, 2], manatite: [1, 2] }, fragments: 5 }
    },
    greatTomb: {
      id: 'greatTomb', realm: 'overlord', name: 'Assault on the Great Tomb', icon: '⚰',
      desc: 'Descend into the Great Tomb. Each Floor Guardian tests a different counter; its master tests all of them.',
      unlock: [{ type: 'boss', enemy: 'thanatos' }], key: 'tombInvitation', mult: 110,
      phases: [
        { name: 'The Bloodfallen Ancestor', enemy: 'bloodfallen', waves: 1, briefing: 'She heals for half the damage she deals and ignores tier ≤4 magic. Holy light (×2) and burst win.' },
        { name: 'The Frost Warlord', enemy: 'frostWarlord', waves: 1, briefing: 'Physical damage halved, armour 18 × threat. Fire, piercing and interrupts.' },
        { name: 'The Overlord of Death', enemy: 'tombOverlord', waves: 1, briefing: 'Fear aura, an instant-death Grasp Heart chant, immunity to tier ≤5 magic, and a 120-second super-tier timer.' }
      ],
      exclusive: { abilities: ['graspHeart'], equipment: ['guildStaff'] },
      repeat: { items: { soulShard: [2, 3], dragonBone: [1, 2] }, fragments: 8 }
    },
    whiteWhale: {
      id: 'whiteWhale', realm: 'rezero', name: 'Subjugation of the White Whale', icon: '🐋',
      desc: 'One of the Three Great Mabeasts drifts above the Liphas plains. Its fog erases everything — but every failed attempt teaches you something.',
      unlock: [{ type: 'boss', enemy: 'archbishopSloth' }], key: 'expeditionWrit', mult: 180,
      phases: [
        { name: 'Into the Mist', enemy: 'fogWhale', waves: 3, briefing: 'Three fog clones. Their Mist Breath erases your buffs, mana and cooldown progress — interrupt it.' },
        { name: 'The White Whale', enemy: 'whiteWhale', waves: 1, briefing: 'Erasing Fog every fourth attack, and it heals from the damage it deals. Each failed raid grants Insight against it.' },
        { name: 'Last Stand', enemy: 'whaleFrenzy', waves: 1, briefing: 'Wounded and frenzied. Sixty seconds before it vanishes into the fog.' }
      ],
      exclusive: { abilities: ['erasingFog'], equipment: ['whaleHorn'] },
      repeat: { items: { whaleBaleen: [1, 2], gospelPage: [1, 3] }, fragments: 12 }
    },
    dioMansion: {
      id: 'dioMansion', realm: 'jojo', name: 'DIO\'s Mansion', icon: '🧛',
      desc: 'The end of the road from Singapore. A guard falcon, a void that erases everything, and DIO — who can stop time.',
      unlock: [{ type: 'boss', enemy: 'darby' }], key: 'mansionKey', mult: 260,
      phases: [
        { name: 'The Gate Guard', enemy: 'petShop', waves: 1, briefing: 'Pet Shop strikes first and dodges 30% of attacks. Its ice spears telegraph — interrupt them.' },
        { name: 'The Void', enemy: 'vanillaIce', waves: 1, briefing: 'Cream\'s Void erases your buffs, mana and cooldowns. Interrupt it.' },
        { name: 'DIO', enemy: 'dio', waves: 1, briefing: 'ZA WARUDO: interrupt the wind-up, or be frozen for 2.5 seconds and stabbed. Holy light and fire burn the vampire.' }
      ],
      exclusive: { abilities: ['theWorld'], equipment: ['dioKnives'] },
      repeat: { items: { tarotCard: [2, 4], arrowFragment: [1, 2] }, fragments: 15 }
    },
    hansRaid: {
      id: 'hansRaid', realm: 'konosuba', name: 'Hans, the Deadly Poison Slime', icon: '🟣',
      desc: 'A Demon King general is poisoning the hot springs of Alcanretia. Underneath the disguise is a slime — and you know exactly how slimes work.',
      unlock: [{ type: 'raid', raid: 'destroyer' }], key: 'hotSpringNotice', mult: 58,
      phases: [
        { name: 'Poisoned Springs', enemy: 'poisonSlime', waves: 4, briefing: 'Four waves of sludge. Every touch poisons; fire boils it, poison does nothing.' },
        { name: 'The Guest', enemy: 'hans', waves: 1, briefing: 'Hans in human form. Interrupt the Corrosive Grab.' },
        { name: 'The True Form', enemy: 'hansTrue', waves: 1, briefing: 'A mountain of poison: a constant poison aura, slow regeneration, and 90 seconds before he reaches the springs. Burn it or blow it up.' }
      ],
      exclusive: { abilities: ['deadlyPoison'], equipment: ['hansCore'] },
      repeat: { items: { hansGel: [1, 2], manatite: [1, 1] }, fragments: 5 }
    },
    jaldabaoth: {
      id: 'jaldabaoth', realm: 'overlord', name: 'Jaldabaoth\'s Invasion', icon: '😈',
      desc: 'A demon emperor has raised a wall of hellfire around the royal capital. His insects and maids hold the streets.',
      unlock: [{ type: 'raid', raid: 'greatTomb' }], key: 'demonSigil', mult: 125,
      phases: [
        { name: 'Gate of Flames', enemy: 'evilInsect', waves: 5, briefing: 'Five swarms of fire insects. They resist fire and burn you; water drowns them.' },
        { name: 'The Maids', enemy: 'maidDemon', waves: 2, briefing: 'Two masked maids. They dodge 25% of attacks — accuracy and interrupts.' },
        { name: 'Jaldabaoth', enemy: 'jaldabaoth', waves: 1, briefing: 'Fear aura, burning hits, immunity to tier ≤4 magic, and Hellfire on a telegraph. Holy light hurts him; fire barely does.' }
      ],
      exclusive: { abilities: ['hellfire'], equipment: ['jaldabaothMask'] },
      repeat: { items: { demonHorn: [1, 2], soulShard: [1, 2] }, fragments: 9 }
    },
    greatRabbit: {
      id: 'greatRabbit', realm: 'rezero', name: 'The Great Rabbit', icon: '🐇',
      desc: 'The second of the Three Great Mabeasts: a single rabbit that is also millions of rabbits. Find the original before they eat everything.',
      unlock: [{ type: 'raid', raid: 'whiteWhale' }], key: 'rabbitBounty', mult: 200,
      phases: [
        { name: 'The Swarm', enemy: 'rabbitSwarm', waves: 8, briefing: 'Eight waves of fast, biting rabbits that heal from every bite. Kill them quickly.' },
        { name: 'The Tide', enemy: 'rabbitTide', waves: 1, briefing: 'A living flood: constant damage and fast regeneration. Fire and lightning thin it out.' },
        { name: 'The Original', enemy: 'rabbitMother', waves: 1, briefing: 'Ninety seconds before the swarm multiplies past counting. She heals from her bites and frenzies below half health.' }
      ],
      exclusive: { abilities: ['swarmInstinct'], equipment: ['rabbitFootCharm'] },
      repeat: { items: { rabbitFur: [2, 3], mabeastHorn: [1, 2] }, fragments: 13 }
    },
    pillarMen: {
      id: 'pillarMen', realm: 'jojo', name: 'Awakening of the Pillar Men', icon: '🗿',
      desc: 'Beneath Rome, three ancient beings wake from their pillars. Sunlight is the only thing they ever feared.',
      unlock: [{ type: 'raid', raid: 'dioMansion' }], key: 'pillarRelic', mult: 290,
      phases: [
        { name: 'Esidisi', enemy: 'esidisi', waves: 1, briefing: 'Boiling blood burns on hit. Interrupt Heat Mode. Holy light (sunlight) deals double.' },
        { name: 'Wamuu', enemy: 'wamuu', waves: 1, briefing: 'Strikes first and dodges a quarter of attacks. Interrupt the Divine Sandstorm.' },
        { name: 'Kars', enemy: 'kars', waves: 1, briefing: 'Regenerates and enrages below 30%. His Shining Blades telegraph. Holy damage is your best friend.' }
      ],
      exclusive: { abilities: ['sunlightOverdrive'], equipment: ['lisaLisaScarf'] },
      repeat: { items: { pillarStone: [1, 2], stoneMaskShard: [1, 2] }, fragments: 16 }
    },
    fourthGrailWar: {
      id: 'fourthGrailWar', realm: 'fate', name: 'The Fourth Holy Grail War', icon: '👑',
      desc: 'Ten years earlier, the war burned Fuyuki. Step into the memory: a conqueror\'s army, a mad knight, and the King of Heroes on a streetlight.',
      unlock: [{ type: 'boss', enemy: 'heracles' }], key: 'summoningCatalyst', mult: 440,
      phases: [
        { name: 'Ionioi Hetairoi', enemy: 'kingsArmy', waves: 5, briefing: 'Five waves of the King of Conquerors\' army. No class tricks — just endurance.' },
        { name: 'The Black Knight', enemy: 'lancelot', waves: 1, briefing: 'Berserker: you both hit harder. Interrupt Arondight; he enrages below 40%.' },
        { name: 'The King of Heroes', enemy: 'gilgameshBoss', waves: 1, briefing: 'Strikes first, ignores tier ≤6 magic and charges Enuma Elish (×5.5). A Lancer has the class advantage — without one this fight is about three times harder. A Command Seal is never wasted here.' }
      ],
      exclusive: { abilities: ['gilgamesh'], equipment: ['babylonKey'] },
      repeat: { items: { grailShard: [1, 2], jewelGem: [1, 1] }, fragments: 20 }
    },
    grailCorruption: {
      id: 'grailCorruption', realm: 'fate', name: 'The Corrupted Grail', icon: '🕳',
      desc: 'Beneath Ryuudou Temple, the Greater Grail is giving birth to All the World\'s Evils. Its black knight guards the cavern.',
      unlock: [{ type: 'raid', raid: 'fourthGrailWar' }], key: 'blackMudSample', mult: 500,
      phases: [
        { name: 'Shadows', enemy: 'shadowServant', waves: 3, briefing: 'Three Shadow Servants (Rider class). Their curse marks stack — Curse Ward helps.' },
        { name: 'The Black King', enemy: 'saberAlterBoss', waves: 1, briefing: 'Saber Alter: tier ≤7 magic is useless, Excalibur Morgan hits for ×5. An Archer has the class advantage; a Lancer does not.' },
        { name: 'All the World\'s Evils', enemy: 'angraMainyu', waves: 1, briefing: '100 seconds before the Grail overflows. A curse aura and curse marks. Holy damage and Noble Phantasms.' }
      ],
      exclusive: { abilities: ['saberAlter'], equipment: ['avalon'] },
      repeat: { items: { grailShard: [2, 3], blackMud: [1, 2] }, fragments: 24 }
    }
  };
})(window.MD);

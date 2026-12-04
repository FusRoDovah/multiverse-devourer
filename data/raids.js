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
    }
  };
})(window.MD);

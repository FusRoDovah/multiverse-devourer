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
    }
  };
})(window.MD);

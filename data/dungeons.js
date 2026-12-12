/* data/dungeons.js — roguelike delves (Phase 3e, pure data).
   dungeon: { id, realm, name, desc, unlock:[req], baseMult, growth, relic: equipId, secret?: { floor, ability?|equip?, hint } }
   secret: a hidden reward for clearing that floor once (shown as ??? until claimed).
   Enemy pool = the realm's ordinary zone enemies; bosses = the realm's zone bosses (cycled on boss floors).
   Every floor offers 2–3 rooms; every BOSS_EVERY floor is a boss. Threat = baseMult × growth^(floor−1). */
(function (MD) {
  'use strict';
  MD.data.dungeonRules = { BOSS_EVERY: 5, ELITE_MULT: 1.6, BOSS_MULT: 1.25, DEATH_KEEP: 0.5, RELIC_FLOOR: 10, RELIC_REPEAT_CHANCE: 0.35, DEEP_FROM: 50, ABYSS_FROM: 100 };

  MD.data.dungeons = {
    labyrinth: { id: 'labyrinth', realm: 'jura', name: 'Ramiris\' Labyrinth', icon: '🌀',
      desc: 'The fairy Ramiris folds a dungeon into the forest floor beneath Tempest. Every floor rearranges itself; the monsters are copies of Jura\'s own.',
      unlock: [{ type: 'boss', enemy: 'flameSpirit' }], baseMult: 28, growth: 1.08, relic: 'ramirisCharm',
      secret: { floor: 40, ability: 'spatialMotion', hint: 'Ramiris keeps her best trick for whoever reaches the bottom.' },
      deep: { floor: 100, equip: 'resurrectionBracelet', hint: 'In Ramiris\' labyrinth nobody really dies. At the very bottom you find out why.' } },
    keeleDungeon: { id: 'keeleDungeon', realm: 'konosuba', name: 'Keele\'s Dungeon', icon: '🕯',
      desc: 'A lich\'s old hideout outside Axel, picked clean by adventurers long ago — except the floors nobody ever came back from.',
      unlock: [{ type: 'boss', enemy: 'headlessKnight' }], baseMult: 45, growth: 1.075, relic: 'keeleRing',
      secret: { floor: 40, equip: 'aquaHagoromo', hint: 'A goddess once got very drunk down here and left something behind.' },
      deep: { floor: 100, equip: 'keelePhylactery', hint: 'Keele the lich asked to be purified. He never said what he did with his soul.' } },
    katzeCatacombs: { id: 'katzeCatacombs', realm: 'overlord', name: 'Katze Catacombs', icon: '⚱',
      desc: 'Beneath the cursed fog of the Katze Plains the dead never stop rising. The deeper you go, the older they are.',
      unlock: [{ type: 'boss', enemy: 'thanatos' }], baseMult: 85, growth: 1.07, relic: 'boneDragonTalisman',
      secret: { floor: 40, ability: 'realitySlash', hint: 'A tenth-tier spell is carved into the oldest crypt.' },
      deep: { floor: 100, ability: 'fallenDown', hint: 'Below the tenth tier, the oldest crypt holds a spell that needs no tier at all.' } },
    watchtower: { id: 'watchtower', realm: 'rezero', name: 'Pleiades Watchtower', icon: '🗼',
      desc: 'The tower in the Augria Dunes. Its floors are trials, and its guardian forgets nothing — but neither do you.',
      unlock: [{ type: 'boss', enemy: 'archbishopSloth' }], baseMult: 140, growth: 1.065, relic: 'shaulaTail',
      secret: { floor: 40, ability: 'swordSaint', hint: 'The tower remembers a sword that never lost.' },
      deep: { floor: 100, ability: 'divineDragonBreath', hint: 'At the top of the tower the Divine Dragon still keeps watch, as promised.' } },
    cairoUnderground: { id: 'cairoUnderground', realm: 'jojo', name: 'Cairo Underground', icon: '🗝',
      desc: 'Tunnels under DIO\'s city, full of Stand users who never made the tarot deck.',
      unlock: [{ type: 'boss', enemy: 'darby' }], baseMult: 200, growth: 1.06, relic: 'redStoneOfAja',
      secret: { floor: 50, ability: 'starPlatinum', hint: 'At the bottom, a Stand that has never been part of anyone\'s deck.' },
      deep: { floor: 100, evolve: 'starPlatinum', hint: 'Star Platinum is as fast as The World. Down here, it finds out what that means.' } },
    grailCavern: { id: 'grailCavern', realm: 'fate', name: 'Ryuudou Great Cavern', icon: '🏔',
      desc: 'The cavern under Mount Enzou where the Greater Grail sleeps. Its leylines summon echoes of every Servant that ever fought in Fuyuki.',
      unlock: [{ type: 'boss', enemy: 'heracles' }], baseMult: 300, growth: 1.055, relic: 'grailVessel',
      secret: { floor: 50, ability: 'astolfo', hint: 'Deep in the leylines, a Servant from another Grail War is having the time of their life.' },
      deep: { floor: 100, ability: 'merlin', hint: 'Someone in the deepest leyline has been watching every Grail War from a flower garden.' } }
  };

  /* Boons: run-only buffs. Picked 1 of 3 after elites, bosses and some events. They stack. */
  MD.data.boons = {
    might: { name: 'Might', icon: '⚔', mods: { atkPct: 0.2 }, text: '+20% ATK' },
    vigor: { name: 'Vigor', icon: '❤', mods: { hpPct: 0.25 }, text: '+25% max HP' },
    vampiric: { name: 'Vampiric Edge', icon: '🩸', mods: { lifesteal: 0.05 }, text: '+5% lifesteal' },
    focus: { name: 'Focus', icon: '◇', mods: { manaCostPct: 0.25 }, text: 'Abilities cost 25% less mana' },
    precision: { name: 'Precision', icon: '🎯', mods: { crit: 0.1, critMult: 0.25 }, text: '+10% crit chance, +0.25× crit damage' },
    renewal: { name: 'Renewal', icon: '✚', mods: { regenPct: 0.01 }, text: 'Regenerate 1% max HP per second' },
    haste: { name: 'Haste', icon: '💨', mods: { speedPct: 0.12 }, text: '+12% attack speed' },
    arcana: { name: 'Arcana', icon: '✦', mods: { abilityDmgPct: 0.25 }, text: '+25% ability damage' },
    ward: { name: 'Ward', icon: '🛡', mods: { enemyAtkReduce: 0.12 }, text: 'Enemies deal 12% less damage' },
    greed: { name: 'Greed', icon: '💰', mods: { lootPct: 0.4 }, text: '+40% loot in the satchel' }
  };

  /* Events: a choice with two outcomes. Effects are resolved by id in scripts/dungeons.js. */
  MD.data.dungeonEvents = {
    shrine: { name: 'Blood Shrine', icon: '⛩', text: 'A shrine asks for blood. It offers power in return.',
      options: [{ id: 'bleed', label: 'Offer 25% of your HP → choose a boon' }, { id: 'leave', label: 'Walk past' }] },
    gambler: { name: 'The Gambler', icon: '🎲', text: 'A grinning figure offers a coin toss for half of your satchel\'s Essence.',
      options: [{ id: 'bet', label: 'Bet it (50%: double, 50%: lose it)' }, { id: 'leave', label: 'Decline' }] },
    spring: { name: 'Healing Spring', icon: '⛲', text: 'Clear water, humming with magicules.',
      options: [{ id: 'sip', label: 'Drink: heal 35% HP' }, { id: 'bottle', label: 'Bottle it: +3 Full Potions… if you can carry them' }] }
  };
})(window.MD);

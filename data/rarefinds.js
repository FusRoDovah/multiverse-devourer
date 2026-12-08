/* data/rarefinds.js — Rare Finds (v1.85.0, pure data). One-in-ten-thousand drops from the regular monsters of a realm
   (bosses, raids, the Tower and the Grail War do not count). Luck raises them like every drop (MD.equipment.luckRoll).
   kind: 'once' (kept for good) | 'eat' (stacks; the Rare Finds tab eats them) | 'ball' (a Dragon Ball) | 'page' (Grimoire).
   realm: '*' means every realm. Logic: scripts/rarefinds.js. */
(function (MD) {
  'use strict';
  const D = MD.data;

  D.rareFinds = {
    // ---- The Seven Dragon Balls (Shenron, scripts/rarefinds.js) ----
    db1: { kind: 'ball', star: 1, realm: 'dragonball', chance: 0.0001, icon: '🟠', name: 'One-Star Dragon Ball', desc: 'Warm to the touch. One star, and a dragon somewhere waiting for the other six.' },
    db2: { kind: 'ball', star: 2, realm: 'jojo', chance: 0.0001, icon: '🟠', name: 'Two-Star Dragon Ball', desc: 'Found in Egypt. DIO wanted it for a wish about the sun. It is yours now.' },
    db3: { kind: 'ball', star: 3, realm: 'fate', chance: 0.0001, icon: '🟠', name: 'Three-Star Dragon Ball', desc: 'Not a Holy Grail. Grants a wish anyway, and with far less murder.' },
    db4: { kind: 'ball', star: 4, realm: 'dragonball', chance: 0.0001, icon: '🟠', name: 'Four-Star Dragon Ball', desc: 'Grandpa Gohan\'s. The artifact from the Gravity Chamber counts too.' },
    db5: { kind: 'ball', star: 5, realm: 'mushoku', chance: 0.0001, icon: '🟠', name: 'Five-Star Dragon Ball', desc: 'Roxy thought it was a very large magic stone and almost sold it.' },
    db6: { kind: 'ball', star: 6, realm: 'shield', chance: 0.0001, icon: '🟠', name: 'Six-Star Dragon Ball', desc: 'Filo tried to eat it. Twice.' },
    db7: { kind: 'ball', star: 7, realm: 'akashic', chance: 0.0001, icon: '🟠', name: 'Seven-Star Dragon Ball', desc: 'Glenn found it in the academy\'s lost-and-found and pretended it was a lesson.' },

    // ---- Frieren: the Useless Spell Grimoire ----
    grimoirePage: { kind: 'page', realm: 'frieren', chance: 0.0001, icon: '📜', name: 'Grimoire Page', desc: 'A page of folk magic. Frieren would trade a dragon hoard for it. One in ten is a Mimic.' },

    // ---- Every realm ----
    truckBumper: { kind: 'once', realm: '*', chance: 0.00001, icon: '🚚', name: 'Truck-kun\'s Bumper', desc: 'A truck horn sounds from nowhere. Something chrome lies on the ground. Use it to Get Isekai\'d (Reincarnation tab).', reusable: true },

    // ---- Once-only finds ----
    goldenBall: { kind: 'once', realm: 'dandadan', chance: 0.0001, icon: '🌟', name: 'Okarun\'s Real Golden Ball', desc: 'All the others were decoys. Turbo Granny knows you have it and keeps coming back for it. She drops things when she loses.' },
    shonenJump: { kind: 'once', realm: 'gintama', chance: 0.0001, icon: '📕', name: 'Weekly Shōnen Jump', desc: 'Gintoki\'s copy. Friendship, effort, victory: +10% to everything, +30% on Mondays (real-world Mondays).' },
    josephsLine: { kind: 'once', realm: 'jojo', chance: 0.0001, icon: '🎩', name: 'Joseph\'s Next Line', desc: '"Your next line is…" Now and then you call an enemy\'s special attack before it happens, and step aside.' },
    ainzScript: { kind: 'once', realm: 'overlord', chance: 0.0001, icon: '📜', name: 'Ainz\'s Script', desc: 'Once a day, a lost fight turns out to have been part of the plan. Demiurge is impressed. Ainz is sweating.' },
    cidNotebook: { kind: 'once', realm: 'eminence', chance: 0.0001, icon: '📓', name: 'Cid\'s Atomic Notebook', desc: 'Every 100th victory, the next enemy meets "I… AM… ATOMIC." Crits sometimes come with a line he rehearsed for two lifetimes.' },
    finger21: { kind: 'once', realm: 'jujutsu', chance: 0.0001, icon: '☝', name: 'Sukuna\'s Twenty-First Finger', desc: 'There are only twenty. This is the twenty-first. 5% of fights, Sukuna takes over: you deal double damage and take 25% more.' },
    tracksuit: { kind: 'once', realm: 'rezero', chance: 0.0001, icon: '🧥', name: 'Subaru\'s Tracksuit', desc: 'It came with him from another world. Defeats give double Insight. Every death: "…Return by Death."' },

    stellaronCore: { kind: 'once', realm: 'starrail', zone: 'hunterHideout', chance: 0.001, icon: '🌌', name: 'Stellaron Core', desc: 'A seed of disaster, the same kind the Trailblazer carries. It grows with every world you conquer, lets you walk a Path, and the Stellaron Hunters want it back.' },

    // ---- Eaten ----
    walkingMushroom: { kind: 'eat', realm: 'delicious', chance: 0.0001, icon: '🍄', name: 'Perfectly Cooked Walking Mushroom', desc: 'Senshi\'s masterpiece. Eating one: +1% ATK, DEF and max HP, for good.' },
    shionBento: { kind: 'eat', realm: 'jura', chance: 0.0001, icon: '🍱', name: 'Shion\'s Forbidden Bento', desc: 'It is purple. It is warm. It moved. Eating it: +100% ATK for 10 minutes — or poison for 30 seconds while Benimaru faints.' },
    hellRocket: { kind: 'once', realm: 'ultrakill', chance: 0.0001, icon: '🚀', name: 'Hell-Forged Rocket', desc: 'A rocket someone forged in the fires of Violence and never fired. Loaded into your Rocket Launcher, Freezeframe lasts 4 s instead of 2, and frozen enemies take 50% more damage.' },
    coffeeJelly: { kind: 'eat', realm: 'saiki', chance: 0.0001, icon: '🍮', name: 'Coffee Jelly', desc: 'Saiki\'s one weakness. Eating it: the game runs twice as fast for 10 minutes, so he can finish everything and enjoy it.' }
  };
  D.rareFindOrder = ['db1', 'db2', 'db3', 'db4', 'db5', 'db6', 'db7', 'grimoirePage', 'truckBumper', 'goldenBall', 'shonenJump', 'josephsLine', 'ainzScript', 'cidNotebook', 'finger21', 'tracksuit', 'stellaronCore', 'walkingMushroom', 'shionBento', 'coffeeJelly'];

  /* Shenron's wishes. max: how often (0 = no limit). */
  D.shenronWishes = {
    immortality: { icon: '♾', name: 'Immortality', max: 1, text: 'Once per fight, a killing blow leaves you at 1 HP.' },
    youth: { icon: '🌱', name: 'Eternal Youth', max: 0, text: '+15% XP, for good.' },
    wealth: { icon: '💰', name: 'Infinite Wealth', max: 0, text: '24 hours of your passive Essence income at once, and 200 Realm Fragments.' },
    stronger: { icon: '💪', name: 'Make Me Stronger', max: 3, text: '+10% ATK, DEF and max HP, for good. Above level 100 Shenron can only manage half.' },
    revive: { icon: '✨', name: 'Revive the Fallen', max: 0, text: 'Full HP and mana, every cooldown ready, every sleeping ally awake.' },
    moreWishes: { icon: '🔁', name: 'More Wishes', max: 0, text: 'Worth a try.' },
    oolong: { icon: '🐷', name: 'Oolong\'s Wish', max: 3, text: 'Oolong shouts before you can: "Give me the panties of a goddess!"' }
  };

  /* Frieren's useless spells. mods(level) are additive stats; the full set doubles them. */
  D.uselessSpells = {
    polishStatue: { name: 'Polish a Bronze Statue', note: 'Frieren used it on Himmel\'s statues for eighty years.', text: '+2% Tempest visitors', mods: { visitorPct: 0.02 } },
    sourGrapes: { name: 'Make Grapes Slightly Sour', note: 'Fern does not understand why anyone would want this.', text: '+1% meal power', mods: { mealPowerPct: 0.01 } },
    removeRust: { name: 'Remove Rust', note: 'Useful exactly once. Then it is very useful.', text: '−2% gear upgrade cost', mods: { gearCostPct: 0.02 } },
    warmTea: { name: 'Warm a Cup of Tea', note: 'Perfect temperature. Every time.', text: '+0.2 HP regeneration per second', mods: { regen: 0.2 } },
    flowerField: { name: 'Field of Flowers', note: 'Her teacher\'s favourite. Flowers bloom wherever you walk in.', text: '+1% Essence', mods: { essencePct: 0.01 } },
    untieKnots: { name: 'Untie Any Knot', note: 'Stark\'s shoelaces have never been safer.', text: '+1% Steal', mods: { stealPct: 0.01 } },
    cleanClothes: { name: 'Clean Clothes Instantly', note: 'Fern\'s favourite. It is not useless at all.', text: '−2% status duration on you', mods: { statusTakenPct: 0.02 } },
    lightBreeze: { name: 'Light Breeze', note: 'For hot days. Also slightly faster.', text: '+1% speed', mods: { speedPct: 0.01 } },
    findAccessories: { name: 'Find Lost Accessories', note: 'Sein\'s rings. Heiter\'s flask. Your drops.', text: '+2% to every drop chance (before luck)', mods: {} , dropPct: 0.02 },
    sweeterSweets: { name: 'Make Sweets Taste Sweeter', note: 'The reward Frieren asks for most.', text: '+1% XP', mods: { xpPct: 0.01 } },
    smallBird: { name: 'Turn Into a Small Bird for One Second', note: 'One second is enough to not be hit.', text: '+1% evasion', mods: { playerEvasion: 0.01 } },
    detectMimics: { name: 'Detect Mimics', note: 'Always the last spell you learn. Of course.', text: 'Grimoire Pages are never Mimics again', mods: {} }
  };
  D.rareFindConfig = {
    spellMax: 3, mimicChance: 0.1, mimicBite: 0.1,
    stoneHours: 24, strongerHalfAbove: 100,
    ambush: { chance: 0.03, bite: 0.2, rolls: 3, essence: 5 },
    joseph: 0.3, atomicEvery: 100, atomicHit: 0.5, atomicBossHit: 0.1, chuuniChance: 0.03,
    sukuna: { chance: 0.05, dmg: 2, taken: 1.25 },
    bento: { atkPct: 1, buffSec: 600, poisonSec: 30, poisonPct: 0.02, ironStomach: 10 },
    jelly: { speed: 2, sec: 600 },
    bumper: { mult: 2, perDent: 0.25, maxDents: 8 }
  };
  /* Stellaron Core: it doubles the blessing of the Path you walk (Star Rail's nine Paths, all open with the Core), and three Paths get more. */
  D.stellaronExtras = {
    preservation: { reflect: 0.1, text: '10% of damage taken is reflected' },
    hunt: { huntDmg: 0.25, text: '+25% damage to bosses and Named Monsters' },
    elation: { aha: 0.03, text: 'now and then Aha doubles a victory\'s Essence "because it is funnier"' }
  };
  D.stellaronConfig = { perRealm: 0.01, ambush: 0.01, hunterHp: 4, hunterAtk: 1.5, hunterReward: 5,
    hunters: [{ name: 'Kafka', line: 'Kafka steps out of the crowd. "Elio\'s script says you keep it. For now. Let\'s check."' }, { name: 'Silver Wolf', line: 'Silver Wolf lands next to you, still playing. "Side quest: retrieve Stellaron. Difficulty: you."' }] };
  D.chuuniLines = ['"I am the shadow that devours the shadows."', '"Lurk in the shadows, hunt the shadows."', '"This is merely a fraction of my power."', '"Now… let us begin the true Eminence."', '"Sleep. In the darkness, you will understand."'];
  D.josephLines = ['"Your next line is: \'{L}!\'"', '"Next you\'ll say: \'{L}!\'"', '"I know what comes next. {L}, right?"'];
})(window.MD);

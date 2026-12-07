/* data/fate.js — the Holy Grail War: Servant classes and the Servant slot (Fate realm, pure data).
   A Servant is an ability with `servant: classId`. It lives in its own slot (state.servant), never in the loadout.
   While summoned: the class skills (mods) and the Servant's own passive apply, and its active is the Noble Phantasm,
   released when the NP gauge reaches 100%. Command Seals fill the gauge at once.
   Class affinity (deal / take) applies against enemies with `traits.servantClass` while you have a Servant summoned. */
(function (MD) {
  'use strict';
  MD.data.fateConfig = {
    npPerBasic: 5,        // NP gauge per basic attack that lands
    npPerCast: 8,         // per ability cast
    npPerHitTaken: 3,     // per hit taken
    seals: 3,             // Command Seals (max)
    sealRegenSec: 1200,   // one Seal returns every 20 minutes (offline too)
    advantage: { deal: 1.5, take: 0.7 }, disadvantage: { deal: 0.7, take: 1.5 },
    berserker: { deal: 1.5, take: 1.4 }, // a Berserker deals and takes more against every class
    grailRule: 0.5        // Holy Grail War: damage to a Servant without one of your own
  };

  MD.data.servantClasses = {
    saber: { name: 'Saber', icon: '⚔', beats: 'lancer', skill: 'Magic Resistance', mods: { dmgPct: 0.06, resist: { arcane: 0.2, fire: 0.1, lightning: 0.1 } },
      text: '+6% damage, resist magic (arcane 20%, fire and lightning 10%)' },
    archer: { name: 'Archer', icon: '🏹', beats: 'saber', skill: 'Independent Action', mods: { cooldownPct: 0.08, crit: 0.04 },
      text: '−8% cooldowns, +4% critical chance' },
    lancer: { name: 'Lancer', icon: '🔱', beats: 'archer', skill: 'Battle Continuation', mods: { speedPct: 0.08, accuracy: 0.06, hpPct: 0.05 },
      text: '+8% attack speed, +6% accuracy, +5% HP' },
    rider: { name: 'Rider', icon: '🐎', beats: 'caster', skill: 'Riding', mods: { playerEvasion: 0.05, speedPct: 0.06 },
      text: '+5% evasion, +6% attack speed' },
    caster: { name: 'Caster', icon: '📖', beats: 'assassin', skill: 'Territory Creation', mods: { abilityDmgPct: 0.12, manaRegenPct: 0.15 },
      text: '+12% ability damage, +15% mana regeneration' },
    assassin: { name: 'Assassin', icon: '🗡', beats: 'rider', skill: 'Presence Concealment', mods: { crit: 0.08, critMult: 0.2 },
      text: '+8% critical chance, +0.2× critical damage' },
    berserker: { name: 'Berserker', icon: '💢', beats: null, skill: 'Mad Enhancement', mods: { atkPct: 0.25 },
      text: '+25% ATK; deals ×1.5 to every class but takes ×1.4 from them' },
    ruler: { name: 'Ruler', icon: '⚖', beats: null, ruler: true, skill: 'Revelation', mods: { statusTakenPct: 0.2, defPct: 0.1 },
      text: 'Outside the class triangle: normal damage to every class, ×0.8 damage taken from them; harmful statuses 20% shorter, +10% DEF' },
    // An extra class (FGO): Avenger beats Ruler. Avenger and Oblivion Correction are its class skills (FGO's passives).
    avenger: { name: 'Avenger', icon: '⛓', beats: 'ruler', extra: true, skill: 'Avenger · Oblivion Correction', mods: { critMult: 0.25 },
      text: 'Outside the class triangle: ×1.1 damage to every class, ×1.5 to Rulers; hits taken fill the NP gauge ×2 (×4 below 25% HP); +0.25× critical damage' }
  };
  // Alter Ego (FGO): strong against the Cavalry classes (Rider, Caster, Assassin), weak against the Knights (Saber, Archer, Lancer).
  MD.data.servantClasses.alterEgo = { name: 'Alter Ego', icon: '🎭', beats: null, extra: true, strong: ['rider', 'caster', 'assassin'], weak: ['saber', 'archer', 'lancer'],
    skill: 'Core of the Goddess', mods: { dmgPct: 0.08, statusTakenPct: 0.15 },
    text: 'Strong against Rider, Caster and Assassin; weak against Saber, Archer and Lancer; +8% damage, harmful statuses 15% shorter' };
  MD.data.fateConfig.rulerTake = 0.8;
  MD.data.fateConfig.avenger = { deal: 1.1, vsRuler: 1.5, npTaken: 2, npTakenLow: 4, lowHp: 0.25 };

  /* ---------- The Holy Grail War Tournament ----------
     A bracket of 8: you and 7 Masters drawn from the roster. It rotates every `rotateHours` (real time, deterministic).
     A match is the opponent's three Servants in a row (HP carries over within a match, full heal between matches).
     The final opponent is the bracket's headliner: beating them wins their ace Servant (tournament-exclusive).
     Your first title brings Jeanne d'Arc (Ruler). */
  MD.data.grailWarConfig = { unlock: [{ type: 'boss', enemy: 'heracles' }], rotateHours: 8, rounds: ['Quarterfinal', 'Semifinal', 'Final'], mult: [420, 460, 500],
    shards: [1, 2, 4], essenceMult: 3, champion: 'jeanne', repeatShards: 5 };
  MD.data.grailMasters = {
    shirou: { name: 'Shirou Emiya', icon: '🗡', ace: 'artoria', enemy: 'gwArtoria', team: ['archerEmiya', 'riderMedusa'], line: 'A boy who wants to be a hero, and the King of Knights.' },
    shishigou: { name: 'Kairi Shishigou', icon: '🚬', ace: 'mordred', enemy: 'gwMordred', team: ['hassan', 'lancerCu'], line: 'A necromancer with a shotgun and a very rebellious knight.' },
    rottweil: { name: 'Rottweil Berzinsky', icon: '🏹', ace: 'atalanta', enemy: 'gwAtalanta', team: ['kojiro', 'casterMedea'], line: "The Red faction's huntress answers to him — for now." },
    ritsuka: { name: 'Ritsuka Fujimaru', icon: '🔷', ace: 'scathach', enemy: 'gwScathach', team: ['lancerCu', 'archerEmiya'], line: "Chaldea's last Master brought the Queen of the Land of Shadows." },
    jinako: { name: 'Jinako Carigiri', icon: '🎮', ace: 'karna', enemy: 'gwKarna', team: ['hassan', 'riderMedusa'], line: 'She would rather be gaming. Her Lancer is the son of the sun.' },
    waver: { name: 'Waver Velvet', icon: '📚', ace: 'iskandar', enemy: 'gwIskandar', team: ['kojiro', 'lancerCu'], line: 'A nervous student and the King of Conquerors.' },
    ryuunosuke: { name: 'Ryuunosuke Uryuu', icon: '🩸', ace: 'gilles', enemy: 'gwGilles', team: ['hassan', 'casterMedea'], line: 'Cheerful, and absolutely not someone you want to meet.' },
    kotomine: { name: 'Shirou Kotomine', icon: '✝', ace: 'semiramis', enemy: 'gwSemiramis', team: ['archerEmiya', 'kojiro'], line: 'A priest with a sixty-year plan and an Empress of poison.' },
    kariya: { name: 'Kariya Matou', icon: '🐛', ace: 'lancelotServant', enemy: 'gwLancelot', team: ['riderMedusa', 'hassan'], line: 'Crest worms eat him alive so his black knight can fight.' },
    olga: { name: 'Olga Marie Animusphere', icon: '🌐', ace: 'luBu', enemy: 'gwLuBu', team: ['casterMedea', 'lancerCu'], line: 'The director of Chaldea, very much not in control of her Berserker.' }
  };

  /* ---------- The Grail Draft (Draft Mode of the tournament) ----------
     Opens after your first tournament title. The bracket is shown first; then you draft 3 Servants from a pool of 6
     (owned or not) — every drafted Servant fights at the same fixed power (no levels, mastery or ascension).
     Before each match you send one of them; a defeat makes that Servant fall and you send another (the current enemy
     Servant starts over). When all three have fallen, the draft is over. The pool and bracket are fixed per rotation.
     Winning the final: Grail Shards, a Grail Blessing level, mastery for drafted Servants you own, and every
     draft-exclusive Servant (`draftOnly`) on your team that did not fall joins you. */
  MD.data.grailDraftConfig = { titlesNeeded: 1, pool: 6, picks: 3, exclusives: 2, power: 1.6, titleShards: 6, blessingShards: 5, mastery: 60, firstEp: 5, avengerEvery: 6, avengerOffset: 3 };
})(window.MD);

/* ---------- Masterwork Servants: Ascension (four stages) ----------
   Each stage strengthens the Servant (its Noble Phantasm and passive), sharpens its class skill and speeds up its NP
   gauge. Stage n needs mastery 2n+2 and costs Grail Shards, Essence and a Fuyuki material. Stage 4 is a Masterwork. */
(function (MD) {
  'use strict';
  MD.data.ascensionConfig = {
    max: 4, powerPer: 0.12, classSkillPer: 0.25, npGainPer: 0.05,
    stages: [
      { shards: 3, essence: 1e8, mats: { dragonTooth: 10 }, mastery: 4 },
      { shards: 6, essence: 5e8, mats: { jewelGem: 6, familiarFeather: 6 }, mastery: 6 },
      { shards: 10, essence: 2e9, mats: { projectedSword: 8 }, mastery: 8 },
      { shards: 15, essence: 8e9, mats: { blackMud: 5, jewelGem: 10 }, mastery: 10 }
    ]
  };
})(window.MD);

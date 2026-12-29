/* data/slimedash.js — Slime Dash (pure data, v1.114.0): an endless runner in Raids & Quests › Events & Minigames.
   Three ways in: the code BOUNCE, losing the real network connection (the "No connection to the Multiverse" screen),
   and a rare fake disconnection while you play. Original art: the slime and every obstacle are drawn in code.
   Logic: scripts/slimedash.js (MD.dash); drawing and input: scripts/slimedashview.js (MD.dashView).
   Units: logical pixels of a 600×180 canvas; 1 m = 10 px. */
(function (MD) {
  'use strict';

  MD.data.dashConfig = {
    w: 600, h: 180, ground: 150, pxPerM: 10,
    slime: { x: 70, w: 34, h: 30, duckW: 44, duckH: 17 },
    speed: { start: 280, perM: 0.11, max: 760 },     // px/s; +0.11 px/s for every metre run
    jump: { v: 610, gravity: 2000, holdGravity: 1150, holdMax: 0.22, fastFall: 4200 },
    predator: { range: 95, cd: 0.9, boost: 1.3, boostSecs: 2.2, bonus: 25 }, // E: eat a small enemy ahead → ×1.3 speed for 2.2 s, +25 m score
    gap: { min: 0.8, max: 1.6, floor: 0.9 },         // seconds between obstacles (shrinks a little with speed, never below `floor`)
    mix: [['low', 4], ['small', 3], ['high', 2], ['double', 1]], // 'high' starts at 150 m, 'double' at 400 m
    highFrom: 150, doubleFrom: 400,
    dayNight: 700,                                   // day and night swap every 700 m
    reward: { perUnit: 150, dailyUnits: 24, mats: 1 }, // 1 material (scaled to the realm like Card Table boxes) per 150 m, 24 a day
    fake: { minSessionMin: 30, everyMin: 1, chance: 1 / 240 } // rare fake disconnection: after 30 min of a session, 1/240 a minute, once a day
  };

  /* Each realm's look: sky (day), sky (night), ground, obstacle colour, the low thing to jump, the high thing to duck under.
     Small enemies to eat are taken from the realm's own enemy list. Realms not listed use `default`. */
  const T = (day, night, ground, prop, low, high) => ({ day, night, ground, prop, low, high });
  MD.data.dashThemes = {
    default: T(['#cfe9ff', '#f4fbff'], ['#0c1430', '#26305a'], '#6b5a3e', '#5a4a34', 'Rock', 'Bat'),
    jura: T(['#bfe6c4', '#eef8e9'], ['#0b1a14', '#1d3a2c'], '#4f6b34', '#3c5a26', 'Mossy Rock', 'Giant Bat'),
    konosuba: T(['#cfe8ff', '#fffbe8'], ['#141233', '#352e60'], '#7a8f44', '#5c7a2e', 'Giant Toad', 'Flying Cabbage'),
    overlord: T(['#c9c3d6', '#ece8f2'], ['#100c18', '#2a1f3a'], '#4a4250', '#7c6f86', 'Tombstone', 'Bone Vulture'),
    rezero: T(['#d6e4f5', '#f6f1e6'], ['#0d0f22', '#29284a'], '#5c6b48', '#4a3a5c', 'Witch Cult Pillar', 'Wolgarm'),
    jojo: T(['#f5d0e6', '#fff0c9'], ['#1a0b24', '#3d1b4a'], '#8a6a3a', '#a03a8a', 'Stone Mask Pillar', 'Gray Fly'),
    fate: T(['#f0d9c4', '#fff4e3'], ['#120b18', '#3a2030'], '#6e5a4a', '#8a2a2a', 'Planted Sword', 'Familiar Bird'),
    herox: T(['#d7e9ff', '#fff6ff'], ['#0b0b1e', '#272a4e'], '#5a5f6e', '#e0457a', 'Billboard Stand', 'Camera Drone'),
    mushoku: T(['#d4ecf7', '#fdf6e4'], ['#0e1424', '#2c3450'], '#6a7a40', '#7a5a34', 'Boar Trap', 'Mana Wisp'),
    dragonball: T(['#cbe7ff', '#fffad0'], ['#0b1630', '#2a3d6a'], '#b08a4a', '#d06a20', 'Capsule Crate', 'Scouter Drone'),
    onepunch: T(['#dfe6ee', '#fbfbf6'], ['#0d1016', '#272e3a'], '#6e6e6e', '#c23b2b', 'Rubble', 'Mosquito Swarm'),
    nokotan: T(['#dff2e0', '#fff8ef'], ['#101a12', '#2a3d2e'], '#7a9a5a', '#8a5a34', 'Deer Cracker Stack', 'Flying Antler'),
    chainsaw: T(['#e5d6d6', '#f8efe8'], ['#140a0a', '#3a1a1a'], '#4e4646', '#a8201e', 'Zombie Crate', 'Bat Devil'),
    ultrakill: T(['#c44a3a', '#f0a070'], ['#1a0505', '#4a0d0d'], '#3a2a2a', '#e8c84a', 'Hell Rubble', 'Drone'),
    dandadan: T(['#dfe2ff', '#fff0f6'], ['#0a0a22', '#2a2a5e'], '#6a5a6e', '#7ac8a8', 'Tunnel Shrine', 'Serpo Saucer'),
    youjo: T(['#cfd8e0', '#eef0ea'], ['#0e1218', '#283240'], '#5e5a46', '#4a5a3a', 'Sandbag Wall', 'Aerial Mage'),
    gachiakuta: T(['#d8d0b8', '#f2ead4'], ['#12100a', '#3a3220'], '#5a4e36', '#8a7a4a', 'Trash Heap', 'Trash Gull'),
    eminence: T(['#cfd2e6', '#f1f0f8'], ['#06060e', '#1a1a2e'], '#3e3e4e', '#6a5aa0', 'Cult Barricade', 'Shadow Bat'),
    sololeveling: T(['#c8d4ef', '#eef2fb'], ['#05081a', '#141e44'], '#3a3e54', '#4a7bff', 'Gate Shard', 'Ice Bat'),
    delicious: T(['#d6cfc2', '#efe9de'], ['#0e0c0a', '#2e2a22'], '#5e5040', '#a06a3a', 'Walking Mushroom', 'Cave Bat'),
    jujutsu: T(['#d2d6e4', '#f4f1f4'], ['#0a0614', '#2a1a3e'], '#4e4a5a', '#7a3aa0', 'Cursed Talisman Post', 'Fly Head'),
    mashle: T(['#f6e4c8', '#fff8ec'], ['#141022', '#352c4e'], '#8a7a5a', '#c08a2a', 'Cream Puff Tower', 'Broomstick'),
    frieren: T(['#d9ecef', '#fbf8ee'], ['#0c1420', '#26364a'], '#6e7a5a', '#b8a06a', 'Mimic Chest', 'Demon Crow'),
    saiki: T(['#ffe2ec', '#fffaf2'], ['#14101e', '#342a4a'], '#8a8a8a', '#e07aa0', 'Coffee Jelly Crate', 'Paper Plane'),
    abyss: T(['#c4dcd0', '#e8f2ea'], ['#040c0a', '#142a24'], '#4a5a46', '#c04a3a', 'Splitjaw Bones', 'Hammerbeak'),
    quartet: T(['#d6e6ff', '#fffbe6'], ['#101428', '#2c3456'], '#8a7a6a', '#4a6ad0', 'School Desk', 'Paper Airplane'),
    fma: T(['#e6dcc8', '#f8f2e4'], ['#100e0c', '#322a22'], '#6e6050', '#c03030', 'Transmutation Spike', 'Chimera Bird'),
    gintama: T(['#d8e8f4', '#fff8ea'], ['#0c1018', '#263040'], '#7a6a5a', '#d0b040', 'Mayonnaise Crate', 'Amanto Ship'),
    shield: T(['#d4ecd8', '#fbfaee'], ['#0c1410', '#22382c'], '#6a7a4a', '#d07a30', 'Orange Balloon', 'Wave Bee'),
    akashic: T(['#dbe0f4', '#f6f4fb'], ['#0c0c1c', '#262a48'], '#6a6a7a', '#c8a050', 'Practice Golem', 'Familiar Owl'),
    starrail: T(['#cfd8ff', '#f4f0ff'], ['#06061a', '#1c1c4a'], '#4a4a6a', '#a07aff', 'Fragmentum Crystal', 'Automaton Bird'),
    diaries: T(['#e0f2d6', '#fffbe8'], ['#10161a', '#2a3644'], '#7a8a4a', '#d0805a', 'Sweet Potato Basket', 'Festival Lantern'),
    kaguya: T(['#ffd6ea', '#fff4d8'], ['#0c0a24', '#3a2358'], '#5a4a7a', '#f2d060', 'Utility Pole', 'Paper Lantern'),
    elderscrolls: T(['#cfdbe6', '#f3efe2'], ['#0a0e18', '#24324a'], '#6a6458', '#c2a25a', 'Barrel', 'Cliff Racer'),
    between: T(['#b8b8d0', '#e4e4f0'], ['#040408', '#141428'], '#2e2e3e', '#8888c0', 'Mirror Shard', 'Echo')
  };

  /* Great Sage's lines on the offline screen. */
  MD.data.dashLines = {
    real: ['«Notice. The link to the Multiverse has been severed.»', '«Suggestion. While we wait: run.»'],
    fake: ['«Notice. The link to the Multiverse has been severed.»', '«…Correction pending.»'],
    fakeReveal: '«Report. The connection was never lost. Someone tampered with the signal for a laugh.» Being X denies everything.',
    back: '«Notice. The link to the Multiverse is restored.»'
  };
})(window.MD);

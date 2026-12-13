/* data/fps.js — Demon Purge (pure data, v1.106.0): a short retro first-person shooter in Raids & Quests › Events & Minigames,
   unlocked by the code RIP-AND-TEAR. Original levels, monsters and art (drawn in code from the pixel maps below).
   Map legend: # % & walls (three textures) · D door (opens with the key) · K key · E exit · P start · H health · A acid ammo ·
   g goblin · o orc · d lesser demon · B the level's boss. Logic: scripts/fps.js (MD.fps); drawing: scripts/fpsview.js. */
(function (MD) {
  'use strict';

  MD.data.fpsConfig = {
    player: { hp: 100, speed: 3.2, turn: 2.6, radius: 0.22, acid: 12, acidMax: 40 },
    pickups: { H: 30, A: 8 },
    reward: { mins: 10, frags: 20, mats: 4 },    // the first clear of each level (MD.cards.give)
    allReward: { mins: 30, frags: 60, mats: 12 } // the first time all three are cleared
  };

  /* The slime's three weapons. `rays`: pellets in a spread of `spread` radians. */
  MD.data.fpsWeapons = {
    blade: { key: '1', name: 'Water Blade', icon: '💧', dmg: 34, range: 1.6, cd: 0.45, rays: 1, spread: 0, melee: true },
    acid: { key: '2', name: 'Acid Spit', icon: '🧪', dmg: 14, range: 9, cd: 0.8, rays: 5, spread: 0.22, ammo: 1 },
    predator: { key: '3', name: 'Predator', icon: '🫧', dmg: 0, range: 3.2, cd: 8, cone: 0.6, devour: true, bossShare: 0.25 },
    lightning: { key: '4', name: 'Black Lightning', icon: '⚡', dmg: 30, range: 12, cd: 0.9, rays: 1, spread: 0, ammo: 2, chain: true, needs: 'blackLightning' } // rider (v1.112.0)
  };

  /* Monsters: hp, speed (tiles/s), attack (melee range or ranged hitscan with a hit chance falling with distance), pixel map + palette. */
  const PX = (rows, pal) => ({ rows, pal });
  MD.data.fpsEnemies = {
    g: { name: 'Goblin', hp: 40, speed: 1.6, dmg: 8, range: 1.0, cd: 1.0, sight: 9, scale: 0.6,
      art: PX(['....gggg....', '...gggggg...', '..gwkggwkg..', '..gggggggg..', '...grrrrg...', '....gggg....', '..bbbbbbbb..', '.gbbbbbbbbg.', '.g.bbbbbb.g.', '...bb..bb...', '...gg..gg...', '..ggg..ggg..'],
        { g: '#5fa83b', w: '#ffffff', k: '#111', r: '#7a1d1d', b: '#7a5a30' }) },
    o: { name: 'Orc Soldier', hp: 90, speed: 1.2, dmg: 12, range: 7, ranged: true, cd: 1.6, sight: 10, scale: 0.85,
      art: PX(['...oooooo...', '..oooooooo..', '..oykooyko..', '..oooooooo..', '..otooooto..', '...oooooo...', '.mmmmmmmmmm.', 'omm.mmmm.mmo', 'o.mmmmmmmm.o', '..mm....mm..', '..oo....oo..', '.ooo....ooo.'],
        { o: '#6d8f4e', y: '#ffd23f', k: '#111', t: '#f5f0dc', m: '#5b5f6b' }) },
    d: { name: 'Lesser Demon', hp: 70, speed: 2.2, dmg: 10, range: 6, ranged: true, cd: 1.2, sight: 11, scale: 0.75,
      art: PX(['.h........h.', '.hh.rrrr.hh.', '..hrrrrrrh..', '..rywrrywr..', '..rrrrrrrr..', '...rkkkkr...', '..rrrrrrrr..', '.rrrrrrrrrr.', 'r.rrrrrrrr.r', '..rr....rr..', '..rr....rr..', '.kkk....kkk.'],
        { h: '#ddd2b0', r: '#b8262e', y: '#ffd600', w: '#fff', k: '#2a0a0a' }) },
    B: { name: 'Gatekeeper of the Purge', hp: 900, speed: 1.0, dmg: 16, range: 9, ranged: true, cd: 0.9, sight: 14, scale: 1.25, boss: true,
      art: PX(['h.hh....hh.h', '.hhpppppphh.', '..pppppppp..', '.pyyppppyyp.', '.pppppppppp.', '..pkwkwkwp..', '.pppppppppp.', 'pppcccccccpp', 'p.cccccccc.p', '..cc.cc.cc..', '..pp....pp..', '.ppp....ppp.'],
        { h: '#f2e6c4', p: '#5a1f7a', y: '#ff3b3b', k: '#111', w: '#fff', c: '#2b0f3d' }) }
  };
  MD.data.fpsPickupArt = {
    H: PX(['....rr....', '....rr....', '..rrrrrr..', '..rrrrrr..', '....rr....', '....rr....'], { r: '#ff4d6d' }),
    A: PX(['...gg...', '..gggg..', '.gggggg.', '.gglggg.', '.gggggg.', '..gggg..'], { g: '#7ee34a', l: '#e9ffd9' }),
    K: PX(['.yyy......', 'y...y.....', 'y...yyyyyy', 'y...y..y.y', '.yyy......'], { y: '#ffd23f' }),
    E: PX(['cccccc', 'c.cc.c', 'cc..cc', 'cc..cc', 'c.cc.c', 'cccccc'], { c: '#4fe6ff' })
  };

  /* Three levels, each a little harder; the last ends with a boss. Walls: [main, side shade] colours per texture. */
  MD.data.fpsLevels = [
    { id: 'caves', name: 'The Sealed Caves', icon: '🕳', sky: ['#0b0f14', '#1a222c'], floor: ['#151a12', '#2a2f22'],
      walls: { '#': ['#5b6470', '#454c56'], '%': ['#3f6b5a', '#2f5244'], '&': ['#6b5a3f', '#524430'] },
      intro: 'Something woke the goblins under the forest. Find the key and reach the light.',
      map: [
        '####################',
        '#P...#......g......#',
        '#....#..%%%%.......#',
        '#..g.#..%..%...H...#',
        '#....#..%K.%.......#',
        '##.###..%..%%%%.####',
        '#.......g..........#',
        '#.####...######.##.#',
        '#.#..#.........#...#',
        '#.#g.#..A..g...#.g.#',
        '#.#..####.######...#',
        '#..............#...#',
        '#####.#########&D&&#',
        '#g.......H....&...E#',
        '####################'] },
    { id: 'castle', name: 'The Orc Fortress', icon: '🏰', sky: ['#120c08', '#2a1d12'], floor: ['#1c140e', '#33261b'],
      walls: { '#': ['#7a6a55', '#5e5141'], '%': ['#8a3a2a', '#6b2c20'], '&': ['#4a4a5a', '#383846'] },
      intro: 'The orcs hold the fortress and they shoot back. The key is with their captain.',
      map: [
        '######################',
        '#P.....#.......o.....#',
        '#......#..####.......#',
        '#..o...D..#..#..H.o..#',
        '#......#..#..#.......#',
        '###.####..##.###.#####',
        '#.........o.........A#',
        '#.%%%%%.########.%%%.#',
        '#.%...%.#......#.%.%.#',
        '#.%.o.%.#..K...#.%o%.#',
        '#.%...%.#...o..#.%.%.#',
        '#.%%.%%.###.####.%.%.#',
        '#..A......g..........#',
        '####.##########.######',
        '#H....o.......&&&&&..#',
        '#.............&..E&..#',
        '#..o.........D..&&...#',
        '###########&&&&&&&&###',
        '######################'] },
    { id: 'hell', name: 'The Burning Gate', icon: '🔥', boss: true, sky: ['#1a0303', '#3d0a0a'], floor: ['#210606', '#3a0d0d'],
      walls: { '#': ['#5a1a1a', '#431313'], '%': ['#2d2d2d', '#1f1f1f'], '&': ['#a35a10', '#7d450c'] },
      intro: 'Beyond the gate, the purge ends. Its keeper does not want to be eaten.',
      map: [
        '########################',
        '#P.....%.........d.....#',
        '#......%..%%%%%%.......#',
        '#..d...%..%....%...H...#',
        '#.........%..A.%.......#',
        '#####.##..%%..%%..######',
        '#.....d..........d.....#',
        '#.&&&&&&.######.&&&&&&.#',
        '#.&....&.#....#.&....&.#',
        '#.&.d..&.#.K..#.&..d.&.#',
        '#.&....&.#....#.&....&.#',
        '#.&&.&&&.###.##.&&&.&&.#',
        '#H.....................#',
        '###########D############',
        '#..........d...........#',
        '#..%%............%%....#',
        '#..%%.....B......%%..A.#',
        '#......................#',
        '#H.........E..........H#',
        '########################'] }
  ];
})(window.MD);

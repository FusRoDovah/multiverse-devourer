/* data/avatars.js — profile picture emblems (pure data; experimental feature, see scripts/avatars.js).
   Every emblem is an original 16×16 pixel design: an object or symbol from a realm's world, never a character.
   `px` rows use the keys of `pal` ('.' = transparent). `realm`: earned by defeating that realm's main boss (the boss of its
   last main zone); the slime is the default. Secret realms' emblems stay ??? until the realm is found. */
(function (MD) {
  'use strict';
  const K = '#141022'; // outline
  MD.data.avatars = {
    slime: { name: 'Slime', realm: null, pal: { k: K, a: '#2b6fd6', b: '#4fb3ff', c: '#a8e4ff', w: '#ffffff' }, px: [
      '................', '................', '................', '.......kk.......', '.....kkbbkk.....', '....kbbbbbbk....', '...kbbcbbbbbk...', '..kbbcwbbbbbbk..',
      '..kbbbbkbbkbbk..', '.kbbbbbkbbkbbbk.', '.kbbbbbbbbbbbbk.', '.kabbbbbbbbbbak.', '.kaabbbbbbbbaak.', '..kkaaaaaaaakk..', '....kkkkkkkk....', '................'] },
    jura: { name: 'Hipokute Herb', realm: 'jura', pal: { k: K, g: '#3fae5b', l: '#8fe39f', d: '#1e6b35', s: '#7a5a2b' }, px: [
      '................', '.........kk.....', '........kllk....', '.......kllgk....', '......kllggk....', '.....kllggdk....', '..kk.klggddk....', '.kllkklgddk.....',
      '.kllgkkgddk.....', '..kggddkddk.....', '...kkddddk......', '.....kkdk.......', '.......ks.......', '.......ks.......', '......kssk......', '................'] },
    konosuba: { name: 'Flying Cabbage', realm: 'konosuba', pal: { k: K, g: '#6cc24a', l: '#b6ef8a', d: '#3c7d2a', w: '#ffffff' }, px: [
      '................', '.ww..........ww.', 'wwww..kkkk..wwww', '.wwwkkllllkkwww.', '...klllggllk....', '..kllggddgglk...', '..klgdlllldgk...', '..kgdllggldgk...',
      '..kgdlgddgldgk..', '..kgdlgddgldgk..', '..kggdllllddgk..', '...kggddddggk...', '....kkggggkk....', '......kkkk......', '................', '................'] },
    overlord: { name: 'Guild Ring', realm: 'overlord', pal: { k: K, y: '#f2c94c', o: '#a87a1f', r: '#b0263b', p: '#ff6b85' }, px: [
      '................', '......kkkk......', '.....krppk......', '.....krrrrk.....', '......kkkk......', '.....kyyyyk.....', '....kyokkoyk....', '...kyok..koyk...',
      '...kyk....kyk...', '...kyk....kyk...', '...kyok..koyk...', '....kyokkoyk....', '.....kyyyyk.....', '......kkkk......', '................', '................'] },
    rezero: { name: 'An Apple', realm: 'rezero', pal: { k: K, r: '#d33a3a', l: '#ff7b6b', d: '#8e1f2a', g: '#4caf50', s: '#6b4a24' }, px: [
      '................', '........ks......', '.......ksgg.....', '.......kgggk....', '....kkkkkkkkk...', '...klrrrrrrrdk..', '..klwrrrrrrrrdk.', '..klrrrrrrrrrdk.',
      '..krrrrrrrrrrdk.', '..krrrrrrrrrddk.', '..krrrrrrrrrddk.', '...krrrrrrrddk..', '....krrddrddk...', '.....kkkkkkk....', '................', '................'].map(r => r.replace(/w/g, 'l')) },
    jojo: { name: 'Tarot Card', realm: 'jojo', pal: { k: K, c: '#f4e6c3', y: '#e0b542', p: '#7a4bc2', r: '#c2334d' }, px: [
      '................', '...kkkkkkkkkk...', '...kcccccccck...', '...kcyyyyyyck...', '...kcyppppyck...', '...kcypyypyck...', '...kcyppppyck...', '...kcypyypyck...',
      '...kcyppppyck...', '...kcyyyyyyck...', '...kcccccccck...', '...kcrrrrrrck...', '...kcccccccck...', '...kkkkkkkkkk...', '................', '................'] },
    fate: { name: 'Holy Grail', realm: 'fate', pal: { k: K, y: '#f2c94c', o: '#a87a1f', w: '#fff3c4', r: '#c0392b' }, px: [
      '................', '..kkkkkkkkkkkk..', '..kwyyyyyyyyok..', '..kyyyyyyyyyok..', '...kyyyyyyyok...', '...kyyyrryyok...', '....kyyyyyok....', '.....kyyyok.....',
      '......kyok......', '......kyok......', '......kyok......', '.....kyyyok.....', '....kyyyyyok....', '...kkkkkkkkkk...', '................', '................'] },
    mushoku: { name: 'Mage\'s Staff', realm: 'mushoku', pal: { k: K, b: '#3c8dde', c: '#a8e4ff', s: '#8a5a2b', d: '#5c3a19' }, px: [
      '................', '..........kkk...', '.........kccbk..', '.........kcbbk..', '..........kbk...', '.........ksk.....'.slice(0, 16), '........ksk.....', '.......ksk......',
      '......ksdk......', '.....ksdk.......', '....ksdk........', '...ksdk.........', '..ksdk..........', '..kdk...........', '...k............', '................'] },
    dragonball: { name: 'Senzu Bean', realm: 'dragonball', pal: { k: K, g: '#7ac943', l: '#c6f27f', d: '#3f7d1f' }, px: [
      '................', '................', '................', '.....kkkkk......', '....klllggk.....', '...klllgggdk....', '...kllgggggdk...', '...klgggggggdk..',
      '...kggggggggdk..', '....kgggggggdk..', '.....kggggggdk..', '......kkggdddk..', '........kkkkk...', '................', '................', '................'] },
    onepunch: { name: 'Red Glove', realm: 'onepunch', pal: { k: K, r: '#d6333c', l: '#ff7c7c', d: '#8e1a24', w: '#ffffff' }, px: [
      '................', '.....kkkkk......', '....klllrrkk....', '...klrrrrrrrk...', '...krrkrrkrrk...', '...krrkrrkrrk...', '..kkrrrrrrrrk...', '.klrkrrrrrrrk...',
      '.krrrkrrrrrdk...', '..krrrrrrrddk...', '...kdrrrrddk....', '....kddddddk....', '....kwwwwwwk....', '....kkkkkkkk....', '................', '................'] },
    chainsaw: { name: 'Pull Cord', realm: 'chainsaw', pal: { k: K, o: '#f08a24', y: '#ffd36b', s: '#9aa3b5', d: '#5a6275' }, px: [
      '................', '................', '..kkkk..........', '.koooyk.........', '.kooook.........', '..kkkdk.........', '.....kdk........', '......kdk.......',
      '.......kdk......', '........kdk.....', '.........kdkkk..', '..........ksssk.', '..........ksdsk.', '..........kssk..', '...........kk...', '................'] },
    dandadan: { name: 'Flying Saucer', realm: 'dandadan', pal: { k: K, s: '#c0c8da', d: '#7a849c', c: '#7ef0ff', y: '#ffe066' }, px: [
      '................', '................', '......kkkk......', '.....kcccck.....', '....kccccccк....'.replace('к', 'k'), '..kkkkkkkkkkkk..', '.ksssssssssssdk.', 'ksysssysssyssdkk',
      'kssssssssssssddk', '.kdddddddddddkk.', '..kkkkkkkkkkkk..', '....y...y...y...', '...y...y...y....', '................', '................', '................'] },
    youjo: { name: 'Computation Orb', realm: 'youjo', pal: { k: K, r: '#c2334d', l: '#ff8a9a', y: '#e0b542', o: '#8a6a1f' }, px: [
      '................', '.......kk.......', '......kyyk......', '.......kk.......', '.....kkkkkk.....', '....kllrrrrk....', '...kllrrrrrrk...', '...klrrrrrrrk...',
      '...krrrrrrrrk...', '...krrrrrrrrk...', '....krrrrrrk....', '.....kkkkkk.....', '.....kyyyyk.....', '.....kkkkkk.....', '................', '................'] },
    gachiakuta: { name: 'Trash Bag', realm: 'gachiakuta', pal: { k: K, g: '#4a5260', l: '#7d8799', d: '#2a2f38', y: '#e0c24a' }, px: [
      '................', '.......kk.......', '......kyyk......', '.......kk.......', '.....kkggkk.....', '....klgggggk....', '...klgggggggk...', '..klggggggggdk..',
      '..kgggggggggdk..', '..kggggggggddk..', '..kgggggggggdk..', '...kgggggggdk...', '....kkddddkk....', '......kkkk......', '................', '................'] },
    eminence: { name: 'Shadow\'s Crescent', realm: 'eminence', pal: { k: '#05030c', p: '#5b3a9c', l: '#a47cff', d: '#2a1a4d' }, px: [
      '................', '......kkkkk.....', '....kkpllpkk....', '...kpll..kkk....', '..kpll..........', '..kpl...........', '.kpll...........', '.kpll...........',
      '.kpll...........', '.kppl...........', '..kppl..........', '..kpppl..kkk....', '...kpppllppk....', '....kkpppkk.....', '......kkk.......', '................'] },
    sololeveling: { name: 'Blue Gate', realm: 'sololeveling', pal: { k: K, b: '#2f6bff', c: '#9fd0ff', d: '#173a99', w: '#ffffff' }, px: [
      '................', '......kkkk......', '....kkbbbbkk....', '...kbbccccbbk...', '..kbcccwwcccbk..', '..kbccwccwccbk..', '.kbccwccccwccbk.', '.kbccwccccwccbk.',
      '.kbccwccccwccbk.', '.kbcccwccwcccbk.', '..kbcccwwcccbk..', '..kbbccccccbbk..', '...kdbbbbbbdk...', '....kkkkkkkk....', '................', '................'] },
    delicious: { name: 'Cooking Pot', realm: 'delicious', pal: { k: K, s: '#9aa3b5', d: '#5a6275', w: '#e9eef7', o: '#ff9a3c' }, px: [
      '................', '.....w..w.......', '......w..w......', '.....w..w.......', '..kkkkkkkkkkkk..', '.kwsssssssssdk..', 'kkssssssssssdkk.', '.kssssssssssdk..',
      '.kssssssssssdk..', '.kssssssssssdk..', '..kssssssssdk...', '...kkkkkkkkk....', '...o..o..o......', '..ooooooooo.....', '................', '................'] },
    jujutsu: { name: 'Paper Talisman', realm: 'jujutsu', pal: { k: K, c: '#f4e6c3', r: '#b0263b', d: '#cdbb8e' }, px: [
      '................', '.....kkkkkk.....', '.....kccccdk....', '.....kcrrcdk....', '.....kccrcdk....', '.....kcrrcdk....', '.....kccccdk....', '.....kcrcrdk....',
      '.....kccrcdk....', '.....kcrcrdk....', '.....kccccdk....', '.....kcrrcdk....', '.....kccccdk....', '.....kkkkkkk....', '................', '................'] },
    frieren: { name: 'Field of Flowers', realm: 'frieren', pal: { k: K, w: '#ffffff', y: '#ffd54a', b: '#8fb6ff', g: '#4caf50', d: '#2f7d32' }, px: [
      '................', '................', '..w.......b.....', '.wyw.....bwb....', '..w...y...b.....', '..g..yyy..g..w..', '..g...y...g.wyw.', '..g...g...g..w..',
      '.gg...g...g..g..', '.g...gg..gg..g..', 'ggg..g..gg..gg..', 'gdgggggggggggdgg', 'ddddddgdddddgddd', 'dddddddddddddddd', '................', '................'] },
    // Meltlilith's emblem: earned with her contract (an original design — a heart of liquid moonlight, not the character)
    playerTwo: { name: 'Player Two', realm: null, mastered: 'silverWolf999', secretRealm: 'starrail', pal: { k: K, s: '#c9cfdc', g: '#7f8799', c: '#46e3ff', p: '#9b6bff', w: '#ffffff', r: '#e0234e', d: '#8e1037', y: '#f2c94c' }, px: ['..k.............',  '.kpk............',  '.kpsk...kkkk....',  'ckssskkkyyyykk..',  'ksssssskwwwwwyk.',  'kssccssswwwkwwyk',  'kssssssswwkwkwyk',  'kgsssssswrwwwwyk',  'ckgssssswrwwwwyk',  '.kgsswwwkkkkkwyk',  'pckgswwwrwrwrdyk',  '..kgsskkdrrrrdk.',  '...kgssswwwwwyk.',  '....kggswwwyyk..',  '.....kkkkkkkk...',  '................'] }, // half a silver wolf, half Aha's mask: Silver Wolf LV.999 fully mastered
    liquidHeart: { name: 'Liquid Heart', realm: null, ability: 'meltlilith', pal: { k: K, a: '#4b3fb5', b: '#8f8bff', c: '#cfd4ff', w: '#ffffff' }, px: ['................', '................', '...kkkk..kkkk...', '..kccbbkkbbbbk..', '.kcwcbbbbbbbbak.', '.kcwbbbbbbbbbak.', '.kcbbbbbbbbbbak.', '.kbbbbbbbbbbbak.', '..kbbbbbbbbbak..', '...kbbbbbbbak...', '....kabbbbak....', '.....kabbak.....', '......kaak......', '.......kk.......', '......kcbk......', '.......kk.......'] },
    soulChip: { name: 'Soul Chip', realm: null, den: true, pal: { k: K, r: '#c2334d', l: '#ff7b8b', w: '#f4e6c3', y: '#e0b542' }, px: [
      '................', '.....kkkkkk.....', '...kkrwrrwrkk...', '..krrlrrrrlrrk..', '..kwrkkkkkkrwk..', '.krrkyyyyyykrrk.', '.krlkyrrrrykwrk.', '.kwrkyrwwrykrrk.',
      '.krrkyrwwrykrlk.', '.krwkyrrrrykrrk.', '.krrkyyyyyykwrk.', '..kwrkkkkkkrrk..', '..krrlrrrrlrrk..', '...kkrwrrwrkk...', '.....kkkkkk.....', '................'] },
    herox: { name: 'The X', realm: 'herox', pal: { k: K, r: '#e0262f', l: '#ff7a7a', d: '#8e121b' }, px: [
      '................', '.kkkk......kkkk.', '.klrrk....klrrk.', '..klrrk..klrrk..', '...klrrkklrrk...', '....klrrrrrk....', '.....klrrrk.....', '.....krrrrdk....',
      '....krrrkrrdk...', '...krrdk.krrdk..', '..krrdk...krrdk.', '.krrdk.....krrdk', '.kddk.......kddk', '.kkk.........kkk', '................', '................'] },
    nokotan: { name: 'Antlers', realm: 'nokotan', pal: { k: K, b: '#b07a43', l: '#e0b07a', d: '#6e4520' }, px: [
      '................', '.k...k....k...k.', '.kl.kl....kl.kl.', '..klk......klk..', '..kl..k..k..kl..', '..kl.kl..kl.kl..', '...klk....klk...', '...kl......kl...',
      '...kl......kl...', '....klk..klk....', '.....kbbbbk.....', '....kbbbbbbk....', '....kbdbbdbk....', '.....kbbbbk.....', '......kkkk......', '................'] },
    mashle: { name: 'Cream Puff', realm: 'mashle', pal: { k: K, y: '#e8b867', l: '#ffe0a3', d: '#a8722e', w: '#fffaf0' }, px: [
      '................', '................', '.....kkkkkk.....', '....klllyyyk....', '...kllyyyyyyk...', '..kdyyyyyyyydk..', '..kwwwwwwwwwwk..', '..kwwwwwwwwwwk..',
      '..kdyyyyyyyydk..', '..kyyyyyyyyyyk..', '...kdyyyyyydk...', '....kkkkkkkk....', '................', '................', '................', '................'] },
    saiki: { name: 'Coffee Jelly', realm: 'saiki', pal: { k: K, c: '#5a3415', l: '#8a5a2b', w: '#fffaf0', s: '#d9e3f0' }, px: [
      '................', '.....ww.........', '....wwww........', '...kwwwwkkkk....', '..ksswwwwsssk...', '..kslwwwwllsk...', '..kscccccccsk...', '..kscllcccccsk..'.slice(0, 16),
      '..kscccccccsk...', '..kscccllccsk...', '..kscccccccsk...', '...kssssssk.....', '....kkkkkk......', '................', '................', '................'] },
    ultrakill: { name: 'Marksman Coin', realm: 'ultrakill', pal: { k: K, y: '#f2c94c', l: '#fff0a8', o: '#b8892b', d: '#6b5420' }, px: ['................', '....kkkkkkkk....', '...kkllyyyykk...', '..klllooooyyyk..', '.kklyoyyyyoyykk.', '.klloyyyyyyoyyk.', '.kloyyyyyddyoyk.', '.kyoyyyyydkdoyk.', '.kyoyyyyyydyoyk.', '.kyoyyyyyyyyoyk.', '.kyyoyyyyyyoyyk.', '.kkyyoyyyyoyykk.', '..kyyyooooyyyk..', '...kkyyyyyykk...', '....kkkkkkkk....', '................'] },
    // ULTRAKILL: a blood-red P-Rank badge for a P-Rank in every layer of Hell (achievement pRankAll)
    pRank: { name: 'P-Rank', realm: null, achievement: 'pRankAll', secretRealm: 'ultrakill', pal: { k: K, r: '#b0101e', l: '#e8394a', d: '#5e0710', w: '#ffe14d' }, px: ['................', '..kkkkkkkkkkkk..', '.kllllllllllllk.', '.klrwwwwwwrrrdk.', '.klrwwrrrwwrrdk.', '.klrwwrrrwwrrdk.', '.klrwwrrrwwrrdk.', '.klrwwwwwwrrrdk.', '.klrwwrrrrrrrdk.', '.klrwwrrrrrrrdk.', '.klrwwrrrrrrrdk.', '.klrwwrrrrrrrdk.', '.klrwwrrrrrrrdk.', '.kldddddddddddk.', '..kkkkkkkkkkkk..', '................'] },
    // ULTRAKILL part 2: a cooked fish over the bonfire for catching every fish in Wrath (achievement allFish)
    cookedFish: { name: 'Cooked Fish', realm: null, achievement: 'allFish', secretRealm: 'ultrakill', pal: { k: K, o: '#c97a34', l: '#f0b464', d: '#7a421a', w: '#ffffff', f: '#ff5a28', y: '#ffd23c' }, px: ['................', '................', '................', '.......kkkkk....', '.....kklooookk..', 'kk..kllooooowkk.', 'kok.klodoodowkok', '.kokkoodoodooook', '..kooodoodoooook', '.kokkoodoodooook', 'kok.kooooooooddk', 'kk..kkooooooodk.', '.....kkddddddkk.', '.......kkkkkk...', '....fyffyffyff..', '................'] },
    abyss: { name: 'Cave Raider\'s Whistle', realm: 'abyss', pal: { k: K, s: '#d7deeb', d: '#8a95ad', r: '#c23b3b', w: '#ffffff' }, px: [
      '................', '.....rrrr.......', '....r....r......', '....r....r......', '.....rrrr.......', '.......k........', '......ksk.......', '.....ksssk......',
      '.....kswsk......', '.....kssdk......', '.....ksskdk.....', '.....kssdk......', '.....ksddk......', '......kdk.......', '.......k........', '................'] },
    quartet: { name: 'Red Button', realm: 'quartet', pal: { k: K, r: '#e0383e', l: '#ff8a8a', d: '#8e1a24', s: '#9aa3b5', g: '#5a6275' }, px: [
      '................', '................', '................', '.....kkkkkk.....', '....kllrrrrk....', '...klrrrrrrrk...', '...krrrrrrrdk...', '...kdrrrrrddk...',
      '..kkkddddddkkk..', '.ksssssssssssgk.', '.kssssssssssggk.', '..kggggggggggk..', '...kkkkkkkkkk...', '................', '................', '................'] },
    fma: { name: 'Transmutation Circle', realm: 'fma', pal: { k: K, y: '#f2c94c', o: '#b8892b' }, px: [
      '................', '.....yyyyyy.....', '...yy......yy...', '..y....yy....y..', '.y....y..y....y.', '.y...y....y...y.', 'y...y......y...y', 'y..yyyyyyyyyy..y',
      'y...y......y...y', 'y....y....y....y', '.y....y..y....y.', '.y.....yy.....y.', '..y..........y..', '...yy......yy...', '.....yyyyyy.....', '................'] },
    gintama: { name: 'Strawberry Milk', realm: 'gintama', pal: { k: K, p: '#ff9ec7', w: '#fff6fb', r: '#e0457b', g: '#5ac26b' }, px: [
      '................', '.......kkk......', '......kwwwk.....', '.....kwwwwwk....', '....kkkkkkkkk...', '....kpppppppk...', '....kpwwwwwpk...', '....kpwrrwwpk...',
      '....kpwrrrwpk...', '....kpwgwwwpk...', '....kpwwwwwpk...', '....kpppppppk...', '....kpppppppk...', '....kkkkkkkkk...', '................', '................'] },
    kaguya: { name: 'Glowing Bamboo', realm: 'kaguya', pal: { k: K, g: '#4aa35a', l: '#9be08a', y: '#ffe98a', w: '#fffbe0' }, px: [
      '................', '......kkkk......', '.....kggglk.....', '.....kggglk.....', '.....kkkkkk.....', '....ykyyyyky....', '...y.kywwyk.y...', '..y..kywwyk..y..',
      '...y.kywwyk.y...', '....ykyyyyky....', '.....kkkkkk.....', '.....kggglk.....', '.....kggglk.....', '.....kggglk.....', '......kkkk......', '................'] },
    elderscrolls: { name: 'Wheel of Cheese', realm: 'elderscrolls', pal: { k: K, y: '#f6c945', l: '#ffe48a', o: '#cf8f24', r: '#b8402f', h: '#dba532' }, px: [
      '................', '................', '.....kkkkkk.....', '...kkllllllkk...', '..kllyyyyylk....', '.klyyyhyyyk.....', '.klyyyyyyk..kk..', 'klyyhyyyk.kkylk.',
      'klyyyyyykkyyhyk.', 'krllyyyyyyyyllrk', 'krrrlllllllllrrk', 'korrrrrrrrrrrrok', '.koorrrrrrrrook.', '..kkkoooooookk..', '.....kkkkkkk....', '................'] },
    starrail: { name: 'Astral Express Ticket', realm: 'starrail', pal: { k: K, y: '#f2d27a', r: '#b0263b', w: '#ffffff' }, px: ['................', '................', '.kkkkkkkkkkkkkk.', '.kyyyyyyyyyyyyk.', '.kyrrrryyyyyyyk.', '.kyyyyyyyyywyyk.', '.kyyyyyyyywwwyk.', '.kkyyyyyyyywyyk.', '..kyyyyyyyyyyyk.', '.kkyyyyyyyyyyyk.', '.kyrrrrrrrryyyk.', '.kyyyyyyyyyyyyk.', '.kkkkkkkkkkkkkk.', '................', '................', '................'] },
    shield: { name: 'Small Round Shield', realm: 'shield', pal: { k: K, s: '#3fa66b', l: '#8be0a8', d: '#1f5a3a', y: '#ffd54a' }, px: [
      '................', '..kkkkkkkkkkkk..', '..kllllllllssk..', '..klssssssssdk..', '..klsssyysssdk..', '..klssyyyysssk..', '..klsssyysssdk..', '..klssssssssdk..',
      '...klsssssssk...', '...klssssssdk...', '....klsssssk....', '.....klsssk.....', '......klsk......', '.......kk.......', '................', '................'] },
    akashic: { name: 'Arcana Card: The Fool', realm: 'akashic', pal: { k: K, c: '#f4e6c3', b: '#2f5fb3', l: '#7fb2ff', y: '#e0b542' }, px: [
      '................', '...kkkkkkkkkk...', '...kcccccccck...', '...kcyyyyyyck...', '...kcybbbbyck...', '...kcyblbbyck...', '...kcybblbyck...', '...kcyblbbyck...',
      '...kcybbbbyck...', '...kcyyyyyyck...', '...kcccccccck...', '...kcbkbkbbck...', '...kcccccccck...', '...kkkkkkkkkk...', '................', '................'] },
    diaries: { name: 'Rimuru\'s Diary', realm: 'diaries', pal: { k: K, b: '#7c5cd6', l: '#b9a2ff', w: '#f4efe2', s: '#4fb3ff' }, px: [
      '................', '...kkkkkkkkkk...', '...kbbbbbbbbwk..', '...kblbbbbbbwk..', '...kbbbbssbbwk..', '...kbbbsssbbwk..', '...kbbssssbbwk..', '...kbbsssssbwk..',
      '...kbbbbbbbbwk..', '...kbbbbbbbbwk..', '...kbbbbbbbbwk..', '...kblbbbbbbwk..', '...kbbbbbbbbwk..', '...kkkkkkkkkk...', '................', '................'] }
  };
})(window.MD);

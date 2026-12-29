/* data/credits.js — credits for every series a realm is based on (pure data), plus the fonts.
   Shown in Settings → About → Credits (a secret realm stays ??? until found) and listed in README.md.
   EVERY REALM NEEDS AN ENTRY HERE: tests/mechanics.js fails if a realm has none, or if README.md does not list it. */
(function (MD) {
  'use strict';
  // AI use (v1.82.4): the short version, shown in Settings → About, the Credits and the README; the full text is in README.md
  MD.data.aiNote = 'Made with the help of Claude, an AI by Anthropic. No AI runs inside the game, and nothing about you or your save is ever sent to one. The README on GitHub says who did what, and what I think about it.';
  MD.data.disclaimer = 'Multiverse Devourer is an unofficial, non-commercial fan game. It is not affiliated with, endorsed by or connected to the creators, publishers or rights holders of the series it references. All characters, names and works belong to their respective owners. No money is made with this game.';
  MD.data.credits = {
    jura: { title: 'That Time I Got Reincarnated as a Slime', by: 'Fuse (story), Mitz Vah (illustrations); manga by Taiki Kawakami' },
    konosuba: { title: 'KonoSuba: God\'s Blessing on This Wonderful World!', by: 'Natsume Akatsuki (story), Kurone Mishima (illustrations)' },
    overlord: { title: 'Overlord', by: 'Kugane Maruyama (story), so-bin (illustrations)' },
    rezero: { title: 'Re:Zero − Starting Life in Another World', by: 'Tappei Nagatsuki (story), Shin\'ichirō Ōtsuka (illustrations)' },
    jojo: { title: 'JoJo\'s Bizarre Adventure', by: 'Hirohiko Araki' },
    fate: { title: 'Fate/stay night', by: 'Type-Moon (Kinoko Nasu, Takashi Takeuchi); its Servants also come from Fate/Zero (Gen Urobuchi), Fate/Apocrypha (Yūichirō Higashide), Fate/hollow ataraxia, Fate/EXTRA CCC, Fate/kaleid liner Prisma☆Illya (Hiroshi Hiroyama) and Fate/Grand Order (Type-Moon, Lasengle, Aniplex)' },
    herox: { title: 'To Be Hero X', by: 'Li Haoling (original creator); bilibili, Aniplex' },
    mushoku: { title: 'Mushoku Tensei: Jobless Reincarnation', by: 'Rifujin na Magonote (story), Shirotaka (illustrations)' },
    dragonball: { title: 'Dragon Ball', by: 'Akira Toriyama' },
    onepunch: { title: 'One-Punch Man', by: 'ONE; manga illustrated by Yusuke Murata' },
    nokotan: { title: 'My Deer Friend Nokotan', by: 'Oshioshio' },
    chainsaw: { title: 'Chainsaw Man', by: 'Tatsuki Fujimoto' },
    ultrakill: { title: 'ULTRAKILL', by: 'Arsi "Hakita" Patala (Hakita), published by New Blood Interactive' },
    dandadan: { title: 'Dan Da Dan', by: 'Yukinobu Tatsu' },
    youjo: { title: 'The Saga of Tanya the Evil (Youjo Senki)', by: 'Carlo Zen (story), Shinobu Shinotsuki (illustrations)' },
    gachiakuta: { title: 'Gachiakuta', by: 'Kei Urana; graffiti designs by Hideyoshi Andou' },
    eminence: { title: 'The Eminence in Shadow', by: 'Daisuke Aizawa (story), Tōzai (illustrations)' },
    sololeveling: { title: 'Solo Leveling', by: 'Chugong (novel); webtoon by DUBU (Redice Studio)' },
    delicious: { title: 'Delicious in Dungeon', by: 'Ryoko Kui' },
    jujutsu: { title: 'Jujutsu Kaisen', by: 'Gege Akutami' },
    mashle: { title: 'Mashle: Magic and Muscles', by: 'Hajime Kōmoto' },
    frieren: { title: 'Frieren: Beyond Journey\'s End', by: 'Kanehito Yamada (story), Tsukasa Abe (art)' },
    saiki: { title: 'The Disastrous Life of Saiki K.', by: 'Shūichi Asō' },
    abyss: { title: 'Made in Abyss', by: 'Akihito Tsukushi' },
    fma: { title: 'Fullmetal Alchemist', by: 'Hiromu Arakawa' },
    gintama: { title: 'Gintama', by: 'Hideaki Sorachi' },
    diaries: { title: 'The Slime Diaries', by: 'Shiba (manga), based on Fuse\'s story with character designs by Mitz Vah' },
    shield: { title: 'The Rising of the Shield Hero', by: 'Aneko Yusagi (story), Seira Minami (illustrations); manga by Aiya Kyū' },
    starrail: { title: 'Honkai: Star Rail', by: 'HoYoverse (miHoYo)' },
    kaguya: { title: 'Cosmic Princess Kaguya!', by: 'Shingo Yamashita (director, screenplay), Saeri Natsuo (screenplay); Studio Colorido and Studio Chromato; Netflix' },
    elderscrolls: { title: 'The Elder Scrolls', by: 'Created by Julian LeFay, Vijay Lakshman and Ted Peterson; Bethesda Softworks and Bethesda Game Studios (Todd Howard); The Elder Scrolls Online by ZeniMax Online Studios' },
    between: { title: 'The Space Between', by: 'An original world made for this game — no series; the final realm' },
    akashic: { title: 'Akashic Records of Bastard Magic Instructor', by: 'Tarō Hitsuji (story), Kurone Mishima (illustrations); manga by Aosa Tsunemi; anime by Liden Films' },
    quartet: { title: 'Isekai Quartet', by: 'Studio Puyukai and Kadokawa, with the works of Natsume Akatsuki, Kugane Maruyama, Tappei Nagatsuki and Carlo Zen' }
  };
  MD.data.creditsOther = [
    { title: 'Fonts', by: 'Cinzel by Natanael Gama · Inter by Rasmus Andersson · JetBrains Mono by JetBrains — SIL Open Font License' }
  ];
})(window.MD);

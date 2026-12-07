# Multiverse Devourer

A browser idle RPG. You start as a slime with two unique skills — **Predator** and **Great Sage** — and
devour your way to power, one absorbed ability at a time.

> **Fan game disclaimer.** Multiverse Devourer is an unofficial, non-commercial fan game. It is not affiliated with, endorsed by or connected to the creators, publishers or rights holders of the series it references. All characters, names and works belong to their respective owners. No money is made with this game.

## Play
**Online:** https://fusrodovah.github.io/multiverse-devourer/ (GitHub Pages, updates a minute after each merge to `main`).

**Offline:** download the repository and double-click `index.html`. No install, no server, no build.

Progress saves in your browser, separately for each address: the website and a downloaded copy do not share a save.
To move a game, use **Settings → Export** in one and **Settings → Import** in the other.

## Controls
- Combat runs automatically. Cast loadout abilities with the slot buttons or number keys **1–4**.
- **F** — Focus Analysis (spend mana to study the current enemy faster).
- Toggle auto-absorb, and later auto-cast / auto-advance, in the Combat tab.
- Settings: save, export/import, reset, number format.

## Status
A complete idle RPG with 29 realms (seven of them secret), raids, roguelike dungeons, the Infinite Tower and the weekly Multiverse Rift, two prestige layers (reincarnation and True Dragon Ascension), the town of Tempest, achievements, codes and three save slots. See `CHECKPOINT.md` for what is implemented and what is next, and `ARCHITECTURE.md` for how the code is organised. Privacy: [privacy.html](privacy.html).

## Tests (optional, need Node.js 18+)
One-time setup in the project folder:
```
npm install
npm run setup
```
(`npm install` fetches Playwright; `npm run setup` downloads the Chromium it drives.)

Then:
- `npm test` — everything
- `npm run test:sim` — headless checks + a 2-hour pacing simulation (no Playwright needed)
- `npm run test:mechanics` — direct checks of every evolution/synergy/capstone effect
- `npm run test:browser` — real-browser test; screenshots land in `tests/shots/`

## Credits
Every realm is a tribute to a series. All of them belong to their creators and rights holders:

- **That Time I Got Reincarnated as a Slime** — Fuse (story), Mitz Vah (illustrations); manga by Taiki Kawakami
- **KonoSuba: God's Blessing on This Wonderful World!** — Natsume Akatsuki (story), Kurone Mishima (illustrations)
- **Overlord** — Kugane Maruyama (story), so-bin (illustrations)
- **Re:Zero − Starting Life in Another World** — Tappei Nagatsuki (story), Shin'ichirō Ōtsuka (illustrations)
- **JoJo's Bizarre Adventure** — Hirohiko Araki
- **Fate/stay night** — Type-Moon (Kinoko Nasu, Takashi Takeuchi); its Servants also come from Fate/Zero (Gen Urobuchi), Fate/Apocrypha (Yūichirō Higashide), Fate/hollow ataraxia, Fate/EXTRA CCC, Fate/kaleid liner Prisma☆Illya (Hiroshi Hiroyama) and Fate/Grand Order (Type-Moon, Lasengle, Aniplex)
- **Mushoku Tensei: Jobless Reincarnation** — Rifujin na Magonote (story), Shirotaka (illustrations)
- **Dragon Ball** — Akira Toriyama
- **One-Punch Man** — ONE; manga illustrated by Yusuke Murata
- **Chainsaw Man** — Tatsuki Fujimoto
- **Dan Da Dan** — Yukinobu Tatsu
- **The Saga of Tanya the Evil (Youjo Senki)** — Carlo Zen (story), Shinobu Shinotsuki (illustrations)
- **Gachiakuta** — Kei Urana; graffiti designs by Hideyoshi Andou
- **The Eminence in Shadow** — Daisuke Aizawa (story), Tōzai (illustrations)
- **Solo Leveling** — Chugong (novel); webtoon by DUBU (Redice Studio)
- **Delicious in Dungeon** — Ryoko Kui
- **Jujutsu Kaisen** — Gege Akutami
- **Frieren: Beyond Journey's End** — Kanehito Yamada (story), Tsukasa Abe (art)
- **Made in Abyss** — Akihito Tsukushi
- **Fullmetal Alchemist** — Hiromu Arakawa
- **The Rising of the Shield Hero** — Aneko Yusagi (story), Seira Minami (illustrations); manga by Aiya Kyū
- **Akashic Records of Bastard Magic Instructor** — Tarō Hitsuji (story), Kurone Mishima (illustrations); manga by Aosa Tsunemi; anime by Liden Films

<details><summary>Secret realms (spoilers)</summary>

- **To Be Hero X** — Li Haoling (original creator); bilibili, Aniplex
- **My Deer Friend Nokotan** — Oshioshio
- **Mashle: Magic and Muscles** — Hajime Kōmoto
- **The Disastrous Life of Saiki K.** — Shūichi Asō
- **Gintama** — Hideaki Sorachi
- **The Slime Diaries** — Shiba (manga), based on Fuse's story with character designs by Mitz Vah
- **Honkai: Star Rail** — HoYoverse (miHoYo)
- **Isekai Quartet** — Studio Puyukai and Kadokawa, with the works of Natsume Akatsuki, Kugane Maruyama, Tappei Nagatsuki and Carlo Zen

</details>

Fonts: Cinzel by Natanael Gama · Inter by Rasmus Andersson · JetBrains Mono by JetBrains — SIL Open Font License.

# Multiverse Devourer

A browser idle RPG. You start as a slime with two unique skills — **Predator** and **Great Sage** — and
devour your way to power, one absorbed ability at a time.

> **Fan game disclaimer.** Multiverse Devourer is an unofficial, non-commercial fan game. It is not affiliated with, endorsed by or connected to the creators, publishers or rights holders of the series it references. All characters, names and works belong to their respective owners. No money is made with this game.

## About AI use

> **In short:** Made with the help of Claude, an AI by Anthropic. No AI runs inside the game, and nothing about you or your save is ever sent to one. Who did what, and what I think about it, is below.

Multiverse Devourer is a project of mine with the basic idea of "What would happen if Rimuru could copy the powers of other
worlds?" — it has existed in my head for quite a while. A silly idea, that's all. In an idle incremental game package, yeah.
It is made with the help of Claude. I personally am not much of a fan of AI, but I wanted to test the current extent of AI.
My concern got confirmed: we as a society are simply not ready for this. I'm not even talking about the bigger, global impact
here, just my personal experience. And yet I had fun doing this. It's scary, but I had and still have fun as of now. I will keep
working on this as long as I can and feel like it.

Due to the obvious heavy help of Claude, this project shall be fully visible and open to read. I just wanted to make sure to
mention that. Additionally, I obviously do not plan to earn money from a silly thing like this.

**Who did what**

- **Me:** the idea and the direction. Which worlds come in, what each one should feel like and which characters and mechanics
  matter. Every feature request, every design call ("make her special considering her lore", "this feels like a chore, automate it"), what stays and
  what gets changed. I reviewed and merged everything, and I play it.
- **Claude (Anthropic's AI):** almost all of the writing and building. The code, the in-game texts and descriptions, the
  research and summaries of each series' lore, the pixel emblems, the balancing (with a simulated odds model, not real play),
  the automated tests and the documentation. It also suggested ideas, which I accepted, changed or turned down.

No AI runs inside the game, and nothing about you or your save is ever sent to one.

## Play
**Online:** https://fusrodovah.github.io/multiverse-devourer/ (GitHub Pages, updates a minute after each merge to `main`).

**Offline:** download the repository and double-click `index.html`. No install, no server, no build.

**Wiki:** https://fusrodovah.github.io/multiverse-devourer/wiki.html (also `wiki.html` in a download, and Settings → 📖 Wiki in game). It lists every realm, enemy, ability, item, piece of gear, raid, dungeon and achievement, with where to get it, read straight from the game's data. Secrets stay hidden unless you tick *Show spoilers*.

Progress saves in your browser, separately for each address: the website and a downloaded copy do not share a save.
To move a game, use **Settings → Export** in one and **Settings → Import** in the other.

## Controls
- Combat runs automatically. Cast loadout abilities with the slot buttons or number keys **1–4**.
- **F** — Focus Analysis (spend mana to study the current enemy faster).
- Toggle auto-absorb, and later auto-cast / auto-advance, in the Combat tab.
- Settings: save, export/import, reset, number format.

## Status
A complete idle RPG with 34 realms (twelve of them secret, the last one included), raids, roguelike dungeons, the Infinite Tower and the weekly Multiverse Rift, two prestige layers (reincarnation and True Dragon Ascension), the town of Tempest, achievements, codes and three save slots. See `CHECKPOINT.md` for the status and what is next, `CHANGELOG.md` for every version, and `ARCHITECTURE.md` for how the code is organised. Privacy: [privacy.html](privacy.html).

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

Every run picks a random seed and prints it; a failed run prints the command that replays it (`--seed=N`). GitHub runs all of them on every pull request.

## Code size
On Windows, double-click `code-size.bat` (or run it in a terminal) to see how much code (lines and characters) is in each part of the game: per area, per game system and per section of the biggest files. `code-size.bat 400` also splits files with 400+ lines. It needs nothing but Windows.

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
- **ULTRAKILL** — Arsi "Hakita" Patala (Hakita), published by New Blood Interactive
- **Cosmic Princess Kaguya!** — Shingo Yamashita (director, screenplay), Saeri Natsuo (screenplay); Studio Colorido and Studio Chromato; Netflix
- **The Elder Scrolls** — created by Julian LeFay, Vijay Lakshman and Ted Peterson; Bethesda Softworks and Bethesda Game Studios (Todd Howard); The Elder Scrolls Online by ZeniMax Online Studios
- **The Space Between** — an original world made for this game (no series); the final realm
- **Isekai Quartet** — Studio Puyukai and Kadokawa, with the works of Natsume Akatsuki, Kugane Maruyama, Tappei Nagatsuki and Carlo Zen

</details>

Fonts: Cinzel by Natanael Gama · Inter by Rasmus Andersson · JetBrains Mono by JetBrains — SIL Open Font License.

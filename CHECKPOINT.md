# Development Checkpoint — Multiverse Devourer

Status, open ideas and what is next. Paste this file, CLAUDE.md and ARCHITECTURE.md into a new conversation to continue without
losing structure (Claude Code reads CLAUDE.md by itself). Standing rules and the new-realm checklist: **CLAUDE.md**. Every version
and the feature log: **CHANGELOG.md**. Sections: status → tests and tools.

## Status and what is next
- **All phases done** (0 architecture … 5 polish) plus every content batch since: 34 realms (12 secret, the final realm The Space Between included), minigames, Technology
  tree, Pups, Loops, Walpurgis, Gamblers' Den, Holy Grail War, Tower, dungeons with F40/F100 secrets.
- **Realm queue** (owner, Dec 5, in order): ✅ **Solo Leveling** (Shadow Extraction: a shadow army) · ✅ **Delicious in Dungeon**
  (cooking monsters, tied to Shion's Kitchen) · ✅ **Jujutsu Kaisen** (Domain Expansion, Sukuna's fingers) · ✅ **Mashle: Magic and
  Muscles** as a *secret* silly realm (muscles beat magic).
- **Realm queue (Dec 5, later):** ✅ **Frieren: Beyond Journey's End** · ✅ **The Disastrous Life of Saiki K.** (secret: Keep a Low
  Profile — an attention gauge; Coffee Jelly unlock).
- **Realm queue (owner, Dec 6, the chosen five; ✅ = done):**
  - Main: ✅ **Made in Abyss** (v1.56.0; Curse of the Abyss: descending is easy, ascending hurts) · ✅ **Fullmetal Alchemist** (v1.58.0; Equivalent
    Exchange: alchemy costs materials instead of mana, ties into Predator; a Philosopher's Stone late) · **The Rising of the
    Shield Hero** (✅ v1.60.0; you deal no damage yourself: blocks, counters and the party; shield forms unlocked by absorbing monsters).
  - Secret: ✅ **Gintama** (v1.59.0; Genre Shift: comedy / serious / parody arcs with their own modifiers; parodies must be original
    jokes, never copied material; "censored" lines) · **Isekai Quartet** (the casts of KonoSuba, Overlord, Re:Zero and Youjo
    Senki in one school class; ✅ v1.57.0).
- ✅ **Cosmic Princess Kaguya!** (owner, Dec 27; secret, v1.115.0; Going Live!: fans, hype, Encore; you can lose a fight and still win fans).
- ✅ **The Elder Scrolls** (owner, Dec 29: "all the games having their dedicated zones", a dungeon where the timelines clash, Sheogorath and
  "a name thing"; secret, v1.116.0; House Rules: eleven zones, each a game with its own rule; the Dragon Break mixes them). Left for later:
  The Elder Scrolls VI has only a waiting room (Sentinel): when it comes out, that zone needs a real rule.
- **Realm ideas not scheduled:** Mob Psycho 100 (???% emotion gauge) · Hunter × Hunter (Nen vows) · Demon Slayer (Breathing
  styles, dawn deadline) · Attack on Titan (nape weak point, ODM gas) · One Piece (one Devil Fruit per life, Haki) · Dr. Stone
  (science tree into Technology) · Hell's Paradise (five-elements Tao cycle); silly: The Way of the Househusband, Sakamoto Days,
  Spy × Family, Reborn as a Vending Machine, Ranma ½, Bocchi the Rock! (✅ The Slime Diaries: v1.62.0).
- **Unique realm ideas (Dec 7, not scheduled):** No Game No Life (every fight is a game; the Ten Pledges forbid violence) ·
  Hunter × Hunter (write your own Nen vow: a restriction for power) · Madoka Magica (Soul Gems darken with every spell; grief
  seeds cleanse) · The Apothecary Diaries (deduce poisons/culprits from clues) · Mob Psycho 100 (keep the emotion gauge low).
- ✅ **The FINAL realm: The Space Between** — built in v1.83.0; its original design plan is in CHANGELOG.md.
- ✅ **Multiple save slots** (owner idea, Dec 5) — done in v1.49.0.
- ✅ **Four systems** (owner, Dec 5): Statistics + loadout presets + notifications + ability search (v1.51.0) · **True Dragon
  Ascension** (v1.52.0) · **Multiverse Rift** (v1.53.0). Codes: 15 fun, 8 challenges, 20 lore (v1.50.0).
- **IRONMAN = real permadeath** (owner, Dec 5, v1.53.2): a defeat deletes the slot's game and backup; settings, name and codes carry over. It stays switchable off at any time (owner: "leave it like that for now"; locking it once on was offered as an option).
- **Idea (owner, Dec 6, "put it on the list"): pictures for Unique+ gear.** 179 pieces (28 Unique, 82 Legend, 69 God). Options
  offered: ~20 original pixel templates (sword, katana, staff, gun, gauntlet, armour, cloak, ring, amulet, badge, book, orb, crown,
  mask…) matched per item and tinted by grade and realm (recommended); templates now and hand-drawn God items later; or hand-draw
  all 179. Rollout: experimental first (like profile pictures) or for everyone. Same rule as profile pictures: original designs of
  objects, never characters or copies of a series' signature artwork.
- **Done in v1.91.0 (was an idea, Dec 8): a player wiki.** A guide covering every item, skill, enemy, realm, raid, dungeon and system (where things come from, what they do, how to unlock them), to help players find their way; scope and format to be planned when it is picked up.
- **Idea (owner, Dec 8, "for later"): TenSura realm expansion.** Grow the home realm (Jura Forest and beyond) with more of the source's arcs; scope to be planned when it is picked up.
- **Idea (owner, Dec 8): Battery saver.** A setting that cuts phone battery use: still background and no effects (as Reduce motion),
  the screen refresh (RENDER_MS, now 200 ms) down to ~500 ms while the fight math keeps its 100 ms tick, and optionally on by
  itself when the browser reports a low battery (navigator.getBattery, Chrome/Android only). About an hour; helps installed and
  browser players alike. Today's drains: the background canvas (~30 fps), the 10/s loop + 5/s render, damage numbers and bars.
- **Idea (owner, Dec 8, discussed): installable app (PWA).** manifest.json (name, slime icons, fullscreen) + a service worker caching
  every file (fonts included) under a cache named by MD.VERSION; on a new version a banner "ready, reload" (saves first), else the
  next start takes it; a "Check for update" button in Settings; an offline browser test. Notes: iPhone home-screen apps keep a
  storage separate from Safari (move the save once by Export/Import or cloud save; say so in the install hint); test Google
  sign-in in the installed iPhone app; the left-edge swipe works reliably there. Battery: about the same as the browser.
- ✅ **Holy Grail War Draft Mode** (owner idea, Dec 6) — done in v1.78.0 (the Grail Draft, the Avenger class, 11 draft-exclusive Servants).
- ✅ **Grail Draft, part 2** (owner, Dec 7) — done in v1.79.0 (pool redraw, Night of Avengers, Space Ishtar, the Prisma☆Illya trio, Kaleido Liner).
- ✅ **Meltlilith** (owner, Dec 7: "very special considering her lore") — done in v1.80.0. Hook for later: **Passionlip** (her
  sister of the Sakura Five); with both owned, their combined NP **Virgin Laser: Palladion**.
- **Avenger vs Ruler:** no enemy Ruler or Avenger exists yet, so "Avenger beats Ruler" only matters once one appears (a future
  Draft opponent or a raid could field Jeanne Alter or Amakusa).
- ✅ **Akashic Records of Bastard Magic Instructor** (owner, Dec 6) — done in v1.74.0 (The Fool's World).
- **Idea (owner, Dec 6, "put it as an idea for the future"): a slower Technology tree — components and refinements.** Grow the
  35 projects to ~110 with small nodes that each pay a little (+1% or a cosmetic): refinement chains (Magic Ore → Purified Ore →
  Magisteel Ingot, 5–20 min each, using the workshop), shared tooling hubs (Precision Lathe, Mana Furnace, Alchemical Bench; −3%
  time for their category), prototype → field test (an equippable weak prototype, then e.g. 200 kills or a raid with it), theory
  nodes (Research Data + Great Sage analysis, e.g. 100% of the Destroyer's core), blueprint fragments from raids/dungeons. A big
  project's path goes from 1 step to 3–4 (≈ ×2.5 build time). Anti-tedium: a workshop queue, Just-in-Time Synthesis for components,
  components folded under their parent; finished projects grant their new prerequisites.
- **Idea (owner, Dec 7, "put it on the idea list"): reward codes.** Redeemable codes that give a reward once per save slot, for
  release/thank-you, apology and event codes. Client-side only (no server), so they are a gesture, not protected: store only hashes
  like the lore codes (plain list in the private project doc, not CODES.md — the repo is public); rewards scale with progress
  (e.g. 30 minutes of Essence income, a few Grail Shards) or are cosmetic (titles, emblems, a code achievement); optional soft
  expiry by the player's clock. Avoid big power rewards (Servants, gear, Divine Protections).
- **Future: a complete rebalancing (owner, Dec 29: "at some point so players don't snowball so hard").** Not now. What we know: a late
  save ends a zone fight in 0.1–0.3 s, a boss often dies to the first hit, and the +% pools are so large that a new +40% Essence is
  worth about ×1.02. When it is picked up: measure with the balance bot first, then look at the additive pools, the separate
  multipliers (`sep` in stats.js), the reward curve (threat.js) and skill upgrade growth together. Until then new content avoids
  large multipliers that work everywhere.
- **Idea (owner, Dec 29, "on the idea list please"): a Back to the Future / DeLorean reference — or pop-culture references in general.**
  Thoughts so far: a time machine fits the Dragon Break (The Elder Scrolls' dungeon of colliding timelines), Return by Death Loops and
  Truck-kun; as an easter egg it could sit in the Rare Finds, the lore codes or a dungeon event. Original jokes and art only, as always.
- **Ideas for later (owner, Dec 5, "keep it as an idea"):**
  - **Hide the admin code** like the lore codes (store only its hash, drop it from CODES.md). True owner-only access is impossible
    without a server: the game runs entirely in the player's browser, and anyone can edit a save with the developer tools.
  - **Global leaderboards** — needs a small backend (GitHub Pages is static). Suggested: Cloudflare Workers + D1 (free tier; the
    owner creates the account, Claude writes the Worker, the client and a setup guide). Best fit: the **weekly Multiverse Rift**
    best floor (same floors for everyone, resets Monday); also Tower record, SPEEDRUN splits, achievement points. Opt-in with a
    nickname and a random player id only, plus a short privacy note (owner is in Germany). Cheating cannot be fully prevented
    (client-side game): reject admin-used saves, implausible values (floor vs playtime) and rate-limit submissions.
- ✅ **Cloud save published (owner, Dec 6):** the Google app is in production (home page = the game, privacy policy = privacy.html); cloud save is a normal feature since v1.54.5.
- **No third-party requests:** fonts are local (`fonts/*.woff`, subset with pyftsubset to Latin + symbols, from google/fonts on
  GitHub; brotli was unavailable, so WOFF not WOFF2). Tested: index.html and privacy.html load nothing from other sites.
- **Code health backlog (project review, Dec 23; owner: "put it on a list for now").** Done from the same review: seeded tests + CI
  (v1.114.2), CLAUDE.md + CHANGELOG.md, the ui.js split (v1.114.3). Still open, most useful first:
  - ~~**Realm rules out of combat.js**~~ **Done** (v1.114.4–v1.114.9, owner Dec 24, seven PRs merged by Claude, #185–#191):
    the fight recorder, then `MD.combat.rule` points for hits, enemy attacks, the fight step, spawn/victory/defeat and the
    abilities, and `MD.combat.activity` for dungeons, Tower, Grail War and Simulated Run (CHANGELOG feature log,
    ARCHITECTURE.md §7). Left on purpose: `estimate` (one rough term per realm). Open idea: rules for `estimate` too, once
    the odds model is checked against the calibration data (each term interacts with the others).
  - **Flaky check:** `node tests/mechanics.js --seed=1000` fails "Glass Archmage: abilities echo ~30%" with 35/200 (also on main
    before the combat refactor). From a fresh game 60 seeds give 47–80, so the state left by earlier sections lowers it: look at
    what blocks the echo there (or start the check from a fresh game).
  - **Game loop registry:** `MD.loop.simulate` calls ~45 tick functions by name; a registered list would stop a new system from
    being forgotten or ticked out of order.
  - **tests/mechanics.js** (470 KB, one shared state, long lines): split by system like the UI, each part starting from a fresh game.
  - **A rotating daily backup** of each save slot: today the backup is the save from one autosave ago (30 s), so a logic bug that
    writes bad but readable data reaches the backup too.
  - **Admin clock only when admin is on:** admin.js replaces `window.Date` for every player on every boot.
  - **Watch localStorage size:** a 19-hour save is ~130 KB; 3 slots with backups plus up to 15 admin snapshots share ~5 MB.
  - **Design:** play a fresh save for two hours as a new player before more systems, and get a few hours of real play from
    2–3 people (balance so far comes from the bots and the odds model).
- **Open loose ends:** the
  research Constellation/Network views are hidden pending a rework · balance past Re:Zero is odds-model tuned and **needs
  real-play feedback** (curve smoothed in v1.39.0); the Rift curve and Dragon Factor amounts are odds-model estimates too.
- **Known limitations:** passives all apply at once (intended, no passive slot cap) · the odds model reads realm rules from
  the realm you are *in*, so a duplicate's estimate for another realm misses that realm's rule (small; live calibration
  covers offline play in your own zone).

## Tests and tools
- `node tests/mechanics.js` — data integrity, every system's rules, realm checklist, save migrations (fast).
- `node tests/browser.js <shots-dir>` — Playwright: every main control, every realm travel check, phone layout (≈8 min).
- `node tests/sim.js` — headless bot: pacing, offline, save round-trip (≈8 min).
- `node tests/cloud.js` — Google Drive cloud save against mocks.
- `node tests/balance.js [hours]` — the balance bot (same as the Balance lab page); 1 hour is a smoke test.
- `node tests/fights.js` — the fight recorder (≈1 min, worker threads): every enemy of every realm with three builds (max preset,
  the 9-hour bot, a fresh slime), every raid phase, the dungeons, Tower, Simulated Run, Grail War, the combat codes and ten minutes
  of each bot save, with fixed dice; every step is hashed and compared with `tests/fights.golden.json`. A refactor must match;
  an intended change re-records (`--record`). `--only=<regex>`, `--dump=<dir>` (full traces to diff), `--list`.
- Every runner takes `--seed=N` (or `TEST_SEED=N`): `Math.random` is seeded (tests/seed.js), the seed is printed at the start and a failed run prints the command to replay it. Checks that compare numbers run their spawns inside `still(f[, v])` (tests/mechanics.js) so no chance event (Named Monster, Rare Find, ambush) changes them. Browser runs use real time, so a seed makes them close to repeatable, not exact.
- GitHub Actions (`.github/workflows/tests.yml`) runs every suite on each pull request and push to main, with a new seed each time.
- Bump `MD.VERSION` (scripts/core.js) with every merged change to the game and add a line to the version history in CHANGELOG.md (a test checks it); tooling- or docs-only changes need no bump (CLAUDE.md).
- Tuning: Great Sage's odds model (`MD.combat.estimate`, ratio time-to-kill / time-to-die) against the end-of-Fate reference
  build (homunculus 5.2, Heracles 13, Angra Mainyu 36); see the balance pass (v1.39.0) for the current curve.

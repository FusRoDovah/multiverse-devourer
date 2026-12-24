# CLAUDE.md — Multiverse Devourer

A browser idle RPG (an unofficial, non-commercial fan game): you start as a slime with Predator and Great Sage and devour
your way across 32 realms, each a tribute to a series. Owner: FusRoDovah. Claude writes almost all code, text and docs;
the owner decides direction, reviews and merges. Read **ARCHITECTURE.md** (structure, save schema, how systems talk) before
changing code; **CHECKPOINT.md** has the status and open ideas; **CHANGELOG.md** has every version and the feature log.

## Hard constraints
- **No build, no server, runs from `file://`.** Double-clicking `index.html` must work. Classic `<script>` files sharing
  `window.MD` (ES modules are blocked on `file://`); load order in `index.html` is the dependency order.
- **No third-party requests** from the game, the wiki or the privacy page (fonts are local). Google sign-in loads only when the
  player turns on cloud save. Nothing about the player or the save is ever sent to an AI.
- **Old saves always load.** Adding a state field: default-fill it. Renaming or removing one: a migration in `state.js`.
  Decide for every new field whether reincarnation resets, keeps or forfeits it (see the checklist below).
- **Logic modules never touch the DOM**; they change state and emit on `MD.bus`. Derived stats come only from `stats.js`.
- **Realm rules do not go into combat.js.** A realm's combat rule registers from its own script with
  `MD.combat.rule(point, order, id, fn)` (an activity with `MD.combat.activity`); ARCHITECTURE.md §7 lists the points and
  orders. Only `estimate` (Great Sage's odds model) gets a rough term per realm.
- **The UI is `scripts/ui/`** (core.js, actions.js, widgets.js, `panels/<tab>.js`). Files share helpers through `MD.ui.kit`:
  destructure what you use from earlier files at the top, add names other files need to the `Object.assign(K, …)` at the end,
  and read a later file's name as `K.name` inside a function. Keep each panel in its own file (ARCHITECTURE.md §5).
- **Original work only.** Lore follows the source material, but art (pixel emblems), jokes and parodies are original; never copy
  a series' text, characters' artwork or signature designs. Credits for every realm (see the checklist).
- **The repo is public**, CODES.md included: secrets (lore codes, reward codes) are stored only as hashes.

## Workflow
- **Never push to main.** One branch per batch, pushed by Claude. Give the PR title and the PR description in **copyable code
  blocks** (owner, Dec 7). The owner merges via the compare link, or asks Claude to: then open the PR, wait until all three CI
  checks pass, and merge it.
- **Every merged change that touches the game:** bump `MD.VERSION` and `MD.VERSION_DATE` in `scripts/core.js` (minor: content,
  patch: fixes) and add a `- **vX.Y.Z** (date) — …` line to the version history in CHANGELOG.md (a test checks it). If `main`
  took your version meanwhile, merge `main` and take the next one. Tooling- or docs-only changes need no bump.
- **Docs after each batch:** ARCHITECTURE.md (files, schema, engine rules), CHECKPOINT.md (status, ideas done or added),
  CHANGELOG.md (version line; a feature-log section for a bigger batch), README.md (credits, player-facing notes).
- The working tree uses CRLF (`core.autocrlf=true`); the repo stores LF. Edit with tools that keep line endings.

## Tests
- `npm test` runs everything; `node tests/mechanics.js` (seconds) is the one to run after every change.
  `test:sim` (pacing bot), `test:balance` (balance bot), `test:browser` and `test:cloud` (Playwright; `npm run setup` once).
- **Fight recorder** (`node tests/fights.js`, about a minute): thousands of fights with fixed dice, compared number for number with
  `tests/fights.golden.json`. A **refactor** must match it without re-recording. A change to combat, enemies, abilities or other
  numbers **on purpose** makes groups differ: check that only the expected groups changed, re-record (`--record`) and say so in
  the PR. A new realm is not in the recording yet (`NEW`): re-record. `--only=<regex>` and `--dump=<dir>` find the first difference.
  Record and compare on **Node 24** (CI's fights job uses it): other V8 versions round `Math.pow` differently in the last digit.
- **CI:** `.github/workflows/tests.yml` runs every suite on each pull request and push to main. A red check means a real break.
- **Seeds:** every runner seeds `Math.random` (`tests/seed.js`); the seed is printed and a failed run prints the replay command
  (`--seed=N`). New checks must pass for **any** seed: a check that compares numbers runs its spawns/rolls inside
  `still(f[, v])` (tests/mechanics.js) so no chance event (Named Monster, Rare Find, ambush) changes them. Before adding many
  random-touching checks, sweep a few hundred seeds.
- **Browser tests wait for conditions, not fixed times** (`waitForSelector` / `waitForFunction`): the UI redraws every 200 ms and
  CI machines are slower than the owner's PC.
- Realm rules are tested: the "realm checklist" tests fail until a new realm has everything listed below.

## Owner preferences (standing)
- **Desktop first.** Design and polish for desktop; the phone layout only has to stay usable (no horizontal overflow).
- **Lore follows the source material** — research it before writing a realm. Passives have no slot cap. The duplicate
  economy fix stays reverted.
- **Every realm follows the checklist below**; slot kinds only train the slotted ability; reincarnation stays consistent with
  new content (decide reset/keep for every new state field and say so in the Reincarnation tab).

## New-realm checklist (standing rule, enforced by tests/mechanics.js)
Every realm — existing and future — must ship with **at least**: 2 raids · 1 dungeon · 1 secret zone · 2 material upgrades ·
1 realm repeatable research (`repeatable` + `realm` tag, effect via `modsPer`) · 1 one-time realm research (`realm` tag or a
`needs: realm` requirement) · 1 craftable gear recipe · 1 cross-realm synergy using one of its skills (`MD.data.synergies`, `mods`) ·
a Worldline Theory minor step for a main realm (chain worldLine6…13; tested) · ≥1 skill evolution of one of its skills. The dungeon has a deep secret (floor 40/50) **and** a floor-100 secret (`deep`); ≥1 technology project uses the realm. The "realm
checklist" tests fail until all of it exists.
Also for every new realm/system:
- **Slots:** a new slot kind (like Stand, Servant, Hero) must only train/level the ability that is *in the slot*: kills train
  passives through `MD.abilities.passiveTrains(id)`; add the kind there and to the generic "slot rule" test.
- **Reincarnation:** decide for every new state field whether it resets, is kept or is forfeited (prestige.js), warn in the
  confirm dialog about held materials/currencies, and add new automation research to `AUTOMATION_RESEARCH` (Akashic I).
- **Gear crafting:** realm gear (`realm` tag) with recipes discovered in the realm; realm materials as trade goods
  (data/trade.js `goods`) and kitchen ingredients where it fits.
- **Raids** travel to their realm on entry (like dungeons); add the realm to `realmOrder`, caravan routes and the Overview.
- **Secret realms:** every achievement of a secret realm gets `secret: true` and `realm: id` (it stays in its category; tested,
  including a guard that no visible achievement names a secret realm's boss, raid or dungeon); its dungeon is ??? until the realm opens;
  its research (`realm` tag or realm requirement: `MD.sage.spoiler`) and Technology projects (`MD.tech.spoiler`) are ??? too
  (`MD.realms.secretHidden(id)`; tested with a guard that no visible research/tech text names a secret realm).
- **Credits:** add the realm's series and its creators to `data/credits.js` (research them) **and** to the Credits list in README.md
  (secret realms in the spoiler block). Tests fail otherwise. The in-game Credits dialog reads the data file.
- **Infinite Tower:** give a new (non-secret) realm `towerFrom` (e.g. 100+) so existing floors do not change.

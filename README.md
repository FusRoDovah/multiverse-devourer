# Multiverse Devourer

A browser idle RPG. You start as a slime with two unique skills — **Predator** and **Great Sage** — and
devour your way to power, one absorbed ability at a time.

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
All phases (0–5, including the Tensura overhaul) are complete: core game, progression (evolution, archetypes, ability modes, synergies), KonoSuba, Overlord, Re:Zero, JoJo and Fate realms, the Stand slot, roguelike dungeons, the Infinite Tower, reincarnation (prestige), the town of Tempest with named allies, achievements and titles, equipment, crafting, raids, duplicates, guild quests and the Veldora questline. Fate/stay night with a Servant slot (Noble Phantasms, Command Seals, class affinity). Every realm has a secret zone and two raids; up to 5 duplicates. See `CHECKPOINT.md` for what is implemented and what is next,
and `ARCHITECTURE.md` for how the code is organised.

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

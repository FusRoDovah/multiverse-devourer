# Multiverse Devourer

A browser idle RPG. You start as a slime with two unique skills — **Predator** and **Great Sage** — and
devour your way to power, one absorbed ability at a time.

## Play
Double-click `index.html`. No install, no server, no build. Progress saves in your browser.

## Controls
- Combat runs automatically. Cast loadout abilities with the slot buttons or keys **1–3**.
- **F** — Focus Analysis (spend mana to study the current enemy faster).
- Toggle auto-absorb, and later auto-cast / auto-advance, in the Combat tab.
- Settings: save, export/import, reset, number format.

## Status
Phase 1 (playable core) is complete. See `CHECKPOINT.md` for what is implemented and what is next,
and `ARCHITECTURE.md` for how the code is organised.

## Tests (optional, need Node.js)
- `node tests/sim.js 120` — headless checks + a 2-hour pacing simulation.
- `node tests/browser.js` — real-browser test (needs the `playwright` package).

# Development Checkpoint — end of Phase 1

Paste this file (plus ARCHITECTURE.md) into a new conversation to continue without losing structure.

## Completed
- **Phase 0** — architecture in `ARCHITECTURE.md` (file layout, state schema v1, loop, save, ability and realm architecture).
- **Phase 1: Playable Core** — all completion criteria met and tested:
  start game · generate resources · fight · gain rewards · acquire abilities · save · reload · offline rewards.

## What exists
| System | File | Notes |
|---|---|---|
| Namespace, bus, number format | `scripts/core.js` | `MD.fmt` suffixes → aa/ab… → scientific; `MD.num.safe` guards NaN/∞ |
| State schema, sanitize, migrations | `scripts/state.js` | `SAVE_VERSION = 1`; `fillDefaults` makes added fields save-compatible |
| Derived stats | `scripts/stats.js` | only place stats are computed; call `MD.stats.invalidate()` after any source changes |
| Resources, upgrades, items, XP | `scripts/resources.js` | essence/research on `state.resources`; mana is `state.player.mana` (capped) |
| Abilities | `scripts/abilities.js` | acquire, levels (essence), mastery 0–10 (real effect: power), 3-slot loadout, auto-cast flags |
| Predator | `scripts/predator.js` | conditions: `analysis`, `predatorLevel`, `killingBlow`, `never`; mana cost; materials; decode at N absorbs |
| Great Sage | `scripts/sage.js` | analysis tiers 25/50/75/100; research (one active); advice; odds (Sage Lv2+) |
| Combat | `scripts/combat.js` | real-time, 0.1s steps; statuses; telegraphed charges; enrage; aura; regen; reform; potions; auto-cast AI; zone/boss progression; `estimate()` |
| Save | `scripts/saveManager.js` | main + backup + corrupt slots, base64 export/import, reset |
| Offline | `scripts/offline.js` | 8h cap (12h researched), passive 100%, combat 50% (75%), no bosses/absorbs away |
| Loop | `scripts/gameLoop.js` | one guarded `setInterval`; gaps >5s → offline model at 100% |
| UI | `scripts/ui.js` | delegated `data-action`/`data-change`/`data-can`; panels rebuild on dirty, live values 5×/s |

Content: 1 realm (Jura Forest, 5 zones, 2 bosses), 12 enemies, 16 abilities (2 unique + 14 absorbable),
11 upgrades, 6 items, 9 research projects.

## Key mechanics to preserve
- Abilities come **only** from Predator absorption + Great Sage decoding. Materials come only from absorption.
- Enemy mechanics are trait objects in data (`evasion, onHit, charge, enrage, aura, regen, firstStrike, reform`); new realms add data first, code only for genuinely new rules.
- `affinity` is a damage multiplier map (0 immune, <1 resist, >1 weak). Player resistances are `stats.resist[element]` (fraction reduced, cap 80%).
- Damage formula: `raw² / (raw + defence)` × affinity × crit × 0.9–1.1 × (1.1 at 100% analysis).
- Active-play benefits: manual casts give 2× mastery; Focus Analysis; timing interrupts/dodges on telegraphs (auto-cast only does this after *Combat Prediction*).
- Automation is earned through research: Auto-Cast → Auto-Advance (+ auto-boss when Sage projects a win) → Combat Prediction.

## Balance snapshot (from `node tests/sim.js 300`, simple bot)
Zone 4 reached ~13 min · Dire Wolf Leader ~90 min · Flame Spirit + Black Flame ~150 min · 0–2 deaths with a sensible bot.
The Wolf Territory stretch is the main grind wall: income growth flattens because upgrades are linear with exponential costs.
Phase 2 should add multiplicative growth (evolution, synergies, milestone multipliers) rather than cheaper upgrades.

## Known issues / limitations
- Synergy bonuses and ability evolution branches are displayed but **not implemented** (labelled in UI).
- Evolution, Tower, Prestige tabs are honest "not implemented" pages.
- Other realms are listed but cannot be entered.
- Offline combat is an estimate (Great Sage odds model), not a replay.
- Passive abilities all apply at once (no passive slot limit yet) — revisit in Phase 2 balance.
- Number type is double; fine until ~1e300.

## Next phase (Phase 2: Progression)
1. Ability evolution branches with trade-offs (data: `evolutionBranches` → objects with conditions/costs/effects).
2. Species evolution + archetypes (Devourer, Chronarch, Arcane Sovereign, Adaptive Chimera, Realm Architect) using Evolution Points (`state.resources.evoPoints` already reserved).
3. Synergies discovered by Great Sage (pairs in `synergies` arrays become real effects).
4. Unique-skill evolution chains (required by the project owner):
   - **Great Sage → Raphael → Ciel**
   - **Predator → Gluttony → Beelzebuth → Azathoth**
   Each stage should be a real power step with its own conditions (e.g. Sage level/analysis milestones; Predator level/absorption milestones, boss absorptions), and later stages may be gated by later realms or prestige.
5. Economy pass: multiplicative growth sources, passive slot limits, more automation.
Schema additions planned: `state.evolution = { species, archetypes:{}, choices:{} }`, `state.abilities[id].branch`.

## Tests
- `node tests/sim.js [minutes]` — data integrity, costs, save round-trip, sanitising, offline caps, absorb rules, pacing sim.
- `node tests/browser.js [shotDir]` — Playwright: real clicks for every main control, persistence, offline modal, import/export, reset confirmation, phone layout, no runtime errors.

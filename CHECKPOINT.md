# Development Checkpoint — end of Phase 2

Paste this file (plus ARCHITECTURE.md) into a new conversation to continue without losing structure.

## Phases
0 Architecture ✅ · 1 Playable core ✅ · **2 Progression ✅** · 3 Realms · 4 Endgame · 5 Polish

## Phase 2 — what was added
| System | Where | Notes |
|---|---|---|
| Evolution Points | `scripts/evolution.js` `claimAll()` | one-time claims: zone clears (1), bosses (4/5), every 5 levels, every 5 Predator / 3 Sage levels, mastery 10, synergies (1). Retroactive for old saves. |
| Species | `MD.data.species` | Slime → Demon Slime (5 EP) → Demon Lord Seed (10 EP, 4th loadout slot) → True Demon Lord 🔒P3 → Spiritual Lifeform 🔒P4 |
| Unique chains | `MD.data.uniques` | **Great Sage → Raphael (6 EP) → Ciel 🔒** · **Predator → Gluttony (6 EP) → Beelzebuth 🔒 → Azathoth 🔒**. Raphael: analysis ×2, research ×1.5, 2 research slots, auto Focus, +20% vs analysed. Gluttony: cheaper absorbs, +materials, decode −1, Devour execute. |
| Archetypes | `MD.data.archetypes` | Devourer, Chronarch, Arcane Sovereign, Adaptive Chimera, Realm Architect. 5 nodes each (1/2/2/3/4 EP), gated by playstyle attunement; nodes 4–5 need Demon Slime; capstones carry trade-offs. Hybrid titles. Partial respec per track (Essence, ×3 each time). |
| Ability branches | `MD.data.branches` | 11 abilities × 2 mutually exclusive branches (mastery + usage reqs: kills, interrupts/dodges, manual casts). Revert costs Essence (×2 each time). |
| Synergies | `MD.data.synergies` | 7 pairs discovered by Great Sage (Sage Lv3 + combined mastery; Raphael skips mastery). Real effects in combat/stats. |
| Economy | `stats.js` | Essence upgrades ×1.25 effect at Lv 10/25/50/100/200/400 (fixes the Phase 1 plateau). Zone threat ×1/3/8/18/36. |
| Automation | `data/upgrades.js`, `scripts/automation.js` | Automated Synthesis, Research Scheduling (queue 3), Auto-Upgrade (per-upgrade toggles). |
| Save v2 | `state.js` MIGRATIONS[1] | `research.active` → `research.slots[]` + `queue[]`; new `evolution`, `automation`, ability counters. |

## Balance snapshot (`node tests/sim.js 180`, bot that uses every system)
Wolf Leader ~57 min · Flame Spirit ~118 min · bot ends with ~12 nodes across 5 tracks and 6 branches — not everything, so choices matter.
A player who ignores evolution stalls in Wolf Territory (intended: Phase 2 systems are the main growth source).

## Known issues / limitations
- Ciel, Beelzebuth, Azathoth, True Demon Lord, Spiritual Lifeform are visible but locked behind Phase 3/4 content.
- Passive abilities still all apply at once (no passive slot cap).
- Offline combat estimate ignores branch/synergy special effects (uses base damage model).
- Tower and Prestige tabs are honest "not implemented" pages; other realms listed but not enterable.

## Next phase (Phase 3: Realms)
1. `scripts/realms.js` — realm unlock conditions (Spirit Core for KonoSuba), travel between realms, per-realm modifiers.
2. KonoSuba (luck/chaos, Steal, Explosion), Overlord (preparation, tiered magic, resist checks), Re:Zero (encounter learning from defeats), JoJo (stand rules, The World with real counters).
3. Hook locked evolutions: True Demon Lord (Harvest Festival), Beelzebuth (Overlord), Ciel (Re:Zero, + Phase 4 prestige).
4. Earlier realms stay useful: rare drops, secret encounters, cross-realm synergies.

## Tests
- `npm run test:sim` — data integrity, Phase 2 mechanics (branches, respec refunds, one-time EP), save round-trip, offline, pacing.
- `npm run test:browser` — every main control incl. evolution, species, branch choice, respec, v1-save migration, phone layout.

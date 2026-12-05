# Codes

Enter codes in **Settings → Code**. They are not case-sensitive, and spaces or underscores work in place of dashes
(`good grief` = `GOOD-GRIEF`). A wrong code does nothing.

Fun codes never skip progress: they are cosmetic or only show extra information, and they do not change your stats.
Once redeemed, a fun code appears in **Settings → Code → Your codes** with an on/off switch, and it is saved with your game.

## Fun codes

| Code | Name | Effect |
|---|---|---|
| `EXPLOSION` | 💥 Explosion! | Your critical hits shout **"EXPLOSION!"** in the combat log and light up the background (at most once every 4 seconds). |
| `GOOD-GRIEF` | 😑 Good Grief | A deadpan inner monologue comments on some of your victories (about 1 in 7), Saiki-style. |
| `NOKOTAN` | 🦌 Everything Is a Deer | Every enemy is shown as a deer on the combat card. The Deer Club approves. |
| `ARISE` | 🌑 Roll Call | Your shadow soldiers call out their numbers in the combat log ("Shadow #17, reporting!"), and your named shadows bow before they strike. Needs the Shadow Army from Solo Leveling to show anything. |
| `I-AM-ATOMIC` | ☢ I Am Atomic | The **next** boss you defeat gets a dramatic finale. It fires once; switch the code off and on again to arm it once more. |
| `STATS-NERD` | ⚙ Stats Nerd | The enemy card shows Great Sage's raw odds: **TTK** (your time to kill it), **TTD** (its time to kill you) and their ratio. These are the numbers the game is balanced with, so they are great for feedback. |
| `SPEEDRUN` | ⏱ Speedrun | A **Speedrun** card on the Overview: your playtime and your splits — the first time you reached each realm, cleared each raid, and each reincarnation. Splits are recorded from the start of every save even while the code is off; anything reached before splits existed shows as "before tracking". Playtime counts only while the game runs (offline time is excluded). |

## Special codes

| Code | Effect |
|---|---|
| `RIMURU-TEMPEST` | **Admin mode.** Adds the 🛠 Admin tab: resources, items, abilities, gear, research, realms, raids, species and unique tiers, heal/kill, god mode, game speed ×1–×10, time skip and a raw save editor. The save is marked as admin-used (it stays marked). Settings has a button to remove access again. |
| `GREAT-SAGE-LAB` | **Experimental features.** Unlocks a switch in Settings → Code that shows work-in-progress features: the research **Constellation** and **Network** views, and the **Google Drive cloud save**. |

## For developers

- Fun codes: `MD.data.codes` and `MD.codes` in `scripts/codes.js` (`redeem`, `on`, `toggle`, effect hooks).
  State: `settings.codes = { codeId: on }` (a key means redeemed) and `splits = { key: playtime }`.
- Special codes: `scripts/admin.js` (`MD.admin.unlock`, `MD.admin.unlockLab`).
- When you add a code, add it here as well.

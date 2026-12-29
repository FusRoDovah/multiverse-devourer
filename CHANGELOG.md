# Changelog — Multiverse Devourer

Every version and the feature log, moved out of CHECKPOINT.md (2026-12-23) so that file stays short. Status, ideas and what is next:
CHECKPOINT.md. Standing rules: CLAUDE.md. Sections: version history → feature log (newest first) → early phases.

## Version history
The game version (`MD.VERSION` in scripts/core.js) is shown in the bottom-right corner and in Settings → Save. Bump it with every
merged change — minor for content, patch for fixes — and add a line here (a test checks that this list has the current one).
- **v1.92.3** (2026-12-08) — **Passive parts of active skills are marked** (owner). 149 skills have an active and a passive; the passive always applies and, like every working passive, trains mastery from each kill even when the skill is never cast (rule unchanged). Ability cards now show "Active + Passive" chips and a ◈ Passive divider in the effects list saying when it applies (slotted or not; Stands while summoned; hero powers train only in the Hero slot). The wiki's Passive card says the same.
- **v1.92.4** (2026-12-08) — **Noko Shikanoko is invincible unless Calmed** (owner). The Nokotan raid boss (`crackerOnly`) takes no damage unless she is eating a Deer Cracker; damage by any other route is undone each step. Every `unstoppable` enemy now ignores all crowd control (stun, slow, time stop, freeze, fear, swallow, exhaust, blind, disarm, weaken, flatten, overheat). Casting Serious Punch on her while she is Calmed breaks the cracker: she takes no damage and the player dies outright (new secret achievement "You Broke Her Cracker"). The odds estimate and the Sage reflect this.
- **v1.92.5** (2026-12-08) — **Flatten works on unstoppable enemies again** (owner). v1.92.4 made every `unstoppable` enemy immune to Flattened; now only Noko Shikanoko is. Other unstoppable enemies take Flatten stacks and the two-dimensional burst as before (still no stun, as before). Also fixed a rare flake in the HARDCORE-SLIME test (a Rare Finds spawn could change the HP).
- **v1.93.0** (2026-12-08) — **Lore-accurate Flatten** (owner). X's Fingertip Dimension now runs on Trust, as in To Be Hero X. Stacks needed for two-dimensional go from 10 at 0 Trust to 1 at full Trust (one snap). The erase line for non-bosses goes from 30% HP to 100% (full Trust: one snap deletes any normal enemy); the boss burst from 6% to 15% of max HP. Two-dimensional is its own state instead of a stun: a drawing cannot act for 2 s (0 Trust) to 3 s (full Trust); it is not crowd control, so unstoppable enemies are flat too (their wind-up is paused, not cancelled). Noko Shikanoko still cannot be Flattened. Ability card text updated.
- **v1.94.0** (2026-12-08) — **New UI (experimental)** (owner). Settings → Code → "Show new UI" (shown once Experimental features are on; `state.settings.newUI`). scripts/nav.js groups the 17 tabs into 7 general tabs (`MD.nav.groups`: Combat · Character · Growth · World · Nation · Records · Settings). The group bar sits above the old tab row, which then shows only that group's sections (hidden for one-section groups); each group reopens its last section (`settings.navLast`); locks and badge dots roll up to the group. The old tab buttons stay, so `U.setTab` and all jumps work unchanged. On phones (≤760px) a ☰ bar (location + ⚔ Combat) replaces both rows, and a sidebar with every section opens with ☰ or a swipe right from the left edge (24px) or on the bar, closes with a swipe left, the backdrop or Esc. Off: the page is exactly as before. Browser tests cover both layouts.
- **v1.95.0** (2026-12-08) — **General tabs are the main UI; Legacy UI toggle** (owner). The v1.94.0 experimental UI is now the default for everyone (the "Show new UI" switch is gone). Settings → Preferences → "Legacy UI" (`state.settings.legacyUI`, off by default) brings back the classic row of 17 tabs. The phone ☰ bar and swipe sidebar are always there: with the general tabs they replace both tab rows, in Legacy UI the classic tab row stays under the bar. Arrow keys move between general tabs (and between tabs in Legacy UI). Browser tests reach other groups' tabs through their group button (`clickTab`), and cover both UIs on desktop and phone.
- **v1.95.1** (2026-12-08) — **Secret skill evolution no longer previewed** (owner). Star Platinum's card showed its evolution "Star Platinum: The World" (the Cairo Underground floor 100 secret, `secretOnly`). Ability cards now leave out evolutions that only a dungeon secret grants; normal and Stand Arrow evolutions are still shown. Browser test added.
- **v1.95.2** (2026-12-09) — **Balance pass: raid keys you can actually craft** (owner asked for a full pass). A bot played a fresh save through every realm (44.4 h to Akashic on v1.95.1, 31.5 h after). The stalls were raid keys, not fights: from Chainsaw Man on, gate keys cost 8–37,000 hours of Essence income (only chests gave them), and Auto-Upgrade spent every Essence each second so even cheap keys waited hours. 53 key recipes repriced to ≈0.75 h (first raid) / ≈1.5 h (gate raid) of income at that point; `MD.automation.keyReserve()` keeps Auto-Upgrade from spending a pending first-clear key's Essence once its materials are in hand. See the feature log.
- **v1.95.3** (2026-12-12) — **Great Sage keeps its bestiary levels on reincarnation** (owner). Analysis gives Great Sage 0.5 XP per point, and the bestiary is never reset, so after a reincarnation a fully analysed bestiary could not give those levels back: the Sage was stuck near level 1 (or its Echo level). `MD.sage.recall()` now sets the Sage to at least the level its analysed entries are worth (Σ analysis × 0.5 XP) on reincarnation, and on load for saves that reincarnated before this fix. Never lowers a level; Great Sage's Echo still sets the floor; research XP is still earned again each life.
- **v1.95.4** (2026-12-12) — **Backlog bug pass** (owner). (1) Combat tab: a manual **Absorb** button (key B) eats the last defeated enemy Predator did not absorb (auto-absorb off or not enough mana); `MD.combat.absorbCorpse()`, `rt.corpse`. (2) Ability cards no longer show both a "passive" category chip and the "Passive" kind chip. (3) Effect labels for `styleGainPct`, `styleDecayPct`, `hardDmgReduce` and 14 other passive/gear keys that were shown raw or not at all (MOD_LABELS). (4) Every ULTRAKILL weapon (and the Knuckleblaster) earns `ultrakillConfig.weaponStyle` (20) extra Style per cast, not cut by the repeat penalty. (5) Automaton Core, Black Tide Hunger and Void Hunger used `n:` instead of `req:` in their absorb grants and could never be decoded; fixed, and `MD.predator.reconcile()` on load grants what a save already earned (stored absorptions, copy skills of enemies analysed to 100% before the copy existed; `MD.sage.copyCheck`). A repeat raid clear grants a missing raid-exclusive ability. (6) Trade Caravans: return goods are bought at the full exchange value (no cap at the outbound capacity, which made 300 Blood Vials come back as 300 Hipokute); the form shows the exchange rate and the Essence change (`MD.caravans.rate`). (7) `<select>`s with unchanged options are kept across panel redraws (the ULTRAKILL difficulty dropdown closed itself). (8) The Style meter resets on every zone or realm change. (9) Auto-cast against barrier units in every realm: skills whose single hit reaches the barrier's multiplier are cast (`MD.combat.breaksBarrier`), weaker damage skills wait; before, only Explosion was ever cast into a barrier. (10) Research check: the projects of 34 later realms needed Great Sage Lv 18–30, but the balance bot had Lv 17 at the end of the main realms (48 h); realm projects now need at most Lv 16 (`MD.sage.REALM_SAGE_CAP`, `sageReq`), World Lines unchanged. (11) Loot Ledger: "expected" now counts the luck re-roll of failed drops (`MD.equipment.luckExpected`); it under-counted by up to ~22% at high luck, so the Ledger called you luckier than you were. (12) Caravans, owner follow-up: research **Trade Logistics** (repeatable, needs Market District 1: +25% caravan capacity per level, stat `caravanCapPct`) and **Trade Network** (needs Market District 3: +1 caravan, stat `caravanSlots`); the market board sorts by route, best sell price, cheapest buy price or best exchange rate (`U.caravan.sort`, the route dropdown follows), and a click on a market row picks that route.
- **v1.95.5** (2026-12-12) — **Balance pass 2: skill levels you can actually buy** (owner asked the bot to stop ignoring realm mechanics and to check skill costs and power scaling). Skill level prices were set per realm, not per player income: a Lv2 cost 7.7 h of income on arrival at One Punch Man, 31 h at Youjo, 1,400 h at Solo Leveling, 200,000 h at Frieren and 100M h at The Space Between, so at the end game 62 of 127 levelable skills needed over 100 h for their next level. Rebased every skill's `upgrade.base` (≈190 entries in 23 data files) so Lv2 costs ≈0.3 h of income where the skill is found; growth and max level unchanged. Same save, 10 game hours, old vs new prices: 6 vs 9 new main realms. See the feature log.
- **v1.95.6** (2026-12-12) — **Realm unlock items count once found** (owner, from balance pass 2). After a reincarnation KonoSuba needs a Spirit Core again, and the kitchen, Spirit Resonance or crafting could use it up before Ifrit fell, leaving the realm locked with no hint. Now any item a realm unlock asks for (Spirit Core, Deer Cracker, Cream Puff, Coffee Jelly, Strawberry Milk, Marksman Coin, Astral Ticket, Blank Diary) is "attuned" the moment it is picked up while that realm is locked (`MD.realms.attune()`, `state.realm.attuned`, also on `items:changed`); spending it later no longer matters. The requirement reads "(found this life)". Cleared on reincarnation like the rest of `state.realm`. Tests added.
- **v1.96.0** (2026-12-12) — **Balance lab** (owner: "let a bot rerun it with an own webpage", linked from the Admin tab). `lab.html` runs the balance-pass bot in the browser on its own copy of the game (fake clock, no storage, so the real save is never touched): pick game hours, reincarnation on/off, fresh save or a pasted one; live status with what the next realm waits on, a realm timeline chart, a realm table, compare with an earlier report (.json), downloads (Markdown summary with everything incl. save codes, report JSON, all save codes). The bot is `scripts/balancebot.js`, shared with `node tests/balance.js [hours]` (new `npm run test:balance`, 1 game hour smoke test). See the feature log.
- **v1.97.0** (2026-12-12) — **Balance overhaul: threat curve, TenSura ranks, regen cap, real multipliers** (owner approved the plan from balance pass 2). (1) Threat curve (`scripts/threat.js`): above zone level ×150 enemy HP and ATK get an extra factor that grows with the level (zone enemies HP ^2.0 / ATK ^0.75 up to ×4000, flatter after; raid enemies ^1.6 / ^0.8; zone bosses up to 3× HP); kill Essence/XP ×1.25. Frontier fights take a few tenths of a second to a few seconds instead of 0.001 s. (2) Threat is shown as a TenSura rank and EP ("Rank S (Disaster) · EP 2.4M") everywhere a "threat ×N" was: zones, raids, dungeons, tower, Grail War, duplicates, the enemy card, the wiki. (3) Regen capped at 5% of max HP per second (was up to 40%). (4) Meal and archetype ATK/HP/DEF are separate multipliers. (5) Realm material upgrades: caps ×4 (lifesteal ×2), cost growth lowered so the last level stays affordable. (6) Ability cost rework: mana costs ×(1 + (max mana − 500) / 4000). (7) Unreasonably Lucky needs 500 luck. See the feature log.
- **v1.97.1** (2026-12-12) — **Rare Finds: Consume 1 / 10 / All** (owner). Every edible find (Walking Mushroom, Shion's Bento, Coffee Jelly) in Inventory → Rare Finds now has Consume 1, Consume 10 (needs 10 held) and Consume All buttons next to its count. `MD.rareFinds.eat(id, n)` eats up to n at once with one log line: mushrooms add +1% each, Coffee Jelly time stacks, bentos roll 50/50 each (any good one gives the ATK buff, any bad one the poison).
- **v1.98.0** (2026-12-12) — **Backlog quick wins** (owner). (1) **Equipped bar on every Abilities sub-tab**: Stands, Servants, Heroes, Arsenal, Synergies and Fusions show the loadout slots, Stand/Hero/Servant/Arm, one-click preset chips, "+ Save current" and "Manage…" (`PANELS.abilities.equippedBar()`). (2) **Dungeon runs per dungeon**: `state.dungeons.runsBy[id]` (counted from v1.98.0; the total stays in `runs` and is shown under the list, with a note when older runs were not split). (3) **Reincarnation text spoiler protection**: every keep/lose line that names a realm, its people or its mechanics shows only once that realm was reached in any life (`MD.realms.reached(id)`, lifetime `stats.realmsReached`, backfilled for old saves from unlocked realms and zone kills); hidden lines are summed up as "…and N more things from worlds you have not reached yet". (4) **Flavour text out of the main view**: realm, zone, raid and dungeon descriptions sit in a closed 📜 Lore details panel (`loreBox`, open state kept by data-dk); on the Combat tab the zone description and Great Sage's enemy description moved to tooltips (ⓘ). (5) **Stomach Expansion** goes to Lv 25: Lv 6–25 are the Bottomless tier (+10% materials, +2% Essence each; its own price curve from 100 M to about 20 T Essence; `upgrade.beyond`, `MD.resources.upgradeRaw`). (6) **Realm material upgrades have no level cap**: past the old cap (40–80) the scaling keys (ATK/HP/DEF/mana %, damage, Essence, XP, materials, NP, Stand and shadow power, analysis, mastery, crit damage…) keep growing on the same price curve; evasion, speed, cooldown, regen, luck, enemy ATK reduction and other bounded keys stop at the old cap, and an upgrade with only bounded keys keeps its cap (`MD.uncapUpgrades()` in data/upgrades.js, run by resources.js and the wiki).
- **v1.98.1** (2026-12-12) — **Full loadout on every Abilities sub-tab** (owner). The compact equipped bar from v1.98.0 is replaced by the real thing: Stands, Servants, Heroes, Arsenal, Synergies and Fusions show the same Loadout presets card and Loadout slots (with Remove) as the Abilities sub-tab (`PANELS.abilities.loadoutBlock()`); the Loadout heading also names the slotted Stand, Hero, Servant and Arm. Empty slots point to the ✦ Abilities sub-tab, where actives are equipped.
- **v1.99.0** (2026-12-12) — **Ability overhaul, phase 1: the engine** (owner approved the plan "Ability overhaul plan"). (1) **Class power bands** (`MD.data.classBands`, `MD.abilities.band(id)`): an active skill's damage and a passive's scaling stats (`PASSIVE_BAND_KEYS`) are multiplied by its class — Unique ×1.6 / ×1.3, Divine Protection ×1.3 / ×1.15, Ultimate and Manas ×3 / ×2; Common to Magic, Stands, Servants and hero skills stay ×1. (2) **Relic skills** (`MD.abilities.isRelic`): dungeon-secret skills (floors 40/50, 100, 200) or `relic: true` sit one step above their class (`MD.data.relicBand` ×1.5 / ×1.25) and get a gold frame. (3) **Multi-stage skill evolutions**: `skillEvolutions[id].stages` lists stages 2+ (each overrides the one before; optional `gate: [req]` lore gate, `secretOnly` + `secretWhich`); `state.abilities[id].stage` goes up to `MD.abilities.maxStage(id)`; `view`, `stageDef`, `evolutionFor`, `reachStage`. No content yet. (4) **Every item can be absorbed** (`MD.equipment.absorb`): the item is destroyed and leaves an **imprint** (`state.equipment.imprints[id] = { n, q, h }`): 10% (Low–Rare), 15% (Unique/Legend) or 20% (God) of its stats per copy absorbed, up to Lv 5, times its best power. Only the strongest `imprintCap()` count: 5 + 2 per Stomach Expansion level + 5 per Predator evolution. `absorbTrait` still applies; new `absorbSkill` grants a skill; `noAbsorb: 'reason'` blocks sapient or quest items (Pochita, Prushka, the Four-Star Dragon Ball). `gearOwned` counts absorbed gear. Old trait absorptions become Lv 1 imprints. (5) **Floor 200**: dungeon threat grows a quarter as fast past floor 100 (`dungeonRules.ABYSS_FROM`); a dungeon's `abyss` secret (floor 200) is claimed like `deep`. (6) **Ability flavour text in the 📜 Lore panel** (owner): ability cards show their description in a closed Lore details panel (`loreBox(d.description, 'ability-' + id)`), like realms, zones, raids and dungeons; slot tooltips keep it. Content for all of this follows in phases 2–4; reincarnation keeps imprints like the rest of the gear state.
- **v1.100.0** (2026-12-12) — **Ability overhaul, phase 2: TenSura and Jura → Fate** (owner: "Feel free to start. Make sure to keep the servants accurate, including Meltlilith"). (1) **Signature effects** (`scripts/signatures.js`, `MD.sig`): one rule per skill beyond its numbers, hooked into combat (cast multiplier/pierce/element, after-cast, auto-cast hold, fight start, incoming blow, damage taken, lethal blow, defeat, kill, enemy charge start, tick, per-hit damage, regen, mana cost, stats). Every Unique and Ultimate of TenSura, Walpurgis, the Slime Diaries, KonoSuba, Overlord and Re:Zero has its own (no two share one; a test checks the texts), plus every JoJo Stand and most Servants (lore rules: Excalibur anti-fortress, Gáe Bolg's cursed wound, God Hand's three lives, Enuma Elish, Knight of Owner, Rule Breaker…). Meltlilith keeps her own rules unchanged. Shown as a gold "✦" line in the ability's effects. (2) **Evolution chains**: Body Armor → Multilayer Barrier → Absolute Defense → **Uriel** (Ramiris' Labyrinth F200); Manga Mastery → Investigator → **Faust** (Rimuru's Diary F200); Drago Nova → Drago Buster → **Satanael** (Milim's favour 100); Summer Fireworks → Hell Flare → **Amaterasu** (Benimaru named); Explosion → Daily Explosion → Crimson Demon's Pride (Keele's Dungeon F200); Echoes ACT1 → **ACT2** → ACT3 (save v31 moves old ACT3 saves to stage 2); Killer Queen → Sheer Heart Attack → Bites the Dust; Silver Chariot → Chariot Requiem (both need 10 Arrow Fragments). (3) **New**: The Goal of All Life is Death (Katze Catacombs F200), Return by Death (Pleiades Watchtower F200, once per hour of play, not in raids), King Crimson (Cairo Underground F200). (4) **God items leave skills when absorbed**: Resurrection Bracelet → Labyrinth Blessing (dungeon deaths keep the whole satchel), Keele's Phylactery → Phylactery of the Arch-Wizard (tiered magic −30% mana; worn, the Phylactery makes Drain Touch / Death Sentence free), Guild Weapon → Staff of Ainz Ooal Gown, Key of the King's Law → Gate of Babylon, Avalon → Avalon: Everdistant Utopia, Demon Lord's Mantle → Demon Lord Haki. (5) **The Holy Grail** (Ryuudou Great Cavern F200, a `wish` secret): Servants can ascend a fifth stage (`MD.fate.maxAsc()`). Data: `data/overhaul.js` (loaded last).
- **v1.101.0** (2026-12-12) — **Ability overhaul, phase 3: To Be Hero X → Youjo Senki, and Being X** (owner: "Go for it"). (1) **Signature effects** for every Unique, Ultimate and hero power of To Be Hero X, Mushoku Tensei, Dragon Ball, One Punch Man, Nokotan, Chainsaw Man, ULTRAKILL, Dan Da Dan and Youjo Senki (Super Saiyan and Chainsaw Man toned down after a 14 h bot run put the branch 3 realms ahead; Slam Storage, Wrath of the Apostle and X's Fingertip Dimension keep their existing bespoke rules). New engine hooks `anyCast` / `afterAny` (rules that watch every cast) and a stage argument for `cost`. (2) **Chains**: Super Saiyan → SS2 → SS3 → **Super Saiyan God** (5 named allies) → **Blue** → **Ultra Instinct** (Gravity Chamber F200; 30% of attacks miss, dodges build damage); Kaioken ×20 → **Blue Kaioken** (needs SS Blue; new check type `stage`); Normal Punch → Consecutive Normal Punches → **Serious Series** (owns Serious Punch) → **Zero Punch** (Monster Lair F200; rewinds the fight's damage); X → X: The Number One (Hero Tower F200); Railcannon → Malicious Railcannon (Cyber Grind F200); Shikanoko Song → Full Version (Inside the Antlers F200); Turbo Form → Full Turbo (Golden Ball Hunt F200). New: **Magic Armor: Version One** (Teleportation Labyrinth F200), **Control Devil's Contract** (Eternity Hotel F200). (3) **Being X** (`scripts/beingx.js`, `state.beingX`, save-default): Faith (holy casts +5, Deus Lo Vult +25; ×2 Elinium Sync, ×1.5 with the Type 95 worn); full Faith = the **Miracle** (next cast ×5 / ×8, full heal, one killing blow refused); **mental pollution** (−0.4% mana regen per Faith, a small chance to pray instead of casting); **Pray or Defy** once per life (Defy: +8% cooldown speed, +20% XP, no Faith); chain Being X's Miracle → **Elinium Sync** (own or absorb the Type 95; check type `gearHad`) → **Miracle of God** (Rhine Trenches F200). (4) **Being X's Daily Trial** (from Youjo Senki on; distinct from the BEING-X-TRIAL challenge code): one reached realm per local day gets No Mercy / The Hourglass (30 s per fight) / One Prayer (first slot only) and pays double Essence and XP; not in raids, dungeons, the Tower or the Grail War. Shown as an event strip in Combat.
- **v1.102.0** (2026-12-12) — **Ability overhaul, phase 4: Gachiakuta → The Space Between, the secret realms included** (owner: "Alright, start"; "the secret realms also should be included"; "the item absorbation thingy for the secret realms?"; "Does that also include Nokotan Antlers?"). (1) **Signature effects** for every Unique and Ultimate of Gachiakuta, Eminence in Shadow, Solo Leveling, Delicious in Dungeon, Jujutsu Kaisen, Mashle, Frieren, Saiki K., Made in Abyss, Isekai Quartet, FMA, Gintama, Shield Hero, Akashic Records, Star Rail and The Space Between (103 skills; 11 keep the bespoke rule their realm script already gives them, listed in `MD.sig.NATIVE`). New hooks `dodge`, `taken` gets the attack's power (`c.mult`), `deal` sees `opts.crit`. (2) **Chains**: **Limitless** (absorb Gojo's Blindfold) → Blue → Red (beat Mahito) → Hollow Purple (clear Sukuna's raid) → **Unlimited Void** (Culling Game F200); **Shield of Wrath I → II (Iron Maiden) → III (Blood Sacrifice; Spirit Tortoise raid) → IV** (Wave Rift F200); the **Whistles** on the Blessing of the Abyss, Red → Blue → Moon → Black by deepest layer reached (new check type `abyssDeepest`) → **White** (Final Maelstrom F200); Dagger Rush → Mutilation → **Monarch's Domain** (needs the Monarch). Top stages from floor 200: Give Life: Everything Was Loved, Chimera Falin's Breath, Just a Punch (Divine Visionary), Frieren the Slayer, Time Reversal (Saiki), Sacred Turn Undead, The Gate of Truth, The White Demon, Celica's Extinction Ray, Stomach of the Multiverse. New Ultimates: **Monarch of Shadows** (Gate Rush F200: double army, Arise on bosses and in every realm, Bellion) and **The Seven Shadows** (Cult's Labs F200). (3) **Shadow ranks**: named shadows are promoted with Shadow Essence (20 × 2.2^n) from the rank they rose with to their lore rank (Igris and Beru Marshal; Tank, Tusk, Kaisel Elite Knight); +35% strikes and +25% bonuses per promotion; **Bellion** (Grand Marshal) kneels only to the Monarch. `state.shadows.rank`. (4) **Eidolons** for the Star Rail Ultimates (`MD.eidolons` in starrail.js, `state.starrail.eid`): every repeat clear of the skill's raid (Herta: every 40 floors of a Simulated Universe run, new event `dungeon:floor`) adds one, E1–E5; E6 after the Simulated Universe's F200 secret (wish `eidolon`). Each: +10% damage and +10% to the ✦ rule, E6 doubles the rule. (5) **Absorb skills** for 26 more God items, Phase 3 realms included (Seat of X, Aqua Heartia, Four-Star Dragon Ball → Dragon Radar, Boros's armour, **Nokotan's Antlers**, the Starter Cord, V1's Core, the Maneki-Neko, the Golden Wings, Watchman Gloves, Slime Sword, Orb of Avarice, Kensuke, Gojo's Blindfold → Limitless, the Prison Realm, Regro's Dumbbell, Flamme's Grimoire, Saiki's glasses, Blaze Reap, Destroyer's Headband, the Philosopher's Stone, Lake Toya, Shield of Compassion, The World, the Trailblazer's Bat, the First Slime → +5 imprints). Pochita stays sapient; the Type 95 keeps its Being X link.
- **v1.103.0** (2026-12-13) — **Great Sage's Card Table: four card games** (owner: "Can we add all of them?"). Raids & Quests › 🃏 Card Table, open once you own 8 skills. Every skill is a card: power from its class (Common 2 … Unique 5, Ultimate 7, Manas 8), +1 Relic, +1 per 4 mastery (max +2), +1 per evolution stage (max +2); element and kind (Strike / Guard / Hex / Aura) from the skill. (1) **Skill Deck Duel**: your 20-card deck (automatic or hand-built, 2 copies max) against the final boss of any realm reached; both play a card, the higher deals the difference + 1; Great Sage's Wheel gives +2 to the element that overpowers the other; a fully analysed boss shows its hand. (2) **Predator Draft**: 8-floor roguelike with borrowed cards from reached realms; pick 1 of 3 each floor, Predator devours a card from each beaten enemy; last floor is a realm boss. (3) **Great Sage's Gamble**: Higher or Lower (fair odds minus a 4% edge, luck lowers it to 0.5%) and Twenty-One (1–11, dealer to 17, 3:2 naturals, five-card win; luck re-reads a busting card up to 3%); never above 100% return (a test computes it). Stakes are 1/5/15 min of income. (4) **Realm Conquest**: 3×3 board of reached realms; a card flips weaker neighbours. Rewards: 6 rewarded wins a day (Duel, Draft, Conquest), each ≈10 min of income plus ≈1% of a typical Realm Fragment/material stockpile for that realm (×1.25 / ×1.3 per realm, capped at your furthest main realm); a first Duel win per boss gives more and that realm's **card back** (cosmetic, 36 in all). 5 achievements (titles Duelist, Glutton of the Draft, Conqueror of Worlds). `state.cards` (default-filled, kept through reincarnation; an unfinished gamble is folded). Tuned with the phase-5 bot saves; see the feature log.
- **v1.104.0** (2026-12-13) — **The System (code `PLAYER`)** (owner approved the plan "UI style features plan": "Your choices seem pretty valid, go for it"). A new kind of code, **awakening codes**: they unlock a real feature you then earn; the switch is only the look (a theme, `MD.data.uiThemes.system`, background `system`: floating System windows). Accepting the System's offer (`MD.system.awaken`) shows the **⬛ System** tab (Character group). (1) **Player Level** from the lifetime counters (1 XP per kill, 50 per boss; Devourer: +1 per absorption), so offline counts; level L→L+1 needs 20·L^1.5, cap 200; 3 points per level. (2) **Stats** STR (ATK ×, separate multiplier like meals), VIT (HP ×), AGI (+speed, evasion), INT (+mana, ability damage), SENSE (+crit, longer wind-ups); effective points p/(1+p/150); free respec once a day. (3) **Daily Quests**: four of seven tasks picked by the date (raid/dungeon tasks only once you have one), progress = counter − its value at day start; all done → +3 points, full heal, System box (`MD.cards.give`, ≈10 min income) and a free level of *Daily Quest: Strength Training* once *The System Interface* is researched. A missed day opens the **Penalty Zone** (4 min of ordinary zone fights with +50% enemy HP/ATK; survive = keep the streak + 1 point, defeat or ignoring it for a day = streak lost). (4) **Job Change**: Player Level 40 + Hall of Knights cleared → survive 30 foes in that zone, then its boss, without leaving or falling → pick Necromancer (needs shadows; +10 cap, INT scales the army; → **Shadow Monarch** at Player Level 80 + Jeju Island cleared), Devourer (absorptions give Player XP, +5 imprints) or Assassin (first hit on every enemy crits, +0.5% per effective AGI+SENSE); later changes cost ≈1 h of income. (5) **20 hidden quests** (pure checks over the state) grant **System titles**, one equipped, each one small stat. Everything is kept through reincarnation and ascension (an unfinished trial is cancelled, a running penalty paused). Balance target: about +15–25% power by the end of the main realms (to be checked in a balance pass).
- **v1.105.0** (2026-12-13) — **One feature per interface style** (owner approved the plan's five). `data/styles.js` + `scripts/styles.js` (`MD.styles`); each works only while its look is on (`MD.styles.look()`: no theme = Great Sage's default). (1) **Analysis Report** (default look): after every boss win and every defeat, damage dealt and taken by source (hooks in `hitEnemy` next to the DPS meter and in `enemyAttack`); Raphael adds a pre-boss forecast from `estimate` (odds, damage vs survival); Ciel adds the cheapest ATK/HP Essence upgrade; silent under NO-SAGE. (2) **Command Line** (RETRO): a fixed prompt (`U.cmdline`), commands in `MD.styles.command` (help, stats, where, realms, goto, zone, boss, absorb, preset, research, save, tab, clear, whoami + jokes). (3) **Exploit** (SILVER-WOLF): once per boss fight a 4-glyph sequence in 10 s; solved = `en.bug`, every hit's affinity at least ×1.5 for 20 s (`MD.styles.affinity` in hitEnemy). (4) **Aha's Masquerade** (AHA): every 10 min of play, 3 masks for 2 min (≥1 joke); boons are 1-minute stats via `maskMods()` in stats.js; jokes: tiny enemies (CSS), laughing/rhyming victory lines, a mask that does nothing. (5) **Results Screen** (BLOOD-IS-FUEL): rank D–P per zone victory from speed (≤2/4/8 s), damage taken (0 / <10% / <30%) and skills used (1/2/3); best per zone in `state.styles.ranks`, a P on every main zone = the realm's badge. `state.styles` is default-filled and kept (records and cosmetics).
- **v1.106.0** (2026-12-13) — **Demon Purge**, a retro shooter unlocked by the code `RIP-AND-TEAR` (owner approved; original art, monsters and maps). `data/fps.js` (config, three weapons — Water Blade, Acid Spit, Predator — four monsters with pixel art, three levels as map strings: The Sealed Caves, The Orc Fortress, The Burning Gate with the Gatekeeper boss), `scripts/fps.js` (`MD.fps`: logic only, DDA raycast, `start/step/fire/finish`, run in `MD.fps.run`, never saved) and `scripts/fpsview.js` (`MD.fpsView`: full-screen 320×200 canvas raycaster, pointer lock, keyboard, touch buttons on coarse pointers). Card in Raids & Quests › Events & Minigames while the code's switch is on (events unlocked or not); levels unlock in order; first clear of each gives a `MD.cards.give` box (10 min income, 20 fragments, 4 materials), all three a bigger one (30/60/12) and the secret achievement *Rip and Tear… Politely*. `state.fps = { cleared, best, runs, kills, all }` is **kept** on reincarnation (a minigame record, nothing to farm). 28 mechanics checks (map BFS start → key → door → exit, weapons, pickups, boss gate, rewards, save cleaning), 4 browser checks (screenshot 65-demon-purge.png).
- **v1.106.1** (2026-12-13) — **System balance pass** (log `balance-passes/2026-12-13-system.md` in the project files). Measured with the bot with and without the System: at Player Level 66 (16 h) the System gave ATK ×1.13 and HP ×1.17 (ATK×HP ×1.32), above the planned +15–25%. Per point now: STR +0.2% ATK (was 0.3%), VIT +0.25% max HP (was 0.4%), INT +0.3% mana and ability damage (was 0.4%); AGI and SENSE unchanged. Now ATK×HP ×1.20 at 16 h and ×1.22 at 20 h before titles. The bot wears its strongest title; `tests/balance.js --no-system` runs the bot without the System.
- **v1.107.0** (2026-12-13) — **Simulated Run** (code `PATHSTRIDER`; owner approved the plan "Simulated Run (Pathstrider)" in "UI style features plan": 12 fights, keep rewards on defeat, unlimited runs, blessings as written). Raids & Quests › Events & Minigames card while the PATHSTRIDER look is on. A run is 12 fights on the Path you walk (or the one picked next to the code); elites at fights 5 and 11, a boss at 12. Start with one free blessing, then choose 1 of 3 after every win (25% chance a card is from another Path; elites roll better stars). `data/simrun.js`: 45 blessings (5 per Path, ★1–★3) and 9 **Path Resonances** (awaken at 3 blessings of one Path). `scripts/simrun.js` (`MD.simrun`): fights scale from the furthest unlocked realm's frontier EP with a ramp ×1→×2.5, elites ×2, the boss ×3; **difficulty levels** (each ×3 EP, the next opens when you clear the newest; a level 2+ below the newest pays ×0.25). Rewards: per win mins/frags/mats from `MD.cards.give`, kept on defeat or Leave; the clear box only on the first clear of the day, ×2 on the first clear of the week. Combat hooks: `forceCrit`, `critArmor`, `dealMult`, `afterHit`, `taken`, `heal`, `lethal`, `onSpawn`; the run counts as busy everywhere the Grail War does. An open pick resolves itself after 60 s; a fight over 120 s counts as won (safety). Changed from the plan: Chain Thought (skill hits echo for 40% more, since combat is one enemy at a time), Xipe's Song (allies +40% damage and +0.5%/s regen) and the Abundance Resonance (lifesteal on skill hits, overheal up to +10% damage, since allies have no HP); difficulty levels and the daily box keep unlimited runs from becoming a farm. 10 secret achievements ("<Aeon>'s Champion" titles per Path, "Every Path Walked"). State `simrun` kept on reincarnation (records, titles, weekly bonus; an open run ends).
- **v1.107.1** (2026-12-13) — **Style meter fix** (owner report). The Results Screen (v1.105.0) reused the class `.uk-rank` with 54px text, so the ULTRAKILL style meter's rank name grew huge and ran over the meter bar. The Results Screen now uses `.uk-res-rank`.
- **v1.108.0** (2026-12-13) — **Admin console, phase 1** (owner approved the plan "Admin panel overhaul plan": in-game tab, own console look, removal allowed, admin mark unchanged, three PRs). The 🛠 Admin tab is now a console (scripts/adminui.js, styles/admin.css): a section list (Dashboard, Player, Abilities, Items & gear, Realms & combat, Evolution & prestige, Time & saves, Raw state, Log), a live status strip (realm › zone, foe HP, your HP and mana, Pause, God mode, speed, Undo) and a search box that finds abilities, items, gear, realms, raids and enemies by name and jumps to their editor. New editors: player name/level/XP/HP/mana, every resource (set, ×10, 0), Predator and Great Sage level (can go down), a filterable, paged ability table (grant, remove, level, mastery 0–10, evolution stage, equip), item counts (set, +10, +1k, 0, remove all) and gear (give, remove, equip, level, quality). Every admin change runs through `MD.admin.op()`, which keeps the state from just before it: the last 20 can be undone (memory only; cleared on reload, slot switch or import; undo also rolls back progress since). Snapshots keep up to 5 whole saves per slot in local storage (`md_admin_snaps_<slot>`). `settings.adminPause` stops the live clock (`MD.admin.rate()` in the game loop). Predator and Great Sage can never be removed. Phases 2 (every system's editor) and 3 (time tools, inspector, testing tools) follow.
- **v1.109.0** (2026-12-13) — **Admin console, phase 2: every system** (plan "Admin panel overhaul plan"). New sections Dungeons & endgame, Codes & features, Town & allies and Minigames; Realms & combat and Evolution & prestige grow. Realms: a table of every realm (Go, Clear, Reset, Lock) and a zone editor (kills, boss defeated, Go here: travels and opens every zone before it), spawn any enemy, set the foe's HP %, realm mechanics (Zenkai, Abyss strain, Trust, Sukuna's fingers, …), raids with a filter (cleared count, +1 key, clear, reset). Dungeons: best floor, Claim floor secrets (40/50, 100, 200 via `MD.dungeons.claimSecret`); Tower, Rift, Grail War values. Prestige: free reincarnation now, Soul Tree and Dragon Tree node levels, souls, factors, counts. Codes: switch any code on, off or remove it without typing it (Ironman still asks), lore secrets, awaken the System and its values, Being X, style features. Town: building levels, recruit or dismiss allies, ally evolution, town counters. Minigames: Card Table, Den, Demon Purge (clear every level), Simulated Run, kitchens, ULTRAKILL fishing, Stand Arrow, loops. Most values are edited through `MD.admin.setPath('a.b.c', v)`, which only changes a number, true/false or text that already exists and keeps its type; every change is undoable like the rest.
- **v1.110.0** (2026-12-13) — **Admin console, phase 3: time, testing tools, inspector** (plan "Admin panel overhaul plan"; owner picked scenario presets, fight sandbox, event triggers and save doctor). Time & saves: skip up to 7 days with the offline model; real ticks (the live game runs up to 60 min of game time in chunks, undoable); an admin clock (`settings.adminClock`, ms ahead of real time; admin.js wraps `Date` in the game page only, never in lab.html or tests) with +1 h / +1 day / +1 week, so dailies, Being X's Trial, the Rift week, Cabbage Season and Diaries seasons roll; export, import, copy to another slot. Testing tools: scenario presets (Fresh start, Max everything, and 8 balance-bot saves from the 2026-12-13 pass in `data/adminpresets/`, loaded on demand and migrated; settings stay), the Fight sandbox (`scripts/sandbox.js` on lab.html: the save travels in the URL, each fight loads it fresh in the lab's own game, takes the enemy's home zone and reports wins, time to kill, damage taken and damage per source), event triggers (next day/week, Cabbage Season, next Diaries season, Aha's masks, Being X's Miracle, any rare find) and the save doctor (`MD.admin.doctor()`: unknown ids, wrong gear slots, loadout size, non-numbers, and whether the loader would clean anything; `doctorFix()` repairs it). Inspector: the current fight, the loadout, and every computed stat with the systems whose `mods()` add to it. Raw state: a tree of every value (edit one at a time) and a review of every changed value before the JSON editor applies. `MD.ui.act(name)` lets other files run a click action.
- **v1.111.0** (2026-12-13) — **Utility skills** (plan "Utility and minigame abilities plan", PR 1 of 2; owner approved every recommendation, with a 4 h time bank and 25% Treasury carry-over through a Soul Tree node). Eight skills that take a chore off your hands, each with its own rule (`data/utility.js`, `scripts/utility.js` = `MD.utility`): Analyst (Shuna, Food Chain: Material Trail), Gospel's Instructions (absorb the Gospel of the Witch: research autopilot), Mitsugoshi Company (absorb the Mitsugoshi Black Card: caravan autopilot, +10% sale), Room of Spirit and Time (Cell Games raid: time bank, 10 min per hour of play, cap 4 h), Treasury Guardian (Great Tomb raid: a vault material automation never spends; 10% survives reincarnation, 25% with Pandora's Vault), Party Tricks (25 rock-paper-scissors wins against Aqua: festival show ×3 visitors for 10 min), Monster User Shield (absorb Wild Filolials: litters ×2 faster, auto-breed, daily egg lottery), Spell to Remove Rust from Bronze Statues (Qual raid: +0.03 quality a day to your least polished gear). New source **Food Chain**: with Gluttony, an evolved and awake Tempest ally teaches their Unique (`MD.data.foodChain`). Controls in Inventory › Materials (⚙ Utility skills); the bot uses every one.
- **v1.112.0** (2026-12-13) — **Minigame skills** (plan "Utility and minigame abilities plan", PR 2 of 2): five Unique Skills that change a minigame's rules (Researcher and Tempter via Food Chain, Telepathy from Saiki's realm, Chosen One from the festival tournament, Just as Planned from Jaldabaoth's raid) and minigame riders on nine existing skills (`MD.data.minigameRiders`, 🎲 line on the card). Never auto-play.
- **v1.113.0** (2026-12-14) — **The Captain's achievements** (owner wanted all four ideas). Four secret achievements (10 points each) about a certain pirate, all in `MD.achievements.captain` (scripts/achievements.js), state `achievements.captain` (default-filled, kept through every reset): **"Captain" Jack Sparrow** (type the pirate's name without his rank in Settings → Code or the name field; Great Sage corrects you, and the name field becomes "Captain Jack Sparrow"; saying it right gets a "Confirmed" but no unlock; reward: title *Captain* and +1 luck, through a new optional `mods` on achievement data), **Savvy?** (win a fight under 5% HP, or a drop under 1% chance after luck that only luck's second roll gave), **The Compass** (Predator notes when it starts decoding each ability; decode the oldest one you still lacked, wanted for ≥1 h of play) and **Why Is the Rum Gone?** (start a fight with a full stack of 5 Full Potions and drink the last one before it ends).
- **v1.114.0** (2026-12-14) — **Slime Dash**, an endless runner (owner's idea; an original game in the spirit of the browser's offline runner, all art drawn in code). Three ways in: the code `BOUNCE`; the real network dropping (the browser's `offline` event, or starting offline) opens a "No connection to the Multiverse" screen where Space starts a run; and a rare fake disconnection (after 30 min of a session, 1/240 a minute, at most once a day; Great Sage reveals the prank afterwards). Playing from either screen redeems `BOUNCE` (a switched-off card stays off). The slime looks like the familiar TenSura slime: light-blue teardrop with a flat bottom, closed-arc eyes and a shine, squash and stretch. `data/slimedash.js` (config, a look for each of the 32 realms, Great Sage's lines), `scripts/slimedash.js` (`MD.dash`: logic only, run in `MD.dash.run`, never saved) and `scripts/slimedashview.js` (`MD.dashView`: the page, canvas, input, offline/fake triggers). Space/↑ jump (hold higher; held through a landing bounces again), ↓ duck (fast-fall in the air), E Predator eats a small enemy (the realm's own non-boss enemies) for ×1.3 speed for 2.2 s and +25 score, Shift Thought Acceleration if researched. Speed 280 → 760 px/s; night every 700 m. 1 material of the current realm per 150 m (scaled like Card Table boxes), 24 a day. Card in Raids & Quests › Events & Minigames while the switch is on; secret achievement *Bounce, Bounce* (score 1,000, title *Dasher*). `state.dash = { best, runs, eaten, total, day, units, fakeDay, found, last }` is **kept** on reincarnation. Admin: Slime Dash fields and a "fake disconnection" event trigger. 30 mechanics checks, browser checks (screenshots 66-slime-dash.png, 67-offline.png).
- **v1.114.1** (2026-12-21) — **Fix: raid gear drops again after Predator absorbs it.** Repeat raid clears only rolled the 50% (75% with Spoils of War) re-drop for exclusive gear you still owned, so an absorbed piece never came back and its imprint could not grow. Now the roll happens whether you own it or not (scripts/raids.js `complete`). Same fix for the dungeon floor-10 relic's 35% re-drop on later guardian floors (scripts/dungeons.js `advance`). Tests in tests/mechanics.js.
- **v1.114.2** (2026-12-23) — **Herta's magic always gives its blessing; tests are seeded and run on GitHub.** Fix: the rider's free 1★ blessing was handed out *after* the run's first offer and skipped blessings on offer; a Path has only two 1★ blessings, so in about 4 runs of 10 the offer held both and Herta gave nothing. The gift now comes first. Tests: `tests/seed.js` replaces `Math.random` with a seeded generator in every runner (`--seed=N` or `TEST_SEED`; the seed is printed, and a failed run prints the command to replay it). A 200-seed sweep of tests/mechanics.js found 17 checks that failed by chance (a Named Monster, Rare Find or ambush at spawn changing the numbers, a random blessing, an earlier random rout); they fix the dice with `still(f[, v])` now. tests/browser.js: the dungeon fight-room check no longer races the live loop; the Admin console checks wait for their section and the save doctor's report instead of a fixed 150–200 ms (the UI redraws every 200 ms), and the Credits check empties the whole modal queue first (first CI run on Linux). `.github/workflows/tests.yml` runs mechanics, sim and balance (no install) and browser + cloud (Playwright) on every pull request and push to main.
- **v1.114.3** (2026-12-23) — **The UI is split into files** (no change in play). The 620 KB `scripts/ui.js` became `scripts/ui/`: core.js (DOM helpers, MD.ui), actions.js (SUPPLY, CAN, LACK, ACTIONS, CHANGES), widgets.js (shared pieces) and one file per panel in `scripts/ui/panels/` (19 files, 6–54 KB each). Statements moved verbatim by a script that used scope analysis: names from earlier files are destructured from the shared kit `MD.ui.kit`, the 17 reads of names from later files (all inside functions) became `K.name`, and every file checks clean (parses, no new globals, each statement placed once). index.html and lab.html load the new files; the Node tests leave `scripts/ui/` out and read the UI source as one text in load order. ARCHITECTURE.md §5 explains the kit.
- **v1.114.4** (2026-12-24) — **Realm rules leave `hitEnemy`** (no change in play; refactor PR 1 of 5). combat.js gets a rule registry: `MD.combat.rule(point, order, id, fn)` registers a rule at a named point, `run`/`stop` call a point's rules lowest order first, `rulesAt`/`rulePoints` list them. `hitEnemy` now runs ten points (hit.start, hit.guard, hit.basic, hit.affinity, hit.sureCrit, hit.critMult, hit.crit, hit.boost, hit.damage, hit.dealt) with one context object, and the 33 realm and system checks it named one by one moved into the modules they belong to (realms.js for Gachiakuta, Mashle, Frieren and Nokotan; jujutsu, ultrakill, codes, styles, system, simrun, rarefinds, stands, fate, herox, starrail, between, shield, akashic). The order numbers keep v1.114.3's exact sequence, so the fight recorder matches all 130 groups without re-recording. ARCHITECTURE.md §7 lists the points.
- **v1.114.5** (2026-12-24) — **Realm rules leave `enemyAttack`** (no change in play; refactor PR 2 of 5). An enemy's attack runs seven rule points with one context object: attack.start (a Jujutsu domain's sure hit), attack.avoid (`C.stop`: blind, signatures, Mirror Guard, Crime Ballet, Feedbacker, evasion, Joseph's Next Line, the evade status, Foresight), attack.raw, attack.def (ULTRAKILL's Primes), attack.damage, attack.taken and attack.after. The 23 realm checks it named moved into jujutsu, between, fate, ultrakill, rarefinds, shield, styles, herox, simrun and realms.js (Preparation Is Everything, Frieren's unaware enemies). The fight recorder matches all 130 groups without re-recording; tests/mechanics.js checks the order of what avoids a hit and what changes its damage, the evade status and Foresight.
- **v1.114.6** (2026-12-24) — **Realm rules leave `fightStep`** (no change in play; refactor PR 3 of 5). The fight step runs rule points for regeneration (step.regen), the Melt Virus drain (step.status), the Full Potion (step.potion), everything that acts on its own each step (step.allies: a Servant's Noble Phantasm, Tempest, Raphtalia and Filo, the Fool's World, pups, signatures, the Shadow Army, the Space Between, ULTRAKILL), a landed basic attack (basic.landed), charged attacks (charge.block, charge.windup, charge.land), the enemy's turn (enemy.act: deer logic), after it (step.enemy: an enemy domain), the death-saves (player.lethal) and defeat (player.defeat: Ainz's Script, Return by Death). tempest.js, pups.js and shadows.js register their own ticks. The fight recorder matches all 130 groups without re-recording; tests/mechanics.js checks the order of allies, death-saves and defeat, and deer logic's distraction.
- **v1.114.7** (2026-12-24) — **Realm rules leave spawn, victory and defeat** (no change in play; refactor PR 4 of 6). New rule points: spawn.pick (fated Stand users, KonoSuba's cabbages), spawn.mult (HARDCORE-SLIME, Hell's difficulty), spawn.start (every realm's and code's new-fight rules), spawn.ready (the Eminence in Shadow's ambush), spawn.after (Rare Finds, Being X), victory.start, victory.xp, victory.kill (allies, realms and codes that count kills), defeat.start (codes, the Analysis Report, Zenkai, Insight, Rare Finds), insight.gain, player.cc (God Mode, Meltlilith), charge.visible (NO-SAGE, Stopped Clock, Made in Abyss, Gintama's Parody Arc), deal.after and heal.block/heal.amount. trade.js, gintama.js, diaries.js, beingx.js, abyss.js, senshi.js, saiki.js and quartet.js register their own rules. The fight recorder matches all 130 groups without re-recording; tests/mechanics.js checks the order at spawn, victory, defeat and telegraphs, and that a heal.block rule stops a heal. The refactor grew to six PRs plus docs: abilities, the Deer Cracker, Flattened and the activity dispatch are next.
- **v1.114.8** (2026-12-24) — **Realm rules leave the abilities** (no change in play; refactor PR 5 of 7). Casting runs rule points for sealing (cast.sealed: ONE-PUNCH; cast.block: the Fool's World, the Devourer, One Prayer, ULTRAKILL's arms), its costs (cast.start), after paying (cast.paid: Saiki), a blocked cast (cast.blocked: NICE TRY!, Serious Punch on a Calmed Nokotan), around the effect (cast.before, cast.after) and inside it (ability.scale: Gintama's Parody Arc, also for barriers; ability.mult: the Fool's World and the Noble Phantasm conditions; ability.after: devour, retaliate, lastShot, implant, steal, death, flatten, recoil, erase; stun.interrupt, stun.interrupted; ability.selfStatus: domain clash), plus focus, autocast.decide, charge.offer, deal.guard and step.resolve. The Deer Cracker moved to realms.js (`MD.realms.nokotan`), X's Flattened to herox.js (`MD.heroX.flatten`, `flatNeed`). The fight recorder matches all 130 groups without re-recording; tests/mechanics.js now checks Dragon-Slayer, beloved, warmonger and retaliate, which nothing covered before.
- **v1.114.9** (2026-12-24) — **Activities register with combat; the realm-rules refactor is done** (refactor PR 7 of 7). Dungeons, the Infinite Tower, the Holy Grail War and the Simulated Run register as activities (`MD.combat.activity`): spawning, victory, defeat, zone and boss choice, healing between floors, calibration and the Hunt ask `MD.combat.activityNow()` instead of naming all four. Equivalent Exchange's cost, payment and boost (cast.cost, cast.pay, ability.boost), Made in Abyss's ascent (zone.moved) and the fog's erasing of the NP gauge (attack.erased) are rules too. **Fix:** the Holy Grail War could be entered during a Simulated Run (every other activity already refused to start while another ran); now it waits like the rest. The fight recorder matches all 130 groups without re-recording. ARCHITECTURE.md §7 and CLAUDE.md describe how a new realm adds combat rules without editing combat.js.
- **v1.115.0** (2026-12-27) — **Secret realm: Cosmic Princess Kaguya!** (owner's idea and go-ahead). Realm rule **Going Live!**: fights are streamed; a good show earns fans even in a lost fight, fan ranks raise damage, Essence and materials, full hype starts an Encore, and fame attracts lunar envoys. Four zones and the secret Moon, two raids, a dungeon, seven skills, six pieces of gear, seven secret achievements. Details: "Secret realm: Cosmic Princess Kaguya!" below.
- **v1.116.0** (2026-12-29) — **Secret realm: The Elder Scrolls** (owner's idea and go-ahead). Realm rule **House Rules**: every game is a zone of its own and plays by its own rule, from Arena's dice to Sentinel's waiting room; the rule of a finished zone can come along to other worlds. Eleven zones (five of them secret), two raids, a dungeon in which the timelines run into each other, ten skills, eight pieces of gear, a clerk with thirteen birth signs, names that mean something, fifteen secret achievements and a new lore code. The Space Between now asks for this realm too. **Fix:** 26 dungeon pages of the wiki said "Something went wrong" while spoilers were on. Details: "Secret realm: The Elder Scrolls" below.
- **v1.92.2** (2026-12-08) — **Judgement fix** (owner). ULTRAKILL's Judgement (copied from Gabriel) used the id `judgement`, the same as the Stand Judgement from the Gamblers' Den (Cameo), and replaced it: freeing Cameo gave Gabriel's skill without ever entering Hell. ULTRAKILL's is `ukJudgement` now (its evolution too). Save v30 migration: a save keeps the Stand if Cameo was freed and gets ULTRAKILL's if Gabriel was fully analysed (both: both; levels, evolution and slot go with ULTRAKILL's). A new test fails if any data file overwrites an id another file defined.
- **v1.92.1** (2026-12-08) — **Rare skills in Rare Finds** (owner). The Finds list also shows the two skills that are as rare as a Rare Find: the Luck Goddess' Panties (0.01% per Steal on a Pickpocket Thief, or Shenron) and Serious Punch (0.01% per regular kill in One Punch Man), with their odds (luck included) and found state; ??? until their realm is found. They stay skills with their own levels (nothing migrates); "owned · skill" opens the Abilities tab. They do not count toward the Finds total.
- **v1.92.0** (2026-12-08) — **Wiki: Codes page** (owner). Fun codes, themes and challenge modes with their achievements (read from scripts/codes.js), the lore codes explained without giving any away (how many, and which realms' texts hide them), and the admin/lab codes behind spoilers. Codes of secret realms (their themes, ULTRAKILL-MUST-DIE, NOKOTAN, GOOD-GRIEF) stay hidden with spoilers off; the spoiler crawl test covers the page.
- **v1.91.1** (2026-12-08) — **Wiki spoiler fix** (owner). Secret-realm content that is not tied to a zone (the Hero Tower's sparring partners, some abilities and items) was listed with spoilers off. The wiki now loads the data files one by one and remembers which file each entry comes from; everything from a secret realm's file stays hidden, and so do enemies that only live in hidden zones. A file's realm also fills the Realm column where no zone or raid says it. Also hidden with spoilers off: secret-realm upgrades and research on the Growth page, skill fusions with a secret ingredient, and dungeon secret rewards (floor 40/100); as a safety net, names of secret realms, hidden zones and secret entries are blanked (???) in any text, such as an item description. A browser test crawls every wiki page with spoilers off and fails on any link to, or name of, something secret.
- **v1.91.0** (2026-12-08) — **Player wiki** (owner). `wiki.html`: a guide page built live from the game's data files (same list as index.html, checked by a test), so it never goes out of date. A beginner's guide, then every realm (unlock, rule, zones, raids, dungeons, abilities and gear from it), enemy (where, stats, weaknesses, traits, Predator cost, materials, decoded abilities, counters), ability (how to get it, active and passive numbers, synergies, fusions), item (where to get it, recipe, what it is used for), piece of gear (stats, source, recipe, hidden trait), raid, dungeon, upgrades/research/species and achievements, with search (/) and realm/class/slot filters. Spoilers (secret realms and everything in them, hidden zones, secret achievements, Great Sage's notes, hidden traits, dungeon secrets) stay hidden until *Show spoilers* is ticked (remembered in localStorage, not the save). Linked from Settings (📖 Wiki) and the README.
- **v1.90.1** (2026-12-08) — **ULTRAKILL part 2 polish** (owner). A win's difficulty and MUST DIE rewards are locked in when the enemy spawns (switching mid-fight no longer pays out). Keep fishing recasts after every catch in Wrath; the bonfire cooks every raw fish at once; the Eat button shows its cooldown. A Cooked Fish emblem for Fisherman of the Styx. The Terminal tags raid bosses, hides analysis under NO-SAGE and says how to fill an entry.
- **v1.90.0** (2026-12-08) — **ULTRAKILL, part 2** (owner). Difficulty in Hell: Harmless, Lenient, Standard, Violent or Brutal (enemy HP and attack ×0.5 to ×1.5, Essence and XP scale the same way; picked in the style strip, from the next enemy; nothing changes outside Hell). Challenge code ULTRAKILL-MUST-DIE: in Hell only, enemies ×2 HP and attack, wind-ups 30% shorter, +50% Essence and XP; bosses beaten with it count (10 → *Must Die*). Fishing in Wrath: cast a line (6 s, fights go on), seven catches from a weighted table (the Metal Fish, Bloodfish and the Stuffed Fish Trophy give materials; the frog counts), cook raw fish at the bonfire, eat a Cooked Fish in Hell for a full heal and +60 style (once a minute). The Terminal: an enemy database for all of Hell in the Arsenal tab (??? until met, named with kills and analysis once met, stats, weaknesses and notes at 75% analysis) and a fishing log. Achievements: ULTRAKILL MUST DIE, Brutal (win a Hell raid on Brutal), Cooked Fish, Fisherman of the Styx.
- **v1.89.0** (2026-12-08) — **ULTRAKILL, part 1: a secret realm** (owner). Opens after Reze with a Marksman Coin (Daniel J. D'Arby: 5%, luck raises it, guaranteed after 60 dry kills; a Rainbow chest can hold one; the coin's tooltip hints while Reze still stands; the coin is kept through reincarnation). Eight layers of Hell (Limbo → Fraud, 2 enemies each, bosses V2 (retreats at 25%), Gabriel Judge of Hell (swords at 50%), the Leviathan, 1000-THR Earthmover, Geryon (overheat bar, Emerald Barrier, Providence orbs)) plus the secret Prime Sanctum (reach rank ULTRAKILL once). Realm rule **Blood is Fuel**: no regen, basic hits heal 2%, Hard Damage (hits over 15% max HP cut 30% of themselves off max HP for 5 s). **Style meter** D → ULTRAKILL (×1 to ×2.5 Essence and XP; repeats earn less, damage drains, 3%/s decay outside fights; style bonuses + PARRY, + RICOSHOT, + DISRESPECT, + FISTFUL OF DOLLAR, + INTERRUPTION, + FRIED); after Minos Prime it runs everywhere at 20% of the bonus (strip can be hidden in Settings). **Arm slot** (key G, `state.arm`, saved in presets): Feedbacker (parry: negate, reflect ×2, heal 25%; auto-cast only on charged attacks in the last 0.6 s) and Knuckleblaster; Hell-only until Minos Prime. **Weapons** (Revolver, Shotgun, Nailgun, Railcannon, Rocket Launcher): loadout abilities with three variants each (`MD.data.ultrakillWeapons`), bought at the Terminal in Hell (50 kills / mastery 5 + materials); outside Hell they stay in their last variant until Minos Prime. Abilities › Arsenal subtab. Four raids: V2 second encounter (Slam Storage, Knuckleblaster), Gabriel Apostle of Hate (Wrath of the Apostle; teleports out of the first skill every 6 s), Minos Prime (hits through 50% DEF; arms everywhere, title "Weak."), Sisyphus Prime (parries the first skill every 10 s, undodgeable slams). Dungeon The Cyber Grind (Whiplash at 40, V1's Core at 100). P-Ranks per layer (time, damage taken, style; P on all 8: +5% Essence here, achievement and the P-Rank emblem). Materials Hellblood, Machine Scrap, Hell Energy, Holy Fragment, Prime Soul. Research Blood Metabolism, Hard Damage Shielding, Style Theory (repeatable); tech Blood Refinery; Rare Find Hell-Forged Rocket; 12 secret achievements; realm emblem Marksman Coin; code **BLOOD-IS-FUEL** (theme: Hell sky, blood rain, embers, slashing style ranks; typed intro; red flash on defeat). New stats `styleGainPct`, `styleDecayPct`, `hardDmgReduce`; enemy status `bleed` (physical DoT), `frozen`. Part 2 (v1.90.0, planned): difficulty, fishing, Terminal bestiary.
- **v1.88.0** (2026-12-08) — **12 new skill fusions from the later realms** (owner): fusions go from 9 to 21. Perfect Cell (Namekian Regeneration + Monster Cell Body: regen up to ×2.5 near death), Blood Devil's Hunger (Leech Body + Blood Queen's Thirst: lifesteal, 5% heal per victory), Monarch's Toxin (Kasaka's Venom + Fear Eater: poison +40% damage and duration), Muscle Magic (Golem-Grade Muscles + Elastic Body: basic attacks count half the ability-damage bonus), Treasure Devourer (Treasure Sense + Chalk Gulp), Shadow Doppelgänger (Serpoian Cloning + Possession), Cursed King's Aura (Cursed Spirit Manipulation + Primal Fear of Darkness), Karmic Wrath Shield (Karma Dog Shield + Defensive Shell), Overclocked Core (Automaton Core + Infinite Energy Core), Living Shell (Mollusc Plating + Kusuke's Robot Plating), Chimera Lord (Chimera Graft + Splitjaw Hide: +1% ATK and +0.2% evasion per beast species absorbed) and Endless Gluttony (Void Hunger + Black Tide Hunger). Every ingredient is a passive at mastery 10 that no other fusion uses. New stats `lowHpRegen`, `killHealPct`, `poisonPct`, `basicSpell`; the chance for an absorption to count twice (`devourChance`) caps at 75%. Achievements Master Synthesist (10 fusions) and Grand Synthesis (all).
- **v1.87.0** (2026-12-08) — **Stellaron Core** (owner): a Rare Find (0.1%, luck raises it) from the secret Stellaron Hunters' Hideout only (Star Rail). +1% ATK, DEF and max HP per realm ever conquered; every one of Star Rail's nine Paths open, and the Path you walk blesses you twice (Preservation also reflects 10%, The Hunt +25% vs bosses and Named Monsters, Elation lets Aha double a victory's Essence now and then); Seed of Disaster: 1% of victories bring a Kafka or Silver Wolf ambush (×4 HP, ×1.5 ATK, loot and Essence ×5). 2 secret achievements (title Trailblazer).
- **v1.86.0** (2026-12-08) — **Named Monsters, Treasure Chests, Zone Trophies, the Loot Ledger and Pristine Materials** (owner). 1% of regular spawns are **Named** (silly names, realm flavour: Super Saiyan, 「…」ゴゴゴ, Nazarick-ranked…): ×3 HP, ×1.5 ATK, flee after 15 s; caught: ×10 drop chance and Essence, ×5 absorption and analysis; each catch in a row +0.25% (max 3%), luck ×√ on top; a gold glow and a Great Sage notice. 2% of regular victories open a **chest**: Wooden/Silver/Gold/Rainbow (luck lifts Silver and Gold by √ of the drop multiplier and Rainbow by all of it; Wooden never below 10%), zone materials, Essence counted in kills (2/10/25/none), Fragments and raid keys, Gold: an unowned craftable gear piece of the realm, Rainbow: a Rare Find roll ×100 and a Grimoire Page, Coffee Jelly or Mushroom; 5% Mimics (Detect Mimics stops them). **Zone Trophies**: 1,000 victories in a zone across lives: +0.5% Essence and materials, +1 luck every 10. **Great Sage's Loot Ledger** (Inventory → Ledger): drops got vs expected per enemy and a verdict on your luck. **Pristine Materials**: absorbing a fully analysed enemy keeps 5% of material stacks pristine; crafting gear uses them (+0.03 quality each, max +0.15). 7 secret achievements. All kept through every reset.
- **v1.85.0** (2026-12-08) — **Rare Finds** (owner): one-in-ten-thousand drops from regular monsters, raised by luck, kept through every reset, in a new Inventory subtab. The **seven Dragon Balls** (Dragon Ball, JoJo, Fate, Mushoku, Shield Hero, Akashic; the Four-Star artifact counts) summon **Shenron**: Immortality (once), Eternal Youth, Infinite Wealth, Make Me Stronger (3, half above level 100), Revive the Fallen, More Wishes (refused; the third time +1 luck), Oolong's Wish (the Panties, then +25 luck); then the balls turn to stone for 24 h. Frieren's **Useless Spell Grimoire** (12 tiny spells, levels to 3, one page in ten is a Mimic, Detect Mimics always last, full set doubles them). **Truck-kun's Bumper** (0.001%, any realm): Get Isekai'd without True Demon Lord, Souls ×2 +0.25 per dent (a dent per normal reincarnation, max 8). Okarun's Real Golden Ball (Turbo Granny ambushes and drops loot), Weekly Shōnen Jump (+10% to everything, +30% on Mondays), Joseph's Next Line (calls and dodges special attacks), Ainz's Script (a lost fight is a win once a day), Cid's Atomic Notebook (every 100th victory: atomic), Sukuna's Twenty-First Finger (5% of fights: double damage, +25% taken), Subaru's Tracksuit (double Insight), the Perfectly Cooked Walking Mushroom (+1% ATK/DEF/HP each), Shion's Forbidden Bento (+100% ATK for 10 min or poison) and Coffee Jelly (game ×2 speed for 10 min). 11 secret achievements.
- **v1.84.0** (2026-12-08) — **Kazuma luck** (owner): every drop chance doubles per 50 luck, no cap (×4 at 100, ×64 at 300, ×1024 at 500); a chance past 100% becomes extra copies (duplicate gear → Realm Fragments); a failed drop rolls again 0.1% of the time per luck point (max 25%, "…and yet it dropped anyway"); jackpot kills (1 in 2000 − 5 × luck, best 1 in 200) roll every drop ×10 and pay the best Predator haul ×10. The Luck stat's tooltip and the rare-find hints show the numbers; Statistics count lucky saves and jackpots; secret achievements Unreasonably Lucky (100 luck, title), THAT'S NOT FAIR (a jackpot) and The Universe Gave Up (100 lucky saves, title "Probability: Irrelevant").
- **v1.83.2** (2026-12-07) — fix: equipping with every slot full said "All three slots" even with four or five slots; it now counts your slots. The 0.01% rare finds (Serious Punch, the Luck Goddess' Panties) now rise with luck like every drop: ×(1 + 2% per luck point) (owner).
- **v1.83.1** (2026-12-07) — "How to earn EP" shows ??? for bosses of secret realms you have not found; the Realms tab shows your realm's zones first and the realm list after (no more scrolling past every realm).
- **v1.83.0** (2026-12-07) — the final realm, **The Space Between** (secret, its own border, opens once every other world is finished): Echoes that carry other worlds' rules, mirrors that copy your skills, the Graveyard's hunger, the Devourer (an exact copy of you that has nobody; devour its copied skills back), the Empty Cave with Veldora's echo, The Parade of Ends, The Devourer Unbound (a sealed slot; one moment behind + the analysis race; all of you), Hunger Itself, the dungeon Inside the Stomach, 8 skills, 4 gear, 10 achievements, an epilogue.
- **v1.82.4** (2026-12-07) — AI use: the owner's statement and who did what in the README ("About AI use"); a short note (`MD.data.aiNote`) in Settings → About and the Credits, a line on the privacy page. No license added: the owner wants the code "fully visible and open to read" (a public repo without a LICENSE stays all rights reserved).
- **v1.82.3** (2026-12-07) — fix: Castorice's ??? card said "A secret of the Grail Draft" (every hidden ability got that hint); it now points to Amphoreus. Two timing-flaky browser checks (Credits, the cat bet) now wait for the redraw.
- **v1.82.2** (2026-12-07) — the Stand, Hero, Servant and Path slots sit in their own row (`.actions-extra`) below the ability slots, Attack and Focus.
- **v1.82.1** (2026-12-07) — a Path slot on the Combat tab (key W) once Star Rail is found: shows the Path you walk and its Aeon, opens the Paths; loadout presets remember the Path.
- **v1.82.0** (2026-12-07) — Honkai: Star Rail themes: codes SILVER-WOLF (hacker HUD background), AHA (Aha's stage: grinning mask, confetti, floating "HA") and PATHSTRIDER (the nine Paths' colours, picked or following your Path; Elation becomes a split Silver Wolf × Aha screen with God Mode); themes are exclusive. Emblem Player Two (half wolf, half Aha mask) for fully mastering Silver Wolf LV.999.
- **v1.81.1** (2026-12-07) — Castorice: Mooncocoon (Honkai: Star Rail, secret until found): fall in Amphoreus after the Irontomb raid and the Maiden of Death catches you; from then on a killing blow gets you back up at full HP once every 10 minutes of play (5.5 at level 10), on its own timer beside the Resurrection Bracelet; 2 secret achievements (title "Held by Death").
- **v1.81.0** (2026-12-07) — secret realm Honkai: Star Rail (19 zones, the most of any realm): six arcs from Herta Space Station to Planarcadia, a raid for each arc boss, Weakness Break, the nine Paths, the Simulated Universe, Silver Wolf LV.999's God Mode (the strongest Divine Protection, handed out by Aha), the Ice Elation joke; 13 achievements.
- **v1.80.1** (2026-12-07) — Meltlilith's voice: haughty, sadistic and teasing (owner asked why her suggestive side was left out; her personality is back, sexual content stays out): new texts, voice lines (`MD.data.meltLines`) for her contract, summons, Noble Phantasm, Crime Ballet, the Melt Virus drain and every heart level.
- **v1.80.0** (2026-12-07) — Meltlilith: the Alter Ego class (strong against Rider/Caster/Assassin, weak against Saber/Archer/Lancer); secret raid The Sakura Labyrinth (after the Corrupted Grail and a Grail Draft title) with Meltlilith at Level 999 draining you; as your Servant: Melt Virus, Crime Ballet, numbness, Sadistic Streak, a heart (bond) that upgrades Saraswati Meltout; synergy Two Kinds of Hunger (Predator); emblem Liquid Heart; 2 achievements with titles.
- **v1.79.0** (2026-12-07) — Grail Draft, part 2: redraw the draft pool (Grail Shard shop, once per rotation); a Night of Avengers every sixth rotation; Space Ishtar for a draft won with three Avengers; Illyasviel von Einzbern (a draft title), Miyu Edelfelt (a flawless draft, secret) and Chloe von Einzbern (a draft won with EMIYA on the team once you own EMIYA and Illya, secret); owning all three grants the Divine Protection Kaleido Liner (barrier, mana regeneration, Install a Class Card); 2 achievements.
- **v1.78.0** (2026-12-07) — the Grail Draft (Draft Mode): after a tournament title, draft 3 of 6 Servants at equal power, send one per match, a defeat makes it fall; the Avenger class (beats Ruler, NP from hits taken); 11 draft-exclusive Servants (Siegfried, Arash, Brynhildr, Achilles, Andersen, Jack the Ripper, Spartacus, Amakusa, Edmond Dantès, Jeanne Alter, Angra Mainyu); 3 achievements.
- **v1.77.1** (2026-12-06) — Combat: an Auto-attack switch; with it off, an Attack button (key A) swings by hand whenever the attack timer is ready. Two Walpurgis tests no longer depend on the clock.
- **v1.77.0** (2026-12-06) — archetype nodes 3–4 reworked so every tree has two plain nodes, two mechanic or scaling nodes and a keystone: Frozen Moment, Spell Momentum, Living Armour, Shrug Off, Long Absence and Infrastructure.
- **v1.76.0** (2026-12-06) — reworked keystones for the first five archetypes: Gluttonous Form (Devourer), Stopped Clock (Chronarch), Glass Archmage (Arcane Sovereign), Perfect Mimic (Adaptive Chimera), Empire Builder (Realm Architect).
- **v1.75.0** (2026-12-06) — Attuned Paths: only your primary (every node, its keystone and ranks) and secondary archetype (first three nodes at 50%) apply; changing a path re-attunes for 10 minutes; archetype ranks past the keystone; two new archetypes, Commander (allies, shadows, pups) and Brawler (basic attacks); 4 achievements.
- **v1.74.1** (2026-12-06) — polish after the Akashic Records realm: research and synergies with a basic-attack bonus (Worldline XXI, Alzano Curriculum, Magic Theory, Magic Off, Muscles On) finally apply; ability slots show 🃏 sealed during the Fool's World; the strip counts down to the next seal; Fool's World mechanics tests.
- **v1.74.0** (2026-12-06) — New realm: Akashic Records of Bastard Magic Instructor (Alzano Academy, Fejite, Saineria, the researchers' hideout; Celica's mansion secret zone; Magic Competition and Project: Revive Life raids; the Academy Archives dungeon). The Fool's World seals magic for 6 s of every 18 s — fists and physical skills hit +60%, enemy casters' spells fizzle.
- **v1.73.0** (2026-12-06) — Infinite Tower floor events: about one floor in seven, something waits on the stairs — a wandering merchant, a cursed treasure, a hidden shortcut, a quiet room or a fallen climber's notes; Raphael can choose for you.
- **v1.72.0** (2026-12-06) — Walpurgis duels: challenge each Demon Lord at favour 50+ (a Walpurgis Summons each); first win copies a signature technique (Drago Nova, Napalm Burst, Light of Metatron, Embracing Drain, Illusion Maze, Ashura Form, Slothful Rest); every win ranks the duel up; Octagram Sigils for two new pieces of gear.
- **v1.71.0** (2026-12-06) — Gamblers' Den: High-Roller Night (weekly points from every Den win, Soul Chip milestones) and a bigger Soul Chip counter (Realm Fragments, refills for D'Arby's patience and Aqua's purse, D'Arby's Marked Deck, two titles, a profile emblem); 8 Den achievements.
- **v1.70.0** (2026-12-06) — Gamblers' Den: D'Arby's cat bet and coin glass, Kazuma's rock-paper-scissors table with Aqua (luck matters), Terence's second floor (F-MEGA and "Oh! That's a Baseball!"), Den subtabs.
- **v1.69.0** (2026-12-06) — polish after the Tempest batch: Harvest Festival titles checked against the source (Mystic Oni for Benimaru, Shuna, Souei, Hakurou and now Kurobe; Wicked Oni; Tempest Star Wolf; Geld and Gabiru keep their race, awakened; Goblin King; Devil Lord), 7 Tempest achievements, notifications for corps, the festival and waking allies, live sleep countdowns, Statistics rows, a Harvest Festival objective, shorter Tempest intro, small fixes.
- **v1.68.0** (2026-12-06) — Tempest: seven new named allies (Treyni, Kurobe, Vester, Mjöllmile and Diablo's primordials Testarossa, Ultima, Carrera), diplomacy (the Embassy; treaties with Blumund, Dwargon and Eurazania) and a town view of every building.
- **v1.67.0** (2026-12-06) — Ramiris' Labyrinth under Tempest: the Labyrinth Gate (after floor 10 of a dungeon), fully analysed monsters as floor guardians, adventurers who pay to delve (offline too), Labyrinth Masters Apito, Kumara, Adalmann and Zegion, +dungeon loot.
- **v1.66.0** (2026-12-06) — Tempest tourism and the Founder's Festival: the Hot Spring Inn and Restaurant Street bring visitors who spend Essence (offline too); every 12 hours a one-hour festival (×3 visitors, +25% Essence and XP) with a Martial Arts Tournament for Founder's Medals (Festival Fame).
- **v1.65.0** (2026-12-06) — the Tempest Army: name a commander and their corps (Goblin Riders, Kurenai, Purple Corps, Yellow Numbers, Hiryu, Souei's Agents) takes 1/4/8-hour missions to the realms you have reached; the Barracks; the Tempest tab gets subtabs (Town, Allies, Army, Daily Life, Trade).
- **v1.64.0** (2026-12-06) — Tempest: the Harvest Festival — as a True Demon Lord, evolve your named allies (an evolution sleep, then stronger auras and assists, new titles and a level cap of 40).
- **v1.63.0** (2026-12-06) — experimental profile pictures: a pixel emblem per realm (earned from its boss) or your own uploaded picture, in the header and on the Combat tab.
- **v1.62.0** (2026-12-06) — secret realm The Slime Diaries: Seasons of Tempest (spring, summer, autumn and winter follow the clock), Milim's visit, the Great Snow Clearing, Christmas with a Santa who is definitely not Veldora, Rimuru's Diary; synergies with ATK/HP/mana-regen percentages now apply.
- **v1.61.0** (2026-12-06) — Equivalent Exchange: choose the material that pays and lock materials it must not touch; duplicates can hunt a target of their own (Scent Tracking); Combat-tab strips for Equivalent Exchange and Band Together!.
- **v1.60.1** (2026-12-06) — polish after the five realms: mana-regen passives finally count (Infinite Energy Core, Semiramis, Soul Eater Shield…), three new skills' basic-attack bonuses work, the Quartet bonus updates as soon as the loadout changes, Equivalent Exchange never spends currencies (Tarot Cards, Arrow Fragments, Grail Shards, Soul Chips), a Gintama arc strip and an episode toast, the Reincarnation tab names the key items of the secret realms you have found.
- **v1.60.0** (2026-12-06) — realm The Rising of the Shield Hero: the Legendary Shield (your hits 10%, counters, Raphtalia and Filo), shield forms, Glass, the Zombie Dragon, the Spirit Tortoise, the Wave Rift.
- **v1.59.0** (2026-12-06) — secret realm Gintama: Genre Shift (Comedy, Serious and Parody arcs every 12 wins), Hosen in Yoshiwara, the Benizakura Arc, the Silver Soul Arc, the Underground Arena.
- **v1.58.0** (2026-12-06) — realm Fullmetal Alchemist: Equivalent Exchange (skills paid in materials, +50%; double mana without), Lust, Sloth in the Briggs tunnel, the Promised Day (King Bradley, Father, the Philosopher's Stone), the Ruins of Xerxes.
- **v1.57.0** (2026-12-06) — secret realm Isekai Quartet: Band Together! (the four worlds' skills in your loadout), the Destroyer at the school festival, Field Day, Detention with Roswaal, the Principal's Office.
- **v1.56.0** (2026-12-06) — realm Made in Abyss: the Curse of the Abyss (zones are layers; going deeper pays, climbing back up strains), the Orbed Piercer, Bondrewd at the Ido Front, Faputa in the Capital of the Unreturned, the Final Maelstrom.
- **v1.55.0** (2026-12-06) — Just-in-Time Synthesis (automation research): Technology projects, crafts and raids that lack craftable materials offer to craft them first, with a have / crafted / used / left-after table.
- **v1.54.6** (2026-12-06) — contact email (`MD.CONTACT`; Settings → About and the privacy page, assembled from parts so address scrapers miss it); three timing-flaky browser checks now wait for the render.
- **v1.54.5** (2026-12-06) — Google Drive cloud save is a normal feature (the Google app is published); the Experimental switch keeps only the research views.
- **v1.54.4** (2026-12-06) — fan-game disclaimer (Settings → About, the welcome dialog, README, privacy page) and Credits for every series and its creators (in-game dialog, README).
- **v1.54.3** (2026-12-06) — privacy page (privacy.html, linked in Settings and the Google Drive card); fonts ship with the game (fonts/, subset WOFF, OFL) instead of Google Fonts, so playing sends nothing to third parties.
- **v1.54.2** (2026-12-05) — "Reset all progress" is now "Reset this slot (slot N)" and says the other slots stay; deleting or resetting a slot can also delete its Google Drive copy (checkbox, only when connected and there is one).
- **v1.54.1** (2026-12-05) — Google Drive cloud save covers all three save slots: one file per slot, "Save all slots", a load dialog per slot, automatic saves only for slots that changed; the old single file becomes slot 1.
- **v1.54.0** (2026-12-05) — Hunt: the research Scent Tracking lets you pick an enemy of a zone; about 70% of encounters become it (85% with Ranga or a Keen Nose pup), live and offline.
- **v1.53.7** (2026-12-05) — the "From realm" filter (Abilities, Gear collection) is a row of selection bubbles like the skill classes; the dropdown kept closing when the panel redrew.
- **v1.53.6** (2026-12-05) — research and Technology projects of a secret realm you have not found show as ??? (list, constellation and network views; names in "Needs").
- **v1.53.5** (2026-12-05) — Settings → Preferences → About: buttons to the game's GitHub repository and its issues (`MD.REPO_URL`).
- **v1.53.4** (2026-12-05) — every achievement of a secret realm is secret (??? until earned, no progress bar), in its usual category.
- **v1.53.3** (2026-12-05) — dungeons of secret realms stay ??? in the Dungeons tab until their realm opens (or you have been inside in an earlier life).
- **v1.53.2** (2026-12-05) — IRONMAN is real permadeath: one defeat deletes the game in the save slot (preferences and codes stay); a warning with the word PERMADEATH before switching it on, a reminder on the Combat tab, a summary of the fallen run.
- **v1.53.1** (2026-12-05) — polish: the Tower tab opens with the Rift; Overview rows and objectives for the Rift and Ascension; Reincarnation lists, Statistics and save slots know the new systems; preset "in use" no longer depends on gear order; Cycle of Rebirth never reincarnates a life that could ascend; achievement group renamed Dungeons, Tower & Rift.
- **v1.53.0** (2026-12-05) — the Multiverse Rift: weekly endless mixed-realm floors, Rift Shards and the Rift shop.
- **v1.52.0** (2026-12-05) — True Dragon Ascension: a second prestige layer above reincarnation (Dragon Factors, Dragon Tree, automatic reincarnation).
- **v1.51.0** (2026-12-05) — Statistics page (Achievements → Statistics), loadout presets (Abilities tab + quick buttons on Combat), desktop notifications for long timers, ability search.
- **v1.50.0** (2026-12-05) — 8 fun codes (NOTICE, TO-BE-CONTINUED, MENACING, DPS-METER, BEING-X, SHION-COOKING, PHOTO-MODE, RETRO), 5 challenges (NO-SAGE, GLASS-SLIME, ELINIUM, BEING-X-TRIAL, IRONMAN), 10 more lore codes (20 in total).
- **v1.49.0** (2026-12-05) — three save slots in Settings → Save: play, start a new game, copy the current game into a slot, delete; existing saves become slot 1.
- **v1.48.0** (2026-12-05) — ten lore codes hidden in item, skill, enemy and achievement texts; each earns a secret achievement with a title, all ten: Lorekeeper.
- **v1.47.0** (2026-12-05) — challenge codes HARDCORE-SLIME, NO-PREDATOR, ONE-PUNCH (switched off when redeemed, confirm to start, boss counters, secret achievements with titles).
- **v1.46.0** (2026-12-05) — fun codes (Settings → Code): EXPLOSION, GOOD-GRIEF, NOKOTAN, ARISE, I-AM-ATOMIC, STATS-NERD, SPEEDRUN, with switches; every code documented in CODES.md.
- **v1.45.2** (2026-12-05) — fix: Ranga's Pups could never start (breeding needs two parents and only Ranga existed). A wolf of Ranga's pack (parent id −1: Thick Fur, Keen Nose) is now always available as a partner; the first litter's selects default to Ranga × pack wolf.
- **v1.45.1** (2026-12-05) — polish: Raids & Quests split into Raids / Events & Minigames / Quests subtabs with a realm filter (default: this realm; the tab was ~12,000 px tall); a "From realm" filter for the Abilities list and the Gear collection (`U.homeRealm`).
- **v1.45.0** (2026-12-05) — secret realm The Disastrous Life of Saiki K.: Keep a Low Profile (attention gauge), Kusuke, the Dark Reunion, Mount Fuji, Saiki's Daily Disasters.
- **v1.44.0** (2026-12-05) — realm Frieren: Mana Suppression (demons misjudge you until your first spell), Aura, Qual and Zoltraak, the Replica of Serie, the Northern Ruins.
- **v1.43.1** (2026-12-05) — polish after the four new realms: enemy card shows an open domain (and the countdown), Drops of Diablos; Great Sage advice for wands, named shadows and Senshi's tastes; small wording fixes.
- **v1.43.0** (2026-12-05) — secret realm Mashle: Magic and Muscles (basic ×3, skills ×0.5, wand snapping), Abel Walker, Domina, Innocent Zero, Easton's Underground.
- **v1.42.0** (2026-12-05) — realm Jujutsu Kaisen: Domain Expansion (enemy domains, your domain, Simple Domain), Black Flash, Sukuna's fingers, Mahito, Jogo, Sukuna, the Culling Game.
- **v1.41.0** (2026-12-05) — realm Delicious in Dungeon: Dungeon Hunger and Senshi's cooking, the Red Dragon, Falin the Chimera, the Winged Lion, the Dungeon Depths.
- **v1.40.0** (2026-12-05) — realm Solo Leveling: Arise and the Shadow Army (named shadows Igris, Tank, Tusk, Kaisel, Beru), the Demon Castle, Jeju Island, the Gate Rush.
- **v1.39.0** (2026-12-05) — balance pass for the late realms (smooth curve, −6…−19% from One Punch Man on), Great Sage's Echo (Soul Tree), honest heavy-armour advice, 11 evolved forms for later-realm skills.
- **v1.38.0** (2026-12-05) — the shared systems catch up with the later realms: 9 cross-realm synergies (Mushoku Tensei → The Eminence in Shadow, Nokotan), Worldline Theory VI–XIII, Reincarnation lists/confirm dialog cover every newer system.
- **v1.37.1** (2026-12-05) — polish after the realm batch: Abilities-tab crash fix (copy skills at 75–99% analysis), Great Sage advice for the new traits, shorter counter advice, Overview rows for Zenkai / Hero Association / Deer Crackers, realm count in Realms, Dragon God Scale gets a use, two flaky tests fixed.
- **v1.37.0** (2026-12-05) — realm The Eminence in Shadow: Shadow Garden, Drops of Diablos, Mordred, the Sanctuary, the Knights of the Round, I Am Atomic.
- **v1.36.0** (2026-12-05) — realm Gachiakuta: Vital Instruments, Trash Beasts, Jabber, the Artificial Trash Beast, Zodyl Typhon, the Trash Mountain.
- **v1.35.0** (2026-12-05) — realm Youjo Senki: Elinium Type 95, Mary Sue, Anson Sue, Being X's champion, the Rhine Trenches.
- **v1.34.0** (2026-12-05) — realm Dan Da Dan: Turbo Granny's Curse, the Evil Eye, Turbo Granny, the Space Kaiju, the Golden Ball Hunt.
- **v1.33.0** (2026-12-05) — realm Chainsaw Man: Blood, contracts with a price, Reze, the Gun Devil, Makima, the Eternity Hotel.
- **v1.32.0** (2026-12-05) — secret realm My Deer Friend Nokotan (Deer Logic, crackers, an absurd Noko), Serious Punch (0.01% in One Punch Man), Luck Goddess' Panties as a Divine Protection (0.01% Steal) (save v29).
- **v1.31.0** (2026-12-05) — realm One Punch Man: Hero Association classes, Orochi, Boros, Garou, the Monster Association Lair, Normal Punch (save v28).
- **v1.30.0** (2026-12-05) — realm Dragon Ball: Zenkai, Kaioken, Cell, Frieza and the Cell Games, the Gravity Chamber (save v27).
- **v1.29.0** (2026-12-05) — realm Mushoku Tensei: 4 zones + The White Space, Badigadi, 2 raids, the Teleportation Labyrinth, Water God counters.
- **v1.28.0** (2026-12-05) — Technology tree: 13 cross-realm projects (materials, skills, gear recipes, a permanent engine) (save v26).
- **v1.27.0** (2026-12-05) — Ranga's Pups, Return by Death Loops, offline calibration from live play (save v25).
- **v1.26.0** (2026-12-05) — floor-100 dungeon secrets (7), X's Flattened debuff, gentler threat past floor 50.
- **v1.25.0** (2026-12-05) — realm checklist + realm repeatables, Holy Grail War automation, Sword Saint buff + crit overflow, "what is missing" tooltips, raids travel for you, reworked Overview/Upgrades/Materials/Duplicates.
- **v1.24.0** (2026-12-04) — Masterwork Servants (Servant ascension); Searchlight → Spotlight; hero mastery no longer shared.
- **v1.23.0** (2026-12-04) — the Walpurgis Banquet: Demon Lord council, favour and patronage, Clayman's trial.
- **v1.22.0** (2026-12-04) — Cabbage Season (KonoSuba event) and Tempest Trade Caravans.
- **v1.21.2** (2026-12-04) — Google Drive cloud save moved behind Experimental features (sign-in not working yet).
- **v1.21.1** (2026-12-04) — Google Drive cloud save, load a save file in Import, H in the keyboard hint.
- **v1.21.0** (2026-12-04) — secret realm To Be Hero X: Trust, Fear Erosion, Hero slot (11 hero powers), Hero Tower, two raids, Glimmer Lab.
- **v1.20.0** (2026-12-04) — the Gamblers' Den: poker with D'Arby, Terence's game room (8 Stands), Soul Chip counter.
- **v1.19.0** (2026-12-04) — Stand Arrow Awakening Trials, Avdol's tarot readings, 14 new Stands; version moved to the bottom-right corner.
- **v1.18.1** (2026-12-04) — version indicator in the header and Settings.
- **v1.18.0** (2026-12-04) — Kaijin's Forge, Shion's Kitchen, Grail Shard shop; experimental research views behind a code.
- v1.17.x — Holy Grail War Tournament, Ruler, Stands/Servants subtabs, mastery and flicker fixes, polish pass, GitHub Pages.

## Secret realm: The Elder Scrolls (v1.116.0)

- `data/elderscrolls.js`, `scripts/elderscrolls.js` (`MD.tes`, `state.tes`, default-filled), `scripts/ui/elderscrolls.js`. Lore researched
  (UESP, Wikipedia, the press); every line and joke is original, the games are pointed at and never quoted. **Secret** (order 29, between
  Kaguya and The Space Between, out of the Tower). Opens after the Project Revive Life raid **and** carrying an Arrest Warrant (recipe after
  that raid).
- **Realm rule House Rules (`houseRules`):** each zone is one game with one rule. The six main games have a good and a bad half; bosses play fair.
  - Arena, *Nothing Is Decided Yet*: HP and attack are rolled from ×0.5 to ×2.5, and the pay follows the roll (×1 on average).
  - Daggerfall, *Everything Happens Twice*: one win in eight has to be won, and pays, a second time.
  - Morrowind, *You Were Standing Right There*: 30% of all hits miss on both sides; the next one that lands brings them along. Cliff racers
    come in fours and pay half.
  - Oblivion, *They Grow With You*: every win in a row pays 2.5% more (up to +75%) and toughens the next enemy by how hard you hit; the gate
    can be closed, also by itself at 10, 25 or 50 wins.
  - Skyrim, *There Might Be a Dragon*: one enemy in 25, triple pay and a soul; three souls shout the next five enemies away. The zone gets a
    new title with every reincarnation.
  - Online, *Everybody Is the Chosen One*: the next enemy comes after 0.6 s, and strangers take 25% of the loot.
  - Secret zones: the Shivering Isles (two moods, 20 fights each), the Battlespire (five levels, a defeat sends you back), Stros M'Kai (duels:
    three touches), the Retired Servers (30 good wins a day), Sentinel (never quite explored; finished once you stop waiting).
- **A finished main rule can be carried** to the zones of other worlds (not to raids or dungeons), one at a time.
- **The clerk** asks for a name and a birth sign (13; one per life, a small bonus; the Serpent borrows another one every hour) and reads your
  crime, which stays blacked out. **Names** work on the form and in Settings, in every realm: Sheogorath lends you a spare one, Jyggalag puts
  the whole game in order for ten minutes, Todd releases Skyrim again, each of the seven heroes has a line.
- **Raids:** The Brass God Walks (9950): Numidium says no seven times, and each denial breaks only to something it has not met in this fight;
  the Totem then goes to one of seven powers for this life, and once all seven have had it all seven bonuses stay. The Greymarch (10200):
  Sheogorath fights beside you until he remembers who he is; Jyggalag allows only the next skill of your loadout, ignores critical hits and
  falls in ten equal parts, one per half second at most. Then you have his job.
- **Dungeon The Dragon Break** (×9400): two, three, four and at last six games share a room (floors 1 / 25 / 50 / 100). The guardians are two
  bosses in one; after each you follow one of its games, or both for 25% more loot. Relic Receipt for Something That Never Happened; F50
  Elder Scroll (three floors ahead in **every** dungeon, without names or odds); F100 The Other Ending; F200 **CHIM** (names and odds are
  readable, and one main rule loses its bad half).
- Skills: Staff of Chaos, Necromancer's Moon, Scroll of Icarian Flight, Oblivion Gate, Unrelenting Force, Stealth Archer (evolves into
  Stealth Archer, Again), Nobody Home, The Refusal, Wabbajack (eight outcomes), Elder Scroll. Synergy The Voice and the Storm (Unrelenting
  Force + Blessing of the Storm). Gear: Horse Armour, The Untouched Sweetroll, Fork of Horripilation (kill a zone boss with it),
  Spear of Bitter Mercy, Totem of Tiber Septim, Sword of Jyggalag. Materials Septim, Black Soul Gem, Wheel of Cheese; upgrades Haggling, One
  Iron Dagger at a Time; research Applied Dragon Breaks + Prisoner Studies; technology Silt Strider Stop; caravan route The Imperial City.
- **Reincarnation:** sign, crime, streak, souls, mood, Battlespire level and the Totem bonus of this life reset; names, titles, the seven
  endings, the job, finished rules, the carried rule and CHIM's choice stay.
- On 2 February every boss gets a Wabbajack, free of charge. Whoever answers to Sheogorath's name and has his job gets a second adviser.
- **Engine:** dungeons can have rules of their own (`MD.dungeons.own`), ask a question after a guardian, own events and floors rolled in
  advance (`DG.sight`); a zone rule can set its pause and pay (`zone.rates`); gifts are a source of gear (`quest`); a rule can rename an
  enemy, refuse a hunt or a meal. The fight recording was made anew: it also covers the order of the dice, every log line and a hash of
  the whole save, so a new realm changes every group. Replayed with the dice reset before each fight, the old fights are the same.
- **Wiki fix:** the dungeon pages asked for the name of an evolved skill from a module the wiki does not load; every page is now opened with
  spoilers on in tests/browser.js.

## Secret realm: Cosmic Princess Kaguya! (v1.115.0)

- `data/kaguya.js`, `scripts/kaguya.js` (`MD.kaguya`, `state.kaguya`, default-filled). Lore: Shingo Yamashita's 2026 film (Iroha and the
  girl from the utility pole, Tsukuyomi, KASSEN, Black OnyX, the Yachiyo Cup, the graduation concert). The film's twist appears only in
  what the last raid gives. Jokes and chat lines are original, no lyrics. **Secret** (order 28, before The Space Between, out of the Tower).
  Opens after the Magic Competition raid **and** carrying Glowing Bamboo (recipe after that raid).
- **Realm rule Going Live! (`goingLive`):** each fight has a show score: a new skill +8, a used one +2, the same one twice in a row −4,
  a crit +1 (max 10), a stun interrupt +12, dropping below 25% HP +20. A win gives 10 fans × (1 + show/50), a loss 20 × show/50; bosses ×10,
  envoys ×5, an Encore ×2, raid clears +1,500. Six ranks (0 / 1k / 5k / 20k / 60k / 150k), each +6% damage, +8% Essence, +8% materials in the
  realm. The points also fill the hype meter: at 100 an Encore (20 s, +40% damage). From the first rank a **Lunar Envoy** can replace a zone
  enemy (1.5% per rank): its Silence takes 30 hype, losing to it all of it. On **the Moon** nobody watches: no fans or bonus, rewards ×1.5.
- **Reincarnation:** fans and hype reset; best, counters and the **Happy Ending** (first Graduation Concert clear: +3% damage, +5% Essence
  everywhere) stay.
- Zones: Iroha's Neighbourhood (8900), Tsukuyomi (9000), The KASSEN Arena (9100), The Yachiyo Cup Stage (9250, boss **Akira Mikado**, 51 EP);
  secret **The Moon** (9180; fully analyse a Lunar Envoy). Raids **KASSEN: Black OnyX** (9550, three rounds; Boost Bazooka + Castle Breaker) and
  **The Graduation Concert** (9900; Eight Thousand Years + The Unfinished Song). Dungeon **The KASSEN Ladder** (×9000; relic Inudoge Keychain;
  F40 One More Song!; F100 Robe of Feathers; F200 The Song That Never Ends).
- Synergy Crowd Favourites (One More Song! + Absolute Luck); materials Fan Letter, KASSEN Token, Lunar Silk; craft Tsukuyomi Stage Outfit,
  Verified Channel Badge; upgrades Answer the Fan Mail, KASSEN Practice; research A Theory of Happy Endings + Audience Analytics; technology
  Hologram Stage; caravan route Tsukuyomi; 7 secret achievements (title Happy Ending).
- The Space Between asks for every other world, so it now asks for this one too (saves that already found it keep it).

## Combat rules: realm rules out of combat.js (v1.114.4–v1.114.9)

Owner's choice from the Dec 23 code review (item 1), merged by Claude in seven PRs on Dec 24 with no change in play.

- **Why:** `hitEnemy`, `enemyAttack`, `fightStep`, spawn, victory, defeat and the abilities called about 47 modules by name,
  so every realm edited the engine.
- **How:** `MD.combat.rule(point, order, id, fn)`. A realm's script registers its rule at a named point, and combat runs a
  point's rules lowest order first (`C.run`), or until one returns `true` (`C.stop`). 67 points and 192 rules;
  ARCHITECTURE.md §7 has a table per function. Activities (dungeons, Tower, Grail War, Simulated Run) register with
  `MD.combat.activity`.
- **Safety net:** the fight recorder (tests/fights.js, PR 0) runs thousands of fights with fixed dice. Every PR matched it
  number for number without re-recording, because the order numbers keep the old sequence of multiplications.
- **Moved functions:** the Deer Cracker to realms.js (`MD.realms.nokotan`), X's Flattened to herox.js (`MD.heroX.flatten`).
- **Found on the way:**
  - The Holy Grail War could start during a Simulated Run (fixed in v1.114.9).
  - The Rift browser check waited a fixed time (now it waits for the banner).
  - `node tests/mechanics.js --seed=1000` fails the Glass Archmage echo check (pre-existing; in CHECKPOINT.md).
- **Left as it is:** `estimate` (Great Sage's odds model) still has one rough term per realm, since each term only makes
  sense next to the others. Raids (`rt.raid`, `MD.raids`) and the dungeon's between-rooms phase are core systems.

## Utility skills (v1.111.0)
Files: `data/utility.js` (8 skills, `foodChain`, `utilityConfig`, their sources), `scripts/utility.js` (`MD.utility`, the ✦ rule texts in `MD.sig.SIG`,
the Soul Tree node `treasuryVault`), `PANELS.inventory.utilityCard` in ui.js, `.util-card` in components.css.
- **State** `state.utility` (default-filled, kept through reincarnation): `bank` (seconds), `gospel`, `mitsugoshi`, `keep`, `autoBreed`, `eggDay`,
  `polishDay`, `vault`, `trail`.
- **Hooks**: gameLoop (`tick`: bank, Food Chain, autopilots, polish), trade.js `settle` (`saleBonus`), pups.js `breed` (`litterMult`), tourism.js
  `visitorsPerHour` (`showMult`), expeditions.js (`trailExtra`), prestige.js (`carry`), alchemy.js (the vault never pays), dengames.js `rps` (Party Tricks).
- **Room of Spirit and Time** shifts caravans, the litter and evolution sleep back by the time spent, then runs `MD.offline.apply` at full efficiency;
  blocked during raids, dungeons, climbs, Grail War and Simulated Run.
- **Owner decisions (2026-12-13)**: Food Chain yes; time bank cap 4 h; Treasury 10% (25% with Pandora's Vault); minigames are never auto-played.

## Minigame skills (v1.112.0)
Files: `data/minigameskills.js` (5 skills, more `foodChain`, `minigameConfig`, `minigameRiders`), `scripts/minigameskills.js` (`MD.mgs`, ✦ texts).
- **State** `state.mgs` (default-filled, kept): `records{ equipId: true }` (Researcher), `telepathy` (on/off), `masayuki` (tournament wins over him),
  `explosion` (Cabbage Season index it was used in).
- **Skills**: Researcher (forge marker ×0.7 from strike 2 via an accumulated phase in `U.forge`; a flawless forge records the item, then "Kurobe forges it"
  gives good ×3), Telepathy (den.js/dengames.js: tell and catch chance 1, no false alarms, patience cost 2; toggle in the Den), Tempter (walpurgis.js
  `choose`: flips the worst negative favour delta once per banquet; +1 Walpurgis Summons per banquet), Chosen One (tourism.js `hold`: first lost round
  counts as won; medals ×1.25), Just as Planned (cards.js `place`: once per Conquest a zero-flip card flips its weakest enemy neighbour).
- **Riders**: Great Sage line (Twenty-One bust chance; Raphael shows the hole card; Ciel turns one wrong Higher/Lower guess a game into a push), Fool's
  World (duel button: hexes/auras and waiting mods ignored for a turn), Predator line (Draft: Beelzebuth eats 2, Azathoth's offer always holds the best
  card; Demon Purge: Beelzebuth devours bosses whole), Black Lightning (Demon Purge weapon 4, chains to 2), Thought Acceleration research (Shift: 3 s at
  quarter enemy speed, 12 s recharge), Herta's magic (free 1★ blessing at run start, one reroll per fight), Explosion (Cabbage Season: 10 catches once a
  season), Silver Wolf (Exploit +5 s, twice per boss), Daily Training (kills quest ×2, Penalty Zone clock ×1.25).

## The Captain's achievements (v1.113.0)
`MD.achievements.captain` in scripts/achievements.js; state `achievements.captain = { corrected, savvy, rum, compass, wanted{ abilityId: playtime } }`.
- **Name check** `name(raw)`: normalises (upper case, a leading THE, spaces and punctuation ignored); the name without the rank corrects and unlocks,
  with the rank gives a "Confirmed" line only. Plain text, not a hash: the achievement's own name says it. Called by the code box (before codes) and the name field.
- **Savvy?** `onVictory(hp, maxHp)` at the top of `combat.victory()` (before on-kill heals); `onLuckSave(chance)` from `equipment.luckySaved(what, chance)`.
- **Rum** `rt.fight.rumFull` (full stack at spawn) and `onPotion(f)` after each Full Potion.
- **Compass** `note(enemy)` on every absorption (live and duplicates), `target()` (oldest unowned), `decoded(target, acquired)` (`COMPASS_WAIT` 3600 s).
- Achievement data may carry `mods` (added by `MD.achievements.mods()`); only *Captain* (+1 luck) uses it.

## The System (v1.104.0, code PLAYER)
Files: `data/system.js` (`systemConfig`, `systemStats`, `systemQuests`, `systemJobs`, `systemHidden`), `scripts/system.js` (`MD.system`), `PANELS.system`
and `U.sysWindow`/`U.sysOffer` in ui.js, System styles at the end of components.css, `drawSystem` in background.js.
- **State** `state.system` (default-filled, kept through every reset): `awakened, xp, level, points, alloc, respecDay, seen, daily{ day, quests[{id,n,base}],
  done, streak, best, total }, penalty|null{ day, left, active }, job, jobReady, jobQuest|null{ kills }, hidden{ id: ts }, title, counters{ floors, clutch,
  penalties, nightOwl }`.
- **Hooks**: stats.js (`MD.system.mods()`: atkPct/hpPct/defPct are separate multipliers), combat.spawn (`onSpawn`: Penalty Zone), combat.hitEnemy
  (`firstStrike`: Assassin), equipment.imprintCap (`imprintBonus`: Devourer), prestige (`onReincarnate`), gameLoop (`tick`), bus `combat:victory` /
  `combat:defeat` (job trial, penalty, clutch wins) and `dungeon:floor` (quest counter). The code's switch never gates the feature: only `awakened`.
- **Penalty Zone and the Job Change trial count only ordinary zone fights** (`MD.system.ordinary()`: no raid, dungeon, Tower or Grail War).
- **Owner decisions (2026-12-13)**: overlay theme, not a replacement UI; awakening codes as a new category; awaken right away (the Job Change still needs
  Solo Leveling); Penalty Zone costs only the streak; Player Level survives reincarnation.

## Great Sage's Card Table (v1.103.0)
Files: `data/cards.js` (config, Great Sage's Wheel, card kinds, card backs, 5 achievements), `scripts/cards.js` (`MD.cards`: cards, deck, clash
engine, the four games, rewards, sanitize), `PANELS.cards` in ui.js (Raids & Quests › Card Table), card styles at the end of components.css.
- **One game at a time** in `state.cards.game` (mode `duel` | `draft` | `conquest` | `hl` | `bj`); a finished game keeps its `result` until
  the player presses Done (`MD.cards.close()`). Cards are snapshots `{ id, p, el, k }` so a level-up mid-game changes nothing.
- **Enemy power**: boss decks use the realm's own skills (never dungeon secrets or hidden skills) around a curve
  `2.8 + 6.1 × (1 − e^(−i/12))` by realm order (Jura 2.8, Frieren 7.8, The Space Between 8.4), ±0.35 per class step, plus the boss as a card at +3.
  Draft floors: `2.0 + 0.3 × (floor − 1)`, offers ≈ +2 above.
- **Tuning (bot, phase-5 saves, "play the strongest card")**: Duel wins against the current realm's boss 60–100%, earlier bosses ~100%, The
  Space Between 27% with a full collection; Conquest is harder (≈20–60% at the frontier); Draft averages ≈5 floors, ≈5–11% full clears.
- **Balance**: the Gamble never returns more than the stake on average; rewards are capped at 6 rewarded wins a day and sized to
  about 1% of a stockpile per win (first wins per boss sum to ≈10–14% once). No new power enters the game: backs are cosmetic, the
  achievements give their usual points.

## Experimental features (lab code)
- The research **Constellation** and **Network** views are hidden for now (owner: they need a rework); Research shows the
  List view. Settings → Code → `GREAT-SAGE-LAB` unlocks a toggle "Experimental features" that shows them again
  (`settings.labUnlocked`, `settings.experimental`, `MD.admin.labOn()`). Not admin mode: no Admin tab, nothing else changes.
  Put future work-in-progress features behind `MD.admin.labOn()` too.

# Feature log (newest first)

## Balance overhaul (v1.97.0)
- **Why:** balance pass 2 showed enemies stopped mattering after hour 3: zone multipliers grew ≈×75 from Fate to The Space Between,
  the player's damage by thousands; frontier regulars died in 0.001 s and %-regen (up to 40%/s) outhealed everything.
- **Threat curve (`MD.threat.CURVE`):** factor = (min(mult, knee) / from)^exp × (mult / knee)^exp2 above `from` = 150, knee 4000.
  Zone enemies hpExp 2.0 / atkExp 0.75, raid enemies (`d.raid`) 1.6 / 0.8, exp2 1.0 / 0.5; zone bosses (not raid) up to 3× HP
  (smooth from ×150 to ×500). `MD.combat.spawn` and `estimate` apply it, so dungeons, tower, rift and offline all follow. Kill
  Essence/XP ×1.25 (same ramp). Rewards otherwise still follow the plain multiplier.
- **TenSura ranks:** EP = √(effective HP × effective ATK) × 10. Ranks from the light novel's EP scale: F <1K, E, D, C-, C 2.5K, C+,
  B-, B 5K, B+, A- 9K, A 100K (Hazard), Special A 200K (Calamity), S 2M (Disaster), SS 5M (Catastrophe), then lore-benchmark SS
  classes: Demon Lord 12M, Awakened Demon Lord 30M, True Dragon 80M. Jura ends around A-, JoJo to One Punch Man are Special A,
  S from Nokotan, SS Catastrophe from Youjo, Demon Lord from Delicious, Awakened from Shield Hero, True Dragon at the end of Between.
- **Regen cap:** `MD.stats.REGEN_CAP` 0.05: flat + % regen scaled down to 5% of max HP/s (`s.regenRaw` keeps the uncapped
  value; the stats panel shows "(capped)").
- **Separate multipliers:** archetype node/rank and meal `atkPct/hpPct/defPct` go into `sep` and multiply at the end (`s.sepMult`).
- **Material upgrades:** every realm material upgrade with cap ≥10 and growth ≥1.3: cap ×4, growth 1 + (g − 1) × 0.3 (lifesteal
  ones cap ×2, growth × 0.5). Test: the last level costs ≤50,000 items.
- **Ability costs:** `MD.abilities.manaScale(s)` = 1 + max(0, maxMana − 500) / 4000 on every mana cost.
- **Verified** with the Balance lab bot (tests/balance.js 40) over five runs; runs 1, 2 and 4 found a raid wall (Spirit Tortoise,
  raid bosses had the zone-boss bonus) and a zone-boss wall (Igris: boss ATK, then boss HP too high), all fixed. Log: project folder
  `balance-passes/2026-12-12-overhaul.md`.

## Balance lab (v1.96.0)
- **Where:** Admin tab → ⚗️ Balance lab (opens `lab.html` in a new tab; also works from a download, file://). Not linked anywhere else.
- **Isolation:** lab.html replaces `Date` with a fake clock (`window.MD_LAB_CLOCK.t`) and hides `localStorage` before any game script
  loads, so the save manager falls back to memory. It loads index.html's scripts minus ui.js/main.js (a test keeps the list in sync),
  then `scripts/balancebot.js` and `scripts/labpage.js`. The game never loads the bot.
- **Bot (`MD.balanceBot.create(opts)`):** the 2026-12-12 smart bot: loadout optimiser per fight, Tempest, pups, army, kitchen, Star
  Rail, Saiki, ULTRAKILL, Fate, item goals, raids and keys, reincarnation/ascension. `run(seconds)`, `status()`, `waitingOn()`,
  `report()` (kind `md-balance-report`, realms with hour and life, events, hourly snapshots with export codes). Secret realms count
  as found once their normal requirements are met.
- **Speed:** runs in chunks through a MessageChannel so a background tab keeps full speed; the first hours take seconds, late game
  is slower (40 game hours ≈ 25–40 min).
- **CLI:** `node tests/balance.js 40 --out=<dir> [--no-prestige] [--save=<file> --start-hour=N]` writes report.json and saves/.

## Balance pass 2026-12-12 (v1.95.5)
Full log, charts, scripts and save export codes: the project folder `balance-passes/2026-12-12.md`. Measured on v1.95.2 with a
smarter bot that uses the realm mechanics (loadout optimiser per fight, Tempest, pups, army missions, kitchen, Star Rail paths,
Saiki attention, Ultrakill Terminal and arms, Fate ascension and Command Seals, item goals for realm unlocks) and reincarnates
when Souls pay (Soul Tree and Dragon Tree bought).
- **Result on v1.95.2:** Akashic at 29.6 game hours, Devourer Unbound cleared at 32.8 h, 5 reincarnations, 0 deaths.
- **Skill level prices:** each realm's `upgrade.base` was ≈×10 per realm while income grew ≈×2, so most skills found after Dragon
  Ball never left Lv1. Rebased per realm so Lv2 ≈ 0.3 h of income on arrival (factors rise ×1.3 per realm so later skills never
  get cheaper than earlier ones). Late evolutions follow their base skill's realm. Tests: no level starts above 1e14, no skill
  costs more than 2e16 to max.
- **Power scaling (not changed, owner decisions):** the player outgrows enemies by far: frontier regulars die in under 0.1 s from
  hour 3 on; realms are gated by raids, keys and unlock items, not fights. Removing one power source at hour 33 slows kills by:
  Essence upgrades ×21.7, passive levels ×3.0, loadout ×2.1, research ×1.7, servant ×1.6, gear and level ×1.3; Tempest, pups,
  shadows, meals, archetype nodes and the Dragon Tree add 0–4% each. Damage comes from crit 75% × crit damage 8.25 × +715% damage.
- **Friction noted:** after a reincarnation the KonoSuba unlock needs a new Spirit Core, and the kitchen or Spirit Resonance can
  eat it. Fixed in v1.95.6: realm unlock items count once found this life.

## Balance pass 2026-12-09 (v1.95.2)
Full log, charts, the measuring scripts and save export codes for every realm: the project folder `balance-passes/2026-12-09.md`
(every balance pass is logged there). Measured on v1.95.1:
- **Method:** a bot (tests/sim.js plus hourly snapshots, never enters secret realms on the main run) from a fresh save; a
  required-power curve (scale a fixed build's ATK/DEF/HP/regen until Great Sage's odds are even) for every enemy, boss and raid
  phase of all 32 realms; a per-hour "what blocks the next realm" check (raid unlocked / fight / key Essence / materials).
- **Raid keys:** key prices grew ≈×3 per realm while income grew ≈×1.7; gate keys cost 0.7 h of income at Fate, 8 h at Chainsaw
  Man, 37,000 h at Shield Hero. Repriced 53 keys (One Punch Man on, Mushoku/Dragon Ball gate keys, Nokotan, Ultrakill, Quartet,
  Mashle, Saiki, Gintama, Star Rail, The Space Between) to ≈0.75 h / ≈1.5 h at the bot's income there; materials unchanged.
  Test: no raid key above 2e14 Essence.
- **Key reserve:** Auto-Upgrade bought the cheapest upgrade every second, so Essence never reached a key's price.
  `MD.automation.keyReserve()` (Automated Quartermaster on, raid never cleared, recipe known, other materials in hand → the
  cheapest such key's Essence) is left alone by Auto-Upgrade. Tests added.
- **Result:** Akashic opens at 31.5 game hours instead of 44.4 (single runs; chest luck moves a realm by an hour or two). Longest
  waits left are rare materials (Demon Soul, Dark Matter, Grail Shard).
- **Open, not changed (owner decisions):** % regen stacks to ≈13% max HP/s by hour 5 (Ultraspeed + Infinite Regeneration,
  Iron Hide) — the bot never died after hour 6; zone bosses weaker than their zone's regulars in 8 realms; late skill upgrade
  prices (5e14…3e21) unreachable, same pattern as the old keys (fixed in v1.95.5); the Devourer's odds stay ≈0.94 however strong you are (it copies
  you), so the bot never challenges it; secret realms are mechanic-heavy and only roughly measured (an end-game character clears
  all nine in ≈4 h).

## The final realm: the original design plan (owner, Dec 7)
- **The FINAL realm: The Space Between** (owner design, Dec 7; built in v1.83.0, see the next section). Original setting
  (no series): the void between every visited world; the threat is **the Devourer**, a version of you from a world where nobody
  stopped you. Great Sage / Raphael / Ciel narrates (a touch of Tensura).
  - **Secret realm with its own border style** (a unique frame/colour on its realm card, strip and banners, unlike other secret
    realms). **Unlocks only after finishing ALL other realms, secret ones included** ("finished" to define: e.g. every realm's last
    main-zone boss defeated, or its emblem earned). As a secret realm it stays out of the Tower and the Rift and does **not** become
    True Dragon Ascension's final boss or the Rift reference (`ascension.finalBoss` uses the last non-secret realm) — so no
    ascension difficulty jump. Future realms added later must also count towards its unlock.
  - **Realm rule Echoes:** every enemy is an Echo of a monster from an earlier realm and brings that realm's rule into the fight
    (Fool's World seal, Weakness Break, the Abyss curse…); Great Sage shows the coming rule.
  - **Zones:** The Threshold (mixed Echoes, one rule) → The Hall of Broken Mirrors (enemies copy one loadout skill) → The Archive of
    Endings (worlds the Devourer won; two rules at once) → The Graveyard of Worlds (long fights: the void eats your buffs/allies) →
    The Hollow Throne (boss: the Devourer, first form — copies loadout, Stand, Servant, Hero, Path; its Hollow Sage mirrors your
    wisdom tier). Secret zone **The Empty Cave** (Rimuru's first cave, nobody there; Veldora's echo; unlock: every realm emblem or
    fully analyse an Echo of yourself).
  - **Raids:** The Parade of Ends (boss rush: one weakened raid boss per earlier world, in order) · **The Devourer Unbound** (true
    final raid: each phase seals one of your slots; win the phase to take it back; last phase you and Predator alone) · optional
    **Hunger Itself** (after every achievement; pure challenge, no power reward).
  - **Dungeon Inside the Stomach** (Predator's stomach: floors run through your realms in order; boons = your own absorbed skills,
    amplified). Relic **the Stomach's Key** (+25% materials, boons one level higher). F40 **Imaginary Space**; F100 **The First Slime**.
  - **Skills:** Echo Step (passive: ignore the first Echo-rule hit per fight) · Mirror Guard (active: reflect the next enemy skill
    for 4 s) · Last Chapter (passive: +1% damage per realm whose final boss you beat, max +30%) · Void Hunger (passive: heal 5% when
    an enemy buff/regen ends early) · **Veldora's Echo** (Divine Protection, secret zone: +15% storm damage, +10% max HP, once per
    fight below 30% HP a 2 s stun roar) · **Imaginary Space** (active: store 30% of damage dealt for 8 s, release as one
    armour-ignoring hit) · Parade's Memory (passive: +5% boss damage per different raid ever cleared, max +50%) · **Devour the
    Multiverse** (signature: devour below 25% HP, bosses 10%; each success permanently copies a small random stat bonus from that
    enemy's realm, max 20).
  - **Rewards:** **Hollow Crown** (God gear: +10% all stats per realm rule active in the fight) · **The First Slime** (relic: "says
    nothing, does a lot" — +3% all stats per unique-skill tier unlocked) · title **The One Who Stopped It** (+5% Essence/XP) ·
    Hunger Itself: emblem half slime / half void + title **Hungerless** (no power). Materials Void Shard (Crown, keys), Mirror Glass
    (upgrade: Mirrors copy you less), Echo Fragment (research: see / reroll the next Echo rule). An epilogue (the Sage's last report +
    credits) after the first Devourer Unbound win; the game carries on.
  - **Design guard:** copies must feel fair — Great Sage shows what was copied, and every copy has a weakness (one level behind you,
    no Command Seals, etc.). The usual realm checklist applies (synergy with Predator, a skill evolution, tech, upgrades, research).

## The final realm: The Space Between (v1.83.0)
- Owner (Dec 7): an original final realm ("number 2"): the void between the visited worlds; the threat is you from a world where nobody
  stopped you. Secret, its own border style, opens only after **every** other realm is finished (secret ones too). Boss design chosen by
  the owner: an exact copy that **has nobody** (core) + **devour it back** (interrupt its copied skills); the Unbound raid's second phase
  adds **one moment behind** and the **analysis race**. Data in **data/between.js** (`betweenConfig`), logic in **scripts/between.js**
  (`MD.between`). Credits: an original world (README spoiler block).
- **Unlock** (requirement type `allRealms`): the last main-zone boss of every other implemented realm (`MD.avatars.bossOf`) defeated in
  this life; once found `flags.betweenFound` keeps it open through reincarnations. Realm card and its ??? card, its combat strip and its
  raid banners carry the `.finale` border (a turning conic gradient; still with Reduce motion). Secret: out of the Tower and the Rift;
  not the Ascension/Rift reference (those use the last non-secret realm).
- **Echoes** (rule `echoes`): enemies with trait `echo: { rule }` (14 generated Echoes, one per carried rule, from a regular of that realm:
  name, icon, element and weaknesses, normalised stats) or `echo: { any }` carry a realm rule into the fight: `en.echoRules`, and
  `MD.realms.has()` answers true for it while that enemy is the fight (`MD.between.echoHas`) — so Muscles, Elinium, Blood, Turbo
  Granny's Curse, Shadow Garden, Chantless Magic, Deer Logic, Cursed Energy, the Fool's World, Weakness Break, the Legendary Shield,
  Preparation, Encounter Learning and Vital Instruments work unchanged. Stats are recomputed at each spawn. The Archive (`echoes: 2`)
  and Hunger Itself carry two rules. The Combat strip shows the rules live (`U.betweenState`).
- **Mirrors** (trait `mirror`): copy one loadout skill as a charged attack every 5 s (mult 2.5 + 0.35 × its mult, max 6; −3% per Mirror
  Polish level); the odds model counts it. **Hunger** (trait `hunger`, the Graveyard): after 15 s, every 6 s the void eats your buffs and
  10% mana.
- **The Devourer** (trait `devourer: { phase }`; zone boss `devourerThrone`, raid phases `devourerUnbound1–3`, `hungerItself`): you stand up
  at full HP (a fair copy); its HP = your solo damage per second (no party, pups, shadows, shield; `estimate(…, { solo: true })` against a
  dummy with your DEF) × `fight` s; armour = your DEF; it deals your max HP in `fight × lead` s (lead < 1: alone you lose), 60% basic
  attacks at your interval, 40% charged copies of your loadout, Stand, Hero and Servant (every 6 s, 2.2 s wind-up). A copy that is cut
  short (any interrupt, erase, steal…; detected in `combatTick` — a charge that vanished without `landed`) is **devoured back**: gone for
  the fight, +10% damage to it. Phase options: `seal` (a random loadout active cannot be cast: `MD.between.sealed`), `behind` (sources in
  its snapshot ×0.6, new ones ×1.3, snapshot refreshed every 15 s), `race` (it reads 2.4%/s; you 1%/s × tier 1/1.5/2 + 12 × tier per
  Focus; first to 100 gets +30%), `friends` (allies +50%), `echoes`. Own odds model (`MD.between.estimate`): lead × (full ÷ solo damage)
  × interrupts / presets / race / seal factors. Reference (lvl 120, upgrades 30, no allies, Great Sage): Throne 0.92, with allies 1.35.
- Zones (mult): The Threshold 10200 · Hall of Broken Mirrors 10350 · Archive of Endings 10900 · Graveyard of Worlds 11600 · Hollow Throne
  11800 (boss the Devourer, 60 EP) · secret The Empty Cave 11000 (fully analyse your Reflection): Veldora's Echo, a small blue echo.
  Reference odds: regulars 5.4 → 5 → 4.4 → 4.1 → 2.9.
- **Raids:** The Parade of Ends (10800; nine echoed raid bosses in order — Orc Lord, DIO, Angra Mainyu, Orsted, Cell, Makima, Sukuna,
  Father, the Voracity — each scaled from ×4 down to ×2 at the reference, full heal before each) → Parade's Memory · The Devourer
  Unbound (11200; the Hollow / One Moment Behind / All of You) → Devour the Multiverse + the epilogue (`between:epilogue`, once) ·
  Hunger Itself (12000; after the Unbound raid and requirement `achievementsAll`: every visible achievement plus every secret realm's,
  not lore codes or challenges) → title Hungerless + emblem.
- **Dungeon Inside the Stomach** (pool: every Echo, Wandering Echo, Shard Walker, World Husk): relic The Stomach's Key; F40 Imaginary
  Space; F100 The First Slime.
- **Skills:** Echo Step (copy: ±8% per Echo rule) · Mirror Guard (copy; status `mirrorGuard`: reflect a charged attack; evolution
  Infinite Reflection: two, ×2) · Last Chapter (copy: +1% damage per finished realm, max 30%) · Void Hunger (absorb: heal 5% when any
  charge is cut short) · **Veldora's Echo** (Divine Protection, copy: +10% HP, +8% damage, a stun roar once per fight below 30% HP) ·
  Imaginary Space (status `imaginary`: 30% of your hits stored for 8 s, released armour-free) · Parade's Memory (+5% boss damage per raid
  ever cleared, max 50%) · **Devour the Multiverse** (tag `devour`: ×12; below 25% / bosses 10% the enemy is gone; +1% to a stat of its
  realm, `state.between.copies`, max 20). Gear: Hollow Crown (God: +10% ATK/HP/DEF/damage per Echo rule), Mirror Mail, The Stomach's Key,
  The First Slime (+3% per unique-skill tier). Synergy Endless Appetite (Devour the Multiverse + Void Hunger).
- Materials Void Shard, Mirror Glass, Echo Fragment; upgrades Void Tempering, Mirror Polish; research Echo Reading (+15% vs Echoes) +
  Know Thyself (repeatable); technology Void Engine; caravan route. `state.between` (default-filled, sanitised, kept). 10 secret
  achievements (titles The One Who Stopped It, Hungerless); emblems Cracked Mirror (realm) and Hungerless (avatars `achievement`).

## Secret realm: Honkai: Star Rail (v1.81.0)
- Owner (Dec 7): secret realm, every arc up to Planarcadia, the most zones of any realm, all Paths, a raid per arc boss, a Divine
  Protection for Silver Wolf LV.999 (the strongest), tied to Aha/Elation; the "Ice Elation" (isolation) joke. Lore researched (Fandom,
  TV Tropes, Icy Veins, Game8, Noisy Pixel): Planarcadia ended in v4.7 (Nov 2026) with the Voracity and the Starfroster. Notes at the top
  of **data/starrail.js**; logic in **scripts/starrail.js** (`MD.starrail`). HSR elements map: Ice → water, Wind → sonic, Quantum →
  arcane, Imaginary → holy. The interlude chapter "Universal Equilibrium" is not included (sources unclear).
- Realm `starrail` (order 28, secret; unlock Jatice + carry an Astral Express Ticket, recipe after Jatice). 18 main zones (Herta 2,
  Jarilo-VI 3, Luofu 3, Penacony 3, Amphoreus 3, Planarcadia 4; mult 8100 → 9500, boss Live Stream Assistant, 52 EP) + secret zone The
  Stellaron Hunters' Hideout (fully analyse a Voidranger: Distorter; Kafka, Silver Wolf). New requirement type `zoneCleared`.
- **Weakness Break** (rule `weaknessBreak`): Toughness 100 (bosses 200) at spawn; hits of an element with affinity > 1 wear it down
  (basic 10, ability 25); at 0: stun 2.5 s, +25% damage taken for 6 s, then it refills. `implant` tag (Canvas of Colour, Allow Changes?):
  every element counts for 10 s. Canvas Peacock has no weakness. Odds model: ×1.1 when you can hit a weakness. Enemy card shows it.
- **Paths** (`starrailConfig.paths`, `state.starrail.path`): nine, one at a time, blessing everywhere (stats via `MD.starrail.mods()`).
  Destruction open from the start; the others lit by the arcs' raids (Erudition ← Herta; Preservation ← Jarilo; Hunt and Abundance ←
  Luofu; Harmony and Nihility ← Penacony; Remembrance ← Amphoreus; Elation ← Planarcadia). Paths dialog from the realm strip.
- **Raids** (one per arc boss, chained): Antimatter Legion (Doomsday Beast) · Mother of Deception (Cocolia, rises once) · Ambrosial
  Arbor (Phantylia) · Harmonious Choir (The Great Septimus) · Irontomb · Final Phantasmoon Games (Caustide → the Voracity). Each opens
  when its arc's last zone is cleared and the previous raid is done; each gives one signature skill (Stardust Ace, War-Flaming Lance,
  Azure's Aqua Ablutes All, Vox Harmonique Opus Cosmique, Mem the Memosprite, Aha Instant). Odds at the reference build: Doomsday 2.8 →
  Voracity 1.1 (Akashic raids 1.8/1.4).
- Dungeon **The Simulated Universe** (relic Curio of the Aeons; F40 Herta's "It's Magic, I Added Some Magic"; F100 the Trailblazer's Bat).
  Copies/absorbs: Void Rend, Automaton Core, Abundance's Shapeshift, Dream Bubble (evolution: Clockie's Encore), Black Tide Hunger, Canvas
  of Colour, Kafka's Strings, Allow Changes?. Synergy Imbibitor of the Waters (Azure's Aqua + Water Blade). Materials Antimatter Shard,
  Geomarrow, Dreamflux, Coreflame, Pixcoin; upgrades Trailblaze Power, Dreamscape Memory; research The Path of the Trailblaze +
  Simulated Universe Runs; tech Astral Express Engine; caravan route; gear Trailblazer's Coat, Astral Express Badge; emblem Astral
  Express Ticket.
- **Silver Wolf LV.999: God Mode** (`silverWolf999`, Divine Protection, the strongest): +30% ATK, +10% crit, +0.8× crit damage, +20%
  accuracy, +15% damage, +30% boss damage; immune to crowd control (stun, fear, swallowed, time stop); Weakness Break follows you
  everywhere and every hit counts as a weakness. Granted by `MD.starrail.tick` when every Star Rail achievement is earned and floor 100
  of the Simulated Universe is reached — Aha hands it over. **Aha's favourite player:** God Mode + the Path of Elation adds +10% damage,
  +10 luck, +0.2× crit damage.
- **Ice Elation** (say it: "isolation"): wins on the Path of Elation with only water (Ice) actives in the loadout and nobody in the party
  count in `state.starrail.ice`; secret achievement at 50 (title Ice Elation (Isolation)).
- `state.starrail = { path, breaks, ice }` (default-filled, kept; Paths re-open with their raids after a reincarnation — said in the
  Reincarnation tab). 13 achievements (12 realm-secret + Trust Me, This Is Tier 0 for God Mode, title Player Two; others: Trailblazer,
  Pathstrider). Credits: HoYoverse (miHoYo), README spoiler block.
- **Castorice: Mooncocoon** (v1.81.1, `castorice`, passive, `hiddenUntilOwned`): `MD.starrail.cocoon()` runs in combat.js right after
  the Resurrection Bracelet on a killing blow: back up at full HP, once every `starrailConfig.castorice.cooldown` (600 s) of play, −30 s
  per level (330 s at level 10); timer saved in `state.starrail.cocoonAt` (play time), count in `cocoons`. Found on a plain
  `combat:defeat` in an Amphoreus zone (Okhema, Castrum Kremnos, the Black Tide) once the Irontomb raid is cleared. Overview row
  "Mooncocoon"; secret achievements Not Yet, Said Death and Mooncocoon (25 catches, title Held by Death) — not realm-tagged, so God
  Mode's requirements stay the same.
- **Path slot** (v1.82.1): `pathSlot` in the Combat panel (after the Servant slot, `.slot.path`), key W → `ACTIONS.srPath`; shown once `realm.unlocked.starrail`. The realm strip now shows only inside Star Rail (Weakness Break). Presets carry `path` once the realm is found (`'path' in p`: older presets leave the Path alone; sanitised).
- **Themes** (v1.82.0, scripts/codes.js): `MD.data.uiThemes` = CSS variables (set inline on `<body>` by `ui.applySettings`, with
  `body[data-theme]`) + canvas palette + `bg` ('wolf' | 'aha' | 'split' | 'circles'). `MD.codes.uiTheme()` picks SILVER-WOLF, AHA or
  PATHSTRIDER (`pathTheme()`: `settings.pathTheme` 'follow' or a Path; Elation → `elation999` with God Mode). `soloTheme` keeps one
  theme on (RETRO included). background.js: `drawWolf`, `drawAha`, the split (clip left/right, glitching seam), circles in the Path's
  colours (with ribbons). Emblem `playerTwo` (`mastered: 'silverWolf999'`, mastery 10; `secretRealm` hides it while Star Rail is unfound).

## Meltlilith, the Alter Ego class, the Sakura Labyrinth (v1.80.0)
- Owner (Dec 7) approved every proposal: Alter Ego class, Melt Virus tied to Predator, a Level 999 secret raid, the heart meter, her flaws;
  plus achievements, a title, an emblem and a Reincarnation note. Data in **data/melt.js** (lore notes at the top; her lore's suggestive
  framing is left out); logic in scripts/fate.js (heart, `quirk(k)`, `virusCap`, `npName`) and scripts/combat.js (hooks).
- **Alter Ego** (`servantClasses.alterEgo`, `extra`, `strong`/`weak` lists): ×1.5 dealt / ×0.7 taken vs Rider, Caster, Assassin; reversed vs
  Saber, Archer, Lancer (and the same when she is the enemy); Berserker exchange as usual; Ruler/Avenger neutral. Seven Classes ignores it.
- **Meltlilith** (`meltlilith`, raid-exclusive, `draftHidden` until owned, NP Saraswati Meltout ×13, water, erase): passive +15% ATK, −8% DEF
  (Sadistic Streak), +0.3× crit damage, +25% XP, +10% materials. Quirks while summoned (`MD.fate.quirk`): **numb** — stun and fear do not
  disable you (`combat.disabled`), Full Potions heal half; **ballet** — the first two enemy attacks each fight miss (`rt.fight.ballet`);
  **meltVirus** — your hits stack `en.melt` (cap 15, 30 with the synergy): +1% your damage and −1% its damage per stack.
  Synergy **Two Kinds of Hunger** (Meltlilith + Predator): cap 30, +10% materials.
- **Heart** (`state.melt = { heart, bosses }`, default-filled, kept through reincarnation): +1 per Sakura Labyrinth clear (`raid:complete`),
  +1 per 25 boss wins with her summoned (not in a draft), max 10. +5% NP power per point (not in a draft); at 10 the NP is **Saraswati
  Meltout (Heart)**: buffs stripped before the blow, Melt Virus to the cap. Shown on her Servant card.
- **The Sakura Labyrinth** (raid, Fate, `secret: true` → a "✧ ???" card with `secretHint` until it opens; excluded from the Tower's
  guardians so floors stay stable): unlock Corrupted Grail + a Grail Draft title (new requirement type `draftTitle`); key Moon Cell Access
  Key (recipe discovered the same way); Labyrinth Programs ×4 → **Meltlilith (Level 999)**: Alter Ego, 20% evasion, Saraswati Meltout
  charge (erase), trait `meltVirus` — every 4 s you lose 4% (dealt −, taken +) up to 15 stacks (`rt.fight.melted`); interrupting her or
  an erase NP gives back 3. Repeat: Grail Shards, Goddess Data Shards (a kitchen ingredient). Tuned with the odds model: with a Knight
  ≈1.5× harder than Angra Mainyu; with a Cavalry class far harder.
- Achievements (secret): Level 999 (title Partner of the Crime Ballet), Not That She Would Say It (full heart; title Master of the Moon's
  Far Side). Emblem **Liquid Heart** (`avatars.liquidHeart`, `ability: 'meltlilith'` — earned with her contract). Reincarnation tab
  names her heart among what is kept.

## Grail Draft, part 2: redraw, Night of Avengers, Space Ishtar, Prisma☆Illya, Kaleido Liner (v1.79.0)
- Owner (Dec 7): "Add a paid reroll" for the pool, then the planned part 2. Lore notes at the bottom of data/draft.js (FGO pages for Illya,
  Miyu, Chloe and Space Ishtar; the Prisma☆Illya premise). The trio's texts stay strictly magical-girl adventure (they are children).
- **Redraw the Draft Pool** (Grail Shard shop `draftReroll`, 5 shards): `state.grailWar.draftReroll = { period, n }` changes the pool's
  seed for this rotation; once per rotation, only after the draft opens, never during a run. Also a button on the draft card.
- **Pool rules** (`draftPool`): 2 draft-exclusives (`exclusives()`: draftOnly, not `draftHidden`, `draftNeeds` met; unowned first) +
  the rest from every draftable Servant — draft-exclusives and rewards you already own draft like any Servant. **Night of Avengers**:
  every sixth rotation (`grailDraftConfig.avengerEvery`/`avengerOffset`, `avengerNight(P)`) up to three draftable Avengers join the
  pool first (event strip on the card), so a three-Avenger team is possible.
- **Rewards** (`draftWin`, source `draftReward`, `draftHidden`: never in the pool until owned): **Illyasviel von Einzbern** (Caster,
  Quintett Feuer, 4 hits) — any draft title (so players with titles from v1.78.0 get her on their next win); **Miyu Edelfelt**
  (Caster, Wish Upon the Stars: heal 35% + evade) — a flawless draft title; **Space Ishtar** (Avenger, Edin Shugurra Quasar) — a
  title with three Avengers drafted; **Chloe von Einzbern** (Archer, Kakuyoku Sanren, 3 hits) — a title with EMIYA on the team once you
  own EMIYA and Illya (owner: she never shows up in the pool). `draftNeeds` still exists for pool entries but nothing uses it now.
- **Secrets** (owner): `hiddenUntilOwned` (Miyu, Chloe, Kaleido Liner) → `MD.abilities.hidden(id)` / `shownName(id)` = '???' until
  owned: Servants tab (locked card "A secret of the Grail Draft."), draft card (rewards list), combat slot and banner, NP log line, draft log lines. Achievements never name them.
- **Kaleido Liner** (Divine Protection, `rarity: 'protection'`, source `kaleido`; granted by an `ability:acquired` listener in
  grailwar.js when Illya, Miyu and Chloe are all owned; `MD.data.kaleidoConfig`): +25% mana regeneration (passive); every fight starts
  behind a barrier of 10% max HP (`rt.fight.kaleido`, set in `combat.spawn`, soaks damage first in `enemyAttack`; odds model adds it to
  effective HP); **Install** (`state.fate.install`, default-filled, sanitised; `MD.fate.install(c)`, `installed()`): one of the seven
  Class Cards (no Ruler/Avenger cards), whose class skill adds to `fate.mods()` on top of the summoned Servant's — not the same class
  twice; works without a Servant too. UI: card at the top of Abilities › Servants.
- Achievements (secret): Venus Driver (three Avengers), Kaleido Liner (title Magical Girl (Probably)). Credits: Fate/kaleid liner
  Prisma☆Illya (Hiroshi Hiroyama).

## The Grail Draft, the Avenger class, draft-exclusive Servants (v1.78.0)
- Owner (Dec 7): "add more servants, exclusive to the draft mode" + Avengers (Dantès, Jeanne Alter, Angra Mainyu) + the Draft Mode idea.
- **Grail Draft** (`scripts/grailwar.js`, config `MD.data.grailDraftConfig` in data/fate.js): opens after the first tournament title.
  It shares the tournament run: `state.grailWar.run = { mode: 'draft', period, opponents, round, wave, pool:[6], picks:[≤3], fallen:[],
  active, phase: 'draft'|'pick'|'fight' }`; record `state.grailWar.draft = { titles, matches, best, flawless, allAvenger }` (default-filled,
  kept on reincarnation like the rest of grailWar; no save-version bump). Pool (`draftPool`) and bracket (`draftBracket`) are
  deterministic per 8-hour rotation (own seeds); the pool has 2 draft-exclusives (preferring ones you do not own) + 4 other Servants.
- Flow: enter (travels to Fate) → draft 3 (`draftToggle`, `draftConfirm`) → before each match `draftSend(id)` (or Great Sage's pick,
  `draftBest`, by `draftOdds`). Fights only start in phase 'fight' (`spawnPending` waits). A defeat (`fail`) makes the sent Servant fall:
  phase 'pick', the current enemy Servant starts over; all three fallen = the draft ends. Same threat, shards per match and exclusivity
  checks as the tournament (`GW.active()` covers both).
- **Equal power:** while drafting, `MD.fate.servant()` is the sent Servant (owned or not; your own contract stays home and summon/dismiss
  are blocked). `MD.fate.drafted(id)` → `stats.abilityPower` = `grailDraftConfig.power` (1.6) and ascension 0 (`fate.ascension`; the
  owned stage is `fate.stageOwned`). A borrowed Servant has no `state.abilities` record: stats add its passive (`passiveActive` for
  Servants = "is it `fate.servant()`"), `releaseNP`/procs guard the missing record, auto-NP defaults on.
- **Prizes** (`draftWin`): +6 Grail Shards, a Grail Blessing level (+5 shards at max), +60 mastery for drafted Servants you own, every
  draft-exclusive on the team that did not fall joins you; 5 EP once; Command Seals restored. Records flawless and all-Avenger wins.
- **Avenger class** (data/fate.js `servantClasses.avenger`, `extra: true`, `fateConfig.avenger`): outside the triangle, ×1.1 to every
  class, ×1.5 to Rulers (a Ruler is at a disadvantage against an Avenger enemy); hits taken fill the NP gauge ×2 (×4 below 25% HP);
  +0.25× crit damage. Triangle classes are neutral against Ruler/Avenger enemies. "Seven Classes" ignores `extra` classes.
  `fate.affinity(def, cls)` takes an optional class (draft UI).
- **11 draft-exclusive Servants** (data/draft.js, `draftOnly`, source `draft`; lore notes at the top of the file): Siegfried (Saber,
  ×2 vs dragons: `traits.dragon` via `MD.data.dragonEnemies`), Arash (Archer, Stella: huge, then no NP for the rest of the fight,
  `fate.spent`), Brynhildr (Lancer, ×1.5 vs bosses), Achilles (Rider, 9 hits, tough and fast), Andersen (Caster, heal + Rewritten Story
  +30% damage for 12 s), Jack the Ripper (Assassin, curse ignoring armour, slow, ×1.5 at night 20:00–6:00), Spartacus (Berserker, up to
  ×4 from damage taken this fight, heal), Amakusa (Ruler, erase), Edmond Dantès (Avenger, 12 hits + armour break), Jeanne Alter
  (Avenger, burn), Angra Mainyu (Avenger, Verg Avesta returns 3× the damage taken this fight). `rt.fight.taken` counts damage taken.
- UI: Raids & Quests › Events → Grail Draft card (pool, draft, send with Great Sage's odds per Servant, fallen ✝), combat banner,
  Servant slot hint, victory modal, Servants tab (Avenger group and legend, draft source hints), Statistics row.
- Achievements (secret, Fate): Wait and Hope (an Avenger), First Pick (a draft title, title Grail Drafter), The Whole Pool (every
  draft-exclusive, title Throne of the Draft). Credits now name the wider Fate series.
- Tests: mechanics (data, affinity, NP conditions, the whole draft flow, save/load) and browser (draft via the UI).

## Auto-attack switch (v1.77.1)
- Owner: "We need a toggle to disable auto-attack." `state.combat.autoAttack` (default true, default-filled). Off: in `fightStep` the
  attack timer fills to one interval and waits; `MD.combat.attack()` (Attack button on the Combat tab, key A, `CAN.attack`) swings once
  when `canAttack()` (fighting, not stunned/feared/frozen, timer ready). Applies to all live combat (raids, dungeons, Tower, Rift, Grail
  War); offline play, duplicates and the odds model always assume attacks.
- Test fix: two Walpurgis tests assumed the period's debate topic would not touch Guy's or Milim's favour (they failed for some 8-hour
  periods); they now set favour after the debate.

## Archetype nodes 3–4 (v1.77.0)
- Owner asked whether only the keystones changed, then: rework the rest too. Pattern for all seven trees: nodes 1–2 plain bonuses,
  nodes 3–4 a small mechanic or a bonus that scales, node 5 a keystone. Devourer already fit (Feast, Instinctive Decoding); Chronarch's
  Slowed Perception and Arcane's Elemental Insight stay (conditional mechanics).
- **Frozen Moment** (Chronarch 4): interrupts and dodges take 2 s off every cooldown (`tempoRefund`, `combat.tempoRefund` from
  `onDodge` and both interrupt branches); stuns +20% (was +40%).
- **Spell Momentum** (Arcane 4, was Efficient Casting): each damaging cast in a fight +5% to the next (`rt.fight.momentum`, bonus up to
  6 stacks; odds model ≈ +3 stacks); mana cost −10% (was −15%).
- **Living Armour** (Chimera 3, was Hardened Tissue): +0.5% DEF per owned ability (max +40%; `livingArmour` → `defPct` in
  `nodeMods`; stats.js node loop now takes `defPct`), resistances kept.
- **Shrug Off** (Chimera 4): the first harmful status each fight (onHit statuses, fear aura) does not take hold (`combat.shrug`).
- **Long Absence** (Architect 3): +4 h offline cap; +1% offline efficiency per reached realm (max 25%, was a flat +10%).
- **Infrastructure** (Architect 4): per reached realm −1% Essence upgrade cost and +1% research speed (max 25%, was a flat −10%).

## Reworked keystones (v1.76.0)
- Owner: "Please rework the five others" — the old capstones were small stat trade-offs; each fifth node (same id slot, same 4 EP,
  owned nodes keep their place) is now a keystone that changes how you play (primary path only):
  - **Gluttonous Form** (Devourer; was Insatiable): every win restores 8% HP and mana (`gluttonous`, `combat:victory` listener in
    scripts/evolution.js — raids, dungeons, Tower and Grail War included); 15% of absorptions count double; every cast costs 2% max HP.
  - **Stopped Clock** (Chronarch; was Foresight): `clockwork` → `combat.chargeVisible` is always true (fog, unseen, hidden Stands,
    the Abyss's numbness, Gintama's censorship; not the NO-SAGE challenge); interrupt stuns last ≥ 2 s; Foresight kept; +15% damage
    taken (new stat `dmgTakenPct`, `enemyAttack` and the odds model).
  - **Glass Archmage** (Arcane Sovereign; was Spell Echo): abilities +25% and echo 30%; basic attacks deal nothing but restore 3% max
    mana each (`archmage`, early return in `hitEnemy`; basic DPS 0 in the odds model). Great Sage warns in the Fool's World and Mashle.
  - **Perfect Mimic** (Adaptive Chimera; was Adaptation): your hits (not allies') take the element the enemy is weakest to
    (`combat.mimicElement`, also in the odds model) and Adaptation is kept; −10% ATK.
  - **Empire Builder** (Realm Architect; was Domain): +100% Essence, duplicates +20% power, Domain kept; −20% damage.

## Attuned Paths: archetype restructure (v1.75.0)
- Owner: "one could level everything and it may be pretty underwhelming" (late saves have 1,000+ EP; all 60 node EP was spent and
  every node applied). Concept accepted Dec 6; the Technology tree idea went to the ideas list.
- `MD.data.archetypeConfig` (data/evolution.js), logic in scripts/evolution.js. `state.evolution.paths = { primary, secondary, until,
  changes, v }`, `state.evolution.ranks = { track: n }` (default-filled; no save-version bump).
- **Paths:** owned nodes stay owned; `nodeMods()` applies the **primary** (every node; node 5 is its *keystone*) and the **secondary**
  (first 3 nodes × 0.5; switch mods in `flags` — Feast, Foresight, decode, Adaptation, Domain, Vanguard, heavy blow — stay whole); the
  rest are dormant. `setPath(slot, track)`: filling an empty slot is free, replacing one re-attunes for 10 min of real time (all
  archetype effects × 0.5; `pathTick` in the game loop refreshes stats when it ends); taking the other slot's archetype swaps them.
  Buying a node fills an empty path automatically. Migration (sanitize, once, `paths.v`): an older save's two strongest tracks.
- **Ranks** (primary only): after the keystone, rank r needs attunement ≥ thresholds[4] × rankGrowth^r (1.6; Chimera and Architect
  1.25) and costs ⌈4 × 1.2^(r−1)⌉ EP (max 20, ≈ 750 EP for all). `rankMods` per archetype (e.g. Devourer +5% materials +2% ATK).
- **Commander** (attunement: kills by party allies): Rally (allies, shadows and pups +20% damage — new stat `allyDmgPct`, `hitEnemy`
  source 'ally' and the odds model), Chain of Command (+15% shadow power, +5% duplicate power), Vanguard (party assists fire at
  every `combat:spawn`), Banner of Tempest (+4% ATK and HP per active party ally), keystone Sovereign of the Federation (allies +50%,
  assist cooldowns −20% via `tempest.cdOf`, −25% basic damage).
- **Brawler** (attunement: `stats.basicHits`, older saves estimated as 2 × kills): Iron Fists (+20% basic), Footwork (+6% speed, +3%
  evasion), Bone Breaker (basic hits pierce 25%), Combo (+4% per basic hit in the fight, max 10; `rt.fight.combo`), keystone One-Inch
  Punch (every 5th basic ×3 and breaks a wind-up; −25% ability damage). Odds model: pierce, combo ≈ +6×, heavy blow +2/5.
- Reincarnation refunds nodes and ranks; paths stay chosen. Respec refunds ranks too. UI: Attuned Paths card (re-attunement
  countdown), path buttons, ×0.5 / dormant chips, keystone label, rank row on mastered cards. Objectives: a rank ready, an empty
  secondary path. Great Sage: dormant Brawler in the Fool's World / Mashle. Achievements Keystone, Paragon (rank 10, title),
  Sovereign of the Federation (title Commander), One-Inch Punch (title Brawler).

## Polish after the Akashic Records realm (v1.74.1)
- **stats.js:** research `mods`, repeatable `modsPer` and synergy `mods` ignored `basicPct` (only gear, archetype nodes and upgrades
  mapped it to `basicMult`). Worldline XXI, Alzano Curriculum, Magic Theory and the Magic Off, Muscles On synergy now apply (tested).
- UI: loadout, Stand and Hero slots show "🃏 sealed" (dimmed, not ready) while the Fool's World blocks them; the strip shows
  "SEALED n s" / "seal in n s" live (`data-k="foolState"`).
- Tests: The Fool's World in tests/mechanics.js (timing, magic blocked, ×1.6 fists, casters cannot charge, fizzle at the seal, the
  ability, the odds model, not in the Tower). Checked: full UI audit, phone width (every Tempest subtab and the realm), stat keys,
  id collisions (1158), load sweep (184 loads).

## Realm: Akashic Records of Bastard Magic Instructor (v1.74.0)
- data/akashic.js (realm `akashic`, order 27, towerFrom 250, unlocked by the Spirit Tortoise raid), scripts/akashic.js (`MD.fool`).
  Zones Alzano Academy → Fejite → Saineria → Researchers' Hideout (boss Jatice); secret Celica's Mansion (analyse Jin Ganis to 100).
- **The Fool's World** (realm modifier `foolsWorld`, `MD.data.foolConfig`): first seal at 10 s, then 6 s of every 18 s. While sealed
  `combat.canCast` refuses magic (category 'magical' or a tiered spell), basic attacks and physical skills deal ×1.6 (`dealMult`),
  enemies with trait `caster` cannot start a charge and a charge in progress fizzles when the seal begins. The ability The Fool's
  World (raid Magic Competition) seals the field at once in the realm; elsewhere it interrupts. Not active in the Tower.
  Odds model: basic DPS ×(1 + 0.6·⅓), magic ×⅔, physical ×1.2, casters' DPS ×(1 − ⅙).
- Raids Magic Competition (Royal Guards → Eleanor; The Fool's World, Fool card) and Project: Revive Life (Revive soldiers → the
  Revive master; Penetrator, Rele's greatsword). Dungeon Academy Archives (Melgalius' tome; F40 Extinction Ray; F100 World card).
- Copied spells Shock Bolt, Lightning Pierce, Blaze Burst; absorbed Magical Punch, Revive Cells. state.akashic = { seals, sealedHits, fizzles }.
  UI: event strip, seal on the enemy card, Overview row; Great Sage warns about an all-magic loadout.

## Infinite Tower: floor events (v1.73.0)
- `MD.data.towerEvents` / `towerEventConfig` (data/tower.js), logic in scripts/tower.js (`eventAfter`, `choose`, `eventTick`,
  `raphaelPick`). After clearing floor f, `eventAfter(f)` (seeded by f; from floor 5; 14%; never next to a guardian floor; never in the
  Rift) may put an event on the stairs (`climb.event = { id, at }`); `spawnPending` waits until it is resolved. The fights are
  unchanged, so records keep their meaning. Prices/rewards scale with `value(f)` = what one monster of that floor is worth.
- Events: **Wandering Merchant** (healing draught ×2 value: full HP/mana; magisteel whetstone ×3: +25% damage for 5 floors) ·
  **Cursed Treasure** (×6 value Essence, a Tower Seal from floor 20; next 3 floors' enemies +30% ATK via `climb.curse`) · **Hidden
  Shortcut** (skip up to 2 floors, never past a guardian, −15% HP; skipped floors give no first-clear rewards) · **Quiet Room** (rest:
  50% HP + mana; meditate: +150 mastery to loadout abilities, 15% HP) · **Fallen Climber** (notes: +10% damage for the climb and +25%
  analysis of the next 3 floors' enemies; pack: 30% HP + ×3 value Essence). Boons in `climb.buffs` (`T.mods()`).
- Resolution: with Raphael's guidance on (`ciel.rooms`, wisdom tier ≥ 1) Raphael picks after 3 s (safe choices by HP); otherwise the
  climb waits and you walk on after 60 s. UI: an event card under the Tower banner in Combat and on the Tower tab; a toast.

## Walpurgis: Demon Lord duels (v1.72.0)
- Owner picked the duels (and Tower floor events next). Lore checked (TV Tropes, Demon Lords page): Milim — Drago Nova / Drago
  Buster, Wrathful King Satan; Guy — Prideful King Lucifer (copies skills), fire magic Napalm Burst; Ramiris — Labyrinth Creation,
  illusion magic (her guard Beretta is the arch doll Rimuru built her); Dagruel — Magic Nullification, true form Ashura, no ultimate;
  Luminous — Lustful King Asmodeus, Embracing Drain, holy magic; Leon — Purity King Metatron (light); Deeno (Dino) — Slothful King
  Belphegor, lazy until he draws Crumbling Fang.
- Each duel is a raid (`MD.data.duels`, raids `duelRamiris` … `duelMilim`, `duel: lord`, realm Jura, key Walpurgis Summons, unlock
  True Demon Lord + favour 50 — new requirement type `favour` { lord, value }). First win: the signature technique (raid-exclusive
  ability: Illusion Maze, Slothful Rest, Ashura Form, Embracing Drain, Light of Metatron, Napalm Burst, Drago Nova). Every win:
  `walpurgis.duels[lord]++` (rank), +5 favour, Octagram Sigils (1–2 + rank/2); the next duel is ×1.3 harder (`mult` getter, max rank 30).
- Ladder at the end-of-Fate reference build (odds ratio): Ramiris 1.8 (Beretta) · Deeno 3 · Dagruel 6 · Luminous 12 · Leon 20 · Guy
  36 · Milim 56 (Fate raids 33–36, Mushoku 47–66).
- Gear from Octagram Sigils: **Octagram Signet** (Legend accessory, recipe after beating Ramiris) and **Demon Lord's Mantle** (God
  armour, after Milim). Achievements A Friendly Spar, Equal Among Lords (title Ninth Demon Lord), Best Friends, Rank 10 (title
  Milim's Rival).
- UI: "⚔ Demon Lord Duels" under the Walpurgis card (status per lord; Challenge/Rematch opens the normal raid card —
  `PANELS.raids.raidCard(id)` was extracted from the raid list for this).

## Gamblers' Den: High-Roller Night and the counter (v1.71.0)
- **High-Roller Night** (`MD.denGames.hr/score`, `state.den.week`, `MD.data.highRoller`): weeks like the Rift's (`MD.rift.week`,
  Monday 00:00 UTC). Points per win: poker 1 (caught cheat 2), cat bet 1 (rig caught 2), coin glass 2 (trick coin caught 3), Terence's
  games 3 (dolls, F-MEGA, baseball), Kazuma's table 1 (max 15 a week). Milestones 10/25/50 → 3/6/12 Soul Chips, once per week; best
  week and the last 8 weeks kept. Card on the 🎰 High-Roller & Counter subtab with a reset countdown.
- **Counter** (`denShop` give types `fragments`, `refill: 'patience'|'purse'`, `flag`): 10 Realm Fragments (2), A Fresh Deck (3,
  refills D'Arby's patience), Aqua's Allowance (2, refills her purse), **D'Arby's Marked Deck** (25; Legend artifact: luck 10, crit
  5%, Essence 10%), titles **The Gambler** (15) and **The Player** (40) as secret achievements, a profile emblem **Soul Chip** (10;
  only with Experimental features, `avatars` entry with `den: true` → `state.den.bought.emblem`).
- Achievements: That Is Your Cat, Steady Hands (10 glasses), Kazuma Never Loses (10 RPS wins in a row, title Kazuma-san), F-MEGA
  Champion, Oh! That's a Baseball!, High Roller (50 points in a week, title High Roller), The Gambler, The Player.

## Gamblers' Den: more games (v1.70.0)
- Owner: "Give me all the Den Games" (ideas 1–3 here; the weekly High-Roller Night and a bigger prize counter follow in v1.71.0).
- `scripts/dengames.js` (`MD.denGames`), data `MD.data.denGames` / `rpsMoves` / `pitches` in data/den.js, state `den.games`
  (default-filled; unfinished games end on reincarnation, records stay). Lore checked (JoJo wiki): D'Arby beat Polnareff on which
  salmon his cat would eat and Joseph on a coin glass filled with liquor ("D'Arby is a better cheater"); Terence beat Kakyoin at
  F-MEGA and lost to Jotaro at "Oh! That's a Baseball!" (Joseph was choosing the pitches through Hermit Purple, so Atum read the
  wrong mind). KonoSuba: Kazuma has never lost at rock-paper-scissors (luck).
- **The cat bet** (D'Arby's patience): three plates; D'Arby has one; win ×3 if the cat eats from yours, push if it wanders off (25%).
  35% rigged (his trained cat → his plate): accuse for ×3 + a Soul Chip (Great Sage's catch chance flags it; false accusation costs a
  stake). Great Sage reads where the cat looks (tell chance).
- **The coin glass** (patience): you and D'Arby alternate coins; spill chance 2% + 3.5% per coin. Your "little trick" ×0.35 spill but
  seen 30% (lose). He cheats 25% of his coins (never spills then) unless Great Sage/Star Platinum catches it (you win + a chip).
  Walk away keeps half; 30 coins = draw. Win ×2.
- **Kazuma's Table** (needs KonoSuba): rock-paper-scissors with Aqua; her purse (12, refills 12/h). Great Sage predicts her throw
  (35% + 10% per wisdom tier); luck turns 0.4% per point of your losses into draws (max 60%); draws are free; win ×2; every 5 wins in
  a row a Soul Chip.
- **Terence's second floor** (after Terence is beaten; entry ◆ 2e8): **F-MEGA** — five corners on a timing bar (perfect 2, good 1;
  7+ beats his lap); **baseball** — you pitch (3 types), Atum reads 55% (−15% mind protection, −8% per wisdom tier) else he guesses;
  3 hits lose, 6 strikes win; up to 3 **Stand pitches** (random, never read). First win of each: its gear (F-MEGA Cartridge, Terence's
  Baseball) + 6 chips; later 4.
- Den subtabs: 🃏 D'Arby's Table (poker, coin glass, cat bet) · 🎮 Terence's Game Room (dolls + second floor) · ✊ Kazuma's Table ·
  🪙 Soul Chip Counter.

## Polish after the Tempest batch (v1.69.0)
- **Harvest Festival titles checked** (owner asked; Japanese character guides, e.g. k2-hobbyworld and naroten blogs): at the festival
  Benimaru, Shuna, Souei, Hakurou and Kurobe become 妖鬼 **Mystic Oni**; Shion 悪鬼 **Wicked Oni**. Benimaru's Flame Spirit (炎霊鬼) is
  his *later* awakening (after the Empire war) — the first draft had it wrong, and "Dark Oni" for Souei was made up. Geld (Orc King)
  and Gabiru (Dragonewt) keep their race but grow far stronger → "(Awakened)"; Gobta stays a hobgoblin → "Hobgoblin (Awakened)".
  Rigurd → **Goblin King** (canon line Lord → King; the earlier "Goblin Emperor" came from an unreliable page). Ranga → **Tempest
  Star Wolf** (canon: during the Orc war; here at the festival). Diablo → **Devil Lord** (悪魔王, his canon awakening after the Empire
  war; he is named after the festival). **Kurobe** now evolves too. The reasoning is in the comment above `MD.data.allyEvolutions`.
- A sleeping ally shows the old title until waking; sleep countdowns are live (`data-until`); the wake log/notification no longer
  says "a Orc King"; event `tempest:woke`.
- Achievements (Tempest): Harvest Festival, Gifts of the Festival (title Lord of the Harvest), Marching Orders (10 missions), The
  Federation's Army (100, title Grand Marshal), Martial Arts Champion (title Founder's Champion), Masters of the Labyrinth, Recognised by
  the World.
- Desktop notifications: corps returning, the Founder's Festival, allies waking. Statistics: a Tempest row (caravan trips, missions,
  visitors, adventurers) and tournament records. Objective: an ally ready to evolve. Reincarnation list: the dormant systems.
- UI: built buildings never show as locked on the town map (the Labyrinth Gate after a reincarnation); unknown guardian ids are
  ignored; shorter treaty names (Blumund, Dwargon, Eurazania; nation in the subtitle; the ⛰ glyph was missing in the font); the
  active subtab's counter is readable; the Tempest intro is one line. Checked: audit of every tab with everything unlocked (no
  errors, no NaN/overflow), phone width for all seven Tempest subtabs (no overflow), stat keys and labels of every new mod.

## Tempest: new allies, diplomacy, town view (v1.68.0)
- Fifth and last of the Tempest extensions (owner: "Do them all", Dec 6 — all five done: v1.64.0 – v1.68.0).
- `data/federation.js`: allies **Treyni** (Orc Disaster + Greenhouse 3; post Labyrinth Gate), **Kurobe** (Orc Disaster + Forge 3; post
  Barracks), **Vester** (Institute 3 + KonoSuba; post Institute), **Mjöllmile** (Market 3; post Hot Spring Inn; escort +30% sale),
  **Testarossa / Ultima / Carrera** (Diablo named + Walpurgis: The Trial; 5e8 each; posts Embassy / Training Grounds / Colosseum;
  Testarossa also escorts: no ambushes). 20 allies now — *The Federation Assembles* needs all of them (earned stays earned).
  No Harvest Festival evolutions for the new seven (not part of that event in the source).
- **Embassy** (building, +1% Essence and materials per level) and `scripts/diplomacy.js` (`MD.diplomacy`, `state.diplomacy`):
  treaties `MD.data.treaties` — Blumund (Embassy 1; +15% visitors, +3 luck), Dwargon (Embassy 2 + Kaijin; gear upgrades −10%,
  crafted quality, research speed), Eurazania (Embassy 3 + a Walpurgis Banquet; +8% ATK/HP, +5% raid damage). Signed once (Essence +
  gifts), × (1 + 5% per Embassy level) × the Embassy's post (Testarossa ×1.5); dormant without the Embassy; kept through reincarnation.
- **Town view** (`PANELS.tempest.townMap`): a tile per building (icon, level pips, posted ally; dashed = not built, faded = locked,
  gold = max); clicking a tile scrolls to its card. Tempest subtabs now: Town · Allies · Labyrinth · Diplomacy · Army · Daily Life · Trade.

## Tempest: Ramiris' Labyrinth (v1.67.0)
- Fourth Tempest extension. `data/labyrinth.js`, `scripts/labyrinth.js` (`MD.labyrinth`), `state.labyrinth` (default-filled, kept;
  guardians and masters rest until the Gate is rebuilt after a reincarnation). Lore: Ramiris moves her labyrinth under Tempest
  (Founder's Festival arc): guardians on every floor, adventurers revived when they fall, the Labyrinth Masters.
- Building **Labyrinth Gate** (`req: dungeonFloor 10` — buildings can now carry `req`, `TP.buildingOpen`; shown on the card and in the
  tooltip): one guardian floor per level, +5% dungeon loot per level (new stat `dungeonLootPct`, applied in `dungeons.addLoot`).
- Floors: any **fully analysed** monster, one floor each (`place(floor, id)`); bonus 5% + 1% per realm step of its home realm
  (`statistics.enemyRealm`), ×2 for zone bosses. Adventurers/h = 12 × Gate level × (1 + guardians + 25% per master), ×2 during the
  Founder's Festival; each pays 10% of what a frontier monster is worth (`tourism.spend() × 2`). Live tick + offline (10-min steps);
  in the header's Essence tooltip with tourism.
- **Labyrinth Masters** (invite with Essence once their requirements are met; new requirement type `building`): Apito (Gate 2;
  +10% materials) · Kumara (Gate 4 + a Walpurgis Banquet; +10% ATK) · Adalmann (Gate 6 + Walpurgis: The Trial — Clayman's former
  puppet; +10% HP, regeneration) · Zegion (Gate 8 + Veldora named; +15% damage). Their mods apply only while the Gate stands.
- Tempest subtab 🌀 Labyrinth.

## Tempest: tourism and the Founder's Festival (v1.66.0)
- Third Tempest extension. `data/tourism.js`, `scripts/tourism.js` (`MD.tourism`), `state.tourism` (default-filled, kept).
  Lore: the Founder's Festival arc (Tempest opens to the world: hot springs, Shuna's cuisine, visitors from every nation, the Martial
  Arts Tournament with "Masayuki the Chosen Hero" and his companion Jinrai).
- Buildings **Hot Spring Inn** (20 visitors/h per level, +1% max HP) and **Restaurant Street** (+10% visitors, +2% Essence per level);
  the Colosseum adds +5% visitors per level; new stat `visitorPct` (Festival Fame). A visitor spends 5% of what a monster of your
  frontier is worth (`frontier()`: furthest main zone opened in the furthest reached non-secret realm). `tick(dt)` (game loop) and
  `offline(sec)` (10-minute steps, so festivals during an absence count). Exact rate in the header's Essence tooltip
  (`resources.income().tourism`).
- **Founder's Festival:** every 12 h for 60 min, offset 6 h (UTC clock, the same for everyone, never on top of Cabbage Season's start):
  ×3 visitors, +25% Essence and XP everywhere (`MD.tourism.mods()` in stats.js; refreshed when it starts/ends), toast + Overview row
  + objective. **Martial Arts Tournament:** once per festival (`lastFest`), a named awake ally as champion, three seeded opponents
  (`tournamentFoes`, flavour; never the champion), round win chance 0.15 + 0.02 × level + 0.04 × log10(naming cost) + 0.15 if evolved
  − 0.08 × round (5–95%). Medals 1/2/3 per round won, +3 for the title, plus Essence. **Founder's Medal** → material upgrade
  **Festival Fame** (Jura: +3% Essence, +5% visitors per level, max 20).
- Town subtab shows the Tourism and Festival cards above the buildings.

## Tempest: the Army (v1.65.0)
- Second Tempest extension. `data/army.js` (`armyConfig`, `armyUnits`, building **Barracks**: 1 + ⌊level/3⌋ missions at once, +4%
  haul and +1% ATK per level; no specialist), `scripts/army.js` (`MD.army`), `state.army` (default-filled, kept through
  reincarnation; the Barracks is rebuilt like every building).
- Six corps, each needs its commander named: Goblin Riders (Gobta: fast), Kurenai (Benimaru: reach +2), Purple Corps (Shion: Essence
  ×1.4, risky), Yellow Numbers (Geld: safe, materials ×1.4), Hiryu (Gabiru: fast, flying), Souei's Agents (safe, reach +2, a chance of
  the zone boss's materials). Lore: the Federation's army after the Orc Disaster.
- A mission (1/4/8 real hours, offline too) fights in the furthest main zone opened in a reached realm (`zoneOf`): 180 kills/h × pace;
  25% of their Essence (× your Essence bonus) and 12% of Predator's materials (× material bonus) × corps/Barracks/evolved factors.
  Risk fixed at departure: (3% + 7% per realm step beyond the corps' reach) × corps risk × long-march factor (×1.1 for 4h, ×1.25 for
  8h), ×0.5 with an evolved commander, max 75%. A rout brings back 30%. Corps XP 10/h (+5% per Training Grounds level), level =
  ⌊√(xp/2)⌋ (max 30), reach = 2 + ⌊level/2⌋ + corps bonus (+2 evolved). Recall = nothing home. Settled by `MD.army.tick` (game loop).
- **Tempest tab subtabs** (`U.tpView`): 🏘 Town (buildings) · 👥 Allies (Harvest Festival + named allies) · ⚔ Army · 🍲 Daily Life
  (kitchen, Senshi, pups, Shadow Army) · 🐎 Trade (caravans). The tab was very long. Browser tests pick the subtab.
- The achievement *Jura Tempest Federation* (every building level 5) now includes the Barracks (earned ones stay earned).

## Tempest: the Harvest Festival (v1.64.0)
- First of five Tempest extensions (owner: "Do them all": evolutions, Army missions, tourism + Founder's Festival, Ramiris'
  Labyrinth, new allies + diplomacy + town view).
- `tempestConfig.evo` + `MD.data.allyEvolutions` (data/tempest.js). As a **True Demon Lord** (species 3), a named ally at level 15+
  can evolve for max(4e6, naming cost × 40) Essence + 6 Falmuth Insignias. They fall into the **evolution sleep** for 2 real hours
  (`allies[id].sleepUntil`; inactive: out of the party and posts, no aura/assist/kills; `TP.wake()` from `tick`, offline too), then
  wake with aura ×1.6, assist ×1.5 every ×0.8 the time, a new title and assist name, and a level cap of 40 (`TP.maxLevel`).
  Evolving several at once is one festival (`TP.evolve([ids])`, Tempest card "🌾 Harvest Festival"). Kept through reincarnation.
- `TP.active(id)` (named and awake) replaces `named` for auras, assists, posts, kills and caravan escorts.
- Lore: titles corrected in v1.69.0 after checking Japanese character guides (see that entry and the comment in data/tempest.js).
  Ranga's base title is Tempest Wolf (after his naming). Kaijin (a dwarf) and Veldora (a True Dragon) do not evolve.

## Profile pictures — experimental (v1.63.0)
- Owner asked for character pictures; official art and recognisable fan/pixel versions of characters are not shipped (copyright —
  the game is public). Instead: **original pixel emblems** (`data/avatars.js`: an object or symbol per realm, 16×16, e.g. the
  whistle for Made in Abyss, a transmutation circle, strawberry milk, an X for To Be Hero X — owner's wish) and **your own upload**.
- `scripts/avatars.js` (`MD.avatars`), `settings.avatar = { kind: 'emblem'|'upload', id, data }` (default-filled; kept through
  Ironman's permadeath like all settings). Emblems are earned by the boss of a realm's last main zone (`bossOf`); secret realms'
  emblems are hidden (one "??? n secret realms" tile). Uploads: FileReader → canvas cover-crop to 128×128 → WebP (JPEG fallback),
  ≤ ~60 KB, stored as a data URL; only `data:image/(png|jpeg|webp|gif);base64,` is ever shown. Never sent anywhere except the
  player's own exports / Google Drive copy.
- **Experimental:** only with Experimental features on (`MD.admin.labOn()`, code GREAT-SAGE-LAB). UI: a header button
  (`#hdr-pfp`, `U.updatePfp`), the Combat fighter card (`U.pfpAvatar`), the picker dialog (`pfpPick`; upload via
  `data-change="pfpFile"`). To graduate it: drop the `labOn()` check in `MD.avatars.on()` and the toggle label.

## Secret realm: The Slime Diaries (v1.62.0)
- `data/diaries.js`, `scripts/diaries.js` (`MD.diaries`, `state.diaries = { wins: { season: n } }`, default-filled, kept). Lore: Shiba's
  spin-off manga and the 2021 anime (Rimuru's diary of a peaceful year: a day off with Gobta, a heatwave and the lake, the summer
  festival with fireworks, the Bon Festival, Milim's visit, the sweet-potato harvest contest, Benimaru as the winter fire-safety
  mascot, Youm avoiding Hakuro's training, the great snow clearing, Christmas, the New Year's shrine dedicated to Rimuru, Veldora's
  manga). **Secret** (order 27, out of the Tower). Opens after a Walpurgis Banquet **and** carrying a Blank Diary (recipe after the
  first banquet). Difficulty around Re:Zero (mult 150–235).
- **Realm rule Seasons of Tempest (`tempestSeasons`):** the season follows the clock (`seasonMs` 1 h each, the same for everyone):
  Spring +30% XP and regeneration, Summer +30% Essence and +10% crit, Autumn +50% materials, Winter zone enemies −20% damage
  (`onSpawn`, odds model) and +20% max HP. `MD.diaries.tick()` (game loop) refreshes stats and toasts a new season. Combat strip with
  countdown, Overview row with countdown, Great Sage advice. Tuned season-neutral: regulars ~1.1–1.5, Milim 6, raids 8/10.
- Zones: Spring in Tempest (150), A Summer at the Lake (160), The Autumn Harvest (172), Snowbound Tempest (188, boss **Milim Nava
  (Visiting!)**, 10 EP); secret **The New Year's Shrine** (180; fully analyse Benimaru): Veldora (→ Manga Mastery), Mochi Golem. Raids
  **The Great Snow Clearing** (205 → Hakuro; Snowball Barrage + Winter Scarf) and **Where Is Santa Claus?** (235 → Santa, Definitely
  Not Veldora; Present Delivery + Santa Hat). Dungeon **Rimuru's Diary** (×160; relic Rimuru's Diary; F40 Summer Fireworks; F100
  Tempest Shrine Charm).
- Skills Gobta's Day Off, Shion's Cooking, Hakuro's Training, Manga Mastery (copies), Snow Body (absorb); evolution Shion's Cooking:
  Chef Edition; synergy Iron Stomach (Shion's Cooking + Predator); materials Sweet Potato, Festival Lantern, Kagami Mochi; craft
  Festival Yukata, Geld's Harvest Basket; upgrades Sweet Potato Harvest, Lantern Festival; research Keeping a Diary + Tempest's
  Seasonal Calendar; technology Tempest Hot Spring; caravan route; 6 secret achievements (title Diarist).
- **Fix (stats.js):** synergy `mods` only added keys that live on `s`, so `atkPct`, `hpPct`, `manaRegenPct` and `resist` were ignored
  (Swordsmen Who Would Rather Nap, Ancient Machines). The synergy loop now handles them like the research loop does.

## Equivalent Exchange choice, duplicate hunts, strips (v1.61.0)
- **Equivalent Exchange** (`scripts/alchemy.js`): `state.alchemy.pick` (your choice, '' = automatic) pays first while it lasts,
  then the automatic choice (most plentiful) takes over; `state.alchemy.locked = { itemId: true }` are skipped by the automatic
  choice (your explicit choice may still use them). `payable(k)` = a trade good not in `reserve` (keys and reserved items can never
  be chosen). UI: Combat-tab strip in Fullmetal Alchemist with “Choose…” → dialog (Automatic, Pay with this, 🔒/🔓 per material).
- **Duplicate hunts** (`scripts/expeditions.js`): each slot may carry `hunt` (enemy id); `X.hunt(x)` validates it (Scent Tracking,
  met, in the zone, not a boss, does not flee), `X.setHunt(i, id)`. `combat.dupPool(z, hunt)` / `huntPool(z, t)`; `zoneRates(…, power,
  hunt)`, `odds/materialRates/lifetime(realm, zone, hunt)` and `simulate` use the hunted mix, so earnings, risk and offline time all
  follow it. Your own Hunt still never changes a duplicate's mix. UI: 🎯 button on each deployed duplicate (with the research).
- **Band Together!** strip on the Combat tab in Isekai Quartet (worlds, bonus, which worlds are missing).

## Polish after the five realms (v1.60.1)
- **stats.js:** ability passives with `manaRegenPct` were silently ignored (the generic passive loop only adds keys that exist on `s`;
  `manaRegenPct` is a local). Now added — Infinite Energy Core, Semiramis, Fear Reactor and the Soul Eater Shield work; technology
  and other mod sources also pass it through. Abilities must use `basicMult` (gear and upgrades use `basicPct`): Thousand-Men Pinion,
  Strong Arm Alchemy and Night King's Fist were fixed. Scratchpad check `statkeys.js` lists unknown stat keys.
- **Isekai Quartet:** `loadout:changed` now clears the stat cache while in the realm (equip/unequip never did).
- **Equivalent Exchange:** `alchemyConfig.reserve` also protects Strawberry Milk, Tarot Cards, Arrow Fragments, Grail Shards and Soul Chips.
- **UI:** Gintama arc strip on the Combat tab and a toast on every new episode; the Reincarnation tab's secret-realm line lists
  the key items of secret realms you have found (never unfound ones).
- Checked: phone layout (no overflow), every tab (audit), every zone loads, no id collisions between data files (`dupids.js`;
  the Shield Hero's Soul Eater became `waveSoulEater`).

## Realm: The Rising of the Shield Hero (v1.60.0)
- `data/shield.js`, `scripts/shield.js` (`MD.shield`, `state.shield = { counters, best }`, default-filled, kept). Lore: Aneko Yusagi's
  light novels (Melromarc summons the Four Cardinal Heroes; Naofumi's Legendary Shield cannot attack and absorbs monsters and materials
  into forms — the Orange Small Shield first, the curse series' Shield of Wrath from the zombie dragon; Raphtalia, Filo and her queen
  Fitoria; Usapils and balloons; the Waves of Catastrophe and the Dragon Hourglass; Riyute; the Cal Mira islands and the Karma family;
  the Soul Eater; Glass of another world with her fan; Air Strike Shield; the Spirit Tortoise; the weapon-shop owner's barbarian
  armour; Raphtalia's vassal katana). Order 26, opens after the Promised Day; `towerFrom: 240`. Now the last main realm (Ascension /
  Rift reference: Glass).
- **Realm rule Legendary Shield (`legendaryShield`):** your own hits deal ×0.1 (`combat.hitEnemy` via `MD.shield.dealMult`; sources
  'ally' and 'shield' are exempt); you take −30% (`enemyAttack`); every hit you take is answered with a counter blow of
  (0.6 + `shieldCounter`) × 3 × your ATK (`MD.shield.onHit` → `hitEnemy`, source 'shield'); Raphtalia (×1.3 every 2.5 s) and Filo
  (×2 every 4 s) strike from `fightStep`. New stat **`shieldCounter`**: shield forms (abilities with `shieldForm`), gear, research
  and Worldline XX carry it, and it also counters outside Melromarc (without the 0.6 base). Odds model: own ×0.1, party assist,
  counter blows per enemy attack, −30% taken. Barriers (which block weak hits) were left off this realm's enemies on purpose.
  An early draft made counters scale with the enemy's hit; the tuner then blew enemy stats up ×30 — counters scale with your ATK.
- Zones: The Melromarc Countryside (6900), The First Wave (Riyute) (6980), The Cal Mira Islands (7060), The Wave of Cal Mira (7200,
  boss **Glass**, returns once unless fully analysed, 48 EP); secret **Fitoria's Sanctuary** (7120; fully analyse a Usapil): Fitoria
  (→ Filolial Kick), wild filolials. Raids **The Zombie Dragon** (7550: Plague Ghouls ×4 → the Zombie Dragon; Shield of Wrath +
  Dragon Core Fragment) and **The Spirit Tortoise** (7950: Familiars ×3 → the Spirit Tortoise; Spirit Tortoise Shield + Raphtalia's
  Katana). Dungeon **The Wave Rift** (×7000; relic Hourglass Pendant; F40 Air Strike Shield; F100 Shield of Compassion).
- Skills Orange Small Shield, Karma Dog Shield, Soul Eater Shield (absorbed shield forms; the enemy is `waveSoulEater` — `soulEater`
  is Overlord's), Circle Dance: Zero Order, Filolial Kick (copies); evolution Haikuikku; synergy A Shell Within a Shell (Spirit
  Tortoise Shield + Body Armor); Worldline XX; materials Wave Crystal, Filolial Feather, Karma Fur; craft Barbarian Armour, Filo's
  Wagon Harness; upgrades The Shield Tree, Filolial Racing; research The Four Cardinal Heroes + Sharing Power-Up Methods; technology
  Vassal Weapon Forge; caravan route Melromarc; 6 achievements (title Shield Hero). Tuned on the curve: regulars ~269, Glass 631,
  raids 1582/2024.

## Secret realm: Gintama (v1.59.0)
- `data/gintama.js`, `scripts/gintama.js` (`MD.gintama`, `state.gintama = { arc, left, episodes }`, default-filled, kept). Lore: Hideaki
  Sorachi's manga (Edo after the Amanto, the sword ban, the Yorozuya — Gintoki the former Shiroyasha with his TV-shopping wooden sword
  "Lake Toya" and strawberry milk, Shinpachi, Kagura the Yato with her umbrella, Sadaharu — Otose's snack bar and the rent, Hasegawa
  the MADAO, the Shinsengumi with mayonnaise Hijikata and sadist Okita's bazooka, Katsura ("not Zura") and Elizabeth's signs, the
  Kiheitai and the Benizakura that eats Nizo Okada, Yoshiwara with the Hyakka and Hosen, King of the Night, the Naraku and Utsuro,
  the underground arena, Weekly Shōnen Jump and the self-censoring bleep). Every joke is original — no copied lines. **Secret**
  (order 25, out of the Tower). Opens after Lust **and** carrying Strawberry Milk (recipe after Lust: 3 per craft).
- **Realm rule Genre Shift (`genreShift`):** the realm runs in arcs; every 12 wins in its zones (not raids or the dungeon) the arc
  changes to another at random. Comedy: enemies −35% ATK at spawn; you +20% damage, +25% Essence. Serious: enemies +50% HP and ATK and
  ×2 rewards; you +30% damage, +100% materials. Parody: skills whose home is another world +40% (`combat.applyAbility`, odds model),
  telegraphs censored (`combat.chargeVisible`), enemy names get a "█". Enemy-side arc effects apply to zone fights only
  (`MD.gintama.onSpawn`; the odds model reads them too). An unknown arc in a save reads as Comedy. Combat bit, Overview row, Great
  Sage advice. Tuned arc-neutral: regulars ~200, Hosen 524, raids 1309/1652.
- Zones: Kabukicho (6150), The Shinsengumi Barracks (6230), The Kiheitai Ship (6310), Yoshiwara (6450, boss **Hosen, King of the
  Night**, 46 EP); secret **The Yorozuya Office** (6380; fully analyse Hasegawa): Gintoki (→ Soul of the Shiroyasha), Sadaharu.
  Raids **The Benizakura Arc** (6700: Kiheitai Elite ×4 → Nizo Okada; Elizabeth's Sign + Wooden Sword "Lake Toya") and **The Silver
  Soul Arc** (7000: Naraku ×3 → Utsuro, immortal ×2; Silver Soul + Kagura's Umbrella). Dungeon **The Underground Arena** (×6200;
  relic Jump Back Issue; F40 It's Not a Bomb, It's Katsura; F100 Okita's Bazooka).
- Skills Sadistic Bazooka, Mayonnaise Addiction, Night King's Fist, Soul of the Shiroyasha (copies); evolution Sadistic Bazooka: Full
  Clip; synergy Swordsmen Who Would Rather Nap (Soul of the Shiroyasha + Sword Saint); materials Weekly Shōnen J█mp, Mayonnaise,
  Umbrella Ribs; craft Wave-Pattern Kimono, Shinsengumi Armband; upgrades Jump Every Monday, The Mayonnaise Diet; research A
  Samurai's Soul + The Episode Archive; technology Strawberry Milk Plant; caravan route Kabukicho; 6 secret achievements (title Odd
  Jobs Gin).

## Realm: Fullmetal Alchemist (v1.58.0)
- `data/fma.js`, `scripts/alchemy.js` (`MD.alchemy`, `state.alchemy = { exchanges, stone, paid }`, default-filled, kept). Lore: Hiromu
  Arakawa's manga (Amestris, State Alchemists and their silver watches, Equivalent Exchange, the Gate and Truth, clap alchemy,
  Liore and Cornello's red stone, chimeras, Scar's destruction arm (and the reconstruction arm he learns), Laboratory 5 with Barry
  the Chopper and the Slicer brothers, the Homunculi — Lust (Ultimate Spear, burned by Mustang), Gluttony, Envy, Sloth in the
  Briggs tunnel, Wrath / King Bradley with the Ultimate Eye — Father and the Promised Day eclipse, Xerxes, alkahestry and the
  Dragon's Pulse, Olivier Mira Armstrong, Strong Arm Alchemy, Roy's flame alchemy, Winry's automail, Hohenheim). Order 24, opens
  after the Capital of the Unreturned; `towerFrom: 230`. Now the last main realm (Ascension / Rift reference: Lust).
- **Realm rule Equivalent Exchange (`equivalentExchange`):** in the realm skills cost no mana (`combat.canCast` uses
  `MD.alchemy.manaCost`); `combat.cast` → `MD.alchemy.pay(id)` spends 1 unit per 10 mana of the most plentiful trade good
  (`alchemyConfig.reserve` excluded: Deer Crackers, Coffee Jelly, Cream Puffs, the red button, fingers, potions, Manatite) and sets
  `rt.exchange`, so `applyAbility` hits ×1.5. Nothing to pay with: double mana. An equipped **Philosopher's Stone** pays everything.
  Explosion keeps its own Manatite rule. Auto-cast's absorb reserve uses the exchanged cost. Odds model: ×1.15 player DPS (rough).
  UI: combat bit (what pays next), Overview row, Great Sage advice.
- Zones: Liore (5800), East City (5880), Laboratory 5 (5960), Central City (6100, boss **Lust**, two extra lives from her stone
  unless fully analysed, 46 EP); secret **The Gate of Truth** (6020; fully analyse Barry the Chopper): Truth (→ Clap Alchemy), Arms
  of the Gate. Raids **The Briggs Tunnel** (6400 → Sloth, double speed below 35%; Strong Arm Alchemy + Briggs Sabre) and **The
  Promised Day** (6700: Mannequins ×3 → King Bradley → Father; Flame Alchemy + the Philosopher's Stone). Dungeon **The Ruins of
  Xerxes** (×5900; relic Hohenheim's Notes; F40 Alkahestry; F100 Fullmetal Automail).
- Skills Chimera Graft, Blood Seal (absorbs), Destruction Arm, Ultimate Spear, Clap Alchemy (copies); evolution Destruction and
  Reconstruction; synergy No Circle, No Chant (Clap Alchemy + Chantless Magic); Worldline XIX; materials Automail Parts, Encrypted
  Research Notes, Red Stone; craft Red Coat, State Alchemist's Silver Watch; upgrades Automail Tuning, The Cookbook Cipher;
  research Understanding, Deconstruction, Reconstruction + State Alchemist Assessment; technology Automail Workshop; caravan
  route Central City; 6 achievements (title Fullmetal). Tuned on the curve: regulars ~200, Lust 496, raids 1218/1576.

## Secret realm: Isekai Quartet (v1.57.0)
- `data/quartet.js`, `scripts/quartet.js` (`MD.quartet`, `state.quartet = { fullWins }`, default-filled). Lore: the chibi crossover
  anime (Studio Puyukai, Kadokawa; seasons 1–2): red buttons, Principal Kurt, homeroom teacher Roswaal with assistant Rerugen, the
  talent show, Emilia as class rep by lot (Ainz and Albedo vice reps), Field Day and the cavalry battle (teachers join; Tanya wins
  with Destroyer's headband), Yunyun alone as Class 3, sneaking into the principal's office, the Destroyer breaking out during the
  school festival and Aqua's God Blow, the cafeteria special menu. **Secret** (order 23, out of the Tower). Opens with KonoSuba,
  Overlord, Re:Zero and Youjo Senki reached **and** a Mysterious Red Button carried (recipe after Mary Sue: one material from each
  of the four worlds).
- **Realm rule Band Together! Quartet (`quartetBond`):** in the realm, every one of those four worlds that is the home of an ability
  in your loadout counts (`MD.statistics.homeOf`, moved there from ui.js): +20% damage per world from the second (none: −20%); all
  four also +30% XP and Essence. Wins with all four count for Band Together! (100). Combat bit, Overview row, Great Sage advice
  (which worlds are missing). Tuned with the reference build (1 world): regulars ~27, Destroyer 79, raids 210/263.
- Zones: Homeroom (2350), The Talent Show (2400), Field Day (2460), The School Festival (2550, boss **Destroyer (Festival
  Edition)**, 30 EP); secret **Class 3** (2500; fully analyse Megumin): Yunyun (→ Class 3, Party of One), Chomusuke. Raids
  **Field Day: The Cavalry Battle** (2650 → the Teachers' Cavalry; Cavalry Battle + Field Day Medal) and **Detention with
  Roswaal** (2800 → Roswaal L. Mathers; Roswaal's Six Elements + Roswaal's Pointer). Dungeon **The Principal's Office** (×2400;
  relic Class Rep Armband; F40 God Blow; F100 Destroyer's Headband).
- Skills Shameless Tactics (Kazuma), Demiurge's Command, Class 3 (copies); evolution God Blow → God Requiem; synergy A Goddess and
  an Explosion (God Blow + Explosion); materials Gold Star Sticker, Cafeteria Special Ticket, Destroyer Scrap; craft School Blazer,
  Special Menu Bento; upgrades School Rules, Special Menu Diet; research Isekai Orientation + Festival Rehearsals; technology
  Inter-World Exchange Programme; caravan route The School; 6 secret achievements (title Honour Student).

## Realm: Made in Abyss (v1.56.0)
- `data/abyss.js`, `scripts/abyss.js` (`MD.abyss`, `state.abyss = { level, until, ascents, worst, deepest }`, default-filled, kept
  through reincarnation). Lore: Akihito Tsukushi's manga (Orth and the Abyss, whistle ranks Red → White, the layers and their
  depths, the Curse / strain of ascending per layer, Crimson Splitjaw, Hammerbeak, Corpse-Weeper, Inbyo, Madokajack, Narehate,
  the Orbed Piercer, Ozen the Immovable and the Seeker Camp, Bondrewd the Novel / Sovereign of Dawn with Zoaholic, Gangway,
  Sparagmos and the Umbra Hands at the Ido Front, Prushka, Ilblu and its Value, Faputa, Reg's Incinerator, Lyza's Blaze Reap,
  the Star Compass, Eternal Fortunes). Order 22, opens after the Replica of Serie; `towerFrom: 220`. It is now the last main
  realm: Ascension's final boss and the Rift reference move to the Orbed Piercer automatically.
- **Realm rule Curse of the Abyss (`abyssCurse`):** zones carry `depth` (layer 1–4; the Seeker Camp is layer 2). In the realm,
  +8% Essence and materials per layer (`MD.abyss.mods`). `MD.abyss.moved(from)` runs after `combat.selectZone` and
  `realms.travel`: moving to a shallower layer, or leaving the realm, gives the strain of the layer left — −7% damage and max HP
  per layer (stats.js, after `curseStrain` is summed) for 25 s per layer (real time), current HP clamped; from layer 4 bleeding
  (0.4% max HP/s, live), from layer 5 numbness (`combat.chargeVisible` false). A new strain never weakens one you carry.
  New stat **`curseStrain`** (0…1) shortens and softens it, 1 = immune (Splitjaw Hide, Blessing of the Abyss, harness, Moon
  Whistle, Prushka, the Unheard Bell, Garden of Eternal Fortunes, Belchero Delver Training, Ascent Stabilizer, Worldline XVIII).
  UI: combat strip with countdown, enemy-card bits, Overview row, Great Sage advice (what climbing up would cost here).
- Zones: The Edge of the Abyss (4800), The Forest of Temptation (4880), The Great Fault (4960), The Goblets of Giants (5100, boss
  **Orbed Piercer**, 44 EP; absorbable at 100% → Piercer's Barb); secret **The Seeker Camp** (5020; fully analyse a
  Corpse-Weeper): Ozen (→ Thousand-Men Pinion). Raids **The Ido Front** (5300: Umbra Hands ×4 → Bondrewd, possession ×2;
  Gangway + Prushka) and **The Capital of the Unreturned** (5550: villagers of Ilblu ×3 → Faputa; Blessing of the Abyss + the
  Unheard Bell). Dungeon **The Final Maelstrom** (×4850; relic Star Compass; F40 Incinerator (×24, passes you out 8 s); F100
  Blaze Reap).
- Skills Splitjaw Hide, Corpse-Weeper's Call (absorbs), Thousand-Men Pinion (copy); evolution Incinerator: Full Output; synergy
  Ancient Machines (Incinerator + Infinite Energy Core); Worldline XVIII; materials Fourth-Grade Relic, Eternal Fortunes, Narehate
  Ichor; craft Cave Raider's Harness, Moon Whistle; upgrades Relic Appraisal, Garden of Eternal Fortunes; research Belchero Delver
  Training + Lyza's Notes; technology Ascent Stabilizer; caravan route Orth; 6 achievements (title White Whistle). Tuned on the
  curve: regulars ~156, Orbed Piercer 383, raids 930/1214 (no strain).

## Just-in-Time Synthesis (v1.55.0)
- Owner idea (Dec 6): when a Technology project or similar needs materials you could craft, craft them on the fly after a prompt
  that shows what you have, what is used and what is left.
- Research **Just-in-Time Synthesis** (`jitSynth`, advanced, Sage 6, needs Automated Quartermaster; automation, kept by Akashic
  Records I). `scripts/supply.js` (`MD.supply`): `plan(cost)` works on a copy of the stock and recursively plans item recipes
  you know (Hero Alloy → Magisteel Alloy, depth ≤ 4; `equipment.costOf`, so Raid Logistics counts) → `{ ok, crafts, rows:
  { k, have, crafted, used, left }, missing }`; `run(plan)` crafts with `equipment.craft(id, null, quiet)` and writes one log line.
- Hooked into three buttons (ui.js `SUPPLY`): Technology **Build** (`tech.ready`), **Craft** (gear and items; the Kaijin's Forge
  dialog follows) and **Enter raid** (`raids.ready`, crafts the key). With the research the button is enabled and marked ⚗;
  clicking opens “Craft the missing materials?” (crafts + table) → “Craft & build/craft/enter”. A “Don't ask again” box sets
  `settings.supplyAsk = false`; the switch is in Settings → Preferences (shown once researched). Without the research the
  disabled button's tooltip says the research would craft them. “Only craftable” in Crafting includes covered recipes.
- Only item recipes are used (never gear); costs of Tempest buildings and upgrades use no craftable items today — add a
  `SUPPLY` entry if that changes.

## Hunt (v1.54.0)
- Research **Scent Tracking** (`scentTracking`: Sage 4, needs Combat Routine; kept by Akashic Records I as automation). Combat tab
  zone bar: 🎯 button → dialog with the zone's enemies (met ones by name, unmet as ???, bosses/fleeing disabled with the reason).
- `MD.combat.poolFor(z, realmId)`: with a hunt target the zone's mix becomes target `huntShare()` (0.7; 0.85 with Ranga in the
  party or a pack pup with Keen Nose) and the rest by their normal weights. Used by `combat.spawn` (after tarot/Cabbage events)
  and `zoneRates` (offline, calibration) — not for duplicates (`power < 1`) and never during a raid, dungeon, Tower/Rift climb or
  Grail War match. Huntable (`huntable`): in the zone's pool, met (killed or analysed), not a boss, does not flee; thieves are fine.
  State `combat.hunt = { 'realm:zoneId': enemyId }` (default-filled), one choice per zone; no cost (owner's choice).
- Overview "Running & timers" row while hunting in the current zone.

## Multiverse Rift (v1.53.0)
- `data/rift.js` (`riftConfig`, `riftBoons`, 3 Rift gear pieces with `source: 'rift'`, `riftOnly`, `riftShop`), `scripts/rift.js`
  (`MD.rift`), state `rift = { week, best, bestEver, runs, shards, totalShards, bought, history }` (default-filled).
- **Engine:** a Rift run is a Tower climb with `climb.rift = true` and `climb.week`, so every rule for climbs applies (no realm
  rules, no resting heal, live only, borrowed abilities). `MD.tower.cur(f)` picks Rift or Tower floors; `tower.onVictory` hands
  Rift floors to `MD.rift.onVictory` (shards, Essence, weekly best) and never touches the Tower record; no Climbing Routine retry.
- **Floors:** one enemy per floor from every main realm (the Tower's pools minus harmless/fleeing/thief enemies); every 5th a
  guardian (zone and raid bosses). Threat: the last main realm's final zone multiplier (`ascension.finalBoss`) × 1.045^(floor−1)
  × **a per-enemy scale** (reference power ÷ the enemy's power, power = √(HP × ATK ÷ interval); reference = median regular of the
  last main realm / its final boss). Without that scale early-realm enemies were up to ~90× harder. Measured with a build that
  beats the last realm (Linie odds 0.5): floors 1–10 median 0.42, 11–30 median 1.3 → a wall around floor 15–25.
- **Weeks** start Monday 00:00 UTC (`week()`): two Tower rules on every floor (not Time Limit) + one boon (Bounty Week +50%
  shards, Focused Mind, Second Wind 60% heal, Overflow, Dragon Scales), same for everyone. Weekly best resets; the last 8 weeks
  are kept. Checkpoints every 10 floors of this week's best. Shards: 1 + floor/10 (guardians ×3).
- **Shop:** Rift-Torn Blade, Mantle of Many Skies, Heart of the Multiverse (God gear, once), titles Rift Walker and **Multiverse
  Devourer** (achievements), Dragon Essence (+1 Dragon Factor, 25 × 1.5ⁿ), Rift Resonance (+5% damage and HP in the Rift, 10 levels).
- **Unlock:** the last main realm's final boss defeated once (`flags.riftOpen`), or any ascension. UI: Tower tab subtabs
  ♜ Infinite Tower / 🌀 Multiverse Rift, combat banner. Achievements Through the Tear, Rift Diver (25), Lord of the Rift (50,
  title Rift Lord), the two shop titles.
- Also: gear tooltips had raw stat keys for `bossDmgPct`, `revive`, `heroPowerPct`, `shadowPowerPct`, `mealPowerPct`, `simpleDomain`,
  `attentionGainPct` (added to `MOD_LABELS`); the gear card crashed for gear without a home realm (Rift gear).

## True Dragon Ascension (v1.52.0)
- `scripts/ascension.js` (`MD.ascension`, `MD.data.dragonTree`, `MD.data.ascensionRules`), state **`dragon`** = { count, factors,
  totalFactors, tree, souls0, lives0, auto: { on, target }, best } (default-filled). **Not `state.ascension`** — that is Servant
  ascension (Masterwork Servants); an earlier draft collided with it.
- **Requirements:** `REQ_LIVES` (5) reincarnations since the last ascension (`prestige.count − dragon.lives0`) and the final boss
  of the last main realm defeated in this life (`finalBoss()`: last non-secret realm in `realmOrder`, its last main zone boss —
  currently Aura in Frieren; moves automatically with new realms), and not in a raid/dungeon/Tower/Grail War match.
- **Dragon Factors** = ⌊√(Souls since the last ascension, this life included ÷ 10)⌋. **Ascend:** Souls and the Soul Tree are
  cleared first, then `prestige.reincarnate(true)` runs (so the new life starts without Swift Ascent, Realm Memory, Expanded
  Soul, Akashic Records, Great Sage's Echo); the final life's Souls are cleared too. Counts as a reincarnation. Confirm word ASCEND.
- **Dragon Tree:** Dragon Heart (ATK and max HP ×(1 + 0.5/level), multiplicative after everything else), Storm Breath (+100%
  Essence/level), Soul Forge (+25% Souls/level, in `prestige.preview` mult), Dragon's Hoard (+50% materials), Ancient Wisdom
  (+30% research speed/data/analysis), True Dragon Form (+10 start levels and +10% damage/level), Eternal Memory (1: keep
  automation research, 2: also realm unlocks — permanent), Dragon Vessel (+1 slot, `evolution.slotCount`), Cycle of Rebirth
  (automatic reincarnation at a Souls target, live play, `MD.ascension.tick`).
- UI: Reincarnation tab subtabs ☯ Reincarnation / 🐉 Ascension (`U.preView`; shown after the first reincarnation), Overview
  objective, Statistics line, speedrun splits `ascension:n`. Achievements True Dragon (title), Storm That Never Ends (title
  Storm Dragon's Equal), Heart of a Dragon.

## Statistics, loadout presets, notifications, ability search (v1.51.0)
- **Owner's plan (Dec 5):** four systems in order — this QoL batch → **True Dragon Ascension** (second prestige layer: resets what
  reincarnation resets **plus Souls and the Soul Tree**; abilities, gear, achievements stay; new currency Dragon Factors and its
  own tree) → **Multiverse Rift** (endless mixed-realm floors, weekly modifier set, personal best per week; rewards **Rift
  Shards** for its own shop: Rift gear, titles, Ascension boosts).
- **Statistics** (`scripts/statistics.js`, `MD.statistics`): new `stats` fields (default-filled, kept through reincarnation):
  `deathsBy`, `bossKills`, `crits`, `raidClears`, `bestHit { dmg, source, enemy, t }` (from `combat.dealEnemy`), `realmTime`
  (live play, loop tick); `prestige.best.level`. Achievements tab → subtabs 🏆 Achievements / 📈 Statistics (`U.achView`):
  General, Records, By realm (kills via the enemy → realm map + time), Most hunted, Deadliest enemies, Codes & challenges.
- **Loadout presets** (`scripts/presets.js`, `MD.presets`, `state.presets`, max 5, sanitised): ability slots, Stand, Hero,
  Servant, gear. `apply` uses the normal equip functions, skips and reports what is not owned / slots you lack. Abilities tab
  card (Apply, Save here, Rename, ✕) and preset chips on the Combat tab. Switching the Servant resets its NP gauge (as always).
- **Desktop notifications** (`scripts/notify.js`, `MD.notify`, `settings.notify`, opt-in in Preferences; needs browser
  permission, not available on file://): research, technology, pups, caravans, Cabbage Season, achievements — only while the
  tab is hidden; events within 4 s become one notification.
- **Ability search** (Abilities tab): name, effect text or class; filters cards in place while typing (`U.abSearch`,
  `data-search` on cards) and in the next rebuild (`U.abf.q`).

## More codes (v1.50.0)
- **Fun (scripts/codes.js, cosmetic/info; a test switches every fun code on and checks stats are identical):** NOTICE (wraps
  `MD.log`: 'sage' lines get «Notice./Answer./Understood./Confirmed.» by content) · TO-BE-CONTINUED (`U.toBeContinued` on
  `combat:defeat`: sepia backdrop + arrow, 2.6 s) · MENACING (`.fighter.menacing` on bosses) · DPS-METER (`dealEnemy(dmg, el,
  source, meter)` → `MD.codes.meterAdd`; 15 s window of game time; call sites pass `meter` labels: pups, shadow soldiers, named
  shadows, Tempest allies; no source = damage over time) · BEING-X (log lines on defeats / boss wins) · SHION-COOKING
  (`MD.codes.shion(name)` in the kitchen; the recipe book keeps the plain name) · PHOTO-MODE (`U.photo`, key P, Esc/click exits;
  body.photo-mode hides #app) · RETRO (body.retro overrides the colour tokens, bars, rarity colours, canvas filter).
- **Challenges:** NO-SAGE (`MD.codes.silent()`: ui `tierOf` → 0, Great Sage card silent, `chargeVisible` false, STATS-NERD
  off; +30% XP; planning screens keep estimates) · GLASS-SLIME (`maxHp × 0.25` after HP is final, +50% dmgPct) · ELINIUM
  (`MD.codes.castCostsHp()` replaces the Youjo check; +30% ability damage only outside Youjo's own rule) · BEING-X-TRIAL
  (`MD.codes.onSpawn` from `combat.spawn` outside the Tower: one random `towerRules` id via `MD.tower.applyRules` at full
  strength, `en.trial`; Magic Seal / Glass Cannon player sides in `MD.codes.mods()`; not in the odds model) · IRONMAN
  (since v1.53.2 **permadeath**: `onDefeat` sets `flags.ironmanDeath` and saves at once; `MD.codes.tick()` → `MD.codes.permadeath()`
  once raid/dungeon/Tower/Grail War failure handling is done: `saveManager.reset()` deletes the slot's save and backup, the new game
  gets the old `settings` and name back; `codes:ironman` shows the fallen run. `challenge.best.ironman` = bosses in the living run).
  Achievements: Sageless, Glass Slime, Devil of the Rhine, Unbeliever (10 bosses each), Iron Slime (25 in a row).
- **Lore codes:** 10 more (20 in total), neutral ids gi, staff, blindfold, signet, orb, jelly, puffBox, cracker, cord, pot;
  plain list in the private project doc `claude/lore-codes.md`. Lorekeeper now needs all 20 (already earned stays earned).

## Save slots (v1.49.0)
- `scripts/saveManager.js`: `SLOTS = 3`. Slot 1 keeps the original keys (`md_save`, `md_save_backup`), so existing saves are
  slot 1 with no migration; slot n uses `md_save_s<n>` (+ `_backup`). Active slot: `md_slot` (invalid → 1). `md_slots_meta`
  holds a summary per slot (name, level, species, realm, playtime, last save, reincarnations, admin, active challenges),
  written on every save; a slot without one is summarised from its raw JSON.
- `switchTo(n)` saves, sets `md_slot` and sets `switching` (every later `save()` from this page is a no-op, so the unload save
  cannot write this game into the other slot); the UI then reloads, and the normal boot runs (load → backup → new game, offline
  progress since that slot's last save). `copyTo(n)` (current game into another slot, replaces it), `deleteSlot(n)` (never the
  active one). Import, reset, cloud and the damaged-save tools act on the active slot (the damaged-save key is shared).
- UI: Settings → Save → Save slots (Play / New game, Copy here, Delete; confirmations). The startup error screen reads the active
  slot and offers "Switch to save slot 1" when another slot fails to start.

## Fun codes (v1.46.0)
- `scripts/codes.js` (`MD.codes`, `MD.data.codes`); **CODES.md** documents every code (fun + admin + lab) with its effect —
  keep it current when adding codes. Redeem in Settings → Code (same field as the admin/lab codes; case/space-insensitive);
  redeemed codes are listed with on/off switches (`settings.codes = { id: on }`). Codes never change stats (tested).
- EXPLOSION (crit shout + background flash, 4 s throttle) · GOOD-GRIEF (deadpan victory lines, ~15%) · NOKOTAN (enemy avatar 🦌) ·
  ARISE (shadow roll call in the log) · I-AM-ATOMIC (one finale modal on the next boss win; re-arm by switching) · STATS-NERD (odds
  model TTK/TTD/ratio on the enemy card, cached 5 s per fight) · SPEEDRUN (Overview card; splits `state.splits` always recorded by
  `tickSplits` every loop tick: realms reached, raids cleared, reincarnations; pre-existing ones = 0 "before tracking").
- **Challenge modes (v1.47.0)** in the same file (`kind: 'challenge'`, `MD.data.challengeConfig`): redeemed switched off, a confirm
  dialog to switch on. HARDCORE-SLIME (enemy HP/ATK ×1.5 at spawn and in the odds model; +25% Essence/XP via `MD.codes.mods()`),
  NO-PREDATOR (`predator.tryAbsorb`/`absorbQuiet` → `MD.codes.gatherInstead`: half materials, no counts/XP/skills; +50% analysis),
  ONE-PUNCH (`combat.canCast` and `fate.canNP` sealed; every 10th basic ×30, pierce 1; odds model). `state.challenge.bosses/raids`
  count boss wins while each is on → secret achievements Hardcore Slime (10), Great Sage, Alone (5), Hero for Fun (a raid boss).
- **Lore codes (v1.48.0, 20 since v1.50.0):** `MD.data.loreCodes` — phrases written in CAPITALS in host texts (`host: [table, id, field]`).
  Only a hash of each code is in the source (`MD.codes.hash`, cyrb53; ids are neutral), so they cannot be read from the code; a
  test finds each phrase in its host text by its hash. The plain list lives only in the private project doc
  `claude/lore-codes.md` (not in the repo). `MD.codes.redeemLore` → `flags.lore[id]` (permanent, kept on reincarnation) →
  secret achievements (`lore: id`, 5 pts, a title each) and Lorekeeper (all of them, 25 pts). Not listed as switches; Settings
  shows "Lore secrets n / 20".

## Secret realm: The Disastrous Life of Saiki K. (v1.45.0, save v29)
- `data/saiki.js`, `scripts/saiki.js` (`MD.saiki`, `state.saiki = { attention, noticed, quietWins }`, default-filled). Lore: Shūichi
  Asō's manga (Kusuo Saiki and his powers, the limiter antennae, the green glasses against petrification, coffee jelly, PK
  Academy, Nendou's unreadable mind, Kaidou and the Dark Reunion, Kuboyasu, Teruhashi's "Oh?", Toritsuka the medium, Hairo,
  Akechi, Kusuke's robots, the Mount Fuji finale). **Secret** (order 21, out of the Tower). Opens after Aura **and** carrying a
  Coffee Jelly (recipe after Aura: 3 per craft).
- **Realm rule Keep a Low Profile (`lowProfile`):** Attention 0–100. Wins in the realm add 6 (< 4 s), 3 (< 8 s) or 1 (bosses ×2);
  casting a `burst` skill adds 3; × (1 + `attentionGainPct`, new stat, negative is good). In the realm: damage +200% and Essence
  +100% at 0 attention, falling linearly (steps of 5) to 0 at 100, where everyone has noticed (−50% damage). Calms down by 0.25/s
  while in the realm. Shown on the enemy card, in Great Sage's advice and the Overview. Attention persists (harmless) through
  reincarnation. Tuned at attention 50.
- Zones: PK Academy: Class 2-1 (4300), The Shopping Street (4380), The School Festival (4450), The Saiki Household (4600, boss
  **Kusuke Saiki**, 42 EP); secret **The Transfer Student** (4520; fully analyse Kaidou): Akechi, Hairo. Raids **The Dark Reunion**
  (4750; Teleportation + Limiter Antennae) and **Mount Fuji** (4950, 150 s deadline; Psychokinesis: No Limiters + Saiki's Green
  Glasses). Dungeon **Saiki's Daily Disasters** (×4350; relic The Ultimate Coffee Jelly; F40 Astral Projection; F100 Kusuke's
  Limiter Mk. II).
- Skills Kusuke's Robot Plating (absorb), Unreadable Mind, Jet-Black Wings, Spirit Medium, Deduction, Genius Inventions (copies);
  evolution Teleportation → Apportation; synergy Two Psychics (Psychokinesis: No Limiters + Momo's Psychokinesis); materials Coffee
  Jelly, Limiter Fragment, Festival Ticket, Dark Reunion Badge; craft PK Academy Uniform, Festival Happi Coat; upgrades Limiter
  Tuning, Blending In; research Psychic Camouflage + Coffee Jelly Appreciation; technology Limiter Lab; caravan route PK Academy;
  5 achievements (title Psychic).

## Realm: Frieren: Beyond Journey's End (v1.44.0, save v29)
- `data/frieren.js`. Lore: Yamada & Abe's manga (Frieren, Fern, Stark, Himmel's memory, Flamme, Serie; demons who speak to hunt
  and judge by mana; Aura the Guillotine and her Scales of Obedience, Linie, the headless army; Qual and Zoltraak becoming
  "Ordinary Offensive Magic"; the First-Class Mage Exam with Übel (Reelseiden) and Denken (Waldgose); the Dungeon of Spiegel and
  its replicas, the Replica of Serie; Macht of Golden Land, Diagolze and the golden city of Weise; mimics; the spell to make a
  field of flowers; the mirror lotus ring). Order 20, opens after Ryomen Sukuna; `towerFrom: 210`.
- **Realm rule Mana Suppression (`manaSuppression`)** and **new trait `manaReader`** (demons): until your first ability hit in
  the fight they deal −30% damage; that first hit releases your mana: ×3 damage and a 1.2 s stun (`rt.fight.manaReleased`).
  Basic attacks and allies do not release it. In the odds model (small) and Great Sage's advice.
- Zones: The Northern Plateau (4250), The First-Class Mage Exam (4320), The Dungeon of Spiegel (4400), Graf Granat's Domain (4550,
  boss **Aura the Guillotine**, 42 EP); secret **The Golden Land of Weise** (4480; fully analyse a Mimic). Raids **Qual the
  Corruptor** (4700; Zoltraak + Stark's Axe) and **The Replica of Serie** (4900; Release of a Thousand Years + Frieren's Staff).
  Dungeon **The Northern Ruins** (×4300; relic Mirror Lotus Ring; F40 Spell to Make a Field of Flowers; F100 Flamme's Grimoire).
- Skills Treasure Sense (absorb Mimic), Reelseiden, Waldgose, Diagolze, Scales of Obedience (copies); evolution Zoltraak: Volley;
  synergy A Thousand Years of Practice (Zoltraak + Chantless Magic); Worldline XVII; materials Grimoire Page, First-Class Mage
  Crest, Shard of Weise; craft Northern Travelling Cloak, First-Class Mage Staff; upgrades Grimoire Study, Golden Ward; research
  Mana Concealment + Grimoire Collection; technology Grimoire Library; caravan route The Northern Lands; 4 achievements (title
  Great Mage). Tuned on the curve: regulars ~117, Aura 296, raids 735/945.

## Secret realm: Mashle: Magic and Muscles (v1.43.0, save v29)
- `data/mashle.js`. Lore: Hajime Komoto's manga (Mash Burnedead with no magic, cream puffs, Easton Magic Academy and its entrance
  exam golem, Adler House, Lance Crown's gravity, Dot Barrett's explosions, Divine Visionaries and Rayne Ames' swords, coins
  for great deeds, Magia Lupus and Abel Walker's dolls, headmaster Wahlberg Baigan, the Cell War, Domina, Innocent Zero's time
  magic, Grandpa Regro). **Secret** (order 19, out of the Tower). Opens after Mahito **and** carrying a Cream Puff (recipe after
  Mahito: 3 per craft).
- **Realm rule Muscles (`muscles`):** basic attacks +200% (`basicMult`), skills −50% (`abilityDmgPct`) in the realm; a basic hit
  on an enemy with trait **`wand`** has a 10% chance to snap it (Disarmed 10 s; 50% a Snapped Wand). Many realm rewards use
  `basicMult`/`basicPct` (Golem-Grade Muscles, Muscle Sprint, Just a Punch, Muscle Flight, uniform, weights, dumbbell, research).
- Zones: The Entrance Exam (3900), Adler House (3960), The Divine Visionary Selection (4040), Magia Lupus (4200, boss **Abel Walker**,
  40 EP); secret **The Headmaster's Office** (4120; fully analyse Rayne Ames). Raids **The Cell War: Domina** (4350; Muscle Sprint +
  Divine Visionary Coat) and **Innocent Zero** (4550: his sons ×3 → Innocent Zero, Chronostasis stops time; Just a Punch +
  Innocent Zero's Clock). Dungeon **Easton's Underground** (×3950; relic Box of Cream Puffs; F40 Muscle Flight; F100 Grandpa
  Regro's Dumbbell).
- Skills Golem-Grade Muscles (absorb), Gravity Magic, Dot's Explosion Magic, Sword Magic, The Headmaster's Approval (copies);
  evolution Just a Punch (Full Power); synergy Normal Punch, Muscle Punch (Just a Punch + Normal Punch); materials Cream Puff,
  Snapped Wand, Easton Coin, Magia Lupus Mark; craft Easton Uniform, Training Weights; upgrades One-Arm Handstand Push-ups, Coin
  Collection; research Muscle Science + Daily Training Menu; technology Protein Synthesizer; caravan route Easton; 4
  achievements (title Muscle Mage). Tuned with the rule active: regulars ~85, Abel 210, raids 515/680.

## Realm: Jujutsu Kaisen (v1.42.0, save v29)
- `data/jujutsu.js`, `scripts/jujutsu.js` (`MD.jujutsu`, `state.jujutsu = { fingers }`, default-filled). Lore: Gege Akutami's
  manga (cursed energy, grades, Sugisawa Third High, the Eishu cursed womb, Yasohachi Bridge and the Death Paintings, the
  Goodwill Event with Todo and Miwa, Shibuya on Halloween, Mahito, Jogo, Mahoraga, Ryomen Sukuna and his twenty fingers,
  Simple Domain, Black Flash, the Culling Game, Gojo's blindfold, the Prison Realm, the Inverted Spear of Heaven). Order 18,
  opens after the Winged Lion; `towerFrom: 200`.
- **Realm rule Cursed Energy (`cursedEnergy`):** Black Flash — 5% of your hits ×2.5 (also in the odds model).
- **New enemy trait `domain: { name, every, dur, mult }`** (Mahito, Jogo, Sukuna): every `every` s the domain opens for `dur` s:
  enemy attacks are sure-hit (no evasion, no evade) and ×mult. Answers: **your own domain** (abilities tagged `domain` give the
  player status `domain`: sure-hit for you, +30% damage; casting it collapses an open enemy domain; theirs cannot open while
  yours stands) and **Simple Domain** (new stat `simpleDomain`: removes that share of the extra damage; at 1 you can dodge again;
  sources: Simple Domain (copy Miwa), Jujutsu Theory research, Jujutsu High Uniform, Inverted Spear, Prison Realm, Cursed Tool
  Forge, Worldline XVI). Odds model: share of the fight under the domain, cut to 40% if you carry a domain. Great Sage advice.
- **Sukuna's fingers** (item): 0.4% from the realm's curses, Mahito 50%, raid repeats. Predator eats every finger you pick up
  (max 20; `jujutsu.tick`): +2% damage and +1% max HP each; all twenty +10% ATK (King of Curses, secret achievement + title).
  Kept through reincarnation. Overview row.
- Zones: Sugisawa Third High (3750), Eishu Detention Center (3820), Yasohachi Bridge (3900), Shibuya Station (4050, boss **Mahito**,
  domain, a second body unless fully analysed; 40 EP); secret **The Goodwill Event** (3980; fully analyse Eso). Raids **The
  Disaster Curses** (4200 → Jogo; Black Flash + Straw Doll Hammer) and **Ryomen Sukuna** (4400: Mahoraga ×2 → Sukuna; Malevolent
  Shrine + Inverted Spear of Heaven). Dungeon **The Culling Game** (×3800; relic Gojo's Blindfold; F40 Chimera Shadow Garden;
  F100 the Prison Realm).
- Skills Cursed Spirit Manipulation (absorb), Rot Technique, Boogie Woogie, Simple Domain, Self-Embodiment of Perfection
  (domain; copies); evolution Black Flash → The Zone; synergy Brothers in Swapping (Boogie Woogie + Shadow Exchange); Worldline XVI;
  materials Cursed Energy Residue, Cursed Tool Fragment, Curse Core; craft Jujutsu High Uniform, Grade-1 Cursed Tool; upgrades
  Cursed Energy Flow, Cursed Tool Smithing; research Jujutsu Theory: Barriers + Reverse Cursed Technique; technology Cursed Tool
  Forge; caravan route Tokyo Jujutsu High; 5 achievements. Tuned on the curve: regulars ~95, Mahito 230, raids 564/729.

## Realm: Delicious in Dungeon (v1.41.0, save v29)
- `data/delicious.js`, `scripts/senshi.js` (`MD.senshi`, `state.senshi = { eaten, wins, meal, meals }`, default-filled).
  Lore: Ryoko Kui's Dungeon Meshi (Laios, Marcille, Chilchuck, Senshi, Falin and the Red Dragon, the Golden Kingdom, Thistle,
  the Winged Lion, walking mushrooms, giant scorpions, kelpies, mermaids, living armour (molluscs), mandrakes and basilisk
  omelettes, the Shapeshifter in the snow, Kensuke, Senshi's adamantite pot, golem farming). Order 17, opens after the Jeju
  Island raid; `towerFrom: 190`.
- **Realm rule Dungeon Hunger (`dungeonHunger`):** non-sapient monsters carry `taste` (Shion's tastes) and `dishName`. Every win
  in the realm puts one in Senshi's pot; at 12 he cooks the two eaten most (top ×2 units, second ×1; × meal power 1.5 ×
  (1 + `mealPowerPct`)) into a named dish ("Walking Mushroom and Giant Scorpion Hot Pot"), 10 minutes real time, works in every
  realm next to Shion's meal. Without a meal: −15% damage in the realm (stats.js). Tower wins do not count. UI: Tempest card
  (Senshi's Pot), Overview row. New stat `mealPowerPct` (Senshi's Recipes, research, Golem Farm, Bestiary, Adamantite Pot,
  tech). Kept through reincarnation.
- Zones: The Ruined Town (3300), The Underground Lake (3360), The Golden Castle (3420), The Fifth Floor (3550, boss **the Red
  Dragon**, 38 EP); secret **The Snowfield** (3480; fully analyse a Living Armour): the Shapeshifter. Raids **Falin, the
  Chimera** (3700; Ancient Magic: Revival + Kensuke) and **The Winged Lion** (3850; Eat the Demon + the Winged Lion's Book).
  Dungeon **The Dungeon Depths** (×3350; relic Senshi's Adamantite Pot; F40 Golem Farm; F100 Marcille's Staff).
- Skills Mollusc Plating (absorb), Siren Song, Shapeshift, Red Dragon Flame (copies); evolution Red Dragon Flame (Well Done);
  synergy Two Bottomless Stomachs (Eat the Demon + Predator); Worldline XV; materials Monster Meat, Mandrake Root, Living Armour
  Shell, Red Dragon Meat; craft Adventurer's Pack, Laios's Bestiary; upgrades Senshi's Recipes, Mollusc-Shell Polish; research
  Dungeon Ecology + Monster Cuisine; technology Adamantite Cookware; caravan route The Island Town; 5 achievements (title Dungeon
  Gourmet). Tuned on the curve *while hungry*: regulars ~69, Red Dragon 176, raids 434/557.

## Realm: Solo Leveling (v1.40.0, save v29)
- `data/sololeveling.js`, `scripts/shadows.js` (`MD.shadows`, `state.shadows = { soldiers, named, extracted, failed }`,
  default-filled). Lore: Chugong's web novel / manhwa / anime (Gates and Hunter ranks, the Double Dungeon and the Cartenon
  Temple, the System and its Daily Quest, the Job Change and Igris, Kasaka, High Orcs and Tusk, the Red Gate and its ice elves,
  Tank, the Demon Castle and Baran with Kaisel, the Jeju Island ants and Beru, Ruler's Authority, Kamish's Wrath, the Orb of
  Avarice). Order 16, opens after the Knights of the Round; `towerFrom: 180`.
- **Realm rule Arise (`arise`):** every victory in the realm (zones, raids, its dungeon; never the Tower) may extract a
  shadow: regulars 8% → a **shadow soldier** (cap 10, +2 per Shadow Legion level); enemies with `arise: id` → a **named
  shadow**, three tries of 40% per defeat (Igris, Tank from the Ice Bear Chief, Tusk from the High Orc Shaman, Kaisel from
  Baran, Beru from the Ant King). The System: +50% XP in the realm.
- **Shadow Army** fights in **every** realm: a volley of soldiers × 0.06 ATK every 3 s, each named shadow its own strike
  (×1.6–3.2, 5–8 s; Tank stuns) and a flat bonus while commanded. Power = 1 + `shadowPowerPct` (Shadow Legion, research, gear,
  Ruler's Authority, Shadow Exchange, Orb of Avarice, Mana Crystal Reactor). In the odds model (`assistDps`). Kept through
  reincarnation. UI: Tempest tab card, Overview row. New stats `shadowCap`, `shadowPowerPct`.
- Zones: A Low-Rank Gate (2900), Kasaka's Cave (2960), The Double Dungeon (3020), The Job Change: Hall of Knights (3120, boss
  **Igris**, 36 EP); secret **The Red Gate** (3080; fully analyse a Cartenon statue). Raids **The Demon Castle** (3250 → Baran;
  Dagger Rush + Demon King's Daggers) and **The Jeju Island Raid** (3400 → the Ant King, devours; Ruler's Authority + Kamish's
  Wrath). Dungeon **The Gate Rush** (×2950; relic Kasaka's Venom Fang; F40 Shadow Exchange; F100 Orb of Avarice).
- Skills Kasaka's Venom (absorb), Bloodlust, Stealth, Blood-Red Swordsmanship (copies); evolution Dagger Rush → Mutilation;
  synergy Knight's Oath (Blood-Red Swordsmanship + Sword Saint); Worldline Theory XIV; materials Mana Crystal, Shadow Essence,
  Ant Carapace, Demon Soul; craft S-Rank Hunter Gear, Hunter License; upgrades Shadow Legion, Mana Crystal Infusion; research
  The System Interface + Daily Quest; technology Mana Crystal Reactor; caravan route Seoul; 5 achievements (title Shadow
  Monarch). Tuned on the curve: regulars ~51, Igris 140, raids 333/430.

## Balance pass + late skill evolutions (v1.39.0, save v29)
- **Curve:** odds ratio at the fixed end-of-Fate reference build (regulars median / zone boss / raid final bosses) now
  rises ~1.25–1.4× per realm without jumps: Fate 4.8/13/33–36 · Mushoku 6.6/19 · Dragon Ball 9.8/30 · One Punch Man 13/27 ·
  Chainsaw Man 17/39 · Dan Da Dan 21/54 · Youjo Senki 22/71/192–233 · Gachiakuta 32/87/215–286 · Eminence 39/109/270–333.
  Fixes: Mary Sue (was 2× the curve), Gachiakuta regulars (were 2× Youjo's), raid order (Gachiakuta/Eminence first raids had
  dipped below Youjo's). Then every enemy from One Punch Man on got hp/atk ×0.97 … ×0.90 (progressive; Nokotan untouched).
  The tuner's hp/atk floor was dropped (hp ≥ 4, atk ≥ 0.4 per unit of zone multiplier). Script: scratchpad `smooth.js`, `curve.js`.
- **Great Sage's Echo** (Soul Tree, 5 ranks, 6 Souls ×1.8): Great Sage keeps up to level 1 + 3 per rank (max 16) when you are
  reborn — the later realm research needs Sage 13–20.
- Great Sage's "Heavy armour" tip now appears only when armour blocks ≥ ⅓ of your basic hits, and says how much.
- **Skill evolutions for later realms** (`data/lateevolutions.js`, mastery 10 + EP): Stone Cannon → Rudeus's Variant, Flowing
  Sword → Flowing Severance, Kaioken → ×20, Super Saiyan → 2, Normal Punch → Consecutive Normal Punches, Chainsaw Man → Hero of
  Hell, Turbo Granny's Curse → Turbo Form, Explosion Formula → Four-Core, Give Life → Awakened, I Am Atomic → All-Range Atomic,
  Wannabe Deer → Actual Deer (Probably). Checklist: every later realm needs ≥1 skill evolution (tested).

## Realm: The Eminence in Shadow (v1.37.0, save v29)
- `data/eminence.js`. Lore: Daisuke Aizawa's light novels / the anime (Cid Kagenou, Shadow Garden and the Seven Shadows, slime
  bodysuits, Mitsugoshi, the Cult of Diablos, the Knights of the Round and their Drops of Diablos, the Children, the Possession,
  Midgar Academy, Lindwurm and the Sanctuary, the Oriana Kingdom, the Lawless City and the Blood Queen, Recovery Atomic, Mundane
  Mann). Order 15, opens after Zodyl Typhon; `towerFrom: 170`. **Realm rule Shadow Garden (`shadowGarden`):** every fight
  opens with an ambush (next basic attack ×2.5, `combat.spawn`), and +25% damage to bosses (stats). **New trait
  `diablosDrop: { below, heal }`:** once, below the threshold, the enemy drinks a Drop of Diablos and heals — unless stunned,
  time-stopped or calmed, then the vial shatters (`en.dropped`; in the odds model as extra HP, halved if you can interrupt).
- Zones: Midgar Academy (2550), Lindwurm, the Holy Land (2600), The Oriana Kingdom (2650), The Lawless City (2750, boss
  **Mordred of the Rounds**, 34 EP); secret **The Crimson Tower** (2700; fully analyse a Ghoul): Elizabeth the Blood Queen.
- Skills: Children's Training, Blade of the Rounds (Mordred), Blood Queen's Thirst (copies), Possession (absorb); raid-exclusive
  Recovery Atomic and **I Am Atomic** (×30, ignores armour, 90 s cooldown, exhausts); dungeon secret Mundane Mann (F40).
- Raids: **The Sanctuary** (2900: wraiths ×4 → Archbishop Nelson: barrier, a hero's memory as a second life; Olivier's Sword)
  and **The Knights of the Round** (2950: knights ×3 → Fenrir: Drop of Diablos heals half, counters, erasing charge; Shadow's
  Long Coat).
- Dungeon **The Cult's Laboratories** (×2600; relic Mitsugoshi Black Card; F100 Shadow's Slime Sword).
- Materials Shadow Garden Slime, Drop of Diablos, Cult Insignia, Mitsugoshi Banknote; craft Slime Bodysuit, Seven Shadows'
  Signet; upgrades Slime Tailoring, Diablos Distillate; research Shadow Garden Codex + Mitsugoshi Finance; technology Atomic
  Theory; caravan route Midgar; 4 achievements. Tuning: regulars ≈1.1–1.3× Gachiakuta's, Mordred ≈1.07× Jabber, raids ≈1.0–1.2×
  Gachiakuta's (odds model). Fix carried along: the secret-zone achievements check zone wins (`zoneKills`).

## Realm: Gachiakuta (v1.36.0, save v29)
- `data/gachiakuta.js`. Lore: Kei Urana's manga (the Sphere and the Pit, Trash Beasts born from Anima, Givers and Vital
  Instruments/Jinki, the Cleaners, the Raiders under Zodyl Typhon, the Watchman Series, Rudo, Enjin's Umbreaker, Riyo's
  Ripper, Semiu's glasses, Tamsy's Tokushin, Jabber, Noerde, Bundus). Order 14, opens after Being X's champion;
  `towerFrom: 160`. **Realm rule Vital Instruments (`jinki`):** in the realm, every ability's power is ×(1 + 3% × its
  mastery level) (`stats.abilityPower`). **New trait `trashBeast`:** basic attacks deal half damage (`combat.hitEnemy` and
  the odds model); Trash Beasts also regenerate.
- Zones: The Edge of the Pit (2300), The Canal Town (2350), No Man's Land (2400), The Raiders' Hideout (2500, boss **Jabber**,
  32 EP); secret **The Sphere** (2450; fully analyse a small Trash Beast): Sphere guards, the Watchman's echo.
- Skills: Electrified Hair, Six Arms (copies), Anima Regeneration (absorb), Neurotoxin Claws (Jabber); raid-exclusive
  Umbreaker and Give Life (Rudo's power); dungeon secret Tokushin (F40).
- Raids: **The Artificial Trash Beast** (2600: swarm ×4 → the beast; Riyo's Ripper) and **Zodyl Typhon** (2700: Raider elite
  ×3 → Zodyl: barrier, counters, erasing Judgement; Watchman Gloves).
- Dungeon **The Trash Mountain** (×2350; relic Semiu's Glasses; F100 Watchman Boots).
- Materials Pit Scrap, Anima Shard, Trash Beast Core; craft Cleaner's Uniform, Loved Keepsake; upgrades Anima Tempering, Scrap
  Plating; research Giver Training + Anima Theory; technology Jinki Forge; caravan route The Canal Town; 4 achievements.
  Tuning: floor stats like Youjo, zone multipliers set so regulars land ~1.2–1.8× Youjo's and bosses/raids ~1.2× (odds model).

## Realm: Youjo Senki (v1.35.0, save v29)
- `data/youjo.js`. Lore: Carlo Zen's light novels (the Empire, aerial mages and computation orbs, the 203rd, Norden, Dacia,
  the Rhine, the Federation, Anson and Mary Sue, Being X, the Elinium Type 95). Order 13, opens after the Space Kaiju;
  `towerFrom: 150`. **Realm rule Elinium Type 95:** +30% ability damage in the realm, but every cast costs 1% max HP.
- Zones: The Norden Front (2200), Dacia (2300), The Rhine Front (2400), Over Moskva (2500, boss **Mary Sue**, Being X's
  blessing; 30 EP); secret **Between Moments** (2450; fully analyse a Republic mage): Being X's angels.
- Skills: Optical Camouflage, Defensive Shell (copies), Artillery Barrage (absorb), Being X's Miracle (copy), raid-exclusive
  Explosion Formula and Deus Lo Vult (×16, recoil); dungeon secret Long-Range Sniping Formula (F40).
- Raids: **Norden: The Rusted Silver** (2600: mage company ×3 → Anson Sue; Silver Wings Assault Badge) and **Being X's
  Champion** (2800: Federation division ×3 → Mary Sue empowered: barrier, two extra lives, "Miracle" erases; Elinium Type 95).
- Dungeon **The Rhine Trenches** (×2300; relic Elinium Type 97; F100 Golden Wings Sword Diamond Badge).
- Materials Computation Orb Shard, Military Medal, Mana Bullet; craft 203rd Uniform, Real Coffee; upgrades Orb Tuning, Battalion
  Drill; research Aerial Mage Doctrine + Market Economics; technology Orb Core Synchronisation; caravan route Berun; 4
  achievements. Tuning: regulars sit at the tuner's floor stats and Mary Sue ≈2× the target — **real-play feedback needed**;
  later realms may want lower zone multipliers.

## Realm: Dan Da Dan (v1.34.0, save v29)
- `data/dandadan.js`. Lore: Tatsu's manga (Momo & Okarun, Turbo Granny and the golden balls, Serpoians, Flatwoods, Acrobatic
  Silky, the Evil Eye in Jiji, Kito village, the Space Kaiju and Great Kinta). Order 12, opens after Makima; `towerFrom: 140`.
  **Realm rule Turbo Granny's Curse:** +20% attack speed and −10% max HP in the realm.
- Zones: The Abandoned Tunnel (1600), The Seaside Town (1680), Kito Hot Springs (1760), The House of the Evil Eye (1850, boss
  **Jiji (Evil Eye)**, one extra life; 28 EP); secret **The Serpo Mothership** (1800; fully analyse a Serpoian).
- Skills: Acrobatic Silky's Hair (control), Evil Eye's Glare (copies), Flatwoods Gas, Serpoian Cloning (absorbs; duplicates),
  raid-exclusive Turbo Granny's Curse (passive, −5% HP price) and Psychokinesis; dungeon secret Mantis Shrimp Punch (F40).
- Raids: **Turbo Granny** (1950: tunnel spirits ×4 → Turbo Granny, 90 s, 35% evasion; Maneki-Neko) and **The Space Kaiju**
  (2100: Serpoians ×3 → the Kaiju; Great Kinta's Cockpit). Dungeon **The Golden Ball Hunt** (×1700; relic Seiko's Charm; F100
  **Okarun's Golden Balls**). Golden Balls also drop rarely (raid repeats, villagers, mantis shrimp).
- Materials Yokai Talisman, Serpoian Tech, Silky Hair, Golden Ball; craft Occult Club Jacket, Acrobatic Comb; upgrades Talisman
  Ward, Serpoian Augment; research Occult Physics + Aura Training; technology Serpoian Reverse Engineering; caravan route Kito;
  4 achievements.
- Fix: realm rules that change HP (Zenkai, Turbo Granny's Curse) were applied after max HP was final — Zenkai's +HP never
  counted. They now run before HP is finalised (tested).

## Realm: Chainsaw Man (v1.33.0, save v29)
- `data/chainsaw.js`. Lore: Fujimoto's manga, Part 1 (devils born of fear, Public Safety, contracts and their price, fiends,
  hybrids, Reze, the Gun Devil, Makima). Order 11, opens after Garou; `towerFrom: 130`. **Realm rule Blood:** +10% lifesteal in
  the realm and every win restores 10% HP. Contract skills carry a price (recoil or a negative stat).
- Zones: Tokyo Back Alleys (1250), The Eighth Floor (1320), Public Safety Division 4 (1400), The Café in the Rain (1480, boss
  **Reze**, Bomb hybrid, one extra life; 26 EP); secret **Hell** (1450; fully analyse the Eternity Devil): the Darkness Devil.
- Skills: Quick Draw (Katana Man), Curse Devil Contract (×14, recoil), Shark Dash (Beam), Leech Body (absorb), Primal Fear
  of Darkness (copy; −5% accuracy price), raid-exclusive Fox Devil: Kon! and **Chainsaw Man**; dungeon secret Blood Hammer
  (F40, recoil).
- Raids: **The Gun Devil** (1550: flesh ×4 → the Gun Fiend → the Gun Devil, 120 s; Fox Devil + Aki's Cursed Sword) and
  **Makima** (1700: her devils ×3 → the Control Devil: two extra lives, counters, "Bang" erases; Chainsaw Man + Starter Cord).
- Dungeon **The Eternity Hotel** (×1300; relic Public Safety Badge; F40 Blood Hammer, F100 **Pochita**).
- Materials Devil Flesh, Blood Vial, Fiend Horn, Curse Nail; craft Devil Hunter's Suit, Bread with Jam; upgrades Blood
  Transfusion, Devil Meat; research Devil Hunting + Fear Theory; technology Chainsaw Modification; caravan route Tokyo; 4 achievements.

## Secret realm: My Deer Friend Nokotan (v1.32.0, save v29)
- `data/nokotan.js`. Lore (Oshioshio's manga / 2024 anime): Hino Minami High, the Deer Club, Noko Shikanoko, Torako "Koshitan"
  Koshi (ex-delinquent council president), Anko, Meme Bashame, the student council (Neko, Tanuki, Tsubame), Tsunoda the zoo
  deer, Tsucchi, deer crackers, bananas in antlers. **Secret** (order 10, out of the Tower). Opens after Boros **and** carrying a
  Deer Cracker (recipe appears after Boros: 5 per craft).
- **Realm rule Deer Logic:** 10% of your hits ×3, 10% of enemy basic attacks never happen (in the odds model).
- **New traits:** `unstoppable` (stun/slow/time stop/interrupts/erase/steal/Flattened/ally stuns do nothing) and `cracker`
  (`{ dur }`): when it starts a charged attack and you carry Deer Crackers, one is offered: the enemy is **Calmed** (cannot
  act, ×3 damage taken) instead. Zone enemies only take crackers while you have more than 25 (a reserve for the raids).
- **Noko Shikanoko** (raid boss, ×1400): unstoppable, a song every 3 attacks that is **instant death**, regenerates, comes
  back twice (as a deer, then a very big deer). Without crackers: hopeless. With crackers: ≈10× the Corrupted Grail's Angra
  Mainyu for the reference build. Effective HP ≈ 670k ×3 lives — about 6–7× Torako's.
- Zones: Hino Minami Hallways (980), Student Council Room (1040), Hino Zoo (1100), The Deer Club Room (1180, boss **Torako**,
  24 EP); secret **Inside the Antlers** (1120; fully analyse Tsucchi).
- Raids: **Founding the Deer Club** (1250: council ×3 → Torako, Ex-Yankee Mode; Ex-Yankee Mode + Torako's Brush) and
  **Nokotan** (1400: Deer Stampede ×5 → Noko; Shikanoko Nokonoko Koshitantan (song, ×9 ×4, pierce, stun) + Nokotan's Antlers
  (+60% ATK…)). Dungeon **Inside the Antlers** (×1000; relic Tsucchi; F40 Antler Saber, F100 Deer Form).
- Skills Wannabe Deer, Overthinking (copies), Chalk Gulp (absorb Tsucchi); materials Deer Cracker, Antler Banana, Chalk Dust;
  craft Deer Club Badge, Hino Minami Uniform; upgrades Banana Storage, Chalk Diet; research Deer Logic + Applied Deer Theory;
  technology Deer Cracker Press; caravan route Hino City; 4 achievements.
- **One Punch Man addition (owner):** **Serious Punch** — 1000× ATK, ignores armour, 5-minute cooldown; a **0.01%** drop from
  every regular One Punch Man monster (`drops: [{ ability, chance }]`, luck raises ability drops like every drop). Secret achievement.
- **KonoSuba change (owner):** the **Luck Goddess' Panties** are now a **Divine Protection** (passive ability, same name, new
  silly text; +50 luck, +10% steal, +3% crit) instead of an accessory — still only from a successful Steal on a Pickpocket
  Thief, now **0.01%** (luck raises it like every drop: since v1.84.0 ×2 per 50 luck; `stealRare: { ability, chance }`). Save v29 migration turns owned
  panties gear into the ability (and unequips it).

## Realm: One Punch Man (v1.31.0, save v28)
- `data/onepunch.js`, `scripts/heroassoc.js` (`MD.heroAssoc`). Lore: ONE's webcomic / Murata's manga. Order 9, opens after the
  Cell Games; `towerFrom: 120`. **Realm rule Hero Association:** wins in the realm's zones give hero points (+1, bosses +25,
  realm raid clears +60); Class C/B/A/S at 0/300/1,200/4,000 → +4% damage and HP everywhere per class above C
  (`state.heroAssoc = { points, best }`, save v28; reincarnation resets points, best kept).
- Zones: City Z Outskirts (900), City J in the Rain (960), Hero Association HQ (1020), Monster Association Lair (1100, boss
  **Orochi**, 22 EP); secret **Z-City Ghost Town** (1050; fully analyse a Subterranean): Speed-o'-Sound Sonic and King.
- Skills: Speed-o'-Sound Ninjutsu, King Engine (fear aura enemy → you scare them), Water Stream Rock Smashing Fist (copies),
  Monster Cell Body (absorb), raid-exclusive Collapsing Star Roaring Cannon and Martial Arts Adaptation; dungeon secrets
  Machine Gun Blow (F40) and **Normal Punch** (F100: ×60, ignores armour, 2-minute cooldown).
- Raids: **The Dark Matter Thieves** (1150: crew ×4 → Boros) and **The Hero Hunter** (1260: Psykorochi → Garou, Cosmic Fear
  Mode; counters). Dungeon **Monster Association Lair** (×950; relic Genos's Spare Core).
- Materials Monster Cell, Seafolk Scale, Hero Badge, Dark Matter Shard; craft Silver Fang's Gi, Hero License; upgrades Monster
  Cell Infusion, The Workout; research Disaster Level Analysis + Limiter Theory; technology Cyborg Retrofit; caravan route
  Z-City; 4 achievements. Tuning note: at ×900+ several regulars sit at the odds tuner's floor stats (the reference build is
  the end of Fate); real players arrive much stronger — **needs real-play feedback**.

## Realm: Dragon Ball (v1.30.0, save v27)
- `data/dragonball.js`. Lore: Dragon Ball / Z manga (Red Ribbon Army, Saiyans, Namek/Frieza, Androids, Cell). Order 8,
  opens after the Orsted raid; `towerFrom: 110`. **Realm rule Zenkai:** every defeat in the realm (zones or its raids) gives a
  stack: +3% damage and HP there, max 10 (`state.zenkai = { stacks, best }`, save v27; reincarnation resets stacks, best is
  kept). New ability tag `recoil` (Kaioken: −6% max HP per use).
- Zones: Red Ribbon Base (640), Saiyan Landing Site (690), Planet Namek (740), Cell Games Arena (800, boss **Perfect Cell**:
  regenerates, returns once from his core; 20 EP); secret **King Kai's Planet** (760; fully analyse a Saibaman).
- Skills: Galick Gun, Ginyu Force Pose, Infinite Energy Core (copies), Namekian Regeneration (absorb Cell Jr.), Kaioken (copy
  King Kai; recoil), raid-exclusive Super Saiyan and Father-Son Kamehameha, dungeon secret Spirit Bomb (F40).
- Raids: **Frieza on Namek** (820: Ginyu Force ×5 → Frieza 100%, 120 s; Super Saiyan + Saiyan Battle Armor) and **The Cell
  Games** (900: Cell Jr. ×4 → Super Perfect Cell; Father-Son Kamehameha + Korin's Senzu Pouch).
- Dungeon **The Gravity Chamber** (×680; relic Scouter; F40 Spirit Bomb, F100 Four-Star Dragon Ball).
- Materials Senzu Bean, Hoi-Poi Capsule, Saiyan Armor Shard, Ajisa Sprout; craft Turtle School Gi, Hoi-Poi Capsule Kit; upgrades
  Senzu Diet, Gravity Training; research Ki Control + Power Level Theory (repeatable); technology Capsule Technology; caravan
  route West City; 4 achievements. Tuned: zones 1.7 → 2.15× Einzbern regulars, Cell 2× Heracles, Frieza 2.2× and Super
  Perfect Cell 2.6× Angra Mainyu.

## Realm: Mushoku Tensei (v1.29.0, save v26)
- `data/mushoku.js` (all data). Lore from the light novels: the Fittoa Displacement Incident, the Demon Continent, the Great
  Forest, the Red Dragon's Upper Jaw, the three sword styles, chantless magic, the Human-God and Orsted. Order 7, opens after
  the Corrupted Grail (end of Fate). **Realm rule Chantless Magic:** −30% mana cost, +50% mana regen in the realm.
  **New trait `counter`** (Water God Style): basic attacks can be parried and answered (×mult); abilities never are; in the
  odds model.
- Zones: Fittoa Ruins (470), Demon Continent (510), The Great Forest (550), Red Dragon's Upper Jaw (600, boss **Badigadi**:
  3 lives unless fully analysed, 18 EP); secret **The White Space** (580; fully analyse a Mana Calamity Wisp).
- Skills: Chantless Magic (copy Demon Continent Mage), Sword of Light (copy Sword God swordsman), Flowing Sword (copy Water
  God swordsman), Red Wyrm Breath (absorb), The Human-God's Advice (copy Apostle; foresight), raid-exclusive Stone Cannon and
  Disturb Magic; dungeon secrets Demon Eye of Foresight (F40, Kishirika) and Aqua Heartia (F100, Roxy's staff).
- Raids: **The Displacement Incident** (640: Surge ×5 → the Core, 100 s; Stone Cannon + Paul's Sword) and **Orsted, the
  Dragon God** (740: Apostles ×3 → Orsted: fear aura, counters, enrage; Disturb Magic + Magic Armor Version One).
- Dungeon **The Teleportation Labyrinth** (×500, +5%/floor; relic Mana Crystal Shard).
- Materials Magic Stone, Red Wyrm Scale, Sword-Style Scroll, Treant Heartwood, Dragon God Scale; craft Migurd Pendant,
  Wyrmscale Mail; upgrades Magic Stone Infusion, Three Great Styles; research Chantless Casting (one-time) and Magic Rank
  Theory (repeatable); technology Magic Stone Engine; caravan route Rikarisu; kitchen ingredients; 4 achievements.
- Tuned with the odds model against the end of Fate (zones 1.1 → 1.55× Einzbern Forest's regulars, Badigadi 1.5× Heracles,
  the Core 1.3× and Orsted 1.8× Angra Mainyu).
- **Infinite Tower stability:** realms added later carry `towerFrom` (Mushoku Tensei: floor 100); their enemies and bosses
  only appear from that floor, so floors players already know stay the same (`tower.pool(f)`, `tower.bosses(f)`).

## Technology tree (v1.28.0, save v26)
- Research tab subtabs: *Great Sage's Research* · *⚙ Technology* (`data/tech.js`, `scripts/tech.js`, `state.tech = { done,
  active:[{ id, end }] }`). Opens with a second realm + Research Institute level 1 (Tempest). The dwarves combine materials
  and knowledge from ≥2 realms; projects cost Research Data, Essence and materials and run in real time (offline too);
  1 workshop, 2 at Institute level 5; −4% time per Institute level. Kept through reincarnation (the workshop itself needs the
  Institute rebuilt). 13 projects in 4 tiers:
  - Materials (their recipe goes to Gear & Crafting): Magisteel Alloy (Jura+KonoSuba), Mana Battery (KonoSuba+Overlord),
    Spirit Thread (Jura+Re:Zero), Soul Gem (Overlord+Fate), Hero Alloy (To Be Hero X+Jura+KonoSuba).
  - Skills: Alchemical Body (passive), Magicule Railgun (active, lightning, pierce), Spirit Cannon (active, arcane burst,
    armour break), Fear Reactor (passive), capstone Omni-Realm Core (passive; needs every realm and four projects).
  - Gear recipes: Battery-Weave Coat, Hamon Steel Blade, Hero Alloy Plate. Permanent: Tempest Magicule Engine (+15%
    Essence, +5% offline efficiency, +5% duplicate power).
- Requirement type `tech`. Ability source `tech`. The realm checklist now also requires ≥1 technology project per realm.

## Ranga's Pups, Return by Death Loops, offline calibration (v1.27.0, save v25)
- **Offline calibration** (fixes the known gap): while you farm a zone live (not raids/dungeons/Tower/tournament/bosses),
  Great Sage compares real kills per second with the odds model every 90 s and keeps a per-zone ratio
  (`state.combat.calib["realm:zone"]`, EMA, clamped 0.3–3). Offline combat in that zone uses it — branches, synergies,
  auto-cast habits, Flattened, pups etc. now count. Shown in the away summary and in Settings.
- **Ranga's Pups** (`data/pups.js`, `scripts/pups.js`, Tempest tab; needs Ranga named). Breed Ranga or a pup with another
  pup: Essence + Wolf Fangs (×1.35 per litter), 30 min real time (offline too), 1–3 pups. Each parent trait passes on 60%;
  15% mutation (Alpha and Star Wolf only by mutation); max 3 traits. Traits: Swift, Sharp Fang, Thick Fur, Shadow Step,
  Keen Nose, Lucky Paw, Black Howl, Storm Blood (lightning bite), Alpha (stronger bite), Star Wolf (rare). Kennel 8, pack 2
  (3 with Council Hall 5). Pack pups add their traits (+6%/level, max 20) and bite every 6 s in every fight (in the odds
  model). Only pack pups gain XP (slot rule). Pups are kept through reincarnation. `state.pups`.
- **Return by Death Loops** (`data/loops.js`, `scripts/loops.js`, Raids & Quests; Re:Zero). Four scenarios (The Loot House,
  Roswaal Mansion, The Whale and the Cult, The Sanctuary; 3–6 choices). A wrong choice kills you, returns you to the start and
  shows/marks how you died. ★★★ ≤ 1 death, ★★ ≤ choices. Raphael+ marks one deadly choice per step. First solve: EP,
  Essence (minutes of income), Re:Zero materials; ★★★ doubles the items once. All ★★★: **Witch's Scent** (passive: +2 Insight
  cap, analysis, defeat analysis, +5% vs analysed). Stars and the passive are kept through reincarnation. `state.loops`.
- Achievements: Pack Leader, All Grown Up, Ranga's Heir (secret, title), Return by Death, From Zero (title).
- Generic live countdowns: any `[data-until]` in a panel counts down and refreshes the panel at zero.

## Floor-100 secrets and X's Flattened (v1.26.0, save v24)
- Every dungeon has a second secret, `deep: { floor: 100, ability | equip | evolve, hint }` (claimed once, key
  `<dungeon>:deep`; `DG.claimSecret` handles both, `DG.secretName`). Shown as ✧ F100: ??? with a hint until claimed.
  | Dungeon | F100 secret |
  |---|---|
  | Ramiris' Labyrinth | **Resurrection Bracelet** (God accessory: revive at 50% HP once every 3 min of play, `revive` stat) |
  | Keele's Dungeon | **Keele's Phylactery** (God artifact: mana, ability damage, tiered magic, cooldowns) |
  | Katze Catacombs | **Fallen Down** (super-tier magic, tier 11: 16× ATK holy, ignores armour and every magic immunity, 90 s cooldown) |
  | Pleiades Watchtower | **Divine Dragon's Breath** (Volcanica: 2 × 5× fire, interrupts, erases buffs/enrage/regen) |
  | Cairo Underground | **Star Platinum: The World** (evolves Star Platinum: 7 hits + 2.5 s time stop; `skillEvolutions.starPlatinum.secretOnly`) |
  | Ryuudou Great Cavern | **Merlin** (secret Caster Servant, NP Garden of Avalon: heal 35%, evade, empowered next strike) |
  | The Hero Tower | **Number One's Wristband** (God accessory: Trust counts as at least 600 for the Hero slot and realm bonus) |
- Dungeon threat grows **half as fast past floor 50** (`dungeonRules.DEEP_FROM`), so F100 ≈ 5–6× F50 instead of ~20×.
- **X's Flattened** (`MD.data.flattenConfig`, `MD.combat.flatten`): Fingertip Dimension (tag `flatten`) adds stacks =
  1 + 1 per 250 Trust (the number one hero's power is the public's belief). Per stack: −5% armour, −3% damage dealt,
  +3% damage taken; lasts 15 s. At 10 stacks the target becomes two-dimensional: wind-up cancelled, stunned 2 s, a non-boss
  below 30% HP is erased, a boss takes 6% of its max HP; stacks fall back to 5.
- Achievements: The Hundredth Floor, Abyss Walker (title), Flatland (secret).

## QoL batch: realm checklist, Grail automation, layouts (v1.25.0, save v24)
- **Raids travel for you:** entering a raid in another realm travels there first (like dungeons); no manual realm switch.
- **"What am I missing?"** Every disabled buy/enter button (`data-can`) explains itself in its tooltip: `LACK` map in
  ui.js next to `CAN` (missing Essence/Research/Fragments/materials/EP/Souls, requirements, busy states, slot limits).
- **Upgrades** split into subtabs *◆ Essence Upgrades* / *◈ Material Upgrades*; three-column grid; material upgrades in one
  grid with realm filter chips (realm name on each card, hidden ones as a dashed placeholder).
- **Gear & Crafting › Materials:** compact tiles grouped by home realm (`PANELS.inventory.itemHome()`), raid keys apart; the
  tooltip lists what a material is used for (upgrades, known recipes, buildings).
- **Duplicates:** zone cards in a responsive grid, one foldable group per realm (remembered), risk as a chip with details.
- **Overview** reorganised in three columns: you (stats, slots, unique skills) · Objectives + *Running & timers* (research,
  duplicates, Cabbage Season, Walpurgis, Grail War rotation/prize, Command Seals, meal, caravans, Den, Arrow, Trust; live
  countdowns via `data-until`) · Progress (realms, raids, dungeons, Tower, collection, achievements, reincarnation, Grail
  War) + Recent Events. Objectives also know Walpurgis, a new Grail prize, ascension, Cabbage Season, caravans, kitchen,
  guild bounties and tarot.
- **Holy Grail War automation** (research, Fate, toggles on the tournament card; live play only; kept by Akashic Records I):
  *Grail War Protocol* (enter once per rotation when idle and every match on the path meets the risk margin of Ciel's risk
  setting), *Command Seal Tactics* (spend a seal when any boss fight starts if the gauge is not full), *Grail Shard Ledger*
  (restock Command Seals and buy Grail Blessing levels above a shard reserve). `state.grailWar.auto = { enter, seals,
  ledger, reserve, period, warned }`.
- **Divine Protection of the Sword Saint buffed** (owner picked options 1, 2, 5): ATK +10% → +20%, crit damage +0.4 → +0.6,
  scaling 8% → 10% per level; new **Reid is drawn**: +35% damage against bosses (zone/raid bosses, dungeon guardians,
  tournament aces; flat, `def.reid` → stat `bossDmgPct`, also in the odds model). **Global:** crit chance over the 75% cap
  becomes crit damage (+0.02 per 1%, `critOverflow`; shown with * in the Overview).
- **Realm repeatables** (`modsPer`, applied generically in stats.js): Forest Ecology (Jura, +5% materials), Fortune Calculus
  (KonoSuba, +1 luck), Tier Compendium (Overlord, +4% tiered magic), Loop Archive (Re:Zero, +3% vs analysed), Stand
  Resonance (JoJo, existing), Throne of Heroes Records (Fate, +4% NP gain), Trust Network (To Be Hero X, +3% Hero slot power;
  new stat `heroPowerPct`). One-time: **Trust Dynamics** (To Be Hero X: +25% Trust gained, defeats cost half).

## Masterwork Servants (save v24, v1.24.0)
- Servants ascend through four stages (`MD.data.ascensionConfig` in data/fate.js, logic in scripts/fate.js `ascend*`).
  Each stage costs Grail Shards, Essence and Fate materials and needs Servant mastery 4/6/8/10.
- Per stage: +12% ability power (`MD.fate.powerMult`, applied in stats.abilityPower), class skill ×1.25, +5% NP gain.
  Stage 4 is a *Masterwork Servant*. Stars and an Ascend button sit in each Servant card's footer.
- `state.ascension = { servantId: stage }`; sanitize keeps only owned Servants and clamps to 0..4. Reincarnation keeps it
  (Servants are abilities, which persist).
- Achievements: Ascension, Masterwork, secret "The Grail's Finest" (a tournament-only Servant at Masterwork).
- **Fix: hero powers' mastery was shared.** Every owned hero power's passive applies (by design), so every kill trained all of
  them. Now only the hero power in the Hero slot trains from kills (`MD.abilities.passiveTrains(id)` in combat.js);
  unslotted hero passives still apply. Stands and Servants were already fixed (only in their slot).
- To Be Hero X: "Searchlight" renamed to lore-accurate **Spotlight** (display text only; ids `searchlightAgent` /
  `searchlightVisor` kept for save compatibility).

## The Walpurgis Banquet (save v23, v1.23.0)
- Code: `data/walpurgis.js`, `scripts/walpurgis.js` (`MD.walpurgis`); UI: Raids & Quests, above the tournament.
- Needs a **True Demon Lord**. The council convenes every 8 hours (real time); attend once per period: three debates
  (the very first banquet always opens with **Clayman's Accusation**; later ones are drawn per period). Each stance has tags
  (might, order, mercy, chaos, cunning, friendship, rest); every Demon Lord values them differently and gains or loses
  favour (6 × weight per tag, −100…100). With Raphael or Ciel the stance buttons preview each lord's reaction.
  A banquet pays 20 minutes of passive Essence income (≥ 1M) and a **Walpurgis Summons** (raid key).
- Lords and patronage at favour 25 / 50 / 75 (permanent, kept through reincarnation): Guy Crimson (crit, crit damage,
  damage), Milim Nava (ATK, ATK, damage), Ramiris (materials, XP, Essence), Dagruel (HP, DEF, HP), Luminous Valentine
  (regeneration, holy/arcane resistance, lifesteal), Leon Cromwell (ability damage, cooldowns, ability damage), Deeno
  (offline efficiency, offline cap, offline efficiency). Favour is stored +100 (saves keep numbers ≥ 0).
- Raid **Walpurgis: The Trial** (Jura, ×140, opens after the first banquet): Cursed Puppets ×4 → **Clayman** (Puppet
  Strings, fear aura, enrage). Exclusive: **Demon Lord's Haki** (unique passive: −10% enemy damage, +10% ATK, mind
  protection). Tuned ≈1.8× the Battle of Falmuth (between Falmuth and the Great Tomb).
- Reincarnation abandons a banquet in progress; favour stays; invitations resume at the next True Demon Lord.
- Requirement type `walpurgis`. Achievements: Walpurgis Night, Octagram (title), Best Friends Forever (secret), Friends in Dark Places.

## Cabbage Season and Trade Caravans (save v22, v1.22.0)
- Code: `data/trade.js`, `scripts/trade.js` (`MD.cabbage`, `MD.caravans`).
- **Cabbage Season** (needs KonoSuba): 30 minutes every 4 hours of real time (same for everyone). 40% of KonoSuba zone
  encounters become a **Season's Cabbage** (evasion 40%, flees after 7 s, ×5 rewards, always drops a **Cabbage Heart**).
  Combat shows an event strip with the time left (and "Go to KonoSuba"); a toast when a season starts. Seasons that end
  without a single catch leave 2 hearts each in cold storage (max 6 seasons at once, offline too). Hearts: upgrade
  **Cabbage Diet** (+4% XP per level, max 20), crafted artifact **Golden Cabbage**, a Hearty kitchen ingredient, trade good.
- **Trade Caravans** (Tempest tab, needs the Market District): send a material to a realm you have reached; it sells at
  that market's price **when it arrives** and returns Essence, or that realm's goods (the change as Essence). Prices
  (`MD.caravans.price`): goods' home market ×0.7, dearer the further they travel (+12% per realm step, max ×1.7), an
  hourly wave ±25% and noise ±10% — deterministic, same for everyone; the board shows ▲▼ for the next hour. Routes: 15
  (Jura) … 90 min (To Be Hero X), ambush risk 4–18% (an ambush loses 40%). Market District: 1 caravan, +1 at levels 5 and
  10; capacity 50 + 25 per level; +3% sale per level. Escorts (named allies, one caravan each): Ranga, Souei, Benimaru,
  Shion (may haggle +25%), Hakurou, Geld (+50% capacity), Gabiru (fast and charming, a bit reckless), Diablo (never ambushed).
  Real time: caravans arrive offline too and survive reincarnation.
- Achievements: Cabbage Season!, Cabbage Connoisseur (title), First Caravan, Trade Federation (title), Should Have Hired Benimaru (secret).

## Google Drive cloud save (v1.21.1)
- **Experimental since v1.21.2:** the owner's first sign-in attempts failed, so the card and `MD.cloud.available()` need
  `MD.admin.labOn()` (Settings → Code `GREAT-SAGE-LAB` → Experimental features). To debug: check the exact Google error
  (origin `https://fusrodovah.github.io`, test users, Drive API enabled, consent screen).
- `scripts/cloud.js` (`MD.cloud`), Settings → ☁ Google Drive. Browser-only: Google Identity Services token client
  (`https://accounts.google.com/gsi/client`, loaded on demand) with scope **drive.appdata** (only files this game
  created, in Drive's hidden app-data folder) + Drive REST (`files.list` in `appDataFolder`, multipart create/update,
  `alt=media` download, `about` for the account name). One file: `multiverse-devourer-save.json` (same envelope as
  saves). Load compares levels/dates and replaces the game through `importString` (no offline time). Optional upload
  every 10 minutes while connected. The token lives in memory (≈1 hour, connect again after); `settings.cloud =
  { auto, last, email }` is saved. Works only on the hosted site; file:// and a missing client ID show a clear message.
- **Setup (owner):** Google Cloud Console → new project → enable *Google Drive API* → OAuth consent screen (External;
  add yourself as a test user, or publish) → Credentials → *OAuth client ID* → Web application → Authorized JavaScript
  origin `https://fusrodovah.github.io` → copy the client ID into `CLIENT_ID` in scripts/cloud.js.
- Import dialog can load a save file from disk. Test: `node tests/cloud.js` (game served at its Pages address, Google
  and Drive mocked in memory).

## Secret realm: To Be Hero X (save v21, v1.21.0)
- Lore researched (Dec 2026): heroes draw power from public **Trust** (wristband Trust Value, ranked; biennial Hero Ranking
  Tournament; number one = "X"); **Fear Particles** corrode people; agencies (Mighty Glory, DOS, TREEMAN, FOMO); Spotlight,
  the Men in Black, the Ruins Incident at an alien wreck, Glimmer Lab, the Hero Tower (higher rank = higher floor).
  Season-one ranks: X, Queen, Dragon Boy, Ghostblade, Little Johnny, Loli, Lucky Cyan, Ahu, E-Soul, Nice. The ending of X's
  story is kept vague on purpose (sources stopped at the finale).
- Code: `data/herox.js`, `scripts/herox.js` (`MD.heroX`). First **secret realm**: `realm.secret` + `secretHint` → shown as
  ✧ ??? in Realms until unlocked; its upgrades, enemies and raid rewards stay hidden in source hints; kept out of the
  Infinite Tower (pool and guardians) so floors stay stable. Unlock: own **Atum** (beat Terence) + clear the Corrupted Grail.
- **Trust** (`state.trust = { value, best, gained }`, 0–1000): +1 per win in the realm, +2 against Fear enemies, +30 per boss,
  +60 per raid; −40 per defeat (not in the Tower / tournament, never offline). In the realm: −30% → +50% damage and
  −15% → +25% HP. **Reincarnation resets Trust to 0** (best kept).
- **Fear Erosion** (enemy trait `fear: { chance }`): stacking player status, −5% damage dealt per stack (max 8), refreshed
  20 s; new stat `fearResist` lowers the chance (Fear Eater passive from absorbing Fear Splits, Spotlight Visor, Alien
  Hull, Fear Inoculation upgrade, Ahu's Life Lick).
- **Hero slot** (`state.hero`, key **H**, Abilities › ⭐ Heroes subtab with the Trust wristband): one hero power's active,
  ×0.6 → ×1.5 with Trust anywhere; **every owned hero power's passive always applies**. Powers: Life Lick (Ahu), Lightning
  Punch (E-Soul), Home Run (Loli), Big Johnny (Little Johnny), Commoner's Flail (Lin Ling) — copied by sparring in the
  **Hero Tower** dungeon (own resident pool, `dungeon.pool`); Shadowless Blade (Ghostblade), Unload (Dragon Boy), Law of All
  Things (Queen) — copied in the Tournament raid; Perfect Flight (Nice, Ruins raid exclusive), Fingertip Dimension (X,
  Tournament exclusive), Absolute Luck (Lucky Cyan, Hero Tower F40 secret).
- Zones: District 6 (460), Port Area (500), Industrial Ghost Town (540), The Alien Ruins (590, boss DJ Shindig/Carnival,
  16 EP); secret **Glimmer Lab** (560, fully analyse a Fear Split). Raids: **The Ruins Incident** (620: Men in Black ×4 →
  Nice, Fear-fuelled → Fear Colossus, 110 s; Perfect Flight + Alien Hull Plate) and **The Hero Ranking Tournament** (700:
  Ghostblade → Dragon Boy → Queen → X, 120 s; Fingertip Dimension + Seat of X). Dungeon relic: Hero Tower Pass.
- Materials Fear Particle, Trust Token, Alien Alloy; keys Ruins Coordinates, Tournament Pass; crafted Hero Wristband,
  Spotlight Visor; upgrades Public Image, Fear Inoculation. Balance: odds model vs end of Fate (zones 1.0 → 1.45×
  Einzbern Forest at the Trust you would have; raids ≈1.2–1.6× the Corrupted Grail).
- Achievements: To Be Hero X (secret), If They Believe, You Can Fly (title), The Ruins Incident, Seat of X (title), Hero Collector.

## The Gamblers' Den (save v20, v1.20.0)
- New tab **🎲 Gamblers' Den** (locked with a hint until Daniel J. D'Arby is defeated in Cairo). Code: `data/den.js`,
  `scripts/den.js` (`MD.den`). Live play only.
- **Poker with Daniel J. D'Arby:** ante ◆ 10M / 100M / 1B, one card each (A–K). Great Sage reads his tell (50% + up to
  35% from analysing D'Arby) and may notice a cheat (15% + up to 35%; **Star Platinum summoned: always**; 5% false alarm
  otherwise). D'Arby cheats 20% of hands (Osiris: his card +3). Fold (lose ante) · Call (showdown, pot ×2) · Raise (double
  stakes; he folds a weak hand 60% unless he cheated) · Accuse (he cheated: three stakes back + Soul Chip; he did not:
  pay a stake). Patience: 20 hands an hour (one back every 3 min). Every 3 wins in a row: a Soul Chip.
- **Terence T. D'Arby's game room:** soul dolls in order — Midler, Nena, Devo, false Captain Tennille, Cameo, Oingo, Boingo,
  then Terence. Entry ◆ 50M; first to 3 rounds of Strike › Feint › Guard › Strike. Great Sage hints Terence's planned move
  (40% + 12% per wisdom tier + luck, max 85%); Atum reads your choice (50% + 3% per doll − 15% with mind protection − 8%
  per wisdom tier) and counters it. "Let your Stand play" (needs a Stand summoned): a random move Atum cannot read.
  Nine rounds without a winner: the house wins. First win per doll frees it (+5 Soul Chips) and copies its Stand;
  replays +3 chips. Stands: High Priestess, Empress, Ebony Devil, Dark Blue Moon, Judgement, Khnum, Thoth, **Atum**.
- **Soul Chip counter:** 3 Tarot Cards (2), 2 Arrow Fragments (3), **Loaded Dice** (accessory, 12), **Empty Soul Doll**
  (artifact, 20). Tarot: High Priestess, Empress, Devil, Moon and Judgement cards train those Stands once owned (omens before).
- Reincarnation: an unfinished hand is folded and a match forfeited; freed souls and the poker record stay; Soul Chips are
  materials (the confirm dialog warns). 5 achievements (Call!, Good Grief, On a Roll, Every Soul Returned, Game Over, Terence).

## Stand batch: the Stand Arrow and Avdol's tarot readings (save v19, v1.19.0)
- Code: `data/stands.js` (14 Stands, 8 fated Stand users, two Stand evolutions, arrow/tarot config, Major Arcana),
  `scripts/stands.js` (`MD.arrow`, `MD.tarot`). UI: Abilities › Stands, two cards above the Stand list.
- **Stand Arrow — Awakening Trials** (JoJo realm): pierce yourself at Calm (3 Arrow Fragments, 70%), Determined (5, 55%)
  or Golden Spirit (8, 40%) resolve; more resolve = rarer Stands, longer rejection (10/20/30 min of −20% damage, no retry).
  +10% with the Stand Arrow equipped; after 3 rejections in a row the next piercing always works. Owned Stands come up
  less (×0.25) and give +150 mastery instead. Arrow-only Stands: Echoes ACT1 (evolves into **ACT3** at mastery 10, 3 EP),
  Sticky Fingers, Heaven's Door, Crazy Diamond, Killer Queen, Gold Experience. **Gold Experience Requiem**: Golden Spirit
  while Gold Experience is summoned at mastery 10 (`skillEvolutions.goldExperience.arrowOnly`, no EP route).
- **Avdol's Tarot Readings**: 2 Tarot Cards + 10M Essence draw past / present / future (future counts double) from the 22
  Major Arcana. A foretold Stand's card drawn to 3 points seals a **fated encounter**: that user appears at the next JoJo
  zone encounter (`MD.tarot.encounter()` in `combat.spawn`) and then 30% of the time until Great Sage copies the Stand.
  Foretold: Magician's Red (Avdol's test), Hierophant Green (Kakyoin, flesh bud), Silver Chariot (Polnareff, flesh bud),
  Justice (Enya), Lovers (Steely Dan), Sun (Arabia Fats), Wheel of Fortune (ZZ), Strength (Forever). Cards of owned Stands
  give +60 mastery; omens: The Fool (2 cards back), High Priestess / Hermit (Research), Empress (Essence), Moon (Arrow
  Fragment), Judgement (extra card), Devil (nothing… this time).
- `whereFrom` knows `source.via: 'tarot'` and `source.type: 'arrow'`. Achievements: Pierced by the Arrow, This Is…
  Requiem (secret, title), Destiny's Spread (title), Stand Encyclopedia (20 Stands).
- Version label moved to the bottom-right corner (owner); toasts sit slightly higher to clear it.

## Minigames batch 1: Kaijin's Forge, Shion's Kitchen, Grail Shard shop (save v18)
- Code: `data/minigames.js` (configs, tastes, ingredients, shop), `scripts/minigames.js` (`MD.forge`, `MD.kitchen`, `MD.grailShop`).
- **Kaijin's Forge:** crafting or reforging gear opens a timing dialog — a marker sweeps the bar, three strikes. Perfect
  +0.03 / good +0.01 / miss −0.01 quality (added to the normal roll); three perfect strikes lift the cap 1.25 → 1.30.
  Higher grades sweep faster; the sweet spot widens with the Forge building (smithy) level, Kaijin named, Kaijin posted at
  the Forge. Closing the dialog cancels (nothing spent); "Quick craft" skips it; Settings → "Forge gear by hand" turns it
  off. Keys/items are never forged. `MD.equipment.craft(id, forge)` / `reforge(id, forge)` / `rollQuality(src, forge)`.
- **Shion's Kitchen** (Tempest tab, needs Shion named): pick 3 ingredients (3 units each) from ~35 cookable materials.
  Tastes: Hearty (HP), Spicy (ATK), Crunchy (DEF), Arcane (ability dmg), Zesty (speed), Lucky (luck), Savory (Essence),
  Cursed (×1.5 power, +15% disaster). Three of the same taste ×1.5. Meal lasts 20 min (real time). Disaster chance 50%,
  −0.8% per meal cooked (min 12%), −15% with Shuna named; a disaster is a 5-min debuff — with Gluttony it is devoured
  for half the power instead. After 40 meals Shion awakens **Chef**: no more disasters, meals ×1.25. New requirement type `ally`.
- **Grail Shard shop** (tournament card): Command Seal (3), Re-draw the Bracket once per rotation (5, `grailWar.reroll`),
  Throne Records +120 mastery to the contracted Servant (4), Grail Blessing +2% ATK/HP per level, max 10, 10 + 5/level
  (`grailWar.blessing`, kept through reincarnation), Shatter a Shard → 6 Realm Fragments (1).
- Achievements: Shion Made This, It Moved (secret), Unique Skill: Chef (title), Kaijin Approves, Blessed by the Grail.

## Polish pass
- Audit script (every tab and subtab, fresh game and everything unlocked, desktop 1440): no NaN/undefined text, no
  clipped buttons, no console errors; soak at ×10 through farming, Ciel delves, Ciel raid farming, the tournament, the
  Tower and offline time: no errors, full rebuilds 10–20 ms with everything unlocked.
- **Where does a skill come from?** `PANELS.abilities.whereFrom(id)`: Fusions list every missing ingredient with its source
  (e.g. Feral Instinct — absorb Wolgarm, Re:Zero; Storm Saturation — Storm-Touched Slime, hidden Storm Cavern in Jura) and
  a tooltip on each chip; locked ability, Stand and Servant cards use it too. Unmet enemies show only zone + realm, hidden
  zones stay hidden.
- **Locked tabs** (Duplicates, Dungeons, Tempest, Tower, Reincarnation) are dimmed with 🔒 and a tooltip saying how to open them.
- Stands / Servants subtabs appear once JoJo / Fate is reached (or one is owned).
- Reforge button wraps instead of overflowing the gear card; ×10/×100 only shown when that many levels remain; archetype
  attunement shows "85 ✓" instead of "85 / 4"; tournament rotation timer ticks live; Fate realm text mentions Ruler;
  Overview income label clarified; admin "finish research" no longer throws.

## Fix: unsummoned Stands/Servants gained mastery; hover flicker
- **Mastery leak:** every kill gave +1 mastery to *every owned passive*, including Stands and Servants sitting outside their
  slot. Now only passives that actually apply train (`MD.abilities.passiveActive(id)`, also used by stats.js). Audit of other
  "for every owned ability" loops: Great Sage's advice suggested equipping Stands/Servants/merged skills for weaknesses and
  interrupts — fixed; ally kills (party only), duplicates and research were already scoped correctly.
- **Flicker:** a panel refresh (e.g. after every material drop) replaced its whole markup, so the hovered button was a new
  element: hover style restarted and its tooltip vanished (very visible on Reforge). Panels and live `setHTML` updates now patch
  the existing DOM in place (`morph` in ui.js); unchanged nodes keep their identity, hover, tooltip and animations. Form
  controls are still replaced; cached render values (`_h`, `_w`, …) are dropped on patched elements.

## Dungeon secrets + Ryuudou Great Cavern (Fate dungeon)
- **Ryuudou Great Cavern** (Fate, after Heracles; threat ×300, +5.5%/floor; relic **Lesser Grail Vessel**: +30% NP gain,
  +20% Essence, +10% HP).
- Every dungeon has a **deep-floor secret** (`dungeon.secret = { floor, ability|equip, hint }`), claimed once
  (`milestones[id + ':secret']`), shown as "✧ F40: ???" with a hint until claimed, then a reveal dialog:
  | Dungeon | Floor | Secret |
  |---|---|---|
  | Ramiris' Labyrinth | 40 | **Spatial Motion** (Extra: 5 s dodge + 2.5× ambush, +8% speed) |
  | Keele's Dungeon | 40 | **Aqua's Hagoromo** (Legend armour: HP, regen, shorter statuses, curse time, water/holy resist) |
  | Katze Catacombs | 40 | **Reality Slash** (tier-10 magic, 7× ATK, ignores all armour) |
  | Pleiades Watchtower | 40 | **Divine Protection of the Sword Saint** (crit, crit damage, accuracy, ATK) |
  | Cairo Underground | 50 | **Star Platinum** (secret Stand: 7 hits that interrupt) |
  | Ryuudou Great Cavern | 50 | **Astolfo** (secret Rider Servant, NP Trap of Argalia: 3 hits that interrupt; +15 luck) |
  A test enforces that they have no other source. Achievements: Bottom of Every Labyrinth (title), Hippogriff Racing.
- Deep floors are endgame: F40/F50 threat ≈ 560–4,100 (reincarnation, Tower and dungeon research help).
- Tests: mechanics 403 · browser 114 · sim 31.

## Fix: saves made in a secret zone were treated as damaged (+ damaged-save tools)
- **Bug:** `sanitize` checked whether the saved zone was an open secret zone with `MD.evolution.checkAll`, which reads
  `MD.state` — undefined at startup. Saving inside any secret zone (Storm Cavern, Crimson Demon Village, E-Rantel Cemetery,
  Sanctuary, Death 13's Dream, Unlimited Blade Works) made the next load throw "Cannot read properties of undefined (reading
  'sage')"; the backup failed the same way and a new game started. Fixed by checking against the save being loaded.
  A load sweep (every zone of every realm, secret open/closed, mid-dungeon/raid/Tower, v14 shape) loads cleanly.
- **Settings → Damaged save stored** (only shown when one exists): **Restore it** (loads the kept save; replaces the current
  game; explains if it still fails), **Show export code** (same format as Export, to share for diagnosis), **Download**
  (raw .json), **Delete**. The time it was found is stored as `md_save_corrupt_at`. Import now also accepts a raw save file.
- Tests: mechanics 384 · browser 113 · sim 31.

## Holy Grail War Tournament, Ruler class, Stands & Servants subtabs (save v17)
- `scripts/grailwar.js`, data in `data/fate.js` (`grailWarConfig`, `grailMasters`). `state.grailWar = { run, titles, matches, best }`.
- Unlocks after defeating **Heracles** (Fate). Bracket of 8 (you + 7 of 10 Masters), deterministic per 8-hour period
  (mulberry32 seeded by the period, so reloads cannot reroll). The **headliner** prefers a Master whose ace you do not own.
  You meet seed A (quarterfinal), B or C (semifinal) and the headliner (final). Each match = two supporting Servants
  (existing Fate enemies) then the ace (×1.1). Threat ×420 / ×460 / ×500. HP carries within a match; full heal between.
- Rewards: 1 / 2 / 4 Grail Shards per match + Essence; winning the final gives the headliner's ace (tournament-exclusive,
  no other source) or +5 Grail Shards if owned; the **first title** also gives **Jeanne d'Arc** (Ruler) and 5 EP.
  Command Seals are restored on a title. Defeat or forfeit ends the run. Live play only: offline pauses the current fight.
- Exclusive with raids, dungeons, the Tower, travel, reincarnation and Ciel's operations (all `canX` checks).
- 10 new Servants: Artoria, Mordred (Saber) · Atalanta (Archer) · Scáthach, Karna (Lancer) · Iskandar (Rider) ·
  Gilles de Rais (Caster) · Semiramis (Assassin) · Lancelot, Lü Bu (Berserker); plus **Jeanne d'Arc** (Ruler, defend + heal).
- **Ruler** class: outside the triangle — normal damage dealt, ×0.8 damage taken from every class; Revelation (statuses
  20% shorter, +10% DEF). The "Seven Classes" achievement ignores Ruler.
- Ace HP tuned with the odds model: neutral-class final ≈ 1.5× Heracles; quarterfinal ≈ Heracles. Bring the right class.
- UI: Raids & Quests tab → tournament card (bracket, grand prize, your path with Great Sage's per-match odds, enter /
  forfeit); combat banner with round, Master, Servant 1–3 and Forfeit; victory modal.
- Abilities tab subtabs are now **Abilities · Stands · Servants · Synergies · Fusions**. Stands and Servants are no longer in
  the Abilities list; the Servants tab is grouped by class with the affinity rules, locked entries show their source.
- Achievements: The Grail Answers (first title), Throne of Heroes (all 10 aces), Revelation (a Ruler).

## Raphael's guidance and Ciel's operations (save v16)
- `scripts/ciel.js`, `state.ciel = { rooms, risk, dungeon:{ on, id, target }, raid:{ on, id }, log, stats }`. Live play only
  (called from the game loop; offline never runs it). One automatic activity at a time.
- **Raphael** (Great Sage tier ≥ 1, toggle "picks dungeon rooms, boons and events", on by default): picks the best room
  by the odds model from current HP (needs odds ≥ the risk margin; elites ×1.3), rests when low, takes treasure, picks
  boons by a priority with diminishing returns, answers events (shrine above 60% HP, coin toss only on Bold, spring:
  sip below 80% HP). When no room is safe enough he waits and advises leaving — you still enter and leave yourself.
- **Ciel** (tier 2) adds operations, configured in a card on the Dungeons and Raids tabs:
  - **Dungeon delves:** enters the chosen dungeon, delves to the target floor (never deeper than your best; 0 = best),
    leaves with the satchel at the limit or when no room is safe, restarts after a short pause. Two defeats in a row stop it.
  - **Raid farming:** only raids you have cleared (and that are open in this life); crafts a key when out of keys;
    checks every phase against the risk margin first; a failed raid stops it.
  - Risk: Cautious (odds ≥ 3×), Balanced (1.8×), Bold (1.2×). A log of the last actions.
- New events: `dungeon:left`, `dungeon:failed`, `raid:failed`.
- **"While you were away" fix:** a background tab wakes up about once a minute and each wake-up counted as an absence,
  queueing several dialogs. Absences now merge into the dialog that is open or waiting (`U.away`); modals accept
  `html` as a function and an `onClose` hook.

## Dungeon boons show their numbers; UI fixes
- The run summary lists boons stacked with their total (e.g. "Might ×2 · +40% ATK"); boon choice cards show what the boon
  adds and, if you already have it, the total after taking it.
- Fixes: a panel refresh keeps keyboard focus on the same control; a tooltip whose element disappears (tab switch,
  refresh) is hidden instead of lingering; two timing-sensitive browser checks made robust.

## Research constellation (Path of Exile style) + 25 minor nodes
- **New default Research view "✦ Constellation"** (Network and List remain). A radial passive tree around Great Sage
  (the hub): ring = requirement depth, clusters by group around the circle, ordered so clusters that feed each other are
  neighbours (Core → Advanced → Realms → Dungeons/Raids/Infinite Tower; Core → Repeatable/Duplicate/Storm Dragon).
  Node kinds (`research.kind`): **minor** (small dot, stat bonus), **notable** (default), **keystone** (big, haloed:
  thought2, isolation2, seal3, parallelBodies2, spoilsOfWar, ruleAdaptation, labyrinthCartography, classAnalysis, autoBuy,
  standTheory). Allocated = gold path + cluster colour, available = breathing white, in progress = pulsing, locked = dark.
  Drag to pan, −/+ zoom, "Overview" fits the window; starts centred on the hub; scroll kept across rebuilds.
  Layout: `PANELS.sage.treeLayout()` (computed once).
- **25 minor research nodes** (cheap, quick; `mods` applied generically in stats.js): the single start **Cogitation I**
  (every path begins there), entry paths (Cogitation II/III, Neural Weave I/II, Mitosis Study, Storm Echo, Worldline
  Theory I–V gated by realms, Depth Sense, Battle Planning, Altitude Training, Recursion), in-cluster steps (Cell Memory,
  Seal Fissure) and **bridges** that need two clusters (Synaptic Bridge, Predator Logic, Hive Mind, Storm Logic,
  Gauntlet Theory, Summit Logic, Looped Archive). 85 projects, up to 9 steps deep.
- **Old saves:** sanitize grants the prerequisites of anything finished, running or queued (the tree stays connected).
  Reincarnation with Akashic Records I keeps automation research together with its path.
- The sealed Storm Dragon cluster shows ??? until its first seal can be studied (Storm Echo is the visible hint).

## Research network (metro map) + Abilities subtabs
- **Research → Network view** (default; "List" keeps the old filterable list). Each research group is a metro line
  (Core, Advanced, Duplicate, Storm Dragon, Realms, Dungeons, Raids, Infinite Tower, Repeatable), each project a
  station. Layout (`PANELS.sage.layout()`, computed once): stations sorted by requirement depth → Sage level → cost;
  a station's column is right of its line's previous station and of all its requirements. Cross-line requirements are
  **transfers** (dashed until done) and transfer stations are drawn as interchanges. Built part of a line is solid, the
  rest faded. States: complete (filled ✓), available (white, glowing), in progress/queued (pulsing), locked (dark).
  Click/Enter selects a station → details panel (requirements, "leads to", start/queue button). Line names stay pinned
  while scrolling sideways; scroll position survives panel rebuilds (`data-keep-scroll`). The sealed Storm Dragon line
  shows ??? until its first seal can be studied.
- **Abilities tab subtabs:** Abilities · Synergies (found/total) · Fusions (done/total, dot when one is ready).
  Synergies and Fusions use the two-column list.

## Background glow on notifications
- `MD.background.flash(kind)`: every toast briefly lights the background (radial glow from the notification corner + a
  brightness pulse of the canvas, ~1.1 s), tinted by kind (good green, warn amber, level gold, otherwise the Sage/Raphael/
  Ciel theme colour). Throttled to one per 450 ms. Off with Reduce motion, without the animated background, or via
  Settings → "Background lights up on notifications" (`settings.bgFlash`).

## Fate realm, Servant slot, realm upgrades, bulk buy (save v15)
- **Fate/stay night** (after D'Arby + DIO's Mansion): Fuyuki Night Streets (330) → Miyama Riverside (360) → Ryuudou Temple
  (390) → Einzbern Forest (430, boss **Berserker/Heracles**: God Hand revives him 3× unless fully analysed; 14 EP).
  Secret zone **Unlimited Blade Works** (410, fully analyse Caster). Realm rule **Holy Grail War**.
- **Servant slot** (`state.servant`, `MD.fate`, data in `data/fate.js`): a Servant is an ability with `servant: class`, copied
  by analysing a Servant enemy to 100%. While summoned: its class skill + its passive. Its active is the **Noble Phantasm**,
  released at 100% NP (no mana, no cooldown; key **N**, auto toggle). NP fills from basic hits (+5), casts (+8) and hits
  taken (+3). **Command Seals**: 3, fill the gauge at once, one returns every 20 min (offline too; 10 min with Mana Supply
  Theory). **Class affinity** vs enemies with `traits.servantClass`: Saber > Lancer > Archer > Saber, Rider > Caster >
  Assassin > Rider (×1.5 dealt / ×0.7 taken, reversed when outmatched; Class Analysis research → ×1.75 / ×1.3), Berserker
  ×1.5 dealt / ×1.4 taken both ways; no Servant → 50% damage to Servants. All of it is in the odds model.
  Servants: Hassan, Kojirō (Assassin), Cú Chulainn (Lancer), Medusa (Rider), Medea (Caster), Heracles (Berserker),
  EMIYA (Archer), raid-exclusive **Gilgamesh** (Archer) and **Artoria Alter** (Saber).
- **Raids:** The Fourth Holy Grail War (440: Ionioi Hetairoi ×5 → Lancelot → Gilgamesh; Gilgamesh + Key of the King's Law)
  and The Corrupted Grail (500: Shadow Servants ×3 → Saber Alter → Angra Mainyu, 100 s; Artoria Alter + Avalon).
- **Gear:** Kanshou & Bakuya, Rho Aias Shield, Tohsaka Pendant (crafted), Key of the King's Law, Avalon (God grade, raids).
  Materials: Dragon Tooth, Wire Feather, Charged Jewel, Projected Sword, Grail Shard, Black Mud; 2 raid keys.
- **Balance** (odds model, Lancer build, level 140, vs Cairo regulars = 1): zones 1.1 → 1.65, Heracles 4 (unanalysed),
  Gilgamesh ≈ 1.5× Kars with a Lancer (≈3× without), Saber Alter ≈ 2× Kars. Needs real-play feedback.
- **Cross-realm synergies (8)** with plain stat effects (`synergy.mods`, applied generically in stats.js): Crimson Thunder,
  Thief of Time, Sunlight and Prayer, Fog of Shadow, Venom and Death, Heart Collector, Projection, King's Treasury.
  **Fusions (5):** Adamantine Body, Beast King's Instinct, Lord of the Night, Fortune Eater, Magicule Reactor
  (+ new passive Magic Circuits from Dragon Tooth Warriors).
- **Realm material upgrades (10):** two per realm (KonoSuba → Fate), hidden until you first get the material
  (`upgradeVisible`, toast on reveal), each carrying a realm rule into every world (luck, curse time, tiered-magic damage,
  soul ward, analysed bonus, evasion, Stand power, Hamon regen, NP gain, ability damage). Upgrades of any stat key now
  apply generically.
- **Upgrades ×10 / ×100 / Max** (`buyUpgradeMany`, tooltips with the total cost and how many you can afford).
- **Dungeon events show their result** on the dungeon screen (`run.lastEvent`): coin toss win/loss with amounts, shrine,
  spring. Cleared when you pick the next room.
- **Luck Goddess' Panties** (God-grade accessory, +50 luck → ~100 upgraded, +10% steal): 0.3% per successful Steal on a
  Pickpocket Thief (luck raises it, capped at 1%). Generic enemy trait `stealRare`. Secret achievement + title.
- Fixes: passives with newer stat keys (e.g. Osiris's steal bonus) now apply; Raphael adds to the analysed bonus instead of
  overwriting it; barrier check in the odds model counts Stand and Noble Phantasm.
- Tests: mechanics 376 · browser 108 · sim 31, all passing.

## Content batch — secret zones, second raids, Research tab, 5 duplicates (save v14, no migration needed)
- **Header:** the equipped title now has its own line under the name (`.ttl-line`), so it never runs into the HP/Mana bars;
  a long name is cut with an ellipsis (full text on hover).
- **Combat buttons:** every slot is a `.slot-wrap` (button + control row). Buttons in a row share one height, the Auto/⇄ row
  is reserved for every slot once Auto-Cast exists, so toggles line up. Focus got a key badge (F). Ability card footers tidied.
- **Research tab** (was “Great Sage”, panel id still `sage`): Great Sage card and Current Research on top; Research Projects with
  filter chips (Available default / In progress / Locked / Completed / All, with counts) and collapsible groups
  (`<details data-dk>`; the panel rebuild now also remembers groups the player closed); Bestiary collapsed at the bottom.
- **Secret zones (one per realm besides Jura's Storm Cavern):**
  | Realm | Zone | Opens with | Enemies (copy / materials) |
  |---|---|---|---|
  | KonoSuba | Crimson Demon Village (58) | analyse Crimson Demon Archwizard 100% | Crimson Demon Villager (Light of Saber, Crimson Cloth), Mage-Killer (immune to all tiered magic, Anti-Magic Core) |
  | Overlord | E-Rantel Cemetery (115) | research Tiered Magic Theory | Zurrernorn Acolyte (Negative Burst, Orb Fragment), Bone Vulture (Bone Feather, Bone Dust) |
  | Re:Zero | The Sanctuary (185) | analyse Archbishop of Sloth 100% | Garfiel (Divine Protection of the Earth Spirit, Sanctuary Stone), Shade of the Trial (erase charge) |
  | JoJo | Death 13's Dream (290) | analyse N'Doul 100% | Mannish Boy (Stand Death 13, Dream Sand, Tarot Card), Nightmare Clown (fear aura) |
- **Second raids** (unlock after the realm's first raid; key recipe discovered then too):
  | Raid | Realm | Mult | Phases | Exclusive skill / gear |
  |---|---|---|---|---|
  | Hans, the Deadly Poison Slime | KonoSuba | 58 | sludge ×4 → Hans → true form (90 s deadline, poison aura) | Deadly Poison / Hans's Venom Core |
  | Jaldabaoth's Invasion | Overlord | 125 | fire insects ×5 → maids ×2 → Jaldabaoth (immune tier ≤4, fear, Hellfire) | Hellfire / Jaldabaoth's Mask |
  | The Great Rabbit | Re:Zero | 200 | swarm ×8 → tide → the original (90 s deadline) | Swarm Instinct / Great Rabbit's Foot |
  | Awakening of the Pillar Men | JoJo | 290 | Esidisi → Wamuu → Kars (all weak to holy) | Sunlight Yellow Overdrive / Satiporoja Scarf |
  Balance (odds model): second-raid bosses ≈1.4–1.8× the realm's first raid boss.
- **New skills (8):** Light of Saber (magic t6), Negative Burst (magic t5), Divine Protection of the Earth Spirit (protection,
  passive), Death 13 (Stand), Deadly Poison, Hellfire, Swarm Instinct (passive), Sunlight Yellow Overdrive (raid exclusives).
- **New gear (10):** crafted Crimson Demon Cloak, Anti-Magic Ward, Orb of Death (hidden: +1 magic tier), Bone Feather Cloak,
  Garfiel's Shield Gauntlets, Dream Hourglass; raid-exclusive Hans's Venom Core, Jaldabaoth's Mask, Great Rabbit's Foot,
  Satiporoja Scarf. 14 new items (6 materials, 4 raid keys, 4 raid materials).
- **Tempest:** Market District (+4% materials, +1 luck per level; Diablo), Expedition Office (+1% duplicate power per level,
  +1 duplicate slot at level 5; Souei), Colosseum (+3% raid damage, +1% damage per level; Shion). 10 buildings total.
- **5 duplicates:** `MD.expeditions.slotSources()` — Body Double, Parallel Bodies, Demon Slime species, **Parallel Bodies II**
  (new research), **Expedition Office level 5**. The Duplicates tab lists them with ✓/○.
- **Achievements:** +6 (four new raids, Off the Beaten Path — every secret zone, Jura Tempest Federation — every building Lv 5).
- Tests: mechanics 350 · browser 102 · sim 31, all passing.

# Early phases (oldest last)

## Phase 5 — polish, accessibility, review, achievements & titles (save v14)
- **Header income fixed:** the top bar showed only passive production. It now shows everything you earn per second —
  passive Essence/Research exactly, plus kills, Steal, duplicates and enemy analysis measured over the last minute (game
  time, so admin speed is fine) — with a breakdown on hover. One-off lumps (dungeon payouts, first clears, refunds, rewards,
  offline time) are excluded. Verified by a test against real earnings. **Bug fixed:** Research Data from analysing enemies
  ignored every Research Data bonus (Archive Expansion, Great Sage's Memory, Shuna); it now uses them.
- **🏆 Achievements** (54 in 11 groups, 4 secret): earned retroactively, kept through reincarnation ("every raid" counts
  earlier lives). Every 10 points: +1% Essence and +1% damage, permanently. 20 of them grant a **title**, chosen in the tab
  and shown next to your name. Several at once become one notification.
- **Accessibility:** secondary text raised to WCAG AA contrast (--dim #6c6990 → #8a87ad); visible keyboard focus on every
  control; arrow keys move between tabs (roving tabindex); dialogs trap Tab and return focus where you were; a "Skip to the
  game" link; Reduce motion defaults to the system setting for new games; at most 2 toasts at once on phones.
- **Review:** removed outdated "Phase 3/4" texts and the unused placeholder-panel code; every script passes `node --check`;
  every tab checked at phone width with everything unlocked (no horizontal overflow); a 2-minute ×10-speed soak test runs
  without errors and a full panel rebuild takes ~1 ms. Tests: 305 mechanics checks, 96 browser checks, 31 sim checks.

## Phase 4c — Tempest, named allies, animated Great Sage background (save v13)
- **🏘 Tempest** (opens as a Demon Slime): 7 buildings, level 10 each, Essence + Jura materials — Residential District
  (+5% Essence/lvl), Kaijin's Forge (gear upgrades −4%/lvl, crafted quality +0.005/lvl), Research Institute (+6% research
  speed/lvl), Training Grounds (+6% XP, +4% mastery speed/lvl), Hipokute Greenhouse (a Full Potion every 600/lvl s, +regen),
  Walls & Watchtowers (offline cap +0.5h, offline efficiency +2%/lvl), Council Hall (+2% ATK/HP/lvl, +1 party slot at lvl 5).
- **13 named allies** (Essence to name, unlocked by story moments): Ranga, Rigurd, Gobta, Kaijin, Benimaru, Shion, Shuna,
  Souei, Hakurou, Geld (needs Starved), Gabiru (Charybdis), Veldora (seal broken), Diablo (True Demon Lord). Each ally is
  either in the **party** (2 slots, 3 with Council Hall 5): an aura plus an assist skill on its own cooldown in every fight —
  raids, dungeons and the Tower included (damage, stuns that interrupt, heals, cleanse, a block) — or **posted** to a
  building (×1.5 for their specialty, ×1.2 elsewhere). Allies level from party kills (+6% power per level, cap 25).
  Great Sage's odds include party assists. Reincarnation rebuilds the town; named allies and their levels stay.
- **Animated background** in the style of the wisdom skill: Great Sage (cyan hex grid, drifting analysis glyphs, pulsing
  data network, scan line, HUD corners) → Raphael (golden rotating magic circles with runes, light rays, rising motes) →
  Ciel (violet/rose circles with flowing ribbons). ~30 fps, paused while hidden, still frame with Reduce motion, toggle in
  Settings. Panels are slightly translucent so it shows through.

## Phase 4b — Reincarnation, Ciel / Beelzebuth / Azathoth, boss EP (save v12)
- **☯ Reincarnation** (tab, needs True Demon Lord): Souls from this life — level/5, 2 per zone boss, 5 per raid, Essence
  earned this life (2 per order of magnitude above 1M), Tower record/5, dungeon depth sum/5; Beelzebuth +20%, Azathoth +50%.
  **Resets:** level, Essence, Research Data, upgrades, materials, realm/zone/raid progress, Predator and Sage levels,
  research, species and archetype nodes (EP refunded in full). **Keeps:** abilities (levels, mastery, evolutions), unique
  tiers, gear, analysis, Insight, dungeon/Tower records, guild rank, stats. Confirmation word REBORN.
- **Soul Tree:** Soul Resonance (+25% Essence/lvl), Magicule Density (+10% ATK/HP/lvl), Great Sage's Memory (+20% research
  speed and data/lvl), Predator's Hunger (+15% materials/lvl), Swift Ascent (start at level 6/11/…), Head Start (start
  Essence), Akashic Records (keep automation / all research), Realm Memory (keep realm unlocks), Expanded Soul (+1 ability slot).
- **Now reachable:** Spiritual Lifeform (1 reincarnation, level 60, 8,000 absorbs; +150% HP/ATK), **Ciel** (Manas:
  analysis ×3, research ×2, 3 research slots, fuses both evolved forms of every ability, +15% damage), **Beelzebuth**
  (Ultimate, after True Demon Lord: Devour at 20%/10%, absorptions count double, +100% materials), **Azathoth** (Ciel + 3
  reincarnations: devours anything below 25%/12% regardless of element/reform requirements, +25% damage).
- **Boss EP:** Headless Knight 6, Charybdis 6, Thanatos 8, Shogo 8, Archbishop 10, D'Arby 12 (retroactive, one time).
- **Tower abilities are borrowed:** abilities learned during a climb (absorbed, copied Stands, boss gifts) are marked
  temporary and removed when the climb ends; the analysis/decoding progress towards them rolls back, so they can still be
  earned for real in their realm. Saves mid-climb keep them until the climb ends.

## Phase 4a — Infinite Tower + research expansion (save v11)
- **♜ Infinite Tower** (opens after the Destroyer raid + reaching Overlord): one opponent per floor from every realm, every
  10th floor a guardian (zone and raid bosses). Threat ×40 at floor 1, +5% per floor. Floors are deterministic (seeded).
  **Floor rules** from floor 5 (2 from 25, 3 from 60): Iron Hide, Giant, Brutal, Swift, Regenerating, Time Limit (45 s),
  Magic Seal (−50% ability damage), Glass Cannon (+50% dealt and taken), Fog (hidden telegraphs).
  Between floors: +25% HP, +50% mana, no other healing. Defeat ends the climb; the record stays. Start from floor 1 or a
  checkpoint (every 10 floors). First clears: Essence ×3 and 1 Fragment; guardian floors 3 Fragments, a **Tower Seal**, 2 EP.
  Tower Seals craft **Climber's Band** (floor 20) and **Crown of the Summit** (God grade, floor 50). Never offline.
- **New research (15):**
  - Dungeons: Delver's Instinct (always 3 rooms), Spatial Satchel (keep 75% on death), Boon Attunement (4 boons),
    Labyrinth Cartography (−1% threat growth per floor).
  - Raids: Raid Logistics (keys −25% materials), Phase Recovery (40% heal between phases), Spoils of War (rewards ×1.5,
    repeat gear 75%).
  - Infinite Tower: Tower Cartography (see 5 floors ahead, checkpoints every 5), Ascent Momentum (50% heal between floors),
    Rule Adaptation (rules 30% weaker, Fog partial), Climbing Routine (auto-restart from the best checkpoint Great Sage
    expects to win; stops instead of dying in a loop).
  - General: Magisteel Refinement (gear level cap 15), Expedition Logistics (+25% duplicate materials),
    Stand Resonance (repeatable, +5% Stand power per level).
  New requirement types: towerFloor, dungeonFloor, raidsCleared.

## Phase 3e — Dungeons (roguelike delves) + duplicate estimate fix (save v10)
- **⛬ Dungeons tab**, one dungeon per realm: Ramiris' Labyrinth (Jura, after Ifrit), Keele's Dungeon (KonoSuba, after the
  Headless Knight), Katze Catacombs (Overlord, after Thanatos), Pleiades Watchtower (Re:Zero, after the Archbishop),
  Cairo Underground (JoJo, after D'Arby). Entering travels to the realm and starts at full HP.
- Each floor offers 2–3 rooms: **Fight**, **Elite** (×1.6 threat, ×2 loot, +1 Fragment, boon), **Treasure**, **Rest**
  (+40% HP, full mana), **Event** (Blood Shrine, Gambler, Healing Spring). Every 5th floor is a **guardian** (a realm boss,
  ×1.25 threat, ×3 loot, +3 Fragments, boon). Threat grows 6–8% per floor. Great Sage rates every fight room.
- **Boons** (10, stackable, run-only): Might, Vigor, Vampiric Edge, Focus, Precision, Renewal, Haste, Arcana, Ward, Greed.
- **Satchel:** dungeon loot (Essence, the enemies' materials, Fragments) gathers in a satchel — leave between rooms to keep
  it all, die or give up to keep half. Kills still give normal Essence/XP/analysis and can be absorbed. HP carries between
  rooms (no resting heal). No zone travel, zone switching or raids during a run.
- **Milestones** (first time per dungeon): F5 +2 EP, F10 the **dungeon relic**, F15 +3 EP, F20 +25 Fragments, F25 +5 EP,
  F30 +50 Fragments. Relics are dungeon-exclusive (Ramiris' Labyrinth Charm, Keele's Ring, Bone Dragon Talisman, Shaula's
  Stinger, Red Stone of Aja); guardian floors past 10 have a 35% chance to drop it again (better quality kept).
- Runs are saved; they never progress offline. A fight interrupted by closing the game or a long pause restarts on return.
- **Duplicate materials fixed:** live play rounded "half a kill" up to a whole absorption (live gave 2× the estimate,
  offline matched it), and risky zones showed an hourly rate a duplicate never survives to earn. Now absorption uses an
  exact fractional carry (share: every kill, the rate players had live), live = offline = Expected (verified by a test),
  and risky zones show "while it lasts (~1m 30s)".

## Phase 3d — JoJo, the Stand slot, DIO's Mansion (save v9)
- **JoJo's Bizarre Adventure** (unlocks after the Archbishop of Sloth): Singapore Harbour (×200) → Calcutta Streets (×230) →
  Egyptian Desert (×260) → Cairo (×300, boss **D'Arby**: 90-second soul bet). Realm rule **Stand Rules**: Stand users take
  50% damage and their attacks are invisible unless you have a Stand summoned.
- **Stand slot:** a separate slot (combat tab, key **S**), not an ability slot. A Stand's passive only applies while it is
  summoned; its ability is cast from the slot (auto-cast works). Great Sage copies a Stand when its user is fully analysed.
  Stands: Tower of Gray, Yellow Temperance, Emperor (3 bullets), Hanged Man, Geb, Bastet, Sethan, Osiris — and **The World**.
  Own skill class "Stand"; levels and mastery like abilities. Research **Stand Theory** (+20% Stand power), artifact
  **Stand Arrow** (+25%, hidden +10%).
- **Raid: DIO's Mansion** (×260, key Path to DIO's Mansion): Pet Shop → Vanilla Ice (Cream's Void erases) → **DIO**:
  ZA WARUDO freezes you for 2.5 s unless you interrupt it or have The World summoned. Raid-exclusive: **The World**
  (time stop: enemy frozen, +50% damage taken, interrupts charges) and **DIO's Knife Set** (+50% more vs time-stopped).
- Other gear: **Stone Mask** (vampire: +30% HP, regeneration, −40% holy resistance). Flesh-bud Zombies drop its shards.
- **Raid gear quality:** raid gear rolls 1.00–1.20 (luck up to 1.25) instead of a fixed 1.10; repeat clears have a 50%
  chance to give the exclusive gear again (new roll, better kept); raid gear can be **reforged** with that raid's materials
  + 10 Realm Fragments. Stolen gear also re-rolls instead of turning into fragments. Crafting/reforging shows a result
  dialog with "again".
- Fix: an enemy at 0 HP no longer regenerates before it dies.
- **Balance** (odds model vs the end of Re:Zero, level 100/130): with a Stand, Singapore ≈ Witch Cult Cave, each zone a
  step up, D'Arby ≈ Archbishop; DIO is the capstone (≈4× the White Whale). Without a Stand JoJo is ~2.5× harder.
  Needs real-play feedback.

## Tensura overhaul + quality-of-life (save v8)
- **Lore-accurate progression:** Ifrit (renamed from Flame Spirit) leaves Shizu's Unique Skill **Degenerate** when defeated.
  Gluttony needs **Starved** (Orc Disaster raid) and merges it. Demon Lord Seed needs the Orc Disaster. **True Demon Lord**
  needs the **Battle of Falmuth** raid (the Harvest Festival). **Raphael** needs True Demon Lord + Degenerate and merges it.
  Beelzebuth needs True Demon Lord (its powers arrive in Phase 4). Merged skills keep their effects.
- **New Jura zones after Ifrit:** Lizardman Marshlands (×48, opens after the Orc Disaster), Sea of Trees (×62, boss Charybdis),
  Falmuth Border (×80, boss Shogo Taguchi). **Raid: The Battle of Falmuth** (×86, key Declaration of War): Kyoya → Kirara →
  10 waves of soldiers → Folgen. Raid-exclusive: **Megiddo** (tier-9 holy magic). New gear: Charybdis Scale Armour, Crusader's Crest.
- **Skill classes from the novels:** Common / Intrinsic / Extra / Magic / Resistance / Unique / Divine Protection / Ultimate / Manas.
  Raphael and Beelzebuth are Ultimate, Gluttony stays Unique, Storm Dragon's Blessing is a Divine Protection, resistances
  say "Resistance". Gear uses item grades Low → Normal → Special → Rare → Unique → Legend → God.
- **Passive skill evolution:** a fully mastered passive evolves into one combined skill that replaces it (level and mastery
  reset, upgradeable again): Sense Heat → Magic Sense, Body Armor → Multilayer Barrier, Self-Regeneration → Ultraspeed
  Regeneration, Blood Drain → Vampirism, Thermal Resistance → Thermal Fluctuation Nullification, Curse Resistance → Curse
  Nullification, Magic Resistance → Magic Nullification. Old passive branches convert to the evolved skill.
- **Skill Fusion** (Degenerate/Raphael): Infinite Regeneration (Ultraspeed Regeneration + Undying), Universal Detection
  (Magic Sense + Feral Instinct; sees unseen attacks), Natural Effect Nullification (Thermal Fluctuation Nullification +
  Storm Saturation), Spiritual Attack Resistance (Curse Nullification + Magic Nullification).
- **No passive slot cap** — all passives always apply (owner's decision).
- **Economy fix reverted** (owner's decision): Predator +10% materials per level, duplicates absorb half their kills at full pace.
  **Insatiable** (and Analytical Devourer) now double materials too, not just decoding.
- **Duplicates** show materials farmed per duplicate, expected materials/hour per zone, and in the offline summary.
- **Crafting result:** every craft shows the quality rolled (and, on a reforge, new vs previous and which one was kept).
- **Abilities tab filters:** by skill class and by active/passive. Steal is classed as Magic.
- **Gear & Crafting** split into Gear / Crafting / Materials sub-tabs; compact equipped strip; slot icons and slot filters on
  recipes; "only craftable" toggle.
- **Admin mode:** Settings → Code → `RIMURU-TEMPEST` reveals the 🛠 Admin tab (resources, items, abilities, gear, research,
  realms, raids, species/unique tiers, heal/kill, god mode, ×1–×10 speed, time skip, raw state JSON editor) and a button to
  remove access. The tab is hidden and unreachable without access; `flags.adminUsed` marks the save.
- **Balance:** new zones tuned with the odds model to sit between their neighbours (Marsh ≈ late KonoSuba, Sea of Trees ≈
  Carne Village, Falmuth Border ≈ between Carne Village and Katze Plains); the Falmuth raid sits between Destroyer and the Great
  Tomb. The bot always heads to the newest realm, so this path needs real-play feedback.

## Phase 3c — Re:Zero, White Whale raid, material economy fix (save v7)
- **Re:Zero** (unlocks after Thanatos): Capital Slums → Earlham Forest → Cult Approach → Witch Cult Cave (boss: Archbishop of Sloth).
  Realm rule **Encounter Learning**: enemy wind-ups are hidden until 50% analysis, each defeat gives ×3 analysis and +1
  **Insight** against that enemy (+6% damage dealt, −6% damage taken per point; cap 5, +3 from *Adaptive Memory*).
  Dying is how you learn this realm.
- **New mechanics:** unseen attacks (hidden until 75% analysis or *Spirit Sight*; can't be dodged), curse marks
  (Wolgarm: 5 marks = death; *Curse Ward* raises the limit, *Curse Cleansing* makes marks expire), possession
  (Archbishop takes a new body 3× unless 100% analysed), erasing breath (wipes buffs, mana, cooldowns), blind, player evasion.
- **New abilities:** Shamak (blind, copied from Cult Fingers), Unseen Hand (copied from the Archbishop), Feral Instinct
  (passive evasion), **Erasing Fog** (raid-exclusive: cancels charges, erases frenzy/buffs, stuns).
- **New research:** Spirit Sight, Curse Cleansing, Adaptive Memory. **New gear:** Assassin's Kukri (drop), Mabeast Charm,
  Guiltylowe Cloak, Witch's Gospel (hidden effect), White Whale's Horn (raid-exclusive, +2 Insight everywhere).
- **Raid: Subjugation of the White Whale** (key: Expedition Writ, crafted after the Archbishop): 3 Fog Clones →
  the White Whale (erasing breath) → Frenzy (60 s deadline). Raid defeats also grant Insight.
- **Economy fix (measured, `dupmat.js`):** Predator level material bonus is now +3%/level capped at +60% (was +10%/level
  uncapped); duplicates absorb 1 in 10 kills without the level bonus and need at least 12 s per fight.
  Result: one duplicate brings **~10–80 materials per hour** (was 1,000–5,000).
- **Balance:** the bot sim doesn't reach Re:Zero, so it was tuned with the odds model against the end of Overlord:
  regular Re:Zero enemies are ~2× harder than Overlord's last zone before Insight and roughly equal at full Insight;
  the Archbishop (fully analysed, full Insight) ≈ Thanatos; the White Whale ≈ 1.4× the Great Tomb's final boss.
  Needs real-play feedback.

## Interim — zone IDs, secret zone, tab bar (save v6)
- Zone progress is keyed by zone ID; saves migrate automatically (frozen legacy order). Adding/inserting zones is now safe.
- **Secret zones:** first one is **Storm Cavern** (Jura, inserted after the Sealed Cave): opens after *Unlimited Imprisonment: Analysis I*; storm-touched slimes (→ *Storm Saturation* passive) and Tempest Serpents (→ Storm Crystals → *Storm Crystal Charm*). Hidden zones show as "✧ ???" with a hint in the Realms tab.
- Tab bar wraps onto a second row on desktop and scrolls (visible scrollbar + edge fade) on phones, so new tabs are never cut off.

## Phase 3b — Overlord, research expansion, Duplicate, Veldora, Guild (save v5)
- **Research:** 39 projects in groups (Core, Advanced, Duplicate, Storm Dragon, Realm, Repeatable). Requirements via `needs`. **Repeatables** (Recursive Optimisation +3% dmg, Magicule Theory +5% Essence, Archive Expansion +3% Research per level) never run out.
- **Duplicate + Expeditions** (⧉ Duplicates tab): Body Double research (needs Demon Slime) → send duplicates to cleared zones in any realm; they fight at 30–90% of your power, earn Essence (half kept), materials, analysis, XP and absorb for you (decode progress), live and offline. Slots: 1 (+Parallel Bodies, +Demon Lord Seed). Unwinnable zones destroy them (Great Sage shows the risk).
- **Veldora questline:** fully analyse the Cave Spring → *Unlimited Imprisonment: Analysis I–III* (long research) → Storm Dragon's Blessing, then Black Lightning (tier-8, stuns). Veldora as an ally comes in Phase 4.
- **Axel Guild quests** (Raids & Quests tab): 3 rotating KonoSuba bounties (kill, absorb, steal, craft, boss), swap one every 30 min, rank every 3 quests (Copper → Adamantite): +2 luck, +2% Essence per rank.
- **Overlord realm:** unlock = Headless Knight + Destroyer raid. 4 zones (Carne Village, Katze Plains, Tomb Surface, Tomb Entrance), boss **Grim Reaper Thanatos**. Modifier *Preparation Is Everything* (unanalysed enemies +25% damage). New mechanics: **magic tiers & magic immunity**, undying, fear auras (Mental Fortitude / mind amulet), lifesteal enemies, **instant-death** charges (dodge, interrupt, Undying or Death Ward). Abilities: Fireball, Holy Smite, Undying, Despair Aura, Magic Resistance, Death. Gear: Ring of Sustenance, Amulet of Mental Fortitude, Death Knight Plate, Dragonbone Blade.
- **Raid: Assault on the Great Tomb** — Bloodfallen Ancestor → Frost Warlord → Overlord of Death. Exclusive: **Grasp Heart**, **Guild Weapon of the Great Tomb**.
- **Balance note:** the bot (which never changes its loadout) reaches Overlord at ~1h45 and the Tomb Entrance at ~3h, then often stalls on magic-immune and undying enemies. A real player swaps in physical skills / higher tiers there — **needs real-play feedback**, as do raid difficulties.

## Phase 3a — realms, equipment, crafting, raids (save v4)
- **Realm framework:** unlock requirements, free travel, per-realm progress, realm modifiers. **KonoSuba** is playable: 4 zones (Axel Plains, Cabbage Season, Castle Road, Abandoned Castle), boss **Headless Knight** (60s death curse, weak to water, stealable armour), modifier **Fortune & Chaos** (random encounter events; luck tilts them).
- **New mechanics:** luck stat (crit, steal, drops, chaos), swallow, fleeing enemies, thieves, deadlines/curses, magic barriers, stealable items, Orc-Lord corpse devouring; Great Sage **replicates skills of sapient enemies** at 100% analysis (Steal, Explosion).
- **KonoSuba abilities:** Steal (luck roll: Essence, Disarm, stealable gear, can cancel charges), Explosion (all mana, Exhausted, Manatite pays), Drain Touch, Elastic Body, Fresh Harvest, Curse Ward, Death Sentence. Branches/modes for Steal, Explosion, Drain Touch.
- **Equipment:** 5 slots (weapon, armour, 2 accessories, artifact), 13 items across Jura/KonoSuba, quality rolls, upgrades (Fragments past Lv5), Great Sage analysis reveals hidden effects, Predator can absorb some artifacts for a permanent trait, realm set bonuses (2/3 pieces), duplicates → Realm Fragments.
- **Crafting:** 11 recipes discovered via analysis/bosses/realms; reforging re-rolls quality; raid keys are crafted.
- **Raids:** *The Orc Disaster* (Jura) and *Mobile Fortress Destroyer* (KonoSuba). Keys consumed, HP/mana carry over, active-only (abandoned + refunded if the game closes or pauses), analysis kept on failure. **Exclusive rewards** (Starved, Orc Lord's Cleaver, Explosion: Overload, Coronatite) — a test enforces that they have no other source.
- **True Demon Lord** is now reachable (Orc Disaster cleared, level 40, 4000 absorptions, 25 EP).
- Balance (bot, `npm run test:sim 600`): Jura ~1h · KonoSuba boss ~2.4h · Orc Disaster ~4h · Destroyer ~7h (core stolen).

## Phase 2.1 — ability modes (save v3)
- An ability's first evolution branch is a choice; the **second unlocks at mastery 10** (+ its own reqs + EP) — no refund/re-buy needed.
- **Compatible passives stack** once both are owned (currently Sense Heat: Magic Sense + Predator's Eye → "Sense Heat (Unified)"). List: `MD.data.stackableBranches`.
- **Actives and contradictory passives** (Body Armor, Regeneration) become **modes**: switch freely out of combat, 3 s cooldown per ability in combat; ⇄ button on combat slots.
- **Raphael** grants every second form for free and switches modes per enemy (`MD.data.modeRules`, toggleable). **Ciel** (Phase 4) will fuse contradictory pairs.
- Revert removes all forms, refunds the EP actually spent, costs Essence (+50% per revert instead of doubling).
- New design rule for Phase 3 realm abilities (Steal, Explosion, Stands): define both branches, and mark compatible passives stackable.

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


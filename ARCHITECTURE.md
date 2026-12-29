# Multiverse Devourer — Architecture

This is the single source of truth for structure. Change it only by the rules in the master prompt §2:
explain why, update every affected system, and keep old saves loading.

## 1. File structure

```text
index.html                 shell + script load order (no build step, opens straight from disk)
privacy.html               privacy page (what is stored where; Google Drive; how to delete)
fonts/                     Cinzel, Inter, JetBrains Mono (subset WOFF, SIL OFL; no Google Fonts request)
styles/main.css            design tokens, base typography, theme
styles/layout.css          app grid, header, sidebar/tabs, responsive breakpoints
styles/components.css      cards, bars, buttons, modals, toasts, log, rarity styles
data/adminpresets/*.js     Admin scenario presets (balance-bot save codes), loaded on demand by the Admin console only
styles/admin.css           the Admin console's own dark console look (scoped under .adm, ignores the UI theme)
scripts/core.js            namespace MD, event bus, number formatting, math helpers
data/abilities.js          ability definitions (pure data)
data/enemies.js            enemy definitions (pure data)
data/realms.js             realm + zone definitions (pure data)
data/upgrades.js           upgrades, research projects, items (pure data)
data/evolution.js          species, unique-skill chains, archetypes (7) + archetypeConfig (Attuned Paths, ranks), ability branches, synergies, EP sources
data/equipment.js          equipment & artifacts, realm set bonuses, crafting recipes
data/raids.js              raids: phases, keys, raid-exclusive rewards
data/dungeons.js           dungeons, boons, dungeon events, dungeon rules
data/tower.js              Infinite Tower configuration, floor rules and floor events
data/rift.js               Multiverse Rift config, weekly boons, Rift gear, Rift shop
data/tempest.js            Tempest buildings, named allies and their Harvest Festival evolutions (allyEvolutions)
data/walpurgis.js          Demon Lords, debates, Clayman's trial (raid, enemies, Demon Lord's Haki), Demon Lord duels (raids with `duel`, signature skills, Octagram Sigil gear)
data/trade.js              Cabbage Season config, Season's Cabbage, trade routes, goods values, escorts
data/tourism.js            tourism config, Founder's Festival + tournament config, tournament opponents, Hot Spring Inn + Restaurant Street, Founder's Medal, Festival Fame
data/labyrinth.js          Ramiris' Labyrinth under Tempest: config, Labyrinth Masters (Apito, Kumara, Adalmann, Zegion), the Labyrinth Gate building (req)
data/federation.js         7 more named allies (Treyni, Kurobe, Vester, Mjöllmile, Testarossa, Ultima, Carrera), 2 escorts, the Embassy, treaties
data/army.js               the Tempest Army: corps (commanders, pace, haul, risk), mission config, the Barracks building
data/youjo.js              realm Youjo Senki (Elinium Type 95: cast costs HP)
data/gachiakuta.js         realm Gachiakuta (Vital Instruments: mastery → power; trashBeast trait)
data/eminence.js           realm The Eminence in Shadow (Shadow Garden: opening ambush, boss damage; diablosDrop trait)
data/sololeveling.js       realm Solo Leveling (Arise: shadow extraction; named shadows; scripts/shadows.js)
data/delicious.js          realm Delicious in Dungeon (Dungeon Hunger; Senshi's cooking: scripts/senshi.js)
data/jujutsu.js            realm Jujutsu Kaisen (Cursed Energy: Black Flash; domain trait; Sukuna's fingers: scripts/jujutsu.js)
data/mashle.js             secret realm Mashle (Muscles: basic ×3, skills ×0.5; wand trait)
data/frieren.js            realm Frieren (Mana Suppression; manaReader trait)
data/saiki.js              secret realm Saiki K. (Keep a Low Profile: attention gauge, scripts/saiki.js)
data/ultrakill.js          secret realm ULTRAKILL (Blood is Fuel, style meter, arms, weapon variants; scripts/ultrakill.js)
scripts/threat.js          enemy threat: the threat curve (HP/ATK factor above zone level ×150, boss HP, kill rewards) and TenSura ranks + EP for display; loaded by the game and the wiki
scripts/wiki.js            the player wiki (wiki.html): reads MD.data only, hash routes, spoiler toggle, cross references (where to get / used in)
scripts/balancebot.js      the balance-pass bot (a player who uses every mechanic, fake clock); used by lab.html and tests/balance.js, never by the game
scripts/sandbox.js         the Fight sandbox on lab.html (v1.110.0): fights one enemy many times with a save from the URL or pasted; never touches the real save
scripts/labpage.js         the Balance lab page (lab.html, linked from the Admin tab): live run, realm timeline, compare reports, save codes
data/diaries.js            secret realm The Slime Diaries (Seasons of Tempest: the season follows the clock; scripts/diaries.js)
data/starrail.js           secret realm Honkai: Star Rail (Weakness Break, Paths, six arc raids, God Mode; scripts/starrail.js)
data/between.js            the final realm The Space Between (original; secret, opens after every other realm): Echoes, mirrors, the Devourer (scripts/between.js; load after every realm file)
data/akashic.js            realm Akashic Records of Bastard Magic Instructor (The Fool's World seal; scripts/akashic.js)
data/shield.js             realm The Rising of the Shield Hero (Legendary Shield: 10% own damage, counters, party; scripts/shield.js)
data/kaguya.js             secret realm Cosmic Princess Kaguya! (Going Live!: fans, hype, Encore, lunar envoys; scripts/kaguya.js)
data/elderscrolls.js       secret realm The Elder Scrolls (House Rules: eleven zones, each a game with a rule of its own; texts and numbers in MD.data.tesConfig; scripts/elderscrolls.js)
data/gintama.js            secret realm Gintama (Genre Shift: Comedy / Serious / Parody arcs; scripts/gintama.js)
data/fma.js                realm Fullmetal Alchemist (Equivalent Exchange: skills paid in materials; scripts/alchemy.js)
data/quartet.js            secret realm Isekai Quartet (Band Together!: home worlds in the loadout; scripts/quartet.js)
data/abyss.js              realm Made in Abyss (Curse of the Abyss: zones are layers, ascending strains; scripts/abyss.js)
data/lateevolutions.js     evolved forms for later-realm signature skills (loaded after the realm files)
data/dandadan.js           realm Dan Da Dan (Turbo Granny's Curse)
data/chainsaw.js           realm Chainsaw Man (Blood rule; contract skills with a price)
data/nokotan.js            secret realm My Deer Friend Nokotan (traits unstoppable, cracker; status calmed; Deer Logic)
data/onepunch.js           realm One Punch Man (Hero Association: scripts/heroassoc.js)
data/dragonball.js         realm Dragon Ball: zones, Zenkai, skills (recoil), raids, Gravity Chamber, gear, research, tech
data/mushoku.js            realm Mushoku Tensei: zones, enemies (counter trait), skills, raids, dungeon, gear, research, tech
data/herox.js              secret realm To Be Hero X: zones, enemies, hero powers, raids, Hero Tower, gear, upgrades
data/den.js                Den config, soul dolls, Den Stands, Soul Chip item and prizes
data/stands.js             Arrow/tarot Stands, fated Stand users, Major Arcana, arrow/tarot config
data/pups.js               Ranga's Pups: config, traits, founder
data/loops.js              Return by Death Loops: scenarios, Witch's Scent
data/tech.js               Technology tree: projects, new materials/recipes/gear/skills
data/minigames.js          forge config, kitchen tastes/ingredients, Grail Shard shop
data/system.js             the System (code PLAYER): config, the five stats, Daily Quests, jobs, hidden quests/titles
data/styles.js             style features: Exploit, Aha's masks, Results Screen ranks (pure data)
data/fps.js                Demon Purge: config, weapons, monsters (pixel art), three level maps (pure data)
data/slimedash.js          Slime Dash: config, a look for every realm, Great Sage's offline lines (pure data)
data/simrun.js             Simulated Run: config, 45 blessings, 9 Path Resonances (pure data)
data/utility.js            utility skills, Food Chain (ally → skill), utilityConfig (pure data; loaded after overhaul.js)
data/minigameskills.js     minigame skills, minigameConfig, minigameRiders (pure data; loaded after utility.js)
data/cards.js              Great Sage's Card Table: card config, Great Sage's Wheel, card kinds, card backs, card achievements
data/fate.js               Servant classes (class skills, affinity, Avenger), Fate, tournament and Grail Draft configuration
data/melt.js               Meltlilith (Alter Ego), the Sakura Labyrinth raid and its enemies, Two Kinds of Hunger, meltConfig
data/draft.js              draft-exclusive Servants (Grail Draft), draft rewards (Space Ishtar, the Prisma☆Illya trio), Kaleido Liner, dragon marks for Balmung, the Rewritten Story status
data/achievements.js       achievement definitions (checks are pure functions of state)
data/avatars.js            profile-picture emblems: one original 16×16 pixel design per realm + the slime (experimental)
data/rarefinds.js          Rare Finds: one-in-ten-thousand drops per realm, Shenron's wishes, Frieren's useless spells, tuning
data/loot.js               Named Monsters (names, realm flavour), chest tiers and names, Zone Trophy, ledger and pristine tuning
data/credits.js            fan-game disclaimer and credits: every realm's series and creators (tested against README.md)
scripts/state.js           schema, createState(), sanitize/merge, migrations
scripts/resources.js       resource add/spend/canAfford, rates, upgrade purchase
scripts/stats.js           derived player stats (single place stats are computed)
scripts/abilities.js       acquire, level up, mastery, loadout, passive aggregation
scripts/predator.js        absorption eligibility, absorb, skill decoding
scripts/sage.js            analysis, research slots + queue, combat advice, sage levelling
scripts/evolution.js       EP claims, species, unique tiers, archetype nodes/respec, Attuned Paths (nodeMods applies only the primary/secondary path), ranks, branches, synergy discovery
scripts/combat.js          real-time combat: encounters, timers, statuses, telegraphs, rewards
scripts/automation.js      auto-buy upgrades, auto-synthesis (researched automation)
scripts/realms.js          realm unlocks, travel between realms, realm modifiers (e.g. KonoSuba chaos events)
scripts/equipment.js       gear: equip, upgrade, Great Sage analysis, Predator absorb-for-trait, crafting, drops, luck (luckRoll, jackpots)
scripts/loot.js            state.loot (kept through every reset): Named Monsters, Treasure Chests, Zone Trophies, the Loot Ledger, Pristine Materials
scripts/rarefinds.js       Rare Finds (state.rareFinds, kept through every reset): Dragon Balls and Shenron, the Grimoire, Truck-kun's Bumper, eaten finds and the combat hooks
scripts/raids.js           raid flow: entry/keys, phases & waves, rewards, failure, interrupted-raid refund
scripts/expeditions.js     Duplicate: duplicates farming cleared zones at a share of your power (live + offline)
scripts/dungeons.js        roguelike delves: run state, rooms, boons, satchel, events, milestones (combat via MD.combat)
scripts/tower.js           Infinite Tower: deterministic floors, floor rules, climbs, checkpoints, records
scripts/prestige.js        Reincarnation: Souls preview, reset, Soul Tree (MD.data.soulTree lives here)
scripts/rift.js            Multiverse Rift: weekly endless mixed-realm floors on the Tower climb engine (climb.rift), shards, shop
scripts/ascension.js       True Dragon Ascension (second prestige layer): Dragon Factors, Dragon Tree, auto-reincarnation (state.dragon)
scripts/grailwar.js        Holy Grail War Tournament and the Grail Draft (Draft Mode): brackets, pool, matches, prizes (Fate)
scripts/walpurgis.js       Walpurgis Banquet: debates, Demon Lord favour, patronage
scripts/trade.js           Cabbage Season (timed KonoSuba event) and Tempest Trade Caravans
scripts/tourism.js         tourism (visitors/hour × spend, live + offline in 10-min steps), the Founder's Festival clock + mods, the Martial Arts Tournament
scripts/labyrinth.js       the Labyrinth: floor guardians (fully analysed monsters), adventurers/hour × fee (live + offline), masters' mods
scripts/diplomacy.js       treaties (sign once; mods × Embassy level × its post while the Embassy stands)
scripts/army.js            the Tempest Army: timed missions to reached realms (haul from the zone's monsters, rout risk by reach), corps XP
scripts/herox.js           To Be Hero X: Trust, Fear Erosion, the Hero slot
scripts/den.js             Gamblers' Den: poker with D'Arby, Terence's game room, Soul Chip counter
scripts/dengames.js        more Den games: the cat bet and the coin glass (D'Arby), Kazuma's rock-paper-scissors with Aqua, Terence's second floor (F-MEGA, baseball), High-Roller Night (weekly points)
scripts/stands.js          Stand Arrow (Awakening Trials) and Avdol's tarot readings (fated encounters)
scripts/pups.js            Ranga's Pups: breeding, pack mods, bites, growth
scripts/shadows.js         Solo Leveling's Shadow Army: extraction (Arise), soldier volleys, named shadows, mods
scripts/senshi.js          Delicious in Dungeon: Senshi's pot (monsters eaten → meals), hunger
scripts/jujutsu.js         Jujutsu Kaisen: enemy/player domains, Simple Domain, Black Flash, Sukuna's fingers
scripts/saiki.js           Saiki K.: attention gauge (wins/flashy casts add, time calms), realm damage/Essence by attention
scripts/ultrakill.js       ULTRAKILL: style meter (reward ×), Blood is Fuel, Hard Damage, arm slot + parry, weapon variants + Terminal, P-Ranks, boss gimmicks; part 2: difficulty, ULTRAKILL-MUST-DIE, fishing in Wrath, the Terminal bestiary
scripts/diaries.js         The Slime Diaries: season by clock (an hour each), season mods in the realm, winter enemy damage, wins per season
scripts/akashic.js         Fool's World: canCast blocks magic while sealed, hitEnemy ×1.6 physical, caster charges fizzle (fightStep, estimate)
scripts/starrail.js        Honkai: Star Rail: Weakness Break (spawn Toughness, hitEnemy), Paths (stats mods), implants, God Mode grant, Ice Elation
scripts/between.js         The Space Between: Echo rules (realms.has sees them), mirrors, the Devourer (solo-damage copy, devour back, seal, behind, race), skills
scripts/shield.js          Shield Hero: own hits ×0.1 (hitEnemy), −30% taken and counter blows (enemyAttack), Raphtalia/Filo (fightStep), stat shieldCounter
scripts/kaguya.js          Cosmic Princess Kaguya!: show points per fight → fans (won or lost) and hype; fan rank mods, Encore, envoys, the quiet Moon, Happy Ending
scripts/elderscrolls.js    The Elder Scrolls (MD.tes): which house rules a fight runs under and what they do, rules carried to other worlds, CHIM, the clerk (name, birth sign), names that mean something, Numidium's denials, Jyggalag's order, the Totem, the Wabbajack, the Elder Scroll's sight, the Dragon Break's hooks (MD.dungeons.own)
scripts/gintama.js         Gintama: arcs every 12 zone wins; enemy changes at spawn, player mods, parody skill boost, censored telegraphs
scripts/alchemy.js         Fullmetal Alchemist: Equivalent Exchange (combat.canCast/cast pay materials, +50%; Philosopher's Stone)
scripts/quartet.js         Isekai Quartet: counts the four worlds among the loadout's home realms (MD.statistics.homeOf)
scripts/abyss.js           Made in Abyss: layer riches, the strain of ascending (zone/realm moves), bleeding, numbness, curseStrain
scripts/loops.js           Return by Death Loops: runs, deaths, stars, rewards
scripts/tech.js            Technology tree: workshops, real-time projects, outputs, permanent mods
scripts/supply.js          Just-in-Time Synthesis: plan/run crafting of missing materials (recursive) before a Technology project, craft or raid
scripts/minigames.js       Kaijin's Forge (timing strikes for crafting), Shion's Kitchen (meals), Grail Shard shop
scripts/system.js          the System (MD.system): Player Level from lifetime counters, stats, Daily Quests + Penalty Zone, Job Change trial, hidden quests/titles
scripts/styles.js          one feature per interface style (MD.styles): Analysis Report, Command Line, Exploit, Aha's Masquerade, Results Screen
scripts/fps.js             Demon Purge logic (MD.fps): runs, DDA raycast, movement, weapons, monsters, rewards (no DOM)
scripts/fpsview.js         Demon Purge screen (MD.fpsView): full-screen canvas raycaster, HUD, keyboard/mouse/touch input
scripts/slimedash.js       Slime Dash logic (MD.dash): runs, jump/duck physics, Predator, obstacles, daily-capped rewards (no DOM)
scripts/slimedashview.js   Slime Dash screen (MD.dashView): canvas, the slime drawn in code, input, offline + fake-offline screens
scripts/simrun.js          Simulated Run (MD.simrun): 12-fight runs, blessings, Resonances, difficulty levels, rewards, combat hooks
scripts/utility.js         utility skills (MD.utility): Food Chain, Material Trail, research/caravan autopilots, time bank, Treasury vault, pups, polish
scripts/minigameskills.js  minigame skills and riders (MD.mgs): hooks called by the forge, Den, Walpurgis, tournament, cards, Demon Purge, Simulated Run, Exploit, System
scripts/cards.js           Great Sage's Card Table (MD.cards): skill cards, decks, Skill Deck Duel, Predator Draft, Great Sage's Gamble, Realm Conquest
scripts/ciel.js            Raphael's guidance (auto room/boon/event choices) and Ciel's operations (dungeon delves, raid farming)
scripts/fate.js            Servant slot: Noble Phantasm gauge, Command Seals, class affinity (Fate)
scripts/tempest.js         Tempest: buildings, named allies (party auras + assist skills, posts), Harvest Festival evolutions, greenhouse potions
scripts/background.js      animated backdrop (Great Sage / Raphael / Ciel), presentation only
scripts/achievements.js    achievements, points bonus (+ optional per-achievement `mods`), titles, the Captain's achievement hooks (MD.achievements.captain)
scripts/guild.js           Axel Adventurers' Guild: rotating KonoSuba bounties and guild rank bonuses
scripts/admin.js           admin mode (code in Settings): every admin change (logged through MD.admin.op for undo), snapshots, god mode, pause, game speed, raw state editor; no DOM (lab.html loads it too)
scripts/adminui.js         the Admin console (v1.108.0): section list, live status strip, search, an editor per system (v1.109.0; most values through MD.admin.setPath), change log; PANELS.admin and the `adm` action/change in ui.js hand off to it
scripts/statistics.js      lifetime statistics (deaths by enemy, best hit, time per realm…) for the Statistics page; homeOf(kind, id) = home realm of an ability/gear
scripts/presets.js         loadout presets (abilities, Stand, Hero, Servant, gear)
scripts/avatars.js         profile pictures (experimental): emblems earned per realm boss, uploads shrunk to 128×128 in settings.avatar
scripts/notify.js          optional desktop notifications for long timers while the tab is hidden
scripts/codes.js           fun, challenge and lore codes (Settings → Code; see CODES.md): effects, switches, splits, challenge rules, flags.lore
scripts/saveManager.js     localStorage, save slots (3) with a backup each, export/import, corruption recovery
scripts/cloud.js           optional Google Drive cloud save (app-data folder, one file per save slot, browser-only OAuth token)
scripts/offline.js         offline/away progress simulation + summary
scripts/gameLoop.js        the one interval; fixed-step simulation, throttled render, autosave
scripts/ui/core.js         the UI core: DOM helpers (morph, setText…), MD.ui (render loop, tabs, modals, toasts, tooltips, delegated input), the kit
scripts/ui/actions.js      SUPPLY (Just-in-Time Synthesis), CAN / LACK (why a button is disabled), ACTIONS (data-action), CHANGES (data-change)
scripts/ui/widgets.js      pieces several panels share: status/affinity chips, approx numbers, ability effects, MOD_LABELS/modText, cost text, item lists
scripts/ui/elderscrolls.js The Elder Scrolls in the UI (K.tes): the rule strip of the Combat tab, the clerk's form, the Totem, the House Rules dialog; panels call it
scripts/ui/panels/*.js     one file per panel (PANELS.combat … PANELS.settings; realms.js also PANELS.ciel, settings.js also PANELS.admin)
scripts/main.js            boot sequence
tests/mechanics.js         Node: data integrity, system rules, realm checklist, migrations (not loaded by the game)
tests/browser.js           Playwright: every main control, realm travel checks, phone layout
tests/sim.js               headless bot: pacing simulation, offline, save round-trip
tests/cloud.js             Google Drive cloud save against mocks
tests/seed.js              seeded Math.random for every test runner (--seed=N / TEST_SEED; printed, replayable)
tests/fights.js            the fight recorder: thousands of fights with fixed dice, hashed and compared with tests/fights.golden.json
.github/workflows/tests.yml  GitHub Actions: every test suite on each pull request and push to main
code-size.bat              Windows: prints how much code is in each area, game system and big-file section
```

**Deviation from the suggested structure:** scripts are classic `<script>` files sharing one namespace
(`window.MD`) instead of ES modules. ES modules are blocked by browsers on `file://`, and the game must
run by double-clicking `index.html`. Load order in `index.html` is the dependency order; no file reads
another file's internals at load time, only inside functions, so there are no circular-load problems.

All planned systems are present; Phase 5 is polish. Content batch: one secret zone per realm, two raids per realm, 3 more Tempest buildings, 5 duplicate slots (`MD.expeditions.slotSources()`), Research tab (panel id `sage`) with filter chips `U.rf` and collapsible `details.rgroup[data-dk]`.

## 2. Game-state schema (save version 29)

```js
{
  version: 1,
  meta:      { created, lastSave, lastTick, playtime },              // ms timestamps, seconds
  settings:  { autosaveSec, numberFormat:'suffix'|'sci', showOffline, reduceMotion },
  player:    { name, species:'slime', level, xp, hp, mana },          // hp/mana are current values
  resources: { essence, research, evoPoints, fragments, prestige },   // mana lives on player (it is capped)
  items:     { [itemId]: count },                                     // absorption materials
  upgrades:  { [upgradeId]: level },
  abilities: { [abilityId]: { level, mastery, uses, acquired, kills, procs, manual } }, // only owned abilities
  loadout:   [abilityId|null × 3 or 4],                               // 4 slots from Demon Lord Seed
  autoCast:  { [abilityId]: bool },
  predator:  { level, xp, autoAbsorb, absorbed:{ [enemyId]: n } },
  sage:      { level, xp, analysis:{ [enemyId]: 0..100 },
               research:{ slots:[{id,progress}], queue:[id], done:{ [id]:true } } },   // v2 (v1 had `active`)
  realm:     { current, zone: zoneId, unlocked:{ [realmId]:true },
               progress:{ [realmId]: { frontier: zoneId, lastZone: zoneId, zoneKills:{ [zoneId]: n }, bossesDefeated:{ [zoneId]: true } } } }, // v6: by ID
  combat:    { autoAdvance, autoBoss },                               // toggles; live fight is transient, never saved
  stats:     { kills, deaths, absorbs, essenceEarned, killsBy:{ [enemyId]: n }, tempo, spellCasts },
  evolution: { species, uniques:{ greatSage, predator }, nodes:{ [track]: 0..5 }, ranks:{ [track]: 0..20 }, paths:{ primary, secondary, until, changes, v },   // Attuned Paths v1.75.0
               branches:{ [abilityId]: activeModeId }, branchOwned:{ [abilityId]: [branchId…≤2] }, branchSpent:{ [abilityId]: EP },  // v3
               synergies:{ [id]:true }, claimed:{ [epKey]:true }, respecs, branchRespecs },
  automation:{ autoBuy:{ [upgradeId]:bool }, autoSynth, autoModes },
  equipment: { owned:{ [equipId]:{ level, quality, analysed } }, equipped:{ [slot]: equipId }, traits:{ [equipId]:true }, recipes:{ [recipeId]:true } }, // v4
  raids:     { cleared:{ [raidId]: n }, best:{ [raidId]: phasesCleared }, inProgress: raidId|null },                                             // v4
  realm.progress[realmId].lastZone                                                                                                                 // v4
  sage.research.levels:{ [repeatableId]: n } · expeditions:{ slots:[{ realm, zone, since, carry, earned }] } ·
  guild:{ quests:[…], rank, completed, rerollAt } · flags:{ veldoraFreed, … }                                                                      // v5
  abilities[id].stage (0|1: evolved passive) · abilities[id].mergedInto (fusion result or 'predator'/'greatSage') ·
  settings.admin / adminGod / adminSpeed / adminPause (v1.108.0) · flags.adminUsed · expeditions.slots[].earned.items                                                     // v8
  achievements:{ done:{ [id]: timestamp }, title, raidsEver:{ [raidId]: true }, captain:{ corrected, savvy, rum, compass, wanted:{ [abilityId]: playtime } } }                                                       // v14
  tempest:{ buildings:{ [id]: lvl }, allies:{ [id]: { kills, evo, sleepUntil } }, party:[allyId], posts:{ [buildingId]: allyId }, potionT, festivals }        // v13
  settings.animatedBg
  prestige:{ count, totalSouls, tree:{ [node]: lvl }, lifeEssence0, best }  // Souls = resources.prestige                                      // v12
  abilities[id].temp: 'tower' (borrowed during a climb) · tower.climb.snapshot:{ analysis, absorbed }
  tower:{ best, climbs, events, climb: null|{ floor, start, event: null|{ id, at }, buffs:[{ dmgPct, until }], curse: null|{ atk, until } }, autoRetry }                                                                                      // v11
  dungeons:{ best:{ [id]: floor }, milestones:{ [id:floor]: true }, runs, run: null|{ id, floor, boons, satchel, choices, room, boonChoice, event } }  // v10
  grailWar:{ run: null|{ period, opponents:[3 master ids], round, wave }, titles, matches, best }   // tournament                   // v17
  grailWar.blessing, grailWar.reroll:{ period, n } · kitchen:{ meal: null|{ name, tastes, mult, disaster, devoured, until }, cooked, disasters, book } · settings.handForge · flags.flawlessForge   // v18
  system:{ awakened, xp, level, points, alloc, respecDay, seen, daily:{ day, quests, done, streak, best, total }, penalty, job, jobReady, jobQuest, hidden, title, counters }   // v1.104.0 the System (default-filled, kept)
  styles:{ report, forecast, ranks:{ 'realm:zone': 0..5 }, badges, last, mask:{ next, offer, until, active, activeUntil }, exploits }   // v1.105.0 style features (default-filled, kept)
  fps:{ cleared:{ levelId:true }, best:{ levelId:secs }, runs, kills, all }   // v1.106.0 Demon Purge (kept on reincarnation)
  dash:{ best, runs, eaten, total, day, units, fakeDay, found, last }   // v1.114.0 Slime Dash (kept on reincarnation)
  simrun:{ run, records:{ path:{clears,best,furthest,level} }, week, weekly, runs, all, last, unlocked, day }   // v1.107.0 Simulated Run (kept on reincarnation; an open run ends)
  cards:{ auto, deck, back, backs, daily:{ day, n }, duel:{ wins, losses, beat }, draft:{ runs, best, clears }, conquest:{ wins, losses, draws, sweeps }, gamble:{ hlBest, hlWins, bjHands, tricks, staked, paid }, game }   // v1.103.0 (default-filled)
  arrow:{ attempts, awakened, rejections, streak, rejectedUntil } · tarot:{ readings, progress:{ cardId: n }, fated:{ enemyId: 'pending'|'met' }, last }   // v19
  den:{ patience, patienceAt, hands, won, lost, streak, best, caught, hand: null|{ stake, mine, his, cheated, tell, suspicious, raised }, dolls:{ id: true }, matches, match: null|{ doll, me, him, rounds, planned, hint, log }, games:{ cat, coin, rps, fmega, baseball }, week:{ id, points, rps, claimed, best, history }, bought:{ flag: true } }   // v20 (games v1.70.0, week/bought v1.71.0; default-filled)
  trust:{ value, best, gained } · hero: abilityId|null (an ability with `hero: true`)   // v21
  tourism:{ visitors, earned, tournaments, wins, champions, best, lastFest, log }   // v1.66.0 (default-filled, kept)
  labyrinth:{ floors:[enemyId|null], masters:{ id: true }, adventurers, earned }   // v1.67.0 (default-filled, kept)
  diplomacy:{ treaties:{ nationId: signedAt } }   // v1.68.0 (default-filled, kept)
  army:{ units:{ id: { xp, missions, routs } }, missions:[{ id, unit, realm, zone, hours, start, end, risk }], log, done, routed, earned, nextId }   // v1.65.0 (default-filled, kept)
  cabbage:{ checked, caught, seasons, lastSeason, consolation } · caravans:{ list:[{ id, dest, cargo, qty, ret, escort, start, end }], log, trips, earned, ambushed, nextId }   // v22
  walpurgis:{ period, sessions, favour:{ lord: favour+100 }, current: null|{ period, topics, idx, picks }, log, duels:{ lord: wins } }   // v23 (duels v1.72.0)
  ascension:{ servantId: stage 0..4 }   // v24 (Masterwork Servants)
  pups:{ list:[{ id, name, traits, gen, level, xp, born }], pack:[id], litter: null|{ a, b, end }, bred, nextId, nameI }   // v25
  loops:{ best:{ scenario: stars }, run: null|{ id, step, deaths, known, last }, solved, deaths }   // v25
  tech:{ done:{ id: true }, active:[{ id, end }] }   // v26 Technology tree
  zenkai:{ stacks, best }   // v27 Dragon Ball
  heroAssoc:{ points, best }   // v28 One Punch Man
  shadows:{ soldiers, named:{ id: true }, extracted, failed }   // Solo Leveling Shadow Army (default-filled, kept on reincarnation)
  senshi:{ eaten:{ enemyId: n }, wins, meal: null|{ name, tastes, mult, until }, meals }   // Delicious in Dungeon (default-filled)
  jujutsu:{ fingers }   // Jujutsu Kaisen: Sukuna's fingers eaten (default-filled, kept on reincarnation)
  saiki:{ attention, noticed, quietWins }   // Saiki K. (default-filled)
  ultrakill:{ style, bestRank, darbyDry, pranks, minos, variants, mode, lastCast, repeat, bloodSpent, flags, difficulty, umdBosses, fishLog, raw, cooked, cookedEver, eaten, fishing }  // ULTRAKILL (default-filled, kept)
  arm: null|abilityId                         // ULTRAKILL arm slot
  quartet:{ fullWins }   // Isekai Quartet (default-filled)
  diaries:{ wins:{ season: n } }   // The Slime Diaries (default-filled, kept on reincarnation)
  akashic:{ seals, sealedHits, fizzles }   // Fool's World counters (default-filled)
  shield:{ counters, best }   // Shield Hero (default-filled, kept on reincarnation)
  kaguya:{ fans, best, hype, encore, encores, comebacks, happy }   // Going Live! (default-filled; reincarnation resets fans, hype, encore; per fight: rt.fight.show)
  tes:{ sign, crime, visits, streak, bestStreak, gate, gatePay, souls, dragons, mood, spire, energy:{ day, n }, totem:{ held, given:{ power: true }, ready }, releases, names:{ id: true },
        alias:{ kind, until, back }|null, insist, finished:{ rule: true }, carry, chim, scroll, wabbajack:{ outcome: n }, job, waited }   // v1.116.0 The Elder Scrolls (default-filled; sanitised by MD.tes.sanitize; reincarnation (MD.tes.rebirth) resets sign, crime, streak, gatePay, souls, mood, spire and totem.held, counts releases + 1 and keeps the rest; per fight: rt.fight.tes = the rules in force)
  gintama:{ arc, left, episodes }   // Gintama: Genre Shift (default-filled, kept on reincarnation)
  alchemy:{ exchanges, stone, paid:{ itemId: n } }   // Fullmetal Alchemist (default-filled, kept on reincarnation)
  abyss:{ level, until, ascents, worst, deepest }   // Made in Abyss: the strain of ascending (default-filled, kept on reincarnation)
  combat.calib:{ 'realm:zone': ratio }   // offline calibration from live play
  rift:{ week, best, bestEver, runs, shards, totalShards, bought, history }; tower.climb.rift/week for a Rift run   // v1.53.0
  dragon:{ count, factors, totalFactors, tree, souls0, lives0, auto:{ on, target }, best }   // v1.52.0 True Dragon Ascension (not `ascension`: that is Servant ascension)
  stats.{ deathsBy, bossKills, crits, raidClears, bestHit, realmTime } · presets:[{ name, loadout, stand, hero, servant, gear }] · settings.notify   // v1.51.0 (default-filled)
  grailWar.auto:{ enter, seals, ledger, reserve, period, warned }   // Grail War automation research (default-filled, no migration)
  grailWar.draft:{ titles, matches, best, flawless, allAvenger } · grailWar.run.mode = 'draft' + { pool, picks, fallen, active, phase }   // v1.78.0 Grail Draft (default-filled)
  grailWar.draftReroll:{ period, n } · fate.install: classId|null (Kaleido Liner's Class Card)   // v1.79.0 (default-filled)
  melt:{ heart, bosses }   // v1.80.0 Meltlilith's heart (default-filled, kept on reincarnation)
  settings.pathTheme: 'follow' | Path id   // v1.82.0 PATHSTRIDER theme
  between:{ copies:{ stat: n }, devouredBack, bestDevour, allBack, raceWon, raceLost, echoesSeen:{ rule: true }, epilogue } · flags.betweenFound   // v1.83.0 (default-filled, kept)
  starrail:{ path, breaks, ice, cocoonAt, cocoons }   // v1.81.0 Honkai: Star Rail (default-filled, kept); v1.81.1 Castorice's Mooncocoon timer (play time) and count
Requirement types `allRealms` (every other realm's last main boss, or `flags.betweenFound`) and `achievementsAll` (Hunger Itself). Requirement type `zoneCleared` { realm, zone } (zone kills ≥ killsToClear or its boss defeated).
Requirement type `tes` { key } (`MD.tes.check`): a secret zone that opens to a name. An enemy with `noHunt` cannot be hunted; in a fight `en.called` is a name a rule gave this one (log lines use it), `en.noDevour` keeps Predator away.
Gear `source: 'quest'` is a one-time gift by a rule (`MD.equipment.gain(id, 'quest')`, at least Fine).
Raids may be `secret` (a ??? card with `secretHint` until unlocked; never Tower guardians).
Abilities with `hiddenUntilOwned` show as ??? (`MD.abilities.hidden/shownName`) until owned.
Raids with `duel: lordId` are Demon Lord duels: shown in the Walpurgis card, kept out of the raid list, the Tower, Ciel's raid farming and "every raid"; their `mult` is a getter (base × rankGrowth^wins).
Buildings may carry `req` (`MD.tempest.buildingOpen`; requirement type `building` { id, value } checks a Tempest building's level).
Realms may be `secret` (hidden until unlocked, excluded from the Tower and the Rift; their dungeons show as ??? until then, `MD.dungeons.hidden`) or carry `towerFrom` (Tower floors from which their enemies appear); dungeons may carry their own `pool`.
Dungeons carry `secret` (F40/50) and `deep` (F100) rewards (`ability` | `equip` | `evolve`); threat growth halves past `dungeonRules.DEEP_FROM`.
Research may carry `realm` (classification) and, if repeatable, `modsPer` (stat bonus × level, generic in stats.js). Every realm must pass the
realm checklist test (2 raids, dungeon, secret zone, 2 material upgrades, realm repeatable + one-time research, gear recipe).
UI: disabled `data-can` buttons explain what is missing via the `LACK` map (scripts/ui/actions.js) in their tooltip.
  ciel:{ rooms, risk, dungeon:{ on, id, target }, raid:{ on, id }, log, stats }   // Raphael/Ciel automation                                // v16
  servant: abilityId|null · fate:{ seals, sealT, used }   // the Servant slot (Fate)                                                     // v15
  stand: abilityId|null      // the Stand slot (JoJo); only abilities with `stand: true`                                                       // v9
  insight:{ [enemyId]: n }   // Re:Zero 'learning': +1 per defeat by that enemy, capped by stats.insightCap                                     // v7
  log:       [ { t, type, text } ]                                   // last 60 entries
}
```

Rules: every number is finite and ≥ 0 after `sanitize()`. Missing fields are filled from the default
state on load, so adding a field never breaks old saves. Removing or renaming a field requires a
migration step in `state.js`.

## 3. Numbers

JavaScript doubles (safe to ~1.8e308) with a central formatter (`MD.fmt`) that switches to suffixes
(K, M, B … then aa, ab …) or scientific notation. All math goes through `MD.num.safe()` to stop
NaN/Infinity reaching the state. If later prestige layers exceed 1e300, swap in a big-number type
behind `MD.num` only.

## 4. Update loop

One `setInterval` (100 ms) owned by `gameLoop.js`, started once and guarded against duplicates.
Each tick measures real elapsed time and runs the simulation in fixed 100 ms steps (max 50 steps per
tick). Gaps larger than 5 s (sleeping laptop, hidden tab) are handed to `offline.js` instead of being
simulated step by step. Rendering is throttled to 5 frames/s and only touches bound elements; lists
re-render only when an event marks them dirty. Autosave runs on its own counter inside the same loop,
and on `visibilitychange`/`beforeunload`.

## 5. Systems and how they talk

Logic modules never touch the DOM. They change state and emit events on `MD.bus`
(`ability:acquired`, `combat:victory`, `research:done`, …). The UI listens and marks panels dirty.
Panels rebuild by patching the DOM in place (`morph` in scripts/ui/core.js), not by replacing innerHTML, so hovered/focused nodes survive.
All input goes through one delegated click listener per root using `data-action` attributes, so no
listener is ever added twice.

**UI files (v1.114.3, split from the 620 KB ui.js).** `scripts/ui/` holds the UI as classic scripts, loaded in order by index.html:
core.js → actions.js → widgets.js → one file per panel. They share helpers through one object, the kit (`MD.ui.kit`, `K` in
each file): core.js creates it, and every file ends with `Object.assign(K, { … })` for the names other files use. A file reads
names from earlier files by destructuring at its top (`const K = MD.ui.kit, { esc, fmt, U, PANELS } = K;`); a name from a
*later* file is read as `K.name` inside a function (core.js calls `K.ACTIONS`, `K.CHANGES`, `K.CAN`, `K.itemList`). `PANELS`
is created in core.js and filled by the panel files. A new panel: a file in `scripts/ui/panels/`, a script tag after the
others, and `PANELS.name = { build() {…} }`. The Node tests leave `scripts/ui/` out, like main.js.

Derived player stats are computed only in `stats.js` from level + upgrades + research + ability
passives + mastery. Nothing else stores computed stats.

## 6. Ability architecture

Definitions in `data/abilities.js` follow one shape:

```js
{ id, name, description, category, rarity, element,
  source:{ type:'start'|'absorb', enemy },
  active:  { cost, cooldown, kind:'damage'|'status'|'defend', mult, element, statuses:[...], tags:[...] } | null,
  passive: { atk, def, hpPct, crit, accuracy, lifesteal, regen, essencePct, resist:{...}, ... } | null,
  scaling: { perLevel, perMastery },        // how level and mastery raise power
  upgrade: { base, growth, maxLevel },      // essence cost to level the ability
  counters:[], synergies:[], restrictions:[], evolutionBranches:[]   // branches activate in Phase 2
}
```

Owned-ability state is separate (`state.abilities`). Evolution branches live in `data/evolution.js`
(`MD.data.branches[abilityId]`) as modifier sets. `MD.abilities.effective(id)` applies the chosen branch and is
the only way combat, stats and UI read an ability's numbers. Effects are resolved by `combat.js`; passives by `stats.js`.
Branches are owned sets: the first is a choice; the second unlocks at mastery 10 (or free with Raphael). With both owned,
abilities listed in `MD.data.stackableBranches` (compatible passives) apply both at once; every other ability gets
switchable modes (`state.evolution.branches` = active mode; 3 s switch cooldown in combat). Raphael picks modes per
enemy via `MD.data.modeRules`. Ciel (Phase 4) is planned to fuse contradictory pairs.
Unique skills keep their ids (`predator`, `greatSage`); their tier lives in `state.evolution.uniques` and
`MD.abilities.displayName()` shows the current name.

Evolution Points are granted by idempotent claims (`MD.evolution.claimAll()`), so any save — including v1 —
receives exactly the EP for milestones it has reached.

## 7. Realm architecture

`data/realms.js` holds realms; each realm has `unlock` conditions, `modifiers`, and an ordered `zones`
array. A zone lists its enemy pool with weights, a level multiplier, kills needed to clear, and an
optional boss. Enemies are data with mechanics expressed as trait objects (`evasion`, `charge`,
`enrage`, `onHit`, `aura`, `resist`, `weak`, `regen`, `reform`) that the combat engine interprets,
so new realms add data, not code, unless they bring a genuinely new rule.

**Combat rules (v1.114.4).** A realm's rule that combat must apply mid-hit lives in the realm's own script and registers
itself: `MD.combat.rule(point, order, id, fn)`. At each point the engine runs the rules lowest `order` first with one context
object (`C.run`), or until one returns `true` (`C.stop`, for a rule that ends the hit). Orders and ids are unique per point
(a clash throws at load); the numbers keep the sequence the rules had inline, because damage multipliers in a different order
round differently in the last digit and the fight recorder (tests/fights.js) would differ. A new rule takes a free number
between its neighbours; `MD.combat.rulesAt(point)` lists a point's rules. A file that also loads without combat registers inside
`if (MD.combat)` (codes.js: the wiki loads it for the code list). The points of `hitEnemy`, with context
`h = {en, s, opts, element, mult, sureHit, raw, armor, flat, aff, dmg, sureCrit, critMult, crit}`:

| Point | When | Rules (order) |
|---|---|---|
| `hit.start` | before the evasion roll | your own domain: sure hit (jujutsu 100) |
| `hit.guard` | `C.stop`: true ends the hit at 0 | ULTRAKILL preHit (100), a duel or a miss (tes 200) |
| `hit.basic` | basic attacks, on `h.mult` | Trash Beast ×0.5 (100), Mashle wand snap (200), Serious punch (codes 300) |
| `hit.affinity` | on `h.aff` | SILVER-WOLF Exploit (styles 100) |
| `hit.sureCrit` | may set `h.sureCrit`, on `h.dmg` | System Assassin (100), Lan's Arrow (simrun 200) |
| `hit.critMult` | a crit, on `h.critMult` | crit armour (simrun 100), Jyggalag's order (tes 200) |
| `hit.crit` | a crit not by an ally | codes (100), statistics (200), Rare Finds (300), kaguya (400) |
| `hit.boost` | before the damage roll | domain damage (jujutsu 100), Frieren's release (200), Black Flash (jujutsu 300) |
| `hit.damage` | after analysis and insight | 100–1900: `MD.combat.rulesAt('hit.damage')` (tested in tests/mechanics.js) |
| `hit.dealt` | after `dealEnemy` | Imaginary Space (100), simrun (200), lifesteal (300), ULTRAKILL (400, 500) |

The points of `enemyAttack` (v1.114.5), with context `a = {en, s, f, mult, label, instantDeath, dom, sure, hidden, unseen, raw, defMult, dmg, el}`:

| Point | When | Rules (order) |
|---|---|---|
| `attack.start` | before `hidden`/`unseen` | an enemy domain: sure hit (jujutsu 100) |
| `attack.avoid` | `C.stop`: true, the attack misses | blind (100), signatures (200), Mirror Guard (between 300), Crime Ballet (fate 400), Feedbacker (ultrakill 500), evasion (600), Joseph (rareFinds 700), evade status (800), Foresight (900), Morrowind's dice (tes 1000) |
| `attack.raw` | on `a.raw`, before charge reduction | Twenty-First Finger (rareFinds 100), Preparation (realms 200), disarmed (300), domain (jujutsu 400), Frieren (realms 500) |
| `attack.def` | on `a.defMult`, the player's DEF factor | Primes (ultrakill 100) |
| `attack.damage` | on `a.dmg`, after the roll | 100–1000: `MD.combat.rulesAt('attack.damage')` (tested) |
| `attack.taken` | after `p.hp -= dmg`, before the log line | styles (100), Stellaron Core (200), Hard Damage (300), damage taken (400), Fate (450), drain (500), adaptation (600), the shield's counter (700) |
| `attack.after` | after curse marks | Fear Erosion (herox 100) |

The points of `fightStep` (v1.114.6), with context `t = {en, s, p, f, dt, mult, charge}` (`mult` starts at 1 where a point multiplies):

| Point | When | Rules (order) |
|---|---|---|
| `step.regen` | `t.mult` on regeneration | signatures (100), ULTRAKILL (200) |
| `step.status` | before the potion | Melt Virus drain (fate 100), the Encore's clock and close calls (kaguya 200), Numidium's and Jyggalag's clocks (tes 300) |
| `step.potion` | `t.mult` on a Full Potion | Meltlilith's numbness (fate 100) |
| `step.allies` | after auto-cast; each rule checks `en.hp > 0` | Noble Phantasm (fate 100), Tempest (200), Raphtalia and Filo (shield 300), the Fool's World (akashic 400), pups (500), signatures (600), Shadow Army (700), the Space Between (800), a duel's touches and Sheogorath (tes 850), ULTRAKILL (900) |
| `basic.landed` | a basic attack dealt damage | NP gauge (fate 100) |
| `charge.block` | `C.stop`: true, no charged attack | the Fool's World (akashic 100), signatures (200) |
| `charge.windup` | `t.mult` on the wind-up | ULTRAKILL MUST DIE (100) |
| `charge.land` | a charge lands (`t.charge`) | the Space Between (100), an envoy's Silence (kaguya 200) |
| `enemy.act` | `C.stop`: true, no normal attack | deer logic (realms 100) |
| `step.enemy` | after the enemy's turn | an enemy's Domain Expansion (jujutsu 100) |
| `player.lethal` | each rule checks `p.hp <= 0 && en.hp > 0` | Shenron (rareFinds 100), Simulated Run (200), Undying (300), signatures (400), the bracelet (500), Mooncocoon (starrail 600) |
| `player.defeat` | `C.stop`: true, no defeat | Ainz's Script (rareFinds 100), Return by Death (signatures 200) |

The points of spawn, victory, defeat and the helpers (v1.114.7):

| Point | Context | Rules (order) |
|---|---|---|
| `spawn.pick` | `{id}`; `C.stop`: the first rule that sets `id` wins | fated Stand users (stands 100), Season's Cabbage (trade 200), lunar envoys (kaguya 300), a flock, a second round, a mood, a dragon (tes 400) |
| `spawn.mult` | `{mult}` on enemy HP and ATK | HARDCORE-SLIME (codes 100), Hell's difficulty (ultrakill 200) |
| `spawn.start` | `{en, d}`, after `rt.fight` exists | between (100), fate (200, 400), starrail (300), the realm's modifiers (realms 500), Gintama (510), diaries (520), kaguya (530), house rules (tes 540), codes (600), System (700), simrun (800), cabbage (900) |
| `spawn.ready` | after `playerStatuses` reset | the Eminence in Shadow's ambush (realms 100) |
| `spawn.after` | after Named Monsters, before `sig.start` | Rare Finds (100), Being X (200), raid lines and the second of February (tes 300) |
| `victory.start` | `v = {en, d, s, mult}` | signatures (100), Chainsaw Man's Blood (realms 200), kill heal (300), ULTRAKILL's style meter (400), a fight that pays twice (tes 500) |
| `victory.xp` | `v.mult` on XP | Solo Leveling's System (shadows 100) |
| `victory.kill` | after drops and Named Monsters | 100–1000: `MD.combat.rulesAt('victory.kill')` (tested) |
| `defeat.start` | `{en, reason}` | codes (100), the Analysis Report (styles 200), Zenkai (realms 300), Insight (400), Rare Finds (500), fans for a lost fight (kaguya 600), streak and tower level (tes 700) |
| `insight.gain` | `{en, n}` | Subaru's Tracksuit (rareFinds 100) |
| `player.cc` | `{god, numb}`, for `disabled()` | God Mode (starrail 100), Meltlilith's numbness (fate 200) |
| `charge.visible` | `{en, v}`; `C.stop`: `v` is the answer | NO-SAGE (codes 100), Stopped Clock (200), Made in Abyss (abyss 300), the Parody Arc (gintama 400), order announces everything (tes 500) |
| `deal.after` | `{en, dmg, source, meter}` | DPS-METER (codes 100), styles (200), your typical hit (tes 300), Jyggalag's ten parts (tes 310) |
| `heal.block`, `heal.amount` | `{v}` | No Mercy (beingx 100); Overgrowth (simrun 100) |

The points of casting (v1.114.8). `canCast`/`cast` pass `c = {id, d | info, manual}`; `applyAbility` passes
`a = {id, info, act, en, s, echo, name, tg, f, mult, dealt, sx}`:

| Point | When | Rules (order) |
|---|---|---|
| `cast.sealed` | `C.stop`, before phase and cooldown | ONE-PUNCH (codes 100) |
| `cast.block` | `C.stop`, after crowd control | the Fool's World (akashic 100), the Devourer (between 200), One Prayer (beingx 300), arms (ultrakill 400), a duel or not your turn (tes 500) |
| `cast.start` | before paying | mental pollution (codes 100), Gluttonous Form (200) |
| `cast.paid` | after the cooldown starts | Saiki (100) |
| `cast.blocked` | `C.stop`: the cast is spent, no effect | NICE TRY! (ultrakill 100), Serious Punch on a Calmed Nokotan (realms 200) |
| `cast.before`, `cast.after` | around `applyAbility` | ULTRAKILL's style and coin (100); Fate (after 200); Going Live! (after: kaguya 300), the next one's turn (after: tes 400) |
| `ability.scale` | `a.mult`; `breaksBarrier` runs it too | the Parody Arc (gintama 100) |
| `ability.mult` | `a.mult`, before the hits | the Fool's World (akashic 100), Noble Phantasm conditions (fate 200–600) |
| `ability.after` | after the hits (`a.dealt`), by tag | devour (between 100), retaliate (fate 200), lastShot (fate 300), implant (starrail 400), steal (500), death (600), flatten (herox 700), recoil (800), erase eases the Melt Virus (fate 900) |
| `stun.interrupt`, `stun.interrupted` | a stun interrupts a charge: before the log, after the tempo refund | the Melt Virus (fate 100); ULTRAKILL (100), kaguya (200) |
| `ability.selfStatus` | each self status (`a.sx`) | domain clash (jujutsu 100) |
| `focus` | Focus Analysis | the Space Between (100) |
| `autocast.decide` | `C.stop`: `c.v` is the decision | ULTRAKILL (100), Jyggalag's order (tes 200) |
| `charge.offer` | `C.stop`: calmed instead of charging | the Deer Cracker (realms 100) |
| `deal.guard` | `C.stop`: the damage is refused | Noko Shikanoko (realms 100), a duel and Numidium's denials (tes 200) |
| `step.resolve` | before death checks | Noko Shikanoko's HP floor (realms 100), the same for Numidium and Jyggalag, and the shout (tes 200) |

A realm's own combat functions live in its module: the Deer Cracker in `MD.realms.nokotan` (realms.js), X's Flattened in
`MD.heroX.flatten`/`flatNeed` (`MD.combat.flatStacks` only reads the status).

The last points (v1.114.9): `cast.cost` (`MD.combat.manaCost(id, cost)`: Equivalent Exchange, alchemy 100), `cast.pay`
(`C.stop`: paid in materials, alchemy 100), `ability.boost` (before `ability.scale`: the exchange's +50%, alchemy 100),
`zone.moved` (`{from}`: Made in Abyss's ascent, abyss 100) and `attack.erased` (the fog empties the NP gauge, fate 100).
Two for a zone's own pace (v1.116.0): `victory.rest` (`{en, t}`: the pause before the next enemy, 1 s) and `zone.rates`
(`{z, realmId, power, rest, pay}`: the same rule as an average for offline progress, duplicates and calibration, which never
fight: the pause in seconds and what a win pays); both are used by House Rules (tes 100).

**Activities.** Dungeons (100), the Infinite Tower (200), the Holy Grail War (300) and the Simulated Run (400) register with
`MD.combat.activity({ id, order, flag, absorb, fall, active, spawnPending, onVictory(en), fail(en) })`; at most one runs at a
time (each refuses to start while another runs). `MD.combat.activityNow()` is the one running or null: the next encounter
comes from it, a victory or defeat hands over to it (`absorb`: Predator absorbs first; `flag`: the key on `combat:victory`
and `combat:defeat`; `fall`: the defeat line), and zone choice, bosses, healing between fights, calibration and the Hunt
stay off while it runs. Raids are not an activity: `rt.raid` and `MD.raids` stay core.

**A dungeon's own rules (v1.116.0).** `MD.dungeons.own(id, hooks)`, registered by the realm's script; every hook is optional and
listed in the header of dungeons.js: `enter`, `room` (add to a freshly rolled room), `spawned`, `again` (true: the room is not
over), `loot`, `after` (may ask a question: `run.ask = {id, options}`), `answer`, `question` and `lines` (what the panel shows),
`event` (its own events: `dungeon: id` in `MD.data.dungeonEvents`) and `pick` (Raphael's and Ciel's answer). `bosses: [enemyId]` in
the dungeon's data replaces the realm's zone bosses as guardians. `MD.dungeons.sight()` says how many floors are read ahead
(`run.ahead`, rolled early and kept); without it nothing is rolled early, so nobody else's dice change.

**House Rules (v1.116.0).** A zone of The Elder Scrolls names its rule (`house`), a rule's numbers and texts are in
`MD.data.tesConfig`, and `MD.tes` fixes the rules of a fight when it starts (`rt.fight.tes`): the zone's own; the one you carry,
in zones of other realms; in the Dragon Break the room's (`room.rules`, two games, deeper down up to six), minus the timeline you
did not follow (`run.tl.off`) or plus both (`run.tl.both`). `TES.on(rule)` asks, `TES.mild(rule)` says whether CHIM has removed its
bad half. Zone and raid bosses run under no house rule. Two clocks make the raids last for strong builds, whose first hit would
otherwise end them: a denial of Numidium breaks only to a source it has not met, and Jyggalag loses at most a tenth per half second.

**Adding a realm's combat rule.** Find the point in the tables (or add one where the engine has none: `C.run`/`C.stop` at
the spot, a context object, a line in the table), pick an order between the neighbours, and register it at the end of the
realm's script (`realms.js` for a realm without one). Read other modules at call time (`MD.x.fn()`), so tests can stub
them. A rule must not change numbers already in the fight recording unless the change is on purpose (CLAUDE.md, Tests).
What still names realms in combat.js: `estimate` (Great Sage's odds model has one rough term per realm, which only makes
sense next to the others: teach it a new realm's rule there; `estimate(d, mult, power, { room })` knows the dungeon room it is about), `learning()` and `zenkaiHere()` (a raid's realm), and
`DEER_LOGIC` (read by `estimate`).

**Zones are saved by ID (v6).** Zones can be appended, inserted or reordered without breaking saves; runtime code
uses indices through `MD.combat` helpers (`zi()`, `kills()`, `addKills()`, `bossDone()`, `maxZone()`, `zoneOpen()`,
`nextMain()`). Main zones form the unlock chain (`frontier`); **secret zones** (`secret: [req]`, `secretHint`) sit outside
it and open by their requirements. The v5→v6 migration uses a frozen copy of the pre-v6 zone order — never edit it.

Realm order (fixed): Jura Forest (start) → KonoSuba → Overlord → Re:Zero → JoJo → further realms.
Realms unlock through requirement lists (same checker as evolution: boss, item, raid, analysis…), and the
player travels freely between unlocked realms (`MD.realms.travel`). Realm `modifiers` are interpreted in
`realms.js` (`onSpawn`). New enemy traits added in Phase 3: flee, thief, deadline, barrier, stealItem, devour;
`copy` lets Great Sage replicate a sapient enemy's skill at full analysis; `drops` lists equipment drops.

Research projects can carry `needs` (generic requirements), a UI `group`, `kind` ('minor' | 'notable' | 'keystone', constellation view), `mods` (plain stat bonuses applied by stats.js), and `repeatable: { growth, timeGrowth }`
(levels live in `sage.research.levels`). Abilities can carry a magic `tier`; enemies with `magicImmunity.maxTier`
nullify tiered abilities at or below it (`tierBonus` raises your effective tier). Other Phase 3b traits: undying,
fearAura, drain, `charge.instantDeath`.

**Tensura overhaul (v8).** Skills carry a class from the novels (`MD.data.skillClasses`: Common, Intrinsic, Extra, Magic,
Resistance, Unique, Divine Protection, Ultimate, Manas) in their `rarity` field; gear uses item grades (`MD.data.gearGrades`:
Low … God). Unique-skill tiers carry their own `cls` (Raphael and Beelzebuth are Ultimate). A tier with `consumes` merges
that ability into the unique skill (Gluttony ← Starved, Raphael ← Degenerate): the ability stays owned with
`mergedInto`, keeps applying, and is hidden from lists. Passives no longer branch: at mastery 10 they evolve
(`MD.data.skillEvolutions`) into one combined skill with the **same id** — `MD.abilities.view(id)` returns the definition
overridden by the evolved form, and every reader (stats, levels, UI) goes through it. **Skill Fusion**
(`MD.data.skillFusions`, needs Degenerate or Raphael) merges evolved/mastered passives into a new ability; ingredients get
`mergedInto` and keep working; an ingredient belongs to one fusion only (a test checks it). Since v1.88.0 there are 21, twelve of them from the later realms, with combat hooks `lowHpRegen` (regen tick), `killHealPct` (victory), `poisonPct` (enemy poison duration and damage), `basicSpell` (basic attacks share `abilityDmgPct`) and Chimera Lord's `beastLord` (stats.js, per beast species in `predator.absorbed`). Main zones can have a story `gate: [req]` (checked by `MD.combat.gateOpen`); sanitize
advances an old save's frontier past already-cleared zones so appended zones appear. Enemies can `grantOnDefeat` an ability
(Ifrit → Degenerate).

**Ability overhaul engine (v1.99.0).** Skill evolutions can have several stages: `skillEvolutions[id]` is stage 1 and its
`stages` list holds stages 2+, each overriding the one before (`MD.abilities.stageDef(id, n)`, `maxStage`, `evolutionFor`
= the next stage, optional `gate: [req]` per stage, `reachStage` for dungeon secrets). Every active skill's damage and every
passive's scaling keys are multiplied by its **class band** (`MD.data.classBands`, `MD.abilities.band(id)`, applied in
`activeInfo` and `effective`); **Relic** skills (dungeon secrets or `relic: true`) get `MD.data.relicBand` on top. Predator
absorbs any item without `noAbsorb`: `state.equipment.imprints[id] = { n, q, h }` adds a grade share of its mods
(`EQ.IMPRINT_PCT` × n × q) through `EQ.mods()`; only the strongest `EQ.imprintCap()` count. Dungeons have a third secret kind,
`abyss` (floor 200), and threat grows a quarter as fast past `dungeonRules.ABYSS_FROM`.

**Signature effects (v1.100.0).** `scripts/signatures.js` (`MD.sig`, loaded after combat.js) holds one rule per skill in `SIG[id]`
(or `'eq:<gear>'` for worn gear), each a set of optional hooks: `castMult`/`element`/`after`/`hold` for the skill's own cast
(`c.pierce = 1` ignores armour), and `start`, `incoming`, `taken`, `lethal`, `defeat`, `kill`, `charge`, `tick`, `deal`, `regen`,
`cost`, `stats` for owned skills whose passive works (Stands and Servants only while in their slot). Combat calls them at fixed
points (spawn, `hitEnemy`, `enemyAttack`, the death checks in `fightStep`, `applyAbility`, `shouldAutoCast`); per-fight scratch
lives in `rt.fight.sig[id]`. `MD.sig.text(id)` is the "✦" line in the ability card. Content of the overhaul phases (chains,
new skills, `absorbSkill` on God items, floor-200 secrets incl. the `wish` kind) is in `data/overhaul.js`, loaded after every
other data file and changing entries in place.
Rules that watch every cast use `anyCast` (multiplier; 0 wastes the cast) and `afterAny`. **Being X** (`scripts/beingx.js`,
`MD.beingX`, v1.101.0): Faith 0–100 in `state.beingX`, the Miracle (`miracleReady`/`spendMiracle`, ward in `rt.fight.miracleWard`),
Pray or Defy keyed to the life (`prestige.count:dragon.count`), and the Daily Trial (`trial()` hashes the local date over reached
realms; `onSpawn` doubles `rewardMult` and sets the Hourglass `timeLimit`; `blocksHeal` in `healPlayer`, `blocksCast` in `canCast`).
Phase 4 (v1.102.0): hooks `dodge` (from `combat.onDodge`) and `taken(c)` with `c.mult`; `deal` sees `opts.crit`. `MD.sig.NATIVE` lists
Uniques/Ultimates whose rule lives in a realm script. Shadow ranks live in `scripts/shadows.js` (`rank`, `promote`, `strikeMult`,
`monarch()`; `state.shadows.rank`, `data.shadowRanks`, `namedShadows[id].maxRank`). Eidolons: `MD.eidolons` in `scripts/starrail.js`
(`state.starrail.eid`, `data.eidolonSkills` maps skill → raid or dungeon; `dmg(id)` multiplies `sig.castMult`, `rule(id)` scales the rule).

Fate (v15): abilities with `servant: classId` live in `state.servant`; their passive and class skill (`MD.fate.mods()`) apply only while
summoned. The Noble Phantasm is released by `MD.fate.releaseNP` → `MD.combat.applyAbility` (gauge `MD.fate.np`, transient). Class
affinity (`MD.fate.affinity(def[, cls])`) multiplies damage in `hitEnemy`/`enemyAttack` and in `estimate`. Grail Draft (v1.78.0): while a
draft run exists, `MD.fate.servant()` is the Servant you sent (owned or borrowed, no `state.abilities` record needed) and
`MD.fate.drafted(id)` fixes its power (`grailDraftConfig.power`, ascension 0); `passiveActive` treats a Servant as active iff it is
`fate.servant()`. Synergies may carry `mods` and
upgrades/passives may use any stat key (generic fallback in stats.js). Upgrades with `realm` stay hidden until their material is in
`state.items`.

Phase 5: `MD.resources.add(res, amount, src)` tags ongoing income (combat, duplicates, analysis) into a transient 60-second
window in game time; `MD.resources.income()` = exact passive + measured sources, shown in the header. Offline application
sets `MD.resources.untracked`. Achievements are checked every 2 s by `MD.achievements.tick` and once quietly on boot.

Phase 4c (Tempest): building effects and party auras enter stats through `MD.tempest.mods()`; assist skills run from
`MD.combat.fightStep` via `MD.tempest.combatTick()` (cooldowns in `MD.tempest.cds`, transient) using the normal damage/status
helpers (`addEnemyStatus`, `addPlayerStatus`); `MD.tempest.assistDps()` feeds the odds model. The background canvas
(`#bg-canvas`, z-index 0 under `#app`) reads only the unique-skill tier and settings.

Phase 4b (Reincarnation): `MD.prestige.reincarnate()` is the only reset path besides a new game; it refunds species/node EP
(claims stay one-time across lives) and emits `state:loaded`. Loadout size comes from `MD.evolution.slotCount()` everywhere.
Ciel makes `MD.evolution.stacks()` true for every ability with two owned branches. Abilities acquired while a climb is active
get `temp:'tower'`; `MD.tower.endTemp()` removes them and restores their sources' analysis/absorb counts from the climb snapshot.

Phase 4a (Tower): works like dungeons — while `state.tower.climb` is set, `nextEncounter` calls `MD.tower.spawnPending()`
(enemy + floor rules applied to the spawned enemy: speedMult, extraRegen, timeLimit, fog, armour/HP/ATK), victory/defeat go
to `MD.tower.onVictory/fail`, the resting heal is off, realm modifiers do not apply. Player-side rules enter stats through
`MD.tower.mods()`. `MD.equipment.costOf(id)` is the only place recipe costs are read (research can change them);
`MD.equipment.maxLevel()` replaces the old constant.

Dungeon secrets: `MD.dungeons.claimSecret(id, floor)` runs from `advance()` after milestones; claimed flag `dungeons.milestones[id + ':secret']`.

Phase 3e (Dungeons): while `state.dungeons.run` is set, combat's `nextEncounter` asks `MD.dungeons.spawnPending()` for the
chosen room's enemy, victory/defeat are routed to `MD.dungeons.onVictory/fail`, the resting heal is off, and an idle phase
`'dungeon'` waits for the next room choice. Boon modifiers enter stats through `MD.dungeons.mods()`. Offline time calls
`MD.dungeons.pause()` (no progress; the fight restarts).

Phase 3d (JoJo): abilities with `stand: true` live in their own slot (`state.stand`), never in the loadout; their passive
applies only while summoned, `standPowerPct` scales them. Trait `standUser` halves damage and hides charges unless a Stand is
summoned (`MD.combat.standHidden`). Status `timeStop` (enemy: cannot act, +50% damage taken, interrupts; player: cannot act).
`charge.timeStop` freezes the player unless interrupted or The World is summoned. Raid gear re-rolls quality on repeat clears
(`MD.raids.REPEAT_GEAR_CHANCE`) and via `MD.equipment.reforge` (the raid's materials).

Phase 3c (Re:Zero) adds the realm modifier `learning` (also active in Re:Zero raids): telegraphs are hidden below 50%
analysis, defeats give triple analysis, and each defeat by an enemy grants **Insight** against it (`MD.combat.insight()`:
+6% damage dealt and −6% damage taken per point, cap 5, Adaptive Memory +3, White Whale's Horn +2 bonus).
New traits: `unseen` (charges hidden below 75% analysis unless Spirit Sight; cannot be dodged), `curse {chance, limit}`
(stacking marks that kill at the limit; Curse Ward raises it, Curse Cleansing makes marks expire), `possession {times, hpPct}`
(reforms in a new body unless fully analysed), `charge.erase` (wipes buffs, mana and cooldowns on hit). New statuses:
`blind` (50% miss) and the player stat `playerEvasion` (cap 40%). `drops` may now list materials (`{ item, chance, n }`) and abilities (`{ ability, chance }`). Since v1.84.0 every drop goes through `MD.equipment.luckRoll(base, luck)`: chance × 2^(luck/50), uncapped, the whole part as extra copies, a failed roll rerolled with `luckReroll(luck)`; `rollDrops` also rolls a jackpot (`jackpotChance(luck)`: every drop ×10 and the enemy's max absorb haul ×10). `stealRare` uses `luckRoll` too. Since v1.85.0 `rollDrops` also calls `MD.rareFinds.onKill` (regular kills only: no bosses, raids, Tower or Grail War); `rollDrops(def, { plain: true })` skips jackpots and Rare Finds (Turbo Granny's extra rolls). Combat asks `MD.rareFinds` for `immortal()`, `ainzSave()`, `josephDodge()`, `dmgMult()`, `takenMult()`, `onSpawn()`, `onCrit()`, `onDefeat()` and `insightGain()`; `prestige.reincarnate(force, soulMult)` takes the Bumper's Soul multiplier; the game loop speeds up by `rareFinds.speed()` (Coffee Jelly). Since v1.86.0 `combat.spawn` calls `MD.loot.onSpawn` (Named Monsters), the fight step `MD.loot.fleeCheck`, `victory` passes `{ mult }` to `rollDrops` and calls `MD.loot.onVictory` (chests, Zone Trophies); `rollDrops` records every item/gear roll in the Loot Ledger (`MD.loot.record`); `predator.absorb` asks `MD.loot.pristineFrom`; `equipment.craft` spends pristine materials as a forge-style quality bonus.
`MD.combat.chargeVisible(en)` decides whether a charge is shown/logged and whether auto-cast reacts to it.

Raids (`data/raids.js`) are ordered phases of waves, run by `raids.js` on top of the normal combat engine
(`rt.raid`). Raid-exclusive rewards must have no other source — a test enforces this.

## 8. Save architecture

**Save slots:** 3 games side by side. The active slot is `localStorage['md_slot']` (default 1); slot 1 uses `md_save`, slot n
`md_save_s<n>`, each with its own `_backup`; `md_slots_meta` keeps a summary per slot for the list. Switching saves, blocks
further saves from the page (`saveManager.switching`) and reloads, so boot runs normally for the other slot.
The active slot's key holds `{v, t, data}` JSON. Before each write, the previous good save is
copied to its backup key. Loading tries main → backup → fresh game; a save that fails to parse is
preserved in `md_save_corrupt` (time in `md_save_corrupt_at`) and the player is told; Settings can restore, export, download or delete it.
Anything in `sanitize` that needs live-state helpers must point `MD.state` at the save being sanitised first (it is undefined at boot). Export is base64 of the JSON; import validates,
migrates, sanitises, then replaces the state. Reset requires typing a confirmation word.

## 9. Development sequence

Phases 0–5 are done (architecture → playable core → progression → realms → Tower/prestige/Tempest → polish). Since then,
content arrives in batches: one branch per batch, each realm one data file plus engine hooks only for genuinely new rules
(`MD.realms.has(ruleId)` in stats.js / combat.js, new traits in `hitEnemy` / `fightStep` / `estimate`). CHECKPOINT.md holds the
status and the open ideas, CLAUDE.md the standing rules and the new-realm checklist, CHANGELOG.md the version history and feature log.

/* state.js — the game-state schema, defaults, sanitising and migrations.
   MD.state is the only live game state. Schema documented in ARCHITECTURE.md §2. */
(function (MD) {
  'use strict';

  const SAVE_VERSION = 31;

  function createState() {
    const now = Date.now();
    return {
      version: SAVE_VERSION,
      meta: { created: now, lastSave: now, lastTick: now, playtime: 0 },
      // Reduce motion follows the system setting for new games
      settings: { autosaveSec: 30, numberFormat: 'suffix', showOffline: true, reduceMotion: typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, animatedBg: true, bgFlash: true, handForge: true, supplyAsk: true, labUnlocked: false, experimental: false, codes: {}, pathTheme: 'follow', cloud: { auto: false, last: 0, email: '' }, avatar: { kind: 'emblem', id: 'slime', data: '' } },
      player: { name: 'Nameless Slime', species: 'slime', level: 1, xp: 0, hp: 50, mana: 20 },
      resources: { essence: 0, research: 0, evoPoints: 0, fragments: 0, prestige: 0 },
      items: {},
      upgrades: {},
      abilities: {
        predator: { level: 1, mastery: 0, uses: 0, acquired: now },
        greatSage: { level: 1, mastery: 0, uses: 0, acquired: now }
      },
      loadout: [null, null, null],
      stand: null,                                   // v9: the Stand slot (JoJo), separate from the loadout
      servant: null,                                 // v15: the Servant slot (Fate)
      fate: { seals: 3, sealT: 0, used: 0, install: null },
      melt: { heart: 0, bosses: 0 },
      beingX: { faith: 0, miracle: false, choice: null, life: null }, // v1.101.0 Being X: Faith, the Miracle, Pray or Defy
      starrail: { path: null, breaks: 0, ice: 0, cocoonAt: null, cocoons: 0, eid: {} },
      between: { copies: {}, devouredBack: 0, bestDevour: 0, allBack: false, raceWon: 0, raceLost: 0, echoesSeen: {}, epilogue: false }, // v1.83.0 The Space Between (default-filled, kept)  // v1.81.0 Honkai: Star Rail: walked Path, Weakness Breaks (default-filled, kept)  // v1.80.0 Meltlilith's heart (default-filled, kept on reincarnation)
      grailWar: { run: null, titles: 0, matches: 0, best: 0, blessing: 0, reroll: null, auto: { enter: false, seals: false, ledger: false, reserve: 20, period: -1, warned: -1 }, draft: { titles: 0, matches: 0, best: 0, flawless: 0, allAvenger: 0 }, draftReroll: null },  // v17: Holy Grail War Tournament (v18: shop)
      kitchen: { meal: null, cooked: 0, disasters: 0, book: {} },  // v18: Shion's Kitchen
      system: { awakened: false, xp: 0, level: 1, points: 0, alloc: {}, respecDay: '', seen: { kills: 0, boss: 0, absorbs: 0 }, daily: { day: '', quests: [], done: false, streak: 0, best: 0, total: 0 }, penalty: null, job: null, jobReady: false, jobQuest: null, hidden: {}, title: null, counters: {} }, // v1.104.0 the System (code PLAYER; default-filled, kept)
      styles: { report: null, forecast: null, ranks: {}, badges: {}, last: null, mask: { next: 0, offer: null, until: 0, active: null, activeUntil: 0 }, exploits: 0 }, // v1.105.0 style features (default-filled, kept)
      fps: { cleared: {}, best: {}, runs: 0, kills: 0, all: false }, // v1.106.0 Demon Purge (default-filled, kept)
      dash: { best: 0, runs: 0, eaten: 0, total: 0, day: '', units: 0, fakeDay: '', found: false, last: null }, // v1.114.0 Slime Dash (default-filled, kept)
      mgs: { records: {}, telepathy: true, masayuki: 0, explosion: -1 }, // v1.112.0 minigame skills
      utility: { bank: 0, gospel: true, mitsugoshi: true, keep: 0.5, autoBreed: false, eggDay: '', polishDay: '', vault: null, trail: null }, // v1.111.0 utility skills (default-filled, kept)
      simrun: { run: null, records: {}, week: 0, weekly: false, runs: 0, all: false, last: null, unlocked: 1, day: '' }, // v1.107.0 Simulated Run (default-filled, kept)
      cards: { auto: true, deck: [], back: 'slime', backs: {}, daily: { day: '', n: 0 }, duel: { wins: 0, losses: 0, beat: {} }, draft: { runs: 0, best: 0, clears: 0 }, conquest: { wins: 0, losses: 0, draws: 0, sweeps: 0 }, gamble: { hlBest: 0, hlWins: 0, bjHands: 0, tricks: 0, staked: 0, paid: 0 }, game: null },  // v1.103.0 Great Sage's Card Table (default-filled, kept)
      arrow: { attempts: 0, awakened: 0, rejections: 0, streak: 0, rejectedUntil: 0 },  // v19: Stand Arrow
      tarot: { readings: 0, progress: {}, fated: {}, last: [] },  // v19: Avdol's tarot readings
      trust: { value: 0, best: 0, gained: 0 },  // v21: To Be Hero X
      ascension: {},  // v24: Masterwork Servants { servantId: stage }
      pups: { list: [], pack: [], litter: null, bred: 0, nextId: 1, nameI: 0 },  // v25: Ranga's Pups
      loops: { best: {}, run: null, solved: 0, deaths: 0 },                    // v25: Return by Death Loops
      tech: { done: {}, active: [] },                                         // v26: Technology tree
      shadows: { soldiers: 0, named: {}, extracted: 0, failed: 0, rank: {} },          // Solo Leveling: the Shadow Army (default-filled)
      senshi: { eaten: {}, wins: 0, meal: null, meals: 0 },                  // Delicious in Dungeon: Senshi's cooking (default-filled)
      jujutsu: { fingers: 0 },                                                // Jujutsu Kaisen: Sukuna's fingers eaten (default-filled)
      saiki: { attention: 0, noticed: 0, quietWins: 0 },
      ultrakill: { style: 0, bestRank: 0, darbyDry: 0, pranks: {}, minos: false, variants: {}, mode: {}, lastCast: '', repeat: 0, bloodSpent: 0, flags: {}, difficulty: 'standard', umdBosses: 0, fishLog: {}, raw: 0, cooked: 0, cookedEver: 0, eaten: 0, fishing: 0, autoFish: false }, // ULTRAKILL (default-filled, kept)
      arm: null,  // ULTRAKILL: the arm slot (Feedbacker / Knuckleblaster)                      // Saiki K.: Keep a Low Profile (default-filled)
      abyss: { level: 0, until: 0, ascents: 0, worst: 0, deepest: 0 },        // Made in Abyss: the strain of ascending (default-filled)
      quartet: { fullWins: 0 },                                               // Isekai Quartet: wins with all four worlds in the loadout (default-filled)
      alchemy: { exchanges: 0, stone: 0, paid: {}, pick: '', locked: {} },   // Fullmetal Alchemist: Equivalent Exchange record (default-filled)
      gintama: { arc: 'comedy', left: 12, episodes: 0 },                     // Gintama: Genre Shift (default-filled)
      kaguya: { fans: 0, best: 0, hype: 0, encore: 0, encores: 0, comebacks: 0, happy: false }, // Cosmic Princess Kaguya!: Going Live! (default-filled)
      tes: { sign: null, crime: 0, visits: 0, streak: 0, bestStreak: 0, gate: 0, gatePay: 1, souls: 0, dragons: 0, mood: 0, spire: 0, energy: { day: 0, n: 0 }, totem: { held: null, given: {}, ready: 0 }, releases: 1, names: {}, alias: null, insist: 0, finished: {}, carry: null, chim: null, scroll: true, wabbajack: {}, job: false, waited: false }, // The Elder Scrolls: House Rules (default-filled; scripts/elderscrolls.js)
      shield: { counters: 0, best: 0 },                                       // Shield Hero: shield counters (default-filled)
      diaries: { wins: {} },                                                  // The Slime Diaries: wins per season (default-filled)
      challenge: { bosses: {}, raids: {} },                                   // challenge codes: bosses/raid bosses defeated while each was on
      zenkai: { stacks: 0, best: 0 },                                         // v27: Dragon Ball's Zenkai
      heroAssoc: { points: 0, best: 0 },                                      // v28: One Punch Man's Hero Association
      walpurgis: { period: -1, sessions: 0, favour: {}, current: null, log: [], duels: {} },  // v23: Walpurgis Banquet
      cabbage: { checked: -1, caught: 0, seasons: 0, lastSeason: -1, consolation: 0 },  // v22: Cabbage Season
      caravans: { list: [], log: [], trips: 0, earned: 0, ambushed: 0, nextId: 1 },  // v22: Trade Caravans
      akashic: { seals: 0, sealedHits: 0, fizzles: 0 },  // v1.74.0: the Fool's World (default-filled, kept)
      army: { units: {}, missions: [], log: [], done: 0, routed: 0, earned: 0, nextId: 1 },  // v1.65.0: the Tempest Army (default-filled, kept)
      tourism: { visitors: 0, earned: 0, tournaments: 0, wins: 0, champions: 0, best: 0, lastFest: -1, log: [] },  // v1.66.0: tourism and the Founder's Festival (kept)
      labyrinth: { floors: [], masters: {}, adventurers: 0, earned: 0 },  // v1.67.0: Ramiris' Labyrinth under Tempest (kept)
      diplomacy: { treaties: {} },  // v1.68.0: treaties with Blumund, Dwargon, Eurazania (kept)
      hero: null,  // v21: the Hero slot
      den: { patience: 20, patienceAt: 0, hands: 0, won: 0, lost: 0, streak: 0, best: 0, caught: 0, hand: null, dolls: {}, matches: 0, match: null,  // v20: Gamblers' Den
        games: { cat: { won: 0, lost: 0, caught: 0, bet: null }, coin: { won: 0, lost: 0, game: null }, rps: { purse: 12, purseAt: 0, won: 0, lost: 0, draws: 0, saves: 0, streak: 0, best: 0 }, fmega: { won: 0, lost: 0 }, baseball: { won: 0, lost: 0, game: null } },  // v1.70.0: more Den games
        week: { id: -1, points: 0, rps: 0, claimed: 0, best: 0, history: [] }, bought: {} },  // v1.71.0: High-Roller Night, counter flags
      ciel: { rooms: true, risk: 'balanced', dungeon: { on: false, id: null, target: 0 }, raid: { on: false, id: null }, log: [], stats: { runs: 0, raids: 0 } }, // v16         // v15: Command Seals
      autoCast: {},
      predator: { level: 1, xp: 0, autoAbsorb: true, absorbed: {} },
      sage: { level: 1, xp: 0, analysis: {}, research: { slots: [], queue: [], done: {}, levels: {} } },
      realm: {
        current: 'jura', zone: 'sealedCave', unlocked: { jura: true },
        progress: { jura: { frontier: 'sealedCave', zoneKills: {}, bossesDefeated: {}, lastZone: 'sealedCave' } }
      },
      combat: { autoAdvance: true, autoBoss: true, autoAttack: true, calib: {}, hunt: {} },   // hunt: { 'realm:zoneId': enemyId } (Scent Tracking)
      stats: { kills: 0, deaths: 0, absorbs: 0, essenceEarned: 0, killsBy: {}, tempo: 0, spellCasts: 0, basicHits: 0,
        deathsBy: {}, bossKills: 0, crits: 0, raidClears: 0, luckSaves: 0, luckJackpots: 0, bestHit: { dmg: 0, source: '', enemy: '', t: 0 }, realmTime: {}, realmsReached: {} }, // realmsReached (v1.98.0): realms reached in any life (spoiler checks) // v1.51.0 Statistics page (default-filled)
      presets: [],   // loadout presets (presets.js)
      rareFinds: { have: {}, found: {}, eaten: {}, balls: {}, stoneUntil: 0, wishes: {}, nagged: 0, spells: {}, mimics: 0, dents: 0, ainzDay: '', atomic: { kills: 0, ready: false, used: 0 }, sukuna: 0, bento: { buffUntil: 0, poisonUntil: 0 }, jellyUntil: 0, ambushes: 0, conquered: {}, hunterNext: 0, hunters: 0, ahas: 0 }, // v1.85.0 Rare Finds (kept through every reset)
      loot: { named: { streak: 0, caught: 0, escaped: 0, best: 0 }, chests: { opened: 0, mimics: 0, tiers: {} }, zoneKills: {}, trophies: {}, ledger: {}, pristine: {}, pristineUsed: 0 }, // v1.86.0 (kept through every reset)
      rift: { week: -1, best: 0, bestEver: 0, runs: 0, shards: 0, totalShards: 0, bought: {}, history: [] }, // v1.53.0 Multiverse Rift
      dragon: { count: 0, factors: 0, totalFactors: 0, tree: {}, souls0: 0, lives0: 0, auto: { on: false, target: 100 }, best: {} }, // v1.52.0 True Dragon Ascension (state.ascension = Servant ascension)
      evolution: { species: 0, uniques: { greatSage: 0, predator: 0 }, nodes: {}, ranks: {}, paths: { primary: null, secondary: null, until: 0, changes: 0, v: 0 }, branches: {}, branchOwned: {}, branchSpent: {}, synergies: {}, claimed: {}, respecs: 0, branchRespecs: 0 },
      automation: { autoBuy: {}, autoSynth: true, autoModes: true, autoKeys: true },
      equipment: { owned: {}, equipped: {}, traits: {}, recipes: {}, imprints: {} },
      raids: { cleared: {}, best: {}, inProgress: null },
      expeditions: { slots: [] },
      guild: { quests: [], rank: 0, completed: 0, refreshAt: 0 },
      flags: {},
      insight: {},
      dungeons: { best: {}, milestones: {}, runs: 0, runsBy: {}, run: null },  // v10; runsBy (v1.98.0): runs per dungeon, counted from then on
      tower: { best: 0, climbs: 0, climb: null, autoRetry: true },  // v11
      achievements: { done: {}, title: null, raidsEver: {}, captain: { corrected: false, savvy: 0, rum: 0, compass: false, wanted: {} } },  // v14; captain: v1.113.0 (filled by default)
      tempest: { buildings: {}, allies: {}, party: [], posts: {}, potionT: 0, festivals: 0 },  // v13: the town of Tempest and named allies
      prestige: { count: 0, totalSouls: 0, tree: {}, lifeEssence0: 0, best: {} },  // v12: reincarnation (souls live in resources.prestige)
      log: []
    };
  }

  /** Fill missing keys from defaults (recursively for plain objects). Keeps extra keys in maps. */
  function fillDefaults(target, defaults) {
    for (const k in defaults) {
      const d = defaults[k];
      if (!(k in target) || target[k] === undefined || target[k] === null && d !== null) {
        target[k] = MD.deepClone(d === undefined ? null : d);
      } else if (d && typeof d === 'object' && !Array.isArray(d) && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        fillDefaults(target[k], d);
      }
    }
    return target;
  }

  /** Replace every non-finite or negative number in the tree with 0. Returns count of fixes. */
  function scrubNumbers(obj) {
    let fixes = 0;
    (function walk(o) {
      for (const k in o) {
        const v = o[k];
        if (typeof v === 'number') {
          if (!isFinite(v) || v < 0) { o[k] = 0; fixes++; }
        } else if (v && typeof v === 'object') walk(v);
      }
    })(obj);
    return fixes;
  }

  /** Bring any (possibly old or damaged) state object up to the current schema. */
  function sanitize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Save data is not an object');
    const st = migrate(raw);
    fillDefaults(st, createState());
    const packWolf = st.pups && st.pups.litter ? [st.pups.litter.a === -1, st.pups.litter.b === -1] : null; // parent −1 = a wolf of Ranga's pack
    scrubNumbers(st);
    if (packWolf) { if (packWolf[0]) st.pups.litter.a = -1; if (packWolf[1]) st.pups.litter.b = -1; }

    // Structural guards
    if (!Array.isArray(st.loadout)) st.loadout = [null, null, null];
    const ev = st.evolution;
    ev.species = MD.num.clamp(Math.floor(ev.species), 0, MD.data.species.length - 1);
    for (const k in ev.uniques) ev.uniques[k] = MD.num.clamp(Math.floor(ev.uniques[k]), 0, MD.data.uniques[k].length - 1);
    for (const k in ev.nodes) if (!MD.data.archetypes[k]) delete ev.nodes[k]; else ev.nodes[k] = MD.num.clamp(Math.floor(ev.nodes[k]), 0, 5);
    // Attuned Paths (v1.75.0): ranks per track; an older save puts its two strongest tracks on the paths once
    if (!ev.ranks || typeof ev.ranks !== 'object') ev.ranks = {};
    for (const k in ev.ranks) if (!MD.data.archetypes[k]) delete ev.ranks[k]; else ev.ranks[k] = MD.num.clamp(Math.floor(ev.ranks[k]) || 0, 0, MD.data.archetypeConfig.rankMax);
    { const P = ev.paths && typeof ev.paths === 'object' ? ev.paths : (ev.paths = {});
      for (const w of ['primary', 'secondary']) if (P[w] != null && !MD.data.archetypes[P[w]]) P[w] = null;
      if (P.primary && P.primary === P.secondary) P.secondary = null;
      P.until = Number(P.until) || 0; P.changes = Math.max(0, Math.floor(Number(P.changes) || 0));
      if (!(P.v >= 1)) { const tr = Object.keys(ev.nodes).filter(k => ev.nodes[k] > 0).sort((a, b) => ev.nodes[b] - ev.nodes[a]);
        if (!P.primary) P.primary = tr[0] || null; if (!P.secondary) P.secondary = tr.find(k => k !== P.primary) || null;
        if (!st.stats.basicHits) st.stats.basicHits = Math.floor(2 * (st.stats.kills || 0)); // Brawler attunement, estimated for older saves
        P.v = 1; } }
    for (const k in ev.branchOwned) {
      const b = MD.data.branches[k];
      ev.branchOwned[k] = Array.isArray(ev.branchOwned[k]) && b ? ev.branchOwned[k].filter((id, i, arr) => b.some(x => x.id === id) && arr.indexOf(id) === i).slice(0, 2) : [];
      if (!ev.branchOwned[k].length || !st.abilities[k]) { delete ev.branchOwned[k]; delete ev.branchSpent[k]; }
    }
    for (const k in ev.branches) { if (!(ev.branchOwned[k] || []).includes(ev.branches[k])) delete ev.branches[k]; }
    for (const k in ev.branchOwned) if (!ev.branches[k]) ev.branches[k] = ev.branchOwned[k][0];
    for (const k in ev.synergies) if (!MD.data.synergies[k]) delete ev.synergies[k];
    const slots = 3 + (ev.species >= 2 ? 1 : 0) + (st.prestige && st.prestige.tree && st.prestige.tree.extraSlot ? 1 : 0);
    while (st.loadout.length < slots) st.loadout.push(null);
    st.loadout.length = slots;
    { const dg = st.dungeons, run = dg.run;
      for (const k in dg.best) if (!MD.data.dungeons[k]) delete dg.best[k];
      if (!dg.runsBy || typeof dg.runsBy !== 'object') dg.runsBy = {};
      if (!st.stats.realmsReached || typeof st.stats.realmsReached !== 'object') st.stats.realmsReached = {};
      if (MD.realms && MD.realms.noteReached) MD.realms.noteReached(true, st);
      for (const k in dg.runsBy) if (!MD.data.dungeons[k] || !(dg.runsBy[k] >= 0)) delete dg.runsBy[k];
      if (run && (typeof run !== 'object' || !MD.data.dungeons[run.id] || !(run.floor >= 1))) dg.run = null;
      else if (run) {
        run.floor = Math.floor(run.floor); run.boons = (Array.isArray(run.boons) ? run.boons : []).filter(b => MD.data.boons[b]);
        run.satchel = run.satchel && typeof run.satchel === 'object' ? run.satchel : { essence: 0, fragments: 0, items: {} };
        run.satchel.items = run.satchel.items || {}; for (const k in run.satchel.items) if (!MD.data.items[k]) delete run.satchel.items[k];
        if (!Array.isArray(run.choices)) run.choices = [];
        const roomOk = c => c && c.type && (!c.enemy || MD.data.enemies[c.enemy]) && (!c.event || MD.data.dungeonEvents[c.event]);
        run.choices = run.choices.filter(roomOk);
        if (run.ahead) { const ah = run.ahead; delete run.ahead; // floors read in advance
          if (typeof ah === 'object') for (const k in ah) if (+k > run.floor && Array.isArray(ah[k]) && ah[k].length && ah[k].every(roomOk)) (run.ahead = run.ahead || {})[k] = ah[k]; }
        if (run.ask && !(typeof run.ask.id === 'string' && Array.isArray(run.ask.options) && run.ask.options.length && run.ask.options.every(o => typeof o === 'string'))) delete run.ask; // a dungeon's own question
        if (run.room && (!run.room.enemy || !MD.data.enemies[run.room.enemy])) run.room = null;
        if (run.boonChoice && !Array.isArray(run.boonChoice)) run.boonChoice = null;
        if (run.event && !MD.data.dungeonEvents[run.event]) run.event = null;
      } }
    { const tp = st.tempest;
      for (const k in tp.buildings) if (!MD.data.buildings[k]) delete tp.buildings[k]; else tp.buildings[k] = MD.num.clamp(Math.floor(tp.buildings[k]), 0, MD.data.buildings[k].max);
      for (const k in tp.allies) if (!MD.data.allies[k]) delete tp.allies[k]; else fillDefaults(tp.allies[k], { kills: 0, evo: 0, sleepUntil: 0 });
      if (!Array.isArray(tp.party)) tp.party = [];
      tp.party = tp.party.filter((id, i, a) => tp.allies[id] && a.indexOf(id) === i);
      for (const b in tp.posts) if (!MD.data.buildings[b] || !tp.allies[tp.posts[b]] || tp.party.indexOf(tp.posts[b]) >= 0) delete tp.posts[b]; }
    { const ac = st.achievements; { const c = ac.captain; c.corrected = c.corrected === true; c.compass = c.compass === true; c.savvy = Math.max(0, Math.floor(Number(c.savvy) || 0)); c.rum = Math.max(0, Math.floor(Number(c.rum) || 0)); if (!c.wanted || typeof c.wanted !== 'object' || Array.isArray(c.wanted)) c.wanted = {}; for (const k in c.wanted) if (!MD.data.abilities[k] || !isFinite(c.wanted[k])) delete c.wanted[k]; }
      for (const k in ac.done) if (!MD.data.achievements[k]) delete ac.done[k]; if (ac.title && !(ac.done[ac.title] && MD.data.achievements[ac.title].title)) ac.title = null; for (const k in ac.raidsEver) if (!MD.data.raids[k]) delete ac.raidsEver[k]; }
    for (const k in st.prestige.tree) if (!MD.data.soulTree[k]) delete st.prestige.tree[k]; else st.prestige.tree[k] = MD.num.clamp(Math.floor(st.prestige.tree[k]), 0, MD.data.soulTree[k].max);
    { const tw = st.tower; tw.best = Math.max(0, Math.floor(tw.best)); if (tw.climb && !(tw.climb.floor >= 1)) tw.climb = null; else if (tw.climb) { tw.climb.floor = Math.floor(tw.climb.floor); if (tw.climb.rift && !(tw.climb.week >= 0)) tw.climb = null;
      if (tw.climb) { const c = tw.climb; if (c.event && !(MD.data.towerEvents[c.event.id] && isFinite(c.event.at))) c.event = null; if (!Array.isArray(c.buffs)) c.buffs = []; c.buffs = c.buffs.filter(b => b && b.dmgPct > 0).map(b => ({ dmgPct: b.dmgPct, until: b.until == null ? Infinity : +b.until })); if (c.curse && !(c.curse.atk > 0 && c.curse.until >= 1)) c.curse = null; } }
      if (!Array.isArray(st.rift.history)) st.rift.history = []; st.rift.history = st.rift.history.filter(h => h && h.week >= 0 && h.best >= 0).slice(0, 8);
      // Tower-borrowed abilities never outlive the climb (e.g. a save from mid-climb that lost its climb)
      if (!tw.climb) for (const id in st.abilities) if (st.abilities[id] && st.abilities[id].temp === 'tower') { delete st.abilities[id]; if (st.stand === id) st.stand = null; if (st.servant === id) st.servant = null; } }
    if (st.servant && !(st.abilities[st.servant] && MD.data.abilities[st.servant] && MD.data.abilities[st.servant].servant)) st.servant = null;
    { const c = st.ciel; if (!MD.data.dungeons[c.dungeon.id]) c.dungeon.id = null; if (!MD.data.raids[c.raid.id]) c.raid.id = null; if (!MD.ciel.RISK[c.risk]) c.risk = 'balanced';
      c.dungeon.target = Math.max(0, Math.floor(c.dungeon.target) || 0); if (!Array.isArray(c.log)) c.log = []; c.log = c.log.slice(0, 30); }
    { const P = st.pups, T = MD.data.pupTraits, seen = new Set();
      if (!Array.isArray(P.list)) P.list = [];
      P.list = P.list.filter(p => p && typeof p === 'object' && p.id > 0 && !seen.has(p.id) && seen.add(p.id)).slice(0, MD.data.pupConfig.kennel);
      for (const p of P.list) { p.id = Math.floor(p.id); p.name = String(p.name || 'Pup').slice(0, 24); p.traits = (Array.isArray(p.traits) ? p.traits : []).filter(t => T[t]).slice(0, MD.data.pupConfig.maxTraits);
        p.level = MD.num.clamp(Math.floor(+p.level || 1), 1, MD.data.pupConfig.maxLevel); p.xp = Math.max(0, +p.xp || 0); p.gen = Math.max(1, Math.floor(+p.gen || 1)); }
      P.pack = (Array.isArray(P.pack) ? P.pack : []).map(Number).filter((id, i, a) => P.list.some(p => p.id === id) && a.indexOf(id) === i).slice(0, MD.data.pupConfig.packSizeTempest);
      P.nextId = Math.max(P.nextId || 1, 1 + P.list.reduce((m, p) => Math.max(m, p.id), 0));
      if (P.litter && !(typeof P.litter === 'object' && P.litter.end > 0)) P.litter = null; }
    st.zenkai.stacks = MD.num.clamp(Math.floor(+st.zenkai.stacks || 0), 0, MD.data.zenkaiConfig.max); st.zenkai.best = Math.max(st.zenkai.best || 0, st.zenkai.stacks);
    { const T = st.tech, N = MD.data.techNodes; if (!T.done || typeof T.done !== 'object') T.done = {};
      for (const k in T.done) if (!N[k]) delete T.done[k]; else T.done[k] = true;
      T.active = (Array.isArray(T.active) ? T.active : []).filter((a, i, arr) => a && N[a.id] && !T.done[a.id] && +a.end > 0 && arr.findIndex(b => b && b.id === a.id) === i).slice(0, 2); }
    { const L = st.loops; if (!L.best || typeof L.best !== 'object') L.best = {};
      for (const k in L.best) if (!MD.data.loopScenarios[k]) delete L.best[k]; else L.best[k] = MD.num.clamp(Math.floor(+L.best[k] || 0), 0, 3);
      if (L.run && !(typeof L.run === 'object' && MD.data.loopScenarios[L.run.id])) L.run = null; }
    { const a = st.ascension, mx = MD.fate ? MD.fate.maxAsc(st) : MD.data.ascensionConfig.max + 1; for (const k in a) if (!(MD.data.abilities[k] && MD.data.abilities[k].servant && st.abilities[k])) delete a[k]; else a[k] = MD.num.clamp(Math.floor(+a[k] || 0), 0, mx); }
    { const w = st.walpurgis, L = MD.data.demonLords, T = MD.data.walpurgisTopics, cfg = MD.data.walpurgisConfig;
      for (const k in w.favour) if (!L[k]) delete w.favour[k]; else w.favour[k] = MD.num.clamp(Math.round(+w.favour[k] || 0), cfg.min + 100, cfg.max + 100);
      w.sessions = Math.max(0, Math.floor(+w.sessions || 0)); w.period = isFinite(+w.period) ? Math.floor(+w.period) : -1;
      const c = w.current; if (c && !(Array.isArray(c.topics) && c.topics.length && c.topics.every(t => T[t]) && c.idx >= 0 && c.idx < c.topics.length && Array.isArray(c.picks))) w.current = null;
      if (!Array.isArray(w.log)) w.log = [];
      for (const k in w.duels) if (!MD.data.duels[k]) delete w.duels[k]; else w.duels[k] = MD.num.clamp(Math.floor(+w.duels[k] || 0), 0, 1e4); }
    { const cb = st.cabbage; for (const k of ['caught', 'seasons', 'consolation']) cb[k] = Math.max(0, Math.floor(+cb[k] || 0));
      cb.checked = isFinite(+cb.checked) ? Math.floor(+cb.checked) : -1; cb.lastSeason = isFinite(+cb.lastSeason) ? Math.floor(+cb.lastSeason) : -1;
      const cv = st.caravans, R = MD.data.caravanRoutes, G = MD.data.tradeGoods;
      cv.list = (Array.isArray(cv.list) ? cv.list : []).filter(c => c && R[c.dest] && G[c.cargo] && (!c.ret || G[c.ret]) && (!c.escort || MD.data.escorts[c.escort]) && c.qty >= 1 && isFinite(c.end) && isFinite(c.start)).slice(0, 5);
      cv.log = (Array.isArray(cv.log) ? cv.log : []).filter(e => e && R[e.dest] && G[e.cargo]).slice(0, MD.data.caravanConfig.logSize);
      for (const k of ['trips', 'earned', 'ambushed']) cv[k] = Math.max(0, +cv[k] || 0);
      cv.nextId = Math.max(1, Math.floor(+cv.nextId || 1), ...cv.list.map(c => (c.id || 0) + 1)); }
    { const ar = st.army, AU = MD.data.armyUnits, RL = MD.data.realms;
      for (const k in ar.units) { const u = ar.units[k]; if (!AU[k] || !u || typeof u !== 'object') delete ar.units[k]; else for (const f of ['xp', 'missions', 'routs']) u[f] = Math.max(0, +u[f] || 0); }
      ar.missions = (Array.isArray(ar.missions) ? ar.missions : []).filter((m, i, a) => m && AU[m.unit] && RL[m.realm] && MD.data.armyConfig.hours.indexOf(m.hours) >= 0 && isFinite(m.end) && isFinite(m.start) && a.findIndex(x => x && x.unit === m.unit) === i).slice(0, 8);
      for (const m of ar.missions) m.risk = MD.num.clamp(+m.risk || 0, 0, 1);
      ar.log = (Array.isArray(ar.log) ? ar.log : []).filter(e => e && AU[e.unit] && RL[e.realm]).slice(0, MD.data.armyConfig.logSize);
      for (const k of ['done', 'routed', 'earned']) ar[k] = Math.max(0, +ar[k] || 0);
      ar.nextId = Math.max(1, Math.floor(+ar.nextId || 1), ...ar.missions.map(m => (m.id || 0) + 1)); }
    { const to = st.tourism; for (const k of ['visitors', 'earned', 'tournaments', 'wins', 'champions', 'best']) to[k] = Math.max(0, +to[k] || 0);
      to.lastFest = isFinite(+to.lastFest) ? Math.floor(+to.lastFest) : -1;
      to.log = (Array.isArray(to.log) ? to.log : []).filter(e => e && MD.data.allies[e.ally]).slice(0, 8); }
    { const lb = st.labyrinth, seen = new Set();
      lb.floors = (Array.isArray(lb.floors) ? lb.floors : []).slice(0, MD.data.buildings.labyrinthGate.max).map(id => (typeof id === 'string' && MD.data.enemies[id] && !seen.has(id) && seen.add(id)) ? id : null);
      for (const k in lb.masters) if (!MD.data.labyrinthMasters[k] || !lb.masters[k]) delete lb.masters[k]; else lb.masters[k] = true;
      lb.adventurers = Math.max(0, +lb.adventurers || 0); lb.earned = Math.max(0, +lb.earned || 0); }
    { const tr = st.diplomacy.treaties; for (const k in tr) if (!MD.data.treaties[k] || !(+tr[k] > 0)) delete tr[k]; else tr[k] = +tr[k]; }
    { const c = st.settings.cloud; if (!c || typeof c !== 'object') st.settings.cloud = { auto: false, last: 0, email: '' };
      else { c.auto = !!c.auto; c.last = Math.max(0, +c.last || 0); c.email = typeof c.email === 'string' ? c.email.slice(0, 200) : ''; } }
    { const k = st.kaguya, cf = MD.data.kaguyaConfig, pos = v => Math.max(0, +v || 0); for (const f of ['fans', 'best', 'encores', 'comebacks']) k[f] = Math.floor(pos(k[f])); k.best = Math.max(k.best, k.fans); k.hype = Math.min(pos(k.hype), cf.hypeMax); k.encore = Math.min(pos(k.encore), cf.encore.time); k.happy = k.happy === true; }
    if (MD.tes) MD.tes.sanitize(st); // v1.116.0 The Elder Scrolls
    { const t = st.trust, mx = MD.data.trustConfig.max; t.value = MD.num.clamp(+t.value || 0, 0, mx); t.best = MD.num.clamp(Math.max(+t.best || 0, t.value), 0, mx); t.gained = Math.max(0, +t.gained || 0);
      if (st.hero && !(st.abilities[st.hero] && MD.data.abilities[st.hero] && MD.data.abilities[st.hero].hero)) st.hero = null; }
    if (st.arm && !(st.abilities[st.arm] && MD.data.abilities[st.arm] && MD.data.abilities[st.arm].arm)) st.arm = null;
    { const u = st.ultrakill, W = MD.data.ultrakillWeapons; u.style = Math.max(0, +u.style || 0); u.bestRank = MD.num.clamp(Math.floor(+u.bestRank || 0), 0, MD.data.ultrakillConfig.ranks.length - 1);
      for (const k of ['pranks', 'variants', 'mode', 'flags']) if (!u[k] || typeof u[k] !== 'object' || Array.isArray(u[k])) u[k] = {};
      for (const w in u.variants) { if (!W[w] || !Array.isArray(u.variants[w])) { delete u.variants[w]; continue; } u.variants[w] = u.variants[w].filter((v, i, a) => W[w].some(x => x.id === v) && a.indexOf(v) === i); }
      for (const z in u.pranks) u.pranks[z] = MD.num.clamp(Math.floor(+u.pranks[z] || 0), 0, 5);
      const UC = MD.data.ultrakillConfig; if (!UC.difficulties.some(x => x.id === u.difficulty)) u.difficulty = 'standard';
      if (!u.fishLog || typeof u.fishLog !== 'object' || Array.isArray(u.fishLog)) u.fishLog = {};
      for (const f in u.fishLog) { if (!UC.fish.some(x => x.id === f)) delete u.fishLog[f]; else u.fishLog[f] = Math.max(0, Math.floor(+u.fishLog[f] || 0)); }
      for (const k of ['umdBosses', 'cookedEver', 'eaten']) u[k] = Math.max(0, Math.floor(+u[k] || 0));
      for (const k of ['raw', 'cooked']) u[k] = MD.num.clamp(Math.floor(+u[k] || 0), 0, UC.fishing.cap);
      u.fishing = MD.num.clamp(+u.fishing || 0, 0, UC.fishing.cast); u.autoFish = u.autoFish === true; }
    { const d = st.den, cfg = MD.data.denConfig;
      d.patience = MD.num.clamp(Math.floor(+d.patience || 0), 0, cfg.handsPerHour); d.patienceAt = Math.max(0, +d.patienceAt || 0);
      for (const k of ['hands', 'won', 'lost', 'streak', 'best', 'caught', 'matches']) d[k] = Math.max(0, Math.floor(+d[k] || 0));
      for (const k in d.dolls) if (!MD.data.soulDolls.some(x => x.id === k)) delete d.dolls[k];
      const h = d.hand; if (h && !(isFinite(h.stake) && h.mine >= 1 && h.mine <= 13 && h.his >= 1 && h.his <= 13)) d.hand = null;
      const m = d.match; if (m && !(MD.data.soulDolls.some(x => x.id === m.doll) && MD.data.denMoves[m.planned] && MD.data.denMoves[m.hint] && Array.isArray(m.log))) d.match = null;
      const g = d.games, cnt = o => { for (const k in o) if (typeof o[k] === 'number' || o[k] == null && k !== 'bet' && k !== 'game') o[k] = Math.max(0, Math.floor(+o[k] || 0)); };
      for (const k of ['cat', 'coin', 'rps', 'fmega', 'baseball']) cnt(g[k]);
      g.rps.purse = Math.min(g.rps.purse, MD.data.denGames.rps.purse);
      const cb = g.cat.bet; if (cb && !(isFinite(cb.stake) && cb.stake > 0 && cb.his >= 0 && cb.his <= 2 && cb.target >= -1 && cb.target <= 2)) g.cat.bet = null;
      const cg = g.coin.game; if (cg && !(isFinite(cg.stake) && cg.stake > 0 && cg.coins >= 0 && Array.isArray(cg.log))) g.coin.game = null;
      const bg = g.baseball.game; if (bg && !(bg.hits >= 0 && bg.strikes >= 0 && bg.standLeft >= 0 && Array.isArray(bg.log))) g.baseball.game = null;
      const w = d.week; w.id = isFinite(+w.id) ? Math.floor(+w.id) : -1; for (const k of ['points', 'rps', 'claimed', 'best']) w[k] = Math.max(0, Math.floor(+w[k] || 0));
      w.history = (Array.isArray(w.history) ? w.history : []).filter(h => h && h.week >= 0 && h.points >= 0).slice(0, MD.data.highRoller.history);
      for (const k in d.bought) if (!MD.data.denShop[k] || !d.bought[k]) delete d.bought[k]; else d.bought[k] = true; }
    { const t = st.tarot, cards = MD.data.majorArcana;
      for (const k in t.progress) if (!cards.some(c => c.id === k && c.stand) || !(t.progress[k] > 0)) delete t.progress[k]; else t.progress[k] = Math.floor(t.progress[k]);
      for (const e in t.fated) if (!(MD.data.enemies[e] && MD.data.enemies[e].fated) || (t.fated[e] !== 'pending' && t.fated[e] !== 'met')) delete t.fated[e];
      if (!Array.isArray(t.last)) t.last = []; t.last = t.last.filter(x => x && cards.some(c => c.id === x.card)).slice(0, 4);
      const a = st.arrow; for (const k of ['attempts', 'awakened', 'rejections', 'streak']) a[k] = Math.max(0, Math.floor(+a[k] || 0));
      a.rejectedUntil = Math.max(0, +a.rejectedUntil || 0); }
    if (MD.cards) MD.cards.sanitize(st); // v1.103.0 Card Table
    if (MD.system) MD.system.sanitize(st);
    if (MD.fps) MD.fps.sanitize(st); // v1.106.0 Demon Purge
    if (MD.dash) MD.dash.sanitize(st); // v1.114.0 Slime Dash
    if (MD.simrun) MD.simrun.sanitize(st); // v1.107.0 Simulated Run
    if (MD.utility) MD.utility.sanitize(st); // v1.111.0 utility skills
    if (MD.mgs) MD.mgs.sanitize(st); // v1.112.0 minigame skills
    if (MD.styles) MD.styles.sanitize(st); // v1.105.0 style features // v1.104.0 the System
    { const k = st.kitchen, m = k.meal; if (m && !(m.tastes && typeof m.tastes === 'object' && isFinite(m.mult) && isFinite(m.until))) k.meal = null;
      if (!k.book || typeof k.book !== 'object') k.book = {};
      const g = st.grailWar; g.blessing = MD.num.clamp(Math.floor(+g.blessing || 0), 0, MD.data.grailShop.blessing.max);
      if (g.reroll && !(isFinite(g.reroll.period) && g.reroll.n > 0)) g.reroll = null;
      if (g.draftReroll && !(isFinite(g.draftReroll.period) && g.draftReroll.n > 0)) g.draftReroll = null; }
    { const g = st.grailWar, r = g.run; if (r && !(Array.isArray(r.opponents) && r.opponents.length === 3 && r.opponents.every(m => MD.data.grailMasters[m]) && r.round >= 0 && r.round < 3 && r.wave >= 0 && r.wave < 3)) g.run = null; }
    { const g = st.grailWar, r = g.run, sv = id => !!(MD.data.abilities[id] && MD.data.abilities[id].servant), N = MD.data.grailDraftConfig; // Grail Draft run
      if (r && r.mode === 'draft' && !(Array.isArray(r.pool) && r.pool.length === N.pool && r.pool.every(sv) && Array.isArray(r.picks) && r.picks.length <= N.picks && r.picks.every(id => r.pool.indexOf(id) >= 0)
        && Array.isArray(r.fallen) && r.fallen.every(id => r.picks.indexOf(id) >= 0) && ['draft', 'pick', 'fight'].indexOf(r.phase) >= 0 && (r.phase === 'draft' || r.picks.length === N.picks)
        && (r.active == null || (r.picks.indexOf(r.active) >= 0 && r.fallen.indexOf(r.active) < 0)) && (r.phase !== 'fight' || r.active) && r.fallen.length < N.picks)) g.run = null;
      if (r && r.mode != null && r.mode !== 'draft') g.run = null;
      const d = g.draft; for (const k of ['titles', 'matches', 'best', 'flawless', 'allAvenger']) d[k] = Math.max(0, Math.floor(+d[k] || 0)); }
    if (st.fate.install && MD.data.kaleidoConfig.cards.indexOf(st.fate.install) < 0) st.fate.install = null;
    if (st.starrail.path && !MD.data.starrailConfig.paths[st.starrail.path]) st.starrail.path = null; st.starrail.breaks = Math.max(0, Math.floor(+st.starrail.breaks || 0)); st.starrail.ice = Math.max(0, Math.floor(+st.starrail.ice || 0));
    st.starrail.cocoonAt = st.starrail.cocoonAt == null || !isFinite(+st.starrail.cocoonAt) ? null : Math.max(0, +st.starrail.cocoonAt); st.starrail.cocoons = Math.max(0, Math.floor(+st.starrail.cocoons || 0));
    { const e = st.starrail.eid && typeof st.starrail.eid === 'object' ? st.starrail.eid : {}; st.starrail.eid = {}; for (const k in e) if (MD.data.eidolonSkills && MD.data.eidolonSkills[k]) st.starrail.eid[k] = MD.num.clamp(Math.floor(+e[k] || 0), 0, 6); } // v1.102.0 Eidolons
    { const B = st.between, cs = MD.data.betweenConfig.copyStats, rules = MD.data.betweenConfig.rules; // The Space Between
      const cp = {}; let total = 0; for (const k in (B.copies && typeof B.copies === 'object' ? B.copies : {})) { const n = Math.max(0, Math.floor(+B.copies[k] || 0)); if (cs.indexOf(k) >= 0 && n > 0 && total + n <= MD.data.betweenConfig.devourMax) { cp[k] = n; total += n; } }
      B.copies = cp; for (const k of ['devouredBack', 'bestDevour', 'raceWon', 'raceLost']) B[k] = Math.max(0, Math.floor(+B[k] || 0));
      { const X = st.beingX && typeof st.beingX === 'object' ? st.beingX : (st.beingX = {}); X.faith = MD.num.clamp(+X.faith || 0, 0, 100); X.miracle = !!X.miracle; if (X.choice !== 'pray' && X.choice !== 'defy') X.choice = null; if (typeof X.life !== 'string') X.life = null; }
      B.allBack = !!B.allBack; B.epilogue = !!B.epilogue; const es = {}; for (const k in (B.echoesSeen && typeof B.echoesSeen === 'object' ? B.echoesSeen : {})) if (rules[k]) es[k] = true; B.echoesSeen = es; }
    st.melt.heart = MD.num.clamp(Math.floor(+st.melt.heart || 0), 0, MD.data.meltConfig.heartMax); st.melt.bosses = Math.max(0, Math.floor(+st.melt.bosses || 0));
    st.fate.seals = MD.num.clamp(Math.floor(st.fate.seals), 0, MD.data.fateConfig.seals); st.fate.sealT = Math.max(0, st.fate.sealT || 0);
    if (st.stand && !(st.abilities[st.stand] && MD.data.abilities[st.stand] && MD.data.abilities[st.stand].stand)) st.stand = null;
    st.loadout = st.loadout.map(id => (id && st.abilities[id] && !st.abilities[id].mergedInto && MD.data.abilities[id] && MD.data.abilities[id].slottable) ? id : null);
    if (!Array.isArray(st.log)) st.log = [];
    if (!Array.isArray(st.presets)) st.presets = [];
    st.presets = st.presets.filter(p => p && typeof p === 'object' && Array.isArray(p.loadout)).slice(0, 5).map(p => ({ name: String(p.name || 'Preset').slice(0, 24),
      loadout: p.loadout.map(x => (typeof x === 'string' ? x : null)), stand: typeof p.stand === 'string' ? p.stand : null, hero: typeof p.hero === 'string' ? p.hero : null,
      servant: typeof p.servant === 'string' ? p.servant : null, gear: p.gear && typeof p.gear === 'object' ? p.gear : {},
      ...('arm' in p ? { arm: typeof p.arm === 'string' && MD.data.abilities[p.arm] && MD.data.abilities[p.arm].arm ? p.arm : null } : {}),
      ...('path' in p ? { path: MD.data.starrailConfig.paths[p.path] ? p.path : null } : {}) }));
    { const b = st.stats.bestHit; if (!b || typeof b !== 'object') st.stats.bestHit = { dmg: 0, source: '', enemy: '', t: 0 }; }
    st.log = st.log.filter(e => e && typeof e.text === 'string').slice(-60);

    for (const id in st.abilities) if (!MD.data.abilities[id]) delete st.abilities[id];
    st.abilities.predator = st.abilities.predator || { level: 1, mastery: 0, uses: 0, acquired: Date.now() };
    st.abilities.greatSage = st.abilities.greatSage || { level: 1, mastery: 0, uses: 0, acquired: Date.now() };
    for (const id in st.abilities) fillDefaults(st.abilities[id], { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 });
    for (const id in st.upgrades) if (!MD.data.upgrades[id]) delete st.upgrades[id];
    for (const id in st.abilities) {
      const a = st.abilities[id];
      a.stage = MD.data.skillEvolutions[id] ? MD.num.clamp(Math.floor(a.stage || 0), 0, MD.abilities.maxStage(id)) : 0;
      if (a.mergedInto && !(st.abilities[a.mergedInto] || MD.data.uniques[a.mergedInto])) delete a.mergedInto;
    }

    const realm = MD.data.realms[st.realm.current];
    if (!realm || !realm.implemented || !st.realm.unlocked[st.realm.current]) st.realm.current = 'jura';
    // Equipment: drop unknown items, keep equipped slots valid
    const eqs = st.equipment;
    for (const id in eqs.owned) { if (!MD.data.equipment[id]) delete eqs.owned[id]; else fillDefaults(eqs.owned[id], { level: 1, quality: 1, analysed: false }); }
    for (const sl in eqs.equipped) { const d = MD.data.equipment[eqs.equipped[sl]]; if (!d || !eqs.owned[d.id] || !(sl === d.slot || (d.slot === 'accessory' && sl === 'accessory2'))) delete eqs.equipped[sl]; }
    for (const id in eqs.traits) if (!MD.data.equipment[id]) delete eqs.traits[id];
    if (!eqs.imprints || typeof eqs.imprints !== 'object') eqs.imprints = {};
    for (const id in eqs.imprints) { const im = eqs.imprints[id]; if (!MD.data.equipment[id] || !im || typeof im !== 'object') { delete eqs.imprints[id]; continue; }
      im.n = MD.num.clamp(Math.floor(MD.num.safe(im.n)), 1, MD.equipment ? MD.equipment.IMPRINT_MAX : 5); im.q = Math.max(0, MD.num.safe(im.q)) || 1; im.h = !!im.h; }
    for (const id in eqs.traits) if (eqs.traits[id] && !eqs.imprints[id]) eqs.imprints[id] = { n: 1, q: 1, h: false }; // pre-v1.99 trait absorptions count as an imprint
    for (const id in eqs.recipes) if (!MD.data.recipes[id]) delete eqs.recipes[id];
    if (st.raids.inProgress && !MD.data.raids[st.raids.inProgress]) st.raids.inProgress = null;
    if (!Array.isArray(st.expeditions.slots)) st.expeditions.slots = [];
    st.expeditions.slots = st.expeditions.slots.filter(x => x && MD.data.realms[x.realm] && MD.data.realms[x.realm].zones.some(z => z.id === x.zone));
    if (!Array.isArray(st.guild.quests)) st.guild.quests = [];
    for (const k in st.insight) if (!MD.data.enemies[k]) delete st.insight[k]; else st.insight[k] = MD.num.clamp(Math.floor(st.insight[k]), 0, 10);
    for (const k in st.sage.research.levels) if (!MD.data.research[k] || !MD.data.research[k].repeatable) delete st.sage.research.levels[k];
    // Zone progress is keyed by zone ID (v6). Drop unknown IDs, repair frontier and current zone.
    for (const rid in st.realm.progress) {
      const r = MD.data.realms[rid], p = st.realm.progress[rid];
      if (!r || !r.zones.length || !p || typeof p !== 'object') { delete st.realm.progress[rid]; continue; }
      fillDefaults(p, { frontier: r.zones[0].id, zoneKills: {}, bossesDefeated: {}, lastZone: r.zones[0].id });
      const ids = r.zones.map(z => z.id);
      for (const k in p.zoneKills) if (ids.indexOf(k) < 0) delete p.zoneKills[k];
      for (const k in p.bossesDefeated) if (ids.indexOf(k) < 0) delete p.bossesDefeated[k];
      const fz = r.zones.find(z => z.id === p.frontier);
      if (!fz || fz.secret) p.frontier = r.zones[0].id;
      if (ids.indexOf(p.lastZone) < 0) p.lastZone = p.frontier;
      // Zones added after the frontier was set: advance it past main zones that are already cleared
      for (;;) {
        const fi = ids.indexOf(p.frontier), fz2 = r.zones[fi];
        const cleared = (p.zoneKills[fz2.id] || 0) >= fz2.killsToClear && (!fz2.boss || !!p.bossesDefeated[fz2.id]);
        let nx = -1; for (let j = fi + 1; j < r.zones.length; j++) if (!r.zones[j].secret) { nx = j; break; }
        if (!cleared || nx < 0) break;
        p.frontier = r.zones[nx].id;
      }
    }
    if (!st.realm.progress[st.realm.current]) { const z0 = MD.data.realms[st.realm.current].zones[0].id; st.realm.progress[st.realm.current] = { frontier: z0, zoneKills: {}, bossesDefeated: {}, lastZone: z0 }; }
    {
      const r = MD.data.realms[st.realm.current], p = st.realm.progress[st.realm.current];
      const zi = r.zones.findIndex(z => z.id === st.realm.zone), fi = r.zones.findIndex(z => z.id === p.frontier);
      const z = r.zones[zi];
      // Secret-zone requirements read MD.state; check them against the save being loaded (MD.state may not exist yet at boot)
      let open = z && zi <= fi;
      if (z && z.secret) { const live = MD.state; MD.state = st; try { open = MD.evolution.checkAll(z.secret).ok; } catch (e) { open = false; } finally { MD.state = live; } }
      if (!open) st.realm.zone = p.frontier;
    }

    const R = st.sage.research;
    if (!Array.isArray(R.slots)) R.slots = [];
    if (!Array.isArray(R.queue)) R.queue = [];
    R.slots = R.slots.filter(x => x && MD.data.research[x.id] && !R.done[x.id]).slice(0, 3);
    // Research paths (constellation): anything finished, running or queued keeps its whole path. Saves from before the
    // minor nodes existed get those prerequisites for free, so the tree stays connected.
    {
      const RS = MD.data.research, close = id => { for (const q of (RS[id] && RS[id].req) || []) if (!R.done[q]) { R.done[q] = true; close(q); } };
      for (const id in R.done) if (RS[id]) close(id); else delete R.done[id];
      for (const x of R.slots) close(x.id);
      for (const id of R.queue || []) close(id);
    }
    R.queue = R.queue.filter(id => MD.data.research[id] && !R.done[id] && !R.slots.some(x => x.id === id)).slice(0, 3);
    if (!st.automation.autoBuy || typeof st.automation.autoBuy !== 'object') st.automation.autoBuy = {};

    st.player.level = Math.max(1, Math.floor(st.player.level));
    st.predator.level = Math.max(1, Math.floor(st.predator.level));
    st.sage.level = Math.max(1, Math.floor(st.sage.level));
    for (const k in st.sage.analysis) st.sage.analysis[k] = MD.num.clamp(st.sage.analysis[k], 0, 100);
    if (MD.sage) MD.sage.recall(st.sage); // saves that reincarnated before v1.95.3 get back the levels their bestiary is worth
    if (['suffix', 'sci'].indexOf(st.settings.numberFormat) < 0) st.settings.numberFormat = 'suffix';
    st.settings.autosaveSec = MD.num.clamp(st.settings.autosaveSec || 30, 10, 300);
    if (st.settings.pathTheme !== 'follow' && !MD.data.starrailConfig.paths[st.settings.pathTheme]) st.settings.pathTheme = 'follow'; // PATHSTRIDER
    st.version = SAVE_VERSION;
    return st;
  }

  /** Version migrations. MIGRATIONS[n] upgrades version n to n+1. */
  const MIGRATIONS = {
    // v16 → v17: Holy Grail War Tournament (state.grailWar) — filled by defaults.
    16() {},
    // v17 → v18: Shion's Kitchen, Grail Shard shop, hand forging — filled by defaults.
    17() {},
    // v18 → v19: Stand Arrow and tarot readings — filled by defaults.
    18() {},
    // v19 → v20: the Gamblers' Den — filled by defaults.
    19() {},
    // v20 → v21: To Be Hero X (Trust, Hero slot) — filled by defaults.
    20() {},
    // v21 → v22: Cabbage Season and Trade Caravans — filled by defaults.
    21() {},
    // v22 → v23: the Walpurgis Banquet — filled by defaults.
    22() {},
    // v23 → v24: Servant ascension — filled by defaults.
    30(st) { // v30 → v31 (v1.100.0): Echoes gained ACT2 between ACT1 and ACT3, so an ACT3 save (stage 1) is stage 2 now.
      const e = st.abilities && st.abilities.echoes; if (e && (e.stage || 0) >= 1) e.stage = 2;
    },
    29(st) { // v29 → v30: ULTRAKILL's Judgement shared the id 'judgement' with the Stand Judgement (Cameo, Gamblers' Den) and replaced it.
      // It is 'ukJudgement' now. A save keeps the Stand if Cameo was freed, and gets ULTRAKILL's if Gabriel was fully analysed (both: both).
      const ab = st.abilities || {}, a = ab.judgement; if (!a) return;
      const cameo = !!(st.den && st.den.dolls && st.den.dolls.cameo), gabriel = ((st.sage && st.sage.analysis && st.sage.analysis.gabrielJudge) || 0) >= 100;
      if (gabriel && !ab.ukJudgement) ab.ukJudgement = Object.assign({}, a);
      if (gabriel && !cameo) delete ab.judgement; else delete a.stage; // the Stand has no skill evolution
      if (Array.isArray(st.loadout)) st.loadout = st.loadout.map(x => x === 'judgement' ? (ab.ukJudgement ? 'ukJudgement' : null) : x);
    },
    28(st) { // v28 → v29: the Luck Goddess' Panties became a Divine Protection (an ability) — same name, same source
      const eq = st.equipment;
      if (eq && eq.owned && eq.owned.goddessPanties) {
        delete eq.owned.goddessPanties;
        for (const sl in eq.equipped || {}) if (eq.equipped[sl] === 'goddessPanties') eq.equipped[sl] = null;
        st.abilities = st.abilities || {}; if (!st.abilities.goddessPanties) st.abilities.goddessPanties = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
      }
    },
    27() {}, // v27 → v28: Hero Association points — filled by defaults.
    26() {}, // v26 → v27: Zenkai — filled by defaults.
    25() {}, // v25 → v26: Technology tree — filled by defaults.
    24() {}, // v24 → v25: Ranga's Pups, Return by Death Loops — filled by defaults.
    23() {},
    // v15 → v16: Ciel's operations (state.ciel) — filled by defaults.
    15() {},
    // v14 → v15 (Fate): the Servant slot and Command Seals — filled by defaults.
    14() {},
    // v1 → v2: single active research becomes research slots + queue. Everything else new is filled by defaults;
    // Evolution Points for milestones already reached are granted by MD.evolution.claimAll() after loading.
    1(st) {
      const r = st.sage && st.sage.research;
      if (r) { r.slots = r.active ? [r.active] : []; r.queue = []; delete r.active; }
    },
    // v3 → v4 (Phase 3): equipment, raids and new realms are filled by defaults. Nothing to convert.
    3(st) {},
    // v4 → v5 (Phase 3b): research levels, expeditions, guild, flags — all filled by defaults.
    4(st) {},
    // v11 → v12 (Phase 4b): reincarnation — filled by defaults.
    11(st) {},
    // v12 → v13 (Phase 4c): Tempest — filled by defaults.
    12(st) {},
    // v13 → v14 (Phase 5): achievements; raids already cleared count towards "every raid".
    13(st) { st.achievements = { done: {}, title: null, raidsEver: {} }; for (const k in (st.raids && st.raids.cleared) || {}) if (st.raids.cleared[k] > 0) st.achievements.raidsEver[k] = true; },
    // v10 → v11 (Phase 4a): the Infinite Tower — filled by defaults.
    10(st) {},
    // v9 → v10 (Phase 3e): dungeons — filled by defaults.
    9(st) {},
    // v8 → v9 (Phase 3d): the Stand slot — filled by defaults.
    8(st) {},
    // v6 → v7 (Phase 3c): Insight stacks per enemy — filled by defaults.
    6(st) {},
    // v7 → v8 (Tensura overhaul): passives no longer branch — an owned passive branch becomes the evolved skill;
    // Ifrit's defeat grants Degenerate; Gluttony/Raphael absorb Starved/Degenerate if both are present.
    7(st) {
      const ev = st.evolution || {}, ab = st.abilities || {};
      for (const id of ['senseHeat', 'bodyArmor', 'regeneration']) {
        if (ab[id] && ev.branchOwned && (ev.branchOwned[id] || []).length) ab[id].stage = 1;
        if (ev.branchOwned) delete ev.branchOwned[id];
        if (ev.branches) delete ev.branches[id];
        if (ev.branchSpent) delete ev.branchSpent[id];
      }
      const j = st.realm && st.realm.progress && st.realm.progress.jura;
      if (j && j.bossesDefeated && j.bossesDefeated.burningRuins && !ab.degenerate) ab.degenerate = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
      const u = ev.uniques || {};
      if (u.predator >= 1 && ab.starved) ab.starved.mergedInto = 'predator';
      if (u.greatSage >= 1 && ab.degenerate) ab.degenerate.mergedInto = 'greatSage';
    },
    // v5 → v6: zone progress keyed by zone ID instead of position, so zones can be inserted/reordered.
    5(st) {
      // Zone order as it was when saves stored positions (frozen: later zone additions must not shift old saves)
      const LEGACY = {
        jura: ['sealedCave', 'caveDepths', 'forestEdge', 'wolfTerritory', 'burningRuins'],
        konosuba: ['axelPlains', 'cabbageSeason', 'castleRoad', 'abandonedCastle'],
        overlord: ['carneVillage', 'katzePlains', 'tombSurface', 'tombEntrance']
      };
      const toId = (rid, i) => (LEGACY[rid] && LEGACY[rid][i]) || null;
      const re = st.realm || {};
      for (const rid in re.progress || {}) {
        const p = re.progress[rid], r = MD.data.realms[rid]; if (!r || !p) continue;
        const zk = {}, bd = {};
        for (const k in p.zoneKills || {}) { const id = /^\d+$/.test(k) ? toId(rid, +k) : k; if (id) zk[id] = p.zoneKills[k]; }
        for (const k in p.bossesDefeated || {}) { const id = /^\d+$/.test(k) ? toId(rid, +k) : k; if (id) bd[id] = p.bossesDefeated[k]; }
        p.zoneKills = zk; p.bossesDefeated = bd;
        p.frontier = toId(rid, Math.max(0, Math.floor(p.maxZone || 0))) || r.zones[0].id; delete p.maxZone;
        p.lastZone = typeof p.lastZone === 'number' ? (toId(rid, p.lastZone) || p.frontier) : (p.lastZone || p.frontier);
      }
      if (typeof re.zone === 'number') re.zone = toId(re.current || 'jura', re.zone) || 'sealedCave';
      for (const x of (st.expeditions && st.expeditions.slots) || []) if (typeof x.zone === 'number') x.zone = toId(x.realm, x.zone);
    },
    // v2 → v3: branches become owned sets (modes). The single chosen branch is owned and active; its EP is recorded for refunds.
    2(st) {
      const ev = st.evolution; if (!ev) return;
      ev.branchOwned = {}; ev.branchSpent = {};
      for (const k in ev.branches || {}) {
        const b = (MD.data.branches[k] || []).find(x => x.id === ev.branches[k]);
        if (b) { ev.branchOwned[k] = [b.id]; ev.branchSpent[k] = b.ep; }
      }
    }
  };

  function migrate(st) {
    if (typeof st.version !== 'number') st.version = 1;
    if (st.version > SAVE_VERSION) throw new Error('Save is from a newer version (' + st.version + ')');
    while (st.version < SAVE_VERSION) { MIGRATIONS[st.version](st); st.version++; }
    return st;
  }

  MD.SAVE_VERSION = SAVE_VERSION;
  MD.stateSchema = { createState, sanitize, fillDefaults };
  MD.newGame = function () { MD.state = createState(); return MD.state; };
})(window.MD);

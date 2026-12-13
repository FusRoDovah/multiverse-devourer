/* balancebot.js — the balance-pass bot ("a player who uses every mechanic"), shared by the Balance lab page (lab.html)
   and the command-line runner (tests/balance.js). Not loaded by the game itself.

   It plays the real game code with a fake clock: it picks skills / Stand / Hero / Servant per fight with Great Sage's odds
   model, runs Tempest, Ranga's pups, the army, Shion's kitchen, Star Rail paths, Saiki's attention, the ULTRAKILL Terminal,
   Servant ascension and Command Seals, hunts items that realm unlocks need, crafts keys and clears raids, and reincarnates
   when Souls pay off (Soul Tree, True Dragon Ascension, Dragon Tree). Secret realms count as found as soon as their normal
   requirements are met (it does not solve the riddles); it skips Walpurgis and the Style meter.

   The host must give the game a fake clock before the game scripts load: Date.now() = BASE + MD_LAB_CLOCK.t * 1000.
   Usage:  const bot = MD.balanceBot.create({ prestige: true, start: saveCodeOrNull, onEvent, onSnapshot });
           bot.run(gameSeconds)   // advance; call again to continue
           bot.report()           // { version, hours, realms: [{ id, name, h }], events, snapshots: [{ h, code, ... }], ... } */
(function (MD) {
  'use strict';
  const G = typeof globalThis !== 'undefined' ? globalThis : window;
  let current = null; // listeners are registered once and talk to the running bot
  const on = (ev, fn) => MD.bus.on(ev, p => { if (current) fn(current, p); });
  on('ability:acquired', (b, p) => b.mark('ab:' + p.id, 'skill', 'Acquired ' + MD.data.abilities[p.id].name));
  on('combat:victory', (b, p) => { if (p.boss) b.mark('boss:' + p.id, 'boss', 'Boss defeated: ' + ((MD.data.enemies[p.id] || {}).name || p.id)); });
  on('raid:changed', b => { if (!MD.raids.active() && b.restore) { MD.state.loadout = b.restore; b.restore = null; } });
  on('raid:complete', (b, p) => b.mark('raid:' + p.id + (p.first ? '1' : '2') + MD.state.prestige.count, 'raid', 'Raid cleared: ' + ((MD.data.raids[p.id] || {}).name || p.id) + ' (try ' + (b.raidTries[p.id] || 1) + ')'));
  on('realm:unlocked', (b, p) => { b.realmOpened(p.id); b.lastRealmAt = b.t; });
  on('zone:unlocked', b => { b.lastRealmAt = Math.max(b.lastRealmAt, b.t - 1800); });
  on('combat:defeat', (b, p) => { b.deaths[p.id] = (b.deaths[p.id] || 0) + 1; b.mark('death:' + MD.state.stats.deaths, 'death', 'Died to ' + ((MD.data.enemies[p.id] || {}).name || p.id)); });

  const SOUL_ORDER = ['akashicRecords', 'realmMemory', 'soulResonance', 'magiculeDensity', 'sageEcho', 'sageMemory', 'swiftAscent', 'predatorHunger', 'headStart', 'extraSlot'];
  const RO = { low: 0, normal: 1, special: 2, rare: 3, unique: 4, legend: 5, god: 6 };

  function create(opts) {
    opts = Object.assign({ prestige: true, reserve: true, system: true, start: null, startHour: 0, snapshotEvery: 1, onEvent: null, onSnapshot: null }, opts || {});
    const A = MD.abilities, C = MD.combat, EQ = MD.equipment;
    const clock = G.MD_LAB_CLOCK || (G.MD_LAB_CLOCK = { t: 0 });
    const b = {
      t: (opts.startHour || 0) * 3600, startT: (opts.startHour || 0) * 3600, events: [], snapshots: [], realms: [], deaths: {}, raidTries: {}, bossTries: {},
      seen: {}, lastRealmAt: 0, restore: null, goal: null, stuck: { key: '', since: 0 }, skip: {}, raidOptAt: {}, lastOpt: -1e9, lastZone: '', lastBot: -1, lastSnapH: null,
      mark(key, kind, text) { if (b.seen[key]) return; b.seen[key] = true; const e = { h: +(b.t / 3600).toFixed(3), kind, text }; b.events.push(e); if (opts.onEvent) opts.onEvent(e); },
      realmOpened(id) { const r = MD.data.realms[id]; if (b.realms.some(x => x.id === id && x.life === MD.state.prestige.count)) return;
        const first = !b.realms.some(x => x.id === id); b.realms.push({ id, name: r.name, secret: !!r.secret, h: +(b.t / 3600).toFixed(3), life: MD.state.prestige.count, first });
        b.mark('realm:' + id + ':' + MD.state.prestige.count, 'realm', (first ? 'Realm opened: ' : 'Realm opened again: ') + r.name); }
    };
    clock.t = b.t;
    MD.newGame();
    if (opts.start) MD.saveManager.importString(String(opts.start).trim());
    MD.combat.reset();
    MD.state.combat.autoAdvance = true;
    if (opts.system && MD.system && !MD.system.awakened()) { MD.codes.redeem('PLAYER'); MD.codes.toggle('player'); MD.system.awaken(); } // the System (v1.104.0): a player who redeems PLAYER at once
    b.lastRealmAt = b.t;
    for (const id of MD.data.realmOrder) if (MD.realms.unlocked(id) && id !== 'jura') b.realms.push({ id, name: MD.data.realms[id].name, secret: !!MD.data.realms[id].secret, h: +(b.t / 3600).toFixed(3), life: MD.state.prestige.count, first: true, before: true });
    current = b;

    const reserve = () => (opts.reserve && MD.automation.keyReserve ? MD.automation.keyReserve() : 0);
    const canSpend = e => MD.state.resources.essence - e >= reserve();
    const needsItem = (u, rid) => u.type === 'item' && MD.resources.itemCount(u.item) < (u.value || 1) && !(MD.realms.attuned && MD.realms.attuned(u.item)) && !MD.realms.unlocked(rid);
    // a locked realm whose only missing piece is an item that an absorb gives: go and get it (as Great Sage would advise)
    function itemGoal() {
      for (const rid of MD.data.realmOrder) { const r = MD.data.realms[rid]; if (MD.realms.unlocked(rid) || !r.implemented) continue;
        const reqs = r.unlock || [], items = reqs.filter(u => needsItem(u, rid));
        if (!items.length || !MD.evolution.checkAll(reqs.filter(u => u.type !== 'item')).ok) continue;
        for (const u of items) for (const eid in MD.data.enemies) { const d = MD.data.enemies[eid]; if (!d.absorb || !d.absorb.items || !d.absorb.items[u.item]) continue;
          for (const zr of MD.data.realmOrder) { if (!MD.realms.unlocked(zr)) continue; const zs = MD.data.realms[zr].zones; for (let i = 0; i < zs.length; i++) if (zs[i].pool.some(p => p.enemy === eid) || zs[i].boss === eid) {
            const kb = (d.absorb.conditions || []).find(c => c.type === 'killingBlow'); return { realm: zr, zi: i, enemy: eid, element: kb ? kb.element : null, item: u.item }; } } } }
      return null;
    }
    // items a locked realm still needs (once held this life they are attuned and safe to spend)
    const protectedItems = () => { const o = {}; for (const id of MD.data.realmOrder) for (const u of (MD.data.realms[id].unlock || [])) if (u.type === 'item' && !MD.realms.unlocked(id) && !(MD.realms.attuned && MD.realms.attuned(u.item))) o[u.item] = u.value || 1; return o; };
    const tagsOf = id => ((A.activeInfo(id) || {}).active || {}).tags || [];
    // ---------- loadout optimiser ----------
    function candidates() {
      const S = MD.state, saiki = MD.saiki.active();
      return Object.keys(S.abilities).filter(id => { const d = MD.data.abilities[id]; if (!d || !d.active || !d.slottable || d.stand || d.arm || d.servant || (MD.heroX.isHero && MD.heroX.isHero(id))) return false;
        if (S.abilities[id].mergedInto) return false; if (saiki && tagsOf(id).includes('burst')) return false; return true; });
    }
    // 'farm' minimises weighted kill time (keeping a safety margin), 'fight' maximises the worst margin
    function score(targets, mode) {
      let worst = Infinity, t = 0;
      for (const x of targets) { const e = C.estimate(x.d, x.mult, null, { boss: x.boss }); worst = Math.min(worst, e.margin); t += x.w * (e.margin >= 1.5 ? e.ttk : e.win ? e.ttk + 60 / e.margin : 1e6 + (1 / Math.max(e.margin, 1e-9))); }
      return mode === 'fight' ? worst : -t;
    }
    let LOCK = null;
    function optimise(targets, mode) {
      const S = MD.state; if (!targets.length || MD.raids.active() && mode !== 'fight') return;
      const cand = candidates(); let best = score(targets, mode);
      const trySet = (apply, undo) => { apply(); MD.stats.invalidate(); const s = score(targets, mode); if (s > best + 1e-9) { best = s; return true; } undo(); MD.stats.invalidate(); return false; };
      for (let pass = 0; pass < 2; pass++) for (let i = (LOCK ? 1 : 0); i < S.loadout.length; i++) {
        for (const id of cand) { if (S.loadout.indexOf(id) >= 0) continue; const old = S.loadout[i]; trySet(() => { S.loadout[i] = id; }, () => { S.loadout[i] = old; }); }
      }
      for (const id of Object.keys(S.abilities).filter(id => MD.data.abilities[id] && MD.data.abilities[id].stand)) { const old = S.stand; trySet(() => { S.stand = id; }, () => { S.stand = old; }); }
      for (const id of Object.keys(S.abilities).filter(id => MD.heroX.isHero && MD.heroX.isHero(id))) { const old = S.hero; trySet(() => { S.hero = id; }, () => { S.hero = old; }); }
      if (!MD.grailWar.drafting || !MD.grailWar.drafting()) for (const id of MD.fate.owned()) { const old = S.servant; trySet(() => { S.servant = id; }, () => { S.servant = old; }); }
      MD.stats.invalidate(); MD.bus.emit('loadout:changed');
      return best;
    }
    const zoneTargets = () => { const z = C.zone(), pool = C.poolFor(z), tw = pool.reduce((a, p) => a + p.w, 0); return pool.map(p => ({ d: MD.data.enemies[p.enemy], mult: z.mult, w: p.w / tw })); };
    const bossTargets = () => { const z = C.zone(); return z.boss ? [{ d: MD.data.enemies[z.boss], mult: z.mult, w: 1, boss: true }] : []; };
    const raidTargets = rid => { const r = MD.data.raids[rid]; return r.phases.map(ph => ({ d: MD.data.enemies[ph.enemy], mult: r.mult, w: 1, boss: true })); };
    // ---------- systems ----------
    function tempest() {
      const TP = MD.tempest; if (!TP.unlocked()) return;
      for (const id in MD.data.allies) if (TP.canName(id) && canSpend(MD.data.allies[id].cost)) { TP.name(id); b.mark('ally:' + id, 'system', 'Tempest: named ' + id); }
      const bs = Object.keys(MD.data.buildings).filter(id => TP.canBuild(id)).sort((x, y) => TP.cost(x).essence - TP.cost(y).essence);
      for (const id of bs.slice(0, 3)) if (canSpend(TP.cost(id).essence) && TP.canBuild(id)) TP.build(id);
      const st = TP.st(), named = Object.keys(st.allies).filter(id => !TP.sleeping(id));
      const val = id => { const a = MD.data.allies[id]; return (a.assist ? (a.assist.mult || 1) / TP.cdOf(id) : 0) * TP.allyPower(id) * TP.assistF(id); };
      named.sort((x, y) => val(y) - val(x));
      const want = named.slice(0, TP.partySize());
      for (const id of st.party.slice()) if (want.indexOf(id) < 0) TP.leave(id);
      for (const id of want) if (!TP.inParty(id)) TP.join(id);
      const ready = TP.evoReady().filter(id => !TP.sleeping(id)); if (ready.length && TP.afford(TP.festivalCost(ready)) && canSpend(TP.festivalCost(ready).essence || 0)) TP.evolve(ready);
    }
    function pups() {
      const PU = MD.pups; if (!PU.unlocked()) return; const st = PU.st();
      const sc = p => p.traits.reduce((a, t) => a + 1 / MD.data.pupTraits[t].w, 0) * PU.power(p);
      const list = st.list.slice().sort((x, y) => sc(y) - sc(x));
      for (const id of st.pack.slice()) if (list.slice(0, PU.packSize()).every(p => p.id !== id)) PU.togglePack(id);
      for (const p of list.slice(0, PU.packSize())) if (!PU.inPack(p.id)) PU.togglePack(p.id);
      if (PU.room() < 1 && list.length) { const w = list[list.length - 1]; if (!PU.inPack(w.id)) PU.release(w.id); }
      if (!st.litter) { const x = list[0] ? list[0].id : 0, y = list[1] ? list[1].id : -1; if (PU.canBreed(x, y) && canSpend(PU.cost().essence)) PU.breed(x, y); }
    }
    function army() {
      const AR = MD.army; if (!AR.unlocked()) return; const H = MD.data.armyConfig ? MD.data.armyConfig.hours : [1];
      for (const id in MD.data.armyUnits || {}) {
        if (!AR.ready(id) || AR.busy(id) || AR.st().missions.length >= AR.slots()) continue;
        let best = null; for (const r of AR.targets()) for (const h of H) { if (!AR.canSend(id, r, h)) continue; const risk = AR.risk(id, r, h); if (risk > 0.15) continue; const v = AR.haul(id, r, h).essence / h * (1 - risk); if (!best || v > best.v) best = { r, h, v }; }
        if (best) AR.send(id, best.r, best.h);
      }
    }
    function kitchen() {
      const KI = MD.kitchen; if (!KI.unlocked() || KI.active()) return;
      const prot = protectedItems(); const av = KI.available().filter(id => !prot[id]); if (!av.length) return; const n = MD.data.kitchenConfig.slots;
      const good = av.filter(id => { const t = MD.data.tastes[KI.tasteOf(id)]; return t && t.stat && /atk|hp|dmg|def/i.test(t.stat); });
      const pool = (good.length ? good : av).sort((x, y) => MD.resources.itemCount(y) - MD.resources.itemCount(x));
      const ings = []; for (let i = 0; i < n; i++) ings.push(pool[i % pool.length]);
      if (KI.canCook(ings)) KI.cook(ings);
    }
    function starrail() {
      const SR = MD.starrail; if (!MD.realms.unlocked('starrail') || MD.state.realm.current !== 'starrail') return;
      const paths = Object.keys(MD.data.starrailConfig.paths).filter(p => SR.pathOpen(p)); if (!paths.length) return;
      const tg = zoneTargets(); let best = null; const old = SR.st().path;
      for (const p of paths) { SR.st().path = p; MD.stats.invalidate(); const s = score(tg, 'farm'); if (!best || s > best.s) best = { p, s }; }
      SR.st().path = old; MD.stats.invalidate(); if (best && best.p !== old) SR.walk(best.p);
    }
    function saiki() {
      const S = MD.state; if (!MD.saiki.active()) { if (S.combat.autoAttack === false && b.saikiPause) { S.combat.autoAttack = true; b.saikiPause = false; } return; }
      const a = MD.saiki.attention();
      if (a >= 60 && S.combat.autoAttack !== false) { S.combat.autoAttack = false; b.saikiPause = true; }
      else if (a <= 15 && b.saikiPause) { S.combat.autoAttack = true; b.saikiPause = false; }
    }
    function ultrakill() {
      const UK = MD.ultrakill; if (!UK.inRealm()) return;
      for (const id in MD.data.ultrakillWeapons) for (const v of MD.data.ultrakillWeapons[id]) if (UK.buyStatus(id, v.id).ok) UK.buy(id, v.id);
      if (!MD.state.arm) { const arm = Object.keys(MD.state.abilities).find(id => MD.data.abilities[id] && MD.data.abilities[id].arm); if (arm) UK.equipArm(arm); }
    }
    function fate() {
      for (const id of MD.fate.owned()) { const c = MD.fate.ascendCheck(id); if (c && c.ok) MD.fate.ascend(id); }
      const f = C.rt.fight; if (f && (f.enemy.def.boss || C.rt.raid) && MD.fate.canSeal && MD.fate.canSeal() && f.enemy.hp < f.enemy.maxHp * 0.6) MD.fate.useSeal();
    }
    function prestige() {
      const P = MD.prestige, AS = MD.ascension, S = MD.state;
      if (!opts.prestige) return;
      if (AS.canAscend()) { const pv = AS.preview(); if (pv.total >= 1) { AS.ascend(); b.mark('ascend:' + AS.st().count, 'prestige', 'True Dragon Ascension #' + AS.st().count + ' (+' + pv.total + ' Dragon Factors)'); b.lastRealmAt = b.t; } }
      if (P.canReincarnate()) {
        const pv = P.preview().total, stall = b.t - b.lastRealmAt;
        if (pv >= Math.max(15, 0.6 * S.prestige.totalSouls) && stall >= 3600 * 1.5) { P.reincarnate(); b.mark('reinc:' + S.prestige.count, 'prestige', 'Reincarnated #' + S.prestige.count + ' (+' + pv + ' Souls, total ' + S.prestige.totalSouls + ')'); b.lastRealmAt = b.t; C.reset(); }
      }
      for (let i = 0; i < 30; i++) { const id = SOUL_ORDER.filter(k => P.canBuy(k)).sort((x, y) => (SOUL_ORDER.indexOf(x) < 2 ? -1e9 : 0) + P.cost(x) - ((SOUL_ORDER.indexOf(y) < 2 ? -1e9 : 0) + P.cost(y)))[0]; if (!id) break; P.buy(id); }
      for (let i = 0; i < 30; i++) { const id = Object.keys(MD.data.dragonTree).filter(k => AS.canBuy(k)).sort((x, y) => AS.cost(x) - AS.cost(y))[0]; if (!id) break; AS.buy(id); }
      if (AS.level('cycleOfRebirth')) AS.st().auto.on = false; // the bot decides itself
    }
    function smartTick() {
      const S = MD.state; LOCK = null;
      const g = !MD.raids.active() ? itemGoal() : null; b.goal = g; S.combat.autoAdvance = !g;
      if (g) {
        if (S.realm.current !== g.realm) MD.realms.travel(g.realm);
        if (S.realm.current === g.realm && C.zi() !== g.zi && C.zoneOpen(g.zi)) C.selectZone(g.zi);
        if (C.huntable && C.huntable(C.zone(), g.enemy)) C.setHunt(g.enemy);
        if (g.element) { const el = candidates().filter(id => (MD.data.abilities[id].active || {}).element === g.element && MD.data.abilities[id].active.kind === 'damage').sort((x, y) => (A.activeInfo(y).mult || 0) - (A.activeInfo(x).mult || 0))[0];
          if (el) { const i = S.loadout.indexOf(el); if (i > 0) { S.loadout[i] = S.loadout[0]; S.loadout[0] = el; } else if (i < 0) S.loadout[0] = el; LOCK = el; MD.stats.invalidate(); } }
        if (S.realm.current === g.realm && C.zone().boss === g.enemy && C.bossAvailable() && C.rt.phase === 'resting' && C.rt.bossRetry <= 0 && !C.rt.raid) C.challengeBoss();
        b.mark('goal:' + g.item + S.prestige.count, 'goal', 'Hunting ' + ((MD.data.enemies[g.enemy] || {}).name || g.enemy) + ' for ' + ((MD.data.items[g.item] || {}).name || g.item) + (g.element ? ' (' + g.element + ' finish)' : ''));
      }
      const key = S.realm.current + ':' + S.realm.zone;
      if (!MD.raids.active() && C.rt.phase !== 'fighting' && !LOCK && (key !== b.lastZone || b.t - b.lastOpt > 300)) { b.lastZone = key; b.lastOpt = b.t; optimise(zoneTargets(), 'farm'); }
      for (const f of [tempest, pups, army, kitchen, starrail, saiki, ultrakill, fate, prestige]) { try { f(); } catch (e) { b.mark('err:' + f.name + ':' + e.message, 'error', f.name + ': ' + e.message); } }
    }
    const lastBossDone = id => { const r = MD.data.realms[id], z = r.zones.filter(z => !z.secret && z.boss).pop(); const p = MD.state.realm.progress[id]; return !!(z && p && p.bossesDefeated[z.id]); };
    const keyRecipe = key => Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === key);
    // The System: points 3 STR : 3 VIT : 2 INT : 1 AGI : 1 SENSE; the Job Change trial counts as done once it could start (like riddles);
    // Necromancer (then the Monarch) with a Shadow Army, else Assassin; the Penalty Zone is entered at once
    const SYS_ORDER = ['str', 'vit', 'int', 'str', 'vit', 'agi', 'int', 'str', 'vit', 'sense'];
    function systemBot() {
      const SY = MD.system; if (!opts.system || !SY || !SY.awakened()) return; const Y = SY.st();
      while (Y.points > 0) SY.assign(SYS_ORDER[SY.spent() % SYS_ORDER.length], 1);
      if (!Y.job && !Y.jobReady && !Y.jobQuest && !SY.jobLack().length) { Y.jobReady = true; b.mark('sys:job', 'system', 'Job Change trial (Player Level ' + Y.level + ')'); }
      if (Y.jobReady) SY.chooseJob(SY.jobOpen('necromancer') ? 'necromancer' : 'assassin');
      if (Y.job === 'necromancer' && SY.jobOpen('monarch')) { SY.chooseJob('monarch'); b.mark('sys:monarch', 'system', 'Shadow Monarch'); }
      if (Y.penalty && !Y.penalty.active && C.rt.phase !== 'fighting') SY.penaltyStart();
      { const H = MD.data.systemHidden, val = id => { const m = H[id].mods; return (m.dmgPct || 0) * 2 + (m.atkPct || 0) * 2 + (m.hpPct || 0) + (m.bossDmgPct || 0) + (m.xpPct || 0) * 0.5 + (m.essencePct || 0) * 0.5; }; // wear the strongest title
        const best = Object.keys(Y.hidden).sort((a, b) => val(b) - val(a))[0]; if (best && Y.title !== best && val(best) > (Y.title ? val(Y.title) : 0)) SY.setTitle(best); }
    }
    /** Utility skills (v1.111.0): autopilots on, the egg every day, the time bank spent when full, and its most
        plentiful trade good in the vault. */
    function utilityBot() {
      if (MD.mgs && MD.mgs.canExplode()) MD.mgs.explode(); // Explosion rider: a button press during Cabbage Season
      const UT = MD.utility, u = UT.st();
      u.gospel = true; u.mitsugoshi = true; u.autoBreed = true;
      if (UT.eggReady()) UT.egg();
      if (UT.has('spiritTimeRoom') && UT.bank() >= MD.data.utilityConfig.bankCap - 60 && UT.canSpend(3600)) UT.spend(3600);
      if (UT.has('treasuryGuardian') && !u.vault) { const g = Object.keys(MD.state.items).filter(it => MD.data.tradeGoods[it] && UT.vaultable(it)); if (g.length) UT.setVault(g.sort((a, b) => MD.resources.itemCount(b) - MD.resources.itemCount(a))[0]); }
    }
    function bot() {
      const S = MD.state, Ev = MD.evolution;
      systemBot();
      if (!C.automation() && C.zi() < C.maxZone() && C.zoneCleared(C.zi())) C.selectZone(C.maxZone());
      if (C.bossAvailable() && !C.bossDone(C.zi()) && C.rt.phase === 'resting' && C.rt.bossRetry <= 0) {
        const keep = S.loadout.slice(), ks = [S.stand, S.hero, S.servant];
        optimise(bossTargets(), 'fight');
        const odds = C.estimate(MD.data.enemies[C.zone().boss], C.zone().mult, null, { boss: true });
        if (odds.margin > 0.9) { C.challengeBoss(); b.bossTries[C.zone().boss] = (b.bossTries[C.zone().boss] || 0) + 1; }
        else { S.loadout = keep; S.stand = ks[0]; S.hero = ks[1]; S.servant = ks[2]; MD.stats.invalidate(); }
      }
      for (const id of Object.keys(MD.data.research)) if (MD.sage.canStart(id)) MD.sage.start(id);
      utilityBot();
      smartTick();
      if (Ev.canEvolveSpecies()) { Ev.evolveSpecies(); b.mark('sp:' + Ev.ev().species, 'evolve', 'Evolved: ' + Ev.species().name); }
      for (const sk of ['predator', 'greatSage']) if (Ev.canEvolveUnique(sk)) { Ev.evolveUnique(sk); b.mark('u:' + sk + Ev.tier(sk), 'evolve', 'Unique skill: ' + Ev.uniqueName(sk)); }
      for (const id in MD.data.branches) for (const br of MD.data.branches[id]) if (Ev.branchStatus(id, br).ok) Ev.chooseBranch(id, br.id);
      for (const id in MD.data.skillEvolutions) if (A.canEvolveSkill(id).ok) A.evolveSkill(id);
      for (const id in MD.data.skillFusions) if (A.canFuse(id).ok) A.fuse(id);
      for (const tr of ['devourer', 'architect', 'arcane', 'chronarch', 'chimera']) while (Ev.nodeStatus(tr, Ev.nodes(tr)).state === 'ready' && Ev.nodes(tr) < 5) Ev.buyNode(tr);
      for (const id in MD.data.upgrades) if (!MD.data.upgrades[id].cost.item && !S.automation.autoBuy[id]) S.automation.autoBuy[id] = true;
      for (const id in MD.data.recipes) {
        const o = MD.data.recipes[id].out;
        if ((o.equip && !EQ.owned(o.equip)) || (o.item && MD.resources.itemCount(o.item) < 1)) if (EQ.canCraft(id)) EQ.craft(id);
      }
      for (const id in S.equipment.owned) {
        const d = MD.data.equipment[id]; if (EQ.equippedIn(id)) continue;
        const slots = EQ.slotsFor(d), free = slots.find(sl => !S.equipment.equipped[sl]);
        const worst = slots.map(sl => S.equipment.equipped[sl]).filter(Boolean).sort((x, y) => RO[MD.data.equipment[x].rarity] - RO[MD.data.equipment[y].rarity])[0];
        if (free) EQ.equip(id, free); else if (worst && RO[d.rarity] > RO[MD.data.equipment[worst].rarity]) EQ.equip(id, EQ.equippedIn(worst));
        if (EQ.canAnalyse(id)) EQ.analyse(id);
      }
      for (const id in S.equipment.owned) if (EQ.equippedIn(id) && EQ.canUpgrade(id) && S.resources.essence > EQ.upgradeCost(id).essence * 3) EQ.upgrade(id);
      const X = MD.expeditions;
      if (X.unlocked()) while (X.slots().length < X.slotCount()) {
        let best = null;
        for (const r of MD.realms.list()) if (r.implemented && MD.realms.unlocked(r.id)) r.zones.forEach((z, i) => {
          if (!X.canDeploy(r.id, i)) return; const o = X.odds(r.id, i);
          if (o.lossShare === 0 && (!best || o.rates.essence > best.v)) best = { r: r.id, i, v: o.rates.essence };
        });
        if (!best || !X.deploy(best.r, best.i)) break;
      }
      if (MD.guild.unlocked()) for (let i = S.guild.quests.length - 1; i >= 0; i--) if (S.guild.quests[i].progress >= S.guild.quests[i].need) MD.guild.claim(i);
      // raids first (key in hand or craftable, and Great Sage says it is winnable), otherwise push the newest realm
      let target = null;
      for (const rid in MD.data.raids) {
        const r = MD.data.raids[rid];
        if ((S.raids.cleared[rid] || 0) >= 2 || !MD.raids.unlocked(rid)) continue;
        let saved = null;
        if (rid === 'destroyer') { if (!A.owned('explosion') || !A.owned('steal')) continue; saved = S.loadout.slice(); S.loadout[0] = 'explosion'; S.loadout[1] = 'steal'; for (let i = 2; i < S.loadout.length; i++) if (S.loadout[i] === 'explosion' || S.loadout[i] === 'steal') S.loadout[i] = 'waterBlade'; MD.stats.invalidate(); }
        const stealable = ph => MD.data.enemies[ph.enemy].traits.stealItem && MD.data.enemies[ph.enemy].traits.stealItem.completes && S.loadout.indexOf('steal') >= 0;
        const rec = keyRecipe(r.key), haveKey = MD.resources.itemCount(r.key) >= 1 || (rec && EQ.canCraft(rec));
        if (!haveKey) { if (saved) S.loadout = saved; continue; }
        const pre = saved || S.loadout.slice(), preS = [S.stand, S.hero, S.servant];
        if (rid !== 'destroyer' && !(S.raids.cleared[rid] > 0) && (!b.raidOptAt[rid] || b.t - b.raidOptAt[rid] > 600)) { b.raidOptAt[rid] = b.t; optimise(raidTargets(rid), 'fight'); }
        const win = r.phases.every(ph => stealable(ph) || C.estimate(MD.data.enemies[ph.enemy], r.mult, null, { boss: true }).margin > 1.1);
        if (!win && !saved) { S.loadout = pre; S.stand = preS[0]; S.hero = preS[1]; S.servant = preS[2]; MD.stats.invalidate(); }
        if (!win) { if (saved) S.loadout = saved; continue; }
        if (saved) b.restore = saved;
        if (MD.resources.itemCount(r.key) < 1 && rec && EQ.canCraft(rec)) EQ.craft(rec);
        if (MD.resources.itemCount(r.key) >= 1) { target = rid; break; }
      }
      if (target && !MD.raids.active() && C.rt.phase !== 'fighting') {
        if (S.realm.current !== MD.data.raids[target].realm) MD.realms.travel(MD.data.raids[target].realm);
        if (MD.raids.enter(target)) b.raidTries[target] = (b.raidTries[target] || 0) + 1;
      } else if (!target && !MD.raids.active() && !b.goal && A.owned('blackFlame')) {
        for (const id of MD.data.realmOrder) { const r = MD.data.realms[id]; if (!r.secret || !r.implemented || MD.realms.unlocked(id)) continue;
          const rest = (r.unlock || []).filter(u => u.type !== 'item' && u.type !== 'owns' && u.type !== 'walpurgis');
          if (MD.evolution.checkAll(rest).ok) { S.realm.unlocked[id] = true; MD.realms.ensureProgress(id); b.realmOpened(id); } }
        const cur = S.realm.current, zk = cur + ':' + (S.realm.progress[cur] || {}).frontier;
        if (b.stuck.key !== zk) { b.stuck.key = zk; b.stuck.since = b.t; }
        if (b.t - b.stuck.since > 3 * 3600 && !lastBossDone(cur)) { b.skip[cur] = b.t; b.mark('skip:' + cur + Math.floor(b.t / 3600), 'stuck', 'Stuck 3 h in ' + MD.data.realms[cur].name + ', trying elsewhere'); b.stuck.since = b.t; }
        const skipped = id => b.skip[id] && b.t - b.skip[id] < 6 * 3600;
        const newest = MD.data.realmOrder.find(id => MD.realms.unlocked(id) && MD.data.realms[id].implemented && !lastBossDone(id) && !skipped(id)) || MD.data.realmOrder.filter(id => MD.realms.unlocked(id) && !MD.data.realms[id].secret).pop();
        if (newest !== S.realm.current) MD.realms.travel(newest);
      }
      while (MD.resources.canCraftPotion()) MD.resources.craftPotion();
      // spend: the cheapest Essence upgrade or skill level (upgrades a little preferred), never a pending key's Essence
      const PROT = protectedItems();
      for (let i = 0; i < 20; i++) {
        const os = [];
        for (const id in MD.data.upgrades) if (MD.resources.canBuyUpgrade(id) && !(MD.data.upgrades[id].cost.item && PROT[MD.data.upgrades[id].cost.item])) os.push({ c: MD.data.upgrades[id].cost.item ? 0 : MD.resources.upgradeCost(id), f: () => MD.resources.buyUpgrade(id) });
        for (const id in S.abilities) if (A.canLevel(id)) os.push({ c: A.levelCost(id) * 1.5, f: () => A.levelUp(id) });
        if (!os.length) break;
        os.sort((x, y) => x.c - y.c);
        if (S.resources.essence - os[0].c < reserve()) break;
        os[0].f();
      }
    }
    /** What the newest main realm is waiting on, in words. */
    b.waitingOn = function () {
      const S = MD.state, main = MD.data.realmOrder.filter(id => !MD.data.realms[id].secret && MD.data.realms[id].implemented);
      const next = main.find(id => !MD.realms.unlocked(id)); if (!next) return 'Every main realm is open.';
      const nr = MD.data.realms[next], st = MD.realms.reqStatus(next), miss = st.list.filter(x => !x.ok).map(x => x.text);
      if (b.goal) return nr.name + ': hunting ' + ((MD.data.enemies[b.goal.enemy] || {}).name || b.goal.enemy) + ' for ' + ((MD.data.items[b.goal.item] || {}).name || b.goal.item) + '.';
      const raidReq = (nr.unlock || []).find(u => u.type === 'raid' && !(S.raids.cleared[u.raid] > 0));
      if (raidReq) {
        const r = MD.data.raids[raidReq.raid]; if (!MD.raids.unlocked(r.id)) return nr.name + ': ' + miss.join(', ') + '.';
        const margins = r.phases.map(ph => C.estimate(MD.data.enemies[ph.enemy], r.mult, null, { boss: true }).margin), worst = Math.min.apply(null, margins);
        if (MD.resources.itemCount(r.key) < 1) {
          const rec = keyRecipe(r.key), c = rec ? MD.data.recipes[rec].cost : {};
          const mats = Object.keys(c).filter(k => k !== 'essence' && k !== 'research' && MD.resources.itemCount(k) < c[k]).map(k => (MD.data.items[k] || {}).name || k);
          if (!rec) return nr.name + ': ' + r.name + ' key (' + ((MD.data.items[r.key] || {}).name || r.key) + ') only drops.';
          if (mats.length) return nr.name + ': ' + r.name + ' key needs ' + mats.join(', ') + '.';
          if (c.essence && S.resources.essence < c.essence) return nr.name + ': saving ' + MD.fmt(c.essence) + ' Essence for the key to ' + r.name + ' (has ' + MD.fmt(S.resources.essence) + ').';
        }
        if (worst <= 1.1) return nr.name + ': ' + r.name + ' too strong (Great Sage odds ' + worst.toFixed(2) + ').';
        return nr.name + ': ' + r.name + ' ready.';
      }
      return nr.name + ': ' + (miss.join(', ') || 'opening') + '.';
    };
    b.status = function () {
      const S = MD.state;
      return { h: b.t / 3600, realm: MD.data.realms[S.realm.current].name, zone: C.zone().name, level: S.player.level, lives: S.prestige.count + 1,
        species: MD.evolution.species().name, essenceRate: MD.stats.get().essenceRate, deaths: S.stats.deaths, waiting: b.waitingOn() };
    };
    b.snapshot = function () {
      const S = MD.state, h = Math.round(b.t / 3600), code = MD.saveManager.exportString();
      const s = { h, code, realm: S.realm.current, level: S.player.level, lives: S.prestige.count + 1, essenceEarned: S.stats.essenceEarned, essenceRate: MD.stats.get().essenceRate, waiting: b.waitingOn() };
      b.snapshots.push(s); if (opts.onSnapshot) opts.onSnapshot(s); return s;
    };
    /** Advance gameSeconds of game time (0.1 s ticks; the bot acts once a game second). Returns false if an invariant broke. */
    b.run = function (gameSeconds) {
      current = b;
      const end = b.t + gameSeconds;
      while (b.t < end - 1e-9) {
        MD.loop.simulate(0.1); b.t += 0.1; clock.t = b.t;
        if (!MD.sage.has('autocast') && C.rt.phase === 'fighting') {
          if (C.rt.fight && MD.sage.analysis(C.rt.fight.enemy.id) < 100 && MD.state.player.mana > 30) C.focus();
          for (const id of MD.state.loadout) if (id && C.canCast(id) && C.shouldAutoCast(id)) C.cast(id, true);
        }
        if (b.t - b.lastBot >= 1) { b.lastBot = b.t; bot(); }
        const hNow = Math.floor((b.t + 1e-6) / 3600);
        if (hNow !== Math.floor((b.t - 0.1 + 1e-6) / 3600) && hNow % (opts.snapshotEvery || 1) === 0) b.snapshot();
        const S = MD.state;
        if (!isFinite(S.resources.essence) || !isFinite(S.player.hp)) { b.mark('invariant', 'error', 'Broken numbers at ' + (b.t / 3600).toFixed(2) + ' h'); return false; }
      }
      return true;
    };
    b.report = function () {
      return { kind: 'md-balance-report', version: MD.VERSION, created: new Date().toISOString(), settings: { prestige: opts.prestige, reserve: opts.reserve, startHour: opts.startHour, fromSave: !!opts.start },
        hours: +(b.t / 3600).toFixed(3), startHour: b.startT / 3600, realms: b.realms, events: b.events, deaths: b.deaths, lives: MD.state.prestige.count + 1,
        snapshots: b.snapshots.map(s => Object.assign({}, s)) };
    };
    return b;
  }
  MD.balanceBot = { create, stop() { current = null; } };
})(typeof window !== 'undefined' && window.MD ? window.MD : globalThis.MD);

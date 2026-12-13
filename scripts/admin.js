/* admin.js — admin mode: unlocked with a code in Settings; adds an Admin tab with full control.
   state.settings.admin (bool), adminGod (bool), adminSpeed (1–10). state.flags.adminUsed stays true once used, so
   later systems (e.g. achievements) can tell an admin-touched save apart.
   v1.108.0 admin console: every change runs through AD.op(), which keeps a copy of the state from just before it, so the
   last UNDO_MAX changes can be undone (in memory only, cleared on reload or slot switch). Snapshots keep up to SNAP_MAX
   whole saves per slot in local storage. Logic only (no DOM): the panel is scripts/adminui.js. lab.html loads this file too. */
(function (MD) {
  'use strict';
  const CODE = 'RIMURU-TEMPEST', LAB = 'GREAT-SAGE-LAB';
  const norm = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '-');
  const UNDO_MAX = 20, SNAP_MAX = 5, SNAP_KEY = n => 'md_admin_snaps_' + n;
  const clone = o => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
  /* Admin clock (v1.110.0): every Date in the game page runs `offset` ms ahead, so dailies, weeklies, seasons and timers can be
     rolled on purpose. 0 = the real time. Not installed where the host already fakes the clock (lab.html, tests). */
  const clock = { offset: 0 };
  if (typeof window !== 'undefined' && !window.MD_LAB_CLOCK && !window.MD_ADMIN_CLOCK) {
    const RealDate = window.Date;
    const ADate = function (...a) { if (!new.target) return RealDate(); return a.length ? new RealDate(...a) : new RealDate(RealDate.now() + clock.offset); };
    ADate.prototype = RealDate.prototype; ADate.now = () => RealDate.now() + clock.offset; ADate.UTC = RealDate.UTC; ADate.parse = RealDate.parse;
    window.Date = ADate; window.MD_ADMIN_CLOCK = clock; window.MD_REAL_DATE = window.MD_REAL_DATE || RealDate;
  }
  const KEEP = { predator: 1, greatSage: 1 }; // the two starting Uniques can never be removed
  const int = (v, lo, hi) => { v = Math.floor(+v); if (!isFinite(v)) return null; return Math.max(lo, hi == null ? v : Math.min(hi, v)); };

  const AD = MD.admin = {
    on() { return !!(MD.state && MD.state.settings.admin); },
    god() { return AD.on() && !!MD.state.settings.adminGod; },
    speed() { return AD.on() ? Math.max(1, Math.min(10, MD.state.settings.adminSpeed || 1)) : 1; },
    /** Pause (v1.108.0): the live game stops ticking; offline time on return still applies. */
    paused() { return AD.on() && !!MD.state.settings.adminPause; },
    setPaused(v) { if (!AD.on()) return; MD.state.settings.adminPause = !!v; MD.bus.emit('admin:changed'); },
    /** Multiplier the game loop uses: 0 while paused, else the game speed. */
    rate() { return AD.paused() ? 0 : AD.speed(); },

    /** Experimental features (e.g. the Constellation and Network research views): unlocked by a code, then a toggle. */
    labOn() { return !!(MD.state && MD.state.settings.labUnlocked && MD.state.settings.experimental); },
    unlockLab(code) {
      if (norm(code) !== LAB) return false;
      MD.state.settings.labUnlocked = true; MD.state.settings.experimental = true;
      MD.log('Great Sage opens the laboratory: experimental features are available (Settings → Code).', 'sage');
      MD.bus.emit('admin:changed');
      return true;
    },
    unlock(code) {
      if (norm(code) !== CODE) return false;
      MD.state.settings.admin = true; MD.state.flags.adminUsed = true;
      MD.log('Admin access granted.', 'warn');
      MD.bus.emit('admin:changed');
      return true;
    },
    revoke() {
      const se = MD.state.settings;
      se.admin = false; se.adminGod = false; se.adminSpeed = 1; se.adminPause = false; se.adminClock = 0; AD.history = []; if (typeof window !== 'undefined' && window.MD_ADMIN_CLOCK) window.MD_ADMIN_CLOCK.offset = 0;
      MD.log('Admin access removed.', 'info');
      MD.bus.emit('admin:changed');
      return true;
    },
    setGod(v) { if (!AD.on()) return; MD.state.settings.adminGod = !!v; },
    setSpeed(v) { if (!AD.on()) return; MD.state.settings.adminSpeed = Math.max(1, Math.min(10, Math.floor(+v) || 1)); },

    /** Every helper below refuses to run without admin access. */
    guard() { if (!AD.on()) throw new Error('Admin access required'); },
    done(what) { if (AD._inOp) return what; MD.stats.invalidate(); MD.log('Admin: ' + what + '.', 'warn'); MD.bus.emit('admin:changed'); return true; },

    /* ---- change log + undo (v1.108.0) ---- */
    history: [], // newest last: { t, what, before (state copy), undone }
    /** Run fn as one logged admin change. fn returns false (nothing changed), a string (what changed), or anything else
        (then `what` is used). The state from before is kept for undo. */
    op(what, fn) {
      AD.guard();
      const before = clone(MD.state);
      let r; AD._inOp = true;
      try { r = fn(); } finally { AD._inOp = false; }
      if (r === false || r == null) return false;
      const label = typeof r === 'string' ? r : what;
      AD.history.push({ t: Date.now(), what: label, before });
      while (AD.history.length > UNDO_MAX) AD.history.shift();
      return AD.done(label);
    },
    /** Undo the newest change (and anything that happened after it). */
    undo() {
      AD.guard(); const h = AD.history.pop(); if (!h) return false;
      AD.restore(h.before);
      MD.log('Admin: undid "' + h.what + '".', 'warn'); MD.bus.emit('admin:changed');
      return h.what;
    },
    restore(st) {
      st = MD.stateSchema.sanitize(clone(st));
      st.settings.admin = true; st.flags.adminUsed = true;
      MD.state = st; MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'admin' });
      MD.saveManager.save();
    },

    /* ---- snapshots: whole saves kept per slot in local storage ---- */
    snaps() { try { const a = JSON.parse(localStorage.getItem(SNAP_KEY(MD.saveManager.active())) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    writeSnaps(a) { localStorage.setItem(SNAP_KEY(MD.saveManager.active()), JSON.stringify(a)); },
    snapshot(label) {
      AD.guard();
      const a = AD.snaps(), st = MD.state;
      a.push({ t: Date.now(), label: String(label || '').slice(0, 40) || ('Lv ' + st.player.level + ' · ' + ((MD.data.realms[st.realm.current] || {}).name || '?')), data: JSON.stringify(st) });
      while (a.length > SNAP_MAX) a.shift();
      try { AD.writeSnaps(a); } catch (e) { throw new Error('Browser storage is full: delete a snapshot or a save slot first.'); }
      MD.log('Admin: snapshot taken.', 'warn'); MD.bus.emit('admin:changed');
      return true;
    },
    loadSnapshot(i) {
      const s = AD.snaps()[i]; if (!s) return false;
      return AD.op('loaded snapshot "' + s.label + '"', () => { AD.restore(JSON.parse(s.data)); return true; });
    },
    deleteSnapshot(i) { AD.guard(); const a = AD.snaps(); if (!a[i]) return false; a.splice(i, 1); AD.writeSnaps(a); MD.bus.emit('admin:changed'); return true; },


    /* ---- every system (v1.109.0) ---- */
    /** Read a value at a dotted state path ('beingX.faith'), or undefined. */
    getPath(path) { let o = MD.state; for (const k of String(path).split('.')) { if (o == null || typeof o !== 'object') return undefined; o = o[k]; } return o; },
    /** Set a number, boolean or text that already exists at a dotted state path; the new value keeps the old one's type. */
    setPath(path, v) {
      const keys = String(path).split('.'), last = keys.pop(); let o = MD.state;
      for (const k of keys) { if (o == null || typeof o !== 'object' || !(k in o)) return false; o = o[k]; }
      if (o == null || typeof o !== 'object' || !(last in o)) return false;
      const cur = o[last]; let nv;
      if (typeof cur === 'number') { nv = +v; if (!isFinite(nv)) return false; }
      else if (typeof cur === 'boolean') nv = v === true || v === 'true' || v === 'on' || v === 1 || v === '1';
      else if (typeof cur === 'string' || cur === null) nv = v === '' && cur === null ? null : String(v);
      else return false;
      return AD.op('', () => { o[last] = nv; MD.bus.emit('state:edited', { path }); return path + ' set to ' + nv; });
    },
    lockRealm(rid) {
      const r = MD.data.realms[rid]; if (!r || rid === 'jura' || !MD.state.realm.unlocked[rid]) return false;
      return AD.op('', () => { if (MD.state.realm.current === rid) { MD.state.realm.current = 'jura'; MD.state.realm.zone = MD.realms.ensureProgress('jura').lastZone; MD.combat.reset(true); } delete MD.state.realm.unlocked[rid]; MD.bus.emit('zone:changed'); return r.name + ' locked'; });
    },
    resetRealm(rid) {
      const r = MD.data.realms[rid]; if (!r || !r.implemented) return false;
      return AD.op('', () => { const z0 = r.zones[0].id; MD.state.realm.progress[rid] = { frontier: z0, zoneKills: {}, bossesDefeated: {}, lastZone: z0 }; if (MD.state.realm.current === rid) { MD.state.realm.zone = z0; MD.combat.reset(true); } MD.bus.emit('zone:changed'); return r.name + ' progress reset'; });
    },
    /** Travel anywhere (unlocks the realm), optionally straight to zone index zi (opens every zone up to it). */
    goTo(rid, zi) {
      const r = MD.data.realms[rid]; if (!r || !r.implemented) return false;
      if (MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) throw new Error('Leave the raid, dungeon, Tower, Grail War or Simulated Run first.');
      return AD.op('', () => {
        const st = MD.state; st.realm.unlocked[rid] = true; MD.realms.ensureProgress(rid);
        if (st.realm.current !== rid) MD.realms.travel(rid);
        zi = zi == null || zi === '' ? null : int(zi, 0, r.zones.length - 1);
        if (zi != null) {
          const p = st.realm.progress[rid];
          for (let i = 0; i < zi; i++) { const z = r.zones[i]; p.zoneKills[z.id] = Math.max(p.zoneKills[z.id] || 0, z.killsToClear || 0); if (z.boss) p.bossesDefeated[z.id] = true; }
          const main = r.zones.filter(z => !z.secret), zz = r.zones[zi];
          if (!zz.secret && main.indexOf(zz) > main.findIndex(z => z.id === p.frontier)) p.frontier = zz.id;
          st.realm.zone = zz.id; MD.combat.reset(true); MD.bus.emit('zone:changed');
        }
        return 'moved to ' + r.name + (zi != null ? ' › ' + r.zones[zi].name : '');
      });
    },
    setZone(rid, zid, field, v) { // field: 'kills' | 'boss'
      const r = MD.data.realms[rid], z = r && r.zones.find(x => x.id === zid); if (!z) return false;
      return AD.op('', () => {
        const p = MD.realms.ensureProgress(rid);
        if (field === 'kills') { const n = int(v, 0); if (n == null) return false; p.zoneKills[zid] = n; }
        else if (field === 'boss') { if (v) p.bossesDefeated[zid] = true; else delete p.bossesDefeated[zid]; }
        else return false;
        MD.bus.emit('zone:changed'); return z.name + ' ' + field + ' set to ' + v;
      });
    },
    spawn(enemyId) {
      if (!MD.data.enemies[enemyId]) return false;
      return AD.op('', () => { MD.combat.spawn(enemyId); return 'spawned ' + MD.data.enemies[enemyId].name; });
    },
    setEnemyHpPct(pct) {
      const f = MD.combat.rt.fight; if (!f) return false; pct = Math.max(0.0001, Math.min(100, +pct || 0));
      return AD.op('', () => { f.enemy.hp = f.enemy.maxHp * pct / 100; return 'enemy HP set to ' + pct + '%'; });
    },
    setAnalysis(enemyId, pct) {
      if (!MD.data.enemies[enemyId]) return false; pct = Math.max(0, Math.min(100, +pct || 0));
      return AD.op('', () => { if (pct >= 100) MD.sage.analyze(enemyId, 1000); MD.state.sage.analysis[enemyId] = pct; return MD.data.enemies[enemyId].name + ' analysis set to ' + pct + '%'; });
    },
    resetRaid(id) {
      if (!MD.data.raids[id]) return false;
      return AD.op('', () => { delete MD.state.raids.cleared[id]; delete MD.state.raids.best[id]; MD.bus.emit('raid:changed'); return MD.data.raids[id].name + ' reset'; });
    },
    setDungeonBest(id, n) {
      if (!MD.data.dungeons[id]) return false; n = int(n, 0); if (n == null) return false;
      return AD.op('', () => { if (n) MD.state.dungeons.best[id] = n; else delete MD.state.dungeons.best[id]; return MD.data.dungeons[id].name + ' best floor set to ' + n; });
    },
    /** Claim a dungeon's floor secrets (40/50, 100, 200) as if those floors were cleared; also raises its best floor. */
    dungeonSecrets(id) {
      const d = MD.data.dungeons[id]; if (!d) return false;
      return AD.op('', () => { const B = MD.state.dungeons.best; B[id] = Math.max(B[id] || 0, 200); return MD.dungeons.claimSecret(id, 200) && 'claimed the secrets of ' + d.name; });
    },
    setTreeNode(tree, id, lvl) { // tree: 'soul' | 'dragon'
      const D = tree === 'soul' ? MD.data.soulTree : MD.data.dragonTree, node = D && D[id]; if (!node) return false;
      const n = int(lvl, 0, node.max); if (n == null) return false;
      return AD.op('', () => { const t = tree === 'soul' ? MD.state.prestige.tree : MD.state.dragon.tree; if (n) t[id] = n; else delete t[id]; return node.name + ' set to ' + n; });
    },
    reincarnateNow() { return AD.op('', () => MD.prestige.reincarnate(true) && 'reincarnated (free)'); },
    setCode(id, mode) { // mode: 'on' | 'off' | 'remove'
      const c = MD.data.codes[id]; if (!c) return false;
      return AD.op('', () => {
        const se = MD.state.settings; if (!se.codes || typeof se.codes !== 'object') se.codes = {};
        if (mode === 'remove') { if (!(id in se.codes)) return false; delete se.codes[id]; }
        else { if (!(id in se.codes)) MD.codes.redeem(c.code); se.codes[id] = mode === 'on'; if (se.codes[id]) MD.codes.soloTheme(id); }
        MD.bus.emit('codes:changed', { id }); MD.stats.invalidate();
        return c.name + (mode === 'remove' ? ' removed' : ' switched ' + mode);
      });
    },
    setLore(id, on) {
      if (!MD.data.loreCodes[id]) return false;
      return AD.op('', () => { const fl = MD.state.flags; if (!fl.lore || typeof fl.lore !== 'object') fl.lore = {}; if (on) fl.lore[id] = true; else delete fl.lore[id]; return MD.data.loreCodes[id].name + (on ? ' found' : ' forgotten'); });
    },
    awakenSystem() { return AD.op('', () => { const se = MD.state.settings; if (!se.codes) se.codes = {}; if (!('player' in se.codes)) MD.codes.redeem('PLAYER'); return MD.system.awaken() && 'the System awakened'; }); },
    setBuilding(id, lvl) {
      const b = MD.data.buildings[id]; if (!b) return false; const n = int(lvl, 0, b.max); if (n == null) return false;
      return AD.op('', () => { const B = MD.state.tempest.buildings; if (n) B[id] = n; else delete B[id]; MD.bus.emit('tempest:changed'); return b.name + ' set to level ' + n; });
    },
    setAlly(id, on) {
      const a = MD.data.allies[id]; if (!a) return false;
      return AD.op('', () => {
        const T = MD.state.tempest;
        if (on) { if (T.allies[id]) return false; T.allies[id] = { kills: 0, evo: 0, sleepUntil: 0 }; }
        else { if (!T.allies[id]) return false; delete T.allies[id]; T.party = T.party.filter(x => x !== id); for (const b in T.posts) if (T.posts[b] === id) delete T.posts[b]; }
        MD.bus.emit('tempest:changed'); return a.name + (on ? ' joined' : ' left');
      });
    },


    /* ---- time, testing tools, inspector (v1.110.0) ---- */
    clockOffset() { return (typeof window !== 'undefined' && window.MD_ADMIN_CLOCK) ? window.MD_ADMIN_CLOCK.offset : 0; },
    /** Move the game's clock by ms (or back to the real time with null). Saved as settings.adminClock so a reload keeps it. */
    shiftClock(ms) {
      AD.guard(); const c = typeof window !== 'undefined' && window.MD_ADMIN_CLOCK; if (!c) return false;
      c.offset = ms == null ? 0 : Math.max(0, c.offset + (+ms || 0)); MD.state.settings.adminClock = c.offset;
      MD.log('Admin: the clock now runs ' + (c.offset ? MD.fmtTime(c.offset / 1000) + ' ahead' : 'on real time') + '.', 'warn'); MD.bus.emit('admin:changed');
      return true;
    },
    /** Long skip with the offline model (up to 7 days). */
    skipLong(minutes) {
      const sec = Math.max(1, Math.min(7 * 24 * 60, +minutes || 0)) * 60;
      return AD.op('', () => { const sum = MD.offline.apply(sec, { efficiency: 1, ignoreCap: true }); if (sum) MD.bus.emit('offline:summary', sum); return 'skipped ' + MD.fmtTime(sec) + ' (offline model)'; });
    },
    /** Real ticks: the live game runs `minutes` of game time as fast as it can, in chunks (onProgress(frac), onDone()). */
    realTicks(minutes, onProgress, onDone) {
      AD.guard(); if (AD.ticking) return false;
      const steps = Math.round(Math.max(1, Math.min(60, +minutes || 0)) * 600); let n = 0;
      const before = clone(MD.state), wasPaused = !!MD.state.settings.adminPause; MD.state.settings.adminPause = true; AD.ticking = { frac: 0 };
      const chunk = () => {
        try {
          const end = Math.min(steps, n + 400);
          for (; n < end; n++) MD.loop.simulate(0.1);
          AD.ticking.frac = n / steps; if (onProgress) onProgress(n / steps);
          if (n < steps) return setTimeout(chunk, 0);
        } catch (e) { console.error('[admin] real ticks', e); }
        AD.ticking = null; if (MD.state) MD.state.settings.adminPause = wasPaused;
        AD.history.push({ t: Date.now(), what: 'ran ' + Math.round(steps / 600) + ' min of real ticks', before }); while (AD.history.length > UNDO_MAX) AD.history.shift();
        AD.done('ran ' + Math.round(steps / 600) + ' min of real ticks'); if (onDone) onDone();
      };
      setTimeout(chunk, 0);
      return true;
    },
    giveRareFind(id) { if (!MD.data.rareFinds[id]) return false; return AD.op('', () => MD.rareFinds.gain(id, 1) !== false && 'found ' + MD.data.rareFinds[id].name); },
    offerMasks() { return AD.op('', () => { const m = MD.state.styles.mask; m.offer = MD.styles.offerMasks(); return 'Aha offers masks'; }); },

    /** Stat sources: every module with a mods() function, and the stat keys it adds to (non-zero only). */
    statSources() {
      const out = [];
      for (const k in MD) { const m = MD[k]; if (!m || typeof m !== 'object' || typeof m.mods !== 'function' || k === 'admin') continue;
        let r; try { r = m.mods(); } catch (e) { continue; }
        if (!r || typeof r !== 'object') continue;
        const vals = {}; for (const s in r) if (typeof r[s] === 'number' && r[s] !== 0 && isFinite(r[s])) vals[s] = r[s];
        if (Object.keys(vals).length) out.push({ src: k, vals });
      }
      return out;
    },

    /* ---- scenario presets ---- */
    /** Load a preset: 'fresh', 'max', or a balance-bot save code (base64 export). The current game is replaced (undoable);
        your settings except codes stay. */
    loadPreset(kind, code, label) {
      return AD.op('', () => {
        const keep = clone(MD.state.settings);
        if (kind === 'fresh') { MD.newGame(); }
        else if (kind === 'code') {
          const bin = atob(String(code).trim()), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const obj = JSON.parse(new TextDecoder().decode(bytes)); MD.state = MD.stateSchema.sanitize(obj.data || obj);
        } else if (kind !== 'max') return false;
        const codes = MD.state.settings.codes; MD.state.settings = Object.assign(keep, { codes: kind === 'fresh' ? {} : codes });
        MD.state.settings.admin = true; MD.state.flags.adminUsed = true; MD.state.meta.lastSave = MD.state.meta.lastTick = Date.now();
        if (kind === 'max') {
          const was = AD._inOp; AD._inOp = true;
          try { AD.unlockRealms(); for (const id in MD.data.realms) if (MD.data.realms[id].implemented) AD.clearRealm(id); AD.giveAllAbilities(); AD.maxLevels(); AD.maxMastery(); AD.evolveAllSkills(); AD.giveAllGear(); AD.finishResearch(); AD.analyseAll(); AD.setSpecies(MD.data.species.length - 1); }
          finally { AD._inOp = was; }
          for (const k of AD.RESOURCES) MD.state.resources[k] = 1e15;
        }
        MD.combat.reset(); MD.bus.emit('state:loaded', { source: 'admin' }); MD.saveManager.save();
        return 'loaded preset: ' + (label || kind);
      });
    },

    /* ---- save doctor: a read-only report, then one-click fixes ---- */
    doctor() {
      AD.guard(); const st = MD.state, D = MD.data, out = [];
      const add = (path, what, fix) => out.push({ path, what, fix: !!fix });
      for (const id in st.abilities) if (!D.abilities[id]) add('abilities.' + id, 'unknown ability', 1);
      for (const id in st.items) if (!D.items[id]) add('items.' + id, 'unknown item', 1);
      for (const id in st.equipment.owned) if (!D.equipment[id]) add('equipment.owned.' + id, 'unknown gear', 1);
      for (const s in st.equipment.equipped) { const id = st.equipment.equipped[s], d = D.equipment[id];
        if (!d || !st.equipment.owned[id]) add('equipment.equipped.' + s, 'equipped gear not owned (' + id + ')', 1);
        else if (MD.equipment.slotsFor(d).indexOf(s) < 0) add('equipment.equipped.' + s, d.name + ' is in the wrong slot', 1); }
      for (const id in st.sage.analysis) if (!D.enemies[id]) add('sage.analysis.' + id, 'analysis of an unknown enemy', 1);
      st.loadout.forEach((id, i) => { if (id && !st.abilities[id]) add('loadout.' + i, 'loadout holds an ability you do not own (' + id + ')', 1); });
      if (st.loadout.length !== MD.evolution.slotCount()) add('loadout', 'loadout has ' + st.loadout.length + ' slots, the species allows ' + MD.evolution.slotCount(), 1);
      for (const k of ['stand', 'hero', 'servant']) if (st[k] && !st.abilities[st[k]]) add(k, k + ' slot holds an ability you do not own', 1);
      for (const r in st.realm.unlocked) if (!D.realms[r]) add('realm.unlocked.' + r, 'unknown realm', 1);
      if (!D.realms[st.realm.current]) add('realm.current', 'current realm does not exist', 1);
      (function walk(o, path, depth) {
        if (depth > 6 || o == null) return;
        for (const k in o) { const v = o[k], p = path ? path + '.' + k : k;
          if (typeof v === 'number' && !isFinite(v) && v !== Infinity) add(p, 'not a number (' + v + ')', 1);
          else if (v && typeof v === 'object') walk(v, p, depth + 1); }
      })(st, '', 0);
      for (const k of AD.RESOURCES) if (st.resources[k] < 0) add('resources.' + k, 'negative', 1);
      // what the loader's own cleaning would change
      try { const a = JSON.stringify(st), b = JSON.stringify(MD.stateSchema.sanitize(clone(st))); if (a !== b) add('(whole save)', 'the loader would clean something on the next load', 1); } catch (e) { add('(whole save)', 'the loader fails on this save: ' + e.message, 0); }
      return out;
    },
    doctorFix() {
      return AD.op('', () => {
        const n = AD.doctor().filter(x => x.fix).length; if (!n) return false;
        const st = MD.state, D = MD.data;
        for (const id of Object.keys(st.abilities)) if (!D.abilities[id]) AD._drop(id);
        for (const id of Object.keys(st.items)) if (!D.items[id]) delete st.items[id];
        for (const id of Object.keys(st.equipment.owned)) if (!D.equipment[id]) delete st.equipment.owned[id];
        for (const s of Object.keys(st.equipment.equipped)) { const id = st.equipment.equipped[s], d = D.equipment[id]; if (!d || !st.equipment.owned[id] || MD.equipment.slotsFor(d).indexOf(s) < 0) delete st.equipment.equipped[s]; }
        for (const id of Object.keys(st.sage.analysis)) if (!D.enemies[id]) delete st.sage.analysis[id];
        st.loadout = st.loadout.map(id => id && st.abilities[id] ? id : null); const sc = MD.evolution.slotCount(); while (st.loadout.length < sc) st.loadout.push(null); st.loadout.length = sc;
        for (const k of ['stand', 'hero', 'servant']) if (st[k] && !st.abilities[st[k]]) st[k] = null;
        for (const r of Object.keys(st.realm.unlocked)) if (!D.realms[r]) delete st.realm.unlocked[r];
        if (!D.realms[st.realm.current]) { st.realm.current = 'jura'; st.realm.zone = MD.realms.ensureProgress('jura').lastZone; }
        for (const k of AD.RESOURCES) if (!(st.resources[k] >= 0)) st.resources[k] = 0;
        MD.state = MD.stateSchema.sanitize(st); MD.state.settings.admin = true; MD.combat.reset(); MD.bus.emit('state:loaded', { source: 'admin' }); MD.saveManager.save();
        return 'save doctor fixed ' + n + ' problem' + (n === 1 ? '' : 's');
      });
    },
    /** Changed leaf paths between the current state and another state object (for the raw editor's diff). */
    diff(other, limit) {
      const out = [], L = limit || 200;
      (function walk(a, b, p) {
        if (out.length >= L) return;
        if (a && b && typeof a === 'object' && typeof b === 'object') { const ks = new Set(Object.keys(a).concat(Object.keys(b))); for (const k of ks) walk(a[k], b[k], p ? p + '.' + k : k); return; }
        if (a !== b && !(typeof a === 'number' && typeof b === 'number' && isNaN(a) && isNaN(b))) out.push({ path: p, from: a, to: b });
      })(MD.state, other, '');
      return out;
    },

    /* ---- setters that can also take things away (v1.108.0) ---- */
    RESOURCES: ['essence', 'research', 'evoPoints', 'fragments', 'prestige'],
    setResource(k, v) {
      if (AD.RESOURCES.indexOf(k) < 0) return false; v = +v; if (!isFinite(v)) return false;
      return AD.op('', () => { MD.state.resources[k] = Math.max(0, v); return k + ' set to ' + MD.fmt(MD.state.resources[k]); });
    },
    setPlayer(field, v) {
      const P = MD.state.player, s = MD.stats.get();
      return AD.op('', () => {
        if (field === 'name') { P.name = String(v || '').slice(0, 24) || 'Nameless Slime'; return 'name set to ' + P.name; }
        const n = int(v, field === 'level' ? 1 : 0); if (n == null) return false;
        if (field === 'level') { P.level = n; P.xp = 0; }
        else if (field === 'xp') P.xp = n;
        else if (field === 'hp') P.hp = Math.min(n, s.maxHp);
        else if (field === 'mana') P.mana = Math.min(n, s.maxMana);
        else return false;
        return 'player ' + field + ' set to ' + MD.fmt(P[field]);
      });
    },
    setLevelOf(sys, v) { // 'predator' | 'sage': level can go down too
      const n = int(v, 1); if (n == null || (sys !== 'predator' && sys !== 'sage')) return false;
      return AD.op('', () => { const o = MD.state[sys]; o.level = n; o.xp = 0; if (sys === 'predator') MD.predator.recheckAll(); else MD.sage.fillSlots(); return (sys === 'sage' ? 'Great Sage' : 'Predator') + ' level set to ' + n; });
    },
    removeAbility(id) {
      if (KEEP[id] || !MD.abilities.owned(id)) return false;
      return AD.op('', () => { AD._drop(id); return 'removed ' + MD.data.abilities[id].name; });
    },
    _drop(id) {
      const st = MD.state;
      delete st.abilities[id]; delete st.autoCast[id];
      const i = st.loadout.indexOf(id); if (i >= 0) st.loadout[i] = null;
      for (const k of ['stand', 'hero', 'servant']) if (st[k] === id) st[k] = null;
      MD.bus.emit('loadout:changed');
    },
    removeAllAbilities() {
      return AD.op('', () => { let n = 0; for (const id of Object.keys(MD.state.abilities)) if (!KEEP[id]) { AD._drop(id); n++; } return n ? 'removed ' + n + ' abilities' : false; });
    },
    /** field: 'level' | 'mastery' (mastery level 0–10) | 'stage' (evolution stage 0–max). Grants the ability first if needed. */
    setAbility(id, field, v) {
      const d = MD.data.abilities[id], A = MD.abilities; if (!d) return false;
      return AD.op('', () => {
        if (!A.owned(id)) A.acquire(id, 'admin');
        const a = MD.state.abilities[id];
        if (field === 'level') { const up = A.view(id).upgrade, n = int(v, 1, up ? up.maxLevel : 1); if (n == null) return false; a.level = n; }
        else if (field === 'mastery') { const n = int(v, 0, A.MASTERY_MAX); if (n == null) return false; a.mastery = n ? A.MASTERY_PTS[n - 1] : 0; }
        else if (field === 'stage') { const n = int(v, 0, A.maxStage(id)); if (n == null) return false; a.stage = n; MD.bus.emit('ability:evolved', { id }); }
        else return false;
        return A.view(id).name + ' ' + field + ' set to ' + v;
      });
    },
    equipAbility(id, slot) {
      const A = MD.abilities, d = MD.data.abilities[id]; if (!d) return false;
      return AD.op('', () => {
        if (!A.owned(id)) A.acquire(id, 'admin');
        if (d.stand) return A.equipStand(id) !== false && 'summoned ' + d.name;
        if (d.hero) { MD.state.hero = id; return 'hero power set to ' + d.name; }
        if (d.servant) { MD.state.servant = id; return 'Servant set to ' + d.name; }
        if (!d.slottable) return false;
        const s = slot == null || slot === '' ? null : int(slot, 0, MD.state.loadout.length - 1);
        return A.equip(id, s) && d.name + ' equipped';
      });
    },
    setItem(id, n) {
      if (!MD.data.items[id]) return false; n = int(n, 0); if (n == null) return false;
      return AD.op('', () => { if (n) MD.state.items[id] = n; else delete MD.state.items[id]; MD.bus.emit('items:changed'); return MD.data.items[id].name + ' set to ' + n; });
    },
    clearItems() { return AD.op('', () => { const n = Object.keys(MD.state.items).length; if (!n) return false; MD.state.items = {}; MD.bus.emit('items:changed'); return 'every item removed'; }); },
    removeGear(id) {
      if (!MD.equipment.owned(id)) return false;
      return AD.op('', () => { MD.equipment.unequip(id); delete MD.state.equipment.owned[id]; MD.bus.emit('equipment:changed'); return 'removed ' + MD.data.equipment[id].name; });
    },
    /** field: 'level' | 'quality' */
    setGear(id, field, v) {
      const d = MD.data.equipment[id]; if (!d) return false;
      return AD.op('', () => {
        if (!MD.equipment.owned(id)) MD.equipment.gain(id, 'raid');
        const o = MD.state.equipment.owned[id];
        if (field === 'level') { const n = int(v, 1, MD.equipment.maxLevel()); if (n == null) return false; o.level = n; }
        else if (field === 'quality') { v = +v; if (!isFinite(v)) return false; o.quality = Math.max(0.5, Math.min(1.5, v)); }
        else return false;
        MD.bus.emit('equipment:changed');
        return d.name + ' ' + field + ' set to ' + v;
      });
    },
    equipGear(id) {
      const d = MD.data.equipment[id]; if (!d) return false;
      return AD.op('', () => { if (!MD.equipment.owned(id)) MD.equipment.gain(id, 'raid'); if (MD.equipment.equippedIn(id)) return MD.equipment.unequip(id) && d.name + ' unequipped'; return MD.equipment.equip(id) && d.name + ' equipped'; });
    },


    addResource(k, n) {
      AD.guard(); n = +n; if (!isFinite(n)) return false;
      if (k === 'level') { MD.state.player.level = Math.max(1, Math.floor(n)); return AD.done('player level set to ' + MD.state.player.level); }
      if (k === 'predatorLevel') { MD.state.predator.level = Math.max(1, Math.floor(n)); MD.predator.recheckAll(); return AD.done('Predator level set to ' + n); }
      if (k === 'sageLevel') { MD.state.sage.level = Math.max(1, Math.floor(n)); MD.sage.fillSlots(); return AD.done('Great Sage level set to ' + n); }
      if (!(k in MD.state.resources)) return false;
      MD.state.resources[k] = Math.max(0, MD.state.resources[k] + n);
      return AD.done((n >= 0 ? '+' : '') + MD.fmt(n) + ' ' + k);
    },
    giveItem(id, n) { AD.guard(); if (!MD.data.items[id]) return false; MD.resources.addItem(id, Math.max(1, Math.floor(+n || 1))); return AD.done('gave ' + n + '× ' + MD.data.items[id].name); },
    giveAllItems(n) { AD.guard(); for (const id in MD.data.items) MD.resources.addItem(id, Math.max(1, Math.floor(+n || 1))); return AD.done('gave ' + n + '× every item'); },
    giveAbility(id) { AD.guard(); if (!MD.data.abilities[id] || MD.abilities.owned(id)) return false; MD.abilities.acquire(id, 'admin'); return AD.done('granted ' + MD.data.abilities[id].name); },
    giveAllAbilities() { AD.guard(); for (const id in MD.data.abilities) if (MD.data.abilities[id].source.type !== 'fusion') MD.abilities.acquire(id, 'admin'); return AD.done('granted every ability'); },
    maxMastery() { AD.guard(); for (const id in MD.state.abilities) MD.state.abilities[id].mastery = Math.max(MD.state.abilities[id].mastery, 1150); return AD.done('every owned ability at mastery 10'); },
    maxLevels() { AD.guard(); for (const id in MD.state.abilities) { const d = MD.abilities.view(id); if (d.upgrade) MD.state.abilities[id].level = d.upgrade.maxLevel; } return AD.done('every owned ability at max level'); },
    giveGear(id) { AD.guard(); if (!MD.data.equipment[id]) return false; MD.equipment.gain(id, 'raid'); return AD.done('gave ' + MD.data.equipment[id].name); },
    giveAllGear() { AD.guard(); for (const id in MD.data.equipment) if (!MD.equipment.owned(id)) MD.equipment.gain(id, 'raid'); return AD.done('gave every piece of gear'); },
    analyseAll() { AD.guard(); for (const id in MD.data.enemies) MD.sage.analyze(id, 1000); for (const id in MD.data.enemies) MD.state.sage.analysis[id] = 100; return AD.done('every enemy fully analysed'); },
    finishResearch() {
      AD.guard(); const R = MD.state.sage.research;
      for (const id in MD.data.research) if (!MD.data.research[id].repeatable) R.done[id] = true;
      R.slots = []; R.queue = [];
      MD.bus.emit('research:changed');
      return AD.done('all research completed');
    },
    unlockRealms() {
      AD.guard();
      for (const id in MD.data.realms) if (MD.data.realms[id].implemented) { MD.state.realm.unlocked[id] = true; MD.realms.ensureProgress(id); }
      return AD.done('every realm unlocked');
    },
    clearRealm(rid) {
      AD.guard(); const r = MD.data.realms[rid]; if (!r || !r.implemented) return false;
      MD.state.realm.unlocked[rid] = true; MD.realms.ensureProgress(rid);
      const p = MD.state.realm.progress[rid];
      for (const z of r.zones) { p.zoneKills[z.id] = Math.max(p.zoneKills[z.id] || 0, z.killsToClear); if (z.boss) { p.bossesDefeated[z.id] = true; const g = MD.data.enemies[z.boss].grantOnDefeat; if (g) MD.abilities.acquire(g, 'admin'); } }
      const main = r.zones.filter(z => !z.secret); p.frontier = main[main.length - 1].id;
      return AD.done(r.name + ' cleared');
    },
    clearRaid(id) {
      AD.guard(); const r = MD.data.raids[id]; if (!r) return false;
      const st = MD.state.raids, first = !st.cleared[id];
      st.cleared[id] = (st.cleared[id] || 0) + 1; st.best[id] = r.phases.length;
      if (first) { for (const a of r.exclusive.abilities) MD.abilities.acquire(a, 'admin: ' + r.name); for (const e of r.exclusive.equipment) if (!MD.equipment.owned(e)) MD.equipment.gain(e, 'raid'); }
      MD.bus.emit('raid:changed');
      return AD.done(r.name + ' marked cleared');
    },
    setSpecies(i) { AD.guard(); i = Math.floor(+i); if (!(i >= 0 && i < MD.data.species.length)) return false; MD.state.evolution.species = i; const slots = MD.evolution.slotCount(); while (MD.state.loadout.length < slots) MD.state.loadout.push(null); MD.state.loadout.length = slots; MD.bus.emit('loadout:changed'); return AD.done('species set to ' + MD.data.species[i].name); },
    setUnique(skill, i) {
      AD.guard(); i = Math.floor(+i); const chain = MD.data.uniques[skill]; if (!chain || !(i >= 0 && i < chain.length)) return false;
      MD.state.evolution.uniques[skill] = i;
      for (let t = 1; t <= i; t++) { const c = chain[t].consumes; if (c && MD.state.abilities[c]) { MD.state.abilities[c].mergedInto = skill; MD.abilities.unequip(c); } }
      if (skill === 'greatSage') { MD.sage.fillSlots(); MD.evolution.grantRaphaelBranches(); }
      return AD.done(skill + ' set to ' + chain[i].name);
    },
    evolveAllSkills() { AD.guard(); for (const id in MD.data.skillEvolutions) if (MD.abilities.owned(id) && MD.abilities.stage(id) < MD.abilities.maxStage(id)) { const a = MD.state.abilities[id]; a.stage = MD.abilities.maxStage(id); a.level = 1; a.mastery = 0; } MD.stats.invalidate(); return AD.done('every owned skill evolved to its last stage'); },
    heal() { AD.guard(); const s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; return AD.done('fully healed'); },
    killEnemy() { AD.guard(); const f = MD.combat.rt.fight; if (!f) return false; f.enemy.hp = 0; f.enemy.def.traits && (f.enemy.undyingUsed = true); return AD.done('enemy struck down'); },
    timeSkip(minutes) {
      AD.guard(); const sec = Math.max(1, Math.min(24 * 60, +minutes || 0)) * 60;
      const sum = MD.offline.apply(sec, { efficiency: 1, ignoreCap: true });
      if (sum) MD.bus.emit('offline:summary', sum);
      return AD.done('skipped ' + MD.fmtTime(sec));
    },
    stateJSON() { AD.guard(); return JSON.stringify(MD.state, null, 1); },
    applyJSON(text) {
      AD.guard();
      let raw; try { raw = JSON.parse(text); } catch (e) { throw new Error('Not valid JSON: ' + e.message); }
      const st = MD.stateSchema.sanitize(raw);
      st.settings.admin = true; st.flags.adminUsed = true;
      MD.state = st; MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'admin' });
      MD.saveManager.save();
      return AD.done('state replaced from JSON');
    }
  };

  /* Undo never crosses a load: a slot switch, import or reset starts a fresh history. */
  if (MD.bus) MD.bus.on('state:loaded', p => {
    if (!p || p.source !== 'admin') AD.history = [];
    const c = typeof window !== 'undefined' && window.MD_ADMIN_CLOCK; if (c && MD.state) c.offset = MD.state.settings.admin ? Math.max(0, +MD.state.settings.adminClock || 0) : 0;
  });

  /* The older one-click helpers become logged, undoable changes too. */
  for (const k of ['addResource', 'giveItem', 'giveAllItems', 'giveAbility', 'giveAllAbilities', 'maxMastery', 'maxLevels', 'giveGear', 'giveAllGear',
    'analyseAll', 'finishResearch', 'unlockRealms', 'clearRealm', 'clearRaid', 'setSpecies', 'setUnique', 'evolveAllSkills', 'heal', 'killEnemy', 'timeSkip', 'applyJSON']) {
    const f = AD[k];
    AD[k] = function (...args) { return AD.op(k, () => f.apply(AD, args)); };
  }
})(window.MD);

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
      se.admin = false; se.adminGod = false; se.adminSpeed = 1; se.adminPause = false; AD.history = [];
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
  if (MD.bus) MD.bus.on('state:loaded', p => { if (!p || p.source !== 'admin') AD.history = []; });

  /* The older one-click helpers become logged, undoable changes too. */
  for (const k of ['addResource', 'giveItem', 'giveAllItems', 'giveAbility', 'giveAllAbilities', 'maxMastery', 'maxLevels', 'giveGear', 'giveAllGear',
    'analyseAll', 'finishResearch', 'unlockRealms', 'clearRealm', 'clearRaid', 'setSpecies', 'setUnique', 'evolveAllSkills', 'heal', 'killEnemy', 'timeSkip', 'applyJSON']) {
    const f = AD[k];
    AD[k] = function (...args) { return AD.op(k, () => f.apply(AD, args)); };
  }
})(window.MD);

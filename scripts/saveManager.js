/* saveManager.js — localStorage persistence, save slots, backups, export/import, reset, corruption recovery.
   Save slots: SLOTS games side by side. Slot 1 uses the original keys (md_save, md_save_backup), so older saves are slot 1;
   slot n uses md_save_s<n> (+ _backup). The active slot is in md_slot; md_slots_meta keeps a small summary per slot for the
   list. Switching saves the current game, marks the manager as switching (no more saves from this page) and the UI
   reloads the page, so the normal boot (load, offline progress) runs for the other slot. */
(function (MD) {
  'use strict';
  const SLOTS = 3, ACTIVE = 'md_slot', META = 'md_slots_meta', CORRUPT = 'md_save_corrupt', CORRUPT_AT = 'md_save_corrupt_at';
  const keyOf = n => (n === 1 ? 'md_save' : 'md_save_s' + n), backupOf = n => keyOf(n) + '_backup';

  // Storage that falls back to memory when localStorage is unavailable (private mode, tests).
  const memory = {};
  function store() {
    try {
      const ls = (typeof localStorage !== 'undefined') ? localStorage : null;
      if (ls) { ls.setItem('__md_probe', '1'); ls.removeItem('__md_probe'); return ls; }
    } catch (e) { /* fall through */ }
    return { getItem: k => (k in memory ? memory[k] : null), setItem: (k, v) => { memory[k] = String(v); }, removeItem: k => { delete memory[k]; } };
  }

  function encode(str) {
    const bytes = new TextEncoder().encode(str); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function decode(b64) {
    const bin = atob(b64.trim()), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  /** Parse a stored/exported envelope or raw state, then migrate + sanitise. Throws on failure. */
  function parse(json) {
    const obj = JSON.parse(json);
    const data = obj && obj.data && typeof obj.data === 'object' ? obj.data : obj;
    if (!data || !data.player || !data.resources) throw new Error('Not a Multiverse Devourer save');
    return MD.stateSchema.sanitize(data);
  }

  /** A small summary of a game for the slot list (works on raw, unsanitised data too). */
  function summary(d) {
    const D = MD.data, sp = d.evolution && D.species[d.evolution.species], r = d.realm && D.realms[d.realm.current];
    return { name: String((d.player && d.player.name) || 'Slime').slice(0, 24), level: (d.player && d.player.level) || 1,
      species: sp ? sp.name : 'Slime', realm: r ? r.name : '?', playtime: (d.meta && d.meta.playtime) || 0,
      t: (d.meta && d.meta.lastSave) || 0, reincarnations: (d.prestige && d.prestige.count) || 0, ascensions: (d.dragon && d.dragon.count) || 0, admin: !!(d.flags && d.flags.adminUsed),
      challenges: Object.keys((d.settings && d.settings.codes) || {}).filter(id => d.settings.codes[id] && D.codes && D.codes[id] && D.codes[id].kind === 'challenge') };
  }
  function readMeta(s) { try { const m = JSON.parse(s.getItem(META) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }

  const SM = MD.saveManager = {
    usingMemory: false,
    SLOTS,
    switching: false,
    keyOf, backupOf,
    /** The active slot (1…SLOTS). */
    active() { try { const n = parseInt(store().getItem(ACTIVE), 10); return n >= 1 && n <= SLOTS ? n : 1; } catch (e) { return 1; } },
    /** Every slot: { n, active, empty, info: summary | null }. */
    slots() {
      const s = store(), meta = readMeta(s), a = SM.active(), out = [];
      for (let n = 1; n <= SLOTS; n++) {
        const raw = s.getItem(keyOf(n)); let info = null;
        if (n === a && MD.state) info = summary(MD.state);
        else if (raw) { info = meta[n] || null; if (!info) { try { const o = JSON.parse(raw); info = summary(o && o.data ? o.data : o); } catch (e) { info = { damaged: true }; } } }
        out.push({ n, active: n === a, empty: !raw && !(n === a && MD.state), info });
      }
      return out;
    },
    /** Save this game, make slot n active. The caller reloads the page (an empty slot starts a new game). */
    switchTo(n) {
      n = n | 0; if (n < 1 || n > SLOTS || n === SM.active() || SM.switching) return false;
      if (!SM.save()) return false;
      store().setItem(ACTIVE, String(n)); SM.switching = true;
      return true;
    },
    /** Copy the current game into another slot (replacing what is there). */
    copyTo(n) {
      n = n | 0; const a = SM.active(); if (n < 1 || n > SLOTS || n === a) return false;
      if (!SM.save()) return false;
      const s = store(); s.setItem(keyOf(n), s.getItem(keyOf(a))); s.removeItem(backupOf(n));
      const m = readMeta(s); m[n] = m[a]; s.setItem(META, JSON.stringify(m));
      MD.bus.emit('save:slots', {}); return true;
    },
    /** Delete another slot's game (the active one is reset with reset()). */
    deleteSlot(n) {
      n = n | 0; if (n < 1 || n > SLOTS || n === SM.active()) return false;
      const s = store(); s.removeItem(keyOf(n)); s.removeItem(backupOf(n));
      const m = readMeta(s); delete m[n]; s.setItem(META, JSON.stringify(m));
      MD.bus.emit('save:slots', {}); return true;
    },
    save() {
      const st = MD.state; if (!st || SM.switching) return false;
      try {
        const s = store(), n = SM.active(), KEY = keyOf(n);
        st.meta.lastSave = Date.now();
        const json = JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave, data: st });
        const prev = s.getItem(KEY);
        if (prev) { try { JSON.parse(prev); s.setItem(backupOf(n), prev); } catch (e) { /* keep older backup */ } }
        s.setItem(KEY, json);
        try { const m = readMeta(s); m[n] = summary(st); s.setItem(META, JSON.stringify(m)); } catch (e) { /* summary is optional */ }
        MD.bus.emit('save:done', { t: st.meta.lastSave });
        return true;
      } catch (e) {
        console.error('[save]', e);
        MD.bus.emit('save:error', { error: String(e.message || e) });
        return false;
      }
    },

    /** Load main → backup → new game. Returns { source, warning }. Sets MD.state. */
    load() {
      const s = store(), n = SM.active(); let warning = null;
      const main = s.getItem(keyOf(n));
      if (main) {
        try { MD.state = parse(main); return { source: 'main' }; }
        catch (e) {
          console.warn('[load] main save unreadable', e);
          s.setItem(CORRUPT, main); s.setItem(CORRUPT_AT, String(Date.now()));
          warning = 'Your save could not be read (' + (e.message || e) + '). ';
        }
      }
      const backup = s.getItem(backupOf(n));
      if (backup) {
        try {
          MD.state = parse(backup);
          return { source: 'backup', warning: (warning || '') + 'The previous backup save was restored.' };
        } catch (e) { warning = (warning || '') + 'The backup was also unreadable. '; }
      }
      MD.newGame();
      return { source: 'new', warning: warning ? warning + 'A new game was started; the damaged save was kept in storage as "' + CORRUPT + '".' : null };
    },

    /** The damaged save kept from a failed load, if any: { text, bytes, at (ms or null) }. */
    corruptSave() {
      try {
        const s = store(), text = s.getItem(CORRUPT); if (!text) return null;
        const at = +s.getItem(CORRUPT_AT) || null;
        return { text, bytes: text.length, at };
      } catch (e) { return null; }
    },
    /** Load the kept damaged save (e.g. after a loading bug was fixed). Replaces the current game. Throws a readable error. */
    restoreCorrupt() {
      const c = SM.corruptSave(); if (!c) throw new Error('No damaged save is stored.');
      let st;
      try { st = parse(c.text); } catch (e) { throw new Error('It still cannot be read: ' + (e.message || e)); }
      MD.state = st;
      MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'restore' });
      SM.save();
      SM.discardCorrupt();
      return true;
    },
    /** The damaged save as an export code (same format as Export, so it can be imported or shared for diagnosis). */
    corruptExportString() { const c = SM.corruptSave(); return c ? encode(c.text) : null; },
    discardCorrupt() { try { const s = store(); s.removeItem(CORRUPT); s.removeItem(CORRUPT_AT); } catch (e) { /* storage unavailable */ } return true; },

    exportString() {
      const st = MD.state; st.meta.lastSave = Date.now();
      return encode(JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave, data: st }));
    },
    /** Replace the current game with an exported string. Throws a readable error on failure. */
    importString(str) {
      if (!str || !str.trim()) throw new Error('Paste an exported save first.');
      let json;
      const t = str.trim();
      if (t[0] === '{') json = t; // a raw save file (e.g. a downloaded damaged save)
      else { try { json = decode(t); } catch (e) { throw new Error('That text is not valid export data.'); } }
      let st;
      try { st = parse(json); } catch (e) { throw new Error('Save data is damaged or from another game: ' + (e.message || e)); }
      st.meta.lastSave = Date.now(); // imported saves do not award offline time
      MD.state = st;
      MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'import' });
      SM.save();
      return true;
    },

    reset() {
      const s = store();
      s.removeItem(keyOf(SM.active())); s.removeItem(backupOf(SM.active()));
      MD.newGame();
      MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'reset' });
      SM.save();
    },
    /** The stored save text of slot n (the active slot is saved first so it is current), or null. */
    rawSlot(n) { n = n | 0; if (n < 1 || n > SLOTS) return null; if (n === SM.active() && MD.state) SM.save(); try { return store().getItem(keyOf(n)); } catch (e) { return null; } },
    /** Put a save text into slot n. The active slot is replaced like an import; another slot is checked, then stored. Throws a readable error. */
    writeSlot(n, text) {
      n = n | 0; if (n < 1 || n > SLOTS) throw new Error('No such save slot.');
      if (n === SM.active()) return SM.importString(text);
      let st; try { st = parse(text); } catch (e) { throw new Error('That save is damaged or from another game: ' + (e.message || e)); }
      const s = store(), prev = s.getItem(keyOf(n)); if (prev) { try { JSON.parse(prev); s.setItem(backupOf(n), prev); } catch (e) { /* keep older backup */ } }
      s.setItem(keyOf(n), JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave || Date.now(), data: st }));
      const m = readMeta(s); m[n] = summary(st); s.setItem(META, JSON.stringify(m));
      MD.bus.emit('save:slots', {}); return true;
    },
    _encode: encode, _decode: decode, _summary: summary
  };
})(window.MD);

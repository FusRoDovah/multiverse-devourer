/* saveManager.js — localStorage persistence, backup slot, export/import, reset, corruption recovery. */
(function (MD) {
  'use strict';
  const KEY = 'md_save', BACKUP = 'md_save_backup', CORRUPT = 'md_save_corrupt', CORRUPT_AT = 'md_save_corrupt_at';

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

  const SM = MD.saveManager = {
    usingMemory: false,
    save() {
      const st = MD.state; if (!st) return false;
      try {
        const s = store();
        st.meta.lastSave = Date.now();
        const json = JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave, data: st });
        const prev = s.getItem(KEY);
        if (prev) { try { JSON.parse(prev); s.setItem(BACKUP, prev); } catch (e) { /* keep older backup */ } }
        s.setItem(KEY, json);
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
      const s = store(); let warning = null;
      const main = s.getItem(KEY);
      if (main) {
        try { MD.state = parse(main); return { source: 'main' }; }
        catch (e) {
          console.warn('[load] main save unreadable', e);
          s.setItem(CORRUPT, main); s.setItem(CORRUPT_AT, String(Date.now()));
          warning = 'Your save could not be read (' + (e.message || e) + '). ';
        }
      }
      const backup = s.getItem(BACKUP);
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
      s.removeItem(KEY); s.removeItem(BACKUP);
      MD.newGame();
      MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'reset' });
      SM.save();
    },
    _encode: encode, _decode: decode
  };
})(window.MD);

/* core.js — namespace, event bus, number helpers and formatting.
   Loaded first. Every other file attaches to window.MD. */
(function (root) {
  'use strict';
  const MD = root.MD = root.MD || {};
  MD.data = MD.data || {};

  /* ---------- Event bus ---------- */
  const listeners = {};
  MD.bus = {
    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return () => MD.bus.off(evt, fn); },
    off(evt, fn) { const l = listeners[evt]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
    emit(evt, payload) {
      const l = listeners[evt]; if (!l) return;
      for (const fn of l.slice()) {
        try { fn(payload); } catch (e) { console.error('[bus]', evt, e); }
      }
    },
    clear() { for (const k in listeners) delete listeners[k]; }
  };

  /* ---------- Numbers ---------- */
  MD.num = {
    safe(v, fallback = 0) { return (typeof v === 'number' && isFinite(v)) ? v : fallback; },
    clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
    rand(lo, hi) { return lo + Math.random() * (hi - lo); },
    chance(p) { return Math.random() < p; },
    pickWeighted(list) { // [{w, ...}]
      let total = 0; for (const e of list) total += e.w;
      let r = Math.random() * total;
      for (const e of list) { r -= e.w; if (r <= 0) return e; }
      return list[list.length - 1];
    }
  };

  /* ---------- Formatting ---------- */
  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function suffixFor(tier) {
    if (tier < SUFFIX.length) return SUFFIX[tier];
    const n = tier - SUFFIX.length; // aa, ab, ... zz
    const a = String.fromCharCode(97 + Math.floor(n / 26) % 26);
    const b = String.fromCharCode(97 + n % 26);
    return a + b;
  }
  /** Game version shown in the header and Settings. Bump it with every merged change (minor: content, patch: fixes),
      and add a matching line to CHECKPOINT.md's version history (a test checks that). */
  MD.VERSION = '1.114.2';
  MD.REPO_URL = 'https://github.com/FusRoDovah/multiverse-devourer'; // Settings → About
  MD.CONTACT = ['dividebyzeromd', 'gmail.com'].join('@'); // contact email (Settings → About, privacy page); built from parts so address scrapers don't pick it up from the source
  MD.VERSION_DATE = '2026-12-23';

  MD.fmt = function (v, decimals) {
    v = MD.num.safe(v);
    const neg = v < 0; v = Math.abs(v);
    let out;
    if (v < 1000) {
      const d = decimals != null ? decimals : (v < 10 && v % 1 !== 0 ? 1 : 0);
      out = v.toFixed(d);
      if (d > 0) out = out.replace(/\.0+$/, '');
    } else {
      const mode = (MD.state && MD.state.settings && MD.state.settings.numberFormat) || 'suffix';
      const tier = Math.floor(Math.log10(v) / 3);
      if (mode === 'sci' || tier > SUFFIX.length + 675) out = v.toExponential(2).replace('e+', 'e');
      else {
        const scaled = v / Math.pow(1000, tier);
        out = (scaled < 100 ? scaled.toFixed(2) : scaled.toFixed(1)) + suffixFor(tier);
      }
    }
    return (neg ? '-' : '') + out;
  };
  MD.fmtPct = (v, d = 0) => (MD.num.safe(v) * 100).toFixed(d) + '%';
  MD.fmtTime = function (sec) {
    sec = Math.max(0, Math.floor(MD.num.safe(sec)));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (h) return h + 'h ' + m + 'm';
    if (m) return m + 'm ' + s + 's';
    return s + 's';
  };

  /* ---------- Misc ---------- */
  MD.deepClone = (o) => JSON.parse(JSON.stringify(o));
  MD.esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Push a log line into state and notify the UI. type: info|combat|loot|absorb|sage|warn|level */
  MD.log = function (text, type = 'info') {
    const st = MD.state; if (!st) return;
    st.log.push({ t: Date.now(), type, text });
    if (st.log.length > 60) st.log.splice(0, st.log.length - 60);
    MD.bus.emit('log', { text, type });
  };
})(typeof window !== 'undefined' ? window : globalThis);

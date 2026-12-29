/* scripts/nav.js — navigation: general tabs (the main UI) and the phone sidebar (both UIs).
   The 17 tabs are grouped into general tabs (MD.nav.groups). The group bar sits above the old tab row, which then shows only
   the sections of the open group; the old tab buttons stay (same data-tab), so U.setTab('dungeons') and every jump keep
   working. Settings → Legacy UI (state.settings.legacyUI) brings back the classic row of all tabs.
   On phones (≤760px) a ☰ bar and a sidebar (☰ or a swipe from the left edge) are always there; with the general tabs
   they replace both tab rows, in Legacy UI the classic row stays under the bar. Each group remembers its last section
   (state.settings.navLast). */
(function (MD) {
  'use strict';
  const NV = MD.nav = {
    groups: [
      { id: 'combat', icon: '⚔', name: 'Combat', tabs: ['combat'] },
      { id: 'character', icon: '◈', name: 'Character', tabs: ['overview', 'abilities', 'system', 'inventory'] },
      { id: 'growth', icon: '▲', name: 'Growth', tabs: ['upgrades', 'sage', 'evolution', 'prestige'] },
      { id: 'world', icon: '◎', name: 'World', tabs: ['realms', 'raids', 'dungeons', 'tower'] },
      { id: 'nation', icon: '🏘', name: 'Nation', tabs: ['tempest', 'duplicates', 'den'] },
      { id: 'records', icon: '🏆', name: 'Records', tabs: ['achievements'] },
      { id: 'settings', icon: '⚙', name: 'Settings', tabs: ['settings', 'admin'] }
    ],
    EDGE: 24, MOBILE: '(max-width: 760px)',
    /** General tabs (the main UI) unless Legacy UI is on. */
    grouped() { return !!(MD.state && !MD.state.settings.legacyUI); },
    groupOf(tab) { return NV.groups.find(g => g.tabs.indexOf(tab) >= 0) || NV.groups[0]; },
    last() { const se = MD.state.settings; if (!se.navLast || typeof se.navLast !== 'object') se.navLast = {}; return se.navLast; },
    remember(tab) { if (MD.state) NV.last()[NV.groupOf(tab).id] = tab; },

    /* ---------- DOM (called from the UI in scripts/ui/ only) ---------- */
    btn(tab) { return document.querySelector('#tabs [data-tab="' + tab + '"]'); },
    shown(tab) { const b = NV.btn(tab); return !!b && !b.hidden; },
    label(b) { return b ? [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : ''; },
    /** The section a group opens: the one last used there, else its first one. */
    target(gid) { const g = NV.groups.find(x => x.id === gid), l = NV.last()[gid]; return g.tabs.indexOf(l) >= 0 && NV.shown(l) ? l : g.tabs.find(NV.shown); },
    init() {
      if (NV.ready) return; NV.ready = true;
      const tabs = document.getElementById('tabs');
      tabs.insertAdjacentHTML('beforebegin', '<nav class="gtabs" id="gtabs" aria-label="Game sections (groups)"></nav>' +
        '<div class="mnav" id="mnav"><button class="mnav-btn" id="nav-menu" data-action="navMenu" aria-label="Open the menu" aria-expanded="false" aria-controls="sidebar">☰</button>' +
        '<span class="mnav-loc" id="nav-loc"></span><button class="mnav-btn" data-action="tab" data-tab="combat" aria-label="Combat">⚔</button></div>');
      document.body.insertAdjacentHTML('beforeend', '<div class="nav-scrim" id="nav-scrim" data-action="navClose"></div>' +
        '<aside class="sidebar" id="sidebar" role="dialog" aria-modal="true" aria-label="Game sections" aria-hidden="true"></aside>');
      NV.swipe();
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && NV.isOpen()) { NV.close(); e.stopPropagation(); } }, true);
    },
    sync() {
      if (typeof document === 'undefined' || !document.getElementById('tabs')) return;
      if (!MD.state) return;
      const on = NV.grouped(), tabs = document.getElementById('tabs');
      NV.init();
      document.body.classList.toggle('newui', on); document.body.classList.add('navside');
      const cur = MD.ui.tab, g = NV.groupOf(cur);
      const vis = NV.groups.map(x => ({ g: x, tabs: x.tabs.filter(NV.shown) })).filter(x => x.tabs.length);
      const neat = MD.tes.order(), az = [...tabs.querySelectorAll('button[data-tab]')].sort((a, b) => NV.label(a) < NV.label(b) ? -1 : 1); // while everything is in order, the tabs are too
      az.forEach((b, i) => { b.style.order = neat ? i : ''; }); if (neat) vis.sort((a, b) => a.g.name < b.g.name ? -1 : 1);
      tabs.querySelectorAll('button[data-tab]').forEach(b => b.classList.toggle('nav-out', on && g.tabs.indexOf(b.dataset.tab) < 0));
      tabs.classList.toggle('single', on && g.tabs.filter(NV.shown).length < 2);
      const flags = t => { const b = NV.btn(t); return { locked: b.classList.contains('locked'), badge: !!b.querySelector('.badge-dot'), tip: b.dataset.tip || '' }; };
      const gHTML = vis.map(({ g: x, tabs: ts }) => { const f = ts.map(flags), locked = f.every(y => y.locked), badge = f.some(y => y.badge);
        return '<button data-action="navGroup" data-g="' + x.id + '" class="' + (x === g ? 'active' : '') + (locked ? ' locked' : '') + '"' + (x === g ? ' aria-current="true"' : '') +
          (locked ? ' data-tip="' + MD.esc(f[0].tip) + '"' : '') + '>' + x.icon + ' ' + x.name + (badge && x !== g ? '<span class="badge-dot"></span>' : '') + '</button>'; }).join('');
      const gt = document.getElementById('gtabs'); if (gt.innerHTML !== gHTML) gt.innerHTML = gHTML;
      const cb = NV.btn(cur), loc = g.icon + ' ' + g.name + (g.tabs.filter(NV.shown).length > 1 && cb ? ' › ' + NV.label(cb) : '');
      const le = document.getElementById('nav-loc'); if (le.textContent !== loc) le.textContent = loc;
      const sHTML = '<div class="sb-head"><b>Multiverse Devourer</b><button class="mnav-btn" data-action="navClose" aria-label="Close the menu">✕</button></div>' +
        vis.map(({ g: x, tabs: ts }) => '<div class="sb-group"><div class="sb-gname">' + x.icon + ' ' + x.name + '</div>' + ts.map(t => { const b = NV.btn(t), f = flags(t);
          return '<button data-action="tab" data-tab="' + t + '" data-nav="1" class="sb-item' + (t === cur ? ' active' : '') + (f.locked ? ' locked' : '') + '"' + (t === cur ? ' aria-current="page"' : '') +
            (f.locked ? ' aria-label="' + MD.esc(NV.label(b) + ' — ' + f.tip) + '"' : '') + '>' + MD.esc(NV.label(b)) + (f.badge ? '<span class="badge-dot"></span>' : '') + '</button>'; }).join('') + '</div>').join('');
      const sb = document.getElementById('sidebar'); if (sb.innerHTML !== sHTML) sb.innerHTML = sHTML;
    },
    mobile() { return !!(window.matchMedia && window.matchMedia(NV.MOBILE).matches); },
    isOpen() { const sb = document.getElementById('sidebar'); return !!sb && sb.classList.contains('open'); },
    open() {
      if (!MD.state || !NV.ready) return; const sb = document.getElementById('sidebar');
      sb.style.transform = ''; sb.classList.add('open'); sb.setAttribute('aria-hidden', 'false');
      document.getElementById('nav-scrim').classList.add('open'); document.getElementById('nav-menu').setAttribute('aria-expanded', 'true');
      const a = sb.querySelector('.sb-item.active') || sb.querySelector('button'); if (a) a.focus({ preventScroll: true });
    },
    close(quiet) {
      const sb = document.getElementById('sidebar'); if (!sb) return; const was = sb.classList.contains('open');
      sb.style.transform = ''; sb.classList.remove('open'); sb.setAttribute('aria-hidden', 'true');
      document.getElementById('nav-scrim').classList.remove('open'); document.getElementById('nav-menu').setAttribute('aria-expanded', 'false');
      if (was && !quiet && NV.mobile()) document.getElementById('nav-menu').focus({ preventScroll: true });
    },
    /** Swipe right from the left edge (or on the ☰ bar) opens; swipe left closes. The drawer follows the finger. */
    swipe() {
      let s = null;
      const sb = () => document.getElementById('sidebar');
      document.addEventListener('touchstart', e => {
        if (!MD.state || !NV.ready || !NV.mobile() || e.touches.length !== 1) { s = null; return; }
        const t = e.touches[0], open = NV.isOpen(), onBar = !!(e.target.closest && e.target.closest('#mnav'));
        if (!open && !(t.clientX <= NV.EDGE || onBar)) { s = null; return; }
        s = { x: t.clientX, y: t.clientY, t: Date.now(), open, dir: null, w: sb().offsetWidth || 300 };
      }, { passive: true });
      document.addEventListener('touchmove', e => {
        if (!s) return; const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
        if (!s.dir) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; s.dir = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'h' : 'v'; }
        if (s.dir !== 'h') return;
        const off = Math.max(-s.w, Math.min(0, (s.open ? 0 : -s.w) + dx)); s.dx = dx;
        const el = sb(); el.classList.add('dragging'); el.style.transform = 'translateX(' + off + 'px)';
      }, { passive: true });
      const end = () => {
        if (!s) return; const el = sb(); el.classList.remove('dragging');
        if (s.dir === 'h') { const dx = s.dx || 0, fast = Math.abs(dx) / Math.max(1, Date.now() - s.t) > 0.5;
          const pos = (s.open ? s.w : 0) + dx, want = fast ? dx > 0 : pos > s.w / 2; if (want) NV.open(); else NV.close(true); }
        el.style.transform = ''; s = null;
      };
      document.addEventListener('touchend', end, { passive: true });
      document.addEventListener('touchcancel', end, { passive: true });
    }
  };
})(window.MD);

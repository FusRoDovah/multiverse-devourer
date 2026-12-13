/* adminui.js — the Admin console (v1.108.0): the panel of the 🛠 Admin tab. A section list on the left, the chosen section on
   the right, a live status strip on top. All changes go through MD.admin (scripts/admin.js), which logs them for undo.
   ui.js hands the tab to this file: PANELS.admin → AU.build/AU.live, data-action="adm" → AU.act, data-change="adm" → AU.change.
   Its own look (.adm, styles/admin.css) ignores the UI theme on purpose. */
(function (MD) {
  'use strict';
  const esc = MD.esc, fmt = MD.fmt;
  const PAGE = 40;

  const SECTIONS = [
    ['dash', '◈', 'Dashboard'],
    ['player', '☺', 'Player'],
    ['abilities', '✦', 'Abilities'],
    ['items', '▣', 'Items & gear'],
    ['realms', '⚔', 'Realms & combat'],
    ['evolution', '❖', 'Evolution & prestige'],
    ['time', '⧗', 'Time & saves'],
    ['raw', '{}', 'Raw state'],
    ['log', '↶', 'Log']
  ];

  const AU = MD.adminUI = {
    sec: 'dash',
    f: { ab: '', abCls: '', abOwn: 'all', abPage: 0, it: '', itOwn: 'all', itPage: 0, gr: '', grOwn: 'all', grPage: 0, search: '' },

    /* ---------- small builders ---------- */
    btn(op, label, cls, attrs) { return '<button class="btn sm' + (cls ? ' ' + cls : '') + '" data-action="adm" data-op="' + op + '"' + (attrs || '') + '>' + label + '</button>'; },
    opt(pairs, cur) { return pairs.map(p => '<option value="' + esc(p[0]) + '"' + (String(cur) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>').join(''); },
    sel(id, pairs, cur) { return '<select class="btn sm" id="' + id + '">' + AU.opt(pairs, cur) + '</select>'; },
    num(id, v, w) { return '<input class="btn sm adm-num" type="number" id="' + id + '" value="' + esc(v) + '"' + (w ? ' style="width:' + w + 'px"' : '') + '>'; },
    /** An input that applies on Enter or when it loses focus (data-change="adm"). */
    field(f, v, attrs, type, w) { return '<input class="btn sm adm-num" type="' + (type || 'number') + '" data-change="adm" data-f="' + f + '" value="' + esc(v) + '"' + (attrs || '') + (w ? ' style="width:' + w + 'px"' : '') + '>'; },
    card(title, body, extra) { return '<div class="adm-card"><div class="adm-card-h"><h3>' + title + '</h3>' + (extra || '') + '</div>' + body + '</div>'; },
    row(label, ctl) { return '<div class="adm-row"><span class="adm-lab">' + label + '</span><span class="adm-ctl">' + ctl + '</span></div>'; },
    pager(key, total) {
      const pages = Math.max(1, Math.ceil(total / PAGE)), p = Math.min(AU.f[key], pages - 1);
      return '<div class="adm-pager"><span class="dim">' + total + ' found · page ' + (p + 1) + ' / ' + pages + '</span>' +
        AU.btn('page', '‹', 'ghost', ' data-k="' + key + '" data-v="-1"' + (p <= 0 ? ' disabled' : '')) + AU.btn('page', '›', 'ghost', ' data-k="' + key + '" data-v="1"' + (p >= pages - 1 ? ' disabled' : '')) + '</div>';
    },
    page(key, list) { const pages = Math.max(1, Math.ceil(list.length / PAGE)); AU.f[key] = Math.max(0, Math.min(AU.f[key], pages - 1)); return list.slice(AU.f[key] * PAGE, AU.f[key] * PAGE + PAGE); },
    match(text, q) { return !q || String(text).toLowerCase().indexOf(q.toLowerCase()) >= 0; },

    /* ---------- the panel ---------- */
    build() {
      if (!MD.admin.on()) return '<div class="card"><p class="muted">Admin access required.</p></div>';
      const S = AU.sections[AU.sec] ? AU.sec : 'dash';
      return '<div class="adm">' + AU.strip() +
        '<div class="adm-body"><nav class="adm-nav" aria-label="Admin sections">' +
        SECTIONS.map(([id, ic, nm]) => '<button class="adm-nav-btn' + (id === S ? ' on' : '') + '" data-action="adm" data-op="sec" data-v="' + id + '" aria-current="' + (id === S) + '"><span class="ic">' + ic + '</span>' + nm + (id === 'log' && MD.admin.history.length ? ' <span class="adm-badge">' + MD.admin.history.length + '</span>' : '') + '</button>').join('') +
        '</nav><div class="adm-main">' + (AU.f.search ? AU.searchResults() : '') + AU.sections[S]() + '</div></div></div>';
    },
    strip() {
      const AD = MD.admin, h = AD.history[AD.history.length - 1];
      return '<div class="adm-strip">' +
        '<span class="adm-tag">ADMIN</span>' +
        '<span class="adm-stat"><b data-k="adm-where"></b></span>' +
        '<span class="adm-stat">Foe <b data-k="adm-foe"></b></span>' +
        '<span class="adm-stat">HP <b data-k="adm-hp"></b></span>' +
        '<span class="adm-stat">MP <b data-k="adm-mp"></b></span>' +
        '<span class="adm-sp"></span>' +
        AU.btn('pause', AD.paused() ? '▶ Resume' : '❚❚ Pause', AD.paused() ? 'on' : '') +
        AU.btn('god', AD.god() ? 'God: ON' : 'God: off', AD.god() ? 'on' : '') +
        '<select class="btn sm" data-change="adm" data-f="speed" aria-label="Game speed">' + AU.opt([[1, '×1'], [2, '×2'], [5, '×5'], [10, '×10']], AD.speed()) + '</select>' +
        AU.btn('undo', '↶ Undo', '', (h ? ' data-tip="Undo: ' + esc(h.what) + '"' : ' disabled')) +
        '<input class="btn sm adm-search" type="search" data-change="adm" data-f="search" value="' + esc(AU.f.search) + '" placeholder="Search anything… (Enter)" aria-label="Search">' +
        '</div>';
    },
    live(el) {
      const st = MD.state, s = MD.stats.get(), q = k => el.querySelector('[data-k="' + k + '"]');
      const set = (k, v) => { const n = q(k); if (n && n.textContent !== v) n.textContent = v; };
      const z = MD.combat.zone(), f = MD.combat.rt.fight;
      set('adm-where', ((MD.data.realms[st.realm.current] || {}).name || '?') + ' › ' + (z ? z.name : '?'));
      set('adm-foe', f && f.enemy ? f.enemy.def.name + ' ' + fmt(Math.max(0, f.enemy.hp)) + ' / ' + fmt(f.enemy.maxHp) : '—');
      set('adm-hp', fmt(st.player.hp) + ' / ' + fmt(s.maxHp));
      set('adm-mp', fmt(st.player.mana) + ' / ' + fmt(s.maxMana));
    },

    /* ---------- search ---------- */
    searchResults() {
      const q = AU.f.search, D = MD.data, out = [];
      const add = (kind, id, name, sec, extra) => { if (AU.match(name, q) || AU.match(id, q)) out.push({ kind, id, name, sec, extra }); };
      for (const id in D.abilities) add('Ability', id, D.abilities[id].name, 'abilities', MD.abilities.owned(id) ? 'owned' : '');
      for (const id in D.items) add('Item', id, D.items[id].name, 'items', MD.resources.itemCount(id) ? '×' + fmt(MD.resources.itemCount(id)) : '');
      for (const id in D.equipment) add('Gear', id, D.equipment[id].name, 'items', MD.equipment.owned(id) ? 'owned' : '');
      for (const id in D.realms) if (D.realms[id].implemented) add('Realm', id, D.realms[id].name, 'realms', st().realm.unlocked[id] ? 'unlocked' : '');
      for (const id in D.raids) add('Raid', id, D.raids[id].name, 'realms', st().raids.cleared[id] ? 'cleared' : '');
      for (const id in D.enemies) add('Enemy', id, D.enemies[id].name, 'realms', '');
      const shown = out.slice(0, 30);
      return AU.card('Search: “' + esc(q) + '”', shown.length ? '<div class="adm-list">' + shown.map(r =>
        '<button class="adm-hit" data-action="adm" data-op="jump" data-sec="' + r.sec + '" data-kind="' + r.kind + '" data-v="' + esc(r.name) + '"><span class="adm-kind">' + r.kind + '</span>' + esc(r.name) + ' <span class="dim mono">' + esc(r.id) + '</span>' + (r.extra ? ' <span class="adm-chip">' + esc(r.extra) + '</span>' : '') + '</button>').join('') + '</div>' +
        (out.length > shown.length ? '<p class="dim">' + (out.length - shown.length) + ' more: type more of the name.</p>' : '') : '<p class="dim">Nothing matches.</p>', AU.btn('clearSearch', '✕ Close', 'ghost'));
    },

    sections: {}
  };
  const st = () => MD.state;
  MD.bus.on('admin:changed', () => { if (!MD.admin.on()) { AU.sec = 'dash'; AU.f.search = ''; } });
  const S = AU.sections;

  /* ---------- Dashboard ---------- */
  S.dash = () => {
    const s = st(), D = MD.data, AD = MD.admin;
    const facts = [
      ['Name', esc(s.player.name)], ['Level', s.player.level], ['Species', esc(D.species[s.evolution.species].name)],
      ['Realm', esc((D.realms[s.realm.current] || {}).name || '?')], ['Playtime', MD.fmtTime(s.meta.playtime)],
      ['Reincarnations', MD.prestige.count()], ['Ascensions', (s.dragon && s.dragon.count) || 0],
      ['Abilities', Object.keys(s.abilities).length + ' / ' + Object.keys(D.abilities).length],
      ['Gear', Object.keys(s.equipment.owned).length + ' / ' + Object.keys(D.equipment).length],
      ['Realms unlocked', Object.keys(s.realm.unlocked).filter(k => s.realm.unlocked[k]).length], ['Save slot', MD.saveManager.active()]
    ];
    return '<div class="adm-note">Changes apply at once and are saved. ↶ Undo takes back the last ' + 20 + ' changes (it also rolls back anything that happened since). This save is marked as admin-touched.</div>' +
      '<div class="adm-grid">' +
      AU.card('Save', '<div class="adm-facts">' + facts.map(f => '<div><span class="dim">' + f[0] + '</span><b>' + f[1] + '</b></div>').join('') + '</div>') +
      AU.card('Quick actions', '<div class="adm-btns">' + AU.btn('heal', 'Full heal') + AU.btn('kill', 'Kill current enemy') + AU.btn('skip', 'Skip 1 h', '', ' data-v="60"') + AU.btn('skip', 'Skip 8 h', '', ' data-v="480"') +
        AU.btn('snap', '📷 Snapshot') + AU.btn('allAbilities', 'Grant every ability') + AU.btn('allGear', 'Give all gear') + AU.btn('realms', 'Unlock every realm') + '</div>') +
      '<div class="adm-card" id="admin-lab"><div class="adm-card-h"><h3>⚗️ Balance lab</h3></div><p class="dim">A bot plays a fresh save (or one you paste) with every mechanic and reports where progress stalls. It runs in its own tab on its own copy of the game, so this save is not touched.</p><a class="btn sm primary" href="lab.html" target="_blank" rel="noopener">Open the Balance lab</a></div>' +
      AU.card('Recent changes', AD.history.length ? '<ol class="adm-log">' + AD.history.slice(-8).reverse().map(h => '<li><span class="dim mono">' + new Date(h.t).toLocaleTimeString() + '</span> ' + esc(h.what) + '</li>').join('') + '</ol>' : '<p class="dim">No changes yet.</p>') +
      '</div>';
  };

  /* ---------- Player ---------- */
  S.player = () => {
    const s = st(), P = s.player, R = s.resources, f = AU.field;
    const resName = { essence: 'Essence', research: 'Research Data', evoPoints: 'Evolution Points', fragments: 'Realm Fragments', prestige: 'Souls' };
    return '<div class="adm-grid">' +
      AU.card('Player', AU.row('Name', f('pName', P.name, '', 'text', 180)) + AU.row('Level', f('pLevel', P.level)) + AU.row('XP', f('pXp', Math.floor(P.xp))) +
        AU.row('HP', f('pHp', Math.floor(P.hp))) + AU.row('Mana', f('pMana', Math.floor(P.mana)))) +
      AU.card('Resources', MD.admin.RESOURCES.map(k => AU.row(resName[k], f('res', Math.floor(R[k]), ' data-id="' + k + '"', 'number', 150) +
        AU.btn('resAdd', '×10', 'ghost', ' data-id="' + k + '" data-v="10"') + AU.btn('resSet', '0', 'ghost', ' data-id="' + k + '" data-v="0"'))).join('') +
        '<p class="dim">Type a value and press Enter. Souls are the reincarnation currency.</p>') +
      AU.card('Predator & Great Sage', AU.row('Predator level', f('lvl', s.predator.level, ' data-id="predator"')) + AU.row('Great Sage level', f('lvl', s.sage.level, ' data-id="sage"')) +
        '<div class="adm-btns">' + AU.btn('analyse', 'Analyse every enemy') + AU.btn('research', 'Complete all research') + '</div><p class="dim">Levels can go down too.</p>') +
      '</div>';
  };

  /* ---------- Abilities ---------- */
  S.abilities = () => {
    const D = MD.data, A = MD.abilities, F = AU.f, s = st();
    const list = Object.keys(D.abilities).filter(id => {
      const d = D.abilities[id], own = A.owned(id);
      if (F.abOwn === 'owned' && !own) return false; if (F.abOwn === 'missing' && own) return false;
      if (F.abCls && d.rarity !== F.abCls) return false;
      return AU.match(d.name, F.ab) || AU.match(id, F.ab);
    }).sort((a, b) => D.abilities[a].name.localeCompare(D.abilities[b].name));
    const cls = [['', 'Every class']].concat(Object.keys(D.skillClasses).map(k => [k, D.skillClasses[k].name]));
    const lo = s.loadout;
    const rows = AU.page('abPage', list).map(id => {
      const d = D.abilities[id], own = A.owned(id), a = s.abilities[id], v = A.view(id), up = v.upgrade, ms = A.maxStage(id);
      const slot = lo.indexOf(id), eqd = slot >= 0 || s.stand === id || s.hero === id || s.servant === id;
      return '<tr class="' + (own ? 'own' : '') + '"><td><span class="r-' + esc(d.rarity) + '">' + esc(own ? v.name : d.name) + '</span><div class="dim mono">' + esc(id) + ' · ' + esc((D.skillClasses[d.rarity] || {}).name || d.rarity) + ' · ' + esc(d.source.type) + '</div></td>' +
        '<td>' + (own ? AU.field('abLevel', a.level, ' data-id="' + id + '" min="1" max="' + (up ? up.maxLevel : 1) + '"', 'number', 64) + '<span class="dim"> / ' + (up ? up.maxLevel : 1) + '</span>' : '<span class="dim">—</span>') + '</td>' +
        '<td>' + (own ? AU.field('abMastery', A.masteryLevel(id), ' data-id="' + id + '" min="0" max="10"', 'number', 54) : '<span class="dim">—</span>') + '</td>' +
        '<td>' + (ms ? AU.field('abStage', A.stage(id), ' data-id="' + id + '" min="0" max="' + ms + '"', 'number', 54) + '<span class="dim"> / ' + ms + '</span>' : '<span class="dim">—</span>') + '</td>' +
        '<td class="adm-act">' + (d.slottable || d.stand || d.hero || d.servant ? AU.btn('abEquip', eqd ? (slot >= 0 ? 'Slot ' + (slot + 1) : 'Active') : 'Equip', eqd ? 'on' : '', ' data-id="' + id + '"' + (eqd && slot < 0 ? ' disabled' : '')) : '') +
        (own ? (id === 'predator' || id === 'greatSage' ? '' : AU.btn('abRemove', 'Remove', 'danger', ' data-id="' + id + '"')) : AU.btn('abGrant', 'Grant', 'primary', ' data-id="' + id + '"')) + '</td></tr>';
    }).join('');
    return AU.card('Abilities', '<div class="adm-filters">' + AU.field('abFilter', F.ab, ' placeholder="Filter by name (Enter)"', 'search', 220) +
        '<select class="btn sm" data-change="adm" data-f="abCls">' + AU.opt(cls, F.abCls) + '</select>' +
        '<select class="btn sm" data-change="adm" data-f="abOwn">' + AU.opt([['all', 'Owned and missing'], ['owned', 'Owned'], ['missing', 'Missing']], F.abOwn) + '</select>' + AU.pager('abPage', list.length) + '</div>' +
      '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Ability</th><th>Level</th><th>Mastery</th><th>Stage</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="5" class="dim">Nothing matches.</td></tr>') + '</tbody></table></div>' +
      '<p class="dim">Changing level, mastery or stage of a missing ability grants it first. Equip puts an active into the first free slot (or slot 1), a Stand, Hero power or Servant into its own slot.</p>',
      '<span class="adm-btns">' + AU.btn('allAbilities', 'Grant all') + AU.btn('maxMastery', 'Mastery 10 for all') + AU.btn('maxLevels', 'Max level for all') + AU.btn('evolveAll', 'Evolve all') + AU.btn('removeAll', 'Remove all', 'danger') + '</span>') +
      AU.card('Loadout', '<div class="adm-btns">' + lo.map((id, i) => '<span class="adm-chip">' + (i + 1) + ': ' + (id ? esc(A.view(id).name) + ' ' + AU.btn('abUnequip', '✕', 'ghost', ' data-id="' + id + '"') : '<span class="dim">empty</span>') + '</span>').join('') + '</div>');
  };

  /* ---------- Items & gear ---------- */
  S.items = () => {
    const D = MD.data, F = AU.f, s = st(), EQ = MD.equipment;
    const items = Object.keys(D.items).filter(id => {
      const n = MD.resources.itemCount(id);
      if (F.itOwn === 'owned' && !n) return false; if (F.itOwn === 'missing' && n) return false;
      return AU.match(D.items[id].name, F.it) || AU.match(id, F.it);
    }).sort((a, b) => D.items[a].name.localeCompare(D.items[b].name));
    const gear = Object.keys(D.equipment).filter(id => {
      const own = EQ.owned(id);
      if (F.grOwn === 'owned' && !own) return false; if (F.grOwn === 'missing' && own) return false;
      return AU.match(D.equipment[id].name, F.gr) || AU.match(id, F.gr);
    }).sort((a, b) => D.equipment[a].name.localeCompare(D.equipment[b].name));
    const ownSel = (f, cur) => '<select class="btn sm" data-change="adm" data-f="' + f + '">' + AU.opt([['all', 'All'], ['owned', 'Owned'], ['missing', 'Missing']], cur) + '</select>';
    return AU.card('Items', '<div class="adm-filters">' + AU.field('itFilter', F.it, ' placeholder="Filter by name (Enter)"', 'search', 220) + ownSel('itOwn', F.itOwn) + AU.pager('itPage', items.length) + '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Item</th><th>Count</th><th></th></tr></thead><tbody>' +
        (AU.page('itPage', items).map(id => '<tr class="' + (MD.resources.itemCount(id) ? 'own' : '') + '"><td>' + (D.items[id].icon ? D.items[id].icon + ' ' : '') + esc(D.items[id].name) + '<div class="dim mono">' + esc(id) + '</div></td><td>' + AU.field('itSet', Math.floor(MD.resources.itemCount(id)), ' data-id="' + id + '" min="0"', 'number', 110) + '</td>' +
          '<td class="adm-act">' + AU.btn('itAdd', '+10', 'ghost', ' data-id="' + id + '" data-v="10"') + AU.btn('itAdd', '+1k', 'ghost', ' data-id="' + id + '" data-v="1000"') + AU.btn('itZero', '0', 'ghost', ' data-id="' + id + '"') + '</td></tr>').join('') || '<tr><td colspan="3" class="dim">Nothing matches.</td></tr>') +
        '</tbody></table></div>', '<span class="adm-btns">' + AU.num('ad-item-n', 10, 80) + AU.btn('allItems', 'Give every item') + AU.btn('clearItems', 'Remove every item', 'danger') + '</span>') +
      AU.card('Gear', '<div class="adm-filters">' + AU.field('grFilter', F.gr, ' placeholder="Filter by name (Enter)"', 'search', 220) + ownSel('grOwn', F.grOwn) + AU.pager('grPage', gear.length) + '</div>' +
        '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Gear</th><th>Level</th><th>Quality</th><th></th></tr></thead><tbody>' +
        (AU.page('grPage', gear).map(id => { const d = D.equipment[id], o = s.equipment.owned[id], slot = EQ.equippedIn(id);
          return '<tr class="' + (o ? 'own' : '') + '"><td>' + esc(d.name) + '<div class="dim mono">' + esc(id) + ' · ' + esc(d.slot) + ' · ' + esc(d.rarity || '') + (d.realm ? ' · ' + esc(d.realm) : '') + '</div></td>' +
            '<td>' + (o ? AU.field('grLevel', o.level, ' data-id="' + id + '" min="1" max="' + EQ.maxLevel() + '"', 'number', 60) : '<span class="dim">—</span>') + '</td>' +
            '<td>' + (o ? AU.field('grQuality', o.quality, ' data-id="' + id + '" min="0.5" max="1.5" step="0.01"', 'number', 72) : '<span class="dim">—</span>') + '</td>' +
            '<td class="adm-act">' + AU.btn('grEquip', slot ? 'Unequip (' + esc(slot) + ')' : 'Equip', slot ? 'on' : '', ' data-id="' + id + '"') + (o ? AU.btn('grRemove', 'Remove', 'danger', ' data-id="' + id + '"') : AU.btn('grGive', 'Give', 'primary', ' data-id="' + id + '"')) + '</td></tr>'; }).join('') || '<tr><td colspan="4" class="dim">Nothing matches.</td></tr>') +
        '</tbody></table></div>', '<span class="adm-btns">' + AU.btn('allGear', 'Give all gear') + '</span>');
  };

  /* ---------- Realms & combat (phase 1: today's tools; phase 2 extends it) ---------- */
  S.realms = () => {
    const D = MD.data, s = st();
    const realms = Object.keys(D.realms).filter(k => D.realms[k].implemented).map(k => [k, D.realms[k].name + (s.realm.unlocked[k] ? '' : ' (locked)')]);
    const raids = Object.keys(D.raids).map(k => [k, D.raids[k].name + (s.raids.cleared[k] ? ' ✓' : '')]);
    return '<div class="adm-grid">' +
      AU.card('Realms', '<div class="adm-btns">' + AU.btn('realms', 'Unlock every realm') + '</div>' + AU.row('Realm', AU.sel('ad-realm', realms, s.realm.current) + AU.btn('clearRealm', 'Clear all zones & bosses'))) +
      AU.card('Raids', AU.row('Raid', AU.sel('ad-raid', raids) + AU.btn('key', 'Give key') + AU.btn('clearRaid', 'Mark cleared (+ rewards)'))) +
      AU.card('Combat', '<div class="adm-btns">' + AU.btn('heal', 'Full heal') + AU.btn('kill', 'Kill current enemy') + '</div><p class="dim">God mode, pause and game speed are in the strip on top.</p>') +
      '</div>';
  };

  /* ---------- Evolution & prestige ---------- */
  S.evolution = () => {
    const D = MD.data, s = st(), uq = [];
    for (const sk in D.uniques) D.uniques[sk].forEach((t, i) => uq.push([sk + ':' + i, t.name]));
    return '<div class="adm-grid">' +
      AU.card('Evolution', AU.row('Species', AU.sel('ad-species', D.species.map((x, i) => [i, x.name]), s.evolution.species) + AU.btn('species', 'Set', 'primary')) +
        AU.row('Unique tier', AU.sel('ad-uq', uq, 'greatSage:' + s.evolution.uniques.greatSage) + AU.btn('unique', 'Set', 'primary')) +
        '<p class="dim">Bypasses every requirement and EP cost.</p>') +
      '</div>';
  };

  /* ---------- Time & saves ---------- */
  S.time = () => {
    const snaps = MD.admin.snaps();
    return '<div class="adm-grid">' +
      AU.card('Time skip', AU.row('Minutes', AU.num('ad-skip', 60, 100) + AU.btn('skipN', 'Skip (offline model)', 'primary')) + '<p class="dim">Uses the offline-progress model at full efficiency, up to 24 hours.</p>') +
      AU.card('Snapshots', '<p class="dim">Whole copies of this save, kept in this browser for slot ' + MD.saveManager.active() + ' (up to 5; the oldest goes first).</p>' +
        '<div class="adm-row">' + '<input class="btn sm" id="ad-snap-label" placeholder="Label (optional)" style="width:180px">' + AU.btn('snapL', '📷 Take snapshot', 'primary') + '</div>' +
        (snaps.length ? '<ol class="adm-log">' + snaps.map((x, i) => '<li><b>' + esc(x.label) + '</b> <span class="dim mono">' + new Date(x.t).toLocaleString() + ' · ' + Math.round(x.data.length / 1024) + ' KB</span> ' + AU.btn('snapLoad', 'Load', '', ' data-v="' + i + '"') + AU.btn('snapDel', 'Delete', 'danger', ' data-v="' + i + '"') + '</li>').reverse().join('') + '</ol>' : '<p class="dim">No snapshots yet.</p>')) +
      '<div class="adm-card" id="admin-lab-2"><div class="adm-card-h"><h3>⚗️ Balance lab</h3></div><a class="btn sm" href="lab.html" target="_blank" rel="noopener">Open the Balance lab</a></div>' +
      '</div>';
  };

  /* ---------- Raw state ---------- */
  S.raw = () => AU.card('Raw state', '<p class="dim">Full control: edit any value, then apply. The JSON is checked and sanitised first, and the change can be undone.</p>' +
    '<textarea id="ad-json" class="mono adm-json" spellcheck="false" placeholder="Load the current state, edit, apply."></textarea>' +
    '<div class="adm-btns">' + AU.btn('loadJSON', 'Load current state') + AU.btn('applyJSON', 'Apply JSON', 'danger') + '</div>');

  /* ---------- Log ---------- */
  S.log = () => {
    const H = MD.admin.history;
    return AU.card('Change log', H.length ? '<ol class="adm-log">' + H.map((h, i) => '<li><span class="dim mono">' + new Date(h.t).toLocaleTimeString() + '</span> ' + esc(h.what) + (i === H.length - 1 ? ' ' + AU.btn('undo', '↶ Undo this', '') : '') + '</li>').reverse().join('') + '</ol>' +
      '<p class="dim">Undo restores the save as it was just before that change, so progress made since is rolled back too. The log is kept until you reload the page or switch slots.</p>' : '<p class="dim">No changes in this session yet.</p>');
  };

  /* ---------- input ---------- */
  const confirm = (title, html, label, fn) => MD.ui.modal({ title, html, buttons: [{ label: 'Cancel' }, { label, cls: 'danger', onClick: () => { run(fn); MD.ui.markDirty('*'); } }] });
  function run(fn) { try { const r = fn(); return r; } catch (e) { MD.ui.toast(esc(e.message || String(e)), 'warn'); return false; } }
  const val = id => { const n = document.getElementById(id); return n ? n.value : ''; };

  AU.act = (d) => {
    if (!MD.admin.on()) return;
    const AD = MD.admin, F = AU.f;
    run(() => {
      switch (d.op) {
        case 'sec': AU.sec = d.v; F.search = ''; break;
        case 'page': F[d.k] = Math.max(0, F[d.k] + (+d.v)); break;
        case 'jump': AU.sec = d.sec; F.search = '';
          if (d.kind === 'Ability') { F.ab = d.v; F.abOwn = 'all'; F.abCls = ''; F.abPage = 0; }
          else if (d.kind === 'Item') { F.it = d.v; F.itOwn = 'all'; F.itPage = 0; }
          else if (d.kind === 'Gear') { F.gr = d.v; F.grOwn = 'all'; F.grPage = 0; }
          break;
        case 'clearSearch': F.search = ''; break;
        case 'pause': AD.setPaused(!AD.paused()); break;
        case 'god': AD.setGod(!MD.state.settings.adminGod); break;
        case 'undo': { const w = AD.undo(); if (w) MD.ui.toast('Undone: ' + esc(w)); break; }
        case 'heal': AD.heal(); break;
        case 'kill': AD.killEnemy(); break;
        case 'skip': AD.timeSkip(d.v); break;
        case 'skipN': AD.timeSkip(val('ad-skip')); break;
        case 'snap': AD.snapshot(); MD.ui.toast('Snapshot taken.'); break;
        case 'snapL': AD.snapshot(val('ad-snap-label')); MD.ui.toast('Snapshot taken.'); break;
        case 'snapLoad': confirm('Load this snapshot?', '<p>The current save is replaced by the snapshot. You can undo it from the log.</p>', 'Load snapshot', () => AD.loadSnapshot(+d.v)); return;
        case 'snapDel': AD.deleteSnapshot(+d.v); break;
        case 'allAbilities': AD.giveAllAbilities(); break;
        case 'maxMastery': AD.maxMastery(); break;
        case 'maxLevels': AD.maxLevels(); break;
        case 'evolveAll': AD.evolveAllSkills(); break;
        case 'removeAll': confirm('Remove every ability?', '<p>Every ability except Predator and Great Sage is removed. You can undo it from the log.</p>', 'Remove all', () => AD.removeAllAbilities()); return;
        case 'abGrant': AD.giveAbility(d.id); break;
        case 'abRemove': AD.removeAbility(d.id); break;
        case 'abEquip': AD.equipAbility(d.id); break;
        case 'abUnequip': AD.op('', () => MD.abilities.unequip(d.id) && MD.data.abilities[d.id].name + ' unequipped'); break;
        case 'allItems': AD.giveAllItems(val('ad-item-n')); break;
        case 'clearItems': confirm('Remove every item?', '<p>Every material and consumable is set to 0. You can undo it from the log.</p>', 'Remove all', () => AD.clearItems()); return;
        case 'itAdd': AD.giveItem(d.id, d.v); break;
        case 'itZero': AD.setItem(d.id, 0); break;
        case 'allGear': AD.giveAllGear(); break;
        case 'grGive': AD.giveGear(d.id); break;
        case 'grRemove': AD.removeGear(d.id); break;
        case 'grEquip': AD.equipGear(d.id); break;
        case 'resAdd': AD.setResource(d.id, Math.max(1, MD.state.resources[d.id]) * (+d.v)); break;
        case 'resSet': AD.setResource(d.id, d.v); break;
        case 'analyse': AD.analyseAll(); break;
        case 'research': AD.finishResearch(); break;
        case 'realms': AD.unlockRealms(); break;
        case 'clearRealm': AD.clearRealm(val('ad-realm')); break;
        case 'clearRaid': AD.clearRaid(val('ad-raid')); break;
        case 'key': AD.giveItem(MD.data.raids[val('ad-raid')].key, 1); break;
        case 'species': AD.setSpecies(val('ad-species')); break;
        case 'unique': AD.setUnique(val('ad-uq').split(':')[0], val('ad-uq').split(':')[1]); break;
        case 'loadJSON': { const t = document.getElementById('ad-json'); if (t) t.value = AD.stateJSON(); return; }
        case 'applyJSON': confirm('Replace the whole state?', '<p>The JSON in the box replaces this save (checked and sanitised first). You can undo it from the log.</p>', 'Apply JSON', () => { AD.applyJSON(val('ad-json')); MD.ui.toast('State replaced.'); }); return;
      }
    });
    MD.ui.markDirty('admin');
  };

  AU.change = (v, t) => {
    if (!MD.admin.on()) return;
    const AD = MD.admin, F = AU.f, d = t.dataset;
    if (t.tagName === 'INPUT' && t.blur) t.blur(); // the panel only refreshes once the field loses focus
    run(() => {
      switch (d.f) {
        case 'speed': AD.setSpeed(v); break;
        case 'search': F.search = String(v || '').trim(); break;
        case 'abFilter': F.ab = v; F.abPage = 0; break;
        case 'abCls': F.abCls = v; F.abPage = 0; break;
        case 'abOwn': F.abOwn = v; F.abPage = 0; break;
        case 'itFilter': F.it = v; F.itPage = 0; break;
        case 'itOwn': F.itOwn = v; F.itPage = 0; break;
        case 'grFilter': F.gr = v; F.grPage = 0; break;
        case 'grOwn': F.grOwn = v; F.grPage = 0; break;
        case 'pName': AD.setPlayer('name', v); break;
        case 'pLevel': AD.setPlayer('level', v); break;
        case 'pXp': AD.setPlayer('xp', v); break;
        case 'pHp': AD.setPlayer('hp', v); break;
        case 'pMana': AD.setPlayer('mana', v); break;
        case 'res': AD.setResource(d.id, v); break;
        case 'lvl': AD.setLevelOf(d.id, v); break;
        case 'abLevel': AD.setAbility(d.id, 'level', v); break;
        case 'abMastery': AD.setAbility(d.id, 'mastery', v); break;
        case 'abStage': AD.setAbility(d.id, 'stage', v); break;
        case 'itSet': AD.setItem(d.id, v); break;
        case 'grLevel': AD.setGear(d.id, 'level', v); break;
        case 'grQuality': AD.setGear(d.id, 'quality', v); break;
      }
    });
    MD.ui.markDirty('admin');
  };
})(window.MD);

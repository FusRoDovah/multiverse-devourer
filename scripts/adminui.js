/* adminui.js — the Admin console (v1.108.0): the panel of the 🛠 Admin tab. A section list on the left, the chosen section on
   the right, a live status strip on top. All changes go through MD.admin (scripts/admin.js), which logs them for undo.
   The UI (scripts/ui/) hands the tab to this file: PANELS.admin → AU.build/AU.live, data-action="adm" → AU.act, data-change="adm" → AU.change.
   Its own look (.adm, styles/admin.css) ignores the UI theme on purpose. */
(function (MD) {
  'use strict';
  const esc = MD.esc, fmt = MD.fmt;
  const PAGE = 40;
  const PRESETS = [['bot001', '1 h · Jura Forest'], ['bot002', '2 h · Overlord'], ['bot003', '3 h · Fate'], ['bot007', '7 h · One Punch Man'], ['bot009', '9 h · Dan Da Dan'],
    ['bot012', '12 h · Eminence in Shadow'], ['bot016', '16 h · Frieren'], ['bot019', '19 h · Shield Hero']];

  const SECTIONS = [
    ['dash', '◈', 'Dashboard'],
    ['player', '☺', 'Player'],
    ['abilities', '✦', 'Abilities'],
    ['items', '▣', 'Items & gear'],
    ['realms', '⚔', 'Realms & combat'],
    ['endgame', '⛩', 'Dungeons & endgame'],
    ['evolution', '❖', 'Evolution & prestige'],
    ['codes', '⌘', 'Codes & features'],
    ['town', '⌂', 'Town & allies'],
    ['games', '♠', 'Minigames'],
    ['time', '⧗', 'Time & saves'],
    ['tools', '⚗', 'Testing tools'],
    ['inspect', '⌕', 'Inspector'],
    ['raw', '{}', 'Raw state'],
    ['log', '↶', 'Log']
  ];

  const AU = MD.adminUI = {
    sec: 'dash',
    f: { realm: '', raid: '', rdPage: 0, ab: '', abCls: '', abOwn: 'all', abPage: 0, it: '', itOwn: 'all', itPage: 0, gr: '', grOwn: 'all', grPage: 0, search: '' },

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
    /** Rows of editable state values: [label, 'dotted.path', hint?]. Numbers and text apply on Enter; true/false is a toggle. Paths a
        save does not have are left out. */
    fields(list) {
      return list.map(([label, path, hint]) => {
        const v = MD.admin.getPath(path); if (v === undefined || (v !== null && typeof v === 'object')) return '';
        const ctl = typeof v === 'boolean' ? AU.btn('pathToggle', v ? 'Yes' : 'No', v ? 'on' : '', ' data-id="' + path + '"')
          : AU.field('path', typeof v === 'number' ? (Number.isInteger(v) ? v : +v.toFixed(4)) : v == null ? '' : v, ' data-id="' + path + '"', typeof v === 'number' ? 'number' : 'text', typeof v === 'number' ? 120 : 160);
        return '<div class="adm-row" title="' + esc(path) + '"><span class="adm-lab">' + label + (hint ? ' <span class="dim">' + hint + '</span>' : '') + '</span><span class="adm-ctl">' + ctl + '</span></div>';
      }).join('');
    },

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
        '<button class="adm-hit" data-action="adm" data-op="jump" data-sec="' + r.sec + '" data-kind="' + r.kind + '" data-id="' + esc(r.id) + '" data-v="' + esc(r.name) + '"><span class="adm-kind">' + r.kind + '</span>' + esc(r.name) + ' <span class="dim mono">' + esc(r.id) + '</span>' + (r.extra ? ' <span class="adm-chip">' + esc(r.extra) + '</span>' : '') + '</button>').join('') + '</div>' +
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

  /* ---------- Realms & combat ---------- */
  S.realms = () => {
    const D = MD.data, s = st(), F = AU.f;
    const ids = Object.keys(D.realms).filter(k => D.realms[k].implemented);
    if (!D.realms[F.realm] || !D.realms[F.realm].implemented) F.realm = s.realm.current;
    const r = D.realms[F.realm], p = s.realm.progress[F.realm] || { zoneKills: {}, bossesDefeated: {}, frontier: '' }, cur = s.realm.current === F.realm;
    const realmRows = ids.map(id => { const R = D.realms[id], un = !!s.realm.unlocked[id], pr = s.realm.progress[id], bosses = R.zones.filter(z => z.boss), beat = pr ? bosses.filter(z => pr.bossesDefeated[z.id]).length : 0;
      return '<tr class="' + (un ? 'own' : '') + '"><td>' + esc(R.name) + (R.secret ? ' <span class="adm-chip">secret</span>' : '') + (s.realm.current === id ? ' <span class="adm-chip">here</span>' : '') + '<div class="dim mono">' + id + '</div></td><td class="mono">' + beat + ' / ' + bosses.length + '</td>' +
        '<td class="adm-act">' + AU.btn('rView', 'Zones', F.realm === id ? 'on' : '', ' data-id="' + id + '"') + AU.btn('rGo', 'Go', 'primary', ' data-id="' + id + '"') + AU.btn('rClear', 'Clear', '', ' data-id="' + id + '"') + AU.btn('rReset', 'Reset', 'danger', ' data-id="' + id + '"') + (un && id !== 'jura' ? AU.btn('rLock', 'Lock', 'danger', ' data-id="' + id + '"') : '') + '</td></tr>'; }).join('');
    const zoneRows = r.zones.map((z, i) => '<tr class="' + ((p.zoneKills[z.id] || 0) >= (z.killsToClear || 0) ? 'own' : '') + '"><td>' + esc(z.name) + (z.secret ? ' <span class="adm-chip">secret</span>' : '') + (cur && s.realm.zone === z.id ? ' <span class="adm-chip">here</span>' : '') + (p.frontier === z.id ? ' <span class="adm-chip">frontier</span>' : '') + '</td>' +
      '<td>' + AU.field('zKills', p.zoneKills[z.id] || 0, ' data-id="' + z.id + '" min="0"', 'number', 80) + '<span class="dim"> / ' + (z.killsToClear || 0) + '</span></td>' +
      '<td>' + (z.boss ? AU.btn('zBoss', p.bossesDefeated[z.id] ? '★ ' + esc(D.enemies[z.boss].name) : '☆ ' + esc(D.enemies[z.boss].name), p.bossesDefeated[z.id] ? 'on' : '', ' data-id="' + z.id + '"') : '<span class="dim">—</span>') + '</td>' +
      '<td class="adm-act">' + AU.btn('zGo', 'Go here', '', ' data-v="' + i + '"') + (z.boss ? AU.btn('spawnId', 'Fight boss', '', ' data-id="' + z.boss + '"') : '') + '</td></tr>').join('');
    const enemies = Object.keys(D.enemies).sort((a, b) => D.enemies[a].name.localeCompare(D.enemies[b].name)).map(k => [k, D.enemies[k].name + (D.enemies[k].boss ? ' ★' : '')]);
    const raids = Object.keys(D.raids).filter(id => AU.match(D.raids[id].name, F.raid) || AU.match(id, F.raid));
    return AU.card('Realms', '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Realm</th><th>Bosses</th><th></th></tr></thead><tbody>' + realmRows + '</tbody></table></div>', '<span class="adm-btns">' + AU.btn('realms', 'Unlock every realm') + '</span>') +
      AU.card('Zones of ' + esc(r.name), '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Zone</th><th>Kills</th><th>Boss</th><th></th></tr></thead><tbody>' + zoneRows + '</tbody></table></div><p class="dim">"Go here" travels to the realm and opens every zone before it. A filled star is a defeated boss: click to toggle.</p>') +
      '<div class="adm-grid">' +
      AU.card('Combat', AU.row('Spawn enemy', AU.sel('ad-enemy', enemies) + AU.btn('spawn', 'Spawn', 'primary')) + AU.row('Enemy HP %', AU.field('foeHp', 100, ' min="0" max="100"', 'number', 80)) + '<div class="adm-btns">' + AU.btn('heal', 'Full heal') + AU.btn('kill', 'Kill current enemy') + '</div><p class="dim">God mode, pause and game speed are in the strip on top.</p>') +
      AU.card('Realm mechanics', AU.fields([['Zenkai stacks', 'zenkai.stacks'], ['Abyss strain', 'abyss.level'], ['Trust (Hero X)', 'trust.value'], ['Hero Association points', 'heroAssoc.points'], ['Sukuna\'s fingers', 'jujutsu.fingers'],
        ['Saiki attention', 'saiki.attention'], ['Shadow soldiers', 'shadows.soldiers'], ['Gintama episodes left', 'gintama.left'], ['Fans (Kaguya)', 'kaguya.fans'], ['Hype (Kaguya)', 'kaguya.hype'], ['Win streak (Cyrodiil)', 'tes.streak'], ['Dragon souls', 'tes.souls'], ['Meltlilith\'s heart', 'melt.heart'], ['Fool\'s World seals', 'akashic.seals'],
        ['Philosopher\'s Stone', 'alchemy.stone'], ['Style (ULTRAKILL)', 'ultrakill.style'], ['Weakness Breaks', 'starrail.breaks'], ['Command Seals', 'fate.seals'], ['Shield counters', 'shield.counters']])) +
      '</div>' +
      AU.card('Raids', '<div class="adm-filters">' + AU.field('raidFilter', F.raid, ' placeholder="Filter by name (Enter)"', 'search', 220) + AU.pager('rdPage', raids.length) + '</div><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Raid</th><th>Cleared</th><th>Key</th><th></th></tr></thead><tbody>' + AU.page('rdPage', raids).map(id => { const R = D.raids[id];
        return '<tr class="' + (s.raids.cleared[id] ? 'own' : '') + '"><td>' + esc(R.name) + '<div class="dim mono">' + id + '</div></td><td>' + AU.field('path', s.raids.cleared[id] || 0, ' data-id="raids.cleared.' + id + '" min="0"', 'number', 64) + '</td><td class="mono">' + (R.key ? '×' + fmt(MD.resources.itemCount(R.key)) : '—') + '</td>' +
          '<td class="adm-act">' + (R.key ? AU.btn('raidKey', '+1 key', '', ' data-id="' + id + '"') : '') + AU.btn('raidClear', 'Clear (+ rewards)', '', ' data-id="' + id + '"') + AU.btn('raidReset', 'Reset', 'danger', ' data-id="' + id + '"') + '</td></tr>'; }).join('') + '</tbody></table></div>');
  };

  /* ---------- Dungeons & endgame ---------- */
  S.endgame = () => {
    const D = MD.data, s = st();
    return AU.card('Dungeons', '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Dungeon</th><th>Best floor</th><th>Runs</th><th></th></tr></thead><tbody>' + Object.keys(D.dungeons).map(id => { const d = D.dungeons[id];
        return '<tr class="' + (s.dungeons.best[id] ? 'own' : '') + '"><td>' + (d.icon || '') + ' ' + esc(d.name) + '<div class="dim mono">' + id + ' · ' + esc(d.realm) + '</div></td><td>' + AU.field('dBest', s.dungeons.best[id] || 0, ' data-id="' + id + '" min="0"', 'number', 80) + '</td><td class="mono">' + ((s.dungeons.runsBy || {})[id] || 0) + '</td>' +
          '<td class="adm-act">' + AU.btn('dSecrets', 'Claim floor secrets', '', ' data-id="' + id + '"') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="dim">Claim floor secrets gives the floor 40/50, 100 and 200 rewards at once and sets the best floor to at least 200.</p>') +
      '<div class="adm-grid">' +
      AU.card('Infinite Tower', AU.fields([['Best floor', 'tower.best'], ['Climbs', 'tower.climbs'], ['Auto-retry', 'tower.autoRetry']])) +
      AU.card('Multiverse Rift', AU.fields([['Best (this week)', 'rift.best'], ['Best ever', 'rift.bestEver'], ['Rift shards', 'rift.shards'], ['Shards earned', 'rift.totalShards'], ['Runs', 'rift.runs'], ['Week', 'rift.week', '(−1 rolls the week)']])) +
      AU.card('Holy Grail War', AU.fields([['Titles', 'grailWar.titles'], ['Matches', 'grailWar.matches'], ['Best', 'grailWar.best'], ['Blessing', 'grailWar.blessing'], ['Draft titles', 'grailWar.draft.titles'], ['Command Seals', 'fate.seals']])) +
      AU.card('Raids & quests', AU.fields([['Guild rank', 'guild.rank'], ['Guild quests done', 'guild.completed'], ['Raid clears (stat)', 'stats.raidClears']])) +
      '</div>';
  };

  /* ---------- Evolution & prestige ---------- */
  S.evolution = () => {
    const D = MD.data, s = st(), uq = [];
    for (const sk in D.uniques) D.uniques[sk].forEach((t, i) => uq.push([sk + ':' + i, t.name]));
    const tree = (kind, data, cur) => '<div class="adm-table-wrap"><table class="adm-table"><tbody>' + Object.keys(data).map(id => { const n = data[id];
      return '<tr class="' + (cur[id] ? 'own' : '') + '"><td>' + (n.icon || '') + ' ' + esc(n.name) + '<div class="dim">' + esc(typeof n.text === 'function' ? n.text(Math.max(1, cur[id] || 0)) : '') + '</div></td><td>' + AU.field('tree', cur[id] || 0, ' data-id="' + id + '" data-k="' + kind + '" min="0" max="' + n.max + '"', 'number', 64) + '<span class="dim"> / ' + n.max + '</span></td></tr>'; }).join('') + '</tbody></table></div>';
    return '<div class="adm-grid">' +
      AU.card('Evolution', AU.row('Species', AU.sel('ad-species', D.species.map((x, i) => [i, x.name]), s.evolution.species) + AU.btn('species', 'Set', 'primary')) +
        AU.row('Unique tier', AU.sel('ad-uq', uq, 'greatSage:' + s.evolution.uniques.greatSage) + AU.btn('unique', 'Set', 'primary')) +
        AU.fields([['Evolution Points', 'resources.evoPoints'], ['Path changes', 'evolution.paths.changes'], ['Respecs', 'evolution.respecs']]) +
        '<p class="dim">Bypasses every requirement and EP cost. Skill evolution stages are in Abilities.</p>') +
      AU.card('Reincarnation', AU.fields([['Souls', 'resources.prestige'], ['Reincarnations', 'prestige.count'], ['Souls earned', 'prestige.totalSouls']]) +
        '<div class="adm-btns">' + AU.btn('reincarnate', 'Reincarnate now (free)', 'danger') + '</div><p class="dim">Works at any species; follows the normal reincarnation rules otherwise.</p>') +
      AU.card('True Dragon Ascension', AU.fields([['Ascensions', 'dragon.count'], ['Dragon Factors', 'dragon.factors'], ['Factors earned', 'dragon.totalFactors']])) +
      '</div><div class="adm-grid">' +
      AU.card('Soul Tree', tree('soul', D.soulTree, s.prestige.tree)) +
      AU.card('Dragon Tree', tree('dragon', D.dragonTree, s.dragon.tree)) +
      '</div>';
  };

  /* ---------- Codes & features ---------- */
  S.codes = () => {
    const D = MD.data, s = st(), C = MD.codes, kinds = {};
    for (const id in D.codes) { const k = D.codes[id].kind || 'fun'; (kinds[k] = kinds[k] || []).push(id); }
    const kName = { fun: 'Fun codes', challenge: 'Challenge modes', awakening: 'Awakening codes', theme: 'Looks', special: 'Special codes' };
    const codeRows = ids => ids.map(id => { const c = D.codes[id], red = C.redeemed(id), on = C.on(id);
      return '<tr class="' + (red ? 'own' : '') + '"><td>' + c.icon + ' ' + esc(c.name) + ' <span class="dim mono">' + esc(c.code) + '</span><div class="dim">' + esc(c.desc) + '</div></td>' +
        '<td class="adm-act">' + AU.btn('code', on ? 'On' : 'Off', on ? 'on' : '', ' data-id="' + id + '" data-v="' + (on ? 'off' : 'on') + '"') + (red ? AU.btn('code', 'Remove', 'danger', ' data-id="' + id + '" data-v="remove"') : '') + '</td></tr>'; }).join('');
    const fl = (s.flags && s.flags.lore) || {};
    return Object.keys(kinds).map(k => AU.card((kName[k] || k) + ' · ' + kinds[k].filter(C.redeemed).length + ' / ' + kinds[k].length, '<div class="adm-table-wrap"><table class="adm-table"><tbody>' + codeRows(kinds[k]) + '</tbody></table></div>')).join('') +
      AU.card('Lore secrets · ' + C.loreCount() + ' / ' + Object.keys(D.loreCodes).length, '<div class="adm-btns">' + Object.keys(D.loreCodes).map(id => AU.btn('lore', D.loreCodes[id].icon + ' ' + esc(D.loreCodes[id].name), fl[id] ? 'on' : '', ' data-id="' + id + '"')).join('') + '</div><p class="dim">Click to mark found or not found.</p>') +
      '<div class="adm-grid">' +
      AU.card('The System (PLAYER)', (MD.system.awakened() ? '' : '<div class="adm-btns">' + AU.btn('sysAwaken', '⬛ Awaken the System', 'primary') + '</div>') +
        AU.fields([['Awakened', 'system.awakened'], ['Player Level', 'system.level'], ['System XP', 'system.xp'], ['Stat points', 'system.points'], ['Job ready', 'system.jobReady'], ['Daily streak', 'system.daily.streak'], ['Best streak', 'system.daily.best'], ['Dailies done', 'system.daily.total'], ['Today done', 'system.daily.done']])) +
      AU.card('Being X', AU.fields([['Faith', 'beingX.faith'], ['Miracle ready', 'beingX.miracle'], ['Choice this life', 'beingX.choice', '(pray / defy)']])) +
      AU.card('Style features', AU.fields([['Exploits used', 'styles.exploits'], ['Masquerade next (ms)', 'styles.mask.next'], ['Masquerade until (ms)', 'styles.mask.until']])) +
      AU.card('Achievements', AU.fields([['Title', 'achievements.title']]) + '<p class="dim">' + Object.keys(s.achievements.done).length + ' / ' + Object.keys(D.achievements).length + ' done.</p>') +
      '</div>';
  };

  /* ---------- Town & allies ---------- */
  S.town = () => {
    const D = MD.data, s = st(), T = s.tempest;
    return '<div class="adm-grid">' +
      AU.card('Tempest buildings', '<div class="adm-table-wrap"><table class="adm-table"><tbody>' + Object.keys(D.buildings).map(id => { const b = D.buildings[id];
        return '<tr class="' + (T.buildings[id] ? 'own' : '') + '"><td>' + (b.icon || '') + ' ' + esc(b.name) + '</td><td>' + AU.field('bLevel', T.buildings[id] || 0, ' data-id="' + id + '" min="0" max="' + b.max + '"', 'number', 64) + '<span class="dim"> / ' + b.max + '</span></td></tr>'; }).join('') + '</tbody></table></div>') +
      AU.card('Named allies', '<div class="adm-table-wrap"><table class="adm-table"><tbody>' + Object.keys(D.allies).map(id => { const a = D.allies[id], o = T.allies[id];
        return '<tr class="' + (o ? 'own' : '') + '"><td>' + (a.icon || '') + ' ' + esc(a.name) + ' <span class="dim">' + esc(a.title || '') + '</span></td><td>' + (o ? AU.field('path', o.evo || 0, ' data-id="tempest.allies.' + id + '.evo" min="0"', 'number', 54) + '<span class="dim"> evo</span>' : '') + '</td>' +
          '<td class="adm-act">' + AU.btn('ally', o ? 'Dismiss' : 'Recruit', o ? 'danger' : 'primary', ' data-id="' + id + '" data-v="' + (o ? 0 : 1) + '"') + '</td></tr>'; }).join('') + '</tbody></table></div>') +
      AU.card('Town', AU.fields([['Festivals', 'tempest.festivals'], ['Tourism visitors', 'tourism.visitors'], ['Tournaments', 'tourism.tournaments'], ['Labyrinth adventurers', 'labyrinth.adventurers'], ['Caravan trips', 'caravans.trips'], ['Army missions done', 'army.done'], ['Pups bred', 'pups.bred'], ['Servant ascensions (see Abilities)', 'grailWar.blessing']])) +
      '</div>';
  };

  /* ---------- Minigames ---------- */
  S.games = () => '<div class="adm-grid">' +
    AU.card('Card Table', AU.fields([['Duel wins', 'cards.duel.wins'], ['Duel losses', 'cards.duel.losses'], ['Draft runs', 'cards.draft.runs'], ['Draft best', 'cards.draft.best'], ['Conquest wins', 'cards.conquest.wins'], ['Gamble: higher-lower best', 'cards.gamble.hlBest'], ['Daily hands', 'cards.daily.n'], ['Auto-play', 'cards.auto']])) +
    AU.card('Gamblers\' Den', AU.fields([['Patience', 'den.patience'], ['Hands', 'den.hands'], ['Won', 'den.won'], ['Lost', 'den.lost'], ['Streak', 'den.streak'], ['RPS purse', 'den.games.rps.purse'], ['High-Roller points', 'den.week.points']])) +
    AU.card('Demon Purge', AU.fields([['Runs', 'fps.runs'], ['Kills', 'fps.kills'], ['Every level cleared', 'fps.all']]) + '<div class="adm-btns">' + AU.btn('fpsAll', 'Clear every level') + '</div>') +
    AU.card('Slime Dash', AU.fields([['Best score', 'dash.best'], ['Runs', 'dash.runs'], ['Eaten', 'dash.eaten'], ['Materials today', 'dash.units'], ['Day of the last fake disconnection', 'dash.fakeDay', '(empty = can happen today)']])) +
    AU.card('Simulated Run', AU.fields([['Difficulty unlocked', 'simrun.unlocked'], ['Runs', 'simrun.runs'], ['Weekly bonus taken', 'simrun.weekly'], ['Daily box day', 'simrun.day', '(empty = box ready)'], ['Every Path walked', 'simrun.all']])) +
    AU.card('Kitchens', AU.fields([['Shion: cooked', 'kitchen.cooked'], ['Shion: disasters', 'kitchen.disasters'], ['Senshi: meals', 'senshi.meals'], ['Senshi: wins', 'senshi.wins']])) +
    AU.card('ULTRAKILL', AU.fields([['Style', 'ultrakill.style'], ['Raw fish', 'ultrakill.raw'], ['Cooked fish', 'ultrakill.cooked'], ['Auto-fish', 'ultrakill.autoFish'], ['Difficulty', 'ultrakill.difficulty']])) +
    AU.card('Stand Arrow & Loops', AU.fields([['Arrow attempts', 'arrow.attempts'], ['Awakened', 'arrow.awakened'], ['Loops solved', 'loops.solved'], ['Loop deaths', 'loops.deaths'], ['Tarot readings', 'tarot.readings']])) +
    '</div>';

  /* ---------- Time & saves ---------- */
  S.time = () => {
    const AD = MD.admin, snaps = AD.snaps(), off = AD.clockOffset(), T = AD.ticking;
    return '<div class="adm-grid">' +
      AU.card('Time skip', AU.row('Offline model', AU.num('ad-skip', 60, 90) + '<span class="dim">min</span>' + AU.btn('skipN', 'Skip', 'primary')) +
        '<div class="adm-btns">' + [[60, '1 h'], [480, '8 h'], [1440, '1 day'], [10080, '7 days']].map(x => AU.btn('skip', x[1], '', ' data-v="' + x[0] + '"')).join('') + '</div>' +
        '<p class="dim">The offline-progress model at full efficiency, no cap, up to 7 days.</p>' +
        AU.row('Real ticks', AU.num('ad-ticks', 5, 90) + '<span class="dim">min</span>' + AU.btn('ticks', T ? 'Running… ' + Math.round(T.frac * 100) + '%' : 'Run', 'primary', T ? ' disabled' : '')) +
        '<p class="dim">Runs the live game itself, every system, as fast as it can (up to 60 min of game time; about 10 s per 10 min).</p>') +
      AU.card('Clock', AU.row('Game clock', '<b class="mono">' + (off ? MD.fmtTime(off / 1000) + ' ahead' : 'real time') + '</b>') +
        '<div class="adm-btns">' + AU.btn('clock', '+1 h', '', ' data-v="3600000"') + AU.btn('clock', '+1 day', '', ' data-v="86400000"') + AU.btn('clock', '+1 week', '', ' data-v="604800000"') + AU.btn('clockReset', 'Back to real time', off ? 'danger' : '', off ? '' : ' disabled') + '</div>' +
        '<p class="dim">Moves the date the game sees, so Daily Quests, Being X\'s Daily Trial, the Rift week, Cabbage Season, Slime Diaries seasons and every other timer roll over. It cannot go back past real time.</p>') +
      AU.card('Snapshots', '<p class="dim">Whole copies of this save, kept in this browser for slot ' + MD.saveManager.active() + ' (up to 5; the oldest goes first).</p>' +
        '<div class="adm-row"><input class="btn sm" id="ad-snap-label" placeholder="Label (optional)" style="width:180px">' + AU.btn('snapL', '📷 Take snapshot', 'primary') + '</div>' +
        (snaps.length ? '<ol class="adm-log">' + snaps.map((x, i) => '<li><b>' + esc(x.label) + '</b> <span class="dim mono">' + new Date(x.t).toLocaleString() + ' · ' + Math.round(x.data.length / 1024) + ' KB</span> ' + AU.btn('snapLoad', 'Load', '', ' data-v="' + i + '"') + AU.btn('snapDel', 'Delete', 'danger', ' data-v="' + i + '"') + '</li>').reverse().join('') + '</ol>' : '<p class="dim">No snapshots yet.</p>')) +
      AU.card('Save slots & export', '<div class="adm-btns">' + AU.btn('export', 'Export this save') + AU.btn('import', 'Import a save') + '</div>' +
        '<ol class="adm-log">' + MD.saveManager.slots().map(x => '<li>Slot ' + x.n + (x.n === MD.saveManager.active() ? ' <span class="adm-chip">this one</span>' : '') + ' <span class="dim">' + (x.empty || !x.info ? 'empty' : esc(x.info.name) + ' · Lv ' + x.info.level + ' · ' + esc(x.info.realm)) + '</span>' +
          (x.n !== MD.saveManager.active() ? ' ' + AU.btn('slotCopy', 'Copy this save here', '', ' data-v="' + x.n + '"') : '') + '</li>').join('') + '</ol><p class="dim">Switching, deleting and renaming slots stay in Settings › Save.</p>') +
      '</div>';
  };

  /* ---------- Testing tools ---------- */
  S.tools = () => {
    const D = MD.data, rep = AU.doctorReport;
    const rf = Object.keys(D.rareFinds || {}).map(k => [k, D.rareFinds[k].name]);
    const enemies = Object.keys(D.enemies).sort((a, b) => D.enemies[a].name.localeCompare(D.enemies[b].name)).map(k => [k, D.enemies[k].name + (D.enemies[k].boss ? ' ★' : '')]);
    return '<div class="adm-grid">' +
      AU.card('Scenario presets', '<p class="dim">Replace this save with a ready-made one (undoable; take a snapshot first if you want to come back later). The bot saves come from the balance pass of 2026-12-13 and are brought up to date when they load.</p>' +
        '<div class="adm-btns">' + AU.btn('preset', 'Fresh start', '', ' data-v="fresh"') + AU.btn('preset', 'Max everything', '', ' data-v="max"') + '</div>' +
        '<div class="adm-btns" style="margin-top:6px">' + PRESETS.map(p => AU.btn('preset', esc(p[1]), '', ' data-v="' + p[0] + '"')).join('') + '</div>') +
      AU.card('Fight sandbox', '<p class="dim">Fight any enemy with this save, any number of times, in the Balance lab\'s own copy of the game. Reports wins, time to kill and damage per skill. This save is not touched.</p>' +
        AU.row('Enemy', AU.sel('ad-sb-enemy', enemies)) + AU.row('Fights', AU.num('ad-sb-n', 20, 80)) +
        '<div class="adm-btns">' + AU.btn('sandbox', '⚔ Open the sandbox', 'primary') + '</div>') +
      AU.card('Event triggers', '<div class="adm-btns">' + AU.btn('clock', 'Next day (dailies, Trial)', '', ' data-v="86400000"') + AU.btn('clock', 'Next week (Rift, weekly box)', '', ' data-v="604800000"') +
        AU.btn('cabbage', 'Start Cabbage Season') + AU.btn('season', 'Next Diaries season') + AU.btn('masks', 'Aha offers masks') + AU.btn('miracle', 'Being X: Miracle ready') + AU.btn('dashFake', 'Slime Dash: fake disconnection') + '</div>' +
        (rf.length ? AU.row('Rare find', AU.sel('ad-rf', rf) + AU.btn('rareFind', 'Find it', 'primary')) : '') +
        '<p class="dim">Day and week jumps move the game clock (Time & saves).</p>') +
      AU.card('Save doctor', '<div class="adm-btns">' + AU.btn('doctor', 'Check this save', 'primary') + (rep && rep.some(x => x.fix) ? AU.btn('doctorFix', 'Fix ' + rep.filter(x => x.fix).length, 'danger') : '') + '</div>' +
        (rep ? (rep.length ? '<ol class="adm-log">' + rep.slice(0, 40).map(x => '<li><span class="mono dim">' + esc(x.path) + '</span> ' + esc(x.what) + '</li>').join('') + '</ol>' + (rep.length > 40 ? '<p class="dim">… ' + (rep.length - 40) + ' more.</p>' : '') : '<p class="c-good">No problems found.</p>') : '<p class="dim">Looks for unknown abilities, items, gear and enemies, gear in the wrong slot, a loadout that does not fit the species, values that are not numbers, and anything the loader would clean.</p>')) +
      '</div>';
  };

  /* ---------- Inspector ---------- */
  S.inspect = () => {
    const s = MD.stats.get(), src = MD.admin.statSources(), f = MD.combat.rt.fight;
    const keys = Object.keys(s).filter(k => typeof s[k] === 'number' && isFinite(s[k]) && s[k] !== 0).sort();
    const by = {}; for (const x of src) for (const k in x.vals) (by[k] = by[k] || []).push(x.src + ' ' + (Math.abs(x.vals[k]) < 10 ? +x.vals[k].toFixed(3) : fmt(x.vals[k])));
    const casts = MD.state.loadout.filter(Boolean).map(id => { let dmg = null; try { const v = MD.abilities.view(id); dmg = v.mult != null ? v.mult : null; } catch (e) {} return '<tr><td>' + esc(MD.abilities.view(id).name) + '</td><td class="mono">' + (MD.combat.canCast(id) ? 'ready' : 'waiting') + '</td><td class="mono">' + (dmg != null ? '×' + dmg : '—') + '</td></tr>'; }).join('');
    return '<div class="adm-grid">' +
      AU.card('Current fight', f ? '<div class="adm-facts">' + [['Enemy', esc(f.enemy.def.name) + ' <span class="dim mono">' + f.enemy.id + '</span>'], ['HP', fmt(f.enemy.hp) + ' / ' + fmt(f.enemy.maxHp)], ['ATK', fmt(f.enemy.atk)], ['Armor', fmt(f.enemy.armor)], ['Elapsed', f.elapsed.toFixed(1) + ' s'], ['Damage taken', fmt(f.taken || 0)], ['Statuses', (f.enemy.statuses || []).map(x => x.id).join(', ') || '—'], ['Zone ×', fmt(f.zoneMult)]].map(x => '<div><span class="dim">' + x[0] + '</span><b>' + x[1] + '</b></div>').join('') + '</div>' : '<p class="dim">No fight right now.</p>') +
      AU.card('Loadout', casts ? '<table class="adm-table"><thead><tr><th>Skill</th><th>Now</th><th>Power</th></tr></thead><tbody>' + casts + '</tbody></table>' : '<p class="dim">Nothing equipped.</p>') +
      '</div>' +
      AU.card('Stats and where they come from', '<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Stat</th><th>Value</th><th>Sources with a mods() hook</th></tr></thead><tbody>' +
        keys.map(k => '<tr><td class="mono">' + k + '</td><td class="mono">' + (Math.abs(s[k]) < 10 ? +s[k].toFixed(4) : fmt(s[k])) + '</td><td class="dim">' + esc((by[k] || []).join(' · ')) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<p class="dim">Values are the final computed stats. The sources column lists every system that adds to that stat key right now; skills, species, level and research are folded into the value but not listed. Refreshes when you open the section.</p>');
  };

  /* ---------- Raw state ---------- */
  S.raw = () => {
    const st = MD.state, tops = Object.keys(st).sort();
    const leaves = (o, p, depth, out) => { for (const k in o) { const v = o[k], q = p + '.' + k; if (out.length > 300) break; if (v !== null && typeof v === 'object') { if (depth < 3 && !Array.isArray(v)) leaves(v, q, depth + 1, out); else out.push([q, null]); } else out.push([q, v]); } return out; };
    return AU.card('State tree', '<p class="dim">Every value, one at a time. Numbers and text apply on Enter, true/false toggles. Lists and deeper objects are edited in the JSON editor below.</p>' +
      tops.map(k => { const v = st[k]; if (v === null || typeof v !== 'object') return AU.fields([['<span class="mono">' + k + '</span>', k]]);
        return '<details class="adm-tree" data-dk="adm-raw-' + k + '"><summary class="mono">' + k + ' <span class="dim">' + (Array.isArray(v) ? '[' + v.length + ']' : '{' + Object.keys(v).length + '}') + '</span></summary>' +
          (Array.isArray(v) ? '<p class="dim mono">' + esc(JSON.stringify(v).slice(0, 300)) + '</p>' : leaves(v, k, 1, []).map(([q, val]) => val === null && typeof MD.admin.getPath(q) === 'object' && MD.admin.getPath(q) !== null ? '<div class="adm-row"><span class="adm-lab mono">' + esc(q.slice(k.length + 1)) + '</span><span class="dim mono">' + esc(JSON.stringify(MD.admin.getPath(q)).slice(0, 80)) + '</span></div>' : AU.fields([[esc(q.slice(k.length + 1)), q]])).join('')) + '</details>'; }).join('')) +
    AU.card('JSON editor', '<p class="dim">Full control: edit any value, then apply. Before it applies you see every value that will change. The JSON is checked and sanitised first, and the change can be undone.</p>' +
      '<textarea id="ad-json" class="mono adm-json" spellcheck="false" placeholder="Load the current state, edit, apply."></textarea>' +
      '<div class="adm-btns">' + AU.btn('loadJSON', 'Load current state') + AU.btn('applyJSON', 'Review and apply', 'danger') + '</div>');
  };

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

  /** Presets: bot saves load on demand from data/adminpresets/<id>.js (they are large). */
  AU.preset = id => {
    const AD = MD.admin, label = (PRESETS.find(p => p[0] === id) || [id, id === 'max' ? 'Max everything' : 'Fresh start'])[1];
    const go = () => confirm('Load the preset "' + esc(label) + '"?', '<p>This save is replaced by the preset. Your settings stay. You can undo it from the log.</p>', 'Load preset', () => {
      if (id === 'fresh' || id === 'max') AD.loadPreset(id, null, label); else AD.loadPreset('code', MD.adminPresets[id], label);
      MD.ui.toast('Preset loaded: ' + esc(label)); });
    if (id === 'fresh' || id === 'max' || (MD.adminPresets && MD.adminPresets[id])) return go();
    const sc = document.createElement('script'); sc.src = 'data/adminpresets/' + id + '.js';
    sc.onload = go; sc.onerror = () => MD.ui.toast('Could not load the preset file.', 'warn'); document.head.appendChild(sc);
  };
  /** Fight sandbox: the Balance lab page runs it on its own copy of the game; the save travels in the URL. */
  AU.sandbox = () => {
    const code = MD.saveManager.exportString(), q = 'sandbox=1&enemy=' + encodeURIComponent(val('ad-sb-enemy')) + '&n=' + (Math.max(1, Math.min(500, +val('ad-sb-n') || 20)));
    window.open('lab.html#' + q + '&save=' + encodeURIComponent(code), '_blank');
  };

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
          else if (d.kind === 'Realm') F.realm = d.id;
          break;
        case 'clearSearch': F.search = ''; break;
        case 'pause': AD.setPaused(!AD.paused()); break;
        case 'god': AD.setGod(!MD.state.settings.adminGod); break;
        case 'undo': { const w = AD.undo(); if (w) MD.ui.toast('Undone: ' + esc(w)); break; }
        case 'heal': AD.heal(); break;
        case 'kill': AD.killEnemy(); break;
        case 'skip': AD.skipLong(d.v); break;
        case 'skipN': AD.skipLong(val('ad-skip')); break;
        case 'ticks': AD.realTicks(val('ad-ticks'), () => MD.ui.markDirty('admin'), () => { MD.ui.toast('Real ticks done.'); MD.ui.markDirty('*'); }); break;
        case 'clock': AD.shiftClock(+d.v); break;
        case 'clockReset': AD.shiftClock(null); break;
        case 'export': MD.ui.act('exportSave'); return;
        case 'import': MD.ui.act('importSave'); return;
        case 'slotCopy': confirm('Copy this save into slot ' + d.v + '?', '<p>Whatever is in slot ' + d.v + ' now is replaced. This cannot be undone.</p>', 'Copy', () => { MD.saveManager.copyTo(+d.v); MD.ui.toast('Copied to slot ' + d.v + '.'); }); return;
        case 'preset': AU.preset(d.v); return;
        case 'sandbox': AU.sandbox(); return;
        case 'cabbage': AD.shiftClock(Math.max(0, MD.cabbage.nextStart() - Date.now()) + 1000); break;
        case 'season': AD.shiftClock(MD.diaries.left() + 1000); break;
        case 'masks': AD.offerMasks(); break;
        case 'dashFake': if (MD.dashView) MD.dashView.open('fake'); break;
        case 'miracle': AD.setPath('beingX.miracle', true); break;
        case 'rareFind': AD.giveRareFind(val('ad-rf')); break;
        case 'doctor': AU.doctorReport = AD.doctor(); break;
        case 'doctorFix': AD.doctorFix(); AU.doctorReport = AD.doctor(); break;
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
        case 'pathToggle': AD.setPath(d.id, !AD.getPath(d.id)); break;
        case 'rView': F.realm = d.id; break;
        case 'rGo': F.realm = d.id; AD.goTo(d.id); break;
        case 'rClear': AD.clearRealm(d.id); break;
        case 'rReset': confirm('Reset this realm?', '<p>Every zone kill and boss of ' + esc(MD.data.realms[d.id].name) + ' is cleared. You can undo it from the log.</p>', 'Reset realm', () => AD.resetRealm(d.id)); return;
        case 'rLock': AD.lockRealm(d.id); break;
        case 'zGo': AD.goTo(F.realm, d.v); break;
        case 'zBoss': { const z = MD.data.realms[F.realm].zones.find(x => x.id === d.id), p = MD.state.realm.progress[F.realm]; AD.setZone(F.realm, d.id, 'boss', !(p && p.bossesDefeated[d.id])); break; }
        case 'spawn': AD.spawn(val('ad-enemy')); break;
        case 'spawnId': AD.spawn(d.id); break;
        case 'raidKey': AD.giveItem(MD.data.raids[d.id].key, 1); break;
        case 'raidClear': AD.clearRaid(d.id); break;
        case 'raidReset': AD.resetRaid(d.id); break;
        case 'dSecrets': AD.dungeonSecrets(d.id); break;
        case 'reincarnate': confirm('Reincarnate now?', '<p>A normal reincarnation, at any species and for free. You can undo it from the log.</p>', 'Reincarnate', () => AD.reincarnateNow()); return;
        case 'code': if (d.v === 'on' && MD.data.codes[d.id].permadeath) { confirm('Switch on Ironman?', '<p class="c-bad">One defeat deletes the game in this save slot for good.</p>', 'Switch on permadeath', () => AD.setCode(d.id, 'on')); return; } AD.setCode(d.id, d.v); break;
        case 'lore': AD.setLore(d.id, !MD.codes.loreFound(d.id)); break;
        case 'sysAwaken': AD.awakenSystem(); break;
        case 'ally': AD.setAlly(d.id, d.v === '1'); break;
        case 'fpsAll': AD.op('', () => { const f = MD.state.fps; (MD.data.fpsLevels || []).forEach((l, i) => { f.cleared[l.id || i] = true; }); f.all = true; return 'every Demon Purge level cleared'; }); break;
        case 'unique': AD.setUnique(val('ad-uq').split(':')[0], val('ad-uq').split(':')[1]); break;
        case 'loadJSON': { const t = document.getElementById('ad-json'); if (t) t.value = AD.stateJSON(); return; }
        case 'applyJSON': { let o; try { o = JSON.parse(val('ad-json')); } catch (e) { throw new Error('Not valid JSON: ' + e.message); }
          const ch = AD.diff(o, 60), txt = ch.length ? '<ol class="adm-log mono" style="font-size:12px">' + ch.map(c => '<li>' + esc(c.path) + ': ' + esc(JSON.stringify(c.from) || '—').slice(0, 40) + ' → ' + esc(JSON.stringify(c.to) || '—').slice(0, 40) + '</li>').join('') + '</ol>' + (ch.length >= 60 ? '<p class="dim">… and more.</p>' : '') : '<p>Nothing changes.</p>';
          confirm('Apply these changes?', '<p>' + (ch.length >= 60 ? '60+' : ch.length) + ' values change (checked and sanitised first; you can undo it from the log):</p>' + txt, 'Apply JSON', () => { AD.applyJSON(val('ad-json')); MD.ui.toast('State replaced.'); }); return; }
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
        case 'path': AD.setPath(d.id, v); break;
        case 'raidFilter': F.raid = v; F.rdPage = 0; break;
        case 'zKills': AD.setZone(F.realm, d.id, 'kills', v); break;
        case 'foeHp': AD.setEnemyHpPct(v); break;
        case 'dBest': AD.setDungeonBest(d.id, v); break;
        case 'tree': AD.setTreeNode(d.k, d.id, v); break;
        case 'bLevel': AD.setBuilding(d.id, v); break;
      }
    });
    MD.ui.markDirty('admin');
  };
})(window.MD);

/* ui.js — all DOM work. Reads state, never owns it. Input arrives through one delegated listener
   per event type on document (data-action / data-change), so listeners are never duplicated.
   Panels rebuild their markup only when marked dirty; live values update in place 5×/s. */
(function (MD) {
  'use strict';
  const N = MD.num, fmt = MD.fmt, esc = MD.esc;
  const $ = (sel, root) => (root || document).querySelector(sel);

  /* ---------- tiny DOM helpers ---------- */
  function setText(n, v) { if (n && n._t !== v) { n.textContent = v; n._t = v; } }
  function setHTML(n, h) { if (n && n._h !== h) { n.innerHTML = h; n._h = h; } }
  function setW(n, frac) { if (!n) return; const w = (N.clamp(N.safe(frac), 0, 1) * 100).toFixed(1) + '%'; if (n._w !== w) { n.style.width = w; n._w = w; } }
  function setCls(n, cls, on) { if (n && n.classList.contains(cls) !== !!on) n.classList.toggle(cls, !!on); }
  function keys(root) { const m = {}; root.querySelectorAll('[data-k]').forEach(n => { m[n.dataset.k] = n; }); return m; }
  const bar = (cls, k, extra) => '<div class="bar ' + cls + (extra ? ' ' + extra : '') + '"><i data-k="' + k + '"></i></div>';
  const toggle = (on, action, label, extraAttrs, disabled) => '<span class="toggle' + (on ? ' on' : '') + (disabled ? ' disabled' : '') + '" role="switch" tabindex="0" aria-checked="' + !!on + '" data-action="' + action + '" ' + (extraAttrs || '') + '><span class="sw"></span>' + label + '</span>';
  const elName = el => el ? MD.data.elements[el].icon + ' ' + MD.data.elements[el].name : '';
  const tierOf = id => MD.sage.tier(id);

  const STAT_LABELS = {
    essenceRate: v => '+' + fmt(v, 2) + ' Essence/s', atk: v => '+' + fmt(v, 1) + ' ATK', hp: v => '+' + fmt(v) + ' Max HP', def: v => '+' + fmt(v, 1) + ' DEF',
    mana: v => '+' + fmt(v) + ' Max Mana', manaRegen: v => '+' + fmt(v, 2) + ' Mana/s', researchRate: v => '+' + fmt(v, 2) + ' Research/s (before Sage bonus)',
    absorbCostPct: v => MD.fmtPct(v) + ' absorption mana cost', materialPct: v => '+' + MD.fmtPct(v) + ' absorbed materials', atkPct: v => '+' + MD.fmtPct(v) + ' ATK',
    regen: v => '+' + fmt(v, 2) + ' HP/s', hpPct: v => '+' + MD.fmtPct(v) + ' Max HP', crit: v => '+' + MD.fmtPct(v) + ' crit chance'
  };

  const U = MD.ui = {
    tab: 'combat', dirty: {}, panelKeys: {}, hdrKeys: null, modalQueue: [], modalOpen: false,

    init() {
      U.buildHeader();
      document.addEventListener('click', U.onClick);
      document.addEventListener('pointerdown', () => { U.pointerDown = true; });
      document.addEventListener('pointerup', () => { setTimeout(() => { U.pointerDown = false; }, 0); });
      document.addEventListener('pointercancel', () => { U.pointerDown = false; });
      document.addEventListener('change', U.onChange);
      document.addEventListener('keydown', U.onKey);
      document.addEventListener('mouseover', U.onTipOver);
      document.addEventListener('mouseout', U.onTipOut);
      document.addEventListener('focusin', U.onTipOver);
      document.addEventListener('focusout', U.onTipOut);

      const all = () => U.markDirty('*');
      const B = MD.bus;
      B.on('state:loaded', () => { U.buildHeader(); all(); });
      B.on('stats:changed', () => U.markDirty('overview', 'abilities', 'upgrades', 'sage'));
      B.on('ability:acquired', p => { all(); U.toast('New ability: <b>' + esc(MD.data.abilities[p.id].name) + '</b>', 'level'); U.flagTab('abilities'); });
      B.on('ability:level', () => U.markDirty('abilities', 'combat'));
      B.on('ability:mastery', () => U.markDirty('abilities'));
      B.on('loadout:changed', () => U.markDirty('abilities', 'combat'));
      B.on('upgrade:bought', () => U.markDirty('upgrades', 'inventory', 'overview'));
      B.on('items:changed', () => U.markDirty('inventory', 'upgrades'));
      B.on('research:changed', () => U.markDirty('sage', 'combat', 'overview', 'abilities', 'inventory'));
      B.on('research:done', p => { U.toast('Research complete: <b>' + esc(MD.data.research[p.id].name) + '</b>', 'sage'); U.flagTab('sage'); });
      B.on('player:level', p => U.toast('Level up! Now level <b>' + p.level + '</b>', 'level'));
      B.on('sage:level', p => { U.toast('Great Sage reached level <b>' + p.level + '</b>', 'sage'); U.markDirty('sage'); });
      B.on('predator:level', p => U.toast('Predator reached level <b>' + p.level + '</b>', 'level'));
      B.on('predator:toggle', () => U.markDirty('combat'));
      B.on('predator:absorbed', () => U.markDirty('abilities', 'overview', 'sage'));
      B.on('sage:tier', () => U.markDirty('abilities', 'sage', 'overview'));
      B.on('zone:changed', () => U.markDirty('combat', 'realms', 'overview'));
      B.on('zone:unlocked', p => { U.toast('New zone: <b>' + esc(MD.combat.zone(p.zone).name) + '</b>', 'level'); U.markDirty('combat', 'realms', 'overview'); });
      B.on('combat:victory', p => { if (p.boss) { U.toast('Boss defeated!', 'level'); U.markDirty('combat', 'realms'); } U.markDirty('overview'); });
      B.on('combat:spawn', () => U.markDirty('overview'));
      B.on('log', () => U.markDirty('overview'));
      B.on('save:done', () => U.saveIndicator('saved'));
      B.on('save:error', p => { U.saveIndicator('error'); U.toast('Save failed: ' + esc(p.error), 'warn'); });
      B.on('offline:summary', s => U.showOfflineSummary(s));
      U.markDirty('*');
      U.applySettings();
    },

    markDirty(...names) { for (const n of names) U.dirty[n] = true; },
    flagTab(name) { if (U.tab !== name) { const b = $('.tabs [data-tab="' + name + '"]'); if (b && !b.querySelector('.badge-dot')) b.insertAdjacentHTML('beforeend', '<span class="badge-dot"></span>'); } },

    setTab(name) {
      if (!PANELS[name]) return;
      U.tab = name;
      document.querySelectorAll('.tabs button').forEach(b => {
        const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on);
        if (on) { const d = b.querySelector('.badge-dot'); if (d) d.remove(); }
      });
      document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.dataset.panel === name));
      U.markDirty(name);
      U.render();
    },

    render() {
      if (!MD.state) return;
      U.liveHeader();
      const name = U.tab, el = $('.panel[data-panel="' + name + '"]'), P = PANELS[name];
      if (!el || !P) return;
      // Never rebuild markup while a pointer is pressed: it would swallow the click.
      if ((U.dirty[name] || U.dirty['*']) && !U.pointerDown) {
        // Keep expanded <details> open across rebuilds (they are keyed by data-dk).
        const openDk = new Set([...el.querySelectorAll('details[open][data-dk]')].map(d => d.dataset.dk));
        el.innerHTML = P.build();
        if (openDk.size) el.querySelectorAll('details[data-dk]').forEach(d => { if (openDk.has(d.dataset.dk)) d.open = true; });
        U.panelKeys[name] = keys(el);
        U.dirty[name] = false;
        if (U.dirty['*']) { for (const k in PANELS) if (k !== name) U.dirty[k] = true; U.dirty['*'] = false; }
      }
      if (P.live && U.panelKeys[name]) P.live(U.panelKeys[name], el);
      U.liveCan(el);
    },

    /** Enable/disable any element with data-can="kind:id". */
    liveCan(root) {
      root.querySelectorAll('[data-can]').forEach(b => {
        const [kind, id] = b.dataset.can.split(':');
        const fn = CAN[kind]; if (!fn) return;
        const ok = !!fn(id);
        if (b.disabled === ok) b.disabled = !ok;
      });
    },

    /* ---------- Header ---------- */
    buildHeader() {
      $('#hdr-player').innerHTML =
        '<div class="player-chip"><div class="nm" data-k="pname"></div>' + bar('xp', 'pxp') + '</div>' +
        '<div class="mini-bars"><div class="lab"><span>HP</span><span data-k="hpt"></span></div>' + bar('hp', 'hpb') +
        '<div class="lab"><span>Mana</span><span data-k="mpt"></span></div>' + bar('mana', 'mpb') + '</div>';
      $('#hdr-res').innerHTML =
        '<div class="res-pill" data-tip="Essence: magicules you have condensed. Spent on upgrades and ability levels."><span class="ic c-essence">◆</span><span class="val c-essence" data-k="ess"></span><span class="rate" data-k="essr"></span></div>' +
        '<div class="res-pill" data-tip="Research Data: produced by Great Sage and by analysing enemies. Spent on research."><span class="ic c-research">◉</span><span class="val c-research" data-k="rd"></span><span class="rate" data-k="rdr"></span></div>' +
        '<div class="res-pill" data-tip="Absorbed materials in your Inventory."><span class="ic">▣</span><span class="val" data-k="mats"></span></div>';
      U.hdrKeys = keys($('.topbar'));
    },
    liveHeader() {
      const k = U.hdrKeys, st = MD.state, s = MD.stats.get(), r = MD.resources.rates(), p = st.player;
      setHTML(k.pname, esc(p.name) + ' <span>· Slime · Lv ' + p.level + '</span>');
      setW(k.pxp, p.xp / MD.stats.xpToLevel(p.level));
      setText(k.hpt, fmt(Math.max(0, p.hp)) + '/' + fmt(s.maxHp));
      setW(k.hpb, p.hp / s.maxHp);
      setText(k.mpt, fmt(p.mana) + '/' + fmt(s.maxMana));
      setW(k.mpb, p.mana / s.maxMana);
      setText(k.ess, fmt(st.resources.essence));
      setText(k.essr, '+' + fmt(r.essence, 1) + '/s');
      setText(k.rd, fmt(st.resources.research, 1));
      setText(k.rdr, '+' + fmt(r.research, 2) + '/s');
      let m = 0; for (const id in st.items) if (id !== 'fullPotion') m += st.items[id];
      setText(k.mats, fmt(m));
      setText($('#hdr-realm'), MD.combat.realm().name + ' · ' + MD.combat.zone().name);
    },
    saveIndicator(mode) {
      const b = $('#save-ind'); if (!b) return;
      b.classList.remove('saving', 'error');
      if (mode === 'error') { b.classList.add('error'); b.textContent = 'Save failed'; return; }
      b.classList.add('saving'); b.textContent = 'Saved ✓';
      clearTimeout(U._saveT);
      U._saveT = setTimeout(() => { b.classList.remove('saving'); b.textContent = 'Saved ' + new Date(MD.state.meta.lastSave).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }, 1200);
    },

    /* ---------- Input ---------- */
    onClick(e) {
      const t = e.target.closest('[data-action]');
      if (!t || t.disabled || t.classList.contains('disabled')) return;
      const fn = ACTIONS[t.dataset.action];
      if (fn) { e.preventDefault(); fn(t.dataset, t); U.render(); }
    },
    onChange(e) {
      const t = e.target.closest('[data-change]'); if (!t) return;
      const fn = CHANGES[t.dataset.change]; if (fn) { fn(t.value, t); U.render(); }
    },
    onKey(e) {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'Escape' && U.modalOpen) { U.closeModal(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.toggle[data-action]')) { e.preventDefault(); e.target.click(); return; }
      if (U.modalOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= '3') { ACTIONS.cast({ slot: +e.key - 1 }); U.render(); }
      else if (e.key === 'f' || e.key === 'F') { ACTIONS.focus(); U.render(); }
    },

    /* ---------- Tooltip ---------- */
    onTipOver(e) {
      const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) return;
      const tip = $('#tooltip'); tip.innerHTML = esc(t.dataset.tip); tip.classList.add('show');
      const r = t.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 8;
      if (y + th > innerHeight - 8) y = r.top - th - 8;
      x = N.clamp(x, 8, innerWidth - tw - 8);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    },
    onTipOut(e) { if (e.target.closest && e.target.closest('[data-tip]')) $('#tooltip').classList.remove('show'); },

    /* ---------- Toasts ---------- */
    toast(html, type) {
      const box = $('#toasts'); if (!box) return;
      const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.innerHTML = html;
      box.appendChild(t);
      while (box.children.length > 4) box.firstChild.remove();
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3800);
    },

    /* ---------- Modals (queued, one at a time) ---------- */
    modal(opts) { U.modalQueue.push(opts); if (!U.modalOpen) U.nextModal(); },
    nextModal() {
      const opts = U.modalQueue.shift(); if (!opts) return;
      U.modalOpen = true;
      const root = $('#modal-root');
      root.innerHTML = '<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<header><h2 id="modal-title">' + esc(opts.title) + '</h2></header><div class="mbody">' + opts.html + '</div><footer></footer></div></div>';
      const foot = root.querySelector('footer');
      (opts.buttons || [{ label: 'Close', cls: 'primary' }]).forEach(b => {
        const btn = document.createElement('button'); btn.className = 'btn ' + (b.cls || ''); btn.textContent = b.label;
        btn.addEventListener('click', () => { const keep = b.onClick ? b.onClick(root.querySelector('.modal')) === false : false; if (!keep) U.closeModal(); });
        foot.appendChild(btn);
      });
      root.querySelector('.modal-backdrop').addEventListener('click', ev => { if (ev.target.classList.contains('modal-backdrop') && opts.dismissable !== false) U.closeModal(); });
      const f = root.querySelector('textarea, input, footer .btn.primary, footer .btn'); if (f) f.focus();
      if (opts.onOpen) opts.onOpen(root.querySelector('.modal'));
    },
    closeModal() { $('#modal-root').innerHTML = ''; U.modalOpen = false; U.nextModal(); },

    showOfflineSummary(s) {
      if (!MD.state.settings.showOffline || !s) return;
      const kills = Object.keys(s.killsBy).map(id => MD.data.enemies[id].name + ' ×' + s.killsBy[id]).join(', ');
      U.modal({
        title: 'While you were away',
        html: '<p>You were gone for <b>' + MD.fmtTime(s.seconds) + '</b>' + (s.capped ? ' (progress capped at <b>' + MD.fmtTime(s.applied) + '</b>)' : '') + '.</p>' +
          '<dl class="kv">' +
          '<dt>Essence</dt><dd class="c-essence">+' + fmt(s.essence) + '</dd>' +
          '<dt>Research Data</dt><dd class="c-research">+' + fmt(s.research, 1) + '</dd>' +
          '<dt>Encounters won</dt><dd>' + fmt(s.kills) + '</dd>' +
          (s.levels ? '<dt>Levels gained</dt><dd>+' + s.levels + '</dd>' : '') +
          (s.sageLevels ? '<dt>Great Sage levels</dt><dd>+' + s.sageLevels + '</dd>' : '') +
          '</dl>' +
          (s.researchDone.length ? '<p style="margin-top:10px">Research completed: <b>' + s.researchDone.map(id => esc(MD.data.research[id].name)).join(', ') + '</b></p>' : '') +
          (kills ? '<p class="dim" style="margin-top:10px">Fought in ' + esc(s.zone) + ': ' + esc(kills) + '</p>' : '') +
          (s.noCombat ? '<p class="c-warn" style="margin-top:10px">Great Sage projected no winnable fights in ' + esc(s.zone) + ', so no combat happened. Choose an easier zone before leaving.</p>' : '') +
          '<p class="dim" style="margin-top:10px">Away combat runs at ' + MD.fmtPct(s.efficiency) + ' efficiency and does not fight bosses or absorb. Passive production runs at 100%.</p>'
      });
    },

    applySettings() {
      document.body.classList.toggle('reduce-motion', !!MD.state.settings.reduceMotion);
    }
  };

  /* ======================================================================
     Capability checks for data-can
     ====================================================================== */
  const CAN = {
    upgrade: id => MD.resources.canBuyUpgrade(id),
    ablevel: id => MD.abilities.canLevel(id),
    research: id => MD.sage.canStart(id),
    craft: () => MD.resources.canCraftPotion(),
    cast: slot => { const id = MD.state.loadout[+slot]; return id && MD.combat.canCast(id); },
    focus: () => MD.combat.rt.phase === 'fighting' && MD.combat.rt.focusCd <= 0 && MD.state.player.mana >= MD.sage.FOCUS_COST && MD.sage.analysis(MD.combat.rt.fight.enemy.id) < 100,
    boss: () => MD.combat.bossAvailable() && !(MD.combat.rt.fight && MD.combat.rt.fight.enemy.boss)
  };

  /* ======================================================================
     Actions (click) and changes (select/input)
     ====================================================================== */
  const ACTIONS = {
    tab: d => U.setTab(d.tab),
    saveNow: () => { MD.saveManager.save(); MD.loop.resetSaveTimer(); },
    cast: d => { const id = MD.state.loadout[+d.slot]; if (id) MD.combat.cast(id, true); },
    focus: () => { if (CAN.focus()) MD.combat.focus(); },
    boss: () => { MD.combat.challengeBoss(); U.markDirty('combat'); },
    toggleAbsorb: () => MD.predator.toggleAuto(),
    toggleAutoAdvance: () => { MD.state.combat.autoAdvance = !MD.state.combat.autoAdvance; U.markDirty('combat'); },
    toggleAutoBoss: () => { MD.state.combat.autoBoss = !MD.state.combat.autoBoss; U.markDirty('combat'); },
    buyUpgrade: d => MD.resources.buyUpgrade(d.id),
    levelAbility: d => MD.abilities.levelUp(d.id),
    equip: d => { if (!MD.abilities.equip(d.id)) U.toast('All three slots are full. Unequip an ability first.', 'warn'); },
    unequip: d => MD.abilities.unequip(d.id),
    toggleAuto: d => MD.abilities.toggleAutoCast(d.id),
    research: d => MD.sage.start(d.id),
    cancelResearch: () => U.modal({
      title: 'Cancel research?', html: '<p>You will recover <b>50%</b> of the Research Data spent. Progress is lost.</p>',
      buttons: [{ label: 'Keep researching' }, { label: 'Cancel research', cls: 'danger', onClick: () => { MD.sage.cancel(); } }]
    }),
    craft: () => MD.resources.craftPotion(),
    travel: d => { MD.combat.selectZone(+d.zone); U.setTab('combat'); },
    toggleSetting: d => { MD.state.settings[d.key] = !MD.state.settings[d.key]; U.applySettings(); U.markDirty('settings'); },
    exportSave: () => {
      const str = MD.saveManager.exportString();
      U.modal({
        title: 'Export save',
        html: '<p>Copy this text and keep it somewhere safe. Import it on any browser to continue.</p><textarea readonly id="export-text">' + esc(str) + '</textarea>',
        onOpen: m => { const t = m.querySelector('textarea'); t.focus(); t.select(); },
        buttons: [
          { label: 'Download file', onClick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([str], { type: 'text/plain' })); a.download = 'multiverse-devourer-save.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false; } },
          { label: 'Copy', onClick: m => { const t = m.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(str) : Promise.reject()).then(() => U.toast('Save copied to clipboard.'), () => { document.execCommand('copy'); U.toast('Save copied.'); }); return false; } },
          { label: 'Done', cls: 'primary' }
        ]
      });
    },
    importSave: () => U.modal({
      title: 'Import save',
      html: '<p>Paste exported save text. <b>This replaces your current game.</b> Export first if you want to keep it.</p><textarea id="import-text" placeholder="Paste here…"></textarea><div class="err" id="import-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Import', cls: 'primary', onClick: m => {
          try { MD.saveManager.importString(m.querySelector('textarea').value); U.toast('Save imported.'); }
          catch (e) { m.querySelector('#import-err').textContent = e.message; return false; }
        }
      }]
    }),
    resetGame: () => U.modal({
      title: 'Reset all progress?',
      html: '<p>This permanently deletes your save, including the backup. It cannot be undone.</p><p>Type <b>DEVOUR</b> to confirm.</p><input type="text" id="reset-word" autocomplete="off"><div class="err" id="reset-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Reset everything', cls: 'danger', onClick: m => {
          if (m.querySelector('#reset-word').value.trim().toUpperCase() !== 'DEVOUR') { m.querySelector('#reset-err').textContent = 'Type DEVOUR to confirm.'; return false; }
          MD.saveManager.reset(); U.toast('A new slime is born.');
        }
      }]
    })
  };
  const CHANGES = {
    zone: v => MD.combat.selectZone(+v),
    numberFormat: v => { MD.state.settings.numberFormat = v === 'sci' ? 'sci' : 'suffix'; U.markDirty('*'); },
    autosave: v => { MD.state.settings.autosaveSec = N.clamp(+v || 30, 10, 300); },
    playerName: v => { MD.state.player.name = String(v).trim().slice(0, 24) || 'Nameless Slime'; }
  };

  /* ======================================================================
     Shared renderers
     ====================================================================== */
  function statusChips(list, isPlayer) {
    return list.map(x => {
      const d = MD.data.statuses[x.id];
      const good = isPlayer ? x.id === 'evade' : x.id !== 'evade';
      return '<span class="chip status ' + (good ? 'good' : 'bad') + '" data-tip="' + esc(d.desc) + '">' + d.icon + ' ' + d.name + ' ' + x.t.toFixed(1) + 's</span>';
    }).join('');
  }
  function affinityChips(e) {
    const out = [];
    for (const el in e.affinity) {
      const v = e.affinity[el], cls = v === 0 ? 'immune' : v > 1 ? 'weak' : 'resist';
      out.push('<span class="chip ' + cls + '">' + elName(el) + ' ' + (v === 0 ? 'immune' : '×' + v) + '</span>');
    }
    return out.join('') || '<span class="dim">No notable affinities</span>';
  }
  function approx(v, tier) {
    if (tier >= 2) return fmt(v, v < 10 ? 1 : 0);
    if (tier === 1) { const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return '~' + fmt(Math.round(v / mag) * mag); }
    return '???';
  }
  function abilityEffects(id) {
    const d = MD.data.abilities[id], out = [], owned = MD.abilities.owned(id);
    const pw = owned ? MD.stats.abilityPower(id) : 1, s = MD.stats.get();
    if (d.active) {
      const a = d.active, info = owned ? MD.abilities.activeInfo(id) : { cost: a.cost, cooldown: a.cooldown, mult: a.mult, power: 1 };
      out.push('Costs ' + a.cost + ' mana · cooldown ' + info.cooldown.toFixed(1) + 's');
      if (a.mult > 0) out.push('Deals ' + info.mult.toFixed(2) + '× ATK as ' + elName(a.element) + ' damage (≈' + fmt(s.atk * info.mult) + ')');
      if (a.pierce) out.push('Ignores ' + MD.fmtPct(a.pierce) + ' of defence');
      for (const sx of a.statuses || []) {
        const sd = MD.data.statuses[sx.id], dur = sx.dur * (1 + 0.5 * (info.power - 1));
        out.push('Inflicts ' + sd.name + ' for ' + dur.toFixed(1) + 's' + (sx.power ? ' (' + MD.fmtPct(sx.power * info.power) + ' ATK per second)' : ''));
      }
      for (const sx of a.selfStatuses || []) out.push('Grants ' + MD.data.statuses[sx.id].name + ' for ' + (sx.dur * (1 + 0.5 * (info.power - 1))).toFixed(1) + 's');
    }
    if (d.passive) {
      const p = d.passive;
      if (p.lifesteal) out.push('Lifesteal ' + MD.fmtPct(p.lifesteal * pw, 1) + ' of basic attack damage');
      if (p.accuracy) out.push('+' + MD.fmtPct(p.accuracy * pw, 1) + ' accuracy (cancels evasion)');
      if (p.crit) out.push('+' + MD.fmtPct(p.crit * pw, 1) + ' critical chance');
      if (p.def) out.push('+' + (p.def * pw).toFixed(1) + ' DEF');
      if (p.defPct) out.push('+' + MD.fmtPct(p.defPct * pw, 1) + ' DEF');
      if (p.speedPct) out.push(MD.fmtPct(p.speedPct) + ' attack speed (trade-off)');
      if (p.regenPct) out.push('Regenerate ' + MD.fmtPct(p.regenPct * pw, 2) + ' max HP per second');
      if (p.essencePct) out.push('+' + MD.fmtPct(p.essencePct * pw, 1) + ' all Essence income');
      if (p.resist) for (const el in p.resist) out.push(MD.fmtPct(Math.min(0.8, p.resist[el] * pw)) + ' ' + MD.data.elements[el].name + ' resistance');
    }
    for (const n of d.notes || []) out.push(n);
    if (owned && pw > 1) out.push('<span class="dim">Power ×' + pw.toFixed(2) + ' from level and mastery</span>');
    return out;
  }

  /* ======================================================================
     Panels
     ====================================================================== */
  const PANELS = {};

  /* ---------------- Combat ---------------- */
  PANELS.combat = {
    build() {
      const st = MD.state, prog = MD.combat.progress(), zones = MD.combat.realm().zones, z = MD.combat.zone();
      const auto = MD.sage.has('autocast'), routine = MD.combat.automation();
      let opts = '';
      for (let i = 0; i <= prog.maxZone; i++) opts += '<option value="' + i + '"' + (i === st.realm.zone ? ' selected' : '') + '>' + (i + 1) + '. ' + esc(zones[i].name) + (MD.combat.zoneCleared(i) ? ' ✓' : '') + '</option>';
      const slots = st.loadout.map((id, i) => {
        if (!id) return '<button class="slot empty" data-action="tab" data-tab="abilities"><span class="nm">Empty slot ' + (i + 1) + '</span><span class="meta">Equip in Abilities</span></button>';
        const d = MD.data.abilities[id];
        return '<div><button class="slot" data-action="cast" data-slot="' + i + '" data-can="cast:' + i + '" data-k="slot' + i + '" data-tip="' + esc(d.description) + ' (key ' + (i + 1) + ')">' +
          '<span class="nm">' + esc(d.name) + '</span><span class="meta" data-k="slotm' + i + '"></span><span class="cd" data-k="slotcd' + i + '"></span></button>' +
          (auto ? '<div class="slot-auto">' + toggle(st.autoCast[id], 'toggleAuto', 'Auto', 'data-id="' + id + '"') + '</div>' : '') + '</div>';
      }).join('');
      return '<div class="grid grid-combat"><div class="stack"><div class="card">' +
        '<div class="zone-bar"><select data-change="zone" aria-label="Zone">' + opts + '</select>' +
        '<div class="zp"><div class="bar-label"><span>' + esc(z.desc) + '</span><b data-k="zkills"></b></div>' + bar('xp', 'zbar') + '</div>' +
        (z.boss ? '<button class="btn sm" data-action="boss" data-can="boss" data-k="bossbtn" data-tip="Challenge ' + esc(MD.data.enemies[z.boss].name) + '. Available after exploring the zone.">★ Challenge ' + esc(MD.data.enemies[z.boss].name) + '</button>' : '') +
        '</div>' +
        '<div class="arena">' +
        '<div class="fighter"><div class="who"><div class="avatar"><div class="slime"></div></div><div><div class="nm">' + esc(st.player.name) + '</div><div class="sub" data-k="psub"></div></div></div>' +
        '<div><div class="bar-label"><span>HP</span><b data-k="php"></b></div>' + bar('hp thick', 'phpb') + '</div>' +
        '<div><div class="bar-label"><span>Mana</span><b data-k="pmp"></b></div>' + bar('mana', 'pmpb') + '</div>' +
        '<div><div class="bar-label"><span>Next attack</span></div>' + bar('xp', 'patk') + '</div>' +
        '<div class="statuses" data-k="pst"></div></div>' +
        '<div class="vs">VS</div>' +
        '<div class="fighter" data-k="efighter"><div data-k="ebody"></div></div>' +
        '</div>' +
        '<div class="actions">' + slots +
        '<div><button class="slot focus" data-action="focus" data-can="focus" data-tip="Great Sage concentrates on the current enemy: +' + MD.sage.FOCUS_AMOUNT + '% analysis (before bonuses). Key F."><span class="nm">◉ Focus Analysis</span><span class="meta" data-k="focm"></span><span class="cd" data-k="foccd"></span></button></div>' +
        '</div>' +
        (!auto ? '<p class="dim" style="margin:8px 0 0;font-size:12.5px">Abilities are manual (click or keys 1–3) until Great Sage researches <b>Parallel Thought: Auto-Cast</b>. Manual casts always train mastery twice as fast.</p>' : '') +
        '<div class="actions-sub">' +
        toggle(st.predator.autoAbsorb, 'toggleAbsorb', 'Auto-absorb (costs mana)') +
        (routine ? toggle(st.combat.autoAdvance, 'toggleAutoAdvance', 'Auto-advance zones') + toggle(st.combat.autoBoss, 'toggleAutoBoss', 'Auto-challenge bosses') : '<span class="dim" style="font-size:12.5px" data-tip="Research Combat Routine: Auto-Advance to automate zone progression.">Zone automation: not yet researched</span>') +
        '</div></div>' +
        '<div class="card"><div class="card-head"><h2>Combat Log</h2><span class="dim" style="font-size:12px">newest first</span></div><ul class="log" data-k="clog"></ul></div>' +
        '</div>' +
        '<div class="stack"><div class="card sage-card"><div class="card-head"><h2>Great Sage · Analysis</h2><span class="kicker" data-k="sagelvl"></span></div><div data-k="sagebody"></div></div></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state, rt = MD.combat.rt, s = MD.stats.get(), p = st.player, z = MD.combat.zone(), prog = MD.combat.progress();
      const zk = prog.zoneKills[st.realm.zone] || 0;
      setText(k.zkills, Math.min(zk, z.killsToClear) + '/' + z.killsToClear + (z.boss ? (prog.bossesDefeated[st.realm.zone] ? ' · boss ✓' : ' · boss') : ''));
      setW(k.zbar, zk / z.killsToClear);
      setText(k.psub, 'Lv ' + p.level + ' · ATK ' + fmt(s.atk, 1) + ' · DEF ' + fmt(s.def, 1));
      setText(k.php, fmt(Math.max(0, p.hp)) + ' / ' + fmt(s.maxHp));
      setW(k.phpb, p.hp / s.maxHp);
      setText(k.pmp, fmt(p.mana, 1) + ' / ' + fmt(s.maxMana));
      setW(k.pmpb, p.mana / s.maxMana);
      setW(k.patk, rt.phase === 'fighting' ? rt.pTimer / s.interval : 0);
      setHTML(k.pst, statusChips(rt.playerStatuses, true));

      // Enemy side
      const f = rt.fight;
      if (rt.phase === 'fighting' && f) {
        const en = f.enemy, tier = tierOf(en.id), key = en.id + '|' + en.boss + '|' + tier;
        if (k.ebody._key !== key) {
          k.ebody._key = key;
          k.ebody.innerHTML = '<div class="who"><div class="avatar">' + en.def.icon + '</div><div><div class="nm">' + (en.boss ? '★ ' : '') + esc(en.name) + '</div><div class="sub">' + esc(en.def.kind) + ' · ' + (tier >= 1 ? 'ATK ' + approx(en.atk, tier) + ' · DEF ' + approx(en.armor, tier) : 'stats unknown') + '</div></div></div>' +
            '<div><div class="bar-label"><span>HP</span><b data-e="hp"></b></div><div class="bar hp thick"><i data-e="hpb"></i></div></div>' +
            '<div data-e="tele"></div><div class="statuses" data-e="st"></div>';
          k.ebody._e = {}; k.ebody.querySelectorAll('[data-e]').forEach(n => { k.ebody._e[n.dataset.e] = n; });
          setCls(k.efighter, 'boss', en.boss);
        }
        const E = k.ebody._e;
        const prevHp = k.efighter._hp;
        setText(E.hp, tier >= 2 ? fmt(Math.max(0, en.hp)) + ' / ' + fmt(en.maxHp) : tier === 1 ? MD.fmtPct(Math.max(0, en.hp / en.maxHp)) : '?');
        setW(E.hpb, en.hp / en.maxHp);
        if (prevHp != null && en.hp < prevHp - en.maxHp * 0.01 && !st.settings.reduceMotion) { k.efighter.classList.remove('hit'); void k.efighter.offsetWidth; k.efighter.classList.add('hit'); }
        k.efighter._hp = en.hp;
        setHTML(E.st, statusChips(en.statuses, false) + (en.enraged ? '<span class="chip status bad">⚡ Enraged' + (en.statuses.some(x => x.id === 'weaken') ? ' (suppressed)' : '') + '</span>' : '') + (en.reforms ? '<span class="chip status bad">Reformed ' + en.reforms + '×</span>' : ''));
        if (en.charging) {
          if (E.tele._c !== en.charging) {
            E.tele._c = en.charging;
            E.tele.innerHTML = '<div class="telegraph">⚠ Charging ' + esc(en.charging.name) + ' — interrupt or dodge!<div class="bar danger"><i></i></div></div>';
            E.tele._bar = E.tele.querySelector('i');
          }
          setW(E.tele._bar, 1 - en.charging.t / en.charging.total);
        } else if (E.tele._c) { E.tele._c = null; E.tele.innerHTML = ''; }
      } else {
        const msg = rt.phase === 'recovering' ? 'Reforming your body… ' + rt.timer.toFixed(1) + 's' : 'Searching for the next encounter…';
        if (k.ebody._key !== 'idle') { k.ebody._key = 'idle'; k.ebody.innerHTML = '<div class="phase-note" data-e="msg"></div>'; k.ebody._e = { msg: k.ebody.firstChild }; setCls(k.efighter, 'boss', false); k.efighter._hp = null; }
        setText(k.ebody._e.msg, msg);
      }

      // Slots
      st.loadout.forEach((id, i) => {
        if (!id || !k['slot' + i]) return;
        const d = MD.data.abilities[id], cd = rt.cooldowns[id] || 0, info = MD.abilities.activeInfo(id);
        setText(k['slotm' + i], d.active.cost + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k['slotcd' + i].style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k['slot' + i], 'ready', cd <= 0 && p.mana >= d.active.cost && rt.phase === 'fighting');
        setCls(k['slot' + i], 'nomana', p.mana < d.active.cost);
      });
      setText(k.focm, MD.sage.FOCUS_COST + ' MP · ' + (rt.focusCd > 0 ? rt.focusCd.toFixed(1) + 's' : 'ready'));
      if (k.foccd) k.foccd.style.height = (100 * rt.focusCd / MD.sage.FOCUS_CD).toFixed(0) + '%';
      if (k.bossbtn && f && f.enemy.boss) setText(k.bossbtn, '★ Boss fight in progress');

      // Log
      setHTML(k.clog, rt.clog.slice().reverse().map(l => '<li class="' + l.type + '">' + esc(l.text) + '</li>').join(''));

      // Great Sage card
      setText(k.sagelvl, 'Sage Lv ' + st.sage.level);
      setHTML(k.sagebody, PANELS.combat.sageHTML());
    },
    sageHTML() {
      const rt = MD.combat.rt, f = rt.fight;
      if (!f) return '<p class="sage-voice">“Report: no hostile presence. Proceeding to next encounter.”</p>';
      const en = f.enemy, e = en.def, a = MD.sage.analysis(e.id), t = tierOf(e.id), st = MD.state;
      let h = '<div class="bar-label"><span>' + esc(e.name) + ' · ' + MD.sage.TIER_TEXT[t] + '</span><b>' + a.toFixed(0) + '%</b></div><div class="bar research"><i style="width:' + a.toFixed(1) + '%"></i></div>';
      h += '<p class="muted" style="margin-top:8px;font-size:13px">' + (t >= 1 ? esc(e.desc) : '<span class="unknown">Unidentified ' + esc(e.kind) + '.</span>') + '</p>';
      h += '<dl class="kv">' +
        '<dt>Health</dt><dd>' + approx(en.maxHp, t) + '</dd><dt>Attack</dt><dd>' + approx(en.atk, t) + '</dd><dt>Defence</dt><dd>' + approx(en.armor, t) + '</dd>' +
        '<dt>Attack interval</dt><dd>' + (t >= 2 ? (e.interval ? e.interval + 's' : '—') : '???') + '</dd></dl>';
      h += '<div style="margin-top:8px" class="row">' + (t >= 2 ? affinityChips(e) : '<span class="unknown">Affinities: need 50% analysis</span>') + '</div>';
      // Absorption progress
      if (e.absorb && e.absorb.grants.length) {
        const n = st.predator.absorbed[e.id] || 0;
        h += '<div style="margin-top:10px"><div class="kicker">Predator</div>' + e.absorb.grants.map(g => {
          const owned = MD.abilities.owned(g.ability), req = MD.predator.required(g);
          const name = t >= 3 || owned ? esc(MD.data.abilities[g.ability].name) : '<span class="unknown">Unknown ability</span>';
          return '<div class="bar-label" style="margin-top:4px"><span>' + name + '</span><b>' + (owned ? '✓ acquired' : Math.min(n, req) + '/' + req + ' absorbed') + '</b></div>';
        }).join('') + '<div class="dim" style="font-size:12px">Absorb cost ' + fmt(MD.predator.manaCost(e.id), 1) + ' mana</div></div>';
      }
      h += '<ul class="advice">' + MD.sage.advise(f).map(x => '<li class="' + x.k + '">' + esc(x.t) + '</li>').join('') + '</ul>';
      return h;
    }
  };

  /* ---------------- Overview ---------------- */
  PANELS.overview = {
    objectives() {
      const st = MD.state, out = [], z = MD.combat.zone(), prog = MD.combat.progress(), zi = st.realm.zone;
      const zk = prog.zoneKills[zi] || 0;
      if (zk < z.killsToClear) out.push('Explore ' + z.name + ': ' + zk + '/' + z.killsToClear + ' encounters won.');
      else if (z.boss && !prog.bossesDefeated[zi]) out.push('Defeat the boss ' + MD.data.enemies[z.boss].name + ' (Combat → Challenge).');
      else if (zi < prog.maxZone) out.push('Move on to ' + MD.combat.zone(zi + 1).name + '.');
      if (prog.maxZone === MD.combat.realm().zones.length - 1 && MD.combat.zoneCleared(prog.maxZone)) out.push('Jura Forest is conquered. The KonoSuba realm arrives in development Phase 3.');
      if (!MD.sage.has('autocast')) out.push('Great Sage: research Parallel Thought: Auto-Cast (needs Sage level 2) to automate abilities.');
      // nearest decode
      let best = null;
      for (const id in MD.data.enemies) {
        const e = MD.data.enemies[id]; if (!e.absorb || !(st.stats.killsBy[id] || st.sage.analysis[id])) continue;
        const el = MD.predator.eligibility(id); if (el.hard) continue;
        for (const g of e.absorb.grants) {
          if (MD.abilities.owned(g.ability)) continue;
          const need = MD.predator.required(g) - (st.predator.absorbed[id] || 0);
          const cand = { need, text: el.ok ? 'Absorb ' + e.name + ' ' + need + ' more time' + (need > 1 ? 's' : '') + ' to decode ' + (MD.sage.tier(id) >= 3 ? MD.data.abilities[g.ability].name : 'a new ability') + '.' : e.name + ': ' + el.reasons[0] };
          if (!best || (el.ok && cand.need < best.need)) best = cand;
        }
      }
      if (best) out.push(best.text);
      const buyable = Object.keys(MD.data.upgrades).filter(id => MD.resources.canBuyUpgrade(id)).length;
      if (buyable) out.push(buyable + ' upgrade' + (buyable > 1 ? 's' : '') + ' affordable in Upgrades.');
      if (!st.sage.research.active) { const avail = Object.keys(MD.data.research).filter(id => MD.sage.researchState(id) === 'available'); if (avail.length) out.push('Great Sage is idle: start a research project.'); }
      if (MD.resources.canCraftPotion()) out.push('You have enough Hipokute Herbs to craft a Full Potion (Inventory).');
      return out.slice(0, 6);
    },
    build() {
      const st = MD.state, s = MD.stats.get(), pr = st.predator, sg = st.sage;
      const act = sg.research.active;
      return '<div class="grid grid-2">' +
        '<div class="card"><div class="card-head"><h2>' + esc(st.player.name) + '</h2><span class="kicker">Slime · Lv ' + st.player.level + '</span></div>' +
        '<div class="bar-label"><span>Experience</span><b>' + fmt(st.player.xp) + ' / ' + fmt(MD.stats.xpToLevel(st.player.level)) + '</b></div>' + bar('xp', 'xp') +
        '<dl class="kv" style="margin-top:10px">' +
        '<dt>Max HP</dt><dd>' + fmt(s.maxHp) + '</dd><dt>Attack</dt><dd>' + fmt(s.atk, 1) + '</dd><dt>Defence</dt><dd>' + fmt(s.def, 1) + '</dd>' +
        '<dt>Attack interval</dt><dd>' + s.interval.toFixed(2) + 's</dd><dt>Critical</dt><dd>' + MD.fmtPct(s.crit, 1) + ' ×' + s.critMult + '</dd>' +
        '<dt>Accuracy</dt><dd>' + MD.fmtPct(s.accuracy, 1) + '</dd><dt>Lifesteal</dt><dd>' + MD.fmtPct(s.lifesteal, 1) + '</dd>' +
        '<dt>Regeneration</dt><dd>' + fmt(s.regen + s.regenPct * s.maxHp, 2) + '/s</dd>' +
        '<dt>Max mana</dt><dd>' + fmt(s.maxMana) + ' (+' + fmt(s.manaRegen, 2) + '/s)</dd>' +
        '<dt>Fire resistance</dt><dd>' + MD.fmtPct(s.resist.fire || 0) + '</dd>' +
        '<dt>Essence income</dt><dd>' + fmt(s.essenceRate, 2) + '/s (+' + MD.fmtPct(s.essencePct) + ' from kills too)</dd>' +
        '</dl><p class="dim" style="margin-top:8px;font-size:12px">Species evolution and archetypes arrive in Phase 2.</p></div>' +

        '<div class="stack"><div class="card"><div class="card-head"><h2>Objectives</h2></div><ul class="objectives">' + PANELS.overview.objectives().map(o => '<li>' + esc(o) + '</li>').join('') + '</ul></div>' +
        '<div class="card"><div class="card-head"><h2>Predator</h2><span class="kicker">Lv ' + pr.level + '</span></div>' +
        '<div class="bar-label"><span>Absorption mastery</span><b>' + fmt(pr.xp) + ' / ' + fmt(MD.predator.xpToLevel(pr.level)) + '</b></div>' + bar('xp', 'prxp') +
        '<p class="muted" style="margin-top:8px;font-size:13px">' + st.stats.absorbs + ' absorptions. Absorbs needed reduced ' + MD.fmtPct(Math.min(0.6, 0.08 * (pr.level - 1))) + ' · mana cost ×' + Math.pow(0.95, pr.level - 1).toFixed(2) + ' · +' + MD.fmtPct(s.materialPct + 0.1 * (pr.level - 1)) + ' materials.</p></div>' +
        '<div class="card"><div class="card-head"><h2>Great Sage</h2><span class="kicker">Lv ' + sg.level + '</span></div>' +
        '<div class="bar-label"><span>Computation</span><b>' + fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)) + '</b></div>' + bar('research', 'sgxp') +
        '<p class="muted" style="margin-top:8px;font-size:13px">Analysis ×' + MD.sage.analysisMult().toFixed(2) + ' · research speed ×' + MD.sage.researchSpeed().toFixed(2) + '. ' + (act ? 'Researching <b>' + esc(MD.data.research[act.id].name) + '</b>.' : 'No active research.') + '</p></div></div>' +

        '<div class="card"><div class="card-head"><h2>Recent Events</h2></div><ul class="log" data-k="events"></ul></div>' +
        '<div class="card"><div class="card-head"><h2>Records</h2></div><dl class="kv">' +
        '<dt>Encounters won</dt><dd>' + fmt(st.stats.kills) + '</dd><dt>Defeats</dt><dd>' + fmt(st.stats.deaths) + '</dd><dt>Absorptions</dt><dd>' + fmt(st.stats.absorbs) + '</dd>' +
        '<dt>Essence earned</dt><dd>' + fmt(st.stats.essenceEarned) + '</dd><dt>Abilities</dt><dd>' + Object.keys(st.abilities).length + ' / ' + Object.keys(MD.data.abilities).length + '</dd>' +
        '<dt>Playtime</dt><dd>' + MD.fmtTime(st.meta.playtime) + '</dd></dl></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state;
      setW(k.xp, st.player.xp / MD.stats.xpToLevel(st.player.level));
      setW(k.prxp, st.predator.xp / MD.predator.xpToLevel(st.predator.level));
      setW(k.sgxp, st.sage.xp / MD.sage.xpToLevel(st.sage.level));
      setHTML(k.events, st.log.slice().reverse().map(l => '<li class="' + l.type + '"><span class="t">' + new Date(l.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>' + esc(l.text) + '</li>').join('') || '<li class="dim">Nothing yet.</li>');
    }
  };

  /* ---------------- Abilities ---------------- */
  PANELS.abilities = {
    card(id) {
      const st = MD.state, d = MD.data.abilities[id], a = st.abilities[id];
      const mp = MD.abilities.masteryProgress(id);
      const eq = st.loadout.indexOf(id) >= 0, auto = MD.sage.has('autocast');
      let foot = '';
      if (d.upgrade) {
        foot += a.level >= d.upgrade.maxLevel ? '<span class="chip">Max level</span>' :
          '<button class="btn sm" data-action="levelAbility" data-id="' + id + '" data-can="ablevel:' + id + '">Level up <span class="cost c-essence">◆ ' + fmt(MD.abilities.levelCost(id)) + '</span></button>';
      }
      if (d.slottable) {
        foot += eq ? '<button class="btn sm on" data-action="unequip" data-id="' + id + '">Equipped · remove</button>' : '<button class="btn sm" data-action="equip" data-id="' + id + '">Equip</button>';
        if (auto && eq) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      return '<div class="card ability ' + d.rarity + '">' +
        '<div class="title"><h3>' + esc(d.name) + '</h3><span class="rarity ' + d.rarity + '">' + MD.data.rarities[d.rarity].name + '</span></div>' +
        '<div class="tags"><span class="chip">' + esc(d.category) + '</span>' + (d.element ? '<span class="chip">' + elName(d.element) + '</span>' : '') + (d.active ? '<span class="chip">Active</span>' : d.passive ? '<span class="chip">Passive</span>' : '') +
        (d.upgrade ? '<span class="chip">Lv ' + a.level + '/' + d.upgrade.maxLevel + '</span>' : '') + '</div>' +
        '<p class="desc">' + esc(d.description) + '</p>' +
        '<ul class="fx">' + abilityEffects(id).map(x => '<li>' + x + '</li>').join('') + '</ul>' +
        (d.scaling || id === 'predator' || id === 'greatSage' ? '<div><div class="bar-label"><span>Mastery ' + mp.level + '/' + MD.abilities.MASTERY_MAX + '</span><b>' + (mp.next ? fmt(a.mastery) + '/' + mp.next : 'MAX') + '</b></div>' + bar('research', 'm_' + id) + '</div>' : '') +
        '<details data-dk="ab-' + id + '"><summary>Counters, restrictions &amp; evolution</summary>' +
        (d.counters.length ? '<p><b>Counters:</b> ' + esc(d.counters.join(', ')) + '</p>' : '') +
        (d.restrictions.length ? '<p><b>Restrictions:</b> ' + esc(d.restrictions.join(', ')) + '</p>' : '') +
        (d.synergies.length ? '<p><b>Synergies:</b> ' + esc(d.synergies.map(s => MD.data.abilities[s].name).join(', ')) + ' <span class="dim">(synergy bonuses are not implemented yet: Phase 2)</span></p>' : '') +
        '<p><b>Evolution:</b> ' + (d.evolutionBranches.length ? esc(d.evolutionBranches.join(d.slottable === false && d.rarity === 'unique' ? ' → ' : ', ')) : 'none known') + ' <span class="dim">(evolution is not implemented yet: Phase 2)</span></p>' +
        '<p class="dim">Used ' + fmt(a.uses) + ' times.' + (d.source.enemy ? ' Decoded from ' + esc(MD.data.enemies[d.source.enemy].name) + '.' : '') + '</p>' +
        '</details>' +
        (foot ? '<div class="foot">' + foot + '</div>' : '') + '</div>';
    },
    lockedCard(id) {
      const d = MD.data.abilities[id], en = d.source.enemy && MD.data.enemies[d.source.enemy], st = MD.state;
      const known = en && MD.sage.tier(en.id) >= 3;
      let hint = 'Great Sage has no data on this ability yet.';
      if (en && known) {
        const g = en.absorb.grants.find(x => x.ability === id);
        hint = 'Absorb ' + en.name + ': ' + (st.predator.absorbed[en.id] || 0) + '/' + MD.predator.required(g) + '.';
      } else if (en && (st.stats.killsBy[en.id] || 0) > 0) hint = 'Source encountered. Reach 75% analysis of it to identify this ability.';
      return '<div class="card ability locked"><div class="title"><h3>' + (known ? esc(d.name) : '???') + '</h3><span class="rarity ' + (known ? d.rarity : '') + '">' + (known ? MD.data.rarities[d.rarity].name : 'Unknown') + '</span></div><p class="desc">' + esc(hint) + '</p></div>';
    },
    build() {
      const st = MD.state, order = id => -MD.data.rarities[MD.data.abilities[id].rarity].order;
      const owned = Object.keys(st.abilities).sort((a, b) => order(a) - order(b));
      const locked = Object.keys(MD.data.abilities).filter(id => !st.abilities[id]);
      const lo = st.loadout.map((id, i) => id ? '<div class="item-row"><div class="body"><div class="nm">' + (i + 1) + '. ' + esc(MD.data.abilities[id].name) + '</div><div class="ds">' + MD.data.abilities[id].active.cost + ' MP · ' + MD.abilities.activeInfo(id).cooldown.toFixed(1) + 's cooldown</div></div><button class="btn sm ghost" data-action="unequip" data-id="' + id + '">Remove</button></div>'
        : '<div class="item-row" style="border-style:dashed"><div class="body"><div class="nm dim">' + (i + 1) + '. Empty</div><div class="ds">Equip an active ability below</div></div></div>').join('');
      return '<div class="section-title"><h2>Loadout</h2><span class="dim">3 active slots · passives always apply</span></div><div class="loadout-row">' + lo + '</div>' +
        '<div class="section-title"><h2>Acquired</h2><span class="dim">' + owned.length + ' abilities</span></div><div class="grid grid-cards">' + owned.map(PANELS.abilities.card).join('') + '</div>' +
        (locked.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + locked.length + ' remaining in this realm</span></div><div class="grid grid-cards">' + locked.map(PANELS.abilities.lockedCard).join('') + '</div>' : '');
    },
    live(k) {
      for (const id in MD.state.abilities) if (k['m_' + id]) setW(k['m_' + id], MD.abilities.masteryProgress(id).frac);
    }
  };

  /* ---------------- Upgrades ---------------- */
  PANELS.upgrades = {
    row(id) {
      const u = MD.data.upgrades[id], lvl = MD.resources.upgradeLevel(id), maxed = MD.resources.upgradeMaxed(id);
      const eff = Object.keys(u.perLevel).map(k => STAT_LABELS[k] ? STAT_LABELS[k](u.perLevel[k]) : k).join(', ');
      const cost = MD.resources.upgradeCost(id);
      const costLabel = u.cost.item ? MD.data.items[u.cost.item].icon + ' ' + fmt(cost) + ' ' + MD.data.items[u.cost.item].name : '◆ ' + fmt(cost);
      const have = u.cost.item ? ' <span class="dim">(have ' + fmt(MD.resources.itemCount(u.cost.item)) + ')</span>' : '';
      return '<div class="item-row"><div class="body"><div class="nm">' + esc(u.name) + ' <span class="lv">Lv ' + lvl + (u.maxLevel ? '/' + u.maxLevel : '') + '</span></div>' +
        '<div class="ds">' + esc(u.desc) + ' <b>Per level:</b> ' + esc(eff) + '.' + have + '</div></div>' +
        (maxed ? '<span class="chip">Maxed</span>' : '<button class="btn" data-action="buyUpgrade" data-id="' + id + '" data-can="upgrade:' + id + '"><span class="cost ' + (u.cost.item ? '' : 'c-essence') + '">' + costLabel + '</span></button>') + '</div>';
    },
    build() {
      const ids = Object.keys(MD.data.upgrades);
      const ess = ids.filter(id => MD.data.upgrades[id].group === 'essence'), mat = ids.filter(id => MD.data.upgrades[id].group === 'material');
      return '<div class="grid grid-2"><div><div class="section-title"><h2>Essence Upgrades</h2><span class="dim">costs grow each level</span></div><div class="list">' + ess.map(PANELS.upgrades.row).join('') + '</div></div>' +
        '<div><div class="section-title"><h2>Material Upgrades</h2><span class="dim">materials come only from Predator</span></div><div class="list">' + mat.map(PANELS.upgrades.row).join('') + '</div></div></div>';
    },
    // Costs and item counts change through events (upgrade:bought, items:changed); affordability via data-can.
  };

  /* ---------------- Great Sage ---------------- */
  PANELS.sage = {
    build() {
      const st = MD.state, sg = st.sage, act = sg.research.active;
      const rs = Object.keys(MD.data.research).map(id => {
        const r = MD.data.research[id], state = MD.sage.researchState(id);
        let right;
        if (state === 'done') right = '<span class="chip weak">✓ Complete</span>';
        else if (state === 'active') right = '<span class="chip">In progress</span>';
        else if (state === 'lockedSage') right = '<span class="chip">Needs Sage Lv ' + r.sage + '</span>';
        else if (state === 'lockedReq') right = '<span class="chip">Needs ' + esc(r.req.map(q => MD.data.research[q].name).join(', ')) + '</span>';
        else right = '<button class="btn" data-action="research" data-id="' + id + '" data-can="research:' + id + '" data-tip="' + (act ? 'Great Sage can run one project at a time.' : 'Start research') + '"><span class="cost c-research">◉ ' + fmt(r.cost) + '</span> · ' + MD.fmtTime(r.time / MD.sage.researchSpeed()) + '</button>';
        return '<div class="item-row ' + (state === 'done' ? 'done' : state === 'active' ? 'active' : '') + '"><div class="body"><div class="nm">' + esc(r.name) + '</div><div class="ds">' + esc(r.desc) + '</div></div>' + right + '</div>';
      }).join('');
      const seen = Object.keys(MD.data.enemies).filter(id => st.sage.analysis[id] > 0 || st.stats.killsBy[id]);
      const best = seen.map(id => {
        const e = MD.data.enemies[id], a = MD.sage.analysis(id), t = MD.sage.tier(id);
        return '<tr><td>' + e.icon + ' ' + esc(e.name) + (e.boss ? ' ★' : '') + '</td><td style="min-width:120px"><div class="bar research"><i style="width:' + a.toFixed(0) + '%"></i></div></td><td class="r mono">' + a.toFixed(0) + '%</td>' +
          '<td>' + MD.sage.TIER_TEXT[t] + '</td><td class="r mono">' + fmt(st.stats.killsBy[id] || 0) + '</td><td class="r mono">' + fmt(st.predator.absorbed[id] || 0) + '</td></tr>';
      }).join('');
      return '<div class="grid grid-2"><div class="stack">' +
        '<div class="card sage-card"><div class="card-head"><h2>Great Sage</h2><span class="kicker">Lv ' + sg.level + '</span></div>' +
        '<p class="sage-voice">“Answer: I will analyse, compute and advise. Your survival is the priority.”</p>' +
        '<div class="bar-label"><span>Computation XP</span><b data-k="sgxpt"></b></div>' + bar('research', 'sgxp') +
        '<dl class="kv" style="margin-top:10px"><dt>Analysis speed</dt><dd>×' + MD.sage.analysisMult().toFixed(2) + '</dd><dt>Research speed</dt><dd>×' + MD.sage.researchSpeed().toFixed(2) + '</dd>' +
        '<dt>Research Data</dt><dd>+' + fmt(MD.resources.rates().research, 2) + '/s</dd><dt>Analysis to Research Data</dt><dd>0.1 per 1%</dd></dl>' +
        '<p class="dim" style="font-size:12px;margin-top:8px">Great Sage levels from analysing enemies and finishing research. Its evolution into a higher skill arrives in Phase 2.</p></div>' +
        '<div class="card"><div class="card-head"><h2>Current Research</h2>' + (act ? '<button class="btn sm danger" data-action="cancelResearch">Cancel</button>' : '') + '</div>' +
        (act ? '<div class="bar-label"><span>' + esc(MD.data.research[act.id].name) + '</span><b data-k="rtime"></b></div>' + bar('research thick', 'rbar') : '<p class="muted">Idle. Choose a project below.</p>') + '</div>' +
        '</div><div class="card"><div class="card-head"><h2>Research Projects</h2></div><div class="list">' + rs + '</div></div></div>' +
        '<div class="section-title"><h2>Bestiary</h2><span class="dim">analysis improves with every encounter, win or lose</span></div>' +
        '<div class="card" style="overflow-x:auto">' + (best ? '<table class="tbl"><thead><tr><th>Enemy</th><th>Analysis</th><th class="r">%</th><th>Known</th><th class="r">Defeated</th><th class="r">Absorbed</th></tr></thead><tbody>' + best + '</tbody></table>' : '<p class="muted">No enemies analysed yet.</p>') + '</div>';
    },
    live(k) {
      const sg = MD.state.sage, act = sg.research.active;
      setText(k.sgxpt, fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)));
      setW(k.sgxp, sg.xp / MD.sage.xpToLevel(sg.level));
      if (act && k.rbar) {
        const r = MD.data.research[act.id];
        setW(k.rbar, act.progress / r.time);
        setText(k.rtime, MD.fmtTime((r.time - act.progress) / MD.sage.researchSpeed()) + ' left');
      }
    }
  };

  /* ---------------- Inventory ---------------- */
  PANELS.inventory = {
    build() {
      const st = MD.state;
      const rows = Object.keys(MD.data.items).map(id => {
        const it = MD.data.items[id], n = MD.resources.itemCount(id);
        const uses = Object.values(MD.data.upgrades).filter(u => u.cost.item === id).map(u => u.name);
        return '<div class="item-row' + (n ? '' : ' done') + '"><div class="ic">' + it.icon + '</div><div class="body"><div class="nm">' + esc(it.name) + '</div><div class="ds">' + esc(it.desc) + (uses.length ? ' <b>Used by:</b> ' + esc(uses.join(', ')) + '.' : '') + '</div></div><div class="lv mono">×' + fmt(n) + '</div></div>';
      }).join('');
      const potion = MD.sage.has('potion');
      return '<div class="grid grid-2"><div><div class="section-title"><h2>Materials</h2><span class="dim">gained by absorbing</span></div><div class="list">' + rows + '</div></div>' +
        '<div><div class="section-title"><h2>Synthesis</h2></div><div class="card">' +
        '<h3>🧪 Full Potion</h3><p class="muted" style="margin-top:6px">' + MD.resources.POTION_HERBS + ' Hipokute Herbs → 1 Full Potion. Restores 60% HP automatically when you drop below 30% in combat. Carry up to ' + MD.resources.POTION_MAX + '.</p>' +
        (potion ? '<button class="btn primary" data-action="craft" data-can="craft">Synthesise (have ' + MD.resources.itemCount('hipokute') + ' herbs, ' + MD.resources.itemCount('fullPotion') + '/' + MD.resources.POTION_MAX + ' potions)</button>'
          : '<p class="c-warn">Requires research: Full Potion Synthesis.</p>') +
        '</div><div class="card dashed" style="margin-top:14px"><p class="dim" style="margin:0">Equipment and more synthesis recipes are not implemented yet (planned with Phase 2 economy work).</p></div></div></div>';
    }
  };

  /* ---------------- Realms ---------------- */
  PANELS.realms = {
    build() {
      const st = MD.state, realm = MD.combat.realm(), prog = MD.combat.progress();
      const zones = realm.zones.map((z, i) => {
        const unlocked = i <= prog.maxZone, cur = i === st.realm.zone, zk = prog.zoneKills[i] || 0;
        const pool = z.pool.map(p => { const e = MD.data.enemies[p.enemy]; return (st.stats.killsBy[e.id] || MD.sage.analysis(e.id)) ? e.icon + ' ' + esc(e.name) : '?'; }).join(' · ');
        return '<div class="card zone-card' + (cur ? ' current' : '') + (unlocked ? '' : ' locked') + '"><div class="row between"><h3>' + (i + 1) + '. ' + esc(z.name) + '</h3><span class="chip">Threat ×' + z.mult + '</span></div>' +
          '<p class="muted" style="font-size:13px;margin:0">' + esc(z.desc) + '</p>' +
          (unlocked ? '<div class="bar-label"><span>Explored</span><b>' + Math.min(zk, z.killsToClear) + '/' + z.killsToClear + '</b></div><div class="bar xp"><i style="width:' + (100 * Math.min(1, zk / z.killsToClear)).toFixed(0) + '%"></i></div>' +
            '<div class="dim" style="font-size:12px">' + pool + '</div>' +
            (z.boss ? '<div style="font-size:12.5px">Boss: ' + esc(MD.data.enemies[z.boss].name) + ' ' + (prog.bossesDefeated[i] ? '<span class="c-good">defeated</span>' : '<span class="c-warn">undefeated</span>') + '</div>' : '') +
            '<div class="row">' + (cur ? '<span class="chip weak">You are here</span>' : '<button class="btn sm" data-action="travel" data-zone="' + i + '">Travel</button>') + '</div>'
            : '<p class="dim" style="margin:0">Locked. Clear the previous zone.</p>') + '</div>';
      }).join('');
      const others = MD.data.realmOrder.filter(id => id !== 'jura').map(id => {
        const r = MD.data.realms[id];
        return '<div class="card zone-card locked"><div class="row between"><h3>' + esc(r.name) + '</h3><span class="chip">Not implemented · Phase 3</span></div><p class="muted" style="margin:0;font-size:13px"><i>' + esc(r.tagline) + '</i> ' + esc(r.desc) + '</p><p class="dim" style="margin:0;font-size:12px">Planned unlock: ' + esc(r.unlock.map(u => u.text).join(', ')) + '</p></div>';
      }).join('');
      return '<div class="section-title"><h2>' + esc(realm.name) + '</h2><span class="dim">' + esc(realm.tagline) + '</span></div><div class="grid grid-cards">' + zones + '</div>' +
        '<div class="section-title"><h2>The Multiverse</h2><span class="dim">realm order is fixed: KonoSuba → Overlord → Re:Zero → JoJo</span></div><div class="grid grid-cards">' + others + '</div>';
    }
  };

  /* ---------------- Future (honest placeholders) ---------------- */
  function future(title, phase, items) {
    return { build: () => '<div class="card future-panel"><div class="card-head"><h2>' + title + '</h2><span class="chip">Not implemented · Phase ' + phase + '</span></div><p class="muted">This system is not in the game yet. Nothing on this page does anything. Planned:</p><ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul></div>' };
  }
  PANELS.evolution = future('Evolution', 2, ['Species evolution (Slime → Demon Slime and beyond) reflecting your build', 'Archetypes: Devourer, Chronarch, Arcane Sovereign, Adaptive Chimera, Realm Architect', 'Ability evolution branches with trade-offs (unlocked by mastery and usage)', 'Synergy discovery through Great Sage', 'Partial respecs']);
  PANELS.tower = future('Infinite Tower', 4, ['Endless floors with mechanic-driven difficulty', 'Periodic bosses and build-specific challenges', 'Milestones, rare rewards and personal records']);
  PANELS.prestige = future('Prestige', 4, ['A reset that expands the game: new ability slots, evolution branches, automation and realm modifiers', 'Full preview of what is lost and gained, with confirmation']);

  /* ---------------- Settings ---------------- */
  PANELS.settings = {
    build() {
      const st = MD.state, se = st.settings;
      const sel = (name, cur, opts) => '<select data-change="' + name + '" class="btn">' + opts.map(o => '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>Save</h2></div>' +
        '<p class="muted">Autosaves to this browser every ' + se.autosaveSec + 's, when you switch tabs and when you close the page. The previous save is kept as a backup.</p>' +
        '<div class="row"><button class="btn primary" data-action="saveNow">Save now</button><button class="btn" data-action="exportSave">Export</button><button class="btn" data-action="importSave">Import</button></div>' +
        '<dl class="kv" style="margin-top:12px"><dt>Last saved</dt><dd>' + new Date(st.meta.lastSave).toLocaleString() + '</dd><dt>Started</dt><dd>' + new Date(st.meta.created).toLocaleDateString() + '</dd><dt>Save version</dt><dd>' + MD.SAVE_VERSION + '</dd>' +
        '<dt>Offline cap</dt><dd>' + MD.fmtTime(MD.offline.cap()) + ' at ' + MD.fmtPct(MD.offline.efficiency()) + ' combat</dd></dl>' +
        '<div class="section-title"><h3 class="c-bad">Danger zone</h3></div><button class="btn danger" data-action="resetGame">Reset all progress…</button></div>' +
        '<div class="card"><div class="card-head"><h2>Preferences</h2></div><div class="stack">' +
        '<label class="row between"><span>Your name</span><input class="btn" style="text-align:left" data-change="playerName" maxlength="24" value="' + esc(st.player.name) + '"></label>' +
        '<label class="row between"><span>Number format</span>' + sel('numberFormat', se.numberFormat, [['suffix', '1.23M (suffixes)'], ['sci', '1.23e6 (scientific)']]) + '</label>' +
        '<label class="row between"><span>Autosave every</span>' + sel('autosave', se.autosaveSec, [[15, '15 seconds'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes']]) + '</label>' +
        toggle(se.showOffline, 'toggleSetting', 'Show “while you were away” summary', 'data-key="showOffline"') +
        toggle(se.reduceMotion, 'toggleSetting', 'Reduce motion', 'data-key="reduceMotion"') +
        '<p class="dim" style="font-size:12.5px;margin:0">Keyboard: 1–3 cast loadout slots, F Focus Analysis, Esc closes dialogs.</p>' +
        '</div></div></div>';
    }
  };
})(window.MD);

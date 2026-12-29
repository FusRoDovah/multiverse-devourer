/* ui/core.js — the UI core: DOM helpers (morph, setText…), MD.ui (render loop, tabs, modals, toasts, tooltips, delegated input) and the
   shared kit every UI file reads (MD.ui.kit).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order.
   The UI does all DOM work. Reads state, never owns it. Input arrives through one delegated listener
   per event type on document (data-action / data-change), so listeners are never duplicated.
   Panels rebuild their markup only when marked dirty; live values update in place 5×/s. */
(function (MD) {
  'use strict';
  const K = {}; // the shared kit (MD.ui.kit): filled by every UI file, read by the others

  const N = MD.num, fmt = MD.fmt, esc = MD.esc;
  /** Flavour text in a closed “Lore” details panel (v1.98.0, owner: keep the main view clean). dk keeps it open across rebuilds. */
  const loreBox = (text, dk) => text ? '<details class="lore"' + (dk ? ' data-dk="lore-' + esc(dk) + '"' : '') + '><summary>📜 Lore</summary><p>' + esc(text) + '</p></details>' : '';
  const $ = (sel, root) => (root || document).querySelector(sel);
  /* ---------- tiny DOM helpers ---------- */
  function setText(n, v) { if (n && n._t !== v) { n.textContent = v; n._t = v; } }
  function setHTML(n, h) { if (n && n._h !== h) { if (n.firstChild) morph(n, h); else n.innerHTML = h; n._h = h; } } // morph: hovered buttons inside stay put
  /* Patch `root` to match `html` in place instead of replacing it: nodes that stay the same keep their identity, so a
     hovered button keeps its hover state, its tooltip and its CSS animations (no flicker when a panel refreshes).
     Form controls are replaced outright (their live value/selection is restored by the caller). Cached render values
     (properties starting with _) are dropped from every kept element, because its content may have changed. */
  const FORM = { INPUT: 1, SELECT: 1, TEXTAREA: 1, OPTION: 1 };
  function morph(root, html) {
    const t = document.createElement('template'); t.innerHTML = html;
    patchKids(root, t.content);
  }
  function patchKids(oldP, newP) {
    const oc = oldP.childNodes, nc = [...newP.childNodes];
    for (let i = 0; i < nc.length; i++) {
      const o = oc[i], n = nc[i];
      if (!o) { oldP.appendChild(n); continue; }
      if (o.nodeName === 'SELECT' && n.nodeName === 'SELECT' && sameOptions(o, n)) { patchSelect(o, n); continue; }
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.nodeType === 1 && (FORM[o.nodeName] || o.nodeName === 'CANVAS'))) { oldP.replaceChild(n, o); continue; }
      if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; continue; }
      for (const k of Object.keys(o)) if (k[0] === '_') delete o[k];
      const na = n.attributes, oa = o.attributes;
      for (let j = oa.length - 1; j >= 0; j--) { const nm = oa[j].name; if (!n.hasAttribute(nm)) o.removeAttribute(nm); }
      for (let j = 0; j < na.length; j++) { const at = na[j]; if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value); }
      patchKids(o, n);
    }
    while (oc.length > nc.length) oldP.removeChild(oldP.lastChild);
  }
  /* A <select> with the same options is kept, not replaced: replacing it closed an open dropdown on every redraw
     (ULTRAKILL difficulty, zone picker). Its value follows the new markup unless the player is using it right now. */
  const optSig = sel => [...sel.querySelectorAll('option')].map(x => x.value + '\u0001' + x.textContent + '\u0001' + x.disabled).join('\u0002');
  function sameOptions(o, n) { return optSig(o) === optSig(n); }
  function patchSelect(o, n) {
    const na = n.attributes, oa = o.attributes;
    for (let j = oa.length - 1; j >= 0; j--) { const nm = oa[j].name; if (!n.hasAttribute(nm)) o.removeAttribute(nm); }
    for (let j = 0; j < na.length; j++) { const at = na[j]; if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value); }
    if (document.activeElement === o) return;
    const pick = n.querySelector('option[selected]') || n.querySelector('option'); if (pick && o.value !== pick.value) o.value = pick.value;
  }
  function setW(n, frac) { if (!n) return; const w = (N.clamp(N.safe(frac), 0, 1) * 100).toFixed(1) + '%'; if (n._w !== w) { n.style.width = w; n._w = w; } }
  function setCls(n, cls, on) { if (n && n.classList.contains(cls) !== !!on) n.classList.toggle(cls, !!on); }
  function keys(root) { const m = {}; root.querySelectorAll('[data-k]').forEach(n => { m[n.dataset.k] = n; }); return m; }
  const bar = (cls, k, extra) => '<div class="bar ' + cls + (extra ? ' ' + extra : '') + '"><i data-k="' + k + '"></i></div>';
  const toggle = (on, action, label, extraAttrs, disabled) => '<span class="toggle' + (on ? ' on' : '') + (disabled ? ' disabled' : '') + '" role="switch" tabindex="0" aria-checked="' + !!on + '" data-action="' + action + '" ' + (extraAttrs || '') + '><span class="sw"></span>' + label + '</span>';
  const elName = el => el ? MD.data.elements[el].icon + ' ' + MD.data.elements[el].name : '';
  const tierOf = id => (MD.codes.silent() ? 0 : MD.sage.tier(id)); // NO-SAGE: no analysis readouts

  const STAT_LABELS = {
    essenceRate: v => '+' + fmt(v, 2) + ' Essence/s', atk: v => '+' + fmt(v, 1) + ' ATK', hp: v => '+' + fmt(v) + ' Max HP', def: v => '+' + fmt(v, 1) + ' DEF',
    mana: v => '+' + fmt(v) + ' Max Mana', manaRegen: v => '+' + fmt(v, 2) + ' Mana/s', researchRate: v => '+' + fmt(v, 2) + ' Research/s (before Sage bonus)',
    absorbCostPct: v => MD.fmtPct(v) + ' absorption mana cost', materialPct: v => '+' + MD.fmtPct(v) + ' absorbed materials', atkPct: v => '+' + MD.fmtPct(v) + ' ATK',
    regen: v => '+' + fmt(v, 2) + ' HP/s', hpPct: v => '+' + MD.fmtPct(v) + ' Max HP', crit: v => '+' + MD.fmtPct(v) + ' crit chance'
  };
  const U = MD.ui = {
    tab: 'combat', denView: 'darby', tpView: 'town', champion: '', army: { unit: '', realm: '', hours: 4 }, den: { last: null }, caravan: { dest: null, cargo: null, qty: 0, ret: '', escort: '', sort: 'route' }, kitchen: { sel: [null, null, null] }, inv: { view: 'gear', slot: 'all', craftable: false, realm: 'all' }, abf: { cls: 'all', kind: 'all', realm: 'all', q: '' }, achView: 'list', preView: 'life', towerView: 'tower', abView: 'abilities', upView: 'essence', upRealm: 'all', rqView: 'raids', cardView: 'duel', cq: { sel: null }, raidRealm: 'here', rf: 'available', rmode: 'list', rsel: null, czoom: 1, scrollMemo: {}, dirty: {}, panelKeys: {}, hdrKeys: null, modalQueue: [], modalOpen: false,

    init() {
      U.buildHeader();
      document.addEventListener('click', U.onClick);
      document.addEventListener('pointerdown', () => { U.pointerDown = true; });
      document.addEventListener('pointerdown', e => {
        const area = e.target.closest && e.target.closest('[data-pan]'); if (!area || e.button !== 0 || e.target.closest('[data-action]')) return;
        const x0 = e.clientX, y0 = e.clientY, l0 = area.scrollLeft, t0 = area.scrollTop; area.classList.add('panning');
        const move = ev => { area.scrollLeft = l0 - (ev.clientX - x0); area.scrollTop = t0 - (ev.clientY - y0); };
        const up = () => { area.classList.remove('panning'); U.scrollMemo[area.dataset.keepScroll] = [area.scrollLeft, area.scrollTop]; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
      });
      document.addEventListener('pointerup', () => { setTimeout(() => { U.pointerDown = false; }, 0); });
      document.addEventListener('pointercancel', () => { U.pointerDown = false; });
      document.addEventListener('change', U.onChange);
      document.addEventListener('input', e => { const t = e.target; if (t && t.id === 'ab-search') U.abSearch(t.value); });
      document.addEventListener('keydown', U.onKey);
      document.addEventListener('mouseover', U.onTipOver);
      document.addEventListener('mouseout', U.onTipOut);
      document.addEventListener('focusin', U.onTipOver);
      document.addEventListener('focusout', U.onTipOut);

      const all = () => U.markDirty('*');
      const B = MD.bus;
      B.on('state:loaded', () => { U.buildHeader(); U.applySettings(); all(); });
      B.on('admin:changed', () => { U.applySettings(); all(); });
      B.on('stats:changed', () => U.markDirty('overview', 'abilities', 'upgrades', 'sage'));
      B.on('ability:acquired', p => { all(); const tmp = MD.state.abilities[p.id] && MD.state.abilities[p.id].temp; U.toast('New ability: <b>' + esc(MD.data.abilities[p.id].name) + '</b>' + (tmp ? ' (temporary — Tower only)' : ''), 'level'); U.flagTab('abilities'); });
      B.on('ability:level', () => U.markDirty('abilities', 'combat'));
      B.on('ability:mastery', () => U.markDirty('abilities'));
      B.on('ability:evolved', p => { all(); U.toast('Evolved: <b>' + esc(MD.abilities.view(p.id).name) + '</b>', 'level'); });
      B.on('ability:fused', () => all());
      B.on('loadout:changed', () => U.markDirty('abilities', 'combat'));
      B.on('presets:changed', () => U.markDirty('abilities', 'combat'));
      B.on('combat:hunt', () => U.markDirty('combat', 'overview'));
      B.on('ascension:changed', () => U.markDirty('prestige', 'overview'));
      B.on('rift:changed', () => U.markDirty('tower', 'overview', 'prestige'));
      B.on('upgrade:bought', () => U.markDirty('upgrades', 'inventory', 'overview'));
      B.on('abyss:strain', () => U.markDirty('combat', 'overview'));
      B.on('alchemy:changed', () => U.markDirty('combat', 'overview'));
      B.on('avatar:changed', () => { U.updatePfp(); U.markDirty('combat'); });
      B.on('state:loaded', () => U.updatePfp());
      B.on('diaries:season', p => { U.markDirty('combat', 'overview'); const s = MD.data.diariesConfig.seasons.find(x => x.id === p.season); if (s && MD.diaries.active()) U.toast('📔 ' + s.icon + ' <b>' + esc(s.name) + '</b> comes to Tempest.', 'info'); });
      B.on('kaguya:rank', p => { U.markDirty('combat', 'overview'); U.toast('🎤 New fan rank: <b>' + esc(MD.data.kaguyaConfig.ranks[p.rank].name) + '</b>', 'good'); });
      B.on('tes:changed', () => { U.applySettings(); U.markDirty('combat', 'overview', 'raids', 'realms', 'settings'); });
      B.on('gintama:arc', p => { U.markDirty('combat', 'overview'); const d = MD.data.gintamaConfig.arcs[p.arc]; U.toast('📺 Next episode: ' + d.icon + ' <b>' + esc(d.name) + '</b>', 'info'); });
      B.on('dungeon:secret', p => { U.markDirty('dungeons', 'abilities', 'inventory', 'combat'); U.modal({ title: '✧ Dungeon secret', html: '<p>At the bottom of <b>' + esc(MD.data.dungeons[p.id].name) + '</b> you find <b>' + esc(p.name) + '</b>.</p>', buttons: [{ label: 'Wonderful', cls: 'primary' }] }); });
      B.on('ciel:changed', () => U.markDirty('dungeons', 'raids'));
      B.on('upgrade:revealed', p => { U.markDirty('upgrades'); U.toast('New upgrade: <b>' + esc(MD.data.upgrades[p.id].name) + '</b> (Upgrades tab).', 'good'); });
      B.on('items:changed', () => U.markDirty('inventory', 'upgrades'));
      B.on('research:changed', () => U.markDirty('sage', 'combat', 'overview', 'abilities', 'inventory'));
      B.on('research:done', p => { U.toast('Research complete: <b>' + esc(MD.data.research[p.id].name) + '</b>', 'sage'); U.flagTab('sage'); });
      B.on('player:level', p => U.toast('Level up! Now level <b>' + p.level + '</b>', 'level'));
      B.on('sage:level', p => { U.toast('Great Sage reached level <b>' + p.level + '</b>', 'sage'); U.markDirty('sage'); });
      B.on('predator:level', p => U.toast('Predator reached level <b>' + p.level + '</b>', 'level'));
      B.on('predator:toggle', () => U.markDirty('combat'));
      B.on('ultrakill:fish', p => { U.markDirty('combat'); if (!p.cast) U.markDirty('abilities'); }); B.on('ultrakill:difficulty', () => U.markDirty('combat'));
      B.on('predator:absorbed', () => U.markDirty('abilities', 'overview', 'sage'));
      B.on('sage:tier', () => U.markDirty('abilities', 'sage', 'overview'));
      B.on('zone:changed', () => U.markDirty('combat', 'realms', 'overview'));
      B.on('zone:unlocked', p => { U.toast('New zone: <b>' + esc(MD.combat.zone(p.zone).name) + '</b>', 'level'); U.markDirty('combat', 'realms', 'overview'); });
      B.on('combat:victory', p => { if (p.boss) { U.toast('Boss defeated!', 'level'); U.markDirty('combat', 'realms'); } U.markDirty('overview'); });
      B.on('combat:spawn', () => U.markDirty('overview'));
      B.on('combat:spawn', () => { if (MD.between.inRealm()) U.markDirty('combat'); }); // The Space Between: each Echo brings its own rule (and strip)
      B.on('between:epilogue', () => { const sage = MD.evolution.uniqueName('greatSage');
        U.modal({ title: '🕳 The Space Between — the last report', html: '<p><i>' + esc(sage) + ':</i> "Report. The Devourer has stopped. Not destroyed — stopped. It was you, from a world where nobody stood next to you. In this one, somebody always did."</p>' +
          '<p>"Every world you visited is still there: the forest, the guild, the tomb, the loops, the trains, the arcades. None of them needed saving from you, because you never became that. Analysis complete."</p>' +
          '<p class="dim">The cracks between the worlds are quiet. The game goes on — reincarnate, ascend, climb, or simply go back and visit. Thank you for playing Multiverse Devourer.</p>', buttons: [{ label: 'Go home', cls: 'primary' }] }); });
      B.on('log', () => U.markDirty('overview'));
      B.on('evolution:changed', () => { U.markDirty('*'); });
      B.on('equipment:changed', () => U.markDirty('inventory', 'overview'));
      B.on('equipment:gained', p => { U.toast('New gear: <b>' + esc(MD.data.equipment[p.id].name) + '</b>', 'level'); U.flagTab('inventory'); });
      B.on('equipment:recipe', () => { U.markDirty('inventory'); U.flagTab('inventory'); });
      B.on('rare:changed', () => U.markDirty('inventory', 'prestige', 'overview'));
      B.on('loot:chest', p => { U.markDirty('inventory'); if (p.tier === 'rainbow' || p.tier === 'gold') U.toast(MD.data.lootConfig.chest.tiers[p.tier].icon + ' <b>' + MD.data.lootConfig.chest.tiers[p.tier].name + ' chest!</b>', 'level'); });
      B.on('loot:trophy', () => { U.toast('🏆 <b>Zone Trophy</b>', 'level'); U.markDirty('inventory'); });
      B.on('rare:found', p => { U.toast('‼ Rare find: <b>' + esc(MD.data.rareFinds[p.id].name) + '</b>', 'level'); U.flagTab('inventory'); });
      B.on('realm:unlocked', p => { U.toast('New realm: <b>' + esc(MD.data.realms[p.id].name) + '</b>', 'level'); U.markDirty('realms', 'raids'); U.flagTab('realms'); });
      B.on('raid:changed', () => U.markDirty('raids', 'combat'));
      B.on('prestige:changed', () => U.markDirty('prestige', 'overview'));
      B.on('prestige:done', p => U.toast('Reincarnation ' + p.count + ': +' + p.gain + ' Souls', 'level'));
      // Several achievements at once (e.g. after a big jump) become one notification instead of a wall of toasts
      B.on('achievement:earned', p => {
        U.markDirty('achievements'); if (p.quiet) return;
        U._achQ = (U._achQ || []).concat(p.id); U.flagTab('achievements');
        clearTimeout(U._achT);
        U._achT = setTimeout(() => {
          const q = U._achQ; U._achQ = [];
          if (q.length === 1) { const a = MD.data.achievements[q[0]]; U.toast('🏆 ' + esc(a.name) + ' <span class="dim">+' + a.pts + ' pts</span>', 'level'); }
          else U.toast('🏆 ' + q.length + ' achievements earned <span class="dim">+' + q.reduce((n, id) => n + MD.data.achievements[id].pts, 0) + ' pts</span>', 'level');
        }, 50);
      });
      B.on('achievement:title', () => U.markDirty('achievements'));
      B.on('tempest:changed', () => U.markDirty('tempest', 'combat', 'overview'));
      B.on('tower:changed', () => U.markDirty('tower', 'combat', 'overview'));
      B.on('grailwar:changed', () => U.markDirty('raids', 'combat', 'overview'));
      B.on('kitchen:changed', () => U.markDirty('tempest', 'overview'));
      B.on('den:changed', () => U.markDirty('den'));
      B.on('walpurgis:changed', () => U.markDirty('raids'));
      B.on('cards:changed', () => U.markDirty('raids'));
      B.on('fps:changed', () => { if (!MD.fps.run) U.markDirty('raids'); });
      B.on('dash:changed', () => { if (!MD.dash.run || MD.dash.run.over) U.markDirty('raids'); });
      B.on('simrun:changed', () => U.markDirty('raids', 'combat'));
      B.on('simrun:offer', () => { if (U.tab !== 'combat' && U.tab !== 'raids') U.toast('✦ Simulated Run: choose a blessing (Combat tab).', 'level'); });
      B.on('simrun:resonance', p => U.toast('✦ <b>' + esc(MD.data.simrunResonance[p.path].name) + '</b> awakens.', 'level'));
      B.on('simrun:over', o => U.toast('✦ Simulated Run ' + (o.won ? '<b>cleared</b>' : 'over') + ': ' + o.wins + '/' + MD.data.simrunConfig.fights + ' fights.', o.won ? 'level' : 'warn'));
      B.on('styles:offer', () => { U.markDirty('combat'); U.toast('🎭 Aha offers you three masks. Pick one on the Combat tab within two minutes.', 'level'); });
      B.on('styles:badge', p => U.toast('🩸 P-RANK on every zone of <b>' + esc(MD.data.realms[p.realm].name) + '</b>. Badge earned.', 'level'));
      B.on('codes:changed', () => U.cmdline());
      // The System (v1.104.0): System windows instead of plain toasts
      { const sys = () => U.markDirty('system', 'overview'), win = (t, b) => U.sysWindow(t, b);
        B.on('system:tick', () => U.markDirty('system')); B.on('system:changed', sys);
        B.on('system:awakened', () => { U.applySettings(); sys(); win('NOTICE', 'You have become a Player. Open the ⬛ System tab.'); });
        B.on('system:level', p => { sys(); win('LEVEL UP', 'You have leveled up! Player Level ' + p.level + ' · +' + p.up * MD.data.systemConfig.pointsPerLevel + ' stat points'); });
        B.on('system:daily', () => { sys(); win('QUEST COMPLETE', 'Daily Quest: Preparation to Become Powerful. Rewards received.'); });
        B.on('system:penalty', () => { sys(); U.flagTab('system'); win('WARNING', 'You did not complete the Daily Quest. The Penalty Zone awaits.'); });
        B.on('system:penaltyEnd', p => { sys(); win(p.won ? 'QUEST COMPLETE' : 'QUEST FAILED', p.won ? 'You survived the Penalty Zone. Your streak is kept.' : 'You fell in the Penalty Zone. Your streak is lost.'); });
        B.on('system:jobReady', () => { sys(); U.setTab('system'); win('QUEST COMPLETE', 'The Job Change trial is over. Choose your job.'); });
        B.on('system:job', p => { sys(); win('JOB CHANGE', 'You are now: ' + MD.data.systemJobs[p.id].name + '.'); });
        B.on('system:hidden', p => { sys(); U.flagTab('system'); win('HIDDEN QUEST', 'Hidden quest cleared. Title earned: “' + MD.data.systemHidden[p.id].title + '”.'); });
        B.on('codes:changed', p => { if (p && p.id === 'player' && !MD.system.awakened()) U.sysOffer(); }); }
      B.on('caravans:changed', () => U.markDirty('tempest', 'overview'));
      B.on('army:changed', () => U.markDirty('tempest', 'overview'));
      B.on('tower:event', p => U.toast('🗼 ' + esc(MD.data.towerEvents[p.id].name) + ' on the stairs — choose before the next floor.', 'info'));
      B.on('labyrinth:changed', () => U.markDirty('tempest'));
      B.on('tourism:festival', () => { U.markDirty('tempest', 'overview'); U.toast('🎆 The Founder\'s Festival begins in Tempest! The Martial Arts Tournament is open.', 'level'); });
      B.on('pups:changed', () => U.markDirty('tempest', 'overview', 'combat'));
      B.on('pups:born', p => U.toast('🐺 A litter is born: ' + p.born.map(x => esc(x.name)).join(', '), 'level'));
      B.on('loops:changed', () => U.markDirty('raids', 'overview'));
      B.on('codes:atomic', p => U.modal({ title: '☢ I am… atomic.', html: '<p style="font-size:15px">Violet light swallows the battlefield. When it fades, <b>' + esc(p.name) + '</b> is gone — and so is everything behind it, the clouds, and some of the sky.</p><p class="dim">Shadow Garden will be talking about this for weeks.</p>', buttons: [{ label: 'Adjust the long coat', cls: 'primary' }] }));
      B.on('starrail:path', () => { if (MD.codes.on('paths')) U.applySettings(); });
      B.on('starrail:godMode', () => { if (MD.codes.on('paths')) U.applySettings(); });
      B.on('codes:changed', p => { U.applySettings(); U.markDirty('settings', 'overview', 'combat', 'sage', 'raids'); if (p && p.id === 'bloodIsFuel' && MD.codes.on('bloodIsFuel')) U.hellIntro(); });
      B.on('combat:defeat', () => { if (MD.codes.on('toBeContinued')) U.toBeContinued(); });
      B.on('codes:ironman', f => { U.setTab('combat'); U.markDirty('*'); U.modal({ title: '☠ Ironman: ' + esc(f.name) + ' has fallen',
        html: '<p>One defeat. No second chances. The game in save slot ' + f.slot + ' is gone.</p><dl class="kv"><dt>Level</dt><dd>' + fmt(f.level) + '</dd><dt>Last realm</dt><dd>' + esc(f.realm || '?') + '</dd><dt>Enemies defeated</dt><dd>' + fmt(f.kills) + '</dd><dt>Bosses in this run</dt><dd>' + fmt(f.streak) + '</dd><dt>Reincarnations</dt><dd>' + fmt(f.reincarnations) + '</dd><dt>Playtime</dt><dd>' + MD.fmtTime(f.playtime) + '</dd></dl>' +
          '<p class="dim">A new slime awakens in the sealed cave. Your preferences and codes stayed, and Ironman is still on — switch it off in Settings → Code if you have had enough.</p>', buttons: [{ label: 'Begin again', cls: 'primary' }] }); });
      B.on('ability:rareDrop', p => { U.markDirty('abilities'); U.modal({ title: '‼ Serious drop', html: '<p>Against all odds, you picked up <b>' + esc(MD.data.abilities[p.id].name) + '</b>.</p>', buttons: [{ label: 'OK', cls: 'primary' }] }); });
      B.on('tech:changed', () => U.markDirty('sage', 'overview', 'inventory', 'abilities'));
      B.on('tech:done', p => U.toast('⚙ Technology complete: <b>' + esc(MD.data.techNodes[p.id].name) + '</b>', 'level'));
      B.on('cabbage:season', () => { U.toast('🥬 <b>Cabbage Season</b> has begun in KonoSuba! ' + MD.data.cabbageConfig.durationMin + ' minutes of flying cabbages.', 'level'); U.markDirty('combat'); });
      B.on('cloud:changed', () => U.markDirty('settings'));
      B.on('tarot:fated', p => U.toast('🃏 The cards have spoken: <b>' + esc(MD.data.enemies[p.enemy].name) + '</b> will find you in the JoJo realm.', 'level'));
      B.on('kitchen:chef', () => U.toast('Shion awakened the Unique Skill <b>Chef</b>!', 'level'));
      B.on('grailwar:won', p => { U.markDirty('abilities'); U.modal({ title: '🏆 The Holy Grail is yours', html: '<p>You won the Holy Grail War Tournament against <b>' + esc(MD.data.grailMasters[p.master].name) + '</b>.</p>' + (p.gained.length ? '<p>New Servant' + (p.gained.length > 1 ? 's' : '') + ': <b>' + p.gained.map(esc).join('</b> and <b>') + '</b> — see Abilities › Servants.</p>' : '<p>You already had this Servant: +' + MD.data.grailWarConfig.repeatShards + ' Grail Shards instead.</p>') + '<p class="dim">Command Seals restored.</p>', buttons: [{ label: 'Splendid' }] }); });
      B.on('grailwar:draftWon', p => { U.markDirty('abilities'); const A = MD.data.abilities, c = MD.data.grailDraftConfig;
        U.modal({ title: '🏆 You won the Grail Draft', html: '<p>Your team: ' + p.picks.map(id => (p.fallen.indexOf(id) >= 0 ? '✝ ' : '') + '<b>' + esc(A[id].name) + '</b>').join(', ') + (p.flawless ? ' — <b class="c-good">no Servant fell</b>.' : '.') + '</p>' +
          (p.gained.length ? '<p>New Servant' + (p.gained.length > 1 ? 's' : '') + ': <b>' + p.gained.map(id => esc(A[id].name)).join('</b> and <b>') + '</b> — see Abilities › Servants.</p>' : '') +
          '<p>+' + c.titleShards + ' Grail Shards' + (p.blessing ? ', Grail Blessing +1' : ', +' + c.blessingShards + ' Grail Shards (Blessing at max)') + '; drafted Servants you own gain mastery. Command Seals restored.</p>', buttons: [{ label: 'Splendid' }] }); });
      B.on('tower:record', p => { U.toast('Tower record: floor ' + p.floor, 'level'); });
      B.on('dungeon:changed', () => U.markDirty('dungeons', 'combat', 'overview'));
      B.on('dungeon:payout', p => U.toast((p.share >= 1 ? 'Satchel claimed' : 'You kept half of your satchel') + (p.got.length ? ': ' + esc(p.got.join(', ')) : '.'), p.share >= 1 ? 'level' : 'warn'));
      B.on('dungeon:record', p => U.toast('New record: ' + esc(MD.data.dungeons[p.id].name) + ' floor ' + p.floor, 'level'));
      B.on('raid:complete', p => { U.toast('Raid cleared: <b>' + esc(MD.data.raids[p.id].name) + '</b>' + (p.first ? ' — exclusive rewards!' : ''), 'level'); });
      B.on('expeditions:changed', () => U.markDirty('duplicates'));
      B.on('guild:changed', () => U.markDirty('raids'));
      B.on('veldora:freed', () => U.toast('The Storm Dragon is free! <b>Black Lightning</b> acquired.', 'level'));
      B.on('insight:gained', () => U.markDirty('sage'));
      B.on('evolution:mode', () => U.markDirty('abilities', 'combat'));
      B.on('evolution:synergy', p => { U.toast('Synergy discovered: <b>' + esc(MD.data.synergies[p.id].name) + '</b>', 'sage'); U.flagTab('abilities'); });
      B.on('evolution:ep', () => { U.markDirty('evolution', 'overview'); U.flagTab('evolution'); });
      B.on('automation:changed', () => U.markDirty('upgrades', 'inventory'));
      B.on('save:done', () => U.saveIndicator('saved'));
      B.on('save:error', p => { U.saveIndicator('error'); U.toast('Save failed: ' + esc(p.error), 'warn'); });
      B.on('offline:summary', s => U.showOfflineSummary(s));
      B.on('utility:changed', () => U.markDirty('inventory', 'tempest'));
      B.on('mgs:changed', () => U.markDirty('den', 'combat'));
      B.on('utility:room', s => { U.markDirty('inventory'); if (s) U.modal({ title: '⏳ Room of Spirit and Time', html: () => '<p>A day outside, a year inside: <b>' + MD.fmtTime(s.applied) + '</b> passed in the Room while no time passed outside.</p>' + U.awayHTML(s) }); });
      U.markDirty('*');
      U.applySettings();
    },

    /** Run a named click action from another file (the Admin console reuses Export / Import). */
    act(name, d) { const fn = K.ACTIONS[name]; if (fn) fn(d || {}); },
    markDirty(...names) { for (const n of names) U.dirty[n] = true; },
    flagTab(name) { if (U.tab !== name) { const b = $('.tabs [data-tab="' + name + '"]'); if (b && !b.querySelector('.badge-dot')) b.insertAdjacentHTML('beforeend', '<span class="badge-dot"></span>'); MD.nav.sync(); } },

    setTab(name) {
      if (!PANELS[name]) return;
      if (name === 'admin' && !MD.admin.on()) return; // only reachable with admin access
      U.tab = name;
      document.querySelectorAll('.tabs button').forEach(b => {
        const on = b.dataset.tab === name; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
        if (on) { const d = b.querySelector('.badge-dot'); if (d) d.remove(); }
      });
      document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.dataset.panel === name));
      MD.nav.remember(name); MD.nav.close(true); MD.nav.sync(); // new UI (experimental)
      U.markDirty(name);
      U.render();
    },

    render() {
      if (!MD.state) return;
      // A tooltip whose element was replaced or hidden (panel rebuild, tab switch) never gets its mouseout: hide it here
      if (U.tipAnchor && (!U.tipAnchor.isConnected || !U.tipAnchor.offsetParent)) { $('#tooltip').classList.remove('show'); U.tipAnchor = null; }
      U.liveHeader();
      const name = U.tab, el = $('.panel[data-panel="' + name + '"]'), P = PANELS[name];
      if (!el || !P) return;
      // Never rebuild markup while a pointer is pressed: it would swallow the click.
      // Never rebuild while typing in this panel either: it would drop focus and the caret.
      const ae = document.activeElement, typing = ae && el.contains(ae) && (ae.tagName === 'TEXTAREA' || (ae.tagName === 'INPUT' && ae.type !== 'checkbox'));
      if ((U.dirty[name] || U.dirty['*']) && !U.pointerDown && !typing) {
        // Keep expanded <details> open across rebuilds (they are keyed by data-dk), and keep values typed or picked in
        // form fields that have an id (admin tools, codes) — unless the field is data-change bound to state.
        const openDk = new Set([...el.querySelectorAll('details[open][data-dk]')].map(d => d.dataset.dk));
        const keepScroll = {}; el.querySelectorAll('[data-keep-scroll]').forEach(n => { keepScroll[n.dataset.keepScroll] = [n.scrollLeft, n.scrollTop]; });
        const shutDk = new Set([...el.querySelectorAll('details[data-dk]:not([open])')].map(d => d.dataset.dk)); // rendered open by default, closed by the player
        const vals = {}; el.querySelectorAll('input[id], select[id], textarea[id]').forEach(n => { if (!n.dataset.change) vals[n.id] = n.value; });
        // Keep keyboard focus on the same control across the rebuild (found again by its data attributes)
        const fsel = ae && el.contains(ae) && ae.dataset ? ['action', 'id', 'tab', 'key', 'v', 'slot', 'opt'].filter(k => ae.dataset[k]).map(k => '[data-' + k + '="' + CSS.escape(ae.dataset[k]) + '"]').join('') : '';
        morph(el, P.build());
        if (fsel) { const nf = el.querySelector(fsel); if (nf && nf.focus) nf.focus({ preventScroll: true }); }
        el.querySelectorAll('[data-keep-scroll]').forEach(n => { const k = keepScroll[n.dataset.keepScroll] || U.scrollMemo[n.dataset.keepScroll];
          if (k) { n.scrollLeft = k[0]; n.scrollTop = k[1]; }
          else if (n.dataset.center) { const [cx, cy] = n.dataset.center.split(',').map(Number); n.scrollLeft = cx - n.clientWidth / 2; n.scrollTop = cy - n.clientHeight / 2; } });
        if (openDk.size || shutDk.size) el.querySelectorAll('details[data-dk]').forEach(d => { if (openDk.has(d.dataset.dk)) d.open = true; else if (shutDk.has(d.dataset.dk)) d.open = false; });
        for (const id in vals) { const n = el.querySelector('#' + CSS.escape(id)); if (n && (n.tagName !== 'SELECT' || [...n.options].some(o => o.value === vals[id]))) n.value = vals[id]; }
        U.panelKeys[name] = keys(el);
        U.dirty[name] = false;
        if (U.dirty['*']) { for (const k in PANELS) if (k !== name) U.dirty[k] = true; U.dirty['*'] = false; }
      }
      if (P.live && U.panelKeys[name]) P.live(U.panelKeys[name], el);
      // generic live countdowns: <span data-until="ms timestamp">
      el.querySelectorAll('[data-until]').forEach(n => { const left = +n.dataset.until - Date.now(), t = MD.fmtTime(Math.max(0, left) / 1000); if (n.textContent !== t) n.textContent = t; if (left <= 0 && !n.dataset.fired) { n.dataset.fired = 1; U.markDirty(name); } });
      U.liveCan(el);
    },

    /** Enable/disable any element with data-can="kind:id". */
    liveCan(root) {
      root.querySelectorAll('[data-can]').forEach(b => {
        const [kind, id] = b.dataset.can.split(':');
        const fn = K.CAN[kind]; if (!fn) return;
        const ok = !!fn(id);
        if (b.disabled === ok) b.disabled = !ok;
      });
    },

    /* ---------- Profile picture (experimental) ---------- */
    pfpImg(cls) { return '<img class="' + (cls || 'pfp') + (MD.avatars.pixelated() ? ' px' : '') + '" src="' + esc(MD.avatars.current()) + '" alt="Profile picture">'; },
    /** The fighter's avatar on the Combat tab: the profile picture when the experiment is on, else the slime. */
    pfpAvatar() { return MD.avatars.on() ? '<div class="avatar pfp-av">' + U.pfpImg('pfp') + '</div>' : '<div class="avatar"><div class="slime"></div></div>'; },
    updatePfp() { const b = $('#hdr-pfp'); if (!b) return; const on = MD.avatars.on(); b.hidden = !on; if (on) b.innerHTML = U.pfpImg('pfp'); },
    /* ---------- Header ---------- */
    buildHeader() {
      { const v = $('#hdr-ver'); if (v) { v.textContent = 'v' + MD.VERSION; v.dataset.tip = 'Game version ' + MD.VERSION + ' (' + MD.VERSION_DATE + ') · save format v' + MD.SAVE_VERSION; } }
      $('#hdr-player').innerHTML = '<button class="pfp-btn" id="hdr-pfp" data-action="pfpPick" aria-label="Profile picture" data-tip="Profile picture (experimental) — click to change" hidden></button>' +
        '<div class="player-chip"><div class="nm" data-k="pname"></div><div class="ttl-line" data-k="ptitle"></div>' + bar('xp', 'pxp') + '</div>' +
        '<div class="mini-bars"><div class="lab"><span>HP</span><span data-k="hpt"></span></div>' + bar('hp', 'hpb') +
        '<div class="lab"><span>Mana</span><span data-k="mpt"></span></div>' + bar('mana', 'mpb') + '</div>';
      U.updatePfp();
      $('#hdr-res').innerHTML =
        '<div class="res-pill" data-tip="Essence: magicules you have condensed. Spent on upgrades and ability levels."><span class="ic c-essence">◆</span><span class="val c-essence" data-k="ess"></span><span class="rate" data-k="essr"></span></div>' +
        '<div class="res-pill" data-tip="Research Data: produced by Great Sage and by analysing enemies. Spent on research."><span class="ic c-research">◉</span><span class="val c-research" data-k="rd"></span><span class="rate" data-k="rdr"></span></div>' +
        '<div class="res-pill" data-tip="Absorbed materials in your Inventory."><span class="ic">▣</span><span class="val" data-k="mats"></span></div>' +
        '<div class="res-pill" data-tip="Evolution Points: spend them in the Evolution tab on species, unique skills, archetype nodes and ability branches."><span class="ic c-mana">❖</span><span class="val c-mana" data-k="ep"></span></div>' +
        '<div class="res-pill" data-tip="Realm Fragments: from raids, realm bosses and duplicate gear. Used to upgrade gear past level 5."><span class="val c-warn" data-k="frag"></span></div>';
      U.hdrKeys = keys($('.topbar'));
    },
    /** Tabs whose system is not open yet: dimmed, with how to open them. */
    tabLocks() {
      const DG = MD.dungeons;
      return {
        duplicates: MD.expeditions.unlocked() ? null : 'Opens with the research Body Double (needs the Demon Slime evolution).',
        dungeons: Object.keys(MD.data.dungeons).some(id => DG.unlocked(id)) ? null : 'The first dungeon opens after you defeat Ifrit in the Jura Forest.',
        tempest: MD.tempest.unlocked() ? null : 'Opens when you evolve into a Demon Slime (Evolution tab).',
        tower: MD.tower.unlocked() || MD.rift.unlocked() ? null : 'Opens after the Mobile Fortress Destroyer raid, once you reach the Overlord realm.',
        den: MD.den.unlocked() ? null : 'Defeat Daniel J. D\'Arby in Cairo (JoJo realm): his brother\'s game room and his own poker table open.',
        prestige: MD.evolution.ev().species >= 3 || MD.prestige.count() > 0 || MD.rareFinds.has('truckBumper') ? null : 'Reincarnation needs the True Demon Lord evolution.'
      };
    },
    liveHeader() {
      { const L = U.tabLocks(), sig = JSON.stringify(L); if (U._lockSig !== sig) { U._lockSig = sig;
        for (const t in L) { const b = document.querySelector('.tabs [data-tab="' + t + '"]'); if (!b) continue; b.classList.toggle('locked', !!L[t]); if (L[t]) b.dataset.tip = '🔒 ' + L[t]; else delete b.dataset.tip; } MD.nav.sync(); } }
      const k = U.hdrKeys, st = MD.state, s = MD.stats.get(), r = MD.resources.rates(), p = st.player;
      const ttl = MD.achievements.titleText();
      const sp = MD.evolution.species().name;
      setHTML(k.pname, esc(p.name) + ' <span>· ' + esc(sp) + ' · Lv ' + p.level + '</span>');
      if (k.pname.title !== p.name + ' · ' + sp) k.pname.title = p.name + ' · ' + sp;
      setText(k.ptitle, ttl ? '“' + ttl + '”' : '');
      setW(k.pxp, p.xp / MD.stats.xpToLevel(p.level));
      setText(k.hpt, fmt(Math.max(0, p.hp)) + '/' + fmt(s.maxHp));
      setW(k.hpb, p.hp / s.maxHp);
      setText(k.mpt, fmt(p.mana) + '/' + fmt(s.maxMana));
      setW(k.mpb, p.mana / s.maxMana);
      setText(k.ess, fmt(st.resources.essence));
      const inc = MD.resources.income(), ie = inc.essence, ir = inc.research;
      setText(k.essr, '+' + fmt(ie.total, 1) + '/s');
      const tipE = 'Essence: ~' + fmt(ie.total, 1) + '/s in total. Passive ' + fmt(ie.passive, 1) + '/s (exact) · kills ' + fmt(ie.combat, 1) + '/s · duplicates ' + fmt(ie.duplicates, 1) + '/s (both measured over the last minute)' + (ie.tourism ? ' · tourism and the Labyrinth ' + fmt(ie.tourism, 1) + '/s (exact)' : '') + '. One-off rewards are not counted.';
      if (k.essr.parentNode.dataset.tip !== tipE) k.essr.parentNode.dataset.tip = tipE;
      setText(k.rd, fmt(st.resources.research, 1));
      setText(k.rdr, '+' + fmt(ir.total, 2) + '/s');
      const tipR = 'Research Data: ~' + fmt(ir.total, 2) + '/s in total. Great Sage ' + fmt(ir.passive, 2) + '/s (exact) · analysing enemies ' + fmt(ir.analysis, 2) + '/s (measured over the last minute).';
      if (k.rdr.parentNode.dataset.tip !== tipR) k.rdr.parentNode.dataset.tip = tipR;
      let m = 0; for (const id in st.items) if (id !== 'fullPotion') m += st.items[id];
      setText(k.mats, fmt(m));
      setText(k.ep, fmt(st.resources.evoPoints) + ' EP');
      setText(k.frag, st.resources.fragments > 0 ? '✦ ' + fmt(st.resources.fragments) : '');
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
      const fn = K.ACTIONS[t.dataset.action];
      if (fn) { e.preventDefault(); fn(t.dataset, t); U.render(); }
    },
    onChange(e) {
      const t = e.target.closest('[data-change]'); if (!t) return;
      const fn = K.CHANGES[t.dataset.change]; if (fn) { fn(t.value, t); U.render(); }
    },
    onKey(e) {
      if (e.target.closest('input, textarea, select')) return;
      if (document.body.classList.contains('photo-mode') && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) { U.photo(false); return; }
      if (e.key === 'Escape' && U.modalOpen) { U.closeModal(); return; }
      // Keep Tab inside an open dialog
      if (e.key === 'Tab' && U.modalOpen) {
        const f = [...document.querySelectorAll('#modal-root button, #modal-root input, #modal-root textarea, #modal-root select')].filter(x => !x.disabled);
        if (f.length) { const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
        return;
      }
      // Arrow keys move between tabs (WAI-ARIA tab pattern)
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches && e.target.matches('#gtabs [data-g]')) {
        const gs = [...document.querySelectorAll('#gtabs [data-g]')], i = gs.indexOf(e.target), nx = gs[(i + (e.key === 'ArrowRight' ? 1 : -1) + gs.length) % gs.length].dataset.g;
        const t = MD.nav.target(nx); if (t) U.setTab(t); const b = document.querySelector('#gtabs [data-g="' + nx + '"]'); if (b) b.focus(); e.preventDefault(); return;
      }
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches && e.target.matches('.tabs [role="tab"]')) {
        const tabs = [...document.querySelectorAll('.tabs [role="tab"]')].filter(b => !b.hidden && b.offsetParent !== null), i = tabs.indexOf(e.target);
        const nx = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
        nx.focus(); U.setTab(nx.dataset.tab); e.preventDefault(); return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.toggle[data-action], [role="button"][data-action]:not(button)')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
      if (U.modalOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= '1' && e.key <= String(MD.state.loadout.length)) { K.ACTIONS.cast({ slot: +e.key - 1 }); U.render(); }
      else if (e.key === 'f' || e.key === 'F') { K.ACTIONS.focus(); U.render(); }
      else if (e.key === 'b' || e.key === 'B') { K.ACTIONS.absorbCorpse(); U.render(); }
      else if ((e.key === 'a' || e.key === 'A') && !MD.combat.autoAttack()) { K.ACTIONS.attack(); U.render(); }
      else if ((e.key === 's' || e.key === 'S') && MD.state.stand) { K.ACTIONS.castStand(); U.render(); }
      else if ((e.key === 'h' || e.key === 'H') && MD.state.hero) { K.ACTIONS.castHero(); U.render(); }
      else if ((e.key === 'g' || e.key === 'G') && MD.state.arm) { K.ACTIONS.castArm(); U.render(); }
      else if ((e.key === 'n' || e.key === 'N') && MD.fate.servant()) { K.ACTIONS.releaseNP(); U.render(); }
      else if ((e.key === 'w' || e.key === 'W') && MD.state.realm.unlocked.starrail) K.ACTIONS.srPath();
      else if ((e.key === 'p' || e.key === 'P') && MD.codes.on('photoMode')) U.photo(true);
    },

    /* ---------- Tooltip ---------- */
    onTipOver(e) {
      const t = e.target.closest && e.target.closest('[data-tip],[data-can]'); if (!t) return;
      const lack = U.lackText(t), base = t.dataset.tip || '';
      if (!base && !lack) return;
      const tip = $('#tooltip'); tip.innerHTML = esc(base) + (lack ? (base ? '<br>' : '') + '<span class="tip-lack">' + esc(lack) + '</span>' : ''); tip.classList.add('show'); U.tipAnchor = t;
      const r = t.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
      let x = r.left + r.width / 2 - tw / 2, y = r.bottom + 8;
      if (y + th > innerHeight - 8) y = r.top - th - 8;
      x = N.clamp(x, 8, innerWidth - tw - 8);
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    },
    onTipOut(e) { if (e.target.closest && e.target.closest('[data-tip],[data-can]')) $('#tooltip').classList.remove('show'); },

    /* ---------- Toasts ---------- */
    toast(html, type) {
      const box = $('#toasts'); if (!box) return;
      const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.innerHTML = html;
      box.appendChild(t);
      if (MD.background) MD.background.flash(type);
      while (box.children.length > (window.innerWidth < 760 ? 2 : 4)) box.firstChild.remove();
      setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3800);
    },

    /** RETRO: the Command Line, a prompt fixed at the bottom of the screen while the theme is on. */
    cmdline() {
      let el = document.getElementById('cmdline'); const on = MD.codes.on('retro');
      if (!on) { if (el) el.remove(); return; }
      if (el) return;
      document.body.insertAdjacentHTML('beforeend', '<div class="cmdline" id="cmdline"><div class="cmd-out" id="cmd-out" aria-live="polite"></div><label class="cmd-in"><span>C:\\SAGE&gt;</span><input id="cmd-input" type="text" autocomplete="off" spellcheck="false" aria-label="Command line (type help)"></label></div>');
      el = document.getElementById('cmdline'); const inp = document.getElementById('cmd-input'), outEl = document.getElementById('cmd-out'), hist = U.cmdHist || (U.cmdHist = []); let hi = hist.length;
      const print = lines => { for (const l of lines) { const d = document.createElement('div'); d.textContent = l; outEl.appendChild(d); } while (outEl.children.length > 60) outEl.firstChild.remove(); outEl.scrollTop = outEl.scrollHeight; };
      print(['Great Sage terminal. Type help.']);
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const v = inp.value; inp.value = ''; if (!v.trim()) return; hist.push(v); hi = hist.length; print(['> ' + v]); const r = MD.styles.command(v);
          if (r.clear) outEl.innerHTML = ''; print(r.lines); if (r.tab) { if (PANELS[r.tab]) U.setTab(r.tab); else print(['tab: no tab called "' + r.tab + '"']); } U.markDirty('combat'); }
        else if (e.key === 'ArrowUp') { if (hi > 0) { hi--; inp.value = hist[hi]; } e.preventDefault(); }
        else if (e.key === 'ArrowDown') { if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } e.preventDefault(); }
        else if (e.key === 'Tab') { const w = inp.value.trim().toLowerCase(), m = MD.styles.commandNames().filter(c => c.startsWith(w)); if (w && m.length === 1) inp.value = m[0] + ' '; else if (w && m.length) print([m.join('  ')]); e.preventDefault(); }
        e.stopPropagation();
      });
    },

    /** The System: a glowing blue window (a toast with a header). */
    sysWindow(head, body) { U.toast('<div class="sys-head">[ ' + esc(head) + ' ]</div><div class="sys-body">' + esc(body) + '</div>', 'system'); },
    sysOffer() {
      U.modal({ title: '⬛ [SYSTEM] NOTICE', html: '<div class="sys-offer"><p>You have acquired the qualifications to be a <b>Player</b>.</p><p>Will you accept?</p><p class="dim" style="font-size:12.5px">Player Level, five stats you place yourself, Daily Quests (skip a day and the Penalty Zone opens), the Job Change trial and hidden quests with titles. You can also accept later from Settings → Code.</p></div>',
        buttons: [{ label: 'Not now' }, { label: 'Accept', cls: 'primary', onClick: () => { MD.system.awaken(); } }] });
    },

    /* ---------- Modals (queued, one at a time) ---------- */
    modal(opts) { U.modalQueue.push(opts); if (!U.modalOpen) U.nextModal(); },
    nextModal() {
      const opts = U.modalQueue.shift(); if (!opts) return;
      U.modalOpen = true; U._modalOpts = opts;
      if (typeof opts.html === 'function') opts.html = opts.html();
      if (!U._restoreFocus) U._restoreFocus = document.activeElement;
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
    closeModal() {
      const was = U._modalOpts; U._modalOpts = null;
      $('#modal-root').innerHTML = ''; U.modalOpen = false;
      if (was && was.onClose) was.onClose();
      U.nextModal();
      if (!U.modalOpen && U._restoreFocus) {
        // Panels may have re-rendered meanwhile: find the same control again by its data attributes
        const f = U._restoreFocus, sel = f && f.dataset ? ['action', 'id', 'tab', 'key'].filter(k => f.dataset[k]).map(k => '[data-' + k + '="' + f.dataset[k] + '"]').join('') : '';
        U._restoreFocus = null;
        const again = () => { const el = f && document.contains(f) ? f : sel && document.querySelector(sel); if (el && el.focus) el.focus(); };
        again(); setTimeout(again, 250);
      }
    },

    /** One "While you were away" dialog at a time: a background tab wakes up about once a minute, and every wake-up is
        a little absence. Further absences are added into the dialog that is open or waiting, instead of queueing more. */
    showOfflineSummary(s) {
      if (!MD.state.settings.showOffline || !s) return;
      if (U.away) { U.mergeAway(U.away, s); const open = U._modalOpts && U._modalOpts.away; if (open) { const mb = $('#modal-root .mbody'); if (mb) mb.innerHTML = U.awayHTML(U.away); } return; }
      U.away = JSON.parse(JSON.stringify(s));
      U.modal({ title: 'While you were away', away: true, html: () => U.awayHTML(U.away), onClose: () => { U.away = null; } });
    },
    mergeAway(a, b) {
      for (const k of ['seconds', 'applied', 'essence', 'research', 'kills', 'levels', 'sageLevels']) a[k] = (a[k] || 0) + (b[k] || 0);
      a.capped = a.capped || b.capped; a.noCombat = a.noCombat && b.noCombat; a.zone = b.zone; a.efficiency = b.efficiency;
      for (const id in b.killsBy) a.killsBy[id] = (a.killsBy[id] || 0) + b.killsBy[id];
      a.researchDone = a.researchDone.concat(b.researchDone.filter(id => a.researchDone.indexOf(id) < 0));
      if (b.duplicates) { const d = a.duplicates = a.duplicates || { essence: 0, kills: 0, lost: 0, items: {} };
        d.essence += b.duplicates.essence || 0; d.kills += b.duplicates.kills || 0; d.lost += b.duplicates.lost || 0;
        for (const k in b.duplicates.items || {}) d.items[k] = (d.items[k] || 0) + b.duplicates.items[k]; }
    },
    awayHTML(s) {
      const kills = Object.keys(s.killsBy).map(id => MD.data.enemies[id].name + ' ×' + s.killsBy[id]).join(', ');
      return '<p>You were gone for <b>' + MD.fmtTime(s.seconds) + '</b>' + (s.capped ? ' (progress capped at <b>' + MD.fmtTime(s.applied) + '</b>)' : '') + '.</p>' +
          '<dl class="kv">' +
          '<dt>Essence</dt><dd class="c-essence">+' + fmt(s.essence) + '</dd>' +
          '<dt>Research Data</dt><dd class="c-research">+' + fmt(s.research, 1) + '</dd>' +
          '<dt>Encounters won</dt><dd>' + fmt(s.kills) + '</dd>' +
          (s.levels ? '<dt>Levels gained</dt><dd>+' + s.levels + '</dd>' : '') +
          (s.sageLevels ? '<dt>Great Sage levels</dt><dd>+' + s.sageLevels + '</dd>' : '') +
          '</dl>' +
          (s.duplicates && (s.duplicates.kills || s.duplicates.lost) ? '<p style="margin-top:10px">Your duplicates won <b>' + fmt(s.duplicates.kills) + '</b> fights and earned <b>' + fmt(s.duplicates.essence) + '</b> Essence' + (K.itemList(s.duplicates.items) ? ' and materials: ' + K.itemList(s.duplicates.items) : '') + '.' + (s.duplicates.lost ? ' <span class="c-bad">' + s.duplicates.lost + ' duplicate(s) were destroyed.</span>' : '') + '</p>' : '') +
          (s.researchDone.length ? '<p style="margin-top:10px">Research completed: <b>' + s.researchDone.map(id => esc(MD.data.research[id].name)).join(', ') + '</b></p>' : '') +
          (kills ? '<p class="dim" style="margin-top:10px">Fought in ' + esc(s.zone) + ': ' + esc(kills) + '</p>' : '') +
          (s.noCombat ? '<p class="c-warn" style="margin-top:10px">Great Sage projected no winnable fights in ' + esc(s.zone) + ', so no combat happened. Choose an easier zone before leaving.</p>' : '') +
          '<p class="dim" style="margin-top:10px">Away combat runs at ' + MD.fmtPct(s.efficiency) + ' efficiency and does not fight bosses or absorb. Passive production runs at 100%.' + (s.calib && s.calib !== 1 ? ' Great Sage calibrated this zone from your live play: ×' + s.calib.toFixed(2) + ' (branches, synergies and casting habits included).' : '') + '</p>';
    },

    /** F-MEGA against Terence: boost through five corners (timing bar). Closing the dialog concedes the race. */
    fmega() {
      const DG = MD.denGames, F = MD.data.denGames.fmega, marks = [], t0 = performance.now(), centers = MD.forge.centers(F.corners);
      let done = false;
      const zones = c => '<i class="fz good" style="left:' + ((c - F.good) * 100).toFixed(2) + '%;width:' + (F.good * 200).toFixed(2) + '%"></i><i class="fz perfect" style="left:' + ((c - F.perfect) * 100).toFixed(2) + '%;width:' + (F.perfect * 200).toFixed(2) + '%"></i>';
      const finish = () => { if (done) return; done = true; while (marks.length < F.corners) marks.push('miss'); const r = DG.fmegaFinish(marks);
        PANELS.den.f2Result('🏎 F-MEGA', r.won, r.reward, 'Your lap: ' + r.score + ' points (Terence\'s: ' + (r.need - 1) + '). ' + marks.map(x => x === 'perfect' ? '✦' : x === 'good' ? '◆' : '✗').join(' ')); U.markDirty('den', 'inventory'); };
      U.modal({ title: '🏎 F-MEGA — race Terence',
        html: '<p class="muted" style="margin-top:0">Five corners. Boost when the marker crosses the racing line: <b class="c-good">perfect</b> 2 points, <b>good</b> 1. Terence\'s lap is worth ' + (F.need - 1) + ' — beat it. Closing this dialog concedes the race.</p>' +
          '<div class="forge-bar" data-f="bar">' + zones(centers[0]) + '<b class="fmark" data-f="mark"></b></div><div class="row" style="gap:6px;margin-top:10px" data-f="marks"><span class="dim">Corner 1 of ' + F.corners + '</span></div>',
        buttons: [{ label: 'Boost! (Space)', cls: 'primary', onClick: m => {
          const pos = MD.forge.pos((performance.now() - t0) / 1000, F.speed), res = DG.fmegaJudge(pos, centers[marks.length]); marks.push(res);
          m.querySelector('[data-f="marks"]').innerHTML = marks.map(x => '<span class="chip ' + (x === 'perfect' ? 'weak' : x === 'miss' ? 'bad' : '') + '">' + (x === 'perfect' ? '✦ Perfect' : x === 'good' ? '◆ Good' : '✗ Wide') + '</span>').join('') + (marks.length < F.corners ? '<span class="dim">Corner ' + (marks.length + 1) + ' of ' + F.corners + '</span>' : '');
          const bar = m.querySelector('[data-f="bar"]'); bar.classList.remove('hit-perfect', 'hit-good', 'hit-miss'); void bar.offsetWidth; bar.classList.add('hit-' + res);
          if (marks.length >= F.corners) { setTimeout(() => { U.closeModal(); }, 380); return false; }
          [...bar.querySelectorAll('.fz')].forEach(n => n.remove()); bar.insertAdjacentHTML('afterbegin', zones(centers[marks.length])); return false; } }],
        onClose: finish,
        onOpen: m => { const mk = m.querySelector('[data-f="mark"]'); const step = () => { if (!mk.isConnected) return; mk.style.left = (MD.forge.pos((performance.now() - t0) / 1000, F.speed) * 100).toFixed(2) + '%'; requestAnimationFrame(step); }; requestAnimationFrame(step); } });
    },
    /** Result dialog for crafting/reforging gear: shows the quality rolled, with an "again" button. */
    /** Kaijin's Forge: three timed strikes, then done({ bonus, cap, marks }). Closing the dialog cancels (nothing is spent). */
    forge(equipId, title, done) {
      const FG = MD.forge, z = FG.zone(), speed = FG.speed(equipId), centers = FG.centers(), marks = [];
      const g = MD.data.equipment[equipId];
      // the marker runs on an accumulated phase, so Researcher can slow it from the 2nd strike on without a jump
      let ph = 0, last = performance.now(); const phase = () => { const n = performance.now(); ph += (n - last) / 1000 * MD.mgs.forgeSpeedMult(marks.length); last = n; return ph; };
      const zones = c => '<i class="fz good" style="left:' + ((c - z.good) * 100).toFixed(2) + '%;width:' + (z.good * 200).toFixed(2) + '%"></i><i class="fz perfect" style="left:' + ((c - z.perfect) * 100).toFixed(2) + '%;width:' + (z.perfect * 200).toFixed(2) + '%"></i>';
      U.modal({ title: '🔨 ' + title,
        html: '<p class="muted" style="margin-top:0">Strike when the marker crosses the glowing spot — three strikes. <b class="c-good">Perfect</b> +' + MD.data.forgeConfig.perfect.toFixed(2) + ' quality, <b>good</b> +' + MD.data.forgeConfig.good.toFixed(2) + ', a miss ' + MD.data.forgeConfig.miss.toFixed(2) + '. Three perfect strikes raise the quality cap to 1.30.</p>' +
          '<div class="forge-bar" data-f="bar">' + zones(centers[0]) + '<b class="fmark" data-f="mark"></b></div>' +
          '<div class="row" style="gap:6px;margin-top:10px" data-f="marks"><span class="dim">Strike 1 of ' + centers.length + '</span></div>' +
          (MD.mgs.has('researcher') ? '<p class="dim" style="font-size:12px">🗡 Researcher: the marker slows to 70% after the first strike' + (MD.mgs.hasRecord(equipId) ? '. Kurobe has studied this item — he can forge it at good ×3 for you.' : '. Three perfect strikes and Kurobe learns this item.') + '</p>' : '') +
          '<p class="dim" style="font-size:12px;margin-bottom:0">' + esc(MD.data.gearGrades[g.rarity].name) + ': higher grades sweep faster. Wider spot: Kaijin\'s Forge level, Kaijin named, Kaijin posted at the Forge. Close this dialog to cancel — nothing is spent until the last strike.</p>',
        buttons: [{ label: 'Strike! (Space)', cls: 'primary', onClick: m => {
          const pos = FG.pos(phase(), speed), res = FG.judge(pos, centers[marks.length]);
          marks.push(res);
          const ml = m.querySelector('[data-f="marks"]');
          ml.innerHTML = marks.map(x => '<span class="chip ' + (x === 'perfect' ? 'weak' : x === 'miss' ? 'bad' : '') + '">' + (x === 'perfect' ? '✦ Perfect' : x === 'good' ? '◆ Good' : '✗ Miss') + '</span>').join('') + (marks.length < centers.length ? '<span class="dim">Strike ' + (marks.length + 1) + ' of ' + centers.length + '</span>' : '');
          const bar = m.querySelector('[data-f="bar"]'); bar.classList.remove('hit-perfect', 'hit-good', 'hit-miss'); void bar.offsetWidth; bar.classList.add('hit-' + res);
          if (marks.length >= centers.length) { const out = FG.result(marks); setTimeout(() => { U.closeModal(); done(out); }, 380); return false; }
          [...bar.querySelectorAll('.fz')].forEach(n => n.remove()); bar.insertAdjacentHTML('afterbegin', zones(centers[marks.length]));
          return false;
        } }].concat(MD.mgs.hasRecord(equipId) ? [{ label: '🗡 Kurobe forges it (good ×3)', onClick: () => { setTimeout(() => done(Object.assign(MD.mgs.recordResult(), { record: true })), 0); } }] : [], [{ label: 'Quick craft (no strikes)', onClick: () => { setTimeout(() => done(null), 0); } }]),
        onOpen: m => {
          const mk = m.querySelector('[data-f="mark"]');
          const step = () => { if (!mk.isConnected) return; mk.style.left = (FG.pos(phase(), speed) * 100).toFixed(2) + '%'; requestAnimationFrame(step); };
          requestAnimationFrame(step);
        } });
    },
    gearResult(r, againLabel, canAgain, again) {
      const g = MD.data.equipment[r.id], EQ = MD.equipment, qb = q => '<span style="font-weight:700" class="' + (q >= 1.15 ? 'c-good' : q >= 1 ? '' : 'c-warn') + '">' + esc(EQ.qText(q)) + '</span>';
      const range = g.raidOnly ? '<p class="dim" style="font-size:12.5px">Raid gear rolls 1.00–1.20 (up to 1.25 with luck): from 1.00 Fine, from 1.15 Masterwork. It multiplies every stat of the item.</p>'
        : '<p class="dim" style="font-size:12.5px">Quality rolls 0.85–1.15 (up to 1.25 with luck and Precision Crafting): below 1.00 Crude, from 1.00 Fine, from 1.15 Masterwork. It multiplies every stat of the item.</p>';
      const fl = r.forge ? '<p>Kaijin\'s Forge: ' + r.forge.marks.map(x => x === 'perfect' ? '<b class="c-good">✦ perfect</b>' : x === 'good' ? '◆ good' : '<span class="c-warn">✗ miss</span>').join(' · ') + ' → <b>' + (r.forge.bonus >= 0 ? '+' : '') + r.forge.bonus.toFixed(2) + ' quality</b>' + (r.forge.cap ? ' · <b class="c-good">flawless — cap raised to 1.30</b>' : '') + '</p>' : '';
      U.modal({ title: (r.isNew ? 'Crafted ' : 'Reforged ') + g.name,
        html: r.isNew ? fl + '<p>Quality: ' + qb(r.quality) + '</p>' + range
          : fl + '<p>New roll: ' + qb(r.quality) + '<br>Previous: ' + qb(r.old) + '</p><p>' + (r.improved ? '<b class="c-good">Better — your item now has the new quality.</b>' : 'Not better — your item keeps its previous quality.') + '</p>' + range,
        buttons: [{ label: againLabel, onClick: () => {
          if (!canAgain()) { U.toast('Not enough materials to do it again.', 'warn'); return false; }
          setTimeout(again, 0);
        } }, { label: 'OK', cls: 'primary' }] });
    },
    /** Delete/reset dialogs: offer to delete the slot's Google Drive copy too (only when connected and there is one). */
    cloudCopyOption(n) { return MD.cloud && MD.cloud.hasCopy(n) ? '<label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" id="del-cloud"><span>Also delete the <b>Google Drive copy</b> of slot ' + n + ' <span class="dim">(otherwise it stays in your Drive as a backup)</span></span></label>' : ''; },
    cloudCopyChecked(m) { const c = m && m.querySelector('#del-cloud'); return !!(c && c.checked); },
    deleteCloudCopy(n) { MD.cloud.deleteSlot(n).then(did => { if (did) U.toast('☁ The Google Drive copy of slot ' + n + ' was deleted.'); U.markDirty('settings'); }, e => U.toast('☁ Could not delete the Google Drive copy: ' + esc(e.message), 'warn')); },
    /** Abilities search: filter the cards in place while typing (the next rebuild filters the same way). */
    abSearch(v) {
      U.abf.q = String(v || '');
      const q = U.abf.q.trim().toLowerCase();
      document.querySelectorAll('.panel.active [data-search]').forEach(c => { c.hidden = !!q && c.dataset.search.indexOf(q) < 0; });
      const n = document.querySelectorAll('.panel.active .grid-cards [data-search]:not([hidden])').length, el = document.getElementById('ab-search-n');
      if (el) el.textContent = q ? n + ' match' + (n === 1 ? '' : 'es') : '';
    },
    /** TO-BE-CONTINUED: a sepia freeze-frame and the arrow (2.6 s). */
    /** ULTRAKILL: the style meter strip (always in Hell; elsewhere after Minos Prime unless hidden in Settings). */
    ukStrip() {
      const UK = MD.ultrakill, st = MD.state; if (!UK.meterOn()) return '';
      if (!UK.inRealm() && st.settings.ukStripHide) return '';
      const z = UK.inRealm() && MD.combat.zone(), pr = UK.inRealm() ? MD.data.realms.ultrakill.zones.filter(x => !x.secret || MD.combat.zoneClearedIn('ultrakill', MD.data.realms.ultrakill.zones.indexOf(x)) || UK.st().pranks[x.id] != null)
        .map(x => { const g = UK.grade(x.id); return '<span class="prank' + (g === 'P' ? ' p' : '') + (z && z.id === x.id ? ' here' : '') + '" data-tip="' + esc(x.name + (g ? ': best ' + g : ': no grade yet') + '. Grades: time, damage taken and style rank at the kill. P needs all three perfect.') + '">' + (g || '–') + '</span>'; }).join('') : '';
      return '<div class="event-strip uk-strip" role="note"><span class="uk-rank" data-k="ukRank"></span><span class="uk-meter"><i data-k="ukMeter"></i></span><span class="dim" data-k="ukMult"></span>' +
        (UK.inRealm() ? '<span class="dim" style="font-size:12px">🩸 Blood is Fuel: no regen; basic hits heal 2%</span>' + (pr ? ' <span data-tip="P-Ranks per layer">🅿 ' + pr + '</span>' : '') + U.ukHellRow() : ' <span class="dim" style="font-size:12px">(' + Math.round(MD.data.ultrakillConfig.outside * 100) + '% of the bonus outside Hell)</span> <button class="btn sm ghost" data-action="ukStrip" data-tip="Hide the strip outside Hell (Settings brings it back). The bonus keeps working.">Hide</button>') + '</div>';
    },
    /** ULTRAKILL part 2: difficulty, the MUST DIE badge, and fishing in Wrath (inside the strip, in Hell only). */
    ukHellRow() {
      const UK = MD.ultrakill, C0 = MD.data.ultrakillConfig, u = UK.st(), d = UK.difficulty(), F = C0.fishing;
      const sel = '<label class="row uk-diff" style="gap:6px" data-tip="' + esc(d.desc + ' Enemy HP and attack in Hell ×' + d.mult + '; Essence and XP here ×' + d.mult + '. Takes effect from the next enemy.') + '"><span class="dim" style="font-size:12px">Difficulty</span><select class="btn sm" data-change="ukDifficulty" aria-label="Hell difficulty">' +
        C0.difficulties.map(x => '<option value="' + x.id + '"' + (x.id === d.id ? ' selected' : '') + '>' + esc(x.name) + ' (×' + x.mult + ')</option>').join('') + '</select></label>';
      const umd = UK.mustDie() ? ' <span class="chip danger" data-tip="ULTRAKILL MUST DIE: enemies ×' + C0.mustDie.stats + ' HP and attack, wind-ups ' + Math.round((1 - C0.mustDie.windup) * 100) + '% shorter; +' + Math.round(C0.mustDie.reward * 100) + '% Essence and XP. Bosses beaten: ' + (u.umdBosses || 0) + '.">💀 MUST DIE</span>' : '';
      const fish = UK.canFish() ? ' <button class="btn sm" data-action="ukFish" data-can="ukFish" data-tip="Cast a line into the Styx (' + F.cast + ' s). Fights go on around you.">🎣 <span data-k="ukFishT">Fish</span></button>' +
        ' <button class="btn sm ghost' + (u.autoFish ? ' on' : '') + '" data-action="ukAutoFish" aria-pressed="' + !!u.autoFish + '" data-tip="Cast a new line after every catch while you stay in Wrath.">🔁 Keep fishing: ' + (u.autoFish ? 'on' : 'off') + '</button>' +
        ' <button class="btn sm ghost" data-action="ukCook" data-can="ukCook" data-tip="Hold every raw fish over the bonfire.">🔥 Cook <span class="dim">(' + (u.raw || 0) + ' raw)</span></button>' : '';
      const eat = u.cooked > 0 || UK.canFish() ? ' <button class="btn sm ghost" data-action="ukEat" data-can="ukEat" data-tip="Eat a Cooked Fish: full heal and +' + F.style + ' style. In Hell only, once every ' + F.eatCd + ' s.">🐟 Eat <span class="dim">(' + (u.cooked || 0) + ')</span> <span class="dim" data-k="ukEatT"></span></button>' : '';
      return '<div class="row uk-hell" style="gap:6px;flex-wrap:wrap;flex-basis:100%;align-items:center">' + sel + umd + fish + eat + '</div>';
    },
    toBeContinued() {
      if (document.querySelector('.tbc')) return;
      const el = document.createElement('div'); el.className = 'tbc' + (MD.state.settings.reduceMotion ? ' still' : ''); el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div class="tbc-arrow">To Be Continued <span>⇦</span></div>';
      document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
    },
    /** BLOOD-IS-FUEL: the line types out once when the theme is switched on. */
    hellIntro() {
      if (document.querySelector('.uk-intro')) return;
      const el = document.createElement('div'); el.className = 'uk-intro'; el.setAttribute('aria-hidden', 'true');
      const txt = MD.data.ultrakillConfig.intro, out = document.createElement('div'); out.className = 'uk-intro-text'; el.appendChild(out); document.body.appendChild(el);
      if (MD.state.settings.reduceMotion) { out.textContent = txt; setTimeout(() => el.remove(), 2200); return; }
      let i = 0; const step = () => { if (!el.isConnected) return; i++; out.textContent = txt.slice(0, i); if (i < txt.length) setTimeout(step, txt[i - 1] === '.' ? 260 : 45); else setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 700); }, 1300); };
      step();
    },
    /** PHOTO-MODE: hide the interface, show only the background. */
    photo(on) {
      const b = document.body; if (on == null) on = !b.classList.contains('photo-mode');
      if (on && !MD.codes.on('photoMode')) return;
      b.classList.toggle('photo-mode', !!on);
      if (on) { const ex = () => { U.photo(false); }; setTimeout(() => document.addEventListener('click', ex, { once: true }), 50); }
    },
    applySettings() {
      document.body.classList.toggle('reduce-motion', !!MD.state.settings.reduceMotion);
      document.body.classList.toggle('retro', MD.codes.on('retro')); // RETRO
      document.documentElement.classList.toggle('in-order', MD.tes.order()); // Jyggalag's ten minutes (on the root: a filter on the body would move fixed dialogs)
      U.cmdline(); // RETRO: the Command Line
      { const th = MD.codes.uiTheme(), T = MD.data.uiThemes, b = document.body, keys = Object.keys(T.silverWolf.vars); // SILVER-WOLF, AHA, PATHSTRIDER
        if (th) { b.dataset.theme = th; for (const k in T[th].vars) b.style.setProperty(k, T[th].vars[k]); } else { delete b.dataset.theme; keys.forEach(k => b.style.removeProperty(k)); } }
      if (!MD.codes.on('photoMode')) U.photo(false);
      if (MD.background) MD.background.refresh();
      const yt = document.querySelector('.tabs [data-tab="system"]'); if (yt) yt.hidden = !MD.system.awakened(); // the System tab
      if (!MD.system.awakened() && U.tab === 'system') U.setTab('overview');
      const at = document.querySelector('.tabs [data-tab="admin"]');
      if (at) at.hidden = !MD.admin.on();
      MD.nav.sync();
      if (!MD.admin.on() && U.tab === 'admin') U.setTab('settings');
    }
  };
  /* ======================================================================
     Panels
     ====================================================================== */
  const PANELS = {};
  U.kit = K;
  Object.assign(K, { N, fmt, esc, loreBox, $, setText, setHTML, setW, setCls, bar, toggle, elName, tierOf, STAT_LABELS, U, PANELS });
})(window.MD);

/* ui.js — all DOM work. Reads state, never owns it. Input arrives through one delegated listener
   per event type on document (data-action / data-change), so listeners are never duplicated.
   Panels rebuild their markup only when marked dirty; live values update in place 5×/s. */
(function (MD) {
  'use strict';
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
    act(name, d) { const fn = ACTIONS[name]; if (fn) fn(d || {}); },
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
        const fn = CAN[kind]; if (!fn) return;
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
      const fn = ACTIONS[t.dataset.action];
      if (fn) { e.preventDefault(); fn(t.dataset, t); U.render(); }
    },
    onChange(e) {
      const t = e.target.closest('[data-change]'); if (!t) return;
      const fn = CHANGES[t.dataset.change]; if (fn) { fn(t.value, t); U.render(); }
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
      if (e.key >= '1' && e.key <= String(MD.state.loadout.length)) { ACTIONS.cast({ slot: +e.key - 1 }); U.render(); }
      else if (e.key === 'f' || e.key === 'F') { ACTIONS.focus(); U.render(); }
      else if (e.key === 'b' || e.key === 'B') { ACTIONS.absorbCorpse(); U.render(); }
      else if ((e.key === 'a' || e.key === 'A') && !MD.combat.autoAttack()) { ACTIONS.attack(); U.render(); }
      else if ((e.key === 's' || e.key === 'S') && MD.state.stand) { ACTIONS.castStand(); U.render(); }
      else if ((e.key === 'h' || e.key === 'H') && MD.state.hero) { ACTIONS.castHero(); U.render(); }
      else if ((e.key === 'g' || e.key === 'G') && MD.state.arm) { ACTIONS.castArm(); U.render(); }
      else if ((e.key === 'n' || e.key === 'N') && MD.fate.servant()) { ACTIONS.releaseNP(); U.render(); }
      else if ((e.key === 'w' || e.key === 'W') && MD.state.realm.unlocked.starrail) ACTIONS.srPath();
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
          (s.duplicates && (s.duplicates.kills || s.duplicates.lost) ? '<p style="margin-top:10px">Your duplicates won <b>' + fmt(s.duplicates.kills) + '</b> fights and earned <b>' + fmt(s.duplicates.essence) + '</b> Essence' + (itemList(s.duplicates.items) ? ' and materials: ' + itemList(s.duplicates.items) : '') + '.' + (s.duplicates.lost ? ' <span class="c-bad">' + s.duplicates.lost + ' duplicate(s) were destroyed.</span>' : '') + '</p>' : '') +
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

  /* Just-in-Time Synthesis: what a Build / Craft / Enter raid button would craft first ({ ok, crafts, rows, what } or null). */
  const SUPPLY = {
    tech: id => MD.tech.ready(id) ? { cost: MD.data.techNodes[id].cost, what: MD.data.techNodes[id].name } : null,
    craft2: id => { if (!MD.equipment.recipeKnown(id)) return null; const o = MD.data.recipes[id].out; return { cost: MD.equipment.costOf(id), what: o.equip ? MD.data.equipment[o.equip].name : MD.data.items[o.item].name }; },
    raid: id => MD.raids.ready(id) ? { cost: { [MD.data.raids[id].key]: 1 }, what: MD.data.raids[id].name } : null
  };
  const supplyPlan = (kind, id) => { const s = SUPPLY[kind](id); if (!s) return null; const p = MD.supply.plan(s.cost); return p.ok ? Object.assign(p, { what: s.what }) : null; };
  /** The button can only go ahead by crafting first (research done): ⚗ mark + tooltip. */
  const jit = (kind, id, can) => !can && MD.supply.has() && !!supplyPlan(kind, id);
  const jitMark = (kind, id, can) => jit(kind, id, can) ? ' <span data-tip="Great Sage crafts the missing materials first (Just-in-Time Synthesis)">⚗</span>' : '';
  /** Missing-materials hint for players without the research. */
  const jitHint = (kind, id) => !MD.supply.has() && supplyPlan(kind, id) ? ['(Just-in-Time Synthesis research would craft the missing materials for you)'] : [];
  U.supplyHtml = p => {
    const R = MD.resources, nm = k => MD.data.items[k] ? MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) : (k === 'essence' ? '◆ ' : k === 'research' ? '◉ ' : '✦ ') + esc(R.names[k] || k);
    const crafts = p.crafts.map(c => { const r = MD.data.recipes[c.recipe], per = r.out.n || 1; return '<li>Craft <b>' + c.times + '×</b> ' + nm(c.item) + (per > 1 ? ' <span class="dim">(makes ' + c.n + ')</span>' : '') + '</li>'; }).join('');
    const rank = r => r.crafted ? 0 : MD.data.items[r.k] ? 1 : 2; // crafted first, then materials, then Essence / Research
    const rows = p.rows.filter(r => r.used > 1e-9 || r.crafted).sort((a, b) => rank(a) - rank(b)).map(r => '<tr><td>' + nm(r.k) + '</td><td class="r mono">' + fmt(r.have) + '</td><td class="r mono">' + (r.crafted ? '+' + fmt(r.crafted) : '—') + '</td><td class="r mono">' + fmt(r.used) + '</td><td class="r mono"><b>' + fmt(Math.max(0, r.left)) + '</b></td></tr>').join('');
    return '<p>You are missing materials for <b>' + esc(p.what) + '</b>, but Great Sage knows how to make them. First:</p><ul style="margin:0 0 10px">' + crafts + '</ul>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Material</th><th class="r">Have</th><th class="r">Crafted</th><th class="r">Used</th><th class="r">Left after</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:10px 0 0;cursor:pointer"><input type="checkbox" id="jit-noask"><span class="dim">Don\'t ask again — craft missing materials right away (Settings → Preferences)</span></label>';
  };
  /** Craft what a button is missing (asking first unless switched off), then continue. */
  U.supplyThen = (kind, id, verb, then) => {
    if (!MD.supply.has()) return; const p = supplyPlan(kind, id); if (!p) return;
    const go = () => { const p2 = supplyPlan(kind, id); if (p2 && MD.supply.run(p2, p2.what)) { U.markDirty('inventory', 'sage', 'raids'); then(); } else U.toast('Great Sage could not craft the missing materials (something changed).', 'warn'); };
    if (!MD.supply.ask()) { go(); return; }
    U.modal({ title: '⚗ Craft the missing materials?', html: U.supplyHtml(p),
      buttons: [{ label: 'Cancel' }, { label: 'Craft & ' + verb, cls: 'primary', onClick: m => { const c = m && m.querySelector('#jit-noask'); if (c && c.checked) { MD.state.settings.supplyAsk = false; U.markDirty('settings'); } go(); } }] });
  };

  /* ======================================================================
     Capability checks for data-can
     ====================================================================== */
  const CAN = {
    riftStart: f => MD.rift.canStart(+f),
    riftBuy: id => MD.rift.canBuy(id),
    dragonBuy: id => MD.ascension.canBuy(id),
    presetSave: () => MD.presets.list().length < MD.presets.MAX,
    upgrade: id => MD.resources.canBuyUpgrade(id),
    ablevel: id => MD.abilities.canLevel(id),
    research: id => MD.sage.canStart(id),
    craft: () => MD.resources.canCraftPotion(),
    branch: x => { const [a, b] = x.split('|'); const br = MD.data.branches[a].find(y => y.id === b); return MD.evolution.branchStatus(a, br).ok; },
    resetBranch: id => MD.resources.canAfford('essence', MD.evolution.branchRespecCost()),
    species: () => MD.evolution.canEvolveSpecies(),
    unique: sk => MD.evolution.canEvolveUnique(sk),
    node: tr => MD.evolution.nodeStatus(tr, MD.evolution.nodes(tr)).state === 'ready',
    rank: tr => MD.evolution.rankStatus(tr).state === 'ready',
    respec: tr => MD.evolution.canRespec(tr),
    gearUp: id => MD.equipment.canUpgrade(id),
    gearAnalyse: id => MD.equipment.canAnalyse(id),
    craft2: id => MD.equipment.canCraft(id) || jit('craft2', id, false),
    travelRealm: id => !MD.raids.active() && MD.realms.unlocked(id),
    raid: id => MD.raids.canEnter(id) || jit('raid', id, false),
    grailwar: () => MD.grailWar.canEnter(),
    grailDraft: () => MD.grailWar.canDraft(),
    gdConfirm: () => { const r = MD.grailWar.run(); return !!(r && r.mode === 'draft' && r.phase === 'draft' && r.picks.length === MD.data.grailDraftConfig.picks); },
    gshop: id => MD.grailShop.can(id),
    tech: id => MD.tech.canStart(id) || jit('tech', id, false),
    pupBreed: () => { const s = U.pupSel || {}; return s.b !== '' && s.b != null && MD.pups.canBreed(s.a, s.b); },
    pierce: i => MD.arrow.can(+i),
    tarot: () => MD.tarot.can(),
    deal: i => MD.den.canDeal(+i),
    ascend: id => MD.fate.ascendCheck(id).ok,
    shadowPromote: id => MD.shadows.canPromote(id),
    cvSend: () => MD.caravans.canSend(PANELS.tempest.cvOrder()),
    dollGo: id => MD.den.canChallenge(id),
    denBuy: id => MD.den.canBuy(id),
    catDeal: i => MD.denGames.canCat(+i),
    cardGamble: i => MD.cards.canGamble(+i),
    coinStart: i => MD.denGames.canCoin(+i),
    rpsThrow: () => MD.denGames.canRps(U.den.rpsStake || 0),
    floor2: () => MD.denGames.canFloor2(),
    cook: () => MD.kitchen.canCook(U.kitchen.sel),
    reroll: () => MD.guild.canReroll(),
    deploy: x => { const [r, z] = x.split('|'); return MD.expeditions.canDeploy(r, +z); },
    reforge: id => MD.equipment.canReforge(id),
    dgEnter: id => MD.dungeons.canEnter(id),
    towerStart: f => MD.tower.canStart(+f),
    tpBuild: id => MD.tempest.canBuild(id),
    lbRecruit: id => MD.labyrinth.canRecruit(id),
    dpSign: id => MD.diplomacy.canSign(id),
    tpName: id => MD.tempest.canName(id),
    tpJoin: id => MD.tempest.inParty(id) || MD.state.tempest.party.length < MD.tempest.partySize(),
    tpEvolve: id => MD.tempest.canEvolve(id),
    towerEvent: id => MD.tower.canChoose(id),
    armySend: () => MD.army.canSend(U.army.unit, U.army.realm, +U.army.hours),
    tourHold: () => MD.tourism.canHold(U.champion),
    tpFestival: () => MD.tempest.evoReady().length > 0 && MD.tempest.afford(MD.tempest.festivalCost()),
    soulBuy: id => MD.prestige.canBuy(id),
    skillEvo: id => MD.abilities.canEvolveSkill(id).ok,
    fuse: id => MD.abilities.canFuse(id).ok,
    modeSwitch: id => !(MD.combat.rt.phase === 'fighting' && (MD.combat.rt.modeCd[id] || 0) > 0),
    cast: slot => { const id = MD.state.loadout[+slot]; return id && MD.combat.canCast(id); },
    castStand: () => !!MD.state.stand && MD.combat.canCast(MD.state.stand),
    castArm: () => !!MD.state.arm && MD.ultrakill.armUsable() && MD.combat.canCast(MD.state.arm),
    ukBuy: x => { const [w, v] = x.split('|'); return MD.ultrakill.buyStatus(w, v).ok; },
    ukFish: () => MD.ultrakill.canFish() && !MD.ultrakill.fishing(),
    ukCook: () => MD.ultrakill.canCook(),
    ukEat: () => MD.ultrakill.canEat(),
    castHero: () => !!MD.heroX.slotted() && MD.combat.canCast(MD.state.hero),
    releaseNP: () => MD.fate.canNP(),
    commandSeal: () => MD.fate.canSeal(),
    attack: () => MD.combat.canAttack(),
    absorbCorpse: () => MD.combat.canAbsorbCorpse(),
    focus: () => MD.combat.rt.phase === 'fighting' && MD.combat.rt.focusCd <= 0 && MD.state.player.mana >= MD.sage.FOCUS_COST && MD.sage.analysis(MD.combat.rt.fight.enemy.id) < 100,
    boss: () => !MD.combat.rt.raid && MD.combat.bossAvailable() && !(MD.combat.rt.fight && MD.combat.rt.fight.enemy.boss)
  };

  /* What is missing for a `data-can` button (shown in its tooltip while it is disabled). Each returns a short text or ''. */
  const lackCost = cost => {
    const R = MD.resources, out = [];
    for (const k in cost || {}) { const need = cost[k]; if (!need) continue;
      if (k === 'essence' || k === 'research' || k === 'fragments') { const have = MD.state.resources[k] || 0; if (have < need - 1e-9) out.push((k === 'essence' ? '◆ ' : k === 'research' ? '◉ ' : '✦ ') + fmt(need - have) + (k === 'essence' ? ' Essence' : k === 'research' ? ' Research Data' : ' Realm Fragments')); }
      else if (k === 'ep') { const have = MD.evolution.ep(); if (have < need) out.push((need - have) + ' EP'); }
      else if (k === 'souls') { const have = MD.prestige.souls(); if (have < need) out.push(fmt(need - have) + ' Souls'); }
      else if (k === 'mana') { const have = MD.state.player.mana; if (have < need) out.push(fmt(need - have) + ' mana'); }
      else if (MD.data.items[k]) { const have = R.itemCount(k); if (have < need) out.push((need - have) + ' ' + MD.data.items[k].name + ' (have ' + fmt(have) + ')'); }
    }
    return out;
  };
  const busyWhy = () => MD.raids.active() ? 'a raid is in progress' : MD.dungeons.active() ? 'a dungeon run is in progress' : MD.tower.active() ? 'you are climbing the Infinite Tower' : MD.grailWar.active() ? (MD.grailWar.drafting() ? 'you are in the Grail Draft' : 'you are in the Holy Grail War') : MD.simrun.active() ? 'you are in a Simulated Run' : '';
  const reqsWhy = reqs => (reqs || []).map(q => MD.evolution.check(q)).filter(c => !c.ok).map(c => c.text);
  const LACK = {
    riftStart: () => [MD.tower.active() ? 'you are already climbing' : 'finish your raid, dungeon or Grail War match first'],
    riftBuy: id => MD.rift.soldOut(id) ? ['owned'] : ['needs ' + MD.rift.cost(id) + ' Rift Shards (you have ' + fmt(MD.rift.st().shards) + ')'],
    dragonBuy: id => { const n = MD.data.dragonTree[id]; return MD.ascension.level(id) >= n.max ? ['maxed'] : ['needs ' + MD.ascension.cost(id) + ' Dragon Factors (you have ' + fmt(MD.ascension.factors()) + ')']; },
    presetSave: () => ['all ' + MD.presets.MAX + ' places used — use “Save here” on one or delete one'],
    upgrade: id => { const u = MD.data.upgrades[id]; if (MD.resources.upgradeMaxed(id)) return ['maxed']; const c = MD.resources.upgradeCost(id); return lackCost(u.cost.item ? { [u.cost.item]: c } : { [u.cost.res]: c }); },
    ablevel: id => { const d = MD.abilities.view(id), a = MD.state.abilities[id]; if (d && d.upgrade && a && a.level >= d.upgrade.maxLevel) return ['max level']; return lackCost({ essence: MD.abilities.levelCost(id) }); },
    research: id => { const r = MD.data.research[id], S = MD.sage, st = S.researchState(id);
      if (st === 'done') return ['already researched']; if (st === 'active' || st === 'queued') return ['already ' + st];
      const out = lackCost({ research: S.cost(id) });
      if (st !== 'available') { (r.req || []).filter(q => !MD.state.sage.research.done[q]).forEach(q => out.push('research ' + MD.data.research[q].name)); if (r.sage && MD.state.sage.level < r.sage) out.push('Great Sage level ' + r.sage); if (r.needs) out.push.apply(out, reqsWhy(r.needs)); }
      else if (!S.freeSlot() && MD.state.sage.research.queue.length >= S.queueMax()) out.push('a free research slot or queue space');
      return out; },
    craft: () => !MD.sage.has('potion') ? ['research Full Potion Synthesis'] : MD.resources.itemCount('fullPotion') >= MD.resources.POTION_MAX ? ['potion bag full (' + MD.resources.POTION_MAX + ')'] : lackCost({ hipokute: MD.resources.POTION_HERBS }),
    craft2: id => lackCost(MD.equipment.costOf(id)).concat(jitHint('craft2', id)),
    gearUp: id => { const o = MD.equipment.eq().owned[id]; if (o && o.level >= MD.equipment.maxLevel()) return ['max level']; return lackCost(MD.equipment.upgradeCost(id)); },
    gearAnalyse: id => lackCost({ research: MD.equipment.analyseCost(id) }),
    reforge: id => lackCost(MD.equipment.reforgeCost(id)),
    raid: id => { const r = MD.data.raids[id], out = reqsWhy(r.unlock); if (!MD.realms.unlocked(r.realm)) out.push('reach ' + MD.data.realms[r.realm].name); const b = busyWhy(); if (b) out.push('not while ' + b); return out.concat(lackCost({ [r.key]: 1 }), jitHint('raid', id)); },
    dgEnter: id => { const b = busyWhy(); return b ? ['not while ' + b] : reqsWhy(MD.dungeons.def(id).unlock); },
    towerStart: () => { const b = busyWhy(); return b ? ['not while ' + b] : []; },
    grailwar: () => { const b = busyWhy(); return b ? ['not while ' + b] : MD.grailWar.unlocked() ? [] : ['defeat Heracles']; },
    grailDraft: () => { const b = busyWhy(); return b ? ['not while ' + b] : MD.grailWar.draftUnlocked() ? [] : ['win the Holy Grail War Tournament once']; },
    gdConfirm: () => { const r = MD.grailWar.run(), n = MD.data.grailDraftConfig.picks; return r && r.mode === 'draft' && r.picks.length < n ? ['pick ' + (n - r.picks.length) + ' more'] : []; },
    gshop: id => { const GS = MD.grailShop, it = MD.data.grailShop[id], gw = MD.state.grailWar, out = lackCost({ grailShard: GS.cost(id) });
      if (id === 'seal' && MD.state.fate.seals >= MD.data.fateConfig.seals) out.push('Command Seals already full');
      if (id === 'reroll' && gw.reroll && gw.reroll.period === MD.grailWar.period()) out.push('already re-drawn this rotation');
      if (id === 'reroll' && MD.grailWar.active()) out.push('not during a tournament run');
      if (id === 'draftReroll' && !MD.grailWar.draftUnlocked()) out.push('the Grail Draft opens after your first tournament title');
      if (id === 'draftReroll' && gw.draftReroll && gw.draftReroll.period === MD.grailWar.period()) out.push('already redrawn this rotation');
      if (id === 'draftReroll' && MD.grailWar.active()) out.push('not during a run');
      if (id === 'manual' && !MD.fate.servant()) out.push('a summoned Servant');
      if (id === 'blessing' && GS.blessing() >= it.max) out.push('maxed'); return out; },
    pierce: i => MD.arrow.rejected() ? ['the Arrow rejected you — wait ' + MD.fmtTime((MD.arrow.st().rejectedUntil - Date.now()) / 1000)] : lackCost(MD.arrow.cost(+i)),
    tarot: () => lackCost(MD.data.tarotConfig.cost),
    deal: i => MD.den.st().hand ? ['finish the current hand'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denConfig.stakes[+i] * 2 }),
    dollGo: id => { const D = MD.data.soulDolls, i = MD.den.dollIndex(id), prev = D.slice(0, i).filter(d => !MD.den.freed(d.id)); return (MD.den.st().match ? ['finish the current match'] : []).concat(prev.length ? ['free ' + prev[0].name + ' first'] : [], lackCost({ essence: MD.data.denConfig.entry })); },
    cardGamble: i => MD.cards.busy() ? ['finish the game on the table first'] : lackCost({ essence: MD.cards.stake(+i) }),
    catDeal: i => MD.den.st().hand || MD.denGames.st().cat.bet ? ['finish the current bet'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denGames.cat.stakes[+i] }),
    coinStart: i => MD.denGames.st().coin.game ? ['finish the current glass'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denGames.coin.stakes[+i] }),
    rpsThrow: () => MD.denGames.purse() < 1 ? ['Aqua is out of money (her purse refills over time)'] : lackCost({ essence: MD.data.denGames.rps.stakes[U.den.rpsStake || 0] }),
    floor2: () => MD.denGames.st().baseball.game ? ['finish the current game'] : MD.den.st().match ? ['finish the match downstairs'] : lackCost({ essence: MD.data.denGames.floor2.entry }),
    denBuy: id => { const it = MD.data.denShop[id], g = it.give; if ((g.equip && MD.equipment.owned(g.equip)) || (g.flag && MD.den.st().bought[g.flag])) return ['already owned'];
      if (g.refill === 'patience' && MD.den.patience() >= MD.data.denConfig.handsPerHour) return ['D\'Arby\'s patience is already full'];
      if (g.refill === 'purse') return !MD.denGames.rpsUnlocked() ? ['reach KonoSuba'] : MD.denGames.purse() >= MD.data.denGames.rps.purse ? ['Aqua\'s purse is already full'] : lackCost({ soulChip: it.cost });
      return lackCost({ soulChip: it.cost }); },
    ascend: id => MD.fate.ascendCheck(id).why,
    shadowPromote: id => MD.shadows.canPromote(id) ? [] : MD.shadows.rank(id) >= MD.shadows.maxRank(id) ? ['the highest rank'] : [MD.shadows.rankCost(id) + ' Shadow Essence'],
    deploy: x => { const [r, z] = x.split('|'), X = MD.expeditions; if (X.slots().length >= X.slotCount()) return ['a free duplicate slot (' + X.slotCount() + ' in use)']; return lackCost(X.deployCost(r, +z)); },
    tpBuild: id => { const b = MD.data.buildings[id]; return MD.tempest.level(id) >= b.max ? ['max level'] : (b.req ? reqsWhy(b.req) : []).concat(lackCost(MD.tempest.cost(id))); },
    dpSign: id => MD.diplomacy.why(id).concat(lackCost(MD.diplomacy.cost(id))),
    lbRecruit: id => MD.labyrinth.masterWhy(id).concat(lackCost({ essence: MD.data.labyrinthMasters[id].cost })),
    tpName: id => { const a = MD.data.allies[id]; return reqsWhy(a.req).concat(lackCost({ essence: a.cost })); },
    tpJoin: () => ['party full (' + MD.tempest.partySize() + ')'],
    towerEvent: id => { const c = MD.state.tower.climb, o = c && c.event && MD.data.towerEvents[c.event.id].options.find(x => x.id === id); return o && o.cost ? lackCost({ essence: MD.tower.optionCost(o) }) : []; },
    tpEvolve: id => MD.tempest.evoWhy(id).concat(lackCost(MD.tempest.evoCost(id))),
    armySend: () => { const o = U.army; return (o.unit ? MD.army.why(o.unit, o.realm, +o.hours) : ['choose a corps']).concat(o.realm ? [] : ['choose a realm']); },
    tpFestival: () => lackCost(MD.tempest.festivalCost()),
    soulBuy: id => { const n = MD.data.soulTree[id]; return MD.prestige.level(id) >= n.max ? ['maxed'] : lackCost({ souls: MD.prestige.cost(id) }); },
    skillEvo: id => MD.abilities.canEvolveSkill(id).why,
    fuse: id => MD.abilities.canFuse(id).why,
    node: tr => { const s = MD.evolution.nodeStatus(tr, MD.evolution.nodes(tr)); return s.why ? [s.why] : []; },
    rank: tr => { const s = MD.evolution.rankStatus(tr); return s.why ? [s.why] : []; },
    branch: x => { const [a, b] = x.split('|'); const br = MD.data.branches[a].find(y => y.id === b); return MD.evolution.branchStatus(a, br).why || []; },
    species: () => { const n = MD.evolution.nextSpecies(); return n ? reqsWhy(n.req).concat(lackCost({ ep: n.cost })) : []; },
    unique: sk => { const n = MD.evolution.nextUnique(sk); return n ? reqsWhy(n.req).concat(lackCost({ ep: n.cost })) : []; },
    respec: () => lackCost({ essence: MD.evolution.respecCost() }),
    resetBranch: () => lackCost({ essence: MD.evolution.branchRespecCost() }),
    cook: () => { const sel = U.kitchen.sel || [], need = {}; if (sel.length < MD.data.kitchenConfig.slots) return ['pick ' + MD.data.kitchenConfig.slots + ' ingredients']; sel.forEach(id => need[id] = (need[id] || 0) + MD.data.kitchenConfig.units); return lackCost(need); },
    cvSend: () => { const CV = MD.caravans, o = PANELS.tempest.cvOrder(), out = []; if (CV.st().list.length >= CV.slots()) out.push('a free caravan slot (' + CV.slots() + ' on the road)'); if (o && o.cargo) { const q = Math.floor(o.qty); if (q > CV.capacity(o.escort)) out.push('at most ' + CV.capacity(o.escort) + ' per caravan'); out.push.apply(out, lackCost({ [o.cargo]: q })); } return out; },
    reroll: () => ['a swap is ready every 30 minutes of play'],
    tech: id => MD.tech.lack(id).concat(jitHint('tech', id)),
    pupBreed: () => { const PU = MD.pups, s = U.pupSel || {}, st = MD.state.pups; if (st.litter) return ['a litter is on the way']; if (PU.room() < 1) return ['room in the kennel (' + MD.data.pupConfig.kennel + ')']; if (s.b === '' || s.b == null) return ['pick a partner']; if (+s.a === +s.b) return ['two different parents']; return lackCost(PU.cost()); }
  };
  /** Text for a disabled `data-can` button: "Missing: …" (or ''). */
  U.lackText = el => {
    if (!el || !el.dataset.can || !el.disabled) return '';
    const i = el.dataset.can.indexOf(':'), kind = i < 0 ? el.dataset.can : el.dataset.can.slice(0, i), id = i < 0 ? '' : el.dataset.can.slice(i + 1);
    const fn = LACK[kind]; if (!fn) return '';
    let w; try { w = fn(id) || []; } catch (e) { return ''; }
    return w.length ? 'Missing: ' + w.join(' · ') : '';
  };

  /* ======================================================================
     Actions (click) and changes (select/input)
     ====================================================================== */
  const ACTIONS = {
    tab: d => U.setTab(d.tab),
    saveNow: () => { MD.saveManager.save(); MD.loop.resetSaveTimer(); },
    cast: d => { const id = MD.state.loadout[+d.slot]; if (id) MD.combat.cast(id, true); },
    castStand: () => { if (MD.state.stand) MD.combat.cast(MD.state.stand, true); },
    castHero: () => { if (MD.heroX.slotted()) MD.combat.cast(MD.state.hero, true); },
    equipHero: d => { MD.heroX.equip(d.id); U.markDirty('abilities', 'combat'); },
    castArm: () => { MD.ultrakill.castArm(); },
    equipArm: d => { MD.ultrakill.equipArm(d.id); U.markDirty('abilities', 'combat'); },
    unequipArm: () => { MD.ultrakill.unequipArm(); U.markDirty('abilities', 'combat'); },
    armView: () => { U.abView = 'arsenal'; U.setTab('abilities'); U.markDirty('abilities'); },
    ukVariant: d => { if (!MD.ultrakill.setVariant(d.id, d.v)) U.toast(MD.ultrakill.canSwitch(d.id) ? 'Variant switch on cooldown.' : 'Outside Hell your weapons stay in their last variant until you beat Minos Prime.', 'warn'); U.markDirty('abilities', 'combat'); },
    ukBuy: d => { MD.ultrakill.buy(d.id, d.v); U.markDirty('abilities', 'inventory'); },
    ukStrip: () => { MD.state.settings.ukStripHide = true; U.markDirty('combat'); },
    ukFish: () => { MD.ultrakill.fish(); },
    ukCook: () => { MD.ultrakill.cook(); },
    ukEat: () => { MD.ultrakill.eat(); },
    ukAutoFish: () => { MD.ultrakill.toggleAutoFish(); },
    ukTerminal: d => { U.ukEntry = U.ukEntry === d.id ? null : d.id; U.markDirty('abilities'); },
    unequipHero: () => { MD.heroX.unequip(); U.markDirty('abilities', 'combat'); },
    equipStand: d => MD.abilities.equipStand(d.id),
    summonServant: d => MD.fate.summon(d.id),
    kaleidoInstall: d => { MD.fate.install(d.id || null); U.markDirty('abilities'); },
    dismissServant: () => MD.fate.dismiss(),
    releaseNP: () => MD.fate.releaseNP(true),
    commandSeal: () => MD.fate.useSeal(),
    unequipStand: () => MD.abilities.unequipStand(),
    focus: () => { if (CAN.focus()) MD.combat.focus(); },
    absorbCorpse: () => { if (MD.combat.absorbCorpse()) U.markDirty('combat'); },
    attack: () => { MD.combat.attack(); },
    toggleAutoAttack: () => { MD.state.combat.autoAttack = !MD.combat.autoAttack(); MD.log('Auto-attack ' + (MD.combat.autoAttack() ? 'on.' : 'off — press Attack (A) to swing.'), 'info'); U.markDirty('combat'); },
    boss: () => { MD.combat.challengeBoss(); U.markDirty('combat'); },
    toggleAbsorb: () => MD.predator.toggleAuto(),
    toggleAutoAdvance: () => { MD.state.combat.autoAdvance = !MD.state.combat.autoAdvance; U.markDirty('combat'); },
    toggleAutoBoss: () => { MD.state.combat.autoBoss = !MD.state.combat.autoBoss; U.markDirty('combat'); },
    buyUpgrade: d => MD.resources.buyUpgrade(d.id),
    buyUpgradeN: d => { const n = MD.resources.buyUpgradeMany(d.id, d.n === 'max' ? Infinity : +d.n || 1); if (n > 1) U.toast(MD.data.upgrades[d.id].name + ': +' + n + ' levels.', 'good'); },
    levelAbility: d => MD.abilities.levelUp(d.id),
    equip: d => { if (!MD.abilities.equip(d.id)) { const n = MD.state.loadout.length, w = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n); U.toast((n === 1 ? 'Your only slot is' : 'All ' + w + ' slots are') + ' full. Unequip an ability first.', 'warn'); } },
    unequip: d => MD.abilities.unequip(d.id),
    toggleAuto: d => MD.abilities.toggleAutoCast(d.id),
    research: d => MD.sage.start(d.id),
    cancelResearch: d => {
      if (MD.state.sage.research.queue.indexOf(d.id) >= 0) { MD.sage.cancel(d.id); return; }
      U.modal({
        title: 'Cancel research?', html: '<p>You will recover <b>50%</b> of the Research Data spent on <b>' + esc(MD.data.research[d.id].name) + '</b>. Progress is lost.</p>',
        buttons: [{ label: 'Keep researching' }, { label: 'Cancel research', cls: 'danger', onClick: () => { MD.sage.cancel(d.id); } }]
      });
    },
    chooseBranch: d => {
      const b = MD.data.branches[d.id].find(x => x.id === d.branch), first = !MD.evolution.ownedBranches(d.id).length, cost = MD.evolution.branchCost(d.id, b);
      const other = MD.data.branches[d.id].filter(x => x.id !== d.branch).map(x => x.name).join(', ');
      U.modal({
        title: (first ? 'Evolve ' : 'Unlock second form of ') + MD.data.abilities[d.id].name + '?',
        html: '<p><b>' + esc(b.name) + '</b>: ' + esc(b.desc) + '</p><p>Costs <b>' + cost + ' EP</b>.' + (first ? ' ' + esc(other) + ' can be unlocked later as a second form (mastery 10, or free with Raphael).' : (MD.data.stackableBranches.indexOf(d.id) >= 0 ? ' Both forms will apply at once.' : ' You can then switch between the two as modes.')) + '</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.chooseBranch(d.id, d.branch); } }]
      });
    },
    resetBranch: d => U.modal({
      title: 'Revert ' + MD.abilities.displayName(d.id) + '?',
      html: '<p>Return to the base ability, removing all its evolved forms, and refund <b>' + (MD.state.evolution.branchSpent[d.id] || 0) + ' EP</b>. Costs <b>◆ ' + fmt(MD.evolution.branchRespecCost()) + '</b> Essence; the price rises 50% after each revert.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Revert', cls: 'danger', onClick: () => { MD.evolution.resetBranch(d.id); } }]
    }),
    evolveSpecies: () => {
      const n = MD.evolution.nextSpecies();
      U.modal({
        title: 'Evolve into ' + n.name + '?', html: '<p>' + esc(n.desc) + '</p><ul>' + (n.unlocks || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>Costs <b>' + n.cost + ' EP</b>. Species evolution is permanent (prestige will revisit it).</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.evolveSpecies(); } }]
      });
    },
    evolveUnique: d => {
      const n = MD.evolution.nextUnique(d.skill);
      U.modal({
        title: MD.evolution.uniqueName(d.skill) + ' → ' + n.name, html: '<p class="sage-voice">' + esc(n.title) + '</p><ul>' + n.effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>Costs <b>' + n.cost + ' EP</b>. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.evolveUnique(d.skill); } }]
      });
    },
    buyNode: d => MD.evolution.buyNode(d.track),
    buyRank: d => MD.evolution.buyRank(d.track),
    setPath: d => MD.evolution.setPath(d.slot, d.track || null),
    evolveSkill: d => {
      const ev = MD.abilities.evolutionFor(d.id); if (!ev) return;
      U.modal({ title: 'Evolve ' + MD.abilities.view(d.id).name + ' into ' + ev.name + '?', html: '<p>' + esc(ev.description) + '</p><p>Costs <b>' + ev.ep + ' EP</b>. The skill is replaced; its level and mastery start over and it can be upgraded again. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.abilities.evolveSkill(d.id); } }] });
    },
    fuseSkill: d => {
      const f = MD.data.skillFusions[d.id], c = MD.abilities.canFuse(d.id);
      if (!c.ok) { U.toast('Needs: ' + c.why.join(' · '), 'warn'); return; }
      U.modal({ title: 'Fuse into ' + MD.data.abilities[d.id].name + '?', html: '<p>' + esc(MD.data.abilities[d.id].description) + '</p><p>' + f.inputs.map(i => '<b>' + esc(MD.abilities.view(i.id).name) + '</b>').join(' + ') + ' merge into the new skill: they disappear from your list but keep their effects. Costs <b>' + f.ep + ' EP</b>. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Fuse', cls: 'primary', onClick: () => { MD.abilities.fuse(d.id); } }] });
    },
    setMode: d => { if (!MD.evolution.setMode(d.id, d.branch)) U.toast('Mode switch on cooldown.', 'warn'); },
    cycleMode: d => { if (!MD.evolution.cycleMode(d.id)) U.toast('Mode switch on cooldown.', 'warn'); },
    toggleAutoModes: () => { MD.state.automation.autoModes = !MD.state.automation.autoModes; U.markDirty('evolution', 'abilities'); },
    respecTrack: d => U.modal({
      title: 'Respec ' + MD.data.archetypes[d.track].name + '?',
      html: '<p>Removes all ' + MD.evolution.nodes(d.track) + ' nodes in this track and refunds their EP. Other tracks are untouched.</p><p>Costs <b>◆ ' + fmt(MD.evolution.respecCost()) + '</b> Essence; each respec triples the next price.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Respec', cls: 'danger', onClick: () => { MD.evolution.respec(d.track); } }]
    }),
    toggleAutoBuy: d => MD.automation.toggleBuy(d.id),
    equipGear: d => MD.equipment.equip(d.id),
    unequipGear: d => MD.equipment.unequip(d.id),
    upgradeGear: d => MD.equipment.upgrade(d.id),
    analyseGear: d => MD.equipment.analyse(d.id),
    absorbGear: d => U.modal({
      title: 'Absorb ' + MD.data.equipment[d.id].name + '?',
      html: '<p>' + esc(MD.equipment.absorbText(d.id)) + '.</p><p><b>The item is destroyed.</b> You keep the imprint forever instead of wearing it. Get the item again and absorb it again to raise the imprint (up to Lv ' + MD.equipment.IMPRINT_MAX + ').</p>' +
        '<p class="dim">Imprints that count: ' + Math.min(MD.equipment.activeImprints().length, MD.equipment.imprintCap()) + ' / ' + MD.equipment.imprintCap() + ' (Stomach Expansion and Predator\'s evolutions raise this; the strongest count first).</p>',
      buttons: [{ label: 'Keep the item' }, { label: 'Absorb', cls: 'danger', onClick: () => { if (MD.equipment.absorb(d.id)) U.markDirty('inventory', 'abilities', 'overview'); } }]
    }),
    craft2: d => {
      if (!MD.equipment.canCraft(d.id)) { if (!d.supplied) U.supplyThen('craft2', d.id, 'craft', () => ACTIONS.craft2(Object.assign({}, d, { supplied: true }))); return; }
      const rec = MD.data.recipes[d.id];
      if (rec && rec.out.equip && MD.forge.handMode() && !d.forged) {
        if (!MD.equipment.canCraft(d.id)) return;
        U.forge(rec.out.equip, 'Kaijin\'s Forge — ' + MD.data.equipment[rec.out.equip].name, f => ACTIONS.craft2(Object.assign({}, d, { forged: true, forge: f })));
        return;
      }
      const r = MD.equipment.craft(d.id, d.forge || null); if (!r) return;
      if (r.kind === 'item') { U.toast('Crafted ' + r.n + '× <b>' + esc(MD.data.items[r.id].name) + '</b> (you have ' + MD.resources.itemCount(r.id) + ').', 'level'); return; }
      U.gearResult(r, 'Craft again · ' + costText(MD.equipment.costOf(d.id)), () => MD.equipment.canCraft(d.id), () => ACTIONS.craft2({ id: d.id }));
    },
    reforgeGear: d => {
      if (MD.forge.handMode() && !d.forged) {
        if (!MD.equipment.canReforge(d.id)) { U.toast('Not enough raid materials.', 'warn'); return; }
        U.forge(d.id, 'Reforge — ' + MD.data.equipment[d.id].name, f => ACTIONS.reforgeGear({ id: d.id, forged: true, forge: f }));
        return;
      }
      const r = MD.equipment.reforge(d.id, d.forge || null); if (!r) { U.toast('Not enough raid materials.', 'warn'); return; }
      U.gearResult(r, 'Reforge again · ' + costText(MD.equipment.reforgeCost(d.id)), () => MD.equipment.canReforge(d.id), () => ACTIONS.reforgeGear({ id: d.id }));
    },
    abCls: d => { U.abf.cls = d.v; U.markDirty('abilities'); },
    abKind: d => { U.abf.kind = d.v; U.markDirty('abilities'); },
    resSelect: d => { U.rsel = d.id; U.markDirty('sage'); },
    resMode: d => { U.rmode = d.v; U.markDirty('sage'); },
    resZoom: d => { const a = $('.tree-map'); if (a) U.scrollMemo.tree = null;
      const fit = a ? Math.min(a.clientWidth, a.clientHeight) / PANELS.sage.treeLayout().size : 0.4;
      U.czoom = Math.max(0.3, Math.min(1.4, d.v === 'fit' ? fit : U.czoom + (d.v === 'in' ? 0.15 : -0.15))); U.markDirty('sage'); },
    resFilter: d => { U.rf = d.v; U.markDirty('sage'); },
    abView: d => { U.abView = d.v; U.markDirty('abilities'); },
    huntPick: () => {
      const C = MD.combat, z = C.zone(), cur = C.huntTarget(z), E = MD.data.enemies, seen = new Set();
      const rows = z.pool.filter(p => !seen.has(p.enemy) && seen.add(p.enemy)).map(p => { const d = E[p.enemy], ok = C.huntable(z, p.enemy), met = (MD.state.stats.killsBy[p.enemy] || 0) > 0 || MD.sage.analysis(p.enemy) > 0;
        const why = !met ? 'not met yet' : d.boss ? 'a boss' : d.traits.flee ? 'flees' : '';
        return '<button class="btn hunt-opt' + (cur === p.enemy ? ' primary' : '') + '" data-action="huntSet" data-id="' + p.enemy + '"' + (ok ? '' : ' disabled') + '>' + (met ? MD.codes.icon(d) + ' ' + esc(d.name) : '❔ ???') + (why ? ' <span class="dim">· ' + why + '</span>' : '') + (cur === p.enemy ? ' <span class="chip weak">hunting</span>' : '') + '</button>'; }).join('');
      U.modal({ title: '🎯 Hunt in ' + esc(z.name), html: '<p class="muted" style="margin-top:0">About <b>' + Math.round(C.huntShare() * 100) + '%</b> of encounters here become the enemy you choose; the rest stay as usual. ' + (C.huntShare() > 0.7 ? 'Ranga\'s nose helps.' : 'Ranga in your party, or a pack pup with Keen Nose: 85%.') + ' Offline time follows your hunt too. Each zone remembers its own choice.</p><div class="stack hunt-list">' + rows + '</div>',
        buttons: [{ label: 'Close' }].concat(cur ? [{ label: 'Stop hunting', cls: 'ghost', onClick: () => { C.setHunt(null); U.markDirty('combat'); } }] : []) });
    },
    huntSet: d => { if (MD.combat.setHunt(d.id)) { U.closeModal(); U.toast('🎯 Hunting ' + esc(MD.data.enemies[d.id].name) + ' in ' + esc(MD.combat.zone().name) + '.', 'good'); U.markDirty('combat'); } },
    pfpPick: () => {
      const AV = MD.avatars, D = MD.data.avatars, a = AV.st();
      const cells = Object.keys(D).filter(id => !AV.hidden(id) || AV.earned(id)).map(id => { const e = D[id], got = AV.earned(id), on = a.kind === 'emblem' && a.id === id, b = e.realm ? AV.bossOf(e.realm) : null;
        const how = e.mastered ? (got ? esc(MD.data.abilities[e.mastered].name) + ', fully mastered' : MD.abilities.owned(e.mastered) ? 'Master ' + esc(MD.data.abilities[e.mastered].name) + ' fully (' + MD.abilities.masteryLevel(e.mastered) + '/10)' : 'An invincible player\'s secret') : e.ability ? (got ? esc(MD.data.abilities[e.ability].name) : 'A secret of the far side of the Moon') : e.den ? 'Soul Chip counter' : !e.realm ? 'Default' : esc(MD.data.realms[e.realm].name) + (b ? ' · ' + (got ? esc(MD.data.enemies[b.boss].name) : 'defeat its boss') : '');
        return '<button class="pfp-cell' + (on ? ' on' : '') + (got ? '' : ' locked') + '"' + (got ? ' data-action="pfpSet" data-id="' + id + '"' : ' disabled') + '><img class="px" src="' + esc(AV.url(id)) + '" alt=""><b>' + (got ? esc(e.name) : '???') + '</b><span class="q">' + how + '</span></button>'; });
      const secret = Object.keys(D).filter(id => AV.hidden(id) && !AV.earned(id)).length;
      U.modal({ title: '🖼 Profile picture (experimental)', html: '<p class="muted" style="margin-top:0">Pixel emblems you earn by defeating each realm\'s boss — or upload any picture. An uploaded picture is shrunk to 128×128 and stays in your save on this device (and in your own exports / Google Drive copy); it is never sent anywhere else.</p>' +
        '<div class="pfp-grid">' + cells.join('') + (secret ? '<div class="pfp-cell locked"><img class="px" src="' + esc(AV.url('slime')) + '" alt=""><b>???</b><span class="q">' + secret + ' secret' + (secret > 1 ? 's' : '') + '</span></div>' : '') + '</div>' +
        '<div class="pfp-upl">' + (a.data ? '<img class="pfp" src="' + esc(a.data) + '" alt="">' : '<div class="pfp pfp-empty">＋</div>') + '<div style="flex:1"><b>Your own picture</b><div class="muted" style="font-size:13px">PNG, JPG, GIF or WebP · shrunk to 128×128 · stays on your device</div></div>' +
        (a.data && a.kind !== 'upload' ? '<button class="btn sm" data-action="pfpUseUpload">Use it</button>' : '') + (a.data ? '<button class="btn sm ghost" data-action="pfpClear">Remove</button>' : '') +
        '<label class="btn sm">Upload…<input type="file" accept="image/*" data-change="pfpFile" hidden></label></div>', buttons: [{ label: 'Close' }] });
    },
    pfpSet: d => { if (MD.avatars.choose(d.id)) { U.closeModal(); ACTIONS.pfpPick(); } },
    pfpUseUpload: () => { const a = MD.avatars.st(); if (a.data) { a.kind = 'upload'; MD.bus.emit('avatar:changed'); U.closeModal(); ACTIONS.pfpPick(); } },
    pfpClear: () => { MD.avatars.clearUpload(); U.closeModal(); ACTIONS.pfpPick(); },
    srPath: () => {
      const SR = MD.starrail, P = MD.data.starrailConfig.paths, cur = SR.path();
      const row = id => { const p = P[id], open = SR.pathOpen(id), from = p.from && MD.data.raids[p.from];
        return '<div class="row" style="gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>' + p.icon + ' <b>' + esc(p.name) + '</b> <span class="dim">· ' + esc(p.aeon) + '</span><br><span class="dim" style="font-size:12.5px">' + esc(open ? p.text : 'Lit by the raid ' + (from ? from.name : '?') + '.') + '</span></span>' +
          (open ? '<button class="btn sm' + (cur === id ? ' primary' : ' ghost') + '" data-action="srWalk" data-id="' + id + '">' + (cur === id ? '✓ Walking' : 'Walk') + '</button>' : '<span class="chip">🔒</span>') + '</div>'; };
      U.modal({ title: '✦ The Paths', html: '<p class="muted" style="margin-top:0">Walk one Path at a time; its Aeon\'s blessing follows you into every world.' + (SR.godMode() ? ' God Mode on the Path of Elation: ' + esc(MD.data.starrailConfig.ahaFavourite.text) + '.' : '') + '</p>' +
        '<div style="max-height:55vh;overflow:auto">' + Object.keys(P).map(row).join('') + '</div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-action="srWalk" data-id="">Walk no Path</button></div>', buttons: [{ label: 'Close' }] });
    },
    srWalk: d => { if (MD.starrail.walk(d.id || null)) { U.closeModal(); ACTIONS.srPath(); U.markDirty('combat', 'overview'); } },
    alchemyPick: () => {
      const AL = MD.alchemy, a = MD.state.alchemy, I = MD.data.items, lock = a.locked || {}, cur = AL.stone() ? null : AL.material();
      const own = Object.keys(MD.data.tradeGoods).filter(k => AL.payable(k) && MD.resources.itemCount(k) > 0).sort((x, y) => MD.resources.itemCount(y) - MD.resources.itemCount(x));
      const row = k => '<div class="row" style="gap:8px;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--line)"><span>' + I[k].icon + ' ' + esc(I[k].name) + ' <span class="dim mono">' + fmt(MD.resources.itemCount(k)) + '</span>' + (k === cur ? ' <span class="chip">pays next</span>' : '') + '</span><span class="row" style="gap:6px">' +
        '<button class="btn sm' + (a.pick === k ? ' primary' : ' ghost') + '" data-action="alchemySet" data-id="' + k + '">' + (a.pick === k ? '✓ Your choice' : 'Pay with this') + '</button>' +
        '<button class="btn sm ghost" data-action="alchemyLock" data-id="' + k + '" data-tip="' + (lock[k] ? 'Locked: the automatic choice never uses it' : 'Lock it: the automatic choice will leave it alone') + '">' + (lock[k] ? '🔒' : '🔓') + '</button></span></div>';
      U.modal({ title: '⚗ Equivalent Exchange: what pays?', html: '<p class="muted" style="margin-top:0">In Fullmetal Alchemist every skill is paid in materials, 1 unit per 10 mana. <b>Automatic</b> pays with your most plentiful material that is not locked. <b>Your choice</b> pays first while it lasts, then the automatic choice takes over. Deer Crackers, Coffee Jelly, Strawberry Milk, potions, Manatite, Tarot Cards, Arrow Fragments, Grail Shards and Soul Chips are never used.' + (AL.stone() ? ' <b>The Philosopher\'s Stone is equipped: it pays for everything.</b>' : '') + '</p>' +
        '<div class="row" style="gap:8px;margin-bottom:8px"><button class="btn sm' + (!a.pick ? ' primary' : ' ghost') + '" data-action="alchemySet" data-id="">' + (!a.pick ? '✓ ' : '') + 'Automatic (most plentiful)</button></div>' +
        '<div style="max-height:50vh;overflow:auto">' + (own.map(row).join('') || '<p class="muted">You have no material that can pay.</p>') + '</div>', buttons: [{ label: 'Close' }] });
    },
    alchemySet: d => { if (MD.alchemy.setPick(d.id || '')) { U.closeModal(); ACTIONS.alchemyPick(); } },
    alchemyLock: d => { if (MD.alchemy.toggleLock(d.id)) { U.closeModal(); ACTIONS.alchemyPick(); } },
    dupHuntPick: d => {
      const X = MD.expeditions, x = X.slots()[+d.i]; if (!x) return;
      const C = MD.combat, z = MD.data.realms[x.realm].zones[X.idx(x)], cur = X.hunt(x), E = MD.data.enemies, seen = new Set();
      const rows = z.pool.filter(p => !seen.has(p.enemy) && seen.add(p.enemy)).map(p => { const e = E[p.enemy], ok = C.huntable(z, p.enemy), met = (MD.state.stats.killsBy[p.enemy] || 0) > 0 || MD.sage.analysis(p.enemy) > 0;
        const why = !met ? 'not met yet' : e.boss ? 'a boss' : e.traits.flee ? 'flees' : '';
        return '<button class="btn hunt-opt' + (cur === p.enemy ? ' primary' : '') + '" data-action="dupHuntSet" data-i="' + d.i + '" data-id="' + p.enemy + '"' + (ok ? '' : ' disabled') + '>' + (met ? MD.codes.icon(e) + ' ' + esc(e.name) : '❔ ???') + (why ? ' <span class="dim">· ' + why + '</span>' : '') + '</button>'; }).join('');
      U.modal({ title: '🎯 Duplicate hunt in ' + esc(z.name), html: '<p class="muted" style="margin-top:0">About <b>' + Math.round(C.huntShare() * 100) + '%</b> of this duplicate\'s encounters become the enemy you choose — for its materials and skills. Great Sage recalculates its earnings and risk for the new mix.</p><div class="hunt-list">' + rows + '</div>',
        buttons: [{ label: 'Close' }].concat(cur ? [{ label: 'Stop hunting', cls: 'ghost', onClick: () => { X.setHunt(+d.i, null); U.markDirty('duplicates'); } }] : []) });
    },
    dupHuntSet: d => { if (MD.expeditions.setHunt(+d.i, d.id)) { U.closeModal(); U.toast('🎯 The duplicate hunts ' + esc(MD.data.enemies[d.id].name) + '.', 'good'); U.markDirty('duplicates'); } },
    realmChip: d => { const fn = CHANGES[d.target]; if (fn) fn(d.v); },
    achView: d => { U.achView = d.v; U.markDirty('achievements'); },
    presetSave: () => { if (MD.presets.save()) U.toast('Current setup saved as a preset.', 'good'); else U.toast('All ' + MD.presets.MAX + ' preset places are used — overwrite or delete one.', 'warn'); },
    presetApply: d => { const r = MD.presets.apply(+d.i); if (!r.ok) return; const p = MD.presets.list()[+d.i];
      U.toast('Preset “' + esc(p.name) + '” applied.' + (r.missing.length ? ' Not available: ' + esc(r.missing.join(', ')) + '.' : ''), r.missing.length ? 'warn' : 'good'); },
    presetOverwrite: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Overwrite “' + esc(p.name) + '”?', html: '<p>The preset is replaced by your current abilities, Stand, Hero, Servant and gear.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Overwrite', cls: 'primary', onClick: () => { MD.presets.save(p.name, +d.i); U.toast('Preset updated.', 'good'); } }] }); },
    presetRename: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Rename preset', html: '<input class="btn" style="text-align:left;width:100%" id="preset-name" maxlength="24" value="' + esc(p.name) + '">',
      buttons: [{ label: 'Cancel' }, { label: 'Rename', cls: 'primary', onClick: m => { const v = (m && m.querySelector ? m.querySelector('#preset-name') : document.getElementById('preset-name')).value; MD.presets.rename(+d.i, v); } }] }); },
    presetDelete: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Delete “' + esc(p.name) + '”?', html: '<p>Only the preset is deleted; your current setup does not change.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Delete', cls: 'danger', onClick: () => MD.presets.remove(+d.i) }] }); },
    notifyToggle: () => { const se = MD.state.settings;
      if (se.notify) { se.notify = false; U.markDirty('settings'); return; }
      if (!MD.notify.supported()) { U.toast('This browser does not offer notifications here (a page opened from a file usually cannot).', 'warn'); return; }
      MD.notify.request().then(perm => { if (perm === 'granted') { se.notify = true; U.toast('Notifications on: you hear from Great Sage when long timers finish while the game is in the background.', 'good'); } else U.toast('Notifications are blocked for this page. Allow them in the browser\'s site settings, then try again.', 'warn'); U.markDirty('settings'); }); },
    notifyTest: () => { if (!MD.notify.test()) U.toast('Could not show a notification (permission missing or not supported here).', 'warn'); },
    pupBreed: () => { const s = U.pupSel || {}; if (MD.pups.breed(s.a, s.b)) { U.pupSel.b = ''; U.markDirty('tempest'); } },
    pupPack: d => { MD.pups.togglePack(d.id); U.markDirty('tempest', 'combat'); },
    pupRelease: d => { const p = MD.pups.get(d.id); if (!p) return; U.modal({ title: 'Release ' + esc(p.name) + '?', html: '<p>' + esc(p.name) + ' (level ' + p.level + ') will join a wild pack. This cannot be undone.</p>', buttons: [{ label: 'Keep' }, { label: 'Release', cls: 'danger', onClick: () => { MD.pups.release(d.id); U.markDirty('tempest'); } }] }); },
    loopStart: d => { if (MD.loops.start(d.id)) U.markDirty('raids'); },
    loopChoose: d => { const r = MD.loops.choose(d.i); if (r && r.solved) U.modal({ title: '⟲ ' + esc(MD.data.loopScenarios[d.sid].name), html: '<p>Solved after <b>' + r.deaths + '</b> death' + (r.deaths === 1 ? '' : 's') + ': <b>' + '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) + '</b>' + (r.first ? ' — first solve rewards collected.' : '.') + '</p>', buttons: [{ label: 'Onward', cls: 'primary' }] }); U.markDirty('raids'); },
    loopAbandon: () => { MD.loops.abandon(); U.markDirty('raids'); },
    gwAuto: d => { const a = MD.grailWar.auto(); a[d.k] = !a[d.k]; if (d.k === 'enter') a.warned = -1; U.markDirty('raids'); },
    resView: d => { U.resView = d.v; U.markDirty('sage'); },
    techStart: d => { const go = () => { if (MD.tech.start(d.id)) U.markDirty('sage'); }; if (MD.tech.canStart(d.id)) go(); else U.supplyThen('tech', d.id, 'build', go); },
    upView: d => { U.upView = d.v; U.markDirty('upgrades'); },
    upRealm: d => { U.upRealm = d.v; U.markDirty('upgrades'); },
    rqView: d => { U.rqView = d.v; U.markDirty('raids'); },
    fpsPlay: d => { if (MD.fpsView) MD.fpsView.open(+d.i || 0); },
    dashPlay: () => { if (MD.dashView) MD.dashView.open('code'); },
    srStart: () => { if (MD.simrun.start(U.srLevel || MD.simrun.maxLevel())) U.setTab('combat'); },
    srPick: d => { MD.simrun.choose(d.id); },
    srLeave: () => { MD.simrun.leave(); },
    // Great Sage's Card Table (v1.103.0)
    cardView: d => { U.cardView = d.v; U.markDirty('raids'); },
    cardDuel: d => { if (!MD.cards.duelStart(d.id)) U.toast('Finish the game on the table first.', 'warn'); },
    cardConquest: d => { U.cq.sel = null; if (!MD.cards.conquestStart(d.id)) U.toast('Finish the game on the table first.', 'warn'); },
    cardPlay: d => { MD.cards.play(+d.i); },
    cardForfeit: () => { MD.cards.forfeit(); },
    cardClose: () => { MD.cards.close(); U.cq.sel = null; },
    draftStart: () => { MD.cards.draftStart(); },
    draftPick: d => { MD.cards.draftPick(+d.i); },
    draftDevour: d => { MD.cards.draftDevour(+d.i); },
    cqSel: d => { U.cq.sel = U.cq.sel === +d.i ? null : +d.i; U.markDirty('raids'); },
    cqPlace: d => { if (U.cq.sel != null && MD.cards.conquestPlace(U.cq.sel, +d.i)) U.cq.sel = null; },
    hlStart: d => { MD.cards.hlStart(+d.i); },
    hlGuess: d => { MD.cards.hlGuess(d.v); },
    hlCash: () => { MD.cards.hlCash(); },
    bjStart: d => { MD.cards.bjStart(+d.i); },
    bjHit: () => { MD.cards.bjHit(); },
    bjStand: () => { MD.cards.bjStand(); },
    deckAuto: () => { MD.cards.setAuto(!MD.cards.st().auto); },
    deckAdd: d => { MD.cards.addToDeck(d.id); },
    deckRemove: d => { MD.cards.removeFromDeck(d.id); },
    cardBack: d => { MD.cards.setBack(d.id); },
    // Style features (v1.105.0)
    exploitStart: () => { MD.styles.exploitStart(); U.markDirty('combat'); },
    exploitPress: d => { MD.styles.exploitPress(d.v); },
    takeMask: d => { MD.styles.takeMask(d.id); },
    // The System (v1.104.0)
    sysAwaken: () => U.sysOffer(),
    sysAssign: d => { MD.system.assign(d.id, d.v === 'all' ? MD.system.st().points : +d.v || 1); },
    sysRespec: () => U.modal({ title: '⬛ Reset your stats?', html: '<p>Every point you placed comes back to spend again. Free once per day.</p>', buttons: [{ label: 'Keep them' }, { label: 'Reset', cls: 'primary', onClick: () => { MD.system.respec(); } }] }),
    sysPenalty: () => { if (!MD.system.penaltyStart()) U.toast('Enter the Penalty Zone from an ordinary zone fight (not a raid, dungeon, the Tower or the Grail War).', 'warn'); else U.setTab('combat'); },
    sysJobStart: () => { if (MD.system.jobStart()) { const i = MD.system.jobZoneIndex(); if (MD.state.realm.current === 'sololeveling' && i >= 0 && MD.combat.zoneOpen(i)) MD.combat.selectZone(i); } },
    sysJobCancel: () => MD.system.jobCancel(),
    sysJob: d => { const S = MD.system.st(), free = S.jobReady || d.id === 'monarch';
      if (free) { MD.system.chooseJob(d.id); return; }
      U.modal({ title: '⬛ Change your job?', html: '<p>Changing to <b>' + esc(MD.data.systemJobs[d.id].name) + '</b> costs ◆ ' + fmt(MD.system.changeCost()) + ' (about an hour of Essence income).</p>',
        buttons: [{ label: 'Cancel' }, { label: 'Change', cls: 'primary', onClick: () => { if (!MD.system.chooseJob(d.id)) U.toast('Not enough Essence.', 'warn'); } }] }); },
    sysTitle: d => { MD.system.setTitle(d.id || null); },
    raidRealm: d => { U.raidRealm = d.v; U.markDirty('raids'); },
    rfPath: d => { MD.rareFinds.setPath(d.id); U.markDirty('inventory'); },
    rfSkill: () => { U.abView = 'abilities'; U.setTab('abilities'); U.markDirty('abilities'); },
    rfEat: d => { MD.rareFinds.eat(d.id, d.n === 'all' ? Infinity : Number(d.n) || 1); U.markDirty('inventory'); },
    rfWish: d => { const out = MD.rareFinds.wish(d.id); if (out) U.modal({ title: '🐉 Shenron', html: '<p>' + esc(out) + '</p>', buttons: [{ label: 'OK', cls: 'primary' }] }); U.markDirty('inventory'); },
    rfIsekai: () => {
      U.modal({ title: '🚚 Get Isekai\'d?', html: '<p>Truck-kun ends this life right now, even without the True Demon Lord evolution. You gain <b>' + Math.floor(MD.prestige.preview().total * MD.rareFinds.soulMult()) + ' Souls</b> (×' + MD.rareFinds.soulMult().toFixed(2) + '). It is a reincarnation in every other way. The Bumper is used up.</p><p>Type <b>HONK</b> to confirm.</p><input class="btn" style="text-align:left;width:100%" id="honk-word" autocomplete="off"><p class="c-bad" id="honk-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not yet' }, { label: 'Get Isekai\'d', cls: 'danger', onClick: m => {
          if (m.querySelector('#honk-word').value.trim().toUpperCase() !== 'HONK') { m.querySelector('#honk-err').textContent = 'Type HONK to confirm.'; return false; }
          if (MD.rareFinds.isekai() === false) { m.querySelector('#honk-err').textContent = 'Not possible right now.'; return false; }
          U.setTab('combat');
        } }] });
    },
    invView: d => { U.inv.view = d.v; U.inv.slot = 'all'; U.markDirty('inventory'); },
    invSlot: d => { U.inv.slot = d.v; U.markDirty('inventory'); },
    invCraftable: () => { U.inv.craftable = !U.inv.craftable; U.markDirty('inventory'); },
    claimQuest: d => MD.guild.claim(+d.i),
    rerollQuest: d => MD.guild.reroll(+d.i),
    toggleAutoKeys: () => { MD.state.automation.autoKeys = MD.state.automation.autoKeys === false; U.markDirty('raids'); },
    deployDup: d => { if (!MD.expeditions.deploy(d.realm, +d.zone)) U.toast('Cannot deploy there right now.', 'warn'); },
    recallDup: d => MD.expeditions.recall(+d.i),
    travelRealm: d => { MD.realms.travel(d.id); U.setTab('combat'); },
    pierce: d => {
      const i = +d.i, t = MD.data.arrowConfig.resolve[i], req = MD.arrow.requiemReady(i);
      const go = () => {
        const r = MD.arrow.pierce(i); if (!r) return;
        U.markDirty('abilities', 'combat');
        const nm = r.stand ? MD.abilities.displayName(r.stand) : '';
        U.modal({ title: r.ok ? (r.requiem ? '✨ Gold Experience Requiem' : '🏹 Awakening') : '🏹 Rejected',
          html: !r.ok ? '<p>The Arrow pierces you — and rejects you. You survive, barely.</p><p class="c-warn">For ' + r.minutes + ' minutes you deal ' + Math.round(-MD.data.arrowConfig.rejectDmg * 100) + '% less damage and cannot try again.</p><p class="dim">Each rejection brings you closer: after ' + MD.data.arrowConfig.pity + ' in a row, the next piercing always awakens something.</p>'
            : r.requiem ? '<p>The Arrow chooses Gold Experience. It transcends into <b>Gold Experience Requiem</b>: every action against you returns to zero.</p>'
            : r.isNew ? '<p>Something stands behind you. A new Stand: <b>「' + esc(nm) + '」</b>.</p><p class="dim">' + esc(MD.data.abilities[r.stand].description) + '</p>'
            : '<p><b>「' + esc(nm) + '」</b> answers the Arrow again and grows stronger (+' + MD.data.arrowConfig.dupMastery + ' mastery).</p>',
          buttons: r.ok && r.isNew ? [{ label: 'Later' }, { label: 'Summon it', cls: 'primary', onClick: () => { MD.abilities.equipStand(r.stand); } }] : [{ label: 'OK', cls: 'primary' }] });
      };
      U.modal({ title: '🏹 Pierce yourself — ' + t.name, html: '<p>Cost: 🏹 ' + t.fragments + ' Arrow Fragments, ◆ ' + fmt(t.essence) + ' Essence. Chance: <b>' + Math.round(MD.arrow.chance(i) * 100) + '%</b>.</p>' +
        (req ? '<p class="c-good"><b>Gold Experience is summoned and fully mastered: if the Arrow accepts you, it becomes Requiem.</b></p>' : '') +
        '<p class="dim">If the Arrow rejects you: ' + t.rejectMin + ' minutes of ' + Math.round(-MD.data.arrowConfig.rejectDmg * 100) + '% less damage.</p>', buttons: [{ label: 'Not yet' }, { label: 'Pierce', cls: 'danger', onClick: () => { setTimeout(go, 0); } }] });
    },
    tarotRead: () => {
      const r = MD.tarot.read(); if (!r) return;
      U.markDirty('abilities');
      U.modal({ title: '🃏 Avdol\'s reading', html: '<div class="tarot-spread">' + r.map(x => { const c = MD.tarot.card(x.card);
        return '<div class="tarot-card' + (c.stand ? ' stand' : c.owned ? ' owned' : '') + '"><div class="kicker">' + x.pos + (x.pos === 'Future' ? ' ×2' : '') + '</div><div class="tc-n">' + c.n + '</div><b>' + esc(c.name) + '</b><p>' + esc(x.text) + '</p></div>'; }).join('') + '</div>',
        buttons: [{ label: 'Read again', onClick: () => { if (!MD.tarot.can()) { U.toast('Not enough Tarot Cards or Essence.', 'warn'); return false; } setTimeout(() => ACTIONS.tarotRead(), 0); } }, { label: 'OK', cls: 'primary' }] });
    },
    deal: d => { if (MD.den.deal(+d.i)) U.markDirty('den'); },
    shadowPromote: d => { if (MD.shadows.promote(d.id)) U.markDirty('tempest', 'combat'); },
    bxPray: () => { if (MD.beingX.choose('pray')) { U.toast('✝ You pray. Faith will bring the Miracle.', 'level'); U.markDirty('abilities', 'combat'); } },
    bxDefy: () => U.modal({ title: 'Defy Being X?', html: '<p>For the rest of this life: no Faith, no Miracle and no mental pollution. Instead, <b>+8% cooldown speed</b> and <b>+20% XP</b>. You choose again after reincarnating.</p>',
      buttons: [{ label: 'Defy him', cls: 'primary', onClick: () => { if (MD.beingX.choose('defy')) { U.toast('✝ You defy Being X.', 'level'); U.markDirty('abilities', 'combat'); } } }, { label: 'Not yet' }] }),
    ascend: d => { if (MD.fate.ascend(d.id)) { const n = MD.fate.ascension(d.id); U.toast('⚜ ' + esc(MD.data.abilities[d.id].name) + (n >= MD.data.ascensionConfig.max ? ' is now a <b>Masterwork Servant</b>!' : ' ascends to ★' + n + '.'), 'level'); U.markDirty('abilities', 'combat'); } },
    wpConvene: () => { if (MD.walpurgis.convene()) U.markDirty('raids'); },
    wpChoose: d => {
      const r = MD.walpurgis.choose(+d.i); if (!r) return; U.markDirty('raids', 'overview');
      const L = MD.data.demonLords, ch = Object.keys(r.eff).map(id => L[id].icon + ' ' + L[id].name + ' ' + (r.eff[id] > 0 ? '+' : '') + r.eff[id]).join(' · ');
      if (ch) U.toast(esc(ch), 'info');
      if (r.done) U.modal({ title: '🌙 The banquet ends', html: '<p>+◆ ' + fmt(r.essence) + ' and a <b>Walpurgis Summons</b>.</p>' + (r.first ? '<p>Clayman refuses to accept the council\'s verdict. <b>The trial</b> is open in Raids (Jura) — the Summons is your key.</p>' : '') + '<p class="dim">The next banquet convenes in ' + MD.fmtTime((MD.walpurgis.nextPeriod() - Date.now()) / 1000) + '.</p>', buttons: [{ label: 'OK', cls: 'primary' }] });
    },
    cvSend: () => { const c = MD.caravans.send(PANELS.tempest.cvOrder()); if (c) { U.toast('🐎 Caravan on its way to ' + esc(MD.data.caravanRoutes[c.dest].name) + '.', 'good'); U.caravan.qty = 0; U.markDirty('tempest'); } },
    cvSort: d => { U.caravan.sort = d.v; U.markDirty('tempest'); },
    cvPick: d => { U.caravan.dest = d.id; U.markDirty('tempest'); },
    cvMax: () => { const o = PANELS.tempest.cvOrder(); U.caravan.qty = Math.min(MD.caravans.capacity(o.escort), MD.resources.itemCount(o.cargo || '')); U.markDirty('tempest'); },
    goCabbage: () => { if (MD.realms.travel('konosuba') || MD.state.realm.current === 'konosuba') U.setTab('combat'); },
    pokerAct: d => {
      const r = MD.den.act(d.v); if (!r) return;
      U.markDirty('den');
      U.den.last = r;
    },
    dollGo: d => { if (MD.den.challenge(d.id)) { U.den.last = null; U.markDirty('den'); } },
    denPlay: d => {
      const r = MD.den.play(d.v); if (!r) return; U.markDirty('den', 'abilities');
      if (r.end) {
        const dl = MD.data.soulDolls.find(x => x.id === r.doll);
        U.modal({ title: r.end === 'won' ? '🎮 You win!' : '🎮 Terence wins', html: r.end === 'won'
          ? '<p>' + (dl.final ? 'Terence stares at the screen. For once, his Stand read nothing useful.' : 'The doll\'s glass eyes clear: <b>' + esc(dl.name) + '</b>\'s soul is free.') + '</p>' + (r.stand ? '<p>Great Sage reads the freed soul and replicates its Stand: <b>「' + esc(MD.data.abilities[r.stand].name) + '」</b>.</p>' : '') + '<p>+' + r.chips + ' 🪙 Soul Chips.</p>'
          : '<p>"Yes… no… yes. I could read every answer in your soul." Your entry fee stays on the table.</p><p class="dim">Tip: Great Sage\'s hint gets better with Raphael and Ciel; mind protection and a higher wisdom tier make you harder to read. Letting your Stand play is random — but unreadable.</p>',
          buttons: [{ label: 'OK', cls: 'primary' }] });
      }
    },
    denForfeit: () => { MD.den.forfeit(); U.markDirty('den'); },
    denView: d => { U.denView = d.v; U.markDirty('den'); },
    catDeal: d => { if (MD.denGames.catDeal(+d.i)) { U.den.catLast = null; U.markDirty('den'); } },
    catPlay: d => { const r = MD.denGames.catPlay(d.v); if (r) { U.den.catLast = r; U.markDirty('den', 'inventory'); } },
    coinStart: d => { if (MD.denGames.coinStart(+d.i)) { U.den.coinLast = null; U.markDirty('den'); } },
    coinPlay: d => { const r = MD.denGames.coinPlay(d.v); if (r && r.end) { U.den.coinLast = r; U.markDirty('den', 'inventory'); } },
    rpsStake: d => { U.den.rpsStake = +d.i; U.markDirty('den'); },
    rpsThrow: d => { const r = MD.denGames.rps(U.den.rpsStake || 0, d.v); if (r) { U.den.rpsLast = r; U.markDirty('den', 'inventory'); } },
    fmegaGo: () => { if (MD.denGames.fmegaStart()) U.fmega(); },
    bbStart: () => { if (MD.denGames.bbStart()) { U.den.bbLast = null; U.markDirty('den'); } },
    bbPitch: d => { const r = MD.denGames.bbPitch(d.v); if (r) { U.den.bbLast = r; if (r.end) PANELS.den.f2Result('⚾ Oh! That\'s a Baseball!', r.end === 'won', r.reward, (r.end === 'won' ? 'Six strikes — Terence never read a thing.' : 'Three hits — Atum read you.')); U.markDirty('den', 'inventory'); } },
    bbForfeit: () => { MD.denGames.bbForfeit(); U.markDirty('den'); },
    denBuy: d => { if (MD.den.buy(d.id)) { U.toast(MD.data.denShop[d.id].name + ' bought.', 'good'); U.markDirty('den', 'inventory'); } },
    gshopBuy: d => { if (MD.grailShop.buy(d.id)) { U.toast(MD.data.grailShop[d.id].name + ' bought.', 'good'); U.markDirty('raids', 'combat'); } },
    cook: () => {
      const r = MD.kitchen.cook(U.kitchen.sel); if (!r) return;
      U.markDirty('tempest', 'overview');
      const eff = PANELS.tempest.effText(r.tastes, r.mult);
      U.modal({ title: '🍳 ' + r.name, html: r.disaster
        ? (r.devoured ? '<p>It glows. It moves. Gluttony swallows it whole before it can do anything to you — and keeps some of its power.</p><p>For ' + MD.data.kitchenConfig.mealMin + ' minutes: <b class="c-good">' + eff + '</b></p>'
          : '<p>Shion beams at you. You eat it, because you love her. It does not love you back.</p><p>For ' + MD.data.kitchenConfig.debuffMin + ' minutes: <b class="c-warn">' + eff + '</b></p>')
        : '<p>Against all odds, it is delicious.</p><p>For ' + MD.data.kitchenConfig.mealMin + ' minutes: <b class="c-good">' + eff + '</b></p>',
        buttons: [{ label: r.disaster && !r.devoured ? 'Thank you, Shion…' : 'Thank you, Shion!', cls: 'primary' }] });
    },
    gwEnter: () => { if (MD.grailWar.enter()) U.setTab('combat'); },
    gdEnter: () => { MD.grailWar.draftEnter(); U.markDirty('raids'); },
    gdToggle: d => { MD.grailWar.draftToggle(d.id); U.markDirty('raids'); },
    gdConfirm: () => { MD.grailWar.draftConfirm(); U.markDirty('raids', 'combat'); },
    gdSend: d => { if (MD.grailWar.draftSend(d.id)) U.setTab('combat'); },
    gdBest: () => { const id = MD.grailWar.draftBest(); if (id && MD.grailWar.draftSend(id)) U.setTab('combat'); },
    gdForfeit: () => U.modal({ title: 'Leave the Grail Draft?', html: '<p>Your draft ends here. Grail Shards from matches you already won stay yours.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Leave', cls: 'danger', onClick: () => { MD.grailWar.forfeit(); } }] }),
    gwForfeit: () => U.modal({ title: 'Forfeit the Holy Grail War?', html: '<p>You leave the bracket. Grail Shards from matches you already won stay yours.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Forfeit', cls: 'danger', onClick: () => { MD.grailWar.forfeit(); } }] }),
    enterRaid: d => {
      if (!MD.raids.canEnter(d.id)) { if (!d.supplied) U.supplyThen('raid', d.id, 'enter', () => ACTIONS.enterRaid(Object.assign({}, d, { supplied: true }))); return; }
      const r = MD.data.raids[d.id];
      U.modal({
        title: 'Enter ' + r.name + '?',
        html: '<p>Consumes 1 <b>' + esc(MD.data.items[r.key].name) + '</b>. If you lose, the key is gone but Great Sage keeps everything it learned about the phases you reached.</p><ol>' + r.phases.map(ph => '<li><b>' + esc(ph.name) + '</b> — ' + esc(ph.briefing) + '</li>').join('') + '</ol><p class="dim">Prepare your loadout and modes first. Raids never progress while you are away.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Begin raid', cls: 'primary', onClick: () => { if (MD.raids.enter(d.id)) U.setTab('combat'); } }]
      });
    },
    soulBuy: d => MD.prestige.buy(d.id),
    preView: d => { U.preView = d.v; U.markDirty('prestige'); },
    dragonBuy: d => MD.ascension.buy(d.id),
    autoRebirth: () => { const a = MD.state.dragon.auto; a.on = !a.on; U.markDirty('prestige'); },
    dragonAscend: () => {
      const pv = MD.ascension.preview();
      U.modal({ title: '🐉 Ascend as a True Dragon?', html: '<p>You gain <b>' + pv.total + ' Dragon Factors</b>. This life ends like a reincarnation — <b>and your Souls (' + fmt(MD.prestige.souls()) + ') and the whole Soul Tree are gone</b>. Abilities, gear, achievements and everything reincarnation keeps stay.</p>' +
        '<p>Type <b>ASCEND</b> to confirm.</p><input class="btn" style="text-align:left;width:100%" id="ascend-word" autocomplete="off"><p class="c-bad" id="ascend-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not yet' }, { label: 'Ascend', cls: 'danger', onClick: m => {
          if (m.querySelector('#ascend-word').value.trim().toUpperCase() !== 'ASCEND') { m.querySelector('#ascend-err').textContent = 'Type ASCEND to confirm.'; return false; }
          if (MD.ascension.ascend() === false) { m.querySelector('#ascend-err').textContent = 'Not possible right now.'; return false; }
          U.preView = 'ascension'; U.setTab('prestige');
        } }] });
    },
    reincarnate: () => {
      const pv = MD.prestige.preview();
      U.modal({ title: 'Reincarnate?', html: '<p>You gain <b>' + pv.total + ' Souls</b> and wake up in the sealed cave as a Slime. Abilities, unique skills, gear, analysis and records stay; levels, Essence, upgrades, materials, research and realm progress reset; species and archetype EP (nodes and ranks) is refunded; your Attuned Paths stay chosen.</p>' + (() => { const held = [['grailShard', 'Grail Shards'], ['arrowFragment', 'Arrow Fragments'], ['tarotCard', 'Tarot Cards'], ['soulChip', 'Soul Chips'], ['deerCracker', 'Deer Crackers'], ['cabbageHeart', 'Cabbage Hearts']].filter(x => MD.resources.itemCount(x[0]) > 0).map(x => fmt(MD.resources.itemCount(x[0])) + ' ' + x[1]); return held.length ? '<p class="c-warn">You still hold ' + held.join(', ') + ' — like every material, they are lost. Spend them first (Grail Shard shop, the Stand Arrow, tarot readings).</p>' : ''; })() + (() => { const st = MD.state, r = []; if (st.trust && st.trust.value) r.push(fmt(st.trust.value) + ' Trust'); if (st.zenkai && st.zenkai.stacks) r.push(st.zenkai.stacks + ' Zenkai stacks'); if (st.heroAssoc && st.heroAssoc.points) r.push('Hero Association Class ' + MD.heroAssoc.className() + ' (' + fmt(st.heroAssoc.points) + ' points)'); return r.length ? '<p class="c-warn">Your standing resets too: ' + r.join(', ') + '. Your best records are kept.</p>' : ''; })() + '<p>Type <b>REBORN</b> to confirm.</p><input type="text" id="reborn-word" autocomplete="off"><div class="err" id="reborn-err"></div>',
        buttons: [{ label: 'Not yet' }, { label: 'Reincarnate', cls: 'danger', onClick: m => {
          if (m.querySelector('#reborn-word').value.trim().toUpperCase() !== 'REBORN') { m.querySelector('#reborn-err').textContent = 'Type REBORN to confirm.'; return false; }
          MD.prestige.reincarnate(); U.setTab('combat');
        } }] });
    },
    tpBuild: d => MD.tempest.build(d.id),
    lbRecruit: d => MD.labyrinth.recruit(d.id),
    dpSign: d => MD.diplomacy.sign(d.id),
    tpFocus: d => { const el = document.getElementById('tpb-' + d.id); if (el) { el.scrollIntoView({ behavior: MD.state.settings.reduceMotion ? 'auto' : 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); } },
    tpName: d => MD.tempest.name(d.id),
    tpJoin: d => { if (!MD.tempest.join(d.id)) U.toast('The party is full (' + MD.tempest.partySize() + '). Remove someone first.', 'warn'); },
    tpLeave: d => MD.tempest.leave(d.id),
    tpEvolve: d => MD.tempest.evolve(d.id),
    tpFestival: () => MD.tempest.evolve(MD.tempest.evoReady()),
    towerStart: d => { if (MD.tower.start(+d.f)) U.setTab('combat'); else U.toast('You cannot start a climb right now.', 'warn'); },
    towerLeave: () => U.modal({ title: 'Stop climbing?', html: '<p>The climb ends. Your record and everything you earned stay.</p>', buttons: [{ label: 'Keep climbing' }, { label: 'Stop', cls: 'danger', onClick: () => { MD.tower.leave(); } }] }),
    tpView: d => { U.tpView = d.v; U.markDirty('tempest'); },
    towerEvent: d => { const r = MD.tower.choose(d.v); if (r) { U.toast(esc(MD.data.towerEvents[r.id].name) + ': ' + esc(r.text), 'info'); U.markDirty('tower', 'combat'); } },
    duelView: d => { U.duelPick = U.duelPick === d.id ? null : d.id; U.markDirty('raids'); },
    tourHold: () => { const r = MD.tourism.hold(U.champion); if (r) U.toast('🏆 ' + esc(MD.data.allies[U.champion].name) + (r.champion ? ' is the champion of the Founder\'s Festival!' : ' won ' + r.won + ' round' + (r.won === 1 ? '' : 's') + '.') + (r.medals ? ' +' + r.medals + ' 🎖' : ''), r.champion ? 'level' : r.won ? 'good' : 'warn'); },
    armySend: () => { const o = U.army, m = MD.army.send(o.unit, o.realm, +o.hours); if (m) { U.toast(MD.data.armyUnits[m.unit].icon + ' ' + esc(MD.data.armyUnits[m.unit].name) + ' march on ' + esc(MD.data.realms[m.realm].name) + '.', 'good'); U.army.unit = ''; } },
    armyRecall: d => MD.army.recall(+d.id),
    armyHours: d => { U.army.hours = +d.v; U.markDirty('tempest'); },
    towerView: d => { if (d.v === 'rift' && !MD.rift.unlocked()) return; U.towerView = d.v; U.markDirty('tower'); },
    riftStart: d => { if (MD.rift.start(+d.f)) U.setTab('combat'); else U.toast('You cannot enter the Rift right now.', 'warn'); },
    riftBuy: d => { if (MD.rift.buy(d.id)) U.toast('Bought: ' + esc(MD.data.riftShop[d.id].name || MD.data.equipment[MD.data.riftShop[d.id].equip].name) + '.', 'good'); },
    towerAutoRetry: () => { MD.state.tower.autoRetry = !MD.state.tower.autoRetry; U.markDirty('tower'); },
    dgEnter: d => { if (MD.dungeons.enter(d.id)) U.markDirty('*'); else U.toast('You cannot enter right now (finish your raid first).', 'warn'); },
    dgChoose: d => { MD.dungeons.choose(+d.i); const r = MD.dungeons.run(); if (r && r.room) U.setTab('combat'); },
    dgBoon: d => MD.dungeons.takeBoon(d.id),
    cielToggle: d => MD.ciel.set(d.path, !(d.path === 'rooms' ? MD.state.ciel.rooms : MD.state.ciel[d.path.split('.')[0]].on)),
    dgEvent: d => MD.dungeons.resolveEvent(d.opt),
    dgLeave: () => U.modal({ title: 'Leave the dungeon?', html: '<p>You keep <b>everything</b> in your satchel. The run ends; your deepest floor is recorded.</p>',
      buttons: [{ label: 'Keep delving' }, { label: 'Leave with the satchel', cls: 'primary', onClick: () => { MD.dungeons.leave(); } }] }),
    dgGiveUp: () => U.modal({ title: 'Give up this run?', html: '<p>Like dying: you keep <b>' + Math.round(MD.dungeons.deathKeep() * 100) + '%</b> of your satchel. (Leave between rooms to keep all of it.)</p>',
      buttons: [{ label: 'Keep fighting' }, { label: 'Give up', cls: 'danger', onClick: () => { MD.dungeons.giveUp(); } }] }),
    abandonRaid: () => U.modal({ title: 'Abandon the raid?', html: '<p>This counts as a failure. The key is not refunded.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Abandon', cls: 'danger', onClick: () => { MD.raids.abandon(); } }] }),
    toggleAutoSynth: () => MD.automation.toggleSynth(),
    mgsTelepathy: () => { MD.mgs.toggleTelepathy(); U.markDirty('den'); },
    mgsExplode: () => { if (MD.mgs.explode()) U.markDirty('inventory', 'combat'); },
    mgsFool: () => { if (MD.mgs.fool(MD.cards.game() && MD.cards.game().m)) { U.toast('⏸ The Fool\'s World: hexes and auras fail this turn.'); MD.bus.emit('cards:changed'); } },
    simReroll: () => { if (MD.simrun.reroll()) U.toast('✦ Herta rerolls the blessings.'); },
    utilToggle: d => { MD.utility.toggle(d.v); U.markDirty('inventory'); },
    utilFollow: () => { const it = U.utilTrail || (MD.utility.st().trail || {}).item; if (!it) return; if (MD.utility.follow(it)) U.toast('🧵 Following the trail of ' + esc(MD.data.items[it].name) + '.', 'good'); else U.toast('No reachable zone yields that material right now.', 'warn'); U.markDirty('inventory', 'combat'); },
    utilRoom: d => { const sec = d.v === 'all' ? MD.utility.bank() : Number(d.v) || 0; if (!MD.utility.spend(sec)) U.toast('The Room cannot be used right now (finish your raid, dungeon, climb or run first).', 'warn'); },
    utilEgg: () => { const p = MD.utility.egg(); if (p) U.toast('🥚 ' + esc(p.name) + ' hatched from the egg lottery!', 'level'); U.markDirty('inventory', 'tempest'); },
    craft: () => MD.resources.craftPotion(),
    travel: d => { MD.combat.selectZone(+d.zone); U.setTab('combat'); },
    adminUnlock: () => {
      const inp = document.getElementById('admin-code');
      const cap = MD.achievements.captain.name(inp ? inp.value : ''); // a certain pirate's name (secret achievement)
      if (cap) { U.toast(cap === 'corrected' ? '🏴 ' + esc(MD.achievements.captain.sage()) + ': «…<em>Captain</em> Jack Sparrow, Master.»' : '🏴 ' + esc(MD.achievements.captain.sage()) + ': «Confirmed. Most people forget the title.»', cap === 'corrected' ? 'level' : 'info'); U.markDirty('settings', 'achievements'); if (inp) inp.value = ''; return; }
      const cid = MD.codes.redeem(inp ? inp.value : '');
      if (cid && /^lore/.test(cid)) { const L = MD.data.loreCodes[cid.split(':')[1]]; U.toast(cid.startsWith('lore-again') ? L.icon + ' You already found this secret: ' + L.name + '.' : L.icon + ' Lore secret found: ' + L.name + '! (' + MD.codes.loreCount() + ' / ' + Object.keys(MD.data.loreCodes).length + ')', cid.startsWith('lore-again') ? 'info' : 'level'); U.markDirty('settings', 'achievements'); if (inp) inp.value = ''; }
      else if (cid) { const c = MD.data.codes[cid]; U.toast(c.icon + ' ' + c.name + (c.permadeath ? ' — a permadeath challenge. Read the warning before you switch it on.' : MD.codes.isChallenge(cid) ? ' — challenge unlocked. Switch it on below when you are ready.' : ' — ' + c.desc), 'level'); U.markDirty('settings'); if (inp) inp.value = ''; }
      else if (MD.admin.unlockLab(inp ? inp.value : '')) { U.toast('Experimental features unlocked — toggle them in Settings → Code.', 'level'); U.markDirty('settings', 'sage'); if (inp) inp.value = ''; }
      else if (MD.admin.unlock(inp ? inp.value : '')) { U.toast('Admin access granted. The Admin tab is now available.', 'level'); U.setTab('admin'); }
      else { U.toast('Wrong code.', 'warn'); if (inp) inp.value = ''; }
    },
    adminRevoke: () => U.modal({ title: 'Remove admin access?', html: '<p>The Admin tab disappears and god mode and game speed are switched off. You can enter the code again later.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Remove access', cls: 'danger', onClick: () => { MD.admin.revoke(); U.toast('Admin access removed.'); } }] }),
    adm: d => { if (MD.adminUI) MD.adminUI.act(d); }, // the Admin console (scripts/adminui.js)
    codeSwitch: d => { const c = MD.data.codes[d.id];
      if (c.permadeath && !MD.codes.on(d.id)) return U.modal({ title: '☠ Ironman: permadeath', html: '<p class="c-bad"><b>Read this carefully.</b></p><p>With Ironman on, <b>one defeat deletes the game in this save slot (slot ' + MD.saveManager.active() + ') for good</b> — level, abilities, gear, research, achievements, reincarnations, the Dragon Tree, everything. There is no undo and no backup. It does not matter where you fall: a zone, a raid, a dungeon, the Tower or the Rift.</p>' +
        '<p>Other save slots are not affected. To try it without risking this game, use <b>Settings → Save slots → Copy here</b> first and play Ironman on the copy.</p><p>Type <b>PERMADEATH</b> to switch it on.</p><input class="btn" style="text-align:left;width:100%" id="iron-word" autocomplete="off"><p class="c-bad" id="iron-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not now', cls: 'primary' }, { label: 'Switch on permadeath', cls: 'danger', onClick: m => { if (m.querySelector('#iron-word').value.trim().toUpperCase() !== 'PERMADEATH') { m.querySelector('#iron-err').textContent = 'Type PERMADEATH to confirm.'; return false; } MD.codes.toggle(d.id); U.markDirty('settings', 'overview', 'combat'); } }] });
      if (MD.codes.isChallenge(d.id) && !MD.codes.on(d.id)) return U.modal({ title: c.icon + ' Start the challenge: ' + c.name + '?', html: '<p>' + esc(c.desc) + '</p><p class="dim">You can switch it off again at any time. Bosses you defeat while it is on count towards its achievement.</p>',
        buttons: [{ label: 'Not now' }, { label: 'Switch it on', cls: 'danger', onClick: () => { MD.codes.toggle(d.id); U.markDirty('settings', 'overview', 'combat'); } }] });
      MD.codes.toggle(d.id); },
    navGroup: d => { const t = MD.nav.target(d.g); if (t) U.setTab(t); },
    navMenu: () => { if (MD.nav.isOpen()) MD.nav.close(); else MD.nav.open(); },
    navClose: () => MD.nav.close(),
    toggleSetting: d => { MD.state.settings[d.key] = !MD.state.settings[d.key]; U.applySettings(); U.updatePfp(); U.markDirty('settings', 'sage', 'combat'); },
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
    downloadCorrupt: () => {
      const c = MD.saveManager.corruptSave(); if (!c) { U.toast('No damaged save is stored.', 'warn'); return; }
      const stamp = c.at ? new Date(c.at).toISOString().slice(0, 19).replace(/[:T]/g, '-') : 'unknown-date';
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c.text], { type: 'application/json' }));
      a.download = 'multiverse-devourer-damaged-save-' + stamp + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      U.toast('Damaged save downloaded.');
    },
    restoreCorrupt: () => U.modal({
      title: 'Restore the damaged save?',
      html: '<p>Great Sage will try to load the stored save again. If it works, it <b>replaces your current game</b> (export first if you want to keep it).</p><div class="err" id="restore-err"></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Restore it', cls: 'primary', onClick: m => {
        try { MD.saveManager.restoreCorrupt(); U.markDirty('*'); U.toast('Your save is back. Welcome home.', 'good'); }
        catch (e) { m.querySelector('#restore-err').textContent = e.message; return false; }
      } }]
    }),
    exportCorrupt: () => {
      const str = MD.saveManager.corruptExportString(); if (!str) { U.toast('No damaged save is stored.', 'warn'); return; }
      U.modal({
        title: 'Damaged save: export code',
        html: '<p>This is the save that could not be loaded, as an export code. Paste it to whoever is helping you, or use <b>Import</b> later to try it again. Your current game is not touched.</p><textarea readonly id="corrupt-text">' + esc(str) + '</textarea>',
        onOpen: m => { const t = m.querySelector('textarea'); t.focus(); t.select(); },
        buttons: [
          { label: 'Copy', onClick: m => { const t = m.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(str) : Promise.reject()).then(() => U.toast('Export code copied.'), () => { document.execCommand('copy'); U.toast('Export code copied.'); }); return false; } },
          { label: 'Done', cls: 'primary' }
        ]
      });
    },
    discardCorrupt: () => U.modal({
      title: 'Delete the damaged save?',
      html: '<p>This removes the stored copy of the save that could not be loaded. Download it first if you might want it later. Your current game is not affected.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Delete it', cls: 'danger', onClick: () => { MD.saveManager.discardCorrupt(); U.markDirty('settings'); U.toast('Damaged save deleted.'); } }]
    }),
    photoMode: () => U.photo(true),
    showCredits: () => {
      const D = MD.data, hidden = D.realmOrder.filter(r => MD.realms.secretHidden(r)).length;
      const rows = D.realmOrder.filter(r => !MD.realms.secretHidden(r)).map(r => '<li><b>' + esc(D.credits[r].title) + '</b><br><span class="dim">' + esc(D.credits[r].by) + '</span></li>').join('');
      U.modal({ title: 'Credits', html: '<p class="muted" style="margin-top:0">' + esc(D.disclaimer) + '</p><p>Every realm is a love letter to a series. Thank you to their creators:</p><ul class="fx credits-list">' + rows + '</ul>' +
        (hidden ? '<p class="dim">…and ' + hidden + ' secret realm' + (hidden === 1 ? '' : 's') + ', credited here once you find ' + (hidden === 1 ? 'it' : 'them') + '.</p>' : '') +
        '<p class="dim" style="font-size:12.5px">' + D.creditsOther.map(o => esc(o.title) + ': ' + esc(o.by)).join('<br>') + '</p><p class="dim" style="font-size:12.5px">Made by FusRoDovah, with the help of Claude (Anthropic) · <a href="' + MD.REPO_URL + '#about-ai-use" target="_blank" rel="noopener noreferrer">About AI use</a> · <a href="' + MD.REPO_URL + '" target="_blank" rel="noopener noreferrer">GitHub</a></p>', buttons: [{ label: 'Close', cls: 'primary' }] });
    },
    // Save slots: switching saves this game and reloads the page into the other slot
    slotSwitch: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active) return;
      U.modal({ title: sl.empty ? 'Start a new game in slot ' + n + '?' : 'Switch to save slot ' + n + '?',
        html: '<p>Your current game is saved in slot ' + MD.saveManager.active() + ' and stays there.</p>' + (sl.empty ? '<p>Slot ' + n + ' is empty: a new slime awakens there.</p>' : '<p>Slot ' + n + ': <b>' + esc(sl.info && sl.info.name || '?') + '</b>' + (sl.info && sl.info.level ? ', level ' + sl.info.level : '') + '. Time away from it counts as offline progress, as usual.</p>') + '<p class="dim">The page reloads.</p>',
        buttons: [{ label: 'Cancel' }, { label: sl.empty ? 'Start new game' : 'Switch', cls: 'primary', onClick: () => { if (MD.saveManager.switchTo(n)) { MD.loop.stop(); location.reload(); } else U.toast('Could not save the current game, so the slot was not switched.', 'warn'); } }] }); },
    slotCopy: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active) return;
      const go = () => { if (MD.saveManager.copyTo(n)) { U.toast('Your game was copied to slot ' + n + '.', 'good'); U.markDirty('settings'); } else U.toast('Copy failed.', 'warn'); };
      if (sl.empty) go(); else U.modal({ title: 'Replace slot ' + n + '?', html: '<p>Slot ' + n + ' holds <b>' + esc(sl.info && sl.info.name || 'a game') + '</b>' + (sl.info && sl.info.level ? ' (level ' + sl.info.level + ')' : '') + '. Copying your current game there replaces it for good.</p>',
        buttons: [{ label: 'Keep it' }, { label: 'Replace', cls: 'danger', onClick: go }] }); },
    slotDelete: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active || sl.empty) return;
      U.modal({ title: 'Delete save slot ' + n + '?', html: '<p><b>' + esc(sl.info && sl.info.name || 'This game') + '</b>' + (sl.info && sl.info.level ? ' (level ' + sl.info.level + ')' : '') + ' is deleted from this device for good. Export it first if you might want it back. The slot is then free for a new game.</p>' + U.cloudCopyOption(n),
        buttons: [{ label: 'Keep it' }, { label: 'Delete', cls: 'danger', onClick: m => { const cloud = U.cloudCopyChecked(m); MD.saveManager.deleteSlot(n); U.toast('Slot ' + n + ' deleted.'); U.markDirty('settings'); if (cloud) U.deleteCloudCopy(n); } }] }); },
    importSave: () => U.modal({
      title: 'Import save',
      html: '<p>Paste exported save text (or the contents of a downloaded save file). <b>This replaces your current game.</b> Export first if you want to keep it.</p><textarea id="import-text" placeholder="Paste here…"></textarea><label class="btn sm" style="margin-top:6px">📂 Load a save file… <input type="file" accept=".json,.txt,application/json,text/plain" style="display:none" onchange="(f=>{if(!f)return;const r=new FileReader();r.onload=()=>{document.getElementById(\'import-text\').value=r.result;};r.readAsText(f);})(this.files[0])"></label><div class="err" id="import-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Import', cls: 'primary', onClick: m => {
          try { MD.saveManager.importString(m.querySelector('textarea').value); U.toast('Save imported.'); }
          catch (e) { m.querySelector('#import-err').textContent = e.message; return false; }
        }
      }]
    }),
    cloudConnect: () => { MD.cloud.connect().then(() => { U.toast('☁ Connected to Google Drive' + (MD.cloud.st().email ? ' as <b>' + esc(MD.cloud.st().email) + '</b>' : '') + '.', 'good'); U.markDirty('settings'); }, e => U.toast(esc(e.message), 'warn')); },
    cloudSave: () => { MD.cloud.upload().then(up => { U.toast(up.length ? '☁ Saved to Google Drive: slot' + (up.length === 1 ? ' ' : 's ') + up.join(', ') + '.' : 'Nothing to save yet.', 'good'); U.markDirty('settings'); }, e => U.toast(esc(e.message), 'warn')); },
    cloudLoad: () => {
      MD.cloud.list().then(files => {
        const SMg = MD.saveManager, act = SMg.active(), slots = SMg.slots();
        if (!Object.keys(files).length) { U.toast('There is nothing in your Google Drive yet — save first.', 'warn'); return; }
        const when = t => (t ? new Date(+t).toLocaleString() : 'unknown');
        const rows = slots.map(sl => { const f = files[sl.n], ap = (f && f.appProperties) || {}, li = sl.info || {};
          return '<div class="item-row"><div class="body"><div class="nm">Slot ' + sl.n + (sl.n === act ? ' <span class="chip weak">playing</span>' : '') + '</div>' +
            '<div class="ds">☁ ' + (f ? esc(ap.name || 'Save') + ' · level ' + esc(ap.level || '?') + ' · ' + esc(when(ap.t || Date.parse(f.modifiedTime))) : '<span class="dim">nothing in the cloud</span>') + '</div>' +
            '<div class="ds dim">This device: ' + (sl.empty ? 'empty' : esc(li.name || '?') + ' · level ' + (li.level || '?') + (li.t ? ' · ' + esc(when(li.t)) : '')) + '</div></div>' +
            (f ? '<button class="btn sm' + (sl.empty ? ' primary' : ' danger') + '" data-action="cloudLoadSlot" data-n="' + sl.n + '">' + (sl.empty ? 'Load' : 'Replace with cloud') + '</button>' : '') + '</div>'; }).join('');
        U.modal({ title: '☁ Load from Google Drive', html: '<p class="muted" style="margin-top:0">Each slot loads from its own cloud file. <b>Loading replaces the game in that slot on this device</b>' + (files[act] ? ' — for slot ' + act + ', the game you are playing.' : '.') + '</p><div class="list">' + rows + '</div>', buttons: [{ label: 'Close' }] });
      }, e => U.toast(esc(e.message), 'warn'));
    },
    cloudLoadSlot: d => {
      const n = +d.n; MD.cloud.download(n).then(r => {
        if (!r) { U.toast('Slot ' + n + ' has no cloud save.', 'warn'); return; }
        try { MD.cloud.load(r.text, n); U.closeModal(); U.toast('☁ Cloud save loaded into slot ' + n + '.', 'good'); U.markDirty('*'); } catch (e) { U.toast(esc(e.message), 'warn'); }
      }, e => U.toast(esc(e.message), 'warn'));
    },
    cloudAuto: () => { const c = MD.cloud.st(); c.auto = !c.auto; U.markDirty('settings'); },
    cloudDisconnect: () => { MD.cloud.disconnect(); U.toast('Disconnected from Google Drive.'); U.markDirty('settings'); },
    resetGame: () => { const n = MD.saveManager.active(); U.modal({
      title: 'Reset save slot ' + n + '?',
      html: '<p>This permanently deletes the game in <b>save slot ' + n + '</b> (the one you are playing), including its backup, and starts a new slime there. It cannot be undone. <b>Your other save slots are not touched.</b></p>' + U.cloudCopyOption(n) + '<p>Type <b>DEVOUR</b> to confirm.</p><input type="text" id="reset-word" autocomplete="off"><div class="err" id="reset-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Reset slot ' + n, cls: 'danger', onClick: m => {
          if (m.querySelector('#reset-word').value.trim().toUpperCase() !== 'DEVOUR') { m.querySelector('#reset-err').textContent = 'Type DEVOUR to confirm.'; return false; }
          const cloud = U.cloudCopyChecked(m); MD.saveManager.reset(); U.toast('A new slime is born in slot ' + n + '.'); if (cloud) U.deleteCloudCopy(n);
        }
      }] }); }
  };
  /* Home realm of an ability or a piece of gear (for "From realm" filters): MD.statistics.homeOf. */
  U.homeRealm = (kind, id) => MD.statistics.homeOf(kind, id);
  /** A compact "From realm" select for a list of ids. */
  /** "From realm" filter as selection bubbles (like the skill-class chips): no form control, so a panel redraw never closes it. */
  function realmSelect(change, kind, ids, cur) {
    const n = {}; let other = 0; ids.forEach(id => { const r = U.homeRealm(kind, id); if (r) n[r] = (n[r] || 0) + 1; else other++; });
    const chip = (v, label, k) => '<button class="chip-btn' + (cur === v ? ' on' : '') + '" data-action="realmChip" data-target="' + change + '" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + label + ' <span class="dim">' + k + '</span></button>';
    return '<div class="filter-row" role="group" aria-label="From realm"><span class="dim" style="margin-right:2px">From</span>' + chip('all', 'All realms', ids.length) +
      MD.data.realmOrder.filter(r => n[r]).map(r => chip(r, esc(MD.data.realms[r].name), n[r])).join('') + (other ? chip('_other', kind === 'gear' ? 'Other (Technology, Rift)' : 'Fusions & technology', other) : '') + '</div>';
  }
  const realmPass = (kind, id, f) => f === 'all' || (f === '_other' ? !U.homeRealm(kind, id) : U.homeRealm(kind, id) === f);

  const CHANGES = {
    srLevel: v => { U.srLevel = Math.max(1, Math.floor(+v || 1)); U.markDirty('raids'); },
    pathTheme: v => { MD.state.settings.pathTheme = MD.data.starrailConfig.paths[v] ? v : 'follow'; U.applySettings(); },
    pfpFile: (v, el) => { const f = el && el.files && el.files[0]; if (!f) return; MD.avatars.upload(f).then(() => { U.toast('🖼 Profile picture updated.', 'good'); U.closeModal(); ACTIONS.pfpPick(); }, e => U.toast(esc(e.message), 'warn')); },
    rebirthTarget: v => { const n = Math.max(1, Math.floor(+v || 0)); MD.state.dragon.auto.target = n; U.markDirty('prestige'); },
    abRealm: v => { U.abf.realm = v; U.markDirty('abilities'); },
    invRealm: v => { U.inv.realm = v; U.markDirty('inventory'); },
    utilTrail: v => { U.utilTrail = v; U.markDirty('inventory'); },
    utilVault: v => { MD.utility.setVault(v || null); U.markDirty('inventory'); },
    utilKeep: v => { MD.utility.setKeep(Number(v) / 100); U.markDirty('inventory'); },
    pupA: v => { (U.pupSel = U.pupSel || { a: 0, b: '' }).a = v; U.markDirty('tempest'); },
    pupB: v => { (U.pupSel = U.pupSel || { a: 0, b: '' }).b = v; U.markDirty('tempest'); },
    gwReserve: v => { MD.grailWar.auto().reserve = Math.max(0, Math.floor(+v || 0)); U.markDirty('raids'); },
    cvDest: v => { U.caravan.dest = v; U.markDirty('tempest'); },
    armyUnit: v => { U.army.unit = v; U.markDirty('tempest'); },
    tourChamp: v => { U.champion = v; U.markDirty('tempest'); },
    lbFloor: (v, el) => { MD.labyrinth.place(+el.dataset.f, v || null); },
    armyRealm: v => { U.army.realm = v; U.markDirty('tempest'); },
    cvCargo: v => { U.caravan.cargo = v; U.caravan.qty = 0; U.markDirty('tempest'); },
    cvQty: v => { U.caravan.qty = Math.max(0, Math.floor(+v || 0)); U.markDirty('tempest'); },
    cvRet: v => { U.caravan.ret = v; U.markDirty('tempest'); },
    cvEscort: v => { U.caravan.escort = v; U.markDirty('tempest'); },
    kitchenSel: (v, el) => { U.kitchen.sel[+el.dataset.i] = v || null; U.markDirty('tempest'); },
    zone: v => MD.combat.selectZone(+v),
    ukDifficulty: v => { MD.ultrakill.setDifficulty(v); U.markDirty('combat'); },
    numberFormat: v => { MD.state.settings.numberFormat = v === 'sci' ? 'sci' : 'suffix'; U.markDirty('*'); },
    autosave: v => { MD.state.settings.autosaveSec = N.clamp(+v || 30, 10, 300); },
    setTitle: v => { MD.achievements.setTitle(v || null); U.markDirty('achievements'); },
    tpPost: (v, el) => MD.tempest.post(el.dataset.b, v || null),
    cielSet: (v, el) => MD.ciel.set(el.dataset.path, v),
    adm: (v, t) => { if (MD.adminUI) MD.adminUI.change(v, t); },
    playerName: v => { MD.state.player.name = String(v).trim().slice(0, 24) || 'Nameless Slime';
      if (MD.achievements.captain.name(v) === 'corrected') { MD.state.player.name = 'Captain Jack Sparrow'; U.toast('🏴 ' + esc(MD.achievements.captain.sage()) + ': «…<em>Captain</em> Jack Sparrow, Master.» (name corrected)', 'level'); U.markDirty('settings', 'achievements', 'overview', 'combat'); } }
  };

  /* ======================================================================
     Shared renderers
     ====================================================================== */
  function statusChips(list, isPlayer) {
    return list.map(x => {
      const d = MD.data.statuses[x.id];
      const good = isPlayer ? x.id === 'evade' : x.id !== 'evade';
      return '<span class="chip status ' + (good ? 'good' : 'bad') + '" data-tip="' + esc(d.desc) + '">' + d.icon + ' ' + d.name + (x.id === 'curseMark' || x.id === 'flattened' ? ' ×' + x.power : x.t < 999 ? ' ' + x.t.toFixed(1) + 's' : '') + '</span>';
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
  const PASSIVE_SHOWN = { lifesteal: 1, accuracy: 1, crit: 1, def: 1, defPct: 1, speedPct: 1, regenPct: 1, essencePct: 1, critMult: 1, manaPct: 1, hpPct: 1, atkPct: 1, materialPct: 1, devourBonus: 1, absorbMana: 1,
    curseTime: 1, playerEvasion: 1, spiritSight: 1, mindProtection: 1, statusTakenPct: 1, undying: 1, luck: 1, xpPct: 1, enemyAtkReduce: 1, chargeReduce: 1, explosionMult: 1, absorbHealPct: 1, analysisPct: 1, resist: 1 };
  function abilityEffects(id) {
    const d = MD.abilities.view(id), out = [], owned = MD.abilities.owned(id), eff = MD.abilities.effective(id);
    const pw = owned ? MD.stats.abilityPower(id) : 1, s = MD.stats.get();
    if (eff.active) {
      const a = eff.active, info = owned ? MD.abilities.activeInfo(id) : { cost: a.cost, cooldown: a.cooldown, mult: a.mult, power: 1, hits: 1 };
      if (d.servant) {
        const sc = MD.data.servantClasses[d.servant];
        out.push('<b>Noble Phantasm — ' + esc(d.np) + '</b>: released at 100% NP gauge (no mana, no cooldown)');
        out.push(sc.icon + ' Class ' + sc.name + ' · ' + esc(sc.skill) + ' while summoned: ' + esc(sc.text) + (sc.beats ? ' · strong against ' + MD.data.servantClasses[sc.beats].name : ''));
      } else out.push('Costs ' + fmt(info.cost, 1) + ' mana · cooldown ' + info.cooldown.toFixed(1) + 's');
      if (a.mult > 0) out.push('Deals ' + (info.hits > 1 ? info.hits + ' × ' : '') + info.mult.toFixed(2) + '× ATK as ' + elName(a.element) + ' damage (≈' + fmt(s.atk * info.mult) + (info.hits > 1 ? ' each' : '') + ')');
      if (a.pierce) out.push('Ignores ' + MD.fmtPct(a.pierce) + ' of defence');
      for (const sx of a.statuses || []) {
        const sd = MD.data.statuses[sx.id], dur = sx.dur * (1 + 0.5 * (info.power - 1));
        out.push('Inflicts ' + sd.name + ' for ' + dur.toFixed(1) + 's' + (sx.power ? ' (' + MD.fmtPct(sx.power * info.power) + ' ATK per second)' : ''));
      }
      if ((a.tags || []).indexOf('flatten') >= 0) { const F = MD.data.flattenConfig, g = F.base + Math.floor(MD.heroX.effective() / F.perTrust);
        out.push('▱ Flattens: +' + g + ' stack' + (g > 1 ? 's' : '') + ' per snap at your Trust (1 + 1 per ' + F.perTrust + ' Trust), up to ' + F.max + '. Per stack: −' + MD.fmtPct(F.armor) + ' armour, −' + MD.fmtPct(F.dmgDealt) + ' damage dealt, +' + MD.fmtPct(F.dmgTaken) + ' damage taken');
        const k = MD.heroX.frac(), L = x => x[0] + (x[1] - x[0]) * k;
        out.push('At ' + MD.combat.flatNeed() + ' stacks at your Trust (' + F.need[0] + ' at 0 Trust, ' + F.need[1] + ' at full Trust) it becomes two-dimensional: a drawing cannot act for ' + L(F.paper).toFixed(1) + 's (even unstoppable enemies; wind-ups of others are cancelled), erased below ' + MD.fmtPct(L(F.eraseBelow)) + ' HP (bosses: ' + MD.fmtPct(L(F.bossBurst)) + ' of max HP as damage). All three grow with Trust'); }
      for (const sx of a.selfStatuses || []) out.push('Grants ' + MD.data.statuses[sx.id].name + ' for ' + (sx.dur * (1 + 0.5 * (info.power - 1))).toFixed(1) + 's');
    }
    if (eff.passive) {
      const p = eff.passive, pStart = out.length;
      if (p.lifesteal) out.push('Lifesteal ' + MD.fmtPct(p.lifesteal * pw, 1) + ' of basic attack damage');
      if (p.accuracy) out.push('+' + MD.fmtPct(p.accuracy * pw, 1) + ' accuracy (cancels evasion)');
      if (p.crit) out.push('+' + MD.fmtPct(p.crit * pw, 1) + ' critical chance');
      if (p.def) out.push('+' + (p.def * pw).toFixed(1) + ' DEF');
      if (p.defPct) out.push('+' + MD.fmtPct(p.defPct * pw, 1) + ' DEF');
      if (p.speedPct) out.push(p.speedPct < 0 ? MD.fmtPct(p.speedPct) + ' attack speed (trade-off)' : '+' + MD.fmtPct(p.speedPct) + ' attack speed');
      if (p.regenPct) out.push('Regenerate ' + MD.fmtPct(p.regenPct * pw, 2) + ' max HP per second');
      if (p.essencePct) out.push('+' + MD.fmtPct(p.essencePct * pw, 1) + ' all Essence income');
      if (p.critMult) out.push('+' + p.critMult + '× critical damage');
      if (p.manaPct) out.push(p.manaPct < 0 ? MD.fmtPct(p.manaPct) + ' max mana (trade-off)' : '+' + MD.fmtPct(p.manaPct) + ' max mana');
      if (p.hpPct) out.push('+' + MD.fmtPct(p.hpPct * pw, 1) + ' max HP');
      if (p.atkPct) out.push('+' + MD.fmtPct(p.atkPct * pw, 1) + ' ATK');
      if (p.materialPct) out.push('+' + MD.fmtPct(p.materialPct * pw, 1) + ' materials from absorbing');
      if (p.devourBonus) out.push('Devour triggers ' + MD.fmtPct(p.devourBonus) + ' HP earlier');
      if (p.absorbMana) out.push('Absorbing restores ' + p.absorbMana + ' mana');
      if (p.curseTime) out.push('+' + MD.fmtPct(p.curseTime * pw) + ' time against curses and deadlines (more curse marks needed)');
      if (p.playerEvasion) out.push('+' + MD.fmtPct(p.playerEvasion * pw, 1) + ' chance to dodge attacks');
      if (p.spiritSight) out.push('See every telegraph, even unseen attacks');
      if (p.mindProtection) out.push('Mind protection: immune to fear and charm');
      if (p.statusTakenPct) out.push('Harmful statuses ' + MD.fmtPct(p.statusTakenPct) + ' shorter');
      if (p.undying) out.push('Survive one lethal blow per fight at 1 HP');
      if (p.luck) out.push('+' + (p.luck * pw).toFixed(1) + ' luck');
      if (p.xpPct) out.push('+' + MD.fmtPct(p.xpPct * pw, 1) + ' XP');
      if (p.enemyAtkReduce) out.push('Enemies deal ' + MD.fmtPct(p.enemyAtkReduce * pw, 1) + ' less damage');
      if (p.chargeReduce) out.push('Charged attacks deal ' + MD.fmtPct(p.chargeReduce * pw, 1) + ' less');
      if (p.explosionMult) out.push('+' + MD.fmtPct(p.explosionMult * pw) + ' Explosion damage');
      if (p.absorbHealPct) out.push('Absorbing heals ' + MD.fmtPct(p.absorbHealPct) + ' of max HP');
      if (p.analysisPct) out.push('+' + MD.fmtPct(p.analysisPct) + ' analysis speed');
      if (p.resist) for (const el in p.resist) out.push(MD.fmtPct(Math.min(0.8, p.resist[el] * pw)) + ' ' + MD.data.elements[el].name + ' resistance');
      for (const k in p) if (!PASSIVE_SHOWN[k] && MOD_LABELS[k]) out.push(MOD_LABELS[k](p[k] * pw)); // newer stat keys
      if (d.servant) out.push('<span class="dim">The passive and class skill apply only while this Servant is summoned</span>');
      // A skill with an active AND a passive: mark where the passive part starts, and when it applies (and trains mastery)
      if (eff.active && out.length > pStart && !d.servant) {
        const when = d.stand ? 'while the Stand is summoned' : d.hero ? 'always on; trains mastery only in the Hero slot' : d.arm ? 'always on, on your arm or not' : 'always on, slotted or not';
        out.splice(pStart, 0, '§P<b>◈ Passive</b> <span class="dim">· ' + when + (d.hero ? '' : ' · trains mastery from every kill') + '</span>');
      }
    }
    if (MD.ultrakill.weaponStyle(id)) out.push('+' + MD.ultrakill.weaponStyle(id) + ' extra Style per cast while the Style meter runs (ULTRAKILL weapon)');
    if (eff.branch && id === 'shadowMotion' && eff.branch.id === 'step') out.push('After a dodge: next basic attack deals 2.5×');
    for (const n of d.notes || []) out.push(n);
    { const sg = MD.sig.text(id); if (sg) out.push('<span class="sig">✦ ' + esc(sg) + '</span>'); } // signature effect (scripts/signatures.js)
    { const rd = MD.mgs.rider(id); if (rd) out.push('<span class="sig rider">🎲 ' + esc(rd.game) + ': ' + esc(rd.text) + '</span>'); } // minigame rider (scripts/minigameskills.js)
    if (owned && pw > 1) out.push('<span class="dim">Power ×' + pw.toFixed(2) + ' from level and mastery</span>');
    return out;
  }

  /* ======================================================================
     Panels
     ====================================================================== */
  const PANELS = {};

  /* ---------------- Combat ---------------- */
  PANELS.combat = {
    /** The live card of the current style's feature (v1.105.0): Analysis Report, Exploit, Aha's masks, Results Screen. */
    /** Simulated Run (v1.107.0): the blessing pick and the run's blessings, at the top of the Combat tab's right column. */
    simrunHTML() {
      const SR = MD.simrun, r = SR.run(); if (!r) return '';
      const BL = MD.data.simrunBlessings, P = MD.data.starrailConfig.paths, stars = n => '★'.repeat(n);
      const chip = id => { const b = BL[id]; return '<span class="chip sr-chip sr-' + b.path + '" data-tip="' + esc(P[b.path].name + ' ' + stars(b.star) + ': ' + b.text) + '">' + P[b.path].icon + ' ' + esc(b.name) + '</span>'; };
      if (r.offer) return '<div class="card style-card sr-pick"><div class="card-head"><h2>✦ Choose a blessing</h2><span class="dim">' + (r.fight === 1 && !r.wins ? 'before the first fight' : 'fight ' + r.fight + ' next') + '</span></div><div class="sr-offer">' +
        r.offer.ids.map(id => { const b = BL[id], cnt = SR.count(b.path); return '<button class="sr-card sr-' + b.path + (b.path !== r.path ? ' other' : '') + '" data-action="srPick" data-id="' + id + '"><span class="sr-stars">' + stars(b.star) + '</span><b>' + esc(b.name) + '</b><span class="dim">' + P[b.path].icon + ' ' + esc(P[b.path].name) + (cnt ? ' · you hold ' + cnt : '') + '</span><span>' + esc(b.text) + '</span></button>'; }).join('') +
        '</div><p class="dim" style="margin:6px 0 0;font-size:12px">' + (r.res ? '' : 'Hold ' + MD.data.simrunConfig.resonanceAt + ' blessings of one Path to wake its Resonance. ') + 'Herta picks the first one for you after a minute.' + (MD.mgs.has('hertaMagic') ? ' <button class="btn sm" data-action="simReroll"' + (MD.mgs.canReroll(r) ? '' : ' disabled') + ' data-tip="It\'s Magic, I Added Some Magic: one free reroll of the offer per fight.">✦ Reroll (' + (MD.mgs.canReroll(r) ? 'free this fight' : 'used') + ')</button>' : '') + '</p></div>';
      return '<div class="card style-card sr-held"><div class="card-head"><h2>✦ Blessings</h2>' + (r.res ? '<span class="chip good" data-tip="' + esc(MD.data.simrunResonance[r.res].text) + '">' + esc(MD.data.simrunResonance[r.res].name) + '</span>' : '') + '</div>' +
        (r.picks.length ? '<div class="row" style="gap:4px;flex-wrap:wrap">' + r.picks.map(chip).join('') + '</div>' : '<p class="dim" style="margin:0">None yet.</p>') + '</div>';
    },
    styleHTML() {
      const ST = MD.styles, S = ST.st(), look = ST.look(), f = MD.combat.rt.fight, pct = v => Math.round(v * 100) + '%';
      const card = (cls, t, b) => '<div class="card style-card ' + cls + '"><div class="card-head"><h2>' + t + '</h2></div>' + b + '</div>';
      const list = (rows, empty) => rows.length ? '<ul class="fx">' + rows.map(r => '<li>' + esc(r.k) + ' <b>' + pct(r.pct) + '</b></li>').join('') + '</ul>' : '<p class="dim" style="margin:0">' + empty + '</p>';
      if (look === 'sage') {
        if (MD.codes.silent()) return '';
        const r = S.report, fc = S.forecast, out = [];
        if (fc && f && f.enemy && f.enemy.name === fc.enemy && f.enemy.boss) out.push('<div class="style-line"><b>Forecast · ' + esc(fc.enemy) + ':</b> ' + (fc.win ? 'you should win' : 'you are likely to lose') + ' (odds ×' + fc.margin.toFixed(2) + '). This fight is decided by <b>' + fc.need + '</b>.</div>');
        if (r) { out.push('<div class="style-line"><b>' + (r.won ? '✓ Victory' : '✗ Defeat') + ' · ' + esc(r.enemy) + '</b> <span class="dim">in ' + r.secs + ' s</span></div>' +
          '<div class="grid grid-2"><div><div class="kicker">Your damage</div>' + list(r.dealt, 'None recorded.') + '</div><div><div class="kicker">Damage taken</div>' + list(r.taken, 'Nothing hit you.') + '</div></div>' +
          (r.next ? '<div class="style-line"><b>Next step:</b> ' + esc(r.next.name) + ' for ◆ ' + fmt(r.next.cost) + (r.next.can ? ' (you can afford it now)' : '') + '.</div>' : '')); }
        if (!out.length) return '';
        const who = MD.evolution.uniqueName('greatSage');
        return card('sage-report', '◉ ' + esc(who) + ' · Analysis Report', out.join(''));
      }
      if (look === 'silverWolf') {
        const x = f && f.exploit;
        if (x) { const left = Math.max(0, Math.ceil((x.until - Date.now()) / 1000));
          return card('exploit', '🐺 EXPLOIT · ' + left + ' s', '<div class="exploit-seq">' + x.seq.map((g, i) => '<span class="' + (i < x.i ? 'done' : i === x.i ? 'cur' : '') + '">' + g + '</span>').join('') + '</div>' +
            '<div class="exploit-pad">' + x.pool.map(g => '<button class="btn" data-action="exploitPress" data-v="' + esc(g) + '">' + g + '</button>').join('') + '</div><p class="dim" style="margin:6px 0 0;font-size:12px">Enter the sequence in order.</p>'); }
        if (ST.exploitReady()) return card('exploit', '🐺 EXPLOIT', '<p style="margin:0 0 8px">A boss. Implant a bug: solve the sequence in ' + MD.data.styleConfig.exploit.secs + ' s and it is weak to every hit for ' + MD.data.styleConfig.exploit.dur + ' s.</p><button class="btn primary" data-action="exploitStart">Run exploit.exe</button>');
        if (f && f.enemy && f.enemy.bug && f.elapsed < f.enemy.bug.until) return card('exploit', '🐺 BUG ACTIVE', '<p style="margin:0">' + esc(f.enemy.name) + ' is weak to every hit for <b>' + Math.ceil(f.enemy.bug.until - f.elapsed) + ' s</b>.</p>');
        return '';
      }
      if (look === 'aha') {
        const m = S.mask, now = MD.state.meta.playtime, A = MD.data.ahaMasks;
        if (m.offer) return card('masks', '🎭 Aha\'s Masquerade · ' + Math.ceil(m.until - now) + ' s', '<p class="dim" style="margin:0 0 8px">Pick one. Aha promises at least one is a joke.</p><div class="mask-row">' +
          m.offer.map(id => '<button class="btn mask-btn" data-action="takeMask" data-id="' + id + '"><span class="mask-ic">' + A[id].icon + '</span><b>' + esc(A[id].name) + '</b><span class="dim">' + esc(A[id].text) + '</span></button>').join('') + '</div>');
        if (m.active && now < m.activeUntil) return card('masks', '🎭 ' + esc(A[m.active].name), '<p style="margin:0">' + esc(A[m.active].text) + ' <span class="dim">' + Math.ceil(m.activeUntil - now) + ' s left.</span></p>');
        return card('masks', '🎭 Aha\'s Masquerade', '<p class="dim" style="margin:0">The next masks in ' + MD.fmtTime(Math.max(0, (m.next || now + MD.data.styleConfig.mask.every) - now)) + ' of play.</p>');
      }
      if (look === 'blood') {
        const r = S.last; if (!r) return card('results', '🩸 RESULTS', '<p class="dim" style="margin:0">Win a zone fight to be ranked.</p>');
        const key = MD.state.realm.current + ':' + MD.state.realm.zone, best = S.ranks[key], R = MD.data.realms[MD.state.realm.current], main = R.zones.filter(z => !z.secret), ps = main.filter(z => S.ranks[R.id + ':' + z.id] === 5).length;
        return card('results', '🩸 RESULTS', '<div class="uk-res"><div class="uk-res-rank r-' + r.rank + '">' + r.rank + '</div><dl class="kv"><dt>Enemy</dt><dd>' + esc(r.enemy) + '</dd><dt>Time</dt><dd>' + r.secs + ' s</dd><dt>Damage taken</dt><dd>' + pct(r.hurt) + ' of max HP</dd><dt>Skills used</dt><dd>' + r.skills + '</dd><dt>Best here</dt><dd>' + (best != null ? ['D', 'C', 'B', 'A', 'S', 'P'][best] : '—') + '</dd></dl></div>' +
          '<p class="dim" style="margin:6px 0 0;font-size:12px">P-ranks in ' + esc(R.name) + ': ' + ps + ' / ' + main.length + (S.badges[R.id] ? ' · 🩸 badge earned' : ' · all of them earn a badge') + '. Badges: ' + Object.keys(S.badges).length + '.</p>');
      }
      return '';
    },
    build() {
      const st = MD.state, prog = MD.combat.progress(), zones = MD.combat.realm().zones, z = MD.combat.zone();
      const auto = MD.sage.has('autocast'), routine = MD.combat.automation();
      let opts = '';
      zones.forEach((zz, i) => { if (MD.combat.zoneOpen(i)) opts += '<option value="' + i + '"' + (i === MD.combat.zi() ? ' selected' : '') + '>' + (zz.secret ? '✧ ' : (zones.slice(0, i + 1).filter(q => !q.secret).length) + '. ') + esc(zz.name) + (MD.combat.zoneCleared(i) ? ' ✓' : '') + '</option>'; });
      // Every slot is a .slot-wrap: the button on top and a control row below. The control row is always reserved once
      // Auto-Cast exists, so all buttons in the grid have the same height and the toggles line up.
      const ctl = inner => auto || inner ? '<div class="slot-auto">' + (inner || '') + '</div>' : '';
      const wrap = (btn, inner) => '<div class="slot-wrap">' + btn + ctl(inner) + '</div>';
      const slots = st.loadout.map((id, i) => {
        if (!id) return wrap('<button class="slot empty" data-action="tab" data-tab="abilities"><span class="nm">Empty slot ' + (i + 1) + '</span><span class="meta">Equip in Abilities</span></button>');
        const d = MD.data.abilities[id], modes = MD.evolution.hasModes(id);
        return wrap('<button class="slot" data-action="cast" data-slot="' + i + '" data-can="cast:' + i + '" data-k="slot' + i + '" data-tip="' + esc(d.description) + ' (key ' + (i + 1) + ')">' +
          '<span class="key">' + (i + 1) + '</span><span class="nm">' + esc(MD.abilities.displayName(id)) + '</span><span class="meta" data-k="slotm' + i + '"></span><span class="cd" data-k="slotcd' + i + '"></span></button>',
          (auto ? toggle(st.autoCast[id], 'toggleAuto', 'Auto', 'data-id="' + id + '"') : '') +
          (modes ? '<button class="btn sm ghost" data-action="cycleMode" data-id="' + id + '" data-can="modeSwitch:' + id + '" data-tip="Switch mode (' + MD.evolution.MODE_SWITCH_CD + 's cooldown in combat)">⇄ mode</button>' : ''));
      }).join('');
      // Stand slot (JoJo): shown once you own a Stand or have reached the JoJo realm
      const hasStands = Object.keys(st.abilities).some(id => MD.abilities.isStand(id)), sid = st.stand;
      const standSlot = !(hasStands || st.realm.unlocked.jojo) ? '' : !sid
        ? wrap('<button class="slot stand empty" data-action="tab" data-tab="abilities"><span class="key">S</span><span class="nm">「Stand」 empty</span><span class="meta">' + (hasStands ? 'Summon one in Abilities' : 'Copy one from a Stand user') + '</span></button>')
        : wrap('<button class="slot stand" data-action="castStand" data-can="castStand" data-k="standslot" data-tip="' + esc(MD.data.abilities[sid].description) + ' (key S)"><span class="key">S</span><span class="nm">「' + esc(MD.abilities.displayName(sid)) + '」</span><span class="meta" data-k="standm"></span><span class="cd" data-k="standcd"></span></button>',
          auto ? toggle(st.autoCast[sid], 'toggleAuto', 'Auto', 'data-id="' + sid + '"') : '');
      // Hero slot (To Be Hero X): shown once you own a hero power or have found the realm
      const hasHeroes = MD.heroX.owned().length > 0, hid = MD.heroX.slotted();
      const heroSlot = !(hasHeroes || st.realm.unlocked.herox) ? '' : !hid
        ? wrap('<button class="slot hero empty" data-action="tab" data-tab="abilities"><span class="key">H</span><span class="nm">⭐ Hero: none</span><span class="meta">' + (hasHeroes ? 'Choose one in Abilities › Heroes' : 'Spar with heroes in the Hero Tower') + '</span></button>')
        : wrap('<button class="slot hero" data-action="castHero" data-can="castHero" data-k="heroslot" data-tip="' + esc(MD.data.abilities[hid].description) + ' Power ×' + MD.heroX.heroMult().toFixed(2) + ' from Trust (key H)"><span class="key">H</span><span class="nm">⭐ ' + esc(MD.abilities.displayName(hid)) + '</span><span class="meta" data-k="herom"></span><span class="cd" data-k="herocd"></span></button>',
          auto ? toggle(st.autoCast[hid], 'toggleAuto', 'Auto', 'data-id="' + hid + '"') : '');
      // Arm slot (ULTRAKILL): Feedbacker or Knuckleblaster, key G. Shown once you own an arm or have found the realm.
      const UK = MD.ultrakill, aid = st.arm, hasArms = UK.arms().some(id => MD.abilities.owned(id));
      const armSlot = !(hasArms || st.realm.unlocked.ultrakill) ? '' : !aid
        ? wrap('<button class="slot arm empty" data-action="armView"><span class="key">G</span><span class="nm">🤜 Arm: none</span><span class="meta">' + (hasArms ? 'Choose one in Abilities › Arsenal' : 'Handed out in Hell') + '</span></button>')
        : !UK.armUsable()
        ? wrap('<button class="slot arm locked" data-action="armView" data-tip="' + esc(MD.data.abilities[aid].description) + '"><span class="key">G</span><span class="nm">🔒 ' + esc(MD.abilities.displayName(aid)) + '</span><span class="meta">Earn it: beat Minos Prime</span></button>')
        : wrap('<button class="slot arm" data-action="castArm" data-can="castArm" data-k="armslot" data-tip="' + esc(MD.data.abilities[aid].description) + ' (key G)"><span class="key">G</span><span class="nm">🤜 ' + esc(MD.abilities.displayName(aid)) + '</span><span class="meta" data-k="armm"></span><span class="cd" data-k="armcd"></span></button>',
          auto ? toggle(st.autoCast[aid], 'toggleAuto', 'Auto', 'data-id="' + aid + '"') : '');
      // Servant slot (Fate): the button releases the Noble Phantasm at 100% NP; the control row spends a Command Seal
      const hasServants = MD.fate.owned().length > 0, vid = MD.fate.servant();
      const sealBtn = '<button class="btn sm ghost" data-action="commandSeal" data-can="commandSeal" data-k="sealbtn" data-tip="Command Seal: fill the NP gauge to 100% at once. One returns every ' + Math.round(MD.fate.sealEvery() / 60) + ' minutes.">✋ Seal</button>';
      const drafting = MD.grailWar.drafting();
      const servantSlot = !(hasServants || st.realm.unlocked.fate) ? '' : !vid && drafting
        ? wrap('<button class="slot servant empty" data-action="tab" data-tab="raids"><span class="key">N</span><span class="nm">Grail Draft</span><span class="meta">Send a drafted Servant (Raids › Events)</span></button>')
        : !vid
        ? wrap('<button class="slot servant empty" data-action="tab" data-tab="abilities"><span class="key">N</span><span class="nm">Servant: none</span><span class="meta">' + (hasServants ? 'Form a contract in Abilities' : 'Analyse a Servant fully') + '</span></button>')
        : wrap('<button class="slot servant" data-action="releaseNP" data-can="releaseNP" data-k="npslot" data-tip="' + esc(MD.abilities.hidden(vid) ? '???' : MD.fate.npName(vid)) + ' — fires when the NP gauge is full (key N)"><span class="key">N</span><span class="nm">' + MD.data.servantClasses[MD.fate.cls()].icon + ' ' + esc(MD.abilities.shownName(vid)) + '</span><span class="meta" data-k="npm"></span><span class="np-fill" data-k="npfill"></span></button>',
          (auto && MD.abilities.owned(vid) ? toggle(st.autoCast[vid], 'toggleAuto', 'Auto', 'data-id="' + vid + '"') : '') + sealBtn);
      // Path slot (Honkai: Star Rail): shown once the realm is found; opens the Paths dialog (key W)
      const SRp = MD.starrail.path(), PP = MD.data.starrailConfig.paths, pOpen = Object.keys(PP).filter(MD.starrail.pathOpen).length;
      const pathSlot = !st.realm.unlocked.starrail ? '' : !SRp
        ? wrap('<button class="slot path empty" data-action="srPath" data-tip="Choose a Path to walk (key W)."><span class="key">W</span><span class="nm">✦ Walk a Path</span><span class="meta">' + pOpen + '/9 Paths lit</span></button>')
        : wrap('<button class="slot path" data-action="srPath" data-tip="' + esc(PP[SRp].name + ' (' + PP[SRp].aeon + '): ' + PP[SRp].text + (SRp === 'elation' && MD.starrail.godMode() ? '. ' + MD.data.starrailConfig.ahaFavourite.text : '')) + '. Click to change Path (key W)."><span class="key">W</span><span class="nm">' + PP[SRp].icon + ' ' + esc(PP[SRp].name) + '</span><span class="meta">' + (SRp === 'elation' && MD.starrail.godMode() ? '★ Aha\'s fave' : esc(PP[SRp].aeon) + ' · ' + pOpen + '/9 lit') + '</span></button>');
      return '<div class="grid grid-combat"><div class="stack"><div class="card">' +
        '<div data-k="raidbar"></div>' +
        (MD.codes.on('ironman') ? '<div class="event-strip iron-strip" role="note">⛓ <b>Ironman</b> — one defeat deletes the game in save slot ' + MD.saveManager.active() + '.</div>' : '') +
        (MD.beingX.trial() ? '<div class="event-strip" role="note">' + esc(MD.beingX.trialText()) + (MD.beingX.here() ? ' <b>Active here.</b>' : '') + '</div>' : '') +
        (MD.cabbage.unlocked() && MD.cabbage.active() && !MD.combat.rt.raid ? '<div class="event-strip">🥬 <b>Cabbage Season</b> in KonoSuba — <span data-k="cabbageLeft"></span> left · ' + MD.state.cabbage.caught + ' caught' + (MD.state.realm.current !== 'konosuba' ? ' <button class="btn sm" data-action="goCabbage">Go to KonoSuba</button>' : '') + (MD.mgs.canExplode() ? ' <button class="btn sm primary" data-action="mgsExplode" data-tip="Once per season: Explosion catches the whole flock (' + MD.data.minigameConfig.explosion.catches + ' cabbages).">💥 EXPLOSION!</button>' : '') + '</div>' : '') +
        (MD.alchemy.active() ? (() => { const k = MD.alchemy.stone() ? null : MD.alchemy.material(), pick = MD.state.alchemy.pick;
          return '<div class="event-strip" role="note">⚗ <b>Equivalent Exchange</b> — ' + (MD.alchemy.stone() ? 'the Philosopher\'s Stone pays for every cast' : k ? 'casts are paid with ' + MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) + ' (' + fmt(MD.resources.itemCount(k)) + ')' + (pick && k === pick ? ', your choice' : ', the most plentiful') : 'nothing to pay with: double mana') +
            ' <button class="btn sm ghost" data-action="alchemyPick" style="margin-left:6px">Choose…</button></div>'; })() : '') +
        (MD.quartet.active() ? (() => { const w = MD.quartet.worlds(), all = MD.data.quartetConfig.worlds, miss = all.filter(r => !w.includes(r)), pct = Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1));
          return '<div class="event-strip" role="note">🔴 <b>Band Together!</b> ' + w.length + '/4 worlds in your loadout (' + (pct > 0 ? '+' : '') + pct + '% damage' + (w.length === all.length ? ', +30% XP and Essence' : '') + ')' + (miss.length ? ' · missing: ' + miss.map(r => esc(MD.data.realms[r].name)).join(', ') : '') + '</div>'; })() : '') +
        (MD.diaries.active() ? '<div class="event-strip" role="note">' + MD.diaries.season().icon + ' <b>' + esc(MD.diaries.season().name) + ' in Tempest</b> — ' + esc(MD.diaries.season().desc) + ' · next season in <span class="mono" data-until="' + (Date.now() + MD.diaries.left()) + '">' + MD.fmtTime(MD.diaries.left() / 1000) + '</span></div>' : '') +
        (MD.fool.active() ? '<div class="event-strip" role="note">🃏 <b>The Fool\'s World</b> <span class="mono" data-k="foolState"></span> — every ' + MD.data.foolConfig.period + ' s the field is sealed for ' + MD.data.foolConfig.sealed + ' s: magic skills cannot be cast, basic attacks and physical skills +' + Math.round(100 * MD.data.foolConfig.fist) + '%, enemy casters\' spells fizzle. Bring a physical skill.</div>' : '') +
        (MD.realms.has('weaknessBreak') ? (() => { const p = MD.starrail.path(), P = MD.data.starrailConfig.paths;
          return '<div class="event-strip" role="note">✦ ' + (MD.realms.has('weaknessBreak') ? '<b>Weakness Break</b> — weak elements wear Toughness down; a break stuns and opens a +25% window · ' : '') + 'Path: ' + (p ? P[p].icon + ' <b>' + esc(P[p].name) + '</b>' : 'none') + ' (slot W)</div>'; })() : '') +
        U.ukStrip() +
        (MD.between.inRealm() ? '<div class="event-strip finale" role="note">🔊 <b>Echoes</b> — every enemy here brings a rule from its world. <span data-k="betweenState"></span></div>' : '') +
        (MD.gintama.active() && !MD.combat.rt.raid ? '<div class="event-strip" role="note">' + MD.gintama.def().icon + ' <b>' + esc(MD.gintama.def().name) + '</b> — ' + esc(MD.gintama.def().desc) + '</div>' : '') +
        (MD.abyss.level() ? '<div class="event-strip abyss-strip" role="note">🩸 <b>Strain of ascending</b> (layer ' + MD.abyss.level() + ': ' + esc(MD.data.abyssConfig.layers[MD.abyss.level()]) + ') — −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP' + (MD.abyss.numb() ? ', no telegraphs' : '') + ' · <span class="mono" data-until="' + MD.state.abyss.until + '">' + MD.fmtTime(MD.abyss.left()) + '</span> left</div>' : '') +
        '<div class="zone-bar"' + (MD.combat.rt.raid || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active() ? ' style="display:none"' : '') + '><select data-change="zone" aria-label="Zone">' + opts + '</select>' +
        '<div class="zp"><div class="bar-label"><span data-tip="' + esc(z.desc) + '">Exploring ' + esc(z.name) + ' <span class="dim">ⓘ</span></span><b data-k="zkills"></b></div>' + bar('xp', 'zbar') + '</div>' +
        (MD.sage.has('scentTracking') ? (() => { const t = MD.combat.huntTarget(z); return '<button class="btn sm' + (t ? ' primary' : '') + '" data-action="huntPick" data-tip="' + (t ? 'Hunting ' + esc(MD.data.enemies[t].name) + ': about ' + Math.round(MD.combat.huntShare() * 100) + '% of encounters. Click to change or stop.' : 'Scent Tracking: choose an enemy of this zone to hunt.') + '">🎯 ' + (t ? esc(MD.data.enemies[t].name) : 'Hunt') + '</button>'; })() : '') +
        (z.boss ? '<button class="btn sm" data-action="boss" data-can="boss" data-k="bossbtn" data-tip="Challenge ' + esc(MD.data.enemies[z.boss].name) + '. Available after exploring the zone.">★ Challenge ' + esc(MD.data.enemies[z.boss].name) + '</button>' : '') +
        '</div>' +
        '<div class="arena">' +
        '<div class="fighter"><div class="who">' + U.pfpAvatar() + '<div><div class="nm">' + esc(st.player.name) + '</div><div class="sub" data-k="psub"></div></div></div>' +
        '<div><div class="bar-label"><span>HP</span><b data-k="php"></b></div>' + bar('hp thick', 'phpb') + '</div>' +
        '<div><div class="bar-label"><span>Mana</span><b data-k="pmp"></b></div>' + bar('mana', 'pmpb') + '</div>' +
        '<div><div class="bar-label"><span>Next attack</span></div>' + bar('xp', 'patk') + '</div>' +
        '<div class="statuses" data-k="pst"></div></div>' +
        '<div class="vs">VS</div>' +
        '<div class="fighter" data-k="efighter"><div data-k="ebody"></div></div>' +
        '</div>' +
        '<div class="actions">' + slots +
        (MD.combat.autoAttack() ? '' : wrap('<button class="slot attack" data-action="attack" data-can="attack" data-tip="A basic attack. Auto-attack is off, so you swing yourself. Key A."><span class="key">A</span><span class="nm">⚔ Attack</span><span class="meta" data-k="atkm"></span><span class="cd" data-k="atkcd"></span></button>')) +
        wrap('<button class="slot focus" data-action="focus" data-can="focus" data-tip="Great Sage concentrates on the current enemy: +' + MD.sage.FOCUS_AMOUNT + '% analysis (before bonuses). Key F."><span class="key">F</span><span class="nm">◉ Focus Analysis</span><span class="meta" data-k="focm"></span><span class="cd" data-k="foccd"></span></button>') +
        wrap('<button class="slot absorb" data-action="absorbCorpse" data-can="absorbCorpse" data-tip="Predator absorbs the last enemy you defeated but did not absorb (auto-absorb off, or not enough mana). Costs mana. Key B."><span class="key">B</span><span class="nm">🌀 Absorb</span><span class="meta" data-k="absm"></span></button>') +
        '</div>' + (standSlot + heroSlot + armSlot + servantSlot + pathSlot ? '<div class="actions actions-extra" aria-label="Stand, Hero, Arm, Servant and Path">' + standSlot + heroSlot + armSlot + servantSlot + pathSlot + '</div>' : '') +
        (!auto ? '<p class="dim" style="margin:8px 0 0;font-size:12.5px">Abilities are manual (click or number keys) until Great Sage researches <b>Parallel Thought: Auto-Cast</b>. Manual casts always train mastery twice as fast.</p>' : '') +
        (st.tempest.party.length ? '<div class="party-row" data-k="party"></div>' : '') +
        (st.realm.current === 'herox' ? '<div class="trust-row" data-tip="Trust is your power in this realm (−30% to +50% damage). Wins raise it; defeats cost ' + (-MD.data.trustConfig.perDefeat) + '.">🤝 Trust <b data-k="trustc"></b> / ' + MD.data.trustConfig.max + '</div>' : '') +
        (MD.presets.list().length ? '<div class="preset-row"><span class="dim">Presets</span>' + MD.presets.list().map((p, i) => '<button class="chip-btn' + (MD.presets.matches(i) ? ' on' : '') + '" data-action="presetApply" data-i="' + i + '">' + esc(p.name) + '</button>').join('') + '</div>' : '') +
        '<div class="actions-sub">' +
        toggle(MD.combat.autoAttack(), 'toggleAutoAttack', 'Auto-attack') +
        toggle(st.predator.autoAbsorb, 'toggleAbsorb', 'Auto-absorb (costs mana)') +
        (routine ? toggle(st.combat.autoAdvance, 'toggleAutoAdvance', 'Auto-advance zones') + toggle(st.combat.autoBoss, 'toggleAutoBoss', 'Auto-challenge bosses') : '<span class="dim" style="font-size:12.5px" data-tip="Research Combat Routine: Auto-Advance to automate zone progression.">Zone automation: not yet researched</span>') +
        '</div></div>' +
        (MD.codes.on('dpsMeter') ? '<div class="card"><div class="card-head"><h2>📊 DPS meter</h2><span class="dim" style="font-size:12px">last ' + MD.codes.WINDOW + ' s of game time</span></div><div data-k="dps"></div></div>' : '') +
        '<div class="card"><div class="card-head"><h2>Combat Log</h2><span class="dim" style="font-size:12px">newest first</span></div><ul class="log" data-k="clog"></ul></div>' +
        '</div>' +
        '<div class="stack"><div data-k="style"></div><div class="card sage-card"><div class="card-head"><h2>' + esc(MD.evolution.uniqueName('greatSage')) + ' · Analysis</h2><span class="kicker" data-k="sagelvl"></span></div><div data-k="sagebody"></div></div></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state, rt = MD.combat.rt, s = MD.stats.get(), p = st.player, z = MD.combat.zone(), prog = MD.combat.progress();
      const zk = MD.combat.kills(MD.combat.zi());
      setText(k.zkills, Math.min(zk, z.killsToClear) + '/' + z.killsToClear + (z.boss ? (MD.combat.bossDone(MD.combat.zi()) ? ' · boss ✓' : ' · boss') : ''));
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
        const en = f.enemy, tier = tierOf(en.id), key = en.id + '|' + en.boss + '|' + tier + '|' + (en.named ? en.name : '');
        if (k.ebody._key !== key) {
          k.ebody._key = key;
          k.ebody.innerHTML = '<div class="who"><div class="avatar">' + MD.codes.icon(en.def) + '</div><div><div class="nm">' + (en.boss ? '★ ' : '') + esc(en.name) + '</div><div class="sub">' + esc(en.def.kind) + ' · ' + MD.threat.text(Math.sqrt(en.maxHp * en.atk) * MD.threat.EP_K, true) + ' · ' + (tier >= 1 ? 'ATK ' + approx(en.atk, tier) + ' · DEF ' + approx(en.armor, tier) : 'stats unknown') + '</div></div></div>' +
            '<div><div class="bar-label"><span>HP</span><b data-e="hp"></b></div><div class="bar hp thick"><i data-e="hpb"></i></div></div>' +
            '<div class="dim" style="font-size:12.5px" data-e="tm"></div><div data-e="tele"></div><div class="statuses" data-e="st"></div>';
          k.ebody._e = {}; k.ebody.querySelectorAll('[data-e]').forEach(n => { k.ebody._e[n.dataset.e] = n; });
          setCls(k.efighter, 'boss', en.boss); setCls(k.efighter, 'named', !!en.named); // Named Monster: Magicule Sense
          setCls(k.efighter, 'menacing', en.boss && MD.codes.on('menacing') && !st.settings.reduceMotion); // MENACING
        }
        const E = k.ebody._e;
        const prevHp = k.efighter._hp;
        setText(E.hp, tier >= 2 ? fmt(Math.max(0, en.hp)) + ' / ' + fmt(en.maxHp) : tier === 1 ? MD.fmtPct(Math.max(0, en.hp / en.maxHp)) : '?');
        setW(E.hpb, en.hp / en.maxHp);
        if (prevHp != null && en.hp < prevHp - en.maxHp * 0.01 && !st.settings.reduceMotion) { k.efighter.classList.remove('hit'); void k.efighter.offsetWidth; k.efighter.classList.add('hit'); }
        k.efighter._hp = en.hp;
        const tr = en.def.traits, s2 = MD.stats.get(), bits = [];
        if (tr.deadline) { const lim = tr.deadline.sec * (tr.deadline.curse ? 1 + s2.curseTime : 1); bits.push('⏳ ' + Math.max(0, lim - f.elapsed).toFixed(0) + 's left'); }
        if (tr.flee) bits.push('Flees in ' + Math.max(0, tr.flee.after - f.elapsed).toFixed(1) + 's');
        if (en.barrierUp) bits.push('🛡 Barrier: needs a single hit ≥ ' + tr.barrier.minMult + '× ATK');
        if (en.stolen > 0) bits.push('Holding ' + fmt(en.stolen) + ' of your Essence');
        if (en.atkStacks > 0) bits.push('Gorged: ATK ×' + (1 + en.atkStacks).toFixed(1));
        if (rt.raid && tr.devour) bits.push('Corpses left: ' + rt.raid.corpses);
        const insg = MD.combat.insight(en.id); if (insg > 0) bits.push('Insight ' + insg + ' (+' + (6 * insg) + '% dmg, −' + (6 * insg) + '% taken)');
        if (tr.possession && en.possessions) bits.push('Possessed ' + en.possessions + '/' + tr.possession.times + ' times');
        if (tr.servantClass) { const sc = MD.data.servantClasses[tr.servantClass], fa = MD.fate.affinity(en.def); bits.push(sc.icon + ' ' + sc.name + ' class — ' + fa.text); }
        if (en.charging && !MD.combat.chargeVisible(en)) bits.push('…something is building up');
        if (MD.abyss.depth()) bits.push('🕳 Layer ' + MD.abyss.depth() + ' (+' + Math.round(100 * MD.data.abyssConfig.lootPerLayer * MD.abyss.depth()) + '% Essence and materials)');
        if (MD.abyss.level()) bits.push('🩸 Strain of ascending (layer ' + MD.abyss.level() + '): −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP, ' + MD.fmtTime(MD.abyss.left()) + ' left' + (MD.abyss.numb() ? ' — your senses are gone' : MD.abyss.bleeding() ? ' — bleeding' : ''));
        if (MD.fool.active()) bits.push(MD.fool.sealed() ? '🃏 SEALED — no magic, fists +' + Math.round(100 * MD.data.foolConfig.fist) + '% (' + MD.fool.left().toFixed(0) + 's)' : '🃏 Seal in ' + MD.fool.left().toFixed(0) + 's');
        if (tr.caster && MD.fool.active()) bits.push('Caster: its spells fizzle while sealed');
        if (MD.shield.active()) bits.push('🛡 Legendary Shield: your hits 10%; every hit you take is countered (×' + MD.shield.counterMult().toFixed(1) + ' ATK); Raphtalia and Filo strike');
        if (en.tough != null && MD.starrail.active()) { const els = Object.keys(en.def.affinity).filter(e => en.def.affinity[e] > 1); bits.push(MD.starrail.broken(en) ? '💥 Broken: +25% damage taken' : 'Toughness ' + Math.ceil(en.tough) + '/' + en.toughMax + ' · weak to ' + (MD.starrail.godMode() ? 'everything (God Mode)' : els.length ? els.map(e => MD.data.elements[e].icon).join('') : 'nothing')); }
        if (MD.gintama.active()) { const d = MD.gintama.def(); bits.push(d.icon + ' ' + d.name + ' · ' + MD.state.gintama.left + ' wins to the next episode'); }
        if (MD.alchemy.active()) { const ex = MD.alchemy.stone() ? 'the Philosopher\'s Stone' : MD.alchemy.material(); bits.push('⚗ Equivalent Exchange: ' + (ex ? 'casts paid with ' + esc(MD.data.items[ex] ? MD.data.items[ex].name + ' (' + fmt(MD.resources.itemCount(ex)) + ')' : ex) + ', +50% damage' : 'nothing to pay with — double mana')); }
        if (MD.quartet.active()) { const w = MD.quartet.worlds(); bits.push('🔴 Quartet ' + w.length + '/4 (' + (w.length ? '+' : '') + Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1)) + '% damage)'); }
        if (MD.saiki.active()) bits.push('👀 Attention ' + Math.round(MD.saiki.attention()) + '%' + (MD.saiki.noticed() ? ' — everyone noticed' : ''));
        if (tr.domain && !MD.jujutsu.domainOn(en)) bits.push('🌀 Domain in ' + Math.max(0, tr.domain.every - (en.domainT || 0)).toFixed(0) + 's');
        if (tr.diablosDrop && !en.dropped) bits.push('🩸 Drop of Diablos below ' + MD.fmtPct(tr.diablosDrop.below));
        if (en.trial) { const tr0 = MD.data.towerRules[en.trial]; bits.push('⚖ Being X\'s trial: ' + tr0.icon + ' ' + tr0.name); }
        const nerd = MD.codes.nerd(en); if (nerd) bits.push(nerd);
        setText(E.tm, bits.join(' · '));
        setHTML(E.st, statusChips(en.statuses, false) + (en.enraged ? '<span class="chip status bad">⚡ Enraged' + (en.statuses.some(x => x.id === 'weaken') ? ' (suppressed)' : '') + '</span>' : '') + (en.reforms ? '<span class="chip status bad">Reformed ' + en.reforms + '×</span>' : '') +
          (MD.jujutsu.domainOn(en) ? '<span class="chip status bad">🌀 ' + esc(tr.domain.name) + ' · sure-hit ×' + MD.jujutsu.domainMult(en, s2).toFixed(1) + ' · ' + Math.max(0, en.domainUntil - f.elapsed).toFixed(1) + 's</span>' : ''));
        if (en.charging && MD.combat.chargeVisible(en)) {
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
        const sealed = MD.fool.blocks(id); // Akashic Records: The Fool's World
        setText(k['slotm' + i], sealed ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k['slotcd' + i].style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k['slot' + i], 'ready', !sealed && cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k['slot' + i], 'nomana', sealed || p.mana < info.cost);
      });
      if (k.npslot && MD.fate.servant()) {
        const np = MD.fate.np;
        setText(k.npm, 'NP ' + Math.floor(np) + '% · ✋' + MD.fate.seals());
        k.npfill.style.width = np.toFixed(0) + '%';
        setCls(k.npslot, 'ready', np >= 100 && rt.phase === 'fighting');
      }
      if (k.sealbtn) setText(k.sealbtn, '✋ Seal ×' + MD.fate.seals());
      if (st.hero && k.heroslot) {
        const hd = st.hero, cd = rt.cooldowns[hd] || 0, info = MD.abilities.activeInfo(hd);
        setText(k.herom, MD.fool.blocks(hd) ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.herocd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.heroslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k.heroslot, 'nomana', p.mana < info.cost);
      }
      if (k.trustc) setText(k.trustc, String(Math.floor(MD.state.trust.value)));
      if (k.betweenState) setHTML(k.betweenState, U.betweenState());
      if (k.foolState) setText(k.foolState, !MD.combat.rt.fight ? '' : MD.fool.sealed() ? '· SEALED ' + MD.fool.left().toFixed(0) + 's' : '· seal in ' + MD.fool.left().toFixed(0) + 's');
      if (k.cabbageLeft) { const left = MD.cabbage.endsAt() - Date.now(); if (left <= 0 || !MD.cabbage.active()) U.markDirty('combat'); else setText(k.cabbageLeft, MD.fmtTime(left / 1000)); }
      else if (MD.cabbage.active() && MD.cabbage.unlocked() && !MD.combat.rt.raid && U._cabbageOn !== true) { U._cabbageOn = true; U.markDirty('combat'); }
      if (!MD.cabbage.active()) U._cabbageOn = false;
      if (st.arm && k.armslot) {
        const ad = st.arm, cd = rt.cooldowns[ad] || 0, info = MD.abilities.activeInfo(ad);
        setText(k.armm, (info.cost ? fmt(info.cost, 1) + ' MP · ' : '') + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.armcd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.armslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
      }
      if (k.ukRank) { const UK = MD.ultrakill, C0 = MD.data.ultrakillConfig, ri = UK.rankIndex(), R = C0.ranks, nx = R[ri + 1], pts = UK.points();
        if (k.ukRank._r !== ri) { k.ukRank._r = ri; k.ukRank.className = 'uk-rank r' + ri; setText(k.ukRank, R[ri].name.toUpperCase()); }
        k.ukMeter.style.width = (100 * (nx ? (pts - R[ri].pts) / (nx.pts - R[ri].pts) : 1)).toFixed(1) + '%';
        if (k.ukFishT) setText(k.ukFishT, UK.fishing() ? 'Fishing… ' + Math.ceil(UK.st().fishing) + ' s' : 'Fish');
        if (k.ukEatT) setText(k.ukEatT, UK.eatCd > 0 ? Math.ceil(UK.eatCd) + ' s' : '');
        setText(k.ukMult, '×' + UK.rewardMult().toFixed(2) + ' rewards · ' + Math.round(pts) + ' style' + (UK.hardShown() > 0 ? ' · 🩸 Hard Damage −' + fmt(UK.hardShown()) + ' max HP' : '')); }
      if (st.stand && k.standslot) {
        const sd = st.stand, cd = rt.cooldowns[sd] || 0, info = MD.abilities.activeInfo(sd);
        setText(k.standm, MD.fool.blocks(sd) ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.standcd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.standslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k.standslot, 'nomana', p.mana < info.cost);
      }
      if (k.party) setHTML(k.party, '<span class="dim">Party:</span> ' + st.tempest.party.map(id => { const a = MD.data.allies[id], cd = MD.tempest.cds[id]; return '<span class="chip' + (cd != null && cd <= 0.5 ? ' weak' : '') + '" title="' + esc(a.assist.name) + '">' + a.icon + ' ' + esc(a.name) + ' · ' + (rt.phase === 'fighting' && cd != null ? (cd > 0 ? cd.toFixed(0) + 's' : 'now') : esc(a.assist.name)) + '</span>'; }).join(' '));
      if (k.atkm) { const iv = MD.stats.get().interval, left = Math.max(0, iv - rt.pTimer); setText(k.atkm, left > 0.05 ? left.toFixed(1) + 's' : 'ready'); k.atkcd.style.height = (100 * left / iv).toFixed(0) + '%'; setCls(k.atkm.parentNode, 'ready', MD.combat.canAttack()); }
      { const c = rt.corpse; setText(k.absm, c ? c.name + ' · ' + fmt(MD.predator.manaCost(c.id), 1) + ' MP' : 'no target'); }
      setText(k.focm, MD.sage.FOCUS_COST + ' MP · ' + (rt.focusCd > 0 ? rt.focusCd.toFixed(1) + 's' : 'ready'));
      if (k.foccd) k.foccd.style.height = (100 * rt.focusCd / MD.sage.FOCUS_CD).toFixed(0) + '%';
      if (k.bossbtn && f && f.enemy.boss) setText(k.bossbtn, '★ Boss fight in progress');

      // Raid banner
      if (rt.raid) {
        const r = MD.data.raids[rt.raid.id], ph = r.phases[rt.raid.phase];
        setHTML(k.raidbar, '<div class="raid-banner' + (MD.data.realms[r.realm].finale ? ' finale' : '') + '"><div><div class="kicker">Raid · ' + esc(MD.data.realms[r.realm].name) + '</div><b>' + r.icon + ' ' + esc(r.name) + '</b> — phase ' + (rt.raid.phase + 1) + '/' + r.phases.length + ': ' + esc(ph ? ph.name : '') +
          (ph && ph.waves > 1 ? ' (wave ' + Math.min(ph.waves, rt.raid.wave + 1) + '/' + ph.waves + ')' : '') + '</div><button class="btn sm danger" data-action="abandonRaid">Abandon</button></div>');
      } else if (MD.grailWar.active() && MD.grailWar.drafting()) {
        const c = MD.grailWar.current(), m = MD.data.grailMasters[c.master], cfg = MD.data.grailWarConfig, r = MD.grailWar.run(), sv = r.active && MD.data.abilities[r.active];
        const left = MD.grailWar.draftAlive().length, what = r.phase === 'draft' ? 'Draft your Servants' : r.phase === 'pick' ? 'Choose who fights' : '';
        setHTML(k.raidbar, '<div class="raid-banner grail-banner"><div><div class="kicker">Grail Draft · ' + cfg.rounds[c.round] + ' (' + (c.round + 1) + '/3) · ' + left + '/' + MD.data.grailDraftConfig.picks + ' Servants standing</div><b>' + m.icon + ' ' + esc(m.name) + '</b> — Servant ' + (c.wave + 1) + '/3' + (c.wave === 2 ? ' (ace)' : '') + ' · ' + esc(MD.data.enemies[c.enemy].name) +
          (sv ? ' · yours: ' + MD.data.servantClasses[sv.servant].icon + ' ' + esc(MD.abilities.shownName(r.active)) : '') + '</div><div class="row" style="gap:6px">' + (what ? '<button class="btn sm primary" data-action="tab" data-tab="raids">' + what + '</button>' : '') + '<button class="btn sm danger" data-action="gdForfeit">Leave</button></div></div>');
      } else if (MD.grailWar.active()) {
        const c = MD.grailWar.current(), m = MD.data.grailMasters[c.master], cfg = MD.data.grailWarConfig;
        setHTML(k.raidbar, '<div class="raid-banner grail-banner"><div><div class="kicker">Holy Grail War · ' + cfg.rounds[c.round] + ' (' + (c.round + 1) + '/3)</div><b>' + m.icon + ' ' + esc(m.name) + '</b> — Servant ' + (c.wave + 1) + '/3' + (c.wave === 2 ? ' (ace)' : '') + ' · ' + esc(MD.data.enemies[c.enemy].name) + '</div><button class="btn sm danger" data-action="gwForfeit">Forfeit</button></div>');
      } else if (MD.simrun.active()) {
        const r = MD.simrun.run(), P = MD.data.starrailConfig.paths[r.path], kind = MD.simrun.kind(r.fight);
        setHTML(k.raidbar, '<div class="raid-banner sr-banner sr-' + r.path + '"><div><div class="kicker">Simulated Run · difficulty ' + r.level + ' · the Path of ' + esc(P.name) + ' · ' + r.picks.length + ' blessing' + (r.picks.length === 1 ? '' : 's') + (r.res ? ' · Resonance' : '') + '</div><b>' + P.icon + ' Fight ' + r.fight + '/' + MD.data.simrunConfig.fights + '</b>' + (kind !== 'regular' ? ' — ' + kind : '') + (r.offer ? ' · <b>choose a blessing</b>' : '') + '</div><button class="btn sm danger" data-action="srLeave" data-tip="End the run now. You keep the rewards for the fights you won.">Leave</button></div>');
      } else if (MD.rift.active()) {
        const c = MD.state.tower.climb, fl = MD.tower.cur(c.floor), wk = MD.rift.weekly(c.week), bn = MD.data.riftBoons[wk.boon];
        setHTML(k.raidbar, '<div class="raid-banner tower-banner rift-banner"><div><div class="kicker">Multiverse Rift · this week\'s best ' + MD.rift.st().best + ' · 💠 ' + fmt(MD.rift.st().shards) + '</div><b>🌀 Floor ' + fl.floor + '</b>' + (fl.boss ? ' — guardian' : '') + ' — ' + fl.rules.map(r => MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name)).join(' · ') + ' · ' + bn.icon + ' ' + esc(bn.name) + '</div><button class="btn sm danger" data-action="towerLeave">Leave the Rift</button></div>');
      } else if (MD.tower.active()) {
        const fl = MD.tower.floor(MD.state.tower.climb.floor);
        setHTML(k.raidbar, '<div class="raid-banner tower-banner"><div><div class="kicker">Infinite Tower · record ' + MD.state.tower.best + '</div><b>♜ Floor ' + fl.floor + '</b>' + (fl.rules.length ? ' — ' + fl.rules.map(r => MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name)).join(', ') : '') + '</div><button class="btn sm danger" data-action="towerLeave">Stop climbing</button></div>' + PANELS.tower.eventCard());
      } else if (MD.dungeons.active()) {
        const run = MD.dungeons.run(), dd = MD.dungeons.def(run.id);
        setHTML(k.raidbar, '<div class="raid-banner dungeon-banner"><div><div class="kicker">Dungeon · ' + esc(MD.data.realms[dd.realm].name) + '</div><b>' + dd.icon + ' ' + esc(dd.name) + '</b> — floor ' + run.floor + (run.boons.length ? ' · ' + run.boons.length + ' boon' + (run.boons.length > 1 ? 's' : '') : '') + ' · satchel ◆ ' + fmt(run.satchel.essence) + '</div>' +
          (run.room ? '<button class="btn sm danger" data-action="dgGiveUp">Give up</button>' : '<button class="btn sm primary" data-action="tab" data-tab="dungeons">Choose next room</button>') + '</div>');
      } else setHTML(k.raidbar, '');
      // Log
      setHTML(k.clog, rt.clog.slice().reverse().map(l => '<li class="' + l.type + '">' + esc(l.text) + '</li>').join(''));

      if (k.dps) { const D = MD.codes.dpsRows(), top = D.rows.slice(0, 10), mx = top.length ? top[0].dps : 1;
        setHTML(k.dps, !top.length ? '<p class="dim" style="margin:0">No damage dealt yet.</p>' : '<div class="dps-total">Total <b>' + fmt(D.total, 1) + '</b> /s</div>' +
          top.map(r => '<div class="dps-row"><span class="nm">' + esc(r.key) + '</span><span class="dps-bar"><i style="width:' + (100 * r.dps / mx).toFixed(1) + '%"></i></span><b>' + fmt(r.dps, 1) + '</b><span class="dim">' + MD.fmtPct(r.dps / Math.max(1e-9, D.total)) + '</span></div>').join('')); }
      if (k.style) setHTML(k.style, PANELS.combat.simrunHTML() + PANELS.combat.styleHTML()); // one feature per interface style (v1.105.0)
      document.body.classList.toggle('aha-tiny', MD.styles.joke('tiny'));
      // Great Sage card
      setText(k.sagelvl, 'Sage Lv ' + st.sage.level);
      setHTML(k.sagebody, PANELS.combat.sageHTML());
    },
    sageHTML() {
      const rt = MD.combat.rt, f = rt.fight;
      if (MD.codes.silent()) return '<p class="sage-voice">🔇 “…”</p><p class="dim" style="font-size:12.5px">Great Sage is silent (NO-SAGE challenge). It still analyses in the background — it just will not tell you anything.</p>';
      if (!f) return '<p class="sage-voice">“Report: no hostile presence. Proceeding to next encounter.”</p>';
      const en = f.enemy, e = en.def, a = MD.sage.analysis(e.id), t = tierOf(e.id), st = MD.state;
      let h = '<div class="bar-label"><span' + (t >= 1 ? ' data-tip="' + esc(e.desc) + '"' : '') + '>' + esc(e.name) + (t >= 1 ? ' <span class="dim">ⓘ</span>' : '') + ' · ' + MD.sage.TIER_TEXT[t] + '</span><b>' + a.toFixed(0) + '%</b></div><div class="bar research"><i style="width:' + a.toFixed(1) + '%"></i></div>';
      if (t < 1) h += '<p class="muted" style="margin-top:8px;font-size:13px"><span class="unknown">Unidentified ' + esc(e.kind) + '.</span></p>'; // the description: tooltip on the name (v1.98.0)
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
      const st = MD.state, out = [], z = MD.combat.zone(), prog = MD.combat.progress(), zi = MD.combat.zi();
      const zk = MD.combat.kills(zi), nxt = MD.combat.nextMain(zi);
      if (zk < z.killsToClear) out.push('Explore ' + z.name + ': ' + zk + '/' + z.killsToClear + ' encounters won.');
      else if (z.boss && !MD.combat.bossDone(zi)) out.push('Defeat the boss ' + MD.data.enemies[z.boss].name + ' (Combat → Challenge).');
      else if (nxt >= 0 && nxt <= MD.combat.maxZone()) out.push('Move on to ' + MD.combat.zone(nxt).name + '.');
      if (MD.combat.nextMain(MD.combat.maxZone()) < 0 && MD.combat.zoneCleared(MD.combat.maxZone())) out.push(MD.combat.realm().name + ' is conquered. Check the Realms tab for what comes next.');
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
      if (!st.sage.research.slots.length) { const avail = Object.keys(MD.data.research).filter(id => MD.sage.researchState(id) === 'available'); if (avail.length) out.push('Great Sage is idle: start a research project.'); }
      const Ev = MD.evolution;
      if (Ev.canEvolveSpecies()) out.push('You can evolve into ' + Ev.nextSpecies().name + ' (Evolution tab).');
      for (const sk of ['greatSage', 'predator']) if (Ev.canEvolveUnique(sk)) out.push(Ev.uniqueName(sk) + ' can evolve into ' + Ev.nextUnique(sk).name + '.');
      const readyNodes = Object.keys(MD.data.archetypes).filter(k => Ev.nodeStatus(k, Ev.nodes(k)).state === 'ready');
      if (readyNodes.length) out.push('Archetype nodes ready: ' + readyNodes.map(k => MD.data.archetypes[k].name).join(', ') + '.');
      if (MD.evolution.paths().primary && MD.evolution.rankStatus(MD.evolution.paths().primary).state === 'ready') out.push('A new ' + MD.data.archetypes[MD.evolution.paths().primary].name + ' rank is ready (primary path).');
      if (!MD.evolution.paths().secondary && Object.keys(MD.data.archetypes).some(k => MD.evolution.nodes(k) > 0 && !MD.evolution.pathOf(k))) out.push('Your secondary path is empty — put an archetype on it in Evolution.');
      const readyBranches = Object.keys(MD.data.branches).filter(id => MD.data.branches[id].some(b => Ev.branchStatus(id, b).ok));
      const evoReady = Object.keys(MD.data.skillEvolutions).filter(id => MD.abilities.canEvolveSkill(id).ok);
      if (evoReady.length) out.push('Skill evolution ready: ' + evoReady.map(id => MD.abilities.view(id).name + ' → ' + MD.abilities.evolutionFor(id).name).join(', ') + ' (Abilities tab).');
      const fuseReady = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.canFuse(id).ok);
      if (fuseReady.length) out.push('Skill Fusion ready: ' + fuseReady.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities tab).');
      if (readyBranches.length) out.push('Ability evolution available: ' + readyBranches.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities tab).');
      for (const r of MD.realms.list()) if (MD.realms.unlocked(r.id) && r.id !== st.realm.current && !(st.realm.progress[r.id] && Object.keys(st.realm.progress[r.id].zoneKills).length)) out.push('A new realm awaits: travel to ' + r.name + ' (Realms tab).');
      if (MD.prestige.canReincarnate() && !st.prestige.count) out.push('You can reincarnate for ' + MD.prestige.preview().total + ' Souls (Reincarnation tab).');
      if (MD.ascension.canAscend()) out.push('🐉 You can ascend as a True Dragon for ' + MD.ascension.preview().total + ' Dragon Factors (Reincarnation → Ascension).');
      if (MD.tempest.unlocked()) { const nm = Object.keys(MD.data.allies).filter(id => MD.tempest.canName(id)); if (nm.length) out.push('Ready to be named in Tempest: ' + nm.map(id => MD.data.allies[id].name).join(', ') + '.'); }
      if (MD.grailWar.active()) out.unshift((MD.grailWar.drafting() ? 'In the Grail Draft: ' : 'Fighting in the Holy Grail War: ') + MD.data.grailWarConfig.rounds[MD.grailWar.run().round] + '.');
      if (MD.rift.active()) out.unshift('In the Multiverse Rift: floor ' + st.tower.climb.floor + ' (this week\'s best ' + st.rift.best + ').');
      else if (MD.tower.active()) out.unshift('Climbing the Infinite Tower: floor ' + st.tower.climb.floor + ' (record ' + st.tower.best + ').');
      else if (MD.rift.unlocked() && !st.rift.runs) out.push('🌀 The Multiverse Rift has torn open (Tower tab → Multiverse Rift).');
      else if (MD.rift.unlocked() && st.rift.best === 0 && st.rift.week === MD.rift.week()) out.push('🌀 A new Rift week: ' + MD.rift.weekly().rules.map(r => MD.data.towerRules[r].name).join(' + ') + ', boon ' + MD.data.riftBoons[MD.rift.weekly().boon].name + '.');
      else if (MD.tower.unlocked() && !st.tower.climbs) out.push('The Infinite Tower has opened (Tower tab).');
      if (MD.dungeons.active()) { const run = MD.dungeons.run(); out.unshift('Dungeon run in progress: ' + MD.dungeons.def(run.id).name + ', floor ' + run.floor + ' (Dungeons tab).'); }
      else for (const id in MD.data.dungeons) if (MD.dungeons.unlocked(id) && !st.dungeons.best[id]) out.push('A dungeon has opened: ' + MD.data.dungeons[id].name + ' (Dungeons tab).');
      for (const id in MD.data.raids) if (!MD.data.raids[id].duel && MD.raids.unlocked(id) && !st.raids.cleared[id]) out.push('Raid available: ' + MD.data.raids[id].name + (MD.resources.itemCount(MD.data.raids[id].key) ? ' — you have a key.' : ' — craft its key in Gear & Crafting.'));
      const craftable = Object.keys(MD.data.recipes).filter(id => MD.equipment.canCraft(id) && MD.data.recipes[id].out.equip && !MD.equipment.owned(MD.data.recipes[id].out.equip));
      if (craftable.length) out.push('New gear can be crafted: ' + craftable.map(id => MD.data.equipment[MD.data.recipes[id].out.equip].name).join(', ') + '.');
      if (MD.resources.canCraftPotion()) out.push('You have enough Hipokute Herbs to craft a Full Potion (Inventory).');
      // Newer systems
      if (MD.walpurgis.canConvene()) out.push('The Walpurgis Banquet is convening — attend it (Raids & Quests).');
      if (MD.grailWar.unlocked() && !MD.grailWar.active() && !MD.abilities.owned(MD.grailWar.prize())) out.push('Holy Grail War: this rotation\'s grand prize is ' + MD.data.abilities[MD.grailWar.prize()].name + ', a Servant you do not have (Raids & Quests).');
      const asc = Object.keys(st.abilities).filter(id => MD.fate.isServant(id) && MD.fate.ascendCheck(id).ok);
      if (asc.length) out.push('Servant ascension ready: ' + asc.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities → Servants).');
      if (MD.cabbage.unlocked() && MD.cabbage.active() && st.realm.current !== 'konosuba') out.push('Cabbage Season is on in KonoSuba for ' + MD.fmtTime((MD.cabbage.endsAt() - Date.now()) / 1000) + '!');
      if (MD.caravans.unlocked() && st.caravans.list.length < MD.caravans.slots()) out.push('A caravan is free in Tempest — send goods to another realm\'s market.');
      if (MD.tempest.unlocked() && MD.tempest.evoReady().some(id => MD.tempest.canEvolve(id))) out.push('An ally is ready for the Harvest Festival — evolve them in Tempest → Allies.');
      if (MD.tourism.festivalOn() && !MD.tourism.held()) out.push('The Founder\'s Festival is on — send a champion to the Martial Arts Tournament (Tempest → Town).');
      if (MD.army.unlocked() && st.army.missions.length < MD.army.slots() && Object.keys(MD.data.armyUnits).some(id => MD.army.ready(id) && !MD.army.busy(id))) out.push('A corps of the Tempest Army is free — send it on a mission (Tempest → Army).');
      if (MD.kitchen.unlocked() && !MD.kitchen.active()) out.push('Shion\'s Kitchen: no meal active (Tempest).');
      if (MD.guild.unlocked() && st.guild.quests.some(q => q.progress >= q.need)) out.push('A guild bounty is ready to claim (Raids & Quests).');
      if (MD.tarot.unlocked() && MD.tarot.can()) out.push('Avdol can read your Tarot Cards (Abilities → Stands).');
      return out.slice(0, 10);
    },
    /** Live timers and running activities: [{ icon, name, text, until? }] for everything unlocked. */
    activities() {
      const st = MD.state, out = [], now = Date.now();
      const R = st.sage.research;
      if (R.slots.length) out.push({ icon: '◉', name: 'Research', text: R.slots.map(x => MD.data.research[x.id].name + ' ' + Math.floor(100 * x.progress / (x.time || MD.sage.time(x.id))) + '%').join(', ') + (R.queue.length ? ' · ' + R.queue.length + ' queued' : '') });
      else out.push({ icon: '◉', name: 'Research', text: '<span class="c-warn">idle</span>' });
      const dup = st.expeditions.slots.length; if (MD.expeditions.unlocked()) out.push({ icon: '⧉', name: 'Duplicates', text: dup + '/' + MD.expeditions.slotCount() + ' deployed' });
      if (MD.cabbage.unlocked()) out.push(MD.cabbage.active() ? { icon: '🥬', name: 'Cabbage Season', text: '<b class="c-good">on now</b> · ends in', until: MD.cabbage.endsAt() } : { icon: '🥬', name: 'Cabbage Season', text: 'next in', until: MD.cabbage.nextStart() });
      if (MD.walpurgis.unlocked()) out.push(MD.walpurgis.canConvene() || st.walpurgis.current ? { icon: '🌙', name: 'Walpurgis', text: '<b class="c-good">the council awaits you</b>' } : { icon: '🌙', name: 'Walpurgis', text: 'next banquet in', until: MD.walpurgis.nextPeriod() });
      if (MD.grailWar.unlocked()) out.push({ icon: '🏆', name: 'Grail War', text: (MD.grailWar.active() ? '<b class="c-good">in progress</b> · ' : '') + 'prize ' + esc(MD.data.abilities[MD.grailWar.prize()].name) + (MD.abilities.owned(MD.grailWar.prize()) ? ' (owned)' : '') + ' · rotates in', until: MD.grailWar.nextRotation() });
      if (MD.fate.servant()) out.push({ icon: '⚜', name: 'Command Seals', text: MD.fate.seals() + '/' + MD.data.fateConfig.seals });
      if (MD.kitchen.unlocked()) { const m = MD.kitchen.active(); out.push(m ? { icon: '🍲', name: 'Meal', text: esc(m.name) + (m.disaster ? ' <span class="c-bad">(disaster)</span>' : '') + ' · ', until: m.until } : { icon: '🍲', name: 'Meal', text: 'none' }); }
      if (MD.tourism.unlocked()) { const on = MD.tourism.festivalOn(); out.push({ icon: '🎆', name: 'Founder\'s Festival', text: on ? (MD.tourism.held() ? 'on (tournament held) · ends in' : 'on — the tournament is open · ends in') : 'next in', until: on ? MD.tourism.endsAt() : MD.tourism.nextStart() }); }
      if (MD.army.unlocked()) { const L = st.army.missions; out.push({ icon: '⚔', name: 'Tempest Army', text: L.length + '/' + MD.army.slots() + ' on a mission' + (L.length ? ' · next back in' : ''), until: L.length ? Math.min.apply(null, L.map(m => m.end)) : null }); }
      if (MD.caravans.unlocked()) { const L = st.caravans.list; out.push({ icon: '🐎', name: 'Caravans', text: L.length + '/' + MD.caravans.slots() + ' on the road' + (L.length ? ' · next back in' : ''), until: L.length ? Math.min.apply(null, L.map(c => c.end)) : null }); }
      if (MD.tech.unlocked()) { const A = st.tech.active; out.push({ icon: '⚙', name: 'Technology', text: A.length ? esc(MD.data.techNodes[A[0].id].name) + (A.length > 1 ? ' +' + (A.length - 1) : '') + ' · done in' : Object.keys(MD.data.techNodes).some(MD.tech.canStart) ? '<span class="c-warn">a workshop is idle</span>' : 'idle', until: A.length ? Math.min.apply(null, A.map(a => a.end)) : null }); }
      if (MD.pups.unlocked()) { const L = st.pups.litter; out.push({ icon: '🐺', name: 'Pups', text: st.pups.pack.length + '/' + MD.pups.packSize() + ' in the pack · ' + st.pups.list.length + ' in the kennel' + (L ? ' · litter in' : ''), until: L ? L.end : null }); }
      if (MD.loops.unlocked()) { const S = MD.data.loopScenarios, n = Object.keys(S).filter(id => (st.loops.best[id] || 0) >= 3).length; out.push({ icon: '⟲', name: 'Loops', text: st.loops.run ? '<b class="c-warn">a loop is in progress</b>' : n + '/' + Object.keys(S).length + ' at ★★★' }); }
      if (MD.den.unlocked()) out.push({ icon: '🎲', name: 'Gamblers\' Den', text: 'D\'Arby\'s patience ' + MD.den.patience() + '/' + MD.data.denConfig.handsPerHour });
      if (MD.arrow.unlocked() && MD.arrow.rejected()) out.push({ icon: '🏹', name: 'Stand Arrow', text: 'rejected for', until: MD.arrow.st().rejectedUntil });
      { const ht = MD.combat.huntTarget(MD.combat.zone()); if (ht) out.push({ icon: '🎯', name: 'Hunt', text: esc(MD.data.enemies[ht].name) + ' in ' + esc(MD.combat.zone().name) + ' (~' + Math.round(MD.combat.huntShare() * 100) + '% of encounters)' }); }
      if (MD.realms.unlocked('dragonball') && st.zenkai) out.push({ icon: '🐉', name: 'Zenkai', text: st.zenkai.stacks + '/' + MD.data.zenkaiConfig.max + ' stacks (+' + Math.round(100 * st.zenkai.stacks * MD.data.zenkaiConfig.per) + '% in Dragon Ball)' });
      if (MD.realms.unlocked('onepunch') && st.heroAssoc) { const nx = MD.heroAssoc.next(); out.push({ icon: '👊', name: 'Hero Association', text: 'Class ' + esc(MD.heroAssoc.className()) + ' · ' + fmt(MD.heroAssoc.points()) + ' points' + (nx ? ' · Class ' + esc(nx.id) + ' at ' + fmt(nx.at) : '') }); }
      if (MD.realms.unlocked('nokotan') || MD.resources.itemCount('deerCracker') > 0) out.push({ icon: '🦌', name: 'Deer Crackers', text: fmt(MD.resources.itemCount('deerCracker')) + ' carried' + (MD.resources.itemCount('deerCracker') <= MD.combat.CRACKER_RESERVE ? ' <span class="dim">(zone enemies only get them above ' + MD.combat.CRACKER_RESERVE + ')</span>' : '') });
      if (MD.realms.unlocked('abyss')) out.push(MD.abyss.level() ? { icon: '🩸', name: 'Strain of ascending', text: 'layer ' + MD.abyss.level() + ', −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP · ', until: MD.state.abyss.until } : { icon: '🕳', name: 'Curse of the Abyss', text: (MD.abyss.depth() ? 'layer ' + MD.abyss.depth() + ' (+' + Math.round(100 * MD.data.abyssConfig.lootPerLayer * MD.abyss.depth()) + '% Essence and materials)' : 'not in the Abyss') + ' · resistance ' + MD.fmtPct(MD.abyss.resist()) });
      if (MD.realms.unlocked('diaries')) { const s = MD.diaries.season(); out.push({ icon: s.icon, name: 'Seasons of Tempest', text: s.name + ' (' + s.desc.split(':')[1].trim() + ') · next season in ', until: Date.now() + MD.diaries.left() }); }
      if (MD.realms.unlocked('akashic')) out.push({ icon: '🃏', name: 'The Fool\'s World', text: fmt(MD.state.akashic.seals) + ' seals · ' + fmt(MD.state.akashic.fizzles) + ' spells fizzled · ' + fmt(MD.state.akashic.sealedHits) + ' sealed hits' });
      if (MD.realms.unlocked('shield')) out.push({ icon: '🛡', name: 'Legendary Shield', text: 'counter blow ×' + MD.shield.counterMult().toFixed(1) + ' ATK' + (MD.shield.active() ? '' : ' outside Melromarc') + ' · ' + MD.shield.forms().length + ' shield forms · ' + fmt(MD.state.shield.counters) + ' counters' });
      if (MD.realms.unlocked('starrail')) { const p = MD.starrail.path(), P = MD.data.starrailConfig.paths; out.push({ icon: '✦', name: 'Path', text: p ? P[p].icon + ' ' + esc(P[p].name) + ' (' + esc(P[p].aeon) + ')' : 'none walked' }); }
      if (MD.realms.unlocked('between')) { const B = MD.between.st(), k = Object.values(B.copies).reduce((x, y) => x + y, 0); out.push({ icon: '🕳', name: 'The Space Between', text: 'Echo rules met ' + Object.keys(B.echoesSeen).length + '/14' + (B.devouredBack ? ' · skills devoured back ' + fmt(B.devouredBack) : '') + (k ? ' · pieces of other worlds ' + k + '/' + MD.data.betweenConfig.devourMax : '') }); }
      if (MD.abilities.owned('castorice')) { const l = MD.starrail.cocoonLeft(); out.push({ icon: '🦋', name: 'Mooncocoon', text: (l > 0 ? 'ready in ' + MD.fmtTime(l) + ' of play' : 'ready') + ' · every ' + MD.fmtTime(MD.starrail.cocoonCd()) + ' · ' + fmt(MD.state.starrail.cocoons) + ' times caught' }); }
      if (MD.realms.unlocked('gintama')) { const d = MD.gintama.arcDef(); out.push({ icon: d.icon, name: 'Gintama: ' + d.name, text: MD.state.gintama.left + ' wins to the next episode · ' + MD.state.gintama.episodes + ' episodes so far' }); }
      if (MD.realms.unlocked('fma')) { const ex = MD.alchemy.stone() ? null : MD.alchemy.material(); out.push({ icon: '⚗', name: 'Equivalent Exchange', text: fmt(MD.state.alchemy.exchanges) + ' casts paid · ' + (MD.alchemy.stone() ? 'the Philosopher\'s Stone pays' : ex ? 'next payment: ' + esc(MD.data.items[ex].name) + ' (' + fmt(MD.resources.itemCount(ex)) + ')' : 'no material to pay with') }); }
      if (MD.realms.unlocked('quartet')) { const w = MD.quartet.worlds(); out.push({ icon: '🔴', name: 'Quartet (Isekai Quartet)', text: w.length + '/4 worlds in your loadout' + (w.length ? ': ' + w.map(r => esc(MD.data.realms[r].name)).join(', ') : '') + ' · ' + (w.length ? '+' : '') + Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1)) + '% damage there' }); }
      if (MD.realms.unlocked('saiki')) out.push({ icon: '👀', name: 'Attention (Saiki K.)', text: Math.round(MD.saiki.attention()) + '%' + (MD.saiki.noticed() ? ' — everyone noticed' : MD.saiki.attention() < MD.data.saikiConfig.quiet ? ' — perfectly normal' : '') + ' · ' + fmt(MD.state.saiki.quietWins) + ' quiet wins' });
      if (MD.realms.unlocked('jujutsu') || MD.jujutsu.fingers()) out.push({ icon: '☝', name: 'Sukuna\'s fingers', text: MD.jujutsu.fingers() + '/' + MD.data.jujutsuConfig.maxFingers + ' eaten (+' + Math.round(100 * MD.jujutsu.fingers() * MD.data.jujutsuConfig.finger.dmgPct) + '% damage)' });
      if (MD.senshi.unlocked()) { const m = MD.senshi.meal(); out.push(m ? { icon: '🍲', name: 'Senshi\'s meal', text: esc(m.name) + ' · ', until: m.until } : { icon: '🍲', name: 'Senshi\'s meal', text: 'none · ' + MD.state.senshi.wins + '/' + MD.data.senshiConfig.winsPerMeal + ' in the pot' }); }
      if (MD.codes.challenges().length) out.push({ icon: '🔥', name: 'Challenge', text: MD.codes.challenges().map(id => MD.data.codes[id].icon + ' ' + esc(MD.data.codes[id].name)).join(' · ') });
      if (MD.shadows.unlocked()) out.push({ icon: '🌑', name: 'Shadow Army', text: MD.shadows.soldiers() + '/' + MD.shadows.cap() + ' soldiers · ' + MD.shadows.named().length + '/' + Object.keys(MD.data.namedShadows).length + ' named' });
      if (MD.realms.unlocked('herox')) out.push({ icon: '⭐', name: 'Trust', text: fmt(MD.heroX.value()) + '/' + MD.data.trustConfig.max + (MD.state.hero ? ' · hero: ' + esc(MD.abilities.displayName(MD.state.hero)) : '') });
      return out;
    },
    /** Long-term progress, one line per system. */
    speedrun() {
      const sp = MD.codes.splits(), t = s => s.t === 0 && s.key !== 'realm:jura' ? '<span class="dim">before tracking</span>' : '<span class="mono">' + MD.fmtTime(s.t) + '</span>';
      return '<div class="card"><div class="card-head"><h2>⏱ Speedrun</h2><span class="mono">' + MD.fmtTime(MD.state.meta.playtime) + '</span></div>' +
        '<ul class="ov-acts">' + sp.slice(-12).reverse().map(s => '<li><span>' + esc(s.text) + '</span> ' + t(s) + '</li>').join('') + '</ul>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 0">' + sp.length + ' splits · playtime counts only while the game runs (offline time excluded).</p></div>';
    },
    progress() {
      const st = MD.state, rows = [];
      const realms = MD.realms.list().filter(r => r.implemented && MD.realms.unlocked(r.id));
      rows.push(['Realms', realms.map(r => { const n = r.zones.filter((z, i) => !z.secret && MD.combat.zoneClearedIn(r.id, i)).length, t = r.zones.filter(z => !z.secret).length; return '<span class="' + (n >= t ? 'c-good' : '') + '">' + esc(r.name) + ' ' + n + '/' + t + '</span>'; }).join('<br>')]);
      const rAll = Object.keys(MD.data.raids).filter(id => !MD.data.raids[id].duel && (MD.raids.unlocked(id) || st.raids.cleared[id])); rows.push(['Raids', Object.keys(st.raids.cleared).length + ' cleared' + (rAll.length ? ' · ' + rAll.filter(id => !st.raids.cleared[id]).length + ' open, not cleared' : '')]);
      const dg = Object.keys(st.dungeons.best); if (dg.length) rows.push(['Dungeons', dg.map(id => esc(MD.data.dungeons[id].name) + ' F' + st.dungeons.best[id]).join(' · ')]);
      if (st.tower.best) rows.push(['Infinite Tower', 'record floor ' + st.tower.best]);
      if (MD.rift.unlocked()) rows.push(['Multiverse Rift', 'this week floor ' + st.rift.best + ' · best ' + st.rift.bestEver + ' · 💠 ' + fmt(st.rift.shards) + ' shards']);
      const own = f => Object.keys(st.abilities).filter(id => f(MD.data.abilities[id] || {})).length, all = f => Object.keys(MD.data.abilities).filter(id => f(MD.data.abilities[id])).length;
      const kinds = [['abilities', d => !d.stand && !d.servant && !d.hero], ['Stands', d => d.stand], ['Servants', d => d.servant], ['hero powers', d => d.hero]].filter(k => own(k[1]));
      rows.push(['Collection', kinds.map(k => own(k[1]) + '/' + all(k[1]) + ' ' + k[0]).join(' · ') + ' · gear ' + Object.keys(st.equipment.owned).length + '/' + Object.keys(MD.data.equipment).length]);
      rows.push(['Achievements', Object.keys(st.achievements.done).length + '/' + Object.keys(MD.data.achievements).length + ' · ' + MD.achievements.points() + ' pts (+' + Math.floor(MD.achievements.points() / 10) + '% Essence and damage)']);
      if (st.prestige.count || MD.prestige.canReincarnate()) rows.push(['Reincarnation', st.prestige.count + (st.prestige.count === 1 ? ' time · ' : ' times · ') + fmt(MD.prestige.souls()) + ' Souls' + (MD.prestige.canReincarnate() ? ' · now: +' + fmt(MD.prestige.preview().total) : '')]);
      if (st.dragon.count || MD.ascension.canAscend()) rows.push(['Ascension', st.dragon.count + (st.dragon.count === 1 ? ' time · ' : ' times · ') + fmt(st.dragon.factors) + ' Dragon Factors' + (MD.ascension.canAscend() ? ' · now: +' + fmt(MD.ascension.preview().total) : ' · ' + MD.ascension.livesSince() + '/' + MD.data.ascensionRules.REQ_LIVES + ' lives')]);
      if (st.grailWar.titles) rows.push(['Holy Grail War', st.grailWar.titles + ' titles · ' + st.grailWar.matches + ' matches']);
      if (st.grailWar.draft && st.grailWar.draft.matches) rows.push(['Grail Draft', st.grailWar.draft.titles + ' titles (' + st.grailWar.draft.flawless + ' flawless) · ' + st.grailWar.draft.matches + ' matches']);
      return rows;
    },
    build() {
      const st = MD.state, s = MD.stats.get(), pr = st.predator, sg = st.sage, OV = PANELS.overview;
      const acts = OV.activities().map(a => '<li><span class="ic">' + a.icon + '</span><b>' + esc(a.name) + '</b><span>' + a.text + (a.until ? ' <span class="mono" data-until="' + a.until + '">' + MD.fmtTime(Math.max(0, a.until - Date.now()) / 1000) + '</span>' : '') + '</span></li>').join('');
      const prog = OV.progress().map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('');
      const ttl = st.achievements.title && MD.data.achievements[st.achievements.title] ? MD.data.achievements[st.achievements.title].title : '';
      return '<div class="ov-grid">' +
        // Column 1: you
        '<div class="stack"><div class="card"><div class="card-head"><h2>' + esc(st.player.name) + '</h2><span class="kicker">' + esc(MD.evolution.species().name) + ' · Lv ' + st.player.level + '</span></div>' +
        (ttl ? '<div class="dim" style="margin:-4px 0 6px;font-size:12.5px">“' + esc(ttl) + '” · ' + esc(MD.evolution.title()) + '</div>' : '<div class="dim" style="margin:-4px 0 6px;font-size:12.5px">' + esc(MD.evolution.title()) + '</div>') +
        '<div class="bar-label"><span>Experience</span><b>' + fmt(st.player.xp) + ' / ' + fmt(MD.stats.xpToLevel(st.player.level)) + '</b></div>' + bar('xp', 'xp') +
        '<dl class="kv kv-2" style="margin-top:10px">' +
        '<dt>Max HP</dt><dd>' + fmt(s.maxHp) + '</dd><dt>Attack</dt><dd>' + fmt(s.atk, 1) + '</dd><dt>Defence</dt><dd>' + fmt(s.def, 1) + '</dd>' +
        '<dt>Interval</dt><dd>' + s.interval.toFixed(2) + 's</dd><dt>Critical</dt><dd' + (s.critOverflow > 0 ? ' data-tip="' + MD.fmtPct(s.critOverflow, 1) + ' crit chance over the 75% cap became +' + (2 * s.critOverflow).toFixed(2) + ' crit damage."' : '') + '>' + MD.fmtPct(s.crit, 1) + ' ×' + (+s.critMult).toFixed(2) + (s.critOverflow > 0 ? '*' : '') + '</dd>' +
        '<dt>Accuracy</dt><dd>' + MD.fmtPct(s.accuracy, 1) + '</dd><dt>Lifesteal</dt><dd>' + MD.fmtPct(s.lifesteal, 1) + '</dd>' +
        '<dt>Regen</dt><dd>' + fmt(s.regen + s.regenPct * s.maxHp, 2) + '/s' + (s.regenCapped ? ' <span class="dim" data-tip="Regeneration is capped at ' + MD.fmtPct(MD.stats.REGEN_CAP) + ' of max HP per second (you have ' + fmt(s.regenRaw, 2) + '/s).">(capped)</span>' : '') + '</dd><dt>Mana</dt><dd>' + fmt(s.maxMana) + ' (+' + fmt(s.manaRegen, 2) + '/s)</dd>' +
        '<dt>Luck</dt><dd data-tip="' + esc(MD.equipment.luckTip(s.luck || 0)) + '">' + fmt(s.luck || 0) + '</dd><dt>Evasion</dt><dd>' + MD.fmtPct(s.playerEvasion || 0, 1) + '</dd>' +
        '</dl><p class="dim" style="margin-top:8px;font-size:12px">Essence ' + fmt(s.essenceRate, 2) + '/s passive · kill Essence +' + MD.fmtPct(s.essencePct) + ' · ' + fmt(st.resources.evoPoints) + ' EP unspent · loadout ' + st.loadout.filter(Boolean).length + '/' + st.loadout.length +
        (st.stand ? ' · Stand 「' + esc(MD.abilities.displayName(st.stand)) + '」' : '') + (st.servant ? ' · Servant ' + esc(MD.abilities.displayName(st.servant)) : '') + (st.hero ? ' · Hero ' + esc(MD.abilities.displayName(st.hero)) : '') + '</p></div>' +
        '<div class="card"><div class="card-head"><h2>Unique skills</h2></div>' +
        '<div class="bar-label"><span>' + esc(MD.evolution.uniqueName('predator')) + ' · Lv ' + pr.level + '</span><b>' + fmt(pr.xp) + ' / ' + fmt(MD.predator.xpToLevel(pr.level)) + '</b></div>' + bar('xp', 'prxp') +
        '<p class="muted" style="margin:6px 0 10px;font-size:12.5px">' + fmt(st.stats.absorbs) + ' absorptions · absorbs needed −' + MD.fmtPct(Math.min(0.6, 0.08 * (pr.level - 1))) + ' · +' + MD.fmtPct(s.materialPct + MD.predator.levelMaterialBonus()) + ' materials</p>' +
        '<div class="bar-label"><span>' + esc(MD.evolution.uniqueName('greatSage')) + ' · Lv ' + sg.level + '</span><b>' + fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)) + '</b></div>' + bar('research', 'sgxp') +
        '<p class="muted" style="margin:6px 0 0;font-size:12.5px">Analysis ×' + MD.sage.analysisMult().toFixed(2) + ' · research speed ×' + MD.sage.researchSpeed().toFixed(2) + ' · ' + MD.sage.slotCount() + ' research slot' + (MD.sage.slotCount() > 1 ? 's' : '') + '</p></div></div>' +
        // Column 2: what to do, what is running
        '<div class="stack"><div class="card"><div class="card-head"><h2>Objectives</h2></div><ul class="objectives">' + OV.objectives().map(o => '<li>' + esc(o) + '</li>').join('') + '</ul></div>' +
        '<div class="card"><div class="card-head"><h2>Running &amp; timers</h2></div><ul class="ov-acts">' + acts + '</ul></div></div>' +
        // Column 3: progress and history
        '<div class="stack"><div class="card"><div class="card-head"><h2>Progress</h2></div><dl class="kv ov-prog">' + prog +
        '<dt>Encounters</dt><dd>' + fmt(st.stats.kills) + ' won · ' + fmt(st.stats.deaths) + ' defeats</dd><dt>Essence earned</dt><dd>' + fmt(st.stats.essenceEarned) + '</dd><dt>Playtime</dt><dd>' + MD.fmtTime(st.meta.playtime) + '</dd></dl></div>' +
        (MD.codes.on('speedrun') ? PANELS.overview.speedrun() : '') +
        '<div class="card"><div class="card-head"><h2>Recent Events</h2></div><ul class="log ov-log" data-k="events"></ul></div></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state;
      setW(k.xp, st.player.xp / MD.stats.xpToLevel(st.player.level));
      setW(k.prxp, st.predator.xp / MD.predator.xpToLevel(st.predator.level));
      setW(k.sgxp, st.sage.xp / MD.sage.xpToLevel(st.sage.level));
      const root = k.events && k.events.closest('.panel'); if (root) root.querySelectorAll('[data-until]').forEach(el => { const t = MD.fmtTime(Math.max(0, +el.dataset.until - Date.now()) / 1000); if (el.textContent !== t) el.textContent = t; });
      setHTML(k.events, st.log.slice().reverse().map(l => '<li class="' + l.type + '"><span class="t">' + new Date(l.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>' + esc(l.text) + '</li>').join('') || '<li class="dim">Nothing yet.</li>');
    }
  };

  /* ---------------- Abilities ---------------- */
  PANELS.abilities = {
    card(id) {
      const st = MD.state, d = MD.abilities.view(id), a = st.abilities[id], cls = MD.abilities.skillClass(id);
      const mp = MD.abilities.masteryProgress(id);
      const merged = Object.keys(st.abilities).filter(x => st.abilities[x].mergedInto === id);
      const eq = st.loadout.indexOf(id) >= 0, auto = MD.sage.has('autocast');
      let foot = '';
      if (d.upgrade) {
        foot += a.level >= d.upgrade.maxLevel ? '<span class="chip">Max level</span>' :
          '<button class="btn sm" data-action="levelAbility" data-id="' + id + '" data-can="ablevel:' + id + '">Level up <span class="cost c-essence">◆ ' + fmt(MD.abilities.levelCost(id)) + '</span></button>';
      }
      if (d.stand) {
        foot += st.stand === id ? '<button class="btn sm on" data-action="unequipStand">「Summoned」 · dismiss</button>' : '<button class="btn sm" data-action="equipStand" data-id="' + id + '">Summon to Stand slot</button>';
        if (auto && st.stand === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      if (d.hero) {
        foot += st.hero === id ? '<button class="btn sm on" data-action="unequipHero">⭐ In the Hero slot · remove</button>' : '<button class="btn sm" data-action="equipHero" data-id="' + id + '">Put in Hero slot</button>';
        if (auto && st.hero === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      if (d.servant) {
        const FT = MD.fate, asc = FT.stageOwned(id), AC = MD.data.ascensionConfig, cost = FT.ascendCost(id);
        foot += '<div class="asc-row"><span class="asc-stars" data-tip="Ascension: +' + Math.round(AC.powerPer * 100) + '% power, class skill ×' + (1 + AC.classSkillPer).toFixed(2) + ' and +' + Math.round(AC.npGainPer * 100) + '% NP gain per stage.">' + '★'.repeat(asc) + '☆'.repeat(FT.maxAsc() - asc) + (asc >= AC.max ? ' <b class="c-good">Masterwork</b>' : '') + '</span>' +
          (cost ? '<button class="btn sm" data-action="ascend" data-id="' + id + '" data-can="ascend:' + id + '" data-tip="' + esc('Stage ' + (asc + 1) + ': ' + cost.shards + ' Grail Shards, ' + MD.fmt(cost.essence) + ' Essence, ' + Object.keys(cost.mats).map(it => cost.mats[it] + ' ' + MD.data.items[it].name).join(', ') + '; needs mastery ' + cost.mastery + '.') + '">Ascend ★' + (asc + 1) + ' · 🏆 ' + cost.shards + '</button>' : '') + '</div>';
        if (id === 'meltlilith') { const MC = MD.data.meltConfig, h = FT.heart(), m = FT.melt();
          foot += '<div class="asc-row"><span data-tip="Her heart: +1 per Sakura Labyrinth clear and per ' + MC.heartPerBoss + ' boss wins with her summoned. +' + Math.round(MC.npPerHeart * 100) + '% Noble Phantasm power per point; a full heart upgrades Saraswati Meltout (buffs stripped first, Melt Virus to the cap).">💧 Heart ' + '♥'.repeat(h) + '♡'.repeat(MC.heartMax - h) + '</span>' +
            (h < MC.heartMax ? ' <span class="dim" style="font-size:12px">' + (MC.heartPerBoss - (m.bosses || 0) % MC.heartPerBoss) + ' bosses to the next</span>' : ' <span class="c-good" style="font-size:12px">' + esc(MD.data.abilities.meltlilith.npHeart) + '</span>') + '</div>'; }
        foot += st.servant === id ? '<button class="btn sm on" data-action="dismissServant">Contracted · dismiss</button>' : '<button class="btn sm" data-action="summonServant" data-id="' + id + '">Form a contract</button>';
        if (auto && st.servant === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto NP', 'data-id="' + id + '"');
      }
      if (MD.data.eidolonSkills[id] && MD.abilities.owned(id)) { const EI = MD.eidolons, n = EI.level(id), src = MD.data.eidolonSkills[id], R = MD.data.raids[src]; // Star Rail: Eidolons
        foot += '<div class="asc-row"><span data-tip="' + esc('Each Eidolon: +10% damage of this skill and +10% to its ✦ rule; E6 doubles the rule. ' + (R ? 'Every repeat clear of ' + R.name + ' adds one.' : 'Every 40 floors of a Simulated Universe run add one.') + (EI.cap() < 6 ? ' E6 needs the Simulated Universe\'s floor-200 secret.' : '')) + '">✦ Eidolon <b>E' + n + '</b> / E' + EI.cap() + '</span></div>'; }
      if (id === 'prayerOfFaith' && MD.abilities.owned(id)) { const B = MD.beingX, ch = B.choice(); // Being X: Faith, the Miracle, Pray or Defy
        foot += '<div class="asc-row">' + (ch === 'defy' ? '<span class="dim">You defied Being X this life: +8% cooldown speed, +20% XP.</span>'
          : '<span data-tip="Holy skills +5, Deus Lo Vult +25 (×2 from Elinium Sync, ×1.5 with the Elinium Type 95 worn). Each point of Faith: −0.4% mana regeneration.">✝ Faith <b>' + Math.floor(B.faith()) + '</b> / 100' + (B.miracleReady() ? ' · <b class="c-good">the Miracle is ready</b>' : '') + '</span>') + '</div>'
          + (ch ? '' : '<div class="asc-row"><button class="btn sm" data-action="bxPray">Pray</button> <button class="btn sm" data-action="bxDefy">Defy</button> <span class="dim" style="font-size:12px">once per life</span></div>'); }
      if (d.arm) foot += st.arm === id ? '<button class="btn sm on" data-action="unequipArm">🤜 On your arm · take off</button>' : '<button class="btn sm" data-action="equipArm" data-id="' + id + '">Put on arm (G)</button>';
      if (d.arm && auto && st.arm === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      if (d.slottable) {
        foot += eq ? '<button class="btn sm on" data-action="unequip" data-id="' + id + '">Equipped · remove</button>' : '<button class="btn sm" data-action="equip" data-id="' + id + '">Equip</button>';
        if (auto && eq) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      return '<div class="card ability ' + cls + (MD.abilities.isRelic(id) ? ' relic' : '') + '" data-search="' + esc(PANELS.abilities.searchText(id)) + '">' +
        '<div class="title"><h3>' + esc(MD.abilities.displayName(id)) + '</h3><span class="rarity ' + cls + '">' + MD.data.skillClasses[cls].name + '</span></div>' +
        (MD.evolution.branch(id) ? '<div class="dim" style="font-size:12px;margin-top:-4px">Evolved from ' + esc(d.name) + '</div>' : '') +
        (MD.abilities.stage(id) ? '<div class="dim" style="font-size:12px;margin-top:-4px">Evolved from ' + esc(MD.data.abilities[id].name) + (MD.abilities.maxStage(id) > 1 ? ' · stage ' + MD.abilities.stage(id) + ' of ' + MD.abilities.maxStage(id) : '') + '</div>' : '') +
        (MD.abilities.isRelic(id) ? '<div class="relic-note" style="font-size:12px;margin-top:-4px">✦ Relic · one power band above its class</div>' : '') +
        (a.temp ? '<div class="c-warn" style="font-size:12px;margin-top:-4px">Temporary — borrowed in the Tower, gone when the climb ends</div>' : '') +
        (merged.length ? '<div class="merged">Contains ' + merged.map(x => '<b>' + esc(MD.abilities.view(x).name) + '</b>').join(', ') + ' <span class="dim">(their effects still apply)</span></div>' : '') +
        '<div class="tags">' + ((/^passive$/i.test(d.category) && (d.passive || (d.active && MD.abilities.effective(id) && MD.abilities.effective(id).passive))) || (/^active$/i.test(d.category) && d.active) ? '' : '<span class="chip">' + esc(d.category) + '</span>') + (d.element ? '<span class="chip">' + elName(d.element) + '</span>' : '') + (d.active && MD.abilities.effective(id) && MD.abilities.effective(id).passive ? '<span class="chip">Active</span><span class="chip">+ Passive</span>' : d.active ? '<span class="chip">Active</span>' : d.passive ? '<span class="chip">Passive</span>' : '') +
        (d.upgrade ? '<span class="chip">Lv ' + a.level + '/' + d.upgrade.maxLevel + '</span>' : '') + '</div>' +
        '<ul class="fx">' + abilityEffects(id).map(x => x.indexOf('§P') === 0 ? '<li class="fx-passive" data-tip="This part of the skill works without casting it. Like every working passive, it gains mastery from each kill.">' + x.slice(2) + '</li>' : '<li>' + x + '</li>').join('') + '</ul>' +
        loreBox(d.description, 'ability-' + id) + // flavour text sits in the Lore panel (owner, v1.99.0), like realms and dungeons
        (d.scaling || id === 'predator' || id === 'greatSage' ? '<div><div class="bar-label"><span>Mastery ' + mp.level + '/' + MD.abilities.MASTERY_MAX + '</span><b>' + (mp.next ? fmt(a.mastery) + '/' + mp.next : 'MAX') + '</b></div>' + bar('research', 'm_' + id) + '</div>' : '') +
        '<details data-dk="ab-' + id + '"><summary>Counters, restrictions &amp; evolution</summary>' +
        (d.counters.length ? '<p><b>Counters:</b> ' + esc(d.counters.join(', ')) + '</p>' : '') +
        (d.restrictions.length ? '<p><b>Restrictions:</b> ' + esc(d.restrictions.join(', ')) + '</p>' : '') +
        PANELS.abilities.synergyLines(id) +
        (id === 'predator' || id === 'greatSage' ? '<p><b>Evolution chain:</b> ' + MD.data.uniques[id].map((t, i) => i === MD.evolution.tier(id) ? '<b class="c-accent">' + esc(t.name) + '</b>' : esc(t.name)).join(' → ') + ' <span class="dim">(Evolution tab)</span></p>' : '') +
        '<p class="dim">Used ' + fmt(a.uses) + ' times.' + (d.source.enemy ? ' Decoded from ' + esc(MD.data.enemies[d.source.enemy].name) + '.' : '') + '</p>' +
        '</details>' +
        PANELS.abilities.branchHTML(id) + PANELS.abilities.weaponHTML(id) + PANELS.abilities.skillEvoHTML(id) +
        (foot ? '<div class="foot">' + foot + '</div>' : '') + '</div>';
    },
    skillEvoHTML(id) {
      const ev = MD.abilities.evolutionFor(id); if (!ev || ev.secretOnly) return ''; // a dungeon secret's reward stays a surprise
      const c = MD.abilities.canEvolveSkill(id);
      return '<div class="branch"><div class="kicker">Skill evolution' + (MD.abilities.maxStage(id) > 1 ? ' · stage ' + (MD.abilities.stage(id) + 1) + ' of ' + MD.abilities.maxStage(id) : '') + ' · replaces this skill</div><div class="branch-opt"><div><b>' + esc(ev.name) + '</b> <span class="chip">' + MD.data.skillClasses[ev.rarity].name + '</span><div class="ds">' + esc(ev.description) + ' Level and mastery start over, and it can be levelled up again.</div>' +
        (c.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(c.why.join(' · ')) + '</div>') + '</div>' +
        '<button class="btn sm" data-action="evolveSkill" data-id="' + id + '" data-can="skillEvo:' + id + '">Evolve · ' + ev.ep + ' EP</button></div></div>';
    },
    fusionSection() {
      const A = MD.abilities, ok = A.canSynthesise();
      const rows = Object.keys(MD.data.skillFusions).map(fid => {
        const f = MD.data.skillFusions[fid], d = MD.data.abilities[fid], done = A.owned(fid), c = A.canFuse(fid);
        const inputs = f.inputs.map(inp => {
          const have = done || A.fusionInputOk(inp), nm = inp.evolved ? MD.data.skillEvolutions[inp.id].name : MD.data.abilities[inp.id].name;
          const known = A.owned(inp.id) || done;
          const where = inp.evolved ? (A.owned(inp.id) ? 'Evolve ' + MD.data.abilities[inp.id].name + ' (mastery 10, Abilities tab).' : 'Evolved form of ' + MD.data.abilities[inp.id].name + ': ' + PANELS.abilities.whereFrom(inp.id)) : A.owned(inp.id) ? 'Owned — raise its mastery to 10.' : PANELS.abilities.whereFrom(inp.id);
          return '<span class="chip' + (have ? ' weak' : '') + '" data-tip="' + esc(where) + '">' + (have ? '✓ ' : '') + esc(nm) + (inp.evolved ? '' : ' · M10') + '</span>';
        }).join(' + ');
        const missing = done ? [] : f.inputs.filter(inp => !A.fusionInputOk(inp)).map(inp => {
          const nm = inp.evolved ? MD.data.skillEvolutions[inp.id].name : MD.data.abilities[inp.id].name;
          const w = inp.evolved ? (A.owned(inp.id) ? 'evolve ' + MD.data.abilities[inp.id].name + ' at mastery 10' : 'evolves from ' + MD.data.abilities[inp.id].name + ' — ' + PANELS.abilities.whereFrom(inp.id)) : A.owned(inp.id) ? 'owned, needs mastery 10' : PANELS.abilities.whereFrom(inp.id);
          return '<div class="ds dim">• <b>' + esc(nm) + '</b>: ' + esc(w) + '</div>'; }).join('');
        return '<div class="item-row' + (done ? ' active' : '') + '"><div class="body"><div class="nm">' + (done || f.inputs.some(i => A.owned(i.id)) ? esc(d.name) : '???') + ' <span class="chip">' + MD.data.skillClasses[d.rarity].name + '</span></div><div class="ds">' + inputs + '</div>' + missing +
          (done || f.inputs.some(i => A.owned(i.id)) ? '<div class="ds">' + esc(d.description) + '</div>' : '') + '</div>' +
          (done ? '<span class="chip weak">Fused</span>' : '<button class="btn sm" data-action="fuseSkill" data-id="' + fid + '" data-can="fuse:' + fid + '"' + (c.ok ? '' : ' data-tip="Needs: ' + esc(c.why.join(' · ')) + '"') + '>Fuse · ' + f.ep + ' EP</button>') + '</div>';
      }).join('');
      return '<div class="section-title"><h2>Skill Fusion</h2><span class="dim">' + (ok ? 'Synthesis (' + (MD.evolution.raphael() ? 'Raphael' : 'Degenerate') + '): fuse evolved skills into new ones — the ingredients merge into the result and keep working' : 'Needs the Unique Skill Degenerate (defeat Ifrit)') + '</span></div><div class="list cols-2">' + rows + '</div>';
    },
    synergyLines(id) {
      const lines = [];
      for (const sid in MD.data.synergies) {
        const sy = MD.data.synergies[sid]; if (sy.pair.indexOf(id) < 0) continue;
        const other = sy.pair.find(x => x !== id), found = MD.evolution.synergy(sid);
        if (found) lines.push('<b class="c-good">' + esc(sy.name) + '</b> with ' + esc(MD.abilities.displayName(other)) + ': ' + esc(sy.desc));
        else if (MD.abilities.owned(other)) lines.push('<span class="dim">Undiscovered synergy with ' + esc(MD.abilities.displayName(other)) + '</span>');
      }
      return lines.length ? '<p><b>Synergies:</b><br>' + lines.join('<br>') + '</p>' : '';
    },
    branchHTML(id) {
      const list = MD.data.branches[id]; if (!list || !MD.abilities.owned(id)) return '';
      const E = MD.evolution, owned = E.ownedBranches(id), active = E.ev().branches[id];
      const revert = owned.length ? '<button class="btn sm ghost" data-action="resetBranch" data-id="' + id + '" data-can="resetBranch:' + id + '" data-tip="Return to the base ability and refund ' + (E.ev().branchSpent[id] || 0) + ' EP.">Revert · ◆ ' + fmt(E.branchRespecCost()) + '</button>' : '';
      if (owned.length === 2 && E.stacks(id)) {
        return '<div class="branch chosen"><div class="kicker">Evolution · both forms active</div>' + list.map(b => '<div><b>' + esc(b.name) + '</b> — ' + esc(b.desc) + '</div>').join('') + '<div>' + revert + '</div></div>';
      }
      if (owned.length === 2) {
        const auto = E.raphael() ? '<div class="dim" style="font-size:12px">' + (MD.state.automation.autoModes ? 'Raphael picks the mode per enemy. Switching by hand overrides it until the next enemy.' : 'Raphael auto-switching is off (Evolution tab).') + '</div>' : '';
        return '<div class="branch chosen"><div class="kicker">Modes · switch any time (' + E.MODE_SWITCH_CD + 's cooldown in combat)</div><div class="modes">' +
          list.map(b => '<button class="btn sm mode' + (b.id === active ? ' on' : '') + '" data-action="setMode" data-id="' + id + '" data-branch="' + b.id + '" data-can="modeSwitch:' + id + '" data-tip="' + esc(b.desc) + '">' + (b.id === active ? '● ' : '') + esc(b.name) + '</button>').join('') +
          '</div>' + auto + '<div>' + revert + '</div></div>';
      }
      if (owned.length === 1) {
        const cur = list.find(b => b.id === owned[0]), other = list.find(b => b.id !== owned[0]), stt = E.branchStatus(id, other);
        const stackNote = MD.data.stackableBranches.indexOf(id) >= 0 ? 'Both forms will be active at once.' : 'You will be able to switch between both as modes.';
        return '<div class="branch chosen"><div class="kicker">Evolution · ' + esc(cur.style) + '</div><div><b>' + esc(cur.name) + '</b> — ' + esc(cur.desc) + '</div>' +
          '<div class="branch-opt"><div><span class="dim">Second form:</span> <b>' + esc(other.name) + '</b> <span class="chip">' + esc(other.style) + '</span><div class="ds">' + esc(other.desc) + ' ' + stackNote + '</div>' +
          (stt.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(stt.why.join(' · ')) + '</div>') + '</div>' +
          '<button class="btn sm" data-action="chooseBranch" data-id="' + id + '" data-branch="' + other.id + '" data-can="branch:' + id + '|' + other.id + '">Unlock · ' + E.branchCost(id, other) + ' EP</button></div>' +
          '<div>' + revert + '</div></div>';
      }
      return '<div class="branch"><div class="kicker">Evolution — choose your first form</div>' + list.map(b => {
        const stt = E.branchStatus(id, b);
        return '<div class="branch-opt"><div><b>' + esc(b.name) + '</b> <span class="chip">' + esc(b.style) + '</span><div class="ds">' + esc(b.desc) + '</div>' +
          (stt.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(stt.why.join(' · ')) + '</div>') + '</div>' +
          '<button class="btn sm" data-action="chooseBranch" data-id="' + id + '" data-branch="' + b.id + '" data-can="branch:' + id + '|' + b.id + '">Evolve · ' + b.ep + ' EP</button></div>';
      }).join('') + '<div class="dim" style="font-size:12px">The other form unlocks later (mastery 10, or instantly with Raphael).</div></div>';
    },
    /** Where an enemy lives: { zone, realm, secret, open } or a raid, or null. */
    enemyHome(eid) {
      for (const rid of MD.data.realmOrder) { const R = MD.data.realms[rid];
        for (let i = 0; i < R.zones.length; i++) { const z = R.zones[i];
          if (z.boss === eid || z.pool.some(p => p.enemy === eid)) return { zone: z.name, realm: R.name, hiddenRealm: !!(R.secret && !MD.state.realm.unlocked[rid]), secret: !!z.secret, open: !!(MD.state.realm.unlocked[rid] && MD.combat.zoneOpen(i, rid)) }; } }
      for (const id in MD.data.raids) { const ra = MD.data.raids[id]; if (ra.phases.some(ph => ph.enemy === eid)) return { raid: ra.name, hiddenRealm: !!(MD.data.realms[ra.realm].secret && !MD.state.realm.unlocked[ra.realm]) }; }
      for (const id in MD.data.dungeons) { const dg = MD.data.dungeons[id]; if (dg.pool && dg.pool.indexOf(eid) >= 0) return { dungeon: dg.name, hiddenRealm: !!(MD.data.realms[dg.realm].secret && !MD.state.realm.unlocked[dg.realm]) }; }
      return null;
    },
    /** Plain-language source of an ability, without spoiling hidden things. */
    whereFrom(id) {
      const d = MD.data.abilities[id], src = (d && d.source) || {}, st = MD.state;
      if (src.via === 'tarot') { const met = (st.stats.killsBy[src.enemy] || 0) > 0; return met ? 'Fully analyse ' + MD.data.enemies[src.enemy].name + ' (a fated encounter in the JoJo realm).' : 'Draw its tarot card in Avdol\'s readings (Abilities › Stands) until its user comes for you.'; }
      if (src.type === 'saiki') return 'Win a boss fight in Saiki\'s realm while nobody is paying attention to you (Attention 0).';
      if (src.type === 'festival') return 'Beat ' + MD.data.tournamentFoes.find(f => f.id === src.foe).name + ' ' + MD.data.minigameConfig.chosenWins + ' times in the Founder\'s Festival tournament (Tempest): ' + Math.min(MD.data.minigameConfig.chosenWins, st.mgs.masayuki) + ' so far.';
      if (src.type === 'foodChain') { const al = MD.data.allies[src.ally]; return 'Food Chain: with Gluttony, ' + (al ? al.name : 'an ally') + ' teaches it once evolved at the Harvest Festival (Tempest).'; }
      if (src.type === 'den' && src.game === 'rps') return 'Win ' + MD.data.utilityConfig.rpsWins + ' games of rock-paper-scissors against Aqua (Gamblers\' Den): ' + Math.min(MD.data.utilityConfig.rpsWins, st.den.games.rps.won) + ' so far.';
      if (src.type === 'den') { const dl = MD.data.soulDolls.find(x => x.id === src.doll); return 'Win ' + (dl && dl.final ? 'against Terence himself' : 'the soul doll of ' + (dl ? dl.name : '???')) + ' in Terence\'s game room (Gamblers\' Den).'; }
      if (src.type === 'arrow') return 'Awakened by the Stand Arrow (Abilities › Stands).';
      if (src.enemy && (src.type === 'absorb' || src.type === 'copy' || src.type === 'boss')) {
        const en = MD.data.enemies[src.enemy], h = PANELS.abilities.enemyHome(src.enemy) || {}, met = (st.stats.killsBy[src.enemy] || 0) > 0 || (st.sage.analysis[src.enemy] || 0) > 0;
        const verb = src.type === 'absorb' ? 'Absorb' : src.type === 'copy' ? 'Fully analyse' : 'Defeat';
        const g = src.type === 'absorb' && en.absorb && (en.absorb.grants || []).find(x => x.ability === id);
        const count = g ? ' (' + (st.predator.absorbed[src.enemy] || 0) + '/' + MD.predator.required(g) + ')' : '';
        if (h.hiddenRealm && !met) return verb + ' someone from a realm you have not found yet.';
        if (h.raid) return verb + ' ' + (met ? en.name : 'an enemy') + ' in the raid ' + h.raid + count + '.';
        if (h.dungeon) return verb + ' ' + (met ? en.name : 'a resident') + ' in the dungeon ' + h.dungeon + count + '.';
        if (met) return verb + ' ' + en.name + count + ' — ' + h.zone + ', ' + h.realm + '.';
        if (h.secret && !h.open) return verb + ' an enemy from a hidden zone in ' + h.realm + '.';
        return verb + ' an enemy you have not met yet — ' + h.zone + ', ' + h.realm + '.';
      }
      if (src.type === 'raid') { const r = MD.data.raids[src.raid]; if (r && MD.data.realms[r.realm].secret && !MD.state.realm.unlocked[r.realm]) return 'Reward of a raid in a realm you have not found yet.'; return 'Reward of the raid ' + (r ? r.name : '???') + '.'; }
      if (src.type === 'dungeon') return 'Hidden somewhere deep in a dungeon.';
      if (src.type === 'steal') return 'Only a successful Steal on a Pickpocket Thief can take it — ' + MD.equipment.rareText(0.0001) + ' per steal (KonoSuba).';
      if (src.type === 'drop') return 'A one-in-ten-thousand drop (' + MD.equipment.rareText(0.0001) + ') from the monsters of ' + (MD.realms.unlocked(src.realm) ? MD.data.realms[src.realm].name : 'a realm you have not reached') + '.';
      if (src.type === 'absorbItem') return MD.equipment.owned(src.item) || (MD.state.equipment.imprints || {})[src.item] ? 'Absorb ' + MD.data.equipment[src.item].name + ' with Predator (Inventory).' : 'Absorb a certain legendary item with Predator.';
      if (src.type === 'tech') return 'Invented in the Technology workshop (Research → Technology).';
      if (src.type === 'loops') return 'Solve every Return by Death Loop with ★★★ (Raids & Quests, Re:Zero).';
      if (src.type === 'tournament') return id === MD.data.grailWarConfig.champion ? 'Granted with your first Holy Grail War title.' : 'Tournament-exclusive: win a Holy Grail War Tournament where their Master is the headliner.';
      if (src.type === 'castorice') return MD.state.realm.unlocked.starrail ? 'Amphoreus: after the last Coreflame, Death\'s Heir waits for those who fall there.' : 'Found in a realm you have not found yet.';
      if (MD.abilities.hidden(id)) return 'A secret of the Grail Draft.';
      if (src.type === 'draftReward') return src.how === 'title' ? 'Grail Draft reward: your first draft title brings her.' : src.how === 'avengers' ? 'Grail Draft reward: win a draft with three Avengers on your team (a Night of Avengers helps).' : 'Grail Draft reward.';
      if (src.type === 'kaleido') return 'Own three certain Servants.';
      if (src.type === 'draft') return 'Draft-exclusive: win a Grail Draft with this Servant on your team — and it must not fall (Raids › Events, after your first tournament title).';
      if (src.type === 'quest') return 'Veldora\'s questline (Unlimited Imprisonment research).';
      if (src.type === 'research') return 'Research.';
      if (src.type === 'realm') return MD.realms.secretHidden(src.realm) ? 'Handed out in a realm you have not found yet.' : 'Handed to you on arriving in ' + MD.data.realms[src.realm].name + '.';
      if (src.type === 'fusion') return 'Skill Fusion.';
      return 'Unknown origin.';
    },
    lockedCard(id) {
      const d = MD.data.abilities[id], en = d.source.enemy && MD.data.enemies[d.source.enemy], st = MD.state;
      const known = en && MD.sage.tier(en.id) >= 3;
      let hint = PANELS.abilities.whereFrom(id);
      const g = en && en.absorb && (en.absorb.grants || []).find(x => x.ability === id);
      if (en && known && g) hint = 'Absorb ' + en.name + ': ' + (st.predator.absorbed[en.id] || 0) + '/' + MD.predator.required(g) + '.';
      else if (en && known && d.source.type === 'copy') hint = 'Fully analyse ' + en.name + ': ' + Math.floor(MD.sage.analysis(en.id)) + '% / 100%.'; else if (en && (st.stats.killsBy[en.id] || 0) > 0) hint = 'Source encountered. Reach 75% analysis of it to identify this ability.';
      return '<div class="card ability locked"><div class="title"><h3>' + (known ? esc(d.name) : '???') + '</h3><span class="rarity ' + (known ? d.rarity : '') + '">' + (known ? MD.data.skillClasses[d.rarity].name : 'Unknown') + '</span></div><p class="desc">' + esc(hint) + '</p></div>';
    },
    build() {
      const st = MD.state, order = id => -MD.data.skillClasses[MD.abilities.skillClass(id)].order;
      const special = id => { const d = MD.data.abilities[id]; return !!(d && (d.stand || d.servant || d.hero || d.arm || d.weapon)); };
      const all = Object.keys(st.abilities).filter(id => !st.abilities[id].mergedInto && !special(id)).sort((a, b) => order(a) - order(b));
      const F = U.abf, kindOf = id => { const d = MD.abilities.view(id); return d.active ? 'active' : d.passive ? 'passive' : 'other'; };
      const q = (F.q || '').trim().toLowerCase();
      const owned = all.filter(id => (F.cls === 'all' || MD.abilities.skillClass(id) === F.cls) && (F.kind === 'all' || kindOf(id) === F.kind) && realmPass('ability', id, F.realm || 'all') && (!q || PANELS.abilities.searchText(id).indexOf(q) >= 0));
      const clsKeys = Object.keys(MD.data.skillClasses).filter(k => all.some(id => MD.abilities.skillClass(id) === k));
      const chip = (act, v, cur, label, n) => '<button class="chip-btn' + (cur === v ? ' on' : '') + '" data-action="' + act + '" data-v="' + v + '">' + label + (n != null ? ' <span class="dim">' + n + '</span>' : '') + '</button>';
      const filters = '<div class="filter-row">' + chip('abCls', 'all', F.cls, 'All classes', all.length) + clsKeys.map(k => chip('abCls', k, F.cls, '<span class="rarity-text ' + k + '">' + MD.data.skillClasses[k].name + '</span>', all.filter(id => MD.abilities.skillClass(id) === k).length)).join('') + '</div>' +
        '<div class="filter-row">' + [['all', 'Active & passive'], ['active', 'Active'], ['passive', 'Passive']].map(o => chip('abKind', o[0], F.kind, o[1], o[0] === 'all' ? null : all.filter(id => kindOf(id) === o[0]).length)).join('') + '</div>' +
        realmSelect('abRealm', 'ability', all, F.realm || 'all') +
        '<label class="row" style="gap:8px;margin:2px 0 10px"><span class="dim">Search</span><input class="btn" style="text-align:left;min-width:240px" id="ab-search" type="search" autocomplete="off" spellcheck="false" placeholder="Name, effect or class…" value="' + esc(F.q || '') + '" aria-label="Search abilities"><span class="dim" id="ab-search-n"></span></label>';
      const locked = Object.keys(MD.data.abilities).filter(id => !st.abilities[id] && MD.data.abilities[id].source.type !== 'fusion' && !special(id) && realmPass('ability', id, F.realm || 'all'));
      // Subtabs: Abilities · Stands · Servants · Synergies · Fusions
      const synFound = Object.keys(MD.data.synergies).filter(id => MD.evolution.synergy(id)).length, synAll = Object.keys(MD.data.synergies).length;
      const fuseDone = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.owned(id)).length, fuseAll = Object.keys(MD.data.skillFusions).length;
      const fuseReady = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.canFuse(id).ok).length;
      const V = U.abView;
      const AD = MD.data.abilities, standAll = Object.keys(AD).filter(id => AD[id].stand), servAll = Object.keys(AD).filter(id => AD[id].servant);
      const standN = standAll.filter(id => MD.abilities.owned(id)).length, servN = servAll.filter(id => MD.abilities.owned(id)).length;
      const showStands = standN > 0 || !!st.realm.unlocked.jojo, showServ = servN > 0 || !!st.realm.unlocked.fate;
      const heroAll = Object.keys(AD).filter(id => AD[id].hero), heroN = heroAll.filter(id => MD.abilities.owned(id)).length, showHero = heroN > 0 || !!st.realm.unlocked.herox;
      const ukAll = Object.keys(AD).filter(id => AD[id].arm || AD[id].weapon), ukN = ukAll.filter(id => MD.abilities.owned(id)).length, showUk = ukN > 0 || !!st.realm.unlocked.ultrakill;
      if ((V === 'stands' && !showStands) || (V === 'servants' && !showServ) || (V === 'heroes' && !showHero) || (V === 'arsenal' && !showUk)) V = U.abView = 'abilities';
      const tabs = '<div class="subtabs">' + [['abilities', '✦ Abilities', all.length], showStands && ['stands', '「」 Stands', standN + '/' + standAll.length], showServ && ['servants', '⚜ Servants', servN + '/' + servAll.length], showHero && ['heroes', '⭐ Heroes', heroN + '/' + heroAll.length], showUk && ['arsenal', '🔫 Arsenal', ukN + '/' + ukAll.length], ['synergies', '⚯ Synergies', synFound + '/' + synAll], ['fusions', '⚗ Fusions', fuseDone + '/' + fuseAll]].filter(Boolean).map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="abView" data-v="' + t[0] + '">' + t[1] + ' <span class="dim">' + t[2] + '</span>' + (t[0] === 'fusions' && fuseReady ? ' <span class="badge-dot" title="' + fuseReady + ' fusion(s) ready"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'stands') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.standSection(standAll);
      if (V === 'servants') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.servantSection(servAll);
      if (V === 'heroes') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.heroSection(heroAll);
      if (V === 'arsenal') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.arsenalSection(ukAll);
      if (V === 'synergies') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.synergySection();
      if (V === 'fusions') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.fusionSection();
      return tabs + PANELS.abilities.loadoutBlock() +
        '<div class="section-title"><h2>Acquired</h2><span class="dim">' + (owned.length === all.length ? all.length + ' abilities' : owned.length + ' of ' + all.length + ' shown') + '</span></div>' + filters +
        (owned.length ? '<div class="grid grid-cards">' + owned.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No abilities match this filter.</p>') +
        (locked.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + locked.length + ' still to find</span></div><div class="grid grid-cards">' + locked.map(PANELS.abilities.lockedCard).join('') + '</div>' : '');
    },
    searchText(id) { const d = MD.abilities.view(id); return (MD.abilities.displayName(id) + ' ' + (d.description || '') + ' ' + MD.data.skillClasses[MD.abilities.skillClass(id)].name).toLowerCase(); },
    /** Presets card + the loadout editor, shown on every Abilities sub-tab (v1.98.1, owner). */
    loadoutBlock() {
      const st = MD.state, nm = id => esc(MD.abilities.displayName(id));
      const lo = st.loadout.map((id, i) => id ? '<div class="item-row"><div class="body"><div class="nm">' + (i + 1) + '. ' + esc(MD.abilities.displayName(id)) + '</div><div class="ds">' + fmt(MD.abilities.activeInfo(id).cost, 1) + ' MP · ' + MD.abilities.activeInfo(id).cooldown.toFixed(1) + 's cooldown</div></div><button class="btn sm ghost" data-action="unequip" data-id="' + id + '">Remove</button></div>'
        : '<div class="item-row" style="border-style:dashed"><div class="body"><div class="nm dim">' + (i + 1) + '. Empty</div><div class="ds">' + (U.abView === 'abilities' ? 'Equip an active ability below' : 'Equip an active ability on the ✦ Abilities sub-tab') + '</div></div></div>').join('');
      const extra = [st.stand && 'Stand: 「' + nm(st.stand) + '」', st.hero && 'Hero: ' + nm(st.hero), st.servant && 'Servant: ' + nm(st.servant), st.arm && 'Arm: ' + nm(st.arm)].filter(Boolean);
      return PANELS.abilities.presetsCard() + '<div class="section-title"><h2>Loadout</h2><span class="dim">' + st.loadout.length + ' active slots · passives always apply' + (extra.length ? ' · ' + extra.join(' · ') : '') + '</span></div><div class="loadout-row">' + lo + '</div>';
    },
    /** Loadout presets card (Abilities tab). */
    presetsCard() {
      const L = MD.presets.list(), nm = id => (id ? esc(MD.abilities.displayName(id)) : '');
      const rows = L.map((p, i) => { const sum = p.loadout.filter(Boolean).map(nm).concat([p.stand && '「' + nm(p.stand) + '」', p.hero && '⭐ ' + nm(p.hero), p.servant && '⚜ ' + nm(p.servant), p.path && MD.data.starrailConfig.paths[p.path].icon + ' ' + MD.data.starrailConfig.paths[p.path].name].filter(Boolean));
        const g = Object.keys(p.gear).length, on = MD.presets.matches(i);
        return '<div class="item-row' + (on ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(p.name) + (on ? ' <span class="chip weak">in use</span>' : '') + '</div><div class="ds">' + (sum.join(' · ') || '<span class="dim">no abilities</span>') + ' · ' + g + ' gear</div></div>' +
          '<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm' + (on ? '' : ' primary') + '" data-action="presetApply" data-i="' + i + '">Apply</button><button class="btn sm" data-action="presetOverwrite" data-i="' + i + '" data-tip="Replace this preset with your current setup">Save here</button><button class="btn sm ghost" data-action="presetRename" data-i="' + i + '">Rename</button><button class="btn sm ghost" data-action="presetDelete" data-i="' + i + '" aria-label="Delete preset">✕</button></div></div>'; }).join('');
      return '<details class="card presets-card" data-dk="presets" open><summary class="card-head"><h2>Loadout presets</h2><span class="dim" style="font-size:12px">' + L.length + ' / ' + MD.presets.MAX + ' · abilities, Stand, Hero, Servant and gear</span></summary>' +
        (L.length ? '<div class="list">' + rows + '</div>' : '<p class="muted" style="margin:0 0 8px">Save your current setup to switch back to it with one click — e.g. a boss set and a farming set. Presets also show on the Combat tab.</p>') +
        '<div class="row" style="margin-top:8px"><button class="btn" data-action="presetSave" data-can="presetSave">Save current setup as a new preset</button></div></details>';
    },
    /** Where a Stand or Servant comes from, without spoiling secrets. */
    sourceHint(id) { return PANELS.abilities.whereFrom(id); },
    lockedSpecial(id, known) {
      const d = MD.data.abilities[id];
      return '<div class="card ability locked"><div class="title"><h3>' + (known ? esc(d.name) : '???') + '</h3><span class="rarity ' + (known ? d.rarity : '') + '">' + (known ? MD.data.skillClasses[d.rarity].name : 'Unknown') + '</span></div><p class="desc">' + esc(PANELS.abilities.sourceHint(id)) + '</p></div>';
    },
    standSection(ids) {
      const st = MD.state, own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      const cur = st.stand ? '<b>「' + esc(MD.abilities.displayName(st.stand)) + '」</b> is summoned. <button class="btn sm ghost" data-action="unequipStand">Dismiss</button>' : 'No Stand summoned — pick one below.';
      return '<div class="section-title"><h2>Stand Slot</h2><span class="dim">one Stand at a time, separate from the loadout</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        PANELS.abilities.standSources() +
        (own.length ? '<div class="grid grid-cards">' + own.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">You have no Stand yet. Stand users wait in the JoJo realm.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedSpecial(id, MD.data.abilities[id].source.type === 'raid')).join('') + '</div>' : '');
    },
    standSources() {
      const AR = MD.arrow, TA = MD.tarot, AC = MD.data.arrowConfig, TC = MD.data.tarotConfig, ar = MD.state.arrow, tt = MD.state.tarot;
      if (!AR.unlocked()) return '';
      const arrow = '<div class="card stand-src"><div class="card-head"><h3>🏹 The Stand Arrow</h3><span class="kicker">' + ar.awakened + ' awakened · ' + ar.rejections + ' rejected</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Pierce yourself with the Arrow. The more resolve, the rarer the Stand — and the harsher the rejection. Arrow Fragments drop from JoJo Stand users and DIO\'s Mansion.' + (MD.equipment.equippedIn('standArrow') ? ' <b class="c-good">Stand Arrow equipped: +' + Math.round(AC.arrowBonus * 100) + '% chance.</b>' : '') + '</p>' +
        (AR.rejected() ? '<p class="c-warn" style="font-size:13px">Rejected — <span data-k="rejLeft"></span> until you can try again (−' + Math.round(-AC.rejectDmg * 100) + '% damage).</p>' : '') +
        (ar.streak > 0 ? '<p class="dim" style="font-size:12.5px">Rejections in a row: ' + ar.streak + '/' + AC.pity + (ar.streak >= AC.pity ? ' — the next piercing will awaken something.' : '') + '</p>' : '') +
        '<div class="arrow-tiers">' + AC.resolve.map((t, i) => { const od = AR.odds(i);
          const tip = Object.keys(od).sort((a, b) => od[b] - od[a]).map(id => MD.data.abilities[id].name + ' ' + Math.round(od[id] * 100) + '%' + (MD.abilities.owned(id) ? ' (owned)' : '')).join(' · ');
          return '<div class="arrow-tier"><b>' + t.icon + ' ' + t.name + '</b><div class="dim">' + Math.round(AR.chance(i) * 100) + '% to awaken · rejection ' + t.rejectMin + ' min</div><div class="dim" style="font-size:12px" data-tip="' + esc(tip) + '">' + esc(tip.split(' · ').slice(0, 3).join(' · ')) + (Object.keys(od).length > 3 ? ' …' : '') + '</div>' +
            (AR.requiemReady(i) ? '<div class="c-good" style="font-size:12px">Gold Experience → Requiem</div>' : '') +
            '<button class="btn sm' + (i === 2 ? ' danger' : '') + '" data-action="pierce" data-i="' + i + '" data-can="pierce:' + i + '">Pierce · 🏹 ' + t.fragments + ' · ◆ ' + fmt(t.essence) + '</button></div>'; }).join('') + '</div>' +
        '<p class="dim" style="font-size:12px;margin-bottom:0">You have 🏹 ' + fmt(MD.resources.itemCount('arrowFragment')) + ' Arrow Fragments. Echoes evolves into ACT3 at mastery 10; Gold Experience only changes when the Arrow pierces it again (Golden Spirit, summoned, mastery 10).</p></div>';
      const stands = MD.data.majorArcana.filter(c => c.stand);
      const chips = stands.map(c => { const done = TA.done(c), f = tt.fated[c.user], p = tt.progress[c.id] || 0;
        const state = done ? '✓' : f === 'pending' ? 'coming' : f === 'met' ? 'met' : '●'.repeat(Math.min(p, TC.need)) + '○'.repeat(Math.max(0, TC.need - p));
        return '<span class="chip' + (done ? ' weak' : f ? ' warn' : '') + '" data-tip="' + esc(c.name + ' → ' + MD.data.abilities[c.stand].name + (f === 'met' && !done ? ': fully analyse ' + MD.data.enemies[c.user].name + ' in JoJo zones' : '')) + '">' + c.n + ' ' + esc(c.name.replace(/^The /, '')) + ' ' + state + '</span>'; }).join(' ');
      const tarot = '<div class="card stand-src"><div class="card-head"><h3>🃏 Avdol\'s Tarot Readings</h3><span class="kicker">' + tt.readings + ' readings</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Three cards: past, present, future (counts double). A Stand user\'s card drawn ' + TC.need + ' times seals your fate — they will appear in the JoJo realm until Great Sage has copied their Stand. Cards of Stands you own train them.</p>' +
        '<div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:10px">' + chips + '</div>' +
        '<button class="btn primary" data-action="tarotRead" data-can="tarot">Read the cards · 🃏 ' + TC.cost.tarotCard + ' · ◆ ' + fmt(TC.cost.essence) + '</button> <span class="dim" style="font-size:12.5px">you have 🃏 ' + fmt(MD.resources.itemCount('tarotCard')) + '</span></div>';
      return '<div class="grid grid-2" style="margin-bottom:14px">' + arrow + tarot + '</div>';
    },
    trustHTML() {
      const HX = MD.heroX, C = MD.data.trustConfig, t = MD.state.trust, f = HX.frac();
      const pct = v => (v >= 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%';
      return '<div class="trust-band"><div class="row between"><b>🤝 Trust Value</b><span><b data-k="trustv">' + Math.floor(t.value) + '</b> / ' + C.max + '</span></div>' +
        '<div class="bar trust"><i data-k="trustbar" style="width:' + (f * 100).toFixed(1) + '%"></i></div>' +
        '<div class="dim" style="font-size:12.5px">Hero slot power ×' + HX.heroMult().toFixed(2) + ' (×' + C.heroPower[0] + ' at 0, ×' + C.heroPower[1] + ' at ' + C.max + ') · in To Be Hero X: ' + pct(C.realmDmg[0] + (C.realmDmg[1] - C.realmDmg[0]) * f) + ' damage, ' + pct(C.realmHp[0] + (C.realmHp[1] - C.realmHp[0]) * f) + ' HP · best ' + Math.floor(t.best) + '</div>' +
        '<div class="dim" style="font-size:12px">Earned in To Be Hero X: +' + C.perKill + ' per win (+' + C.perFearKill + ' against Fear), +' + C.perBoss + ' per boss, +' + C.perRaid + ' per raid; a defeat costs ' + (-C.perDefeat) + '. Reincarnation resets it — a new life has no reputation.</div></div>';
    },
    heroSection(ids) {
      const st = MD.state, HX = MD.heroX;
      const cur = HX.slotted() ? '<b>⭐ ' + esc(MD.abilities.displayName(st.hero)) + '</b> is in the Hero slot. <button class="btn sm ghost" data-action="unequipHero">Remove</button>' : 'The Hero slot is empty — put a hero power in it below (key H casts it).';
      const own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      return '<div class="section-title"><h2>Hero Slot</h2><span class="dim">one hero power at a time · every hero passive always applies · only the hero in the slot trains mastery</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        PANELS.abilities.trustHTML() +
        (own.length ? '<div class="grid grid-cards" style="margin-top:12px">' + own.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No hero powers yet. Heroes spar in the Hero Tower; the strongest wait in the raids.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedSpecial(id, MD.data.abilities[id].source.type === 'raid' && MD.realms.unlocked('herox'))).join('') + '</div>' : '');
    },
    /** ULTRAKILL: weapons (loadout abilities with variants) and arms (the arm slot, key G). */
    arsenalSection(ids) {
      const st = MD.state, UK = MD.ultrakill, AD = MD.data.abilities;
      const own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      const arms = own.filter(id => AD[id].arm), guns = own.filter(id => AD[id].weapon);
      const cur = st.arm ? '<b>🤜 ' + esc(MD.abilities.displayName(st.arm)) + '</b> is on your arm (key G)' + (UK.armUsable() ? '.' : ' — locked outside Hell until you beat Minos Prime.') + ' <button class="btn sm ghost" data-action="unequipArm">Take off</button>' : 'No arm equipped — pick one below (key G uses it).';
      return '<div class="section-title"><h2>Arm Slot</h2><span class="dim">one arm at a time, separate from the loadout</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        (arms.length ? '<div class="grid grid-cards">' + arms.map(PANELS.abilities.card).join('') + '</div>' : '') +
        '<div class="section-title"><h2>Weapons</h2><span class="dim">loadout abilities · three variants each, bought at the Terminal in Hell' + (UK.minos() ? '' : ' · outside Hell a weapon stays in its last variant until Minos Prime falls') + '</span></div>' +
        (guns.length ? '<div class="grid grid-cards">' + guns.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No weapons yet. Hell hands out a revolver; the rest you take from its machines.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedCard(id)).join('') + '</div>' : '') +
        PANELS.abilities.terminalHTML();
    },
    /** ULTRAKILL part 2: the Terminal's enemy database (??? until met, the full entry at 75% analysis) and the fishing log. */
    terminalHTML() {
      const UK = MD.ultrakill; if (!UK.ready() || !MD.state.realm.unlocked.ultrakill && !Object.keys(UK.st().pranks).length) return '';
      const rows = UK.bestiary(), met = rows.filter(r => r.level > 0).length, full = rows.filter(r => r.level > 1).length, silent = MD.codes.silent();
      const EL = MD.data.elements || {}, elName = e => (EL[e] && (EL[e].icon ? EL[e].icon + ' ' : '') + (EL[e].name || e)) || e;
      const cell = r => {
        const d = r.def, open = U.ukEntry === r.id;
        if (!r.level) return '<div class="uk-entry locked"><span class="nm">???</span><span class="dim">' + (d.boss ? 'boss · ' : '') + 'not encountered</span></div>';
        const tag = d.boss ? (d.raid ? 'raid boss' : 'boss') : (d.raid ? 'raid · ' : '') + (d.kind || '');
        let body = '';
        if (open) {
          body = '<div class="uk-body"><p>' + esc(d.desc || '') + '</p><p class="dim">Found in: ' + esc(UK.whereFound(r.id).join(' · ') || 'unknown') + '</p>';
          if (silent) body += '<p class="dim">🔇 Great Sage is silent: no readouts.</p>';
          else if (r.level > 1) {
            const aff = d.affinity || {}, weak = Object.keys(aff).filter(k => aff[k] > 1), res = Object.keys(aff).filter(k => aff[k] < 1);
            body += '<p class="mono">HP ' + fmt(d.hp) + ' · ATK ' + fmt(d.atk) + ' · DEF ' + fmt(d.def) + ' · attacks every ' + d.interval + ' s · ' + esc(elName(d.element)) + '</p>' +
              (weak.length ? '<p>Weak to: ' + weak.map(k => esc(elName(k)) + ' ×' + aff[k]).join(', ') + '</p>' : '') + (res.length ? '<p>Resists: ' + res.map(k => esc(elName(k)) + ' ×' + aff[k]).join(', ') + '</p>' : '') +
              (d.hidden ? '<p class="sage-voice">' + esc(d.hidden) + '</p>' : '');
          } else body += '<p class="dim">Stats, weaknesses and notes unlock at 75% analysis (now ' + Math.floor(r.analysis) + '%). Fight it, or focus Great Sage on it.</p>';
          body += '</div>';
        }
        return '<button class="uk-entry' + (open ? ' open' : '') + (r.level > 1 ? ' full' : '') + '" data-action="ukTerminal" data-id="' + r.id + '"><span class="nm">' + (d.icon || '') + ' ' + esc(d.name) + '</span><span class="dim">' + esc(tag) + ' · ' + fmt(r.kills) + ' kills' + (silent ? '' : ' · ' + Math.floor(r.analysis) + '%') + '</span>' + body + '</button>';
      };
      const u = UK.st(), F = MD.data.ultrakillConfig.fish, caught = F.filter(f => u.fishLog[f.id]).length;
      const fishLog = '<div class="uk-fishlog">' + F.map(f => u.fishLog[f.id] ? '<span class="chip" data-tip="' + esc(f.desc + (f.inedible ? ' (Not edible.)' : '')) + '">' + f.icon + ' ' + esc(f.name) + ' ×' + u.fishLog[f.id] + '</span>' : '<span class="chip dim">??? </span>').join(' ') + '</div>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 0">Raw: ' + (u.raw || 0) + ' · Cooked: ' + (u.cooked || 0) + ' · Eaten: ' + (u.eaten || 0) + ' · Fish in Wrath, cook at the bonfire, eat in Hell for a full heal.</p>';
      return '<div class="section-title"><h2>🖥 Terminal: Enemy Database</h2><span class="dim">' + met + '/' + rows.length + ' encountered · ' + full + ' full entries (75% analysis)</span></div>' +
        '<div class="uk-terminal">' + rows.map(cell).join('') + '</div>' +
        '<div class="section-title"><h3>🎣 Fishing Log</h3><span class="dim">' + caught + '/' + F.length + ' caught</span></div>' + fishLog;
    },
    /** A weapon's variants and the Terminal. */
    weaponHTML(id) {
      const UK = MD.ultrakill, list = MD.data.ultrakillWeapons[id]; if (!list || !MD.abilities.owned(id)) return '';
      const own = UK.variants(id), cur = UK.mode(id), sw = UK.canSwitch(id);
      return '<div class="branch chosen"><div class="kicker">Variants' + (sw ? ' · switch any time (1s cooldown in combat)' : ' · locked in its last variant outside Hell') + '</div><div class="variant-row">' +
        list.map(v => { const o = own.indexOf(v.id) >= 0;
          if (o) return '<button class="btn sm mode' + (v.id === cur ? ' on' : '') + '" data-action="ukVariant" data-id="' + id + '" data-v="' + v.id + '" data-tip="' + esc(v.desc) + '">' + (v.id === cur ? '● ' : '') + v.icon + ' ' + esc(v.name) + '</button>';
          const b = UK.buyStatus(id, v.id), cost = b.cost ? Object.keys(b.cost).map(k => MD.data.items[k].icon + ' ' + b.cost[k]).join(' ') : '';
          return '<button class="btn sm" data-action="ukBuy" data-id="' + id + '" data-v="' + v.id + '" data-can="ukBuy:' + id + '|' + v.id + '" data-tip="' + esc(v.desc + (b.why.length ? ' Needs: ' + b.why.join(' · ') : '')) + '">🖥 ' + v.icon + ' ' + esc(v.name) + ' · ' + cost + '</button>'; }).join('') +
        '</div><div class="dim" style="font-size:12px">' + esc((list.find(v => v.id === cur) || {}).desc || '') + '</div></div>';
    },
    servantSection(ids) {
      const st = MD.state, SC = MD.data.servantClasses, C = MD.data.fateConfig;
      const cur = MD.fate.servant() ? '<b>' + SC[MD.fate.cls()].icon + ' ' + esc(MD.abilities.displayName(st.servant)) + '</b> (' + SC[MD.fate.cls()].name + ') is contracted. <button class="btn sm ghost" data-action="dismissServant">Dismiss</button>' : 'No Servant contracted — without one you deal only ' + Math.round(C.grailRule * 100) + '% to enemy Servants.';
      const tri = ['saber', 'archer', 'lancer', 'rider', 'caster', 'assassin'].map(k => SC[k].icon + ' ' + SC[k].name + ' › ' + SC[SC[k].beats].name).join(' · ');
      const legend = '<div class="card" style="margin-bottom:12px"><div class="kicker">Class affinity</div><p style="margin:4px 0;font-size:13px">' + esc(tri) + '</p>' +
        '<p class="dim" style="margin:0;font-size:12.5px">Advantage: deal ×' + C.advantage.deal + ', take ×' + C.advantage.take + ' · disadvantage: deal ×' + C.disadvantage.deal + ', take ×' + C.disadvantage.take + '. 💢 Berserker deals ×' + C.berserker.deal + ' and takes ×' + C.berserker.take + ' against everyone. ⚖ Ruler stands outside the triangle: normal damage, takes ×' + C.rulerTake + '. ⛓ Avenger stands outside it too: ×' + C.avenger.deal + ' damage to every class, ×' + C.avenger.vsRuler + ' to Rulers, and hits taken fill its NP gauge faster. 🎭 Alter Ego is strong against Rider, Caster and Assassin and weak against Saber, Archer and Lancer.</p></div>';
      const groups = Object.keys(SC).map(k => {
        const g = ids.filter(id => MD.data.abilities[id].servant === k); if (!g.length) return '';
        const own = g.filter(id => MD.abilities.owned(id)), lock = g.filter(id => !MD.abilities.owned(id));
        return '<div class="section-title"><h3>' + SC[k].icon + ' ' + SC[k].name + '</h3><span class="dim">' + own.length + '/' + g.length + ' · ' + esc(SC[k].skill) + ': ' + esc(SC[k].text) + '</span></div>' +
          '<div class="grid grid-cards">' + own.map(PANELS.abilities.card).join('') + lock.map(id => PANELS.abilities.lockedSpecial(id, !MD.abilities.hidden(id) && ['tournament', 'raid', 'draft', 'draftReward'].indexOf(MD.data.abilities[id].source.type) >= 0)).join('') + '</div>';
      }).join('');
      const K = MD.data.kaleidoConfig, ins = MD.fate.installed();
      const kaleido = !MD.fate.kaleido() ? '' : '<div class="card grail-card" style="margin-bottom:12px"><div class="kicker">🌟 Kaleido Liner · Install a Class Card</div><p class="dim" style="margin:4px 0 8px;font-size:12.5px">Its class skill applies on top of your Servant\'s (not the same class twice). Every fight also starts behind a barrier of ' + Math.round(K.barrier * 100) + '% of your max HP.</p><div class="row" style="gap:6px;flex-wrap:wrap">' +
        K.cards.map(c => '<button class="btn sm' + (ins === c ? ' on' : '') + '" data-action="kaleidoInstall" data-id="' + c + '" data-tip="' + esc(SC[c].skill + ': ' + SC[c].text) + '">' + SC[c].icon + ' ' + SC[c].name + '</button>').join('') +
        '<button class="btn sm ghost' + (!ins ? ' on' : '') + '" data-action="kaleidoInstall" data-id="">None</button></div></div>';
      return '<div class="section-title"><h2>Servant Slot</h2><span class="dim">one Servant at a time · Noble Phantasm fires at 100% NP</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' + kaleido + legend + groups;
    },
    synergySection() {
      const rows = Object.keys(MD.data.synergies).map(sid => {
        const sy = MD.data.synergies[sid], found = MD.evolution.synergy(sid), x = MD.evolution.synergyStatus(sid);
        const names = sy.pair.map(a => MD.abilities.owned(a) || found ? esc(MD.abilities.displayName(a)) : '???').join(' + ');
        let right;
        if (found) right = '<span class="chip weak">✓ Active</span>';
        else if (!x.owned) right = '<span class="chip">Missing an ability</span>';
        else if (!x.sageOk) right = '<span class="chip">Needs Great Sage Lv 3</span>';
        else right = '<span class="chip">Combined mastery ' + x.mastery + '/' + sy.need + '</span>';
        return '<div class="item-row' + (found ? '' : ' done') + '"><div class="body"><div class="nm">' + (found || x.owned ? esc(sy.name) : 'Unknown synergy') + ' <span class="dim">· ' + names + '</span></div><div class="ds">' + (found ? esc(sy.desc) : x.owned ? 'Great Sage is studying how these interact.' : 'Acquire both abilities to begin analysis.') + '</div></div>' + right + '</div>';
      }).join('');
      const n = Object.keys(MD.state.evolution.synergies).length;
      return '<div class="section-title"><h2>Synergies</h2><span class="dim">' + n + '/' + Object.keys(MD.data.synergies).length + ' discovered by Great Sage · each gives 1 EP</span></div><div class="list cols-2">' + rows + '</div>';
    },
    live(k) {
      for (const id in MD.state.abilities) if (k['m_' + id]) setW(k['m_' + id], MD.abilities.masteryProgress(id).frac);
      if (k.rejLeft) { const left = MD.state.arrow.rejectedUntil - Date.now(); if (left <= 0) U.markDirty('abilities'); else { const t = MD.fmtTime(left / 1000); if (k.rejLeft.textContent !== t) k.rejLeft.textContent = t; } }
    }
  };

  /* ---------------- Upgrades ---------------- */
  PANELS.upgrades = {
    row(id, realmLabel) {
      const u = MD.data.upgrades[id], lvl = MD.resources.upgradeLevel(id), maxed = MD.resources.upgradeMaxed(id);
      const effOf = P => Object.keys(P).map(k => STAT_LABELS[k] ? STAT_LABELS[k](P[k]) : MOD_LABELS[k] ? MOD_LABELS[k](P[k]) : k).join(', ');
      const B = u.beyond, inB = B && lvl >= B.from, eff = effOf(inB ? B.perLevel : u.perLevel); // a later tier (e.g. Stomach Expansion's Bottomless levels) has its own effect
      const tierNote = !B ? '' : inB ? ' <span class="dim">(' + esc(B.name) + ': Lv ' + (B.from + 1) + (u.maxLevel ? '–' + u.maxLevel : '+') + '; the first ' + B.from + ' levels gave ' + esc(effOf(u.perLevel)) + ' each)</span>' : ' <span class="dim">Lv ' + (B.from + 1) + (u.maxLevel ? '–' + u.maxLevel : '+') + ' (' + esc(B.name) + '): ' + esc(effOf(B.perLevel)) + ' each.</span>';
      const cost = MD.resources.upgradeCost(id), it = u.cost.item ? MD.data.items[u.cost.item] : null;
      const costLabel = it ? it.icon + ' ' + fmt(cost) + ' ' + it.name : '◆ ' + fmt(cost);
      const have = it ? ' <span class="dim">(have ' + fmt(MD.resources.itemCount(u.cost.item)) + ')</span>' : '';
      const ms = !u.cost.item && !u.maxLevel;
      const msText = ms ? ' <span class="dim">Effect ×' + MD.stats.milestoneMult(lvl).toFixed(2) + (MD.stats.nextMilestone(lvl) ? ' · next ×' + MD.stats.MILESTONE_MULT + ' at Lv ' + MD.stats.nextMilestone(lvl) : '') + '</span>' : '';
      const auto = ms && MD.automation.canAutoBuy() ? '<div style="margin-top:4px">' + toggle(MD.state.automation.autoBuy[id], 'toggleAutoBuy', 'Auto-buy', 'data-id="' + id + '"') + '</div>' : '';
      const left = u.maxLevel ? u.maxLevel - lvl : Infinity;
      const bulk = n => { const b = MD.resources.upgradeBulk(id, n); return n === Infinity ? 'Buys every level you can afford now: ' + b.afford + ' (' + (it ? fmt(b.total) + ' ' + it.name : '◆ ' + fmt(b.total)) + ')' : 'Buys up to ' + n + ' levels. All ' + Math.min(n, left) + ' cost ' + (it ? fmt(b.total) + ' ' + it.name : '◆ ' + fmt(b.total)) + '; you can afford ' + b.afford + ' now.'; };
      const multi = [10, 100].filter(n => left > n).map(n => '<button class="btn sm ghost" data-action="buyUpgradeN" data-id="' + id + '" data-n="' + n + '" data-can="upgrade:' + id + '" data-tip="' + esc(bulk(n)) + '">×' + n + '</button>').join('') +
        '<button class="btn sm ghost" data-action="buyUpgradeN" data-id="' + id + '" data-n="max" data-can="upgrade:' + id + '" data-tip="' + esc(bulk(Infinity)) + '">Max</button>';
      return '<div class="item-row up-row"><div class="body">' + (realmLabel ? '<div class="kicker up-realm">' + esc(realmLabel) + '</div>' : '') + '<div class="nm">' + esc(u.name) + ' <span class="lv">Lv ' + lvl + (u.maxLevel ? '/' + u.maxLevel : '') + '</span></div>' +
        '<div class="ds">' + esc(u.desc) + ' <b>Per level:</b> ' + esc(eff) + '.' + tierNote + have + msText + '</div>' + auto + '</div>' +
        (maxed ? '<span class="chip">Maxed</span>' : '<div class="up-buy"><button class="btn" data-action="buyUpgrade" data-id="' + id + '" data-can="upgrade:' + id + '"><span class="cost ' + (it ? '' : 'c-essence') + '">' + costLabel + '</span></button><div class="up-bulk">' + multi + '</div></div>') + '</div>';
    },
    build() {
      const ids = Object.keys(MD.data.upgrades), U2 = MD.data.upgrades, V = U.upView;
      const ess = ids.filter(id => U2[id].group === 'essence'), mats = ids.filter(id => U2[id].group === 'material');
      const ready = list => list.filter(id => MD.resources.upgradeVisible(id) && MD.resources.canBuyUpgrade(id)).length;
      const nE = ready(ess), nM = ready(mats);
      const tabs = '<div class="subtabs">' + [['essence', '◆ Essence Upgrades', nE], ['material', '◈ Material Upgrades', nM]].map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="upView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="badge-dot" title="' + t[2] + ' affordable"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'essence') return tabs + '<div class="section-title"><h2>Essence Upgrades</h2><span class="dim">effects ×' + MD.stats.MILESTONE_MULT + ' at Lv 10, 25, 50, 100…</span></div><div class="list cols-3 up-grid">' + ess.map(id => PANELS.upgrades.row(id)).join('') + '</div>';
      const groups = [['jura', mats.filter(id => !U2[id].realm || U2[id].realm === 'jura')]].concat(MD.data.realmOrder.filter(r => r !== 'jura' && !(MD.data.realms[r].secret && !MD.realms.unlocked(r))).map(r => [r, mats.filter(id => U2[id].realm === r)]));
      const shown = groups.filter(g => g[1].length), F = shown.some(g => g[0] === U.upRealm) ? U.upRealm : 'all';
      const chips = '<div class="filter-row"><button class="chip-btn' + (F === 'all' ? ' on' : '') + '" data-action="upRealm" data-v="all">All</button>' + shown.map(([r, rs]) => { const n = ready(rs);
        return '<button class="chip-btn' + (F === r ? ' on' : '') + '" data-action="upRealm" data-v="' + r + '">' + esc(MD.data.realms[r].name) + ' <span class="dim">' + rs.filter(MD.resources.upgradeVisible).length + '/' + rs.length + '</span>' + (n ? ' <span class="badge-dot" title="' + n + ' affordable"></span>' : '') + '</button>'; }).join('') + '</div>';
      const cards = shown.filter(g => F === 'all' || g[0] === F).map(([r, rs]) => { const vis = rs.filter(MD.resources.upgradeVisible), hid = rs.length - vis.length;
        return vis.map(id => PANELS.upgrades.row(id, F === 'all' ? MD.data.realms[r].name : '')).join('') + (hid ? '<div class="item-row dashed up-hidden"><div class="body"><div class="nm dim">' + esc(MD.data.realms[r].name) + ' · ' + hid + ' more</div><div class="ds dim">Appear' + (hid > 1 ? '' : 's') + ' when you first bring home ' + (hid > 1 ? 'their materials' : 'its material') + '.</div></div></div>' : ''); }).join('');
      return tabs + '<div class="section-title"><h2>Material Upgrades</h2><span class="dim">materials come only from Predator · every realm\'s upgrades carry a piece of its rules into every world</span></div>' + chips + '<div class="list cols-3 up-grid mat-up">' + cards + '</div>';
    },
    // Costs and item counts change through events (upgrade:bought, items:changed); affordability via data-can.
  };

  /* ---------------- Research (Great Sage) ---------------- */
  PANELS.sage = {
    tabs() {
      const TE = MD.tech, n = Object.keys(MD.data.techNodes).filter(TE.done).length, ready = TE.unlocked() && Object.keys(MD.data.techNodes).some(TE.canStart);
      return '<div class="subtabs">' + [['sage', '◉ ' + esc(MD.evolution.uniqueName('greatSage')) + '\'s Research', ''], ['tech', '⚙ Technology', n + '/' + Object.keys(MD.data.techNodes).length]].map(t =>
        '<button class="subtab' + ((U.resView || 'sage') === t[0] ? ' on' : '') + '" data-action="resView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="dim">' + t[2] + '</span>' : '') + (t[0] === 'tech' && ready ? ' <span class="badge-dot" title="A project can start"></span>' : '') + '</button>').join('') + '</div>';
    },
    tech() {
      const TE = MD.tech, N = MD.data.techNodes, cfg = MD.data.techConfig, st = MD.state.tech;
      const head = '<div class="section-title"><h2>⚙ Technology</h2><span class="dim">Kaijin, Vester and the dwarves combine what you bring home from different worlds · real time, offline too</span></div>';
      if (!TE.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Reach a second realm and build the <b>Research Institute</b> in Tempest. Its dwarves want to know what happens when you mix magic ore with steel from another world.</p></div>';
      const outText = o => [o.item ? '◈ material: ' + MD.data.items[o.item].name : '', o.recipe ? '⚒ recipe: ' + MD.data.equipment[MD.data.recipes[o.recipe].out.equip].name : '', o.ability ? '✦ skill: ' + MD.data.abilities[o.ability].name : '', o.mods ? '★ permanent: ' + modText(o.mods).join(', ') : ''].filter(Boolean).join(' · ');
      const card = id => { const n = N[id], sti = TE.state(id), a = TE.active(id);
        if (TE.spoiler(id)) return '<div class="tech-node locked"><div class="row between"><b>✧ ???</b><span class="chip">🔒</span></div><div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + n.realms.map(r => '<span class="chip' + (MD.realms.unlocked(r) ? '' : ' bad') + '">' + esc(MD.realms.secretHidden(r) ? '???' : MD.data.realms[r].name) + '</span>').join(' ') + '</div><div class="ds dim">The dwarves need something from a world you have not found yet.</div></div>';
        const realms = n.realms.map(r => '<span class="chip' + (MD.realms.unlocked(r) ? '' : ' bad') + '">' + esc(MD.realms.unlocked(r) || !MD.data.realms[r].secret ? MD.data.realms[r].name : '???') + '</span>').join(' ');
        const req = n.req.length ? '<div class="ds">Needs: ' + n.req.map(q => '<span class="' + (TE.done(q) ? 'c-good' : 'c-warn') + '">' + esc(TE.spoiler(q) ? '???' : N[q].name) + '</span>').join(', ') + '</div>' : '';
        const act = sti === 'done' ? '<span class="chip weak">✓ Done</span>' : a ? '<span class="chip">⏳ <span class="mono" data-until="' + a.end + '">' + MD.fmtTime(Math.max(0, a.end - Date.now()) / 1000) + '</span></span>'
          : '<button class="btn sm' + (sti === 'available' ? ' primary' : '') + '" data-action="techStart" data-id="' + id + '" data-can="tech:' + id + '">Build · ' + MD.fmtTime(TE.minutes(id) * 60) + jitMark('tech', id, TE.canStart(id)) + '</button>';
        return '<div class="tech-node ' + sti + '"><div class="row between"><b>' + n.icon + ' ' + esc(n.name) + '</b>' + act + '</div><div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + realms + '</div>' +
          '<div class="ds">' + esc(n.desc) + '</div><div class="ds c-accent">' + esc(outText(n.out)) + '</div>' + req + (sti === 'done' ? '' : '<div class="ds dim">' + costText(n.cost) + '</div>') + '</div>'; };
      const tiers = [1, 2, 3, 4].map(t => { const ids = Object.keys(N).filter(id => N[id].tier === t);
        return '<div class="tech-tier"><div class="kicker">Tier ' + t + '</div>' + ids.map(card).join('') + '</div>'; }).join('');
      return head + '<p class="dim" style="font-size:12.5px;margin:-4px 0 10px">Workshops: ' + st.active.length + '/' + TE.slots() + ' (a second one at Research Institute level ' + cfg.slotAt + ') · −' + Math.round(cfg.speedPerLevel * 100) + '% time per Institute level (now Lv ' + TE.level() + '). Materials made here are crafted in Gear &amp; Crafting. Finished technology is kept through reincarnation.</p><div class="tech-tiers">' + tiers + '</div>';
    },
    build() {
      if ((U.resView || 'sage') === 'tech') return PANELS.sage.tabs() + PANELS.sage.tech();
      return PANELS.sage.tabs() + PANELS.sage.buildSage();
    },
    buildSage() {
      const st = MD.state, sg = st.sage, R = sg.research, name = MD.evolution.uniqueName('greatSage');
      const row = id => {
        const r = MD.data.research[id], state = MD.sage.researchState(id), lvl = MD.sage.rlevel(id);
        if (MD.sage.spoiler(id)) return '<div class="item-row"><div class="body"><div class="nm">✧ ???</div><div class="ds dim">Research about a world Great Sage has not seen yet.</div></div><span class="chip">🔒</span></div>';
        const right = PANELS.sage.action(id);
        return '<div class="item-row ' + (state === 'done' ? 'done' : state === 'active' || state === 'queued' ? 'active' : '') + '"><div class="body"><div class="nm">' + esc(r.name) + (r.repeatable ? ' <span class="lv">Lv ' + lvl + '</span>' : '') + '</div><div class="ds">' + esc(r.desc) + '</div></div>' + right + '</div>';
      };
      const groups = [['core', 'Core'], ['advanced', 'Advanced'], ['duplicate', 'Duplicate'], ['veldora', 'The Sealed Storm Dragon'], ['realm', 'Realm research'], ['dungeon', 'Dungeons'], ['raid', 'Raids'], ['tower', 'Infinite Tower'], ['repeat', 'Repeatable']];
      // Filter chips: what to list. Groups are collapsible; a group with nothing matching the filter is left out.
      const BUCKET = { available: 'available', active: 'progress', queued: 'progress', done: 'done', lockedSage: 'locked', lockedReq: 'locked', lockedNeeds: 'locked' };
      const F = U.rf, allIds = Object.keys(MD.data.research), cnt = { available: 0, progress: 0, locked: 0, done: 0, all: allIds.length };
      for (const id of allIds) cnt[BUCKET[MD.sage.researchState(id)]]++;
      const fchips = '<div class="filter-row" role="group" aria-label="Show research">' + [['available', 'Available'], ['progress', 'In progress'], ['locked', 'Locked'], ['done', 'Completed'], ['all', 'All']].map(([v, t]) =>
        '<button class="chip-btn' + (F === v ? ' on' : '') + '" data-action="resFilter" data-v="' + v + '" aria-pressed="' + (F === v) + '">' + t + ' <span class="n">' + cnt[v] + '</span></button>').join('') + '</div>';
      const rs = groups.map(([g, title]) => {
        const ids = allIds.filter(id => (MD.data.research[id].group || 'core') === g);
        const doneN = ids.filter(id => R.done[id]).length;
        const show = ids.filter(id => F === 'all' || BUCKET[MD.sage.researchState(id)] === F);
        if (!show.length) return '';
        // The sealed dragon stays a mystery until its first seal can be studied
        const hidden = g === 'veldora' && !R.done.seal1 && !ids.some(id => ['available', 'active', 'queued'].indexOf(MD.sage.researchState(id)) >= 0);
        const avail = ids.filter(id => MD.sage.researchState(id) === 'available').length;
        return '<details class="rgroup" data-dk="rg-' + g + '" open><summary><span>' + title + '</span><span class="dim">' + (g === 'repeat' ? 'never runs out' : doneN + '/' + ids.length + ' complete') + (avail ? ' · <b class="c-research">' + avail + ' available</b>' : '') + '</span></summary>' +
          (hidden ? '<p class="dim" style="margin:4px 0 8px">Something vast is sealed in the cave where you were born. Explore and analyse to learn more.</p>' : '<div class="list cols-2">' + show.map(row).join('') + '</div>') + '</details>';
      }).join('') || '<p class="muted">Nothing here. ' + (F === 'available' ? 'Everything you can research right now is running, queued or done — check <b>Locked</b> for what comes next.' : '') + '</p>';
      const seen = Object.keys(MD.data.enemies).filter(id => st.sage.analysis[id] > 0 || st.stats.killsBy[id]);
      const best = seen.map(id => {
        const e = MD.data.enemies[id], a = MD.sage.analysis(id), t = MD.sage.tier(id);
        return '<tr><td>' + e.icon + ' ' + esc(e.name) + (e.boss ? ' ★' : '') + '</td><td style="min-width:120px"><div class="bar research"><i style="width:' + a.toFixed(0) + '%"></i></div></td><td class="r mono">' + a.toFixed(0) + '%</td>' +
          '<td>' + MD.sage.TIER_TEXT[t] + '</td><td class="r mono">' + fmt(st.stats.killsBy[id] || 0) + '</td><td class="r mono">' + fmt(st.predator.absorbed[id] || 0) + '</td></tr>';
      }).join('');
      const slots = [];
      for (let i = 0; i < MD.sage.slotCount(); i++) {
        const act = R.slots[i];
        slots.push(act ? '<div style="margin-bottom:10px"><div class="bar-label"><span>' + esc(MD.data.research[act.id].name) + '</span><b data-k="rtime' + i + '"></b></div>' + bar('research thick', 'rbar' + i) +
          '<div style="margin-top:6px"><button class="btn sm danger" data-action="cancelResearch" data-id="' + act.id + '">Cancel (50% refund)</button></div></div>'
          : '<p class="muted" style="margin:0 0 10px">Slot ' + (i + 1) + ' idle.</p>');
      }
      const queue = MD.sage.queueMax() ? '<div class="kicker" style="margin-top:6px">Queue ' + R.queue.length + '/' + MD.sage.queueMax() + '</div>' + (R.queue.length ? '<ol style="margin:4px 0 0;padding-left:20px">' + R.queue.map(id => '<li>' + esc(MD.data.research[id].name) + '</li>').join('') + '</ol>' : '<p class="dim" style="margin:4px 0 0">Empty. Starting research while busy adds it here.</p>') : '';
      return '<div class="stack"><div class="grid grid-2">' +
        '<div class="card sage-card"><div class="card-head"><h2>' + esc(name) + '</h2><span class="kicker">Lv ' + sg.level + '</span></div>' +
        '<p class="sage-voice">' + (MD.evolution.raphael() ? '“Notice: I am Raphael. I will find the optimal path.”' : '“Answer: I will analyse, compute and advise. Your survival is the priority.”') + '</p>' +
        '<div class="bar-label"><span>Computation XP</span><b data-k="sgxpt"></b></div>' + bar('research', 'sgxp') +
        '<dl class="kv" style="margin-top:10px"><dt>Analysis speed</dt><dd>×' + MD.sage.analysisMult().toFixed(2) + '</dd><dt>Research speed</dt><dd>×' + MD.sage.researchSpeed().toFixed(2) + '</dd>' +
        '<dt>Research slots</dt><dd>' + MD.sage.slotCount() + '</dd>' +
        '<dt>Research Data</dt><dd>+' + fmt(MD.resources.rates().research, 2) + '/s</dd><dt>Analysis to Research Data</dt><dd>0.1 per 1%</dd></dl>' +
        '<p class="dim" style="font-size:12px;margin-top:8px">Levels from analysing enemies and finishing research. Evolves in the Evolution tab.</p></div>' +
        '<div class="card"><div class="card-head"><h2>Current Research</h2></div>' + slots.join('') + queue + '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h2>Research Projects</h2><div class="row" style="gap:8px"><span class="dim">' + cnt.done + '/' + allIds.length + ' complete · ' + cnt.available + ' available</span>' +
          (MD.admin.labOn() ? '<div class="seg" role="group" aria-label="Research view">' + [['tree', '✦ Constellation'], ['map', '🚇 Network'], ['list', '☰ List']].map(([v, t]) => '<button class="seg-btn' + (U.rmode === v ? ' on' : '') + '" data-action="resMode" data-v="' + v + '" aria-pressed="' + (U.rmode === v) + '">' + t + '</button>').join('') + '</div>' : '') + '</div></div>' +
          (!MD.admin.labOn() ? fchips + rs : U.rmode === 'tree' ? PANELS.sage.tree() : U.rmode === 'map' ? PANELS.sage.metro() : fchips + rs) + '</div>' +
        '<details class="card bestiary" data-dk="bestiary"><summary><h2 style="display:inline">Bestiary</h2> <span class="dim">· ' + seen.length + ' enemies · analysis improves with every encounter, win or lose</span></summary>' +
        '<div style="overflow-x:auto;margin-top:8px">' + (best ? '<table class="tbl"><thead><tr><th>Enemy</th><th>Analysis</th><th class="r">%</th><th>Known</th><th class="r">Defeated</th><th class="r">Absorbed</th></tr></thead><tbody>' + best + '</tbody></table>' : '<p class="muted">No enemies analysed yet.</p>') + '</div></details></div>';
    },
    /** The action for one project: start/queue button or a state chip. */
    action(id) {
      const r = MD.data.research[id], state = MD.sage.researchState(id), R = MD.state.sage.research;
      if (state === 'done') return '<span class="chip weak">✓ Complete</span>';
      if (state === 'active') return '<span class="chip">In progress</span>';
      if (state === 'queued') return '<button class="btn sm ghost" data-action="cancelResearch" data-id="' + id + '" data-tip="Remove from queue (full refund)">Queued · remove</button>';
      if (state === 'lockedSage') return '<span class="chip">Needs Sage Lv ' + MD.sage.sageReq(r.id) + '</span>';
      if (state === 'lockedReq') return '<span class="chip">Needs ' + esc(r.req.filter(q => !R.done[q]).map(q => MD.data.research[q].name).join(', ')) + '</span>';
      if (state === 'lockedNeeds') return '<span class="chip">Needs ' + esc(MD.sage.needsStatus(id).list.filter(x => !x.ok).map(x => x.text).join(', ')) + '</span>';
      const queueing = !(MD.sage.freeSlot() && r.req.every(q => R.done[q]));
      return '<button class="btn" data-action="research" data-id="' + id + '" data-can="research:' + id + '" data-tip="' + (queueing ? (MD.sage.queueMax() ? 'Adds it to the research queue.' : 'All research slots are busy. Research Scheduling unlocks a queue.') : 'Start research') + '"><span class="cost c-research">◉ ' + fmt(MD.sage.cost(id)) + '</span> · ' + MD.fmtTime(MD.sage.time(id) / MD.sage.researchSpeed()) + (queueing && MD.sage.queueMax() ? ' · queue' : '') + '</button>';
    },

    /** Details of the selected project (shared by the constellation and the metro map). */
    detail(hiddenVeldora) {
      const RS = MD.data.research, R = MD.state.sage.research;
      const pick = U.rsel && RS[U.rsel] ? U.rsel : Object.keys(RS).find(id => MD.sage.researchState(id) === 'available') || Object.keys(RS).find(id => MD.sage.researchState(id) === 'active');
      let det = '<p class="muted">Pick a node.</p>';
      if (pick) {
        const r = RS[pick], st = MD.sage.researchState(pick), ln = PANELS.sage.LINES.find(l => l[0] === (r.group || 'core'));
        const secret = ((r.group === 'veldora') && pick !== 'stormEcho' && hiddenVeldora && st !== 'done') || MD.sage.spoiler(pick);
        const reqs = r.req.map(q => '<li class="' + (R.done[q] ? 'ok' : '') + '">' + (R.done[q] ? '✓' : '✗') + ' ' + esc(RS[q].name) + '</li>').join('') +
          (r.sage > 1 ? '<li class="' + (MD.state.sage.level >= r.sage ? 'ok' : '') + '">' + (MD.state.sage.level >= r.sage ? '✓' : '✗') + ' Great Sage level ' + r.sage + '</li>' : '') +
          (r.needs ? MD.sage.needsStatus(pick).list.map(x => '<li class="' + (x.ok ? 'ok' : '') + '">' + (x.ok ? '✓' : '✗') + ' ' + esc(x.text) + '</li>').join('') : '');
        const next = Object.keys(RS).filter(o => RS[o].req.indexOf(pick) >= 0);
        det = '<div class="mx-det-line" style="--c:' + ln[2] + '"><span></span>' + esc(ln[1]) + (U.rmode === 'map' ? ' line' : ' cluster') + '</div>' +
          '<h3 style="margin:6px 0 4px">' + esc(secret ? '???' : r.name) + (r.repeatable ? ' <span class="lv">Lv ' + MD.sage.rlevel(pick) + '</span>' : '') + '</h3>' +
          '<p class="muted" style="margin:0 0 10px">' + esc(secret ? 'Something vast is sealed in the cave where you were born. Explore and analyse to learn more.' : r.desc) + '</p>' +
          (reqs ? '<div class="kicker">Requires</div><ul class="reqs" style="margin:4px 0 10px">' + reqs + '</ul>' : '') +
          (next.length && !secret ? '<div class="kicker">Leads to</div><p class="dim" style="margin:4px 0 10px;font-size:12.5px">' + next.map(o => esc(RS[o].name)).join(' · ') + '</p>' : '') +
          (secret ? '' : '<div>' + PANELS.sage.action(pick) + '</div>');
      }
      if (pick) { const r = RS[pick], kind = r.kind || 'notable'; det = '<div class="kicker" style="margin-bottom:2px">' + ({ minor: 'Minor node', notable: 'Notable', keystone: 'Keystone' })[kind] + '</div>' + det; }
      return det;
    },
    /** Is the sealed Storm Dragon still a secret? */
    veldoraHidden() { const R = MD.state.sage.research; return !R.done.seal1 && !['seal1', 'seal2', 'seal3', 'sealFissure', 'stormLogic'].some(id => MD.data.research[id] && ['available', 'active', 'queued'].indexOf(MD.sage.researchState(id)) >= 0); },

    /* ---------- Constellation: a Path-of-Exile style passive tree around Great Sage ---------- */
    // Neighbouring clusters are the ones that feed each other: Core → Advanced → Realms → Dungeons/Raids/Infinite Tower; Core → Repeatable/Duplicate/Storm Dragon
    CLUSTERS: { core: [-90, 'Core'], advanced: [-38, 'Advanced'], realm: [12, 'Realms'], dungeon: [52, 'Dungeons'], raid: [90, 'Raids'], tower: [128, 'Infinite Tower'],
      repeat: [168, 'Repeatable'], duplicate: [205, 'Duplicate'], veldora: [240, 'Storm Dragon'] },
    /** Static radial layout (computed once): ring = requirement depth, angle = the node's cluster, pulled towards its parents. */
    treeLayout() {
      if (PANELS.sage._tree) return PANELS.sage._tree;
      const RS = MD.data.research, ids = Object.keys(RS), depth = {}, CL = PANELS.sage.CLUSTERS, rad = x => x * Math.PI / 180;
      const dep = id => depth[id] != null ? depth[id] : (depth[id] = RS[id].req.length ? 1 + Math.max(...RS[id].req.map(dep)) : 0);
      ids.forEach(dep);
      const R0 = 130, STEP = 112, ang = {}, buckets = {};
      for (const id of ids) { const k = (RS[id].group || 'core') + '|' + depth[id]; (buckets[k] = buckets[k] || []).push(id); }
      const order = Object.keys(buckets).sort((a, b) => +a.split('|')[1] - +b.split('|')[1]);
      for (const k of order) {
        const [g, d] = k.split('|'), r = R0 + (+d) * STEP, home = rad(CL[g][0]), list = buckets[k];
        // desired angle: average of same-cluster parents, else the cluster's direction
        const want = id => { const ps = RS[id].req.filter(q => ang[q] != null && (RS[q].group || 'core') === g); return ps.length ? ps.reduce((a, q) => a + ang[q], 0) / ps.length : home; };
        list.sort((a, b) => want(a) - want(b) || RS[a].cost - RS[b].cost);
        const sep = 78 / r, mid = list.reduce((a, id) => a + want(id), 0) / list.length;
        list.forEach((id, i) => { ang[id] = mid + (i - (list.length - 1) / 2) * sep; });
      }
      const maxR = R0 + Math.max(...ids.map(id => depth[id])) * STEP, C = maxR + 140, pos = {};
      for (const id of ids) { const r = R0 + depth[id] * STEP; pos[id] = { x: C + r * Math.cos(ang[id]), y: C + r * Math.sin(ang[id]) }; }
      return (PANELS.sage._tree = { pos, size: 2 * C, C, maxR, depth });
    },
    tree() {
      const T = PANELS.sage.treeLayout(), RS = MD.data.research, R = MD.state.sage.research, CL = PANELS.sage.CLUSTERS;
      const LC = {}; PANELS.sage.LINES.forEach(([g, , c]) => { LC[g] = c; });
      const hiddenV = PANELS.sage.veldoraHidden(), Z = U.czoom, S = T.size;
      const state = id => { const x = MD.sage.researchState(id); return x === 'done' ? 'done' : x === 'available' ? 'avail' : x === 'active' || x === 'queued' ? 'run' : 'locked'; };
      let edges = '', nodes = '', labels = '';
      // cluster names around the rim, and faint orbit rings
      for (let d = 0; d <= 9; d++) edges += '<circle class="ct-orbit" cx="' + T.C + '" cy="' + T.C + '" r="' + (130 + d * 112) + '"/>';
      for (const g in CL) { const a = CL[g][0] * Math.PI / 180, r = T.maxR + 80; labels += '<text class="ct-cluster" x="' + (T.C + r * Math.cos(a)) + '" y="' + (T.C + r * Math.sin(a)) + '" text-anchor="middle" style="fill:' + LC[g] + '">' + esc(CL[g][1]) + '</text>'; }
      // hub → root
      const hubLink = id => '<line class="ct-edge ' + (R.done[id] ? 'on' : 'next') + '" x1="' + T.C + '" y1="' + T.C + '" x2="' + T.pos[id].x + '" y2="' + T.pos[id].y + '"/>';
      for (const id in RS) {
        const p = T.pos[id];
        if (!RS[id].req.length) edges += hubLink(id);
        for (const q of RS[id].req) {
          const a = T.pos[q], cls = R.done[q] && R.done[id] ? 'on' : R.done[q] ? 'next' : 'off';
          edges += '<line class="ct-edge ' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + p.x + '" y2="' + p.y + '"/>';
        }
        const r = RS[id], g = r.group || 'core', kind = r.kind || 'notable', st = state(id), secret = (g === 'veldora' && id !== 'stormEcho' && hiddenV && st !== 'done') || MD.sage.spoiler(id);
        const size = kind === 'minor' ? 8 : kind === 'keystone' ? 20 : 13, name = secret ? '???' : r.name;
        nodes += '<g class="ct-node ' + kind + ' ' + st + (U.rsel === id ? ' sel' : '') + '" data-action="resSelect" data-id="' + id + '" tabindex="0" role="button" aria-label="' + esc(name + ' (' + kind + ', ' + ({ done: 'complete', avail: 'available', run: 'in progress', locked: 'locked' })[st] + ')') + '" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')" style="--c:' + LC[g] + '">' +
          '<title>' + esc(name + (secret ? '' : ' — ' + r.desc)) + '</title><circle class="ct-hit" r="' + (size + 8) + '"/>' +
          (kind === 'keystone' ? '<circle class="ct-halo" r="' + (size + 6) + '"/>' : '') +
          '<circle class="ct-dot" r="' + size + '"/>' + (kind !== 'minor' ? '<circle class="ct-core" r="' + (size * 0.45) + '"/>' : '') +
          (r.repeatable ? '<text class="ct-lv" y="4" text-anchor="middle">' + MD.sage.rlevel(id) + '</text>' : '') + '</g>';
        if (kind !== 'minor') labels += '<text class="ct-label ' + st + '" x="' + p.x.toFixed(1) + '" y="' + (p.y + size + 15).toFixed(1) + '" text-anchor="middle">' + esc(name.length > 26 ? name.slice(0, 25) + '…' : name) + '</text>';
      }
      const hub = '<g class="ct-hub"><circle r="34" class="ct-hub-ring"/><circle r="24" class="ct-hub-core"/><text y="7" text-anchor="middle">◉</text></g>';
      const nDone = Object.keys(RS).filter(id => R.done[id]).length;
      const tools = '<div class="ct-tools"><span class="dim">' + nDone + '/' + Object.keys(RS).length + ' nodes · drag to move</span>' +
        '<button class="btn sm ghost" data-action="resZoom" data-v="out" aria-label="Zoom out">−</button><button class="btn sm ghost" data-action="resZoom" data-v="in" aria-label="Zoom in">+</button><button class="btn sm ghost" data-action="resZoom" data-v="fit">Overview</button></div>';
      const legend = '<div class="mx-legend"><span><i class="lg ct minor"></i>Minor node — a small bonus on the way</span><span><i class="lg ct notable"></i>Notable</span><span><i class="lg ct keystone"></i>Keystone — build-defining</span>' +
        '<span><i class="lg done"></i>Allocated</span><span><i class="lg avail"></i>Available</span><span><i class="lg locked"></i>Locked</span></div>';
      return '<div class="metro">' + '<div>' + tools + '<div class="tree-map" data-pan data-keep-scroll="tree" data-center="' + (T.C * Z) + ',' + (T.C * Z) + '">' +
        '<svg class="ct" width="' + (S * Z).toFixed(0) + '" height="' + (S * Z).toFixed(0) + '" viewBox="0 0 ' + S + ' ' + S + '">' +
        '<g class="ct-edges">' + edges + '</g><g transform="translate(' + T.C + ' ' + T.C + ')">' + hub + '</g>' + labels + nodes + '</svg></div>' + legend + '</div>' +
        '<aside class="metro-det card">' + PANELS.sage.detail(hiddenV) + '</aside></div>';
    },

    /* ---------- Research network: a metro map. Each group is a line, each project a station; cross-line requirements are transfers. ---------- */
    LINES: [['core', 'Core', '#4fd6e8'], ['advanced', 'Advanced', '#8f7bff'], ['duplicate', 'Duplicate', '#6ee7a8'], ['veldora', 'Storm Dragon', '#60a5fa'], ['realm', 'Realms', '#f59e0b'],
      ['dungeon', 'Dungeons', '#a3e635'], ['raid', 'Raids', '#f87171'], ['tower', 'Infinite Tower', '#e879f9'], ['repeat', 'Repeatable', '#94a3b8']],
    /** Static layout (computed once): x column per station so that every requirement sits to its left. */
    layout() {
      if (PANELS.sage._layout) return PANELS.sage._layout;
      const RS = MD.data.research, ids = Object.keys(RS), depth = {};
      const dep = id => depth[id] != null ? depth[id] : (depth[id] = RS[id].req.length ? 1 + Math.max(...RS[id].req.map(dep)) : 0);
      ids.forEach(dep);
      const order = ids.slice().sort((a, b) => depth[a] - depth[b] || (RS[a].sage || 0) - (RS[b].sage || 0) || RS[a].cost - RS[b].cost);
      const lastX = {}, col = {}, lines = {};
      for (const id of order) {
        const g = RS[id].group || 'core';
        col[id] = Math.max((lastX[g] == null ? -1 : lastX[g]) + 1, ...RS[id].req.map(q => col[q] + 1));
        lastX[g] = col[id]; (lines[g] = lines[g] || []).push(id);
      }
      for (const g in lines) lines[g].sort((a, b) => col[a] - col[b]);
      const cols = Math.max(...Object.values(col)) + 1;
      return (PANELS.sage._layout = { col, lines, cols });
    },
    metro() {
      const L = PANELS.sage.layout(), RS = MD.data.research, R = MD.state.sage.research;
      const CW = 104, RH = 96, LEFT = 150, TOP = 74, rows = PANELS.sage.LINES.filter(([g]) => L.lines[g]);
      const W = LEFT + L.cols * CW + 60, H = TOP + rows.length * RH;
      const pos = {}; rows.forEach(([g], ri) => L.lines[g].forEach(id => { pos[id] = { x: LEFT + L.col[id] * CW, y: TOP + ri * RH, g }; }));
      const color = {}; rows.forEach(([g, , c]) => { color[g] = c; });
      const hiddenVeldora = PANELS.sage.veldoraHidden();
      let svg = '', heads = '';
      // transfers (requirements on another line): orthogonal + 45° segments, behind the lines
      for (const id in pos) for (const q of RS[id].req) {
        const a = pos[q], b = pos[id]; if (!a || a.g === b.g) continue;
        const dy = b.y - a.y, run = Math.min(Math.abs(dy), b.x - a.x - 16), mx = b.x - run;
        const done = !!R.done[q];
        svg += '<path class="mx-transfer' + (done ? ' done' : '') + '" d="M' + a.x + ' ' + a.y + ' L' + mx + ' ' + a.y + ' L' + b.x + ' ' + (a.y + Math.sign(dy) * run) + ' L' + b.x + ' ' + b.y + '" stroke="' + color[a.g] + '"/>';
      }
      // lines and stations
      rows.forEach(([g, title, c], ri) => {
        const ids = L.lines[g], y = TOP + ri * RH, x0 = pos[ids[0]].x, x1 = pos[ids[ids.length - 1]].x;
        const doneN = ids.filter(id => R.done[id]).length;
        heads += '<g class="mx-linehead"><rect x="12" y="' + (y - 13) + '" width="' + (LEFT - 36) + '" height="26" rx="13" fill="' + c + '"/><text x="' + (12 + (LEFT - 36) / 2) + '" y="' + (y + 4) + '" text-anchor="middle">' + esc(title) + '</text>' +
          '<text class="mx-count" x="' + (12 + (LEFT - 36) / 2) + '" y="' + (y + 28) + '" text-anchor="middle">' + (g === 'repeat' ? 'endless' : doneN + '/' + ids.length) + '</text></g>';
        svg += '<line class="mx-line" x1="' + (LEFT - 24) + '" y1="' + y + '" x2="' + x0 + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".35"/>';
        // built part of the line (up to the last finished station) is solid, the rest is faded
        let lastDone = -1; ids.forEach((id, i) => { if (R.done[id]) lastDone = i; });
        svg += '<line class="mx-line" x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".35"/>';
        if (lastDone > 0) svg += '<line class="mx-line" x1="' + x0 + '" y1="' + y + '" x2="' + pos[ids[lastDone]].x + '" y2="' + y + '" stroke="' + c + '"/>';
        ids.forEach((id, i) => {
          const r = RS[id], p = pos[id], st = MD.sage.researchState(id), secret = (g === 'veldora' && id !== 'stormEcho' && hiddenVeldora && st !== 'done') || MD.sage.spoiler(id);
          const cls = st === 'done' ? 'done' : st === 'available' ? 'avail' : st === 'active' || st === 'queued' ? 'run' : 'locked';
          const sel = U.rsel === id ? ' sel' : '', name = secret ? '???' : r.name, short = name.length > 24 ? name.slice(0, 23) + '…' : name;
          const transfer = r.req.some(q => pos[q] && pos[q].g !== g) || Object.keys(pos).some(o => RS[o].req.indexOf(id) >= 0 && pos[o].g !== g);
          svg += '<g class="mx-st ' + cls + sel + '" data-action="resSelect" data-id="' + id + '" tabindex="0" role="button" aria-label="' + esc(name + ' — ' + ({ done: 'complete', avail: 'available', run: 'in progress', locked: 'locked' })[cls]) + '" transform="translate(' + p.x + ' ' + p.y + ')">' +
            '<title>' + esc(name) + '</title>' +
            '<circle class="mx-hit" r="18"/>' +
            (transfer ? '<rect class="mx-ring" x="-12" y="-12" width="24" height="24" rx="12" style="--c:' + c + '"/>' : '<circle class="mx-ring" r="10" style="--c:' + c + '"/>') +
            (cls === 'done' ? '<path class="mx-tick" d="M-4 0 L-1 3 L4 -3"/>' : '') +
            (r.repeatable ? '<text class="mx-lv" y="4" text-anchor="middle">' + MD.sage.rlevel(id) + '</text>' : '') +
            '<text class="mx-label" transform="translate(4 -18) rotate(-28)">' + esc(short) + '</text></g>';
        });
      });
      const det = PANELS.sage.detail(hiddenVeldora);
      const legend = '<div class="mx-legend"><span><i class="lg done"></i>Complete</span><span><i class="lg avail"></i>Available</span><span><i class="lg run"></i>In progress / queued</span><span><i class="lg locked"></i>Locked</span><span><i class="lg transfer"></i>Transfer (needs another line)</span></div>';
      // The line names stay pinned to the left while the map scrolls sideways
      return '<div class="metro"><div class="metro-map" data-keep-scroll="metro"><div class="mx-inner" style="width:' + W + 'px;height:' + H + 'px">' +
        '<div class="mx-heads" style="width:' + (LEFT - 18) + 'px;height:' + H + 'px"><svg width="' + (LEFT - 18) + '" height="' + H + '" class="mx">' + heads + '</svg></div>' +
        '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" class="mx mx-main">' + svg + '</svg></div></div>' +
        '<aside class="metro-det card">' + det + '</aside></div>' + legend;
    },

    live(k) {
      const sg = MD.state.sage;
      setText(k.sgxpt, fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)));
      setW(k.sgxp, sg.xp / MD.sage.xpToLevel(sg.level));
      sg.research.slots.forEach((act, i) => {
        if (!k['rbar' + i]) return;
        const tot = act.time || MD.data.research[act.id].time;
        setW(k['rbar' + i], act.progress / tot);
        setText(k['rtime' + i], MD.fmtTime((tot - act.progress) / MD.sage.researchSpeed()) + ' left');
      });
    }
  };

  /* ---------------- Inventory ---------------- */
  const MOD_LABELS = {
    atkPct: v => '+' + MD.fmtPct(v) + ' ATK', hpPct: v => '+' + MD.fmtPct(v) + ' max HP', defPct: v => '+' + MD.fmtPct(v) + ' DEF',
    bossDmgPct: v => '+' + MD.fmtPct(v) + ' damage to bosses',
    revive: () => 'revive at 50% HP once every 3 minutes of play', heroPowerPct: v => '+' + MD.fmtPct(v) + ' Hero slot power', shadowPowerPct: v => '+' + MD.fmtPct(v) + ' Shadow Army power',
    mealPowerPct: v => '+' + MD.fmtPct(v) + ' meal power (Senshi)', simpleDomain: v => '+' + MD.fmtPct(v) + ' Simple Domain', shieldCounter: v => 'Shield counter +' + (v * MD.data.shieldConfig.counterMult).toFixed(2) + '× ATK per hit you take', curseStrain: v => 'The strain of ascending −' + MD.fmtPct(v) + ' (Made in Abyss)', attentionGainPct: v => (v < 0 ? '−' : '+') + MD.fmtPct(Math.abs(v)) + ' attention gained (Saiki K.)', crit: v => '+' + MD.fmtPct(v, 1) + ' crit chance', critMult: v => '+' + v.toFixed(2) + '× crit damage', luck: v => '+' + v.toFixed(1) + ' luck',
    regenPct: v => 'Regenerate ' + MD.fmtPct(v, 2) + ' max HP/s', manaPct: v => '+' + MD.fmtPct(v) + ' max mana', manaRegenPct: v => '+' + MD.fmtPct(v) + ' mana regen',
    statusTakenPct: v => 'Harmful statuses ' + MD.fmtPct(v) + ' shorter', chargeReduce: v => 'Charged attacks −' + MD.fmtPct(v), lifesteal: v => MD.fmtPct(v, 1) + ' lifesteal',
    basicPct: v => '+' + MD.fmtPct(v) + ' basic attack damage', abilityDmgPct: v => '+' + MD.fmtPct(v) + ' ability damage', curseTime: v => '+' + MD.fmtPct(v) + ' time against curses/deadlines',
    stealPct: v => '+' + MD.fmtPct(v) + ' steal chance', essencePct: v => '+' + MD.fmtPct(v) + ' Essence', xpPct: v => '+' + MD.fmtPct(v) + ' XP', materialPct: v => '+' + MD.fmtPct(v) + ' materials',
    accuracy: v => '+' + MD.fmtPct(v) + ' accuracy', speedPct: v => '+' + MD.fmtPct(v) + ' attack speed', absorbHealPct: v => 'Absorbing heals ' + MD.fmtPct(v), cooldownPct: v => '−' + MD.fmtPct(v) + ' cooldowns',
    overheat: () => 'Overheats: sitting on full mana for 5s burns 3% HP/s',
    mindProtection: () => 'Mind protection (immune to fear)',
    playerEvasion: v => '+' + MD.fmtPct(v) + ' chance to dodge attacks', spiritSight: () => 'Spirit Sight: see every telegraph', insightCap: v => '+' + v + ' Insight cap', insightBonus: v => '+' + v + ' Insight against every enemy',
    analysisPct: v => '+' + MD.fmtPct(v) + ' analysis speed', tierBonus: v => '+' + v.toFixed(0) + ' effective magic tier vs immunities',
    dmgPct: v => '+' + MD.fmtPct(v) + ' all damage', researchPct: v => '+' + MD.fmtPct(v) + ' Research Data', researchSpeedPct: v => '+' + MD.fmtPct(v) + ' research speed',
    masteryPct: v => 'Mastery ' + MD.fmtPct(v) + ' faster', gearCostPct: v => 'Gear upgrades −' + MD.fmtPct(v), craftQuality: v => 'Crafted quality +' + v.toFixed(3),
    offlineCapH: v => 'Offline cap +' + v.toFixed(1) + 'h', offlineEffAdd: v => '+' + MD.fmtPct(v) + ' offline efficiency',
    standPowerPct: v => '+' + MD.fmtPct(v) + ' Stand power', timeStopDmg: v => 'Time-stopped enemies take +' + MD.fmtPct(v) + ' more damage',
    npGainPct: v => '+' + MD.fmtPct(v) + ' NP gain', fearResist: v => '+' + MD.fmtPct(v) + ' Fear resistance', tieredDmgPct: v => '+' + MD.fmtPct(v) + ' tiered-magic damage', enemyAtkReduce: v => 'Enemies deal ' + MD.fmtPct(v) + ' less damage',
    dungeonLootPct: v => '+' + MD.fmtPct(v) + ' dungeon loot',
    visitorPct: v => '+' + MD.fmtPct(v) + ' visitors to Tempest',
    weaknessBonus: v => 'Hits on a weakness deal +' + MD.fmtPct(v) + ' more', analysedBonus: v => '+' + MD.fmtPct(v) + ' damage vs fully analysed enemies', raidDmgPct: v => '+' + MD.fmtPct(v) + ' damage in raids',
    duplicatePower: v => 'Duplicates +' + MD.fmtPct(v) + ' power', def: v => '+' + fmt(v, 1) + ' DEF',
    manaCostPct: v => v < 0 ? 'Abilities cost ' + MD.fmtPct(-v) + ' more mana' : 'Abilities cost ' + MD.fmtPct(v) + ' less mana',
    styleGainPct: v => (v < 0 ? '' : '+') + MD.fmtPct(v) + ' Style gained (ULTRAKILL)', styleDecayPct: v => v < 0 ? 'Style decays ' + MD.fmtPct(-v) + ' slower' : 'Style decays ' + MD.fmtPct(v) + ' faster',
    hardDmgReduce: v => MD.fmtPct(Math.min(0.9, v)) + ' less Hard Damage taken', lowHpRegen: v => 'Regeneration up to +' + MD.fmtPct(v) + ' faster as your HP drops',
    killHealPct: v => 'Each kill heals ' + MD.fmtPct(v, 1) + ' of max HP', poisonPct: v => '+' + MD.fmtPct(v) + ' poison damage and duration',
    basicMult: v => '+' + MD.fmtPct(v) + ' basic attack damage', basicSpell: v => 'Basic attacks gain ' + MD.fmtPct(Math.min(1, v)) + ' of your ability damage bonus',
    duplicateLoot: v => '+' + MD.fmtPct(v) + ' loot from duplicates', windupPct: v => 'Enemy wind-ups last ' + MD.fmtPct(v) + ' longer',
    shrug: () => 'Shrug off the first harmful status of every fight', devourChance: v => MD.fmtPct(Math.min(0.75, v)) + ' chance for an absorption to count twice',
    defeatAnalysis: v => '+' + MD.fmtPct(v) + ' analysis from defeats', foresight: () => 'Foresight: dodge the first charged attack of every fight',
    adaptation: () => 'Adaptation: resist elements that hit you (up to +30% each)', stunDurPct: v => '+' + MD.fmtPct(v) + ' stun duration',
    allyDmgPct: v => '+' + MD.fmtPct(v) + ' ally, shadow and pup damage', caravanCapPct: v => '+' + MD.fmtPct(v) + ' caravan capacity', caravanSlots: v => '+' + Math.round(v) + ' caravan' + (Math.round(v) === 1 ? '' : 's') + ' on the road'
  };
  function modText(mods, f) {
    const out = [];
    for (const k in mods) {
      if (k === 'resist') { for (const el in mods.resist) out.push('+' + MD.fmtPct(mods.resist[el] * (f || 1)) + ' ' + MD.data.elements[el].name + ' resistance'); continue; }
      const fn = MOD_LABELS[k]; out.push(fn ? fn(k === 'overheat' ? 1 : mods[k] * (f || 1)) : k);
    }
    return out;
  }
  function costText(cost) {
    return Object.keys(cost).map(k => k === 'essence' ? '◆ ' + fmt(cost[k]) : k === 'fragments' ? '✦ ' + fmt(cost[k]) + ' Fragments' : k === 'research' ? '◉ ' + fmt(cost[k]) : MD.data.items[k].icon + ' ' + cost[k] + ' ' + MD.data.items[k].name + ' (' + fmt(MD.resources.itemCount(k)) + ')').join(' · ');
  }

  /* ---------------- Gear & Crafting ---------------- */
  const SLOT_ICON = { weapon: '⚔', armor: '🛡', accessory: '💍', accessory2: '💍', artifact: '✺' };
  PANELS.inventory = {
    gearCard(id) {
      const EQ = MD.equipment, d = EQ.def(id), o = EQ.eq().owned[id], slot = EQ.equippedIn(id), f = EQ.power(id);
      const up = o.level < EQ.maxLevel() ? EQ.upgradeCost(id) : null;
      let btns = slot ? '<button class="btn sm on" data-action="unequipGear" data-id="' + id + '">Equipped · remove</button>' : '<button class="btn sm" data-action="equipGear" data-id="' + id + '">Equip</button>';
      if (up) btns += '<button class="btn sm" data-action="upgradeGear" data-id="' + id + '" data-can="gearUp:' + id + '">Upgrade · ' + costText(up.fragments ? up : { essence: up.essence }) + '</button>';
      if (d.hidden && !o.analysed) btns += '<button class="btn sm" data-action="analyseGear" data-id="' + id + '" data-can="gearAnalyse:' + id + '" data-tip="Great Sage reveals and activates its hidden effect.">Analyse · ◉ ' + fmt(EQ.analyseCost(id)) + '</button>';
      if (d.raidOnly) btns += '<button class="btn sm wrap" data-action="reforgeGear" data-id="' + id + '" data-can="reforge:' + id + '" data-tip="Re-roll its quality with materials from ' + esc(MD.data.raids[d.raidOnly].name) + '; the better roll is kept. Repeat clears also have a 50% chance to drop it again.">Reforge · ' + costText(MD.equipment.reforgeCost(id)) + '</button>';
      { const blk = EQ.absorbBlock(id); btns += blk ? '<button class="btn sm" disabled data-tip="' + esc(blk) + '">Absorb</button>' : '<button class="btn sm danger" data-action="absorbGear" data-id="' + id + '" data-tip="' + esc(EQ.absorbText(id)) + ' — destroys the item.">Absorb</button>'; }
      return '<div class="card ability gear ' + d.rarity + '"><div class="title"><h3>' + esc(d.name) + '</h3><span class="rarity ' + d.rarity + '">' + MD.data.gearGrades[d.rarity].name + '</span></div>' +
        '<div class="tags"><span class="chip">' + MD.data.equipSlots[d.slot] + '</span><span class="chip">' + (d.riftOnly ? '🌀 Multiverse Rift' : esc((MD.data.realms[d.realm] || { name: '—' }).name)) + '</span><span class="chip">Lv ' + o.level + '/' + EQ.maxLevel() + '</span><span class="chip">' + EQ.qText(o.quality) + '</span>' + (d.raidOnly ? '<span class="chip weak">Raid-exclusive</span>' : d.riftOnly ? '<span class="chip weak">Rift shop</span>' : '') + '</div>' +
        '<p class="desc">' + esc(d.desc) + '</p><ul class="fx">' + modText(d.mods, f).map(x => '<li>' + esc(x) + '</li>').join('') +
        (d.hidden ? '<li class="' + (o.analysed ? 'c-good' : 'dim') + '">' + (o.analysed ? esc(d.hidden.text) : 'Hidden effect: ??? (analyse to reveal)') + '</li>' : '') +
        (d.absorbTrait ? '<li class="c-accent">' + esc(d.absorbTrait.text) + '</li>' : '') + '</ul>' +
        '<div class="foot">' + btns + '</div></div>';
    },
    /** Predator's imprints (v1.99.0): absorbed gear, strongest first; only the first imprintCap() count. */
    imprintsHTML() {
      const EQ = MD.equipment, all = Object.keys(MD.state.equipment.imprints || {}).filter(id => EQ.def(id)); if (!all.length) return '';
      const on = EQ.activeImprints(), cap = EQ.imprintCap();
      all.sort((a, b) => EQ.imprintWeight(b) - EQ.imprintWeight(a));
      const chips = all.map(id => { const im = EQ.imprint(id), act = on.indexOf(id) >= 0;
        return '<span class="chip' + (act ? ' weak' : '') + '" data-tip="' + esc(Math.round(EQ.imprintWeight(id) * 100) + '% of its stats' + (act ? '' : ' — not counting: the stomach is full')) + '">' + esc(EQ.def(id).name) + ' · Lv ' + im.n + '</span>'; }).join(' ');
      return '<details class="lore-box" data-dk="imprints" style="margin-top:6px"><summary>🫧 Imprints: ' + on.length + ' / ' + cap + ' counting (' + all.length + ' absorbed)</summary><p class="dim" style="font-size:12.5px">Every absorbed item leaves a share of its stats. Stomach Expansion (+2 each level) and Predator\'s evolutions (+5 each) let more of them count; the strongest count first.</p><div>' + chips + '</div></details>';
    },
    /** Great Sage's Loot Ledger, Named Monsters, chests, Zone Trophies and pristine materials. */
    ledgerView() {
      const LT = MD.loot, st = LT.st(), D = MD.data, C = D.lootConfig, sage = MD.evolution.uniqueName('greatSage');
      const name = id => (D.items[id] || D.equipment[id] || { name: id }).name;
      const rows = Object.keys(st.ledger).filter(e => D.enemies[e]).sort((a, b) => (MD.state.stats.killsBy[b] || 0) - (MD.state.stats.killsBy[a] || 0)).slice(0, 60).map(e => {
        const L = st.ledger[e];
        return '<div class="item-row"><div class="ic">' + MD.codes.icon(D.enemies[e]) + '</div><div class="body"><div class="nm">' + esc(D.enemies[e].name) + ' <span class="dim">· ' + fmt(MD.state.stats.killsBy[e] || 0) + ' defeated</span></div><div class="ds">' +
          Object.keys(L).map(k => { const g = L[k][0], x = L[k][1], dv = x > 0 ? Math.round((g / x - 1) * 100) : 0; return esc(name(k)) + ': <b>' + fmt(g) + '</b> / ' + fmt(x, 1) + ' expected' + (x >= 1 ? ' <span class="' + (dv >= 0 ? 'c-good' : 'c-bad') + '">(' + (dv > 0 ? '+' : '') + dv + '%)</span>' : ''); }).join(' · ') + '</div></div></div>'; }).join('');
      const t = LT.totals(), odds = LT.tierOdds(), T = C.chest.tiers;
      const tz = LT.trophyZones(), here = tz.filter(x => x.realm === MD.state.realm.current);
      const trophies = here.map(x => { const k = LT.zoneKey(x.realm, x.zone.id), n = st.zoneKills[k] || 0, done = !!st.trophies[k];
        return '<li class="' + (done ? '' : 'dim') + '">' + (done ? '🏆 ' : '') + esc(x.zone.name) + ': ' + (done ? 'trophy' : n.toLocaleString('en') + ' / ' + C.trophy.kills.toLocaleString('en')) + '</li>'; }).join('');
      const pris = Object.keys(st.pristine).filter(id => st.pristine[id] > 0 && D.items[id]).map(id => esc(D.items[id].name) + ' ×' + st.pristine[id]).join(', ');
      return '<div class="section-title" style="margin-top:14px"><h2>' + esc(sage) + '\'s Loot Ledger</h2><span class="dim">Drops you got against the drops luck says you should have got (since v1.86.0).</span></div>' +
        '<div class="card"><p style="margin:0">' + fmt(t.got) + ' drops · ' + fmt(t.exp, 1) + ' expected. <i>' + esc(sage) + ': ' + esc(LT.verdict()) + '</i></p></div>' +
        '<div class="grid grid-2" style="margin-top:12px">' +
        '<div class="card"><div class="card-head"><h2>✨ Named Monsters</h2><span class="kicker">' + MD.fmtPct(LT.namedChance(), 2) + ' of spawns</span></div><p class="muted" style="font-size:13px">A Named monster has ×' + C.named.hp + ' HP and flees after ' + C.named.flee + ' s. Catch it for ×' + C.named.loot + ' drops and Essence and ×' + C.named.absorb + ' absorption. Every catch in a row raises the chance (up to ' + MD.fmtPct(C.named.maxChance) + ' before luck).</p>' +
          '<dl class="kv kv-2"><dt>Caught</dt><dd>' + fmt(st.named.caught || 0) + '</dd><dt>Escaped</dt><dd>' + fmt(st.named.escaped || 0) + '</dd><dt>Streak</dt><dd>' + fmt(st.named.streak || 0) + '</dd><dt>Best streak</dt><dd>' + fmt(st.named.best || 0) + '</dd></dl></div>' +
        '<div class="card"><div class="card-head"><h2>📦 Treasure Chests</h2><span class="kicker">' + MD.fmtPct(C.chest.chance) + ' of regular victories</span></div><p class="muted" style="font-size:13px">' +
          ['wooden', 'silver', 'gold', 'rainbow'].map(k => T[k].icon + ' ' + T[k].name + ' ' + MD.fmtPct(odds[k], 1)).join(' · ') + '. Luck lifts Silver and Gold, and Rainbow far more. ' + (MD.rareFinds.spell('detectMimics') ? 'Detect Mimics: no Mimics.' : MD.fmtPct(C.chest.mimic) + ' are Mimics.') + '</p>' +
          '<dl class="kv kv-2"><dt>Opened</dt><dd>' + fmt(st.chests.opened || 0) + '</dd><dt>Mimics</dt><dd>' + fmt(st.chests.mimics || 0) + '</dd>' + ['wooden', 'silver', 'gold', 'rainbow'].map(k => '<dt>' + T[k].name + '</dt><dd>' + fmt(st.chests.tiers[k] || 0) + '</dd>').join('') + '</dl></div>' +
        '<div class="card"><div class="card-head"><h2>🏆 Zone Trophies</h2><span class="kicker">' + LT.trophyCount() + ' / ' + tz.length + '</span></div><p class="muted" style="font-size:13px">' + C.trophy.kills.toLocaleString('en') + ' victories in a zone, counted across every life: +0.5% Essence and materials each, and +1 luck every ' + C.trophy.luckEvery + ' trophies.</p><ul class="fx">' + (trophies || '<li class="dim">No regular zones here.</li>') + '</ul></div>' +
        '<div class="card"><div class="card-head"><h2>✨ Pristine Materials</h2><span class="kicker">' + fmt(st.pristineUsed || 0) + ' used</span></div><p class="muted" style="font-size:13px">Absorbing a fully analysed enemy keeps ' + MD.fmtPct(C.pristine.chance) + ' of its material stacks pristine. Crafting gear uses one of each pristine material in the recipe: +' + C.pristine.quality.toFixed(2) + ' quality each, up to +' + C.pristine.maxQuality.toFixed(2) + '.</p><p>' + (pris || '<span class="dim">None yet.</span>') + '</p></div>' +
        '</div><div class="section-title" style="margin-top:14px"><h2>By enemy</h2><span class="dim">most defeated first</span></div><div class="list cols-2">' + (rows || '<p class="muted">Nothing recorded yet. Defeat something.</p>') + '</div>';
    },
    /** Rare Finds: the Dragon Radar, Shenron, the Grimoire and every one-in-ten-thousand drop. */
    rareView() {
      const RF = MD.rareFinds, st = RF.st(), D = MD.data, C = D.rareFindConfig;
      const realmName = r => r === '*' ? 'every realm' : (D.realms[r].secret && !MD.realms.unlocked(r) ? 'a realm you have not found' : D.realms[r].name);
      const hidden = id => { const d = D.rareFinds[id]; return d.realm !== '*' && D.realms[d.realm].secret && !MD.realms.unlocked(d.realm) && !st.found[id]; };
      // Dragon Radar
      const balls = [1, 2, 3, 4, 5, 6, 7].map(n => { const id = 'db' + n, d = D.rareFinds[id], held = RF.ballHeld(n);
        return '<div class="mat-tile' + (held ? '' : ' dim') + '" data-tip="' + esc(held ? d.desc : 'Somewhere in ' + realmName(d.realm) + ' — ' + MD.equipment.rareText(d.chance) + ' per regular kill' + (n === 4 ? ' (or the Four-Star artifact from the Gravity Chamber)' : '')) + '"><span class="ic">' + (held ? '🟠' : '⚪') + '</span><span class="nm">' + n + '★</span><b class="mono">' + (held ? 'found' : 'missing') + '</b></div>'; }).join('');
      const stone = RF.stoneLeft();
      let shenron = '';
      if (RF.canSummon()) shenron = '<p class="c-accent" style="margin:8px 0 6px">🐉 The sky is dark. Shenron waits: <i>"Speak your wish."</i></p><div class="list">' + Object.keys(D.shenronWishes).map(w => { const x = D.shenronWishes[w], open = RF.wishOpen(w);
        return '<div class="item-row"><div class="ic">' + x.icon + '</div><div class="body"><div class="nm">' + esc(x.name) + (x.max ? ' <span class="lv">' + RF.wishes(w) + '/' + x.max + '</span>' : '') + '</div><div class="ds">' + esc(x.text) + '</div></div>' +
          (open ? '<button class="btn sm primary" data-action="rfWish" data-id="' + w + '">Wish</button>' : '<span class="chip weak">Granted</span>') + '</div>'; }).join('') + '</div>';
      else if (stone > 0) shenron = '<p class="dim" style="margin-top:8px">The Dragon Balls are stone. They scatter again in <span class="mono" data-until="' + st.stoneUntil + '">' + MD.fmtTime(stone / 1000) + '</span>.</p>';
      else shenron = '<p class="dim" style="margin-top:8px">' + RF.ballsHeld() + ' / 7 Dragon Balls. Gather all seven to summon Shenron.</p>';
      const granted = Object.keys(D.shenronWishes).filter(w => RF.wishes(w)).map(w => D.shenronWishes[w].name + (RF.wishes(w) > 1 ? ' ×' + RF.wishes(w) : ''));
      const radar = '<div class="card"><div class="card-head"><h2>📡 Dragon Radar</h2><span class="kicker">' + RF.ballsHeld() + ' / 7' + (st.wished ? ' · ' + st.wished + ' wish' + (st.wished === 1 ? '' : 'es') : '') + '</span></div><div class="mat-grid">' + balls + '</div>' + shenron +
        (granted.length ? '<p class="dim" style="font-size:12.5px;margin-top:6px">Granted: ' + esc(granted.join(', ')) + '</p>' : '') + '</div>';
      // Grimoire
      const spells = Object.keys(D.uselessSpells).map(id => { const sp = D.uselessSpells[id], l = RF.spell(id);
        return '<li class="' + (l ? '' : 'dim') + '">' + (l ? '<b>' + esc(sp.name) + '</b> <span class="lv">' + l + '/' + C.spellMax + '</span> — ' + esc(sp.text) + ' <span class="dim">· ' + esc(sp.note) + '</span>' : '???') + '</li>'; }).join('');
      const grim = '<div class="card"><div class="card-head"><h2>📜 Useless Spell Grimoire</h2><span class="kicker">' + RF.spellsKnown() + ' / ' + Object.keys(D.uselessSpells).length + (RF.grimoireDone() ? ' · complete: every effect ×2' : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px">Grimoire Pages: ' + MD.equipment.rareText(D.rareFinds.grimoirePage.chance) + ' per regular kill in ' + esc(realmName('frieren')) + '. A page you know levels the spell (max ' + C.spellMax + ').' + (st.mimics ? ' Mimics survived: ' + st.mimics + '.' : '') + '</p><ul class="fx">' + spells + '</ul></div>';
      // Everything else
      const others = D.rareFindOrder.filter(id => D.rareFinds[id].kind === 'once' || D.rareFinds[id].kind === 'eat').map(id => { const d = D.rareFinds[id], n = RF.count(id), seen = st.found[id];
        if (hidden(id)) return '<div class="item-row"><div class="ic">❔</div><div class="body"><div class="nm">???</div><div class="ds dim">A rare find from a realm you have not found.</div></div></div>';
        let right = '';
        if (d.kind === 'eat') right = n ? '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;align-items:center"><span class="chip">' + n + ' left</span>' + [[1, '1'], [10, '10'], ['all', 'All']].map(([v, l]) => '<button class="btn sm' + (v === 1 ? ' primary' : '') + '" data-action="rfEat" data-id="' + id + '" data-n="' + v + '"' + (v === 10 && n < 10 ? ' disabled' : '') + '>Consume ' + l + '</button>').join('') + '</span>' : '<span class="chip weak">' + (st.eaten[id] ? 'eaten ' + st.eaten[id] : 'none') + '</span>';
        else if (id === 'truckBumper') right = n ? '<span class="chip">' + (st.dents || 0) + ' dents · Souls ×' + RF.soulMult().toFixed(2) + '</span>' : '<span class="chip weak">' + (st.isekais ? 'used ' + st.isekais + '×' : 'not found') + '</span>';
        else right = n ? '<span class="chip">owned</span>' : '<span class="chip weak">not found</span>';
        const extra = id === 'cidNotebook' && n ? ' · next atomic in ' + (st.atomic.ready ? 'the next fight' : (C.atomicEvery - (st.atomic.kills || 0)) + ' victories') : id === 'ainzScript' && n ? (st.ainzDay === RF.today() ? ' · used today' : ' · ready today') : id === 'shonenJump' && n && new Date().getDay() === 1 ? ' · it is Monday: +30%' : '';
        return '<div class="item-row' + (n ? ' active' : '') + '"><div class="ic">' + (seen || n ? d.icon : '❔') + '</div><div class="body"><div class="nm">' + esc(d.name) + ' <span class="dim">· ' + esc(realmName(d.realm)) + ' · ' + esc(MD.equipment.rareText(d.chance)) + '</span></div><div class="ds">' + esc(d.desc) + esc(extra) + '</div></div>' + right + '</div>'; }).join('');
      const buffs = [];
      if (RF.speed() > 1) buffs.push('🍮 Coffee Jelly: ×2 speed · <span class="mono" data-until="' + st.jellyUntil + '">' + MD.fmtTime((st.jellyUntil - Date.now()) / 1000) + '</span>');
      if (st.bento.buffUntil > RF.playtime()) buffs.push('🍱 Shion\'s bento: +100% ATK · ' + MD.fmtTime(st.bento.buffUntil - RF.playtime()));
      if (st.bento.poisonUntil > RF.playtime()) buffs.push('🍱 Poisoned by Shion\'s bento · ' + MD.fmtTime(st.bento.poisonUntil - RF.playtime()));
      return '<div class="section-title" style="margin-top:14px"><h2>Rare Finds</h2><span class="dim">One-in-ten-thousand drops from regular monsters (not bosses or raids). Luck ×' + fmt(MD.equipment.luckMult(MD.stats.get().luck || 0), 1) + ' raises every one. Kept through every reincarnation.</span></div>' +
        (buffs.length ? '<div class="event-strip" role="note">' + buffs.join(' · ') + '</div>' : '') +
        '<div class="grid grid-2">' + radar + grim + '</div>' + (RF.has('stellaronCore') ? (() => { const P = D.starrailConfig.paths, X = D.stellaronExtras, cur = MD.starrail.path(), n = RF.conqueredCount();
          return '<div class="card" style="margin-top:12px"><div class="card-head"><h2>🌌 Stellaron Core</h2><span class="kicker">' + n + ' realm' + (n === 1 ? '' : 's') + ' conquered · +' + n + '% ATK, DEF, max HP</span></div><p class="muted" style="font-size:13px">Every Path is open to you, and the Path you walk blesses you twice. The Stellaron Hunters ambush you now and then (' + MD.fmtPct(D.stellaronConfig.ambush) + ' of victories): beat them for loot ×' + D.stellaronConfig.hunterReward + '.' + (st.hunters ? ' Hunters seen off: ' + st.hunters + '.' : '') + '</p><div class="list cols-2">' +
            Object.keys(P).map(id => '<div class="item-row' + (id === cur ? ' active' : '') + '"><div class="ic">' + P[id].icon + '</div><div class="body"><div class="nm">' + esc(P[id].name) + ' <span class="dim">· ' + esc(P[id].aeon) + '</span></div><div class="ds">' + esc(P[id].text) + ', twice' + (X[id] ? '; ' + esc(X[id].text) : '') + '</div></div>' + (id === cur ? '<span class="chip">walking it</span>' : '<button class="btn sm" data-action="rfPath" data-id="' + id + '">Walk</button>') + '</div>').join('') + '</div></div>'; })() : '') +
        '<div class="card" style="margin-top:12px"><div class="card-head"><h2>✨ Finds</h2><span class="kicker">' + D.rareFindOrder.filter(id => st.found[id]).length + ' / ' + D.rareFindOrder.length + ' ever found</span></div><div class="list cols-2">' + others + PANELS.inventory.rareSkillRows() + '</div></div>';
    },
    /** Skills as rare as a Rare Find (0.01%): the Luck Goddess' Panties (stolen) and Serious Punch (a drop). They stay skills,
        with their own levels; the Finds list shows them for completeness. */
    rareSkills: [
      { id: 'goddessPanties', icon: '🩲', realm: 'konosuba', how: 'per Steal', chance: () => MD.data.enemies.pickpocket.traits.stealRare.chance,
        text: 'Stolen, not dropped: a successful Steal on a Pickpocket Thief (luck raises it), or a certain wish to Shenron. A Divine Protection: it lives in your Abilities, with its own levels.' },
      { id: 'seriousPunch', icon: '👊', realm: 'onepunch', how: 'per regular kill', chance: () => { for (const e of Object.values(MD.data.enemies)) for (const d of e.drops || []) if (d.ability === 'seriousPunch') return d.chance; return 0.0001; },
        text: 'Dropped by One Punch Man\'s regular monsters (luck raises it). 1000× ATK once every five minutes. A Unique Skill: it lives in your Abilities, with its own levels.' }
    ],
    rareSkillRows() {
      return PANELS.inventory.rareSkills.map(r => {
        const a = MD.data.abilities[r.id], own = MD.abilities.owned(r.id);
        if (!own && !MD.realms.unlocked(r.realm)) return '<div class="item-row" data-rs="' + r.id + '"><div class="ic">❔</div><div class="body"><div class="nm">???</div><div class="ds dim">A skill as rare as a Rare Find, in a realm you have not found.</div></div></div>';
        return '<div class="item-row' + (own ? ' active' : '') + '" data-rs="' + r.id + '"><div class="ic">' + (own ? r.icon : '❔') + '</div><div class="body"><div class="nm">' + esc(a.name) + ' <span class="dim">· ' + esc(MD.data.realms[r.realm].name) + ' · ' + esc(MD.equipment.rareText(r.chance())) + ' ' + r.how + '</span></div>' +
          '<div class="ds">' + esc(r.text) + '</div></div>' +
          (own ? '<button class="btn sm ghost" data-action="rfSkill" data-tip="Open it in the Abilities tab">owned · skill</button>' : '<span class="chip weak">not found</span>') + '</div>';
      }).join('');
    },
    /** Utility skills (v1.111.0): one block per owned skill, with its controls. Empty when you own none. */
    utilityCard() {
      const UT = MD.utility, u = UT.st(), CF = MD.data.utilityConfig, parts = [], nm = id => esc(MD.abilities.displayName(id));
      const opt = (v, label, cur) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + esc(label) + '</option>';
      if (UT.has('analyst')) {
        const list = UT.trailable(), cur = U.utilTrail || (u.trail || {}).item || '', src = cur ? UT.sources(cur) : [], b = src[0];
        parts.push('<h3>🧵 ' + nm('analyst') + '</h3><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select class="btn sm" data-change="utilTrail" aria-label="Material to trail"><option value="">Choose a material…</option>' + list.map(it => opt(it, MD.data.items[it].name, cur)).join('') + '</select>' +
          (b ? '<button class="btn sm primary" data-action="utilFollow">Follow the trail</button>' : '') + '</div>' +
          (cur ? '<p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (b ? 'Best: <b>' + esc(b.zoneName) + '</b> (' + esc(MD.data.realms[b.realm].name) + ') · ≈' + fmt(b.perKill) + ' per kill' + (b.enemy ? ' · ' + esc(MD.data.enemies[b.enemy].name) + ' ≈' + fmt(b.enemyPer) + (MD.sage.has('scentTracking') ? ' (hunted with Scent Tracking)' : '') : '') + (src[1] ? ' · next: ' + esc(src[1].zoneName) + ' ≈' + fmt(src[1].perKill) : '') : 'No zone you can reach yields it.') + '</p>' : '') +
          (u.trail ? '<p class="dim" style="font-size:12px;margin:4px 0 0">Trailing ' + esc(MD.data.items[u.trail.item].name) + ': duplicates in that zone bring it ×' + CF.trailMult + '.</p>' : ''));
      }
      if (UT.has('gospelInstructions')) parts.push('<h3>📖 ' + nm('gospelInstructions') + '</h3><div style="margin-top:6px">' + toggle(u.gospel, 'utilToggle', 'Start the cheapest research when a slot is free', 'data-v="gospel"') + '</div>');
      if (UT.has('mitsugoshiCompany')) parts.push('<h3>💴 ' + nm('mitsugoshiCompany') + '</h3><div style="margin-top:6px">' + toggle(u.mitsugoshi, 'utilToggle', 'Send every free caravan with the best surplus', 'data-v="mitsugoshi"') + '</div>' +
        '<label class="row" style="gap:6px;margin-top:6px"><span class="dim">Keep at home</span><select class="btn sm" data-change="utilKeep" aria-label="Share kept at home">' + [0, 25, 50, 75, 90].map(v => opt(String(v), v + '% of each good', String(Math.round(UT.keep() * 100)))).join('') + '</select></label>' + (MD.caravans.unlocked() ? '' : '<p class="c-warn" style="font-size:12.5px;margin:6px 0 0">Needs the Market in Tempest.</p>'));
      if (UT.has('spiritTimeRoom')) { const bk = UT.bank(), can = UT.canSpend(60);
        parts.push('<h3>⏳ ' + nm('spiritTimeRoom') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0">Stored: <b>' + MD.fmtTime(bk) + '</b> / ' + MD.fmtTime(CF.bankCap) + ' (10 min per hour of play)</p><div class="row" style="gap:6px;flex-wrap:wrap">' +
          [[1800, '30 min'], [3600, '1 h'], ['all', 'All']].map(x => '<button class="btn sm" data-action="utilRoom" data-v="' + x[0] + '"' + (can && (x[0] === 'all' || bk >= x[0]) ? '' : ' disabled') + '>Spend ' + x[1] + '</button>').join('') + '</div>'); }
      if (UT.has('treasuryGuardian')) { const have = Object.keys(MD.state.items).filter(it => UT.vaultable(it) && MD.resources.itemCount(it) > 0), v = u.vault || '';
        if (v && have.indexOf(v) < 0) have.push(v);
        parts.push('<h3>🎩 ' + nm('treasuryGuardian') + '</h3><label class="row" style="gap:6px;margin-top:6px"><span class="dim">Vault</span><select class="btn sm" data-change="utilVault" aria-label="Vault material"><option value="">Nothing</option>' + have.sort().map(it => opt(it, MD.data.items[it].name, v)).join('') + '</select></label>' +
          '<p class="dim" style="font-size:12px;margin:4px 0 0">Automation never spends it; ' + Math.round(UT.carryShare() * 100) + '% survives reincarnation' + (v ? ' (now ' + fmt(Math.floor(MD.resources.itemCount(v) * UT.carryShare())) + ')' : '') + '.</p>'); }
      if (UT.has('partyTricks')) parts.push('<h3>🎉 ' + nm('partyTricks') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (UT.showOn() ? '<b class="c-good">Aqua\'s show is on: ×' + CF.showMult + ' visitors!</b>' : 'Every Founder\'s Festival opens with a show: ×' + CF.showMult + ' visitors for ' + CF.showMin + ' minutes.') + '</p>');
      if (UT.has('monsterUserShield')) parts.push('<h3>🐣 ' + nm('monsterUserShield') + '</h3><div style="margin-top:6px">' + toggle(u.autoBreed, 'utilToggle', 'Pair the two best wolves again after each litter', 'data-v="autoBreed"') + '</div>' +
        '<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" data-action="utilEgg"' + (UT.eggReady() ? '' : ' disabled') + '>🥚 Egg lottery</button><span class="dim" style="font-size:12px">' + (u.eggDay === UT.dayKey() ? 'Back tomorrow.' : !MD.pups.unlocked() ? 'Needs Ranga\'s pups.' : MD.pups.room() < 1 ? 'The kennel is full.' : 'A free pup with a rare trait, once a day.') + '</span></div>');
      if (UT.has('removeRust')) { const t = UT.polishTarget(); parts.push('<h3>🗿 ' + nm('removeRust') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (u.polishDay === UT.dayKey() ? 'Polished today. ' : '') + (t ? 'Next: ' + esc(MD.data.equipment[t].name) + ' (' + MD.equipment.qText(MD.state.equipment.owned[t].quality) + ').' : 'Every piece of gear already shines.') + '</p>'); }
      return parts.length ? '<div class="section-title" style="margin-top:14px"><h2>⚙ Utility skills</h2></div><div class="card util-card">' + parts.join('<hr class="soft">') + '</div>' : '';
    },
    /** Where each material comes from: { itemId: realmId } (enemies' absorb/drops, raid rewards, trade goods). Computed once. */
    itemHome() {
      if (PANELS.inventory._home) return PANELS.inventory._home;
      const h = {};
      for (const r of MD.data.realmOrder) for (const z of MD.data.realms[r].zones) for (const p of z.pool) { const e = MD.data.enemies[p.enemy]; if (!e) continue;
        for (const it in ((e.absorb || {}).items || {})) if (!h[it]) h[it] = r; for (const d of e.drops || []) if (d.item && !h[d.item]) h[d.item] = r; }
      for (const id in MD.data.raids) { const r = MD.data.raids[id]; for (const it in r.repeat.items) if (!h[it]) h[it] = r.realm; }
      for (const it in MD.data.tradeGoods) if (!h[it]) h[it] = MD.data.tradeGoods[it].realm;
      return (PANELS.inventory._home = h);
    },
    /** Short list of what a material is spent on (upgrades, recipes, buildings). */
    itemUses(id) {
      const out = [];
      for (const u in MD.data.upgrades) if (MD.data.upgrades[u].cost.item === id) out.push(MD.data.upgrades[u].name);
      for (const r in MD.data.recipes) if (MD.data.recipes[r].cost[id] != null && MD.equipment.recipeKnown(r)) { const o = MD.data.recipes[r].out; out.push(o.equip ? MD.data.equipment[o.equip].name : MD.data.items[o.item].name); }
      for (const b in MD.data.buildings) if (MD.data.buildings[b].cost.mats && MD.data.buildings[b].cost.mats[id]) out.push(MD.data.buildings[b].name);
      return out.length > 6 ? out.slice(0, 6).join(', ') + ' +' + (out.length - 6) + ' more' : out.join(', ');
    },
    build() {
      const st = MD.state, EQ = MD.equipment, eqs = st.equipment, view = U.inv.view;
      const tabs = '<div class="subtabs">' + [['gear', '⚔ Gear'], ['craft', '⚒ Crafting'], ['mats', '◈ Materials'], ['rare', '✨ Rare Finds'], ['ledger', '📒 Ledger']].map(t => '<button class="subtab' + (view === t[0] ? ' on' : '') + '" data-action="invView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      // Compact equipped strip (always visible)
      const strip = '<div class="equip-strip">' + Object.keys(MD.data.equipSlots).map(sl => {
        const id = eqs.equipped[sl], d = id && EQ.def(id);
        return '<div class="eq-slot' + (d ? ' ' + d.rarity : ' empty') + '"' + (d ? ' data-tip="' + esc(modText(d.mods, EQ.power(id)).join(' · ')) + '"' : '') + '><span class="si">' + SLOT_ICON[sl] + '</span><span class="sl">' + MD.data.equipSlots[sl] + '</span><b class="' + (d ? 'rarity-text ' + d.rarity : 'dim') + '">' + (d ? esc(d.name) : 'Empty') + '</b>' +
          (d ? '<button class="x" data-action="unequipGear" data-id="' + id + '" title="Unequip">×</button>' : '') + '</div>';
      }).join('') + '</div>';
      const sets = Object.keys(MD.data.realms).map(r => ({ r, n: EQ.setCount(r) })).filter(x => x.n >= 2).map(x => MD.data.realms[x.r].name + ' set (' + Math.min(3, x.n) + '): ' + modText(MD.data.equipSets[Math.min(3, x.n)]).join(', ')).join(' · ');
      const traits = Object.keys(eqs.traits).map(id => esc(EQ.def(id).absorbTrait.text.replace(/^Absorb it: /, '')));
      const head = '<div class="section-title"><h2>Equipped</h2><span class="dim">' + (sets ? esc(sets) : 'wear 2–3 pieces from one realm for a set bonus') + '</span></div>' + strip +
        (traits.length ? '<p class="c-accent" style="font-size:13px;margin:6px 0 0">Absorbed traits: ' + traits.join(' · ') + '</p>' : '') + PANELS.inventory.imprintsHTML();
      let body = '';
      if (view === 'gear') {
        const f = U.inv.slot, owned = Object.keys(eqs.owned).filter(id => (f === 'all' || slotGroup(EQ.def(id).slot) === f) && realmPass('gear', id, U.inv.realm || 'all'));
        owned.sort((a, b) => (EQ.equippedIn(b) ? 1 : 0) - (EQ.equippedIn(a) ? 1 : 0));
        body = '<div class="section-title"><h2>Collection</h2><span class="dim">' + Object.keys(eqs.owned).length + ' / ' + Object.keys(MD.data.equipment).length + ' collected · ✦ ' + fmt(st.resources.fragments) + ' Realm Fragments</span></div>' + filterRow('invSlot', f, false) + realmSelect('invRealm', 'gear', Object.keys(eqs.owned), U.inv.realm || 'all') +
          (owned.length ? '<div class="grid grid-cards">' + owned.map(PANELS.inventory.gearCard).join('') + '</div>' : '<p class="muted">' + (Object.keys(eqs.owned).length ? 'Nothing in this slot yet.' : 'No gear yet. Craft it, steal it, find it — or earn it in raids.') + '</p>');
      } else if (view === 'craft') {
        const f = U.inv.slot, only = U.inv.craftable;
        const all = Object.keys(MD.data.recipes).filter(id => EQ.recipeKnown(id)), unknown = Object.keys(MD.data.recipes).length - all.length;
        const known = all.filter(id => { const r = MD.data.recipes[id]; const g = r.out.equip ? slotGroup(EQ.def(r.out.equip).slot) : 'item'; return (f === 'all' || g === f) && (!only || EQ.canCraft(id) || jit('craft2', id, false)); });
        known.sort((a, b) => (EQ.canCraft(b) ? 1 : 0) - (EQ.canCraft(a) ? 1 : 0));
        const recipes = known.map(id => {
          const r = MD.data.recipes[id], d = r.out.equip && EQ.def(r.out.equip), outName = d ? d.name : MD.data.items[r.out.item].name;
          const ownedNote = d && EQ.owned(r.out.equip) ? ' <span class="chip">owned · reforges quality</span>' : r.out.item ? ' <span class="dim">(have ' + MD.resources.itemCount(r.out.item) + ')</span>' : '';
          const prN = MD.loot.pristineFor(id).length, prNote = prN ? ' <span class="chip c-accent" data-tip="Uses ' + prN + ' pristine material' + (prN > 1 ? 's' : '') + ' from this recipe.">✨ +' + Math.min(MD.data.lootConfig.pristine.maxQuality, prN * MD.data.lootConfig.pristine.quality).toFixed(2) + ' quality</span>' : '';
          const desc = d ? modText(d.mods).join(', ') : MD.data.items[r.out.item].desc;
          const ic = d ? '<div class="ic slot-ic" title="' + MD.data.equipSlots[d.slot] + '">' + SLOT_ICON[d.slot] + '</div>' : '<div class="ic slot-ic" title="Item">' + MD.data.items[r.out.item].icon + '</div>';
          return '<div class="item-row">' + ic + '<div class="body"><div class="nm">' + (d ? '<span class="rarity-text ' + d.rarity + '">' + esc(outName) + '</span> <span class="chip">' + MD.data.equipSlots[d.slot] + ' · ' + MD.data.gearGrades[d.rarity].name + '</span>' : esc(outName) + ' <span class="chip">Item</span>') + ownedNote + prNote + '</div><div class="ds">' + esc(desc) + '</div><div class="ds">' + costText(EQ.costOf(id)) + '</div></div><button class="btn" data-action="craft2" data-id="' + id + '" data-can="craft2:' + id + '">Craft' + jitMark('craft2', id, EQ.canCraft(id)) + '</button></div>';
        }).join('');
        body = '<div class="section-title"><h2>Recipes</h2><span class="dim">' + all.length + ' known' + (unknown ? ' · ' + unknown + ' still to discover (analyse enemies, beat bosses, explore realms)' : '') + '</span></div>' + filterRow('invSlot', f, true) +
          '<div style="margin:-2px 0 10px">' + toggle(only, 'invCraftable', 'Only show what I can craft now') + '</div>' +
          '<div class="list cols-2">' + (recipes || '<p class="muted">' + (all.length ? 'No recipes match the filter.' : 'No recipes yet. Great Sage works them out from full analyses.') + '</p>') + '</div>';
      } else if (view === 'rare') {
        body = PANELS.inventory.rareView();
      } else if (view === 'ledger') {
        body = PANELS.inventory.ledgerView();
      } else {
        const have = Object.keys(MD.data.items).filter(id => id !== 'fullPotion' && MD.resources.itemCount(id) > 0), home = PANELS.inventory.itemHome();
        const keys = new Set(Object.values(MD.data.raids).map(r => r.key));
        const groups = {}; for (const id of have) { const g = keys.has(id) ? 'keys' : home[id] || 'other'; (groups[g] = groups[g] || []).push(id); }
        const order = MD.data.realmOrder.concat(['keys', 'other']).filter(g => groups[g]);
        const tile = id => { const it = MD.data.items[id], uses = PANELS.inventory.itemUses(id);
          const pr = MD.loot.pristine(id);
          return '<div class="mat-tile" data-tip="' + esc(it.desc + (it.id === 'marksmanCoin' && MD.ultrakill.coinHint() ? ' ' + MD.ultrakill.coinHint() : '') + (uses ? ' · Used for: ' + uses : '') + (pr ? ' · ✨ ' + pr + ' pristine (raise crafted gear quality)' : '')) + '"><span class="ic">' + it.icon + '</span><span class="nm">' + esc(it.name) + (pr ? ' <span class="c-accent">✨' + pr + '</span>' : '') + '</span><b class="mono">×' + fmt(MD.resources.itemCount(id)) + '</b></div>'; };
        const mats = order.map(g => '<div class="mat-group"><div class="kicker">' + (g === 'keys' ? '🗝 Raid keys' : g === 'other' ? 'Other' : esc(MD.data.realms[g].name)) + ' <span class="dim">' + groups[g].length + '</span></div><div class="mat-grid">' + groups[g].map(tile).join('') + '</div></div>').join('') || '<p class="muted">No materials yet. Predator collects them by absorbing.</p>';
        const potion = MD.sage.has('potion');
        body = '<div class="mat-layout" style="margin-top:14px"><div><div class="section-title"><h2>Materials</h2><span class="dim">' + have.length + ' kinds · hover a material for what it is used for</span></div>' + mats + '</div>' +
          '<div><div class="section-title"><h2>Synthesis</h2></div><div class="card"><h3>🧪 Full Potion</h3><p class="muted" style="margin-top:6px">' + MD.resources.POTION_HERBS + ' Hipokute Herbs → 1 Full Potion (heals 60% below 30% HP). Carry up to ' + MD.resources.POTION_MAX + '. You have ' + MD.resources.itemCount('fullPotion') + '.</p>' +
          (potion ? '<button class="btn primary" data-action="craft" data-can="craft">Synthesise</button>' : '<p class="c-warn">Requires research: Full Potion Synthesis.</p>') +
          (MD.automation.canAutoSynth() ? '<div style="margin-top:10px">' + toggle(MD.state.automation.autoSynth, 'toggleAutoSynth', 'Great Sage synthesises automatically') + '</div>' : '') + '</div>' + PANELS.inventory.utilityCard() + '</div></div>';
      }
      return tabs + head + body;
    }
  };
  function slotGroup(slot) { return slot === 'accessory2' ? 'accessory' : slot; }
  function filterRow(action, cur, withItems) {
    const opts = [['all', 'All']].concat(['weapon', 'armor', 'accessory', 'artifact'].map(s => [s, SLOT_ICON[s] + ' ' + MD.data.equipSlots[s]]));
    if (withItems) opts.push(['item', '🗝 Items']);
    return '<div class="filter-row">' + opts.map(o => '<button class="chip-btn' + (cur === o[0] ? ' on' : '') + '" data-action="' + action + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';
  }

  /** The Space Between: the current fight's Echo rules, a mirror's copy, the Devourer's state (live, Combat tab strip). */
  U.betweenState = () => {
    const f = MD.combat.rt.fight; if (!f || !f.enemy || f.enemy.hp <= 0) return '';
    const en = f.enemy, BW = MD.between, out = [];
    for (const r of en.echoRules || []) { const i = BW.ruleInfo(r); out.push('<span class="chip" data-tip="' + esc(i.desc) + '">' + esc(i.name) + ' · ' + esc(i.realmName) + '</span>'); }
    if (en.mirror) out.push('🪞 copies <b>' + esc(en.mirror.name) + '</b>');
    const dv = f.dv;
    if (dv) {
      out.push('🕳 its copies: ' + (dv.copies.length ? dv.copies.map(x => esc(x.name)).join(', ') : '<b class="c-good">none left</b>') + (dv.devoured ? ' · <b>' + dv.devoured + '</b> devoured back (+' + Math.round(100 * MD.data.betweenConfig.devourStack * dv.devoured) + '%)' : ' · interrupt them to devour them back'));
      if (dv.sealed) out.push('🔒 ' + esc(MD.abilities.displayName(dv.sealed)) + ' sealed');
      if (dv.snap) out.push('⏪ it resists what you used a moment ago · catches up in ' + Math.ceil(MD.data.betweenConfig.behind.refresh - dv.snapT) + 's');
      if (dv.race) out.push(dv.race.done ? (dv.race.done === 'you' ? '👁 <b class="c-good">you read it first</b> (+30%)' : '👁 <b class="c-bad">it read you first</b> (+30% to it)') : '👁 reading: you ' + Math.floor(dv.race.you) + '% · it ' + Math.floor(dv.race.it) + '% (Focus!)');
    }
    return out.join(' · ');
  };
  /* ---------------- Realms ---------------- */
  PANELS.realms = {
    build() {
      const st = MD.state, realm = MD.combat.realm(), prog = MD.combat.progress();
      const realmCards = MD.realms.list().map(r => {
        const cur = r.id === st.realm.current, un = MD.realms.unlocked(r.id);
        if (r.secret && !un) return '<div class="card zone-card locked secret' + (r.finale ? ' finale' : '') + '"><div class="row between"><h3>✧ ???</h3><span class="chip">' + (r.finale ? 'The last world' : 'Secret realm') + '</span></div><p class="dim" style="margin:0;font-size:13px">' + esc(r.secretHint || 'Somewhere, another world is waiting.') + '</p>' +
          (r.finale ? '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Worlds finished: ' + MD.between.finishedCount() + ' / ' + MD.between.others().length + '</p>' : '') + '</div>';
        const req = un ? '' : '<ul class="reqs">' + (r.unlock || []).map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : c.locked ? 'locked' : '') + '">' + (c.ok ? '✓' : c.locked ? '🔒' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
        const mods = (r.modifiers || []).map(m => '<div class="ds"><b>' + esc(m.name) + ':</b> ' + esc(m.desc) + '</div>').join('');
        return '<div class="card zone-card' + (cur ? ' current' : '') + (r.finale ? ' finale' : '') + (un || r.implemented ? '' : ' locked') + '"><div class="row between"><h3>' + esc(r.name) + '</h3>' +
          (cur ? '<span class="chip weak">You are here</span>' : un ? '<button class="btn sm" data-action="travelRealm" data-id="' + r.id + '" data-can="travelRealm:' + r.id + '">Travel</button>' : '<span class="chip">' + (r.implemented ? 'Locked' : 'Not implemented yet') + '</span>') + '</div>' +
          '<p class="muted" style="margin:0;font-size:13px"><i>' + esc(r.tagline) + '</i></p>' + mods + req + loreBox(r.desc, 'realm-' + r.id) + '</div>';
      }).join('');
      const zones = realm.zones.map((z, i) => {
        if (z.secret && !MD.combat.zoneOpen(i)) return '<div class="card zone-card locked secret"><div class="row between"><h3>✧ ???</h3><span class="chip">Secret</span></div><p class="dim" style="margin:0;font-size:13px">' + esc(z.secretHint || 'Something is hidden here.') + '</p></div>';
        const unlocked = MD.combat.zoneOpen(i), cur = i === MD.combat.zi(), zk = MD.combat.kills(i);
        const pool = z.pool.map(p => { const e = MD.data.enemies[p.enemy]; return (st.stats.killsBy[e.id] || MD.sage.analysis(e.id)) ? e.icon + ' ' + esc(e.name) : '?'; }).join(' · ');
        return '<div class="card zone-card' + (cur ? ' current' : '') + (unlocked ? '' : ' locked') + (z.secret ? ' secret' : '') + '"><div class="row between"><h3>' + (z.secret ? '✧ ' : (realm.zones.slice(0, i + 1).filter(q => !q.secret).length) + '. ') + esc(z.name) + '</h3><span class="chip">' + (z.secret ? 'Secret · ' : '') + MD.threat.zone(z, true) + '</span></div>' +
          loreBox(z.desc, 'zone-' + realm.id + '-' + z.id) +
          (unlocked ? '<div class="bar-label"><span>Explored</span><b>' + Math.min(zk, z.killsToClear) + '/' + z.killsToClear + '</b></div><div class="bar xp"><i style="width:' + (100 * Math.min(1, zk / z.killsToClear)).toFixed(0) + '%"></i></div>' +
            '<div class="dim" style="font-size:12px">' + pool + '</div>' +
            (z.boss ? '<div style="font-size:12.5px">Boss: ' + esc(MD.data.enemies[z.boss].name) + ' ' + (MD.combat.bossDone(i) ? '<span class="c-good">defeated</span>' : '<span class="c-warn">undefeated</span>') + '</div>' : '') +
            '<div class="row">' + (cur ? '<span class="chip weak">You are here</span>' : '<button class="btn sm" data-action="travel" data-zone="' + i + '">Travel</button>') + '</div>'
            : '<p class="dim" style="margin:0">' + (i <= MD.combat.maxZone() && !MD.combat.gateOpen(z) ? 'Locked. ' + esc(z.gateText || 'Story requirement not met.') : 'Locked. Clear the previous zone.') + '</p>') + '</div>';
      }).join('');
      // Zones of the realm you are in come first (they are what you click most); the realm list follows
      const zonesHtml = '<div class="section-title"><h2>' + esc(realm.name) + ' — Zones</h2><span class="dim">' + esc(realm.tagline) + '</span></div><div class="grid grid-cards">' + zones + '</div>';
      return zonesHtml + '<div class="section-title" style="margin-top:18px"><h2>The Multiverse</h2><span class="dim">' + (() => { const L = MD.data.realmOrder.map(r => MD.data.realms[r]).filter(r => !r.secret || MD.realms.unlocked(r.id)), n = L.filter(r => MD.realms.unlocked(r.id)).length; return n + ' of ' + L.length + ' realms reached' + (L.length > n ? ' · next: ' + esc(L.find(r => !MD.realms.unlocked(r.id)).name) : ''); })() + '</span></div><div class="grid grid-cards">' + realmCards + '</div>';
    }
  };

  /* ---------------- Raids ---------------- */
  /** Raphael's guidance / Ciel's operations: shown on the Dungeons and Raids tabs. */
  PANELS.ciel = function (where) {
    const CI = MD.ciel, st = MD.state.ciel, pick = CI.canPick(), op = CI.canOperate();
    if (!pick) return '<div class="card ciel-card locked"><div class="card-head"><h2>◈ Automation by your wisdom skill</h2></div><p class="muted" style="margin:0">Evolve Great Sage into <b>Raphael</b> to have dungeon rooms, boons and events chosen for you — and into <b>Ciel</b> to run whole dungeon delves and repeat cleared raids on your behalf (live play only).</p></div>';
    const risk = '<label class="row" style="gap:8px"><span class="dim">Risk</span><select class="btn sm" data-change="cielSet" data-path="risk">' + Object.keys(CI.RISK).map(k => '<option value="' + k + '"' + (st.risk === k ? ' selected' : '') + '>' + CI.RISK[k].label + ' (odds ≥ ' + CI.RISK[k].margin + '×)</option>').join('') + '</select></label>';
    let body = '<div class="row" style="gap:16px;flex-wrap:wrap">' + toggle(st.rooms, 'cielToggle', (op ? 'Ciel' : 'Raphael') + ' picks dungeon rooms, boons and events', 'data-path="rooms"') + risk + '</div>';
    if (!op) body += '<p class="dim" style="font-size:12.5px;margin:8px 0 0">You still enter and leave dungeons yourself. When no room is safe enough, Raphael waits and advises leaving. <b>Ciel</b> takes over whole delves and raid farming.</p>';
    else {
      const dgs = Object.keys(MD.data.dungeons).filter(id => MD.dungeons.unlocked(id) && (MD.state.dungeons.best[id] || 0) >= 1);
      const raids = CI.farmableRaids();
      const did = st.dungeon.id && dgs.indexOf(st.dungeon.id) >= 0 ? st.dungeon.id : null, rid = st.raid.id && raids.indexOf(st.raid.id) >= 0 ? st.raid.id : null;
      const dOp = '<div class="ciel-op' + (st.dungeon.on ? ' on' : '') + '"><div class="row between"><b>⛬ Dungeon delves</b>' + toggle(st.dungeon.on && !!did, 'cielToggle', st.dungeon.on ? 'Running' : 'Off', 'data-path="dungeon.on"', !did) + '</div>' +
        (dgs.length ? '<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><select class="btn sm" data-change="cielSet" data-path="dungeon.id"><option value="">Choose a dungeon…</option>' + dgs.map(id => '<option value="' + id + '"' + (did === id ? ' selected' : '') + '>' + MD.data.dungeons[id].icon + ' ' + esc(MD.data.dungeons[id].name) + ' (best F' + MD.state.dungeons.best[id] + ')</option>').join('') + '</select>' +
          '<label class="row" style="gap:6px"><span class="dim">Stop at floor</span><input class="btn sm" style="width:64px" type="number" min="0" data-change="cielSet" data-path="dungeon.target" value="' + st.dungeon.target + '"></label>' +
          (did ? '<span class="dim" style="font-size:12.5px">→ delves to <b>F' + CI.floorLimit(did) + '</b> (never deeper than your best; 0 = best)</span>' : '') + '</div>'
          : '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Clear at least floor 1 of a dungeon yourself first.</p>') + '</div>';
      const rOp = '<div class="ciel-op' + (st.raid.on ? ' on' : '') + '"><div class="row between"><b>⚑ Raid farming</b>' + toggle(st.raid.on && !!rid, 'cielToggle', st.raid.on ? 'Running' : 'Off', 'data-path="raid.on"', !rid) + '</div>' +
        (raids.length ? '<div class="row" style="gap:8px;margin-top:6px"><select class="btn sm" data-change="cielSet" data-path="raid.id"><option value="">Choose a cleared raid…</option>' + raids.map(id => { const r = MD.data.raids[id]; return '<option value="' + id + '"' + (rid === id ? ' selected' : '') + '>' + r.icon + ' ' + esc(r.name) + ' (keys: ' + MD.resources.itemCount(r.key) + ')</option>'; }).join('') + '</select><span class="dim" style="font-size:12.5px">crafts keys when it runs out</span></div>'
          : '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Ciel only repeats raids you have cleared yourself.</p>') + '</div>';
      const log = st.log.slice(0, 5).map(l => '<li><span class="dim mono">' + new Date(l.t).toLocaleTimeString() + '</span> ' + esc(l.text) + '</li>').join('');
      body += '<div class="grid grid-2" style="margin-top:10px">' + (where === 'raids' ? rOp + dOp : dOp + rOp) + '</div>' +
        '<div class="row between" style="margin-top:8px"><span class="dim" style="font-size:12.5px">One operation at a time · live play only (never offline) · ' + st.stats.runs + ' delves, ' + st.stats.raids + ' raids so far</span></div>' +
        (log ? '<ul class="ciel-log">' + log + '</ul>' : '');
    }
    return '<div class="card ciel-card' + (op ? ' ciel' : '') + '"><div class="card-head"><h2>◈ ' + (op ? 'Ciel\'s Operations' : 'Raphael\'s Guidance') + '</h2><span class="kicker">' + (op ? 'Manas' : 'Ultimate Skill') + '</span></div>' + body + '</div>';
  };

  PANELS.raids = {
    walpurgis() {
      const WP = MD.walpurgis, st = MD.state.walpurgis, L = MD.data.demonLords, T = MD.data.walpurgisTopics, cfg = MD.data.walpurgisConfig;
      const head = '<div class="section-title"><h2>🌙 Walpurgis Banquet</h2><span class="dim">the Demon Lords\' council · every ' + cfg.periodH + ' hours</span></div>';
      if (!WP.unlocked()) return st.sessions ? '' : head + '<div class="card dashed"><p class="dim" style="margin:0">Become a <b>True Demon Lord</b> and the council will send you an invitation. Eight seats — and someone is not going to like you taking one.</p></div>';
      const foresee = MD.evolution.tier('greatSage') >= 1;
      const effChips = eff => Object.keys(eff).map(id => '<span class="chip ' + (eff[id] > 0 ? 'weak' : 'bad') + '">' + L[id].icon + ' ' + (eff[id] > 0 ? '+' : '') + eff[id] + '</span>').join(' ') || '<span class="dim">nobody cares</span>';
      let main;
      const cur = st.current;
      if (cur) {
        const tid = cur.topics[cur.idx], t = T[tid];
        main = '<div class="wp-debate"><div class="kicker">Debate ' + (cur.idx + 1) + ' of ' + cur.topics.length + '</div><h3 style="margin:2px 0 4px">' + esc(t.name) + '</h3><p style="margin:0 0 8px">' + esc(t.text) + '</p>' +
          t.stances.map((x, i) => '<div class="wp-stance"><button class="btn" data-action="wpChoose" data-i="' + i + '">' + esc(x.text) + '</button>' + (foresee ? '<div class="row" style="gap:4px;flex-wrap:wrap">' + effChips(WP.effect(tid, i)) + '</div>' : '') + '</div>').join('') +
          (foresee ? '' : '<p class="dim" style="font-size:12px;margin:6px 0 0">Great Sage cannot predict how the Demon Lords will react. Raphael could.</p>') + '</div>';
      } else if (WP.canConvene()) main = '<p class="muted" style="margin:0 0 8px">' + (st.sessions ? 'The council is gathering again.' : 'Your invitation has arrived. The first item on the agenda is… you.') + '</p><button class="btn primary" data-action="wpConvene">Attend the banquet</button>';
      else main = '<p class="muted" style="margin:0">The next banquet convenes in <b data-k="wpNext"></b>. ' + (MD.state.raids.cleared.walpurgisTrial ? 'You hold a seat in the Octagram.' : st.sessions ? 'Clayman\'s trial waits in Raids (Jura): bring the Walpurgis Summons.' : '') + '</p>';
      const lords = Object.keys(L).map(id => { const l = L[id], f = WP.favour(id), tiers = Object.keys(l.patronage).map(Number);
        const pct = (f - cfg.min) / (cfg.max - cfg.min) * 100;
        const pat = tiers.map(t => { const on = f >= t, m = l.patronage[t]; return '<span class="chip' + (on ? ' weak' : '') + '" data-tip="' + esc(Object.keys(m).map(k => k === 'resist' ? Object.keys(m.resist).map(e => '+' + Math.round(m.resist[e] * 100) + '% ' + e + ' resistance').join(', ') : (MOD_LABELS[k] ? MOD_LABELS[k](m[k]) : k + ' +' + m[k])).join(', ')) + '">' + t + (on ? ' ✓' : '') + '</span>'; }).join('');
        return '<div class="wp-lord" data-tip="' + esc(l.line) + '"><div class="row between"><b>' + l.icon + ' ' + esc(l.name) + '</b><span class="' + (f > 0 ? 'c-good' : f < 0 ? 'c-warn' : 'dim') + '">' + (f > 0 ? '+' : '') + f + '</span></div><div class="dim" style="font-size:12px">' + esc(l.title) + '</div>' +
          '<div class="wp-bar"><i style="left:50%;width:0"></i><b style="left:' + pct.toFixed(1) + '%"></b></div><div class="row" style="gap:4px">' + pat + '</div></div>'; }).join('');
      const duels = PANELS.raids.duels();
      return head + '<div class="card wp-card"><div class="grid grid-2"><div>' + main + '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Banquets attended: ' + st.sessions + '. Each brings ' + cfg.essenceMinutes + ' minutes of Essence income and a Walpurgis Summons (the key to Clayman\'s trial).</p></div>' +
        '<div><div class="kicker">Favour and patronage (25 / 50 / 75)</div><div class="wp-lords">' + lords + '</div></div></div></div>' + duels;
    },
    /** Demon Lord duels: one raid per lord, opened at favour 50+, ranks up with every win. */
    duels() {
      const WP = MD.walpurgis, DU = MD.data.duels, L = MD.data.demonLords, C = MD.data.duelConfig, st = MD.state;
      if (!WP.unlocked() && !st.walpurgis.sessions) return '';
      const open = Object.keys(DU).filter(l => MD.raids.unlocked(DU[l].raid));
      const list = Object.keys(DU).map(l => { const r = MD.data.raids[DU[l].raid], rank = WP.duelRank(l), on = MD.raids.unlocked(r.id), sk = MD.data.abilities[DU[l].skill];
        return '<div class="wp-duel' + (on ? '' : ' locked') + '"><div class="row between"><b>' + L[l].icon + ' ' + esc(L[l].name) + '</b><span class="' + (rank ? 'c-good' : 'dim') + '">' + (rank ? 'rank ' + rank : on ? 'ready' : 'favour ' + WP.favour(l) + '/' + C.favour) + '</span></div>' +
          '<div class="dim" style="font-size:12px">' + MD.threat.raid(r) + ' · first win: ' + (MD.abilities.owned(sk.id) ? '✓ ' : '') + esc(sk.name) + '</div>' +
          (on ? '<button class="btn sm' + (rank ? '' : ' primary') + '" style="margin-top:6px" data-action="duelView" data-id="' + r.id + '">' + (rank ? 'Rematch' : 'Challenge') + '…</button>' : '') + '</div>'; }).join('');
      const pick = U.duelPick && MD.data.raids[U.duelPick] && MD.raids.unlocked(U.duelPick) ? PANELS.raids.raidCard(U.duelPick) : '';
      return '<div class="section-title"><h2>⚔ Demon Lord Duels</h2><span class="dim">' + open.length + '/' + Object.keys(DU).length + ' open · favour ' + C.favour + '+ to challenge · each costs a Walpurgis Summons</span></div>' +
        '<div class="card"><p class="muted" style="font-size:13px;margin:0 0 8px">Demon Lords spar as often as they argue. Win once and Great Sage copies a signature technique; every win raises that lord\'s rank (next duel ×' + C.rankGrowth + '), pays more 🔯 Octagram Sigils and +' + C.favourPerWin + ' favour.</p><div class="wp-lords duels">' + list + '</div></div>' + pick;
    },
    live(k) {
      if (k.wpNext) { const left = MD.walpurgis.nextPeriod() - Date.now(); if (left <= 0) U.markDirty('raids'); else { const t = MD.fmtTime(left / 1000); if (k.wpNext.textContent !== t) k.wpNext.textContent = t; } }
      if (k.gwTimer) { const left = MD.grailWar.nextRotation() - Date.now(); if (left <= 0) U.markDirty('raids'); else { const t = MD.fmtTime(left / 1000); if (k.gwTimer.textContent !== t) k.gwTimer.textContent = t; } }
    },
    loops() {
      const LP = MD.loops, L = MD.state.loops, S = MD.data.loopScenarios;
      if (!LP.unlocked()) return '';
      const head = '<div class="section-title"><h2>⟲ Return by Death Loops</h2><span class="dim">Re:Zero · die, return, remember · fewer loops = more stars</span></div>';
      const run = L.run;
      if (run) {
        const sc = S[run.id], step = sc.steps[run.step], hint = LP.sageHint(run.id, run.step);
        const opts = step.options.map((o, i) => { const known = run.known[run.step + ':' + i], ruled = i === hint;
          return '<button class="btn' + (known || ruled ? ' ghost' : '') + ' loop-opt" data-action="loopChoose" data-i="' + i + '" data-sid="' + run.id + '"' + (known ? ' data-tip="You died here before."' : ruled ? ' data-tip="Great Sage: this choice leads to death."' : '') + '>' + (known ? '☠ ' : ruled ? '✗ ' : '') + esc(o.text) + '</button>'; }).join('');
        const died = run.last ? '<div class="loop-death">☠ <b>Return by Death.</b> ' + esc(run.last.text) + '</div>' : '';
        return head + '<div class="card loop-card"><div class="row between"><b>' + sc.icon + ' ' + esc(sc.name) + ' <span class="dim">(' + sc.arc + ')</span></b><span class="dim">step ' + (run.step + 1) + '/' + sc.steps.length + ' · deaths ' + run.deaths + ' · now ' + '★'.repeat(LP.stars(run.id, run.deaths)) + '</span></div>' +
          died + '<p style="margin:8px 0">' + esc(step.text) + '</p><div class="loop-opts">' + opts + '</div>' +
          '<div class="row between" style="margin-top:10px"><span class="dim" style="font-size:12px">' + (LP.sageHint(run.id, 0) >= 0 ? 'Great Sage marks one deadly choice per step.' : 'Raphael would be able to rule out a deadly choice per step.') + '</span><button class="btn sm ghost" data-action="loopAbandon">Leave (progress is lost)</button></div></div>';
      }
      const cards = Object.keys(S).map(id => { const sc = S[id], open = LP.open(id), b = L.best[id] || 0;
        return '<div class="loop-sc' + (open ? '' : ' locked') + '"><div class="row between"><b>' + sc.icon + ' ' + esc(sc.name) + '</b><span class="stars">' + '★'.repeat(b) + '☆'.repeat(3 - b) + '</span></div><div class="dim" style="font-size:12px">' + sc.arc + ' · ' + sc.steps.length + ' choices · first solve: ' + sc.reward.ep + ' EP, Essence' + Object.keys(sc.reward.items).map(it => ', ' + sc.reward.items[it] + '× ' + MD.data.items[it].name).join('') + '</div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(open ? sc.intro : 'Locked: ' + sc.unlock.map(q => MD.evolution.check(q).text).join(', ')) + '</p>' + (open ? '<button class="btn sm' + (b ? '' : ' primary') + '" data-action="loopStart" data-id="' + id + '">' + (b ? 'Loop again' : 'Begin') + '</button>' : '') + '</div>'; }).join('');
      return head + '<div class="card"><div class="loop-grid">' + cards + '</div><p class="dim" style="font-size:12px;margin:8px 0 0">★★★ with at most one death, ★★ with no more deaths than choices. ★★★ in every scenario: <b>' + esc(MD.data.abilities.witchBlessing.name) + '</b>. Solved ' + L.solved + ' · deaths ' + L.deaths + '.</p></div>';
    },
    grailShop() {
      const GS = MD.grailShop, SH = MD.data.grailShop;
      const btns = Object.keys(SH).map(id => { const it = SH[id], lv = id === 'blessing' ? ' ' + GS.blessing() + '/' + it.max : '';
        return '<button class="btn sm" data-action="gshopBuy" data-id="' + id + '" data-can="gshop:' + id + '" data-tip="' + esc(it.text) + '">' + it.icon + ' ' + esc(it.name) + lv + ' · 🏆 ' + GS.cost(id) + '</button>'; }).join('');
      return '<div class="gw-shop"><div class="kicker">Grail Shard shop · you have 🏆 ' + fmt(GS.shards()) + '</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + btns + '</div></div>';
    },
    grailWar() {
      const GW = MD.grailWar, cfg = MD.data.grailWarConfig, M = MD.data.grailMasters, SC = MD.data.servantClasses, gs = MD.state.grailWar;
      if (!MD.realms.unlocked('fate')) return '';
      const head = '<div class="section-title"><h2>🏆 Holy Grail War Tournament</h2><span class="dim">8 Masters · 3 matches of 3 Servants · live play only</span></div>';
      if (!GW.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">The Church announces a tournament once you have defeated <b>Heracles</b> in the Fate realm.</p></div>';
      const run = GW.drafting() ? null : GW.run(), b = run ? GW.bracket(run.period) : GW.bracket(), path = run ? run.opponents : b.path; // a Grail Draft run has its own card
      const prizeId = M[b.headliner].ace, prize = MD.data.abilities[prizeId], have = MD.abilities.owned(prizeId);
      const left = Math.max(0, GW.nextRotation() - Date.now());
      const oddsTxt = r => r >= 2 ? ['good', 'Favourable'] : r >= 1.2 ? ['', 'Even'] : ['bad', 'Dangerous'];
      // Bracket: seeds in pairs, your path highlighted
      const seedHTML = id => { if (id === 'you') return '<div class="gw-seed you">🟦 You</div>'; const m = M[id], onPath = path.indexOf(id), beaten = run && onPath >= 0 && onPath < run.round;
        return '<div class="gw-seed' + (onPath >= 0 ? ' path' : '') + (beaten ? ' beaten' : '') + (id === b.headliner ? ' head' : '') + '" title="' + esc(m.line) + '">' + m.icon + ' ' + esc(m.name) + (id === b.headliner ? ' ★' : '') + '</div>'; };
      const pairs = []; for (let i = 0; i < 8; i += 2) pairs.push('<div class="gw-pair">' + seedHTML(b.seeds[i]) + seedHTML(b.seeds[i + 1]) + '</div>');
      const matches = path.map((mid, r) => {
        const m = M[mid], o = GW.matchOdds(mid, r), [oc, ot] = oddsTxt(o), cur = run && run.round === r, done = run && run.round > r;
        const team = GW.team(mid).map((e, i) => { const en = MD.data.enemies[e], c = en.traits.servantClass; return '<span class="chip' + (i === 2 ? ' weak' : '') + '">' + (SC[c] ? SC[c].icon + ' ' : '') + esc(en.name) + '</span>'; }).join(' ');
        return '<div class="item-row' + (cur ? ' active' : done ? ' done' : '') + '"><div class="body"><div class="nm">' + cfg.rounds[r] + ' · ' + m.icon + ' ' + esc(m.name) + '</div><div class="ds">' + team + '</div>' +
          '<div class="ds dim">' + MD.threat.text(Math.max.apply(null, GW.team(mid).map(e => MD.threat.ep(MD.data.enemies[e], cfg.mult[r]))), true) + ' · win: ' + cfg.shards[r] + ' Grail Shard' + (cfg.shards[r] > 1 ? 's' : '') + '</div></div>' +
          (done ? '<span class="chip weak">✓ Won</span>' : '<span class="chip ' + oc + '" data-tip="Great Sage: your weakest margin in this match (each Servant at full HP; HP carries over, so it is optimistic).">' + ot + ' ×' + (o < 0.1 ? '<0.1' : o.toFixed(1)) + '</span>') + '</div>';
      }).join('');
      const action = run ? '<button class="btn danger" data-action="gwForfeit">Forfeit</button> <button class="btn" data-action="tab" data-tab="combat">To the fight</button>'
        : '<button class="btn primary" data-action="gwEnter" data-can="grailwar">Enter the tournament' + (MD.state.realm.current !== 'fate' ? ' (travels to Fate)' : '') + '</button>';
      return head + '<div class="card grail-card"><div class="grid grid-2"><div>' +
        '<div class="kicker">Bracket · rotates in <span data-k="gwTimer">' + MD.fmtTime(left / 1000) + '</span></div><div class="gw-bracket">' + pairs.join('') + '</div>' +
        '<div class="gw-prize"><div class="kicker">Grand prize — ' + esc(M[b.headliner].name) + '\'s ace</div><b>' + SC[prize.servant].icon + ' ' + esc(prize.name) + '</b> <span class="chip">' + SC[prize.servant].name + '</span>' + (have ? ' <span class="chip weak">owned · +' + cfg.repeatShards + ' Grail Shards instead</span>' : ' <span class="chip">tournament-exclusive</span>') +
        (gs.titles ? '' : '<div class="ds">First title also brings <b>⚖ ' + esc(MD.data.abilities[cfg.champion].name) + '</b> (Ruler).</div>') + '</div>' + PANELS.raids.grailShop() + '</div>' +
        '<div><div class="kicker">Your path</div><div class="list">' + matches + '</div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0">HP carries over within a match; you are fully healed between matches. A defeat ends your run. Titles ' + gs.titles + ' · matches won ' + gs.matches + '.</p>' +
        '<div class="row" style="gap:8px">' + action + '</div>' + PANELS.raids.grailAuto() + '</div></div></div>';
    },
    grailAuto() {
      const S = MD.sage, a = MD.grailWar.auto(), rows = [];
      if (S.has('grailProtocol')) { const w = MD.grailWar.autoEnterCheck(), txt = { done: 'entered this rotation', busy: 'waiting until you are idle', unsafe: 'path too dangerous for your risk setting (' + (MD.ciel.RISK[MD.state.ciel.risk] || MD.ciel.RISK.balanced).label + ')', ok: 'ready', off: '' }[w];
        rows.push(toggle(a.enter, 'gwAuto', 'Enter automatically once per rotation', 'data-k="enter"') + (a.enter && txt ? ' <span class="dim" style="font-size:12px">· ' + esc(txt) + '</span>' : '')); }
      if (S.has('sealTactics')) rows.push(toggle(a.seals, 'gwAuto', 'Spend a Command Seal when a boss fight starts', 'data-k="seals"'));
      if (S.has('shardLedger')) rows.push(toggle(a.ledger, 'gwAuto', 'Restock Command Seals and buy Grail Blessing', 'data-k="ledger"') + ' <label class="dim" style="font-size:12px">keep <input type="number" min="0" step="1" class="btn sm" style="width:64px;text-align:left" value="' + (a.reserve || 0) + '" data-change="gwReserve"> shards in reserve</label>');
      if (!rows.length) return '';
      return '<div class="gw-auto"><div class="kicker">Great Sage\'s Grail automation</div>' + rows.map(r => '<div style="margin-top:6px">' + r + '</div>').join('') + '</div>';
    },
    /** The Grail Draft (Draft Mode): pool of 6 → draft 3 → send one per match; a defeat makes the sent Servant fall. */
    grailDraft() {
      const GW = MD.grailWar, cfg = MD.data.grailWarConfig, DC = MD.data.grailDraftConfig, M = MD.data.grailMasters, SC = MD.data.servantClasses, A = MD.data.abilities, gd = GW.dst();
      if (!MD.realms.unlocked('fate') || !GW.unlocked()) return '';
      const head = '<div class="section-title"><h2>🎴 Grail Draft</h2><span class="dim">draft ' + DC.picks + ' of ' + DC.pool + ' · every Servant at equal power · live play only</span></div>';
      if (!GW.draftUnlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Win the Holy Grail War Tournament once and the Church opens the Grail Draft: borrowed Servants at equal power, and Servants you can win nowhere else.</p></div>';
      const run = GW.run(), drafting = !!(run && run.mode === 'draft'), other = run && !drafting;
      const pool = drafting ? run.pool : GW.draftPool(), path = drafting ? run.opponents : GW.draftBracket().path;
      const left = Math.max(0, GW.nextRotation() - Date.now());
      const oddsTxt = r => r >= 2 ? ['good', 'Favourable'] : r >= 1.2 ? ['', 'Even'] : ['bad', 'Dangerous'];
      const tags = id => { const d = A[id]; return '<span class="chip">' + SC[d.servant].icon + ' ' + SC[d.servant].name + '</span>' + (d.draftOnly ? ' <span class="chip ' + (MD.abilities.owned(id) ? 'weak' : 'good') + '">✦ draft-exclusive' + (MD.abilities.owned(id) ? ' · owned' : '') + '</span>' : MD.abilities.owned(id) ? ' <span class="chip weak">owned · mastery on a title</span>' : ''); };
      const card = (id, extra, cls) => { const d = A[id], hid = MD.abilities.hidden(id); return '<div class="item-row' + (cls ? ' ' + cls : '') + '"><div class="body"><div class="nm">' + SC[d.servant].icon + ' ' + esc(MD.abilities.shownName(id)) + (hid ? ' <span class="chip secret-chip">secret</span>' : '') + '</div><div class="ds">' + tags(id) + '</div><div class="ds dim" style="font-size:12px">✨ ' + esc(hid ? 'A Servant no one has seen before.' : d.np) + '</div></div>' + (extra || '') + '</div>'; };
      const matches = path.map((mid, r) => {
        const m = M[mid], cur = drafting && run.round === r, done = drafting && run.round > r;
        const team = GW.team(mid).map((e, i) => { const en = MD.data.enemies[e], c = en.traits.servantClass, beaten = cur && i < run.wave; return '<span class="chip' + (i === 2 ? ' weak' : '') + '"' + (beaten ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + (SC[c] ? SC[c].icon + ' ' : '') + esc(en.name) + '</span>'; }).join(' ');
        return '<div class="item-row' + (cur ? ' active' : done ? ' done' : '') + '"><div class="body"><div class="nm">' + cfg.rounds[r] + ' · ' + m.icon + ' ' + esc(m.name) + '</div><div class="ds">' + team + '</div><div class="ds dim">' + MD.threat.text(Math.max.apply(null, GW.team(mid).map(e => MD.threat.ep(MD.data.enemies[e], cfg.mult[r]))), true) + ' · win: ' + cfg.shards[r] + ' Grail Shard' + (cfg.shards[r] > 1 ? 's' : '') + '</div></div>' + (done ? '<span class="chip weak">✓ Won</span>' : '') + '</div>';
      }).join('');
      let body;
      if (!drafting) {
        body = '<div class="kicker">This rotation\'s pool · changes in <span class="mono" data-until="' + GW.nextRotation() + '">' + MD.fmtTime(left / 1000) + '</span></div><div class="list">' + pool.map(id => card(id)).join('') + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="gdEnter" data-can="grailDraft">Start the draft' + (MD.state.realm.current !== 'fate' ? ' (travels to Fate)' : '') + '</button>' +
          '<button class="btn" data-action="gshopBuy" data-id="draftReroll" data-can="gshop:draftReroll" data-tip="' + esc(MD.data.grailShop.draftReroll.text) + '">🎴 Redraw the pool · 🏆 ' + MD.grailShop.cost('draftReroll') + '</button></div>' +
          (other ? '<p class="dim" style="font-size:12.5px">Finish your tournament run first.</p>' : '');
      } else if (run.phase === 'draft') {
        body = '<div class="kicker">Draft ' + DC.picks + ' Servants · ' + run.picks.length + '/' + DC.picks + ' picked</div><div class="list">' + pool.map(id => { const on = run.picks.indexOf(id) >= 0;
          return card(id, '<button class="btn sm' + (on ? ' on' : '') + '" data-action="gdToggle" data-id="' + id + '">' + (on ? '✓ Drafted' : 'Draft') + '</button>', on ? 'active' : ''); }).join('') + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="gdConfirm" data-can="gdConfirm">Confirm the draft</button><button class="btn danger" data-action="gdForfeit">Leave</button></div>';
      } else {
        const cur = GW.current(), en = MD.data.enemies[cur.enemy], ec = en.traits.servantClass, alive = GW.draftAlive();
        const rows = run.picks.map(id => {
          const fell = run.fallen.indexOf(id) >= 0;
          if (fell) return card(id, '<span class="chip bad">✝ fallen</span>', 'done');
          const fa = MD.fate.affinity(en, A[id].servant), [oc, ot] = oddsTxt(GW.draftOdds(id)), act = run.active === id;
          const info = '<span class="chip ' + oc + '" data-tip="Great Sage: your weakest margin against the rest of this match with this Servant (HP carries over, so it is optimistic). ' + esc(fa.text) + '">' + ot + '</span>';
          return card(id, run.phase === 'pick' ? info + ' <button class="btn sm primary" data-action="gdSend" data-id="' + id + '">Send</button>' : act ? '<span class="chip good">⚔ fighting</span>' : info, act ? 'active' : '');
        }).join('');
        body = '<div class="kicker">' + (run.phase === 'pick' ? 'Choose who fights' : 'In the arena') + ' · next: ' + (SC[ec] ? SC[ec].icon + ' ' : '') + esc(en.name) + (cur.wave === 2 ? ' (ace)' : '') + ' · ' + alive.length + '/' + DC.picks + ' standing</div><div class="list">' + rows + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px">' + (run.phase === 'pick' ? '<button class="btn" data-action="gdBest">Great Sage\'s pick</button>' : '<button class="btn" data-action="tab" data-tab="combat">To the fight</button>') + '<button class="btn danger" data-action="gdForfeit">Leave</button></div>';
      }
      const exNames = GW.exclusives().map(id => (MD.abilities.owned(id) ? '✓ ' : '') + MD.abilities.shownName(id));
      const rewards = [['illya', 'your first draft title'], ['miyu', 'a secret'], ['chloe', 'a secret'], ['spaceIshtar', 'a draft won with three Avengers']].filter(x => A[x[0]]).map(x => (MD.abilities.owned(x[0]) ? '✓ ' : '') + MD.abilities.shownName(x[0]) + ' (' + x[1] + ')');
      const night = GW.avengerNight(drafting ? run.period : GW.period());
      return head + (night ? '<div class="event-strip" role="note">⛓ <b>Night of Avengers</b> — this rotation every Avenger you can draft is in the pool. Three Avengers on a winning team bring a special reward.</div>' : '') + '<div class="card grail-card"><div class="grid grid-2"><div>' + body + '</div>' +
        '<div><div class="kicker">The bracket</div><div class="list">' + matches + '</div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0">Every drafted Servant fights at the same power: their levels, mastery and ascension do not count. Before each match you send one of your three. A defeat makes that Servant fall — send another; the enemy Servant starts over. When all three have fallen, the draft is over.</p>' +
        '<div class="gw-prize"><div class="kicker">Winning the draft</div><div class="ds">+' + DC.titleShards + ' Grail Shards, a Grail Blessing level, mastery for drafted Servants you own — and every <b>draft-exclusive</b> Servant on your team that did not fall joins you.</div>' +
        '<div class="ds dim" style="margin-top:4px">Draft-exclusives: ' + exNames.map(esc).join(' · ') + '</div>' +
        '<div class="ds dim" style="margin-top:4px">Special rewards: ' + rewards.map(esc).join(' · ') + '</div></div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0 0">Titles ' + gd.titles + ' (' + gd.flawless + ' flawless) · matches won ' + gd.matches + '.</p></div></div></div>';
    },
    /** One raid's card (the Raids list and the Walpurgis duels). */
    raidCard(id) {
      const st = MD.state, RD = MD.raids, act = RD.active();
      { const r0 = MD.data.raids[id]; if (r0.secret && !RD.unlocked(id) && !st.raids.cleared[id] && !(act && act.id === id)) return '<div class="card raid-card locked dashed"><div class="card-head"><h2>✧ ???</h2><span class="kicker">' + esc(MD.data.realms[r0.realm].name) + ' · secret raid</span></div><p class="muted">' + esc(r0.secretHint || 'A secret raid.') + '</p></div>'; }
        const r = MD.data.raids[id], un = RD.unlocked(id), cleared = st.raids.cleared[id] || 0, best = st.raids.best[id] || 0;
      const keyItem = MD.data.items[r.key], keyRec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key);
      const reqs = '<ul class="reqs">' + r.unlock.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
      const phases = '<ol class="phases">' + r.phases.map((ph, i) => {
        const e = MD.data.enemies[ph.enemy], seen = MD.sage.has('raidSimulation') || MD.sage.analysis(ph.enemy) > 0 || i < Math.max(best, 1);
        return '<li class="' + (i < best ? 'done' : '') + '"><b>' + esc(ph.name) + '</b>' + (ph.waves > 1 ? ' ×' + ph.waves : '') + ' — ' + (seen ? esc(ph.briefing) : '<span class="unknown">Great Sage has no data yet. Reach this phase to learn it.</span>') + (seen ? ' <span class="dim">(' + Math.floor(MD.sage.analysis(e.id)) + '% analysed)</span>' : '') + '</li>';
      }).join('') + '</ol>';
      const excl = r.exclusive.abilities.map(a => (MD.abilities.owned(a) ? '✓ ' : '') + MD.data.abilities[a].name).concat(r.exclusive.equipment.map(e => (MD.equipment.owned(e) || MD.state.equipment.traits[e] ? '✓ ' : '') + MD.data.equipment[e].name));
      const here = st.realm.current === r.realm;
      let action;
      if (act && act.id === id) action = '<button class="btn danger" data-action="abandonRaid">Abandon raid</button>';
      else action = '<button class="btn primary" data-action="enterRaid" data-id="' + id + '" data-can="raid:' + id + '">' + 'Enter raid · ' + keyItem.icon + ' 1 ' + esc(keyItem.name) + (here ? '' : ' (travels to ' + esc(MD.data.realms[r.realm].name) + ')') + jitMark('raid', id, MD.raids.canEnter(id)) + '</button>';
      return '<div class="card raid-card' + (un ? '' : ' locked') + '"><div class="card-head"><h2>' + r.icon + ' ' + esc(r.name) + '</h2><span class="kicker">' + esc(MD.data.realms[r.realm].name) + ' · ' + MD.threat.raid(r) + '</span></div>' +
        (un ? '' : reqs) + phases + loreBox(r.desc, 'raid-' + id) +
        '<div class="excl"><div class="kicker">Raid-exclusive rewards (first clear) — obtainable nowhere else</div><div>' + excl.map(x => '<span class="chip weak">' + esc(x) + '</span>').join(' ') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:4px">Every clear: ' + Object.keys(r.repeat.items).map(i => MD.data.items[i].name).join(', ') + ', ' + r.repeat.fragments + ' Realm Fragments (×3 on first clear), 5 EP once.' + (r.exclusive.equipment.length ? ' Repeat clears: ' + Math.round(MD.raids.REPEAT_GEAR_CHANCE * 100) + '% chance to get its exclusive gear again with a new quality roll (the better one is kept); you can also reforge it in Gear & Crafting.' : '') + '</div></div>' +
        '<div class="row between" style="margin-top:10px"><span class="dim">Key: ' + keyItem.icon + ' ' + esc(keyItem.name) + ' ×' + MD.resources.itemCount(r.key) + (keyRec ? (MD.equipment.recipeKnown(keyRec) ? ' (craft in Gear & Crafting)' : ' (recipe not yet known)') : '') + ' · cleared ' + cleared + '× · best ' + best + '/' + r.phases.length + '</span>' + action + '</div></div>';
    },
    /** Simulated Run (v1.107.0, PATHSTRIDER's style feature): start a run, records per Path, the last run. */
    simrun() {
      const SR = MD.simrun, S = SR.st(), r = SR.run(); if (!SR.available() && !r) return '';
      const P = MD.data.starrailConfig.paths, c = MD.data.simrunConfig, path = r ? r.path : SR.path(), last = S.last, BL = MD.data.simrunBlessings;
      SR.week();
      const recs = Object.keys(P).map(p => { const x = S.records[p]; return '<div class="item-row' + (p === path ? ' active' : '') + '"><div class="body"><div class="nm">' + P[p].icon + ' ' + esc(P[p].name) + (x && x.clears ? ' <span class="chip good">cleared ×' + x.clears + '</span>' : '') + '</div><div class="ds">' + (x ? (x.level ? 'highest difficulty cleared ' + x.level + ' · ' : '') + (x.best ? 'best clear ' + MD.fmtTime(x.best) + ' · ' : '') + 'furthest fight ' + x.furthest + '/' + c.fights : 'not run yet') + '</div></div></div>'; }).join('');
      const why = !r && !SR.canStart() ? (SR.busy() ? 'Finish what you are doing first.' : '') : '', lvSel = Math.min(SR.maxLevel(), U.srLevel || SR.maxLevel());
      return '<div class="card sr-card-main sr-' + path + '"><div class="card-head"><h2>✦ Simulated Run</h2><span class="chip">' + Object.keys(P).filter(p => S.records[p] && S.records[p].clears).length + ' / 9 Paths cleared</span></div>' +
        '<p class="muted" style="margin-top:0">Herta\'s simulation: ' + c.fights + ' fights against enemies from the realms you have reached. Difficulty 1 matches your frontier zone; each level is ×' + c.step + ' stronger, and clearing one opens the next (elites at ' + c.elites.join(' and ') + ', a boss at ' + c.boss + '). After each fight, take one of ' + c.choices + ' blessings of your Path; hold ' + c.resonanceAt + ' of one Path to wake its Resonance. Blessings last for the run. A defeat ends it, and you keep what you earned.</p>' +
        '<div class="row between" style="gap:8px;flex-wrap:wrap"><div><div class="kicker">Your Path</div><b>' + P[path].icon + ' ' + esc(P[path].name) + '</b> <span class="dim">(' + esc(P[path].aeon) + ') · set next to the PATHSTRIDER switch</span></div>' +
        (r ? '<div class="row" style="gap:6px"><span class="chip">fight ' + r.fight + '/' + c.fights + '</span><button class="btn sm" data-action="tab" data-tab="combat">To the fight</button><button class="btn sm danger" data-action="srLeave">Leave</button></div>'
          : '<div class="row" style="gap:6px"><select class="btn" data-change="srLevel" aria-label="Difficulty">' + Array.from({ length: SR.maxLevel() }, (_, j) => SR.maxLevel() - j).map(lv => '<option value="' + lv + '"' + (lv === lvSel ? ' selected' : '') + '>Difficulty ' + lv + (lv === SR.maxLevel() ? ' (newest)' : lv < SR.maxLevel() - 1 ? ' (rewards ×' + c.lowLevel + ')' : '') + '</option>').join('') + '</select><button class="btn primary" data-action="srStart"' + (SR.canStart() ? '' : ' disabled') + '>✦ Start a run</button></div>') + '</div>' +
        (why ? '<p class="dim" style="margin:4px 0 0">' + why + '</p>' : '') +
        '<div class="dim" style="font-size:12px;margin-top:6px">Rewards: ' + MD.cards.rewardText(MD.cards.topRealm(), c.perWin) + ' per fight won; a full clear adds ' + MD.cards.rewardText(MD.cards.topRealm(), c.clearBox) + (S.weekly ? ' (this week\'s ×' + c.weeklyMult + ' bonus is claimed)' : ', ×' + c.weeklyMult + ' on the first clear this week') + '. The box comes with your first clear each day' + (S.day === MD.beingX.dayKey() ? ' (claimed today)' : '') + '. First clear on each Path: a title.</div>' +
        (last && !r ? '<div class="sr-last"><div class="kicker">Last run</div><b>' + (last.won ? '✓ Cleared' : '✗ Ended at fight ' + (last.wins + 1)) + '</b> · difficulty ' + (last.level || 1) + ' · ' + esc(P[last.path].name) + ' · ' + last.wins + '/' + c.fights + ' · ' + MD.fmtTime(last.secs) + (last.res ? ' · ' + esc(MD.data.simrunResonance[last.res].name) : '') +
          '<div class="dim" style="font-size:12px">' + last.picks.map(b => BL[b] ? esc(BL[b].name) : '').join(', ') + '</div>' + (last.rewards && last.rewards.length ? '<div style="font-size:12px">' + last.rewards.map(esc).join(' · ') + '</div>' : '') + '</div>' : '') +
        '<details style="margin-top:8px"><summary>Records per Path</summary><div class="list">' + recs + '</div></details></div>';
    },
    /** Demon Purge (v1.106.0, code RIP-AND-TEAR): the level list. Shown whenever the code's switch is on, events unlocked or not. */
    fps() {
      if (!MD.codes.on('ripAndTear')) return '';
      const S = MD.state.fps, LV = MD.data.fpsLevels, R = MD.data.fpsConfig.reward, A = MD.data.fpsConfig.allReward;
      return '<div class="card fps-card"><div class="card-head"><h2>💥 Demon Purge</h2><span class="chip">' + LV.filter(l => S.cleared[l.id]).length + ' / ' + LV.length + ' cleared</span></div>' +
        '<p class="muted" style="margin-top:0">A retro shooter. WASD or arrows to move, the mouse or Q/E to turn, click or Space to fire, 1-3 for Water Blade, Acid Spit and Predator, Esc to leave. Phones get on-screen buttons. First clear of a level: a reward box (' + R.mins + ' min of income, ' + R.frags + ' Realm Fragments, ' + R.mats + ' materials); all three: a bigger one' + (S.all ? ' (claimed)' : '') + '.</p>' +
        '<div class="list">' + LV.map((l, i) => { const ok = MD.fps.unlocked(i);
          return '<div class="item-row' + (ok ? '' : ' locked') + '"><div class="body"><div class="nm">' + l.icon + ' ' + esc(l.name) + (S.cleared[l.id] ? ' <span class="chip good">cleared</span>' : '') + (l.boss ? ' <span class="chip bad">boss</span>' : '') + '</div><div class="ds">' + (ok ? (S.best[l.id] ? 'Best time ' + S.best[l.id] + ' s' : 'Not cleared yet') : 'Clear ' + esc(LV[i - 1].name) + ' first') + '</div></div>' +
            '<button class="btn sm' + (ok && !S.cleared[l.id] ? ' primary' : '') + '" data-action="fpsPlay" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>▶ Play</button></div>'; }).join('') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + S.runs + ' runs · ' + S.kills + ' demons purged</div></div>';
    },
    /** Slime Dash (v1.114.0, code BOUNCE): best score, today's materials, Play. Shown whenever the code's switch is on. */
    dash() {
      if (!MD.dash.visible()) return '';
      const S = MD.state.dash, C = MD.data.dashConfig, left = MD.dash.dailyLeft(), realm = MD.dash.realm();
      return '<div class="card dash-card"><div class="card-head"><h2>💧 Slime Dash</h2><span class="chip">Best ' + fmt(S.best) + '</span></div>' +
        '<p class="muted" style="margin-top:0">An endless runner through ' + esc(MD.data.realms[realm].name) + '. Space or ↑ to jump (hold for higher), ↓ to duck, E for Predator to eat small enemies for a burst of speed. It speeds up as you go; night falls every ' + C.dayNight + ' m. Phones get on-screen buttons. It also opens by itself if your connection to the Multiverse drops.</p>' +
        '<div class="item-row"><div class="body"><div class="nm">Realm materials</div><div class="ds">One every ' + C.reward.perUnit + ' m · ' + left + ' of ' + C.reward.dailyUnits + ' left today</div></div><button class="btn sm primary" data-action="dashPlay">▶ Play</button></div>' +
        (S.last ? '<div class="dim" style="font-size:12px;margin-top:6px">Last run: ' + fmt(S.last.score) + ' (' + fmt(S.last.metres) + ' m, ' + S.last.eaten + ' eaten' + (S.last.by ? ', stopped by ' + esc(S.last.by) : '') + ')</div>' : '') +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + S.runs + ' runs · ' + fmt(S.total) + ' m run · ' + S.eaten + ' eaten</div></div>';
    },
    build() {
      const st = MD.state, RD = MD.raids, act = RD.active(), V = U.rqView;
      // Subtabs: Raids · Events (Walpurgis, Loops, Holy Grail War) · Quests (Axel Guild)
      const evUnlocked = MD.walpurgis.unlocked() || st.walpurgis.sessions || MD.loops.unlocked() || MD.grailWar.unlocked();
      const evReady = MD.walpurgis.canConvene() || !!(st.loops && st.loops.run);
      const qReady = MD.guild.unlocked() && st.guild.quests.some(q => q.progress >= q.need);
      const tabs = '<div class="subtabs">' + [['raids', '⚑ Raids', act], ['events', '✦ Events & Minigames', evReady], ['cards', '🃏 Card Table', !!(MD.cards.game() && !MD.cards.game().result)], ['quests', '📜 Quests', qReady]].map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="rqView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="badge-dot"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'cards') return tabs + PANELS.cards.build();
      if (V === 'events') return tabs + (evUnlocked ? PANELS.raids.walpurgis() + PANELS.raids.loops() + PANELS.raids.grailWar() + PANELS.raids.grailDraft() : '<div class="card dashed"><p class="dim" style="margin:0">Events open as you go: Return by Death Loops in Re:Zero, the Holy Grail War after Heracles, and the Walpurgis Banquet once you are a True Demon Lord.</p></div>') + PANELS.raids.simrun() + PANELS.raids.fps() + PANELS.raids.dash();
      // Realm filter for raids: this realm (default), all, or one realm
      const realmsWith = MD.data.realmOrder.filter(r => MD.realms.unlocked(r) || !MD.data.realms[r].secret).filter(r => Object.keys(MD.data.raids).some(id => MD.data.raids[id].realm === r));
      let RF = U.raidRealm === 'here' ? st.realm.current : U.raidRealm;
      if (RF !== 'all' && realmsWith.indexOf(RF) < 0) RF = 'all';
      const raidIds = Object.keys(MD.data.raids).filter(id => !MD.data.raids[id].duel && realmsWith.indexOf(MD.data.raids[id].realm) >= 0 && (RF === 'all' || MD.data.raids[id].realm === RF));
      const chips = '<div class="filter-row"><button class="chip-btn' + (U.raidRealm === 'here' ? ' on' : '') + '" data-action="raidRealm" data-v="here">This realm</button><button class="chip-btn' + (U.raidRealm === 'all' ? ' on' : '') + '" data-action="raidRealm" data-v="all">All</button>' +
        realmsWith.map(r => { const ids = Object.keys(MD.data.raids).filter(id => MD.data.raids[id].realm === r && !MD.data.raids[id].duel), done = ids.filter(id => st.raids.cleared[id]).length, open = ids.some(id => RD.unlocked(id) && !st.raids.cleared[id]);
          return '<button class="chip-btn' + (U.raidRealm === r ? ' on' : '') + '" data-action="raidRealm" data-v="' + r + '">' + esc(MD.data.realms[r].name) + ' <span class="dim">' + done + '/' + ids.length + '</span>' + (open ? ' <span class="badge-dot" title="a raid is open and not yet cleared"></span>' : '') + '</button>'; }).join('') + '</div>';
      const cards = raidIds.map(id => PANELS.raids.raidCard(id)).join('');
      const G = MD.guild, gg = st.guild;
      const guild = !G.unlocked() ? '<div class="card dashed"><p class="dim" style="margin:0">The Axel Adventurers\' Guild opens once you reach the KonoSuba realm.</p></div>' :
        '<div class="card"><div class="card-head"><h2>Axel Adventurers\' Guild</h2><span class="kicker">' + esc(G.rankName()) + ' rank · ' + gg.completed + ' quests</span></div>' +
        '<p class="muted" style="font-size:13px">Bounties count while you fight in KonoSuba. Every ' + G.PER_RANK + ' quests raise your rank: +2 luck and +2% Essence each, permanently. Current bonus: +' + G.bonus().luck + ' luck, +' + MD.fmtPct(G.bonus().essencePct) + ' Essence.</p><div class="list">' +
        gg.quests.map((q, i) => '<div class="item-row' + (q.progress >= q.need ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(q.text) + ' <span class="lv">' + q.progress + '/' + q.need + '</span></div><div class="bar xp" style="margin:4px 0"><i style="width:' + (100 * q.progress / q.need).toFixed(0) + '%"></i></div><div class="ds">Reward: ' + esc(G.rewardText(q)) + '</div></div>' +
          (q.progress >= q.need ? '<button class="btn primary" data-action="claimQuest" data-i="' + i + '">Claim</button>' : '<button class="btn sm ghost" data-action="rerollQuest" data-i="' + i + '" data-can="reroll" data-tip="Swap this bounty for a new one (once every 30 minutes of play).">Swap</button>') + '</div>').join('') + '</div></div>';
      const autoKeys = MD.sage.has('autoKeys') ? '<div style="margin:-4px 0 12px">' + toggle(st.automation.autoKeys !== false, 'toggleAutoKeys', 'Great Sage crafts raid keys automatically') + '</div>' : '';
      if (V === 'quests') return tabs + '<div class="section-title"><h2>Quests</h2></div>' + guild;
      return tabs + PANELS.ciel('raids') +
        '<div class="section-title"><h2>Raids</h2><span class="dim">multi-phase fights · active play only (never progress offline) · HP and mana carry between phases</span></div>' + autoKeys +
        (act ? '<div class="card telegraph" style="animation:none;margin-bottom:12px">Raid in progress: ' + esc(MD.data.raids[act.id].name) + ' — see the Combat tab.</div>' : '') +
        chips + '<div class="grid grid-2">' + cards + '</div>';
    }
  };

  /* ---------------- Great Sage's Card Table (v1.103.0): Raids & Quests › Card Table ---------------- */
  PANELS.cards = {
    /** A face-up card. `act`/`i`: clickable (data-action); `sm`: compact. */
    card(c, o) {
      o = o || {}; const CT = MD.cards, K = MD.data.cardKinds[c.k], E = MD.data.elements[c.el], nm = CT.name(c);
      const cls = c.id === '_filler' ? 'common' : c.id[0] === '!' ? 'boss' : (MD.data.abilities[c.id] || {}).rarity || 'common';
      const tip = esc(nm) + ' · power ' + c.p + ' · ' + E.name + ' · ' + K.name + ': ' + K.text;
      return '<' + (o.act ? 'button' : 'div') + ' class="pcard r-' + cls + (o.sm ? ' sm' : '') + (o.on ? ' on' : '') + (o.owner ? ' own-' + o.owner : '') + '"' + (o.act ? ' data-action="' + o.act + '" data-i="' + o.i + '"' : '') + ' data-tip="' + tip + '">' +
        '<span class="pc-p">' + c.p + '</span><span class="pc-nm">' + esc(nm) + '</span><span class="pc-ft">' + E.icon + ' ' + K.icon + '</span></' + (o.act ? 'button' : 'div') + '>';
    },
    back(sm) { const CT = MD.cards, b = CT.backDef(CT.st().back); return '<div class="pcard back' + (sm ? ' sm' : '') + '" style="background:' + b.bg + '"><img class="px" src="' + esc(MD.avatars.url(b.emblem)) + '" alt=""></div>'; },
    gcard(c, hidden) {
      if (hidden) return PANELS.cards.back();
      return '<div class="pcard gc" data-tip="' + esc(MD.cards.name(c)) + '"><span class="pc-p">' + c.v + '</span><span class="pc-nm">' + esc(MD.cards.name(c)) + '</span></div>';
    },
    wheel() { const W = MD.data.cardWheel, E = MD.data.elements; return '<div class="dim" style="font-size:12px">Great Sage\'s Wheel (+' + MD.data.cardConfig.duel.advantage + ' power when an element meets the next one): ' + W.map(e => E[e].icon + ' ' + E[e].name).join(' → ') + ' → ' + E[W[0]].icon + '</div>'; },
    rules() { const K = MD.data.cardKinds; return '<div class="dim" style="font-size:12px">' + Object.keys(K).map(k => K[k].icon + ' <b>' + K[k].name + '</b>: ' + esc(K[k].text)).join(' · ') + '</div>'; },
    hp(s, cls) { return '<div class="bar ' + (cls || 'hp') + '" style="margin:3px 0"><i style="width:' + (100 * Math.max(0, s.hp) / s.max).toFixed(0) + '%"></i></div>'; },
    result(g) {
      const r = g.result, word = { win: ['good', 'Victory'], loss: ['warn', 'Defeat'], draw: ['', 'Draw'] }[r.outcome];
      const extra = g.mode === 'draft' ? r.floors + ' / ' + MD.data.cardConfig.draft.floors + ' floors cleared. ' : g.mode === 'conquest' ? 'Final count ' + r.you + '–' + r.foe + '. ' : g.mode === 'hl' || g.mode === 'bj' ? (r.paid ? '◆ ' + fmt(r.paid) + ' back (stake ◆ ' + fmt(g.stake) + '). ' : 'Stake lost. ') : '';
      return '<div class="card telegraph" style="animation:none;margin:10px 0"><b class="c-' + (word[0] || 'accent') + '">' + word[1] + '</b> · ' + extra + (r.rewards.length ? 'Rewards: ' + esc(r.rewards.join(', ')) + '.' : (g.mode === 'duel' || g.mode === 'conquest' || g.mode === 'draft') && r.outcome === 'win' ? '<span class="dim">No rewarded wins left today.</span>' : '') +
        ' <button class="btn sm primary" data-action="cardClose" style="margin-left:8px">Done</button></div>';
    },
    /** A Duel or Draft fight. */
    match(g, title) {
      const CT = MD.cards, m = g.m, P = PANELS.cards, foeId = g.mode === 'duel' ? g.boss : g.enemy, foe = MD.data.enemies[foeId], sees = CT.seesHand(foeId);
      const mod = v => v ? ' <span class="chip ' + (v > 0 ? 'good' : 'bad') + '">next card ' + (v > 0 ? '+' : '−') + Math.abs(v) + '</span>' : '';
      const last = m.log[0], clash = last ? '<div class="row" style="gap:10px;align-items:center;margin:8px 0">' + P.card(last.y, { sm: true }) + '<span class="mono">' + last.yp + ' vs ' + last.fp + '</span>' + P.card(last.f, { sm: true }) +
        '<span class="dim" style="font-size:12.5px">' + (last.toFoe ? 'You deal ' + last.toFoe + '. ' : '') + (last.toYou ? 'You take ' + last.toYou + '. ' : '') + (last.heal ? 'You heal ' + last.heal + '. ' : '') + (last.foeHeal ? 'It heals ' + last.foeHeal + '. ' : '') + (!last.toFoe && !last.toYou ? 'Both guarded. ' : '') + '</span></div>' : '';
      return '<div class="card"><div class="card-head"><h2>' + title + '</h2><span class="kicker">turn ' + (m.turn + 1) + ' / ' + m.limit + '</span></div>' +
        '<div class="row between"><b>' + esc(foe ? foe.name : '?') + '</b><span class="mono">' + Math.max(0, m.foe.hp) + ' / ' + m.foe.max + ' HP' + mod(m.foe.mod) + '</span></div>' + P.hp(m.foe) +
        '<div class="hand">' + m.foe.hand.map(c => sees ? P.card(c, { sm: true }) : P.back(true)).join('') + '<span class="dim" style="font-size:12px;align-self:center">deck ' + m.foe.deck.length + (sees ? ' · Great Sage reads its hand (fully analysed)' : '') + '</span></div>' +
        clash +
        '<div class="row between" style="margin-top:8px"><b>You</b><span class="mono">' + Math.max(0, m.you.hp) + ' / ' + m.you.max + ' HP' + mod(m.you.mod) + '</span></div>' + P.hp(m.you, 'xp') +
        (g.result ? '' : '<div class="kicker" style="margin-top:6px">Your hand — click a card to play it</div>') +
        '<div class="hand">' + m.you.hand.map((c, i) => P.card(c, g.result ? {} : { act: 'cardPlay', i })).join('') + '<span class="dim" style="font-size:12px;align-self:center">deck ' + m.you.deck.length + (m.reshuffle ? ' (reshuffles)' : '') + '</span></div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px">' + (MD.mgs.has('foolsWorld') ? '<button class="btn sm' + (m.fool ? ' primary' : '') + '" data-action="mgsFool"' + (MD.mgs.canFool(m) ? '' : ' disabled') + ' data-tip="The Fool\'s World: once per duel, every hex and aura fails for one turn, on both sides (bonuses waiting from last turn too).">⏸ ' + (m.fool ? 'Time is stopped' : m.foolUsed ? 'Fool\'s World used' : 'The Fool\'s World') + '</button>' : '') + '<button class="btn sm danger" data-action="cardForfeit">Forfeit</button></div>') +
        '<details style="margin-top:8px"><summary class="dim">How a clash works</summary>' + P.rules() + P.wheel() + '</details></div>';
    },
    duel(g) { return PANELS.cards.match(g, '🃏 Skill Deck Duel · ' + esc(MD.data.realms[g.realm].name)); },
    draft(g) {
      const P = PANELS.cards, N = MD.data.cardConfig.draft, deck = '<details style="margin-top:8px"><summary class="dim">Your draft deck (' + g.deck.length + ' cards)</summary><div class="hand">' + g.deck.slice().sort((a, b) => b.p - a.p).map(c => P.card(c, { sm: true })).join('') + '</div></details>';
      const head = '🍽 Predator Draft · floor ' + g.floor + ' / ' + N.floors;
      if (g.phase === 'fight' || (g.phase === 'done' && g.m)) return P.match(g, head) + deck;
      if (g.phase === 'done') return '<div class="card"><div class="card-head"><h2>' + head + '</h2></div>' + P.result(g) + deck + '</div>';
      const pickPhase = g.phase === 'pick', list = pickPhase ? g.offer : g.devour;
      return '<div class="card"><div class="card-head"><h2>' + head + '</h2><span class="kicker">' + (pickPhase ? 'pick 1 of ' + list.length : 'Predator feeds') + '</span></div>' +
        '<p class="muted" style="font-size:13px">' + (pickPhase ? 'Great Sage lays out ' + list.length + ' borrowed cards. Take one into your deck before the floor\'s fight' + (g.floor >= N.floors ? ' — a realm boss waits on the last floor' : '') + '.' : (g.eats > 1 ? 'You won. Beelzebuth can devour ' + g.eats + ' more cards from the beaten enemy\'s deck and keep them.' : 'You won. Predator can devour one card from the beaten enemy\'s deck and keep it.') + (MD.mgs.predTier() >= 3 ? ' Azathoth makes sure its strongest card is on the table.' : '')) + '</p>' +
        '<div class="hand">' + list.map((c, i) => P.card(c, { act: pickPhase ? 'draftPick' : 'draftDevour', i })).join('') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm ghost" data-action="' + (pickPhase ? 'draftPick' : 'draftDevour') + '" data-i="-1">Skip</button><button class="btn sm danger" data-action="cardForfeit">Give up the run</button></div>' + deck + '</div>';
    },
    conquest(g) {
      const P = PANELS.cards, CT = MD.cards, E = MD.data.elements, sel = U.cq.sel, sees = CT.seesHand(g.boss);
      const you = g.board.filter(c => c.o === 'you').length + g.you.length, foe = g.board.filter(c => c.o === 'foe').length + g.foe.length;
      const cells = g.board.map((c, i) => '<div class="cq-cell' + (c.o ? ' own-' + c.o : '') + (g.last.indexOf(i) >= 0 ? ' last' : '') + (!c.o && !g.result && sel != null ? ' open" data-action="cqPlace" data-i="' + i + '"' : '"') + '>' +
        '<div class="cq-head"><span>' + esc(MD.data.realms[c.r].name) + '</span><span data-tip="Home element: a ' + E[c.el].name + ' card placed here gets +' + MD.data.cardConfig.conquest.cellBonus + '">' + E[c.el].icon + '</span></div>' + (c.c ? P.card(c.c, { sm: true, owner: c.o }) : '<div class="dim" style="font-size:12px;margin-top:14px">' + (sel != null && !g.result ? 'place here' : 'empty') + '</div>') + '</div>').join('');
      return '<div class="card"><div class="card-head"><h2>🗺 Realm Conquest · ' + esc(MD.data.enemies[g.boss].name) + '</h2><span class="kicker">you ' + you + ' · ' + foe + ' them</span></div>' +
        (MD.mgs.has('justAsPlanned') ? '<p class="dim" style="font-size:12.5px;margin:0 0 4px">🎭 Just as Planned: ' + (g.planned ? 'used — Demiurge flipped a card that should have held.' : 'once this game, a card that flips nothing flips its weakest enemy neighbour anyway.') + '</p>' : '') +
        '<p class="muted" style="font-size:13px">Place a card on a realm. It flips every enemy card next to it (up, down, left, right) with lower power. Element advantage adds +' + MD.data.cardConfig.duel.advantage + ', a realm\'s home element +' + MD.data.cardConfig.conquest.cellBonus + '. Cells you hold plus cards left in hand count at the end.</p>' +
        '<div class="hand">' + g.foe.map(c => sees ? P.card(c, { sm: true }) : P.back(true)).join('') + '</div>' +
        '<div class="cq-board">' + cells + '</div>' +
        (g.result ? '' : '<div class="kicker" style="margin-top:6px">Your hand — pick a card, then a realm</div>') +
        '<div class="hand">' + g.you.map((c, i) => P.card(c, g.result ? {} : { act: 'cqSel', i, on: sel === i })).join('') + '</div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm danger" data-action="cardForfeit">Forfeit</button></div>') + '<details style="margin-top:8px"><summary class="dim">Elements</summary>' + P.wheel() + '</details></div>';
    },
    hl(g) {
      const P = PANELS.cards, CT = MD.cards, H = MD.data.cardConfig.gamble.hl, v = g.cur.v;
      const opt = (dir, label) => { const p = CT.hlOdds(v, dir); return '<button class="btn' + (p >= 0.5 ? ' primary' : '') + '" data-action="hlGuess" data-v="' + dir + '"' + (p <= 0 ? ' disabled' : '') + '>' + label + (p > 0 ? ' · ' + Math.round(p * 100) + '% · pot ×' + CT.hlMult(v, dir).toFixed(2) : '') + '</button>'; };
      const last = g.last ? '<div class="dim" style="font-size:12.5px;margin-top:6px">' + g.last.from + ' → ' + g.last.to + ': ' + (g.last.ciel ? 'wrong — but Ciel rewrote it into a push. Guess again (once per game).' : g.last.push ? 'the same — a push, guess again.' : g.last.right ? 'right!' : 'wrong.') + '</div>' : '';
      return '<div class="card"><div class="card-head"><h2>🔮 Higher or Lower</h2><span class="kicker">step ' + g.step + ' / ' + H.maxSteps + ' · house edge ' + (g.edge * 100).toFixed(1) + '%</span></div>' +
        '<div class="row" style="gap:14px;align-items:center">' + P.gcard(g.cur) + '<div><div>Pot: <b class="c-essence">◆ ' + fmt(g.pot) + '</b> <span class="dim">(stake ◆ ' + fmt(g.stake) + ')</span></div>' + last + '</div></div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' + opt('hi', '▲ Higher') + opt('lo', '▼ Lower') + '<button class="btn" data-action="hlCash">Cash out ◆ ' + fmt(g.pot) + '</button></div>') +
        '<p class="dim" style="font-size:12px;margin:8px 0 0">Cards run 1–' + H.ranks + '. Each right guess multiplies the pot at the odds shown; the same value again is a push. Your luck shaves the house edge (now ' + (CT.edge() * 100).toFixed(1) + '%, never below ' + (MD.data.cardConfig.gamble.edge.min * 100).toFixed(1) + '%).</p></div>';
    },
    bj(g) {
      const P = PANELS.cards, CT = MD.cards, open = !!g.result;
      return '<div class="card"><div class="card-head"><h2>🔮 Twenty-One with Great Sage</h2><span class="kicker">stake ◆ ' + fmt(g.stake) + '</span></div>' +
        '<div class="kicker">Great Sage' + (open ? ' · ' + CT.total(g.dealer) : '') + '</div><div class="hand">' + g.dealer.map((c, i) => P.gcard(c, !open && i === 1 && MD.mgs.sageTier() < 2)).join('') + (!open && MD.mgs.sageTier() >= 2 ? '<span class="dim" style="font-size:12px;align-self:center">Raphael reads the hidden card</span>' : '') + '</div>' +
        '<div class="kicker">You · ' + CT.total(g.you) + (g.saved ? ' · <span class="c-good">Great Sage re-read ' + g.saved + ' card' + (g.saved > 1 ? 's' : '') + ' for you</span>' : '') + '</div><div class="hand">' + g.you.map(c => P.gcard(c)).join('') + '</div>' +
        (!g.result && MD.mgs.sageTier() >= 1 ? '<div class="dim" style="font-size:12.5px;margin-top:6px">🧠 Great Sage: ' + Math.round(MD.mgs.bustChance(g) * 100) + '% chance your next card busts you (before luck).</div>' : '') +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="bjHit">Hit</button><button class="btn" data-action="bjStand">Stand</button></div>') +
        '<p class="dim" style="font-size:12px;margin:8px 0 0">Cards run 1–' + MD.data.cardConfig.gamble.bj.values + '. Great Sage draws to ' + MD.data.cardConfig.gamble.bj.dealerStands + '. Twenty-One in two cards pays 3:2; five cards without going over win outright. Luck: ' + (CT.bjSave() * 100).toFixed(1) + '% chance Great Sage re-reads a card that would bust you.</p></div>';
    },
    /* ---- Lobby views ---- */
    bosses(mode) {
      const CT = MD.cards, s = CT.st(), R = MD.data.cardConfig.rewards;
      return '<div class="list">' + CT.bossRealms().slice().reverse().map(r => {
        const b = CT.boss(r), e = MD.data.enemies[b], beat = s.duel.beat[r] || 0, first = mode === 'duel' && !beat;
        const reward = first ? 'First win: ' + CT.rewardText(r, R.duelFirst) + ' and its card back' : 'Rewarded win: ' + CT.rewardText(r, R.win);
        return '<div class="item-row"><div class="body"><div class="nm">' + esc(e.name) + ' <span class="dim">· ' + esc(MD.data.realms[r].name) + '</span>' + (beat ? ' <span class="chip weak">beaten ' + beat + '×</span>' : '') + '</div>' +
          '<div class="ds">Cards around power ' + CT.bossTarget(r).toFixed(1) + (mode === 'duel' ? ', and ' + esc(e.name) + ' itself at ' + (Math.round(CT.bossTarget(r)) + 3) : '') + (CT.seesHand(b) ? ' · <span class="c-good">Great Sage reads its hand</span>' : '') + '</div><div class="ds dim" style="font-size:12px">' + esc(reward) + '</div></div>' +
          '<button class="btn primary" data-action="' + (mode === 'duel' ? 'cardDuel' : 'cardConquest') + '" data-id="' + r + '">' + (mode === 'duel' ? 'Duel' : 'Play') + '</button></div>';
      }).join('') + '</div>';
    },
    deckView() {
      const CT = MD.cards, s = CT.st(), P = PANELS.cards, C = MD.data.cardConfig, ids = CT.deckIds();
      const deck = CT.deckCards();
      const owned = CT.ownedIds().sort((a, b) => CT.power(b, true) - CT.power(a, true) || (MD.abilities.shownName(a) < MD.abilities.shownName(b) ? -1 : 1));
      const coll = s.auto ? '' : '<div class="kicker" style="margin-top:10px">Your collection (' + owned.length + ') — + adds a copy (max ' + C.copies + '), − takes one out</div><div class="list cards-coll">' + owned.map(id => { const c = CT.make(id, true), n = CT.copiesIn(id);
        return '<div class="item-row' + (n ? ' active' : '') + '"><div class="body"><div class="nm">' + MD.data.elements[c.el].icon + ' ' + esc(MD.abilities.shownName(id)) + ' <span class="lv">' + c.p + '</span></div><div class="ds dim">' + MD.data.cardKinds[c.k].icon + ' ' + MD.data.cardKinds[c.k].name + ' · ' + esc(MD.data.skillClasses[MD.abilities.skillClass(id)] ? MD.data.skillClasses[MD.abilities.skillClass(id)].name : '') + '</div></div>' +
          '<span class="mono">' + n + '×</span><button class="btn sm" data-action="deckRemove" data-id="' + id + '"' + (n ? '' : ' disabled') + '>−</button><button class="btn sm" data-action="deckAdd" data-id="' + id + '"' + (n < C.copies && ids.length < C.deckSize ? '' : ' disabled') + '>+</button></div>'; }).join('') + '</div>';
      const backs = CT.backs(), allBacks = ['slime', 'stomach', 'sage', 'conqueror'].concat(CT.bossRealms());
      return '<div class="card"><div class="card-head"><h2>Your deck</h2><span class="kicker">' + ids.length + ' / ' + C.deckSize + ' · average power ' + CT.deckPower().toFixed(1) + '</span></div>' +
        '<p class="muted" style="font-size:13px">Every skill you own is a card. Its class sets its power (Common 2 … Unique 5, Ultimate 7, Manas 8); a Relic adds 1, mastery 1 per ' + C.masteryStep + ' levels (up to ' + C.masteryMax + '), each evolution stage 1 (up to ' + C.stageMax + '). Duel and Conquest use this deck' + (ids.length < C.deckSize ? '; empty slots are filled with ' + esc(C.filler.name) + ' (power ' + C.filler.p + ')' : '') + '.</p>' +
        toggle(s.auto, 'deckAuto', 'Great Sage builds the strongest deck for me') +
        '<div class="hand" style="margin-top:8px">' + deck.map(c => P.card(c, { sm: true })).join('') + '</div>' + coll + '</div>' +
        '<div class="card" style="margin-top:12px"><div class="card-head"><h2>Card backs</h2><span class="kicker">' + backs.length + ' / ' + (4 + MD.data.realmOrder.length) + ' · cosmetic</span></div><div class="hand">' +
        allBacks.map(id => { const b = CT.backDef(id), has = backs.indexOf(id) >= 0; return '<button class="pcard back' + (s.back === id ? ' on' : '') + (has ? '' : ' locked') + '" style="background:' + b.bg + '" data-action="cardBack" data-id="' + id + '"' + (has ? '' : ' disabled') + ' data-tip="' + esc(b.name + ' — ' + (has ? 'click to use' : b.text)) + '"><img class="px" src="' + esc(MD.avatars.url(b.emblem)) + '" alt=""></button>'; }).join('') + '</div></div>';
    },
    build() {
      const CT = MD.cards, s = CT.st(), C = MD.data.cardConfig, P = PANELS.cards;
      const head = '<div class="section-title"><h2>🃏 Great Sage\'s Card Table</h2><span class="dim">rewarded wins today: ' + CT.dailyLeft() + ' / ' + C.dailyRewards + ' left · live play only</span></div>';
      if (!CT.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Own ' + C.unlockAbilities + ' skills (you have ' + CT.ownedIds().length + ') and Great Sage opens its card table: every skill you have absorbed becomes a card.</p></div>';
      const g = CT.game();
      if (g) return head + P[g.mode](g);
      const V = U.cardView, tabs = '<div class="filter-row">' + [['duel', '⚔ Skill Deck Duel'], ['draft', '🍽 Predator Draft'], ['gamble', '🔮 Great Sage\'s Gamble'], ['conquest', '🗺 Realm Conquest'], ['deck', '🂠 Deck & backs']].map(t =>
        '<button class="chip-btn' + (V === t[0] ? ' on' : '') + '" data-action="cardView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      let body;
      if (V === 'draft') { const d = s.draft, R = C.rewards, top = CT.topRealm();
        body = '<div class="card"><div class="card-head"><h2>🍽 Predator Draft</h2><span class="kicker">best ' + d.best + ' / ' + C.draft.floors + ' · ' + d.clears + ' clears · ' + d.runs + ' runs</span></div>' +
          '<p class="muted" style="font-size:13px">A roguelike run with borrowed cards, skills you may not own yet. You start with ' + C.draft.start + ' weak cards. On each of ' + C.draft.floors + ' floors you pick 1 of ' + C.draft.offer + ' cards, then fight (' + C.draft.hp + ' HP each, your deck reshuffles). Win, and Predator devours one card from the beaten enemy\'s deck. The last floor is a realm boss. A loss ends the run.</p>' +
          '<div class="dim" style="font-size:12.5px">A rewarded run gives, per floor cleared: ' + esc(CT.rewardText(top, R.draftFloor)) + '; all ' + C.draft.floors + ' floors add ' + esc(CT.rewardText(top, R.draftClear)) + ' and the Inside the Stomach card back.</div>' +
          '<button class="btn primary" style="margin-top:10px" data-action="draftStart">Start a run</button></div>'; }
      else if (V === 'gamble') { const G = C.gamble, gs = s.gamble, stakes = (act) => G.stakes.map((m, i) => '<button class="btn" data-action="' + act + '" data-i="' + i + '" data-can="cardGamble:' + i + '">◆ ' + fmt(CT.stake(i)) + ' <span class="dim">(' + m + ' min)</span></button>').join(' ');
        body = '<div class="card"><div class="card-head"><h2>🔮 Great Sage\'s Gamble</h2><span class="kicker">' + (gs.staked ? 'returned ' + (100 * gs.paid / gs.staked).toFixed(1) + '% of ◆ ' + fmt(gs.staked) + ' staked' : 'no bets yet') + '</span></div>' +
          '<p class="muted" style="font-size:13px">Quick games for an idle break. Stakes are minutes of your current Essence income. The house keeps a small edge; luck (you have ' + Math.round(CT.luck()) + ') shrinks it but never turns it in your favour.</p>' +
          '<div class="item-row"><div class="body"><div class="nm">▲▼ Higher or Lower</div><div class="ds dim">Guess if the next card is higher or lower; cash out whenever you like. Best: ' + gs.hlBest + ' / ' + G.hl.maxSteps + ' steps. House edge now ' + (CT.edge() * 100).toFixed(1) + '% per guess.</div></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin:4px 0 10px">' + stakes('hlStart') + '</div>' +
          '<div class="item-row"><div class="body"><div class="nm">21 Twenty-One</div><div class="ds dim">Beat Great Sage without going over 21. ' + gs.bjHands + ' hands · ' + gs.tricks + ' five-card wins. Luck re-reads a busting card ' + (CT.bjSave() * 100).toFixed(1) + '% of the time.</div></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">' + stakes('bjStart') + '</div></div>'; }
      else if (V === 'conquest') { const q = s.conquest;
        body = '<div class="card"><div class="card-head"><h2>🗺 Realm Conquest</h2><span class="kicker">' + q.wins + ' wins · ' + q.losses + ' losses · ' + q.draws + ' draws</span></div><p class="muted" style="font-size:13px">A 3×3 board of the realms you have reached. You and a realm boss take turns placing ' + C.conquest.hand + ' cards; a card flips every weaker enemy card next to it. Hold more realms at the end to win. Your hand is ' + C.conquest.hand + ' random cards from your deck.</p>' + P.bosses('conquest') + '</div>'; }
      else if (V === 'deck') body = P.deckView();
      else body = '<div class="card"><div class="card-head"><h2>⚔ Skill Deck Duel</h2><span class="kicker">' + s.duel.wins + ' wins · ' + Object.keys(s.duel.beat).length + ' bosses beaten</span></div>' +
        '<p class="muted" style="font-size:13px">Your deck (average power ' + CT.deckPower().toFixed(1) + ') against a realm\'s final boss. Each turn you both play a card; the higher power deals the difference + 1. ' + C.duel.hp + ' HP each, ' + C.duel.hand + ' cards in hand, ' + C.duel.turns + ' turns. Fully analyse a boss and Great Sage shows you its hand.</p>' + P.rules() + P.wheel() + '<div style="margin-top:8px"></div>' + P.bosses('duel') + '</div>';
      return head + tabs + body;
    }
  };

  /* ---------------- Achievements & titles ---------------- */
  PANELS.achievements = {
    build() {
      const V = U.achView;
      const tabs = '<div class="subtabs">' + [['list', '🏆 Achievements'], ['stats', '📈 Statistics']].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="achView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      return tabs + (V === 'stats' ? PANELS.achievements.statsHTML() : PANELS.achievements.list());
    },
    statsHTML() {
      const st = MD.state, S = st.stats, SX = MD.statistics, D = MD.data;
      const kv = rows => '<dl class="kv">' + rows.filter(Boolean).map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl>';
      const card = (title, body) => '<div class="card"><div class="card-head"><h2>' + title + '</h2></div>' + body + '</div>';
      const b = S.bestHit, en = b.enemy && D.enemies[b.enemy];
      const general = card('General', kv([['Playtime', MD.fmtTime(st.meta.playtime)], ['Started', new Date(st.meta.created).toLocaleDateString()], ['Enemies defeated', fmt(S.kills)], ['Bosses defeated', fmt(S.bossKills)],
        ['Defeats', fmt(S.deaths)], ['Absorptions', fmt(S.absorbs)], ['Skills cast', fmt(S.spellCasts || 0)], ['Critical hits', fmt(S.crits)], ['Lucky saves', fmt(S.luckSaves || 0)], ['Jackpots', fmt(S.luckJackpots || 0)], ['Raids cleared', fmt(S.raidClears)],
        ['Essence earned', fmt(S.essenceEarned)], ['Reincarnations', fmt(st.prestige.count)], ['Souls earned', fmt(st.prestige.totalSouls || 0)],
        (st.army.done || st.tourism.visitors || st.labyrinth.adventurers || st.caravans.trips) ? ['Tempest', [st.caravans.trips ? fmt(st.caravans.trips) + ' caravan trips' : '', st.army.done ? fmt(st.army.done) + ' army missions (' + fmt(st.army.routed) + ' routed)' : '', st.tourism.visitors >= 1 ? fmt(st.tourism.visitors) + ' visitors' : '', st.labyrinth.adventurers >= 1 ? fmt(st.labyrinth.adventurers) + ' adventurers' : ''].filter(Boolean).join(' · ')] : null,
        st.dragon.count ? ['Ascensions', fmt(st.dragon.count) + ' · ' + fmt(st.dragon.totalFactors) + ' Dragon Factors'] : null]));
      const dmax = Object.keys(st.dungeons.best).reduce((a, k) => Math.max(a, st.dungeons.best[k] || 0), 0);
      const records = card('Records', kv([['Biggest hit', b.dmg > 0 ? '<b>' + fmt(b.dmg) + '</b> with ' + esc(SX.sourceName(b.source)) + (en ? ' on ' + esc(en.name) : '') + (b.t ? '<br><span class="dim">' + esc(new Date(b.t).toLocaleString()) + '</span>' : '') : '<span class="dim">tracked from v1.51.0 on</span>'],
        ['Infinite Tower', 'floor ' + fmt(st.tower.best)], st.rift.runs ? ['Multiverse Rift', 'floor ' + fmt(st.rift.bestEver) + ' (best week) · ' + fmt(st.rift.totalShards) + ' shards earned · ' + fmt(st.rift.runs) + ' runs'] : null, ['Deepest dungeon floor', dmax ? 'floor ' + fmt(dmax) : '—'], ['Holy Grail War titles', fmt(st.grailWar.titles || 0)],
        st.tourism.tournaments ? ['Martial Arts Tournaments', fmt(st.tourism.tournaments) + ' entered · ' + fmt(st.tourism.wins) + ' rounds won · ' + fmt(st.tourism.champions) + ' titles'] : null,
        ['Loops solved', fmt(st.loops.solved || 0)], ['Highest player level', fmt(Math.max(st.player.level, (st.prestige.best && st.prestige.best.level) || 0))],
        ['Achievements', Object.keys(st.achievements.done).length + ' / ' + Object.keys(D.achievements).length]]));
      const pr = SX.perRealm(), kmax = Math.max(1, ...pr.map(r => r.kills));
      const realms = card('By realm', pr.length ? '<div class="stat-table"><div class="st-h"><span>Realm</span><span>Defeated</span><span></span><span>Time played</span></div>' + pr.map(r => '<div class="st-r"><span>' + esc(r.name) + '</span><b>' + fmt(r.kills) + '</b><span class="dps-bar"><i style="width:' + (100 * r.kills / kmax).toFixed(1) + '%"></i></span><span class="dim">' + (r.time ? MD.fmtTime(r.time) : '—') + '</span></div>').join('') + '</div><p class="dim" style="font-size:12px;margin:6px 0 0">Time counts live play since v1.51.0 (not offline time).</p>' : '<p class="dim">Nothing yet.</p>');
      const list = (arr, unit) => arr.length ? '<ol class="stat-list">' + arr.map(x => '<li><span>' + esc(x.name) + '</span><b>' + fmt(x.n) + '</b>' + unit + '</li>').join('') + '</ol>' : '<p class="dim">Nothing yet.</p>';
      const hunted = card('Most hunted', list(SX.top(S.killsBy, 10), ''));
      const deadly = card('Deadliest enemies', list(SX.top(S.deathsBy, 10), '') + (Object.keys(S.deathsBy).length ? '' : '<p class="dim" style="font-size:12px">Defeats are tracked by enemy from v1.51.0 on.</p>'));
      const NC = MD.codes, ch = Object.keys(D.codes).filter(NC.isChallenge), cb = (st.challenge && st.challenge.bosses) || {};
      const codes = card('Codes & challenges', kv([['Fun codes found', NC.count() - ch.filter(NC.redeemed).length + ' / ' + (Object.keys(D.codes).length - ch.length)], ['Challenges found', ch.filter(NC.redeemed).length + ' / ' + ch.length], ['Lore secrets', NC.loreCount() + ' / ' + Object.keys(D.loreCodes).length]].concat(
        ch.filter(id => NC.redeemed(id)).map(id => [D.codes[id].icon + ' ' + esc(D.codes[id].name), fmt(cb[id] || 0) + ' bosses' + (NC.on(id) ? ' <span class="chip bad">on</span>' : '')]))));
      return '<div class="grid grid-2">' + general + records + '</div><div class="grid grid-2" style="margin-top:14px">' + realms + '<div class="stack">' + hunted + deadly + '</div></div><div class="grid grid-2" style="margin-top:14px">' + codes + '</div>';
    },
    list() {
      const AC = MD.achievements, st = MD.state, pts = AC.points(), tot = AC.totalPoints(), done = Object.keys(st.achievements.done).length, all = Object.keys(MD.data.achievements).length;
      const titles = AC.titles();
      const sel = '<select class="btn" data-change="setTitle" aria-label="Title"><option value="">— no title —</option>' + titles.map(id => '<option value="' + id + '"' + (st.achievements.title === id ? ' selected' : '') + '>' + esc(MD.data.achievements[id].title) + '</option>').join('') + '</select>';
      const cats = Object.keys(MD.data.achievementCats).map(c => {
        const list = Object.keys(MD.data.achievements).filter(id => MD.data.achievements[id].cat === c);
        const cards = list.map(id => {
          const a = MD.data.achievements[id], has = AC.has(id), hide = a.secret && !has;
          let prog = ''; if (!has && !hide && a.progress) { try { const [h, n] = a.progress(st); prog = '<div class="bar xp" style="margin-top:4px"><i style="width:' + (100 * h / n).toFixed(0) + '%"></i></div><div class="ds">' + fmt(h) + ' / ' + fmt(n) + '</div>'; } catch (e) { prog = ''; } }
          return '<div class="ach' + (has ? ' done' : '') + '"><div class="ic">' + (has ? '🏆' : hide ? '❔' : '🏅') + '</div><div style="min-width:0;flex:1"><div class="nm">' + (hide ? '???' : esc(a.name)) + '</div><div class="ds">' + (hide ? 'A secret. Keep exploring.' : esc(a.desc)) + (a.title && !hide ? ' <span class="c-essence">Title: “' + esc(a.title) + '”</span>' : '') + '</div>' + prog +
            (has ? '<div class="ds dim">Earned ' + new Date(st.achievements.done[id]).toLocaleDateString() + '</div>' : '') + '</div><div class="pts">' + a.pts + ' pts</div></div>';
        }).join('');
        return '<div class="section-title"><h2>' + esc(MD.data.achievementCats[c]) + '</h2><span class="dim">' + list.filter(id => AC.has(id)).length + ' / ' + list.length + '</span></div><div class="ach-grid">' + cards + '</div>';
      }).join('');
      return '<div class="card"><div class="card-head"><h2>🏆 Achievements</h2><span class="kicker">' + done + ' / ' + all + ' · ' + pts + ' / ' + tot + ' points</span></div>' +
        '<p class="muted" style="font-size:13px">Every 10 points: +1% Essence and +1% damage, permanently (now +' + Math.floor(pts / 10) + '%). Achievements survive reincarnation.' + (st.flags.adminUsed ? ' <span class="c-warn">This save has used admin mode.</span>' : '') + '</p>' +
        '<label class="row" style="gap:10px"><span>Title shown next to your name:</span>' + (titles.length ? sel : '<span class="dim">earn an achievement with a title first</span>') + '</label></div>' + cats;
    }
  };

  /* ---------------- Tempest: town and named allies ---------------- */
  PANELS.tempest = {
    effText(tastes, mult) {
      const e = MD.kitchen.effects(tastes, mult), T = MD.data.tastes, parts = [];
      for (const t in T) { const d = T[t]; if (!d.stat || e[d.stat] == null) continue; const v = e[d.stat];
        parts.push((v >= 0 ? '+' : '−') + (d.fmt === 'pct' ? MD.fmtPct(Math.abs(v)) : Math.round(Math.abs(v) * 10) / 10) + ' ' + d.text); }
      return parts.join(', ') || 'nothing at all';
    },
    cvOrder() {
      const CV = MD.caravans, o = U.caravan, routes = CV.routes(), goods = CV.goods().filter(it => MD.resources.itemCount(it) > 0);
      if (!o.dest || routes.indexOf(o.dest) < 0) o.dest = routes[routes.length - 1] || null;
      if (!o.cargo || goods.indexOf(o.cargo) < 0) o.cargo = goods[0] || null;
      if (o.escort && CV.escortsFree().indexOf(o.escort) < 0) o.escort = '';
      const cap = CV.capacity(o.escort), have = o.cargo ? MD.resources.itemCount(o.cargo) : 0;
      if (!o.qty) o.qty = Math.min(cap, have);
      return { dest: o.dest, cargo: o.cargo, qty: Math.min(o.qty, cap, have), ret: o.ret || null, escort: o.escort || null };
    },
    caravans() {
      const CV = MD.caravans, st = MD.state.caravans, R = MD.data.caravanRoutes, I = MD.data.items, G = MD.data.tradeGoods;
      const head = '<div class="section-title"><h2>🐎 Trade Caravans</h2><span class="dim">' + (CV.unlocked() ? st.list.length + '/' + CV.slots() + ' on the road · ' + st.trips + ' trips · earned ◆ ' + fmt(st.earned) : 'needs the Market District') + '</span></div>';
      if (!CV.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>Market District</b> and Tempest\'s merchants will start sending caravans to the realms you have reached.</p></div>';
      const o = PANELS.tempest.cvOrder(), goods = CV.goods(), sortBy = U.caravan.sort || 'route';
      // Markets sorted as the player chose: route order, best sell price for the cargo, cheapest buy price, or most return goods per unit
      const key = { sell: r => -CV.price(o.cargo, r), buy: r => o.ret ? CV.price(o.ret, r) : 0, rate: r => o.ret ? -CV.rate(o.cargo, o.ret, r, o.escort) : 0 }[sortBy];
      const routes = key && o.cargo ? CV.routes().slice().sort((a, b) => key(a) - key(b)) : CV.routes();
      const sel = (ch, cur, opts) => '<select class="btn" data-change="' + ch + '">' + opts.map(x => '<option value="' + x[0] + '"' + (String(cur || '') === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
      const fmtRate = x => x >= 100 ? fmt(x) : x >= 1 ? x.toFixed(2) : x > 0 ? '1/' + fmt(1 / x, 1) : '0';
      const arrow = t => t > 0 ? '<span class="c-good">▲</span>' : t < 0 ? '<span class="c-warn">▼</span>' : '<span class="dim">→</span>';
      const form = !o.cargo ? '<p class="dim">You have no tradable goods yet — materials from the realms you have reached.</p>' :
        '<div class="cv-form"><label>Route' + sel('cvDest', o.dest, routes.map(r => [r, R[r].icon + ' ' + R[r].name + ' (' + MD.data.realms[r].name + ')'])) + '</label>' +
        '<label>Cargo' + sel('cvCargo', o.cargo, goods.filter(it => MD.resources.itemCount(it) > 0).map(it => [it, I[it].icon + ' ' + I[it].name + ' (have ' + fmt(MD.resources.itemCount(it)) + ')'])) + '</label>' +
        '<label>Amount <span class="row" style="gap:4px"><input class="btn" type="number" min="1" data-change="cvQty" value="' + o.qty + '" style="width:110px;text-align:left"><button class="btn sm ghost" data-action="cvMax">Max</button></span></label>' +
        '<label>Bring back' + sel('cvRet', o.ret || '', [['', '◆ Essence']].concat(goods.map(it => [it, I[it].icon + ' ' + I[it].name]))) + '</label>' +
        '<label>Escort' + sel('cvEscort', o.escort || '', [['', '— none —']].concat(CV.escortsFree().map(a => [a, MD.data.allies[a].icon + ' ' + MD.data.allies[a].name]))) + '</label></div>' +
        (o.escort ? '<div class="dim" style="font-size:12.5px">' + esc(MD.data.allies[o.escort].name) + ' ' + esc(MD.data.escorts[o.escort].text) + '.</div>' : '') +
        (o.dest ? (() => { const unit = CV.price(o.cargo, o.dest), est = o.qty * unit * CV.saleMult(o.escort), ret = o.ret ? Math.floor(est / CV.price(o.ret, o.dest)) : 0;
          return '<div class="cv-est">' + o.qty + '× ' + esc(I[o.cargo].name) + ' sell for about <b>◆ ' + fmt(est) + '</b> in ' + esc(R[o.dest].name) + ' at today\'s prices' + (o.ret ? ' → about <b>' + fmt(ret) + '× ' + esc(I[o.ret].name) + '</b>' + (est - ret * CV.price(o.ret, o.dest) > 1 ? ' and ◆ ' + fmt(est - ret * CV.price(o.ret, o.dest)) + ' change' : '') + ' (exchange rate: 1 ' + esc(I[o.cargo].name) + ' ≈ ' + fmtRate(CV.rate(o.cargo, o.ret, o.dest, o.escort)) + ' ' + esc(I[o.ret].name) + ')' : '') + '. Trip ' + MD.fmtTime(CV.duration(o.dest, o.escort) / 1000) + ' · ambush risk ' + Math.round(CV.risk(o.dest, o.escort) * 100) + '% · capacity ' + CV.capacity(o.escort) + '.</div>'; })() : '') +
        '<button class="btn primary" data-action="cvSend" data-can="cvSend">Send caravan</button>';
      // price board for the chosen cargo (and return good) across routes
      const sortChip = (v, label) => '<button class="chip-btn' + (sortBy === v ? ' on' : '') + '" data-action="cvSort" data-v="' + v + '">' + label + '</button>';
      const sorter = o.cargo ? '<div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:6px"><span class="dim" style="font-size:12px">Sort markets:</span>' + sortChip('route', 'Route') + sortChip('sell', 'Best sell price') +
        (o.ret ? sortChip('buy', 'Cheapest buy price') + sortChip('rate', 'Best exchange rate') : '') + '</div>' : '';
      const board = o.cargo ? sorter + '<table class="cv-board"><tr><th>Market</th><th>' + I[o.cargo].icon + ' sell</th>' + (o.ret ? '<th>' + I[o.ret].icon + ' buy</th>' : '') + '</tr>' + routes.map(r => '<tr data-action="cvPick" data-id="' + r + '" style="cursor:pointer" title="Send the caravan here"' + (r === o.dest ? ' class="on"' : '') + '><td>' + R[r].icon + ' ' + esc(R[r].name) + (G[o.cargo].realm === r ? ' <span class="dim">(home)</span>' : '') + '</td><td>◆ ' + fmt(CV.price(o.cargo, r)) + ' ' + arrow(CV.trend(o.cargo, r)) + '</td>' + (o.ret ? '<td>◆ ' + fmt(CV.price(o.ret, r)) + ' ' + arrow(CV.trend(o.ret, r)) + '</td>' : '') + '</tr>').join('') + '</table><p class="dim" style="font-size:12px;margin:4px 0 0">Per unit, now (▲▼ = next hour). Goods are cheapest at home and dearer the further they travel; prices drift every hour. A caravan sells at the price when it arrives.</p>' : '';
      const active = st.list.map(c => '<div class="cv-trip"><div>' + R[c.dest].icon + ' <b>' + esc(R[c.dest].name) + '</b> · ' + c.qty + '× ' + I[c.cargo].icon + (c.ret ? ' → ' + I[c.ret].icon : '') + (c.escort ? ' · ' + MD.data.allies[c.escort].icon : '') + ' <span class="dim" data-k="cv_' + c.id + '"></span></div><div class="bar xp"><i data-k="cvb_' + c.id + '"></i></div></div>').join('');
      const log = st.log.slice(0, 5).map(e => '<li>' + R[e.dest].icon + ' ' + e.qty + '× ' + I[e.cargo].icon + ' → ' + (e.bought ? e.bought + '× ' + I[e.ret].icon + ' ' : '') + (e.essence > 1 ? '◆ ' + fmt(e.essence) : '') + (e.ambushed ? ' <span class="c-warn">ambushed</span>' : '') + (e.haggled ? ' <span class="c-good">haggled</span>' : '') + '</li>').join('');
      return head + '<div class="card"><div class="grid grid-2"><div>' + form + '</div><div>' + board + '</div></div>' +
        (active ? '<div class="kicker" style="margin-top:12px">On the road</div>' + active : '') + (log ? '<div class="kicker" style="margin-top:12px">Recent trips</div><ul class="fx">' + log + '</ul>' : '') + '</div>';
    },
    senshi() {
      const SE = MD.senshi, st = MD.state.senshi, cfg = MD.data.senshiConfig, E = MD.data.enemies, T = MD.data.tastes;
      const head = '<div class="section-title"><h2>🍲 Senshi\'s Pot</h2><span class="dim">monsters you defeat in the dungeon become meals</span></div>';
      if (!SE.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Somewhere there is a dwarf who has cooked in a dungeon for ten years. Find his world and he will feed you.</p></div>';
      const m = SE.meal(), fx = m ? modText(MD.kitchen.effects(m.tastes, m.mult)).join(', ') : '';
      const top = Object.keys(st.eaten).sort((a, b) => st.eaten[b] - st.eaten[a]).slice(0, 4).map(id => (E[id] ? E[id].icon + ' ' + esc(E[id].name) : id) + ' ×' + st.eaten[id] + (E[id] && T[E[id].taste] ? ' <span class="dim">(' + T[E[id].taste].name + ')</span>' : '')).join(' · ');
      return head + '<div class="card">' + (m ? '<div class="row between"><div><b>' + esc(m.name) + '</b><div class="dim" style="font-size:12px">' + fx + '</div></div><span class="mono" data-until="' + m.until + '">' + MD.fmtTime(Math.max(0, m.until - Date.now()) / 1000) + '</span></div>'
          : '<p style="margin:0">' + (MD.realms.has('dungeonHunger') ? '<b class="c-warn">Hungry</b> — −' + Math.round(100 * cfg.hunger) + '% damage in this realm until Senshi serves a meal.' : '<span class="dim">No meal right now.</span>') + '</p>') +
        '<div class="bar" style="margin:10px 0 6px"><i style="width:' + Math.round(100 * st.wins / cfg.winsPerMeal) + '%"></i></div>' +
        '<div class="dim" style="font-size:12px">In the pot: ' + st.wins + ' / ' + cfg.winsPerMeal + ' monsters' + (top ? ' — ' + top : '') + '. The one you ate most counts double. Meals last ' + Math.round(cfg.duration / 60) + ' minutes and work in every realm; meal power ×' + SE.mult().toFixed(2) + '. ' + st.meals + ' meals so far.</div></div>';
    },
    shadows() {
      const SH = MD.shadows, st = MD.state.shadows, N = MD.data.namedShadows, cfg = MD.data.shadowConfig;
      const head = '<div class="section-title"><h2>🌑 Shadow Army</h2><span class="dim">"Arise." · fights beside you in every realm</span></div>';
      if (!SH.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Somewhere, a Hunter learned to command the dead. Reach his world and the fallen may kneel to you too.</p></div>';
      const mine = SH.named();
      const named = Object.keys(N).filter(id => !N[id].monarch || SH.monarch()).map(id => { const n = N[id], own = mine.includes(id), src = n.from && MD.data.enemies[n.from];
        const met = src && ((MD.state.stats.killsBy[n.from] || 0) > 0 || MD.sage.analysis(n.from) > 0), rk = SH.rank(id), top = SH.maxRank(id);
        const f = 1 + cfg.rankMods * SH.promotions(id), mods = {}; for (const k in n.mods) mods[k] = n.mods[k] * f;
        const promo = own && rk < top ? '<div class="row" style="margin-top:6px"><button class="btn sm" data-action="shadowPromote" data-id="' + id + '" data-can="shadowPromote:' + id + '" data-tip="' + esc('Promote to ' + MD.data.shadowRanks[rk + 1] + ': strikes +' + Math.round(cfg.rankMult * 100) + '%, bonuses +' + Math.round(cfg.rankMods * 100) + '% (of their base). Highest rank for ' + n.name + ': ' + MD.data.shadowRanks[top] + '.') + '">Promote · 🌑 ' + SH.rankCost(id) + '</button></div>'
          : own ? '<div class="dim" style="font-size:12px;margin-top:4px">Highest rank reached.</div>' : '';
        return '<div class="pup' + (own ? ' on' : '') + '"><div class="row between"><b>' + n.icon + ' ' + (own ? esc(n.name) : '???') + '</b><span class="chip' + (rk >= 5 ? ' weak' : '') + '">' + MD.data.shadowRanks[rk] + '</span></div>' +
          '<div class="ds" style="font-size:12px;margin-top:4px">' + (own ? esc(n.desc) + '<br><span class="dim">Strikes for ×' + (SH.strikeMult(id) * SH.power()).toFixed(1) + ' every ' + n.cd + ' s · ' + modText(mods).join(', ') + '</span>'
            : '<span class="dim">Rises from ' + (met ? esc(src.name) : 'a foe you have not met') + ' — ' + cfg.tries + ' tries of ' + Math.round(100 * cfg.namedChance) + '% per defeat.</span>') + '</div>' + promo + '</div>'; }).join('');
      return head + '<div class="card"><div class="row between"><div><b>' + SH.soldiers() + ' / ' + SH.cap() + '</b> shadow soldiers <span class="dim">· volley ×' + SH.volleyMult().toFixed(2) + ' ATK every ' + cfg.army.cd + ' s · power ×' + SH.power().toFixed(2) + '</span></div><span class="dim">' + fmt(st.extracted) + ' shadows extracted</span></div>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 10px">In Solo Leveling\'s realm, every defeated enemy has a ' + Math.round(100 * cfg.soldierChance) + '% chance to rise as a soldier (not in the Tower). More room: the Shadow Legion upgrade. Shadows are bound to your soul — reincarnation keeps them.</p>' +
        '<div class="pup-grid">' + named + '</div></div>';
    },
    pups() {
      const PU = MD.pups, st = MD.state.pups, cfg = MD.data.pupConfig, T = MD.data.pupTraits;
      const head = '<div class="section-title"><h2>🐺 Ranga\'s Pups</h2><span class="dim">breed tempest wolves · up to ' + PU.packSize() + ' run with you</span></div>';
      if (!PU.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Name <b>Ranga</b> and he will want a family. Wolves of Tempest grow up fast — and they take after their parents.</p></div>';
      const chip = t => '<span class="chip pup-trait' + (T[t].rare ? ' weak' : '') + '" data-tip="' + esc(T[t].text + ': ' + modText(T[t].mods).join(', ') + ' (at level 1)') + '">' + T[t].icon + ' ' + esc(T[t].name) + '</span>';
      const pups = st.list.map(p => { const inP = PU.inPack(p.id), busy = st.litter && (st.litter.a === p.id || st.litter.b === p.id);
        return '<div class="pup' + (inP ? ' on' : '') + '"><div class="row between"><b>' + esc(p.name) + '</b><span class="dim mono">Lv ' + p.level + (p.level < cfg.maxLevel ? ' · ' + Math.floor(p.xp) + '/' + PU.xpToLevel(p.level) : ' · grown') + ' · gen ' + p.gen + '</span></div>' +
          '<div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + p.traits.map(chip).join('') + '</div>' +
          '<div class="row" style="gap:6px"><button class="btn sm' + (inP ? ' on' : '') + '" data-action="pupPack" data-id="' + p.id + '"' + (!inP && st.pack.length >= PU.packSize() ? ' disabled data-tip="The pack is full (' + PU.packSize() + ')."' : '') + '>' + (inP ? 'In the pack · leave' : 'Take along') + '</button>' +
          '<button class="btn sm ghost" data-action="pupRelease" data-id="' + p.id + '"' + (busy ? ' disabled data-tip="Expecting a litter."' : '') + '>Release</button></div></div>'; }).join('') || '<p class="muted" style="margin:0">No pups yet — pair Ranga with a wolf of his pack for the first litter.</p>';
      const sel = U.pupSel || (U.pupSel = { a: 0, b: st.list.length ? '' : -1 }), opt = cur => '<option value="0"' + (+cur === 0 && cur !== '' ? ' selected' : '') + '>🐺 Ranga (' + MD.data.pupFounder.traits.map(t => T[t].name).join(', ') + ')</option>' +
        '<option value="-1"' + (+cur === -1 && cur !== '' ? ' selected' : '') + '>🐾 ' + esc(MD.data.pupPackWolf.short) + ' (' + MD.data.pupPackWolf.traits.map(t => T[t].name).join(', ') + ')</option>' + st.list.map(p => '<option value="' + p.id + '"' + (+cur === p.id ? ' selected' : '') + '>' + esc(p.name) + ' (' + p.traits.map(t => T[t].name).join(', ') + ')</option>').join('');
      const c = PU.cost(), L = st.litter;
      const breed = L ? '<p style="margin:0">🐾 ' + esc(PU.parentName(L.a)) + ' × ' + esc(PU.parentName(L.b)) + ': the litter arrives in <b class="mono" data-until="' + L.end + '">' + MD.fmtTime(Math.max(0, L.end - Date.now()) / 1000) + '</b>.</p>'
        : '<div class="row" style="gap:6px;flex-wrap:wrap"><select class="btn" data-change="pupA">' + opt(sel.a) + '</select><span>×</span><select class="btn" data-change="pupB"><option value="">— pick a partner —</option>' + opt(sel.b) + '</select>' +
          '<button class="btn primary" data-action="pupBreed" data-can="pupBreed">Breed · ◆ ' + fmt(c.essence) + ' · 🦷 ' + c.wolfFang + '</button></div>' +
          '<p class="dim" style="font-size:12px;margin:6px 0 0">' + cfg.litter[0] + '–' + cfg.litter[1] + ' pups in ' + cfg.breedMin + ' min (real time, offline too). Each parent trait passes on ' + Math.round(cfg.inherit * 100) + '% of the time; ' + Math.round(cfg.mutate * 100) + '% chance of a new one (Alpha and Star Wolf only this way). Kennel ' + st.list.length + '/' + cfg.kennel + '.</p>';
      return head + '<div class="card"><div class="grid grid-2"><div><div class="kicker">Breeding</div>' + breed +
        '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Pack pups add their traits (+' + Math.round(cfg.perLevel * 100) + '% per level, max ' + cfg.maxLevel + ') and bite every ' + cfg.bite.cd + ' s in every fight — raids, dungeons and the Tower too. Only pups in the pack grow. They stay through reincarnation.</p></div>' +
        '<div><div class="kicker">Kennel · pack ' + st.pack.length + '/' + PU.packSize() + '</div><div class="pup-grid">' + pups + '</div></div></div></div>';
    },
    kitchen() {
      const KI = MD.kitchen, C = MD.data.kitchenConfig, T = MD.data.tastes, k = MD.state.kitchen;
      const head = '<div class="section-title"><h2>🍳 Shion\'s Kitchen</h2><span class="dim">' + (KI.chef() ? 'Unique Skill Chef: every meal turns out as she intends' : 'she insists on cooking for you') + '</span></div>';
      if (!KI.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Name <b>Shion</b> (she joins after the Orc Disaster) and she will cook for you. Whether that is a good thing is another matter.</p></div>';
      const m = KI.active();
      const meal = m ? '<div class="kitchen-meal' + (m.disaster && !m.devoured ? ' bad' : '') + '"><div class="kicker">Current meal · <span data-k="mealLeft"></span> left</div><b>' + esc(m.name) + '</b><div>' + PANELS.tempest.effText(m.tastes, m.mult) + '</div></div>'
        : '<div class="kitchen-meal empty"><div class="kicker">Current meal</div><span class="dim">Nothing. Your stomach is suspiciously safe.</span></div>';
      const avail = KI.ingredients().filter(id => MD.resources.itemCount(id) >= C.units);
      const sel = U.kitchen.sel.map(v => v && avail.indexOf(v) >= 0 ? v : null); U.kitchen.sel = sel;
      const opt = (i) => '<select class="btn" data-change="kitchenSel" data-i="' + i + '"><option value="">— ingredient ' + (i + 1) + ' —</option>' + avail.map(id => { const t = T[KI.tasteOf(id)];
        return '<option value="' + id + '"' + (sel[i] === id ? ' selected' : '') + '>' + t.icon + ' ' + esc(MD.data.items[id].name) + ' (' + t.name + ', have ' + fmt(MD.resources.itemCount(id)) + ')</option>'; }).join('') + '</select>';
      const full = sel.every(Boolean), d = full ? KI.dish(sel) : null, p = full ? KI.disasterChance(sel) : KI.disasterChance([]);
      const preview = full ? '<div>Dish: <b>' + esc(KI.dishName(d.tastes, d.cursed)) + '</b> · ' + PANELS.tempest.effText(d.tastes, d.mult) + ' for ' + C.mealMin + ' min' + (d.mult >= 1.5 && !d.cursed ? ' <span class="chip weak">focused ×' + C.focusMult + '</span>' : '') + '</div>'
        : '<div class="dim">Pick three ingredients (' + C.units + ' of each). Three of the same taste makes a focused dish (×' + C.focusMult + ').</div>';
      const risk = KI.chef() ? '<span class="chip weak">Chef: no disasters</span>' : '<span class="chip ' + (p > 0.35 ? 'bad' : '') + '" data-tip="Goes down with every meal Shion cooks' + (MD.tempest.named('shuna') ? ' and Shuna helps' : '; Shuna would help') + '. Cursed ingredients make it riskier but stronger.">Disaster chance ' + Math.round(p * 100) + '%</span>' +
        (KI.gluttony() ? ' <span class="chip weak" data-tip="A disaster still feeds you half the power instead of hurting you.">Gluttony devours disasters</span>' : ' <span class="chip" data-tip="Gluttony (Predator\'s evolution) would devour failed meals.">A failed meal is a debuff for ' + C.debuffMin + ' min</span>');
      const legend = Object.keys(T).map(t => '<span class="chip" data-tip="' + esc(T[t].text) + '">' + T[t].icon + ' ' + T[t].name + (T[t].stat ? ' · ' + (T[t].fmt === 'pct' ? '+' + MD.fmtPct(T[t].per) : '+' + T[t].per) + ' ' + T[t].text : '') + '</span>').join(' ');
      return head + '<div class="card kitchen"><div class="grid grid-2"><div>' + meal +
        '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Meals cooked ' + k.cooked + ' · disasters ' + k.disasters + ' · dishes in the cookbook ' + Object.keys(k.book).length + (KI.chef() ? '' : ' · Chef awakens after ' + C.chefAt + ' meals') + '</p>' +
        '<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:8px">' + legend + '</div></div>' +
        '<div><div class="kitchen-sel">' + opt(0) + opt(1) + opt(2) + '</div>' + preview + '<div class="row" style="gap:6px;margin:8px 0;flex-wrap:wrap">' + risk + '</div>' +
        '<button class="btn primary" data-action="cook" data-can="cook">Let Shion cook' + (m ? ' (replaces your meal)' : '') + '</button>' +
        (avail.length < 1 ? '<p class="dim" style="font-size:12.5px">You need ' + C.units + ' of a cookable material — most realm materials qualify.</p>' : '') + '</div></div></div>';
    },
    live(k) {
      if (U.tpView === 'trade') for (const c of MD.state.caravans.list) { const kt = k['cv_' + c.id], kb = k['cvb_' + c.id]; if (!kt) { U.markDirty('tempest'); break; }
        const left = Math.max(0, c.end - Date.now()); const t = MD.fmtTime(left / 1000) + ' left'; if (kt.textContent !== t) kt.textContent = t; setW(kb, 1 - left / Math.max(1, c.end - c.start)); }
      if (k.mealLeft) { const m = MD.kitchen.active(); const t = m ? MD.fmtTime((m.until - Date.now()) / 1000) : '—'; if (k.mealLeft.textContent !== t) k.mealLeft.textContent = t; } },
    assistText(a, id) {
      const as = a.assist, bits = [];
      if (as.mult) bits.push(as.mult + '× ATK ' + (as.element ? MD.data.elements[as.element].name.toLowerCase() : 'physical') + ' damage' + (as.pierce ? ', ignores ' + MD.fmtPct(as.pierce) + ' armour' : ''));
      for (const sx of as.statuses || []) bits.push(MD.data.statuses[sx.id].name.toLowerCase() + ' ' + sx.dur + 's' + (sx.id === 'stun' ? ' (interrupts)' : ''));
      if (as.heal) bits.push('heals ' + MD.fmtPct(as.heal) + ' HP');
      if (as.cleanse) bits.push('removes poison, burn, fear and curse marks');
      if (as.evade) bits.push('blocks your next incoming attack');
      if (id && MD.tempest.evolved(id)) return MD.tempest.assistName(id) + ' every ' + (+MD.tempest.cdOf(id).toFixed(1)) + 's: ' + bits.join(', ') + ' (evolved ×' + MD.data.tempestConfig.evo.assist + ')';
      return as.name + ' every ' + as.cd + 's: ' + bits.join(', ');
    },
    /** Town view: every building at a glance (click a tile to jump to its card). */
    townMap() {
      const TP = MD.tempest, B = MD.data.buildings;
      const tiles = Object.keys(B).map(id => { const b = B[id], l = TP.level(id), open = l > 0 || TP.buildingOpen(id), post = MD.state.tempest.posts[id];
        const cls = !open ? ' locked' : !l ? ' empty' : l >= b.max ? ' max' : '';
        return '<button class="town-tile' + cls + '" data-action="tpFocus" data-id="' + id + '" data-tip="' + esc(b.name) + (l ? ' — ' + esc(b.text(l)) : open ? ' — not built yet' : ' — locked') + (post && TP.named(post) ? ' · ' + esc(MD.data.allies[post].name) + ' is posted here' : '') + '">' +
          '<span class="tt-icon">' + (open ? b.icon : '🔒') + '</span><span class="tt-name">' + esc(b.name) + '</span>' +
          '<span class="tt-pips">' + Array.from({ length: b.max }, (_, i) => '<i class="' + (i < l ? 'on' : '') + '"></i>').join('') + '</span>' +
          (post && TP.named(post) ? '<span class="tt-post">' + MD.data.allies[post].icon + '</span>' : '') + '</button>'; }).join('');
      const built = Object.keys(B).filter(id => TP.level(id) > 0).length, lv = Object.keys(B).reduce((a, id) => a + TP.level(id), 0);
      return '<div class="card"><div class="card-head"><h2>🗺 Tempest</h2><span class="kicker">' + built + '/' + Object.keys(B).length + ' buildings · ' + lv + ' levels · population ' + fmt(TP.population()) + '</span></div><div class="town-map">' + tiles + '</div></div>';
    },
    /** Diplomacy: the Embassy and treaties. */
    diplomacy() {
      const DP = MD.diplomacy, T = MD.data.treaties;
      if (!DP.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>🕊 Embassy</b> (Town) to receive envoys: sign treaties with Blumund, the Armed Nation of Dwargon and the Beast Kingdom of Eurazania for lasting bonuses. Testarossa, once named, is the Embassy\'s specialist.</p></div>';
      const f = DP.factor();
      return '<div class="card"><div class="card-head"><h2>🕊 Diplomacy</h2><span class="kicker">' + Object.keys(MD.state.diplomacy.treaties).length + '/' + Object.keys(T).length + ' treaties · bonuses ×' + f.toFixed(2) + '</span></div><p class="muted" style="font-size:13px;margin:0">A treaty is signed once and works while the Embassy stands. Its bonus grows 5% per Embassy level' + (MD.tempest.postMult('embassy') > 1 ? ' and with the envoy posted there' : ' — and with an envoy posted there (Testarossa ×' + MD.data.tempestConfig.postSpecialty + ')') + '.</p></div>' +
        '<div class="grid grid-cards" style="align-items:start">' + Object.keys(T).map(id => { const t = T[id], ok = DP.signed(id), why = DP.why(id);
          const fx = Object.keys(t.mods).map(k => { const L = MOD_LABELS[k]; return L ? L(t.mods[k] * f) : k; }).join(', ');
          return '<div class="card tp-ally' + (ok ? ' named' : why.length ? ' locked' : '') + '"><div class="row between"><h3>' + t.icon + ' ' + esc(t.name) + '</h3><span class="chip">' + (ok ? 'Treaty ✓' : why.length ? 'Locked' : 'Ready') + '</span></div><div class="dim" style="font-size:12px">' + esc(t.ruler) + '</div>' +
            '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(t.desc) + '</p><ul class="fx"><li>' + esc(fx) + '</li></ul>' +
            (ok ? '' : why.length ? '<ul class="reqs">' + t.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>'
              : '<button class="btn primary sm" data-action="dpSign" data-id="' + id + '" data-can="dpSign:' + id + '">Sign · ' + costText(DP.cost(id)) + '</button>') + '</div>'; }).join('') + '</div>';
    },
    /** Tourism and the Founder's Festival (Town subtab). */
    tourism() {
      const TO = MD.tourism, C = MD.data.tourismConfig, st = MD.state.tourism;
      if (!TO.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>♨ Hot Spring Inn</b> and Tempest opens to the world: visitors arrive every hour and spend Essence (offline too), and every ' + C.festival.periodH + ' hours the <b>Founder\'s Festival</b> brings crowds and a Martial Arts Tournament.</p></div>';
      const on = TO.festivalOn(), vph = TO.visitorsPerHour(), eph = TO.essencePerHour();
      const fr = TO.frontier();
      const tour = '<div class="card"><div class="card-head"><h2>♨ Tourism</h2><span class="kicker">' + fmt(st.visitors) + ' visitors · ◆ ' + fmt(st.earned) + ' earned</span></div>' +
        '<div class="ds">' + fmt(vph) + ' visitors an hour' + (on ? ' <span class="c-good">(festival ×' + C.festival.visitors + ')</span>' : '') + ' · ◆ ' + fmt(eph) + ' an hour</div>' +
        '<div class="dim" style="font-size:12px">A visitor spends ' + MD.fmtPct(C.spendShare) + ' of what a monster of ' + esc(fr.zone.name) + ' (' + esc(MD.data.realms[fr.realm].name) + ') is worth. More visitors: Hot Spring Inn, Restaurant Street, the Colosseum, Festival Fame.</div></div>';
      let fest;
      if (!on) fest = '<div class="card"><div class="card-head"><h2>🎆 The Founder\'s Festival</h2><span class="kicker">next in <span data-until="' + TO.nextStart() + '">' + MD.fmtTime((TO.nextStart() - Date.now()) / 1000) + '</span></span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">Every ' + C.festival.periodH + ' hours, for ' + C.festival.durationMin + ' minutes (the same for everyone): ×' + C.festival.visitors + ' visitors, +' + MD.fmtPct(C.festival.mods.essencePct) + ' Essence and +' + MD.fmtPct(C.festival.mods.xpPct) + ' XP everywhere, and the Martial Arts Tournament — one entry per festival.</p>' +
        (st.tournaments ? '<div class="ds dim">Tournaments: ' + st.tournaments + ' · rounds won ' + st.wins + ' · champions ' + st.champions + '</div>' : '') + '</div>';
      else {
        const cand = Object.keys(MD.state.tempest.allies).filter(id => MD.tempest.active(id));
        if (cand.indexOf(U.champion) < 0) U.champion = cand.slice().sort((a, b) => TO.chance(b, 0) - TO.chance(a, 0))[0] || '';
        const ch = U.champion, held = TO.held();
        fest = '<div class="card" style="border-color:var(--good)"><div class="card-head"><h2>🎆 The Founder\'s Festival!</h2><span class="kicker">ends in <span data-until="' + TO.endsAt() + '">' + MD.fmtTime((TO.endsAt() - Date.now()) / 1000) + '</span></span></div>' +
          '<p class="muted" style="font-size:13px;margin:0 0 6px">Crowds from every nation: ×' + C.festival.visitors + ' visitors, +' + MD.fmtPct(C.festival.mods.essencePct) + ' Essence and +' + MD.fmtPct(C.festival.mods.xpPct) + ' XP everywhere.</p>' +
          (held ? '<div class="ds">🏆 This festival\'s tournament is over' + (st.log[0] ? ': ' + esc(MD.data.allies[st.log[0].ally].name) + ' won ' + st.log[0].won + '/' + C.tournament.rounds + ' rounds' : '') + '. Come back for the next festival.</div>'
            : !cand.length ? '<div class="ds dim">Name an ally to send a champion to the Martial Arts Tournament.</div>'
            : '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="dim">Champion:</span><select class="btn sm" data-change="tourChamp">' + cand.map(id => '<option value="' + id + '"' + (id === ch ? ' selected' : '') + '>' + MD.data.allies[id].icon + ' ' + esc(MD.data.allies[id].name) + ' (Lv ' + MD.tempest.allyLevel(id) + ')</option>').join('') + '</select>' +
              '<button class="btn primary sm" data-action="tourHold" data-can="tourHold">🏆 Enter the tournament</button></div>' +
              '<div class="ds">Opponents: ' + TO.foes(ch).map((f, i) => '<span data-tip="' + esc(f.desc) + '">' + esc(f.name) + '</span> <span class="dim">(' + MD.fmtPct(TO.chance(ch, i)) + ')</span>').join(' → ') + '</div>' +
              '<div class="dim" style="font-size:12px">Medals per round won: ' + C.tournament.medals.join(' / ') + ', +' + C.tournament.champion + ' for the title. Odds grow with the ally\'s level, rank and evolution.</div>') + '</div>';
      }
      return tour + fest;
    },
    /** Ramiris' Labyrinth under Tempest: guardians, adventurers, masters. */
    labyrinth() {
      const LB = MD.labyrinth, C = MD.data.labyrinthConfig, st = MD.state.labyrinth, M = MD.data.labyrinthMasters, E = MD.data.enemies;
      if (!LB.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Ramiris wants to move her labyrinth under Tempest. Reach <b>floor 10</b> in any dungeon, then build the <b>🌀 Labyrinth Gate</b> (Town): place fully analysed monsters as floor guardians, and adventurers will pay to delve — offline too. Labyrinth Masters join later.</p></div>';
      const cands = LB.candidates().sort((a, b) => LB.guardianBonus(b) - LB.guardianBonus(a));
      const head = '<div class="card"><div class="card-head"><h2>🌀 Ramiris\' Labyrinth</h2><span class="kicker">' + fmt(st.adventurers) + ' adventurers · ◆ ' + fmt(st.earned) + ' earned</span></div>' +
        '<div class="ds">' + fmt(LB.adventurersPerHour()) + ' adventurers an hour' + (MD.tourism.festivalOn() ? ' <span class="c-good">(festival ×' + C.festival + ')</span>' : '') + ' · ◆ ' + fmt(LB.essencePerHour()) + ' an hour · guardians and masters +' + MD.fmtPct(LB.bonus()) + '</div>' +
        '<p class="dim" style="font-size:12px;margin:4px 0 0">Nobody really dies in here — Ramiris revives the ones who fall, and they pay to try again. A guardian adds ' + MD.fmtPct(C.guardianBase) + ' + ' + MD.fmtPct(C.guardianPerStep) + ' per realm step of its home (bosses ×' + C.bossFactor + '); every master +' + MD.fmtPct(C.masterBonus) + '. Only fully analysed monsters can guard a floor.</p></div>';
      const floors = '<div class="section-title"><h2>Floors</h2><span class="dim">one guardian per floor · more floors with the Gate</span></div><div class="grid grid-cards" style="align-items:start">' +
        Array.from({ length: LB.level() }, (_, i) => { const g = E[st.floors[i]] ? st.floors[i] : '';
          const opts = '<option value="">— empty —</option>' + (g ? '<option value="' + g + '" selected>' + E[g].icon + ' ' + esc(E[g].name) + '</option>' : '') + cands.map(id => '<option value="' + id + '">' + E[id].icon + ' ' + esc(E[id].name) + ' (+' + MD.fmtPct(LB.guardianBonus(id)) + ')</option>').join('');
          return '<div class="card"><div class="row between"><h3>Floor ' + (i + 1) + '</h3>' + (g ? '<span class="chip">+' + MD.fmtPct(LB.guardianBonus(g)) + '</span>' : '<span class="chip weak">empty</span>') + '</div>' +
            '<select class="btn sm" style="margin-top:6px;max-width:100%" data-change="lbFloor" data-f="' + i + '">' + opts + '</select></div>'; }).join('') + '</div>';
      const masters = '<div class="section-title"><h2>Labyrinth Masters</h2></div><div class="grid grid-cards" style="align-items:start">' + Object.keys(M).map(id => { const m = M[id], has = LB.master(id), why = LB.masterWhy(id);
        const fx = Object.keys(m.mods).map(k => { const f = MOD_LABELS[k]; return f ? f(m.mods[k]) : k; }).join(', ');
        return '<div class="card tp-ally' + (has ? ' named' : why.length ? ' locked' : '') + '"><div class="row between"><h3>' + (has || !why.length ? m.icon + ' ' + esc(m.name) : '❔ ???') + '</h3><span class="chip">' + (has ? 'Master' : why.length ? 'Locked' : 'Ready') + '</span></div>' +
          (has || !why.length ? '<div class="dim" style="font-size:12px">' + esc(m.title) + '</div><p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(m.desc) + '</p>' : '') +
          '<ul class="fx"><li>' + esc(fx) + ', +' + MD.fmtPct(C.masterBonus) + ' adventurers</li></ul>' +
          (has ? '' : why.length ? '<ul class="reqs">' + m.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>'
            : '<button class="btn primary sm" data-action="lbRecruit" data-id="' + id + '" data-can="lbRecruit:' + id + '">Invite · ◆ ' + fmt(m.cost) + '</button>') + '</div>'; }).join('') + '</div>';
      return head + floors + masters;
    },
    /** Tempest Army: missions to other realms. */
    army() {
      const AR = MD.army, C = MD.data.armyConfig, UN = MD.data.armyUnits, st = MD.state.army, o = U.army;
      if (!AR.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>🏯 Barracks</b> (Town) and the Federation\'s army can march: name a commander and their corps takes timed missions to the realms you have reached, bringing back Essence and the monsters\' materials — offline too.</p></div>';
      const free = Object.keys(UN).filter(id => AR.ready(id) && !AR.busy(id)), targets = AR.targets();
      if (o.unit && free.indexOf(o.unit) < 0) o.unit = '';
      if (!o.unit && free.length) o.unit = free[0];
      if (!o.realm || targets.indexOf(o.realm) < 0) o.realm = MD.state.realm.current && targets.indexOf(MD.state.realm.current) >= 0 ? MD.state.realm.current : targets[0];
      let plan = '';
      if (o.unit && o.realm) {
        const rk = AR.risk(o.unit, o.realm, o.hours), h = AR.haul(o.unit, o.realm, o.hours), z = AR.zoneOf(o.realm);
        const its = Object.keys(h.items).filter(k => h.items[k] >= 1 && MD.data.items[k]).sort((a, b) => h.items[b] - h.items[a]).slice(0, 5).map(k => MD.data.items[k].icon + ' ~' + fmt(Math.floor(h.items[k])) + ' ' + esc(MD.data.items[k].name)).join(', ');
        plan = '<div class="ds" style="margin-top:8px">Fights in <b>' + esc(z.name) + '</b> · expected ◆ ' + fmt(h.essence) + (its ? ', ' + its : '') + '</div>' +
          '<div class="ds">Risk of a rout: <span class="' + (rk > 0.3 ? 'c-bad' : rk > 0.1 ? 'c-warn' : 'c-good') + '">' + MD.fmtPct(rk) + '</span> <span class="dim">(a routed corps brings back ' + MD.fmtPct(C.routKeep) + ')</span></div>';
      }
      const form = '<div class="card"><div class="card-head"><h2>⚔ Missions</h2><span class="kicker">' + st.missions.length + '/' + AR.slots() + ' marching · ' + st.done + ' returned' + (st.routed ? ' · ' + st.routed + ' routed' : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0 0 8px">A corps clears the furthest zone you have opened in a realm and brings back ' + MD.fmtPct(C.essenceShare) + ' of the Essence and some of the materials. Beyond a corps\' reach (realm steps it can handle) the risk of a rout grows; levels and an evolved commander extend it.</p>' +
        (free.length ? '<div class="row" style="gap:8px;flex-wrap:wrap"><select class="btn sm" data-change="armyUnit">' + free.map(id => '<option value="' + id + '"' + (o.unit === id ? ' selected' : '') + '>' + UN[id].icon + ' ' + esc(UN[id].name) + ' (Lv ' + AR.level(id) + ')</option>').join('') + '</select>' +
          '<select class="btn sm" data-change="armyRealm">' + targets.map(r => '<option value="' + r + '"' + (o.realm === r ? ' selected' : '') + '>' + esc(MD.data.realms[r].name) + '</option>').join('') + '</select>' +
          C.hours.map(hh => '<button class="btn sm' + (+o.hours === hh ? ' on' : '') + '" data-action="armyHours" data-v="' + hh + '">' + hh + 'h</button>').join('') +
          '<button class="btn primary sm" data-action="armySend" data-can="armySend">March</button></div>' + plan
          : '<p class="dim" style="margin:0">' + (Object.keys(UN).some(id => AR.ready(id)) ? 'Every corps is on a mission or the slots are full.' : 'Name a commander (Gobta, Benimaru, Shion, Geld, Gabiru or Souei) to raise their corps.') + '</p>') + '</div>';
      const marching = st.missions.length ? '<div class="section-title"><h2>On the march</h2></div><div class="grid grid-cards">' + st.missions.map(m => { const d = UN[m.unit], z = MD.data.realms[m.realm].zones.find(x => x.id === m.zone);
        return '<div class="card"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">' + m.hours + 'h</span></div><div class="ds">' + esc(MD.data.realms[m.realm].name) + (z ? ' · ' + esc(z.name) : '') + '</div>' +
          '<div class="ds">Back in <span data-until="' + m.end + '">' + MD.fmtTime((m.end - Date.now()) / 1000) + '</span> · risk ' + MD.fmtPct(m.risk) + '</div>' +
          '<button class="btn sm" style="margin-top:6px" data-action="armyRecall" data-id="' + m.id + '" data-tip="Call them back now: they bring nothing home.">Recall</button></div>'; }).join('') + '</div>' : '';
      const corps = '<div class="section-title"><h2>Corps</h2><span class="dim">a corps marches once its commander is named</span></div><div class="grid grid-cards" style="align-items:start">' + Object.keys(UN).map(id => {
        const d = UN[id], a = MD.data.allies[d.commander], ok = AR.ready(id), u = st.units[id] || { xp: 0, missions: 0, routs: 0 }, lv = AR.level(id);
        if (!ok) return '<div class="card tp-ally locked"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">🔒</span></div><div class="dim" style="font-size:12.5px">Commander: ' + (MD.evolution.checkAll(a.req).ok ? esc(a.name) : '???') + ' (name them in Allies)</div></div>';
        const next = Math.pow(lv + 1, 2) * 2;
        return '<div class="card tp-ally named"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">Lv ' + lv + '</span></div><div class="dim" style="font-size:12px">' + a.icon + ' ' + esc(a.name) + (AR.evolved(id) ? ' · 🌾 evolved' : '') + '</div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(d.desc) + '</p><ul class="fx"><li>Reach: ' + AR.reach(id) + ' realm steps</li><li>Pace ×' + d.pace + ' · Essence ×' + (+AR.lootMult(id).toFixed(2)) + ' · materials ×' + (+AR.matMult(id).toFixed(2)) + ' · risk ×' + d.risk + '</li>' +
          (lv < C.maxLevel ? '<li class="dim">' + fmt(u.xp) + '/' + fmt(next) + ' XP to the next level</li>' : '') + '<li class="dim">' + u.missions + ' mission' + (u.missions === 1 ? '' : 's') + (u.routs ? ', ' + u.routs + ' routed' : '') + '</li></ul>' +
          (AR.busy(id) ? '<span class="chip weak">On a mission</span>' : '') + '</div>';
      }).join('') + '</div>';
      const log = st.log.length ? '<div class="section-title"><h2>Returned</h2></div><div class="card"><ul class="fx">' + st.log.map(e => '<li' + (e.routed ? ' class="c-warn"' : '') + '>' + UN[e.unit].icon + ' ' + esc(UN[e.unit].name) + ' · ' + esc(MD.data.realms[e.realm].name) + ' (' + e.hours + 'h)' + (e.routed ? ' — routed' : '') + ': ◆ ' + fmt(e.essence) +
        Object.keys(e.items || {}).slice(0, 4).map(k => MD.data.items[k] ? ', ' + MD.data.items[k].icon + ' ' + e.items[k] : '').join('') + '</li>').join('') + '</ul></div>' : '';
      return form + marching + corps + log;
    },
    /** Harvest Festival card: evolve every ready ally at once (one festival, they sleep together). */
    festival() {
      const TP = MD.tempest, E = MD.data.tempestConfig.evo;
      if (!MD.evolution.checkAll(E.req).ok) return '';
      const ready = TP.evoReady(), asleep = Object.keys(MD.state.tempest.allies).filter(id => TP.sleeping(id));
      const done = Object.keys(MD.data.allyEvolutions).filter(id => TP.evolved(id)).length, total = Object.keys(MD.data.allyEvolutions).length;
      return '<div class="card"><div class="card-head"><h2>🌾 Harvest Festival</h2><span class="kicker">' + done + '/' + total + ' evolved' + (MD.state.tempest.festivals ? ' · ' + MD.state.tempest.festivals + ' festival' + (MD.state.tempest.festivals > 1 ? 's' : '') : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">You awoke as a True Demon Lord, and the souls flow on to the ones you named. An ally at level ' + E.minLevel + '+ can evolve: they sleep for ' + E.sleepH + 'h (no aura, assist or post — offline counts), then wake with aura ×' + E.aura + ', assist ×' + E.assist + ' every ×' + E.cd + ' the time, and a level cap of ' + E.maxLevel + '.</p>' +
        (asleep.length ? '<p style="font-size:13px;margin:6px 0 0">💤 Sleeping: ' + asleep.map(id => esc(MD.data.allies[id].name) + ' <span class="dim">(<span data-until="' + MD.state.tempest.allies[id].sleepUntil + '">' + MD.fmtTime((MD.state.tempest.allies[id].sleepUntil - Date.now()) / 1000) + '</span>)</span>').join(', ') + '</p>' : '') +
        (ready.length > 1 ? '<button class="btn primary sm" style="margin-top:8px" data-action="tpFestival" data-can="tpFestival">Evolve all ready (' + ready.length + ') · ' + costText(TP.festivalCost()) + '</button>' : '') + '</div>';
    },
    build() {
      const TP = MD.tempest, st = MD.state, tp = st.tempest;
      if (!TP.unlocked()) return '<div class="card"><div class="card-head"><h2>🏘 Tempest</h2><span class="chip">Locked</span></div><p class="muted">Name the wolf pack and the goblins — evolve into a <b>Demon Slime</b> — and a town will grow around you: buildings that strengthen you, and named allies who fight at your side.</p></div>';
      const allyOpts = cur => '<option value="">— nobody —</option>' + Object.keys(tp.allies).filter(id => !TP.sleeping(id)).map(id => { const where = TP.inParty(id) ? ' (in party)' : TP.postOf(id) && id !== cur ? ' (posted elsewhere)' : ''; return '<option value="' + id + '"' + (cur === id ? ' selected' : '') + '>' + esc(MD.data.allies[id].name) + where + '</option>'; }).join('');
      const buildings = Object.keys(MD.data.buildings).map(id => {
        const b = MD.data.buildings[id], l = TP.level(id), max = l >= b.max, post = tp.posts[id], spec = Object.keys(MD.data.allies).filter(a => MD.data.allies[a].post === id).map(a => MD.data.allies[a].name);
        return '<div class="card tp-building" id="tpb-' + id + '"><div class="row between"><h3>' + b.icon + ' ' + esc(b.name) + '</h3><span class="chip">Lv ' + l + '/' + b.max + '</span></div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(b.desc) + '</p>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(b.text(l)) + (TP.postMult(id) > 1 ? ' <span class="c-good">×' + TP.postMult(id) + ' (' + esc(MD.data.allies[post].name) + ')</span>' : '') : '<span class="dim">Not built</span>') + '</div>' +
          (max ? '' : '<div class="ds dim">Next: ' + esc(b.text(l + 1)) + '</div>') +
          (b.req && !TP.buildingOpen(id) ? '<ul class="reqs">' + b.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>' : '') +
          '<label class="row" style="margin-top:6px;font-size:12.5px"><span class="dim">Post an ally:</span><select class="btn sm" data-change="tpPost" data-b="' + id + '">' + allyOpts(post) + '</select></label>' +
          (spec.length ? '<div class="dim" style="font-size:12px">Specialist: ' + esc(spec.join(', ')) + ' (×' + MD.data.tempestConfig.postSpecialty + '; anyone else ×' + MD.data.tempestConfig.postOther + ')</div>' : '<div class="dim" style="font-size:12px">Any ally here: ×' + MD.data.tempestConfig.postOther + '</div>') +
          (max ? '<span class="chip weak" style="margin-top:6px">Max level</span>' : '<button class="btn sm" style="margin-top:6px" data-action="tpBuild" data-id="' + id + '" data-can="tpBuild:' + id + '">' + (l ? 'Upgrade' : 'Build') + ' · ' + costText(TP.cost(id)) + '</button>') + '</div>';
      }).join('');
      const allies = Object.keys(MD.data.allies).map(id => {
        const a = MD.data.allies[id], named = TP.named(id), reqOk = MD.evolution.checkAll(a.req).ok;
        if (!named) {
          const reqs = '<ul class="reqs">' + a.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
          return '<div class="card tp-ally' + (reqOk ? '' : ' locked') + '"><div class="row between"><h3>' + (reqOk ? a.icon + ' ' + esc(a.name) : '❔ ???') + '</h3><span class="chip">' + (reqOk ? 'Ready to name' : 'Unnamed') + '</span></div>' +
            (reqOk ? '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(a.desc) + '</p>' : '') + reqs +
            (reqOk ? '<button class="btn primary sm" data-action="tpName" data-id="' + id + '" data-can="tpName:' + id + '">Name · ◆ ' + fmt(a.cost) + '</button>' : '') + '</div>';
        }
        const lvl = TP.allyLevel(id), pw = TP.allyPower(id), inP = TP.inParty(id), post = TP.postOf(id), evo = TP.evolved(id), zz = TP.sleeping(id), ed = TP.evoDef(id);
        const aura = Object.keys(a.aura).map(k => { const f = MOD_LABELS[k]; return f ? f(a.aura[k] * pw * TP.auraF(id)) : k; }).join(', ');
        const why = ed && !evo ? TP.evoWhy(id) : [];
        const evoHtml = zz ? '<div class="ds c-good">💤 Evolution sleep — wakes in <span data-until="' + MD.state.tempest.allies[id].sleepUntil + '">' + MD.fmtTime((MD.state.tempest.allies[id].sleepUntil - Date.now()) / 1000) + '</span> → ' + esc(ed.title) + '</div>'
          : evo ? '<div class="ds dim" style="font-size:12px">🌾 ' + esc(ed.text) + '</div>'
          : ed && MD.evolution.checkAll(MD.data.tempestConfig.evo.req).ok ? (why.length ? '<div class="ds dim" style="font-size:12px">🌾 Evolution: ' + esc(why.join(', ')) + '</div>' : '<button class="btn sm primary" style="margin-top:6px" data-action="tpEvolve" data-id="' + id + '" data-can="tpEvolve:' + id + '">🌾 Evolve → ' + esc(ed.title) + ' · ' + costText(TP.evoCost(id)) + '</button>') : '';
        return '<div class="card tp-ally named' + (inP ? ' in-party' : '') + (zz ? ' locked' : '') + '"><div class="row between"><h3>' + a.icon + ' ' + esc(a.name) + '</h3><span class="chip">' + (evo ? '🌾 ' : '') + 'Lv ' + lvl + (lvl >= TP.maxLevel(id) ? ' (max)' : '') + '</span></div><div class="dim" style="font-size:12px">' + esc(TP.titleOf(id)) + '</div>' +
          '<ul class="fx"><li>Aura (in party): ' + esc(aura) + '</li><li>' + esc(PANELS.tempest.assistText(a, id)) + (pw > 1 ? ' <span class="dim">(power ×' + pw.toFixed(2) + ')</span>' : '') + '</li>' +
          (a.post ? '<li>Specialist: ' + esc(MD.data.buildings[a.post].name) + '</li>' : '') + '</ul>' +
          '<div class="row">' + (zz ? '' : inP ? '<button class="btn sm on" data-action="tpLeave" data-id="' + id + '">In party · remove</button>' : '<button class="btn sm" data-action="tpJoin" data-id="' + id + '" data-can="tpJoin:' + id + '">Join party</button>') +
          (post ? '<span class="chip weak">Posted: ' + esc(MD.data.buildings[post].name) + '</span>' : '') + '</div>' + evoHtml + '</div>';
      }).join('');
      const party = tp.party.map(id => MD.data.allies[id].icon + ' ' + esc(MD.data.allies[id].name)).join(', ') || '<span class="dim">nobody</span>';
      const V = U.tpView, AR = MD.army;
      const tabs = '<div class="subtabs">' + [['town', '🏘 Town', ''],
        ['allies', '👥 Allies', Object.keys(tp.allies).length + '/' + Object.keys(MD.data.allies).length],
        ['labyrinth', '🌀 Labyrinth' + (MD.labyrinth.unlocked() ? '' : ' 🔒'), MD.labyrinth.unlocked() ? MD.labyrinth.guardians().length + '/' + MD.labyrinth.level() : ''],
        ['diplomacy', '🕊 Diplomacy' + (MD.diplomacy.unlocked() ? '' : ' 🔒'), MD.diplomacy.unlocked() ? Object.keys(MD.state.diplomacy.treaties).length + '/' + Object.keys(MD.data.treaties).length : ''],
        ['army', '⚔ Army' + (AR.unlocked() ? '' : ' 🔒'), AR.unlocked() ? AR.st().missions.length + '/' + AR.slots() : ''],
        ['life', '🍲 Daily Life', ''], ['trade', '🐎 Trade', MD.caravans.unlocked() ? MD.state.caravans.list.length + '/' + MD.caravans.slots() : '']]
        .map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="tpView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="dim">' + t[2] + '</span>' : '') + '</button>').join('') + '</div>';
      const body = V === 'allies' ? PANELS.tempest.festival() + '<div class="section-title"><h2>Named allies</h2><span class="dim">naming costs Essence — the magicules transform them</span></div><div class="grid grid-cards">' + allies + '</div>'
        : V === 'army' ? PANELS.tempest.army()
        : V === 'labyrinth' ? PANELS.tempest.labyrinth()
        : V === 'life' ? PANELS.tempest.kitchen() + PANELS.tempest.senshi() + PANELS.tempest.pups() + PANELS.tempest.shadows()
        : V === 'trade' ? PANELS.tempest.caravans()
        : V === 'diplomacy' ? PANELS.tempest.diplomacy()
        : PANELS.tempest.townMap() + PANELS.tempest.tourism() + '<div class="section-title"><h2>Buildings</h2></div><div class="grid grid-cards">' + buildings + '</div>';
      return '<div class="card"><div class="card-head"><h2>🏘 Jura Tempest Federation</h2><span class="kicker">population ' + fmt(TP.population()) + ' · ' + Object.keys(tp.allies).length + ' named</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">Party (' + tp.party.length + '/' + TP.partySize() + '): ' + party + ' <span class="dim">— party allies lend their aura and assist in every fight (raids, dungeons and the Tower too); an ally either fights or works at a building.</span></p></div>' +
        tabs + body;
    }
  };

  /* ---------------- Gamblers' Den ---------------- */
  PANELS.den = {
    cardFace(v) { const n = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[v] || String(v); return '<span class="pk-card">' + n + '</span>'; },
    poker() {
      const DN = MD.den, cfg = MD.data.denConfig, st = MD.state.den, h = st.hand, last = U.den.last;
      const pat = DN.patience();
      const stats = '<span class="dim" style="font-size:12.5px">Hands won ' + st.won + ' · lost ' + st.lost + ' · best streak ' + st.best + ' · cheats caught ' + st.caught + '</span>';
      const odds = '<div class="dim" style="font-size:12.5px">Great Sage reads his tell ' + Math.round(DN.tellChance() * 100) + '% right (analyse D\'Arby to improve it) · spots a cheat ' + Math.round(DN.catchChance() * 100) + '%' + (DN.sp() ? ' (Star Platinum sees everything)' : ' (Star Platinum summoned: always)') + '.</div>';
      let body;
      if (h) {
        const B = { weak: 'a weak card (2–5)', medium: 'a middling card (6–9)', strong: 'a strong card (10–K)' };
        body = '<div class="pk-table"><div><div class="kicker">Your card</div>' + PANELS.den.cardFace(h.mine) + '</div><div><div class="kicker">D\'Arby</div><span class="pk-card back">🂠</span></div>' +
          '<div class="pk-read"><div>Stake ◆ ' + fmt(h.stake) + (h.raised ? ' (raised)' : '') + '</div><div>Great Sage: his tell says <b>' + B[h.tell] + '</b>.</div>' +
          (h.suspicious ? '<div class="c-warn"><b>Great Sage: his fingers moved. Osiris may have swapped his card.</b></div>' : '<div class="dim">Great Sage notices nothing odd.</div>') + '</div></div>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn" data-action="pokerAct" data-v="fold">Fold (lose the ante)</button><button class="btn primary" data-action="pokerAct" data-v="call">Call — showdown, win ×2</button>' +
          '<button class="btn" data-action="pokerAct" data-v="raise">Raise — ×2 stakes; he may fold a weak hand</button><button class="btn danger" data-action="pokerAct" data-v="accuse" data-tip="If he cheated you win three stakes and a Soul Chip. If he did not, you pay a stake as penalty.">Accuse him of cheating</button></div>';
      } else {
        const R = { fold: 'You folded.', caught: '<b class="c-good">You caught him cheating!</b> "…Good grief."', falseAccusation: '<b class="c-warn">He did not cheat.</b> You pay the penalty.', win: '<b class="c-good">You win the hand.</b>', tie: 'A tie — stakes returned.', lose: '<b class="c-warn">D\'Arby wins.</b>', heFolds: '<b class="c-good">D\'Arby folds.</b>' };
        body = (last ? '<div class="pk-last">' + R[last.outcome] + ' You had ' + PANELS.den.cardFace(last.mine) + ', he had ' + PANELS.den.cardFace(last.his) + (last.cheated ? ' <span class="c-warn">(swapped by Osiris)</span>' : '') + ' → <b>' + (last.delta >= 0 ? '+' : '−') + '◆ ' + fmt(Math.abs(last.delta)) + '</b></div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' + cfg.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="deal" data-i="' + i + '" data-can="deal:' + i + '">Deal · ante ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🃏 Poker with Daniel J. D\'Arby</h3><span class="kicker">patience <span data-k="pat">' + pat + '</span>/' + cfg.handsPerHour + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">One card each, A low to K high. D\'Arby cheats now and then (Osiris swaps his card for a better one). Every ' + cfg.streakChip + ' hands won in a row earns a 🪙 Soul Chip; catching him cheating earns one too. He plays ' + cfg.handsPerHour + ' hands an hour.</p>' +
        (MD.mgs.has('telepathy') ? '<div style="margin:6px 0">' + toggle(MD.mgs.telepathy(), 'mgsTelepathy', '🧠 Telepathy: every tell true and every cheat called (each game costs ' + MD.data.minigameConfig.telepathyPatience + ' patience)') + '</div>' : '') +
        body + '<div style="margin-top:8px">' + odds + stats + '</div></div>';
    },
    terence() {
      const DN = MD.den, cfg = MD.data.denConfig, st = MD.state.den, m = st.match, D = MD.data.soulDolls, MV = MD.data.denMoves;
      const dolls = D.map((d, i) => { const fr = DN.freed(d.id), open = D.slice(0, i).every(x => DN.freed(x.id));
        return '<div class="doll' + (fr ? ' freed' : open ? '' : ' locked') + '"><div>' + (open || fr ? d.icon + ' <b>' + esc(d.name) + '</b>' : '❔ <b>???</b>') + '</div><div class="dim" style="font-size:12px">' + (fr ? 'freed · 「' + esc(MD.data.abilities[d.stand].name) + '」' : open ? 'Atum reads you ' + Math.round(DN.readChance(d.id) * 100) + '%' : 'free the dolls before it') + '</div>' +
          (open ? '<button class="btn sm' + (fr ? '' : ' primary') + '" data-action="dollGo" data-id="' + d.id + '" data-can="dollGo:' + d.id + '">' + (fr ? 'Replay · +' + cfg.winChips + ' 🪙' : d.final ? 'Challenge Terence' : 'Play for the soul') + '</button>' : '') + '</div>'; }).join('');
      let match = '';
      if (m) {
        const d = D.find(x => x.id === m.doll), hint = MV[m.hint];
        const log = m.log.slice(-5).map(x => '<li>' + (x.stand ? '「Stand」 ' : '') + MV[x.mine].icon + ' vs ' + MV[x.his].icon + ' — ' + (x.res === 'win' ? '<b class="c-good">won</b>' : x.res === 'lose' ? '<b class="c-warn">lost</b>' + (x.read ? ' (Atum read you)' : '') : 'draw') + '</li>').join('');
        match = '<div class="den-match"><div class="kicker">' + d.icon + ' ' + esc(d.name) + ' · first to 3 · you ' + m.me + ' – ' + m.him + ' Terence (round ' + (m.rounds + 1) + ')</div>' +
          '<p style="margin:6px 0">Great Sage (' + Math.round(DN.hintChance() * 100) + '% sure): <b>he will play ' + hint.icon + ' ' + hint.name + '</b>. Atum reads your choice ' + Math.round(DN.readChance(d.id) * 100) + '% of the time and counters it.</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(MV).map(k => '<button class="btn' + (MV[k].beats === m.hint ? ' primary' : '') + '" data-action="denPlay" data-v="' + k + '">' + MV[k].icon + ' ' + MV[k].name + ' <span class="dim">beats ' + MV[MV[k].beats].name + '</span></button>').join('') +
          '<button class="btn" data-action="denPlay" data-v="stand"' + (MD.state.stand ? '' : ' disabled') + ' data-tip="Your Stand chooses at random. Atum cannot read a choice you never made.">「Let your Stand play」</button><button class="btn ghost" data-action="denForfeit">Leave</button></div>' +
          (log ? '<ul class="fx" style="margin-top:8px">' + log + '</ul>' : '') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🎮 Terence T. D\'Arby\'s Game Room</h3><span class="kicker">' + Object.keys(st.dolls).length + '/' + D.length + ' souls freed</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Terence keeps the souls of everyone who lost to him in dolls. Beat him (Strike beats Feint, Feint beats Guard, Guard beats Strike — first to 3) to free one and copy its Stand. Entry ◆ ' + fmt(cfg.entry) + ' per match.</p>' +
        match + '<div class="doll-grid">' + dolls + '</div></div>';
    },
    /** D'Arby's cat bet. */
    cat() {
      const DG = MD.denGames, C = MD.data.denGames.cat, st = DG.st().cat, b = st.bet, L = U.den.catLast, plate = i => ['🍣 Left', '🍣 Middle', '🍣 Right'][i];
      let body;
      if (b) {
        const tell = b.tell === -1 ? 'it is not hungry at all' : 'it keeps looking at the <b>' + plate(b.tell).slice(3).toLowerCase() + ' plate</b>';
        body = '<p style="margin:0 0 6px">Stake ◆ ' + fmt(b.stake) + '. D\'Arby has taken the <b>' + plate(b.his).slice(3).toLowerCase() + '</b> plate. Great Sage watches the cat: ' + tell + '.</p>' +
          (b.suspicious ? '<div class="c-warn" style="margin-bottom:6px"><b>Great Sage: that cat knows D\'Arby. It may be his own.</b></div>' : '<div class="dim" style="margin-bottom:6px">Great Sage notices nothing odd about the cat.</div>') +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + [0, 1, 2].filter(i => i !== b.his).map(i => '<button class="btn primary" data-action="catPlay" data-v="' + i + '">Bet on ' + plate(i) + '</button>').join('') +
          '<button class="btn danger" data-action="catPlay" data-v="accuse" data-tip="If it is his trained cat you win ' + C.accuseWin + ' stakes and a Soul Chip. If not, you pay a stake.">"That is your cat!"</button></div>';
      } else {
        const R = { win: '<b class="c-good">The cat eats from your plate!</b>', lose: 'The cat eats from another plate.', push: 'The cat wanders off — bets returned.', caught: '<b class="c-good">It was his own trained cat!</b>', falseAccusation: '<b class="c-warn">An ordinary stray.</b> You pay a stake.' };
        body = (L ? '<div class="pk-last">' + R[L.outcome] + ' <b>' + (L.delta >= 0 ? '+' : '−') + '◆ ' + fmt(Math.abs(L.delta)) + '</b></div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + C.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="catDeal" data-i="' + i + '" data-can="catDeal:' + i + '">Bet ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🐈 The Cat Bet</h3><span class="kicker">won ' + st.won + ' · lost ' + st.lost + (st.caught ? ' · rigs caught ' + st.caught : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Three plates of salmon. Bet which one the cat eats from: ×' + C.payout + '. Sometimes the cat is D\'Arby\'s own, trained to eat from his plate — call it out for ×' + C.accuseWin + ' and a Soul Chip. Uses D\'Arby\'s patience.</p>' + body + '</div>';
    },
    /** D'Arby's coin glass. */
    coin() {
      const DG = MD.denGames, C = MD.data.denGames.coin, st = DG.st().coin, g = st.game, L = U.den.coinLast;
      let body;
      if (g) {
        const log = g.log.slice(-4).map(x => '<li>' + (x.who === 'you' ? 'You' : 'D\'Arby') + (x.cheat ? ' (a little trick)' : '') + ' drop a coin.</li>').join('');
        body = '<p style="margin:0 0 6px">Stake ◆ ' + fmt(g.stake) + ' · <b>' + g.coins + ' coins</b> in the glass. Next coin spills it ' + MD.fmtPct(DG.spill(g.coins)) + ' of the time (' + MD.fmtPct(DG.spill(g.coins) * C.cheatFactor) + ' with a trick).</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn primary" data-action="coinPlay" data-v="drop">🪙 Drop a coin</button>' +
          '<button class="btn" data-action="coinPlay" data-v="cheat" data-tip="A steadier drop (spill chance ×' + C.cheatFactor + ') — but D\'Arby sees it ' + MD.fmtPct(C.cheatSeen) + ' of the time, and then you lose.">🤞 A little trick</button>' +
          '<button class="btn ghost" data-action="coinPlay" data-v="quit">Walk away (keep ' + MD.fmtPct(C.giveUpKeep) + ')</button></div>' + (log ? '<ul class="fx" style="margin-top:6px">' + log + '</ul>' : '');
      } else {
        const R = { won: '<b class="c-good">D\'Arby spills it!</b>', caught: '<b class="c-good">You caught his trick coin!</b>', spilled: '<b class="c-warn">You spill it.</b>', seen: '<b class="c-warn">He saw your trick.</b>', quit: 'You walked away.', draw: 'A full glass and nobody spilled — a draw.' };
        body = (L ? '<div class="pk-last">' + R[L.end] + ' (' + L.coins + ' coin' + (L.coins === 1 ? '' : 's') + ' in the glass)</div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + C.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="coinStart" data-i="' + i + '" data-can="coinStart:' + i + '">Fill a glass · ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🥃 The Coin Glass</h3><span class="kicker">won ' + st.won + ' · lost ' + st.lost + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">A glass filled to the brim. You and D\'Arby drop coins in turn; whoever spills it loses (win ×' + C.payout + '). He cheats too — Great Sage catches it ' + MD.fmtPct(MD.den.catchChance()) + ' of the time' + (MD.den.sp() ? ' (Star Platinum sees everything)' : '') + '. Uses D\'Arby\'s patience.</p>' + body + '</div>';
    },
    /** Kazuma's table: rock-paper-scissors with Aqua. */
    rps() {
      const DG = MD.denGames, C = MD.data.denGames.rps, st = DG.st().rps, M = MD.data.rpsMoves, L = U.den.rpsLast, si = U.den.rpsStake || 0;
      if (!DG.rpsUnlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Somewhere there is a world where a boy has never lost at rock-paper-scissors — and a goddess who keeps betting against him. Reach <b>KonoSuba</b>.</p></div>';
      const nx = DG.rpsPeek(), R = { win: '<b class="c-good">You win!</b> Aqua cries.', lose: '<b class="c-warn">You lose.</b> Aqua is unbearable about it.', draw: 'A draw — throw again.' };
      return '<div class="card den-card"><div class="card-head"><h3>✊ Kazuma\'s Table</h3><span class="kicker">Aqua\'s purse <span data-k="purse">' + DG.purse() + '</span>/' + C.purse + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Rock-paper-scissors with Aqua, who has bet against Kazuma\'s luck and lost every time. A win pays ×' + C.payout + ', a draw costs nothing. <b>Luck</b> turns ' + MD.fmtPct(DG.luckSave()) + ' of your losses into draws. Every ' + C.streakChip + ' wins in a row: a 🪙 Soul Chip.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + C.stakes.map((v, i) => '<button class="btn sm' + (i === si ? ' on' : '') + '" data-action="rpsStake" data-i="' + i + '">◆ ' + fmt(v) + '</button>').join('') + '</div>' +
        '<p style="margin:8px 0">Great Sage (' + MD.fmtPct(DG.rpsHint()) + ' sure): <b>Aqua is about to throw ' + M[nx.hint].icon + ' ' + M[nx.hint].name + '</b>.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(M).map(k => '<button class="btn' + (M[k].beats === nx.hint ? ' primary' : '') + '" data-action="rpsThrow" data-v="' + k + '" data-can="rpsThrow">' + M[k].icon + ' ' + M[k].name + '</button>').join('') + '</div>' +
        (L ? '<div class="pk-last" style="margin-top:8px">' + M[L.mine].icon + ' vs ' + M[L.hers].icon + ' — ' + R[L.res] + (L.saved ? ' <span class="c-good">(your luck saved you)</span>' : '') + '</div>' : '') +
        '<div class="dim" style="font-size:12.5px;margin-top:8px">Won ' + st.won + ' · lost ' + st.lost + ' · draws ' + st.draws + ' (' + st.saves + ' by luck) · best streak ' + st.best + '</div></div>';
    },
    /** Terence's second floor: F-MEGA and baseball. */
    floor2() {
      const DG = MD.denGames, F = MD.data.denGames, st = DG.st(), g = st.baseball.game, P = MD.data.pitches, L = U.den.bbLast;
      if (!DG.floor2()) return '<div class="card dashed"><p class="dim" style="margin:0">Terence\'s second floor stays locked until you beat <b>Terence himself</b> in the game room. He has more games up there.</p></div>';
      let bb;
      if (g) {
        const log = g.log.slice(-4).map(x => '<li>' + (x.stand ? '「Stand」 ' : '') + P[x.mine].icon + ' ' + P[x.mine].name + ' — ' + (x.hit ? '<b class="c-warn">hit</b>' + (x.read ? ' (Atum read it)' : ' (a lucky guess)') : '<b class="c-good">strike</b>') + '</li>').join('');
        bb = '<p style="margin:6px 0">Strikes <b>' + g.strikes + '/' + F.baseball.strikesToWin + '</b> · hits <b>' + g.hits + '/' + F.baseball.hitsToLose + '</b>. Atum reads your pitch ' + MD.fmtPct(DG.bbRead()) + ' of the time.</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(P).map(k => '<button class="btn" data-action="bbPitch" data-v="' + k + '">' + P[k].icon + ' ' + P[k].name + '</button>').join('') +
          '<button class="btn primary" data-action="bbPitch" data-v="stand"' + (g.standLeft > 0 ? '' : ' disabled') + ' data-tip="Your Stand throws — a pitch you never chose, so Atum cannot read it.">「Stand pitch」 ×' + g.standLeft + '</button>' +
          '<button class="btn ghost" data-action="bbForfeit">Concede</button></div>' + (log ? '<ul class="fx" style="margin-top:6px">' + log + '</ul>' : '');
      } else bb = '<button class="btn primary" data-action="bbStart" data-can="floor2">⚾ Pitch against Terence · ◆ ' + fmt(F.floor2.entry) + '</button>';
      return '<div class="card den-card"><div class="card-head"><h3>🕹 Terence\'s Second Floor</h3><span class="kicker">F-MEGA ' + st.fmega.won + ' won · baseball ' + st.baseball.won + ' won</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">First win of each game: its prize and ' + F.floor2.firstWinChips + ' 🪙; later wins ' + F.floor2.winChips + ' 🪙.</p>' +
        '<h4 style="margin:6px 0">🏎 F-MEGA</h4><p class="dim" style="font-size:12.5px;margin:0 0 6px">Kakyoin lost this race by a hair. Boost through ' + F.fmega.corners + ' corners on the racing line — pure reflexes, Atum cannot help him here.</p>' +
        '<button class="btn primary" data-action="fmegaGo" data-can="floor2">Race · ◆ ' + fmt(F.floor2.entry) + '</button>' +
        '<h4 style="margin:12px 0 6px">⚾ Oh! That\'s a Baseball!</h4><p class="dim" style="font-size:12.5px;margin:0 0 6px">You pitch, Terence bats. Atum reads every pitch you choose — so let your Stand choose some (Jotaro won when the pitches stopped being his own). ' + F.baseball.strikesToWin + ' strikes win, ' + F.baseball.hitsToLose + ' hits lose.</p>' + bb + '</div>';
    },
    tabs() {
      const V = U.denView, DG = MD.denGames;
      return '<div class="subtabs">' + [['darby', '🃏 D\'Arby\'s Table'], ['terence', '🎮 Terence\'s Game Room'], ['kazuma', '✊ Kazuma\'s Table' + (DG.rpsUnlocked() ? '' : ' 🔒')], ['counter', '🎰 High-Roller & Counter <span class="dim">🪙 ' + fmt(MD.resources.itemCount('soulChip')) + '</span>']]
        .map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="denView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    },
    f2Result(title, won, reward, text) {
      U.modal({ title, html: '<p>' + (won ? '<b class="c-good">You beat Terence!</b>' : '<b class="c-warn">Terence wins.</b> "I read every yes and no in your soul."') + '</p><p>' + esc(text) + '</p>' +
        (reward ? '<p>+' + reward.chips + ' 🪙 Soul Chips' + (reward.gear ? ' · ' + esc(MD.data.equipment[reward.gear].name) + ' (' + esc(MD.data.equipment[reward.gear].desc) + ')' : '') + '</p>' : ''), buttons: [{ label: 'OK', cls: 'primary' }] });
    },
    shop() {
      const SH = MD.data.denShop;
      return '<div class="card den-card"><div class="card-head"><h3>🪙 Soul Chip Counter</h3><span class="kicker">you have 🪙 ' + fmt(MD.resources.itemCount('soulChip')) + '</span></div><div class="row" style="gap:6px;flex-wrap:wrap">' +
        Object.keys(SH).filter(id => !SH[id].lab || MD.avatars.on()).map(id => { const it = SH[id], own = (it.give.equip && MD.equipment.owned(it.give.equip)) || (it.give.flag && MD.den.st().bought[it.give.flag]);
          const tip = it.give.equip ? MD.data.equipment[it.give.equip].desc : it.give.flag && /^title/.test(it.give.flag) ? 'A title for your name (Achievements tab).' : it.give.flag === 'emblem' ? 'A profile-picture emblem (experimental feature).' : '';
          return '<button class="btn sm" data-action="denBuy" data-id="' + id + '" data-can="denBuy:' + id + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + it.icon + ' ' + esc(it.name) + (own ? ' (owned)' : '') + ' · 🪙 ' + it.cost + '</button>'; }).join('') + '</div></div>';
    },
    /** High-Roller Night: this week's points and milestones. */
    highRoller() {
      const DG = MD.denGames, H = MD.data.highRoller, w = DG.hr(), P = H.points, next = 7 * 86400000 * (DG.week() + 1) + 4 * 86400000;
      const ms = H.milestones.map((m, i) => '<span class="chip' + (i < w.claimed ? ' weak' : '') + '">' + (i < w.claimed ? '✓ ' : '') + m.at + ' pts → 🪙 ' + m.chips + '</span>').join(' ');
      return '<div class="card den-card"><div class="card-head"><h3>🎰 High-Roller Night</h3><span class="kicker">resets in <span data-until="' + next + '">' + MD.fmtTime((next - Date.now()) / 1000) + '</span></span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Every win in the Den this week scores: poker ' + P.poker + ' (a caught cheat ' + P.pokerCaught + '), the cat bet ' + P.cat + ' (' + P.catCaught + '), the coin glass ' + P.coin + ' (' + P.coinCaught + '), Terence\'s games ' + P.doll + ', Kazuma\'s table ' + P.rps + ' (at most ' + H.rpsCap + ' a week). Milestones pay Soul Chips once a week.</p>' +
        '<div style="font-size:15px;margin-bottom:6px">This week: <b>' + w.points + '</b> points · best week <b>' + w.best + '</b></div><div class="row" style="gap:6px;flex-wrap:wrap">' + ms + '</div>' +
        (w.history.length ? '<div class="dim" style="font-size:12px;margin-top:6px">Earlier weeks: ' + w.history.map(h => h.points).join(' · ') + '</div>' : '') + '</div>';
    },
    build() {
      if (!MD.den.unlocked()) return '<div class="card dashed"><div class="card-head"><h2>🎲 Gamblers\' Den</h2><span class="chip">Locked</span></div><p class="muted">Defeat <b>Daniel J. D\'Arby</b> in Cairo (JoJo realm). The gambler and his younger brother Terence will have a table waiting.</p></div>';
      return '<div class="section-title"><h2>🎲 Gamblers\' Den</h2><span class="dim">live play only · Essence stakes · Soul Chips</span></div>' +
        PANELS.den.tabs() + (U.denView === 'terence' ? '<div class="grid grid-2">' + PANELS.den.terence() + PANELS.den.floor2() + '</div>'
          : U.denView === 'kazuma' ? '<div class="grid grid-2">' + PANELS.den.rps() + '</div>'
          : U.denView === 'counter' ? '<div class="grid grid-2">' + PANELS.den.highRoller() + PANELS.den.shop() + '</div>'
          : '<div class="grid grid-2">' + PANELS.den.poker() + PANELS.den.coin() + PANELS.den.cat() + '</div>');
    },
    live(k) { if (k.pat) { const v = String(MD.den.patience()); if (k.pat.textContent !== v) { k.pat.textContent = v; U.liveCan(document.querySelector('.panel[data-panel="den"]')); } }
      if (k.purse) { const v = String(MD.denGames.purse()); if (k.purse.textContent !== v) { k.purse.textContent = v; U.liveCan(document.querySelector('.panel[data-panel="den"]')); } } }
  };

  /* ---------------- Dungeons (roguelike delves) ---------------- */
  const ROOM_ICON = { fight: '⚔', elite: '☠', boss: '★', treasure: '💰', rest: '⛺', event: '❓' };
  const ROOM_NAME = { fight: 'Fight', elite: 'Elite', boss: 'Floor Guardian', treasure: 'Treasure', rest: 'Rest', event: 'Event' };
  PANELS.dungeons = {
    roomCard(r, i) {
      let body = '';
      if (r.enemy) {
        const e = MD.data.enemies[r.enemy], known = MD.sage.analysis(e.id) > 0 || MD.state.stats.killsBy[e.id];
        const o = MD.combat.estimate(e, r.mult);
        body = '<div class="ds">' + (known ? e.icon + ' ' + esc(e.name) : '❔ Unknown foe') + ' · ' + MD.threat.of(e, r.mult) + '</div>' +
          '<div class="ds ' + (o.win ? (o.margin > 2 ? 'c-good' : '') : 'c-bad') + '">Great Sage: ' + (o.win ? (o.margin > 2 ? 'a safe win' : 'winnable, but it will hurt') : 'you would probably lose') + '</div>' +
          '<div class="ds dim">' + (r.type === 'boss' ? 'Loot ×3, +3 Fragments, choose a boon' : r.type === 'elite' ? 'Loot ×2, +1 Fragment, choose a boon' : 'Loot to the satchel') + '</div>';
      } else if (r.type === 'treasure') body = '<div class="ds">Essence, materials and maybe a Realm Fragment — no fight.</div>';
      else if (r.type === 'rest') body = '<div class="ds">Recover 40% HP and all mana.</div>';
      else if (r.type === 'event') body = '<div class="ds">Something unusual. You choose what to do.</div>';
      return '<div class="card dg-room ' + r.type + '"><div class="row between"><h3>' + ROOM_ICON[r.type] + ' ' + ROOM_NAME[r.type] + '</h3></div>' + body +
        '<button class="btn ' + (r.type === 'boss' ? 'primary' : '') + '" data-action="dgChoose" data-i="' + i + '" style="margin-top:8px">Enter</button></div>';
    },
    build() {
      const st = MD.state, DG = MD.dungeons, R = MD.data.dungeonRules;
      if (DG.active()) {
        const run = DG.run(), d = DG.def(run.id), sa = run.satchel;
        const satchel = '◆ ' + fmt(sa.essence) + ' Essence' + (sa.fragments ? ' · ✦ ' + sa.fragments + ' Fragments' : '') + Object.keys(sa.items).map(k => ' · ' + MD.data.items[k].icon + ' ' + sa.items[k] + ' ' + esc(MD.data.items[k].name)).join('');
        // Boons: stacked counts with what they add in total (e.g. Might ×2 · +40% ATK), plus the run's combined bonus
        const BN = MD.data.boons, bcount = {}; for (const b of run.boons) bcount[b] = (bcount[b] || 0) + 1;
        const bonusText = mods => mods.lootPct != null && Object.keys(mods).length === 1 ? ['+' + MD.fmtPct(mods.lootPct) + ' loot in the satchel'] : Object.keys(mods).map(k => k === 'lootPct' ? '+' + MD.fmtPct(mods[k]) + ' loot in the satchel' : MOD_LABELS[k] ? MOD_LABELS[k](mods[k]) : k);
        const scaled = (b, n) => { const m = {}; for (const k in BN[b].mods) m[k] = BN[b].mods[k] * n; return m; };
        const boons = run.boons.length ? '<div class="boon-list">' + Object.keys(bcount).map(b => '<span class="chip weak boon-chip" title="' + esc(BN[b].text) + ' per boon">' + BN[b].icon + ' ' + esc(BN[b].name) + (bcount[b] > 1 ? ' ×' + bcount[b] : '') + ' · <b>' + esc(bonusText(scaled(b, bcount[b])).join(', ')) + '</b></span>').join(' ') + '</div>' : '<span class="dim">none yet</span>';
        let main;
        if (run.boonChoice) {
          main = '<div class="section-title"><h2>Choose a boon</h2><span class="dim">lasts until the run ends · boons stack</span></div><div class="grid grid-cards">' + run.boonChoice.map(b => {
            const have = bcount[b] || 0;
            return '<div class="card dg-room boon-card"><h3>' + BN[b].icon + ' ' + esc(BN[b].name) + (have ? ' <span class="chip">have ×' + have + '</span>' : '') + '</h3>' +
              '<p class="boon-add">' + esc(bonusText(BN[b].mods).join(', ')) + '</p>' +
              (have ? '<p class="dim" style="margin:0 0 6px;font-size:12.5px">Total after taking it: <b>' + esc(bonusText(scaled(b, have + 1)).join(', ')) + '</b></p>' : '') +
              '<button class="btn primary" data-action="dgBoon" data-id="' + b + '">Take it</button></div>';
          }).join('') + '</div>';
        } else if (run.event) {
          const ev = MD.data.dungeonEvents[run.event];
          main = '<div class="card"><div class="card-head"><h2>' + ev.icon + ' ' + esc(ev.name) + '</h2></div><p class="muted">' + esc(ev.text) + '</p><div class="row">' + ev.options.map(o => '<button class="btn" data-action="dgEvent" data-opt="' + o.id + '">' + esc(o.label) + '</button>').join('') + '</div></div>';
        } else if (run.room) {
          main = '<div class="card"><p>Fighting <b>' + esc(MD.data.enemies[run.room.enemy].name) + '</b> (' + ROOM_NAME[run.room.type] + ', ' + MD.threat.of(MD.data.enemies[run.room.enemy], run.room.mult) + ').</p><div class="row"><button class="btn primary" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="dgGiveUp">Give up (keep half)</button></div></div>';
        } else {
          main = '<div class="section-title"><h2>Floor ' + run.floor + (DG.isBossFloor(run.floor) ? ' — guardian floor' : '') + '</h2><span class="dim">pick a room · HP does not regenerate between rooms</span></div>' +
            '<div class="grid grid-cards">' + run.choices.map(PANELS.dungeons.roomCard).join('') + '</div>' +
            '<div class="row" style="margin-top:12px"><button class="btn" data-action="dgLeave">Leave with the satchel</button><span class="dim" style="font-size:12.5px">Leaving between rooms keeps everything; dying keeps ' + Math.round(MD.dungeons.deathKeep() * 100) + '%.</span></div>';
        }
        const le = run.lastEvent;
        if (le) main = '<div class="dg-result ' + le.kind + '" role="status"><span class="ic">' + le.icon + '</span><div><b>' + esc(le.name) + '</b><div>' + esc(le.text) + '</div></div></div>' + main;
        return PANELS.ciel('dungeons') + '<div class="card"><div class="card-head"><h2>' + d.icon + ' ' + esc(d.name) + '</h2><span class="kicker">floor ' + run.floor + ' · ' + MD.threat.text(MD.threat.poolEp(DG.pool(run.id), DG.threat(run.id, run.floor)), true) + ' · best ' + (st.dungeons.best[run.id] || 0) + '</span></div>' +
          '<dl class="kv"><dt>HP</dt><dd>' + fmt(Math.max(0, st.player.hp)) + ' / ' + fmt(MD.stats.get().maxHp) + '</dd><dt>Satchel</dt><dd>' + satchel + '</dd><dt>Boons</dt><dd>' + boons + '</dd></dl></div>' + main;
      }
      const cards = Object.keys(MD.data.dungeons).map(id => {
        const d = MD.data.dungeons[id], un = DG.unlocked(id), best = st.dungeons.best[id] || 0, relic = MD.data.equipment[d.relic];
        if (DG.hidden(id)) { const R0 = MD.data.realms[d.realm]; // a secret realm's dungeon stays secret until the realm opens (or you have been inside before)
          return '<div class="card raid-card locked dashed"><div class="card-head"><h2>✧ ???</h2><span class="kicker">hidden dungeon</span></div><p class="muted">A dungeon in a realm you have not found yet.</p>' + (R0.secretHint ? '<p class="dim" style="font-size:12.5px;margin:0">' + esc(R0.secretHint) + '</p>' : '') + '</div>'; }
        const ms = Object.keys(DG.MILESTONES).map(f => { const m = DG.MILESTONES[f], done = st.dungeons.milestones[id + ':' + f]; return '<span class="chip' + (done ? ' weak' : '') + '">' + (done ? '✓ ' : '') + 'F' + f + ': ' + (m.ep ? '+' + m.ep + ' EP' : m.relic ? esc(relic.name) : '+' + m.fragments + ' ✦') + '</span>'; }).join(' ');
        // The deep-floor secret: ??? (with a hint) until claimed
        const secretChip = DG.SECRET_KINDS.map(w => { const sc = d[w]; if (!sc) return ''; return DG.secretClaimed(id, w) ? ' <span class="chip weak secret-chip">✓ F' + sc.floor + ': ' + esc(DG.secretName(sc)) + '</span>' : ' <span class="chip secret-chip" data-tip="' + esc(sc.hint) + '">✧ F' + sc.floor + ': ???</span>'; }).join('');
        const reqs = un ? '' : '<ul class="reqs">' + d.unlock.concat([{ type: 'realm', realm: d.realm }]).map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
        return '<div class="card raid-card' + (un ? '' : ' locked') + '"><div class="card-head"><h2>' + d.icon + ' ' + esc(d.name) + '</h2><span class="kicker">' + esc(MD.data.realms[d.realm].name) + ' · from ' + MD.threat.text(MD.threat.poolEp(DG.pool(id), d.baseMult), true) + ', +' + +((d.growth - 1) * 100).toFixed(1) + '%/floor, half past F' + R.DEEP_FROM + ', a quarter past F' + R.ABYSS_FROM + '</span></div>' +
          reqs + loreBox(d.desc, 'dungeon-' + id) +
          '<div style="margin:6px 0">' + ms + secretChip + '</div>' +
          '<div class="dim" style="font-size:12px">Floor 10 relic (dungeon-exclusive): <b>' + esc(relic.name) + '</b> — ' + esc(modText(relic.mods).join(', ')) + '. Guardian floors past 10 have a ' + Math.round(R.RELIC_REPEAT_CHANCE * 100) + '% chance to drop it again (better quality kept).</div>' +
          '<div class="row between" style="margin-top:10px"><span class="dim">Deepest floor: ' + best + ' · runs: ' + fmt(st.dungeons.runsBy[id] || 0) + '</span><button class="btn primary" data-action="dgEnter" data-id="' + id + '" data-can="dgEnter:' + id + '">' + (st.realm.current === d.realm ? 'Enter' : 'Travel & enter') + '</button></div></div>';
      }).join('');
      return PANELS.ciel('dungeons') + '<div class="section-title"><h2>Dungeons</h2><span class="dim">roguelike delves · choose rooms, collect boons, push deeper · active play only</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:-4px">Every floor offers 2–3 rooms; every ' + R.BOSS_EVERY + 'th floor is a guardian. Loot gathers in your satchel: leave between rooms to keep it all, or die and keep half. HP carries from room to room. Kills still give their normal Essence, XP, analysis and absorption.</p>' +
        '<div class="grid grid-2">' + cards + '</div>' + (st.dungeons.runs ? '<p class="dim" style="font-size:12.5px;margin-top:8px">' + fmt(st.dungeons.runs) + ' dungeon runs in total' + (Object.values(st.dungeons.runsBy).reduce((a, b) => a + b, 0) < st.dungeons.runs ? ' (runs before v1.98.0 were not counted per dungeon)' : '') + '.</p>' : '');
    }
  };

  /* ---------------- Duplicates / Expeditions ---------------- */
  function itemList(m, rate) {
    const ks = Object.keys(m || {}).filter(k => m[k] >= (rate ? 0.05 : 1) && MD.data.items[k]);
    return ks.length ? ks.map(k => '<span class="chip" title="' + esc(MD.data.items[k].name) + '">' + MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) + ' ' + (rate ? '≈' + fmt(m[k], 1) + '/h' : '×' + fmt(m[k])) + '</span>').join(' ') : '';
  }
  PANELS.duplicates = {
    build() {
      const X = MD.expeditions, st = MD.state;
      if (!X.unlocked()) return '<div class="card future-panel"><div class="card-head"><h2>Duplicates</h2><span class="chip">Locked</span></div><p class="muted">Research <b>Body Double</b> (Great Sage, needs the Demon Slime evolution) to split off copies of yourself and send them to farm zones you have cleared — even while you are away.</p></div>';
      const pw = X.power(), slots = X.slots();
      const active = slots.map((x, i) => {
        const xi = X.idx(x), z = MD.data.realms[x.realm].zones[xi], h = X.hunt(x), o = X.odds(x.realm, xi, h);
        return '<div class="item-row active"><div class="ic">⧉</div><div class="body"><div class="nm">' + esc(z.name) + ' <span class="dim">· ' + esc(MD.data.realms[x.realm].name) + '</span></div><div class="ds">≈ ' + fmt(o.rates.essence * 3600) + ' Essence/h · ' + fmt(o.rates.encountersPerSec * 3600 * (1 - o.lossShare)) + ' fights/h · earned ' + fmt(x.earned.essence) + ' so far · ' + x.earned.kills + ' kills' +
          (o.lossShare > 0 ? ' · <span class="c-bad">at risk (' + MD.fmtPct(o.lossShare) + ' of fights unwinnable)</span>' : '') + '</div>' +
          '<div class="ds dup-mats"><span class="dim">Materials farmed:</span> ' + (itemList(x.earned.items) || '<span class="dim">none yet</span>') + '</div>' +
          '<div class="ds dup-mats"><span class="dim">' + (isFinite(X.lifetime(x.realm, xi, h)) ? 'Expected while it lasts (~' + MD.fmtTime(X.lifetime(x.realm, xi, h)) + ' on average):' : 'Expected:') + '</span> ' + (itemList(X.materialRates(x.realm, xi, h), true) || '<span class="dim">' + (st.predator.autoAbsorb ? 'nothing absorbable here' : 'turn on auto-absorb to collect materials') + '</span>') + '</div>' +
          '</div><div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (MD.sage.has('scentTracking') ? '<button class="btn sm ghost" data-action="dupHuntPick" data-i="' + i + '" data-tip="Give this duplicate a hunt target (Scent Tracking)">🎯 ' + (h ? esc(MD.data.enemies[h].name) : 'Hunt') + '</button>' : '') + '<button class="btn sm ghost" data-action="recallDup" data-i="' + i + '">Recall</button></div></div>';
      }).join('') || '<p class="muted">No duplicates deployed.</p>';
      const targets = MD.realms.list().filter(r => r.implemented && MD.realms.unlocked(r.id)).map(r => {
        let n = 0, safe = 0;
        const rows = r.zones.map((z, i) => {
          if (!MD.combat.zoneClearedIn(r.id, i)) return '';
          const o = X.odds(r.id, i), c = X.deployCost(r.id, i), busy = slots.some(x => x.realm === r.id && x.zone === z.id), l = itemList(X.materialRates(r.id, i), true), lt = X.lifetime(r.id, i);
          n++; if (!(o.lossShare > 0)) safe++;
          return '<div class="dup-zone' + (busy ? ' busy' : '') + (o.lossShare > 0 ? ' risky' : '') + '"><div class="row between"><b class="nm">' + esc(z.name) + '</b><span class="chip" data-tip="Zone level ×' + z.mult + '">' + MD.threat.zone(z, 'bare') + '</span></div>' +
            '<div class="ds">◆ ' + fmt(o.rates.essence * 3600) + '/h · ' + z.pool.map(p => MD.data.enemies[p.enemy].icon).join('') + ' · ' + (o.lossShare > 0 ? '<span class="c-bad" data-tip="Great Sage: ' + MD.fmtPct(o.lossShare) + ' of fights here would destroy a duplicate' + (isFinite(lt) ? ' (it lasts ~' + MD.fmtTime(lt) + ')' : '') + '.">⚠ ' + MD.fmtPct(o.lossShare) + ' risk</span>' : '<span class="c-good">safe</span>') + '</div>' +
            (l ? '<div class="ds dup-mats">' + l + '</div>' : '') +
            (busy ? '<span class="chip weak">Deployed</span>' : '<button class="btn sm" data-action="deployDup" data-realm="' + r.id + '" data-zone="' + i + '" data-can="deploy:' + r.id + '|' + i + '">Deploy · ◆ ' + fmt(c.essence) + ' · ' + c.mana + ' MP</button>') + '</div>';
        }).join('');
        return rows ? '<details class="rgroup"' + (safe || r.id === st.realm.current || slots.some(x => x.realm === r.id) ? ' open' : '') + ' data-dk="dup-' + r.id + '"><summary><span>' + esc(r.name) + '</span><span class="dim">' + n + ' cleared zone' + (n > 1 ? 's' : '') + ' · ' + safe + ' safe</span></summary><div class="dup-grid">' + rows + '</div></details>' : '';
      }).join('') || '<p class="muted">Clear a zone first; duplicates only go where you have already won.</p>';
      return '<div class="card"><div class="card-head"><h2>Duplicates</h2><span class="kicker">' + slots.length + '/' + X.slotCount() + ' deployed · ' + MD.fmtPct(pw) + ' of your power</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0 0 6px">Duplicates farm Essence, materials and analysis, absorb on your behalf (counts toward decoding) and keep working offline. They never fight bosses or raids. Duplicate mastery, research and species raise their power.</p>' +
        '<p class="dim" style="font-size:12px;margin:0 0 8px">Slots: ' + X.slotSources().map(x => '<span class="' + (x.ok ? 'c-good' : '') + '">' + (x.ok ? '✓ ' : '○ ') + esc(x.text) + '</span>').join(' · ') + '</p>' +
        '<div class="list cols-2">' + active + '</div></div>' +
        '<div class="section-title" style="margin-top:14px"><h2>Send a duplicate</h2><span class="dim">realms with a safe zone, your current realm and deployed realms start open · click to fold</span></div>' + targets;
    }
  };

  /* ---------------- Evolution ---------------- */
  function reqList(reqs) {
    return '<ul class="reqs">' + reqs.map(r => {
      const c = MD.evolution.check(r);
      return '<li class="' + (c.ok ? 'ok' : c.locked ? 'locked' : '') + '">' + (c.ok ? '✓' : c.locked ? '🔒' : '✗') + ' ' + esc(c.text) + (c.have != null && !c.ok ? ' <span class="dim">(' + fmt(c.have) + ')</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function chain(list, cur) {
    return '<div class="chain">' + list.map((t, i) => '<span class="chain-step' + (i === cur ? ' cur' : i < cur ? ' past' : '') + '">' + esc(t.name) + '</span>').join('<span class="chain-arrow">→</span>') + '</div>';
  }
  PANELS.evolution = {
    /** Attuned Paths: which archetypes are active (v1.75.0). */
    pathCard() {
      const E = MD.evolution, P = E.paths(), A = MD.data.archetypes, C = MD.data.archetypeConfig;
      const nm = k => k ? '<b style="color:' + A[k].color + '">' + esc(A[k].name) + '</b>' : '<span class="dim">— none —</span>';
      return '<div class="card path-card"><div class="card-head"><h2>Attuned Paths</h2><span class="kicker">' + esc(E.title()) + '</span></div>' +
        '<div class="path-slots"><div><span class="kicker">★ Primary</span><div>' + nm(P.primary) + '</div><div class="dim" style="font-size:12px">every node you own, its keystone and its ranks</div></div>' +
        '<div><span class="kicker">☆ Secondary</span><div>' + nm(P.secondary) + '</div><div class="dim" style="font-size:12px">its first ' + C.secondaryNodes + ' nodes at ' + Math.round(C.secondaryPower * 100) + '%</div></div></div>' +
        (E.reattuning() ? '<div class="event-strip" role="note">🔄 <b>Re-attuning</b> — archetype effects at ' + Math.round(C.reattunePower * 100) + '% for <span class="mono" data-until="' + P.until + '"></span></div>' : '') +
        '<p class="muted" style="font-size:13px;margin-bottom:0">Nodes you own stay owned, but only your two paths apply; the others rest. Filling an empty path is free; changing one re-attunes you for ' + C.reattuneMin + ' minutes. Mastered archetypes earn ranks on the primary path.</p></div>';
    },
    build() {
      const E = MD.evolution, st = MD.state, src = MD.data.epSources;
      const sp = E.nextSpecies();
      const speciesCard = '<div class="card"><div class="card-head"><h2>Species</h2><span class="kicker">' + esc(E.species().name) + '</span></div>' +
        chain(MD.data.species, E.ev().species) +
        '<p class="muted" style="margin-top:8px">' + esc(E.species().desc) + '</p>' +
        (sp ? '<div class="next"><div class="kicker">Next: ' + esc(sp.name) + ' · ' + sp.cost + ' EP</div><p class="muted" style="margin:4px 0">' + esc(sp.desc) + '</p>' +
          (sp.unlocks ? '<ul class="fx">' + sp.unlocks.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + reqList(sp.req) +
          '<button class="btn primary" data-action="evolveSpecies" data-can="species">Evolve · ' + sp.cost + ' EP</button></div>' : '<p class="c-good">Final form reached.</p>') + '</div>';
      const uniq = ['greatSage', 'predator'].map(sk => {
        const list = MD.data.uniques[sk], cur = E.tier(sk), n = E.nextUnique(sk);
        return '<div class="card"><div class="card-head"><h2>' + esc(E.uniqueName(sk)) + '</h2><span class="kicker">' + esc(list[cur].title) + '</span></div>' +
          chain(list, cur) +
          '<ul class="fx" style="margin-top:8px">' + list[cur].effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          (n ? '<div class="next"><div class="kicker">Next: ' + esc(n.name) + ' · ' + n.cost + ' EP</div><p class="sage-voice" style="margin:4px 0">' + esc(n.title) + '</p><ul class="fx">' + n.effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + reqList(n.req) +
            '<button class="btn primary" data-action="evolveUnique" data-skill="' + sk + '" data-can="unique:' + sk + '">Evolve · ' + n.cost + ' EP</button></div>' : '<p class="c-good">Final form reached.</p>') + '</div>';
      }).join('');
      const tracks = Object.keys(MD.data.archetypes).map(k => {
        const a = MD.data.archetypes[k], have = E.nodes(k), att = E.attunement(k), next = a.thresholds[Math.min(have, 4)];
        const nodes = a.nodes.map((nd, i) => {
          const ns = E.nodeStatus(k, i);
          const pw = ns.state === 'owned' ? E.nodePower(k, i) : 1, tag = ns.state !== 'owned' ? '' : pw === 0 ? ' <span class="chip">dormant</span>' : pw < 1 ? ' <span class="chip">×' + pw + '</span>' : '';
          return '<li class="node ' + ns.state + (ns.state === 'owned' && pw === 0 ? ' dormant' : '') + '"><span class="dot"></span><div><b>' + esc(nd.name) + '</b>' + (i === 4 ? ' <span class="dim">keystone</span>' : '') + tag + ' <span class="dim">· ' + nd.cost + ' EP</span><div class="ds">' + esc(nd.text) + '</div>' +
            (ns.state !== 'owned' && ns.state !== 'ready' && ns.state !== 'later' ? '<div class="dim" style="font-size:12px">' + esc(ns.why) + '</div>' : '') + '</div></li>';
        }).join('');
        const st0 = E.nodeStatus(k, have), path = E.pathOf(k), rk = E.rank(k), rs = E.rankStatus(k);
        const pathBtns = '<div class="row" style="margin:6px 0">' + (path === 'primary' ? '<span class="chip weak">★ Primary path</span>' : '<button class="btn sm" data-action="setPath" data-slot="primary" data-track="' + k + '">Make primary</button>') +
          (path === 'secondary' ? '<span class="chip">☆ Secondary path</span>' : '<button class="btn sm" data-action="setPath" data-slot="secondary" data-track="' + k + '">Make secondary</button>') + '</div>';
        const ranks = have >= 5 ? '<div class="bar-label" style="margin-top:6px"><span>Rank ' + rk + ' / ' + MD.data.archetypeConfig.rankMax + (rk ? ' · ' + esc(a.rankText) + ' each' + (path === 'primary' ? '' : ' (primary only)') : '') + '</span>' +
          (rs.state === 'maxed' ? '<b>max</b>' : '<b class="nowrap">' + fmt(att) + ' / ' + fmt(E.rankNeed(k, rk + 1)) + '</b>') + '</div>' +
          (rs.state === 'maxed' ? '' : '<button class="btn sm" data-action="buyRank" data-track="' + k + '" data-can="rank:' + k + '">Rank ' + (rk + 1) + ' · ' + E.rankCost(rk + 1) + ' EP</button>') : '';
        return '<div class="card arch' + (path ? ' on-path' : ' dormant-arch') + '" style="--arch:' + a.color + '"><div class="card-head"><h2>' + esc(a.name) + '</h2><span class="kicker">' + have + '/5' + (rk ? ' · R' + rk : '') + '</span></div>' +
          pathBtns +
          '<p class="muted" style="font-size:13px">' + esc(a.desc) + '</p>' +
          '<div class="bar-label"><span>Attunement: ' + esc(a.attune.label) + '</span><b class="nowrap">' + fmt(att) + (have < 5 ? (att >= next ? ' ✓' : ' / ' + fmt(next)) : '') + '</b></div><div class="bar"><i style="width:' + (have >= 5 ? 100 : Math.min(100, 100 * att / next)).toFixed(0) + '%;background:' + a.color + '"></i></div>' +
          '<ul class="nodes">' + nodes + '</ul>' +
          '<div class="row">' + (have < 5 ? '<button class="btn" data-action="buyNode" data-track="' + k + '" data-can="node:' + k + '">Gain ' + esc(a.nodes[have].name) + ' · ' + a.nodes[have].cost + ' EP</button>' : '<span class="chip weak">Mastered</span>') +
          (have ? '<button class="btn sm danger" data-action="respecTrack" data-track="' + k + '" data-can="respec:' + k + '">Respec · ◆ ' + fmt(E.respecCost()) + '</button>' : '') + '</div>' + ranks + '</div>';
      }).join('');
      return '<div class="grid grid-2">' +
        '<div class="card ep-card"><div class="card-head"><h2>Evolution Points</h2><span class="kicker">Archetype: ' + esc(E.title()) + '</span></div>' +
        '<div class="ep-big">' + fmt(E.ep()) + ' <span>EP</span></div>' +
        '<p class="muted" style="font-size:13px">Every point is a choice: species, unique skills, archetype nodes and ability branches all compete for the same EP. Respecs refund EP but cost Essence.</p>' +
        '<details data-dk="ep-src"><summary>How to earn EP</summary><ul class="fx"><li>Clear a zone: ' + src.zoneClear + ' EP</li><li>Defeat a boss: ' + Object.keys(src.boss).map(b => { const r = MD.statistics.enemyRealm(b); return (r && MD.realms.secretHidden(r) ? '???' : MD.data.enemies[b].name) + ' ' + src.boss[b]; }).join(', ') + ' EP</li>' +
        '<li>Every ' + src.levelEvery + ' player levels: 1 EP</li><li>Every ' + src.predatorEvery + ' Predator levels: 1 EP</li><li>Every ' + src.sageEvery + ' Great Sage levels: 1 EP</li>' +
        '<li>An ability reaching mastery ' + src.masteryAt.join(' / ') + ': 1 EP</li><li>Discovering a synergy: ' + src.synergy + ' EP</li></ul></details></div>' +
        speciesCard + '</div>' +
        '<div class="section-title"><h2>Unique Skills</h2><span class="dim">Great Sage → Raphael → Ciel · Predator → Gluttony → Beelzebuth → Azathoth</span></div><div class="grid grid-2">' + uniq + '</div>' +
        '<div class="section-title"><h2>Archetypes</h2><span class="dim">nodes 4–5 need Demon Slime · attunement grows from how you play</span></div>' + PANELS.evolution.pathCard() + '<div class="grid grid-cards">' + tracks + '</div>' +
        '<p class="dim" style="margin-top:14px;font-size:12.5px">Ability evolution branches are chosen on each ability card in the Abilities tab.' +
        (E.raphael() ? '</p><div style="margin-top:8px">' + toggle(MD.state.automation.autoModes, 'toggleAutoModes', 'Raphael switches ability modes per enemy') + '</div>' : '</p>');
    }
  };
  PANELS.tower = {
    /** A floor event waiting on the stairs (Combat banner and Tower tab). */
    eventCard() {
      const T = MD.tower, c = MD.state.tower.climb; if (!c || !c.event) return '';
      const ev = MD.data.towerEvents[c.event.id], left = Math.max(0, MD.data.towerEventConfig.autoAfter - (Date.now() - c.event.at) / 1000);
      return '<div class="card tower-event"><div class="card-head"><h3>' + ev.icon + ' ' + esc(ev.name) + '</h3><span class="kicker">before floor ' + c.floor + '</span></div><p class="muted" style="margin:0 0 8px;font-size:13px">' + esc(ev.text) + '</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + ev.options.map((o, i) => '<button class="btn' + (i === 0 ? ' primary' : o.id === 'leave' ? ' ghost' : '') + '" data-action="towerEvent" data-v="' + o.id + '" data-can="towerEvent:' + o.id + '" data-tip="' + esc(o.desc) + '">' + esc(o.label) + (o.cost ? ' · ◆ ' + fmt(T.optionCost(o)) : '') + '</button>').join('') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + ev.options.map(o => '<b>' + esc(o.label) + ':</b> ' + esc(o.desc)).join(' · ') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:4px">The climb waits for you' + (MD.evolution.tier('greatSage') >= 1 && MD.state.ciel.rooms !== false ? ' — Raphael will choose in a moment.' : ' (you walk on by yourself after ' + Math.ceil(left) + 's).') + '</div></div>';
    },
    floorRow(f, cur, given) {
      const fl = given || MD.tower.floor(f), e = MD.data.enemies[fl.enemy], k = MD.tower.k(), known = MD.sage.analysis(e.id) > 0 || MD.state.stats.killsBy[e.id];
      const o = MD.combat.estimate(e, fl.mult);
      return '<div class="item-row' + (cur ? ' active' : '') + '"><div class="ic">' + (fl.boss ? '★' : f) + '</div><div class="body"><div class="nm">' + (fl.boss ? 'Floor ' + f + ' — guardian: ' : 'Floor ' + f + ': ') + (known ? e.icon + ' ' + esc(e.name) : '❔ Unknown foe') + (fl.rift ? '' : ' <span class="chip">' + MD.threat.of(e, fl.mult, 'bare') + '</span>') + '</div>' +
        '<div class="ds">' + (fl.rules.length ? fl.rules.map(r => '<span class="chip status bad" title="' + esc(MD.data.towerRules[r].text(k)) + '">' + MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name) + ': ' + esc(MD.data.towerRules[r].text(k)) + '</span>').join(' ') : '<span class="dim">no rules</span>') + '</div>' +
        '<div class="ds ' + (o.win ? '' : 'c-bad') + '">Great Sage (before rules): ' + (o.win ? (o.margin > 2 ? 'a safe win' : 'winnable') : 'you would probably lose') + '</div></div></div>';
    },
    build() {
      const RF = MD.rift, open = RF.unlocked();
      if (MD.tower.rift()) U.towerView = 'rift'; else if (MD.tower.active()) U.towerView = 'tower';
      const V = open ? U.towerView : 'tower';
      const tabs = '<div class="subtabs">' + [['tower', '♜ Infinite Tower'], ['rift', '🌀 Multiverse Rift' + (open ? '' : ' 🔒')]].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="towerView" data-v="' + t[0] + '"' + (t[0] === 'rift' && !open ? ' data-tip="Defeat the final boss of the last realm (' + esc(MD.data.enemies[MD.ascension.finalBoss().boss].name) + ') to tear the Rift open."' : '') + '>' + t[1] + '</button>').join('') + '</div>';
      return tabs + (V === 'rift' ? PANELS.tower.rift() : PANELS.tower.towerView());
    },
    rift() {
      const RF = MD.rift, s = RF.st(), cfg = MD.data.riftConfig, wk = RF.weekly(), bn = MD.data.riftBoons[wk.boon], k = MD.tower.k();
      RF.roll();
      const rules = wk.rules.map(r => '<span class="chip status bad" title="' + esc(MD.data.towerRules[r].text(1)) + '">' + MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name) + ': ' + esc(MD.data.towerRules[r].text(1)) + '</span>').join(' ');
      const head = '<div class="card"><div class="card-head"><h2>🌀 Multiverse Rift</h2><span class="kicker">this week: floor ' + s.best + ' · best ever: ' + s.bestEver + ' · 💠 ' + fmt(s.shards) + ' Rift Shards</span></div>' +
        '<p class="muted" style="font-size:13px">Space tears open beyond the last realm. Enemies from every world, one per floor, starting where the last realm ends (×' + fmt(RF.base()) + ', +' + +((cfg.GROWTH - 1) * 100).toFixed(1) + '% per floor); every ' + cfg.BOSS_EVERY + 'th floor a guardian. One life per run; you recover ' + Math.round(RF.heal() * 100) + '% HP between floors. Every floor gives Rift Shards (' + cfg.SHARDS(1) + ' + 1 per 10 floors, guardians ×' + cfg.BOSS_SHARDS + ').</p>' +
        '<div class="section-title"><h3>This week</h3><span class="dim" data-until="' + RF.weekEnds() + '">new set in ' + MD.fmtTime((RF.weekEnds() - Date.now()) / 1000) + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap;gap:6px">' + rules + ' <span class="chip status good">' + bn.icon + ' ' + esc(bn.name) + ': ' + esc(bn.text) + '</span></div>' +
        (s.history.length ? '<p class="dim" style="font-size:12.5px;margin:8px 0 0">Earlier weeks: ' + s.history.map(h => 'floor ' + h.best + ' (' + new Date(RF.weekStart(h.week)).toLocaleDateString() + ')').join(' · ') + '</p>' : '') + '</div>';
      let body;
      if (RF.active()) {
        const c = MD.state.tower.climb, rows = []; for (let f = c.floor; f < c.floor + 3; f++) rows.push(PANELS.tower.floorRow(f, f === c.floor, RF.floor(f, c.week)));
        body = '<div class="section-title"><h2>In the Rift — floor ' + c.floor + '</h2><span class="dim">started at floor ' + c.start + '</span></div><div class="list">' + rows.join('') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="towerLeave">Leave the Rift</button></div>';
      } else {
        const starts = RF.starts(), rows = []; for (let f = s.best + 1; f < s.best + 3; f++) rows.push(PANELS.tower.floorRow(f, false, RF.floor(f)));
        body = '<div class="section-title"><h2>Enter the Rift</h2><span class="dim">from floor 1 or a checkpoint of this week (every ' + cfg.CHECKPOINT + ')</span></div>' +
          '<div class="row" style="flex-wrap:wrap">' + starts.map(f => '<button class="btn' + (f === starts[starts.length - 1] ? ' primary' : '') + '" data-action="riftStart" data-f="' + f + '" data-can="riftStart:' + f + '">Floor ' + f + '</button>').join('') + '</div>' +
          '<div class="section-title"><h2>Next floors</h2></div><div class="list">' + rows.join('') + '</div>';
      }
      const SH = MD.data.riftShop, shop = Object.keys(SH).map(id => { const it = SH[id], g = it.kind === 'gear' ? MD.data.equipment[it.equip] : null, out = RF.soldOut(id), lv = RF.level(id);
        const name = g ? g.name : it.name, desc = g ? g.desc + ' ' + modText(g.mods, 1).join(' · ') : typeof it.text === 'function' ? it.text(lv + 1) : (it.text || (it.kind === 'title' ? 'A title for your name (Achievements tab).' : ''));
        return '<div class="item-row' + (out ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(name) + (g ? ' <span class="rarity ' + g.rarity + '">' + esc(MD.data.gearGrades[g.rarity].name) + '</span>' : '') + (it.kind === 'level' ? ' <span class="lv">' + lv + '/' + it.max + '</span>' : it.kind === 'factor' && lv ? ' <span class="dim">bought ' + lv + '×</span>' : '') + '</div><div class="ds">' + esc(desc) + '</div></div>' +
          (out ? '<span class="chip weak">' + (it.kind === 'level' ? 'Max' : 'Owned') + '</span>' : '<button class="btn sm" data-action="riftBuy" data-id="' + id + '" data-can="riftBuy:' + id + '">💠 ' + RF.cost(id) + '</button>') + '</div>'; }).join('');
      return '<div class="grid grid-2"><div class="stack">' + head + '<div class="card">' + body + '</div></div><div class="card"><div class="card-head"><h2>Rift shop</h2><span class="kicker">💠 ' + fmt(s.shards) + ' Rift Shards</span></div><div class="list">' + shop + '</div></div></div>';
    },
    towerView() {
      const T = MD.tower, st = MD.state, tw = st.tower, c = MD.data.towerConfig;
      if (!T.unlocked()) return '<div class="card"><div class="card-head"><h2>♜ Infinite Tower</h2><span class="chip">Locked</span></div><p class="muted">Endless floors. Each one has a single opponent drawn from every realm, and from floor ' + c.RULES_FROM + ' on, rules that change how the fight works.</p>' +
        '<ul class="reqs">' + c.unlock.map(q => { const r = MD.evolution.check(q); return '<li class="' + (r.ok ? 'ok' : '') + '">' + (r.ok ? '✓' : '✗') + ' ' + esc(r.text) + '</li>'; }).join('') + '</ul></div>';
      const preview = T.R().towerCartography ? 5 : 1;
      const auto = T.R().towerAutomation ? '<div style="margin-top:8px">' + toggle(tw.autoRetry, 'towerAutoRetry', 'Climbing Routine: start again from the best checkpoint after a defeat') + '</div>' : '';
      const head = '<div class="card"><div class="card-head"><h2>♜ Infinite Tower</h2><span class="kicker">record: floor ' + tw.best + ' · climbs: ' + tw.climbs + '</span></div>' +
        '<p class="muted" style="font-size:13px">One opponent per floor, from every realm; every ' + c.BOSS_EVERY + 'th floor is a guardian. From floor ' + c.RULES_FROM + ' each floor has rules (a second from ' + c.TWO_RULES_FROM + ', a third from ' + c.THREE_RULES_FROM + '). Floors are always the same. Between floors you recover ' + Math.round((T.R().ascentMomentum ? 0.5 : c.HEAL_BETWEEN) * 100) + '% HP and ' + Math.round(c.MANA_BETWEEN * 100) + '% mana — nothing else heals. A defeat ends the climb; your record stays.</p>' +
        '<p class="dim" style="font-size:12.5px;margin:0">First clears: Essence and a Realm Fragment per floor; guardian floors give 3 Fragments, a Tower Seal and 2 EP. Checkpoints every ' + T.checkpointEvery() + ' floors. About one floor in seven has an event on the stairs — a merchant, a cursed treasure, a shortcut, a quiet room or a fallen climber\'s notes (' + (tw.events || 0) + ' met).</p>' + auto + '</div>';
      if (T.active()) {
        const cf = tw.climb.floor, rows = []; for (let f = cf; f < cf + preview; f++) rows.push(PANELS.tower.floorRow(f, f === cf));
        return head + PANELS.tower.eventCard() + '<div class="section-title"><h2>Climbing — floor ' + cf + '</h2><span class="dim">started at floor ' + tw.climb.start + '</span></div><div class="list">' + rows.join('') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="towerLeave">Stop climbing</button></div>';
      }
      const starts = T.starts();
      const rows = []; for (let f = tw.best + 1; f < tw.best + 1 + preview; f++) rows.push(PANELS.tower.floorRow(f, false));
      return head + '<div class="section-title"><h2>Start a climb</h2><span class="dim">' + (MD.raids.active() || MD.dungeons.active() ? 'finish your raid or dungeon first' : 'from floor 1 or a checkpoint') + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap">' + starts.map(f => '<button class="btn' + (f === starts[starts.length - 1] ? ' primary' : '') + '" data-action="towerStart" data-f="' + f + '" data-can="towerStart:' + f + '">Floor ' + f + '</button>').join('') + '</div>' +
        '<div class="section-title"><h2>Next unclimbed floor' + (preview > 1 ? 's' : '') + '</h2>' + (preview === 1 ? '<span class="dim">Tower Cartography shows 5</span>' : '') + '</div><div class="list">' + rows.join('') + '</div>';
    }
  };
  PANELS.prestige = {
    build() {
      const showAsc = MD.state.prestige.count > 0 || MD.state.dragon.count > 0;
      if (!showAsc) U.preView = 'life';
      const V = U.preView, tabs = showAsc ? '<div class="subtabs">' + [['life', '☯ Reincarnation'], ['ascension', '🐉 Ascension' + (MD.ascension.canAscend() ? ' <span class="badge-dot"></span>' : '')]].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="preView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' : '';
      return tabs + (V === 'ascension' ? PANELS.prestige.ascension() : PANELS.prestige.life());
    },
    ascension() {
      const AS = MD.ascension, a = MD.state.dragon, pv = AS.preview(), reqs = AS.reqs(), can = reqs.every(r => r.ok);
      const tree = Object.keys(MD.data.dragonTree).map(id => {
        const n = MD.data.dragonTree[id], l = AS.level(id), max = l >= n.max;
        return '<div class="item-row' + (l ? ' active' : '') + '"><div class="ic">' + n.icon + '</div><div class="body"><div class="nm">' + esc(n.name) + ' <span class="lv">' + l + '/' + n.max + '</span></div>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(n.text(l)) : '<span class="dim">Not learned</span>') + (max ? '' : ' · <span class="dim">next: ' + esc(n.text(l + 1)) + '</span>') + '</div>' +
          (id === 'cycleOfRebirth' && l ? '<div class="row" style="gap:8px;margin-top:6px">' + toggle(a.auto.on, 'autoRebirth', 'Reincarnate automatically at') + '<input class="btn sm" type="number" min="1" style="width:90px;text-align:left" data-change="rebirthTarget" value="' + a.auto.target + '" aria-label="Souls target"><span class="dim">Souls</span></div><div class="dim" style="font-size:12px;margin-top:4px">Live play only, outside raids, dungeons and climbs. It never reincarnates a life that could ascend.</div>' : '') + '</div>' +
          (max ? '<span class="chip weak">Max</span>' : '<button class="btn sm" data-action="dragonBuy" data-id="' + id + '" data-can="dragonBuy:' + id + '">' + AS.cost(id) + ' DF</button>') + '</div>';
      }).join('');
      const keep = ['Everything reincarnation keeps: abilities, gear, analysis, achievements, records, allies, pups, shadows…', 'The Dragon Tree and your Dragon Factors', 'Lifetime statistics, codes and save slots'];
      const lose = ['Everything reincarnation resets (level, Essence, upgrades, materials, research, realm progress)', '<b>All Souls and the whole Soul Tree</b> (Realm Memory, Expanded Soul, Akashic Records… included)'];
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>🐉 True Dragon Ascension</h2><span class="kicker">' + a.count + ' ascension' + (a.count === 1 ? '' : 's') + ' · ' + fmt(a.totalFactors) + ' Dragon Factors earned</span></div>' +
        '<p class="muted" style="font-size:13px">Veldora is a True Dragon: a being that does not die, only returns. Shed the Soul Tree and become something older — the Souls of every life since your last ascension become <b>Dragon Factors</b>.</p>' +
        '<div class="section-title"><h3>Requirements</h3></div><ul class="fx">' + reqs.map(r => '<li class="' + (r.ok ? 'c-good' : '') + '">' + (r.ok ? '✓ ' : '○ ') + esc(r.text) + '</li>').join('') + '</ul>' +
        '<div class="section-title"><h3>Ascending now would give</h3><b class="c-accent">' + pv.total + ' Dragon Factors</b></div>' +
        '<p class="dim" style="font-size:12.5px;margin-top:0">From ' + fmt(pv.souls) + ' Souls since your last ascension (this life\'s ' + fmt(pv.life) + ' included): √(Souls ÷ ' + MD.data.ascensionRules.DIVISOR + ').</p>' +
        '<div class="grid grid-2" style="margin-top:8px"><div><div class="kicker c-good">You keep</div><ul class="fx">' + keep.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><div class="kicker c-bad">You lose</div><ul class="fx">' + lose.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div>' +
        (can ? '<button class="btn primary" data-action="dragonAscend" style="margin-top:10px">Ascend · +' + pv.total + ' Dragon Factors</button>' : '') + '</div>' +
        '<div class="card"><div class="card-head"><h2>Dragon Tree</h2><span class="kicker">' + fmt(a.factors) + ' Dragon Factors</span></div><p class="muted" style="font-size:13px">Permanent across every ascension.</p><div class="list">' + tree + '</div></div></div>';
    },
    life() {
      const P = MD.prestige, st = MD.state, pr = st.prestige, pv = P.preview(), can = P.canReincarnate();
      const tree = Object.keys(MD.data.soulTree).map(id => {
        const n = MD.data.soulTree[id], l = P.level(id), max = l >= n.max;
        return '<div class="item-row' + (l ? ' active' : '') + '"><div class="ic">' + n.icon + '</div><div class="body"><div class="nm">' + esc(n.name) + ' <span class="lv">' + l + '/' + n.max + '</span></div>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(n.text(l)) : '<span class="dim">Not learned</span>') + (max ? '' : ' · <span class="dim">next: ' + esc(n.text(l + 1)) + '</span>') + '</div></div>' +
          (max ? '<span class="chip weak">Max</span>' : '<button class="btn sm" data-action="soulBuy" data-id="' + id + '" data-can="soulBuy:' + id + '">' + P.cost(id) + ' Souls</button>') + '</div>';
      }).join('');
      // Spoiler protection (v1.98.0, owner): a line that names a realm, its mechanics or its people shows only once you have
      // reached that realm in any life (MD.realms.reached). [text, realm] — realm null = always shown.
      const seen = r => !r || MD.realms.reached(r), pick = L => L.filter(x => seen(x[1])).map(x => x[0]);
      const hidden = L => L.filter(x => !seen(x[1])).length;
      const keepL = [['All abilities, their levels, mastery and evolutions'], ['Gluttony, Raphael and later unique skills'], ['Your gear (quality and levels) and absorbed traits'], ['Great Sage\'s analysis and Insight'], ['Dungeon and Tower records, guild rank, lifetime statistics'], ['Your named allies and their levels'],
        ['Stands, the Stand Arrow\'s record and tarot destinies', 'jojo'], ['Servants, Holy Grail War and Grail Draft titles and the Grail Blessing', 'fate'], ['Meltlilith\'s heart', MD.state.melt && MD.state.melt.heart ? null : 'never'], ['The System: Player Level, stats, job, titles and your Daily Quest streak (an unfinished Job Change trial starts over)', MD.system.awakened() ? null : 'never'], ['Demon Purge: cleared levels, best times and its achievement', MD.codes.redeemed('ripAndTear') ? null : 'never'], ['Simulated Run: records and titles per Path, the weekly bonus', MD.codes.redeemed('paths') ? null : 'never'],
        ['Your walked Path in Honkai: Star Rail (each Path re-opens with its arc\'s raid)', 'starrail'], ['Shion\'s cooking experience (and your current meal)'], ['Souls freed from Terence\'s dolls and your poker record', 'jojo'],
        ['Servant ascension (Masterwork)', 'fate'], ['Hero powers and your best Trust', 'herox'], ['Your best Zenkai record', 'dragonball'], ['Your best Hero Association record', 'onepunch'],
        ['Utility skills: the Room of Spirit and Time\'s stored time, your autopilot switches, the trail — and part of the Treasury\'s vault material', MD.utility.owned().length ? null : 'never'], ['Demon Lord favour from the Walpurgis Banquet'], ['Ranga\'s pups (kennel, pack and a litter on the way), caravans on the road'], ['The Tempest Army: corps levels and missions on the march'], ['Harvest Festival evolutions of your allies'], ['Labyrinth guardians and Masters, treaties, tournament records (dormant until the Labyrinth Gate and the Embassy are rebuilt)'],
        ['Your Shadow Army (soldiers and named shadows)', 'sololeveling'], ['Senshi\'s current meal and what is in his pot', 'delicious'], ['Sukuna\'s fingers you have eaten', 'jujutsu'], ['Your attention in Saiki\'s world (it calms down anyway)', 'saiki'], ['The strain of ascending, if you carry it (it wears off by itself)', 'abyss'],
        ['Isekai Quartet\'s Band Together! record', 'quartet'], ['Your Equivalent Exchange record', 'fma'], ['Gintama\'s current arc and episode count', 'gintama'], ['Your shield counter record', 'shield'], ['The Slime Diaries\' season record', 'diaries'], ['Return by Death Loop stars and Witch\'s Scent', 'rezero'],
        ['Finished Technology projects (the workshop reopens with the Research Institute)'], ['Rift Shards, Rift gear and Rift records'], ['Your Dragon Tree and Dragon Factors'], ['Loadout presets (abilities and gear you still own)'], ['Codes, challenge counters and lore secrets'], ['Total EP: species and archetype nodes are refunded in full']];
      if (MD.state.flags.betweenFound) keepL.push(['The Space Between stays found (it does not wait for the other worlds again), and the pieces of other worlds that Devour the Multiverse kept']);
      const keep = pick(keepL);
      const mats = [['Grail Shards', 'fate'], ['Arrow Fragments', 'jojo'], ['Tarot Cards', 'jojo'], ['Soul Chips', 'jojo']].filter(x => seen(x[1])).map(x => x[0]);
      const standing = [['Trust (To Be Hero X)', 'herox'], ['Zenkai stacks (Dragon Ball)', 'dragonball'], ['Hero Association points (One Punch Man)', 'onepunch']].filter(x => seen(x[1])).map(x => x[0]);
      const loseL = [['Level, Essence, Research Data, upgrades and materials' + (mats.length ? ' — including ' + mats.join(', ') : '')], ['Realm, zone and raid progress (back to the sealed cave)' + (P.level('realmMemory') ? ' — realm unlocks kept (Realm Memory)' : '')], ['Predator and Great Sage levels' + (P.level('sageEcho') ? ' — Great Sage keeps up to level ' + (1 + 3 * P.level('sageEcho')) + ' (Great Sage\'s Echo)' : '') + '; Great Sage keeps the levels its bestiary analysis earned'], ['Research' + (P.level('akashicRecords') >= 2 ? ' — kept (Akashic Records II)' : P.level('akashicRecords') ? ' — automation kept (Akashic Records I)' : '')], ['Species, archetype nodes and ranks (EP refunded; your Attuned Paths stay chosen)'], ['Tempest\'s buildings (the town is rebuilt)'], ['Ciel\'s operations are switched off (this life must clear its dungeons and raids again)'],
        [standing.length ? 'Realm standing: ' + standing.join(', ') + ' start from zero' : '', standing.length ? null : 'never'],
        ['Secret realms open again by their own requirements' + (() => { const D = MD.data, keys = D.realmOrder.filter(r => D.realms[r].secret && MD.realms.unlocked(r)).map(r => { const it = (D.realms[r].unlock || []).find(q => q.type === 'item'); return it && D.items[it.item] ? D.realms[r].name + ' needs ' + D.items[it.item].name + ' in your pocket' : null; }).filter(Boolean); return keys.length ? ' — ' + keys.join(', ') : ''; })()]];
      const lose = pick(loseL), unseen = hidden(keepL.filter(x => x[1] !== 'never'));
      if (unseen) keep.push('…and ' + unseen + ' more thing' + (unseen === 1 ? '' : 's') + ' from worlds you have not reached yet');
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>☯ Reincarnation</h2><span class="kicker">' + pr.count + ' reincarnation' + (pr.count === 1 ? '' : 's') + ' · ' + fmt(pr.totalSouls) + ' Souls earned</span></div>' +
        '<p class="muted" style="font-size:13px">A True Demon Lord can die and be born again. The souls you gathered in this life become <b>Souls</b> for the Soul Tree; you keep what you <i>are</i> and lose what you <i>have</i>.</p>' +
        '<div class="section-title"><h3>This life would give</h3><b class="c-accent">' + pv.total + ' Souls</b></div>' +
        '<ul class="fx">' + pv.parts.map(x => '<li>' + esc(x.label) + ': <b>' + x.n + '</b></li>').join('') + (pv.mult > 1 ? '<li>Unique skills: ×' + pv.mult.toFixed(1) + '</li>' : '') + '</ul>' +
        '<div class="grid grid-2" style="margin-top:8px"><div><div class="kicker c-good">You keep</div><ul class="fx">' + keep.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><div class="kicker c-bad">You lose</div><ul class="fx">' + lose.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div></div>' +
        (MD.rareFinds.has('truckBumper') ? '<button class="btn danger" data-action="rfIsekai" style="margin-top:10px;margin-right:8px"' + (MD.rareFinds.canIsekai() ? '' : ' disabled') + ' data-tip="Truck-kun\'s Bumper: reincarnate now, no True Demon Lord needed. ' + (MD.rareFinds.st().dents || 0) + ' dents.">🚚 Get Isekai\'d · +' + Math.floor(pv.total * MD.rareFinds.soulMult()) + ' Souls</button>' : '') +
        (can ? '<button class="btn primary" data-action="reincarnate" style="margin-top:10px">Reincarnate · +' + pv.total + ' Souls</button>'
          : '<p class="c-warn" style="margin-top:10px">' + (MD.evolution.ev().species < 3 ? 'Become a True Demon Lord first (Evolution tab) — the Harvest Festival makes reincarnation possible.' : 'Finish your raid, dungeon run, tower climb or Holy Grail War match first.') + '</p>') + '</div>' +
        '<div class="card"><div class="card-head"><h2>Soul Tree</h2><span class="kicker">' + fmt(P.souls()) + ' Souls</span></div><p class="muted" style="font-size:13px">Permanent across every life.</p><div class="list">' + tree + '</div></div></div>';
    }
  };

  /* ---------------- Settings ---------------- */
  /* ---------------- The System (v1.104.0): code PLAYER ---------------- */
  PANELS.system = {
    build() {
      const SY = MD.system; if (!SY.awakened()) return '<div class="card dashed"><p class="muted">The System has not chosen you yet.</p></div>';
      const S = SY.st(), K = MD.data.systemConfig, D = MD.data, card = (t, b, extra) => '<div class="card sys-card"' + (extra || '') + '><div class="card-head"><h2>' + t + '</h2></div>' + b + '</div>';
      const bar = (v, max) => '<div class="bar sys-bar"><i style="width:' + Math.max(0, Math.min(100, Math.round(100 * v / Math.max(1, max)))) + '%"></i></div>';
      const pct = v => (v * 100).toFixed(v * 100 < 10 ? 2 : 1) + '%';
      // Status window
      const need = SY.need(), J = S.job && D.systemJobs[S.job], T = S.title && D.systemHidden[S.title];
      const rows = Object.keys(D.systemStats).map(k => { const x = D.systemStats[k], p = S.alloc[k] || 0, e = SY.eff(k);
        const bonus = Object.keys(x.per).map(m => (m === 'atkPct' ? 'ATK ×' + (1 + x.per[m] * e).toFixed(3) : m === 'hpPct' ? 'HP ×' + (1 + x.per[m] * e).toFixed(3) : '+' + pct(x.per[m] * e) + ' ' + ({ speedPct: 'speed', playerEvasion: 'evasion', manaPct: 'mana', abilityDmgPct: 'ability dmg', crit: 'crit', windupPct: 'wind-ups' })[m])).join(' · ');
        const btn = (v, l) => '<button class="btn sm" data-action="sysAssign" data-id="' + k + '" data-v="' + v + '"' + (S.points ? '' : ' disabled') + '>' + l + '</button>';
        return '<div class="sys-stat"><span class="sys-k" data-tip="' + esc(x.name + ': ' + x.text) + '">' + x.icon + ' ' + x.short + '</span><b class="mono">' + p + '</b><span class="dim sys-eff">' + bonus + '</span><span class="row" style="gap:4px">' + btn(1, '+1') + btn(5, '+5') + btn('all', 'All') + '</span></div>'; }).join('');
      const status = card('⬛ STATUS', '<dl class="kv"><dt>Name</dt><dd>' + esc(MD.state.player.name || 'Slime') + '</dd><dt>Player Level</dt><dd><b>' + S.level + '</b>' + (S.level >= K.maxLevel ? ' (max)' : '') + '</dd><dt>Job</dt><dd>' + (J ? J.icon + ' ' + esc(J.name) : 'None') + '</dd><dt>Title</dt><dd>' + (T ? '“' + esc(T.title) + '”' : 'None') + '</dd></dl>' +
        (S.level < K.maxLevel ? '<div class="bar-label"><span>XP</span><b class="mono">' + fmt(S.xp) + ' / ' + fmt(need) + '</b></div>' + bar(S.xp, need) : '') +
        '<p class="dim" style="font-size:12.5px">Every enemy defeated gives 1 Player XP, a boss ' + K.xp.boss + (S.job === 'devourer' ? ', every absorption 1' : '') + '. Each level gives ' + K.pointsPerLevel + ' stat points. Points past ~' + K.soft + ' in one stat count for less.</p>' +
        '<div class="row" style="justify-content:space-between;margin:8px 0 4px"><span>Available points: <b class="mono">' + S.points + '</b></span><button class="btn sm ghost" data-action="sysRespec"' + (SY.canRespec() ? '' : ' disabled data-tip="Free once per day' + (SY.spent() ? '; used today' : '') + '"') + '>Reset stats</button></div>' +
        '<div class="sys-stats">' + rows + '</div>');
      // Daily Quests
      const Dq = S.daily, P = S.penalty;
      const qrows = Dq.quests.map(q => { const d = D.systemQuests[q.id], v = Math.min(q.n, SY.progress(q));
        return '<div class="sys-quest"><div class="bar-label"><span>' + d.icon + ' ' + esc(d.name) + '</span><b class="mono">' + fmt(v) + ' / ' + fmt(q.n) + (v >= q.n ? ' ✓' : '') + '</b></div>' + bar(v, q.n) + '</div>'; }).join('');
      const pen = P ? '<div class="sys-penalty"><b>⚠ PENALTY ZONE</b><p>' + (P.active ? 'Survive: <b class="mono">' + MD.fmtTime(Math.max(0, P.left)) + '</b> left. Enemies have +' + Math.round((K.daily.penaltyMult - 1) * 100) + '% HP and attack. Only ordinary zone fights count; a defeat ends it.' :
        'Yesterday\'s Daily Quest was not completed. Survive ' + Math.round(K.daily.penaltySecs / 60) + ' minutes against stronger enemies (+' + Math.round((K.daily.penaltyMult - 1) * 100) + '% HP and attack) to keep your streak of ' + Dq.streak + '. Ignore it until tomorrow and the streak is lost.') + '</p>' +
        (P.active ? '' : '<button class="btn danger sm" data-action="sysPenalty">Enter the Penalty Zone</button>') + '</div>' : '';
      const daily = card('⬛ DAILY QUEST: Preparation to Become Powerful', pen + qrows +
        '<p class="dim" style="font-size:12.5px;margin-top:8px">' + (Dq.done ? '✓ Completed today. New quests tomorrow.' : 'Reward: +' + K.daily.points + ' stat points, a full heal and a System box (≈' + K.daily.box.mins + ' min of Essence income, Realm Fragments, materials)' + (MD.state.sage.research.done.systemInterface ? ', and a free level of Daily Quest: Strength Training' : '') + '.') +
        ' Streak: <b>' + Dq.streak + '</b> · best ' + Dq.best + ' · completed ' + Dq.total + '. Skipping a day opens the Penalty Zone.</p>');
      // Job Change
      let job;
      const jobCard = id => { const x = D.systemJobs[id], open = SY.jobOpen(id), cur = S.job === id;
        return '<div class="item-row' + (cur ? ' active' : '') + '"><div class="body"><div class="nm">' + x.icon + ' ' + esc(x.name) + (cur ? ' <span class="chip">current</span>' : '') + '</div><div class="ds">' + esc(x.text) + (open || cur ? '' : ' <span class="dim">Needs: ' + esc(x.needs) + '</span>') + '</div></div>' +
          (cur ? '' : '<button class="btn sm' + (S.jobReady ? ' primary' : '') + '" data-action="sysJob" data-id="' + id + '"' + (open ? '' : ' disabled') + '>' + (S.jobReady || id === 'monarch' ? 'Choose' : 'Change') + '</button>') + '</div>'; };
      const pick = Object.keys(D.systemJobs).filter(id => !D.systemJobs[id].from || S.job === D.systemJobs[id].from || S.job === id);
      if (S.job || S.jobReady) job = (S.jobReady ? '<p><b>The knight kneels.</b> Choose your job (free).</p>' : '<p class="dim" style="font-size:12.5px">Changing job later costs about an hour of Essence income. The Shadow Monarch is the Necromancer\'s second Job Change (free).</p>') + '<div class="list">' + pick.map(jobCard).join('') + '</div>';
      else if (S.jobQuest) job = '<p>Quest accepted: survive the Hall of Knights (Solo Leveling), then defeat the knight on the throne. Leaving the hall or a defeat starts it over.</p><div class="bar-label"><span>Foes</span><b class="mono">' + Math.min(K.job.kills, S.jobQuest.kills) + ' / ' + K.job.kills + '</b></div>' + bar(S.jobQuest.kills, K.job.kills) +
        '<p class="dim" style="font-size:12.5px">' + (SY.inHall() ? (S.jobQuest.kills >= K.job.kills ? 'Now defeat the knight on the throne.' : 'You are in the hall.') : 'Travel to The Job Change: Hall of Knights to begin.') + '</p><button class="btn sm ghost" data-action="sysJobCancel">Give up the quest</button>';
      else { const lack = SY.jobLack(); job = '<p>At Player Level ' + K.job.level + ', with the Hall of Knights cleared, the System offers the Job Change: survive ' + K.job.kills + ' foes in the hall, then defeat its knight without leaving. Then pick one of three jobs.</p>' +
        (lack.length ? '<p class="dim">Still needed: ' + lack.map(esc).join(', ') + '.</p>' : '') + '<button class="btn primary sm" data-action="sysJobStart"' + (lack.length ? ' disabled' : '') + '>Accept the Job Change quest</button>' +
        '<div class="list" style="margin-top:8px;opacity:.75">' + Object.keys(D.systemJobs).filter(id => !D.systemJobs[id].from).map(id => '<div class="item-row"><div class="body"><div class="nm">' + D.systemJobs[id].icon + ' ' + esc(D.systemJobs[id].name) + '</div><div class="ds">' + esc(D.systemJobs[id].text) + '</div></div></div>').join('') + '</div>'; }
      // Hidden quests and titles
      const H = D.systemHidden, got = Object.keys(H).filter(id => S.hidden[id]);
      const titles = card('⬛ TITLES', '<p class="dim" style="font-size:12.5px">Hidden quests appear only when you clear them. Found ' + got.length + ' / ' + Object.keys(H).length + '. One System title at a time, beside your achievement title.</p>' +
        (got.length ? '<div class="list">' + got.map(id => '<div class="item-row' + (S.title === id ? ' active' : '') + '"><div class="body"><div class="nm">“' + esc(H[id].title) + '”</div><div class="ds">' + esc(H[id].text) + ' <b>' + esc(H[id].eff) + '</b></div></div>' +
          '<button class="btn sm" data-action="sysTitle" data-id="' + (S.title === id ? '' : id) + '">' + (S.title === id ? 'Unequip' : 'Equip') + '</button></div>').join('') + '</div>' : '<p class="muted">No hidden quest cleared yet. The System is watching.</p>'));
      return '<div class="sys-panel">' + status + daily + card('⬛ JOB CHANGE', job) + titles + '</div>';
    }
  };

  /* The Admin console lives in scripts/adminui.js (v1.108.0). */
  PANELS.admin = {
    build() { return MD.adminUI ? MD.adminUI.build() : ''; },
    live(k, el) { if (MD.adminUI && MD.admin.on()) MD.adminUI.live(el); }
  };

  PANELS.settings = {
    cloud() {
      const CL = MD.cloud, c = CL.st();
      const head = '<div class="card"><div class="card-head"><h2>☁ Google Drive</h2>' + (CL.connected() ? '<span class="chip weak">Connected</span>' : '') + '</div>';
      let body;
      if (!CL.hosted()) body = '<p class="muted">Cloud saves work on the website version of the game (<a href="https://fusrodovah.github.io/multiverse-devourer/" target="_blank" rel="noopener">fusrodovah.github.io/multiverse-devourer</a>), not from a downloaded file. Use Export/Import to move this save there.</p>';
      else if (!CL.configured()) body = '<p class="muted">Cloud saving to Google Drive is not set up yet on this site. Export and Import still work.</p>';
      else if (!CL.connected()) body = '<p class="muted">Keep your save slots in your own Google Drive and continue on any device. The game can only see its own save files, in a hidden app folder of your Drive — nothing else. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>' +
        (c.email ? '<p class="dim" style="font-size:12.5px">Last used with ' + esc(c.email) + (c.last ? ' · last cloud save ' + new Date(c.last).toLocaleString() : '') + '. Sign-in lasts about an hour; connect again when it runs out.</p>' : '') +
        '<div class="row"><button class="btn primary" data-action="cloudConnect">Connect Google account</button></div>';
      else { const files = CL.cache || {}, act = MD.saveManager.active();
        const rows = MD.saveManager.slots().map(sl => { const f = files[sl.n], ap = (f && f.appProperties) || {};
          return '<li>Slot ' + sl.n + (sl.n === act ? ' (playing)' : '') + ': ' + (f ? '☁ ' + esc(ap.name || 'Save') + ', level ' + esc(ap.level || '?') : '<span class="dim">not in the cloud</span>') + (sl.empty ? ' <span class="dim">· empty here</span>' : '') + '</li>'; }).join('');
        body = '<p class="muted">Signed in' + (c.email ? ' as <b>' + esc(c.email) + '</b>' : '') + '. ' + (c.last ? 'Last cloud save: ' + new Date(c.last).toLocaleString() + '.' : 'Nothing saved to the cloud yet.') + ' Every save slot has its own file.</p>' +
        '<ul class="fx" style="margin:0 0 8px">' + rows + '</ul>' +
        '<div class="row"><button class="btn primary" data-action="cloudSave"' + (CL.busy() ? ' disabled' : '') + '>' + (CL.busy() ? 'Saving…' : 'Save all slots to Google Drive') + '</button><button class="btn" data-action="cloudLoad">Load from Google Drive…</button><button class="btn ghost" data-action="cloudDisconnect">Disconnect</button></div>' +
        '<div style="margin-top:8px">' + toggle(!!c.auto, 'cloudAuto', 'Every ' + CL.AUTO_MIN + ' minutes while connected, also save every slot that changed') + '</div>'; }
      return head + body + '</div>';
    },
    notifyRow() {
      const NT = MD.notify, perm = NT.permission(), on = !!MD.state.settings.notify && perm === 'granted';
      const note = perm === 'unsupported' ? 'not available here (a page opened from a file usually cannot show them — the website can)' : perm === 'denied' ? 'blocked in the browser\'s site settings' : on ? 'when long timers finish while the game is in the background' : 'research, technology, pups, caravans, Cabbage Season, achievements — only while the game is in the background';
      return '<div class="row between" style="gap:8px">' + toggle(on, 'notifyToggle', 'Desktop notifications') + (on ? '<button class="btn sm ghost" data-action="notifyTest">Test</button>' : '') + '</div><div class="dim" style="font-size:12px;margin:-6px 0 4px 44px">' + note + '</div>';
    },
    slots() {
      const SMg = MD.saveManager;
      return '<div class="section-title" style="margin-top:14px"><h3>Save slots</h3><span class="dim" style="font-size:12px">' + SMg.SLOTS + ' games side by side · import and reset affect the active slot</span></div><div class="list save-slots">' +
        SMg.slots().map(sl => { const i = sl.info || {};
          const desc = sl.empty ? '<span class="dim">Empty</span>' : i.damaged ? '<span class="c-bad">Unreadable — switch to it to try the backup</span>' :
            esc(i.species || '') + ' · level ' + fmt(i.level || 1) + ' · ' + esc(i.realm || '?') + ' · ' + MD.fmtTime(i.playtime || 0) + ' played' + (i.reincarnations ? ' · ' + i.reincarnations + '× reborn' : '') + (i.ascensions ? ' · 🐉 ' + i.ascensions + '× ascended' : '') +
            (i.t && !sl.active ? '<br><span class="dim">Last played ' + esc(new Date(i.t).toLocaleString()) + '</span>' : '') +
            ((i.challenges || []).length ? ' <span class="chip bad">' + i.challenges.map(id => MD.data.codes[id] ? MD.data.codes[id].icon : '').join('') + ' challenge</span>' : '') + (i.admin ? ' <span class="chip">admin</span>' : '');
          return '<div class="item-row' + (sl.active ? ' active' : '') + '"><div class="body"><div class="nm">Slot ' + sl.n + (sl.empty ? '' : ' · ' + esc(i.name || '?')) + (sl.active ? ' <span class="chip weak">playing</span>' : '') + '</div><div class="ds">' + desc + '</div></div>' +
            (sl.active ? '' : '<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm' + (sl.empty ? '' : ' primary') + '" data-action="slotSwitch" data-n="' + sl.n + '">' + (sl.empty ? 'New game' : 'Play') + '</button>' +
              '<button class="btn sm" data-action="slotCopy" data-n="' + sl.n + '" data-tip="Copy your current game into this slot (e.g. to try a challenge on a copy).">Copy here</button>' +
              (sl.empty ? '' : '<button class="btn sm ghost" data-action="slotDelete" data-n="' + sl.n + '">Delete</button>') + '</div>') + '</div>'; }).join('') + '</div>';
    },
    build() {
      const st = MD.state, se = st.settings;
      const sel = (name, cur, opts) => '<select data-change="' + name + '" class="btn">' + opts.map(o => '<option value="' + o[0] + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>Save</h2></div>' +
        '<p class="muted">Autosaves to this browser every ' + se.autosaveSec + 's, when you switch tabs and when you close the page. The previous save is kept as a backup.</p>' +
        '<p class="dim" style="font-size:12.5px;margin-top:0">Each address has its own save: the downloaded <code>index.html</code> and the website do not share one. To move your game, <b>Export</b> here and <b>Import</b> there.</p>' +
        '<div class="row"><button class="btn primary" data-action="saveNow">Save now</button><button class="btn" data-action="exportSave">Export</button><button class="btn" data-action="importSave">Import</button></div>' +
        PANELS.settings.slots() +
        '<dl class="kv" style="margin-top:12px"><dt>Last saved</dt><dd>' + new Date(st.meta.lastSave).toLocaleString() + '</dd><dt>Started</dt><dd>' + new Date(st.meta.created).toLocaleDateString() + '</dd><dt>Game version</dt><dd>' + MD.VERSION + ' (' + MD.VERSION_DATE + ')</dd><dt>Save version</dt><dd>' + MD.SAVE_VERSION + '</dd>' +
        '<dt>Offline cap</dt><dd>' + MD.fmtTime(MD.offline.cap()) + ' at ' + MD.fmtPct(MD.offline.efficiency()) + ' combat</dd><dt>Offline calibration</dt><dd data-tip="Great Sage compares your live kills per second with its odds model for each zone you farm (about every ' + MD.combat.CALIB_WINDOW + ' s) and uses the ratio offline, so branches, synergies and casting habits count.">' + (MD.state.combat.calib && MD.state.combat.calib[MD.combat.calibKey()] ? '×' + MD.combat.calib().toFixed(2) + ' in this zone' : 'not measured here yet') + '</dd></dl>' +
        (() => { const c = MD.saveManager.corruptSave(); return !c ? '' :
          '<div class="corrupt-box" role="note"><div class="section-title"><h3>⚠ Damaged save stored</h3></div>' +
          '<p class="muted" style="margin:0 0 8px">A save that could not be loaded was kept' + (c.at ? ' on ' + esc(new Date(c.at).toLocaleString()) : '') + ' (' + fmt(c.bytes) + ' characters). <b>Restore it</b> tries to load it again (a loading bug that caused this has been fixed). <b>Show export code</b> gives you the save as text you can share for diagnosis.</p>' +
          '<div class="row"><button class="btn primary" data-action="restoreCorrupt">Restore it…</button><button class="btn" data-action="exportCorrupt">Show export code</button><button class="btn" data-action="downloadCorrupt">Download</button><button class="btn ghost" data-action="discardCorrupt">Delete it…</button></div></div>'; })() +
        '<div class="section-title"><h3 class="c-bad">Danger zone</h3></div><button class="btn danger" data-action="resetGame">Reset this slot (slot ' + MD.saveManager.active() + ')…</button><p class="dim" style="font-size:12px;margin:6px 0 0">Starts a new game in the slot you are playing. Your other save slots stay as they are.</p></div>' +
        '<div class="card"><div class="card-head"><h2>Preferences</h2></div><div class="stack">' +
        '<label class="row between"><span>Your name</span><input class="btn" style="text-align:left" data-change="playerName" maxlength="24" value="' + esc(st.player.name) + '"></label>' +
        '<label class="row between"><span>Number format</span>' + sel('numberFormat', se.numberFormat, [['suffix', '1.23M (suffixes)'], ['sci', '1.23e6 (scientific)']]) + '</label>' +
        '<label class="row between"><span>Autosave every</span>' + sel('autosave', se.autosaveSec, [[15, '15 seconds'], [30, '30 seconds'], [60, '1 minute'], [120, '2 minutes']]) + '</label>' +
        toggle(se.showOffline, 'toggleSetting', 'Show “while you were away” summary', 'data-key="showOffline"') +
        toggle(se.reduceMotion, 'toggleSetting', 'Reduce motion', 'data-key="reduceMotion"') +
        toggle(!!se.legacyUI, 'toggleSetting', 'Legacy UI (the classic row of 17 tabs instead of general tabs; the ☰ sidebar stays on phones)', 'data-key="legacyUI"') +
        toggle(se.animatedBg !== false, 'toggleSetting', 'Animated background (' + ({ sage: 'Great Sage', raphael: 'Raphael', ciel: 'Ciel' })[MD.background ? MD.background.mode() : 'sage'] + ')', 'data-key="animatedBg"') +
        toggle(se.bgFlash !== false, 'toggleSetting', 'Background lights up on notifications', 'data-key="bgFlash"') +
        (MD.ultrakill.minos() ? toggle(se.ukStripHide !== true, 'toggleSetting', 'Style meter strip outside Hell (ULTRAKILL)', 'data-key="ukStripHide"') : '') +
        PANELS.settings.notifyRow() +
        toggle(se.handForge !== false, 'toggleSetting', 'Forge gear by hand (Kaijin\'s timing strikes)', 'data-key="handForge"') +
        (MD.supply.has() ? toggle(se.supplyAsk !== false, 'toggleSetting', 'Just-in-Time Synthesis asks before crafting missing materials', 'data-key="supplyAsk"') : '') +
        '<p class="dim" style="font-size:12.5px;margin:0">Keyboard: 1–4 cast loadout slots, S casts your Stand, H your Hero power, N releases the Noble Phantasm, ' + (MD.state.realm.unlocked.starrail ? 'W opens the Paths, ' : '') + 'F Focus Analysis, Esc closes dialogs' + (MD.codes.on('photoMode') ? ', P photo mode' : '') + '.</p>' +
        '<div class="section-title" style="margin-top:10px"><h3>About</h3><span class="dim">Multiverse Devourer v' + MD.VERSION + '</span></div>' +
        '<p class="dim" style="font-size:12.5px;margin:0 0 8px">' + esc(MD.data.disclaimer) + '</p>' +
        '<p class="dim" style="font-size:12.5px;margin:0 0 8px">🤖 ' + esc(MD.data.aiNote) + ' <a href="' + MD.REPO_URL + '#about-ai-use" target="_blank" rel="noopener noreferrer">Read it ↗</a></p>' +
        '<div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn" href="' + MD.REPO_URL + '" target="_blank" rel="noopener noreferrer" data-tip="Source code, changes and the project\'s history on GitHub (opens in a new tab)">View the game on GitHub ↗</a>' +
        '<a class="btn ghost" href="' + MD.REPO_URL + '/issues" target="_blank" rel="noopener noreferrer" data-tip="Found a bug or have an idea? Open an issue on GitHub.">Report a bug or idea ↗</a>' +
        '<a class="btn ghost" href="mailto:' + MD.CONTACT + '" data-tip="Questions, privacy requests or anything you would rather not post publicly: ' + MD.CONTACT + '">Email ✉</a>' +
        '<button class="btn ghost" data-action="showCredits">Credits</button><a class="btn ghost" href="privacy.html" target="_blank" rel="noopener" data-tip="What the game stores, where, and how to delete it.">Privacy</a><a class="btn ghost" href="wiki.html" target="_blank" rel="noopener" data-tip="Every realm, enemy, ability, item, piece of gear, raid and dungeon: where to get it and what it does. Spoilers stay hidden unless you ask.">📖 Wiki</a></div>' +
        '</div></div>' +
        PANELS.settings.cloud() +
        '<div class="card"><div class="card-head"><h2>Code</h2>' + (MD.admin.on() ? '<span class="chip weak">Admin active</span>' : '') + '</div>' +
        (MD.admin.on() ? '<p class="muted">Admin access is active. The 🛠 Admin tab gives full control over this save.</p><div class="row"><button class="btn" data-action="tab" data-tab="admin">Open Admin tab</button><button class="btn danger" data-action="adminRevoke">Remove admin access</button></div>'
          : '') +
        (se.labUnlocked ? toggle(!!se.experimental, 'toggleSetting', 'Experimental features (research Constellation and Network views, profile pictures)', 'data-key="experimental"') : '') +
        (MD.codes.count() ? '<div class="kicker" style="margin-top:6px">Your codes · ' + MD.codes.count() + ' / ' + Object.keys(MD.data.codes).length + ' found</div><div class="list code-list">' +
          Object.keys(MD.data.codes).filter(MD.codes.redeemed).map(id => { const c = MD.data.codes[id], ch = MD.codes.isChallenge(id), nb = ((MD.state.challenge || {}).bosses || {})[id] || 0;
            return '<div class="item-row' + (ch && MD.codes.on(id) ? ' active' : '') + '"><div class="body"><div class="nm">' + c.icon + ' ' + esc(c.name) + ' <span class="dim mono">' + c.code + '</span>' + (ch ? ' <span class="chip bad">' + (c.permadeath ? '☠ permadeath' : 'challenge') + '</span>' : c.kind === 'awakening' ? ' <span class="chip">awakening</span>' : '') + '</div><div class="ds">' + esc(c.desc) + (ch ? ' <span class="dim">· ' + nb + ' bosses defeated with it on</span>' : '') + '</div></div>' + (id === 'player' && !MD.system.awakened() ? '<button class="btn sm primary" data-action="sysAwaken" style="margin-right:6px">⬛ Accept</button>' : '') + (id === 'ripAndTear' && MD.codes.on(id) ? '<button class="btn sm" data-action="fpsPlay" data-i="0" style="margin-right:6px">▶ Play</button>' : '') + (id === 'bounce' && MD.codes.on(id) ? '<button class="btn sm" data-action="dashPlay" style="margin-right:6px">▶ Play</button>' : '') + (id === 'photoMode' && MD.codes.on(id) ? '<button class="btn sm" data-action="photoMode" style="margin-right:6px">📷 Enter (P)</button>' : '') + (id === 'paths' ? (() => { const P = MD.data.starrailConfig.paths, cur = P[se.pathTheme] ? se.pathTheme : 'follow';
              return '<select class="btn sm" data-change="pathTheme" aria-label="Path colours" style="margin-right:6px"><option value="follow"' + (cur === 'follow' ? ' selected' : '') + '>The Path I walk</option>' + Object.keys(P).map(k => '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + P[k].icon + ' ' + esc(P[k].name) + (k === 'elation' && MD.starrail.godMode() ? ' (LV.999)' : '') + '</option>').join('') + '</select>'; })() : '') + toggle(MD.codes.on(id), 'codeSwitch', MD.codes.on(id) ? 'On' : 'Off', 'data-id="' + id + '"') + '</div>'; }).join('') + '</div>' : '') +
        (MD.codes.loreCount() ? '<div class="kicker" style="margin-top:6px">Lore secrets · ' + MD.codes.loreCount() + ' / ' + Object.keys(MD.data.loreCodes).length + ' found</div><p class="muted" style="font-size:12.5px;margin:2px 0 8px">' +
          Object.keys(MD.data.loreCodes).filter(MD.codes.loreFound).map(id => MD.data.loreCodes[id].icon + ' ' + esc(MD.data.loreCodes[id].name)).join(' · ') + '<br><span class="dim">Some texts hide more. Look for words in capitals.</span></p>' : '') +
        ('<p class="muted">Enter a code.</p><div class="row"><input class="btn" style="text-align:left" id="admin-code" autocomplete="off" spellcheck="false" placeholder="Code"><button class="btn primary" data-action="adminUnlock">Redeem</button></div>') +
        '</div></div>';
    }
  };
})(window.MD);

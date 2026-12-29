/* ui/elderscrolls.js — the secret realm The Elder Scrolls in the UI: the rule strip of the Combat tab (K.tes.strip, live, bits), the clerk's
   form, the Totem, the House Rules dialog and Jyggalag's ten minutes of order. Logic: scripts/elderscrolls.js (MD.tes).
   Part of the UI in scripts/ui/: files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, modText, setHTML, setText, setW, U, ACTIONS, CHANGES, CAN } = K;
  const T = MD.tes, cfg = () => MD.data.tesConfig, st = () => MD.state.tes, pct = v => (v < 0 ? '−' : '+') + Math.round(Math.abs(v) * 100) + '%';
  const btn = (action, label, tip, cls, extra) => '<button class="btn sm' + (cls ? ' ' + cls : '') + '" data-action="' + action + '"' + (extra || '') + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + label + '</button>';
  const pips = (n, max) => '●'.repeat(Math.max(0, n)) + '○'.repeat(Math.max(0, max - n));

  /** A rule in words. A main rule has two halves; with CHIM the bad one is struck out and the new line stands next to it. */
  const words = id => { const r = T.rule(id); if (r.text) return '<span>' + esc(r.text) + '</span>'; const m = T.mild(id);
    return '<span class="tes-good">' + esc(r.good) + '</span><span class="tes-bad' + (m ? ' gone' : '') + '">' + esc(r.bad) + '</span>' + (m ? '<span class="tes-chim">👁 ' + esc(r.chim) + '</span>' : ''); };
  const plain = id => { const r = T.rule(id); return r.game + '. ' + (r.text || r.good + ' ' + (T.mild(id) ? r.chim : r.bad)); };

  /** What the rule of a zone is doing right now: { text, fill (0…1; null: no bar), tip } */
  function status(id) {
    const t = st(), c = cfg(), f = MD.combat.rt.fight, en = f && f.enemy, on = !!(f && f.tes && f.tes[id]), o = (text, fill, tip) => ({ text, fill: fill == null ? null : fill, tip });
    if (en && en.boss) return o('★ a boss plays fair', null);
    if (id === 'arena') return o(on && en.rolled ? 'HP ×' + en.rolled[0].toFixed(1) + ' · attack ×' + en.rolled[1].toFixed(1) + ' · pays ×' + en.rolled[2].toFixed(2) : '');
    if (id === 'daggerfall') return o(on && en.risen ? '👥 for the second time' : '');
    if (id === 'morrowind') return o(on && en.flock ? '🦅 racer ' + en.flock + ' of ' + c.morrowind.flock : on && f.missed > 0 ? 'saved up: ×' + f.missed.toFixed(1) + ' ATK' : '');
    if (id === 'oblivion') return o('streak ' + t.streak + ' · pays ' + pct(T.gateBonus()), T.gateBonus() / c.oblivion.max, 'Longest streak: ' + fmt(t.bestStreak) + '. A defeat halves the streak. Closing the gate or leaving the zone ends it.');
    if (id === 'skyrim') return T.live.shout > 0 ? o('🗣 the next ' + T.live.shout + ' will hear it', T.live.shout / c.skyrim.shout) : o('souls ' + pips(t.souls, c.skyrim.souls), null, fmt(t.dragons) + ' dragon souls swallowed so far.');
    if (id === 'isles') { const n = c.isles.every - t.mood % c.isles.every, m = T.mood(); return o((m === 'mania' ? '🌞 Mania' : '🌚 Dementia') + ' · the sky turns in ' + n + ' fight' + (n === 1 ? '' : 's'), 1 - n / c.isles.every); }
    if (id === 'battlespire') { const l = T.spireLevel(), b = c.battlespire, n = b.each - t.spire % b.each; return o((l + 1) + '/' + b.levels.length + ' ' + b.levels[l] + ' · pays ' + pct(b.pay[l] - 1) + ' · next gate in ' + n, t.spire / (b.levels.length * b.each)); }
    if (id === 'redguard') return o(on ? 'touches left ' + pips(en.duel || 0, c.redguard.touches) : '');
    if (id === 'retired') { const n = T.energyLeft(), d = new Date(), left = (new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 1000; return o(n > 0 ? 'energy ' + n + '/' + c.retired.wins + ' · pays ×' + c.retired.pay : 'out of energy · refills in ' + MD.fmtTime(left), n / c.retired.wins); }
    if (id === 'sentinel') return o(T.daysWaited().toLocaleString('en') + ' days since the announcement', 0.03, 'Progress bar. Artist\'s impression.');
    return o('');
  }
  const live = id => { const x = status(id); return '<span class="tes-state mono" data-k="tesState"' + (x.tip ? ' data-tip="' + esc(x.tip) + '"' : '') + '>' + esc(x.text) + '</span>' + (x.fill == null ? '' : '<span class="tes-meter" aria-hidden="true"><i data-k="tesMeter" style="width:' + (100 * MD.num.clamp(x.fill, 0, 1)).toFixed(1) + '%"></i></span>'); };

  /** What there is to do in the realm: the clerk, the Totem, the gate, the House Rules. */
  function buttons(id) {
    const t = st(), g = cfg().oblivion; let h = '';
    if (T.clerkWaits()) h += btn('tesClerk', '📄 ' + (t.visits ? 'New life, new form' : 'A clerk wants your name'), 'Sign in: a name, a birth sign for this life, and a crime nobody will tell you.', 'primary');
    if (T.canGive()) h += btn('tesTotem', '🗿 Give the Totem away', 'Seven powers want it. The one who gets it pays you for the rest of this life.', 'primary');
    if (id === 'oblivion') h += btn('tesGate', 'Close the gate', 'Ends the streak: the pay and the enemies start from the beginning.', '', ' data-can="tesGate"') +
      '<select class="btn sm" data-change="tesGate" aria-label="Close the gate by itself" data-tip="Close the gate by itself after this many wins in a row.">' + g.gates.map(n => '<option value="' + n + '"' + (t.gate === n ? ' selected' : '') + '>' + (n ? 'at ' + n + ' wins' : 'never by itself') + '</option>').join('') + '</select>';
    if (Object.keys(t.finished).length || T.chim()) h += btn('tesRules', '⚖ House Rules', 'Take the rule of a finished zone along to other worlds' + (T.chim() ? ', or remove the bad half of one' : '') + '.', 'ghost');
    return h ? '<span class="tes-btns">' + h + '</span>' : '';
  }
  const chip = (id, off) => '<span class="chip tes-chip' + (off ? ' gone' : '') + '" data-rule="' + id + '" data-tip="' + esc((off ? 'Switched off: you did not follow this timeline. ' : '') + plain(id)) + '">' + T.rule(id).icon + ' ' + esc(T.rule(id).card) + '</span>';
  const box = (rule, icon, body, cls) => '<div class="event-strip tes-strip' + (cls ? ' ' + cls : '') + '" data-rule="' + rule + '" role="note"><span class="tes-ic">' + icon + '</span>' + body + '</div>';

  /** The strip on the Combat tab: the rule you are standing in ('' when none applies). */
  function strip() {
    const s = MD.state, raid = MD.combat.rt.raid; if (!s.tes) return '';
    if (raid) {
      const last = MD.data.raids[raid.id] && raid.phase === MD.data.raids[raid.id].phases.length - 1;
      if (raid.id === 'brassGod' && last) return box('brass', '🗿', '<span class="tes-text"><b>Seven denials</b> <span class="mono" data-k="tesSeals"></span><br><span class="dim" data-k="tesMet"></span></span>');
      if (raid.id === 'greymarch') return last ? box('order', '📐', '<span class="tes-text"><b>In order, please</b> <span class="mono" data-k="tesParts"></span> <span class="dim">one part at a time, one skill after the other; critical hits are hits</span><br><span data-k="tesTurns"></span></span>')
        : box('isles', '🧀', '<span class="tes-text"><b>Sheogorath is on your side</b> <span class="dim">for as long as he is Sheogorath.</span></span>');
      return '';
    }
    const run = T.run();
    if (run) { const r = run.room; if (!r || !r.rules) return ''; const tl = run.tl || {};
      return box('break', '⌛', '<span class="tes-text"><b>' + T.count(T.roomRules(r, run).length) + (T.roomRules(r, run).length === 1 ? ' game' : ' games') + ' in one room</b> ' + T.roomRules(r, run).map(id => chip(id)).join(' ') + (tl.off && r.rules.indexOf(tl.off) >= 0 ? ' ' + chip(tl.off, true) : '') + '</span>'); }
    if (MD.combat.activityNow()) return '';
    if (s.realm.current === 'elderscrolls') {
      const id = MD.combat.zone().house, r = T.rule(id);
      return box(id, r.icon, '<span class="tes-text"><span class="tes-head"><b>' + esc(r.name) + '</b> <span class="dim">' + esc(r.game) + '</span> ' + live(id) + '</span><span class="tes-words">' + words(id) + '</span></span>' + buttons(id), T.mood() || '');
    }
    const c = T.carried(); if (!c) return '';
    return box(c, T.rule(c).icon, '<span class="tes-text" data-tip="' + esc(plain(c)) + '"><b>' + esc(T.rule(c).name) + '</b> <span class="dim">carried along from ' + esc(T.rule(c).card) + '</span> ' + live(c) + '</span>' + buttons(c), 'carried');
  }

  /** Live values of the strip (Combat tab, five times a second). */
  function update(k) {
    const f = MD.combat.rt.fight, en = f && f.enemy;
    if (k.tesState) { const s = MD.state, id = s.realm.current === 'elderscrolls' ? MD.combat.zone().house : T.carried(); if (id) { const x = status(id); setText(k.tesState, x.text); if (!!k.tesMeter !== (x.fill != null)) U.markDirty('combat'); else if (k.tesMeter) setW(k.tesMeter, x.fill); } }
    if (k.tesSeals && en) { const seen = Object.keys(en.sealSeen || {}); setText(k.tesSeals, en.seals > 0 ? pips(en.seals, cfg().numidium.seals) + ' · one fades in ' + Math.max(0, Math.ceil(cfg().numidium.clock - (en.sealT || 0))) + ' s' : 'none left');
      setText(k.tesMet, seen.length ? 'It has met: ' + seen.map(T.sourceName).join(', ') + '. Show it something new.' : 'Each one breaks to something it has not met yet: a skill, a plain blow, a friend, a burn.'); }
    if (k.tesParts && en) setText(k.tesParts, pips(T.parts(en), cfg().greymarch.parts));
    if (k.tesTurns && en) { const l = T.turns(), now = T.turn(), left = Math.max(0, Math.ceil(cfg().greymarch.patience - (f.turnT || 0)));
      setHTML(k.tesTurns, l.length ? l.map(id => '<span class="chip' + (id === now ? ' weak' : '') + '">' + esc(MD.abilities.displayName(id)) + (id === now && l.length > 1 ? ' · ' + left + ' s' : '') + '</span>').join(' → ') : '<span class="dim">Nothing in your loadout. He approves.</span>'); }
  }
  /** Additions to the line under the enemy. */
  function bits(en, f) {
    const out = [], c = cfg(); if (!f.tes) return out;
    if (en.duel > 0) out.push('🗡 ' + en.duel + ' touch' + (en.duel === 1 ? '' : 'es') + ' to go');
    if (T.room()) { if (en.risen) out.push('👥 for the second time'); if (en.id === c.morrowind.racer && f.tes.morrowind) out.push('🦅 racer ' + (T.room().wave || 1) + ' of ' + c.morrowind.flock); if (f.missed > 0) out.push('🎯 saved up: ×' + f.missed.toFixed(1) + ' ATK'); }
    if (f.owed > 0) out.push('🎯 it has saved up ×' + f.owed.toFixed(1));
    if (en.fus) out.push('🗣 …');
    return out;
  }

  /* ---------- The clerk ---------- */
  const signText = s => (Object.keys(s.mods).length ? modText(s.mods).join(', ') : 'A different gift every hour');
  let chosen = null;
  Object.assign(ACTIONS, {
    tesClerk: () => {
      if (!T.clerkWaits()) return; const L = cfg().signs; chosen = null;
      U.modal({ title: '📄 Registration', html: '<div class="tes-form"><p class="tes-say">' + esc(T.greeting()) + '</p>' +
        '<label class="tes-field"><span>Name</span><input type="text" id="tes-name" maxlength="24" autocomplete="off" spellcheck="false" value="' + esc(MD.state.player.name) + '"></label>' +
        '<div class="tes-field"><span>Crime</span><span class="tes-black" role="img" aria-label="blacked out" data-tip="You are not cleared to read your own crime.">looking under this bar</span></div>' +
        '<div class="tes-field"><span>Born under</span><span class="dim" data-f="sign">choose a sign: it lasts for this life</span></div>' +
        '<div class="tes-signs" role="radiogroup" aria-label="Birth sign">' + L.map(s => '<button class="tes-sign" role="radio" aria-checked="false" data-action="tesSign" data-id="' + s.id + '"><b>' + s.icon + ' ' + esc(s.name) + '</b><span>' + esc(signText(s)) + '</span><i>' + esc(s.text) + '</i></button>').join('') + '</div>' +
        '<p class="tes-pin">📌 ' + esc(T.note()) + '</p></div>',
        buttons: [{ label: 'Not now' }, { label: 'Sign the form', cls: 'primary', onClick: m => {
          if (!chosen) { U.toast('The clerk taps on “Born under”. Choose a sign first.', 'warn'); return false; }
          const s = L.find(x => x.id === chosen), r = T.register(chosen, m.querySelector('#tes-name').value); if (!r) return;
          U.modal({ title: '📄 Registered', html: '<div class="tes-form"><div class="tes-stamp">Prisoner no. ' + st().visits + '</div><p class="tes-say">' + esc(r.crime) + '</p>' + (r.line ? '<p class="tes-say">' + esc(r.line) + '</p>' : '') +
            '<p>' + s.icon + ' <b>' + esc(MD.state.player.name) + '</b>, born under <b>' + esc(s.name) + '</b>: ' + esc(signText(s)) + (s.id === 'serpent' ? '. Right now: ' + esc(T.sign().borrowed.name) + ', ' + esc(modText(T.sign().mods).join(', ')) : '') + '. For this life.</p></div>', buttons: [{ label: 'Go outside', cls: 'primary' }] });
        } }], onOpen: m => m.classList.add('wide') });
    },
    tesSign: d => { chosen = d.id; const s = cfg().signs.find(x => x.id === d.id), root = document.getElementById('modal-root');
      root.querySelectorAll('.tes-sign').forEach(b => { const on = b.dataset.id === d.id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      const n = root.querySelector('[data-f="sign"]'); if (n && s) { n.classList.remove('dim'); n.innerHTML = s.icon + ' <b>' + esc(s.name) + '</b>'; } },

    /* ---------- The Totem ---------- */
    tesTotem: () => {
      const t = st(), P = cfg().powers, n = P.filter(p => t.totem.given[p.id]).length, all = T.allPowers();
      U.modal({ title: '🗿 Who gets the Totem?', html: '<p class="muted" style="margin-top:0">Whoever holds it commands the Brass God. Seven powers have explained to you why it is theirs, and all seven were right. The one you choose pays you for the rest of this life. ' +
        (all ? '<b>All seven have had it, so all seven pay you anyway.</b> They still like to be asked.' : 'Once every one of them has had it (<b>' + n + '/' + P.length + '</b>), all seven pay you, in every life.') + '</p><div class="tes-powers">' +
        P.map(p => '<button class="tes-sign" data-action="tesGive" data-id="' + p.id + '"><b>' + p.icon + ' ' + esc(p.name) + (t.totem.given[p.id] ? ' <span class="chip weak">had it</span>' : '') + '</b><span>' + esc(modText(p.mods).join(', ')) + '</span><i>' + esc(p.who) + '</i></button>').join('') + '</div>', buttons: [{ label: 'Let them wait' }], onOpen: m => m.classList.add('wide') });
    },
    tesGive: d => { const p = cfg().powers.find(x => x.id === d.id), was = T.allPowers(); if (!T.give(d.id)) return; U.closeModal();
      U.modal({ title: p.icon + ' ' + p.name, html: '<p class="tes-say">' + esc(p.line) + '</p>' + (!was && T.allPowers() ? '<p><b>Now all seven have had it.</b> All seven endings are true, nobody is happy, and every one of them pays you, in every life.</p>' : '<p>' + esc(modText(p.mods).join(', ')) + (T.allPowers() ? '.' : ' for the rest of this life.') + '</p>'), buttons: [{ label: 'Leave quietly', cls: 'primary' }] }); },

    /* ---------- House Rules ---------- */
    tesRules: () => {
      const t = st(), Z = MD.data.realms.elderscrolls.zones, chim = T.chim(), delve = MD.dungeons.active();
      const row = id => { const r = T.rule(id), z = Z.find(x => x.house === id), can = T.canCarry(id), on = T.carried() === id, mild = t.chim === id && chim;
        return '<div class="tes-rule" data-rule="' + id + '"><div class="tes-ic">' + r.icon + '</div><div class="tes-text"><b>' + esc(r.name) + '</b> <span class="dim">' + esc(r.game) + '</span><div class="tes-words">' + words(id) + '</div></div><div class="tes-btns">' +
          (can ? btn('tesCarry', on ? '✓ With you' : 'Take it along', on ? 'Click to leave it here.' : 'Its rule applies in the zones of every other world.', on ? 'primary' : '', ' data-id="' + (on ? '' : id) + '" aria-pressed="' + on + '"') : '<span class="chip" data-tip="' + esc('Beat the boss of ' + z.name + ' first.') + '">🔒 unfinished</span>') +
          (chim ? btn('tesChim', mild ? '👁 Bad half gone' : '👁 Remove the bad half', mild ? 'Click to put it back.' : 'CHIM: one rule at a time.', mild ? 'primary' : 'ghost', ' data-id="' + (mild ? '' : id) + '" aria-pressed="' + mild + '"' + (delve ? ' disabled' : '')) : '') + '</div></div>'; };
      U.modal({ title: '⚖ House Rules', html: '<p class="muted" style="margin-top:0">Beat the boss of a zone and you know how the place works. From then on its rule can come along to the <b>zones of other worlds</b>, one rule at a time, with both of its halves. Bosses, raids and dungeons stay as they are.' +
        (chim ? ' <b>CHIM</b>: you see the rules from above, and one of them has a loose corner.' + (delve ? ' (Not in the middle of a delve.)' : '') : '') + '</p>' + cfg().main.map(row).join(''), buttons: [{ label: 'Close' }], onOpen: m => m.classList.add('wide') });
    },
    tesCarry: d => { if (T.setCarry(d.id || null)) { U.closeModal(); ACTIONS.tesRules(); } },
    tesChim: d => { if (T.setChim(d.id || null)) { U.closeModal(); ACTIONS.tesRules(); } },
    tesGate: () => { if (!T.closeGate()) U.toast('The gate is already closed.', 'info'); },
    tesScroll: () => { T.setScroll(!st().scroll); U.markDirty('dungeons'); }
  });
  Object.assign(CHANGES, { tesGate: v => { if (T.setGate(v)) U.markDirty('combat'); } });
  Object.assign(CAN, { tesGate: () => st().streak > 0 });

  /** The Elder Scroll on the Dungeons tab: open or rolled up (every dungeon). */
  const scroll = () => { if (!MD.abilities.owned('elderScroll')) return ''; const open = T.scrollOpen(), chim = T.chim();
    return '<div class="row tes-scroll" style="margin-top:10px">' + btn('tesScroll', open ? '📜 Roll up the Elder Scroll' : '📜 Open the Elder Scroll', open ? 'Your eyes recover; you see one floor again.' : 'Three floors ahead' + (chim ? ', and you can still read the names.' : '. In return you cannot read the names on the doors.')) +
      '<span class="dim" style="font-size:12.5px">' + (open ? (chim ? 'Open: three floors ahead, eyes intact.' : 'Open: three floors ahead, no names and no odds.') : 'Rolled up.') + '</span></div>'; };
  /** The house rule of a zone (Realms tab). */
  const zoneLine = z => { const r = z.house && T.rule(z.house); return r ? '<div class="tes-zone" data-rule="' + z.house + '" data-tip="' + esc(plain(z.house)) + '">' + r.icon + ' <b>' + esc(r.name) + '</b> <span class="dim">' + esc(r.game) + '</span>' + (st().finished[z.house] && cfg().main.indexOf(z.house) >= 0 ? ' <span class="c-good">✓</span>' : '') + '</div>' : ''; };
  /** Who has had the Totem (Raids tab, on the raid's card). */
  const raidLine = id => { if (id !== 'brassGod' || !MD.state.raids.cleared.brassGod) return ''; const t = st(), P = cfg().powers;
    return '<div class="row tes-totem" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="dim">The Totem:</span>' + P.map(p => '<span class="chip' + (t.totem.held === p.id ? ' weak' : '') + (t.totem.given[p.id] ? '' : ' gone') + '" data-tip="' + esc(p.name + ' (' + p.who + '): ' + modText(p.mods).join(', ') + (t.totem.held === p.id ? '. Holds it in this life.' : t.totem.given[p.id] ? '. Has had it.' : '. Is still waiting.')) + '">' + p.icon + '</span>').join('') +
      '<span class="dim">' + (T.allPowers() ? 'all seven endings pay' : P.filter(p => t.totem.given[p.id]).length + '/' + P.length + ' have had it') + '</span>' + (T.canGive() ? btn('tesTotem', '🗿 Give it away', 'Seven powers want it.', 'primary') : '') + '</div>'; };
  /** Under the name field (Settings): whose name this is, and for how long. */
  const nameNote = () => { const a = st() && st().alias; return a ? '<p class="dim" style="font-size:12.5px;margin:-4px 0 0">' + (a.kind === 'order' ? '📐 Order lasts for another ' : '🧀 A spare name. It is collected in ') + '<span class="mono" data-until="' + a.until + '">' + MD.fmtTime(T.aliasLeft()) + '</span>.</p>' : ''; };

  K.tes = { strip, update, bits, scroll, zoneLine, raidLine, nameNote };
})(window.MD);

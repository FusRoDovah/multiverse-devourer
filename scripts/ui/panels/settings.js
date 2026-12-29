/* ui/panels/settings.js — the settings panel (PANELS.settings, PANELS.admin).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle } = K;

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
        '<label class="row between"><span>Your name</span><input class="btn" style="text-align:left" data-change="playerName" maxlength="24" value="' + esc(st.player.name) + '"></label>' + K.tes.nameNote() +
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

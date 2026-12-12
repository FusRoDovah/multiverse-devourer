/* labpage.js — the Balance lab page (lab.html): settings, a live run of MD.balanceBot, the realm timeline chart,
   a comparison with an earlier report, and downloads (report JSON, Markdown summary, hourly save export codes). */
(function (MD) {
  'use strict';
  const $ = s => document.querySelector(s), RealDate = window.MD_REAL_DATE || Date;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hfmt = h => h == null ? '—' : h < 1 ? Math.round(h * 60) + ' min' : h.toFixed(1) + ' h';
  const MAIN = MD.data.realmOrder.filter(id => MD.data.realms[id].implemented && !MD.data.realms[id].secret);
  const ALL = MD.data.realmOrder.filter(id => MD.data.realms[id].implemented);
  let bot = null, running = false, target = 0, compare = null, realStart = 0, realSpent = 0, chunk = 30, lastPaint = 0;

  function render() {
    $('#lab-ver').textContent = 'v' + MD.VERSION;
    $('#lab-main').innerHTML =
      '<section class="lab-card" id="lab-setup"><h2>Run</h2>' +
        '<div class="lab-row"><label>Game hours <input id="lab-hours" type="number" min="0.25" max="200" step="0.25" value="40"></label>' +
        '<label class="lab-check"><input id="lab-prestige" type="checkbox" checked> Reincarnate when it pays off</label>' +
        '<label>Save code every <input id="lab-snap" type="number" min="1" max="24" value="1"> h</label></div>' +
        '<details id="lab-from"><summary>Start from a save instead of a fresh game</summary>' +
          '<p class="dim">Paste an export code (Settings → Export, or one from an earlier run). Its clock starts at the hour you give, so charts line up with a fresh run.</p>' +
          '<textarea id="lab-save" rows="3" placeholder="Export code"></textarea>' +
          '<label>It was made at game hour <input id="lab-starth" type="number" min="0" step="0.5" value="0"></label></details>' +
        '<div class="lab-row"><button class="btn" id="lab-go">▶ Start</button><button class="btn ghost" id="lab-pause" disabled>⏸ Pause</button><button class="btn ghost" id="lab-stop" disabled>■ Stop</button>' +
        '<label class="btn ghost lab-file">📂 Compare with an earlier report<input id="lab-cmp" type="file" accept=".json,application/json" hidden></label><span id="lab-cmp-name" class="dim"></span></div>' +
        '<p class="dim">About 40 game hours take 25–40 minutes on a fast computer. Keep this tab open; it keeps running in the background.</p></section>' +
      '<section class="lab-card" id="lab-live" hidden><h2>Now</h2><div class="lab-bar"><div id="lab-prog"></div></div><div id="lab-status" class="lab-status"></div></section>' +
      '<section class="lab-card" id="lab-chartcard" hidden><h2>When each realm opens</h2><div id="lab-chart" class="lab-chart"></div><div id="lab-tip" class="lab-tip" hidden></div></section>' +
      '<section class="lab-card" id="lab-tablecard" hidden><h2>Realms</h2><div id="lab-table"></div></section>' +
      '<section class="lab-card" id="lab-out" hidden><h2>Downloads</h2><div class="lab-row">' +
        '<button class="btn" id="lab-dl-md">📄 Summary (.md)</button><button class="btn ghost" id="lab-dl-json">🧾 Report (.json, for comparing)</button><button class="btn ghost" id="lab-dl-saves">💾 All save codes (.txt)</button></div>' +
        '<div id="lab-saves" class="lab-saves"></div></section>' +
      '<section class="lab-card" id="lab-logcard" hidden><h2>Log</h2><label class="lab-check"><input id="lab-all" type="checkbox"> Show bosses, raids and skills too</label><ol id="lab-log" class="lab-log"></ol></section>';
    $('#lab-go').onclick = start; $('#lab-pause').onclick = pause; $('#lab-stop').onclick = stop;
    $('#lab-cmp').onchange = e => loadCompare(e.target.files[0]);
    $('#lab-dl-md').onclick = () => download('balance-' + stamp() + '.md', summaryMd(), 'text/markdown');
    $('#lab-dl-json').onclick = () => download('balance-' + stamp() + '.json', JSON.stringify(bot.report()), 'application/json');
    $('#lab-dl-saves').onclick = () => download('balance-saves-' + stamp() + '.txt', bot.snapshots.map(s => '=== ' + s.h + ' h · ' + MD.data.realms[s.realm].name + ' · level ' + s.level + ' · life ' + s.lives + ' ===\n' + s.code).join('\n\n') + '\n', 'text/plain');
    $('#lab-all').onchange = paintLog;
  }
  const stamp = () => 'v' + MD.VERSION + '-' + new RealDate().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  function download(name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function loadCompare(file) {
    if (!file) return; const r = new FileReader();
    r.onload = () => { try { const j = JSON.parse(r.result); if (j.kind !== 'md-balance-report') throw new Error('not a Balance lab report');
      compare = j; $('#lab-cmp-name').textContent = 'Comparing with v' + j.version + ' (' + hfmt(j.hours) + ', ' + j.created.slice(0, 10) + ')'; paint(true); }
      catch (e) { $('#lab-cmp-name').textContent = 'Could not read that file: ' + e.message; } };
    r.readAsText(file);
  }

  function start() {
    if (running) return;
    if (!bot || bot.t / 3600 >= target - 1e-6 || bot.stopped) {
      const code = $('#lab-save').value.trim(), opts = { prestige: $('#lab-prestige').checked, snapshotEvery: Math.max(1, +$('#lab-snap').value || 1) };
      if ($('#lab-from').open && code) { opts.start = code; opts.startHour = Math.max(0, +$('#lab-starth').value || 0); }
      try { bot = MD.balanceBot.create(opts); } catch (e) { alertBox('That save code could not be loaded: ' + e.message); return; }
      bot.stopped = false; realSpent = 0;
      target = bot.t / 3600 + Math.max(0.25, +$('#lab-hours').value || 40);
      $('#lab-log').innerHTML = '';
    }
    running = true; realStart = performance.now();
    for (const id of ['#lab-live', '#lab-chartcard', '#lab-tablecard', '#lab-out', '#lab-logcard']) $(id).hidden = false;
    $('#lab-go').disabled = true; $('#lab-pause').disabled = false; $('#lab-stop').disabled = false;
    $('#lab-setup').classList.add('lab-busy');
    loop();
  }
  function pause() { if (!running) return; running = false; realSpent += performance.now() - realStart; $('#lab-go').disabled = false; $('#lab-go').textContent = '▶ Continue'; $('#lab-pause').disabled = true; paint(true); }
  function stop() { if (running) pause(); if (bot) bot.stopped = true; finish('Stopped'); }
  function finish(why) {
    running = false; MD.balanceBot.stop(); $('#lab-go').disabled = false; $('#lab-go').textContent = '▶ Start a new run'; $('#lab-pause').disabled = true; $('#lab-stop').disabled = true;
    $('#lab-setup').classList.remove('lab-busy'); if (bot) bot.stopped = true; paint(true, why);
  }
  function alertBox(msg) { const p = document.createElement('p'); p.className = 'lab-warn'; p.textContent = msg; $('#lab-setup').appendChild(p); setTimeout(() => p.remove(), 8000); }

  // A MessageChannel keeps running at full speed in a background tab (timers there are slowed to once a second).
  const mc = new MessageChannel(); mc.port1.onmessage = () => step();
  function loop() { mc.port2.postMessage(0); }
  function step() {
    if (!running) return;
    const t0 = performance.now(), left = target * 3600 - bot.t;
    const ok = bot.run(Math.min(chunk, left));
    const dt = performance.now() - t0; chunk = Math.max(5, Math.min(600, chunk * (dt > 60 ? 0.7 : dt < 30 ? 1.3 : 1)));
    if (!ok) return finish('Stopped: the game state broke (see the log)');
    if (bot.t >= target * 3600 - 1e-6) { realSpent += performance.now() - realStart; return finish('Done'); }
    if (performance.now() - lastPaint > 700) paint();
    loop();
  }

  function paint(force, done) {
    lastPaint = performance.now(); if (!bot) return;
    const s = bot.status(), span = target - bot.startT / 3600, pct = Math.min(100, (s.h - bot.startT / 3600) / span * 100);
    const real = (realSpent + (running ? performance.now() - realStart : 0)) / 1000, rate = (s.h - bot.startT / 3600) / Math.max(1, real);
    const eta = running && rate > 0 ? (target - s.h) / rate : 0;
    $('#lab-prog').style.width = pct.toFixed(1) + '%';
    $('#lab-status').innerHTML =
      '<div><b>' + hfmt(s.h) + '</b> of ' + hfmt(target) + (done ? ' · <b>' + esc(done) + '</b>' : running ? ' · about ' + Math.ceil(eta / 60) + ' min left' : ' · paused') + ' <span class="dim">(' + Math.round(real / 60) + ' min real time)</span></div>' +
      '<div>' + esc(s.realm) + ' · ' + esc(s.zone) + ' · level ' + s.level + ' · life ' + s.lives + ' · ' + esc(s.species) + ' · ' + MD.fmt(s.essenceRate) + ' Essence/s · ' + s.deaths + ' deaths</div>' +
      '<div class="lab-wait">Waiting on: ' + esc(s.waiting) + '</div>';
    paintChart(); paintTable(); paintSaves(); paintLog();
  }

  // ---------- realm timeline (step chart, one axis: game hours) ----------
  const firstOpen = rep => { const o = {}; for (const r of rep.realms) if (!(r.id in o)) o[r.id] = r.before ? (rep.startHour || 0) : r.h; return o; };
  function paintChart() {
    const cur = firstOpen(bot.report()), cmp = compare ? firstOpen(compare) : null;
    const rows = MAIN.filter(id => id !== 'jura');
    const maxH = Math.max(target, compare ? compare.hours : 0, 1);
    const W = 900, rowH = 18, top = 10, left = 160, bottom = 34, H = top + rows.length * rowH + bottom, pw = W - left - 16;
    const x = h => left + h / maxH * pw, y = i => top + (rows.length - 1 - i) * rowH + rowH / 2;
    let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Game hour at which each main realm opened">';
    const step = maxH > 60 ? 10 : maxH > 20 ? 5 : maxH > 6 ? 2 : 1;
    for (let h = 0; h <= maxH + 1e-9; h += step) svg += '<line class="g" x1="' + x(h) + '" x2="' + x(h) + '" y1="' + top + '" y2="' + (H - bottom) + '"/><text class="ax" x="' + x(h) + '" y="' + (H - bottom + 16) + '" text-anchor="middle">' + h + '</text>';
    svg += '<text class="ax" x="' + (left + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle">game hours</text>';
    rows.forEach((id, i) => { svg += '<text class="lbl" x="' + (left - 8) + '" y="' + (y(i) + 4) + '" text-anchor="end">' + esc(MD.data.realms[id].name.replace(/( \(|: ).*$/, '').slice(0, 24)) + '</text>'; });
    const line = (o, cls, label) => {
      const pts = rows.map((id, i) => o[id] != null ? [o[id], i, id] : null).filter(Boolean).sort((a, b) => a[0] - b[0]); if (!pts.length) return '';
      let d = 'M' + x(pts[0][0]) + ' ' + y(pts[0][1]); for (let k = 1; k < pts.length; k++) d += ' L' + x(pts[k][0]) + ' ' + y(pts[k][1]);
      let g = '<path class="ln ' + cls + '" d="' + d + '"/>';
      for (const p of pts) g += '<circle class="pt ' + cls + '" cx="' + x(p[0]) + '" cy="' + y(p[1]) + '" r="4.5"/><circle class="hit" cx="' + x(p[0]) + '" cy="' + y(p[1]) + '" r="10" data-tip="' + esc(label + ': ' + MD.data.realms[p[2]].name + ' at ' + hfmt(p[0])) + '"/>';
      return g;
    };
    if (cmp) svg += line(cmp, 'cmp', 'v' + compare.version);
    svg += line(cur, 'cur', 'This run (v' + MD.VERSION + ')');
    svg += '</svg>';
    const legend = '<div class="lab-legend"><span><i class="cur"></i>This run (v' + esc(MD.VERSION) + ')</span>' + (cmp ? '<span><i class="cmp"></i>Earlier report (v' + esc(compare.version) + ')</span>' : '') + '</div>';
    const box = $('#lab-chart'); box.innerHTML = legend + svg;
    box.querySelectorAll('.hit').forEach(c => { c.onmouseenter = e => { const t = $('#lab-tip'); t.textContent = c.dataset.tip; t.hidden = false; const r = box.getBoundingClientRect(), cr = c.getBoundingClientRect(); t.style.left = (cr.left - r.left + 14) + 'px'; t.style.top = (cr.top - r.top - 6) + 'px'; }; c.onmouseleave = () => { $('#lab-tip').hidden = true; }; });
  }
  function paintTable() {
    const rep = bot.report(), cur = firstOpen(rep), cmp = compare ? firstOpen(compare) : null;
    const rows = ALL.filter(id => id !== 'jura' && (cur[id] != null || (cmp && cmp[id] != null)));
    let prev = rep.startHour || 0;
    const tr = rows.map(id => { const r = MD.data.realms[id], h = cur[id], gap = h != null ? h - prev : null; if (h != null && !r.secret) prev = Math.max(prev, h);
      const c = cmp ? cmp[id] : null, diff = h != null && c != null ? h - c : null;
      return '<tr><td>' + esc(r.name) + (r.secret ? ' <span class="dim">(secret)</span>' : '') + '</td><td>' + hfmt(h) + '</td><td>' + (gap != null && !r.secret ? hfmt(gap) : '') + '</td>' +
        (cmp ? '<td>' + hfmt(c) + '</td><td class="' + (diff == null ? '' : diff < -0.05 ? 'good' : diff > 0.05 ? 'bad' : '') + '">' + (diff == null ? '' : (diff > 0 ? '+' : '') + diff.toFixed(1) + ' h') + '</td>' : '') + '</tr>'; }).join('');
    $('#lab-table').innerHTML = '<table class="lab-tbl"><thead><tr><th>Realm</th><th>Opened at</th><th>After the previous</th>' + (cmp ? '<th>Earlier report</th><th>Difference</th>' : '') + '</tr></thead><tbody>' + (tr || '<tr><td colspan="5" class="dim">No new realm yet.</td></tr>') + '</tbody></table>';
  }
  let savesShown = -1;
  function paintSaves() {
    if (bot.snapshots.length === savesShown) return; savesShown = bot.snapshots.length;
    $('#lab-saves').innerHTML = bot.snapshots.length ? '<p class="dim">Save export codes, one per hour. Copy one and use Settings → Import in the game (use another save slot so you keep your own).</p>' + bot.snapshots.slice().reverse().map((s, i) =>
      '<div class="lab-save"><b>' + s.h + ' h</b> ' + esc(MD.data.realms[s.realm].name) + ' · level ' + s.level + ' · life ' + s.lives + ' <button class="btn ghost sm" data-copy="' + (bot.snapshots.length - 1 - i) + '">Copy code</button><div class="dim">' + esc(s.waiting) + '</div></div>').join('') : '<p class="dim">The first save code arrives at the first full game hour.</p>';
    $('#lab-saves').querySelectorAll('[data-copy]').forEach(bn => { bn.onclick = () => { const code = bot.snapshots[+bn.dataset.copy].code; (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => { bn.textContent = 'Copied'; }, () => { const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); bn.textContent = 'Copied'; }); }; });
  }
  const KEY = { realm: 1, prestige: 1, death: 1, error: 1, stuck: 1, goal: 1, evolve: 1 };
  function paintLog() {
    if (!bot) return; const all = $('#lab-all').checked;
    const ev = bot.events.filter(e => all || KEY[e.kind]).slice(-400).reverse();
    $('#lab-log').innerHTML = ev.map(e => '<li class="k-' + e.kind + '"><span class="dim">' + hfmt(e.h) + '</span> ' + esc(e.text) + '</li>').join('');
  }

  function summaryMd() {
    const rep = bot.report(), cur = firstOpen(rep), cmp = compare ? firstOpen(compare) : null;
    const lines = ['# Balance lab run · v' + rep.version + ' · ' + rep.created.slice(0, 16).replace('T', ' ') + ' UTC', '',
      '- Game hours: ' + rep.hours.toFixed(1) + (rep.settings.fromSave ? ' (from a save, starting at hour ' + rep.startHour + ')' : ' (fresh save)'),
      '- Reincarnation: ' + (rep.settings.prestige ? 'on' : 'off') + ' · lives: ' + rep.lives + ' · deaths: ' + Object.values(rep.deaths).reduce((a, n) => a + n, 0),
      '- Now: ' + bot.status().waiting, ''];
    lines.push('## Realms', '', '| Realm | Opened at | After the previous |' + (cmp ? ' v' + compare.version + ' | Difference |' : ''), '|---|---|---|' + (cmp ? '---|---|' : ''));
    let prev = rep.startHour || 0;
    for (const id of ALL) { if (id === 'jura' || (cur[id] == null && !(cmp && cmp[id] != null))) continue; const r = MD.data.realms[id], h = cur[id];
      const gap = h != null && !r.secret ? h - prev : null; if (h != null && !r.secret) prev = Math.max(prev, h);
      const c = cmp ? cmp[id] : null; lines.push('| ' + r.name + (r.secret ? ' (secret)' : '') + ' | ' + hfmt(h) + ' | ' + (gap != null ? hfmt(gap) : '') + ' |' + (cmp ? ' ' + hfmt(c) + ' | ' + (h != null && c != null ? (h - c > 0 ? '+' : '') + (h - c).toFixed(1) + ' h' : '') + ' |' : '')); }
    lines.push('', '## What it waited on, hour by hour', '');
    for (const s of rep.snapshots) lines.push('- ' + s.h + ' h · ' + MD.data.realms[s.realm].name + ', level ' + s.level + ', life ' + s.lives + ' · ' + MD.fmt(s.essenceRate) + ' Essence/s · ' + s.waiting);
    lines.push('', '## Key events', '');
    for (const e of rep.events.filter(e => KEY[e.kind])) lines.push('- ' + hfmt(e.h) + ' · ' + e.text);
    lines.push('', '## Save export codes', '', 'Paste one into Settings → Import (use a spare save slot).', '');
    for (const s of rep.snapshots) lines.push('### ' + s.h + ' h · ' + MD.data.realms[s.realm].name, '', '```', s.code, '```', '');
    return lines.join('\n');
  }

  render();
  MD.balanceLab = { bot: () => bot, start, pause, stop, summaryMd, setHours(h) { $('#lab-hours').value = h; } };
})(window.MD);

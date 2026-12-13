/* sandbox.js — the Fight sandbox (v1.110.0) on the Balance lab page (lab.html). Opened from the Admin console with a save code,
   an enemy and a number of fights in the URL (#sandbox=1&enemy=…&n=…&save=…), or by hand. Each fight loads the save fresh into
   the lab's own copy of the game (no storage, fake clock), takes the enemy's home zone, spawns it and plays the real combat
   code with the loadout cast as the bot does, until one side falls or the time limit. Reports wins, time to kill, damage taken
   and damage per source. The player's real save is never touched. */
(function (MD) {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const params = new URLSearchParams((location.hash || '').replace(/^#/, ''));
  const G = window;
  let running = false;

  /** Where an enemy lives: its boss zone or a zone whose pool has it (first match in realm order). */
  function home(id) {
    for (const r of MD.data.realmOrder) { const R = MD.data.realms[r]; if (!R || !R.implemented) continue;
      for (const z of R.zones) if (z.boss === id || (z.pool || []).some(p => p.enemy === id)) return { realm: r, zone: z.id }; }
    return null;
  }

  function card() {
    const enemies = Object.keys(MD.data.enemies).sort((a, b) => MD.data.enemies[a].name.localeCompare(MD.data.enemies[b].name));
    const pick = params.get('enemy') || '';
    const el = document.createElement('section'); el.className = 'lab-card'; el.id = 'sb-card';
    el.innerHTML = '<h2>⚔ Fight sandbox</h2><p class="dim">Fight one enemy with a save, many times, on this page\'s own copy of the game. The save itself is not changed. Opened from the Admin tab, the save comes along; you can also paste an export code.</p>' +
      '<div class="lab-row"><label>Enemy <select id="sb-enemy">' + enemies.map(k => '<option value="' + k + '"' + (k === pick ? ' selected' : '') + '>' + esc(MD.data.enemies[k].name) + (MD.data.enemies[k].boss ? ' ★' : '') + '</option>').join('') + '</select></label>' +
      '<label>Fights <input id="sb-n" type="number" min="1" max="500" value="' + (+params.get('n') || 20) + '"></label>' +
      '<label>Time limit <input id="sb-max" type="number" min="5" max="600" value="120"> s</label>' +
      '<label>Zone <select id="sb-zone"><option value="home">The enemy\'s home zone</option><option value="save">Where the save is</option></select></label></div>' +
      '<details' + (params.get('save') ? '' : ' open') + '><summary>Save code' + (params.get('save') ? ' (from the Admin tab)' : '') + '</summary><textarea id="sb-save" rows="3" placeholder="Export code">' + esc(params.get('save') || '') + '</textarea></details>' +
      '<div class="lab-row"><button class="btn" id="sb-go">▶ Run</button><span id="sb-status" class="dim"></span></div><div id="sb-out"></div>';
    const main = $('#lab-main'); main.insertBefore(el, main.firstChild);
    $('#sb-go').onclick = run;
    if (params.get('sandbox') && params.get('save')) { history.replaceState(null, '', location.pathname); setTimeout(run, 50); }
  }

  function fightOnce(code, id, maxSec, zoneMode, dmg) {
    MD.saveManager.importString(code);
    const st = MD.state, C = MD.combat;
    if (zoneMode === 'home') { const h = home(id); if (h) { st.realm.unlocked[h.realm] = true; MD.realms.ensureProgress(h.realm); st.realm.current = h.realm; st.realm.zone = h.zone; } }
    C.reset(); MD.stats.invalidate();
    const s0 = MD.stats.get(); st.player.hp = s0.maxHp; st.player.mana = s0.maxMana;
    C.spawn(id);
    let result = null; const clock = G.MD_LAB_CLOCK || { t: 0 };
    const offV = MD.bus.on('combat:victory', p => { if (!result && p.id === id) result = 'win'; });
    const offD = MD.bus.on('combat:defeat', p => { if (!result) result = 'loss'; });
    const meter = MD.codes.meterAdd; MD.codes.meterAdd = (source, label, d) => { if (d > 0 && !result) { const key = label || (source === 'basic' ? 'Basic attacks' : source === 'ally' ? 'Allies' : !source ? 'Damage over time' : (MD.data.abilities[source] ? MD.abilities.displayName(source) : source)); dmg[key] = (dmg[key] || 0) + d; } return meter.call(MD.codes, source, label, d); };
    const hp0 = st.player.hp; let t = 0, taken = 0;
    try {
      while (!result && t < maxSec) {
        const f = C.rt.fight; if (f && f.enemy.id === id) taken = f.taken || taken;
        MD.loop.simulate(0.1); t += 0.1; clock.t += 0.1;
        if (C.rt.phase === 'fighting') for (const a of st.loadout) if (a && C.canCast(a) && C.shouldAutoCast(a)) C.cast(a, true);
      }
    } finally { offV(); offD(); MD.codes.meterAdd = meter; }
    return { result: result || 'timeout', t, taken, hp0 };
  }

  function run() {
    if (running) return;
    const code = $('#sb-save').value.trim(), id = $('#sb-enemy').value, n = Math.max(1, Math.min(500, +$('#sb-n').value || 1)), maxSec = Math.max(5, Math.min(600, +$('#sb-max').value || 120)), zm = $('#sb-zone').value;
    if (!code) { $('#sb-status').textContent = 'Paste a save code first.'; return; }
    running = true; $('#sb-go').disabled = true;
    const res = [], dmg = {}; let i = 0;
    const step = () => {
      try { res.push(fightOnce(code, id, maxSec, zm, dmg)); }
      catch (e) { running = false; $('#sb-go').disabled = false; $('#sb-status').textContent = 'Stopped: ' + e.message; console.error(e); return; }
      i++; $('#sb-status').textContent = 'Fight ' + i + ' / ' + n + '…';
      if (i < n) return setTimeout(step, 0);
      running = false; $('#sb-go').disabled = false; $('#sb-status').textContent = 'Done.'; report(id, res, dmg);
    };
    setTimeout(step, 0);
  }

  function report(id, res, dmg) {
    const wins = res.filter(r => r.result === 'win'), loss = res.filter(r => r.result === 'loss').length, to = res.filter(r => r.result === 'timeout').length;
    const tt = wins.map(r => r.t).sort((a, b) => a - b), med = tt.length ? tt[Math.floor(tt.length / 2)] : null, avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    const total = Object.values(dmg).reduce((a, b) => a + b, 0) || 1, rows = Object.keys(dmg).sort((a, b) => dmg[b] - dmg[a]);
    const h = home(id), fmt = MD.fmt;
    $('#sb-out').innerHTML = '<h3>' + esc(MD.data.enemies[id].name) + (h ? ' <span class="dim">· ' + esc(MD.data.realms[h.realm].name) + '</span>' : '') + '</h3>' +
      '<div class="lab-row"><b>' + wins.length + ' / ' + res.length + ' won</b> (' + Math.round(wins.length / res.length * 100) + '%)<span>' + loss + ' lost</span><span>' + to + ' timed out</span>' +
      '<span>time to kill: median ' + (med == null ? '—' : med.toFixed(1) + ' s') + (tt.length ? ', fastest ' + tt[0].toFixed(1) + ' s, slowest ' + tt[tt.length - 1].toFixed(1) + ' s' : '') + '</span>' +
      '<span>damage taken per fight: ' + fmt(avg(res.map(r => r.taken))) + '</span></div>' +
      '<table class="lab-table"><thead><tr><th>Source</th><th>Damage per fight</th><th>Share</th></tr></thead><tbody>' +
      rows.map(k => '<tr><td>' + esc(k) + '</td><td>' + fmt(dmg[k] / res.length) + '</td><td>' + (dmg[k] / total * 100).toFixed(1) + '%</td></tr>').join('') + '</tbody></table>';
  }

  card();
  MD.sandbox = { home, fightOnce };
})(window.MD);

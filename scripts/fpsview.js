/* scripts/fpsview.js — Demon Purge's screen (MD.fpsView, v1.106.0): a raycaster on one 320×200 canvas, scaled up for chunky
   pixels, with a HUD, keyboard + mouse (pointer lock) and on-screen buttons for touch. Logic lives in scripts/fps.js.
   Opened from Raids & Quests › Events & Minigames; listeners are added on open and removed on close. */
(function (MD) {
  'use strict';
  const RW = 320, RH = 200, FOV = Math.PI / 3;
  let el = null, cv = null, ctx = null, raf = 0, last = 0, keys = {}, turn = 0, fire = false, wsel = null, touch = {}, art = {};

  /** Pixel maps → small offscreen canvases (once). */
  function sprite(px) {
    if (art[px.rows.join('|')]) return art[px.rows.join('|')];
    const c = document.createElement('canvas'); c.width = px.rows[0].length; c.height = px.rows.length; const x = c.getContext('2d');
    px.rows.forEach((row, j) => row.split('').forEach((ch, i) => { const col = px.pal[ch]; if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); } }));
    return (art[px.rows.join('|')] = c);
  }
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f); return 'rgb(' + r + ',' + g + ',' + b + ')'; };

  const V = MD.fpsView = {
    open(i) {
      if (!MD.fps.start(i)) return false;
      if (!el) {
        el = document.createElement('div'); el.id = 'fps-overlay'; el.className = 'fps-overlay';
        el.innerHTML = '<div class="fps-frame"><canvas id="fps-canvas" width="' + RW + '" height="' + RH + '" tabindex="0" aria-label="Demon Purge: WASD or arrows to move, mouse or Q/E to turn, click or Space to fire, 1-3 weapons, Esc to leave"></canvas>' +
          '<div class="fps-end" id="fps-end" hidden></div>' +
          '<div class="fps-touch"><div class="fps-pad"><button data-t="fwd">▲</button><button data-t="left">◀</button><button data-t="back">▼</button><button data-t="right">▶</button></div>' +
          '<div class="fps-acts"><button data-w="blade">1</button><button data-w="acid">2</button><button data-w="predator">3</button><button data-w="lightning" data-fw4>4</button><button data-t="slow" data-fslow>⏱</button><button data-t="fire" class="fire">FIRE</button></div></div>' +
          '<button class="btn sm fps-quit" data-fps="quit">Leave (Esc)</button></div>';
        document.body.appendChild(el);
        cv = el.querySelector('canvas'); ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
        el.addEventListener('click', V.onClick);
        el.querySelectorAll('[data-t]').forEach(b => { const t = b.dataset.t, on = e => { e.preventDefault(); touch[t] = true; }, off = e => { e.preventDefault(); touch[t] = false; };
          b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); });
      }
      { const b4 = el.querySelector('[data-fw4]'), bs = el.querySelector('[data-fslow]'); if (b4) b4.hidden = !MD.mgs.weaponOk('lightning'); if (bs) bs.hidden = !MD.mgs.canSlow(); }
      el.hidden = false; el.querySelector('#fps-end').hidden = true; keys = {}; touch = {}; turn = 0;
      document.addEventListener('keydown', V.onKey, true); document.addEventListener('keyup', V.onKeyUp, true); document.addEventListener('mousemove', V.onMouse);
      cv.focus(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(V.loop);
      return true;
    },
    close() {
      cancelAnimationFrame(raf); raf = 0; MD.fps.quit(); if (el) el.hidden = true;
      document.removeEventListener('keydown', V.onKey, true); document.removeEventListener('keyup', V.onKeyUp, true); document.removeEventListener('mousemove', V.onMouse);
      if (document.pointerLockElement === cv && document.exitPointerLock) document.exitPointerLock();
      if (MD.ui) MD.ui.markDirty('raids');
    },
    isOpen() { return !!(el && !el.hidden); },
    onClick(e) {
      const q = e.target.closest('[data-fps]');
      if (q) { const a = q.dataset.fps; if (a === 'quit') V.close(); else if (a === 'retry') V.open(MD.fps.lastLevel); else if (a === 'next') V.open(MD.fps.lastLevel + 1); return; }
      const w = e.target.closest('[data-w]'); if (w) { wsel = w.dataset.w; return; }
      if (e.target === cv) { if (cv.requestPointerLock && document.pointerLockElement !== cv && !matchMedia('(pointer: coarse)').matches) cv.requestPointerLock(); fire = true; }
    },
    onKey(e) {
      if (!V.isOpen()) return; const k = e.key.toLowerCase();
      if (k === 'escape') { V.close(); e.preventDefault(); e.stopPropagation(); return; }
      if (k === '1') wsel = 'blade'; else if (k === '2') wsel = 'acid'; else if (k === '3') wsel = 'predator'; else if (k === '4') wsel = 'lightning';
      if (k === ' ' || k === 'control') fire = true;
      keys[k] = true; e.preventDefault(); e.stopPropagation();
    },
    onKeyUp(e) { if (!V.isOpen()) return; keys[e.key.toLowerCase()] = false; e.stopPropagation(); },
    onMouse(e) { if (document.pointerLockElement === cv) turn += e.movementX * 0.0035; },
    input() {
      const k = keys, t = touch, inp = { fwd: k.w || k.arrowup || t.fwd, back: k.s || k.arrowdown || t.back, left: k.arrowleft || k.q || t.left, right: k.arrowright || k.e || t.right,
        strafeL: k.a, strafeR: k.d, turn, fire: fire || t.fire || k[' '], weapon: wsel, slow: k.shift || t.slow };
      turn = 0; fire = false; wsel = null; return inp;
    },
    loop(now) {
      raf = requestAnimationFrame(V.loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const r = MD.fps.run; if (!r) return;
      if (!r.over) MD.fps.step(dt, V.input());
      V.draw(r);
      if (r.over) V.end(r);
    },
    end(r) {
      const box = el.querySelector('#fps-end'); if (!box.hidden) return; MD.fps.lastLevel = r.level;
      if (document.pointerLockElement === cv && document.exitPointerLock) document.exitPointerLock();
      const o = r.over, lv = MD.data.fpsLevels[r.level], more = r.level + 1 < MD.data.fpsLevels.length;
      box.innerHTML = '<h2>' + (o.won ? 'LEVEL CLEAR' : 'YOU WERE PURGED') + '</h2><p>' + MD.esc(lv.name) + ' · ' + o.secs + ' s · ' + o.kills + ' kills' + (o.record ? ' · <b>new best time</b>' : '') + '</p>' +
        (o.rewards.length ? '<p>' + o.rewards.map(MD.esc).join('<br>') + '</p>' : '') + (o.all ? '<p><b>All three levels cleared.</b></p>' : '') +
        '<div class="row" style="gap:8px;justify-content:center"><button class="btn" data-fps="retry">' + (o.won ? 'Play again' : 'Try again') + '</button>' + (o.won && more ? '<button class="btn primary" data-fps="next">Next level</button>' : '') + '<button class="btn ghost" data-fps="quit">Leave</button></div>';
      box.hidden = false;
    },

    draw(r) {
      const lv = MD.data.fpsLevels[r.level], g = ctx, zb = new Float32Array(RW);
      // sky and floor
      let gr = g.createLinearGradient(0, 0, 0, RH / 2); gr.addColorStop(0, lv.sky[0]); gr.addColorStop(1, lv.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, RW, RH / 2);
      gr = g.createLinearGradient(0, RH / 2, 0, RH); gr.addColorStop(0, lv.floor[0]); gr.addColorStop(1, lv.floor[1]); g.fillStyle = gr; g.fillRect(0, RH / 2, RW, RH / 2);
      // walls
      for (let x = 0; x < RW; x++) {
        const ca = (x / RW - 0.5) * FOV, h = MD.fps.cast(r, r.x, r.y, r.a + ca, true), d = h.d * Math.cos(ca); zb[x] = d;
        const wh = Math.min(RH * 4, RH / Math.max(0.05, d)), y0 = (RH - wh) / 2;
        const W = h.c === 'D' ? ['#8a6a2a', '#6e5422'] : (lv.walls[h.c] || lv.walls['#']), base = W[h.side];
        const fog = Math.max(0.25, 1 - d / 14), brick = (Math.floor(h.u * 4) + Math.floor((h.side ? 1 : 0))) % 2;
        g.fillStyle = shade(base.charAt(0) === '#' ? base : '#777777', fog * (brick ? 1 : 0.9)); g.fillRect(x, y0, 1, wh);
        if (h.c === 'D' && Math.abs(h.u - 0.5) < 0.05) { g.fillStyle = 'rgba(255,214,0,' + fog + ')'; g.fillRect(x, y0 + wh * 0.45, 1, wh * 0.1); }
        if (h.u < 0.04 || h.u > 0.96) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y0, 1, wh); }
      }
      // sprites (far to near)
      const list = [];
      for (const e of r.enemies) if (e.alive || !e.devoured) list.push({ x: e.x, y: e.y, e, px: MD.data.fpsEnemies[e.type].art, sc: MD.data.fpsEnemies[e.type].scale });
      for (const p of r.pickups) list.push({ x: p.x, y: p.y, px: MD.data.fpsPickupArt[p.kind], sc: p.kind === 'E' ? 0.7 : 0.35, low: p.kind !== 'E' });
      list.forEach(s => { s.d = Math.hypot(s.x - r.x, s.y - r.y); }); list.sort((a, b) => b.d - a.d);
      for (const s of list) {
        const ang = Math.atan2(s.y - r.y, s.x - r.x) - r.a; let a = ang; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
        if (Math.abs(a) > FOV) continue; const pd = s.d * Math.cos(a); if (pd < 0.15) continue;
        const sx = (0.5 + a / FOV) * RW, full = RH / pd, sh = full * s.sc * (s.e && !s.e.alive ? 0.35 : 1), sw = sh * (s.px.rows[0].length / s.px.rows.length);
        const yb = RH / 2 + full / 2, y0 = yb - sh, img = sprite(s.px), x0 = Math.round(sx - sw / 2);
        for (let x = Math.max(0, x0); x < Math.min(RW, x0 + sw); x++) {
          if (zb[x] < pd) continue; const u = (x - x0) / sw;
          g.drawImage(img, Math.floor(u * img.width), 0, 1, img.height, x, y0, 1, sh);
        }
        if (s.e && s.e.alive && s.e.hit > 0) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(Math.max(0, x0), y0, Math.min(sw, RW), sh); }
        if (s.e && !s.e.alive) { g.fillStyle = 'rgba(80,0,0,.5)'; g.fillRect(Math.max(0, x0), y0, Math.min(sw, RW), sh); }
      }
      // weapon and crosshair
      const w = MD.data.fpsWeapons[r.weapon], bob = Math.sin(r.t * 8) * 2;
      g.fillStyle = r.weapon === 'acid' ? '#7ee34a' : r.weapon === 'predator' ? '#6f8bff' : r.weapon === 'lightning' ? '#2a1640' : '#4fc3ff';
      g.globalAlpha = 0.9; g.beginPath(); g.ellipse(RW / 2 + 40, RH - 18 + bob, 26, 20, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(RW / 2 + 32, RH - 26 + bob, 6, 4, 0, 0, Math.PI * 2); g.fill();
      if (r.flash > 0) { g.fillStyle = r.weapon === 'acid' ? 'rgba(126,227,74,.45)' : r.weapon === 'predator' ? 'rgba(111,139,255,.4)' : 'rgba(79,195,255,.35)'; g.beginPath(); g.arc(RW / 2, RH / 2, 18, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fff'; g.fillRect(RW / 2 - 1, RH / 2 - 4, 2, 8); g.fillRect(RW / 2 - 4, RH / 2 - 1, 8, 2);
      if (r.chain && r.t < r.chain.until) { // Black Lightning: a jagged bolt to each demon it hit
        g.strokeStyle = 'rgba(190,120,255,.9)'; g.lineWidth = 2; let px = RW / 2, py = RH / 2;
        for (const p of r.chain.pts) { let a = Math.atan2(p.y - r.y, p.x - r.x) - r.a; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; if (Math.abs(a) > FOV) continue;
          const qx = (0.5 + a / FOV) * RW, qy = RH / 2; g.beginPath(); g.moveTo(px, py); g.lineTo((px + qx) / 2 + (Math.random() - 0.5) * 10, (py + qy) / 2 + (Math.random() - 0.5) * 10); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; }
        g.lineWidth = 1; }
      if (r.slowT > 0) { g.fillStyle = 'rgba(80,140,255,.16)'; g.fillRect(0, 0, RW, RH); }
      if (r.hurt > 0) { g.fillStyle = 'rgba(200,0,0,' + (r.hurt * 1.4) + ')'; g.fillRect(0, 0, RW, RH); }
      // HUD
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, RH - 14, RW, 14);
      g.font = '9px monospace'; g.textBaseline = 'middle'; g.fillStyle = r.hp > 30 ? '#6ee7a8' : '#ff5266'; g.fillText('HP ' + Math.ceil(r.hp), 4, RH - 7);
      g.fillStyle = '#7ee34a'; g.fillText('ACID ' + r.acid, 50, RH - 7);
      const cd = r.cds[r.weapon] || 0; g.fillStyle = '#cfe8ff'; g.fillText(w.key + ' ' + w.name + (cd > 0.05 && w.cd > 2 ? ' ' + cd.toFixed(0) + 's' : ''), 104, RH - 7);
      g.fillStyle = r.key ? '#ffd23f' : '#555'; g.fillText(r.key ? 'KEY' : 'no key', 214, RH - 7);
      if (MD.mgs.canSlow()) { g.fillStyle = r.slowT > 0 ? '#8fb8ff' : r.slowCd > 0 ? '#555' : '#cfe8ff'; g.fillText(r.slowT > 0 ? 'SLOW' : r.slowCd > 0 ? 'T ' + Math.ceil(r.slowCd) : 'SHIFT', 244, RH - 7); }
      g.fillStyle = '#ddd'; g.fillText(r.t.toFixed(1) + 's', 280, RH - 7);
      const live = r.enemies.filter(e => e.alive).length; g.fillText('Foes ' + live, 4, 8);
      const b = MD.fps.boss(r); if (b) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(80, 4, 160, 8); g.fillStyle = '#b8262e'; g.fillRect(81, 5, 158 * b.hp / b.max, 6); }
      if (r.msg && r.t < r.msg.until) { g.font = '9px monospace'; g.textAlign = 'center'; const lines = [], max = RW - 24; let cur = '';
        r.msg.text.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (cur && g.measureText(t).width > max) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur);
        const tw = Math.max.apply(null, lines.map(l => g.measureText(l).width)); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(RW / 2 - tw / 2 - 4, 20, tw + 8, lines.length * 11 + 4);
        g.fillStyle = '#fff'; lines.forEach((l, i) => g.fillText(l, RW / 2, 27 + i * 11)); g.textAlign = 'left'; }
    }
  };
})(window.MD);

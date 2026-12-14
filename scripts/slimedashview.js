/* scripts/slimedashview.js — Slime Dash's screen (MD.dashView, v1.114.0): one canvas in a full-screen page, the
   "No connection to the Multiverse" screen, keyboard and touch input, and the two automatic ways in:
   the browser's real 'offline' event (and starting offline), and the rare fake disconnection (MD.dash.fakeRoll, once a minute).
   The slime is drawn in code: a light-blue teardrop with a flat bottom, closed-arc eyes and a shine, squashing and stretching.
   Logic lives in scripts/slimedash.js. Listeners for play are added on open and removed on close. */
(function (MD) {
  'use strict';
  const K = () => MD.data.dashConfig;
  let el = null, cv = null, ctx = null, raf = 0, last = 0, keys = {}, touch = {}, eatPress = false, mode = 'code', overAt = 0, backNote = 0, idleT = 0, revealed = false;
  const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);

  const mix = (a, b, f) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = s => [(s >> 16) & 255, (s >> 8) & 255, s & 255];
    const A = ch(pa), B = ch(pb); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * f)).join(',') + ')'; };
  const shade = (hex, f) => mix(hex, f < 1 ? '#000000' : '#ffffff', Math.abs(1 - f));

  const V = MD.dashView = {
    /** Draw the slime with its bottom centre at (cx, by). sx/sy scale it (squash and stretch). */
    slime(g, cx, by, w, h, sx, sy, o) {
      o = o || {}; w *= sx; h *= sy; const hw = w / 2, tilt = w * 0.1;
      g.save();
      // body: flat base with rounded corners, round flanks, a soft point on top that leans a little
      g.beginPath();
      g.moveTo(cx - hw + 5, by);
      g.lineTo(cx + hw - 5, by);
      g.quadraticCurveTo(cx + hw, by, cx + hw, by - 6);
      g.bezierCurveTo(cx + hw + 1, by - h * 0.55, cx + hw * 0.55, by - h * 0.74, cx + tilt + 2.5, by - h + 2.5);
      g.quadraticCurveTo(cx + tilt, by - h - 1.5, cx + tilt - 2.5, by - h + 2); // a soft, rounded tip
      g.bezierCurveTo(cx - hw * 0.35, by - h * 0.84, cx - hw - 1, by - h * 0.55, cx - hw, by - 6);
      g.quadraticCurveTo(cx - hw, by, cx - hw + 5, by);
      g.closePath();
      const gr = g.createLinearGradient(0, by - h, 0, by);
      gr.addColorStop(0, '#c6ecff'); gr.addColorStop(0.45, '#7fd0f5'); gr.addColorStop(1, '#4aa8dd');
      g.fillStyle = gr; g.fill();
      g.lineWidth = 1.6; g.strokeStyle = '#2f86b8'; g.stroke();
      // inner rim light along the bottom
      g.beginPath(); g.moveTo(cx - hw + 6, by - 2.5); g.lineTo(cx + hw - 6, by - 2.5); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.stroke();
      // shine: an oval highlight on the upper left
      g.save(); g.translate(cx - hw * 0.42, by - h * 0.62); g.rotate(-0.6);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(0, 0, Math.max(1.5, w * 0.075), Math.max(2.5, h * 0.15), 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(w * 0.05, h * 0.25, Math.max(1, w * 0.03), 0, Math.PI * 2); g.fill(); g.restore();
      // eyes: two closed arcs (∩), set low and wide like the familiar slime face
      const ey = by - h * 0.4, ex = w * 0.18, er = Math.max(2, w * 0.095);
      g.strokeStyle = '#1d2f4f'; g.lineWidth = Math.max(1.5, w * 0.055); g.lineCap = 'round';
      if (o.hurt) { [-1, 1].forEach(s => { const x = cx + s * ex + tilt * 0.3; g.beginPath(); g.moveTo(x - er, ey - er); g.lineTo(x + er, ey + er * 0.4); g.moveTo(x + er, ey - er); g.lineTo(x - er, ey + er * 0.4); g.stroke(); }); }
      else [-1, 1].forEach(s => { g.beginPath(); g.arc(cx + s * ex + tilt * 0.3, ey + er * 0.35, er, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); });
      if (o.gulp) { g.fillStyle = '#1d2f4f'; g.beginPath(); g.ellipse(cx + tilt * 0.3, ey + h * 0.2, w * 0.07, h * 0.08, 0, 0, Math.PI * 2); g.fill(); }
      g.restore();
    },

    open(m) {
      mode = m || 'code'; revealed = false;
      if (!el) {
        el = document.createElement('div'); el.id = 'dash-overlay'; el.className = 'dash-overlay';
        el.innerHTML = '<div class="dash-page"><div class="dash-head"><h1 id="dash-title"></h1><p id="dash-sub" class="dash-sub"></p></div>' +
          '<div class="dash-frame"><canvas id="dash-canvas" tabindex="0" aria-label="Slime Dash: Space or Up to jump, Down to duck, E to eat, Esc to leave"></canvas><div class="dash-end" id="dash-end" hidden></div></div>' +
          '<div class="dash-help" id="dash-help"></div>' +
          '<div class="dash-touch"><button data-t="duck">⤓ Duck</button><button data-t="eat">😋 Eat</button><button data-t="jump" class="jump">⤒ Jump</button></div>' +
          '<div class="row dash-btns"><button class="btn primary" data-dash="go">▶ Dash (Space)</button><button class="btn ghost" data-dash="quit">Back to the game (Esc)</button></div></div>';
        document.body.appendChild(el);
        cv = el.querySelector('canvas'); ctx = cv.getContext('2d');
        el.addEventListener('click', V.onClick);
        el.querySelectorAll('[data-t]').forEach(b => { const t = b.dataset.t, on = e => { e.preventDefault(); if (t === 'eat') eatPress = true; else if (t === 'jump' && V.canStart()) V.go(); else touch[t] = true; }, off = e => { e.preventDefault(); touch[t] = false; };
          b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off); });
        cv.addEventListener('pointerdown', e => { e.preventDefault(); if (V.canStart()) V.go(); else touch.jump = true; });
        cv.addEventListener('pointerup', () => { touch.jump = false; }); cv.addEventListener('pointerleave', () => { touch.jump = false; });
      }
      V.size();
      const offline = mode !== 'code', L = MD.data.dashLines;
      el.classList.toggle('offline', offline);
      el.querySelector('#dash-title').textContent = offline ? 'No connection to the Multiverse' : '💧 Slime Dash';
      el.querySelector('#dash-sub').innerHTML = offline ? 'Great Sage: ' + (mode === 'fake' ? L.fake : L.real).map(MD.esc).join(' ') : 'Bounce through ' + MD.esc(MD.data.realms[MD.dash.realm()].name) + '. Best: <b>' + MD.fmt(MD.state.dash.best) + '</b>';
      el.querySelector('#dash-help').innerHTML = V.helpText();
      el.hidden = false; el.querySelector('#dash-end').hidden = true; keys = {}; touch = {}; eatPress = false; idleT = 0;
      document.addEventListener('keydown', V.onKey, true); document.addEventListener('keyup', V.onKeyUp, true);
      cv.focus(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(V.loop);
      return true;
    },
    helpText() {
      const d = MD.dash.dailyLeft(), C = K();
      return '<b>Space</b>/<b>↑</b> jump (hold for higher) · <b>↓</b> duck · <b>E</b> Predator eats small enemies for speed' + (MD.mgs && MD.mgs.canSlow() ? ' · <b>Shift</b> Thought Acceleration' : '') + ' · <b>Esc</b> leave<br>' +
        '<span class="dim">Every ' + C.reward.perUnit + ' m: one material from ' + MD.esc(MD.data.realms[MD.dash.realm()].name) + ' (' + d + ' of ' + C.reward.dailyUnits + ' left today).</span>';
    },
    size() {
      const C = K(), dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
      cv.width = C.w * dpr; cv.height = C.h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    close() {
      cancelAnimationFrame(raf); raf = 0;
      if (mode === 'fake' && !revealed) { revealed = true; MD.log('📡 Great Sage: ' + MD.data.dashLines.fakeReveal, 'info'); }
      MD.dash.quit(); if (el) el.hidden = true;
      document.removeEventListener('keydown', V.onKey, true); document.removeEventListener('keyup', V.onKeyUp, true);
      if (MD.ui) MD.ui.markDirty('raids');
    },
    isOpen() { return !!(el && !el.hidden); },
    canStart() { const r = MD.dash.run; return !r || (r.over && performance.now() - overAt > 400); },
    go() {
      if (!V.canStart()) return; MD.dash.quit(); MD.dash.start(mode);
      el.querySelector('#dash-end').hidden = true; el.classList.add('running'); keys = {}; touch = {}; eatPress = false; cv.focus();
    },
    onClick(e) {
      const q = e.target.closest('[data-dash]'); if (!q) return;
      if (q.dataset.dash === 'quit') V.close(); else if (q.dataset.dash === 'go') V.go();
    },
    onKey(e) {
      if (!V.isOpen()) return; const k = e.key.toLowerCase();
      if (k === 'escape') { V.close(); e.preventDefault(); e.stopPropagation(); return; }
      if ((k === ' ' || k === 'arrowup' || k === 'w' || k === 'enter') && !e.repeat && V.canStart()) { V.go(); e.preventDefault(); e.stopPropagation(); return; }
      if (k === 'e' && !e.repeat) eatPress = true;
      if (k === 'tab') return; keys[k] = true; e.preventDefault(); e.stopPropagation();
    },
    onKeyUp(e) { if (!V.isOpen()) return; keys[e.key.toLowerCase()] = false; e.stopPropagation(); },
    input() {
      const k = keys, t = touch, inp = { jump: k[' '] || k.arrowup || k.w || t.jump, duck: k.arrowdown || k.s || t.duck, eat: eatPress, slow: k.shift };
      eatPress = false; return inp;
    },
    loop(now) {
      raf = requestAnimationFrame(V.loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; idleT += dt;
      const r = MD.dash.run;
      if (r && !r.over) { MD.dash.step(dt, V.input()); if (r.over) { overAt = now; V.end(r); } }
      V.draw(r, now / 1000);
    },
    end(r) {
      const o = r.over, box = el.querySelector('#dash-end'); el.classList.remove('running');
      let fake = ''; if (mode === 'fake' && !revealed) { revealed = true; fake = '<p class="dash-reveal">Great Sage: ' + MD.esc(MD.data.dashLines.fakeReveal) + '</p>'; MD.log('📡 Great Sage: ' + MD.data.dashLines.fakeReveal, 'info'); }
      box.innerHTML = '<h2>SPLAT!</h2><p>' + MD.fmt(o.score) + (o.record ? ' · <b>new best</b>' : ' · best ' + MD.fmt(MD.state.dash.best)) + '</p><p class="dim">' + MD.fmt(o.metres) + ' m · ' + o.eaten + ' eaten' + (r.hitBy ? ' · stopped by ' + MD.esc(r.hitBy) : '') + '</p>' +
        (o.rewards.length ? '<p>' + o.rewards.map(MD.esc).join(' · ') + '</p>' : '') + (o.capped ? '<p class="dim">Today\'s materials are all collected; the score still counts.</p>' : '') + fake +
        '<p class="dim">Space to dash again · Esc to leave</p>';
      box.hidden = false; el.querySelector('#dash-help').innerHTML = V.helpText();
    },

    draw(r, now) {
      const C = K(), g = ctx, W = C.w, H = C.h, GY = C.ground, realm = r ? r.realm : MD.dash.realm(), th = MD.dash.theme(realm);
      const x = r ? r.x : idleT * 30, m = x / C.pxPerM;
      // day ↔ night, blended over 40 m
      const ph = (m % C.dayNight) / C.dayNight, nightOn = Math.floor(m / C.dayNight) % 2 === 1, edge = 40 / C.dayNight;
      let n = nightOn ? 1 : 0; if (ph > 1 - edge) n = nightOn ? 1 - (ph - (1 - edge)) / edge : (ph - (1 - edge)) / edge;
      const sky = g.createLinearGradient(0, 0, 0, GY);
      sky.addColorStop(0, mix(th.day[0], th.night[0], n)); sky.addColorStop(1, mix(th.day[1], th.night[1], n));
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // stars and moon by night, clouds by day
      if (n > 0.02) { g.fillStyle = 'rgba(255,255,255,' + (0.8 * n) + ')'; for (let i = 0; i < 26; i++) { const sx = ((i * 97.3 - x * 0.03) % W + W) % W, sy = (i * 37.1) % (GY - 50) + 6; g.fillRect(sx, sy, i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
        const mx = W - 90 - (m % C.dayNight) * 0.05; g.fillStyle = 'rgba(245,243,220,' + n + ')'; g.beginPath(); g.arc(mx, 34, 13, 0, Math.PI * 2); g.fill();
        g.fillStyle = mix(th.night[0], th.night[1], 0.2); g.globalAlpha = n; g.beginPath(); g.arc(mx + 6, 30, 11, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
      if (n < 0.98) { g.fillStyle = 'rgba(255,255,255,' + (0.75 * (1 - n)) + ')'; for (let i = 0; i < 5; i++) { const cx = ((i * 173 - x * 0.12) % (W + 120) + W + 120) % (W + 120) - 60, cy = 22 + (i * 23) % 50;
        g.beginPath(); g.ellipse(cx, cy, 22, 7, 0, 0, Math.PI * 2); g.ellipse(cx + 12, cy - 5, 13, 7, 0, 0, Math.PI * 2); g.fill(); } }
      // far hills (parallax)
      g.fillStyle = mix(th.ground, th.night[0], 0.35 + 0.4 * n); g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, GY);
      for (let i = 0; i <= W; i += 10) g.lineTo(i, GY - 18 - 14 * Math.sin((i + x * 0.25) / 70) - 8 * Math.sin((i + x * 0.25) / 23)); g.lineTo(W, GY); g.fill(); g.globalAlpha = 1;
      // ground
      const gc = mix(th.ground, '#000000', 0.45 * n); g.fillStyle = gc; g.fillRect(0, GY, W, H - GY);
      g.fillStyle = shade(th.ground, 1.25); g.fillRect(0, GY, W, 2);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 30; i++) { const px = ((i * 61 - x) % W + W) % W; g.fillRect(px, GY + 6 + (i * 7) % 20, 3 + i % 4, 1.5); }
      // obstacles
      if (r) for (const o of r.obs) {
        const ox = o.x - r.x, bot = GY - o.y, pc = mix(th.prop, '#000000', 0.3 * n);
        if (!o.alive) { const f = Math.min(1, (r.t - o.eaten) / 0.4); g.strokeStyle = 'rgba(120,100,255,' + (1 - f) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(ox + o.w / 2, bot - o.h / 2, 6 + f * 18, 0, Math.PI * 2); g.stroke(); continue; }
        if (o.eat) { // small enemy: a round critter that hops
          const hop = Math.abs(Math.sin(r.t * 9 + o.x)) * 3, cx = ox + o.w / 2, cy = bot - o.h / 2 - hop;
          g.fillStyle = mix(th.prop, '#ffffff', 0.25 - 0.2 * n);
          g.beginPath(); g.ellipse(cx, cy, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.stroke();
          g.fillStyle = '#fff'; g.fillRect(cx - 7, cy - 4, 4, 4); g.fillStyle = '#111'; g.fillRect(cx - 7, cy - 3, 2, 2);
          g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(cx - 9, bot - 2, 5, 2); g.fillRect(cx + 3, bot - 2, 5, 2);
        } else if (o.y > 0) { // high: a flyer with flapping wings
          const cx = ox + o.w / 2, cy = bot - o.h / 2, fl = Math.sin(r.t * 14 + o.x) * 7;
          g.fillStyle = pc; g.beginPath(); g.ellipse(cx, cy, o.w / 2 - 4, o.h / 2, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.moveTo(cx - 4, cy); g.lineTo(cx - 13, cy - 8 + fl); g.lineTo(cx + 2, cy - 2); g.fill();
          g.beginPath(); g.moveTo(cx + 4, cy); g.lineTo(cx + 13, cy - 8 - fl); g.lineTo(cx - 2, cy - 2); g.fill();
          g.fillStyle = '#ffd23f'; g.fillRect(cx - o.w / 2 + 3, cy - 2, 3, 3);
        } else { // low: rounded blocks (two humps when wide)
          const humps = o.wide ? 2 : 1, hw = o.w / humps;
          for (let k = 0; k < humps; k++) { const hx = ox + k * hw, hh = o.h - (k % 2) * 6;
            g.fillStyle = pc; g.beginPath(); g.moveTo(hx, bot); g.lineTo(hx, bot - hh + 6); g.quadraticCurveTo(hx, bot - hh, hx + 6, bot - hh); g.lineTo(hx + hw - 6, bot - hh); g.quadraticCurveTo(hx + hw, bot - hh, hx + hw, bot - hh + 6); g.lineTo(hx + hw, bot); g.fill();
            g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(hx + 3, bot - hh + 3, 3, hh - 6); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(hx + hw - 5, bot - hh + 4, 3, hh - 4); }
        }
      }
      // the slime
      const S = C.slime, sxp = S.x + S.w / 2;
      let sx = 1, sy = 1, y = 0, w = S.w, h = S.h;
      if (r) { y = r.y;
        if (r.duck && !r.air) { w = S.duckW; h = S.duckH; }
        else if (r.air) { const v = Math.max(-1, Math.min(1, r.vy / C.jump.v)); sx = 1 - 0.14 * v; sy = 1 + 0.18 * v; }
        if (r.squash > 0 && !r.duck) { const f = r.squash / 0.18; sx = 1 + 0.22 * f; sy = 1 - 0.2 * f; }
        if (!r.air && !r.over && !r.duck) { const b = Math.sin(r.t * 18) * 0.04; sx += b; sy -= b; }
      } else { const b = Math.sin(idleT * 3) * 0.04; sx = 1 + b; sy = 1 - b; }
      g.fillStyle = 'rgba(0,0,0,' + (0.22 * Math.max(0.3, 1 - y / 100)) + ')'; g.beginPath(); g.ellipse(sxp, GY + 1, w * 0.45 * Math.max(0.5, 1 - y / 160), 3, 0, 0, Math.PI * 2); g.fill();
      if (r && r.boost > 0) { g.strokeStyle = 'rgba(127,208,245,.6)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sxp - w / 2 - 6 - i * 8, GY - y - 6 - i * 7); g.lineTo(sxp - w / 2 - 20 - i * 10, GY - y - 6 - i * 7); g.stroke(); } }
      V.slime(g, sxp, GY - y, w, h, sx, sy, { hurt: r && r.over, gulp: r && r.gulp > 0 });
      // HUD
      g.font = '12px ui-monospace, monospace'; g.textBaseline = 'top'; g.textAlign = 'right';
      const dark = n > 0.5; g.fillStyle = dark ? '#e8eef8' : '#3a3f4a';
      const pad = v => String(Math.floor(v)).padStart(5, '0');
      g.fillText('HI ' + pad(MD.state.dash.best) + '   ' + pad(r ? MD.dash.score(r) : 0), W - 8, 8);
      g.textAlign = 'left'; g.fillStyle = dark ? 'rgba(232,238,248,.75)' : 'rgba(58,63,74,.75)';
      g.fillText(MD.data.realms[realm].name + (r ? ' · ' + Math.floor(m) + ' m' : ''), 8, 8);
      if (r && !r.over) {
        g.fillText(r.cd > 0 ? 'E …' : 'E ready', 8, 24);
        if (r.boost > 0) { g.fillStyle = '#4aa8dd'; g.fillText('PREDATOR BOOST', 64, 24); }
        if (MD.mgs && MD.mgs.canSlow()) { g.fillStyle = r.slowT > 0 ? '#4a7bff' : dark ? 'rgba(232,238,248,.5)' : 'rgba(58,63,74,.5)'; g.fillText(r.slowT > 0 ? 'SLOW' : r.slowCd > 0 ? 'T ' + Math.ceil(r.slowCd) : 'SHIFT', 180, 24); }
        if (r.slowT > 0) { g.fillStyle = 'rgba(80,140,255,.12)'; g.fillRect(0, 0, W, H); }
      }
      if (backNote && now < backNote) { g.textAlign = 'center'; g.fillStyle = dark ? '#e8eef8' : '#2a2f3a'; g.fillText('Great Sage: ' + MD.data.dashLines.back, W / 2, 40); g.textAlign = 'left'; }
      if (!r) { g.textAlign = 'center'; g.fillStyle = '#3a3f4a'; g.font = '13px ui-monospace, monospace'; g.fillText('Press Space to dash', W / 2, 60); g.textAlign = 'left'; }
    },

    /** The real network: dropping it opens the screen; coming back says so (and closes the idle screen). */
    onOffline() { if (!MD.state || V.isOpen() || (MD.fpsView && MD.fpsView.isOpen())) return; V.open('offline'); },
    onOnline() {
      if (!V.isOpen() || mode !== 'offline') return;
      backNote = performance.now() / 1000 + 4;
      el.querySelector('#dash-sub').textContent = 'Great Sage: ' + MD.data.dashLines.back + (MD.dash.run && !MD.dash.run.over ? ' Finish your run; Esc goes back.' : '');
      if (!MD.dash.run) setTimeout(() => { if (V.isOpen() && !MD.dash.run) V.close(); }, 2500);
    },
    /** Once a minute: maybe the fake disconnection (never in a hidden tab, over another screen or in a short session). */
    fakeTick() {
      if (!MD.state || document.hidden || V.isOpen() || (MD.fpsView && MD.fpsView.isOpen()) || (MD.ui && MD.ui.modalOpen)) return;
      const mins = (performance.now() - t0) / 60000;
      if (MD.dash.fakeRoll(mins)) V.open('fake');
    }
  };

  if (typeof window !== 'undefined' && window.addEventListener && typeof document !== 'undefined') {
    window.addEventListener('offline', V.onOffline); window.addEventListener('online', V.onOnline);
    window.addEventListener('load', () => { setTimeout(() => { if (typeof navigator !== 'undefined' && navigator.onLine === false) V.onOffline(); }, 1500); });
    setInterval(V.fakeTick, K().fake.everyMin * 60000);
  }
})(window.MD);

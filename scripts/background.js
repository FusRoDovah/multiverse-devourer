/* background.js — animated backdrop in the style of the player's wisdom skill.
   Great Sage: a cyan analysis display (hex grid, drifting glyphs, a pulsing data network, scan lines).
   Raphael:    golden rotating magic circles, light rays and rising motes.
   Ciel:       the same circles in violet and rose, with soft flowing ribbons.
   One canvas behind the app, ~30 fps, paused while the tab is hidden; a still frame with Reduce motion;
   off entirely with settings.animatedBg = false. Pure presentation: never touches game state. */
(function (MD) {
  'use strict';
  const GLYPHS = ['解析', '告', '了', '鑑定', '演算', '予測', '0x', 'A1', 'Σ', 'λ', '∴', '≡', '◇', '01', '10', 'Ω', '確認', '思考加速', 'ANALYSIS', 'NOTICE', 'SCAN'];
  const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ✦✧';
  const THEMES = {
    sage: { glyph: '79, 214, 232', line: '79, 214, 232', node: '143, 123, 255' },
    raphael: { glyph: '242, 195, 91', line: '255, 214, 120', node: '255, 245, 220' },
    ciel: { glyph: '214, 150, 255', line: '255, 157, 226', node: '255, 236, 250' }
  };
  let cv = null, ctx = null, w = 0, h = 0, dpr = 1, mode = 'sage', raf = 0, last = 0, t = 0;
  let glyphs = [], nodes = [], motes = [];
  // Notification glow colours by toast kind (anything else uses the current theme's line colour)
  const FLASH = { good: '110, 231, 168', warn: '251, 191, 36', level: '255, 214, 120', sage: '79, 214, 232' };
  let glow = null, lastFlash = -1e9, flashes = 0;

  const BG = MD.background = {
    init() {
      if (cv) return;
      cv = document.createElement('canvas'); cv.id = 'bg-canvas'; cv.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(cv, document.body.firstChild);
      ctx = cv.getContext('2d');
      window.addEventListener('resize', BG.resize);
      document.addEventListener('visibilitychange', () => { if (document.hidden) BG.stop(); else BG.start(); });
      MD.bus.on('evolution:changed', BG.refresh);
      MD.bus.on('state:loaded', BG.refresh);
      BG.resize(); BG.refresh();
    },
    /** Pick the theme from the wisdom skill tier and the settings. */
    refresh() {
      if (!cv) return;
      const tier = MD.evolution.tier('greatSage');
      const next = tier >= 2 ? 'ciel' : tier >= 1 ? 'raphael' : 'sage';
      if (next !== mode) { mode = next; BG.seed(); }
      document.body.dataset.sage = mode;
      const on = MD.state.settings.animatedBg !== false;
      cv.style.display = on ? '' : 'none';
      BG.stop();
      if (!on) return;
      if (MD.state.settings.reduceMotion) { BG.frame(0); return; } // a single still frame
      BG.start();
    },
    mode() { return mode; },
    /** A short glow behind the app when a notification appears, tinted by its kind. Throttled; off with Reduce motion,
        without the animated background, or with settings.bgFlash = false. */
    flash(kind) {
      const se = MD.state && MD.state.settings; if (!cv || !se || se.animatedBg === false || se.reduceMotion || se.bgFlash === false) return false;
      const now = performance.now(); if (now - lastFlash < 450) return false; lastFlash = now;
      const rgb = FLASH[kind] || THEMES[mode].line;
      if (!glow) { glow = document.createElement('div'); glow.id = 'bg-flash'; glow.setAttribute('aria-hidden', 'true'); document.body.insertBefore(glow, cv.nextSibling); }
      glow.style.background = 'radial-gradient(ellipse 70% 60% at 82% 88%, rgba(' + rgb + ', .45), rgba(' + rgb + ', .14) 45%, transparent 75%),' +
        'radial-gradient(ellipse 120% 90% at 50% 50%, rgba(' + rgb + ', .10), transparent 70%)';
      if (glow.animate) {
        glow.animate([{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' });
        cv.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.9) saturate(1.3)', offset: 0.2 }, { filter: 'brightness(1)' }], { duration: 1100, easing: 'ease-out' });
      }
      flashes++;
      return true;
    },
    flashCount() { return flashes; },
    resize() {
      if (!cv) return;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      w = window.innerWidth; h = window.innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.width = w + 'px'; cv.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      BG.seed();
      if (!raf) BG.frame(0);
    },
    seed() {
      const area = w * h, rand = (a, b) => a + Math.random() * (b - a);
      glyphs = Array.from({ length: Math.round(area / 26000) }, () => ({ x: rand(0, w), y: rand(0, h), v: rand(6, 18), a: rand(0.05, 0.22), s: rand(10, 15), g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)] }));
      nodes = Array.from({ length: Math.round(area / 60000) + 8 }, () => ({ x: rand(0, w), y: rand(0, h), vx: rand(-8, 8), vy: rand(-8, 8), p: rand(0, 6.28) }));
      motes = Array.from({ length: Math.round(area / 18000) }, () => ({ x: rand(0, w), y: rand(0, h), v: rand(8, 26), r: rand(0.6, 2.2), p: rand(0, 6.28) }));
    },
    start() { if (raf || !cv || document.hidden || MD.state.settings.animatedBg === false || MD.state.settings.reduceMotion) return; last = performance.now(); raf = requestAnimationFrame(BG.loop); },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
    loop(now) {
      raf = requestAnimationFrame(BG.loop);
      const dt = (now - last) / 1000; if (dt < 1 / 30) return; // ~30 fps is plenty for a backdrop
      last = now; BG.frame(Math.min(dt, 0.1));
    },
    frame(dt) {
      t += dt; ctx.clearRect(0, 0, w, h);
      if (mode === 'sage') BG.drawSage(dt); else BG.drawCircles(dt, THEMES[mode]);
    },

    /* ---- Great Sage: analysis display ---- */
    drawSage(dt) {
      const th = THEMES.sage;
      // Hex grid
      const r = 34, hx = r * Math.sqrt(3);
      ctx.strokeStyle = 'rgba(' + th.line + ', 0.045)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let row = -1, y = 0; y < h + r * 2; row++, y = row * r * 1.5) {
        for (let x = (row % 2 ? hx / 2 : 0) - hx; x < w + hx; x += hx) {
          for (let i = 0; i < 6; i++) {
            const a = Math.PI / 3 * i + Math.PI / 6, px = x + r * Math.cos(a), py = y + r * Math.sin(a);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
      }
      ctx.stroke();
      // Data network
      for (const n of nodes) { n.x += n.vx * dt; n.y += n.vy * dt; if (n.x < 0 || n.x > w) n.vx *= -1; if (n.y < 0 || n.y > h) n.vy *= -1; }
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 190) continue;
        ctx.strokeStyle = 'rgba(' + th.line + ', ' + (0.12 * (1 - d / 190)).toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const n of nodes) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2 + n.p);
        ctx.fillStyle = 'rgba(' + th.node + ', ' + (0.15 + 0.25 * pulse).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(n.x, n.y, 1.5 + pulse * 1.5, 0, 6.283); ctx.fill();
      }
      // Drifting glyphs
      ctx.textBaseline = 'middle';
      for (const g of glyphs) {
        g.y -= g.v * dt; if (g.y < -20) { g.y = h + 20; g.x = Math.random() * w; g.g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; }
        ctx.font = g.s + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(' + th.glyph + ', ' + g.a + ')'; ctx.fillText(g.g, g.x, g.y);
      }
      // Scan line
      const sy = (t * 60) % (h + 200) - 100, grad = ctx.createLinearGradient(0, sy - 60, 0, sy + 60);
      grad.addColorStop(0, 'rgba(' + th.line + ', 0)'); grad.addColorStop(0.5, 'rgba(' + th.line + ', 0.06)'); grad.addColorStop(1, 'rgba(' + th.line + ', 0)');
      ctx.fillStyle = grad; ctx.fillRect(0, sy - 60, w, 120);
      // Corner brackets, like an analysis window
      ctx.strokeStyle = 'rgba(' + th.line + ', 0.18)'; ctx.lineWidth = 2;
      const m = 18, L = 46;
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy2]) => { ctx.beginPath(); ctx.moveTo(x, y + L * sy2); ctx.lineTo(x, y); ctx.lineTo(x + L * sx, y); ctx.stroke(); });
    },

    /* ---- Raphael / Ciel: rotating magic circles ---- */
    drawCircles(dt, th) {
      const cx = w * 0.78, cy = h * 0.3, R = Math.min(w, h) * 0.42;
      // Light rays
      ctx.save(); ctx.translate(cx, cy);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * 6.283 + t * 0.03, g = ctx.createLinearGradient(0, 0, Math.cos(a) * R * 2.2, Math.sin(a) * R * 2.2);
        g.addColorStop(0, 'rgba(' + th.line + ', 0.07)'); g.addColorStop(1, 'rgba(' + th.line + ', 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R * 2.2, a - 0.05, a + 0.05); ctx.closePath(); ctx.fill();
      }
      // Rings, runes and polygons turning at different speeds
      const ring = (rad, rot, alpha, width) => { ctx.strokeStyle = 'rgba(' + th.line + ', ' + alpha + ')'; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(0, 0, rad, 0, 6.283); ctx.stroke(); };
      ring(R, 0, 0.16, 1.5); ring(R * 0.93, 0, 0.1, 1); ring(R * 0.62, 0, 0.14, 1.2); ring(R * 0.3, 0, 0.12, 1);
      ctx.save(); ctx.rotate(t * 0.08);
      ctx.font = Math.max(12, R * 0.05) + 'px serif'; ctx.fillStyle = 'rgba(' + th.glyph + ', 0.28)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const n = 40;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; ctx.save(); ctx.rotate(a); ctx.translate(0, -R * 0.965); ctx.fillText(RUNES[i % RUNES.length], 0, 0); ctx.restore(); }
      ctx.restore();
      const poly = (k, rad, rot, alpha) => { ctx.strokeStyle = 'rgba(' + th.line + ', ' + alpha + ')'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= k; i++) { const a = rot + i / k * 6.283 * (k === 5 ? 2 : 1); const x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); };
      poly(6, R * 0.62, -t * 0.12, 0.14); poly(6, R * 0.62, -t * 0.12 + Math.PI / 6, 0.1); poly(5, R * 0.3, t * 0.2, 0.16);
      ctx.restore();
      // A second, smaller circle low on the left
      ctx.save(); ctx.translate(w * 0.12, h * 0.82); ctx.rotate(-t * 0.1);
      ring(R * 0.35, 0, 0.1, 1); poly(8, R * 0.33, 0, 0.08); ctx.restore();
      // Ciel: soft ribbons
      if (mode === 'ciel') {
        for (let k = 0; k < 3; k++) {
          ctx.strokeStyle = 'rgba(' + th.line + ', ' + (0.07 + 0.03 * k) + ')'; ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 16) { const y = h * (0.55 + 0.1 * k) + Math.sin(x / 140 + t * (0.6 + 0.2 * k) + k) * 40; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.stroke();
        }
      }
      // Rising motes of light
      for (const m of motes) {
        m.y -= m.v * dt; m.x += Math.sin(t + m.p) * 6 * dt; if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + m.p);
        ctx.fillStyle = 'rgba(' + th.node + ', ' + (0.12 + 0.3 * tw).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill();
      }
    }
  };
})(window.MD);

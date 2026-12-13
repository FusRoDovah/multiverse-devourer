/* background.js — animated backdrop in the style of the player's wisdom skill.
   Great Sage: a cyan analysis display (hex grid, drifting glyphs, a pulsing data network, scan lines).
   Raphael:    golden rotating magic circles, light rays and rising motes.
   Ciel:       the same circles in violet and rose, with soft flowing ribbons.
   Code themes (MD.codes.uiTheme(), palettes in MD.data.uiThemes) take over while on:
   SILVER-WOLF: a game HUD — flickering pixel blocks, glitch bars, scrolling "LV.999"/"GG" code, a loading bar and HUD frames.
   AHA:         a stage — a giant grinning mask tilting in a spotlight, falling confetti, "HA" floating up.
   BLOOD-IS-FUEL: Hell — a red sky, blood rain, rising embers and style ranks slashing across; a defeat flashes red.
   PLAYER (the System): a dark blue grid, translucent System windows drifting up ([QUEST ACCEPTED], LEVEL UP…) and rising light.
   PATHSTRIDER: the magic circles in the Path's colours; Elation with God Mode splits the screen: Silver Wolf left, Aha right.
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
  let glyphs = [], nodes = [], motes = [], pal = THEMES.sage, blocks = [], bars = [], confetti = [], has = [];
  const CODE = ['LV.999', 'GG', 'HP ∞', 'Ctrl+C', 'Ctrl+V', '0x3F', 'sudo', '>_', 'EXP MAX', 'PLAYER 2', 'HACK', '404', '{ }', '// TODO', 'PAUSE', '1UP', '✓ CLEAR', 'NEW GAME+', 'SPEEDRUN', 'ANY%', 'NO HIT', 'patch 4.7', 'aim bot? no.', 'git push', 'bug ≠ feature'];
  const HA = ['HA', 'HA', 'HAHA', '哈', '哈哈', 'Ha!', 'ha ha', '♪', '★', 'HA HA HA'];
  const CONF = ['255, 79, 123', '242, 201, 76', '255, 143, 192', '255, 255, 255', '176, 38, 59'];
  // Notification glow colours by toast kind (anything else uses the current theme's line colour)
  const STYLE_WORDS = ['DESTRUCTIVE', 'CHAOTIC', 'BRUTAL', 'ANARCHIC', 'SUPREME', 'SSADISTIC', 'SSSHITSTORM', 'ULTRAKILL', '+ PARRY', '+ RICOSHOT', '+ DISRESPECT', '+ INTERRUPTION', '+ FRIED', '+ FISTFUL OF DOLLAR'];
  let rain = [], slashes = [], wins = [];
  const SYS = ['[ QUEST ACCEPTED ]', '[ LEVEL UP ]', '[ DAILY QUEST ]', 'STR +1', 'AGI +1', 'INT +1', 'VIT +1', 'SENSE +1', '[ NOTICE ]', 'HP ▮▮▮▮▮▮▯', 'MP ▮▮▮▮▯▯▯', '[ JOB CHANGE ]', '[ HIDDEN QUEST ]', 'EXP +50', '[ STATUS ]', '[ WARNING ]', 'You have leveled up!', 'Arise.'];
  const FLASH = { hell: '232, 32, 46', good: '110, 231, 168', warn: '251, 191, 36', level: '255, 214, 120', sage: '79, 214, 232' };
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
      MD.bus.on('combat:defeat', () => { if (MD.codes.uiTheme() === 'bloodIsFuel') BG.flash('hell'); }); // BLOOD-IS-FUEL: a defeat flashes red
      BG.resize(); BG.refresh();
    },
    /** Pick the theme from the wisdom skill tier and the settings. */
    refresh() {
      if (!cv) return;
      const tier = MD.evolution.tier('greatSage'), th = MD.codes && MD.codes.uiTheme && MD.codes.uiTheme(), T = th && MD.data.uiThemes[th];
      const next = T ? th : tier >= 2 ? 'ciel' : tier >= 1 ? 'raphael' : 'sage';
      if (next !== mode) { mode = next; BG.seed(); }
      pal = T || THEMES[mode];
      document.body.dataset.sage = tier >= 2 ? 'ciel' : tier >= 1 ? 'raphael' : 'sage';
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
      const rgb = FLASH[kind] || pal.line;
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
      // Silver Wolf: code columns; Aha: confetti and laughter
      const cols = Math.max(6, Math.round(w / 90));
      blocks = []; bars = [];
      has = Array.from({ length: Math.round(area / 50000) + 6 }, () => ({ x: rand(0, w), y: rand(0, h), v: rand(14, 34), a: rand(0.08, 0.3), s: rand(12, 26), p: rand(0, 6.28), g: HA[Math.floor(Math.random() * HA.length)] }));
      confetti = Array.from({ length: Math.round(area / 14000) }, () => ({ x: rand(0, w), y: rand(-h, h), v: rand(30, 80), r: rand(0, 6.28), vr: rand(-3, 3), sw: rand(0, 6.28), c: CONF[Math.floor(Math.random() * CONF.length)], s: rand(3, 7) }));
      wins = Array.from({ length: Math.max(5, Math.round(area / 110000)) }, () => ({ x: rand(0, w), y: rand(0, h), v: rand(6, 16), a: rand(0.08, 0.24), t: SYS[Math.floor(Math.random() * SYS.length)], p: rand(0, 6.28) }));
      rain = Array.from({ length: Math.round(area / 9000) }, () => ({ x: rand(0, w), y: rand(-h, h), v: rand(380, 620), l: rand(8, 22), a: rand(0.08, 0.28) })); slashes = [];
      glyphs.forEach((g, i) => { g.col = i % cols; g.x = (g.col + 0.5) * w / cols + rand(-12, 12); g.code = CODE[Math.floor(Math.random() * CODE.length)]; });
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
      const kind = pal.bg;
      if (kind === 'wolf') BG.drawWolf(dt, pal);
      else if (kind === 'aha') BG.drawAha(dt, pal);
      else if (kind === 'split') { // Silver Wolf on the left, Aha on the right, a glitching seam between them
        const seam = w / 2 + Math.sin(t * 0.7) * w * 0.04;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, seam, h); ctx.clip(); BG.drawWolf(dt, MD.data.uiThemes.silverWolf); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(seam, 0, w - seam, h); ctx.clip(); BG.drawAha(dt, MD.data.uiThemes.aha); ctx.restore();
        for (let y = 0; y < h; y += 6) { const off = Math.sin(y * 0.05 + t * 9) * 3 + (Math.random() < 0.04 ? (Math.random() - 0.5) * 30 : 0); ctx.fillStyle = 'rgba(' + (y % 12 ? '79, 230, 255' : '255, 79, 123') + ', 0.18)'; ctx.fillRect(seam + off - 1, y, 2, 6); }
      }
      else if (kind === 'hell') BG.drawHell(dt, pal);
      else if (kind === 'system') BG.drawSystem(dt, pal);
      else if (kind === 'circles') BG.drawCircles(dt, pal);
      else if (mode === 'sage') BG.drawSage(dt); else BG.drawCircles(dt, THEMES[mode]);
    },

    /* ---- PLAYER: the System ---- */
    drawSystem(dt, th) {
      const g = 48, off = (t * 6) % g;
      ctx.strokeStyle = 'rgba(' + th.line + ', 0.05)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x < w + g; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = -g + off; y < h + g; y += g) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      for (const m of motes) { m.y -= m.v * dt; if (m.y < -4) { m.y = h + 4; m.x = Math.random() * w; } const a = 0.25 + 0.25 * Math.sin(t * 2 + m.p);
        ctx.fillStyle = 'rgba(' + th.glyph + ', ' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.283); ctx.fill(); }
      ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const b of wins) {
        b.y -= b.v * dt; if (b.y < -40) { b.y = h + 40; b.x = Math.random() * w; b.t = SYS[Math.floor(Math.random() * SYS.length)]; }
        const tw = Math.max(110, ctx.measureText(b.t).width + 28), a = b.a * (0.75 + 0.25 * Math.sin(t * 1.5 + b.p));
        ctx.fillStyle = 'rgba(6, 14, 34, ' + (a * 0.9).toFixed(3) + ')'; ctx.fillRect(b.x - tw / 2, b.y - 15, tw, 30);
        ctx.strokeStyle = 'rgba(' + th.line + ', ' + a.toFixed(3) + ')'; ctx.shadowColor = 'rgba(' + th.line + ', ' + a.toFixed(3) + ')'; ctx.shadowBlur = 10;
        ctx.strokeRect(b.x - tw / 2, b.y - 15, tw, 30); ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(' + th.node + ', ' + Math.min(1, a * 2).toFixed(3) + ')'; ctx.fillText(b.t, b.x, b.y);
      }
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

    /* ---- SILVER-WOLF: a game HUD being hacked ---- */
    drawWolf(dt, th) {
      const rgba = (c, a) => 'rgba(' + c + ', ' + a.toFixed(3) + ')';
      // Pixel grid
      ctx.strokeStyle = rgba(th.glyph, 0.035); ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 0; x < w; x += 24) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); } for (let y = 0; y < h; y += 24) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); } ctx.stroke();
      // Flickering pixel blocks (snap to the grid, fade out)
      if (Math.random() < 0.5) blocks.push({ x: Math.floor(Math.random() * w / 24) * 24, y: Math.floor(Math.random() * h / 24) * 24, n: 1 + Math.floor(Math.random() * 3), life: 0.6 + Math.random() * 1.2, age: 0, c: Math.random() < 0.5 ? th.line : Math.random() < 0.5 ? th.glyph : th.node });
      blocks = blocks.filter(b => (b.age += dt) < b.life);
      for (const b of blocks) { const a = 0.16 * (1 - b.age / b.life) * (0.6 + 0.4 * Math.sin(b.age * 40)); ctx.fillStyle = rgba(b.c, Math.max(0, a)); for (let i = 0; i < b.n; i++) ctx.fillRect(b.x + i * 24 + 2, b.y + 2, 20, 20); }
      // Scrolling code, in columns
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (const g of glyphs) {
        g.y += g.v * 1.6 * dt; if (g.y > h + 20) { g.y = -20; g.code = CODE[Math.floor(Math.random() * CODE.length)]; }
        ctx.font = Math.round(g.s) + 'px "JetBrains Mono", monospace';
        const hot = g.code === 'LV.999' || g.code === 'GG';
        ctx.fillStyle = rgba(hot ? th.line : th.glyph, g.a * (hot ? 1.4 : 0.9)); ctx.fillText(g.code, g.x, g.y);
      }
      ctx.textAlign = 'start';
      // Glitch bars: a band tears sideways for a moment, split into cyan and magenta
      if (Math.random() < 0.035) bars.push({ y: Math.random() * h, hh: 4 + Math.random() * 26, off: (Math.random() - 0.5) * 80, life: 0.12 + Math.random() * 0.25, age: 0 });
      bars = bars.filter(b => (b.age += dt) < b.life);
      for (const b of bars) { const a = 0.22 * (1 - b.age / b.life); ctx.fillStyle = rgba(th.line, a); ctx.fillRect(b.off, b.y, w, b.hh); ctx.fillStyle = rgba(th.node, a * 0.8); ctx.fillRect(-b.off * 0.6, b.y + b.hh * 0.3, w, b.hh * 0.5); }
      // A loading bar that never quite finishes, and HUD frames in the corners
      const lw = Math.min(320, w * 0.4), lx = w - lw - 28, ly = h - 34, prog = (t * 0.11) % 1;
      ctx.strokeStyle = rgba(th.line, 0.25); ctx.lineWidth = 1; ctx.strokeRect(lx + 0.5, ly + 0.5, lw, 8);
      ctx.fillStyle = rgba(th.line, 0.18); ctx.fillRect(lx + 2, ly + 2, (lw - 3) * Math.min(0.999, prog * 1.05), 5);
      ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = rgba(th.glyph, 0.35); ctx.fillText('INJECTING… ' + Math.min(99.9, prog * 105).toFixed(1) + '%', lx, ly - 10);
      ctx.fillText('LV.999 · PLAYER 2 · ' + (Math.floor(t) % 2 ? '■' : '□') + ' REC', 28, 34);
      ctx.strokeStyle = rgba(th.line, 0.2); ctx.lineWidth = 2; const m = 14, L = 38;
      [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => { ctx.beginPath(); ctx.moveTo(x, y + L * sy); ctx.lineTo(x, y); ctx.lineTo(x + L * sx, y); ctx.stroke(); });
      // Scan lines
      ctx.fillStyle = rgba(th.glyph, 0.02); for (let y = (t * 30) % 4; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    },

    /* ---- BLOOD-IS-FUEL: Hell ---- */
    drawHell(dt, th) {
      const rgba = (c, a) => 'rgba(' + c + ', ' + a.toFixed(3) + ')';
      // A red sky, brighter near the horizon, pulsing like a heartbeat
      const beat = 0.5 + 0.5 * Math.pow(Math.abs(Math.sin(t * 1.3)), 6);
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(th.line, 0.03)); g.addColorStop(0.7, rgba(th.line, 0.08 + 0.04 * beat)); g.addColorStop(1, rgba(th.line, 0.2 + 0.05 * beat));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // Blood rain
      ctx.lineWidth = 1.2;
      for (const r of rain) { r.y += r.v * dt; r.x -= r.v * 0.08 * dt; if (r.y > h + 20) { r.y = -20 - Math.random() * 60; r.x = Math.random() * (w + 80); }
        ctx.strokeStyle = rgba(th.line, r.a); ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.l * 0.08, r.y - r.l); ctx.stroke(); }
      // Embers rising
      for (const m of motes) { m.y -= m.v * 1.4 * dt; m.x += Math.sin(t * 1.7 + m.p) * 14 * dt; if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w; }
        const fl = 0.4 + 0.6 * Math.abs(Math.sin(t * 5 + m.p)); ctx.fillStyle = rgba(Math.sin(m.p) > 0.3 ? th.glyph : th.line, 0.35 * fl); ctx.fillRect(m.x, m.y, m.r * 1.6, m.r * 1.6); }
      // Style ranks slashing across, at an angle, then fading
      if (Math.random() < 0.012 && slashes.length < 3) slashes.push({ word: STYLE_WORDS[Math.floor(Math.random() * STYLE_WORDS.length)], x: -300, y: h * (0.15 + Math.random() * 0.7), v: 900 + Math.random() * 500, age: 0, life: 2.2, s: 28 + Math.random() * 30 });
      slashes = slashes.filter(q => (q.age += dt) < q.life);
      ctx.textBaseline = 'middle';
      for (const q of slashes) { q.x = Math.min(w * 0.5, q.x + q.v * dt); const a = q.age < 0.2 ? q.age / 0.2 : Math.max(0, 1 - (q.age - 0.2) / (q.life - 0.2));
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(-0.12); ctx.font = 'italic 900 ' + Math.round(q.s) + 'px "JetBrains Mono", monospace';
        ctx.fillStyle = rgba(th.line, 0.22 * a); ctx.fillText(q.word, 4, 3); ctx.fillStyle = rgba(q.word.indexOf('+') === 0 ? th.node : th.glyph, 0.2 * a); ctx.fillText(q.word, 0, 0);
        ctx.fillStyle = rgba(th.line, 0.25 * a); ctx.fillRect(-60, q.s * 0.55, Math.min(600, q.x + 60), 3); ctx.restore(); }
    },

    /* ---- AHA: the stage of the Aeon of Elation ---- */
    drawAha(dt, th) {
      const rgba = (c, a) => 'rgba(' + c + ', ' + a.toFixed(3) + ')';
      // Spotlight, swaying
      const sx = w * (0.7 + 0.12 * Math.sin(t * 0.35)), g = ctx.createRadialGradient(sx, h * 0.38, 10, sx, h * 0.38, Math.max(w, h) * 0.55);
      g.addColorStop(0, rgba(th.line, 0.12)); g.addColorStop(1, rgba(th.line, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // The mask: a big grinning face, tilting and bobbing as if laughing
      const R = Math.min(w, h) * 0.3, mx = sx, my = h * 0.38 + Math.sin(t * 2.2) * 6, laugh = Math.abs(Math.sin(t * 1.6));
      ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.sin(t * 0.5) * 0.18);
      ctx.lineWidth = 2; ctx.strokeStyle = rgba(th.node, 0.16); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.82, R, 0, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = rgba(th.glyph, 0.14); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.9, R * 1.08, 0, 0, 6.283); ctx.stroke();
      ctx.fillStyle = rgba(th.node, 0.03); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.82, R, 0, 0, 6.283); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(th.node, 0.22); // laughing eyes: ^ ^
      [-1, 1].forEach(sd => { ctx.beginPath(); ctx.arc(sd * R * 0.33, -R * 0.18, R * 0.14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
      ctx.fillStyle = rgba(th.line, 0.16); [-1, 1].forEach(sd => { ctx.beginPath(); ctx.ellipse(sd * R * 0.5, R * 0.1, R * 0.1, R * 0.06, 0, 0, 6.283); ctx.fill(); }); // cheeks
      ctx.fillStyle = rgba(th.line, 0.18); ctx.strokeStyle = rgba(th.node, 0.24); ctx.lineWidth = 3; // the grin opens with the laugh
      ctx.beginPath(); ctx.moveTo(-R * 0.5, R * 0.22); ctx.quadraticCurveTo(0, R * (0.62 + 0.22 * laugh), R * 0.5, R * 0.22); ctx.quadraticCurveTo(0, R * 0.38, -R * 0.5, R * 0.22); ctx.fill(); ctx.stroke();
      ctx.restore();
      // Laughter floating up
      ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
      for (const x of has) {
        x.y -= x.v * dt; x.x += Math.sin(t * 2 + x.p) * 12 * dt; if (x.y < -30) { x.y = h + 30; x.x = Math.random() * w; x.g = HA[Math.floor(Math.random() * HA.length)]; }
        ctx.save(); ctx.translate(x.x, x.y); ctx.rotate(Math.sin(t * 3 + x.p) * 0.25);
        ctx.font = 'bold ' + Math.round(x.s) + 'px Cinzel, serif'; ctx.fillStyle = rgba(Math.sin(x.p) > 0 ? th.line : th.glyph, x.a); ctx.fillText(x.g, 0, 0); ctx.restore();
      }
      ctx.textAlign = 'start';
      // Confetti
      for (const c of confetti) {
        c.y += c.v * dt; c.r += c.vr * dt; c.x += Math.sin(t * 1.5 + c.sw) * 20 * dt; if (c.y > h + 10) { c.y = -10; c.x = Math.random() * w; }
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.fillStyle = rgba(c.c, 0.35); ctx.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2 * Math.abs(Math.cos(t * 4 + c.sw)) + 1); ctx.restore();
      }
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
      if (mode === 'ciel' || pal.bg === 'circles') { // Ciel and the Paths: soft ribbons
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

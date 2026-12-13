/* scripts/fps.js — Demon Purge (MD.fps, v1.106.0): the logic of the retro shooter (no DOM; scripts/fpsview.js draws it).
   A run lives in MD.fps.run (transient, never saved): grid, player (x, y, angle, hp, acid), enemies, pickups, timers.
   step(dt, input) advances it; input = { fwd, back, left, right, strafeL, strafeR, turn (radians), fire, weapon }.
   state.fps = { cleared:{ levelId: true }, best:{ levelId: seconds }, runs, kills, all } (default-filled, kept). */
(function (MD) {
  'use strict';
  const K = () => MD.data.fpsConfig, L = () => MD.data.fpsLevels, W = () => MD.data.fpsWeapons, EN = () => MD.data.fpsEnemies;
  const WALLS = '#%&D', norm = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  const F = MD.fps = {
    run: null,
    st() { return MD.state.fps; },
    unlocked(i) { return i === 0 || !!F.st().cleared[L()[i - 1].id]; },
    start(i) {
      const lv = L()[i]; if (!lv || !F.unlocked(i)) return null;
      const grid = lv.map.map(r => r.split('')), r = { level: i, grid, t: 0, hp: K().player.hp, acid: K().player.acid, weapon: 'blade', key: false, enemies: [], pickups: [], cds: {}, msg: { text: lv.intro, until: 4 }, over: null, kills: 0, flash: 0, hurt: 0, x: 1.5, y: 1.5, a: 0, nextId: 1 };
      grid.forEach((row, y) => row.forEach((c, x) => {
        if (c === 'P') { r.x = x + 0.5; r.y = y + 0.5; grid[y][x] = '.'; }
        else if (EN()[c]) { const d = EN()[c]; r.enemies.push({ id: r.nextId++, type: c, x: x + 0.5, y: y + 0.5, hp: d.hp, max: d.hp, cd: 1.5 + Math.random(), alive: true, seen: false, hit: 0 }); grid[y][x] = '.'; }
        else if ('HAKE'.indexOf(c) >= 0) { r.pickups.push({ kind: c, x: x + 0.5, y: y + 0.5 }); grid[y][x] = '.'; }
      }));
      // face the most open direction
      let best = 0, bd = -1; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, d = F.cast(r, r.x, r.y, a); if (d > bd) { bd = d; best = a; } } r.a = best;
      F.st().runs++; F.run = r; MD.bus.emit('fps:changed', {});
      return r;
    },
    quit() { F.run = null; MD.bus.emit('fps:changed', {}); },
    wall(r, x, y) { const row = r.grid[Math.floor(y)]; const c = row && row[Math.floor(x)]; return c == null || WALLS.indexOf(c) >= 0; },
    /** Distance to the first wall along an angle (DDA). Returns { d, c (cell char), side, u (0..1 along the wall) } when full. */
    cast(r, ox, oy, a, full) {
      const dx = Math.cos(a), dy = Math.sin(a); let mx = Math.floor(ox), my = Math.floor(oy);
      const ddx = Math.abs(1 / (dx || 1e-9)), ddy = Math.abs(1 / (dy || 1e-9)), sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
      let tx = (dx < 0 ? ox - mx : mx + 1 - ox) * ddx, ty = (dy < 0 ? oy - my : my + 1 - oy) * ddy, side = 0;
      for (let i = 0; i < 64; i++) {
        if (tx < ty) { tx += ddx; mx += sx; side = 0; } else { ty += ddy; my += sy; side = 1; }
        const row = r.grid[my], c = row && row[mx];
        if (c == null || WALLS.indexOf(c) >= 0) {
          const d = side === 0 ? tx - ddx : ty - ddy; if (!full) return d;
          let u = side === 0 ? oy + d * dy : ox + d * dx; u -= Math.floor(u);
          return { d, c: c == null ? '#' : c, side, u };
        }
      }
      return full ? { d: 64, c: '#', side: 0, u: 0 } : 64;
    },
    dist(r, o) { return Math.hypot(o.x - r.x, o.y - r.y); },
    sees(r, o) { const d = Math.hypot(o.x - r.x, o.y - r.y), a = Math.atan2(o.y - r.y, o.x - r.x); return F.cast(r, r.x, r.y, a) > d - 0.2; },
    say(r, text, secs) { r.msg = { text, until: r.t + (secs || 2.5) }; },
    move(r, o, dx, dy, rad) {
      const nx = o.x + dx, ny = o.y + dy;
      if (!F.wall(r, nx + Math.sign(dx) * rad, o.y) && !F.wall(r, nx, o.y + rad) && !F.wall(r, nx, o.y - rad)) o.x = nx;
      if (!F.wall(r, o.x, ny + Math.sign(dy) * rad) && !F.wall(r, o.x + rad, ny) && !F.wall(r, o.x - rad, ny)) o.y = ny;
    },
    /** Walking into a door: opens with the key. */
    tryDoor(r, x, y) {
      const row = r.grid[Math.floor(y)]; if (!row || row[Math.floor(x)] !== 'D') return;
      if (r.key) { row[Math.floor(x)] = '.'; F.say(r, 'The door grinds open.'); }
      else if (!r.msg || r.t > r.msg.until - 1.5) F.say(r, 'Locked. Find the key.');
    },
    boss(r) { return r.enemies.find(e => e.alive && EN()[e.type].boss) || null; },

    fire(r) {
      const w = W()[r.weapon]; if ((r.cds[r.weapon] || 0) > 0) return false;
      if (w.ammo && r.acid < w.ammo) { F.say(r, 'Out of acid. Absorb more (green blobs).', 1.5); r.weapon = 'blade'; return false; }
      r.cds[r.weapon] = w.cd; if (w.ammo) r.acid -= w.ammo; r.flash = 0.12;
      const live = r.enemies.filter(e => e.alive);
      if (w.devour) {
        let n = 0;
        for (const e of live) { const d = F.dist(r, e), off = Math.abs(norm(Math.atan2(e.y - r.y, e.x - r.x) - r.a)); if (d > w.range || off > w.cone || !F.sees(r, e)) continue;
          if (EN()[e.type].boss) { F.damage(r, e, e.max * MD.mgs.bossShare(w)); } else { e.hp = 0; F.kill(r, e, true); r.hp = Math.min(K().player.hp, r.hp + 10); } n++; }
        F.say(r, n ? 'Predator devours ' + n + '!' : 'Predator finds nothing to eat.', 1.5); return true;
      }
      if (w.chain) return F.lightning(r, w, live);
      for (let i = 0; i < w.rays; i++) {
        const a = r.a + (w.rays > 1 ? (i / (w.rays - 1) - 0.5) * 2 * w.spread : 0), wd = Math.min(w.range, F.cast(r, r.x, r.y, a));
        let hit = null, hd = 1e9;
        for (const e of live) { if (!e.alive) continue; const d = F.dist(r, e); if (d > wd + 0.3 || d >= hd) continue;
          const rad = 0.32 * EN()[e.type].scale + (w.melee ? 0.25 : 0), off = Math.abs(norm(Math.atan2(e.y - r.y, e.x - r.x) - a));
          if (off < Math.atan2(rad, Math.max(0.2, d))) { hit = e; hd = d; } }
        if (hit) F.damage(r, hit, w.dmg);
      }
      return true;
    },
    /** Black Lightning: the first demon in the line of fire, then chains to the nearest ones it can see. */
    lightning(r, w, live) {
      const wd = Math.min(w.range, F.cast(r, r.x, r.y, r.a)); let hit = null, hd = 1e9;
      for (const e of live) { const d = F.dist(r, e); if (d > wd + 0.3 || d >= hd) continue; const off = Math.abs(norm(Math.atan2(e.y - r.y, e.x - r.x) - r.a)); if (off < Math.atan2(0.32 * EN()[e.type].scale + 0.15, Math.max(0.2, d))) { hit = e; hd = d; } }
      if (!hit) return true;
      const MC = MD.data.minigameConfig.lightning, done = [hit]; F.damage(r, hit, w.dmg);
      for (let k = 0; k < MC.chain; k++) { const from = done[done.length - 1];
        const nx = live.filter(e => e.alive && done.indexOf(e) < 0 && Math.hypot(e.x - from.x, e.y - from.y) <= MC.chainRange).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
        if (!nx) break; done.push(nx); F.damage(r, nx, w.dmg * 0.7); }
      r.chain = { pts: done.map(e => ({ x: e.x, y: e.y })), until: r.t + 0.2 };
      return true;
    },
    damage(r, e, n) { e.hp -= n; e.hit = 0.15; e.seen = true; if (e.hp <= 0) F.kill(r, e, false); },
    kill(r, e, devoured) { if (!e.alive) return; e.alive = false; e.devoured = devoured; r.kills++; F.st().kills++; if (EN()[e.type].boss) F.say(r, 'The Gatekeeper falls. The gate is open.', 3); },

    step(dt, inp) {
      const r = F.run; if (!r || r.over) return r; inp = inp || {}; const P = K().player;
      r.t += dt; for (const k in r.cds) r.cds[k] = Math.max(0, r.cds[k] - dt); r.flash = Math.max(0, r.flash - dt); r.hurt = Math.max(0, r.hurt - dt);
      if (inp.weapon && W()[inp.weapon] && MD.mgs.weaponOk(inp.weapon)) r.weapon = inp.weapon;
      // Thought Acceleration: Shift for bullet time
      r.slowCd = Math.max(0, (r.slowCd || 0) - dt); r.slowT = Math.max(0, (r.slowT || 0) - dt);
      if (inp.slow && !r.slowT && !r.slowCd && MD.mgs.canSlow()) { const T = MD.data.minigameConfig.thought; r.slowT = T.secs; r.slowCd = T.cd + T.secs; F.say(r, 'Thought Acceleration: the world slows down.', 1.5); }
      const edt = r.slowT > 0 ? dt * MD.data.minigameConfig.thought.slow : dt;
      r.a = norm(r.a + (inp.turn || 0) + ((inp.right ? 1 : 0) - (inp.left ? 1 : 0)) * P.turn * dt);
      const f = ((inp.fwd ? 1 : 0) - (inp.back ? 1 : 0)) * P.speed * dt, s = ((inp.strafeR ? 1 : 0) - (inp.strafeL ? 1 : 0)) * P.speed * 0.8 * dt;
      if (f || s) { const dx = Math.cos(r.a) * f - Math.sin(r.a) * s, dy = Math.sin(r.a) * f + Math.cos(r.a) * s;
        F.tryDoor(r, r.x + Math.sign(dx) * (P.radius + 0.1), r.y); F.tryDoor(r, r.x, r.y + Math.sign(dy) * (P.radius + 0.1)); F.move(r, r, dx, dy, P.radius); }
      if (inp.fire) F.fire(r);
      // pickups
      for (let i = r.pickups.length - 1; i >= 0; i--) { const p = r.pickups[i]; if (F.dist(r, p) > 0.55) continue;
        if (p.kind === 'H') { if (r.hp >= P.hp) continue; r.hp = Math.min(P.hp, r.hp + K().pickups.H); F.say(r, 'Healing herb: +' + K().pickups.H + ' HP.', 1.5); }
        else if (p.kind === 'A') { if (r.acid >= P.acidMax) continue; r.acid = Math.min(P.acidMax, r.acid + K().pickups.A); F.say(r, 'Absorbed acid: +' + K().pickups.A + '.', 1.5); }
        else if (p.kind === 'K') { r.key = true; F.say(r, 'You have the key.', 2); }
        else if (p.kind === 'E') { if (L()[r.level].boss && F.boss(r)) { if (!r.msg || r.t > r.msg.until - 1) F.say(r, 'The gate stays sealed while its keeper lives.'); continue; } F.finish(true); return r; }
        r.pickups.splice(i, 1); }
      // monsters
      for (const e of r.enemies) {
        if (!e.alive) continue; const d = EN()[e.type], dist = F.dist(r, e); e.hit = Math.max(0, e.hit - dt); e.cd -= edt;
        const sees = dist < d.sight && F.sees(r, e); if (sees) e.seen = true; if (!e.seen) continue;
        const want = d.ranged ? 3.5 : d.range * 0.8;
        if (dist > want) { const a = Math.atan2(r.y - e.y, r.x - e.x); F.move(r, e, Math.cos(a) * d.speed * edt, Math.sin(a) * d.speed * edt, 0.25); }
        if (e.cd <= 0 && sees && dist <= d.range) {
          e.cd = d.cd * (0.8 + Math.random() * 0.4);
          const chance = d.ranged ? Math.max(0.2, Math.min(0.85, 1 - dist / (d.range * 1.4))) : 1;
          if (Math.random() < chance) { r.hp -= d.dmg; r.hurt = 0.25; }
        }
      }
      if (r.hp <= 0) { r.hp = 0; F.finish(false); }
      return r;
    },
    finish(won) {
      const r = F.run; if (!r || r.over) return; const lv = L()[r.level], S = F.st();
      r.over = { won, secs: +r.t.toFixed(1), kills: r.kills, rewards: [] };
      if (won) {
        if (!S.cleared[lv.id]) { S.cleared[lv.id] = true; r.over.rewards.push(...MD.cards.give(MD.cards.topRealm(), K().reward)); r.over.first = true; }
        if (!(S.best[lv.id] > 0) || r.t < S.best[lv.id]) { S.best[lv.id] = +r.t.toFixed(1); r.over.record = true; }
        if (!S.all && L().every(x => S.cleared[x.id])) { S.all = true; r.over.rewards.push(...MD.cards.give(MD.cards.topRealm(), K().allReward)); r.over.all = true; }
        MD.log('💥 Demon Purge: ' + lv.name + ' cleared in ' + r.over.secs + ' s.', 'level');
        if (MD.achievements && MD.achievements.check) MD.achievements.check(false);
      }
      MD.bus.emit('fps:changed', {});
    },
    sanitize(st) {
      const S = st.fps, ids = L().map(x => x.id);
      if (!S.cleared || typeof S.cleared !== 'object') S.cleared = {}; for (const k in S.cleared) if (ids.indexOf(k) < 0 || !S.cleared[k]) delete S.cleared[k]; else S.cleared[k] = true;
      if (!S.best || typeof S.best !== 'object') S.best = {}; for (const k in S.best) if (ids.indexOf(k) < 0 || !(+S.best[k] > 0)) delete S.best[k]; else S.best[k] = +S.best[k];
      S.runs = Math.max(0, Math.floor(+S.runs || 0)); S.kills = Math.max(0, Math.floor(+S.kills || 0)); S.all = !!S.all && ids.every(k => S.cleared[k]);
    }
  };
})(window.MD);

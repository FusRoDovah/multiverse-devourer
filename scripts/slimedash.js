/* scripts/slimedash.js — Slime Dash (MD.dash, v1.114.0): the logic of the endless runner (no DOM; scripts/slimedashview.js draws it).
   A run lives in MD.dash.run (transient, never saved). step(dt, input) advances it; input = { jump (held), duck (held), eat (pressed), slow }.
   The slime stays at a fixed x; `run.x` is the distance scrolled in pixels (dashConfig.pxPerM px = 1 m). Obstacles have a world x,
   a width, a height and a bottom height `y` above the ground (0 = on the ground).
   state.dash = { best, runs, eaten, total, day, units, fakeDay, found, last } (default-filled, kept on reincarnation). */
(function (MD) {
  'use strict';
  const K = () => MD.data.dashConfig;

  const D = MD.dash = {
    run: null,
    st() { return MD.state.dash; },
    /** The card shows while the code's switch is on. Finding the game offline redeems the code. */
    visible() { return MD.codes.on('bounce'); },
    realm() { const r = MD.state.realm && MD.state.realm.current; return MD.data.realms[r] ? r : 'jura'; },
    theme(realm) { return MD.data.dashThemes[realm] || MD.data.dashThemes.default; },
    /** Small enemies to eat: the realm's own non-boss enemies (short names only, so they fit the tag). */
    critters(realm) {
      const R = MD.data.realms[realm], out = [];
      if (R) R.zones.forEach(z => (z.pool || []).forEach(p => { const e = MD.data.enemies[p.enemy]; if (e && !e.boss && out.indexOf(e.name) < 0 && e.name.length <= 22) out.push(e.name); }));
      return out.length ? out : ['Slime'];
    },
    metres(r) { return Math.floor((r || D.run).x / K().pxPerM); },
    score(r) { r = r || D.run; return D.metres(r) + r.bonus; },
    night(r) { return Math.floor(D.metres(r) / K().dayNight) % 2 === 1; },
    baseSpeed(r) { const S = K().speed; return Math.min(S.max, S.start + S.perM * D.metres(r)); },

    /** mode: 'code' (from the card), 'offline' (the real network dropped) or 'fake' (the rare prank). */
    start(mode, rng) {
      const realm = D.realm();
      const r = { mode: mode || 'code', realm, rng: rng || Math.random, t: 0, x: 0, y: 0, vy: 0, air: false, hold: 0, duck: false, obs: [], next: 2 * K().w / 3,
        cd: 0, boost: 0, eaten: 0, bonus: 0, over: null, squash: 0, slowT: 0, slowCd: 0, names: D.critters(realm) };
      if (r.mode !== 'code') { const S = D.st(); if (!S.found) S.found = true; if (!(MD.state.settings.codes && 'bounce' in MD.state.settings.codes)) MD.codes.redeem('BOUNCE'); }
      D.st().runs++; D.run = r; MD.bus.emit('dash:changed', {});
      return r;
    },
    quit() { if (D.run && !D.run.over) D.finish(); D.run = null; MD.bus.emit('dash:changed', {}); },

    spawn(r) {
      const C = K(), m = D.metres(r), mix = C.mix.filter(x => (x[0] !== 'high' || m >= C.highFrom) && (x[0] !== 'double' || m >= C.doubleFrom));
      let tot = 0; mix.forEach(x => { tot += x[1]; }); let roll = r.rng() * tot, kind = mix[0][0];
      for (const x of mix) { roll -= x[1]; if (roll < 0) { kind = x[0]; break; } }
      const th = D.theme(r.realm), at = r.x + C.w + 20, o = { kind, x: at, alive: true };
      if (kind === 'low') { o.w = 18 + Math.floor(r.rng() * 22); o.h = 26 + Math.floor(r.rng() * 18); o.y = 0; o.name = th.low; }
      else if (kind === 'double') { o.kind = 'low'; o.w = 56 + Math.floor(r.rng() * 16); o.h = 28 + Math.floor(r.rng() * 6); o.y = 0; o.name = th.low; o.wide = true; }
      else if (kind === 'small') { o.w = 24; o.h = 18; o.y = 0; o.name = r.names[Math.floor(r.rng() * r.names.length)]; o.eat = true; }
      else { o.w = 34; o.h = 16; o.y = 21 + Math.floor(r.rng() * 5); o.name = th.high; }
      r.obs.push(o);
      const g = C.gap, sp = D.baseSpeed(r), f = Math.max(0.75, 1 - (sp - C.speed.start) / 1600);
      r.next = Math.max(g.floor, (g.min + r.rng() * (g.max - g.min)) * f) * sp + (o.wide ? 40 : 0);
    },
    /** The slime's box in world pixels: { x0, x1, y0 (bottom height), y1 (top height) }. */
    box(r) {
      const S = K().slime, w = r.duck && !r.air ? S.duckW : S.w, h = r.duck && !r.air ? S.duckH : S.h, x = r.x + S.x;
      return { x0: x + 4, x1: x + w - 4, y0: r.y + 2, y1: r.y + h - 3 };
    },
    hits(r, o) { const b = D.box(r); return o.alive && b.x1 > o.x + 3 && b.x0 < o.x + o.w - 3 && b.y1 > o.y + 2 && b.y0 < o.y + o.h - 2; },
    /** Predator: eat the nearest small enemy within range ahead. */
    eat(r) {
      const P = K().predator; if (r.cd > 0 || r.over) return false; r.cd = P.cd; r.gulp = 0.25;
      const front = r.x + K().slime.x + K().slime.w - 6;
      const o = r.obs.filter(o => o.alive && o.eat && o.x + o.w > front - 10 && o.x < front + P.range).sort((a, b) => a.x - b.x)[0];
      if (!o) return false;
      o.alive = false; o.eaten = r.t; r.eaten++; r.bonus += P.bonus; r.boost = P.boostSecs; D.st().eaten++;
      return true;
    },

    step(dt, inp) {
      const r = D.run; if (!r || r.over) return r; inp = inp || {}; const C = K(), J = C.jump;
      r.slowCd = Math.max(0, r.slowCd - dt); r.slowT = Math.max(0, r.slowT - dt);
      if (inp.slow && !r.slowT && !r.slowCd && MD.mgs && MD.mgs.canSlow()) { const T = MD.data.minigameConfig.thought; r.slowT = T.secs; r.slowCd = T.cd + T.secs; }
      if (r.slowT > 0) dt *= MD.data.minigameConfig.thought.slow;
      r.t += dt; r.cd = Math.max(0, r.cd - dt); r.boost = Math.max(0, r.boost - dt); r.squash = Math.max(0, r.squash - dt); r.gulp = Math.max(0, (r.gulp || 0) - dt);
      // jump: Space on the ground (held through a landing it bounces again); holding it a moment longer jumps higher; Down in the air drops fast
      if (inp.jump && !r.air) { r.air = true; r.vy = J.v; r.hold = 0; r.stretch = 0.25; }
      if (r.air) {
        const holding = inp.jump && r.vy > 0 && r.hold < J.holdMax; if (holding) r.hold += dt;
        r.vy -= (inp.duck ? J.fastFall : holding ? J.holdGravity : J.gravity) * dt; r.y += r.vy * dt;
        if (r.y <= 0) { r.y = 0; r.vy = 0; r.air = false; r.squash = 0.18; }
      }
      r.duck = !!inp.duck;
      if (inp.eat) D.eat(r);
      const sp = D.baseSpeed(r) * (r.boost > 0 ? C.predator.boost : 1); r.speed = sp; r.x += sp * dt;
      // obstacles: spawn ahead, drop the ones behind
      r.next -= sp * dt; if (r.next <= 0) D.spawn(r);
      r.obs = r.obs.filter(o => o.x + o.w > r.x - 40 && (o.alive || r.t - o.eaten < 0.4));
      for (const o of r.obs) if (D.hits(r, o)) { r.hitBy = o.name; D.finish(); break; }
      return r;
    },
    dailyLeft() { const S = D.st(), day = MD.beingX.dayKey(); return S.day === day ? Math.max(0, K().reward.dailyUnits - S.units) : K().reward.dailyUnits; },
    /** Rewards: realm materials for the distance run, capped per day. */
    finish() {
      const r = D.run; if (!r || r.over) return; const S = D.st(), C = K(), m = D.metres(r), score = D.score(r), day = MD.beingX.dayKey();
      if (S.day !== day) { S.day = day; S.units = 0; }
      const units = Math.min(Math.floor(m / C.reward.perUnit), D.dailyLeft()), rewards = [];
      if (units > 0) {
        let realm = r.realm; if (!MD.cards.materials(realm).length) realm = MD.cards.topRealm();
        const pool = MD.cards.materials(realm), per = Math.max(1, Math.round(C.reward.mats * Math.pow(MD.data.cardConfig.rewards.matGrowth, MD.cards.rewardStep(realm)))), got = {};
        if (pool.length) { for (let i = 0; i < units; i++) { const it = pool[Math.floor(r.rng() * pool.length)]; got[it] = (got[it] || 0) + per; }
          for (const it in got) { MD.resources.addItem(it, got[it]); rewards.push(MD.fmt(got[it]) + '× ' + MD.data.items[it].name); } }
        S.units += units;
      }
      S.total += m;
      r.over = { metres: m, score, eaten: r.eaten, units, rewards, record: score > S.best, capped: Math.floor(m / C.reward.perUnit) > units };
      if (score > S.best) S.best = score;
      S.last = { score, metres: m, eaten: r.eaten, realm: r.realm, by: r.hitBy || '' };
      MD.log('💧 Slime Dash: ' + MD.fmt(score) + ' (' + MD.fmt(m) + ' m in ' + MD.data.realms[r.realm].name + ')' + (r.over.record ? ', a new best' : '') + '.', 'level');
      if (MD.achievements && MD.achievements.check) MD.achievements.check(false);
      MD.bus.emit('dash:changed', {});
    },
    /** The rare fake disconnection: called once a minute by the view while the page is in front. */
    fakeRoll(sessionMin, rnd) {
      const F = K().fake, S = D.st(), day = MD.beingX.dayKey();
      if (sessionMin < F.minSessionMin || S.fakeDay === day || D.run) return false;
      if ((rnd != null ? rnd : Math.random()) >= F.chance) return false;
      S.fakeDay = day; return true;
    },
    sanitize(st) {
      const S = st.dash, num = v => Math.max(0, Math.floor(+v || 0));
      S.best = num(S.best); S.runs = num(S.runs); S.eaten = num(S.eaten); S.total = num(S.total); S.units = Math.min(num(S.units), K().reward.dailyUnits);
      S.day = typeof S.day === 'string' ? S.day : ''; S.fakeDay = typeof S.fakeDay === 'string' ? S.fakeDay : ''; S.found = !!S.found;
      if (S.last && (typeof S.last !== 'object' || !MD.data.realms[S.last.realm])) S.last = null;
    }
  };
})(window.MD);

/* achievements.js — achievements and titles (Phase 5).
   state.achievements = { done:{ [id]: timestamp }, title: achievementId|null, raidsEver:{ [raidId]: true } }
   Checked every 2 seconds and after loading (retroactive). Every 10 achievement points: +1% Essence and +1% damage,
   permanently. Titles are cosmetic and shown next to your name. Earned achievements survive reincarnation. */
(function (MD) {
  'use strict';
  let acc = 0;

  const AC = MD.achievements = {
    st() { return MD.state.achievements; },
    has(id) { return !!AC.st().done[id]; },
    points() { let p = 0; for (const id in AC.st().done) { const a = MD.data.achievements[id]; if (a) p += a.pts; } return p; },
    totalPoints() { return Object.values(MD.data.achievements).reduce((a, b) => a + b.pts, 0); },
    /** Permanent bonus from points (read by stats.js). */
    mods() { const k = Math.floor(AC.points() / 10) * 0.01; return k ? { essencePct: k, dmgPct: k } : {}; },
    check(quiet) {
      const st = MD.state, got = [];
      for (const id in MD.data.achievements) {
        if (AC.has(id)) continue;
        let ok = false; try { ok = !!MD.data.achievements[id].check(st); } catch (e) { ok = false; }
        if (ok) { AC.st().done[id] = Date.now(); got.push(id); }
      }
      if (got.length) {
        MD.stats.invalidate();
        for (const id of got) {
          const a = MD.data.achievements[id];
          if (!quiet) MD.log('🏆 Achievement: ' + a.name + ' (+' + a.pts + ' points' + (a.title ? ', title “' + a.title + '”' : '') + ').', 'level');
          MD.bus.emit('achievement:earned', { id, quiet: !!quiet });
        }
      }
      return got;
    },
    titles() { return Object.keys(AC.st().done).filter(id => MD.data.achievements[id] && MD.data.achievements[id].title); },
    setTitle(id) {
      if (id && (!AC.has(id) || !MD.data.achievements[id].title)) return false;
      AC.st().title = id || null; MD.bus.emit('achievement:title'); return true;
    },
    titleText() { const id = AC.st().title; return id && MD.data.achievements[id] ? MD.data.achievements[id].title : ''; },
    tick(dt) { acc += dt; if (acc < 2) return; acc = 0; AC.check(false); }
  };
  // Remember raids across reincarnations (raid progress resets, the achievement for clearing all of them should not)
  MD.bus.on('raid:complete', p => { if (MD.state) MD.state.achievements.raidsEver[p.id] = true; });
})(window.MD);

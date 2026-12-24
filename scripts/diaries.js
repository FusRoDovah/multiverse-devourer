/* scripts/diaries.js — Seasons of Tempest (secret realm The Slime Diaries).
   The season follows the clock: floor(now / seasonMs) % 4 → spring, summer, autumn, winter (an hour each, the same for everyone,
   live and offline alike). In the realm the season's mods apply (stats.js); in winter zone enemies deal −20% (onSpawn, odds model).
   state.diaries = { wins: { spring, summer, autumn, winter } } (wins in the realm per season). */
(function (MD) {
  'use strict';
  const C = () => MD.data.diariesConfig;
  let last = -1;
  const DI = MD.diaries = {
    index(t) { return Math.floor((t == null ? Date.now() : t) / C().seasonMs) % C().seasons.length; },
    season(t) { return C().seasons[DI.index(t)]; },
    /** Milliseconds until the next season. */
    left(t) { t = t == null ? Date.now() : t; return C().seasonMs - (t % C().seasonMs); },
    active() { return !!MD.state && MD.realms.has('tempestSeasons') && !MD.tower.active(); },
    def() { return DI.active() ? DI.season() : null; },
    mods() { const d = DI.def(); return d && d.mods ? Object.assign({}, d.mods) : {}; },
    /** Enemy damage factor for zone fights here (winter). */
    enemyAtk() { const d = DI.def(); return d && d.enemyAtk ? d.enemyAtk : 1; },
    onSpawn(en) { const f = DI.enemyAtk(); if (f !== 1) en.atk *= f; },
    onVictory() { if (!DI.active() || !MD.state.diaries) return; const w = MD.state.diaries.wins, id = DI.season().id; w[id] = (w[id] || 0) + 1; },
    /** Seasons turn while you play: refresh stats and tell the UI. */
    tick() {
      const i = DI.index(); if (i === last) return;
      const first = last < 0; last = i;
      if (first || !MD.state) return;
      MD.stats.invalidate();
      if (MD.realms.unlocked('diaries')) { const s = DI.season(); if (DI.active()) MD.log('📔 ' + s.icon + ' ' + s.name + ' comes to Tempest. ' + s.desc, 'info'); MD.bus.emit('diaries:season', { season: s.id }); }
    }
  };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('spawn.start', 520, 'diaries', c => { if (!C.rt.raid && !MD.tower.active()) MD.diaries.onSpawn(c.en); });
    C.rule('victory.kill', 900, 'diaries', () => MD.diaries.onVictory());
  }
})(window.MD);

/* heroassoc.js — One Punch Man's Hero Association. state.heroAssoc = { points, best }.
   Wins in the realm (not raids/dungeons/Tower) give points; bosses and raid clears give more. The class (C/B/A/S) gives
   +per damage and HP everywhere for each class above C. Reincarnation resets the points (best kept). */
(function (MD) {
  'use strict';
  const C = () => MD.data.heroAssocConfig;
  const HA = MD.heroAssoc = {
    st() { return MD.state.heroAssoc; },
    points() { return MD.state && MD.state.heroAssoc ? MD.state.heroAssoc.points : 0; },
    classIndex(p) { const cl = C().classes; let i = 0; const v = p == null ? HA.points() : p; while (i + 1 < cl.length && v >= cl[i + 1].at) i++; return i; },
    className(p) { return C().classes[HA.classIndex(p)].id; },
    next() { const i = HA.classIndex(), cl = C().classes; return i + 1 < cl.length ? cl[i + 1] : null; },
    mods() { const k = HA.classIndex() * C().per; return k ? { dmgPct: k, hpPct: k } : {}; },
    add(n) {
      const st = HA.st(), before = HA.classIndex();
      st.points += n; st.best = Math.max(st.best, st.points);
      if (HA.classIndex() > before) { MD.stats.invalidate(); MD.log('🏅 The Hero Association promotes you to Class ' + HA.className() + '!', 'level'); MD.bus.emit('heroAssoc:promoted', { cls: HA.className() }); }
    }
  };
  MD.bus.on('combat:victory', p => {
    if (!MD.state || p.raid || p.tower || p.dungeon || p.grailWar || p.simrun || MD.state.realm.current !== 'onepunch' || MD.dungeons.active() || MD.grailWar.active() || MD.simrun.active()) return;
    HA.add(p.boss ? C().perBoss : C().perKill);
  });
  MD.bus.on('raid:complete', p => { if (MD.state && MD.data.raids[p.id] && MD.data.raids[p.id].realm === 'onepunch') HA.add(C().perRaid); });
})(window.MD);

/* scripts/quartet.js — Band Together! Quartet (secret realm Isekai Quartet).
   In the realm, each of the four worlds (KonoSuba, Overlord, Re:Zero, Youjo Senki) that is the home of an ability in your loadout
   counts: +20% damage per world from the second on (none: −20%); all four also give +30% XP and Essence.
   state.quartet = { fullWins } (wins in the realm with all four worlds in the loadout). */
(function (MD) {
  'use strict';
  const C = () => MD.data.quartetConfig;
  const QT = MD.quartet = {
    active() { return MD.state && MD.realms.has('quartetBond') && !MD.tower.active(); },
    /** The quartet worlds among the loadout's abilities (ids, in order). */
    worlds() {
      if (!MD.state) return [];
      const set = {};
      for (const id of MD.state.loadout || []) { if (!id) continue; const r = MD.statistics.homeOf('ability', id); if (C().worlds.includes(r)) set[r] = true; }
      return C().worlds.filter(w => set[w]);
    },
    mods() {
      if (!QT.active()) return {};
      const n = QT.worlds().length, out = { dmgPct: C().perWorld * (n - 1) };
      if (n === C().worlds.length) Object.assign(out, C().allFour);
      return out;
    },
    onVictory() { if (QT.active() && QT.worlds().length === C().worlds.length && MD.state.quartet) MD.state.quartet.fullWins++; }
  };
  // The bonus depends on the loadout, which does not otherwise touch the stat cache.
  MD.bus.on('loadout:changed', () => { if (QT.active()) MD.stats.invalidate(); });
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.kill', 700, 'quartet', () => MD.quartet.onVictory());
})(window.MD);

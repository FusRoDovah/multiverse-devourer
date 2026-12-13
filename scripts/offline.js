/* offline.js — progress while away (game closed) or while the tab was suspended.
   Passive production is applied in full; combat is estimated from Great Sage's odds model. */
(function (MD) {
  'use strict';
  const HOUR = 3600;
  const MAX_SANE = 3650 * 24 * HOUR; // anything beyond 10 years is treated as a broken clock

  const O = MD.offline = {
    cap() { return ((MD.sage.has('isolation') ? 12 : 8) + MD.stats.get().offlineCapH) * HOUR; },
    efficiency() { return Math.min(1, (MD.sage.has('isolation') ? 0.75 : 0.5) + MD.stats.get().offlineEffAdd); },

    /** Seconds since the last save, validated. Returns { seconds, problem }. */
    elapsedSinceSave(now) {
      const last = MD.state.meta.lastSave;
      if (typeof last !== 'number' || !isFinite(last) || last <= 0) return { seconds: 0, problem: 'missing timestamp' };
      const sec = (now - last) / 1000;
      if (sec < 0) return { seconds: 0, problem: 'The system clock moved backwards since your last save; no offline progress was applied.' };
      if (sec > MAX_SANE) return { seconds: 0, problem: 'The saved timestamp is invalid; no offline progress was applied.' };
      return { seconds: sec };
    },

    /** Apply `seconds` of away progress. opts.efficiency = combat efficiency (0..1). Returns a summary. */
    apply(seconds, opts) {
      opts = opts || {};
      const st = MD.state;
      seconds = MD.num.safe(seconds);
      if (seconds <= 0) return null;
      const cap = opts.ignoreCap ? Infinity : O.cap(), sec = Math.min(seconds, cap);
      MD.resources.untracked = true; // away progress is a lump sum, not a rate
      const eff = opts.efficiency != null ? opts.efficiency : O.efficiency();
      const before = { essence: st.resources.essence, research: st.resources.research, level: st.player.level, kills: st.stats.kills, sage: st.sage.level, pred: st.predator.level };

      // Raids never run offline: a raid interrupted by a long pause is abandoned with its key refunded
      if (MD.combat.rt.raid) { const id = MD.combat.rt.raid.id; MD.combat.rt.raid = null; st.raids.inProgress = null; MD.resources.addItem(MD.data.raids[id].key, 1); MD.combat.reset(true); MD.log('The raid was paused too long and called off. Key refunded.', 'warn'); }
      // 1. Passive production (100%), Tempest's greenhouse
      MD.resources.produce(sec);
      MD.tempest.tick(sec);
      const tourism = MD.tourism.offline(sec) + MD.labyrinth.offline(sec); // visitors and adventurers while you were away (festivals included)
      MD.fate.tick(sec);

      // 2. Research
      const researchDone = [];
      for (let left = sec; left > 0; left -= 60) researchDone.push(...MD.sage.tickResearch(Math.min(60, left)));

      // 3. Combat estimate in the current zone (bosses are never fought while away)
      // Dungeon runs never progress while away: the current fight restarts, no zone farming happens.
      const inDungeon = MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active(); if (MD.dungeons.active()) MD.dungeons.pause(); if (MD.tower.active()) MD.tower.pause(); if (MD.grailWar.active()) MD.grailWar.pause(); if (MD.simrun.active()) MD.simrun.pause();
      const zi = MD.combat.zi(), z = MD.combat.zone(zi), rates = inDungeon ? { killRates: {}, essence: 0, xp: 0 } : MD.combat.zoneRates(zi);
      // Great Sage's calibration from live play in this zone (branches, synergies, auto-cast…), see combat.calib
      const cal = inDungeon ? 1 : MD.combat.calib(zi);
      if (cal !== 1) { for (const id in rates.killRates) rates.killRates[id] *= cal; rates.essence *= cal; rates.xp *= cal; }
      let totalKills = 0;
      const killsBy = {};
      for (const id in rates.killRates) {
        const k = Math.floor(rates.killRates[id] * sec * eff);
        if (k <= 0) continue;
        killsBy[id] = k; totalKills += k;
        st.stats.killsBy[id] = (st.stats.killsBy[id] || 0) + k;
        MD.sage.analyze(id, MD.data.enemies[id].analysisRate * Math.min(k, 20));
      }
      st.stats.kills += totalKills;
      MD.resources.add('essence', rates.essence * sec * eff);
      MD.resources.addXp(rates.xp * sec * eff);
      if (totalKills > 0) {
        const had = MD.combat.kills(zi), now = MD.combat.addKills(zi, totalKills);
        if (had < z.killsToClear && now >= z.killsToClear) {
          if (z.boss) MD.log(z.name + ' explored while away. Its boss can now be challenged.', 'level');
          else if (!z.secret) MD.combat.unlockNext(zi);
        }
      }
      if (!inDungeon) st.player.hp = MD.stats.get().maxHp;

      const summary = { inDungeon,
        seconds, applied: sec, capped: seconds > cap, efficiency: eff,
        essence: st.resources.essence - before.essence,
        research: st.resources.research - before.research,
        levels: st.player.level - before.level, sageLevels: st.sage.level - before.sage,
        kills: totalKills, killsBy, researchDone, zone: z.name, calib: cal,
        noCombat: Object.keys(rates.killRates).length === 0
      };
      const dup = MD.expeditions.simulate(sec);
      summary.duplicates = dup;
      if (tourism > 0) summary.tourism = tourism;
      summary.essence = st.resources.essence - before.essence;
      MD.evolution.claimAll();
      MD.automation.run();
      MD.resources.untracked = false;
      MD.bus.emit('offline:applied', summary);
      return summary;
    }
  };
})(window.MD);

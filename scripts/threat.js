/* threat.js — enemy threat (v1.97.0). Pure data helpers, loaded by the game and by the wiki.
   1) The threat curve: zone multipliers grew about ×75 from Fate to The Space Between while the player's damage grew by
      thousands, so from hour 3 on everything died in a hundredth of a second. Above CURVE.from, enemy HP and ATK get an extra
      factor that grows with the multiplier (flatter above `knee`, gentler for raid enemies); zone bosses get up to bossHp× more HP. Kill rewards get up to
      `reward`× because fights take about a second again. Rewards otherwise still follow the plain multiplier.
   2) TenSura ranks: instead of "threat ×N", enemies show their rank and Existence Points (EP), as Great Sage would read them.
      EP = sqrt(effective HP × effective ATK) × EP_K. Ranks follow the light novel's EP scale (F … A-, A, Special A, S, SS)
      with its threat classes (Hazard, Calamity, Disaster, Catastrophe). */
(function (MD) {
  'use strict';
  const smooth = (m, from) => Math.min(1, Math.log(m / from) / Math.log(500 / from));
  const RANKS = [ // [min EP, rank, threat class]
    [0, 'F', ''], [1000, 'E', ''], [1500, 'D', ''], [2000, 'C-', ''], [2500, 'C', ''], [3000, 'C+', ''], [4000, 'B-', ''], [5000, 'B', ''],
    [7000, 'B+', ''], [9000, 'A-', ''], [100000, 'A', 'Hazard'], [200000, 'Special A', 'Calamity'], [2000000, 'S', 'Disaster'], [5000000, 'SS', 'Catastrophe'],
    // Above SS the guild scale stops; the class names the lore benchmark instead (Octagram lord, awakened lord, True Dragon).
    [12000000, 'SS', 'Demon Lord'], [30000000, 'SS', 'Awakened Demon Lord'], [80000000, 'SS', 'True Dragon']
  ];
  const T = MD.threat = {
    // Zone enemies (regulars, zone bosses) use hpExp/atkExp; raid enemies (already multi-phase gates) the gentler raidHpExp/raidAtkExp.
    CURVE: { from: 150, knee: 4000, hpExp: 2.0, atkExp: 0.75, raidHpExp: 1.6, raidAtkExp: 0.8, hpExp2: 1.0, atkExp2: 0.5, reward: 1.25, bossHp: 3 },
    EP_K: 10,
    RANKS,
    f(mult, e1, e2) { const c = T.CURVE; if (!(mult > c.from)) return 1; return Math.pow(Math.min(mult, c.knee) / c.from, e1) * (mult > c.knee ? Math.pow(mult / c.knee, e2) : 1); },
    hp(mult, d) { const c = T.CURVE, raid = !!(d && d.raid), f = T.f(mult, raid ? c.raidHpExp : c.hpExp, c.hpExp2); return d && d.boss && !raid && mult > c.from ? f * (1 + (c.bossHp - 1) * smooth(mult, c.from)) : f; },
    atk(mult, d) { const c = T.CURVE; return T.f(mult, d && d.raid ? c.raidAtkExp : c.atkExp, c.atkExp2); },
    reward(mult) { const c = T.CURVE; return mult > c.from ? 1 + (c.reward - 1) * smooth(mult, c.from) : 1; },
    /** Existence Points of enemy d at multiplier mult. */
    ep(d, mult) { if (!d) return 0; return Math.sqrt(Math.max(0, d.hp * mult * T.hp(mult, d)) * Math.max(0, d.atk * mult * T.atk(mult, d))) * T.EP_K; },
    rankOf(ep) { let r = RANKS[0]; for (const x of RANKS) if (ep >= x[0]) r = x; return { rank: r[1], cls: r[2], ep }; },
    /** e.g. "Rank B+ · EP 7.2K" or "Rank S (Disaster) · EP 2.4M". */
    text(ep, short) { const r = T.rankOf(ep), f = MD.fmt ? MD.fmt(ep) : String(Math.round(ep)); return short ? r.rank + (r.cls && short !== 'bare' ? ' · ' + r.cls : '') : 'Rank ' + r.rank + (r.cls ? ' (' + r.cls + ')' : '') + ' · EP ' + f; },
    of(d, mult, short) { return T.text(T.ep(d, mult), short); },
    /** A zone's typical regular (pool-weighted EP). */
    zoneEp(z) { const D = MD.data.enemies, pool = (z && z.pool) || []; const tw = pool.reduce((a, p) => a + p.w, 0) || 1; return pool.reduce((a, p) => a + p.w / tw * T.ep(D[p.enemy], z.mult), 0); },
    zone(z, short) { return T.text(T.zoneEp(z), short); },
    /** Pool-weighted EP of a list of enemy ids or { enemy, w } entries at mult. */
    poolEp(pool, mult) { const D = MD.data.enemies, ps = (pool || []).map(p => typeof p === 'string' ? { enemy: p, w: 1 } : p); const tw = ps.reduce((a, p) => a + (p.w || 1), 0) || 1; return ps.reduce((a, p) => a + (p.w || 1) / tw * T.ep(D[p.enemy], mult), 0); },
    /** The strongest phase of a raid. */
    raidEp(r) { const D = MD.data.enemies; return Math.max.apply(null, (r.phases || []).map(p => T.ep(D[p.enemy], r.mult)).concat([0])); },
    raid(r, short) { return T.text(T.raidEp(r), short); }
  };
})(window.MD);

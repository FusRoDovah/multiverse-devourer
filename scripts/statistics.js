/* statistics.js — lifetime statistics for the Statistics page (Achievements tab). Tracked in state.stats:
   kills, deaths, absorbs, essenceEarned, killsBy, spellCasts (older) and, since v1.51.0, deathsBy { enemyId: n },
   bossKills, crits, raidClears, bestHit { dmg, source, enemy, t }, realmTime { realmId: seconds of live play }.
   Everything here is kept through reincarnation (stats are never reset). */
(function (MD) {
  'use strict';
  let ENEMY_REALM = null;
  const SX = MD.statistics = {
    /** Home realm of an ability or a piece of gear (UI "From realm" filters, Isekai Quartet). */
    homeOf(kind, id) {
      const D = MD.data;
      if (kind === 'gear') { const g = D.equipment[id]; return g ? (g.riftOnly ? null : g.realm || (g.raidOnly && D.raids[g.raidOnly] ? D.raids[g.raidOnly].realm : g.dungeonOnly && D.dungeons[g.dungeonOnly] ? D.dungeons[g.dungeonOnly].realm : 'jura')) : null; }
      const a = D.abilities[id]; if (!a) return null; const s = a.source || {};
      if (s.enemy && SX.enemyRealm(s.enemy)) return SX.enemyRealm(s.enemy);
      const BY_TYPE = { drop: s.realm || 'onepunch', quest: 'jura', tournament: 'fate', kaleido: 'fate', loops: 'rezero', arrow: 'jojo', den: 'jojo', hero: 'herox' };
      if (BY_TYPE[s.type]) return BY_TYPE[s.type];
      if (s.via === 'tarot' || a.stand) return 'jojo';
      if (a.servant) return 'fate';
      if (s.raid && D.raids[s.raid]) return D.raids[s.raid].realm;
      if (s.dungeon && D.dungeons[s.dungeon]) return D.dungeons[s.dungeon].realm;
      if (s.type === 'start' || s.type === 'research' || s.type === 'sage') return 'jura';
      return null;
    },
    /** Home realm of an enemy (first zone/raid/dungeon it appears in). */
    enemyRealm(e) {
      if (!ENEMY_REALM) { ENEMY_REALM = {}; const D = MD.data;
        for (const r of D.realmOrder) for (const z of D.realms[r].zones) { for (const p of z.pool) ENEMY_REALM[p.enemy] = ENEMY_REALM[p.enemy] || r; if (z.boss) ENEMY_REALM[z.boss] = ENEMY_REALM[z.boss] || r; }
        for (const id in D.raids) for (const ph of D.raids[id].phases) ENEMY_REALM[ph.enemy] = ENEMY_REALM[ph.enemy] || D.raids[id].realm;
        for (const id in D.dungeons) for (const p of (D.dungeons[id].pool || [])) ENEMY_REALM[p.enemy || p] = ENEMY_REALM[p.enemy || p] || D.dungeons[id].realm; }
      return ENEMY_REALM[e] || null;
    },
    st() { return MD.state.stats; },
    onKill(en) { const s = SX.st(); if (en.boss || en.def.boss) s.bossKills++; },
    onDefeat(en) { const s = SX.st(); s.deathsBy[en.id] = (s.deathsBy[en.id] || 0) + 1; },
    onCrit() { SX.st().crits++; },
    /** Biggest single hit (called from combat.dealEnemy; cheap compare). */
    hit(dmg, source, en) {
      const b = SX.st().bestHit; if (!(dmg > b.dmg) || !isFinite(dmg)) return;
      b.dmg = dmg; b.source = source || ''; b.enemy = en ? en.id : ''; b.t = Date.now();
    },
    tick(dt) { const st = MD.state, r = st.realm.current; if (!r) return; st.stats.realmTime[r] = (st.stats.realmTime[r] || 0) + dt; },
    sourceName(src) { return src === 'basic' ? 'a basic attack' : !src ? 'damage over time' : src === 'ally' ? 'an ally' : MD.data.abilities[src] ? MD.abilities.displayName(src) : src; },
    /** Kills and live time per realm, in realm order (only realms with something to show). */
    perRealm() {
      const s = SX.st(), D = MD.data, by = {};
      for (const e in s.killsBy) { const r = SX.enemyRealm(e) || '?'; by[r] = (by[r] || 0) + s.killsBy[e]; }
      return D.realmOrder.filter(r => by[r] || s.realmTime[r]).map(r => ({ id: r, name: D.realms[r].name, kills: by[r] || 0, time: s.realmTime[r] || 0 }));
    },
    top(map, n) { return Object.keys(map).filter(k => MD.data.enemies[k] && map[k] > 0).sort((a, b) => map[b] - map[a]).slice(0, n).map(k => ({ id: k, name: MD.data.enemies[k].name, n: map[k] })); }
  };
  MD.bus.on('raid:complete', () => { if (MD.state) MD.state.stats.raidClears++; });
})(window.MD);

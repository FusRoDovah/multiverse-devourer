/* guild.js — Axel Adventurers' Guild quests (KonoSuba). Three rotating bounties; claiming raises guild rank,
   and each rank gives permanent luck and Essence. state.guild = { quests:[...], rank, completed, rerollAt } */
(function (MD) {
  'use strict';
  const RANKS = ['Unranked', 'Copper', 'Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Mithril', 'Orichalcum', 'Adamantite'];
  const PER_RANK = 3, REROLL_SEC = 1800;
  let wired = false;

  const G = MD.guild = {
    RANKS, PER_RANK,
    unlocked() { return MD.realms.unlocked('konosuba'); },
    g() { return MD.state.guild; },
    rankName() { return RANKS[Math.min(RANKS.length - 1, G.g().rank)]; },
    /** Permanent bonus per rank: +2 luck, +2% Essence. Read by stats.js. */
    bonus() { const r = G.g().rank; return { luck: 2 * r, essencePct: 0.02 * r }; },

    newQuest() {
      const st = MD.state, pools = MD.data.realms.konosuba.zones.flatMap(z => z.pool.map(p => p.enemy)).filter((v, i, a) => a.indexOf(v) === i && !MD.data.enemies[v].boss);
      const types = ['kill', 'kill', 'absorb'];
      if (MD.abilities.owned('steal')) types.push('steal');
      if (Object.keys(st.equipment.recipes).length) types.push('craft');
      if (MD.combat.zoneClearedIn('konosuba', 3) || (st.realm.progress.konosuba && st.realm.progress.konosuba.maxZone >= 3)) types.push('boss');
      const type = types[Math.floor(Math.random() * types.length)], scale = 1 + G.g().rank * 0.15;
      let q;
      if (type === 'kill') { const t = pools[Math.floor(Math.random() * pools.length)]; q = { type, target: t, need: Math.round((15 + Math.random() * 20) * scale), text: 'Defeat ' + MD.data.enemies[t].name + 's' }; }
      else if (type === 'absorb') { const t = pools.filter(id => MD.data.enemies[id].absorb && MD.data.enemies[id].absorb.grants)[Math.floor(Math.random() * 3)] || 'giantToad'; q = { type, target: t, need: Math.round((10 + Math.random() * 15) * scale), text: 'Absorb ' + MD.data.enemies[t].name + 's' }; }
      else if (type === 'steal') q = { type, need: Math.round((8 + Math.random() * 10) * scale), text: 'Steal successfully' };
      else if (type === 'craft') q = { type, need: 1 + Math.floor(G.g().rank / 3), text: 'Craft items' };
      else q = { type: 'boss', target: 'headlessKnight', need: 1, text: 'Defeat the Headless Knight' };
      const roll = Math.random();
      q.reward = roll < 0.15 ? { item: 'emergencyNotice', n: 1 } : roll < 0.45 ? { item: 'manatite', n: 1 + Math.floor(Math.random() * 2) } : roll < 0.75 ? { fragments: 3 + Math.floor(Math.random() * 4) } : { essenceMins: 20 };
      q.progress = 0;
      return q;
    },
    fill() {
      if (!G.unlocked()) return;
      const g = G.g();
      while (g.quests.length < 3) g.quests.push(G.newQuest());
    },
    rewardText(q) {
      const r = q.reward;
      if (r.item) return r.n + '× ' + MD.data.items[r.item].name;
      if (r.fragments) return r.fragments + ' Realm Fragments';
      return '≈' + r.essenceMins + ' min of Essence income';
    },
    progress(type, target, n) {
      if (!G.unlocked()) return;
      let changed = false;
      for (const q of G.g().quests) if (q.type === type && (!q.target || q.target === target) && q.progress < q.need) { q.progress = Math.min(q.need, q.progress + (n || 1)); changed = true; }
      if (changed) MD.bus.emit('guild:changed');
    },
    claim(i) {
      const g = G.g(), q = g.quests[i]; if (!q || q.progress < q.need) return false;
      const r = q.reward;
      if (r.item) MD.resources.addItem(r.item, r.n);
      else if (r.fragments) MD.resources.add('fragments', r.fragments);
      else MD.resources.add('essence', MD.resources.rates().essence * 60 * r.essenceMins * 3);
      g.quests.splice(i, 1); g.completed++;
      MD.log('Guild quest complete: ' + q.text + ' → ' + G.rewardText(q) + '.', 'loot');
      if (g.completed % PER_RANK === 0 && g.rank < RANKS.length - 1) {
        g.rank++; MD.stats.invalidate();
        MD.log('Guild promotion: you are now a ' + G.rankName() + '-rank adventurer (+2 luck, +2% Essence).', 'level');
      }
      G.fill();
      MD.bus.emit('guild:changed');
      return true;
    },
    canReroll() { return (MD.state.meta.playtime || 0) >= (G.g().rerollAt || 0); },
    reroll(i) {
      if (!G.canReroll() || !G.g().quests[i]) return false;
      G.g().quests[i] = G.newQuest(); G.g().rerollAt = MD.state.meta.playtime + REROLL_SEC;
      MD.bus.emit('guild:changed');
      return true;
    },
    wire() {
      if (wired) return; wired = true;
      MD.bus.on('combat:victory', p => { if (MD.state.realm.current === 'konosuba') { G.progress('kill', p.id); if (p.boss) G.progress('boss', p.id); } });
      MD.bus.on('predator:absorbed', p => { if (MD.state.realm.current === 'konosuba') G.progress('absorb', p.enemyId); });
      MD.bus.on('combat:steal', () => G.progress('steal'));
      MD.bus.on('equipment:crafted', () => G.progress('craft'));
    }
  };
  G.wire(); // listeners are registered once at load
})(window.MD);

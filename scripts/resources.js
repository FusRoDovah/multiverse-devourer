/* resources.js — centralised resource changes, passive production, upgrades, items and player XP. */
(function (MD) {
  'use strict';
  const N = MD.num;

  const R = MD.resources = {
    names: { essence: 'Essence', research: 'Research Data', evoPoints: 'Evolution Points', fragments: 'Realm Fragments', prestige: 'Prestige' },

    /** Add a resource. `src` tags ongoing income (combat, duplicates, analysis) for the header's measured rate. */
    add(res, amount, src) {
      amount = N.safe(amount); if (amount <= 0) return 0;
      const st = MD.state;
      st.resources[res] = N.safe(st.resources[res]) + amount;
      if (res === 'essence') st.stats.essenceEarned += amount;
      if (src && !R.untracked) R.track(res, src, amount);
      return amount;
    },

    /* ---- Income tracking: a rolling 60-second window in game time (transient, never saved) ---- */
    WINDOW: 60, _buckets: [], _since: null, untracked: false,
    now() { return MD.state.meta.playtime; },
    track(res, src, amount) {
      const t = Math.floor(R.now()); if (R._since == null) R._since = R.now();
      let b = R._buckets[R._buckets.length - 1];
      if (!b || b.t !== t) { b = { t, v: {} }; R._buckets.push(b); while (R._buckets.length && R._buckets[0].t <= t - R.WINDOW) R._buckets.shift(); }
      const key = res + ':' + src; b.v[key] = (b.v[key] || 0) + amount;
    },
    measured(res, src) {
      if (R._since == null) return 0;
      const now = R.now(), span = Math.max(5, Math.min(R.WINDOW, now - R._since)); let sum = 0;
      for (const b of R._buckets) if (b.t > now - R.WINDOW) sum += b.v[res + ':' + src] || 0;
      return sum / span;
    },
    resetTracking() { R._buckets = []; R._since = null; },
    /** Everything you are earning per second: passive exactly, the rest measured over the last minute. */
    income() {
      const r = R.rates();
      const e = { passive: r.essence, combat: R.measured('essence', 'combat'), duplicates: R.measured('essence', 'duplicates') };
      const d = { passive: r.research, analysis: R.measured('research', 'analysis') };
      e.total = e.passive + e.combat + e.duplicates; d.total = d.passive + d.analysis;
      return { essence: e, research: d };
    },
    canAfford(res, amount) { return N.safe(MD.state.resources[res]) >= amount - 1e-9; },
    spend(res, amount) {
      if (!R.canAfford(res, amount)) return false;
      MD.state.resources[res] = Math.max(0, MD.state.resources[res] - amount);
      return true;
    },

    /* ---- Mana (current value on player, capped by stats) ---- */
    addMana(amount) {
      const p = MD.state.player, max = MD.stats.get().maxMana;
      p.mana = N.clamp(N.safe(p.mana) + N.safe(amount), 0, max);
    },
    spendMana(amount) {
      const p = MD.state.player;
      if (p.mana + 1e-9 < amount) return false;
      p.mana = Math.max(0, p.mana - amount); return true;
    },

    /* ---- Items ---- */
    itemCount(id) { return N.safe(MD.state.items[id]); },
    addItem(id, n) { MD.state.items[id] = R.itemCount(id) + Math.max(0, Math.floor(n)); MD.bus.emit('items:changed'); },
    spendItem(id, n) {
      if (R.itemCount(id) < n) return false;
      MD.state.items[id] -= n; MD.bus.emit('items:changed'); return true;
    },

    /* ---- Passive production per second ---- */
    rates() {
      const s = MD.stats.get();
      return { essence: s.essenceRate, research: s.researchRate, mana: s.manaRegen };
    },
    /** Apply passive generation for dt seconds. Used by the live loop and offline progress. */
    produce(dt) {
      const r = R.rates();
      R.add('essence', r.essence * dt);
      R.add('research', r.research * dt);
      R.addMana(r.mana * dt);
    },

    /* ---- Upgrades ---- */
    upgradeLevel(id) { return N.safe(MD.state.upgrades[id]); },
    upgradeCost(id) {
      const u = MD.data.upgrades[id], lvl = R.upgradeLevel(id);
      const raw = u.cost.base * Math.pow(u.cost.growth, lvl);
      return u.cost.item ? Math.ceil(raw) : Math.ceil(raw * (1 - MD.stats.get().upgradeCostPct));
    },
    upgradeMaxed(id) { const u = MD.data.upgrades[id]; return u.maxLevel > 0 && R.upgradeLevel(id) >= u.maxLevel; },
    canBuyUpgrade(id) {
      const u = MD.data.upgrades[id]; if (!u || R.upgradeMaxed(id)) return false;
      const c = R.upgradeCost(id);
      return u.cost.item ? R.itemCount(u.cost.item) >= c : R.canAfford(u.cost.res, c);
    },
    buyUpgrade(id) {
      const u = MD.data.upgrades[id];
      if (!R.canBuyUpgrade(id)) return false;
      const c = R.upgradeCost(id);
      const ok = u.cost.item ? R.spendItem(u.cost.item, c) : R.spend(u.cost.res, c);
      if (!ok) return false;
      MD.state.upgrades[id] = R.upgradeLevel(id) + 1;
      MD.stats.invalidate();
      MD.bus.emit('upgrade:bought', { id });
      return true;
    },

    /* ---- Crafting ---- */
    POTION_MAX: 5, POTION_HERBS: 3,
    canCraftPotion() {
      return !!MD.state.sage.research.done.potion && R.itemCount('hipokute') >= R.POTION_HERBS && R.itemCount('fullPotion') < R.POTION_MAX;
    },
    craftPotion() {
      if (!R.canCraftPotion()) return false;
      R.spendItem('hipokute', R.POTION_HERBS); R.addItem('fullPotion', 1);
      MD.log('Great Sage synthesised a Full Potion.', 'sage');
      return true;
    },

    /* ---- Player XP ---- */
    addXp(amount) {
      const p = MD.state.player; p.xp += N.safe(amount);
      let leveled = false;
      while (p.xp >= MD.stats.xpToLevel(p.level)) {
        p.xp -= MD.stats.xpToLevel(p.level); p.level++; leveled = true;
      }
      if (leveled) {
        MD.stats.invalidate();
        const s = MD.stats.get();
        p.hp = s.maxHp; // full heal on level-up
        MD.log('Level up! You are now level ' + p.level + '.', 'level');
        MD.bus.emit('player:level', { level: p.level });
      }
    }
  };
  MD.bus.on('state:loaded', () => MD.resources.resetTracking());
})(window.MD);

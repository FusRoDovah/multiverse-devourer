/* ascension.js — True Dragon Ascension, the second prestige layer (above reincarnation).
   After REQ_LIVES reincarnations since the last ascension, and with the final boss of the last main realm defeated in this
   life, you can ascend: the life ends like a reincarnation and, on top, Souls and the Soul Tree reset. Abilities, gear,
   achievements and everything reincarnation keeps stay. The Souls earned since the last ascension become Dragon Factors
   for the Dragon Tree (permanent across ascensions).
   state.dragon = { count, factors, totalFactors, tree: { id: level }, souls0, lives0, auto: { on, target }, best: { factors } } */
(function (MD) {
  'use strict';

  /* Dragon Tree. cost(level) = base × growth^level. Multiplicative power lives in mult(); the rest are stat mods or flags. */
  MD.data.dragonTree = {
    dragonHeart: { name: 'Dragon Heart', icon: '🐉', max: 20, base: 1, growth: 1.5, text: l => 'ATK and max HP ×' + (1 + 0.5 * l).toFixed(1) + ' (multiplies everything else)' },
    stormBreath: { name: 'Storm Breath', icon: '🌪', max: 20, base: 1, growth: 1.45, text: l => '+' + (100 * l) + '% Essence income', mods: l => ({ essencePct: 1 * l }) },
    soulForge: { name: 'Soul Forge', icon: '◆', max: 10, base: 2, growth: 1.6, text: l => '+' + (25 * l) + '% Souls from every reincarnation' },
    dragonHoard: { name: 'Dragon\'s Hoard', icon: '💎', max: 10, base: 2, growth: 1.55, text: l => '+' + (50 * l) + '% materials', mods: l => ({ materialPct: 0.5 * l }) },
    ancientWisdom: { name: 'Ancient Wisdom', icon: '📜', max: 10, base: 2, growth: 1.55, text: l => '+' + (30 * l) + '% research speed, Research Data and analysis', mods: l => ({ researchPct: 0.3 * l, researchSpeedPct: 0.3 * l, analysisPct: 0.3 * l }) },
    trueDragonForm: { name: 'True Dragon Form', icon: '⬆', max: 5, base: 3, growth: 1.9, text: l => 'Every life starts ' + (10 * l) + ' levels higher; +' + (10 * l) + '% damage', mods: l => ({ dmgPct: 0.1 * l }) },
    eternalMemory: { name: 'Eternal Memory', icon: '🜂', max: 2, base: 6, growth: 2.5, text: l => l >= 2 ? 'Keep automation research and realm unlocks in every life' : l === 1 ? 'Keep automation research in every life' : '' },
    dragonVessel: { name: 'Dragon Vessel', icon: '✦', max: 1, base: 12, growth: 1, text: () => '+1 ability slot that ascension never takes away' },
    cycleOfRebirth: { name: 'Cycle of Rebirth', icon: '♻', max: 1, base: 8, growth: 1, text: () => 'Automatic reincarnation: reborn on its own once a life would give your chosen number of Souls (live play)' }
  };
  MD.data.ascensionRules = { REQ_LIVES: 5, DIVISOR: 10 };

  const AS = MD.ascension = {
    st() { return MD.state.dragon; },
    level(id) { const t = MD.state && MD.state.dragon && MD.state.dragon.tree; return (t && t[id]) || 0; },
    factors() { return AS.st().factors; },
    /** The last main (non-secret) realm and its final zone boss. */
    finalBoss() {
      const D = MD.data, r = D.realmOrder.filter(id => !D.realms[id].secret).pop(), zs = D.realms[r].zones.filter(z => z.boss && !z.secret);
      return { realm: r, zone: zs[zs.length - 1].id, boss: zs[zs.length - 1].boss };
    },
    livesSince() { return Math.max(0, MD.state.prestige.count - AS.st().lives0); },
    /** Requirements with their state, for the UI. */
    reqs() {
      const st = MD.state, fb = AS.finalBoss(), p = st.realm.progress[fb.realm], R = MD.data.ascensionRules;
      return [
        { ok: AS.livesSince() >= R.REQ_LIVES, text: R.REQ_LIVES + ' reincarnations since ' + (AS.st().count ? 'your last ascension' : 'the beginning') + ' (' + Math.min(AS.livesSince(), R.REQ_LIVES) + '/' + R.REQ_LIVES + ')' },
        { ok: !!(p && p.bossesDefeated && p.bossesDefeated[fb.zone]), text: 'Defeat ' + MD.data.enemies[fb.boss].name + ' (' + MD.data.realms[fb.realm].name + ') in this life' },
        { ok: !MD.raids.active() && !MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(), text: 'Not in a raid, dungeon, Tower climb or Grail War match' }
      ];
    },
    canAscend() { return AS.reqs().every(r => r.ok); },
    /** Dragon Factors an ascension would give now: from all Souls since the last ascension, this life included. */
    preview() {
      const pr = MD.state.prestige, life = MD.prestige.preview().total, souls = Math.max(0, pr.totalSouls - AS.st().souls0) + life;
      return { souls, life, total: Math.floor(Math.sqrt(souls / MD.data.ascensionRules.DIVISOR)) };
    },
    ascend() {
      if (!AS.canAscend()) return false;
      const st = MD.state, a = AS.st(), pv = AS.preview(), gain = pv.total;
      // Souls and the Soul Tree go first, so the reincarnation below starts the new life without them
      st.resources.prestige = 0; st.prestige.tree = {};
      if (!MD.prestige.reincarnate(true)) return false;
      st.resources.prestige = 0;                         // the Souls of the final life become Dragon Factors instead
      a.count++; a.factors += gain; a.totalFactors += gain; a.best.factors = Math.max(a.best.factors || 0, gain);
      a.souls0 = st.prestige.totalSouls; a.lives0 = st.prestige.count;
      MD.stats.invalidate();
      MD.log('🐉 TRUE DRAGON ASCENSION ' + a.count + ': +' + gain + ' Dragon Factors. The Soul Tree is gone; something far older takes its place.', 'level');
      MD.bus.emit('ascension:done', { gain, count: a.count }); MD.bus.emit('state:loaded', { source: 'ascension' });
      MD.saveManager.save();
      return gain;
    },
    cost(id) { const n = MD.data.dragonTree[id]; return Math.ceil(n.base * Math.pow(n.growth, AS.level(id))); },
    canBuy(id) { const n = MD.data.dragonTree[id]; return !!n && AS.level(id) < n.max && AS.factors() >= AS.cost(id); },
    buy(id) {
      if (!AS.canBuy(id)) return false;
      const a = AS.st(); a.factors -= AS.cost(id); a.tree[id] = AS.level(id) + 1;
      if (id === 'dragonVessel') while (MD.state.loadout.length < MD.evolution.slotCount()) MD.state.loadout.push(null);
      MD.stats.invalidate(); MD.bus.emit('ascension:changed'); return true;
    },
    /** Additive stat mods (stats.js sources). */
    mods() {
      const out = {}; if (!MD.state || !MD.state.dragon) return out;
      for (const id in AS.st().tree) { const n = MD.data.dragonTree[id], l = AS.level(id); if (!n || !l || !n.mods) continue; const m = n.mods(l); for (const k in m) out[k] = (out[k] || 0) + m[k]; }
      return out;
    },
    /** Multiplicative ATK and max HP (Dragon Heart). */
    mult() { return 1 + 0.5 * AS.level('dragonHeart'); },
    soulMult() { return 1 + 0.25 * AS.level('soulForge'); },
    startLevels() { return 10 * AS.level('trueDragonForm'); },
    keepAutomation() { return AS.level('eternalMemory') >= 1; },
    keepRealms() { return AS.level('eternalMemory') >= 2; },
    extraSlot() { return AS.level('dragonVessel') > 0 ? 1 : 0; },
    /** Cycle of Rebirth: reincarnate on its own once the life is worth `target` Souls (live play, checked every few seconds). */
    _acc: 0,
    tick(dt) {
      if (!MD.state || !AS.level('cycleOfRebirth')) return; const au = AS.st().auto; if (!au.on) return;
      AS._acc += dt; if (AS._acc < 5) return; AS._acc = 0;
      if (!MD.prestige.canReincarnate() || MD.prestige.preview().total < Math.max(1, au.target)) return;
      if (AS.canAscend()) return; // never throw away a life that is ready to ascend
      MD.log('♻ Cycle of Rebirth: this life is worth ' + MD.prestige.preview().total + ' Souls. Time to be born again.', 'sage');
      MD.prestige.reincarnate();
    }
  };
})(window.MD);

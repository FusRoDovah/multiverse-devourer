/* scripts/kaguya.js — Going Live! (secret realm Cosmic Princess Kaguya!).
   Fights in the realm (zones, its raids and dungeon) are streamed. Different skills, crits, interrupts and close calls make a good
   show (`rt.fight.show`); the show earns fans when the fight ends, won OR lost. Fan ranks raise damage, Essence and materials here.
   The same points fill the hype meter; full, it starts an Encore (+40% damage, double fans). From the first rank on, lunar envoys
   drop into the zones; if their "Silence" lands, or they win, the hype is gone. The Moon has no audience: no fans, no bonus, better
   rewards. Clearing the Graduation Concert once gives the Happy Ending, a small bonus everywhere that reincarnation keeps.
   state.kaguya = { fans, best, hype, encore, encores, comebacks, happy }; reincarnation resets fans, hype and encore. */
(function (MD) {
  'use strict';
  const C = () => MD.data.kaguyaConfig, rt = () => MD.combat.rt;
  let wasLive = null;
  const KG = MD.kaguya = {
    st() { return MD.state.kaguya; },
    /** In the realm (not the Tower, the Grail War or a Simulated Run, which only pass through it). */
    active() { return !!MD.state && MD.state.realm.current === 'kaguya' && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(); },
    quiet() { return KG.active() && !rt().raid && !MD.dungeons.active() && MD.state.realm.zone === C().quietZone; },
    /** Is anybody watching? */
    live() { return KG.active() && !KG.quiet(); },
    rankIndex(n) { const R = C().ranks, v = n == null ? KG.st().fans : n; let i = 0; while (i + 1 < R.length && v >= R[i + 1].at) i++; return i; },
    rank() { return C().ranks[KG.rankIndex()]; },
    next() { return C().ranks[KG.rankIndex() + 1] || null; },
    encoreOn() { return KG.live() && KG.st().encore > 0; },
    mods() {
      if (!MD.state || !KG.st()) return {};
      const out = {}, c = C(), add = (o, n) => { for (const k in o) out[k] = (out[k] || 0) + o[k] * n; };
      if (KG.st().happy) add(c.happy, 1);
      if (KG.live()) add(c.perRank, KG.rankIndex());
      return out;
    },
    addFans(n) {
      const st = KG.st(), before = KG.rankIndex(); n = Math.round(n); if (!(n > 0)) return 0;
      st.fans += n; st.best = Math.max(st.best, st.fans);
      if (KG.rankIndex() > before) { MD.stats.invalidate(); MD.log('🎤 New fan rank: ' + KG.rank().name + ' (' + MD.fmt(st.fans) + ' fans).', 'level'); MD.bus.emit('kaguya:rank', { rank: KG.rankIndex() }); }
      return n;
    },
    /** Something worth watching (or not) happened in this fight. */
    show(n) {
      const f = rt().fight, st = KG.st(), c = C(); if (!f || !KG.live()) return;
      f.show = MD.num.clamp((f.show || 0) + n, 0, c.show.max);
      if (st.encore > 0) return; // the meter waits during an Encore
      st.hype = MD.num.clamp(st.hype + n, 0, c.hypeMax);
      if (st.hype >= c.hypeMax) { st.hype = 0; st.encore = c.encore.time; st.encores++; MD.combat.clog('🎶 ENCORE! The whole city is singing: +' + Math.round(100 * c.encore.dmg) + '% damage for ' + c.encore.time + ' s.', 'crit'); }
    },
    onSpawn(en) {
      const live = KG.live(); if (live !== wasLive) { wasLive = live; MD.stats.invalidate(); }
      if (KG.quiet()) en.rewardMult *= C().quietReward;
    },
    onCast(id) {
      const f = rt().fight, s = C().show; if (!f || !KG.live()) return;
      const seen = f.kgSeen || (f.kgSeen = {});
      KG.show(f.kgLast === id ? s.repeat : seen[id] ? s.other : s.fresh);
      seen[id] = true; f.kgLast = id;
    },
    onCrit() { const f = rt().fight, s = C().show; if (!f || !KG.live() || (f.kgCrits || 0) >= s.critMax) return; f.kgCrits = (f.kgCrits || 0) + 1; KG.show(s.crit); },
    step(t) {
      const st = KG.st(), s = C().show; if (!KG.live()) return;
      if (st.encore > 0) st.encore = Math.max(0, st.encore - t.dt);
      if (!t.f.kgClose && t.p.hp > 0 && t.p.hp < t.s.maxHp * s.closeAt) { t.f.kgClose = true; KG.show(s.closeCall); }
    },
    /** Fans for the fight that just ended. A lost fight pays only for the show. */
    fansFor(en, won) {
      const c = C(), f = rt().fight, sh = (f && f.show || 0) / c.showScale;
      return (won ? c.fansPerWin * (1 + sh) : c.lossFans * sh) * (en.boss ? c.bossMult : en.id === c.envoy.enemy ? c.envoyMult : 1) * (KG.st().encore > 0 ? c.encore.fans : 1);
    },
    onVictory(en) { if (!KG.live()) return; KG.show(C().show.win); KG.addFans(KG.fansFor(en, true)); },
    onDefeat(en) {
      if (!KG.live()) return;
      const n = KG.addFans(KG.fansFor(en, false)), st = KG.st();
      if (n) { st.comebacks++; MD.combat.clog('💬 You lost the fight and won the chat: +' + MD.fmt(n) + ' fans.', 'good'); }
      if (en.id === C().envoy.enemy) KG.mute(true);
    },
    /** The Moon turns the sound off. */
    mute(all) { const st = KG.st(); st.hype = all ? 0 : Math.max(0, st.hype - C().envoy.mute); if (all) st.encore = 0; },
    envoyChance() { return KG.live() && !rt().raid ? C().envoy.perRank * KG.rankIndex() : 0; }
  };
  MD.bus.on('zone:changed', () => { if (MD.state) { wasLive = null; MD.stats.invalidate(); } });
  MD.bus.on('raid:complete', p => {
    if (!MD.state || !MD.data.raids[p.id] || MD.data.raids[p.id].realm !== 'kaguya') return;
    KG.addFans(C().raidFans);
    if (p.id === 'graduationConcert' && !KG.st().happy) { KG.st().happy = true; MD.stats.invalidate(); MD.log('🌕 The old story ends here. This one does not: the Happy Ending is yours, in every life (+3% damage, +5% Essence everywhere).', 'level'); }
  });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('spawn.pick', 300, 'kaguya.envoy', c => { const p = KG.envoyChance(); if (p > 0 && MD.num.chance(p)) { c.id = MD.data.kaguyaConfig.envoy.enemy; return true; } }); // fame attracts the Moon
    C.rule('spawn.start', 530, 'kaguya', c => KG.onSpawn(c.en));
    C.rule('hit.crit', 400, 'kaguya', () => KG.onCrit());
    C.rule('hit.damage', 1450, 'kaguya.encore', h => { if (KG.encoreOn()) h.dmg *= 1 + MD.data.kaguyaConfig.encore.dmg; });
    C.rule('step.status', 200, 'kaguya', t => KG.step(t)); // the Encore's clock, close calls
    C.rule('charge.land', 200, 'kaguya.silence', t => { if (KG.live() && t.en.id === MD.data.kaguyaConfig.envoy.enemy) { KG.mute(); C.clog('🔇 Silence. The chat stops scrolling.', 'danger'); } });
    C.rule('stun.interrupted', 200, 'kaguya', () => KG.show(MD.data.kaguyaConfig.show.interrupt));
    C.rule('cast.after', 300, 'kaguya', c => KG.onCast(c.id));
    C.rule('victory.kill', 850, 'kaguya', v => KG.onVictory(v.en));
    C.rule('defeat.start', 600, 'kaguya', c => KG.onDefeat(c.en));
  }
})(window.MD);

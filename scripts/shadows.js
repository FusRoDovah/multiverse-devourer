/* scripts/shadows.js — the Shadow Army (Solo Leveling). "Arise": enemies defeated in the realm of Solo Leveling can rise as
   shadow soldiers; special foes (`enemy.arise`) can rise as named shadows, with three tries per defeat. The army fights beside
   you in every realm (a volley every few seconds, scaled by the number of soldiers), each named shadow strikes on its own
   cooldown and gives its bonus while you command it. Shadows are bound to your soul: reincarnation keeps them.
   state.shadows = { soldiers, named: { id: true }, extracted, failed }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.shadowConfig, N = () => MD.data.namedShadows;

  const SH = MD.shadows = {
    cds: {},
    st() { return MD.state.shadows; },
    unlocked() { return !!MD.state && (MD.realms.unlocked('sololeveling') || SH.st().soldiers > 0 || Object.keys(SH.st().named).length > 0); },
    cap() { return C().baseCap + Math.floor(MD.stats.get().shadowCap || 0); },
    soldiers() { return MD.state && MD.state.shadows ? Math.min(SH.st().soldiers, SH.cap()) : 0; },
    named() { return MD.state && MD.state.shadows ? Object.keys(SH.st().named).filter(id => N()[id]) : []; },
    /** Power multiplier of the whole army (Shadow Legion, research, gear). */
    power() { return 1 + (MD.stats.get().shadowPowerPct || 0); },
    /** Only in the realm itself, never in the Tower. */
    active() { return MD.realms.has('arise') && !MD.tower.active(); },

    /** Called on every victory: try to extract the fallen enemy's shadow. */
    onVictory(en) {
      if (!SH.active()) return;
      const st = SH.st(), d = en.def, c = C();
      if (d.arise && N()[d.arise] && !st.named[d.arise]) {
        const nm = N()[d.arise];
        for (let i = 1; i <= c.tries; i++) {
          if (MD.num.chance(c.namedChance)) {
            st.named[d.arise] = true; st.extracted++;
            MD.log('🌑 "Arise." — ' + nm.name + ' rises from ' + d.name + '\'s shadow (try ' + i + '). A new ' + nm.title + ' kneels.', 'level');
            MD.bus.emit('shadows:named', { id: d.arise }); MD.stats.invalidate(); return;
          }
        }
        st.failed++; MD.log('🌑 "Arise." — ' + d.name + '\'s shadow refuses three times. Defeat it again.', 'warn');
        return;
      }
      if (d.boss || st.soldiers >= SH.cap()) return;
      if (MD.num.chance(c.soldierChance)) { st.soldiers++; st.extracted++; MD.bus.emit('shadows:soldier', {}); }
    },
    /** Stat bonuses of the named shadows you command. */
    mods() {
      const out = {}; if (!MD.state || !MD.state.shadows) return out;
      for (const id of SH.named()) { const m = N()[id].mods; for (const k in m) out[k] = (out[k] || 0) + m[k]; } // flat: power scales their strikes, not their bonuses
      return out;
    },
    volleyMult() { return SH.soldiers() * C().army.per * SH.power(); },
    /** The army attacks on its own cooldowns (called from combat like the pups). */
    combatTick(dt, en) {
      if (!MD.state || !MD.state.shadows) return;
      const Cb = MD.combat;
      if (SH.soldiers() > 0) {
        SH.cds._army = (SH.cds._army == null ? C().army.cd * 0.5 : SH.cds._army) - dt;
        if (SH.cds._army <= 0 && en.hp > 0) { SH.cds._army = C().army.cd; Cb.hitEnemy(SH.volleyMult(), 'arcane', { name: MD.codes.soldierName() || '🌑 Your shadow soldiers (' + SH.soldiers() + ') strike', source: 'ally', meter: '🌑 Shadow soldiers' }); }
      }
      for (const id of SH.named()) {
        const n = N()[id];
        SH.cds[id] = (SH.cds[id] == null ? n.cd * 0.6 : SH.cds[id]) - dt;
        if (SH.cds[id] > 0 || en.hp <= 0) continue;
        SH.cds[id] = n.cd;
        Cb.hitEnemy(n.mult * SH.power(), n.element, { name: MD.codes.namedFlourish(n) || n.icon + ' ' + n.name + ' strikes', source: 'ally', meter: n.icon + ' ' + n.name });
        if (n.stun && en.hp > 0) Cb.addEnemyStatus('stun', n.stun);
      }
    },
    /** Expected army damage (Σ mult / cooldown) for the odds model. */
    assistDps(aff) {
      if (!MD.state || !MD.state.shadows) return 0;
      const a = e => (aff[e] == null ? 1 : aff[e]);
      let m = SH.volleyMult() * a('arcane') / C().army.cd;
      for (const id of SH.named()) { const n = N()[id]; m += n.mult * SH.power() * a(n.element) / n.cd; }
      return m;
    },
    reset() { SH.cds = {}; }
  };
})(window.MD);

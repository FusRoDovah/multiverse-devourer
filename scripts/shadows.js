/* scripts/shadows.js — the Shadow Army (Solo Leveling). "Arise": enemies defeated in the realm of Solo Leveling can rise as
   shadow soldiers; special foes (`enemy.arise`) can rise as named shadows, with three tries per defeat. The army fights beside
   you in every realm (a volley every few seconds, scaled by the number of soldiers), each named shadow strikes on its own
   cooldown and gives its bonus while you command it. Shadows are bound to your soul: reincarnation keeps them.
   Ranks (v1.102.0): named shadows can be promoted with Shadow Essence, from the rank they rose with up to the rank the
   lore gives them (Normal … Grand Marshal); each promotion strengthens their strikes and bonuses. The Monarch of Shadows
   doubles the army, lets Arise work on bosses and outside the realm, and brings Bellion.
   state.shadows = { soldiers, named: { id: true }, extracted, failed, rank: { id: promotions } }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.shadowConfig, N = () => MD.data.namedShadows;

  const SH = MD.shadows = {
    cds: {},
    st() { return MD.state.shadows; },
    unlocked() { return !!MD.state && (MD.realms.unlocked('sololeveling') || SH.st().soldiers > 0 || Object.keys(SH.st().named).length > 0); },
    monarch() { return !!(MD.state && MD.abilities.owned('monarchOfShadows')); },
    cap() { const c = C().baseCap + Math.floor(MD.stats.get().shadowCap || 0); return SH.monarch() ? c * 2 : c; },
    /* ---- ranks ---- */
    promotions(id) { const r = MD.state && MD.state.shadows && MD.state.shadows.rank; return (r && r[id]) || 0; },
    baseRank(id) { return Math.max(0, MD.data.shadowRanks.indexOf(N()[id].title)); },
    rank(id) { return SH.baseRank(id) + SH.promotions(id); },
    rankName(id) { return MD.data.shadowRanks[SH.rank(id)]; },
    maxRank(id) { const n = N()[id]; return n.maxRank == null ? SH.baseRank(id) : n.maxRank; },
    rankCost(id) { const c = C().rankCost; return Math.round(c.essence * Math.pow(c.growth, SH.promotions(id))); },
    canPromote(id) { return SH.named().includes(id) && SH.rank(id) < SH.maxRank(id) && MD.resources.itemCount('shadowEssence') >= SH.rankCost(id); },
    promote(id) {
      if (!SH.canPromote(id)) return false;
      if (!MD.resources.spendItem('shadowEssence', SH.rankCost(id))) return false;
      const st = SH.st(); st.rank = st.rank || {}; st.rank[id] = SH.promotions(id) + 1;
      MD.log('🌑 ' + N()[id].name + ' is promoted: ' + SH.rankName(id) + '.', 'level'); MD.stats.invalidate(); return true;
    },
    strikeMult(id) { return N()[id].mult * (1 + C().rankMult * SH.promotions(id)); },
    soldiers() { return MD.state && MD.state.shadows ? Math.min(SH.st().soldiers, SH.cap()) : 0; },
    named() { if (!MD.state || !MD.state.shadows) return []; const out = Object.keys(SH.st().named).filter(id => N()[id] && !N()[id].monarch);
      if (SH.monarch()) for (const id in N()) if (N()[id].monarch) out.push(id); // Bellion kneels only to the Monarch
      return out; },
    /** Power multiplier of the whole army (Shadow Legion, research, gear). */
    power() { return 1 + (MD.stats.get().shadowPowerPct || 0); },
    /** Only in the realm itself, never in the Tower. */
    active() { return (MD.realms.has('arise') || SH.monarch()) && !MD.tower.active(); },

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
      if ((d.boss && !SH.monarch()) || st.soldiers >= SH.cap()) return; // the Monarch's Arise works on bosses too
      if (MD.num.chance(c.soldierChance)) { st.soldiers++; st.extracted++; MD.bus.emit('shadows:soldier', {}); }
    },
    /** Stat bonuses of the named shadows you command. */
    mods() {
      const out = {}; if (!MD.state || !MD.state.shadows) return out;
      for (const id of SH.named()) { const m = N()[id].mods, f = 1 + C().rankMods * SH.promotions(id); for (const k in m) out[k] = (out[k] || 0) + m[k] * f; } // flat: power scales their strikes, not their bonuses; rank does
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
        Cb.hitEnemy(SH.strikeMult(id) * SH.power(), n.element, { name: MD.codes.namedFlourish(n) || n.icon + ' ' + n.name + ' strikes', source: 'ally', meter: n.icon + ' ' + n.name });
        if (n.stun && en.hp > 0) Cb.addEnemyStatus('stun', n.stun);
      }
    },
    /** Expected army damage (Σ mult / cooldown) for the odds model. */
    assistDps(aff) {
      if (!MD.state || !MD.state.shadows) return 0;
      const a = e => (aff[e] == null ? 1 : aff[e]);
      let m = SH.volleyMult() * a('arcane') / C().army.cd;
      for (const id of SH.named()) { const n = N()[id]; m += SH.strikeMult(id) * SH.power() * a(n.element) / n.cd; }
      return m;
    },
    reset() { SH.cds = {}; }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.xp', 100, 'shadows.system', v => { if (MD.shadows.active()) v.mult *= 1 + MD.data.shadowConfig.xpBonus; }); // Solo Leveling: the System
  MD.combat.rule('victory.kill', 300, 'shadows', v => MD.shadows.onVictory(v.en));
  MD.combat.rule('step.allies', 700, 'shadows', t => { if (t.en.hp > 0) MD.shadows.combatTick(t.dt, t.en); }); // Solo Leveling: the Shadow Army
})(window.MD);

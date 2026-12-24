/* scripts/jujutsu.js — Jujutsu Kaisen rules that are not plain data.
   - Domain Expansion (enemy trait `domain: { name, every, dur, mult }`): every `every` seconds the enemy opens its domain for
     `dur` seconds: its attacks become sure-hit (no dodging, no evasion) and deal ×mult. Answer: your own domain (an ability
     tagged 'domain' gives you the 'domain' status — casting it while theirs is open collapses theirs; theirs cannot open while
     yours stands), or Simple Domain (stat `simpleDomain`: each point removes that share of the extra damage; at 1 you can dodge
     again). Your domain: sure-hit for you, +30% damage.
   - Black Flash (realm rule `cursedEnergy`): 5% of your hits land within a millionth of a second of cursed energy: ×2.5.
   - Sukuna's fingers (item `sukunaFinger`): Predator devours every finger you pick up (max 20, kept for good):
     +2% damage and +1% max HP each; all twenty: +10% ATK more (King of Curses).
   state.jujutsu = { fingers }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.jujutsuConfig;

  const JJ = MD.jujutsu = {
    st() { return MD.state.jujutsu; },
    fingers() { return MD.state && MD.state.jujutsu ? MD.state.jujutsu.fingers : 0; },
    /** Is the enemy's domain open right now? */
    domainOn(en) { const f = MD.combat.rt.fight; return !!(en && en.def.traits.domain && f && en.domainUntil > f.elapsed); },
    playerDomain() { return MD.combat.rt.playerStatuses.some(x => x.id === 'domain'); },
    /** Extra damage multiplier of an open enemy domain after Simple Domain. */
    domainMult(en, s) { const d = en.def.traits.domain; return 1 + (d.mult - 1) * Math.max(0, 1 - Math.min(1, s.simpleDomain || 0)); },
    /** Called every combat step for an enemy with a domain. */
    step(dt, en) {
      const d = en.def.traits.domain, f = MD.combat.rt.fight; if (!d || en.hp <= 0) return;
      if (JJ.domainOn(en)) return;
      en.domainT = (en.domainT || 0) + dt;
      if (en.domainT < d.every) return;
      en.domainT = 0;
      if (JJ.playerDomain()) { MD.combat.log('🌀 ' + en.name + ' tries to expand its domain — yours already holds the space.', 'good'); return; }
      en.domainUntil = f.elapsed + d.dur;
      MD.combat.log('🌀 DOMAIN EXPANSION: ' + d.name + '! Its attacks are sure-hit for ' + d.dur + ' s' + ((MD.stats.get().simpleDomain || 0) > 0 ? ' — Simple Domain softens them.' : '.'), 'danger');
      MD.bus.emit('combat:domain', { id: en.id });
    },
    /** Your domain opens: an open enemy domain collapses (domain clash). */
    onPlayerDomain(en) {
      if (en && JJ.domainOn(en)) { en.domainUntil = 0; en.domainT = 0; MD.combat.log('🌀 Domain clash! Your domain overwhelms ' + en.def.traits.domain.name + ' — it collapses.', 'crit'); }
    },
    /** Black Flash in the realm. */
    blackFlash() { return MD.realms.has('cursedEnergy') && !MD.tower.active() && MD.num.chance(C().blackFlash.chance); },
    tick() {
      const st = MD.state, n = st.items.sukunaFinger || 0; if (!n || !st.jujutsu) return;
      const room = C().maxFingers - st.jujutsu.fingers, eat = Math.min(n, room);
      if (eat <= 0) return;
      st.items.sukunaFinger -= eat; st.jujutsu.fingers += eat;
      MD.stats.invalidate();
      MD.log('☝ Predator devours ' + (eat > 1 ? eat + ' of Sukuna\'s fingers' : 'one of Sukuna\'s fingers') + ' (' + st.jujutsu.fingers + '/' + C().maxFingers + '). Something inside you laughs.', st.jujutsu.fingers >= C().maxFingers ? 'level' : 'absorb');
      MD.bus.emit('jujutsu:finger', { n: st.jujutsu.fingers });
    },
    mods() {
      const n = JJ.fingers(); if (!n) return {};
      const c = C().finger, out = { dmgPct: c.dmgPct * n, hpPct: c.hpPct * n };
      if (n >= C().maxFingers) out.atkPct = c.kingAtkPct;
      return out;
    }
  };
  /* Combat rules (MD.combat.rule): your own domain, Black Flash */
  { const C = MD.combat;
    C.rule('hit.start', 100, 'jujutsu.domain', h => { h.domain = MD.jujutsu.playerDomain(); if (h.domain) h.sureHit = true; }); // inside your own domain every hit lands
    C.rule('hit.boost', 100, 'jujutsu.domain', h => { if (h.domain) h.dmg *= 1 + MD.data.jujutsuConfig.domainDmg; });
    C.rule('attack.start', 100, 'jujutsu.domain', a => { a.dom = MD.jujutsu.domainOn(a.en); a.sure = a.dom && (a.s.simpleDomain || 0) < 1; }); // an enemy domain's attacks are sure-hit
    C.rule('attack.raw', 400, 'jujutsu.domain', a => { if (a.dom) a.raw *= MD.jujutsu.domainMult(a.en, a.s); });
    C.rule('step.enemy', 100, 'jujutsu.domain', t => { if (t.en.def.traits.domain) MD.jujutsu.step(t.dt, t.en); }); // an enemy's Domain Expansion
    C.rule('ability.selfStatus', 100, 'jujutsu.domainClash', a => { if (a.sx.id === 'domain') MD.jujutsu.onPlayerDomain(a.en); });
    C.rule('hit.boost', 300, 'jujutsu.blackFlash', h => { if (MD.jujutsu.blackFlash()) { h.dmg *= MD.data.jujutsuConfig.blackFlash.mult; C.clog('⚫ BLACK FLASH! Cursed energy hits within a millionth of a second.', 'crit'); } });
  }
})(window.MD);

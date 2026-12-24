/* scripts/akashic.js — The Fool's World (realm Akashic Records of Bastard Magic Instructor).
   In the realm the field is sealed for `sealed` s of every `period` s of a fight (the first seal after `first` s). While sealed:
   - combat.canCast refuses magic (category 'magical' or a tiered spell) — MD.fool.blocks(id);
   - combat.hitEnemy: basic attacks and physical skills ×(1 + fist) — MD.fool.dealMult(opts);
   - enemy casters (trait `caster`) cannot start a charge, and a charge they are winding up fizzles when the seal begins.
   The ability The Fool's World (tag 'foolsWorld') seals the field at once in the realm; outside it, it only interrupts.
   The timer is transient (MD.fool.t, reset each fight). state.akashic = { seals, sealedHits, fizzles }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.foolConfig;
  const F = MD.fool = {
    t: 0, forced: 0,
    active() { return !!MD.state && MD.realms.has('foolsWorld') && !MD.tower.active(); },
    /** Seconds into the current cycle → sealed? (or forced by casting The Fool's World) */
    sealed() {
      if (!F.active() || !MD.combat.rt.fight) return false;
      if (F.forced > 0) return true;
      const c = C(); if (F.t < c.first) return false;
      return ((F.t - c.first) % c.period) < c.sealed;
    },
    /** Seconds until the field changes state (for the UI). */
    left() {
      const c = C(); if (F.forced > 0) return F.forced;
      if (F.t < c.first) return c.first - F.t;
      const ph = (F.t - c.first) % c.period; return ph < c.sealed ? c.sealed - ph : c.period - ph;
    },
    isMagic(id) { const d = MD.abilities.view ? MD.abilities.view(id) : MD.data.abilities[id]; return !!d && (d.category === 'magical' || d.tier != null); },
    blocks(id) { return F.sealed() && F.isMagic(id); },
    /** Your hits during a seal: basic attacks and physical skills hit harder. */
    dealMult(opts) {
      if (!F.sealed() || !opts) return 1;
      const src = opts.source, phys = opts.basic || (src && MD.data.abilities[src] && !F.isMagic(src));
      if (!phys || src === 'ally' || src === 'shield') return 1;
      const st = MD.state.akashic; if (st) st.sealedHits++;
      return 1 + C().fist;
    },
    /** Can this enemy start a charged spell now? */
    canCharge(en) { return !(F.sealed() && en.def.traits.caster); },
    reset() { F.t = 0; F.forced = 0; F.was = false; },
    /** Cast The Fool's World: seal the field now. */
    trigger() { if (!F.active()) return false; F.forced = C().sealed; F.onSeal(); return true; },
    onSeal() {
      const st = MD.state.akashic; if (st) st.seals++;
      const en = MD.combat.rt.fight && MD.combat.rt.fight.enemy;
      if (en && en.charging && en.def.traits.caster && !en.def.traits.unstoppable) {
        MD.combat.clog('🃏 The Fool\'s World — ' + en.charging.name + ' fails to activate!', 'good'); en.charging = null; en.timer = 0; if (st) st.fizzles++;
      } else MD.combat.clog('🃏 The Fool\'s World — the field is sealed. Fists only.', 'info');
    },
    combatTick(dt) {
      if (!F.active()) return;
      const before = F.sealed();
      F.t += dt; if (F.forced > 0) F.forced = Math.max(0, F.forced - dt);
      const now = F.sealed();
      if (now && !before) F.onSeal();
      else if (!now && before) MD.combat.clog('🃏 The seal lifts — magic flows again.', 'info');
    },
    /** Odds model: share of the fight under the seal. */
    share() { const c = C(); return F.active() ? c.sealed / c.period : 0; }
  };
  MD.bus.on('combat:spawn', () => F.reset());
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.damage', 1500, 'akashic.foolsWorld', h => { h.dmg *= MD.fool.dealMult(h.opts); });
    C.rule('step.allies', 400, 'akashic.foolsWorld', t => { if (t.en.hp > 0) MD.fool.combatTick(t.dt); });
    C.rule('charge.block', 100, 'akashic.foolsWorld', t => !MD.fool.canCharge(t.en));
    C.rule('cast.block', 100, 'akashic.foolsWorld', c => !!MD.fool.blocks(c.id)); // the Fool's World seals magic
    C.rule('ability.mult', 100, 'akashic.foolsWorld', a => { if (a.tg.indexOf('foolsWorld') >= 0) MD.fool.trigger(); }); // seal the field now
  }
})(window.MD);

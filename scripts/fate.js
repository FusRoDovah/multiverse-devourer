/* fate.js — the Servant slot, Noble Phantasms, Command Seals and class affinity (Fate realm).
   state.servant = abilityId|null · state.fate = { seals, sealT }
   The NP gauge (FT.np, 0–100) is transient: it fills from basic attacks, casts and hits taken, and carries between fights. */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.fateConfig;

  const FT = MD.fate = {
    np: 0,
    st() { return MD.state.fate; },
    isServant(id) { const d = MD.data.abilities[id]; return !!(d && d.servant); },
    servant() { const id = MD.state.servant; return id && FT.isServant(id) && MD.abilities.owned(id) ? id : null; },
    cls(id) { const d = MD.data.abilities[id || FT.servant()]; return d && d.servant ? d.servant : null; },
    owned() { return Object.keys(MD.state.abilities).filter(id => FT.isServant(id) && MD.abilities.owned(id)); },
    summon(id) {
      if (!FT.isServant(id) || !MD.abilities.owned(id)) return false;
      if (MD.state.servant !== id) FT.np = 0; // a new contract starts with an empty gauge
      MD.state.servant = id; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true;
    },
    dismiss() { if (!MD.state.servant) return false; MD.state.servant = null; FT.np = 0; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true; },

    /* ---------- Class skills (read by stats.js) ---------- */
    mods() { const c = FT.cls(); return c && FT.servant() ? MD.data.servantClasses[c].mods : {}; },

    /* ---------- Class affinity ---------- */
    /** { deal, take } multipliers against an enemy definition. */
    affinity(def) {
      const ec = def && def.traits && def.traits.servantClass, mine = FT.servant() ? FT.cls() : null, C = CFG();
      let deal = 1, take = 1;
      if (!ec) return { deal, take, text: '' };
      if (!mine) return { deal: C.grailRule, take: 1, text: 'no Servant: you deal ' + Math.round(C.grailRule * 100) + '%' };
      if (mine === 'ruler') return { deal: 1, take: C.rulerTake, text: 'Ruler: neutral (deal ×1.00, take ×' + C.rulerTake.toFixed(2) + ')' };
      if (mine === 'berserker') { deal *= C.berserker.deal; take *= C.berserker.take; }
      if (ec === 'berserker') { deal *= C.berserker.deal; take *= C.berserker.take; }
      const SC = MD.data.servantClasses;
      const ca = MD.sage.has('classAnalysis'); // Class Analysis research: sharper advantage, softer disadvantage
      if (SC[mine].beats === ec) { deal *= ca ? 1.75 : C.advantage.deal; take *= C.advantage.take; }
      else if (SC[ec].beats === mine) { deal *= C.disadvantage.deal; take *= ca ? 1.3 : C.disadvantage.take; }
      const tag = deal > 1 && take <= 1 ? 'class advantage' : deal < 1 ? 'class disadvantage' : deal > 1 ? 'berserk exchange' : 'neutral';
      return { deal, take, text: tag + ' (deal ×' + deal.toFixed(2) + ', take ×' + take.toFixed(2) + ')' };
    },

    /* ---------- NP gauge ---------- */
    gain(n) {
      if (!FT.servant()) return;
      const s = MD.stats.get();
      FT.np = Math.min(100, FT.np + n * (1 + (s.npGainPct || 0)));
    },
    onBasic() { FT.gain(CFG().npPerBasic); },
    onCast() { FT.gain(CFG().npPerCast); },
    onHitTaken() { FT.gain(CFG().npPerHitTaken); },
    canNP() {
      const id = FT.servant(), C = MD.combat;
      return !!id && FT.np >= 100 && C.rt.phase === 'fighting' && !!C.rt.fight && C.rt.fight.enemy.hp > 0 && !C.playerDisabled();
    },
    /** Release the Noble Phantasm (no mana, no cooldown: the gauge is the cost). */
    releaseNP(manual) {
      if (!FT.canNP()) return false;
      const id = FT.servant(), info = MD.abilities.activeInfo(id), own = MD.state.abilities[id];
      FT.np = 0;
      own.uses++; if (manual) own.manual++;
      MD.abilities.gainMastery(id, manual ? 2 : 1);
      MD.combat.clog('✨ Noble Phantasm — ' + MD.data.abilities[id].np + '!', 'crit');
      MD.combat.applyAbility(id, info, false);
      MD.bus.emit('combat:cast', { id, np: true });
      return true;
    },
    /** Auto-release when the gauge is full (with Auto-Cast research and the Servant's auto toggle on). */
    auto() { const id = FT.servant(); if (id && MD.sage.has('autocast') && MD.state.autoCast[id] && FT.canNP()) FT.releaseNP(false); },

    /* ---------- Command Seals ---------- */
    seals() { return FT.st().seals; },
    sealEvery() { return CFG().sealRegenSec / (MD.sage.has('manaSupply') ? 2 : 1); },
    canSeal() { return !!FT.servant() && FT.st().seals >= 1 && FT.np < 100; },
    useSeal() {
      if (!FT.canSeal()) return false;
      FT.st().seals--; FT.st().used = (FT.st().used || 0) + 1; FT.np = 100;
      MD.log('By the Command Seal: ' + MD.abilities.displayName(FT.servant()) + ', release your Noble Phantasm! (' + FT.st().seals + ' left)', 'level');
      MD.bus.emit('fate:seal');
      return true;
    },
    /** Seals come back over time (also offline). */
    tick(dt) {
      const f = FT.st(), C = CFG();
      if (f.seals >= C.seals) { f.sealT = 0; return; }
      f.sealT += dt;
      const every = FT.sealEvery();
      while (f.sealT >= every && f.seals < C.seals) { f.sealT -= every; f.seals++; MD.bus.emit('fate:seal'); }
      if (f.seals >= C.seals) f.sealT = 0;
    },
    /** Odds model: expected Noble Phantasm damage multiplier per second (× ATK, before armour). */
    npRate(interval) {
      const id = FT.servant(); if (!id) return 0;
      const s = MD.stats.get(), info = MD.abilities.activeInfo(id);
      const perSec = (CFG().npPerBasic / interval + 0.5) * (1 + (s.npGainPct || 0));
      return info.mult * info.hits / (100 / perSec);
    }
  };
})(window.MD);

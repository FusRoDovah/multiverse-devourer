/* herox.js — To Be Hero X: Trust, Fear Erosion and the Hero slot.
   state.trust = { value, best, gained } · state.hero = abilityId | null (an ability with `hero: true`)
   Trust is earned in the realm (not offline, not in the Tower or the tournament) and resets on reincarnation (best kept). */
(function (MD) {
  'use strict';
  const C = () => MD.data.trustConfig;
  const lerp = (a, t) => a[0] + (a[1] - a[0]) * t;

  const HX = MD.heroX = {
    /* ---------- Trust ---------- */
    st() { return MD.state.trust; },
    value() { return MD.state && MD.state.trust ? MD.state.trust.value : 0; },
    /** Trust as the powers see it: Number One's Wristband never shows less than 600. */
    effective() { return Math.max(HX.value(), MD.equipment.equippedIn('numberOneBand') ? 600 : 0); },
    frac() { return Math.max(0, Math.min(1, HX.effective() / C().max)); },
    add(n, why) {
      const t = HX.st(), before = t.value;
      if (MD.sage.has('trustDynamics')) n = n > 0 ? n * 1.25 : n * 0.5; // Trust Dynamics research
      t.value = Math.max(0, Math.min(C().max, t.value + n));
      t.best = Math.max(t.best, t.value);
      if (n > 0) t.gained += t.value - before;
      if (t.value !== before) { MD.stats.invalidate(); MD.bus.emit('trust:changed', { delta: t.value - before, why }); }
      return t.value - before;
    },
    inRealm() { return MD.state && MD.state.realm.current === 'herox'; },
    /** Realm power from Trust (only while in the realm, its raids and its dungeon). */
    mods() {
      if (!HX.inRealm() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) return {};
      const f = HX.frac();
      return { dmgPct: lerp(C().realmDmg, f), hpPct: lerp(C().realmHp, f) };
    },
    /** The Hero slot's active power multiplier (anywhere). */
    heroMult() { return lerp(C().heroPower, HX.frac()) * (1 + (MD.stats.get().heroPowerPct || 0)); },

    /* ---------- The Hero slot ---------- */
    isHero(id) { const d = MD.data.abilities[id]; return !!(d && d.hero); },
    owned() { return Object.keys(MD.state.abilities).filter(id => HX.isHero(id) && MD.abilities.owned(id)); },
    slotted() { const id = MD.state.hero; return id && HX.isHero(id) && MD.abilities.owned(id) ? id : null; },
    equip(id) { if (!HX.isHero(id) || !MD.abilities.owned(id)) return false; MD.state.hero = id; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true; },
    unequip() { if (!MD.state.hero) return false; MD.state.hero = null; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true; },

    /* ---------- Fear Erosion ---------- */
    /** Called when an enemy hits you. */
    onHit(en, dmg) {
      const fr = en.def.traits.fear; if (!fr || dmg <= 0) return;
      const s = MD.stats.get(), chance = fr.chance * Math.max(0, 1 - (s.fearResist || 0));
      if (!(Math.random() < chance)) return;
      const ps = MD.combat.rt.playerStatuses;
      let er = ps.find(x => x.id === 'erosion');
      if (!er) { er = { id: 'erosion', t: 20, max: 20, power: 0, srcAtk: 0 }; ps.push(er); }
      if (er.power < C().erosionMax) { er.power++; MD.combat.clog('🌑 Fear erodes you (' + er.power + '/' + C().erosionMax + ').', 'hurt'); }
      er.t = 20;
    },
    erosionMult() { const er = MD.combat.rt.playerStatuses.find(x => x.id === 'erosion'); return er ? Math.max(0.2, 1 - C().erosionPer * er.power) : 1; }
  };

  /* ---------- Trust from what you do in the realm ---------- */
  MD.bus.on('combat:victory', p => {
    if (!MD.state || !HX.inRealm() || p.tower || p.grailWar || p.simrun) return;
    const d = MD.data.enemies[p.id]; if (!d) return;
    const c = C();
    HX.add(p.boss ? c.perBoss : d.traits && d.traits.fear ? c.perFearKill : c.perKill, 'victory');
  });
  MD.bus.on('raid:complete', p => { const r = MD.data.raids[p.id]; if (MD.state && r && r.realm === 'herox') HX.add(C().perRaid, 'raid'); });
  MD.bus.on('combat:defeat', p => { if (MD.state && HX.inRealm() && !p.tower && !p.grailWar && !p.simrun) HX.add(C().perDefeat, 'defeat'); });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.damage', 500, 'herox.fearErosion', h => { h.dmg *= MD.heroX.erosionMult(); });
    C.rule('attack.after', 100, 'herox.fearErosion', a => MD.heroX.onHit(a.en, a.dmg));
    /* X's Flattened (moved from combat.js, v1.114.8); MD.combat.flatStacks reads the stacks */
    Object.assign(HX, {
      /** Stacks needed to become two-dimensional: 10 at 0 Trust, 1 at full Trust. */
      flatNeed() { const n = MD.data.flattenConfig.need; return Math.max(1, Math.round(n[0] + (n[1] - n[0]) * MD.heroX.frac())); },
      flatten(en) {
        if (en.def.traits.crackerOnly) { C.clog('▱ ' + en.name + ' shrugs off being Flattened.', 'warn'); return; }
        const F = MD.data.flattenConfig, gain = F.base + Math.floor(MD.heroX.effective() / F.perTrust);
        let x = en.statuses.find(y => y.id === 'flattened');
        if (!x) { x = { id: 'flattened', t: F.dur, max: F.dur, power: 0, srcAtk: 0 }; en.statuses.push(x); }
        x.power = Math.min(F.max, x.power + gain); x.t = F.dur;
        const k = MD.heroX.frac(), lerp = a => a[0] + (a[1] - a[0]) * k, need = HX.flatNeed();
        C.clog('▱ ' + en.name + ' is Flattened (' + x.power + '/' + need + ').', 'good');
        if (x.power < need) return;
        // Two-dimensional: a drawing cannot act (not CC: unstoppable enemies too)
        if (en.charging && !en.def.traits.unstoppable) { en.charging = null; en.timer = 0; }
        en.statuses = en.statuses.filter(y => y.id !== 'twoDim'); const pd = lerp(F.paper);
        en.statuses.push({ id: 'twoDim', t: pd, max: pd, power: 0, srcAtk: 0 });
        if (!en.boss && en.hp < en.maxHp * lerp(F.eraseBelow)) { C.clog('✦ ' + en.name + ' is folded into two dimensions — and is gone.', 'crit'); C.dealEnemy(en.hp, 'arcane', 'fingertipDimension'); }
        else { const d = en.maxHp * lerp(F.bossBurst); C.clog('✦ ' + en.name + ' becomes two-dimensional: ' + MD.fmt(d) + ' damage!', 'crit'); C.dealEnemy(d, 'arcane', 'fingertipDimension'); }
        x.power = Math.min(x.power, F.after);
        MD.state.flags.flattened = true;
        MD.bus.emit('combat:flattened', { enemy: en.id });
      },
    });
    C.rule('ability.after', 700, 'herox.flatten', a => { if (a.tg.indexOf('flatten') >= 0 && a.en.hp > 0) HX.flatten(a.en); });
  }
})(window.MD);

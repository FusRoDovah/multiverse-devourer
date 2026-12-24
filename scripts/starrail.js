/* scripts/starrail.js — the secret realm Honkai: Star Rail: Weakness Break, the Paths, Silver Wolf LV.999's God Mode.
   Weakness Break (realm rule `weaknessBreak`, or anywhere with God Mode): every enemy gets Toughness at spawn (en.tough). Hits with an
   element it is weak to (affinity > 1) — or any hit after an implant (Canvas of Colour, Allow Changes?) or with God Mode — wear it down
   (basic 10, abilities 25). At 0 it breaks: stunned 2.5 s and +25% damage taken for 6 s, then Toughness refills.
   Paths (`state.starrail.path`): one Aeon's blessing at a time (stats via `MD.starrail.mods()`), lit by the arcs' raids.
   God Mode: granted when every Star Rail achievement is earned and floor 100 of the Simulated Universe is reached. */
(function (MD) {
  'use strict';
  const C = () => MD.data.starrailConfig;
  const SR = MD.starrail = {
    st() { const s = MD.state.starrail; return s && typeof s === 'object' ? s : (MD.state.starrail = { path: null, breaks: 0 }); },
    godMode() { return !!(MD.state && MD.state.abilities.silverWolf999); },
    /** Weakness Break is on: in the realm (not the Tower) or anywhere with God Mode. */
    active() { return !!MD.state && ((MD.realms.has('weaknessBreak') && !MD.tower.active()) || SR.godMode()); },
    /* ---------- Paths ---------- */
    pathOpen(id) { const p = C().paths[id]; if (!p) return false; if (MD.state.rareFinds && MD.rareFinds.has('stellaronCore')) return true; /* the Stellaron Core opens every Path */ return !!MD.state.realm.unlocked.starrail && (!p.from || !!MD.state.raids.cleared[p.from]); },
    path() { const p = SR.st().path; return p && SR.pathOpen(p) ? p : null; },
    walk(id) {
      if (id && !SR.pathOpen(id)) return false;
      SR.st().path = id || null; MD.stats.invalidate(); MD.bus.emit('starrail:path', { path: id || null });
      if (id) { const p = C().paths[id]; MD.log('✦ You walk the Path of ' + p.name + ' — ' + p.aeon + ' is watching. ' + p.text + '.', 'level'); }
      return true;
    },
    mods() { const p = SR.path(), out = p ? Object.assign({}, C().paths[p].mods) : {};
      if (p === 'elation' && SR.godMode()) for (const k in C().ahaFavourite) if (typeof C().ahaFavourite[k] === 'number') out[k] = (out[k] || 0) + C().ahaFavourite[k]; // Aha's favourite player
      return out; },
    /* ---------- Weakness Break ---------- */
    onSpawn(en) { if (!SR.active()) return; en.tough = en.toughMax = C().toughness * (en.boss ? 2 : 1); en.brokenUntil = 0; },
    weak(en, element) { if (SR.godMode() || (en.implantUntil && MD.combat.rt.fight && MD.combat.rt.fight.elapsed < en.implantUntil)) return true; const a = en.def.affinity[element]; return a != null && a > 1; },
    broken(en) { const f = MD.combat.rt.fight; return !!(f && en.brokenUntil && f.elapsed < en.brokenUntil); },
    /** Damage multiplier for a hit, after wearing Toughness down (called from combat.hitEnemy). */
    hit(en, element, opts) {
      if (en.tough == null || !SR.active()) return 1;
      const f = MD.combat.rt.fight, c = C();
      if (SR.broken(en)) return 1 + c.brokenDmg;
      if (en.brokenUntil && f.elapsed >= en.brokenUntil) { en.tough = en.toughMax; en.brokenUntil = 0; }
      if (opts.source === 'ally' || !SR.weak(en, element)) return 1;
      en.tough -= opts.basic ? c.basicHit : c.abilityHit;
      if (en.tough > 0) return 1;
      en.tough = 0; en.brokenUntil = f.elapsed + c.brokenFor; SR.st().breaks++;
      if (!en.def.traits.unstoppable) { MD.combat.addEnemyStatus('stun', c.breakStun); if (en.charging) { en.charging = null; en.timer = 0; } }
      MD.combat.clog('💥 Weakness Break! ' + en.name + ' is stunned and takes +' + Math.round(c.brokenDmg * 100) + '% damage.', 'crit');
      MD.bus.emit('starrail:break', { id: en.id });
      return 1 + c.brokenDmg;
    },
    implant(en, sec) { const f = MD.combat.rt.fight; if (f) { en.implantUntil = f.elapsed + (sec || 10); MD.combat.clog('Weakness implanted: every element counts against ' + en.name + ' for ' + (sec || 10) + 's.', 'good'); } },
    /** Odds model: share of the fight spent broken, roughly (needs a weakness you can hit). */
    estimateMult(d) {
      if (!SR.active()) return 1;
      const els = new Set(['physical']); for (const id of MD.state.loadout.concat([MD.state.stand, MD.state.hero, MD.fate.servant()])) { const a = id && MD.data.abilities[id] && MD.data.abilities[id].active; if (a && a.element) els.add(a.element); }
      const weak = SR.godMode() || [...els].some(e => (d.affinity[e] || 1) > 1);
      return weak ? 1 + C().brokenDmg * 0.4 : 1;
    },
    /* ---------- Silver Wolf LV.999 ---------- */
    achievementsDone() { const A = MD.data.achievements, done = (MD.state.achievements && MD.state.achievements.done) || {}; const ids = Object.keys(A).filter(id => A[id].realm === 'starrail'); return ids.length > 0 && ids.every(id => done[id]); },
    godModeReady() { return MD.state.realm.unlocked.starrail && SR.achievementsDone() && (MD.state.dungeons.best.simulatedUniverse || 0) >= C().godMode.floor; },
    tickAcc: 0,
    tick(dt) {
      if (!MD.state || SR.godMode()) return; SR.tickAcc += dt; if (SR.tickAcc < 5) return; SR.tickAcc = 0;
      if (SR.godModeReady()) { MD.abilities.acquire('silverWolf999', 'every achievement in the universe'); MD.log('🎭 Aha laughs across the Star Rail — the Aeon of Elation loves a player who finishes everything. It hands the controller to Silver Wolf LV.999: "GG. You actually cleared it all? …Fine. Player Two, you\'re on my team now." God Mode granted. (Walk the Path of Elation for Aha\'s favour.)', 'level'); MD.bus.emit('starrail:godMode'); }
    }
  };
  /* Castorice's Mooncocoon (combat.js calls cocoon() on a killing blow, after the Resurrection Bracelet). The timer runs on play time
     and is saved (state.starrail.cocoonAt), so reloading does not reset it. */
  SR.cocoonCd = () => { const c = C().castorice, a = MD.state.abilities.castorice; return Math.max(c.min, c.cooldown - c.perLevel * ((a ? a.level : 1) - 1)); };
  SR.cocoonLeft = () => { const s = SR.st(), t = MD.state.meta.playtime; if (s.cocoonAt == null || t < s.cocoonAt) return 0; return Math.max(0, s.cocoonAt + SR.cocoonCd() - t); };
  SR.cocoonReady = () => !!MD.state.abilities.castorice && !MD.state.abilities.castorice.temp && SR.cocoonLeft() <= 0;
  SR.cocoon = () => {
    if (!SR.cocoonReady()) return false; const s = SR.st(); s.cocoonAt = MD.state.meta.playtime; s.cocoons = (s.cocoons || 0) + 1;
    MD.bus.emit('starrail:cocoon'); MD.bus.emit('player:revived'); return true;
  };
  MD.bus.on('combat:defeat', p => {
    const st = MD.state, c = C().castorice; if (!st || p.raid || p.tower || p.grailWar || p.dungeon || p.simrun || st.abilities.castorice) return;
    if (st.realm.current !== 'starrail' || !st.raids.cleared[c.raid]) return; const z = MD.combat.zone(); if (!z || c.zones.indexOf(z.id) < 0) return;
    MD.abilities.acquire('castorice', 'Amphoreus');
    MD.log('🦋 Purple butterflies — and a voice from very close, though no one touches you: "Don\'t move. You\'re not dead yet, and I would like it to stay that way." Castorice, the Maiden of Death, wraps you in a Mooncocoon. From now on, once every few minutes, a killing blow will not take you.', 'level');
  });
  /* Ice Elation (say it out loud: "isolation"). Win while walking the Path of Elation with only Ice (water) skills in your loadout and
     nobody in your party — just you, the cold and Aha laughing. Counted in state.starrail.ice (a secret achievement at 50). */
  SR.iceElation = () => {
    const st = MD.state; if (!st || SR.path() !== 'elation') return false;
    const acts = st.loadout.filter(Boolean).map(id => MD.data.abilities[id]).filter(d => d && d.active);
    return acts.length > 0 && acts.every(d => (d.active.element || d.element) === 'water') && !(st.tempest && st.tempest.party && st.tempest.party.length);
  };
  MD.bus.on('combat:victory', () => {
    if (!SR.iceElation()) return; const s = SR.st(); s.ice = (s.ice || 0) + 1;
    if (s.ice === 1) MD.log('❄🎭 Ice Elation. Isolation. Same thing, if you say it fast enough. Aha thinks this is hilarious.', 'info');
  });
  /* Eidolons (v1.102.0). The Star Rail Ultimates grow like the characters they came from: every repeat clear of the raid that gave
     one (Herta's: every 40 floors of a Simulated Universe run) adds an Eidolon, E1 to E5 — E6 only after the Simulated Universe's
     floor-200 secret. Each Eidolon: +10% damage of that skill and +10% to its signature rule; E6 doubles the rule.
     state.starrail.eid = { [ability]: 0…6 }. */
  const EI = MD.eidolons = {
    skills() { return MD.data.eidolonSkills; },
    level(id) { const s = MD.state && MD.state.starrail && MD.state.starrail.eid; return (s && s[id]) || 0; },
    cap() { const m = MD.state && MD.state.dungeons && MD.state.dungeons.milestones; return m && m['simulatedUniverse:abyss'] ? 6 : 5; },
    /** Strength of the skill's signature rule: +10% per Eidolon, doubled at E6. */
    rule(id) { const n = EI.level(id); return (1 + 0.1 * n) * (n >= 6 ? 2 : 1); },
    dmg(id) { return 1 + 0.1 * EI.level(id); },
    gain(id, why) {
      if (!EI.skills()[id] || !MD.abilities.owned(id)) return false; const n = EI.level(id); if (n >= EI.cap()) return false;
      SR.st().eid = SR.st().eid || {}; SR.st().eid[id] = n + 1; MD.stats.invalidate();
      MD.log('✦ ' + MD.data.abilities[id].name + ' reaches Eidolon ' + (n + 1) + (why ? ' (' + why + ')' : '') + '.', 'level'); MD.bus.emit('eidolon:gained', { id, n: n + 1 }); return true;
    }
  };
  MD.bus.on('raid:complete', p => { if (!p || p.first) return; for (const id in EI.skills()) if (EI.skills()[id] === p.id) EI.gain(id, 'another clear'); });
  MD.bus.on('dungeon:floor', p => { if (p && p.id === 'simulatedUniverse' && p.floor % 40 === 0) EI.gain('hertaMagic', 'Simulated Universe floor ' + p.floor); });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('player.cc', 100, 'starrail.godMode', c => { c.god = MD.starrail.godMode(); }); // God Mode: no crowd control
    C.rule('spawn.start', 300, 'starrail.toughness', c => MD.starrail.onSpawn(c.en)); // Weakness Break: Toughness
    C.rule('ability.after', 400, 'starrail.implant', a => { if (a.tg.indexOf('implant') >= 0) MD.starrail.implant(a.en, 10); }); // Canvas of Colour, Allow Changes?
    C.rule('hit.damage', 1000, 'starrail.weaknessBreak', h => { h.dmg *= MD.starrail.hit(h.en, h.element, h.opts); });
    C.rule('player.lethal', 600, 'starrail.mooncocoon', t => { if (t.p.hp <= 0 && t.en.hp > 0 && MD.starrail.cocoon()) { t.p.hp = t.s.maxHp * MD.data.starrailConfig.castorice.hp; C.clog('🦋 A Mooncocoon closes around you — Castorice will not let you die yet. You get back up at full HP.', 'good'); } });
  }
})(window.MD);

/* combat.js — real-time automatic combat with manual/auto abilities.
   The live fight (rt) is transient and never saved; zone progress, cooldown-free state and
   all rewards go into MD.state. Advanced in fixed steps by gameLoop.js. */
(function (MD) {
  'use strict';
  const N = MD.num;
  const REST_TIME = 1.0, RECOVER_TIME = 5, POTION_CD = 10, BOSS_RETRY = 60, ADVANCE_HOLD = 300, CLOG_MAX = 40;

  // Transient runtime
  const rt = {
    phase: 'resting', timer: 0.5, fight: null, cooldowns: {}, focusCd: 0, potionCd: 0,
    playerStatuses: [], pTimer: 0, consecutiveDefeats: 0, bossRetry: 0, advanceHold: 0, lastAbsorbMsg: {}, clog: []
  };

  function clog(text, type) {
    rt.clog.push({ t: Date.now(), text, type: type || 'combat' });
    if (rt.clog.length > CLOG_MAX) rt.clog.shift();
    MD.bus.emit('combat:log');
  }
  const has = (list, id) => list.some(x => x.id === id);
  function addStatus(list, id, dur, power, srcAtk) {
    const ex = list.find(x => x.id === id);
    if (ex) { ex.t = Math.max(ex.t, dur); ex.power = Math.max(ex.power || 0, power || 0); ex.srcAtk = Math.max(ex.srcAtk || 0, srcAtk || 0); }
    else list.push({ id, t: dur, max: dur, power: power || 0, srcAtk: srcAtk || 0 });
  }

  const C = MD.combat = {
    rt,
    realm() { return MD.data.realms[MD.state.realm.current]; },
    progress() { const st = MD.state; return st.realm.progress[st.realm.current]; },
    zone(i) { return C.realm().zones[i == null ? MD.state.realm.zone : i]; },
    zoneCleared(i) {
      const z = C.zone(i), p = C.progress();
      return (p.zoneKills[i] || 0) >= z.killsToClear && (!z.boss || !!p.bossesDefeated[i]);
    },
    bossAvailable(i) {
      if (i == null) i = MD.state.realm.zone;
      const z = C.zone(i), p = C.progress();
      return !!z.boss && (p.zoneKills[i] || 0) >= z.killsToClear;
    },
    automation() { return MD.sage.has('autoAdvance'); },

    /* ---------- Encounter lifecycle ---------- */
    spawn(enemyId) {
      const z = C.zone(), mult = z.mult;
      if (!enemyId) enemyId = N.pickWeighted(z.pool).enemy;
      const d = MD.data.enemies[enemyId];
      const en = {
        def: d, id: d.id, name: d.name, boss: !!d.boss,
        maxHp: d.hp * mult, hp: d.hp * mult, atk: d.atk * mult, armor: d.def * mult,
        timer: d.traits.firstStrike ? d.interval : 0, attacks: 0, statuses: [], charging: null,
        enraged: false, reforms: 0, killingElement: null
      };
      rt.fight = { enemy: en, zoneMult: mult, elapsed: 0 };
      rt.playerStatuses = [];
      rt.pTimer = 0;
      rt.phase = 'fighting';
      clog((d.boss ? '★ BOSS: ' : '') + d.name + ' appears.', d.boss ? 'boss' : 'spawn');
      MD.bus.emit('combat:spawn', { id: d.id });
    },
    nextEncounter() {
      const st = MD.state;
      if (C.bossAvailable() && C.automation() && st.combat.autoBoss && rt.bossRetry <= 0 && (!C.progress().bossesDefeated[st.realm.zone] || C.bossAbsorbPending())) {
        // Combat Routine only challenges when Great Sage projects a win; otherwise it keeps farming.
        const z = C.zone(), odds = C.estimate(MD.data.enemies[z.boss], z.mult);
        rt.bossRetry = BOSS_RETRY;
        if (odds.win) { C.spawn(z.boss); return; }
        C.spawn(); return;
      }
      C.spawn();
    },
    /** True while the current zone's boss still has abilities Predator has not decoded. */
    bossAbsorbPending() {
      const b = C.zone().boss, e = b && MD.data.enemies[b];
      return !!(e && e.absorb && e.absorb.grants.some(g => !MD.abilities.owned(g.ability)));
    },
    challengeBoss() {
      if (!C.bossAvailable()) return false;
      C.spawn(C.zone().boss);
      return true;
    },
    selectZone(i) {
      const p = C.progress();
      if (i < 0 || i > p.maxZone || i >= C.realm().zones.length) return false;
      MD.state.realm.zone = i;
      rt.fight = null; rt.phase = 'resting'; rt.timer = 0.5; rt.consecutiveDefeats = 0;
      clog('Moved to ' + C.zone().name + '.', 'info');
      MD.bus.emit('zone:changed');
      return true;
    },

    /* ---------- Damage ---------- */
    hitEnemy(mult, element, opts) {
      const en = rt.fight.enemy, s = MD.stats.get(); opts = opts || {};
      if (opts.canMiss) {
        const ev = Math.max(0, (en.def.traits.evasion || 0) - s.accuracy);
        if (ev > 0 && N.chance(ev)) { clog(en.name + ' evaded your attack.', 'miss'); return 0; }
      }
      const raw = s.atk * mult; if (raw <= 0) return 0;
      const armor = en.armor * (has(en.statuses, 'armorBreak') ? 0.5 : 1) * (1 - (opts.pierce || 0));
      let dmg = raw * raw / (raw + armor);
      const aff = en.def.affinity[element]; dmg *= (aff == null ? 1 : aff);
      const crit = N.chance(s.crit); if (crit) dmg *= s.critMult;
      dmg *= N.rand(0.9, 1.1);
      if (MD.sage.analysis(en.id) >= 100) dmg *= 1.1;
      C.dealEnemy(dmg, element);
      if (opts.basic && s.lifesteal > 0 && dmg > 0) C.healPlayer(dmg * s.lifesteal);
      const label = opts.name ? opts.name : 'You hit';
      clog(label + ' ' + en.name + ' for ' + MD.fmt(dmg, 1) + (crit ? ' (critical!)' : '') + (aff === 0 ? ' — immune' : aff > 1 ? ' — weak!' : aff < 1 ? ' — resisted' : '') + '.', crit ? 'crit' : 'hit');
      return dmg;
    },
    dealEnemy(dmg, element) {
      const en = rt.fight.enemy;
      en.hp -= Math.max(0, dmg);
      if (dmg > 0) en.killingElement = element;
    },
    healPlayer(v) {
      const p = MD.state.player, max = MD.stats.get().maxHp;
      p.hp = Math.min(max, p.hp + Math.max(0, v));
    },
    enemyAttack(mult, label) {
      const en = rt.fight.enemy, s = MD.stats.get(), p = MD.state.player;
      const evade = rt.playerStatuses.find(x => x.id === 'evade');
      if (evade) {
        rt.playerStatuses.splice(rt.playerStatuses.indexOf(evade), 1);
        clog('You slipped past ' + (label || en.name + '\'s attack') + '!', 'good');
        if (MD.abilities.owned('shadowMotion')) MD.abilities.gainMastery('shadowMotion', mult > 1 ? 3 : 1);
        return 0;
      }
      let raw = en.atk * mult;
      if (has(en.statuses, 'weaken')) raw *= 0.7;
      else if (en.enraged) raw *= en.def.traits.enrage.atkMult;
      const res = s.resist[en.def.element] || 0;
      const dmg = raw * raw / (raw + s.def) * (1 - res) * N.rand(0.9, 1.1);
      p.hp -= dmg;
      clog((label ? en.name + ' unleashes ' + label : en.name + ' hits you') + ' for ' + MD.fmt(dmg, 1) + '.', label ? 'danger' : 'hurt');
      const oh = en.def.traits.onHit;
      if (oh && N.chance(oh.chance)) {
        addStatus(rt.playerStatuses, oh.status, oh.dur, oh.power, en.atk);
        clog('You are afflicted with ' + MD.data.statuses[oh.status].name + '.', 'hurt');
      }
      return dmg;
    },

    /* ---------- Abilities ---------- */
    canCast(id) {
      const d = MD.data.abilities[id];
      if (!d || !d.active || !MD.abilities.owned(id)) return false;
      if (rt.phase !== 'fighting' || !rt.fight) return false;
      if ((rt.cooldowns[id] || 0) > 0) return false;
      if (has(rt.playerStatuses, 'stun')) return false;
      return MD.state.player.mana + 1e-9 >= d.active.cost;
    },
    cast(id, manual) {
      if (!C.canCast(id) || MD.state.loadout.indexOf(id) < 0) return false;
      const d = MD.data.abilities[id], act = d.active, info = MD.abilities.activeInfo(id), en = rt.fight.enemy, s = MD.stats.get();
      MD.resources.spendMana(act.cost);
      rt.cooldowns[id] = info.cooldown;
      MD.state.abilities[id].uses++;
      MD.abilities.gainMastery(id, manual ? 2 : 1); // active play: manual casts train mastery twice as fast

      if (act.kind === 'damage' && act.mult > 0) C.hitEnemy(info.mult, act.element, { pierce: act.pierce, name: d.name + ' hits' });
      else clog('You use ' + d.name + '.', 'skill');
      const durScale = 1 + 0.5 * (info.power - 1);
      for (const sx of act.statuses || []) {
        if (sx.id === 'stun' && en.charging) {
          clog(d.name + ' interrupted ' + en.charging.name + '!', 'good');
          en.charging = null; en.timer = 0;
          MD.abilities.gainMastery(id, 3);
        }
        const affEl = sx.id === 'poison' ? 'poison' : sx.id === 'burn' ? 'fire' : null;
        if (affEl && en.def.affinity[affEl] === 0) { clog(en.name + ' is immune to ' + MD.data.statuses[sx.id].name + '.', 'miss'); continue; }
        addStatus(en.statuses, sx.id, sx.dur * durScale, (sx.power || 0) * info.power, s.atk);
        if (sx.id === 'weaken' && en.enraged) clog(en.name + '\'s frenzy is suppressed.', 'good');
      }
      for (const sx of act.selfStatuses || []) addStatus(rt.playerStatuses, sx.id, sx.dur * durScale, 0, 0);
      MD.bus.emit('combat:cast', { id });
      return true;
    },
    focus() {
      if (rt.phase !== 'fighting' || rt.focusCd > 0) return false;
      if (!MD.resources.spendMana(MD.sage.FOCUS_COST)) return false;
      rt.focusCd = MD.sage.FOCUS_CD;
      const g = MD.sage.analyze(rt.fight.enemy.id, MD.sage.FOCUS_AMOUNT);
      MD.state.abilities.greatSage.uses++;
      clog('Great Sage focuses on ' + rt.fight.enemy.name + ' (+' + g.toFixed(1) + '% analysis).', 'sage');
      return true;
    },

    /** Great Sage's auto-cast decision for one ability. */
    shouldAutoCast(id) {
      const st = MD.state, d = MD.data.abilities[id], act = d.active, en = rt.fight.enemy;
      if (en.def.atk === 0 && en.def.interval === 0) return false; // never waste mana on objects
      const tags = act.tags || [], predict = MD.sage.has('prediction');
      // keep mana for absorbing this target
      if (st.predator.autoAbsorb && en.def.absorb && MD.predator.eligibility(en.id, null).reasons.filter(r => r.indexOf('finished') < 0).length === 0) {
        if (st.player.mana - act.cost < MD.predator.manaCost(en.id)) return false;
      }
      if (tags.indexOf('interrupt') >= 0 || tags.indexOf('dodge') >= 0) {
        if (!predict) return true;
        if (!en.charging) return false;
        if (tags.indexOf('dodge') >= 0) return en.charging.t < 1.2 && !has(rt.playerStatuses, 'evade');
        return true;
      }
      if (act.element && en.def.affinity[act.element] === 0 && MD.sage.tier(en.id) >= 2) return false;
      for (const sx of act.statuses || []) if (sx.id !== 'stun' && has(en.statuses, sx.id) && act.mult === 0) return false;
      if (predict && en.def.traits.reform && en.def.traits.reform.element === act.element) {
        const info = MD.abilities.activeInfo(id), s = MD.stats.get();
        const raw = s.atk * info.mult, est = raw * raw / (raw + en.armor) * (en.def.affinity[act.element] || 1) * 0.9;
        if (en.hp / en.maxHp > 0.5) return true;        // early: use for damage
        return en.hp <= est;                             // late: hold for the finishing blow
      }
      return true;
    },

    /* ---------- Simulation step ---------- */
    step(dt) {
      const s = MD.stats.get(), p = MD.state.player;
      for (const id in rt.cooldowns) rt.cooldowns[id] = Math.max(0, rt.cooldowns[id] - dt);
      rt.focusCd = Math.max(0, rt.focusCd - dt);
      rt.potionCd = Math.max(0, rt.potionCd - dt);
      rt.bossRetry = Math.max(0, rt.bossRetry - dt);
      rt.advanceHold = Math.max(0, rt.advanceHold - dt);
      if (p.hp > s.maxHp) p.hp = s.maxHp;

      if (rt.phase === 'resting') {
        C.healPlayer(s.maxHp * 0.12 * dt);
        rt.timer -= dt;
        if (rt.timer <= 0) C.nextEncounter();
        return;
      }
      if (rt.phase === 'recovering') {
        C.healPlayer(s.maxHp / RECOVER_TIME * dt);
        rt.timer -= dt;
        if (rt.timer <= 0) { p.hp = s.maxHp; rt.phase = 'resting'; rt.timer = 0.3; }
        return;
      }
      if (rt.phase !== 'fighting' || !rt.fight) { rt.phase = 'resting'; rt.timer = 0.5; return; }
      C.fightStep(dt, s, p);
    },

    fightStep(dt, s, p) {
      const f = rt.fight, en = f.enemy, tr = en.def.traits;
      f.elapsed += dt;

      // Player statuses
      for (let i = rt.playerStatuses.length - 1; i >= 0; i--) {
        const x = rt.playerStatuses[i];
        if (x.id === 'poison' || x.id === 'burn') {
          const res = s.resist[x.id === 'burn' ? 'fire' : 'poison'] || 0;
          p.hp -= x.power * x.srcAtk * dt * (1 - res);
        }
        x.t -= dt; if (x.t <= 0) rt.playerStatuses.splice(i, 1);
      }
      // Player regen + aura
      C.healPlayer((s.regen + s.regenPct * s.maxHp) * dt);
      if (tr.aura) p.hp -= en.atk * tr.aura.dps * dt * (1 - (s.resist[tr.aura.element] || 0));

      // Enemy statuses
      for (let i = en.statuses.length - 1; i >= 0; i--) {
        const x = en.statuses[i];
        if (x.id === 'poison' || x.id === 'burn') {
          const el = x.id === 'burn' ? 'fire' : 'poison', aff = en.def.affinity[el];
          C.dealEnemy(x.power * x.srcAtk * dt * (aff == null ? 1 : aff), el);
        }
        x.t -= dt; if (x.t <= 0) en.statuses.splice(i, 1);
      }
      if (tr.regen) en.hp = Math.min(en.maxHp, en.hp + en.maxHp * tr.regen * dt);

      // Potion
      if (p.hp < s.maxHp * 0.3 && rt.potionCd <= 0 && MD.sage.has('potion') && MD.resources.spendItem('fullPotion', 1)) {
        C.healPlayer(s.maxHp * 0.6); rt.potionCd = POTION_CD;
        clog('You drink a Full Potion.', 'good');
      }

      // Auto-cast
      if (MD.sage.has('autocast')) {
        for (const id of MD.state.loadout) {
          if (id && MD.state.autoCast[id] && C.canCast(id) && C.shouldAutoCast(id)) C.cast(id, false);
          if (en.hp <= 0) break;
        }
      }

      // Player basic attack
      if (!has(rt.playerStatuses, 'stun') && en.hp > 0) {
        rt.pTimer += dt;
        if (rt.pTimer >= s.interval) { rt.pTimer -= s.interval; C.hitEnemy(1, 'physical', { basic: true, canMiss: true }); }
      }

      // Enemy action
      if (en.def.interval > 0 && en.hp > 0 && !has(en.statuses, 'stun')) {
        let speed = has(en.statuses, 'slow') ? 1 / 1.6 : 1;
        if (en.enraged && !has(en.statuses, 'weaken')) speed *= tr.enrage.speedMult;
        if (en.charging) {
          en.charging.t -= dt * speed;
          if (en.charging.t <= 0) { const c = en.charging; en.charging = null; C.enemyAttack(c.mult, c.name); }
        } else {
          en.timer += dt * speed;
          if (en.timer >= en.def.interval) {
            en.timer -= en.def.interval; en.attacks++;
            if (tr.charge && en.attacks % tr.charge.every === 0) {
              en.charging = { name: tr.charge.name, t: tr.charge.windup, total: tr.charge.windup, mult: tr.charge.mult };
              clog('⚠ ' + en.name + ' is charging ' + tr.charge.name + '!', 'danger');
              MD.bus.emit('combat:telegraph', { name: tr.charge.name });
            } else C.enemyAttack(1);
          }
        }
      }
      // Enrage
      if (tr.enrage && !en.enraged && en.hp > 0 && en.hp / en.maxHp < tr.enrage.below) {
        en.enraged = true;
        clog(en.name + ' is enraged!' + (has(en.statuses, 'weaken') ? ' (suppressed while weakened)' : ''), 'danger');
      }

      // Resolution — enemy death checked first
      if (en.hp <= 0) {
        if (tr.reform && en.killingElement !== tr.reform.element && en.reforms < tr.reform.times) {
          en.reforms++; en.hp = en.maxHp * tr.reform.hpPct;
          clog(en.name + ' reforms from the flames! (' + en.reforms + '/' + tr.reform.times + ') Finish it with ' + MD.data.elements[tr.reform.element].name + '.', 'danger');
          return;
        }
        C.victory();
      } else if (p.hp <= 0) C.defeat();
    },

    victory() {
      const st = MD.state, en = rt.fight.enemy, d = en.def, mult = rt.fight.zoneMult, s = MD.stats.get();
      const zi = st.realm.zone, z = C.zone(), prog = C.progress();
      const ess = MD.resources.add('essence', d.essence * mult * (1 + s.essencePct));
      MD.resources.addXp(d.xp * mult);
      st.stats.kills++; st.stats.killsBy[d.id] = (st.stats.killsBy[d.id] || 0) + 1;
      MD.sage.analyze(d.id, d.analysisRate);
      for (const id in st.abilities) if (MD.data.abilities[id].passive) MD.abilities.gainMastery(id, 1);
      clog('Defeated ' + d.name + '. +' + MD.fmt(ess, 1) + ' Essence.', 'victory');

      if (d.boss) {
        if (!prog.bossesDefeated[zi]) {
          prog.bossesDefeated[zi] = true;
          MD.log('Boss defeated: ' + d.name + '!', 'level');
          C.unlockNext(zi);
        }
      } else {
        const before = prog.zoneKills[zi] || 0;
        prog.zoneKills[zi] = before + 1;
        if (before < z.killsToClear && prog.zoneKills[zi] >= z.killsToClear) {
          if (z.boss) MD.log(z.name + ' explored. The boss ' + MD.data.enemies[z.boss].name + ' can now be challenged.', 'level');
          else { MD.log(z.name + ' cleared!', 'level'); C.unlockNext(zi); }
        }
      }

      // Absorption
      const r = MD.predator.tryAbsorb(d.id, mult, { killingElement: en.killingElement });
      if (!r.done && r.reason !== 'off') {
        if (rt.lastAbsorbMsg[d.id] !== r.reason) { MD.log('Predator could not absorb ' + d.name + ': ' + r.reason, 'warn'); rt.lastAbsorbMsg[d.id] = r.reason; }
        clog('Absorption failed: ' + r.reason, 'miss');
      } else if (r.done) { rt.lastAbsorbMsg[d.id] = null; clog('Predator absorbed ' + d.name + '.', 'absorb'); }

      rt.consecutiveDefeats = 0;
      MD.bus.emit('combat:victory', { id: d.id, boss: !!d.boss });

      // Auto-advance
      // Only advances toward the frontier (next zone not yet cleared), so farming an older zone is left alone.
      if (C.automation() && st.combat.autoAdvance && rt.advanceHold <= 0 && C.zoneCleared(zi) && zi < prog.maxZone && !C.zoneCleared(zi + 1)) {
        C.selectZone(zi + 1);
        MD.log('Combat Routine: advancing to ' + C.zone().name + '.', 'sage');
        return;
      }
      rt.fight = null; rt.phase = 'resting'; rt.timer = REST_TIME;
    },
    unlockNext(zi) {
      const prog = C.progress(), zones = C.realm().zones;
      if (zi + 1 < zones.length && prog.maxZone < zi + 1) {
        prog.maxZone = zi + 1;
        MD.log('New zone unlocked: ' + zones[zi + 1].name + '.', 'level');
        MD.bus.emit('zone:unlocked', { zone: zi + 1 });
      } else if (zi + 1 >= zones.length) {
        MD.log(C.realm().name + ' conquered. The next realm opens in Phase 3 of development.', 'level');
      }
    },

    defeat() {
      const st = MD.state, en = rt.fight.enemy;
      st.stats.deaths++;
      MD.sage.analyze(en.id, en.def.analysisRate * 0.5);
      MD.log('Defeated by ' + en.name + '. Great Sage recorded what it learned.', 'warn');
      clog('You were defeated by ' + en.name + '. Reforming…', 'danger');
      if (en.boss) rt.bossRetry = BOSS_RETRY;
      rt.consecutiveDefeats++;
      if (C.automation() && st.combat.autoAdvance && rt.consecutiveDefeats >= 3 && st.realm.zone > 0) {
        const z = st.realm.zone - 1;
        C.selectZone(z);
        rt.advanceHold = ADVANCE_HOLD;
        MD.log('Combat Routine: three defeats in a row. Retreating to ' + C.zone().name + ' to grow stronger (auto-advance paused ' + ADVANCE_HOLD / 60 + ' min).', 'sage');
      }
      rt.fight = null; rt.phase = 'recovering'; rt.timer = RECOVER_TIME; rt.playerStatuses = [];
      st.player.hp = Math.max(0, st.player.hp);
      MD.bus.emit('combat:defeat', { id: en.id });
    },

    /* ---------- Estimation (Great Sage odds, offline progress) ---------- */
    estimate(d, mult) {
      const s = MD.stats.get();
      const hp = d.hp * mult, atk = d.atk * mult, armor = d.def * mult;
      const pRaw = s.atk;
      const affPhys = d.affinity.physical == null ? 1 : d.affinity.physical;
      const hitChance = 1 - Math.max(0, (d.traits.evasion || 0) - s.accuracy);
      let pDps = pRaw * pRaw / (pRaw + armor) * affPhys * (1 + s.crit * (s.critMult - 1)) * hitChance / s.interval;
      // Equipped damage abilities, assuming they are cast on cooldown at 70% uptime
      for (const id of MD.state.loadout) {
        if (!id) continue;
        const ad = MD.data.abilities[id], info = MD.abilities.activeInfo(id);
        if (!ad.active || ad.active.kind !== 'damage') continue;
        const raw = s.atk * info.mult, aff = d.affinity[ad.active.element] == null ? 1 : d.affinity[ad.active.element];
        pDps += 0.7 * raw * raw / (raw + armor * (1 - (ad.active.pierce || 0))) * aff / info.cooldown;
      }
      pDps -= hp * (d.traits.regen || 0);
      let eDps = 0;
      if (d.interval > 0) {
        const per = atk * atk / (atk + s.def) * (1 - (s.resist[d.element] || 0));
        const ch = d.traits.charge ? (d.traits.charge.every - 1 + d.traits.charge.mult) / d.traits.charge.every : 1;
        eDps = per * ch / d.interval;
        if (d.traits.enrage) eDps *= 1 + (d.traits.enrage.atkMult * d.traits.enrage.speedMult - 1) * d.traits.enrage.below;
      }
      if (d.traits.aura) eDps += atk * d.traits.aura.dps * (1 - (s.resist[d.traits.aura.element] || 0));
      eDps -= s.regen + s.regenPct * s.maxHp;
      const ttk = pDps > 0 ? hp / pDps : Infinity;
      const tte = eDps > 0 ? s.maxHp / eDps : Infinity;
      return { win: ttk < tte, ttk, tte, margin: tte / Math.max(ttk, 1e-6) };
    },
    /** Expected per-second gains while auto-fighting in a zone (no bosses). */
    zoneRates(zi) {
      const z = C.zone(zi), s = MD.stats.get(); let tw = 0;
      for (const e of z.pool) tw += e.w;
      let time = 0, ess = 0, xp = 0; const kills = {};
      for (const e of z.pool) {
        const d = MD.data.enemies[e.enemy], est = C.estimate(d, z.mult), w = e.w / tw;
        if (est.win) {
          time += w * (est.ttk + REST_TIME);
          ess += w * d.essence * z.mult * (1 + s.essencePct);
          xp += w * d.xp * z.mult;
          kills[d.id] = w;
        } else time += w * (Math.min(est.tte, 60) + RECOVER_TIME);
      }
      const perSec = time > 0 ? 1 / time : 0;
      const killRates = {}; for (const id in kills) killRates[id] = kills[id] * perSec;
      return { encountersPerSec: perSec, essence: ess * perSec, xp: xp * perSec, killRates };
    },

    reset() {
      rt.phase = 'resting'; rt.timer = 0.5; rt.fight = null; rt.cooldowns = {}; rt.focusCd = 0; rt.potionCd = 0;
      rt.playerStatuses = []; rt.pTimer = 0; rt.consecutiveDefeats = 0; rt.bossRetry = 0; rt.advanceHold = 0; rt.lastAbsorbMsg = {}; rt.clog = [];
    }
  };
})(window.MD);

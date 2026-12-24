/* realms.js — realm unlocking, travel and realm modifiers (Phase 3). Zones/enemies stay data-driven in data/realms.js. */
(function (MD) {
  'use strict';
  let acc = 0;
  const RM = MD.realms = {
    list() { return MD.data.realmOrder.map(id => MD.data.realms[id]); },
    unlocked(id) { return !!MD.state.realm.unlocked[id]; },
    /** Reached in any life (v1.98.0): unlocked now, or recorded in the lifetime statistics. Spoiler checks use this,
     *  so text about a realm (or its bosses) stays hidden until you have been there, and stays shown after a reincarnation. */
    reached(id) { const st = MD.state; return !!(st.realm.unlocked[id] || (st.stats.realmsReached || {})[id]); },
    /** Mark every unlocked realm as reached; old saves also count realms whose zone enemies were ever killed. */
    noteReached(backfill, st) {
      st = st || MD.state; const seen = st.stats.realmsReached || (st.stats.realmsReached = {});
      for (const id in st.realm.unlocked) if (st.realm.unlocked[id]) seen[id] = true;
      if (!backfill) return;
      const kb = st.stats.killsBy || {};
      for (const id of MD.data.realmOrder) { if (seen[id]) continue; const R = MD.data.realms[id];
        if ((R.zones || []).some(z => (z.pool || []).some(p => kb[p.enemy] > 0) || (z.boss && kb[z.boss] > 0))) seen[id] = true; }
    },
    /** A secret realm the player has not found yet: anything that belongs to it is shown as ??? (no spoilers). */
    secretHidden(id) { const r = MD.data.realms[id]; return !!(r && r.secret && !MD.state.realm.unlocked[id]); },
    /** An item a realm unlock asks for counts once it was held this life ("attuned"), so spending it later
     *  (kitchen, Spirit Resonance, crafting, Deer Crackers...) can never lock the realm again. Reset on reincarnation. */
    attuned(item) { const a = MD.state.realm.attuned; return !!(a && a[item]); },
    reqStatus(id) {
      const reqs = MD.data.realms[id].unlock || [], res = MD.evolution.checkAll(reqs);
      reqs.forEach((r, i) => { if (r.type === 'item' && !res.list[i].ok && RM.attuned(r.item)) res.list[i] = Object.assign({}, res.list[i], { ok: true, attuned: true, text: res.list[i].text + ' (found this life)' }); });
      res.ok = res.list.every(x => x.ok);
      return res;
    },
    /** Remember unlock items the player holds while their realm is still locked. */
    attune() {
      const st = MD.state.realm;
      for (const r of RM.list()) {
        if (RM.unlocked(r.id)) continue;
        for (const q of r.unlock || []) if (q.type === 'item' && !RM.attuned(q.item) && MD.resources.itemCount(q.item) >= (q.value || 1)) (st.attuned = st.attuned || {})[q.item] = true;
      }
    },
    /** Unlock any implemented realm whose requirements are met. */
    checkUnlocks() {
      RM.attune();
      for (const r of RM.list()) {
        if (!r.implemented || RM.unlocked(r.id)) continue;
        if (RM.reqStatus(r.id).ok) {
          MD.state.realm.unlocked[r.id] = true; (MD.state.stats.realmsReached || (MD.state.stats.realmsReached = {}))[r.id] = true;
          RM.ensureProgress(r.id);
          MD.log('A rift opens: the realm of ' + r.name + ' is now reachable (Realms tab).', 'level');
          MD.bus.emit('realm:unlocked', { id: r.id });
        }
      }
    },
    ensureProgress(id) {
      const p = MD.state.realm.progress;
      if (!p[id]) p[id] = { frontier: MD.data.realms[id].zones[0].id, zoneKills: {}, bossesDefeated: {}, lastZone: MD.data.realms[id].zones[0].id };
      return p[id];
    },
    travel(id) {
      const r = MD.data.realms[id];
      if (!r || !r.implemented || !RM.unlocked(id) || MD.state.realm.current === id) return false;
      if (MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) return false;
      const st = MD.state;
      RM.ensureProgress(st.realm.current).lastZone = st.realm.zone;
      const from = { realm: st.realm.current, zone: st.realm.zone };
      st.realm.current = id;
      const p = RM.ensureProgress(id);
      const li = MD.combat.zoneIndexOf(id, p.lastZone);
      st.realm.zone = li >= 0 && MD.combat.zoneOpen(li, id) ? p.lastZone : (p.frontier || MD.data.realms[id].zones[0].id);
      MD.abyss.moved(from); // Made in Abyss: leaving the Abyss is an ascent
      MD.combat.reset(true);
      MD.stats.invalidate();
      MD.log('Travelled to ' + r.name + '.', 'info');
      MD.bus.emit('zone:changed');
      return true;
    },
    has(modId) { return (MD.data.realms[MD.state.realm.current].modifiers || []).some(m => m.id === modId) || MD.between.echoHas(modId); }, // an Echo carries its world's rule

    /** KonoSuba "Fortune & Chaos": random encounter events; luck tilts them. Mutates the fresh enemy instance. */
    onSpawn(en) {
      if (!RM.has('chaos') || en.boss || en.def.raid || Math.random() > 0.12) return;
      const luck = MD.stats.get().luck, good = Math.min(0.85, 0.5 + luck * 0.01);
      if (Math.random() < good) {
        if (Math.random() < 0.5) { en.rewardMult = 3; MD.combat.clog('🎲 Jackpot! This ' + en.name + ' is carrying triple rewards.', 'crit'); }
        else { en.hp *= 0.5; MD.combat.clog('🎲 Lucky break: the ' + en.name + ' tripped and is badly hurt.', 'good'); }
      } else {
        en.maxHp *= 1.6; en.hp = en.maxHp; en.atk *= 1.2;
        MD.combat.clog('🎲 Of course it went wrong: an unusually tough ' + en.name + '.', 'danger');
      }
    },
    tick(dt) { acc += dt; if (acc < 1) return; acc = 0; RM.checkUnlocks(); MD.guild.fill(); }
  };
  // attune on pickup, before anything (kitchen, auto-buy) can spend the item in the same second
  MD.bus.on('items:changed', () => { if (MD.state && MD.state.realm) RM.attune(); });
  /* Combat rules (MD.combat.rule) of realms without a script of their own */
  { const C = MD.combat, N = MD.num, has = (l, id) => l.some(x => x.id === id);
    // Gachiakuta: only a Vital Instrument truly hurts a Trash Beast
    C.rule('hit.basic', 100, 'gachiakuta.trashBeast', h => { if (h.en.def.traits.trashBeast) h.mult *= 0.5; });
    // Mashle: snap the wand
    C.rule('hit.basic', 200, 'mashle.wandSnap', h => {
      const en = h.en;
      if (en.def.traits.wand && MD.realms.has('muscles') && !MD.tower.active() && !has(en.statuses, 'disarmed') && N.chance(MD.data.musclesConfig.wandSnap)) {
        C.addStatus(en.statuses, 'disarmed', MD.data.musclesConfig.disarm, 0, 0); C.clog('💪 You snap ' + en.name + '\'s wand in half.', 'good');
        if (N.chance(0.5)) MD.resources.addItem('brokenWand', 1);
      }
    });
    // Frieren: the release of your suppressed mana
    C.rule('hit.boost', 200, 'frieren.release', h => {
      const en = h.en, f = C.rt.fight, o = h.opts;
      if (en.def.traits.manaReader && !f.manaReleased && o.source && o.source !== 'ally' && MD.data.abilities[o.source] && MD.realms.has('manaSuppression') && !MD.tower.active()) {
        f.manaReleased = true; h.dmg *= MD.data.manaSuppression.release; C.addStatus(en.statuses, 'stun', MD.data.manaSuppression.shock, 0, 0);
        C.clog('✨ You release your suppressed mana. ' + en.name + ' realises it misjudged you — far too late.', 'crit');
      }
    });
    C.rule('attack.raw', 200, 'realm.prepared', a => { if (MD.realms.has('prepared') && MD.sage.analysis(a.en.id) < 50) a.raw *= 1.25; }); // Preparation Is Everything
    C.rule('attack.raw', 500, 'frieren.unaware', a => { if (a.en.def.traits.manaReader && !a.f.manaReleased && MD.realms.has('manaSuppression') && !MD.tower.active()) a.raw *= 1 - MD.data.manaSuppression.unaware; }); // it underestimates you
    C.rule('enemy.act', 100, 'nokotan.deerLogic', t => { if (MD.realms.has('deerLogic') && N.chance(C.DEER_LOGIC)) { C.clog(t.en.name + ' gets distracted by something more interesting.', 'miss'); return true; } });
    C.rule('spawn.start', 500, 'realms', c => { if (!C.rt.raid && !MD.tower.active()) MD.realms.onSpawn(c.en); }); // the realm's modifiers
    C.rule('spawn.ready', 100, 'eminence.ambush', () => { if (MD.realms.has('shadowGarden') && !MD.tower.active()) C.addStatus(C.rt.playerStatuses, 'ambush', 8, 0, 0); }); // The Eminence in Shadow: strike from the shadows
    C.rule('victory.start', 200, 'chainsawMan.blood', v => { if (MD.realms.has('blood') && !MD.tower.active()) C.healPlayer(v.s.maxHp * 0.1); }); // Chainsaw Man: Blood
    C.rule('defeat.start', 300, 'dragonball.zenkai', () => { // Dragon Ball: Zenkai
      const st = MD.state;
      if (C.zenkaiHere() && !MD.tower.active() && st.zenkai.stacks < MD.data.zenkaiConfig.max) { st.zenkai.stacks++; st.zenkai.best = Math.max(st.zenkai.best, st.zenkai.stacks); MD.stats.invalidate(); C.clog('💪 Zenkai! You come back stronger (' + st.zenkai.stacks + '/' + MD.data.zenkaiConfig.max + ').', 'good'); }
    });
    /* My Deer Friend Nokotan: the Deer Cracker (moved from combat.js, v1.114.8). Deer logic's odds stay MD.combat.DEER_LOGIC. */
    const NK = MD.realms.nokotan = {
      CRACKER_RESERVE: 25,
      /** An enemy with `cracker` is about to start a charged attack: offer a Deer Cracker if you carry one (zone enemies only
         while you keep more than CRACKER_RESERVE for raids and bosses). Returns true if it was calmed instead. */
      offerCracker(en) {
        const ck = en.def.traits.cracker; if (!ck) return false;
        const n = MD.resources.itemCount('deerCracker'), important = en.boss || !!C.rt.raid;
        if (n < 1 || (!important && n <= NK.CRACKER_RESERVE)) return false;
        MD.resources.spendItem('deerCracker', 1);
        C.addStatus(en.statuses, 'calmed', ck.dur, 0, 0);
        C.clog('🍘 You offer a Deer Cracker. ' + en.name + ' eats it happily and calms down (' + ck.dur + 's, ×3 damage taken). ' + (n - 1) + ' left.', 'good');
        MD.state.flags.cracker = true; MD.bus.emit('combat:cracker', { id: en.id });
        return true;
      },
      /** Noko Shikanoko (`crackerOnly`): invincible unless Calmed. True when the damage is refused (logs now and then). */
      crackerShield(en) {
        if (!en || !en.def.traits.crackerOnly || has(en.statuses, 'calmed')) return false;
        const now = C.rt.fight ? C.rt.fight.elapsed : 0;
        if (!(en.shieldLogAt > now - 4)) { en.shieldLogAt = now; C.clog('🦌 ' + en.name + ' does not even notice. Nothing hurts her — unless she is busy with a Deer Cracker.', 'miss'); }
        return true;
      },
      /** Serious Punch on a Calmed Nokotan: the punch shatters her Deer Cracker. She takes nothing, and she is MAD. */
      crackerBreak(id) {
        const en = C.rt.fight && C.rt.fight.enemy;
        if (id !== 'seriousPunch' || !en || !en.def.traits.crackerOnly || !has(en.statuses, 'calmed')) return false;
        en.statuses = en.statuses.filter(x => x.id !== 'calmed'); en.charging = null;
        C.clog('👊 SERIOUS PUNCH — and it smashes the Deer Cracker right out of ' + en.name + '\'s hands.', 'crit');
        C.clog('🦌 ' + en.name + ' stares at the crumbs. She is MAD. You do not survive the next second. (She does not have a scratch.)', 'danger');
        MD.state.flags.crackerBroken = true;
        MD.state.player.hp = 0; C.defeat('Noko Shikanoko (you broke her Deer Cracker)');
        return true;
      },
    };
    C.rule('charge.offer', 100, 'nokotan.cracker', t => NK.offerCracker(t.en)); // a Deer Cracker instead of a charged attack
    C.rule('deal.guard', 100, 'nokotan.unharmed', c => NK.crackerShield(c.en)); // Noko Shikanoko: invincible unless Calmed
    C.rule('step.resolve', 100, 'nokotan.unharmed', t => { const en = t.en; if (en.def.traits.crackerOnly) { if (has(en.statuses, 'calmed')) en.safeHp = en.hp; else if (en.safeHp != null && en.hp < en.safeHp) { en.hp = en.safeHp; NK.crackerShield(en); } else en.safeHp = en.hp; } });
    C.rule('cast.blocked', 200, 'nokotan.crackerBreak', c => NK.crackerBreak(c.id)); // Serious Punch on a Calmed Nokotan
    // My Deer Friend Nokotan: a Calmed deer takes ×3 (munching a Deer Cracker); deer logic
    C.rule('hit.damage', 600, 'nokotan.calmed', h => { if (has(h.en.statuses, 'calmed')) h.dmg *= 3; });
    C.rule('hit.damage', 1200, 'nokotan.deerLogic', h => { if (MD.realms.has('deerLogic') && N.chance(C.DEER_LOGIC)) { h.dmg *= 3; C.clog('Deer logic.', 'crit'); } });
  }
})(window.MD);

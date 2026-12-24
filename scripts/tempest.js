/* tempest.js — the town of Tempest and its named allies (Phase 4c).
   state.tempest = { buildings:{ [id]: level }, allies:{ [id]: { kills, evo, sleepUntil } }, party:[allyId], posts:{ [buildingId]: allyId }, potionT }
   Named allies either fight in your party (aura + an assist skill on its own cooldown, in every fight including raids,
   dungeons and the Tower) or are posted to a building (its effect ×1.5 for their specialty, ×1.2 elsewhere).
   Harvest Festival (v1.64.0): as a True Demon Lord you can evolve allies (tempestConfig.evo, data.allyEvolutions): they sleep
   for a few hours (inactive: no aura, assist or post), then come back stronger with a higher level cap. */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.tempestConfig;

  const TP = MD.tempest = {
    st() { return MD.state.tempest; },
    unlocked() { return MD.evolution.checkAll(CFG().unlock).ok; },

    /* ---------- Buildings ---------- */
    level(id) { return TP.st().buildings[id] || 0; },
    cost(id) {
      const b = MD.data.buildings[id], l = TP.level(id), c = { essence: Math.ceil(b.cost.essence * Math.pow(b.cost.growth, l)) };
      for (const k in b.cost.mats) c[k] = b.cost.mats[k] * (l + 1);
      return c;
    },
    canBuild(id) {
      const b = MD.data.buildings[id]; if (!b || !TP.unlocked() || TP.level(id) >= b.max || !TP.buildingOpen(id)) return false;
      const c = TP.cost(id);
      for (const k in c) { if (k === 'essence') { if (!MD.resources.canAfford(k, c[k])) return false; } else if (MD.resources.itemCount(k) < c[k]) return false; }
      return true;
    },
    build(id) {
      if (!TP.canBuild(id)) return false;
      const c = TP.cost(id);
      for (const k in c) { if (k === 'essence') MD.resources.spend(k, c[k]); else MD.resources.spendItem(k, c[k]); }
      TP.st().buildings[id] = TP.level(id) + 1;
      MD.log(MD.data.buildings[id].name + ' upgraded to level ' + TP.level(id) + '.', 'level');
      MD.stats.invalidate(); MD.bus.emit('tempest:changed');
      return true;
    },
    /** A building with `req` (e.g. the Labyrinth Gate) can only be built once they are met. */
    buildingOpen(id) { const b = MD.data.buildings[id]; return !b.req || MD.evolution.checkAll(b.req).ok; },
    /** Multiplier from the ally posted at a building. */
    postMult(id) { const a = TP.st().posts[id]; if (!a || !TP.active(a)) return 1; return MD.data.allies[a].post === id ? CFG().postSpecialty : CFG().postOther; },
    buildingMods() {
      const out = {};
      for (const id in MD.data.buildings) {
        const l = TP.level(id); if (!l) continue;
        const m = MD.data.buildings[id].effect(l), f = TP.postMult(id);
        for (const k in m) out[k] = (out[k] || 0) + m[k] * f;
      }
      return out;
    },
    population() { let p = 0; for (const id in MD.data.buildings) p += TP.level(id) * 40; return p + Object.keys(TP.st().allies).length * 100; },

    /* ---------- Allies ---------- */
    named(id) { return !!TP.st().allies[id]; },
    canName(id) { const a = MD.data.allies[id]; return !!a && TP.unlocked() && !TP.named(id) && MD.evolution.checkAll(a.req).ok && MD.resources.canAfford('essence', a.cost); },
    name(id) {
      if (!TP.canName(id)) return false;
      const a = MD.data.allies[id];
      MD.resources.spend('essence', a.cost);
      TP.st().allies[id] = { kills: 0 };
      if (TP.st().party.length < TP.partySize()) TP.st().party.push(id);
      MD.log('You name ' + a.name + '. The flood of magicules transforms them: ' + a.title + '.', 'level');
      MD.stats.invalidate(); MD.bus.emit('tempest:changed');
      return true;
    },
    allyLevel(id) { const a = TP.st().allies[id]; return a ? Math.min(TP.maxLevel(id), 1 + Math.floor(Math.sqrt(a.kills / 8))) : 0; },
    maxLevel(id) { return TP.evolved(id) ? CFG().evo.maxLevel : CFG().allyMaxLevel; },

    /* ---------- Harvest Festival: ally evolutions ---------- */
    evolved(id) { const a = TP.st().allies[id]; return !!(a && a.evo); },
    /** Asleep in the evolution sleep right now? */
    sleeping(id, now) { const a = TP.st().allies[id]; return !!(a && a.sleepUntil && (now == null ? Date.now() : now) < a.sleepUntil); },
    /** Named and awake: aura, assist and posts count. */
    active(id) { return TP.named(id) && !TP.sleeping(id); },
    evoDef(id) { return MD.data.allyEvolutions[id] || null; },
    evoCost(id) { const E = CFG().evo, a = MD.data.allies[id]; return { essence: Math.max(E.minCost, a.cost * E.costMult), falmuthInsignia: E.insignia }; },
    /** Why an ally cannot evolve yet (empty = ready). */
    evoWhy(id) {
      const E = CFG().evo, out = [];
      if (!TP.evoDef(id)) return ['does not evolve'];
      if (!TP.named(id)) out.push('name them first');
      if (TP.evolved(id)) return ['already evolved'];
      if (!MD.evolution.checkAll(E.req).ok) out.push('become a True Demon Lord');
      if (TP.named(id) && TP.allyLevel(id) < E.minLevel) out.push('ally level ' + E.minLevel + ' (now ' + TP.allyLevel(id) + ')');
      return out;
    },
    canEvolve(id) { return !TP.evoWhy(id).length && TP.afford(TP.evoCost(id)); },
    afford(c) { for (const k in c) { if (k === 'essence') { if (!MD.resources.canAfford(k, c[k])) return false; } else if (MD.resources.itemCount(k) < c[k]) return false; } return true; },
    /** Allies that could evolve now (requirements met, cost not checked). */
    evoReady() { return Object.keys(MD.data.allyEvolutions).filter(id => !TP.evoWhy(id).length); },
    /** Cost of evolving every ready ally at once. */
    festivalCost(ids) { const c = {}; for (const id of ids || TP.evoReady()) { const e = TP.evoCost(id); for (const k in e) c[k] = (c[k] || 0) + e[k]; } return c; },
    /** Evolve allies (one id or a list = one festival). They leave the party and their posts and fall asleep. */
    evolve(ids, now) {
      ids = [].concat(ids).filter(id => !TP.evoWhy(id).length);
      if (!ids.length) return false;
      const c = TP.festivalCost(ids); if (!TP.afford(c)) return false;
      for (const k in c) { if (k === 'essence') MD.resources.spend(k, c[k]); else MD.resources.spendItem(k, c[k]); }
      const until = (now == null ? Date.now() : now) + CFG().evo.sleepH * 3600000;
      for (const id of ids) { const a = TP.st().allies[id]; a.evo = 1; a.sleepUntil = until; TP.leave(id); const p = TP.postOf(id); if (p) delete TP.st().posts[p]; }
      TP.st().festivals = (TP.st().festivals || 0) + 1;
      MD.log('🌾 Harvest Festival! ' + ids.map(id => MD.data.allies[id].name).join(', ') + (ids.length > 1 ? ' fall' : ' falls') + ' into the evolution sleep (' + CFG().evo.sleepH + 'h).', 'level');
      MD.stats.invalidate(); MD.bus.emit('tempest:changed');
      return true;
    },
    /** Wake allies whose sleep has ended (game loop and offline). */
    wake(now) {
      const t = now == null ? Date.now() : now; let any = false; const woke = [];
      for (const id in TP.st().allies) { const a = TP.st().allies[id]; if (a.sleepUntil && t >= a.sleepUntil) { a.sleepUntil = 0; any = true; woke.push(MD.data.allies[id].name); const e = TP.evoDef(id); MD.log('🌅 ' + MD.data.allies[id].name + ' wakes from the evolution sleep' + (e ? ': ' + e.title : '') + '!', 'level'); } }
      if (any) { MD.stats.invalidate(); MD.bus.emit('tempest:changed'); MD.bus.emit('tempest:woke', { names: woke.join(', ') }); }
      return any;
    },
    /** Aura and assist factors for an evolved ally. */
    auraF(id) { return TP.evolved(id) ? CFG().evo.aura : 1; },
    assistF(id) { return TP.evolved(id) ? CFG().evo.assist : 1; },
    cdOf(id) { return MD.data.allies[id].assist.cd * (TP.evolved(id) ? CFG().evo.cd : 1) * (1 - (MD.state ? MD.stats.get().allyCdPct || 0 : 0)); }, // Commander keystone
    titleOf(id) { const e = TP.evolved(id) && !TP.sleeping(id) && TP.evoDef(id); return e ? e.title : MD.data.allies[id].title; },
    assistName(id) { const e = TP.evolved(id) && TP.evoDef(id); return e ? e.assist : MD.data.allies[id].assist.name; },
    allyPower(id) { return 1 + 0.06 * (TP.allyLevel(id) - 1); },
    partySize() { return CFG().partyBase + (TP.level('council') >= CFG().councilSlotLevel ? 1 : 0); },
    inParty(id) { return TP.st().party.indexOf(id) >= 0; },
    postOf(id) { const p = TP.st().posts; for (const b in p) if (p[b] === id) return b; return null; },
    join(id) {
      if (!TP.named(id) || TP.sleeping(id) || TP.inParty(id) || TP.st().party.length >= TP.partySize()) return false;
      const post = TP.postOf(id); if (post) delete TP.st().posts[post];
      TP.st().party.push(id); MD.stats.invalidate(); MD.bus.emit('tempest:changed'); return true;
    },
    leave(id) { const p = TP.st().party, i = p.indexOf(id); if (i < 0) return false; p.splice(i, 1); MD.stats.invalidate(); MD.bus.emit('tempest:changed'); return true; },
    /** Post an ally to a building (taking them out of the party); allyId null clears the post. */
    post(buildingId, allyId) {
      if (!MD.data.buildings[buildingId]) return false;
      const posts = TP.st().posts;
      if (!allyId) { delete posts[buildingId]; MD.stats.invalidate(); MD.bus.emit('tempest:changed'); return true; }
      if (!TP.named(allyId) || TP.sleeping(allyId)) return false;
      TP.leave(allyId);
      const prev = TP.postOf(allyId); if (prev) delete posts[prev];
      posts[buildingId] = allyId;
      MD.stats.invalidate(); MD.bus.emit('tempest:changed');
      return true;
    },
    auraMods() {
      const out = {};
      for (const id of TP.st().party) {
        const a = MD.data.allies[id]; if (!a || !TP.active(id)) continue;
        const f = TP.allyPower(id) * TP.auraF(id);
        for (const k in a.aura) out[k] = (out[k] || 0) + a.aura[k] * f;
      }
      return out;
    },
    /** Everything Tempest adds to your stats (read by stats.js). */
    mods() { const out = TP.buildingMods(), au = TP.auraMods(); for (const k in au) out[k] = (out[k] || 0) + au[k]; return out; },

    /* ---------- Combat: assist skills ---------- */
    cds: {},
    /** Called every combat step while fighting. */
    combatTick(dt, en) {
      const st = TP.st(), C = MD.combat, s = MD.stats.get();
      for (const id of st.party) {
        const a = MD.data.allies[id]; if (!a || !TP.active(id)) continue;
        const cd = TP.cdOf(id), nm = TP.assistName(id);
        TP.cds[id] = (TP.cds[id] == null ? (s.vanguard ? 0 : cd * 0.5) : TP.cds[id]) - dt; // Commander: Vanguard
        if (TP.cds[id] > 0 || en.hp <= 0) continue;
        TP.cds[id] = cd;
        const as = a.assist, pw = TP.allyPower(id) * TP.assistF(id);
        if (as.mult) C.hitEnemy(as.mult * pw, as.element || 'physical', { pierce: as.pierce || 0, name: a.name + ' — ' + nm + ' hits', source: 'ally', meter: a.name });
        for (const sx of as.statuses || []) {
          if (en.def.traits.unstoppable && (sx.id === 'stun' || sx.id === 'slow' || sx.id === 'timeStop')) continue;
          if (sx.id === 'stun' && en.charging) { C.clog(a.name + ' interrupts ' + en.charging.name + '!', 'good'); en.charging = null; en.timer = 0; }
          C.addEnemyStatus(sx.id, sx.dur * (1 + 0.5 * (TP.allyPower(id) - 1)));
        }
        if (as.heal) { C.healPlayer(s.maxHp * as.heal * pw); C.clog(a.name + ' — ' + nm + ': you recover ' + MD.fmtPct(as.heal * pw) + ' HP.', 'good'); }
        if (as.cleanse) C.rt.playerStatuses = C.rt.playerStatuses.filter(x => ['poison', 'burn', 'fear', 'swallowed', 'curseMark'].indexOf(x.id) < 0);
        if (as.evade) { C.addPlayerStatus('evade', 6); C.clog(a.name + ' — ' + nm + ': the next attack will be blocked.', 'good'); }
        if (!as.mult) MD.bus.emit('tempest:assist', { id });
      }
    },
    /** Party kills train your allies. */
    onKill() { for (const id of TP.st().party) if (TP.active(id)) TP.st().allies[id].kills++; },
    /** Expected assist damage per second (Great Sage's odds model). */
    assistDps(enemyAffinity) {
      let mult = 0;
      for (const id of TP.st().party) { const a = MD.data.allies[id]; if (!a || !TP.active(id) || !a.assist.mult) continue; const aff = enemyAffinity[a.assist.element || 'physical']; mult += a.assist.mult * TP.allyPower(id) * TP.assistF(id) * (aff == null ? 1 : aff) / TP.cdOf(id); }
      return mult;
    },

    /* ---------- Greenhouse ---------- */
    tick(dt) {
      if (MD.state && TP.st().allies) TP.wake();
      const l = TP.level('greenhouse'); if (!l || !TP.unlocked()) return;
      const st = TP.st(), every = 600 / l / TP.postMult('greenhouse');
      st.potionT = (st.potionT || 0) + dt;
      while (st.potionT >= every) {
        st.potionT -= every;
        if (MD.resources.itemCount('fullPotion') < MD.resources.POTION_MAX) MD.resources.addItem('fullPotion', 1);
        else { st.potionT = 0; break; }
      }
    }
  };
  // Commander: Vanguard — every party ally opens a fight with their assist
  MD.bus.on('combat:spawn', () => { if (MD.state && MD.stats.get().vanguard) for (const id of MD.state.tempest.party) MD.tempest.cds[id] = 0; });
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.kill', 100, 'tempest', () => MD.tempest.onKill());
  MD.combat.rule('step.allies', 200, 'tempest', t => { if (t.en.hp > 0) MD.tempest.combatTick(t.dt, t.en); }); // named allies' assist skills
})(window.MD);

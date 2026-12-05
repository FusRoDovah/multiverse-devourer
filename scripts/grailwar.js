/* grailwar.js — the Holy Grail War Tournament (Fate).
   state.grailWar = { run: null | { period, opponents:[masterId×3], round, wave }, titles, matches, best }
   The bracket (you + 7 Masters) is fixed for each `rotateHours` period, so reloading cannot reroll it. Your path is three
   matches; each match is the opponent's three Servants in a row (two supporters, then the ace). HP carries within a match,
   you are fully healed between matches. Winning the final wins the headliner's ace Servant (tournament-exclusive); the
   first title also brings Jeanne d'Arc. Live play only: an interrupted fight restarts. */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.grailWarConfig;
  // small deterministic RNG (mulberry32)
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const GW = MD.grailWar = {
    st() { return MD.state.grailWar; },
    run() { return MD.state.grailWar.run; },
    active() { return !!(MD.state && MD.state.grailWar && MD.state.grailWar.run); },
    unlocked() { return MD.realms.unlocked('fate') && MD.evolution.checkAll(CFG().unlock).ok; },
    canEnter() { return GW.unlocked() && !GW.active() && !MD.raids.active() && !MD.dungeons.active() && !MD.tower.active(); },

    /* ---------- The bracket ---------- */
    period(now) { return Math.floor((now || Date.now()) / (CFG().rotateHours * 3600 * 1000)); },
    nextRotation() { return (GW.period() + 1) * CFG().rotateHours * 3600 * 1000; },
    /** { headliner, seeds:[8 entries, 'you' first], path:[3 master ids you meet] } for a period. */
    bracket(period) {
      const P = period == null ? GW.period() : period, M = MD.data.grailMasters, ids = Object.keys(M).sort(), rr = MD.state.grailWar.reroll, n = rr && rr.period === P ? rr.n : 0, r = rng(P * 7919 + 17 + n * 104729);
      // The headliner prefers an ace you do not own yet, so the rotation keeps offering new Servants
      const fresh = ids.filter(id => !MD.abilities.owned(M[id].ace)), pool = fresh.length ? fresh : ids;
      const headliner = pool[(P + n * 3) % pool.length];
      const rest = ids.filter(id => id !== headliner);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      const six = rest.slice(0, 6);
      // Slots: [you, A] [B, C] | [D, E] [F, headliner]; you meet A, then B or C, then the headliner
      const seeds = ['you', six[0], six[1], six[2], six[3], six[4], six[5], headliner];
      const sf = r() < 0.5 ? six[1] : six[2];
      return { period: P, headliner, seeds, path: [six[0], sf, headliner] };
    },
    /** The three Servants (enemy ids) a Master fields: two supporters, then the ace. */
    team(masterId) { const m = MD.data.grailMasters[masterId]; return m.team.concat([m.enemy]); },
    prize(period) { const b = GW.bracket(period); return MD.data.grailMasters[b.headliner].ace; },

    /* ---------- A tournament run ---------- */
    enter() {
      if (!GW.canEnter()) return false;
      const st = MD.state;
      if (st.realm.current !== 'fate' && !MD.realms.travel('fate')) return false;
      const b = GW.bracket();
      GW.st().run = { period: b.period, opponents: b.path, round: 0, wave: 0 };
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 1;
      MD.log('THE HOLY GRAIL WAR BEGINS. Quarterfinal against ' + MD.data.grailMasters[b.path[0]].name + '.', 'boss');
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
      return true;
    },
    current() {
      const run = GW.run(); if (!run) return null;
      const m = run.opponents[run.round], team = GW.team(m), enemy = team[run.wave];
      return { master: m, enemy, mult: CFG().mult[run.round] * (run.wave === 2 ? 1.1 : 1), round: run.round, wave: run.wave };
    },
    spawnPending() {
      const c = GW.current(); if (!c) return;
      const C = MD.combat;
      C.spawn(c.enemy, c.mult);
      const en = C.rt.fight.enemy;
      if (c.wave === 2) en.boss = true;
      C.clog('GRAIL WAR ' + CFG().rounds[c.round] + ' — ' + MD.data.grailMasters[c.master].name + '\'s ' + (c.wave === 2 ? 'ace' : 'Servant ' + (c.wave + 1)) + ': ' + en.name, 'boss');
    },
    onVictory() {
      const run = GW.run(), st = GW.st(), C = MD.combat, cfg = CFG(); if (!run) return;
      run.wave++;
      if (run.wave < 3) { C.rt.fight = null; C.rt.phase = 'resting'; C.rt.timer = 1.2; MD.bus.emit('grailwar:changed'); return; }
      // match won
      const m = run.opponents[run.round], ace = MD.data.enemies[MD.data.grailMasters[m].enemy];
      st.matches++;
      MD.resources.addItem('grailShard', cfg.shards[run.round]);
      MD.resources.add('essence', ace.essence * cfg.mult[run.round] * cfg.essenceMult);
      MD.log('Victory over ' + MD.data.grailMasters[m].name + ' (' + cfg.rounds[run.round] + '): +' + cfg.shards[run.round] + ' Grail Shards.', 'level');
      run.round++; run.wave = 0;
      st.best = Math.max(st.best, run.round);
      if (run.round >= 3) { GW.win(m); return; }
      const s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; // full heal between matches
      C.rt.fight = null; C.rt.phase = 'resting'; C.rt.timer = 2;
      MD.log(cfg.rounds[run.round] + ' next: ' + MD.data.grailMasters[run.opponents[run.round]].name + '.', 'boss');
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
    },
    win(finalMaster) {
      const st = GW.st(), cfg = CFG(), ace = MD.data.grailMasters[finalMaster].ace, gained = [];
      st.titles++;
      if (!MD.abilities.owned(ace)) { MD.abilities.acquire(ace, 'tournament'); gained.push(MD.data.abilities[ace].name); }
      else { MD.resources.addItem('grailShard', cfg.repeatShards); }
      if (!MD.abilities.owned(cfg.champion)) { MD.abilities.acquire(cfg.champion, 'tournament'); gained.push(MD.data.abilities[cfg.champion].name); }
      MD.evolution.claim('grailwar:first', 5, 'First Holy Grail War title');
      MD.state.fate.seals = MD.data.fateConfig.seals;
      MD.log('🏆 You win the Holy Grail War!' + (gained.length ? ' New Servant: ' + gained.join(' and ') + '.' : ' (+' + cfg.repeatShards + ' Grail Shards)') + ' Command Seals restored.', 'level');
      GW.st().run = null;
      MD.combat.reset(true); MD.stats.invalidate();
      MD.bus.emit('grailwar:won', { master: finalMaster, gained });
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
    },
    fail(by) {
      const run = GW.run(); if (!run) return;
      MD.log('Eliminated in the ' + CFG().rounds[run.round] + (by ? ' by ' + by : '') + '. The Grail War goes on without you.', 'warn');
      GW.st().run = null;
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
    },
    forfeit() { if (!GW.active()) return false; MD.combat.rt.fight = null; GW.fail('forfeit'); MD.combat.reset(true); return true; },
    /** Offline or a long pause: the current fight restarts when you return. */
    pause() { if (!GW.active()) return; MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5; },
    /* ---------- Automation (research) ---------- */
    auto() { const g = GW.st(); if (!g.auto || typeof g.auto !== 'object') g.auto = { enter: false, seals: false, ledger: false, reserve: 20, period: -1, warned: -1 }; return g.auto; },
    /** Grail War Protocol: enter once per rotation when idle and every match is safe by the risk setting. Returns why not (or 'entered'). */
    autoEnterCheck() {
      const a = GW.auto();
      if (!MD.sage.has('grailProtocol') || !a.enter) return 'off';
      if (a.period === GW.period()) return 'done';
      if (!GW.canEnter()) return 'busy';
      if (MD.combat.rt.raid || MD.ciel.busy() || (MD.state.ciel && ((MD.state.ciel.dungeon && MD.state.ciel.dungeon.on) || (MD.state.ciel.raid && MD.state.ciel.raid.on)))) return 'busy';
      const margin = (MD.ciel.RISK[MD.state.ciel.risk] || MD.ciel.RISK.balanced).margin, b = GW.bracket();
      if (!b.path.every((m, r) => GW.matchOdds(m, r) >= margin)) return 'unsafe';
      return 'ok';
    },
    autoAcc: 0,
    tick(dt) {
      if (!MD.state || !GW.unlocked()) return;
      GW.autoAcc += dt; if (GW.autoAcc < 5) return; GW.autoAcc = 0;
      const a = GW.auto();
      // Shard Ledger: restock Command Seals, then Grail Blessing above the reserve
      if (MD.sage.has('shardLedger') && a.ledger) {
        while (MD.state.fate.seals < MD.data.fateConfig.seals && MD.grailShop.can('seal') && MD.grailShop.shards() - MD.grailShop.cost('seal') >= (a.reserve || 0)) if (!MD.grailShop.buy('seal')) break;
        while (MD.grailShop.can('blessing') && MD.grailShop.shards() - MD.grailShop.cost('blessing') >= (a.reserve || 0)) if (!MD.grailShop.buy('blessing')) break;
      }
      const why = GW.autoEnterCheck();
      if (why === 'ok') {
        if (GW.enter()) { a.period = GW.period(); MD.log('Great Sage: every match on the path is safe — entering the Holy Grail War.', 'sage'); MD.bus.emit('grailwar:changed'); }
      } else if (why === 'unsafe' && a.warned !== GW.period()) { a.warned = GW.period(); MD.log('Great Sage: this rotation\'s Grail War path is too dangerous for your risk setting. Waiting.', 'sage'); }
    },
    /** Command Seal Tactics: spend a seal when a boss fight starts (called from fate.tick). */
    sealTick() {
      const a = GW.auto(); if (!MD.sage.has('sealTactics') || !a.seals) return;
      const C = MD.combat, f = C.rt.fight; if (!f || C.rt.phase !== 'fighting' || !f.enemy.boss || f.enemy.sealed) return;
      f.enemy.sealed = true;
      if (MD.fate.canSeal()) MD.fate.useSeal();
    },
    /** Great Sage's odds for a whole match (each Servant at full HP — HP carries over, so this is optimistic). */
    matchOdds(masterId, round) {
      const team = GW.team(masterId); let worst = Infinity;
      team.forEach((e, i) => { const o = MD.combat.estimate(MD.data.enemies[e], CFG().mult[round] * (i === 2 ? 1.1 : 1), null, { boss: i === 2 }); worst = Math.min(worst, o.tte / Math.max(1e-6, o.ttk)); });
      return worst;
    }
  };
})(window.MD);

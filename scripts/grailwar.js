/* grailwar.js — the Holy Grail War Tournament (Fate).
   state.grailWar = { run: null | { period, opponents:[masterId×3], round, wave }, titles, matches, best }
   The bracket (you + 7 Masters) is fixed for each `rotateHours` period, so reloading cannot reroll it. Your path is three
   matches; each match is the opponent's three Servants in a row (two supporters, then the ace). HP carries within a match,
   you are fully healed between matches. Winning the final wins the headliner's ace Servant (tournament-exclusive); the
   first title also brings Jeanne d'Arc. Live play only: an interrupted fight restarts.
   The Grail Draft (Draft Mode) shares the run: run.mode = 'draft' adds { pool:[6 Servant ids], picks:[≤3], fallen:[],
   active: id|null, phase: 'draft'|'pick'|'fight' }. state.grailWar.draft = { titles, matches, best, flawless, allAvenger }. */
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
    canEnter() { return GW.unlocked() && !GW.active() && !MD.raids.active() && !MD.dungeons.active() && !MD.tower.active() && !MD.simrun.active(); }, // one activity at a time (v1.114.9)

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
      if (run.mode === 'draft' && run.phase !== 'fight') { const m = run.opponents[run.round]; return { master: m, enemy: GW.team(m)[run.wave], mult: CFG().mult[run.round] * (run.wave === 2 ? 1.1 : 1), round: run.round, wave: run.wave, waiting: true }; }
      const m = run.opponents[run.round], team = GW.team(m), enemy = team[run.wave];
      return { master: m, enemy, mult: CFG().mult[run.round] * (run.wave === 2 ? 1.1 : 1), round: run.round, wave: run.wave };
    },
    spawnPending() {
      const c = GW.current(); if (!c || c.waiting) return; // Grail Draft: waiting for your draft or your Servant
      if (GW.drafting() && !GW.draftServant()) return;
      const C = MD.combat;
      C.spawn(c.enemy, c.mult);
      const en = C.rt.fight.enemy;
      if (c.wave === 2) en.boss = true;
      C.clog((GW.drafting() ? 'GRAIL DRAFT ' : 'GRAIL WAR ') + CFG().rounds[c.round] + ' — ' + MD.data.grailMasters[c.master].name + '\'s ' + (c.wave === 2 ? 'ace' : 'Servant ' + (c.wave + 1)) + ': ' + en.name, 'boss');
    },
    onVictory() {
      const run = GW.run(), st = GW.st(), C = MD.combat, cfg = CFG(); if (!run) return;
      run.wave++;
      if (run.wave < 3) { C.rt.fight = null; C.rt.phase = 'resting'; C.rt.timer = 1.2; MD.bus.emit('grailwar:changed'); return; }
      // match won
      const m = run.opponents[run.round], ace = MD.data.enemies[MD.data.grailMasters[m].enemy];
      if (run.mode === 'draft') { GW.dst().matches++; } else st.matches++;
      MD.resources.addItem('grailShard', cfg.shards[run.round]);
      MD.resources.add('essence', ace.essence * cfg.mult[run.round] * cfg.essenceMult);
      MD.log('Victory over ' + MD.data.grailMasters[m].name + ' (' + cfg.rounds[run.round] + '): +' + cfg.shards[run.round] + ' Grail Shards.', 'level');
      run.round++; run.wave = 0;
      if (run.mode === 'draft') GW.dst().best = Math.max(GW.dst().best, run.round); else st.best = Math.max(st.best, run.round);
      if (run.round >= 3) { if (run.mode === 'draft') GW.draftWin(m); else GW.win(m); return; }
      if (run.mode === 'draft') run.phase = 'pick'; // choose the Servant for the next match (the last one stays selected)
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
      if (run.mode === 'draft' && by !== 'forfeit' && run.active) {
        // The Servant you sent falls; send another (the enemy Servant starts over). All three fallen: the draft is over.
        const who = run.active; run.fallen.push(who); run.active = null; run.phase = 'pick'; MD.fate.np = 0;
        const alive = GW.draftAlive();
        MD.log('✝ ' + MD.abilities.shownName(who) + ' falls' + (by ? ' to ' + by : '') + '. ' + (alive.length ? alive.length + ' Servant' + (alive.length > 1 ? 's' : '') + ' left — choose who goes next.' : ''), 'warn');
        MD.stats.invalidate();
        if (alive.length) { MD.bus.emit('grailwar:changed'); MD.saveManager.save(); return; }
      }
      MD.log((run.mode === 'draft' ? 'Your draft is over in the ' : 'Eliminated in the ') + CFG().rounds[run.round] + (by && run.mode !== 'draft' ? ' by ' + by : '') + '. The Grail War goes on without you.', 'warn');
      GW.st().run = null; MD.fate.np = 0; MD.stats.invalidate();
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
    },
    forfeit() { if (!GW.active()) return false; MD.combat.rt.fight = null; GW.fail('forfeit'); MD.combat.reset(true); return true; },

    /* ---------- The Grail Draft ---------- */
    DCFG() { return MD.data.grailDraftConfig; },
    dst() { const g = MD.state.grailWar; if (!g.draft || typeof g.draft !== 'object') g.draft = { titles: 0, matches: 0, best: 0, flawless: 0, allAvenger: 0 }; return g.draft; },
    /** A draft run is in progress (the Servant slot then belongs to the draft). */
    drafting() { const r = MD.state && MD.state.grailWar && MD.state.grailWar.run; return !!(r && r.mode === 'draft'); },
    /** The Servant you sent into the current match (null between matches). */
    draftServant() { const r = GW.run(); return r && r.mode === 'draft' ? r.active || null : null; },
    draftAlive() { const r = GW.run(); return r && r.mode === 'draft' ? r.picks.filter(id => r.fallen.indexOf(id) < 0) : []; },
    draftUnlocked() { return GW.unlocked() && (MD.state.grailWar.titles || 0) >= GW.DCFG().titlesNeeded; },
    canDraft() { return GW.draftUnlocked() && GW.canEnter(); },
    /** Every Servant that can be drafted: all Servants (owned or not), draft-exclusives included. */
    draftable() { return Object.keys(MD.data.abilities).filter(id => { const d = MD.data.abilities[id]; return d.servant && (!d.draftHidden || MD.abilities.owned(id)) && GW.needsMet(id); }); },
    /** Draft-exclusives that can appear in the pool (rewards like Illya or Space Ishtar never do; Chloe needs EMIYA and Illya). */
    exclusives() { return GW.draftable().filter(id => MD.data.abilities[id].draftOnly && !MD.data.abilities[id].draftHidden); },
    needsMet(id) { const d = MD.data.abilities[id]; return MD.abilities.owned(id) || (d.draftNeeds || []).every(n => MD.abilities.owned(n)); },
    /** This rotation's pool of 6 (deterministic): 2 draft-exclusives (preferring ones you do not own) + 4 others. */
    draftPool(period) {
      const P = period == null ? GW.period() : period, c = GW.DCFG(), rr = MD.state.grailWar.draftReroll, n = rr && rr.period === P ? rr.n : 0, r = rng(P * 104729 + 977 + n * 7727); // a paid redraw changes the seed
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const ex = GW.exclusives().sort(), fresh = ex.filter(id => !MD.abilities.owned(id));
      const exPick = shuffle(fresh.length >= c.exclusives ? fresh : fresh.concat(shuffle(ex.filter(id => fresh.indexOf(id) < 0)))).slice(0, c.exclusives);
      // Night of Avengers: every Avenger you could draft is in the pool (up to three), so an all-Avenger team is possible
      const night = GW.avengerNight(P) ? shuffle(GW.draftable().filter(id => MD.data.abilities[id].servant === 'avenger' && exPick.indexOf(id) < 0).sort()).slice(0, Math.max(0, 3 - exPick.filter(id => MD.data.abilities[id].servant === 'avenger').length)) : [];
      const taken = exPick.concat(night);
      // The rest: any other Servant — draft-exclusives and rewards you already own draft like every other Servant
      const rest = shuffle(GW.draftable().filter(id => taken.indexOf(id) < 0 && (!MD.data.abilities[id].draftOnly || MD.abilities.owned(id))).sort()).slice(0, c.pool - taken.length);
      return shuffle(taken.concat(rest));
    },
    /** Every sixth rotation (once every two days) is a Night of Avengers. */
    avengerNight(period) { return (period == null ? GW.period() : period) % GW.DCFG().avengerEvery === GW.DCFG().avengerOffset; },
    /** The draft's own bracket (a different draw from the tournament's): { seeds, path }. */
    draftBracket(period) {
      const P = period == null ? GW.period() : period, ids = Object.keys(MD.data.grailMasters).sort(), r = rng(P * 7919 + 4242);
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      const seeds = ['you'].concat(ids.slice(0, 7));
      return { period: P, seeds, path: [seeds[1], r() < 0.5 ? seeds[2] : seeds[3], seeds[7]] };
    },
    draftEnter() {
      if (!GW.canDraft()) return false;
      const st = MD.state;
      if (st.realm.current !== 'fate' && !MD.realms.travel('fate')) return false;
      const b = GW.draftBracket();
      GW.st().run = { mode: 'draft', period: b.period, opponents: b.path, round: 0, wave: 0, pool: GW.draftPool(b.period), picks: [], fallen: [], active: null, phase: 'draft' };
      MD.fate.np = 0;
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 1;
      MD.stats.invalidate();
      MD.log('THE GRAIL DRAFT BEGINS. Draft ' + GW.DCFG().picks + ' Servants from the pool of ' + GW.DCFG().pool + '.', 'boss');
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
      return true;
    },
    /** Draft phase: pick or un-pick a Servant from the pool. */
    draftToggle(id) {
      const r = GW.run(); if (!r || r.mode !== 'draft' || r.phase !== 'draft' || r.pool.indexOf(id) < 0) return false;
      const i = r.picks.indexOf(id);
      if (i >= 0) r.picks.splice(i, 1); else if (r.picks.length < GW.DCFG().picks) r.picks.push(id); else return false;
      MD.bus.emit('grailwar:changed'); return true;
    },
    draftConfirm() {
      const r = GW.run(); if (!r || r.mode !== 'draft' || r.phase !== 'draft' || r.picks.length !== GW.DCFG().picks) return false;
      r.phase = 'pick';
      MD.log('Your draft: ' + r.picks.map(id => MD.abilities.shownName(id)).join(', ') + '. Choose who fights ' + MD.data.grailMasters[r.opponents[0]].name + '.', 'level');
      MD.bus.emit('grailwar:changed'); MD.saveManager.save(); return true;
    },
    /** Send a drafted Servant into the next match (or after a fall). */
    draftSend(id) {
      const r = GW.run(); if (!r || r.mode !== 'draft' || r.phase !== 'pick' || GW.draftAlive().indexOf(id) < 0) return false;
      if (r.active !== id) MD.fate.np = 0;
      r.active = id; r.phase = 'fight';
      MD.stats.invalidate();
      const s = MD.stats.get(); if (MD.state.player.hp > s.maxHp) MD.state.player.hp = s.maxHp;
      MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.8;
      MD.log('You send ' + MD.abilities.shownName(id) + ' against ' + MD.data.grailMasters[r.opponents[r.round]].name + '.', 'level');
      MD.bus.emit('grailwar:changed'); MD.saveManager.save(); return true;
    },
    /** Great Sage's odds for one drafted Servant against the rest of the current match. */
    draftOdds(id) {
      const r = GW.run(); if (!r || r.mode !== 'draft') return 0;
      const keep = r.active; r.active = id; MD.stats.invalidate();
      let worst = Infinity; const team = GW.team(r.opponents[r.round]);
      for (let i = r.wave; i < 3; i++) { const o = MD.combat.estimate(MD.data.enemies[team[i]], CFG().mult[r.round] * (i === 2 ? 1.1 : 1), null, { boss: i === 2 }); worst = Math.min(worst, o.tte / Math.max(1e-6, o.ttk)); }
      r.active = keep; MD.stats.invalidate();
      return worst;
    },
    /** Great Sage's pick: the living Servant with the best odds for this match. */
    draftBest() { const al = GW.draftAlive(); let best = null, bo = -1; al.forEach(id => { const o = GW.draftOdds(id); if (o > bo) { bo = o; best = id; } }); return best; },
    draftWin(finalMaster) {
      const r = GW.run(), d = GW.dst(), c = GW.DCFG(), gained = [], st = MD.state;
      const survivors = r.picks.filter(id => r.fallen.indexOf(id) < 0), flawless = !r.fallen.length;
      d.titles++; if (flawless) d.flawless++;
      if (r.picks.every(id => MD.data.abilities[id].servant === 'avenger')) d.allAvenger++;
      MD.resources.addItem('grailShard', c.titleShards);
      let blessing = false;
      if (MD.grailShop.blessing() < MD.data.grailShop.blessing.max) { st.grailWar.blessing = MD.grailShop.blessing() + 1; blessing = true; } else MD.resources.addItem('grailShard', c.blessingShards);
      r.picks.forEach(id => { if (MD.abilities.owned(id)) MD.abilities.gainMastery(id, c.mastery); });
      survivors.forEach(id => { if (MD.data.abilities[id].draftOnly && !MD.abilities.owned(id)) { MD.abilities.acquire(id, 'Grail Draft'); gained.push(id); } });
      // Rewards: a draft title brings Illya; a flawless one Miyu; with EMIYA on the team (owning EMIYA and Illya) Chloe; three Avengers Space Ishtar (Kaleido Liner follows from the trio)
      const reward = (id, ok) => { if (ok && MD.data.abilities[id] && !MD.abilities.owned(id)) { MD.abilities.acquire(id, 'Grail Draft reward'); gained.push(id); } };
      reward('illya', true); reward('miyu', flawless); reward('chloe', r.picks.indexOf('emiya') >= 0 && MD.abilities.owned('emiya') && MD.abilities.owned('illya')); reward('spaceIshtar', r.picks.every(id => MD.data.abilities[id].servant === 'avenger'));
      if (d.titles === 1) MD.evolution.claim('grailDraft:first', c.firstEp, 'First Grail Draft title');
      st.fate.seals = MD.data.fateConfig.seals;
      MD.log('🏆 You win the Grail Draft' + (flawless ? ' without losing a Servant' : '') + '!' + (gained.length ? ' New Servant' + (gained.length > 1 ? 's' : '') + ': ' + gained.map(id => MD.data.abilities[id].name).join(', ') + '.' : '') + ' +' + c.titleShards + ' Grail Shards' + (blessing ? ', Grail Blessing +1' : '') + '.', 'level');
      GW.st().run = null; MD.fate.np = 0;
      MD.combat.reset(true); MD.stats.invalidate();
      MD.bus.emit('grailwar:draftWon', { master: finalMaster, gained, flawless, blessing, picks: r.picks.slice(), fallen: r.fallen.slice() });
      MD.bus.emit('grailwar:changed'); MD.saveManager.save();
    },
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
  // Kaleido Liner: owning Illya, Miyu and Chloe grants the Divine Protection (whatever brought the last of them)
  MD.bus.on('ability:acquired', p => { const K = MD.data.kaleidoConfig; if (MD.state && K && K.trio.indexOf(p.id) >= 0 && K.trio.every(id => MD.abilities.owned(id)) && !MD.abilities.owned('kaleidoLiner')) MD.abilities.acquire('kaleidoLiner', 'three magical girls'); });
  /* Combat: the Holy Grail War is an activity (MD.combat.activity) */
  MD.combat.activity({ id: 'grailWar', order: 300, flag: 'grailWar', absorb: false, fall: 'You fall in the Holy Grail War. Reforming…',
    active: () => GW.active(), spawnPending: () => GW.spawnPending(), onVictory: () => GW.onVictory(), fail: en => GW.fail(en.name) });
})(window.MD);

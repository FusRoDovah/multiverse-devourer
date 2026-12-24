/* scripts/simrun.js — Simulated Run (MD.simrun, v1.107.0): PATHSTRIDER's style feature, a 12-fight roguelite run.
   state.simrun = { run: null | Run, records:{ path:{ clears, best, furthest } }, week, weekly, runs, all }
   Run = { path, fight (next fight, 1-based), wins, picks:[blessingId], offer:null|{ ids, at, elite }, res (path id or null),
           start (playtime), used:{ flag }, echo (kills last fight), wild (stat), over:null|summary }
   Fights go through the normal combat engine (like the Tower and the Grail War): spawnPending / onVictory / fail.
   Per-fight scratch lives in rt.fight.sr (never saved). Blessings and Resonance are hooks called from combat.js and stats.js. */
(function (MD) {
  'use strict';
  const C = () => MD.data.simrunConfig, BL = () => MD.data.simrunBlessings, RS = () => MD.data.simrunResonance;
  const PATHS = () => MD.data.starrailConfig.paths;
  const DEBUFFS = ['stun', 'slow', 'poison', 'weaken', 'frozen', 'armorBreak', 'burn'];

  const SR = MD.simrun = {
    st() { return MD.state.simrun; },
    run() { return MD.state && MD.state.simrun ? MD.state.simrun.run : null; },
    active() { return !!SR.run(); },
    /** Shown (and startable) while the PATHSTRIDER look is on; a run in progress always finishes. */
    available() { return !!(MD.codes && MD.codes.on('paths')); },
    /** The Path of the run: the one picked next to the PATHSTRIDER switch, else the Path you walk, else Destruction. */
    path() { const P = PATHS(), pick = MD.state.settings.pathTheme; return pick && P[pick] ? pick : (MD.starrail.path() || 'destruction'); },
    busy() { return MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active(); },
    canStart() { return SR.available() && !SR.active() && !SR.busy() && !(MD.combat.rt && MD.combat.rt.raid); },
    has(id) { const r = SR.run(); return !!(r && r.picks.indexOf(id) >= 0); },
    fx(id) { const r = SR.run(); if (!r) return false; for (const b of r.picks) if (BL()[b] && BL()[b].fx === id) return true; return false; },
    res(path) { const r = SR.run(); return !!(r && r.res === path); },
    count(path) { const r = SR.run(); return r ? r.picks.filter(b => BL()[b] && BL()[b].path === path).length : 0; },

    /* ---------- Fights ---------- */
    kind(i) { const c = C(); return i === c.boss ? 'boss' : c.elites.indexOf(i) >= 0 ? 'elite' : 'regular'; },
    /** The yardstick: EP of your frontier zone's enemies (the furthest main realm reached). */
    frontierEp() {
      let rid = 'jura'; for (const r of MD.data.realmOrder) if (MD.data.realms[r] && !MD.data.realms[r].secret && MD.realms.unlocked(r)) rid = r;
      const R = MD.data.realms[rid], z = R.zones[MD.combat.maxZone(rid)] || R.zones[0];
      return MD.threat.zoneEp(z) || 1;
    },
    /** Target EP of fight i at difficulty level lv. */
    targetEp(i, lv) {
      const c = C(), kind = SR.kind(i), ramp = c.ramp[0] + (c.ramp[1] - c.ramp[0]) * (i - 1) / (c.fights - 1);
      return SR.frontierEp() * Math.pow(c.step, (lv || 1) - 1) * ramp * (kind === 'boss' ? c.bossX : kind === 'elite' ? c.eliteX : 1);
    },
    /** The multiplier that puts enemy d at a target EP (bisection on a log scale; EP grows with the multiplier). */
    multFor(d, ep) {
      let lo = 0.01, hi = 1e15; if (!(ep > 0)) return 1;
      for (let k = 0; k < 70; k++) { const m = Math.sqrt(lo * hi); if (MD.threat.ep(d, m) < ep) lo = m; else hi = m; }
      return Math.max(0.01, Math.sqrt(lo * hi));
    },
    maxLevel() { return Math.max(1, SR.st().unlocked || 1); },
    /** Regular enemies of every main realm reached; bosses: zone bosses you have beaten. */
    pool(boss) {
      const out = [], seen = {};
      for (const rid of MD.data.realmOrder) {
        const R = MD.data.realms[rid]; if (!R || R.secret || !R.implemented || !MD.realms.unlocked(rid)) continue;
        const p = MD.state.realm.progress[rid] || { bossesDefeated: {} };
        for (const z of R.zones) {
          if (z.secret) continue;
          if (boss) { if (z.boss && p.bossesDefeated && p.bossesDefeated[z.id] && !seen[z.boss] && SR.fighter(MD.data.enemies[z.boss])) { seen[z.boss] = 1; out.push(z.boss); } }
          else for (const e of z.pool) { const d = MD.data.enemies[e.enemy]; if (!seen[e.enemy] && SR.fighter(d) && !d.boss) { seen[e.enemy] = 1; out.push(e.enemy); } }
        }
      }
      return out;
    },
    /** Only things that fight back (no herb patches, springs or harmless critters). */
    fighter(d) { return !!(d && d.kind !== 'object' && d.atk > 0 && d.interval > 0 && !d.traits.devourer); },
    pickEnemy(i) {
      const kind = SR.kind(i); let list = kind === 'boss' ? SR.pool(true) : [];
      if (!list.length) list = SR.pool(false);
      if (!list.length) list = [MD.data.realms.jura.zones[0].pool[0].enemy];
      return list[Math.floor(Math.random() * list.length)];
    },

    /* ---------- Lifecycle ---------- */
    start(level) {
      if (!SR.canStart()) return false;
      const S = SR.st(), path = SR.path(); level = Math.max(1, Math.min(SR.maxLevel(), Math.floor(+level || SR.maxLevel())));
      S.run = { path, level, fight: 1, wins: 0, picks: [], offer: null, res: null, start: MD.state.meta.playtime, used: {}, echo: 0, wild: null, over: null };
      S.runs++;
      const s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5;
      if (MD.mgs.has('hertaMagic')) SR.hertaGift(); // before the first offer: a Path has only two 1★ blessings, and the offer could hold both
      SR.offer(false); // one free pick before fight 1
      MD.log('✦ Simulated Run, difficulty ' + level + ': the Path of ' + PATHS()[path].name + '. ' + C().fights + ' fights. Herta is watching.', 'boss');
      MD.bus.emit('simrun:changed');
      return true;
    },
    /** Herta's magic (rider): a free 1★ blessing of your Path at the start of a run. */
    hertaGift() {
      const r = SR.run(), ones = Object.keys(BL()).filter(b => BL()[b].star === 1 && BL()[b].path === r.path && r.picks.indexOf(b) < 0 && !(r.offer && r.offer.ids.indexOf(b) >= 0));
      if (!ones.length) return null; const b = ones[Math.floor(Math.random() * ones.length)]; r.picks.push(b);
      MD.log('✦ It\'s Magic, I Added Some Magic: Herta hands you ' + BL()[b].name + ' before the first fight.', 'info'); MD.stats.invalidate(); return b;
    },
    /** Herta's magic (rider): reroll the blessings on offer, once per fight. */
    reroll() { const r = SR.run(); if (!MD.mgs.canReroll(r)) return false; r.rerolled = r.fight; SR.offer(r.offer.elite); MD.bus.emit('simrun:changed'); return true; },
    /** Roll the blessings to choose from. */
    offer(elite) {
      const r = SR.run(), c = C(), n = c.choices + (SR.fx('keepsake') ? 1 : 0), all = BL(), ids = [];
      const odds = elite ? c.eliteOdds : c.odds;
      for (let k = 0; k < n * 20 && ids.length < n; k++) {
        const roll = Math.random(), star = roll < odds[3] ? 3 : roll < odds[3] + odds[2] ? 2 : 1;
        const other = Math.random() < c.otherPath;
        let cands = Object.keys(all).filter(id => all[id].star === star && (other ? all[id].path !== r.path : all[id].path === r.path) && r.picks.indexOf(id) < 0 && ids.indexOf(id) < 0);
        if (!cands.length) cands = Object.keys(all).filter(id => r.picks.indexOf(id) < 0 && ids.indexOf(id) < 0 && (all[id].path === r.path || other));
        if (cands.length) ids.push(cands[Math.floor(Math.random() * cands.length)]);
      }
      r.offer = ids.length ? { ids, at: MD.state.meta.playtime, elite: !!elite } : null;
      if (r.offer) MD.bus.emit('simrun:offer', { ids });
    },
    choose(id) {
      const r = SR.run(); if (!r || !r.offer || r.offer.ids.indexOf(id) < 0) return false;
      const take = b => { if (r.picks.indexOf(b) < 0) r.picks.push(b); };
      const encore = SR.fx('ahaEncore');
      take(id);
      const got = [BL()[id].name];
      if (encore) { const ones = Object.keys(BL()).filter(b => BL()[b].star === 1 && r.picks.indexOf(b) < 0); if (ones.length) { const b = ones[Math.floor(Math.random() * ones.length)]; take(b); got.push(BL()[b].name + ' (Aha\'s Encore)'); } }
      r.offer = null;
      MD.log('✦ Blessing: ' + got.join(' + ') + '.', 'info');
      if (!r.res) for (const p in RS()) if (SR.count(p) >= C().resonanceAt) { r.res = p; MD.log('✦ ' + RS()[p].name + ' awakens. ' + RS()[p].text, 'level'); MD.bus.emit('simrun:resonance', { path: p }); break; }
      MD.stats.invalidate(); MD.bus.emit('simrun:changed');
      return true;
    },
    /** Called by combat when it needs the next enemy during a run. */
    spawnPending() {
      const r = SR.run(), Cb = MD.combat; if (!r) return;
      if (r.offer) { Cb.rt.phase = 'resting'; Cb.rt.timer = 0.5; return; } // waiting for your pick
      const i = r.fight, kind = SR.kind(i), id = SR.pickEnemy(i), d = MD.data.enemies[id];
      Cb.spawn(id, SR.multFor(d, SR.targetEp(i, r.level)));
      const en = Cb.rt.fight.enemy; en.simrun = kind;
      if (kind !== 'regular') en.boss = true;
      Cb.clog('✦ SIMULATED RUN ' + i + '/' + C().fights + (kind === 'boss' ? ' — the final boss' : kind === 'elite' ? ' — elite' : '') + ': ' + en.name, 'boss');
      MD.stats.invalidate();
    },
    /** Per-fight setup (called from combat.spawn during a run). */
    onSpawn(en) {
      const r = SR.run(), f = MD.combat.rt.fight; if (!r || !f) return;
      const s = MD.stats.get();
      f.sr = { first: true, firstSkill: true, wall: false, swift: 0, hunt: 0, allies: {}, over: 0, skillHits: 0, kills: 0 };
      if (SR.fx('amberShell')) f.sr.shield = s.maxHp * 0.15;
      if (SR.fx('ixSilence') && (en.simrun === 'elite' || en.simrun === 'boss')) { en.atk *= 0.85; en.armor *= 0.85; }
      if (SR.res('remembrance') && r.echo > 0) { MD.combat.addStatus(en.statuses, 'frozen', 2, 0, 0); MD.combat.clog('❄ Fuli remembers your last kill: ' + en.name + ' is frozen.', 'good'); }
      if (SR.fx('wildCard')) { const k = ['atkPct', 'hpPct', 'defPct', 'dmgPct', 'speedPct']; r.wild = k[Math.floor(Math.random() * k.length)]; }
      MD.stats.invalidate();
    },
    onVictory() {
      const r = SR.run(), c = C(), Cb = MD.combat; if (!r) return;
      const i = r.fight, kind = SR.kind(i), s = MD.stats.get();
      r.wins++; r.echo = 1;
      const rec = SR.rec(r.path); rec.furthest = Math.max(rec.furthest, i);
      if (i >= c.fights) { SR.finish(true); return; }
      r.fight++;
      Cb.healPlayer(s.maxHp * (kind === 'elite' ? c.eliteHeal : c.restHeal) + (SR.fx('secondWind') ? s.maxHp * 0.15 : 0));
      MD.resources.addMana(s.maxMana * 0.3);
      SR.offer(kind !== 'regular');
      Cb.rt.fight = null; Cb.rt.phase = 'resting'; Cb.rt.timer = 1;
      MD.stats.invalidate(); MD.bus.emit('simrun:changed');
    },
    fail(by) { const r = SR.run(); if (!r) return; SR.finish(false, by); },
    /** Leave on purpose: like a defeat, you keep what you earned. */
    leave() { if (!SR.active()) return false; MD.combat.rt.fight = null; SR.finish(false, 'left'); MD.combat.reset(true); return true; },
    rec(path) { const R = SR.st().records; return R[path] || (R[path] = { clears: 0, best: 0, furthest: 0 }); },
    /** End of a run: rewards for the fights won, the clear box (doubled on the first clear each week), records. */
    finish(won, by) {
      const r = SR.run(), S = SR.st(), c = C(); if (!r) return;
      SR.week();
      const top = MD.cards.topRealm(), low = r.level < SR.maxLevel() - 1 ? c.lowLevel : 1, fuli = (SR.fx('fuliArchive') ? 1.5 : 1) * low, secs = Math.max(0, MD.state.meta.playtime - r.start), got = [];
      const scale = (spec, k) => ({ mins: spec.mins * k, frags: spec.frags * k, mats: spec.mats * k });
      if (r.wins > 0) got.push(...MD.cards.give(top, scale(c.perWin, fuli), null, r.wins));
      let weekly = false, box = false;
      if (won) {
        const today = MD.beingX.dayKey();
        if (S.day !== today) { S.day = today; box = true; weekly = !S.weekly; S.weekly = true; got.push(...MD.cards.give(top, scale(c.clearBox, fuli * (weekly ? c.weeklyMult : 1)))); }
        if (r.level >= S.unlocked) { S.unlocked = r.level + 1; got.push('difficulty ' + S.unlocked + ' opens'); }
        const rec = SR.rec(r.path); rec.clears++; rec.level = Math.max(rec.level || 0, r.level); if (!(rec.best > 0) || secs < rec.best) rec.best = Math.round(secs);
        if (!S.all && Object.keys(PATHS()).every(p => S.records[p] && S.records[p].clears > 0)) S.all = true;
      }
      r.over = { won, level: r.level, box, wins: r.wins, path: r.path, secs: Math.round(secs), picks: r.picks.slice(), res: r.res, rewards: got, weekly, by: by || null };
      S.last = r.over; S.run = null;
      MD.log('✦ Simulated Run ' + (won ? 'cleared' : 'over') + ' (difficulty ' + r.level + ', ' + PATHS()[r.path].name + ', ' + r.wins + '/' + c.fights + ' fights' + (by && by !== 'left' ? ', defeated by ' + by : '') + ')' + (got.length ? ': ' + got.join(', ') : '') + (weekly ? ' (weekly bonus ×' + c.weeklyMult + ')' : '') + '.', won ? 'level' : 'warn');
      if (MD.achievements && MD.achievements.check) MD.achievements.check(false);
      MD.stats.invalidate(); MD.bus.emit('simrun:changed'); MD.bus.emit('simrun:over', r.over);
      if (MD.saveManager && MD.saveManager.save) MD.saveManager.save();
    },
    /** The weekly bonus resets with the Rift's week. */
    week() { const S = SR.st(), w = MD.rift.week(); if (S.week !== w) { S.week = w; S.weekly = false; } },
    /** An open pick resolves itself after a while, so an idle run never stalls. */
    tick() {
      const r = SR.run(); if (!r) return;
      const f = MD.combat.rt.fight; if (f && f.sr && f.elapsed > C().maxFight && f.enemy.hp > 0) { f.enemy.hp = 0; MD.combat.clog('✦ Herta ends a fight the simulation cannot resolve. It counts as a win.', 'info'); }
      if (!r.offer) return;
      if (MD.state.meta.playtime - r.offer.at >= C().autoPickAfter) { const id = r.offer.ids[0]; if (SR.choose(id)) MD.log('✦ Herta picked for you: ' + BL()[id].name + '.', 'sage'); }
    },
    pause() { if (!SR.active()) return; MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5; },
    onReincarnate() { if (SR.active()) SR.finish(false, 'reincarnation'); },

    /* ---------- Blessings: stats ---------- */
    /** Stat bonuses of the run (stats.js; atkPct/hpPct/defPct multiply like meals). */
    mods() {
      const r = SR.run(), out = {}; if (!r) return out;
      const add = (k, v) => { out[k] = (out[k] || 0) + v; };
      for (const b of r.picks) { const d = BL()[b]; if (d) for (const k in d.mods) add(k, d.mods[k]); }
      if (SR.fx('crescendo')) add('dmgPct', Math.min(0.2, 0.02 * r.wins));
      if (SR.fx('wildCard') && r.wild) add(r.wild, 0.25);
      const f = MD.combat.rt.fight;
      if (f && f.sr && SR.fx('swiftKill') && f.elapsed < f.sr.swift) add('speedPct', 0.2);
      return out;
    },

    /* ---------- Blessings and Resonance: combat hooks ---------- */
    /** Before the crit roll: Lan's Arrow. Returns a damage multiplier when the hit is forced to crit (else 0). */
    forceCrit(opts) {
      const f = MD.combat.rt.fight; if (!f || !f.sr || opts.source === 'ally') return 0;
      if (f.sr.first && SR.fx('lansArrow')) { f.sr.first = false; return 2; }
      f.sr.first = false; return 0;
    },
    /** Crits that ignore part of the DEF (Weak Point): the factor to apply to a crit. */
    critArmor(raw, armor) { if (!SR.fx('weakPoint') || !(armor > 0)) return 1; return (raw / (raw + armor * 0.7)) / (raw / (raw + armor)); },
    /** Damage multiplier of a hit you deal. */
    dealMult(en, opts, crit) {
      const r = SR.run(), f = MD.combat.rt.fight; if (!r || !f || !f.sr) return 1;
      const p = MD.state.player, s = MD.stats.get(), hp = p.hp / s.maxHp, ally = opts.source === 'ally', skill = !ally && !opts.basic && opts.source && opts.source !== 'basic';
      let m = 1;
      if (SR.fx('lastStand') && hp < 0.3) m *= 1.3;
      if (crit && SR.fx('nanookIre') && hp < 0.5) m *= (s.critMult + 1) / s.critMult;
      if (skill && SR.fx('chainThought')) m *= 1.4;
      if (skill && f.sr.firstSkill && SR.fx('nousEquation')) { f.sr.firstSkill = false; m *= 3; }
      if (SR.fx('tracking') && (en.simrun === 'elite' || en.simrun === 'boss')) m *= 1.15;
      if (SR.fx('entropy') && en.hp < en.maxHp * 0.3) m *= 1.2;
      if (r.echo > 0 && SR.fx('echo')) m *= 1.05;
      if (SR.res('destruction') && hp < 0.5) m *= 1.4;
      if (SR.res('erudition') && skill) { f.sr.skillHits++; if (f.sr.skillHits % 5 === 0) { m *= 1.6; MD.combat.clog('✦ Nous\' Theorem echoes the spell.', 'crit'); } }
      if (SR.res('hunt')) m *= 1 + 0.03 * f.sr.hunt;
      if (SR.res('abundance')) m *= 1 + Math.min(0.1, f.sr.over / s.maxHp * 0.1);
      if (SR.res('harmony')) { if (ally) f.sr.allies[opts.meter || String(opts.name || 'ally').split(' ')[0]] = 1; m *= 1 + Math.min(0.4, 0.04 * Object.keys(f.sr.allies).length); }
      if (SR.res('nihility')) m *= 1 + 0.08 * DEBUFFS.filter(id => en.statuses.some(x => x.id === id)).length;
      if (SR.res('remembrance') && en.statuses.some(x => x.id === 'frozen')) m *= 1.25;
      return m;
    },
    /** After a hit landed (dmg already dealt). */
    afterHit(en, dmg, opts, crit) {
      const f = MD.combat.rt.fight; if (!SR.active() || !f || !f.sr || !(dmg > 0)) return;
      const Cb = MD.combat, s = MD.stats.get(), p = MD.state.player, ally = opts.source === 'ally';
      if (!ally && SR.fx('bloodletting')) p.hp = Math.max(1, p.hp - s.maxHp * 0.005);
      if (!ally && SR.fx('wither')) Cb.addStatus(en.statuses, 'poison', 4, 0.05, s.atk);
      if (!ally && SR.fx('frostMemory') && Math.random() < 0.1) Cb.addStatus(en.statuses, 'slow', 2, 0, 0);
      if (crit && SR.fx('swiftKill')) { const was = f.elapsed < f.sr.swift; f.sr.swift = f.elapsed + 5; if (!was) MD.stats.invalidate(); }
      if (crit && SR.fx('pieInTheFace') && Math.random() < 0.1) { Cb.addStatus(en.statuses, 'stun', 1.5 * (1 + s.stunDurPct), 0, 0); Cb.clog('🥧 Pie in the face! ' + en.name + ' is stunned.', 'good'); }
      if (crit && SR.res('hunt') && (en.simrun === 'elite' || en.simrun === 'boss')) f.sr.hunt = Math.min(15, f.sr.hunt + 1);
      if (!ally && !opts.basic && SR.res('abundance') && s.lifesteal > 0) Cb.healPlayer(dmg * s.lifesteal);
      if (crit && SR.res('elation') && !opts.srEcho && Math.random() < 0.15 && en.hp > 0) {
        Cb.dealEnemy(dmg, null, opts.source || 'basic', opts.meter); Cb.clog('🎭 Aha laughs: you strike again for ' + MD.fmt(dmg, 1) + '.', 'crit');
      }
    },
    /** A hit you take, after DEF: Qlipoth's Wall, shields, Counterweight. Returns the damage left. */
    taken(dmg, raw) {
      const f = MD.combat.rt.fight; if (!SR.active() || !f || !f.sr || !(dmg > 0)) return dmg;
      const s = MD.stats.get(), Cb = MD.combat;
      if (SR.fx('qlipothWall') && !f.sr.wall && dmg > s.maxHp * 0.25) { f.sr.wall = true; dmg *= 0.5; Cb.clog('🛡 Qlipoth\'s Wall halves the blow.', 'good'); }
      if (SR.fx('counterweight') && raw > dmg && f.enemy && f.enemy.hp > 0) Cb.dealEnemy((raw - dmg) * 0.2, null, 'counterweight', '🛡 Counterweight');
      if (f.sr.shield > 0) { const soak = Math.min(f.sr.shield, dmg); f.sr.shield -= soak; dmg -= soak; }
      return dmg;
    },
    /** Healing: Overgrowth; Preservation's overflow shield; Abundance's overheal. Returns the amount to heal. */
    heal(v) {
      if (!SR.active() || !(v > 0)) return v;
      if (SR.fx('overgrowth')) v *= 1.3;
      const f = MD.combat.rt.fight, p = MD.state.player, max = MD.stats.get().maxHp, over = Math.max(0, p.hp + v - max);
      if (over > 0 && f && f.sr) {
        if (SR.res('preservation')) f.sr.shield = Math.min(max * 0.3, (f.sr.shield || 0) + over);
        if (SR.res('abundance')) f.sr.over += over;
      }
      return v;
    },
    /** A lethal hit: Destruction's Resonance (1 HP, once per run), then Yaoshi's Gift (50%, once per run). */
    lethal(p, s) {
      const r = SR.run(); if (!r || p.hp > 0) return;
      if (SR.res('destruction') && !r.used.pyre) { r.used.pyre = true; p.hp = 1; MD.combat.clog('🔥 Nanook\'s Pyre: you refuse to fall (1 HP).', 'good'); return; }
      if (SR.fx('yaoshiGift') && !r.used.yaoshi) { r.used.yaoshi = true; p.hp = s.maxHp * 0.5; MD.combat.clog('🌿 Yaoshi\'s Gift: you bloom back to 50% HP.', 'good'); }
    },
    sanitize(st) {
      const S = st.simrun, P = PATHS(), all = BL();
      if (!S.records || typeof S.records !== 'object') S.records = {};
      for (const k in S.records) { const v = S.records[k]; if (!P[k] || !v || typeof v !== 'object') { delete S.records[k]; continue; } v.clears = Math.max(0, Math.floor(+v.clears || 0)); v.best = Math.max(0, Math.round(+v.best || 0)); v.furthest = Math.max(0, Math.min(C().fights, Math.floor(+v.furthest || 0))); v.level = Math.max(0, Math.floor(+v.level || 0)); }
      S.unlocked = Math.max(1, Math.floor(+S.unlocked || 1)); S.day = typeof S.day === 'string' ? S.day : ''; delete S.k; delete S.a; S.week = Math.floor(+S.week || 0); S.weekly = !!S.weekly; S.runs = Math.max(0, Math.floor(+S.runs || 0));
      S.all = !!S.all && Object.keys(P).every(p => S.records[p] && S.records[p].clears > 0);
      if (S.last && typeof S.last !== 'object') S.last = null;
      const r = S.run;
      if (r) {
        if (typeof r !== 'object' || !P[r.path]) S.run = null;
        else {
          r.level = Math.max(1, Math.min(S.unlocked, Math.floor(+r.level || 1))); r.fight = Math.max(1, Math.min(C().fights, Math.floor(+r.fight || 1))); r.wins = Math.max(0, Math.min(r.fight - 1, Math.floor(+r.wins || 0)));
          r.picks = Array.isArray(r.picks) ? r.picks.filter((b, i, a) => all[b] && a.indexOf(b) === i) : [];
          if (r.offer && (!Array.isArray(r.offer.ids) || !r.offer.ids.every(b => all[b]))) r.offer = null;
          if (r.res && (!RS()[r.res] || r.picks.filter(b => all[b].path === r.res).length < C().resonanceAt)) r.res = null;
          r.used = r.used && typeof r.used === 'object' ? r.used : {}; r.start = +r.start || 0; r.echo = r.echo ? 1 : 0; r.over = null;
          if (r.wild && ['atkPct', 'hpPct', 'defPct', 'dmgPct', 'speedPct'].indexOf(r.wild) < 0) r.wild = null;
        }
      }
    }
  };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.sureCrit', 200, 'simrun.lansArrow', h => { const la = MD.simrun.forceCrit(h.opts); if (la) { h.sureCrit = true; h.dmg *= la; } });
    C.rule('hit.critMult', 100, 'simrun.critArmor', h => { h.critMult *= MD.simrun.critArmor(h.raw, h.armor); });
    C.rule('hit.damage', 1700, 'simrun', h => { h.dmg *= MD.simrun.dealMult(h.en, h.opts, h.crit); }); // blessings and Resonance
    C.rule('attack.damage', 800, 'simrun', a => { a.dmg = MD.simrun.taken(a.dmg, a.raw); }); // Qlipoth's Wall, shields, Counterweight
    C.rule('player.lethal', 200, 'simrun', t => { if (t.p.hp <= 0 && t.en.hp > 0) MD.simrun.lethal(t.p, t.s); }); // Nanook's Pyre, Yaoshi's Gift
    C.rule('spawn.start', 800, 'simrun', c => MD.simrun.onSpawn(c.en)); // shields, IX's Silence, Fuli's freeze
    C.rule('heal.amount', 100, 'simrun', c => { c.v = MD.simrun.heal(c.v); }); // Overgrowth, overflow
    C.activity({ id: 'simrun', order: 400, flag: 'simrun', absorb: false, fall: 'The simulation ends. Reforming…', // the Simulated Run is an activity
      active: () => SR.active(), spawnPending: () => SR.spawnPending(), onVictory: () => SR.onVictory(), fail: en => SR.fail(en.name) });
    C.rule('hit.dealt', 200, 'simrun.afterHit', h => MD.simrun.afterHit(h.en, h.dmg, h.opts, h.crit));
  }
})(window.MD);

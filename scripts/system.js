/* scripts/system.js — the System (MD.system, v1.104.0): the code PLAYER awakens the slime as a Player.
   state.system = { awakened, xp, level, points, alloc:{ str, vit, agi, int, sense }, respecDay, seen:{ kills, boss, absorbs },
     daily:{ day, quests:[{ id, n, base }], done, streak, best, total }, penalty: null|{ day, left, active }, job, jobQuest: null|{ kills },
     hidden:{ id: timestamp }, title, counters:{ floors, clutch, penalties, nightOwl } }
   Player XP comes from the lifetime counters (kills, bosses; absorptions as a Devourer), so offline progress counts.
   Everything here is kept through reincarnation and True Dragon Ascension; an unfinished Job Change trial is cancelled. */
(function (MD) {
  'use strict';
  const C = () => MD.data.systemConfig, STATS = () => MD.data.systemStats;
  let acc = 0;

  const SY = MD.system = {
    st() { return MD.state.system; },
    awakened() { return !!(MD.state && MD.state.system && MD.state.system.awakened); },
    dayKey(now) { return MD.beingX.dayKey(now); },
    /** Accept the System's offer (after redeeming PLAYER). */
    awaken() {
      const S = SY.st(); if (S.awakened || !MD.codes.redeemed('player')) return false;
      S.awakened = true; SY.sync(true); SY.newDay(SY.dayKey());
      MD.log('⬛ [SYSTEM] You have become a Player.', 'level');
      MD.bus.emit('system:awakened', {}); MD.stats.invalidate();
      return true;
    },

    /* ---------- Player Level ---------- */
    need(L) { return C().need(L == null ? SY.st().level : L); },
    /** Counters the System reads (lifetime totals). */
    totals() { const s = MD.state.stats; return { kills: s.kills || 0, boss: s.bossKills || 0, absorbs: s.absorbs || 0 }; },
    /** Move `seen` up to the counters; reset = true only re-bases (awakening). Returns the XP gained. */
    sync(reset) {
      const S = SY.st(), t = SY.totals(), X = C().xp; let xp = 0;
      if (!reset) {
        xp += Math.max(0, t.kills - S.seen.kills) * X.kill + Math.max(0, t.boss - S.seen.boss) * X.boss;
        if (S.job === 'devourer') xp += Math.max(0, t.absorbs - S.seen.absorbs) * X.absorb;
      }
      S.seen = t; if (xp > 0) SY.gainXp(xp);
      return xp;
    },
    gainXp(n) {
      const S = SY.st(); if (S.level >= C().maxLevel) return;
      S.xp += n; let up = 0;
      while (S.level < C().maxLevel && S.xp >= SY.need()) { S.xp -= SY.need(); S.level++; S.points += C().pointsPerLevel; up++; }
      if (S.level >= C().maxLevel) S.xp = 0;
      if (up) MD.bus.emit('system:level', { level: S.level, up });
    },
    spent() { const a = SY.st().alloc; return Object.keys(STATS()).reduce((n, k) => n + (a[k] || 0), 0); },
    /** Put n points (default 1) into a stat. */
    assign(stat, n) {
      const S = SY.st(); if (!STATS()[stat]) return false; n = Math.max(1, Math.floor(n || 1)); n = Math.min(n, S.points); if (n <= 0) return false;
      S.points -= n; S.alloc[stat] = (S.alloc[stat] || 0) + n; MD.stats.invalidate(); MD.bus.emit('system:changed', {}); return true;
    },
    canRespec() { return SY.spent() > 0 && SY.st().respecDay !== SY.dayKey(); },
    respec() { const S = SY.st(); if (!SY.canRespec()) return false; S.points += SY.spent(); for (const k in S.alloc) S.alloc[k] = 0; S.respecDay = SY.dayKey(); MD.stats.invalidate(); MD.bus.emit('system:changed', {}); return true; },
    /** Effective points after the soft cap. */
    eff(stat) { const p = SY.st().alloc[stat] || 0; return p / (1 + p / C().soft); },
    effAll() { const o = {}; for (const k in STATS()) o[k] = SY.eff(k); return o; },

    /** Stat bonuses (stats.js; atkPct / hpPct / defPct multiply like meals). */
    mods() {
      const out = {}; if (!SY.awakened()) return out; const S = SY.st(), add = (k, v) => { out[k] = (out[k] || 0) + v; };
      for (const k in STATS()) { const e = SY.eff(k); if (!e) continue; const per = STATS()[k].per; for (const m in per) add(m, per[m] * e); }
      const J = S.job && MD.data.systemJobs[S.job]; if (J) { const jm = J.mods(SY.effAll()); for (const m in jm) add(m, jm[m]); }
      const H = S.title && MD.data.systemHidden[S.title]; if (H && S.hidden[S.title]) for (const m in H.mods) add(m, H.mods[m]);
      return out;
    },
    /** Devourer: more imprints in Predator's stomach (equipment.imprintCap). */
    imprintBonus() { return SY.awakened() && SY.st().job === 'devourer' ? 5 : 0; },
    /** Assassin: the first hit on every enemy crits (combat.hitEnemy). Returns the crit damage multiplier, or 0. */
    firstStrike(opts) {
      if (!SY.awakened() || SY.st().job !== 'assassin' || (opts && opts.source === 'ally')) return 0;
      const f = MD.combat.rt.fight; if (!f || f.sysFirst) return 0; f.sysFirst = true;
      return 1 + 0.005 * (SY.eff('agi') + SY.eff('sense'));
    },

    /* ---------- Daily Quests ---------- */
    counter(q) { const S = SY.st(); return q.counter ? (S.counters[q.counter] || 0) : (MD.state.stats[q.stat] || 0); },
    /** Four quests for the day, picked by the date among those you can do. */
    pick(day) {
      const Q = MD.data.systemQuests, ids = Object.keys(Q).filter(id => !Q[id].needs || Q[id].needs(MD.state)), out = [];
      let h = MD.beingX.hash('system:' + day);
      while (out.length < Math.min(C().daily.count, ids.length)) { const id = ids[h % ids.length]; if (out.indexOf(id) < 0) out.push(id); h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; if (!h) h = 1; }
      return out;
    },
    newDay(day) {
      const D = SY.st().daily, Q = MD.data.systemQuests;
      D.day = day; D.done = false; D.quests = SY.pick(day).map(id => ({ id, n: Q[id].n, base: SY.counter(Q[id]) }));
    },
    progress(q) { const d = MD.data.systemQuests[q.id]; return d ? Math.max(0, SY.counter(d) - q.base) * MD.mgs.questMult(q.id) : 0; },
    allDone() { const D = SY.st().daily; return D.quests.length > 0 && D.quests.every(q => SY.progress(q) >= q.n); },
    /** The day turned: yesterday's quests decide whether the Penalty Zone opens. */
    rollDay(day) {
      const S = SY.st(), D = S.daily;
      if (S.penalty && S.penalty.day !== day) { // a penalty left for a whole day: the streak is gone
        if (D.streak) MD.log('⬛ [SYSTEM] The Penalty Zone went unanswered. Your Daily Quest streak is lost.', 'danger');
        D.streak = 0; S.penalty = null;
      }
      if (D.day && !D.done && D.quests.length) { S.penalty = { day, left: C().daily.penaltySecs, active: false }; MD.bus.emit('system:penalty', {}); }
      SY.newDay(day);
    },
    complete() {
      const S = SY.st(), D = S.daily, K = C().daily; if (D.done) return null;
      D.done = true; D.streak++; D.best = Math.max(D.best, D.streak); D.total++;
      S.points += K.points;
      const got = ['+' + K.points + ' stat points'];
      MD.state.player.hp = MD.stats.get().maxHp; got.push('a full heal');
      got.push(...MD.cards.give(MD.cards.topRealm(), K.box));
      if (MD.state.sage.research.done.systemInterface) { const L = MD.state.sage.research.levels; L.dailyQuest = (L.dailyQuest || 0) + 1; MD.stats.invalidate(); got.push('Daily Quest: Strength Training +1'); }
      MD.log('⬛ [SYSTEM] Daily Quest complete: Preparation to Become Powerful. ' + got.join(', ') + '.', 'level');
      MD.bus.emit('system:daily', { got }); MD.stats.invalidate();
      return got;
    },

    /* ---------- Penalty Zone ---------- */
    /** The penalty runs only in ordinary zone fights (no raid, dungeon, Tower or Grail War). */
    ordinary() { const Cb = MD.combat; return !(Cb.rt.raid || MD.dungeons.active() || MD.tower.active() || (MD.grailWar && MD.grailWar.active && MD.grailWar.active()) || (MD.simrun && MD.simrun.active())); },
    penaltyOn() { const p = SY.awakened() && SY.st().penalty; return !!(p && p.active && SY.ordinary()); },
    penaltyStart() {
      const p = SY.st().penalty; if (!p || p.active || !SY.ordinary()) return false;
      p.active = true; p.left = C().daily.penaltySecs;
      MD.log('⬛ [SYSTEM] Entering the Penalty Zone. Survive for ' + Math.round(p.left / 60) + ' minutes.', 'danger');
      MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.5; // the next enemy is a penalty enemy
      MD.bus.emit('system:changed', {}); return true;
    },
    onSpawn(en) {
      if (!SY.penaltyOn()) return;
      const m = C().daily.penaltyMult; en.maxHp *= m; en.hp = en.maxHp; en.atk *= m; en.penalty = true;
    },
    penaltyEnd(won) {
      const S = SY.st(), D = S.daily; if (!S.penalty) return;
      S.penalty = null;
      if (won) {
        S.counters.penalties = (S.counters.penalties || 0) + 1; S.points += C().daily.penaltyPoints;
        const got = ['+' + C().daily.penaltyPoints + ' stat point', ...MD.cards.give(MD.cards.topRealm(), C().daily.penaltyBox)];
        MD.log('⬛ [SYSTEM] You survived the Penalty Zone. Your streak of ' + D.streak + ' is kept. ' + got.join(', ') + '.', 'level');
        MD.bus.emit('system:penaltyEnd', { won: true, got });
      } else {
        D.streak = 0; MD.log('⬛ [SYSTEM] You fell in the Penalty Zone. Your Daily Quest streak is lost.', 'danger');
        MD.bus.emit('system:penaltyEnd', { won: false });
      }
    },

    /* ---------- Job Change ---------- */
    jobZoneIndex() { const r = MD.data.realms.sololeveling; return r ? r.zones.findIndex(z => z.id === 'jobChange') : -1; },
    jobHallCleared() { const i = SY.jobZoneIndex(); return i >= 0 && !!MD.state.realm.progress.sololeveling && MD.combat.zoneClearedIn('sololeveling', i); },
    /** What still stands between you and the Job Change quest ([] = it can start). */
    jobLack() {
      const S = SY.st(), out = [];
      if (S.level < C().job.level) out.push('Player Level ' + C().job.level);
      if (!SY.jobHallCleared()) out.push('clear The Job Change: Hall of Knights (Solo Leveling)');
      return out;
    },
    jobStart() { const S = SY.st(); if (S.job || S.jobQuest || SY.jobLack().length) return false; S.jobQuest = { kills: 0 }; MD.log('⬛ [SYSTEM] Quest accepted: the Job Change. Survive the Hall of Knights (' + C().job.kills + ' foes), then defeat the knight on the throne. Do not leave.', 'level'); MD.bus.emit('system:changed', {}); return true; },
    inHall() { const st = MD.state; return st.realm.current === 'sololeveling' && st.realm.zone === 'jobChange' && SY.ordinary(); },
    jobCancel() { const S = SY.st(); if (!S.jobQuest) return; S.jobQuest = null; MD.bus.emit('system:changed', {}); },
    jobOpen(id) {
      const S = SY.st(), J = MD.data.systemJobs[id]; if (!J) return false;
      if (id === 'necromancer') return (MD.state.shadows.soldiers || 0) > 0 || Object.keys(MD.state.shadows.named || {}).length > 0;
      if (id === 'monarch') return S.job === 'necromancer' && S.level >= C().job.monarchLevel && !!(MD.state.achievements.raidsEver || {}).jejuIsland;
      return true;
    },
    /** First pick (after the trial) is free; a later change costs an hour of Essence income. */
    changeCost() { const inc = MD.resources.income().essence; return Math.floor(Math.max(inc.total, inc.passive, 1) * 60 * C().job.changeMins); },
    chooseJob(id) {
      const S = SY.st(); if (!S.jobReady && !S.job) return false; if (!SY.jobOpen(id) || S.job === id) return false;
      if (MD.data.systemJobs[id].from && S.job !== MD.data.systemJobs[id].from) return false;
      const free = S.jobReady || id === 'monarch';
      if (!free) { const c = SY.changeCost(); if (MD.state.resources.essence < c) return false; MD.state.resources.essence -= c; }
      S.job = id; S.jobReady = false; MD.stats.invalidate();
      MD.log('⬛ [SYSTEM] Job Change complete: ' + MD.data.systemJobs[id].name + '.', 'level');
      MD.bus.emit('system:job', { id }); return true;
    },

    /* ---------- Combat hooks ---------- */
    onVictory(p) {
      if (!SY.awakened() || p.raid || p.tower || p.grailWar || p.dungeon || p.simrun) return;
      const S = SY.st(), st = MD.state;
      if (st.player.hp > 0 && st.player.hp < MD.stats.get().maxHp * 0.01) S.counters.clutch = (S.counters.clutch || 0) + 1;
      if (S.jobQuest) {
        if (!SY.inHall()) return;
        if (p.boss) { if (S.jobQuest.kills >= C().job.kills) { S.jobQuest = null; S.jobReady = true; MD.log('⬛ [SYSTEM] The knight kneels. Choose your job.', 'level'); MD.bus.emit('system:jobReady', {}); } }
        else S.jobQuest.kills++;
      }
    },
    onDefeat(p) {
      if (!SY.awakened() || p.raid || p.tower || p.grailWar || p.dungeon || p.simrun) return;
      const S = SY.st();
      if (S.penalty && S.penalty.active && SY.ordinary()) SY.penaltyEnd(false);
      if (S.jobQuest && S.jobQuest.kills) { S.jobQuest.kills = 0; MD.log('⬛ [SYSTEM] You fell in the Hall of Knights. The trial starts over.', 'danger'); }
    },

    /* ---------- Hidden quests and titles ---------- */
    checkHidden() {
      const S = SY.st(), H = MD.data.systemHidden; let n = 0;
      for (const id in H) if (!S.hidden[id] && H[id].check(MD.state, S)) { S.hidden[id] = Date.now(); n++; MD.log('⬛ [SYSTEM] Hidden quest cleared: ' + H[id].text + ' Title earned: ' + H[id].title + '.', 'level'); MD.bus.emit('system:hidden', { id }); }
      return n;
    },
    setTitle(id) { const S = SY.st(); if (id && !S.hidden[id]) return false; S.title = id || null; MD.stats.invalidate(); MD.bus.emit('system:changed', {}); return true; },

    tick(dt) {
      if (!SY.awakened()) return;
      const S = SY.st(), day = SY.dayKey();
      SY.sync();
      if (S.daily.day !== day) SY.rollDay(day);
      if (!S.daily.done && SY.allDone()) SY.complete();
      if (S.jobQuest && !SY.inHall() && S.jobQuest.kills) { S.jobQuest.kills = 0; MD.log('⬛ [SYSTEM] You left the Hall of Knights. The trial starts over.', 'warn'); }
      if (SY.penaltyOn()) { S.penalty.left -= dt * MD.mgs.penaltySpeed(); if (S.penalty.left <= 0) SY.penaltyEnd(true); }
      acc += dt; if (acc >= 2) { acc = 0; const hr = new Date().getHours(); if (hr >= 2 && hr < 4) S.counters.nightOwl = 1; SY.checkHidden(); MD.bus.emit('system:tick', {}); }
    },

    /** Called from state.sanitize. */
    sanitize(st) {
      const S = st.system, n = v => Math.max(0, Math.floor(+v || 0)), str = v => typeof v === 'string' ? v : '';
      S.awakened = !!S.awakened; S.level = Math.max(1, Math.min(C().maxLevel, n(S.level))); S.xp = Math.max(0, +S.xp || 0); S.points = n(S.points);
      if (!S.alloc || typeof S.alloc !== 'object') S.alloc = {};
      for (const k in S.alloc) if (!MD.data.systemStats[k]) delete S.alloc[k]; for (const k in MD.data.systemStats) S.alloc[k] = n(S.alloc[k]);
      S.respecDay = str(S.respecDay);
      if (!S.seen || typeof S.seen !== 'object') S.seen = {}; ['kills', 'boss', 'absorbs'].forEach(k => { S.seen[k] = n(S.seen[k]); });
      const D = S.daily = S.daily && typeof S.daily === 'object' ? S.daily : {};
      D.day = str(D.day); D.done = !!D.done; ['streak', 'best', 'total'].forEach(k => { D[k] = n(D[k]); });
      D.quests = Array.isArray(D.quests) ? D.quests.filter(q => q && MD.data.systemQuests[q.id]).map(q => ({ id: q.id, n: Math.max(1, n(q.n)), base: n(q.base) })) : [];
      const P = S.penalty; S.penalty = P && typeof P === 'object' ? { day: str(P.day), left: Math.max(0, Math.min(C().daily.penaltySecs, +P.left || 0)), active: !!P.active } : null;
      if (S.job && !MD.data.systemJobs[S.job]) S.job = null; S.jobReady = !!S.jobReady && !S.job;
      S.jobQuest = S.jobQuest && typeof S.jobQuest === 'object' && !S.job ? { kills: n(S.jobQuest.kills) } : null;
      if (!S.hidden || typeof S.hidden !== 'object') S.hidden = {}; for (const k in S.hidden) if (!MD.data.systemHidden[k] || !S.hidden[k]) delete S.hidden[k]; else S.hidden[k] = +S.hidden[k] || 1;
      if (S.title && !S.hidden[S.title]) S.title = null; if (!S.title) S.title = null;
      if (!S.counters || typeof S.counters !== 'object') S.counters = {}; for (const k in S.counters) S.counters[k] = n(S.counters[k]);
    },
    /** Reincarnation keeps the System; an unfinished trial or penalty run is cancelled (the penalty can be entered again). */
    onReincarnate() { const S = SY.st(); S.jobQuest = null; if (S.penalty) S.penalty.active = false; S.seen = SY.totals(); }
  };
  MD.bus.on('combat:victory', p => { if (MD.state) SY.onVictory(p || {}); });
  MD.bus.on('combat:defeat', p => { if (MD.state) SY.onDefeat(p || {}); });
  MD.bus.on('dungeon:floor', () => { if (SY.awakened()) { const c = SY.st().counters; c.floors = (c.floors || 0) + 1; } });
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('spawn.start', 700, 'system.penaltyZone', c => MD.system.onSpawn(c.en));
  MD.combat.rule('hit.sureCrit', 100, 'system.assassin', h => { const fs = MD.system.firstStrike(h.opts); if (fs) { h.sureCrit = true; h.dmg *= fs; } }); // the System: Assassin
})(window.MD);

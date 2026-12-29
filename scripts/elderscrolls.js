/* scripts/elderscrolls.js — House Rules (secret realm The Elder Scrolls), MD.tes. Data: data/elderscrolls.js (MD.data.tesConfig).
   Every zone of the realm carries `house: <rule id>`. The rules of a fight are fixed when it starts (`rt.fight.tes = { [rule]: true }`):
     in a zone      the zone's rule (its boss plays fair: none)
     elsewhere      the rule you carry (`carry`: a rule whose zone boss you have beaten), only in the zones of other realms
     Dragon Break   the room's rules (`room.rules`), minus the timeline you did not follow (`run.tl.off`), plus both if you kept both
   A main rule has a good and a bad half; CHIM (the Elder Scroll's last stage) removes the bad half of one (`mild(rule)`).
   Everything else here: the clerk (name, birth sign), names that mean something (nameTyped), the Totem's seven powers, Numidium's
   denials, Jyggalag's order, the Wabbajack, the Elder Scroll's sight, Sentinel's waiting.
   state.tes = { sign, crime, visits, streak, bestStreak, gate, gatePay, souls, dragons, mood, spire, energy:{day,n}, totem:{held,given,ready},
     releases, names, alias:{kind,until,back}|null, insist, finished, carry, chim, scroll, wabbajack, job, waited }
   Reincarnation: sign, crime, streak, souls, mood, level of the descent and the held Totem bonus go; the rest stays; Skyrim is released again. */
(function (MD) {
  'use strict';
  const N = MD.num, D = MD.data, REALM = 'elderscrolls', DUNGEON = 'dragonBreak';
  const cfg = () => MD.data.tesConfig, rt = () => MD.combat.rt, st = () => (MD.state && MD.state.tes) || null;
  const pick = l => l[Math.floor(Math.random() * l.length)];
  const log = (t, type) => MD.combat.clog(t, type || 'info');
  const fill = (t, en) => t.replace(/\{E\}/g, en ? en.name : 'it');
  const key = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
  const zoneKey = () => MD.state.realm.current + ':' + MD.state.realm.zone;
  const today = () => { const d = new Date(Date.now()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  /* Between fights, never saved: what comes next (a flock, somebody getting up again), how many fights a shout still lasts,
     the average of your own hits (Oblivion measures its enemies by it) and the zone you stood in. */
  const live = { next: null, picked: null, shout: 0, hit: 0, hits: 0, zone: null, hour: -1, sigh: 0 };
  let RULE_OF = null;
  const ruleOf = id => { if (!RULE_OF) { RULE_OF = {}; for (const z of D.realms[REALM].zones) for (const p of z.pool) RULE_OF[p.enemy] = z.house; } return RULE_OF[id] || null; };
  const word = (list, v) => list.find(x => v < x[0])[1];
  const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];
  const interrupt = en => { if (en.charging && !en.def.traits.unstoppable) { en.charging = null; en.timer = 0; return true; } return false; };

  const TES = MD.tes = {
    live, ruleOf,
    st,
    rule(id) { return cfg().rules[id] || null; },
    found() { return !!(MD.state && MD.state.realm.unlocked[REALM]); },

    /* ---------- Which rules apply ---------- */
    /** In one of the realm's own zones (not a raid, dungeon, the Tower, the Grail War or a Simulated Run). */
    inZone() { const s = MD.state; return !!s && !!s.tes && s.realm.current === REALM && !rt().raid && !MD.combat.activityNow(); },
    run() { const DG = MD.dungeons, r = DG.active() ? DG.run() : null; return r && r.id === DUNGEON ? r : null; },
    room() { const r = TES.run(); return r ? r.room : null; },
    /** The rules of a Dragon Break room as things stand now. */
    roomRules(room, run) {
      const tl = (run || TES.run() || {}).tl || {}; let l = (room.rules || []).slice();
      for (const r of tl.both || []) if (l.indexOf(r) < 0) l.push(r);
      return tl.off ? l.filter(r => r !== tl.off) : l;
    },
    /** The rules of the next fight. */
    now() {
      const s = MD.state; if (!s || !s.tes || rt().raid) return [];
      if (MD.combat.activityNow()) { const room = TES.room(); return room ? TES.roomRules(room) : []; }
      if (s.realm.current === REALM) { const z = MD.combat.zone(); return z && z.house ? [z.house] : []; }
      const c = TES.carried(); return c ? [c] : [];
    },
    /** Does this rule apply in the fight that is running? */
    on(rule) { const f = rt().fight; return !!(f && f.tes && f.tes[rule]); },
    carried() { const t = st(); return t && t.carry && t.finished[t.carry] ? t.carry : null; },
    canCarry(rule) { const t = st(); return !!t && cfg().main.indexOf(rule) >= 0 && !!t.finished[rule]; },
    setCarry(rule) {
      const t = st(); if (rule && !TES.canCarry(rule)) return false;
      t.carry = rule || null; TES.forget(); MD.stats.invalidate(); MD.bus.emit('tes:changed'); return true;
    },
    /** CHIM: you see the rules from above. */
    chim() { return MD.abilities.owned('elderScroll') && MD.abilities.stage('elderScroll') >= 1; },
    /** Is the bad half of this rule gone? */
    mild(rule) { const t = st(); return !!t && t.chim === rule && TES.chim(); },
    setChim(rule) {
      const t = st(); if (!TES.chim() || MD.dungeons.active() || (rule && cfg().main.indexOf(rule) < 0)) return false;
      t.chim = rule || null; MD.bus.emit('tes:changed'); return true;
    },
    forget() { live.next = null; live.picked = null; live.shout = 0; },

    count(n) { return COUNT[n] || String(n); },
    /** A line that is only there for fun: not while everything is in order. */
    say(text, type) { if (!TES.order()) log(text, type); },

    /* ---------- A fight begins ---------- */
    /** spawn.pick: a flock, somebody who gets up again, the mood of the Isles, a dragon in another world. */
    pickNext(c) {
      const nx = live.next, rule = TES.now()[0]; live.next = null; live.picked = null;
      if (nx && nx.zone === zoneKey()) { live.picked = nx; c.id = nx.id; return true; }
      if (rule === 'isles') {
        const C = MD.combat, z = C.zone(), side = TES.mood(), hunt = C.huntTarget(z);
        const l = z.pool.filter(p => D.enemies[p.enemy].mood === side), mine = hunt && l.some(p => p.enemy === hunt);
        c.id = mine && N.chance(C.huntShare()) ? hunt : N.pickWeighted(l).enemy; return true;
      }
      if (rule === 'skyrim' && MD.state.realm.current !== REALM && N.chance(cfg().skyrim.chance)) { c.id = cfg().skyrim.enemy; return true; }
      return false;
    },
    roll(hi) { const c = cfg().arena; return [N.rand(c.lo, hi), N.rand(c.lo, hi)]; },
    /** Arena: the pay follows the roll and averages ×1. CHIM: never less than ×1. */
    rollPay(roll, hi) { const p = (roll[0] + roll[1]) / (cfg().arena.lo + hi); return TES.mild('arena') ? Math.max(1, p) : p; },
    /** Oblivion: how tough a streak makes the next enemy, in typical hits of yours. */
    gateHits(n) { const c = cfg().oblivion; return c.hits * Math.min(c.grow, n / c.at); },
    gateBonus(n) { const c = cfg().oblivion; return Math.min(c.max, c.perWin * (n == null ? st().streak : n)); },
    gateRank(n) { const at = cfg().oblivion.rankAt; let i = 0; while (i + 1 < at.length && (n == null ? st().streak : n) >= at[i + 1]) i++; return i; },
    typicalHit() { return live.hits >= 3 ? Math.exp(live.hit) : 0; },
    onSpawn(en) {
      const f = rt().fight, c = cfg(), t = st(), room = TES.room(), run = TES.run(), nx = live.picked; live.picked = null; f.tes = {};
      if (!t) return;
      if (en.id === 'numidium' && rt().raid) { en.seals = c.numidium.seals; en.sealSeen = {}; en.sealT = 0; }
      if (en.boss && !room) return; // zone and raid bosses play fair
      const on = f.tes, hp = m => { en.maxHp *= m; en.hp *= m; }, call = n => { en.called = en.name = n; };
      for (const r of TES.now()) on[r] = true;
      if (on.oblivion) {
        const o = c.oblivion, mild = TES.mild('oblivion');
        if (room) { const m = 1 + Math.min(o.dungeonMax, o.dungeonPer * run.cleared); if (!mild) { hp(m); en.atk *= m; } en.rewardMult *= 1 + TES.gateBonus(run.cleared); }
        else {
          const n = t.streak, want = TES.typicalHit() * TES.gateHits(n);
          en.rewardMult *= 1 + TES.gateBonus(n);
          if (!mild) { if (want > en.maxHp) en.maxHp = en.hp = want; en.atk *= 1 + Math.min(o.atkMax, o.atkPer * n); }
          if (o.ranks[en.id]) call(o.ranks[en.id][TES.gateRank(n)]);
        }
      }
      if (on.online) {
        if (room) { hp(0.75); if (!TES.mild('online')) en.rewardMult *= c.online.pay; } // somebody was here before you
        else if (!TES.mild('online')) en.rewardMult *= c.online.pay;
        if (en.id === c.online.hero) call(pick(c.online.names));
      }
      if (on.morrowind) {
        const fourth = nx && nx.kind === 'flock' ? nx.n : en.id === c.morrowind.racer || (!room && MD.state.realm.current !== REALM && N.chance(c.morrowind.share)) ? 1 : 0;
        if (fourth) { en.flock = fourth; if (!TES.mild('morrowind')) en.rewardMult *= c.morrowind.racerPay; }
      }
      if (on.skyrim) {
        if (en.id === c.skyrim.enemy) { if (!TES.mild('skyrim')) { hp(c.skyrim.hp); en.atk *= c.skyrim.atk; } en.rewardMult *= c.skyrim.pay; }
        if (!room && live.shout > 0) { live.shout--; en.fus = true; }
      }
      if (on.arena) {
        const a = c.arena, hi = room ? a.dungeonHi : a.hi, roll = (room && room.roll) || TES.roll(hi), cap = v => TES.mild('arena') ? Math.min(1, v) : v, h = cap(roll[0]), k = cap(roll[1]);
        hp(h); en.atk *= k; en.rewardMult *= TES.rollPay(roll, hi); en.rolled = [h, k, TES.rollPay(roll, hi)];
        call(word(a.hp, h) + ', ' + word(a.atk, k) + ' ' + en.name);
      }
      if (nx && nx.kind === 'rise') en.risen = true;
      if (on.isles) en.rewardMult *= c.isles[TES.mood()].pay;
      if (on.battlespire) { const l = TES.spireLevel(); hp(c.battlespire.str[l]); en.atk *= c.battlespire.str[l]; en.rewardMult *= c.battlespire.pay[l]; }
      if (on.redguard) { en.duel = c.redguard.touches; en.noDevour = true; en.rewardMult *= c.redguard.pay; }
      if (on.retired) en.rewardMult *= TES.energyLeft() > 0 ? c.retired.pay : c.retired.empty;
      if (on.sentinel) en.rewardMult *= c.sentinel.pay;
    },
    /** spawn.after: things worth saying once the enemy stands there. */
    onAppear(en) {
      const t = st(); if (!t) return;
      const a = rt().raid, g = cfg().greymarch;
      if (a && a.id === 'greymarch' && a.phase === 0) TES.sheogorath(en);
      if (en.id === 'jyggalag' && a) { TES.say(g.fading[2], 'boss'); TES.say(g.gone, 'boss'); }
      if (en.boss && TES.summoningDay()) { // 2 February
        const s = MD.stats.get(), m = TES.wabbajack({ en, s, p: MD.state.player, f: rt().fight });
        log('🧀 It is the second of February. Sheogorath sends a Wabbajack, free of charge.', 'crit');
        if (en.hp > 0) MD.combat.dealEnemy(s.atk * 6 * m, 'arcane', 'signature');
      }
    },
    summoningDay(now) { const d = new Date(now || Date.now()), c = cfg().summoning; return TES.found() && d.getMonth() + 1 === c.month && d.getDate() === c.day; },

    /* ---------- During a fight ---------- */
    /** Morrowind: a miss is not lost, it waits for the next hit that lands. */
    miss(h) {
      const f = rt().fight, c = cfg().morrowind;
      if (!TES.on('morrowind') || h.opts.source === 'ally' || h.sureHit || TES.mild('morrowind') || !N.chance(c.miss)) return false;
      f.missed = (f.missed || 0) + h.mult * (h.opts.basic ? h.s.basicMult : 1);
      TES.order() ? log('Missed.', 'miss') : log(fill(pick(c.you), h.en), 'miss'); return true;
    },
    foeMiss(a) {
      const f = a.f, c = cfg().morrowind; if (!TES.on('morrowind') || a.sure || !N.chance(c.miss)) return false;
      f.owed = (f.owed || 0) + a.mult; TES.say(fill(pick(c.them), a.en), 'good'); return true;
    },
    /** Oblivion: remember how hard you usually hit (a geometric average, so one lucky blow does not count for much). */
    remember(c) {
      if (!(c.dmg > 0) || !c.source || c.source === 'ally' || c.source === 'signature' || rt().raid) return;
      const v = Math.log(c.dmg); if (!isFinite(v)) return;
      live.hits++; live.hit += (v - live.hit) / Math.min(live.hits, 40);
    },
    /** What a source of damage is called when Numidium says no to it. */
    sourceName(id) {
      if (D.abilities[id]) return MD.abilities.displayName(id);
      return { basic: 'a plain blow', ally: 'a friend', signature: 'a trick', instant: 'a shortcut', poison: 'poison', fire: 'a burn', physical: 'a bleeding wound' }[id] || id;
    },
    /** One thing hits the Brass God while it is still saying no. Something new breaks a denial; the same thing twice does not. */
    deny(en, id) {
      if (en.sealSeen[id]) { if (en.sealSeen[id] === 1) { en.sealSeen[id] = 2; log('Numidium has already said no to ' + TES.sourceName(id) + '.', 'miss'); } return false; }
      en.sealSeen[id] = 1; en.sealT = 0; en.seals--;
      log('💥 Numidium has never met ' + TES.sourceName(id) + '. A denial breaks (' + en.seals + ' left).', 'crit'); TES.unsealed(en); return true;
    },
    unsealed(en) { if (en.seals === 0) TES.order() ? log('No denials left.', 'good') : log('It has run out of reasons to say no. It is now only a very large statue with opinions.', 'good'); },

    /** Jyggalag's order: the skills that take turns, and whose turn it is. */
    ordered() { const f = rt().fight; return !!(f && f.enemy.id === 'jyggalag' && rt().raid); },
    turns() { const s = MD.state; return s.loadout.concat([s.stand, s.hero, MD.ultrakill.armUsable() ? s.arm : null]).filter(id => id && MD.abilities.owned(id) && D.abilities[id] && D.abilities[id].active); },
    turn() { const l = TES.turns(), f = rt().fight; return l.length ? l[(f.turn || 0) % l.length] : null; },
    nextTurn() { const f = rt().fight; f.turn = (f.turn || 0) + 1; f.turnT = 0; },
    /** He falls in ten equal parts, one per half second at most, however hard you hit. → parts still standing */
    parts(en) { return Math.ceil(cfg().greymarch.parts * en.hp / en.maxHp - 1e-9); },
    hold(en) { const g = cfg().greymarch, gone = 1 + Math.floor(rt().fight.elapsed / g.pace + 1e-9); if (gone < g.parts) en.hp = Math.max(en.hp, en.maxHp * (1 - gone / g.parts)); },
    /** The first phase: he greets every wave with something and goes on every 1.4 seconds. The later the wave, the more sensible he gets. */
    sheogorath(en) {
      const g = cfg().greymarch, f = rt().fight, late = rt().raid.wave >= 2;
      if (late && !f.faded) { f.faded = true; TES.say(g.fading[Math.min(1, rt().raid.wave - 2)], 'boss'); return; }
      const h = pick(g.helper); TES.say(fill(h.text, en), 'skill'); MD.combat.hitEnemy(h.mult * (late ? 0.5 : 1), h.element, { source: 'ally', name: 'Sheogorath hits' });
    },

    /** step.status: the clocks. */
    step(t) {
      const { en, f, dt } = t, c = cfg();
      if (en.seals > 0 && rt().raid) { en.sealT += dt; if (en.sealT >= c.numidium.clock) { en.sealT = 0; en.seals--; log('Numidium tires of saying no. A denial fades (' + en.seals + ' left).', 'good'); TES.unsealed(en); } }
      if (TES.ordered()) { f.turnT = (f.turnT || 0) + dt; if (f.turnT >= c.greymarch.patience && TES.turns().length > 1) { const id = TES.turn(); TES.nextTurn(); log('📐 Order waits six seconds for ' + MD.abilities.displayName(id) + ', and not one more.', 'miss'); } }
      if (en.id === 'fallingWizard' && !f.fell && f.elapsed > 3) { f.fell = true; TES.say('The ground is getting closer. He has noticed.', 'info'); }
    },
    /** step.allies: whoever else is fighting. */
    friends(t) {
      const { en, f, s, dt } = t, c = cfg(), a = rt().raid; if (en.hp <= 0) return;
      if (TES.on('redguard') && en.duel > 0) {
        f.duelT = (f.duelT || 0) + dt; if (f.duelT < c.redguard.every) return; f.duelT = 0;
        const clean = N.chance(Math.min(0.95, s.crit + s.luck * 0.004)); en.duel = Math.max(0, en.duel - (clean ? 2 : 1));
        en.hp = en.maxHp * en.duel / c.redguard.touches; en.killingElement = 'physical'; en.lastSource = 'basic';
        log(clean ? 'A clean cut. That counts as two.' : 'Touch.', clean ? 'crit' : 'hit'); return;
      }
      if (a && a.id === 'greymarch' && a.phase === 0) { f.sheoT = (f.sheoT || 0) + dt; if (f.sheoT >= c.greymarch.every) { f.sheoT = 0; TES.sheogorath(en); } }
    },
    /** step.resolve: ways around the rules end here, whatever took the HP away. */
    resolve(t) {
      const en = t.en;
      if (en.seals > 0 && en.hp < en.maxHp) { en.hp = en.maxHp; en.killingElement = null; TES.deny(en, 'instant'); }
      if (TES.ordered()) TES.hold(en);
      if (en.fus && en.hp > 0) { en.fus = false; en.hp = 0; en.killingElement = 'sonic'; en.lastSource = 'signature'; TES.say('🗣 ' + fill(pick(cfg().skyrim.gone), en), 'crit'); }
    },

    /* ---------- A fight ends ---------- */
    /** victory.start: Daggerfall without its bad half pays twice at once. */
    paid(en) { if (TES.on('daggerfall') && !TES.room() && TES.mild('daggerfall') && N.chance(cfg().daggerfall.chance)) { en.rewardMult *= 2; TES.say('👥 ' + pick(cfg().daggerfall.mild), 'good'); } },
    onVictory(en) {
      const t = st(), c = cfg(), f = rt().fight; if (!t || !f || !f.tes) return;
      if (f.tes.skyrim && en.id === c.skyrim.enemy) TES.soul();
      if (en.boss && TES.inZone()) TES.beaten(en);
      if (TES.room() || en.boss) return;
      if (f.tes.oblivion) {
        const pay = 1 + TES.gateBonus(), r0 = TES.gateRank(); t.gatePay += (pay - t.gatePay) / 60;
        t.streak++; t.bestStreak = Math.max(t.bestStreak, t.streak);
        const r1 = TES.gateRank(); if (r1 > r0 && MD.state.realm.current === REALM && c.oblivion.news[r1]) TES.say('🔥 ' + c.oblivion.news[r1], 'danger');
        if (t.gate && t.streak >= t.gate) TES.closeGate(true);
      }
      if (f.tes.isles) { t.mood = (t.mood + 1) % (2 * c.isles.every); if (t.mood % c.isles.every === 0) { MD.stats.invalidate(); log('🎭 ' + c.isles.turn[TES.mood()], 'boss'); } }
      if (f.tes.battlespire) {
        const l0 = TES.spireLevel(), L = c.battlespire.levels; t.spire++;
        if (t.spire >= L.length * c.battlespire.each) { t.spire = 0; log('🗼 The gate at the end is open. It leads to ' + L[0] + '.', 'level'); }
        else if (TES.spireLevel() > l0) log('🗼 One world further in: ' + L[TES.spireLevel()] + '.', 'boss');
      }
      if (f.tes.retired) { TES.energyLeft(); t.energy.n++; if (t.energy.n === c.retired.wins) log('🔋 You are out of energy. A window offers you forty gems. The window is not connected to anything.', 'danger'); }
      if (f.tes.sentinel && N.chance(0.15)) TES.say('🏔 ' + pick(c.sentinel.shots), 'info');
    },
    /** A zone boss of the realm falls: its rule can be carried from now on; the Fork earns its other half. */
    beaten(en) {
      const t = st(), z = MD.combat.zone(), E = MD.equipment; if (!z || z.boss !== en.id) return;
      if (z.house && !t.finished[z.house]) { t.finished[z.house] = true; MD.log(TES.rule(z.house).icon + ' You know how this place works now. The rule of ' + TES.rule(z.house).card + ' can come along to other worlds (House Rules, in the Combat tab).', 'level'); }
      if (E.equippedIn('horripilationFork') && !E.owned('bitterMercy') && !E.imprint('bitterMercy')) { // once: not again after Predator has eaten it
        MD.log('🍴 You have killed ' + en.name + ' with a fork. Sheogorath applauds until his hands fall off, picks them up, and gives you the other thing he was holding.', 'level'); E.gain('bitterMercy', 'quest'); }
    },
    /** victory.rest: who comes next, and how soon. */
    rest(c) {
      const f = rt().fight, on = f && f.tes, en = c.en, k = cfg(); if (!on || en.boss) return;
      if (on.online) c.t = Math.min(c.t, k.online.rest);
      if (on.sentinel) c.t *= k.sentinel.rest;
      if (on.skyrim && live.shout > 0) c.t = 0;
      if (on.morrowind && en.flock && en.flock < k.morrowind.flock) { live.next = { id: en.id, kind: 'flock', n: en.flock + 1, zone: zoneKey() }; c.t = 0; }
      else if (on.daggerfall && !en.risen && !TES.mild('daggerfall') && N.chance(k.daggerfall.chance)) {
        live.next = { id: en.id, kind: 'rise', zone: zoneKey() }; c.t = 0; TES.order() ? log(en.name + ' gets up again.', 'spawn') : log('👥 ' + fill(pick(k.daggerfall.rise), en), 'spawn');
      }
    },
    onDefeat() {
      const t = st(), f = rt().fight, on = (f && f.tes) || {}; if (!t) return; TES.forget();
      if (TES.room()) return;
      if (on.oblivion && t.streak > 0) { t.streak = Math.floor(t.streak * cfg().oblivion.loss); log('🔥 You lose, and with it half of your streak (' + t.streak + ').', 'hurt'); }
      if (on.battlespire && t.spire > 0) { t.spire = 0; log('🗼 You wake up at the first gate.', 'hurt'); }
    },

    /** Predator swallows a dragon's soul; every third one becomes a shout. */
    soul() {
      const t = st(), c = cfg().skyrim; t.dragons++; t.souls++;
      if (t.souls >= c.souls) { t.souls -= c.souls; live.shout = c.shout; log('🐉 FUS… RO… DAH! The next ' + c.shout + ' enemies will hear about it from a distance.', 'crit'); }
      else log('🐉 Predator swallows the dragon\'s soul (' + t.souls + '/' + c.souls + '). ' + (TES.order() ? '' : 'It tastes of old arguments.'), 'absorb');
    },
    closeGate(auto) {
      const t = st(); if (!t || !(t.streak > 0)) return false;
      log('🔥 You ' + (auto ? 'have seen enough and close' : 'close') + ' the gate after ' + t.streak + ' wins. On the road everybody is back in fur.', 'info'); t.streak = 0; MD.bus.emit('tes:changed'); return true;
    },
    setGate(n) { n = +n; if (cfg().oblivion.gates.indexOf(n) < 0) return false; st().gate = n; return true; },

    /* ---------- The other zones ---------- */
    /** Mania or Dementia (only while you stand in the Isles). */
    mood() { const s = MD.state; if (!s || !s.tes || s.realm.current !== REALM || s.realm.zone !== 'shiveringIsles') return null; return st().mood < cfg().isles.every ? 'mania' : 'dementia'; },
    spireLevel() { const c = cfg().battlespire; return Math.min(c.levels.length - 1, Math.floor(st().spire / c.each)); },
    energyLeft() { const e = st().energy, d = today(); if (e.day !== d) { e.day = d; e.n = 0; } return Math.max(0, cfg().retired.wins - e.n); },
    daysWaited(now) { return Math.floor(((now || Date.now()) - cfg().sentinel.announced) / 864e5); },
    /** You leave Sentinel after a while: that is how it is finished. */
    leftSentinel() {
      const t = st(), p = MD.state.realm.progress[REALM], k = (p && p.zoneKills.sentinelZone) || 0; if (t.waited || k < cfg().sentinel.leave) return;
      t.waited = true; MD.stats.invalidate(); MD.log('🏔 You stop waiting. Behind you, very quietly, somebody says that there will be news next year.', 'level');
    },
    moved() {
      if (!MD.state || !st()) return; const k = zoneKey(), was = live.zone; live.zone = k; if (was === k) return;
      TES.forget(); MD.stats.invalidate();
      if (was === REALM + ':sentinelZone') TES.leftSentinel();
      if (was && st().streak > 0) st().streak = 0; // the gate closes behind you
    },

    /* ---------- Stats ---------- */
    /** Your birth sign: { id, name, icon, mods, text } (null: not registered in this life). The Serpent borrows another one every hour. */
    sign(now) {
      const t = st(), L = cfg().signs, s = t && L.find(x => x.id === t.sign); if (!s) return null;
      if (s.id !== 'serpent') return s;
      const o = L.filter(x => x.id !== 'serpent'), b = o[Math.floor((now || Date.now()) / 36e5) % o.length]; return Object.assign({}, s, { mods: b.mods, borrowed: b });
    },
    allPowers() { const t = st(); return !!t && cfg().powers.every(p => t.totem.given[p.id]); },
    mods() {
      const t = st(); if (!t) return {}; const out = {}, add = m => { for (const k in m) out[k] = (out[k] || 0) + m[k]; }, sg = TES.sign(), all = TES.allPowers(), mood = TES.mood();
      if (sg) add(sg.mods);
      for (const p of cfg().powers) if (all || t.totem.held === p.id) add(p.mods);
      if (mood && TES.inZone()) add(cfg().isles[mood].mods);
      if (MD.state.equipment.equipped.armor === 'horseArmour' && MD.state.tempest.party.indexOf('ranga') >= 0) add({ allyDmgPct: 0.08 }); // it is his size
      return out;
    },
    /** Great Sage's odds model: how much stronger these rules make an enemy (rough). Combat's estimate multiplies by it. */
    estimate(d, room, power) {
      const o = { hp: 1, atk: 1 }, c = cfg(), you = !(power < 1); if (!st() || d.raid) return o;
      const run = room ? TES.run() : null, l = run ? TES.roomRules(room, run) : [];
      if (!room && !d.boss && !rt().raid) { const own = ruleOf(d.id); if (own) l.push(own); else if (you && MD.state.realm.current !== REALM && TES.carried() && MD.combat.zone().pool.some(p => p.enemy === d.id)) l.push(TES.carried()); }
      for (const r of l) {
        if (r === 'redguard' && you) { const q = MD.stats.get().crit, ttk = c.redguard.every * c.redguard.touches / (1 + Math.min(0.95, q)), tte = d.interval / c.redguard.bite; return { fixed: { win: true, ttk, tte, margin: tte / ttk } }; } // three touches, whoever you are
        if (r === 'arena') { const m = TES.mild('arena'), roll = (room && room.roll) || [1.5, 1.5]; o.hp *= m ? Math.min(1, roll[0]) : roll[0]; o.atk *= m ? Math.min(1, roll[1]) : roll[1]; }
        else if (r === 'skyrim' && d.id === c.skyrim.enemy && !TES.mild('skyrim')) { o.hp *= c.skyrim.hp; o.atk *= c.skyrim.atk; }
        else if (r === 'online' && run) o.hp *= 0.75;
        else if (r === 'oblivion' && !TES.mild('oblivion')) { const m = run ? 1 + Math.min(c.oblivion.dungeonMax, c.oblivion.dungeonPer * run.cleared) : 1 + Math.min(c.oblivion.atkMax, c.oblivion.atkPer * st().streak); if (run) o.hp *= m; o.atk *= m; }
        else if (r === 'battlespire') { const m = c.battlespire.str[TES.spireLevel()]; o.hp *= m; o.atk *= m; }
      }
      return o;
    },
    /** Great Sage on the rule of this fight: { k, t } (null: nothing to say). */
    tip(f) {
      const t = st(), c = cfg(), en = f && f.enemy, on = (f && f.tes) || {}, ids = Object.keys(on); if (!t || !en) return null;
      const x = v => '×' + v.toFixed(2), room = TES.room(), id = ids[0], out = (k, text) => ({ k, t: text });
      if (rt().raid) return en.seals > 0 ? out('warn', (en.seals === 1 ? 'One denial is' : TES.count(en.seals) + ' denials are') + ' left. Each breaks only to something Numidium has not met in this fight: another skill, a basic attack, an ally, a burn. Repetition is not an argument.')
        : TES.ordered() ? out('tip', 'Order: skills work in the sequence of your loadout, one after the other, and critical hits are hits. He falls in ten equal parts, two per second at most, so this takes a moment. Every charge is announced: interrupt the Correction.') : null;
      if (!id) return null;
      if (room) return ids.length > 1 ? out('tip', TES.count(ids.length) + ' games share this room: ' + ids.map(r => c.rules[r].card).join(', ') + '. Where their rules contradict each other, both are right.') : null;
      if (id === 'arena') return en.rolled ? out(en.rolled[0] > 1.6 && en.rolled[1] > 1.6 ? 'warn' : 'tip', 'The dice say HP ' + x(en.rolled[0]) + ', attack ' + x(en.rolled[1]) + ', pay ' + x(en.rolled[2]) + '. Notice: I did not roll them.') : null;
      if (id === 'daggerfall') return out('tip', en.risen ? 'This is the same fight in another ending. It does not remember you. I remember it.' : TES.mild(id) ? 'One win in eight pays twice. The second version of the fight has been cancelled.' : 'One win in eight has to be won twice. Both versions pay.');
      if (id === 'morrowind') return out('tip', TES.mild(id) ? 'They miss 30% of their hits. You do not. Please do not mention it to them.' : '30% of all hits miss, yours and theirs. Nothing is lost: the next hit that lands brings the missed ones along, on both sides.');
      if (id === 'oblivion') return out(t.streak >= c.oblivion.rankAt[3] && !TES.mild(id) ? 'warn' : 'tip', 'Streak ' + t.streak + ': +' + Math.round(100 * TES.gateBonus()) + '% pay.' + (TES.mild(id) ? ' The enemies have stopped measuring you.' : ' The enemies measure how hard you hit and dress accordingly. If they become too much, close the gate and begin again.'));
      if (id === 'skyrim') return en.id === c.skyrim.enemy ? out('good', 'A dragon. Triple pay, and Predator has asked for the soul (' + t.souls + '/' + c.skyrim.souls + ').') : out('tip', live.shout > 0 ? 'The next ' + live.shout + ' enemies will leave by air.' : 'There might be a dragon. Probability: ' + Math.round(100 * c.skyrim.chance) + '%. Every third soul becomes a shout that empties the road.');
      if (id === 'online') return out('tip', 'Strangers hit your enemy as well' + (TES.mild(id) ? ', and for once they leave the loot alone.' : '. They also loot it: −25%. In return, nobody here waits for long.'));
      if (id === 'isles') { const m = TES.mood(), n = c.isles.every - t.mood % c.isles.every; return out('tip', (m === 'mania' ? 'Mania: half again as much Essence and XP, half as many materials. ' : 'Dementia: double materials, a quarter less Essence and XP. Keep absorbing. ') + n + ' more fight' + (n === 1 ? '' : 's') + ' until the sky turns over.'); }
      if (id === 'battlespire') return out('tip', 'Level ' + (TES.spireLevel() + 1) + ' of ' + c.battlespire.levels.length + ': enemies ' + x(c.battlespire.str[TES.spireLevel()]) + ', pay ' + x(c.battlespire.pay[TES.spireLevel()]) + '. A defeat sends you back to the first gate.');
      if (id === 'redguard') return out('tip', 'A duel: skills, friends and large numbers do not count here. Three touches. A critical hit counts as two, so critical chance and luck are all you can bring.');
      if (id === 'retired') { const n = TES.energyLeft(); return n > 0 ? out('good', 'Energy ' + n + '/' + c.retired.wins + ': triple pay while it lasts.') : out('warn', 'No energy left: half pay until tomorrow. Suggestion: come back tomorrow. I apologise for that sentence.'); }
      return id === 'sentinel' ? out('tip', 'Estimated completion of this zone: to be announced. +' + Math.round(100 * (c.sentinel.pay - 1)) + '% pay for your patience.') : null;
    },
    /** zone.rates: what a rule means for the pause and the pay on average (offline time, duplicates). */
    rates(z) {
      const c = cfg(), own = z.power >= 1, rule = z.realmId === REALM ? z.z.house : own ? TES.carried() : null; if (!rule) return;
      const mild = own && TES.mild(rule);
      if (rule === 'arena') { if (mild) z.pay *= 1.11; }
      else if (rule === 'daggerfall') { if (mild) z.pay *= 1 + c.daggerfall.chance; else z.rest /= 1 + c.daggerfall.chance; }
      else if (rule === 'morrowind') { const p = c.morrowind.share, n = c.morrowind.flock; z.rest /= 1 + (n - 1) * p; if (!mild) z.pay *= (n * p * c.morrowind.racerPay + 1 - p) / (1 + (n - 1) * p); }
      else if (rule === 'oblivion') { if (own) z.pay *= st().gatePay; }
      else if (rule === 'skyrim') { z.pay *= 1 + c.skyrim.chance * (c.skyrim.pay - 1); z.rest *= 1 - c.skyrim.shout * c.skyrim.chance / c.skyrim.souls; }
      else if (rule === 'online') { z.rest *= c.online.rest; if (!mild) z.pay *= c.online.pay; }
      else if (rule === 'isles') z.pay *= (c.isles.mania.pay + c.isles.dementia.pay) / 2;
      else if (rule === 'battlespire') z.pay *= c.battlespire.pay.reduce((a, b) => a + b, 0) / c.battlespire.pay.length;
      else if (rule === 'redguard') { if (own) z.pay *= c.redguard.pay; } // a duplicate fights as it always does
      else if (rule === 'retired') z.pay *= c.retired.empty;
      else if (rule === 'sentinel') { z.rest *= c.sentinel.rest; z.pay *= c.sentinel.pay; }
    },

    /* ---------- The clerk ---------- */
    /** He waits in the realm until you have signed (once a life). */
    clerkWaits() { const t = st(); return !!t && !t.sign && TES.found() && MD.state.realm.current === REALM; },
    greeting() { const t = st(), g = cfg().greet; return g[Math.min(g.length - 1, t.visits)]; },
    note() { const t = st(), l = cfg().notes; return l[t.visits % l.length]; },
    /** Sign the form: a birth sign for this life, the name on it, and a crime that nobody tells you. → { crime, line } or null */
    register(sign, name) {
      const t = st(), L = cfg(); if (!TES.clerkWaits() || !L.signs.some(x => x.id === sign)) return null;
      const clean = String(name == null ? '' : name).trim(), typed = clean && clean !== MD.state.player.name ? TES.nameTyped(clean) : null; if (typed) MD.state.player.name = typed.name;
      t.sign = sign; t.visits++; t.crime = Math.floor(Math.random() * L.crimes.length); MD.stats.invalidate();
      const s = L.signs.find(x => x.id === sign);
      MD.log('📄 Registered: ' + MD.state.player.name + ', born under ' + s.name + '. ' + L.crimes[t.crime], 'level'); MD.bus.emit('tes:changed');
      return { crime: L.crimes[t.crime], line: typed && typed.line };
    },

    /* ---------- Names that mean something ---------- */
    /** Somebody typed a name (Settings, or on the clerk's form). → { name, line } : the name you get, and what is said about it. Works in every realm. */
    nameTyped(raw) { const r = TES.answer(raw); MD.bus.emit('tes:changed'); return r; },
    answer(raw) {
      const s = MD.state, t = st(), c = cfg(), k = key(raw), name = String(raw).trim().slice(0, 24) || 'Nameless Slime', own = t.alias && t.alias.back != null ? t.alias.back : s.player.name;
      t.alias = null;
      const until = Date.now() + c.aliasMin * 60000;
      if (/^(UNCLE )?SHEO(GORATH)?( THE MADGOD)?$/.test(k)) {
        if (t.job || t.insist >= c.insist - 1) { // his job, or the third time you ask
          t.names.sheogorath = t.names.notSheogorath = true; t.insist = 0;
          return { name: 'Sheogorath', line: t.job ? '🧀 Well, yes. It is on the door, on the throne and on most of the cheese. Welcome back.' : '🧀 "Three times!" says the input field. "All right. It is yours. I have another one at home."' };
        }
        t.names.notSheogorath = true; t.insist++; t.alias = { kind: 'spare', until, back: own };
        return { name: pick(c.spare), line: '🧀 "That one is taken," says the input field. "By me. Here is a spare. I would like it back in ten minutes."' };
      }
      if (/^JYGGALAG( PRINCE OF ORDER)?$/.test(k)) {
        t.names.jyggalag = true; t.alias = { kind: 'order', until, back: own };
        return { name: 'Jyggalag', line: '📐 Correct. Everything will now be put in order. Duration: ten minutes, exactly.' };
      }
      if (k === 'HASKILL') { t.names.haskill = true; return { name: 'Haskill', line: 'Somewhere a chamberlain sighs, puts down the tea and starts to do your work as well.' }; }
      if (k === 'TODD' || k === 'TODD HOWARD') {
        t.names.todd = true; t.releases = Math.min(999, t.releases + 1);
        return { name, line: '🏔 Skyrim has been released again. This one is called "' + D.realms[REALM].zones.find(z => z.id === 'skyrim').name + '".' };
      }
      for (const id in c.heroes) if (c.heroes[id].keys.indexOf(k) >= 0) { t.names[id] = true; return { name, line: c.heroes[id].line }; }
      for (const id in c.others) if (c.others[id].keys.indexOf(k) >= 0) return { name, line: c.others[id].line };
      return { name, line: null };
    },
    heroesNamed() { const t = st(); return Object.keys(cfg().heroes).filter(id => t.names[id]).length; },
    /** Requirement { type: 'tes', key }: secret zones that open by name. */
    check(r) {
      const t = st(), n = (t && t.names) || {};
      if (r.key === 'cyrus') return { ok: !!n.redguard, text: 'Answer to the captain\'s name' };
      if (r.key === 'todd') return { ok: !!n.todd, text: 'Have Skyrim released again' };
      return { ok: false, text: 'Unknown requirement' };
    },
    /** Jyggalag's ten minutes: everything is sorted, numbers are round, and nobody jokes. */
    order() { const t = st(); return !!(t && t.alias && t.alias.kind === 'order'); },
    aliasLeft() { const t = st(); return t && t.alias ? Math.max(0, (t.alias.until - Date.now()) / 1000) : 0; },
    /** Your adviser with the cheese: only while you answer to his name and do his job. */
    madgod() { const t = st(); return !!(t && t.job && MD.state.player.name === 'Sheogorath'); },
    cheeseTip() { const l = cfg().cheese; return l[Math.floor(Date.now() / 45000) % l.length]; },

    /* ---------- The Totem's seven powers ---------- */
    canGive() { const t = st(); return !!t && t.totem.ready > 0; },
    give(id) {
      const t = st(), p = cfg().powers.find(x => x.id === id); if (!p || !TES.canGive()) return false;
      const before = TES.allPowers(); t.totem.ready = 0; t.totem.held = id; t.totem.given[id] = true; MD.stats.invalidate();
      MD.log('🗿 The Totem goes to ' + p.name + ' (' + p.who + '). ' + p.line, 'level');
      if (!before && TES.allPowers()) MD.log('⌛ Now all seven have it. All seven endings are true, nobody is happy, and every one of them pays you, in every life.', 'level');
      MD.bus.emit('tes:changed'); return true;
    },

    /* ---------- The Wabbajack ---------- */
    OUTCOMES: ['big', 'cheese', 'twins', 'boss', 'sorry', 'heal', 'swap', 'elsewhere'],
    /** One of eight things happens to the target (c = { en, s, p, f }). → the damage multiplier of the staff's own hit. */
    wabbajack(c, forced) {
      const t = st(), en = c.en, w = cfg().wabbajack, C = MD.combat, what = forced || pick(TES.OUTCOMES), nm = en && en.name, base = D.abilities.wabbajack.active.mult; if (!en || en.hp <= 0) return 1;
      if (t) t.wabbajack[what] = (t.wabbajack[what] || 0) + 1;
      const say = (text, type) => log('🎭 ' + text, type || 'crit');
      if (what === 'big') { say('The staff thinks about it and decides on lightning, a piano and more lightning.'); return w.big / base; }
      if (what === 'cheese') {
        MD.resources.addItem('cheeseWheel', 1);
        if (en.boss) { say(nm + ' is a very large and very angry cheese for a moment. You keep a slice.'); C.addEnemyStatus('weaken', 8, 0); return w.cheese / base; }
        say(nm + ' is a wheel of cheese now. It rolls away; you are faster.'); C.dealEnemy(en.hp * 2 + 1, 'arcane', 'wabbajack'); return 1;
      }
      if (what === 'twins') { en.maxHp *= w.twins; en.hp *= w.twins; en.rewardMult *= 2; say('There are two of ' + nm + ' now. They both owe you.'); return 1; }
      if (what === 'boss') {
        if (en.boss) { en.atk *= 0.6; say(nm + ' is a rat now, in every respect except its size.'); }
        else { en.maxHp *= w.boss; en.hp *= w.boss; en.atk *= w.boss; en.rewardMult *= w.bossPay; say(nm + ' has been promoted. It has a health bar of its own and music.', 'danger'); }
        return 1;
      }
      if (what === 'sorry') { interrupt(en); C.addEnemyStatus('stun', w.sorry, 0); say(nm + ' stops, thinks about what it has done, and apologises. It means it.', 'good'); return 1; }
      if (what === 'heal') { en.hp = en.maxHp; en.rewardMult *= w.heal; say(nm + ' has never felt better in its life. It is worth a little more now, too.', 'danger'); return 1; }
      if (what === 'swap') {
        const mine = c.p.hp / Math.max(1, c.s.maxHp), its = en.hp / Math.max(1, en.maxHp); c.p.hp = c.s.maxHp * N.clamp(its, 0.05, 1); en.hp = en.maxHp * N.clamp(mine, 0.05, 1);
        say('You and ' + nm + ' swap how you are feeling.', 'skill'); return 1;
      }
      const goods = Object.keys(D.tradeGoods).filter(i => MD.state.realm.unlocked[D.tradeGoods[i].realm] && D.items[i]), it = goods.length ? pick(goods) : 'cheeseWheel';
      MD.resources.addItem(it, w.gift); say('Nothing happens here. Somewhere else, ' + w.gift + '× ' + D.items[it].name + ' fall out of a cupboard, and the cupboard is yours.', 'good'); return 1;
    },

    /* ---------- The Elder Scroll ---------- */
    /** Three floors ahead in every dungeon; until CHIM an open scroll hides names and odds. */
    scrollOpen() { const t = st(); return !!t && t.scroll && MD.abilities.owned('elderScroll'); },
    setScroll(on) { const t = st(); if (!MD.abilities.owned('elderScroll')) return false; t.scroll = !!on; if (t.scroll && MD.dungeons.active()) MD.dungeons.foresee(); MD.bus.emit('dungeon:changed'); return true; },

    /* ---------- Time, saves, reincarnation ---------- */
    tick(dt) {
      const t = st(); if (!t) return; const now = Date.now();
      if (live.zone !== zoneKey()) TES.moved();
      if (t.alias && now >= t.alias.until) {
        const a = t.alias; t.alias = null; MD.state.player.name = a.back || 'Nameless Slime';
        MD.log(a.kind === 'order' ? '📐 The ten minutes are over. Something falls off a shelf. You are ' + MD.state.player.name + ' again.' : '🧀 Somebody has collected the spare name. You are ' + MD.state.player.name + ' again.', 'info'); MD.bus.emit('tes:changed');
      }
      const h = Math.floor(now / 36e5); if (h !== live.hour) { live.hour = h; if (t.sign === 'serpent') MD.stats.invalidate(); }
      if (MD.state.player.name === 'Haskill') { live.sigh += dt; if (live.sigh >= 420) { live.sigh = 0; TES.say('Haskill sighs.', 'info'); } }
    },
    /** Reincarnation: a new prisoner. */
    rebirth() {
      const t = st(); if (!t) return; if (TES.found() || t.visits > 0) t.releases = Math.min(999, t.releases + 1);
      t.sign = null; t.crime = 0; t.streak = 0; t.gatePay = 1; t.souls = 0; t.mood = 0; t.spire = 0; t.totem.held = null; TES.forget(); live.hits = 0; live.hit = 0;
    },
    sanitize(s) {
      const t = s.tes, c = cfg(), int = (v, hi) => N.clamp(Math.floor(+v || 0), 0, hi == null ? 1e15 : hi), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
      if (!c.signs.some(x => x.id === t.sign)) t.sign = null;
      t.crime = int(t.crime, c.crimes.length - 1); t.releases = Math.max(1, int(t.releases, 999)); t.insist = int(t.insist, c.insist);
      for (const k of ['visits', 'streak', 'bestStreak', 'souls', 'dragons']) t[k] = int(t[k]);
      t.mood = int(t.mood, 2 * c.isles.every - 1); t.spire = int(t.spire, c.battlespire.levels.length * c.battlespire.each - 1); t.gatePay = N.clamp(+t.gatePay || 1, 1, 1 + c.oblivion.max);
      if (c.oblivion.gates.indexOf(t.gate) < 0) t.gate = 0;
      t.energy = obj(t.energy); t.energy.day = int(t.energy.day); t.energy.n = int(t.energy.n);
      t.totem = obj(t.totem); t.totem.given = obj(t.totem.given); t.totem.ready = t.totem.ready ? 1 : 0;
      for (const k in t.totem.given) if (!c.powers.some(p => p.id === k)) delete t.totem.given[k]; else t.totem.given[k] = true;
      if (!t.totem.given[t.totem.held]) t.totem.held = null;
      t.names = obj(t.names); for (const k in t.names) if (t.names[k]) t.names[k] = true; else delete t.names[k];
      t.finished = obj(t.finished); for (const k in t.finished) if (!c.rules[k]) delete t.finished[k]; else t.finished[k] = true;
      if (c.main.indexOf(t.carry) < 0 || !t.finished[t.carry]) t.carry = null;
      if (c.main.indexOf(t.chim) < 0) t.chim = null;
      t.wabbajack = obj(t.wabbajack); for (const k in t.wabbajack) if (TES.OUTCOMES.indexOf(k) < 0) delete t.wabbajack[k]; else t.wabbajack[k] = int(t.wabbajack[k]);
      t.scroll = t.scroll !== false; t.job = t.job === true; t.waited = t.waited === true;
      const a = t.alias; t.alias = a && typeof a === 'object' && (a.kind === 'spare' || a.kind === 'order') && isFinite(a.until) ? { kind: a.kind, until: +a.until, back: String(a.back == null ? '' : a.back).slice(0, 24) } : null;
      const run = s.dungeons && s.dungeons.run; if (run && run.id === DUNGEON) {
        const ok = r => c.main.indexOf(r) >= 0, fix = r => { if (r && r.enemy) { r.rules = (Array.isArray(r.rules) ? r.rules : []).filter(ok); if (r.roll && !(Array.isArray(r.roll) && r.roll.length === 2 && r.roll.every(v => v > 0 && v < 10))) delete r.roll; } };
        const tl = obj(run.tl); run.tl = { off: ok(tl.off) ? tl.off : null, both: Array.isArray(tl.both) && tl.both.every(ok) ? tl.both : null };
        for (const r of Array.isArray(run.choices) ? run.choices : []) fix(r); fix(run.room); for (const f in obj(run.ahead)) if (Array.isArray(run.ahead[f])) run.ahead[f].forEach(fix);
      }
    }
  };

  /* ---------- The Dragon Break (MD.dungeons.own) ---------- */
  const DG = MD.dungeons;
  const sharing = f => { let n = 2; for (const [at, k] of DG.def(DUNGEON).rulesAt) if (f >= at) n = k; return n; };
  const pct = v => (v > 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + '%', times = v => '×' + v.toFixed(1);
  const SHRINE = [
    (run, s, p, say) => { MD.combat.healPlayer(s.maxHp * 0.4); say('good', 'Azura answers. She knew that you would come and that you would be hurt, and she is a little smug about both. +40% HP.'); },
    (run, s, p, say) => { const v = run.satchel.essence * 0.4; run.satchel.essence += v; p.hp = Math.max(1, p.hp - s.maxHp * 0.2); say('info', 'Clavicus Vile offers you a deal. His dog shakes its head. You sign: +' + MD.fmt(v) + ' Essence in the satchel, −20% HP.'); },
    (run, s, p, say) => { const id = pick(DG.bosses(DUNGEON)); MD.sage.analyze(id, 25); say('good', 'Hermaeus Mora lets you read one page about ' + D.enemies[id].name + ' and keeps a thought of yours in return. You no longer know which one. (+25 analysis)'); },
    (run, s, p, say) => { p.hp = s.maxHp; run.satchel.essence *= 0.85; say('info', 'Sanguine buys a round. You wake up two rooms later in perfect health, 15% poorer, and engaged to somebody called Moira.'); },
    (run, s, p, say) => { DG.offerBoons(); say('good', 'Nocturnal was never here. Neither is your lantern. In its place lies something you did not own before. Choose a boon.'); },
    (run, s, p, say) => { p.hp = s.maxHp * N.rand(0.3, 1); run.satchel.items.cheeseWheel = (run.satchel.items.cheeseWheel || 0) + 5; say('good', 'Sheogorath picks up. It is the wrong number, but he is glad that you called. You are holding five wheels of cheese and feel different.'); }
  ];
  DG.own(DUNGEON, {
    enter(run) { run.tl = { off: null, both: null }; },
    room(room, run, f) {
      const d = D.enemies[room.enemy], own = d.fused ? d.fused.slice() : [ruleOf(room.enemy)], rest = cfg().main.filter(r => own.indexOf(r) < 0), n = sharing(f);
      while (own.length < n && rest.length) own.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
      room.rules = own;
      room.roll = TES.roll(cfg().arena.dungeonHi).map(v => +v.toFixed(2)); // always: Arena may join later
      if (room.type === 'fight' && TES.roomRules(room, run).indexOf('skyrim') >= 0 && N.chance(cfg().skyrim.dungeon)) room.enemy = cfg().skyrim.enemy;
    },
    again(en, room, run) {
      const on = TES.roomRules(room, run), c = cfg();
      if (on.indexOf('morrowind') >= 0 && en.id === c.morrowind.racer && (room.wave || 1) < c.morrowind.flock) { room.wave = (room.wave || 1) + 1; return true; }
      if (on.indexOf('daggerfall') >= 0 && !room.risen && !TES.mild('daggerfall') && N.chance(c.daggerfall.dungeon)) { room.risen = true; room.wave = 1; TES.say('👥 ' + fill(pick(c.daggerfall.rise), en), 'spawn'); return true; }
      return false;
    },
    loot(loot, room, run) {
      const on = {}, c = cfg(); for (const r of TES.roomRules(room, run)) on[r] = true; let m = 1;
      if (on.arena && room.roll) m *= TES.rollPay(room.roll, c.arena.dungeonHi);
      if (on.daggerfall && (room.risen || (TES.mild('daggerfall') && N.chance(c.daggerfall.dungeon)))) m *= 2;
      if (on.morrowind && room.enemy === c.morrowind.racer) m *= c.morrowind.flock * (TES.mild('morrowind') ? 1 : c.morrowind.racerPay);
      if (on.oblivion) m *= 1 + TES.gateBonus(run.cleared);
      if (on.skyrim && room.enemy === c.skyrim.enemy) m *= c.skyrim.pay;
      if (on.online && !TES.mild('online')) m *= c.online.pay;
      if (run.tl && run.tl.both) m *= 1 + DG.def(DUNGEON).both;
      loot.essence *= m; for (const k in loot.items) loot.items[k] = Math.max(1, Math.round(loot.items[k] * m));
    },
    after(room, run) {
      const d = D.enemies[room.enemy]; if (room.type !== 'boss' || !d.fused) return;
      run.tl = { off: null, both: null }; run.ask = { id: 'timeline', options: d.fused.concat('both') };
    },
    question(run, ask) {
      const c = cfg(), [a, b] = ask.options, only = (x, y) => ({ label: c.rules[x].icon + ' Follow ' + c.rules[x].card, text: 'The rule of ' + c.rules[y].card + ' is switched off until the next guardian.' });
      return { icon: '⌛', title: 'Two games, one corridor', text: 'The guardian is gone, and both of the games it was made of would like to go on from here. Which one do you follow for the next five floors?',
        options: { [a]: only(a, b), [b]: only(b, a), both: { label: '⌛ Neither. Both.', text: 'Both rules apply in every room until the next guardian, and you find ' + Math.round(DG.def(DUNGEON).both * 100) + '% more.' } } };
    },
    answer(run, opt, ask) {
      const [a, b] = ask.options, c = cfg();
      run.tl = opt === 'both' ? { off: null, both: [a, b] } : { off: opt === a ? b : a, both: null };
      MD.log(opt === 'both' ? '⌛ You take both ways at once. It is very crowded.' : '⌛ You follow ' + c.rules[opt].card + '. Behind you, ' + c.rules[run.tl.off].card + ' quietly did not happen.', 'info');
    },
    /** Raphael and Ciel drop the rule that hurts most. */
    pick(run, ask) { const kind = ['skyrim', 'daggerfall', 'online', 'morrowind', 'arena', 'oblivion']; return ask.options.filter(o => o !== 'both').sort((x, y) => kind.indexOf(x) - kind.indexOf(y))[0]; },
    lines(room, run) {
      if (!room.rules) return []; const c = cfg(), both = (run.tl && run.tl.both) || [];
      const text = {
        arena: () => { const r = room.roll || [1, 1], m = TES.mild('arena'), h = m ? Math.min(1, r[0]) : r[0], a = m ? Math.min(1, r[1]) : r[1]; return word(c.arena.hp, h) + ', ' + word(c.arena.atk, a) + ': HP ' + times(h) + ', attack ' + times(a) + ', loot ' + times(TES.rollPay(r, c.arena.dungeonHi)); },
        daggerfall: () => TES.mild('daggerfall') ? 'one time in four: double loot' : room.risen ? 'it got up again: double loot' : 'may get up once: double loot',
        morrowind: () => (TES.mild('morrowind') ? 'only they miss' : '30% of all hits miss') + (room.enemy === c.morrowind.racer ? '; a flock of ' + c.morrowind.flock : ''),
        oblivion: () => run.cleared ? (TES.mild('oblivion') ? '' : pct(Math.min(c.oblivion.dungeonMax, c.oblivion.dungeonPer * run.cleared)) + ' HP and attack, ') + pct(TES.gateBonus(run.cleared)) + ' loot' : 'nobody has grown yet',
        skyrim: () => room.enemy === c.skyrim.enemy ? 'it is a dragon: triple loot and a soul' : 'no dragon. This time',
        online: () => 'already hit by somebody: −25% HP' + (TES.mild('online') ? '' : ', −25% loot')
      };
      return TES.roomRules(room, run).map(r => ({ text: c.rules[r].icon + ' ' + c.rules[r].card + ': ' + text[r](), cls: both.indexOf(r) >= 0 ? 'gold-t' : 'dim' }));
    },
    event(run, id, opt, say) {
      const s = MD.stats.get(), p = MD.state.player;
      if (id === 'daedricShrine' && opt === 'touch') { pick(SHRINE)(run, s, p, say); return true; }
      if (id === 'loadingDoor' && opt === 'wait') { MD.combat.healPlayer(s.maxHp * 0.3); say('good', pick(cfg().tips) + ' (+30% HP)'); return true; }
      if (id === 'unfinishedStairs' && opt === 'jump') {
        if (DG.isBossFloor(run.floor + 1)) { say('info', 'You look down first. One floor below, something very large is asleep, exactly under the hole. You take the finished stairs.'); return true; }
        p.hp = Math.max(1, p.hp - s.maxHp * 0.25); run.floor++; say('good', 'You fall past a man who is falling a little more slowly. He waves. You wave back. One floor skipped, −25% HP.'); return true;
      }
      return false;
    }
  });
  DG.sight = () => (TES.scrollOpen() ? { ahead: 3, blind: TES.chim() ? '' : 'The Elder Scroll is open. You know what is coming, but not what it is called.' } : { ahead: 0, blind: '' });

  /* ---------- Combat rules (MD.combat.rule) ---------- */
  { const C = MD.combat;
    C.rule('spawn.pick', 400, 'tes', c => TES.pickNext(c));
    C.rule('spawn.start', 540, 'tes', c => TES.onSpawn(c.en));
    C.rule('spawn.after', 300, 'tes', c => TES.onAppear(c.en));
    C.rule('hit.guard', 200, 'tes', h => TES.on('redguard') || TES.miss(h)); // a duel: nothing but the sword counts
    C.rule('hit.damage', 1460, 'tes.missed', h => { const f = rt().fight; if (f.missed > 0 && h.opts.source !== 'ally') { h.dmg *= 1 + f.missed / Math.max(0.01, h.mult); f.missed = 0; } });
    C.rule('hit.critMult', 200, 'tes.order', h => { if (TES.ordered()) h.critMult = 1; });
    C.rule('deal.guard', 200, 'tes', c => { if (TES.on('redguard')) return true; if (!(c.en.seals > 0)) return false; if (c.dmg > 0) TES.deny(c.en, c.source || c.element); return true; });
    C.rule('deal.after', 300, 'tes', c => TES.remember(c));
    C.rule('deal.after', 310, 'tes.order', c => { if (TES.ordered()) TES.hold(c.en); }); // one part at a time
    C.rule('attack.avoid', 1000, 'tes.miss', a => TES.foeMiss(a));
    C.rule('attack.damage', 1000, 'tes', a => { const f = a.f; if (f.owed > 0) { a.dmg *= 1 + f.owed / Math.max(0.1, a.mult); f.owed = 0; } if (TES.on('redguard')) a.dmg = a.s.maxHp * cfg().redguard.bite; });
    C.rule('charge.visible', 500, 'tes.order', c => { if (TES.ordered()) { c.v = true; return true; } }); // order announces everything
    C.rule('cast.block', 500, 'tes', c => TES.on('redguard') || (TES.ordered() && TES.turn() !== c.id));
    C.rule('cast.after', 400, 'tes.order', c => { if (TES.ordered() && TES.turn() === c.id) TES.nextTurn(); });
    C.rule('autocast.decide', 200, 'tes.order', c => { if (TES.ordered()) { c.v = true; return true; } }); // cast.block already lets only the next one through
    C.rule('step.status', 300, 'tes', t => TES.step(t));
    C.rule('step.allies', 850, 'tes', t => TES.friends(t));
    C.rule('step.resolve', 200, 'tes', t => TES.resolve(t));
    C.rule('victory.start', 500, 'tes', v => TES.paid(v.en));
    C.rule('victory.kill', 860, 'tes', v => TES.onVictory(v.en));
    C.rule('victory.rest', 100, 'tes', c => TES.rest(c));
    C.rule('defeat.start', 700, 'tes', () => TES.onDefeat());
    C.rule('zone.rates', 100, 'tes', z => TES.rates(z));
  }
  MD.bus.on('zone:changed', () => TES.moved());
  MD.bus.on('state:loaded', () => { TES.forget(); live.hit = 0; live.hits = 0; live.zone = MD.state ? zoneKey() : null; });
  for (const ev of ['raid:changed', 'dungeon:changed']) MD.bus.on(ev, () => { if (MD.state && MD.state.realm.zone === 'shiveringIsles') MD.stats.invalidate(); });
  MD.bus.on('raid:complete', p => {
    const t = st(); if (!t) return;
    if (p.id === 'brassGod') { t.totem.ready = 1; MD.log('🗿 The Brass God stands still. Seven powers hold out seven hands. Who gets the Totem? (Combat tab)', 'level'); MD.bus.emit('tes:changed'); }
    if (p.id === 'greymarch' && !t.job) { t.job = true; MD.log('🧀 Order is gone for another era, and the throne of Madness is empty. Somebody hands you a staff, a cane and a list of cheeses. You are Sheogorath now. (Acting.) You may even use the name.', 'level'); MD.bus.emit('tes:changed'); }
  });
  // Nobody Home: nothing lives in there, so there is nothing to bury. You are back at once.
  MD.bus.on('combat:defeat', () => { const r = rt(); if (MD.state && r.phase === 'recovering' && MD.abilities.owned('emptySoul')) r.timer = Math.min(r.timer, 0.2); });

  /* Jyggalag's ten minutes: every number is a round number (display only; the UI files take MD.fmt after this script). */
  const fmt0 = MD.fmt;
  MD.fmt = function (v, d) { return isFinite(v) && v !== 0 && TES.order() ? fmt0(Number(Number(v).toPrecision(1)), 0).replace(/\.0+(?=\D|$)/, '') : fmt0(v, d); };
})(window.MD);

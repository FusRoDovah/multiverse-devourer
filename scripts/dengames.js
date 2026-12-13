/* scripts/dengames.js — more games in the Gamblers' Den (v1.70.0): D'Arby's cat bet and coin glass (they share his patience
   with poker), Kazuma's rock-paper-scissors table with Aqua, and Terence's second floor (F-MEGA, "Oh! That's a Baseball!").
   state.den.games = { cat:{ won, lost, caught, bet: null|{ stake, his, rigged, target, tell, suspicious } }, coin:{ won, lost, game: null|{ stake, coins, mineCheated } },
                       rps:{ purse, purseAt, won, lost, draws, saves, streak, best },
                       fmega:{ won, lost }, baseball:{ won, lost, game: null|{ hits, strikes, standLeft, log } } }
   Every function takes an optional rng (tests). Live play only, like the rest of the Den. */
(function (MD) {
  'use strict';
  const G = () => MD.data.denGames, DN = () => MD.den;
  const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
  const DG = MD.denGames = {
    st() { return MD.state.den.games; },
    pay(stake) { MD.resources.spend('essence', stake); },
    win(n) { if (n > 0) MD.resources.add('essence', n); },
    chip(n) { if (n > 0) MD.resources.addItem('soulChip', n); },

    /* ================= The cat bet ================= */
    canCat(i) { const s = G().cat.stakes[i]; return s != null && DN().unlocked() && !DN().st().hand && !DG.st().cat.bet && DN().patience() >= MD.mgs.patienceCost() && MD.resources.canAfford('essence', s); },
    /** Deal the plates: D'Arby takes one; Great Sage watches the cat. Returns the bet (kept until resolved). */
    catDeal(i, rng) {
      if (!DG.canCat(i)) return null;
      const r = rng || Math.random, c = G().cat, stake = c.stakes[i];
      DG.pay(stake); DN().st().patience -= MD.mgs.patienceCost();
      const his = Math.floor(r() * 3), rigged = r() < c.rigChance;
      // where the cat will go: his plate if rigged; otherwise a plate, or nowhere (it wanders off)
      const target = rigged ? his : r() < c.nobodyChance ? -1 : Math.floor(r() * 3);
      const tellRight = r() < DN().tellChance();
      const tell = tellRight ? target : pick([-1, 0, 1, 2].filter(x => x !== target), r);
      const suspicious = rigged ? r() < DN().catchChance() : (!DN().sp() && !MD.mgs.telepathy() && r() < 0.05);
      DG.st().cat.bet = { stake, his, rigged, target, tell, suspicious };
      MD.bus.emit('den:changed');
      return DG.st().cat.bet;
    },
    /** choice: plate 0..2 (not his) or 'accuse'. */
    catPlay(choice) {
      const st = DG.st().cat, b = st.bet, c = G().cat; if (!b) return null;
      let outcome, back = 0;
      if (choice === 'accuse') {
        if (b.rigged) { outcome = 'caught'; back = b.stake * c.accuseWin; st.caught++; DG.chip(1); }
        else { outcome = 'falseAccusation'; MD.resources.spend('essence', Math.min(b.stake, MD.state.resources.essence)); }
      } else {
        const p = +choice; if (!(p >= 0 && p <= 2) || p === b.his) return null;
        outcome = b.target === p ? 'win' : b.target === -1 ? 'push' : 'lose';
        if (outcome === 'win') back = b.stake * c.payout; else if (outcome === 'push') back = b.stake;
      }
      DG.win(back);
      if (outcome === 'win' || outcome === 'caught') { st.won++; DG.score(outcome === 'caught' ? 'catCaught' : 'cat'); } else if (outcome !== 'push') st.lost++;
      const res = Object.assign({ outcome, back, delta: back - b.stake - (outcome === 'falseAccusation' ? b.stake : 0), choice }, b);
      st.bet = null;
      MD.log('🐈 The cat bet: ' + ({ win: 'the cat eats from your plate!', lose: 'the cat eats from ' + (b.target === b.his ? 'D\'Arby\'s' : 'the other') + ' plate', push: 'the cat wanders off — bets returned', caught: 'it was D\'Arby\'s own trained cat — you called it!', falseAccusation: 'a false accusation; D\'Arby smiles' })[outcome] + '.', outcome === 'win' || outcome === 'caught' ? 'good' : 'info');
      MD.bus.emit('den:changed');
      return res;
    },

    /* ================= The coin glass ================= */
    spill(n) { const c = G().coin; return Math.min(0.95, c.spillBase + c.spillPer * n); },
    canCoin(i) { const s = G().coin.stakes[i]; return s != null && DN().unlocked() && !DG.st().coin.game && DN().patience() >= MD.mgs.patienceCost() && MD.resources.canAfford('essence', s); },
    coinStart(i) {
      if (!DG.canCoin(i)) return null;
      const stake = G().coin.stakes[i]; DG.pay(stake); DN().st().patience -= MD.mgs.patienceCost();
      DG.st().coin.game = { stake, coins: 0, log: [] };
      MD.bus.emit('den:changed'); return DG.st().coin.game;
    },
    /** Your turn: 'drop' | 'cheat' | 'quit'. Then D'Arby drops one. Returns { end?, log }. */
    coinPlay(action, rng) {
      const r = rng || Math.random, st = DG.st().coin, g = st.game, c = G().coin; if (!g) return null;
      if (action === 'quit') { DG.win(g.stake * c.giveUpKeep); return DG.coinEnd('quit'); }
      if (action !== 'drop' && action !== 'cheat') return null;
      // you
      if (action === 'cheat' && r() < c.cheatSeen) { g.log.push({ who: 'you', seen: true }); return DG.coinEnd('seen'); }
      const p = DG.spill(g.coins) * (action === 'cheat' ? c.cheatFactor : 1);
      if (r() < p) { g.log.push({ who: 'you', spill: true }); return DG.coinEnd('spilled'); }
      g.coins++; g.log.push({ who: 'you', cheat: action === 'cheat' });
      // D'Arby
      const cheats = r() < c.hisCheat;
      if (cheats && r() < DN().catchChance()) { g.log.push({ who: 'him', caught: true }); return DG.coinEnd('caught'); }
      if (!cheats && r() < DG.spill(g.coins)) { g.log.push({ who: 'him', spill: true }); return DG.coinEnd('won'); }
      g.coins++; g.log.push({ who: 'him', cheat: cheats });
      if (g.coins >= c.maxCoins) return DG.coinEnd('draw');
      MD.bus.emit('den:changed');
      return { log: g.log, coins: g.coins };
    },
    coinEnd(end) {
      const st = DG.st().coin, g = st.game, c = G().coin;
      if (end === 'won') DG.win(g.stake * c.payout);
      else if (end === 'caught') { DG.win(g.stake * c.payout); DG.chip(1); }
      else if (end === 'draw') DG.win(g.stake);
      if (end === 'won' || end === 'caught') { st.won++; DG.score(end === 'caught' ? 'coinCaught' : 'coin'); } else if (end === 'spilled' || end === 'seen') st.lost++;
      st.game = null;
      MD.log('🥃 The coin glass: ' + ({ won: 'D\'Arby spills it!', caught: 'you catch D\'Arby\'s trick coin — the glass is yours', spilled: 'you spill it', seen: 'D\'Arby sees your trick. "A cheat that is noticed is no cheat at all."', quit: 'you walk away and keep half your stake', draw: 'the glass is full of coins and nobody spilled — a draw' })[end] + ' (' + g.coins + ' coin' + (g.coins === 1 ? '' : 's') + ').', end === 'won' || end === 'caught' ? 'good' : 'info');
      MD.bus.emit('den:changed');
      return { end, coins: g.coins, log: g.log };
    },

    /* ================= Kazuma's table: rock-paper-scissors with Aqua ================= */
    rpsUnlocked() { return DN().unlocked() && MD.evolution.checkAll(G().rps.unlock).ok; },
    purse(now) {
      const st = DG.st().rps, c = G().rps, t = now == null ? Date.now() : now, per = 3600000 / c.perHour;
      if (st.purse >= c.purse) { st.purseAt = t; return st.purse; }
      const n = Math.floor((t - st.purseAt) / per);
      if (n > 0) { st.purse = Math.min(c.purse, st.purse + n); st.purseAt += n * per; if (st.purse >= c.purse) st.purseAt = t; }
      return st.purse;
    },
    luckSave() { const c = G().rps; return Math.min(c.luckSaveMax, c.luckSave * (MD.stats.get().luck || 0)); },
    rpsHint() { const c = G().rps; return Math.min(c.hintMax, c.hintBase + c.hintPerSageTier * MD.evolution.tier('greatSage')); },
    /** Aqua's next throw and Great Sage's read on it (kept until you throw). */
    rpsNext: null,
    rpsPeek(rng) {
      if (DG.rpsNext) return DG.rpsNext;
      const r = rng || Math.random, ks = Object.keys(MD.data.rpsMoves), hers = pick(ks, r);
      return (DG.rpsNext = { hers, hint: r() < DG.rpsHint() ? hers : pick(ks.filter(k => k !== hers), r) });
    },
    canRps(i) { const s = G().rps.stakes[i]; return s != null && DG.rpsUnlocked() && DG.purse() >= 1 && MD.resources.canAfford('essence', s); },
    rps(i, mine, rng) {
      if (!DG.canRps(i) || !MD.data.rpsMoves[mine]) return null;
      const r = rng || Math.random, st = DG.st().rps, c = G().rps, stake = c.stakes[i], M = MD.data.rpsMoves;
      const nx = DG.rpsPeek(r); DG.rpsNext = null;
      let res = M[mine].beats === nx.hers ? 'win' : M[nx.hers].beats === mine ? 'lose' : 'draw', saved = false;
      if (res === 'lose' && r() < DG.luckSave()) { res = 'draw'; saved = true; st.saves++; }
      if (res === 'draw') { st.draws++; MD.bus.emit('den:changed'); return { res, mine, hers: nx.hers, saved }; } // a draw costs nothing; throw again
      st.purse--; DG.pay(stake);
      if (res === 'win') { DG.win(stake * c.payout); st.won++; DG.score('rps'); st.streak++; st.best = Math.max(st.best, st.streak); if (st.streak % c.streakChip === 0) DG.chip(1);
        if (st.won >= MD.data.utilityConfig.rpsWins && !MD.abilities.owned('partyTricks')) MD.abilities.acquire('partyTricks', 'Aqua pays her debts in party tricks'); }
      else { st.lost++; st.streak = 0; }
      MD.bus.emit('den:changed');
      return { res, mine, hers: nx.hers, saved, stake };
    },

    /* ================= Terence's second floor ================= */
    floor2() { return DN().unlocked() && DN().freed('terence'); },
    canFloor2() { return DG.floor2() && !DG.st().baseball.game && !DN().st().match && MD.resources.canAfford('essence', G().floor2.entry); },
    /** First win: the game's prize (gear) and chips; later wins: chips. */
    reward(kind) {
      const st = DG.st()[kind], f = G().floor2, first = !st.won, gear = kind === 'fmega' ? 'fmegaCartridge' : 'terenceBaseball';
      st.won++; DG.chip(first ? f.firstWinChips : f.winChips); DG.score(kind);
      let got = null; if (first && !MD.equipment.owned(gear)) { MD.equipment.gain(gear, 'raid'); got = gear; }
      return { chips: first ? f.firstWinChips : f.winChips, gear: got };
    },
    /** F-MEGA: pay the entry, then the UI runs the timing bar; finish with the marks. */
    fmegaStart() { if (!DG.canFloor2()) return false; DG.pay(G().floor2.entry); MD.bus.emit('den:changed'); return true; },
    fmegaScore(marks) { return marks.reduce((a, m) => a + (m === 'perfect' ? 2 : m === 'good' ? 1 : 0), 0); },
    fmegaJudge(pos, center) { const f = G().fmega, d = Math.abs(pos - center); return d <= f.perfect ? 'perfect' : d <= f.good ? 'good' : 'miss'; },
    fmegaFinish(marks) {
      const score = DG.fmegaScore(marks), won = score >= G().fmega.need, st = DG.st().fmega;
      let rw = null; if (won) rw = DG.reward('fmega'); else st.lost++;
      MD.log('🏎 F-MEGA: ' + (won ? 'you beat Terence on the last corner! +' + rw.chips + ' 🪙' + (rw.gear ? ' and the F-MEGA Cartridge' : '') : 'Terence wins by a car length. "Close, but I read every line you took."'), won ? 'good' : 'warn');
      MD.bus.emit('den:changed');
      return { won, score, need: G().fmega.need, reward: rw };
    },
    /** Baseball. */
    bbRead() { const b = G().baseball, s = MD.stats.get(); return Math.max(0.1, Math.min(0.9, b.read - (s.mindProtection ? b.readMind : 0) - b.readPerSageTier * MD.evolution.tier('greatSage'))); },
    bbStart() {
      if (!DG.canFloor2()) return null;
      DG.pay(G().floor2.entry);
      const g = DG.st().baseball.game = { hits: 0, strikes: 0, standLeft: MD.state.stand ? G().baseball.standPitches : 0, log: [] };
      MD.bus.emit('den:changed'); return g;
    },
    /** pitch: a pitch id, or 'stand' (your Stand throws: random, and Atum cannot read a choice you never made). */
    bbPitch(pitch, rng) {
      const r = rng || Math.random, st = DG.st().baseball, g = st.game, b = G().baseball, P = Object.keys(MD.data.pitches); if (!g) return null;
      let mine = pitch, read = false;
      if (pitch === 'stand') { if (g.standLeft < 1 || !MD.state.stand) return null; g.standLeft--; mine = pick(P, r); }
      else { if (!MD.data.pitches[pitch]) return null; read = r() < DG.bbRead(); }
      const guess = read ? mine : pick(P, r), hit = guess === mine;
      if (hit) g.hits++; else g.strikes++;
      g.log.push({ mine, guess, hit, read, stand: pitch === 'stand' });
      let end = null;
      if (g.hits >= b.hitsToLose) end = 'lost'; else if (g.strikes >= b.strikesToWin) end = 'won';
      if (!end) { MD.bus.emit('den:changed'); return { pitch: g.log[g.log.length - 1], game: g }; }
      st.game = null;
      let rw = null; if (end === 'won') rw = DG.reward('baseball'); else st.lost++;
      MD.log('⚾ Oh! That\'s a Baseball!: ' + (end === 'won' ? 'Terence cannot read your pitches any more — you win! +' + rw.chips + ' 🪙' + (rw.gear ? ' and Terence\'s Baseball' : '') : 'Terence hits your third pitch out of the park.'), end === 'won' ? 'good' : 'warn');
      MD.bus.emit('den:changed');
      return { end, pitch: g.log[g.log.length - 1], game: g, reward: rw };
    },
    /* ================= High-Roller Night (weekly) ================= */
    week(now) { return MD.rift.week(now); },
    /** This week's record (rolls over on Monday 00:00 UTC; the old week goes to the history). */
    hr(now) {
      const w = MD.state.den.week, k = DG.week(now);
      if (w.id !== k) {
        if (w.id >= 0 && w.points > 0) { w.history.unshift({ week: w.id, points: w.points }); w.history.length = Math.min(w.history.length, MD.data.highRoller.history); }
        w.id = k; w.points = 0; w.rps = 0; w.claimed = 0;
      }
      return w;
    },
    /** Points for a Den win; pays the milestones reached. */
    score(kind, now) {
      const H = MD.data.highRoller, w = DG.hr(now); let p = H.points[kind] || 0; if (!p) return 0;
      if (kind === 'rps') { if (w.rps >= H.rpsCap) return 0; w.rps += p; }
      w.points += p; w.best = Math.max(w.best, w.points);
      while (w.claimed < H.milestones.length && w.points >= H.milestones[w.claimed].at) {
        const m = H.milestones[w.claimed++]; DG.chip(m.chips);
        MD.log('🎰 High-Roller Night: ' + m.at + ' points this week — +' + m.chips + ' 🪙 Soul Chips.', 'loot');
      }
      return p;
    },
    bbForfeit() { if (!DG.st().baseball.game) return false; DG.st().baseball.game = null; DG.st().baseball.lost++; MD.bus.emit('den:changed'); return true; }
  };
})(window.MD);

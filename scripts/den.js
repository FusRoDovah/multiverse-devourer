/* den.js — the Gamblers' Den: poker with Daniel J. D'Arby, Terence T. D'Arby's game room, the Soul Chip counter.
   state.den = { patience, patienceAt, hands, won, lost, streak, best, caught, hand, dolls:{ id: true }, matches, match }
   hand  = null | { stake, mine, his, cheated, tell, suspicious, raised }
   match = null | { doll, me, him, rounds, planned, hint, log:[…] } */
(function (MD) {
  'use strict';
  const C = () => MD.data.denConfig, MV = () => MD.data.denMoves;
  const band = v => v <= 5 ? 'weak' : v <= 9 ? 'medium' : 'strong';
  const BANDS = ['weak', 'medium', 'strong'];
  const counterOf = m => Object.keys(MD.data.denMoves).find(k => MD.data.denMoves[k].beats === m);

  const DN = MD.den = {
    st() { return MD.state.den; },
    unlocked() { return MD.evolution.checkAll(C().unlock).ok; },
    analysis() { return MD.sage.analysis('darby') / 100; },
    sp() { return MD.state.stand === 'starPlatinum'; },

    /* ================= Poker with Daniel J. D'Arby ================= */
    patience(now) {
      const st = DN.st(), t = now || Date.now(), per = 3600000 / C().handsPerHour;
      if (st.patience >= C().handsPerHour) { st.patienceAt = t; return st.patience; }
      const n = Math.floor((t - st.patienceAt) / per);
      if (n > 0) { st.patience = Math.min(C().handsPerHour, st.patience + n); st.patienceAt += n * per; if (st.patience >= C().handsPerHour) st.patienceAt = t; }
      return st.patience;
    },
    nextPatience() { const per = 3600000 / C().handsPerHour; return DN.st().patienceAt + per; },
    tellChance() { if (MD.mgs.telepathy()) return 1; return Math.min(0.95, C().tellBase + C().tellPerAnalysis * DN.analysis()); },
    catchChance() { if (MD.mgs.telepathy()) return 1; return DN.sp() ? C().catchStarPlatinum : Math.min(0.9, C().catchBase + C().catchPerAnalysis * DN.analysis()); },
    canDeal(i) {
      const s = C().stakes[i]; if (s == null || !DN.unlocked() || DN.st().hand || DN.patience() < MD.mgs.patienceCost()) return false;
      return MD.resources.canAfford('essence', s * 2); // the ante, and enough to raise or be accused
    },
    deal(i, rng) {
      if (!DN.canDeal(i)) return null;
      const r = rng || Math.random, st = DN.st(), cfg = C(), stake = cfg.stakes[i];
      MD.resources.spend('essence', stake);
      st.patience -= MD.mgs.patienceCost(); st.hands++;
      const mine = 1 + Math.floor(r() * 13); let his = 1 + Math.floor(r() * 13);
      const cheated = r() < cfg.cheatChance; if (cheated) his = Math.min(13, his + cfg.cheatBoost);
      const truth = band(his);
      const tell = r() < DN.tellChance() ? truth : BANDS.filter(b => b !== truth)[Math.floor(r() * 2)];
      const suspicious = cheated ? r() < DN.catchChance() : (!DN.sp() && !MD.mgs.telepathy() && r() < 0.05);
      st.hand = { stake, mine, his, cheated, tell, suspicious, raised: false };
      MD.bus.emit('den:changed');
      return st.hand;
    },
    /** fold · call · raise · accuse. Returns { outcome, delta, ... }. */
    act(action, rng) {
      const st = DN.st(), h = st.hand, cfg = C(), r = rng || Math.random; if (!h) return null;
      let back = 0, outcome, folded = false;
      if (action === 'fold') { outcome = 'fold'; }
      else if (action === 'accuse') {
        if (h.cheated) { back = 3 * h.stake; outcome = 'caught'; st.caught++; MD.resources.addItem('soulChip', 1); }
        else { MD.resources.spend('essence', Math.min(h.stake, MD.state.resources.essence)); outcome = 'falseAccusation'; }
      } else if (action === 'call' || action === 'raise') {
        if (action === 'raise') {
          MD.resources.spend('essence', Math.min(h.stake, MD.state.resources.essence)); h.raised = true;
          if (band(h.his) === 'weak' && !h.cheated && r() < cfg.foldWeak) { back = 3 * h.stake; outcome = 'heFolds'; folded = true; }
        }
        if (!folded) {
          const pot = (h.raised ? 4 : 2) * h.stake;
          if (h.mine > h.his) { back = pot; outcome = 'win'; } else if (h.mine === h.his) { back = pot / 2; outcome = 'tie'; } else outcome = 'lose';
        }
      } else return null;
      if (back > 0) MD.resources.add('essence', back);
      const spent = h.stake * (h.raised ? 2 : 1) + (outcome === 'falseAccusation' ? h.stake : 0);
      const delta = back - spent;
      const won = outcome === 'win' || outcome === 'heFolds' || outcome === 'caught';
      if (won) { MD.denGames.score(outcome === 'caught' ? 'pokerCaught' : 'poker'); st.won++; st.streak++; st.best = Math.max(st.best, st.streak); if (st.streak % cfg.streakChip === 0) MD.resources.addItem('soulChip', 1); }
      else if (outcome !== 'tie') { st.lost++; st.streak = 0; }
      const res = Object.assign({ outcome, delta, won }, h);
      st.hand = null;
      MD.log('🃏 Poker: ' + ({ fold: 'you fold', caught: 'you catch D\'Arby cheating!', falseAccusation: 'a false accusation — D\'Arby is delighted', win: 'you win the hand', tie: 'a tie', lose: 'D\'Arby wins the hand', heFolds: 'D\'Arby folds' })[outcome] + ' (' + (delta >= 0 ? '+' : '−') + MD.fmt(Math.abs(delta)) + ' Essence).', won ? 'good' : outcome === 'tie' ? 'info' : 'warn');
      MD.bus.emit('den:changed');
      return res;
    },

    /* ================= Terence T. D'Arby's game room ================= */
    dollIndex(id) { return MD.data.soulDolls.findIndex(d => d.id === id); },
    freed(id) { return !!DN.st().dolls[id]; },
    /** The next doll to challenge (or a freed one to replay for chips). The final match needs every doll freed. */
    canChallenge(id) {
      const i = DN.dollIndex(id), D = MD.data.soulDolls; if (i < 0 || !DN.unlocked() || DN.st().match) return false;
      if (!D.slice(0, i).every(d => DN.freed(d.id))) return false;
      return MD.resources.canAfford('essence', C().entry);
    },
    readChance(id) {
      const s = MD.stats.get(), i = DN.dollIndex(id), cfg = C();
      return Math.max(0.1, Math.min(0.9, cfg.readBase + cfg.readPerDoll * i - (s.mindProtection ? cfg.readMind : 0) - cfg.readPerSageTier * MD.evolution.tier('greatSage')));
    },
    hintChance() { const cfg = C(); return Math.min(cfg.hintMax, cfg.hintBase + cfg.hintPerSageTier * MD.evolution.tier('greatSage') + cfg.hintLuck * MD.stats.get().luck); },
    plan(m, r) {
      const ks = Object.keys(MV());
      m.planned = ks[Math.floor(r() * 3)];
      m.hint = r() < DN.hintChance() ? m.planned : ks.filter(k => k !== m.planned)[Math.floor(r() * 2)];
    },
    challenge(id, rng) {
      if (!DN.canChallenge(id)) return null;
      const r = rng || Math.random;
      MD.resources.spend('essence', C().entry);
      const m = DN.st().match = { doll: id, me: 0, him: 0, rounds: 0, planned: null, hint: null, log: [] };
      DN.plan(m, r);
      DN.st().matches++;
      MD.bus.emit('den:changed');
      return m;
    },
    /** Play a round: 'strike' | 'guard' | 'feint', or 'stand' (your Stand picks at random — Atum cannot read it). */
    play(move, rng) {
      const st = DN.st(), m = st.match, r = rng || Math.random; if (!m) return null;
      const ks = Object.keys(MV());
      let mine = move;
      if (move === 'stand') { if (!st || !MD.state.stand) return null; mine = ks[Math.floor(r() * 3)]; }
      else if (!MV()[move]) return null;
      const read = move !== 'stand' && r() < DN.readChance(m.doll);
      const his = read ? counterOf(mine) : m.planned;
      const res = MV()[mine].beats === his ? 'win' : MV()[his].beats === mine ? 'lose' : 'draw';
      if (res === 'win') m.me++; else if (res === 'lose') m.him++;
      m.rounds++;
      m.log.push({ mine, his, res, read, stand: move === 'stand' });
      let end = null;
      if (m.me >= 3) end = 'won'; else if (m.him >= 3 || m.rounds >= 9) end = 'lost'; // the house wins long matches
      if (end) return DN.finish(end);
      DN.plan(m, r);
      MD.bus.emit('den:changed');
      return { round: m.log[m.log.length - 1], match: m };
    },
    finish(end) {
      const st = DN.st(), m = st.match, doll = MD.data.soulDolls[DN.dollIndex(m.doll)], cfg = C();
      const out = { end, doll: doll.id, round: m.log[m.log.length - 1], match: m, chips: 0, stand: null };
      if (end === 'won') {
        const first = !st.dolls[doll.id];
        out.chips = first ? cfg.firstWinChips : cfg.winChips; MD.denGames.score('doll');
        MD.resources.addItem('soulChip', out.chips);
        if (first) {
          st.dolls[doll.id] = true;
          if (!MD.abilities.owned(doll.stand)) { MD.abilities.acquire(doll.stand, 'den'); out.stand = doll.stand; }
        }
        MD.log('🎮 You beat Terence ' + (doll.final ? 'himself' : 'for ' + doll.name + '\'s soul') + '!' + (out.stand ? ' Great Sage reads the freed soul: 「' + MD.data.abilities[doll.stand].name + '」.' : '') + ' +' + out.chips + ' Soul Chips.', 'level');
      } else MD.log('🎮 Terence wins. "I could read every yes and no in your soul."', 'warn');
      st.match = null;
      MD.bus.emit('den:changed');
      return out;
    },
    forfeit() { if (!DN.st().match) return false; DN.st().match = null; MD.log('🎮 You leave Terence\'s table.', 'info'); MD.bus.emit('den:changed'); return true; },

    /* ================= The Soul Chip counter ================= */
    canBuy(id) {
      const it = MD.data.denShop[id]; if (!it || !DN.unlocked() || MD.resources.itemCount('soulChip') < it.cost) return false;
      if (it.lab && !MD.avatars.on()) return false;
      if (it.give.flag && DN.st().bought[it.give.flag]) return false;
      if (it.give.refill === 'patience' && DN.patience() >= C().handsPerHour) return false;
      if (it.give.refill === 'purse' && (!MD.denGames.rpsUnlocked() || MD.denGames.purse() >= MD.data.denGames.rps.purse)) return false;
      return !(it.give.equip && MD.equipment.owned(it.give.equip));
    },
    buy(id) {
      if (!DN.canBuy(id)) return false;
      const it = MD.data.denShop[id];
      MD.resources.spendItem('soulChip', it.cost);
      if (it.give.item) MD.resources.addItem(it.give.item, it.give.n || 1);
      if (it.give.equip) MD.equipment.gain(it.give.equip, 'raid');
      if (it.give.fragments) MD.resources.add('fragments', it.give.fragments);
      if (it.give.flag) DN.st().bought[it.give.flag] = true;
      if (it.give.refill === 'patience') { DN.st().patience = C().handsPerHour; DN.st().patienceAt = Date.now(); }
      if (it.give.refill === 'purse') { const g = MD.denGames.st().rps; g.purse = MD.data.denGames.rps.purse; g.purseAt = Date.now(); }
      MD.log('🪙 Soul Chip counter: ' + it.name + '.', 'loot');
      MD.bus.emit('den:changed');
      return true;
    }
  };
})(window.MD);

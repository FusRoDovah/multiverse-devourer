/* ui/panels/den.js — the den panel (PANELS.den).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle, U } = K;

  /* ---------------- Gamblers' Den ---------------- */
  PANELS.den = {
    cardFace(v) { const n = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[v] || String(v); return '<span class="pk-card">' + n + '</span>'; },
    poker() {
      const DN = MD.den, cfg = MD.data.denConfig, st = MD.state.den, h = st.hand, last = U.den.last;
      const pat = DN.patience();
      const stats = '<span class="dim" style="font-size:12.5px">Hands won ' + st.won + ' · lost ' + st.lost + ' · best streak ' + st.best + ' · cheats caught ' + st.caught + '</span>';
      const odds = '<div class="dim" style="font-size:12.5px">Great Sage reads his tell ' + Math.round(DN.tellChance() * 100) + '% right (analyse D\'Arby to improve it) · spots a cheat ' + Math.round(DN.catchChance() * 100) + '%' + (DN.sp() ? ' (Star Platinum sees everything)' : ' (Star Platinum summoned: always)') + '.</div>';
      let body;
      if (h) {
        const B = { weak: 'a weak card (2–5)', medium: 'a middling card (6–9)', strong: 'a strong card (10–K)' };
        body = '<div class="pk-table"><div><div class="kicker">Your card</div>' + PANELS.den.cardFace(h.mine) + '</div><div><div class="kicker">D\'Arby</div><span class="pk-card back">🂠</span></div>' +
          '<div class="pk-read"><div>Stake ◆ ' + fmt(h.stake) + (h.raised ? ' (raised)' : '') + '</div><div>Great Sage: his tell says <b>' + B[h.tell] + '</b>.</div>' +
          (h.suspicious ? '<div class="c-warn"><b>Great Sage: his fingers moved. Osiris may have swapped his card.</b></div>' : '<div class="dim">Great Sage notices nothing odd.</div>') + '</div></div>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="btn" data-action="pokerAct" data-v="fold">Fold (lose the ante)</button><button class="btn primary" data-action="pokerAct" data-v="call">Call — showdown, win ×2</button>' +
          '<button class="btn" data-action="pokerAct" data-v="raise">Raise — ×2 stakes; he may fold a weak hand</button><button class="btn danger" data-action="pokerAct" data-v="accuse" data-tip="If he cheated you win three stakes and a Soul Chip. If he did not, you pay a stake as penalty.">Accuse him of cheating</button></div>';
      } else {
        const R = { fold: 'You folded.', caught: '<b class="c-good">You caught him cheating!</b> "…Good grief."', falseAccusation: '<b class="c-warn">He did not cheat.</b> You pay the penalty.', win: '<b class="c-good">You win the hand.</b>', tie: 'A tie — stakes returned.', lose: '<b class="c-warn">D\'Arby wins.</b>', heFolds: '<b class="c-good">D\'Arby folds.</b>' };
        body = (last ? '<div class="pk-last">' + R[last.outcome] + ' You had ' + PANELS.den.cardFace(last.mine) + ', he had ' + PANELS.den.cardFace(last.his) + (last.cheated ? ' <span class="c-warn">(swapped by Osiris)</span>' : '') + ' → <b>' + (last.delta >= 0 ? '+' : '−') + '◆ ' + fmt(Math.abs(last.delta)) + '</b></div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' + cfg.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="deal" data-i="' + i + '" data-can="deal:' + i + '">Deal · ante ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🃏 Poker with Daniel J. D\'Arby</h3><span class="kicker">patience <span data-k="pat">' + pat + '</span>/' + cfg.handsPerHour + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">One card each, A low to K high. D\'Arby cheats now and then (Osiris swaps his card for a better one). Every ' + cfg.streakChip + ' hands won in a row earns a 🪙 Soul Chip; catching him cheating earns one too. He plays ' + cfg.handsPerHour + ' hands an hour.</p>' +
        (MD.mgs.has('telepathy') ? '<div style="margin:6px 0">' + toggle(MD.mgs.telepathy(), 'mgsTelepathy', '🧠 Telepathy: every tell true and every cheat called (each game costs ' + MD.data.minigameConfig.telepathyPatience + ' patience)') + '</div>' : '') +
        body + '<div style="margin-top:8px">' + odds + stats + '</div></div>';
    },
    terence() {
      const DN = MD.den, cfg = MD.data.denConfig, st = MD.state.den, m = st.match, D = MD.data.soulDolls, MV = MD.data.denMoves;
      const dolls = D.map((d, i) => { const fr = DN.freed(d.id), open = D.slice(0, i).every(x => DN.freed(x.id));
        return '<div class="doll' + (fr ? ' freed' : open ? '' : ' locked') + '"><div>' + (open || fr ? d.icon + ' <b>' + esc(d.name) + '</b>' : '❔ <b>???</b>') + '</div><div class="dim" style="font-size:12px">' + (fr ? 'freed · 「' + esc(MD.data.abilities[d.stand].name) + '」' : open ? 'Atum reads you ' + Math.round(DN.readChance(d.id) * 100) + '%' : 'free the dolls before it') + '</div>' +
          (open ? '<button class="btn sm' + (fr ? '' : ' primary') + '" data-action="dollGo" data-id="' + d.id + '" data-can="dollGo:' + d.id + '">' + (fr ? 'Replay · +' + cfg.winChips + ' 🪙' : d.final ? 'Challenge Terence' : 'Play for the soul') + '</button>' : '') + '</div>'; }).join('');
      let match = '';
      if (m) {
        const d = D.find(x => x.id === m.doll), hint = MV[m.hint];
        const log = m.log.slice(-5).map(x => '<li>' + (x.stand ? '「Stand」 ' : '') + MV[x.mine].icon + ' vs ' + MV[x.his].icon + ' — ' + (x.res === 'win' ? '<b class="c-good">won</b>' : x.res === 'lose' ? '<b class="c-warn">lost</b>' + (x.read ? ' (Atum read you)' : '') : 'draw') + '</li>').join('');
        match = '<div class="den-match"><div class="kicker">' + d.icon + ' ' + esc(d.name) + ' · first to 3 · you ' + m.me + ' – ' + m.him + ' Terence (round ' + (m.rounds + 1) + ')</div>' +
          '<p style="margin:6px 0">Great Sage (' + Math.round(DN.hintChance() * 100) + '% sure): <b>he will play ' + hint.icon + ' ' + hint.name + '</b>. Atum reads your choice ' + Math.round(DN.readChance(d.id) * 100) + '% of the time and counters it.</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(MV).map(k => '<button class="btn' + (MV[k].beats === m.hint ? ' primary' : '') + '" data-action="denPlay" data-v="' + k + '">' + MV[k].icon + ' ' + MV[k].name + ' <span class="dim">beats ' + MV[MV[k].beats].name + '</span></button>').join('') +
          '<button class="btn" data-action="denPlay" data-v="stand"' + (MD.state.stand ? '' : ' disabled') + ' data-tip="Your Stand chooses at random. Atum cannot read a choice you never made.">「Let your Stand play」</button><button class="btn ghost" data-action="denForfeit">Leave</button></div>' +
          (log ? '<ul class="fx" style="margin-top:8px">' + log + '</ul>' : '') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🎮 Terence T. D\'Arby\'s Game Room</h3><span class="kicker">' + Object.keys(st.dolls).length + '/' + D.length + ' souls freed</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Terence keeps the souls of everyone who lost to him in dolls. Beat him (Strike beats Feint, Feint beats Guard, Guard beats Strike — first to 3) to free one and copy its Stand. Entry ◆ ' + fmt(cfg.entry) + ' per match.</p>' +
        match + '<div class="doll-grid">' + dolls + '</div></div>';
    },
    /** D'Arby's cat bet. */
    cat() {
      const DG = MD.denGames, C = MD.data.denGames.cat, st = DG.st().cat, b = st.bet, L = U.den.catLast, plate = i => ['🍣 Left', '🍣 Middle', '🍣 Right'][i];
      let body;
      if (b) {
        const tell = b.tell === -1 ? 'it is not hungry at all' : 'it keeps looking at the <b>' + plate(b.tell).slice(3).toLowerCase() + ' plate</b>';
        body = '<p style="margin:0 0 6px">Stake ◆ ' + fmt(b.stake) + '. D\'Arby has taken the <b>' + plate(b.his).slice(3).toLowerCase() + '</b> plate. Great Sage watches the cat: ' + tell + '.</p>' +
          (b.suspicious ? '<div class="c-warn" style="margin-bottom:6px"><b>Great Sage: that cat knows D\'Arby. It may be his own.</b></div>' : '<div class="dim" style="margin-bottom:6px">Great Sage notices nothing odd about the cat.</div>') +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + [0, 1, 2].filter(i => i !== b.his).map(i => '<button class="btn primary" data-action="catPlay" data-v="' + i + '">Bet on ' + plate(i) + '</button>').join('') +
          '<button class="btn danger" data-action="catPlay" data-v="accuse" data-tip="If it is his trained cat you win ' + C.accuseWin + ' stakes and a Soul Chip. If not, you pay a stake.">"That is your cat!"</button></div>';
      } else {
        const R = { win: '<b class="c-good">The cat eats from your plate!</b>', lose: 'The cat eats from another plate.', push: 'The cat wanders off — bets returned.', caught: '<b class="c-good">It was his own trained cat!</b>', falseAccusation: '<b class="c-warn">An ordinary stray.</b> You pay a stake.' };
        body = (L ? '<div class="pk-last">' + R[L.outcome] + ' <b>' + (L.delta >= 0 ? '+' : '−') + '◆ ' + fmt(Math.abs(L.delta)) + '</b></div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + C.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="catDeal" data-i="' + i + '" data-can="catDeal:' + i + '">Bet ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🐈 The Cat Bet</h3><span class="kicker">won ' + st.won + ' · lost ' + st.lost + (st.caught ? ' · rigs caught ' + st.caught : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Three plates of salmon. Bet which one the cat eats from: ×' + C.payout + '. Sometimes the cat is D\'Arby\'s own, trained to eat from his plate — call it out for ×' + C.accuseWin + ' and a Soul Chip. Uses D\'Arby\'s patience.</p>' + body + '</div>';
    },
    /** D'Arby's coin glass. */
    coin() {
      const DG = MD.denGames, C = MD.data.denGames.coin, st = DG.st().coin, g = st.game, L = U.den.coinLast;
      let body;
      if (g) {
        const log = g.log.slice(-4).map(x => '<li>' + (x.who === 'you' ? 'You' : 'D\'Arby') + (x.cheat ? ' (a little trick)' : '') + ' drop a coin.</li>').join('');
        body = '<p style="margin:0 0 6px">Stake ◆ ' + fmt(g.stake) + ' · <b>' + g.coins + ' coins</b> in the glass. Next coin spills it ' + MD.fmtPct(DG.spill(g.coins)) + ' of the time (' + MD.fmtPct(DG.spill(g.coins) * C.cheatFactor) + ' with a trick).</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn primary" data-action="coinPlay" data-v="drop">🪙 Drop a coin</button>' +
          '<button class="btn" data-action="coinPlay" data-v="cheat" data-tip="A steadier drop (spill chance ×' + C.cheatFactor + ') — but D\'Arby sees it ' + MD.fmtPct(C.cheatSeen) + ' of the time, and then you lose.">🤞 A little trick</button>' +
          '<button class="btn ghost" data-action="coinPlay" data-v="quit">Walk away (keep ' + MD.fmtPct(C.giveUpKeep) + ')</button></div>' + (log ? '<ul class="fx" style="margin-top:6px">' + log + '</ul>' : '');
      } else {
        const R = { won: '<b class="c-good">D\'Arby spills it!</b>', caught: '<b class="c-good">You caught his trick coin!</b>', spilled: '<b class="c-warn">You spill it.</b>', seen: '<b class="c-warn">He saw your trick.</b>', quit: 'You walked away.', draw: 'A full glass and nobody spilled — a draw.' };
        body = (L ? '<div class="pk-last">' + R[L.end] + ' (' + L.coins + ' coin' + (L.coins === 1 ? '' : 's') + ' in the glass)</div>' : '') +
          '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + C.stakes.map((v, i) => '<button class="btn' + (i === 0 ? ' primary' : '') + '" data-action="coinStart" data-i="' + i + '" data-can="coinStart:' + i + '">Fill a glass · ◆ ' + fmt(v) + '</button>').join('') + '</div>';
      }
      return '<div class="card den-card"><div class="card-head"><h3>🥃 The Coin Glass</h3><span class="kicker">won ' + st.won + ' · lost ' + st.lost + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">A glass filled to the brim. You and D\'Arby drop coins in turn; whoever spills it loses (win ×' + C.payout + '). He cheats too — Great Sage catches it ' + MD.fmtPct(MD.den.catchChance()) + ' of the time' + (MD.den.sp() ? ' (Star Platinum sees everything)' : '') + '. Uses D\'Arby\'s patience.</p>' + body + '</div>';
    },
    /** Kazuma's table: rock-paper-scissors with Aqua. */
    rps() {
      const DG = MD.denGames, C = MD.data.denGames.rps, st = DG.st().rps, M = MD.data.rpsMoves, L = U.den.rpsLast, si = U.den.rpsStake || 0;
      if (!DG.rpsUnlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Somewhere there is a world where a boy has never lost at rock-paper-scissors — and a goddess who keeps betting against him. Reach <b>KonoSuba</b>.</p></div>';
      const nx = DG.rpsPeek(), R = { win: '<b class="c-good">You win!</b> Aqua cries.', lose: '<b class="c-warn">You lose.</b> Aqua is unbearable about it.', draw: 'A draw — throw again.' };
      return '<div class="card den-card"><div class="card-head"><h3>✊ Kazuma\'s Table</h3><span class="kicker">Aqua\'s purse <span data-k="purse">' + DG.purse() + '</span>/' + C.purse + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Rock-paper-scissors with Aqua, who has bet against Kazuma\'s luck and lost every time. A win pays ×' + C.payout + ', a draw costs nothing. <b>Luck</b> turns ' + MD.fmtPct(DG.luckSave()) + ' of your losses into draws. Every ' + C.streakChip + ' wins in a row: a 🪙 Soul Chip.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + C.stakes.map((v, i) => '<button class="btn sm' + (i === si ? ' on' : '') + '" data-action="rpsStake" data-i="' + i + '">◆ ' + fmt(v) + '</button>').join('') + '</div>' +
        '<p style="margin:8px 0">Great Sage (' + MD.fmtPct(DG.rpsHint()) + ' sure): <b>Aqua is about to throw ' + M[nx.hint].icon + ' ' + M[nx.hint].name + '</b>.</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(M).map(k => '<button class="btn' + (M[k].beats === nx.hint ? ' primary' : '') + '" data-action="rpsThrow" data-v="' + k + '" data-can="rpsThrow">' + M[k].icon + ' ' + M[k].name + '</button>').join('') + '</div>' +
        (L ? '<div class="pk-last" style="margin-top:8px">' + M[L.mine].icon + ' vs ' + M[L.hers].icon + ' — ' + R[L.res] + (L.saved ? ' <span class="c-good">(your luck saved you)</span>' : '') + '</div>' : '') +
        '<div class="dim" style="font-size:12.5px;margin-top:8px">Won ' + st.won + ' · lost ' + st.lost + ' · draws ' + st.draws + ' (' + st.saves + ' by luck) · best streak ' + st.best + '</div></div>';
    },
    /** Terence's second floor: F-MEGA and baseball. */
    floor2() {
      const DG = MD.denGames, F = MD.data.denGames, st = DG.st(), g = st.baseball.game, P = MD.data.pitches, L = U.den.bbLast;
      if (!DG.floor2()) return '<div class="card dashed"><p class="dim" style="margin:0">Terence\'s second floor stays locked until you beat <b>Terence himself</b> in the game room. He has more games up there.</p></div>';
      let bb;
      if (g) {
        const log = g.log.slice(-4).map(x => '<li>' + (x.stand ? '「Stand」 ' : '') + P[x.mine].icon + ' ' + P[x.mine].name + ' — ' + (x.hit ? '<b class="c-warn">hit</b>' + (x.read ? ' (Atum read it)' : ' (a lucky guess)') : '<b class="c-good">strike</b>') + '</li>').join('');
        bb = '<p style="margin:6px 0">Strikes <b>' + g.strikes + '/' + F.baseball.strikesToWin + '</b> · hits <b>' + g.hits + '/' + F.baseball.hitsToLose + '</b>. Atum reads your pitch ' + MD.fmtPct(DG.bbRead()) + ' of the time.</p>' +
          '<div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(P).map(k => '<button class="btn" data-action="bbPitch" data-v="' + k + '">' + P[k].icon + ' ' + P[k].name + '</button>').join('') +
          '<button class="btn primary" data-action="bbPitch" data-v="stand"' + (g.standLeft > 0 ? '' : ' disabled') + ' data-tip="Your Stand throws — a pitch you never chose, so Atum cannot read it.">「Stand pitch」 ×' + g.standLeft + '</button>' +
          '<button class="btn ghost" data-action="bbForfeit">Concede</button></div>' + (log ? '<ul class="fx" style="margin-top:6px">' + log + '</ul>' : '');
      } else bb = '<button class="btn primary" data-action="bbStart" data-can="floor2">⚾ Pitch against Terence · ◆ ' + fmt(F.floor2.entry) + '</button>';
      return '<div class="card den-card"><div class="card-head"><h3>🕹 Terence\'s Second Floor</h3><span class="kicker">F-MEGA ' + st.fmega.won + ' won · baseball ' + st.baseball.won + ' won</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">First win of each game: its prize and ' + F.floor2.firstWinChips + ' 🪙; later wins ' + F.floor2.winChips + ' 🪙.</p>' +
        '<h4 style="margin:6px 0">🏎 F-MEGA</h4><p class="dim" style="font-size:12.5px;margin:0 0 6px">Kakyoin lost this race by a hair. Boost through ' + F.fmega.corners + ' corners on the racing line — pure reflexes, Atum cannot help him here.</p>' +
        '<button class="btn primary" data-action="fmegaGo" data-can="floor2">Race · ◆ ' + fmt(F.floor2.entry) + '</button>' +
        '<h4 style="margin:12px 0 6px">⚾ Oh! That\'s a Baseball!</h4><p class="dim" style="font-size:12.5px;margin:0 0 6px">You pitch, Terence bats. Atum reads every pitch you choose — so let your Stand choose some (Jotaro won when the pitches stopped being his own). ' + F.baseball.strikesToWin + ' strikes win, ' + F.baseball.hitsToLose + ' hits lose.</p>' + bb + '</div>';
    },
    tabs() {
      const V = U.denView, DG = MD.denGames;
      return '<div class="subtabs">' + [['darby', '🃏 D\'Arby\'s Table'], ['terence', '🎮 Terence\'s Game Room'], ['kazuma', '✊ Kazuma\'s Table' + (DG.rpsUnlocked() ? '' : ' 🔒')], ['counter', '🎰 High-Roller & Counter <span class="dim">🪙 ' + fmt(MD.resources.itemCount('soulChip')) + '</span>']]
        .map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="denView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
    },
    f2Result(title, won, reward, text) {
      U.modal({ title, html: '<p>' + (won ? '<b class="c-good">You beat Terence!</b>' : '<b class="c-warn">Terence wins.</b> "I read every yes and no in your soul."') + '</p><p>' + esc(text) + '</p>' +
        (reward ? '<p>+' + reward.chips + ' 🪙 Soul Chips' + (reward.gear ? ' · ' + esc(MD.data.equipment[reward.gear].name) + ' (' + esc(MD.data.equipment[reward.gear].desc) + ')' : '') + '</p>' : ''), buttons: [{ label: 'OK', cls: 'primary' }] });
    },
    shop() {
      const SH = MD.data.denShop;
      return '<div class="card den-card"><div class="card-head"><h3>🪙 Soul Chip Counter</h3><span class="kicker">you have 🪙 ' + fmt(MD.resources.itemCount('soulChip')) + '</span></div><div class="row" style="gap:6px;flex-wrap:wrap">' +
        Object.keys(SH).filter(id => !SH[id].lab || MD.avatars.on()).map(id => { const it = SH[id], own = (it.give.equip && MD.equipment.owned(it.give.equip)) || (it.give.flag && MD.den.st().bought[it.give.flag]);
          const tip = it.give.equip ? MD.data.equipment[it.give.equip].desc : it.give.flag && /^title/.test(it.give.flag) ? 'A title for your name (Achievements tab).' : it.give.flag === 'emblem' ? 'A profile-picture emblem (experimental feature).' : '';
          return '<button class="btn sm" data-action="denBuy" data-id="' + id + '" data-can="denBuy:' + id + '"' + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '>' + it.icon + ' ' + esc(it.name) + (own ? ' (owned)' : '') + ' · 🪙 ' + it.cost + '</button>'; }).join('') + '</div></div>';
    },
    /** High-Roller Night: this week's points and milestones. */
    highRoller() {
      const DG = MD.denGames, H = MD.data.highRoller, w = DG.hr(), P = H.points, next = 7 * 86400000 * (DG.week() + 1) + 4 * 86400000;
      const ms = H.milestones.map((m, i) => '<span class="chip' + (i < w.claimed ? ' weak' : '') + '">' + (i < w.claimed ? '✓ ' : '') + m.at + ' pts → 🪙 ' + m.chips + '</span>').join(' ');
      return '<div class="card den-card"><div class="card-head"><h3>🎰 High-Roller Night</h3><span class="kicker">resets in <span data-until="' + next + '">' + MD.fmtTime((next - Date.now()) / 1000) + '</span></span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Every win in the Den this week scores: poker ' + P.poker + ' (a caught cheat ' + P.pokerCaught + '), the cat bet ' + P.cat + ' (' + P.catCaught + '), the coin glass ' + P.coin + ' (' + P.coinCaught + '), Terence\'s games ' + P.doll + ', Kazuma\'s table ' + P.rps + ' (at most ' + H.rpsCap + ' a week). Milestones pay Soul Chips once a week.</p>' +
        '<div style="font-size:15px;margin-bottom:6px">This week: <b>' + w.points + '</b> points · best week <b>' + w.best + '</b></div><div class="row" style="gap:6px;flex-wrap:wrap">' + ms + '</div>' +
        (w.history.length ? '<div class="dim" style="font-size:12px;margin-top:6px">Earlier weeks: ' + w.history.map(h => h.points).join(' · ') + '</div>' : '') + '</div>';
    },
    build() {
      if (!MD.den.unlocked()) return '<div class="card dashed"><div class="card-head"><h2>🎲 Gamblers\' Den</h2><span class="chip">Locked</span></div><p class="muted">Defeat <b>Daniel J. D\'Arby</b> in Cairo (JoJo realm). The gambler and his younger brother Terence will have a table waiting.</p></div>';
      return '<div class="section-title"><h2>🎲 Gamblers\' Den</h2><span class="dim">live play only · Essence stakes · Soul Chips</span></div>' +
        PANELS.den.tabs() + (U.denView === 'terence' ? '<div class="grid grid-2">' + PANELS.den.terence() + PANELS.den.floor2() + '</div>'
          : U.denView === 'kazuma' ? '<div class="grid grid-2">' + PANELS.den.rps() + '</div>'
          : U.denView === 'counter' ? '<div class="grid grid-2">' + PANELS.den.highRoller() + PANELS.den.shop() + '</div>'
          : '<div class="grid grid-2">' + PANELS.den.poker() + PANELS.den.coin() + PANELS.den.cat() + '</div>');
    },
    live(k) { if (k.pat) { const v = String(MD.den.patience()); if (k.pat.textContent !== v) { k.pat.textContent = v; U.liveCan(document.querySelector('.panel[data-panel="den"]')); } }
      if (k.purse) { const v = String(MD.denGames.purse()); if (k.purse.textContent !== v) { k.purse.textContent = v; U.liveCan(document.querySelector('.panel[data-panel="den"]')); } } }
  };
})(window.MD);

/* ui/panels/cards.js — the cards panel (PANELS.cards).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle, U } = K;

  /* ---------------- Great Sage's Card Table (v1.103.0): Raids & Quests › Card Table ---------------- */
  PANELS.cards = {
    /** A face-up card. `act`/`i`: clickable (data-action); `sm`: compact. */
    card(c, o) {
      o = o || {}; const CT = MD.cards, K = MD.data.cardKinds[c.k], E = MD.data.elements[c.el], nm = CT.name(c);
      const cls = c.id === '_filler' ? 'common' : c.id[0] === '!' ? 'boss' : (MD.data.abilities[c.id] || {}).rarity || 'common';
      const tip = esc(nm) + ' · power ' + c.p + ' · ' + E.name + ' · ' + K.name + ': ' + K.text;
      return '<' + (o.act ? 'button' : 'div') + ' class="pcard r-' + cls + (o.sm ? ' sm' : '') + (o.on ? ' on' : '') + (o.owner ? ' own-' + o.owner : '') + '"' + (o.act ? ' data-action="' + o.act + '" data-i="' + o.i + '"' : '') + ' data-tip="' + tip + '">' +
        '<span class="pc-p">' + c.p + '</span><span class="pc-nm">' + esc(nm) + '</span><span class="pc-ft">' + E.icon + ' ' + K.icon + '</span></' + (o.act ? 'button' : 'div') + '>';
    },
    back(sm) { const CT = MD.cards, b = CT.backDef(CT.st().back); return '<div class="pcard back' + (sm ? ' sm' : '') + '" style="background:' + b.bg + '"><img class="px" src="' + esc(MD.avatars.url(b.emblem)) + '" alt=""></div>'; },
    gcard(c, hidden) {
      if (hidden) return PANELS.cards.back();
      return '<div class="pcard gc" data-tip="' + esc(MD.cards.name(c)) + '"><span class="pc-p">' + c.v + '</span><span class="pc-nm">' + esc(MD.cards.name(c)) + '</span></div>';
    },
    wheel() { const W = MD.data.cardWheel, E = MD.data.elements; return '<div class="dim" style="font-size:12px">Great Sage\'s Wheel (+' + MD.data.cardConfig.duel.advantage + ' power when an element meets the next one): ' + W.map(e => E[e].icon + ' ' + E[e].name).join(' → ') + ' → ' + E[W[0]].icon + '</div>'; },
    rules() { const K = MD.data.cardKinds; return '<div class="dim" style="font-size:12px">' + Object.keys(K).map(k => K[k].icon + ' <b>' + K[k].name + '</b>: ' + esc(K[k].text)).join(' · ') + '</div>'; },
    hp(s, cls) { return '<div class="bar ' + (cls || 'hp') + '" style="margin:3px 0"><i style="width:' + (100 * Math.max(0, s.hp) / s.max).toFixed(0) + '%"></i></div>'; },
    result(g) {
      const r = g.result, word = { win: ['good', 'Victory'], loss: ['warn', 'Defeat'], draw: ['', 'Draw'] }[r.outcome];
      const extra = g.mode === 'draft' ? r.floors + ' / ' + MD.data.cardConfig.draft.floors + ' floors cleared. ' : g.mode === 'conquest' ? 'Final count ' + r.you + '–' + r.foe + '. ' : g.mode === 'hl' || g.mode === 'bj' ? (r.paid ? '◆ ' + fmt(r.paid) + ' back (stake ◆ ' + fmt(g.stake) + '). ' : 'Stake lost. ') : '';
      return '<div class="card telegraph" style="animation:none;margin:10px 0"><b class="c-' + (word[0] || 'accent') + '">' + word[1] + '</b> · ' + extra + (r.rewards.length ? 'Rewards: ' + esc(r.rewards.join(', ')) + '.' : (g.mode === 'duel' || g.mode === 'conquest' || g.mode === 'draft') && r.outcome === 'win' ? '<span class="dim">No rewarded wins left today.</span>' : '') +
        ' <button class="btn sm primary" data-action="cardClose" style="margin-left:8px">Done</button></div>';
    },
    /** A Duel or Draft fight. */
    match(g, title) {
      const CT = MD.cards, m = g.m, P = PANELS.cards, foeId = g.mode === 'duel' ? g.boss : g.enemy, foe = MD.data.enemies[foeId], sees = CT.seesHand(foeId);
      const mod = v => v ? ' <span class="chip ' + (v > 0 ? 'good' : 'bad') + '">next card ' + (v > 0 ? '+' : '−') + Math.abs(v) + '</span>' : '';
      const last = m.log[0], clash = last ? '<div class="row" style="gap:10px;align-items:center;margin:8px 0">' + P.card(last.y, { sm: true }) + '<span class="mono">' + last.yp + ' vs ' + last.fp + '</span>' + P.card(last.f, { sm: true }) +
        '<span class="dim" style="font-size:12.5px">' + (last.toFoe ? 'You deal ' + last.toFoe + '. ' : '') + (last.toYou ? 'You take ' + last.toYou + '. ' : '') + (last.heal ? 'You heal ' + last.heal + '. ' : '') + (last.foeHeal ? 'It heals ' + last.foeHeal + '. ' : '') + (!last.toFoe && !last.toYou ? 'Both guarded. ' : '') + '</span></div>' : '';
      return '<div class="card"><div class="card-head"><h2>' + title + '</h2><span class="kicker">turn ' + (m.turn + 1) + ' / ' + m.limit + '</span></div>' +
        '<div class="row between"><b>' + esc(foe ? foe.name : '?') + '</b><span class="mono">' + Math.max(0, m.foe.hp) + ' / ' + m.foe.max + ' HP' + mod(m.foe.mod) + '</span></div>' + P.hp(m.foe) +
        '<div class="hand">' + m.foe.hand.map(c => sees ? P.card(c, { sm: true }) : P.back(true)).join('') + '<span class="dim" style="font-size:12px;align-self:center">deck ' + m.foe.deck.length + (sees ? ' · Great Sage reads its hand (fully analysed)' : '') + '</span></div>' +
        clash +
        '<div class="row between" style="margin-top:8px"><b>You</b><span class="mono">' + Math.max(0, m.you.hp) + ' / ' + m.you.max + ' HP' + mod(m.you.mod) + '</span></div>' + P.hp(m.you, 'xp') +
        (g.result ? '' : '<div class="kicker" style="margin-top:6px">Your hand — click a card to play it</div>') +
        '<div class="hand">' + m.you.hand.map((c, i) => P.card(c, g.result ? {} : { act: 'cardPlay', i })).join('') + '<span class="dim" style="font-size:12px;align-self:center">deck ' + m.you.deck.length + (m.reshuffle ? ' (reshuffles)' : '') + '</span></div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px">' + (MD.mgs.has('foolsWorld') ? '<button class="btn sm' + (m.fool ? ' primary' : '') + '" data-action="mgsFool"' + (MD.mgs.canFool(m) ? '' : ' disabled') + ' data-tip="The Fool\'s World: once per duel, every hex and aura fails for one turn, on both sides (bonuses waiting from last turn too).">⏸ ' + (m.fool ? 'Time is stopped' : m.foolUsed ? 'Fool\'s World used' : 'The Fool\'s World') + '</button>' : '') + '<button class="btn sm danger" data-action="cardForfeit">Forfeit</button></div>') +
        '<details style="margin-top:8px"><summary class="dim">How a clash works</summary>' + P.rules() + P.wheel() + '</details></div>';
    },
    duel(g) { return PANELS.cards.match(g, '🃏 Skill Deck Duel · ' + esc(MD.data.realms[g.realm].name)); },
    draft(g) {
      const P = PANELS.cards, N = MD.data.cardConfig.draft, deck = '<details style="margin-top:8px"><summary class="dim">Your draft deck (' + g.deck.length + ' cards)</summary><div class="hand">' + g.deck.slice().sort((a, b) => b.p - a.p).map(c => P.card(c, { sm: true })).join('') + '</div></details>';
      const head = '🍽 Predator Draft · floor ' + g.floor + ' / ' + N.floors;
      if (g.phase === 'fight' || (g.phase === 'done' && g.m)) return P.match(g, head) + deck;
      if (g.phase === 'done') return '<div class="card"><div class="card-head"><h2>' + head + '</h2></div>' + P.result(g) + deck + '</div>';
      const pickPhase = g.phase === 'pick', list = pickPhase ? g.offer : g.devour;
      return '<div class="card"><div class="card-head"><h2>' + head + '</h2><span class="kicker">' + (pickPhase ? 'pick 1 of ' + list.length : 'Predator feeds') + '</span></div>' +
        '<p class="muted" style="font-size:13px">' + (pickPhase ? 'Great Sage lays out ' + list.length + ' borrowed cards. Take one into your deck before the floor\'s fight' + (g.floor >= N.floors ? ' — a realm boss waits on the last floor' : '') + '.' : (g.eats > 1 ? 'You won. Beelzebuth can devour ' + g.eats + ' more cards from the beaten enemy\'s deck and keep them.' : 'You won. Predator can devour one card from the beaten enemy\'s deck and keep it.') + (MD.mgs.predTier() >= 3 ? ' Azathoth makes sure its strongest card is on the table.' : '')) + '</p>' +
        '<div class="hand">' + list.map((c, i) => P.card(c, { act: pickPhase ? 'draftPick' : 'draftDevour', i })).join('') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm ghost" data-action="' + (pickPhase ? 'draftPick' : 'draftDevour') + '" data-i="-1">Skip</button><button class="btn sm danger" data-action="cardForfeit">Give up the run</button></div>' + deck + '</div>';
    },
    conquest(g) {
      const P = PANELS.cards, CT = MD.cards, E = MD.data.elements, sel = U.cq.sel, sees = CT.seesHand(g.boss);
      const you = g.board.filter(c => c.o === 'you').length + g.you.length, foe = g.board.filter(c => c.o === 'foe').length + g.foe.length;
      const cells = g.board.map((c, i) => '<div class="cq-cell' + (c.o ? ' own-' + c.o : '') + (g.last.indexOf(i) >= 0 ? ' last' : '') + (!c.o && !g.result && sel != null ? ' open" data-action="cqPlace" data-i="' + i + '"' : '"') + '>' +
        '<div class="cq-head"><span>' + esc(MD.data.realms[c.r].name) + '</span><span data-tip="Home element: a ' + E[c.el].name + ' card placed here gets +' + MD.data.cardConfig.conquest.cellBonus + '">' + E[c.el].icon + '</span></div>' + (c.c ? P.card(c.c, { sm: true, owner: c.o }) : '<div class="dim" style="font-size:12px;margin-top:14px">' + (sel != null && !g.result ? 'place here' : 'empty') + '</div>') + '</div>').join('');
      return '<div class="card"><div class="card-head"><h2>🗺 Realm Conquest · ' + esc(MD.data.enemies[g.boss].name) + '</h2><span class="kicker">you ' + you + ' · ' + foe + ' them</span></div>' +
        (MD.mgs.has('justAsPlanned') ? '<p class="dim" style="font-size:12.5px;margin:0 0 4px">🎭 Just as Planned: ' + (g.planned ? 'used — Demiurge flipped a card that should have held.' : 'once this game, a card that flips nothing flips its weakest enemy neighbour anyway.') + '</p>' : '') +
        '<p class="muted" style="font-size:13px">Place a card on a realm. It flips every enemy card next to it (up, down, left, right) with lower power. Element advantage adds +' + MD.data.cardConfig.duel.advantage + ', a realm\'s home element +' + MD.data.cardConfig.conquest.cellBonus + '. Cells you hold plus cards left in hand count at the end.</p>' +
        '<div class="hand">' + g.foe.map(c => sees ? P.card(c, { sm: true }) : P.back(true)).join('') + '</div>' +
        '<div class="cq-board">' + cells + '</div>' +
        (g.result ? '' : '<div class="kicker" style="margin-top:6px">Your hand — pick a card, then a realm</div>') +
        '<div class="hand">' + g.you.map((c, i) => P.card(c, g.result ? {} : { act: 'cqSel', i, on: sel === i })).join('') + '</div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm danger" data-action="cardForfeit">Forfeit</button></div>') + '<details style="margin-top:8px"><summary class="dim">Elements</summary>' + P.wheel() + '</details></div>';
    },
    hl(g) {
      const P = PANELS.cards, CT = MD.cards, H = MD.data.cardConfig.gamble.hl, v = g.cur.v;
      const opt = (dir, label) => { const p = CT.hlOdds(v, dir); return '<button class="btn' + (p >= 0.5 ? ' primary' : '') + '" data-action="hlGuess" data-v="' + dir + '"' + (p <= 0 ? ' disabled' : '') + '>' + label + (p > 0 ? ' · ' + Math.round(p * 100) + '% · pot ×' + CT.hlMult(v, dir).toFixed(2) : '') + '</button>'; };
      const last = g.last ? '<div class="dim" style="font-size:12.5px;margin-top:6px">' + g.last.from + ' → ' + g.last.to + ': ' + (g.last.ciel ? 'wrong — but Ciel rewrote it into a push. Guess again (once per game).' : g.last.push ? 'the same — a push, guess again.' : g.last.right ? 'right!' : 'wrong.') + '</div>' : '';
      return '<div class="card"><div class="card-head"><h2>🔮 Higher or Lower</h2><span class="kicker">step ' + g.step + ' / ' + H.maxSteps + ' · house edge ' + (g.edge * 100).toFixed(1) + '%</span></div>' +
        '<div class="row" style="gap:14px;align-items:center">' + P.gcard(g.cur) + '<div><div>Pot: <b class="c-essence">◆ ' + fmt(g.pot) + '</b> <span class="dim">(stake ◆ ' + fmt(g.stake) + ')</span></div>' + last + '</div></div>' +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' + opt('hi', '▲ Higher') + opt('lo', '▼ Lower') + '<button class="btn" data-action="hlCash">Cash out ◆ ' + fmt(g.pot) + '</button></div>') +
        '<p class="dim" style="font-size:12px;margin:8px 0 0">Cards run 1–' + H.ranks + '. Each right guess multiplies the pot at the odds shown; the same value again is a push. Your luck shaves the house edge (now ' + (CT.edge() * 100).toFixed(1) + '%, never below ' + (MD.data.cardConfig.gamble.edge.min * 100).toFixed(1) + '%).</p></div>';
    },
    bj(g) {
      const P = PANELS.cards, CT = MD.cards, open = !!g.result;
      return '<div class="card"><div class="card-head"><h2>🔮 Twenty-One with Great Sage</h2><span class="kicker">stake ◆ ' + fmt(g.stake) + '</span></div>' +
        '<div class="kicker">Great Sage' + (open ? ' · ' + CT.total(g.dealer) : '') + '</div><div class="hand">' + g.dealer.map((c, i) => P.gcard(c, !open && i === 1 && MD.mgs.sageTier() < 2)).join('') + (!open && MD.mgs.sageTier() >= 2 ? '<span class="dim" style="font-size:12px;align-self:center">Raphael reads the hidden card</span>' : '') + '</div>' +
        '<div class="kicker">You · ' + CT.total(g.you) + (g.saved ? ' · <span class="c-good">Great Sage re-read ' + g.saved + ' card' + (g.saved > 1 ? 's' : '') + ' for you</span>' : '') + '</div><div class="hand">' + g.you.map(c => P.gcard(c)).join('') + '</div>' +
        (!g.result && MD.mgs.sageTier() >= 1 ? '<div class="dim" style="font-size:12.5px;margin-top:6px">🧠 Great Sage: ' + Math.round(MD.mgs.bustChance(g) * 100) + '% chance your next card busts you (before luck).</div>' : '') +
        (g.result ? P.result(g) : '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="bjHit">Hit</button><button class="btn" data-action="bjStand">Stand</button></div>') +
        '<p class="dim" style="font-size:12px;margin:8px 0 0">Cards run 1–' + MD.data.cardConfig.gamble.bj.values + '. Great Sage draws to ' + MD.data.cardConfig.gamble.bj.dealerStands + '. Twenty-One in two cards pays 3:2; five cards without going over win outright. Luck: ' + (CT.bjSave() * 100).toFixed(1) + '% chance Great Sage re-reads a card that would bust you.</p></div>';
    },
    /* ---- Lobby views ---- */
    bosses(mode) {
      const CT = MD.cards, s = CT.st(), R = MD.data.cardConfig.rewards;
      return '<div class="list">' + CT.bossRealms().slice().reverse().map(r => {
        const b = CT.boss(r), e = MD.data.enemies[b], beat = s.duel.beat[r] || 0, first = mode === 'duel' && !beat;
        const reward = first ? 'First win: ' + CT.rewardText(r, R.duelFirst) + ' and its card back' : 'Rewarded win: ' + CT.rewardText(r, R.win);
        return '<div class="item-row"><div class="body"><div class="nm">' + esc(e.name) + ' <span class="dim">· ' + esc(MD.data.realms[r].name) + '</span>' + (beat ? ' <span class="chip weak">beaten ' + beat + '×</span>' : '') + '</div>' +
          '<div class="ds">Cards around power ' + CT.bossTarget(r).toFixed(1) + (mode === 'duel' ? ', and ' + esc(e.name) + ' itself at ' + (Math.round(CT.bossTarget(r)) + 3) : '') + (CT.seesHand(b) ? ' · <span class="c-good">Great Sage reads its hand</span>' : '') + '</div><div class="ds dim" style="font-size:12px">' + esc(reward) + '</div></div>' +
          '<button class="btn primary" data-action="' + (mode === 'duel' ? 'cardDuel' : 'cardConquest') + '" data-id="' + r + '">' + (mode === 'duel' ? 'Duel' : 'Play') + '</button></div>';
      }).join('') + '</div>';
    },
    deckView() {
      const CT = MD.cards, s = CT.st(), P = PANELS.cards, C = MD.data.cardConfig, ids = CT.deckIds();
      const deck = CT.deckCards();
      const owned = CT.ownedIds().sort((a, b) => CT.power(b, true) - CT.power(a, true) || (MD.abilities.shownName(a) < MD.abilities.shownName(b) ? -1 : 1));
      const coll = s.auto ? '' : '<div class="kicker" style="margin-top:10px">Your collection (' + owned.length + ') — + adds a copy (max ' + C.copies + '), − takes one out</div><div class="list cards-coll">' + owned.map(id => { const c = CT.make(id, true), n = CT.copiesIn(id);
        return '<div class="item-row' + (n ? ' active' : '') + '"><div class="body"><div class="nm">' + MD.data.elements[c.el].icon + ' ' + esc(MD.abilities.shownName(id)) + ' <span class="lv">' + c.p + '</span></div><div class="ds dim">' + MD.data.cardKinds[c.k].icon + ' ' + MD.data.cardKinds[c.k].name + ' · ' + esc(MD.data.skillClasses[MD.abilities.skillClass(id)] ? MD.data.skillClasses[MD.abilities.skillClass(id)].name : '') + '</div></div>' +
          '<span class="mono">' + n + '×</span><button class="btn sm" data-action="deckRemove" data-id="' + id + '"' + (n ? '' : ' disabled') + '>−</button><button class="btn sm" data-action="deckAdd" data-id="' + id + '"' + (n < C.copies && ids.length < C.deckSize ? '' : ' disabled') + '>+</button></div>'; }).join('') + '</div>';
      const backs = CT.backs(), allBacks = ['slime', 'stomach', 'sage', 'conqueror'].concat(CT.bossRealms());
      return '<div class="card"><div class="card-head"><h2>Your deck</h2><span class="kicker">' + ids.length + ' / ' + C.deckSize + ' · average power ' + CT.deckPower().toFixed(1) + '</span></div>' +
        '<p class="muted" style="font-size:13px">Every skill you own is a card. Its class sets its power (Common 2 … Unique 5, Ultimate 7, Manas 8); a Relic adds 1, mastery 1 per ' + C.masteryStep + ' levels (up to ' + C.masteryMax + '), each evolution stage 1 (up to ' + C.stageMax + '). Duel and Conquest use this deck' + (ids.length < C.deckSize ? '; empty slots are filled with ' + esc(C.filler.name) + ' (power ' + C.filler.p + ')' : '') + '.</p>' +
        toggle(s.auto, 'deckAuto', 'Great Sage builds the strongest deck for me') +
        '<div class="hand" style="margin-top:8px">' + deck.map(c => P.card(c, { sm: true })).join('') + '</div>' + coll + '</div>' +
        '<div class="card" style="margin-top:12px"><div class="card-head"><h2>Card backs</h2><span class="kicker">' + backs.length + ' / ' + (4 + MD.data.realmOrder.length) + ' · cosmetic</span></div><div class="hand">' +
        allBacks.map(id => { const b = CT.backDef(id), has = backs.indexOf(id) >= 0; return '<button class="pcard back' + (s.back === id ? ' on' : '') + (has ? '' : ' locked') + '" style="background:' + b.bg + '" data-action="cardBack" data-id="' + id + '"' + (has ? '' : ' disabled') + ' data-tip="' + esc(b.name + ' — ' + (has ? 'click to use' : b.text)) + '"><img class="px" src="' + esc(MD.avatars.url(b.emblem)) + '" alt=""></button>'; }).join('') + '</div></div>';
    },
    build() {
      const CT = MD.cards, s = CT.st(), C = MD.data.cardConfig, P = PANELS.cards;
      const head = '<div class="section-title"><h2>🃏 Great Sage\'s Card Table</h2><span class="dim">rewarded wins today: ' + CT.dailyLeft() + ' / ' + C.dailyRewards + ' left · live play only</span></div>';
      if (!CT.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Own ' + C.unlockAbilities + ' skills (you have ' + CT.ownedIds().length + ') and Great Sage opens its card table: every skill you have absorbed becomes a card.</p></div>';
      const g = CT.game();
      if (g) return head + P[g.mode](g);
      const V = U.cardView, tabs = '<div class="filter-row">' + [['duel', '⚔ Skill Deck Duel'], ['draft', '🍽 Predator Draft'], ['gamble', '🔮 Great Sage\'s Gamble'], ['conquest', '🗺 Realm Conquest'], ['deck', '🂠 Deck & backs']].map(t =>
        '<button class="chip-btn' + (V === t[0] ? ' on' : '') + '" data-action="cardView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      let body;
      if (V === 'draft') { const d = s.draft, R = C.rewards, top = CT.topRealm();
        body = '<div class="card"><div class="card-head"><h2>🍽 Predator Draft</h2><span class="kicker">best ' + d.best + ' / ' + C.draft.floors + ' · ' + d.clears + ' clears · ' + d.runs + ' runs</span></div>' +
          '<p class="muted" style="font-size:13px">A roguelike run with borrowed cards, skills you may not own yet. You start with ' + C.draft.start + ' weak cards. On each of ' + C.draft.floors + ' floors you pick 1 of ' + C.draft.offer + ' cards, then fight (' + C.draft.hp + ' HP each, your deck reshuffles). Win, and Predator devours one card from the beaten enemy\'s deck. The last floor is a realm boss. A loss ends the run.</p>' +
          '<div class="dim" style="font-size:12.5px">A rewarded run gives, per floor cleared: ' + esc(CT.rewardText(top, R.draftFloor)) + '; all ' + C.draft.floors + ' floors add ' + esc(CT.rewardText(top, R.draftClear)) + ' and the Inside the Stomach card back.</div>' +
          '<button class="btn primary" style="margin-top:10px" data-action="draftStart">Start a run</button></div>'; }
      else if (V === 'gamble') { const G = C.gamble, gs = s.gamble, stakes = (act) => G.stakes.map((m, i) => '<button class="btn" data-action="' + act + '" data-i="' + i + '" data-can="cardGamble:' + i + '">◆ ' + fmt(CT.stake(i)) + ' <span class="dim">(' + m + ' min)</span></button>').join(' ');
        body = '<div class="card"><div class="card-head"><h2>🔮 Great Sage\'s Gamble</h2><span class="kicker">' + (gs.staked ? 'returned ' + (100 * gs.paid / gs.staked).toFixed(1) + '% of ◆ ' + fmt(gs.staked) + ' staked' : 'no bets yet') + '</span></div>' +
          '<p class="muted" style="font-size:13px">Quick games for an idle break. Stakes are minutes of your current Essence income. The house keeps a small edge; luck (you have ' + Math.round(CT.luck()) + ') shrinks it but never turns it in your favour.</p>' +
          '<div class="item-row"><div class="body"><div class="nm">▲▼ Higher or Lower</div><div class="ds dim">Guess if the next card is higher or lower; cash out whenever you like. Best: ' + gs.hlBest + ' / ' + G.hl.maxSteps + ' steps. House edge now ' + (CT.edge() * 100).toFixed(1) + '% per guess.</div></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin:4px 0 10px">' + stakes('hlStart') + '</div>' +
          '<div class="item-row"><div class="body"><div class="nm">21 Twenty-One</div><div class="ds dim">Beat Great Sage without going over 21. ' + gs.bjHands + ' hands · ' + gs.tricks + ' five-card wins. Luck re-reads a busting card ' + (CT.bjSave() * 100).toFixed(1) + '% of the time.</div></div></div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:4px">' + stakes('bjStart') + '</div></div>'; }
      else if (V === 'conquest') { const q = s.conquest;
        body = '<div class="card"><div class="card-head"><h2>🗺 Realm Conquest</h2><span class="kicker">' + q.wins + ' wins · ' + q.losses + ' losses · ' + q.draws + ' draws</span></div><p class="muted" style="font-size:13px">A 3×3 board of the realms you have reached. You and a realm boss take turns placing ' + C.conquest.hand + ' cards; a card flips every weaker enemy card next to it. Hold more realms at the end to win. Your hand is ' + C.conquest.hand + ' random cards from your deck.</p>' + P.bosses('conquest') + '</div>'; }
      else if (V === 'deck') body = P.deckView();
      else body = '<div class="card"><div class="card-head"><h2>⚔ Skill Deck Duel</h2><span class="kicker">' + s.duel.wins + ' wins · ' + Object.keys(s.duel.beat).length + ' bosses beaten</span></div>' +
        '<p class="muted" style="font-size:13px">Your deck (average power ' + CT.deckPower().toFixed(1) + ') against a realm\'s final boss. Each turn you both play a card; the higher power deals the difference + 1. ' + C.duel.hp + ' HP each, ' + C.duel.hand + ' cards in hand, ' + C.duel.turns + ' turns. Fully analyse a boss and Great Sage shows you its hand.</p>' + P.rules() + P.wheel() + '<div style="margin-top:8px"></div>' + P.bosses('duel') + '</div>';
      return head + tabs + body;
    }
  };
})(window.MD);

/* ui/panels/raids.js — the raids panel (PANELS.raids).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, loreBox, PANELS, toggle, U, jitMark, MOD_LABELS } = K;

  PANELS.raids = {
    walpurgis() {
      const WP = MD.walpurgis, st = MD.state.walpurgis, L = MD.data.demonLords, T = MD.data.walpurgisTopics, cfg = MD.data.walpurgisConfig;
      const head = '<div class="section-title"><h2>🌙 Walpurgis Banquet</h2><span class="dim">the Demon Lords\' council · every ' + cfg.periodH + ' hours</span></div>';
      if (!WP.unlocked()) return st.sessions ? '' : head + '<div class="card dashed"><p class="dim" style="margin:0">Become a <b>True Demon Lord</b> and the council will send you an invitation. Eight seats — and someone is not going to like you taking one.</p></div>';
      const foresee = MD.evolution.tier('greatSage') >= 1;
      const effChips = eff => Object.keys(eff).map(id => '<span class="chip ' + (eff[id] > 0 ? 'weak' : 'bad') + '">' + L[id].icon + ' ' + (eff[id] > 0 ? '+' : '') + eff[id] + '</span>').join(' ') || '<span class="dim">nobody cares</span>';
      let main;
      const cur = st.current;
      if (cur) {
        const tid = cur.topics[cur.idx], t = T[tid];
        main = '<div class="wp-debate"><div class="kicker">Debate ' + (cur.idx + 1) + ' of ' + cur.topics.length + '</div><h3 style="margin:2px 0 4px">' + esc(t.name) + '</h3><p style="margin:0 0 8px">' + esc(t.text) + '</p>' +
          t.stances.map((x, i) => '<div class="wp-stance"><button class="btn" data-action="wpChoose" data-i="' + i + '">' + esc(x.text) + '</button>' + (foresee ? '<div class="row" style="gap:4px;flex-wrap:wrap">' + effChips(WP.effect(tid, i)) + '</div>' : '') + '</div>').join('') +
          (foresee ? '' : '<p class="dim" style="font-size:12px;margin:6px 0 0">Great Sage cannot predict how the Demon Lords will react. Raphael could.</p>') + '</div>';
      } else if (WP.canConvene()) main = '<p class="muted" style="margin:0 0 8px">' + (st.sessions ? 'The council is gathering again.' : 'Your invitation has arrived. The first item on the agenda is… you.') + '</p><button class="btn primary" data-action="wpConvene">Attend the banquet</button>';
      else main = '<p class="muted" style="margin:0">The next banquet convenes in <b data-k="wpNext"></b>. ' + (MD.state.raids.cleared.walpurgisTrial ? 'You hold a seat in the Octagram.' : st.sessions ? 'Clayman\'s trial waits in Raids (Jura): bring the Walpurgis Summons.' : '') + '</p>';
      const lords = Object.keys(L).map(id => { const l = L[id], f = WP.favour(id), tiers = Object.keys(l.patronage).map(Number);
        const pct = (f - cfg.min) / (cfg.max - cfg.min) * 100;
        const pat = tiers.map(t => { const on = f >= t, m = l.patronage[t]; return '<span class="chip' + (on ? ' weak' : '') + '" data-tip="' + esc(Object.keys(m).map(k => k === 'resist' ? Object.keys(m.resist).map(e => '+' + Math.round(m.resist[e] * 100) + '% ' + e + ' resistance').join(', ') : (MOD_LABELS[k] ? MOD_LABELS[k](m[k]) : k + ' +' + m[k])).join(', ')) + '">' + t + (on ? ' ✓' : '') + '</span>'; }).join('');
        return '<div class="wp-lord" data-tip="' + esc(l.line) + '"><div class="row between"><b>' + l.icon + ' ' + esc(l.name) + '</b><span class="' + (f > 0 ? 'c-good' : f < 0 ? 'c-warn' : 'dim') + '">' + (f > 0 ? '+' : '') + f + '</span></div><div class="dim" style="font-size:12px">' + esc(l.title) + '</div>' +
          '<div class="wp-bar"><i style="left:50%;width:0"></i><b style="left:' + pct.toFixed(1) + '%"></b></div><div class="row" style="gap:4px">' + pat + '</div></div>'; }).join('');
      const duels = PANELS.raids.duels();
      return head + '<div class="card wp-card"><div class="grid grid-2"><div>' + main + '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Banquets attended: ' + st.sessions + '. Each brings ' + cfg.essenceMinutes + ' minutes of Essence income and a Walpurgis Summons (the key to Clayman\'s trial).</p></div>' +
        '<div><div class="kicker">Favour and patronage (25 / 50 / 75)</div><div class="wp-lords">' + lords + '</div></div></div></div>' + duels;
    },
    /** Demon Lord duels: one raid per lord, opened at favour 50+, ranks up with every win. */
    duels() {
      const WP = MD.walpurgis, DU = MD.data.duels, L = MD.data.demonLords, C = MD.data.duelConfig, st = MD.state;
      if (!WP.unlocked() && !st.walpurgis.sessions) return '';
      const open = Object.keys(DU).filter(l => MD.raids.unlocked(DU[l].raid));
      const list = Object.keys(DU).map(l => { const r = MD.data.raids[DU[l].raid], rank = WP.duelRank(l), on = MD.raids.unlocked(r.id), sk = MD.data.abilities[DU[l].skill];
        return '<div class="wp-duel' + (on ? '' : ' locked') + '"><div class="row between"><b>' + L[l].icon + ' ' + esc(L[l].name) + '</b><span class="' + (rank ? 'c-good' : 'dim') + '">' + (rank ? 'rank ' + rank : on ? 'ready' : 'favour ' + WP.favour(l) + '/' + C.favour) + '</span></div>' +
          '<div class="dim" style="font-size:12px">' + MD.threat.raid(r) + ' · first win: ' + (MD.abilities.owned(sk.id) ? '✓ ' : '') + esc(sk.name) + '</div>' +
          (on ? '<button class="btn sm' + (rank ? '' : ' primary') + '" style="margin-top:6px" data-action="duelView" data-id="' + r.id + '">' + (rank ? 'Rematch' : 'Challenge') + '…</button>' : '') + '</div>'; }).join('');
      const pick = U.duelPick && MD.data.raids[U.duelPick] && MD.raids.unlocked(U.duelPick) ? PANELS.raids.raidCard(U.duelPick) : '';
      return '<div class="section-title"><h2>⚔ Demon Lord Duels</h2><span class="dim">' + open.length + '/' + Object.keys(DU).length + ' open · favour ' + C.favour + '+ to challenge · each costs a Walpurgis Summons</span></div>' +
        '<div class="card"><p class="muted" style="font-size:13px;margin:0 0 8px">Demon Lords spar as often as they argue. Win once and Great Sage copies a signature technique; every win raises that lord\'s rank (next duel ×' + C.rankGrowth + '), pays more 🔯 Octagram Sigils and +' + C.favourPerWin + ' favour.</p><div class="wp-lords duels">' + list + '</div></div>' + pick;
    },
    live(k) {
      if (k.wpNext) { const left = MD.walpurgis.nextPeriod() - Date.now(); if (left <= 0) U.markDirty('raids'); else { const t = MD.fmtTime(left / 1000); if (k.wpNext.textContent !== t) k.wpNext.textContent = t; } }
      if (k.gwTimer) { const left = MD.grailWar.nextRotation() - Date.now(); if (left <= 0) U.markDirty('raids'); else { const t = MD.fmtTime(left / 1000); if (k.gwTimer.textContent !== t) k.gwTimer.textContent = t; } }
    },
    loops() {
      const LP = MD.loops, L = MD.state.loops, S = MD.data.loopScenarios;
      if (!LP.unlocked()) return '';
      const head = '<div class="section-title"><h2>⟲ Return by Death Loops</h2><span class="dim">Re:Zero · die, return, remember · fewer loops = more stars</span></div>';
      const run = L.run;
      if (run) {
        const sc = S[run.id], step = sc.steps[run.step], hint = LP.sageHint(run.id, run.step);
        const opts = step.options.map((o, i) => { const known = run.known[run.step + ':' + i], ruled = i === hint;
          return '<button class="btn' + (known || ruled ? ' ghost' : '') + ' loop-opt" data-action="loopChoose" data-i="' + i + '" data-sid="' + run.id + '"' + (known ? ' data-tip="You died here before."' : ruled ? ' data-tip="Great Sage: this choice leads to death."' : '') + '>' + (known ? '☠ ' : ruled ? '✗ ' : '') + esc(o.text) + '</button>'; }).join('');
        const died = run.last ? '<div class="loop-death">☠ <b>Return by Death.</b> ' + esc(run.last.text) + '</div>' : '';
        return head + '<div class="card loop-card"><div class="row between"><b>' + sc.icon + ' ' + esc(sc.name) + ' <span class="dim">(' + sc.arc + ')</span></b><span class="dim">step ' + (run.step + 1) + '/' + sc.steps.length + ' · deaths ' + run.deaths + ' · now ' + '★'.repeat(LP.stars(run.id, run.deaths)) + '</span></div>' +
          died + '<p style="margin:8px 0">' + esc(step.text) + '</p><div class="loop-opts">' + opts + '</div>' +
          '<div class="row between" style="margin-top:10px"><span class="dim" style="font-size:12px">' + (LP.sageHint(run.id, 0) >= 0 ? 'Great Sage marks one deadly choice per step.' : 'Raphael would be able to rule out a deadly choice per step.') + '</span><button class="btn sm ghost" data-action="loopAbandon">Leave (progress is lost)</button></div></div>';
      }
      const cards = Object.keys(S).map(id => { const sc = S[id], open = LP.open(id), b = L.best[id] || 0;
        return '<div class="loop-sc' + (open ? '' : ' locked') + '"><div class="row between"><b>' + sc.icon + ' ' + esc(sc.name) + '</b><span class="stars">' + '★'.repeat(b) + '☆'.repeat(3 - b) + '</span></div><div class="dim" style="font-size:12px">' + sc.arc + ' · ' + sc.steps.length + ' choices · first solve: ' + sc.reward.ep + ' EP, Essence' + Object.keys(sc.reward.items).map(it => ', ' + sc.reward.items[it] + '× ' + MD.data.items[it].name).join('') + '</div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(open ? sc.intro : 'Locked: ' + sc.unlock.map(q => MD.evolution.check(q).text).join(', ')) + '</p>' + (open ? '<button class="btn sm' + (b ? '' : ' primary') + '" data-action="loopStart" data-id="' + id + '">' + (b ? 'Loop again' : 'Begin') + '</button>' : '') + '</div>'; }).join('');
      return head + '<div class="card"><div class="loop-grid">' + cards + '</div><p class="dim" style="font-size:12px;margin:8px 0 0">★★★ with at most one death, ★★ with no more deaths than choices. ★★★ in every scenario: <b>' + esc(MD.data.abilities.witchBlessing.name) + '</b>. Solved ' + L.solved + ' · deaths ' + L.deaths + '.</p></div>';
    },
    grailShop() {
      const GS = MD.grailShop, SH = MD.data.grailShop;
      const btns = Object.keys(SH).map(id => { const it = SH[id], lv = id === 'blessing' ? ' ' + GS.blessing() + '/' + it.max : '';
        return '<button class="btn sm" data-action="gshopBuy" data-id="' + id + '" data-can="gshop:' + id + '" data-tip="' + esc(it.text) + '">' + it.icon + ' ' + esc(it.name) + lv + ' · 🏆 ' + GS.cost(id) + '</button>'; }).join('');
      return '<div class="gw-shop"><div class="kicker">Grail Shard shop · you have 🏆 ' + fmt(GS.shards()) + '</div><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">' + btns + '</div></div>';
    },
    grailWar() {
      const GW = MD.grailWar, cfg = MD.data.grailWarConfig, M = MD.data.grailMasters, SC = MD.data.servantClasses, gs = MD.state.grailWar;
      if (!MD.realms.unlocked('fate')) return '';
      const head = '<div class="section-title"><h2>🏆 Holy Grail War Tournament</h2><span class="dim">8 Masters · 3 matches of 3 Servants · live play only</span></div>';
      if (!GW.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">The Church announces a tournament once you have defeated <b>Heracles</b> in the Fate realm.</p></div>';
      const run = GW.drafting() ? null : GW.run(), b = run ? GW.bracket(run.period) : GW.bracket(), path = run ? run.opponents : b.path; // a Grail Draft run has its own card
      const prizeId = M[b.headliner].ace, prize = MD.data.abilities[prizeId], have = MD.abilities.owned(prizeId);
      const left = Math.max(0, GW.nextRotation() - Date.now());
      const oddsTxt = r => r >= 2 ? ['good', 'Favourable'] : r >= 1.2 ? ['', 'Even'] : ['bad', 'Dangerous'];
      // Bracket: seeds in pairs, your path highlighted
      const seedHTML = id => { if (id === 'you') return '<div class="gw-seed you">🟦 You</div>'; const m = M[id], onPath = path.indexOf(id), beaten = run && onPath >= 0 && onPath < run.round;
        return '<div class="gw-seed' + (onPath >= 0 ? ' path' : '') + (beaten ? ' beaten' : '') + (id === b.headliner ? ' head' : '') + '" title="' + esc(m.line) + '">' + m.icon + ' ' + esc(m.name) + (id === b.headliner ? ' ★' : '') + '</div>'; };
      const pairs = []; for (let i = 0; i < 8; i += 2) pairs.push('<div class="gw-pair">' + seedHTML(b.seeds[i]) + seedHTML(b.seeds[i + 1]) + '</div>');
      const matches = path.map((mid, r) => {
        const m = M[mid], o = GW.matchOdds(mid, r), [oc, ot] = oddsTxt(o), cur = run && run.round === r, done = run && run.round > r;
        const team = GW.team(mid).map((e, i) => { const en = MD.data.enemies[e], c = en.traits.servantClass; return '<span class="chip' + (i === 2 ? ' weak' : '') + '">' + (SC[c] ? SC[c].icon + ' ' : '') + esc(en.name) + '</span>'; }).join(' ');
        return '<div class="item-row' + (cur ? ' active' : done ? ' done' : '') + '"><div class="body"><div class="nm">' + cfg.rounds[r] + ' · ' + m.icon + ' ' + esc(m.name) + '</div><div class="ds">' + team + '</div>' +
          '<div class="ds dim">' + MD.threat.text(Math.max.apply(null, GW.team(mid).map(e => MD.threat.ep(MD.data.enemies[e], cfg.mult[r]))), true) + ' · win: ' + cfg.shards[r] + ' Grail Shard' + (cfg.shards[r] > 1 ? 's' : '') + '</div></div>' +
          (done ? '<span class="chip weak">✓ Won</span>' : '<span class="chip ' + oc + '" data-tip="Great Sage: your weakest margin in this match (each Servant at full HP; HP carries over, so it is optimistic).">' + ot + ' ×' + (o < 0.1 ? '<0.1' : o.toFixed(1)) + '</span>') + '</div>';
      }).join('');
      const action = run ? '<button class="btn danger" data-action="gwForfeit">Forfeit</button> <button class="btn" data-action="tab" data-tab="combat">To the fight</button>'
        : '<button class="btn primary" data-action="gwEnter" data-can="grailwar">Enter the tournament' + (MD.state.realm.current !== 'fate' ? ' (travels to Fate)' : '') + '</button>';
      return head + '<div class="card grail-card"><div class="grid grid-2"><div>' +
        '<div class="kicker">Bracket · rotates in <span data-k="gwTimer">' + MD.fmtTime(left / 1000) + '</span></div><div class="gw-bracket">' + pairs.join('') + '</div>' +
        '<div class="gw-prize"><div class="kicker">Grand prize — ' + esc(M[b.headliner].name) + '\'s ace</div><b>' + SC[prize.servant].icon + ' ' + esc(prize.name) + '</b> <span class="chip">' + SC[prize.servant].name + '</span>' + (have ? ' <span class="chip weak">owned · +' + cfg.repeatShards + ' Grail Shards instead</span>' : ' <span class="chip">tournament-exclusive</span>') +
        (gs.titles ? '' : '<div class="ds">First title also brings <b>⚖ ' + esc(MD.data.abilities[cfg.champion].name) + '</b> (Ruler).</div>') + '</div>' + PANELS.raids.grailShop() + '</div>' +
        '<div><div class="kicker">Your path</div><div class="list">' + matches + '</div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0">HP carries over within a match; you are fully healed between matches. A defeat ends your run. Titles ' + gs.titles + ' · matches won ' + gs.matches + '.</p>' +
        '<div class="row" style="gap:8px">' + action + '</div>' + PANELS.raids.grailAuto() + '</div></div></div>';
    },
    grailAuto() {
      const S = MD.sage, a = MD.grailWar.auto(), rows = [];
      if (S.has('grailProtocol')) { const w = MD.grailWar.autoEnterCheck(), txt = { done: 'entered this rotation', busy: 'waiting until you are idle', unsafe: 'path too dangerous for your risk setting (' + (MD.ciel.RISK[MD.state.ciel.risk] || MD.ciel.RISK.balanced).label + ')', ok: 'ready', off: '' }[w];
        rows.push(toggle(a.enter, 'gwAuto', 'Enter automatically once per rotation', 'data-k="enter"') + (a.enter && txt ? ' <span class="dim" style="font-size:12px">· ' + esc(txt) + '</span>' : '')); }
      if (S.has('sealTactics')) rows.push(toggle(a.seals, 'gwAuto', 'Spend a Command Seal when a boss fight starts', 'data-k="seals"'));
      if (S.has('shardLedger')) rows.push(toggle(a.ledger, 'gwAuto', 'Restock Command Seals and buy Grail Blessing', 'data-k="ledger"') + ' <label class="dim" style="font-size:12px">keep <input type="number" min="0" step="1" class="btn sm" style="width:64px;text-align:left" value="' + (a.reserve || 0) + '" data-change="gwReserve"> shards in reserve</label>');
      if (!rows.length) return '';
      return '<div class="gw-auto"><div class="kicker">Great Sage\'s Grail automation</div>' + rows.map(r => '<div style="margin-top:6px">' + r + '</div>').join('') + '</div>';
    },
    /** The Grail Draft (Draft Mode): pool of 6 → draft 3 → send one per match; a defeat makes the sent Servant fall. */
    grailDraft() {
      const GW = MD.grailWar, cfg = MD.data.grailWarConfig, DC = MD.data.grailDraftConfig, M = MD.data.grailMasters, SC = MD.data.servantClasses, A = MD.data.abilities, gd = GW.dst();
      if (!MD.realms.unlocked('fate') || !GW.unlocked()) return '';
      const head = '<div class="section-title"><h2>🎴 Grail Draft</h2><span class="dim">draft ' + DC.picks + ' of ' + DC.pool + ' · every Servant at equal power · live play only</span></div>';
      if (!GW.draftUnlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Win the Holy Grail War Tournament once and the Church opens the Grail Draft: borrowed Servants at equal power, and Servants you can win nowhere else.</p></div>';
      const run = GW.run(), drafting = !!(run && run.mode === 'draft'), other = run && !drafting;
      const pool = drafting ? run.pool : GW.draftPool(), path = drafting ? run.opponents : GW.draftBracket().path;
      const left = Math.max(0, GW.nextRotation() - Date.now());
      const oddsTxt = r => r >= 2 ? ['good', 'Favourable'] : r >= 1.2 ? ['', 'Even'] : ['bad', 'Dangerous'];
      const tags = id => { const d = A[id]; return '<span class="chip">' + SC[d.servant].icon + ' ' + SC[d.servant].name + '</span>' + (d.draftOnly ? ' <span class="chip ' + (MD.abilities.owned(id) ? 'weak' : 'good') + '">✦ draft-exclusive' + (MD.abilities.owned(id) ? ' · owned' : '') + '</span>' : MD.abilities.owned(id) ? ' <span class="chip weak">owned · mastery on a title</span>' : ''); };
      const card = (id, extra, cls) => { const d = A[id], hid = MD.abilities.hidden(id); return '<div class="item-row' + (cls ? ' ' + cls : '') + '"><div class="body"><div class="nm">' + SC[d.servant].icon + ' ' + esc(MD.abilities.shownName(id)) + (hid ? ' <span class="chip secret-chip">secret</span>' : '') + '</div><div class="ds">' + tags(id) + '</div><div class="ds dim" style="font-size:12px">✨ ' + esc(hid ? 'A Servant no one has seen before.' : d.np) + '</div></div>' + (extra || '') + '</div>'; };
      const matches = path.map((mid, r) => {
        const m = M[mid], cur = drafting && run.round === r, done = drafting && run.round > r;
        const team = GW.team(mid).map((e, i) => { const en = MD.data.enemies[e], c = en.traits.servantClass, beaten = cur && i < run.wave; return '<span class="chip' + (i === 2 ? ' weak' : '') + '"' + (beaten ? ' style="text-decoration:line-through;opacity:.6"' : '') + '>' + (SC[c] ? SC[c].icon + ' ' : '') + esc(en.name) + '</span>'; }).join(' ');
        return '<div class="item-row' + (cur ? ' active' : done ? ' done' : '') + '"><div class="body"><div class="nm">' + cfg.rounds[r] + ' · ' + m.icon + ' ' + esc(m.name) + '</div><div class="ds">' + team + '</div><div class="ds dim">' + MD.threat.text(Math.max.apply(null, GW.team(mid).map(e => MD.threat.ep(MD.data.enemies[e], cfg.mult[r]))), true) + ' · win: ' + cfg.shards[r] + ' Grail Shard' + (cfg.shards[r] > 1 ? 's' : '') + '</div></div>' + (done ? '<span class="chip weak">✓ Won</span>' : '') + '</div>';
      }).join('');
      let body;
      if (!drafting) {
        body = '<div class="kicker">This rotation\'s pool · changes in <span class="mono" data-until="' + GW.nextRotation() + '">' + MD.fmtTime(left / 1000) + '</span></div><div class="list">' + pool.map(id => card(id)).join('') + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="gdEnter" data-can="grailDraft">Start the draft' + (MD.state.realm.current !== 'fate' ? ' (travels to Fate)' : '') + '</button>' +
          '<button class="btn" data-action="gshopBuy" data-id="draftReroll" data-can="gshop:draftReroll" data-tip="' + esc(MD.data.grailShop.draftReroll.text) + '">🎴 Redraw the pool · 🏆 ' + MD.grailShop.cost('draftReroll') + '</button></div>' +
          (other ? '<p class="dim" style="font-size:12.5px">Finish your tournament run first.</p>' : '');
      } else if (run.phase === 'draft') {
        body = '<div class="kicker">Draft ' + DC.picks + ' Servants · ' + run.picks.length + '/' + DC.picks + ' picked</div><div class="list">' + pool.map(id => { const on = run.picks.indexOf(id) >= 0;
          return card(id, '<button class="btn sm' + (on ? ' on' : '') + '" data-action="gdToggle" data-id="' + id + '">' + (on ? '✓ Drafted' : 'Draft') + '</button>', on ? 'active' : ''); }).join('') + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-action="gdConfirm" data-can="gdConfirm">Confirm the draft</button><button class="btn danger" data-action="gdForfeit">Leave</button></div>';
      } else {
        const cur = GW.current(), en = MD.data.enemies[cur.enemy], ec = en.traits.servantClass, alive = GW.draftAlive();
        const rows = run.picks.map(id => {
          const fell = run.fallen.indexOf(id) >= 0;
          if (fell) return card(id, '<span class="chip bad">✝ fallen</span>', 'done');
          const fa = MD.fate.affinity(en, A[id].servant), [oc, ot] = oddsTxt(GW.draftOdds(id)), act = run.active === id;
          const info = '<span class="chip ' + oc + '" data-tip="Great Sage: your weakest margin against the rest of this match with this Servant (HP carries over, so it is optimistic). ' + esc(fa.text) + '">' + ot + '</span>';
          return card(id, run.phase === 'pick' ? info + ' <button class="btn sm primary" data-action="gdSend" data-id="' + id + '">Send</button>' : act ? '<span class="chip good">⚔ fighting</span>' : info, act ? 'active' : '');
        }).join('');
        body = '<div class="kicker">' + (run.phase === 'pick' ? 'Choose who fights' : 'In the arena') + ' · next: ' + (SC[ec] ? SC[ec].icon + ' ' : '') + esc(en.name) + (cur.wave === 2 ? ' (ace)' : '') + ' · ' + alive.length + '/' + DC.picks + ' standing</div><div class="list">' + rows + '</div>' +
          '<div class="row" style="gap:8px;margin-top:10px">' + (run.phase === 'pick' ? '<button class="btn" data-action="gdBest">Great Sage\'s pick</button>' : '<button class="btn" data-action="tab" data-tab="combat">To the fight</button>') + '<button class="btn danger" data-action="gdForfeit">Leave</button></div>';
      }
      const exNames = GW.exclusives().map(id => (MD.abilities.owned(id) ? '✓ ' : '') + MD.abilities.shownName(id));
      const rewards = [['illya', 'your first draft title'], ['miyu', 'a secret'], ['chloe', 'a secret'], ['spaceIshtar', 'a draft won with three Avengers']].filter(x => A[x[0]]).map(x => (MD.abilities.owned(x[0]) ? '✓ ' : '') + MD.abilities.shownName(x[0]) + ' (' + x[1] + ')');
      const night = GW.avengerNight(drafting ? run.period : GW.period());
      return head + (night ? '<div class="event-strip" role="note">⛓ <b>Night of Avengers</b> — this rotation every Avenger you can draft is in the pool. Three Avengers on a winning team bring a special reward.</div>' : '') + '<div class="card grail-card"><div class="grid grid-2"><div>' + body + '</div>' +
        '<div><div class="kicker">The bracket</div><div class="list">' + matches + '</div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0">Every drafted Servant fights at the same power: their levels, mastery and ascension do not count. Before each match you send one of your three. A defeat makes that Servant fall — send another; the enemy Servant starts over. When all three have fallen, the draft is over.</p>' +
        '<div class="gw-prize"><div class="kicker">Winning the draft</div><div class="ds">+' + DC.titleShards + ' Grail Shards, a Grail Blessing level, mastery for drafted Servants you own — and every <b>draft-exclusive</b> Servant on your team that did not fall joins you.</div>' +
        '<div class="ds dim" style="margin-top:4px">Draft-exclusives: ' + exNames.map(esc).join(' · ') + '</div>' +
        '<div class="ds dim" style="margin-top:4px">Special rewards: ' + rewards.map(esc).join(' · ') + '</div></div>' +
        '<p class="dim" style="font-size:12.5px;margin:8px 0 0">Titles ' + gd.titles + ' (' + gd.flawless + ' flawless) · matches won ' + gd.matches + '.</p></div></div></div>';
    },
    /** One raid's card (the Raids list and the Walpurgis duels). */
    raidCard(id) {
      const st = MD.state, RD = MD.raids, act = RD.active();
      { const r0 = MD.data.raids[id]; if (r0.secret && !RD.unlocked(id) && !st.raids.cleared[id] && !(act && act.id === id)) return '<div class="card raid-card locked dashed"><div class="card-head"><h2>✧ ???</h2><span class="kicker">' + esc(MD.data.realms[r0.realm].name) + ' · secret raid</span></div><p class="muted">' + esc(r0.secretHint || 'A secret raid.') + '</p></div>'; }
        const r = MD.data.raids[id], un = RD.unlocked(id), cleared = st.raids.cleared[id] || 0, best = st.raids.best[id] || 0;
      const keyItem = MD.data.items[r.key], keyRec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key);
      const reqs = '<ul class="reqs">' + r.unlock.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
      const phases = '<ol class="phases">' + r.phases.map((ph, i) => {
        const e = MD.data.enemies[ph.enemy], seen = MD.sage.has('raidSimulation') || MD.sage.analysis(ph.enemy) > 0 || i < Math.max(best, 1);
        return '<li class="' + (i < best ? 'done' : '') + '"><b>' + esc(ph.name) + '</b>' + (ph.waves > 1 ? ' ×' + ph.waves : '') + ' — ' + (seen ? esc(ph.briefing) : '<span class="unknown">Great Sage has no data yet. Reach this phase to learn it.</span>') + (seen ? ' <span class="dim">(' + Math.floor(MD.sage.analysis(e.id)) + '% analysed)</span>' : '') + '</li>';
      }).join('') + '</ol>';
      const excl = r.exclusive.abilities.map(a => (MD.abilities.owned(a) ? '✓ ' : '') + MD.data.abilities[a].name).concat(r.exclusive.equipment.map(e => (MD.equipment.owned(e) || MD.state.equipment.traits[e] ? '✓ ' : '') + MD.data.equipment[e].name));
      const here = st.realm.current === r.realm;
      let action;
      if (act && act.id === id) action = '<button class="btn danger" data-action="abandonRaid">Abandon raid</button>';
      else action = '<button class="btn primary" data-action="enterRaid" data-id="' + id + '" data-can="raid:' + id + '">' + 'Enter raid · ' + keyItem.icon + ' 1 ' + esc(keyItem.name) + (here ? '' : ' (travels to ' + esc(MD.data.realms[r.realm].name) + ')') + jitMark('raid', id, MD.raids.canEnter(id)) + '</button>';
      return '<div class="card raid-card' + (un ? '' : ' locked') + '"><div class="card-head"><h2>' + r.icon + ' ' + esc(r.name) + '</h2><span class="kicker">' + esc(MD.data.realms[r.realm].name) + ' · ' + MD.threat.raid(r) + '</span></div>' +
        (un ? '' : reqs) + phases + loreBox(r.desc, 'raid-' + id) +
        '<div class="excl"><div class="kicker">Raid-exclusive rewards (first clear) — obtainable nowhere else</div><div>' + excl.map(x => '<span class="chip weak">' + esc(x) + '</span>').join(' ') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:4px">Every clear: ' + Object.keys(r.repeat.items).map(i => MD.data.items[i].name).join(', ') + ', ' + r.repeat.fragments + ' Realm Fragments (×3 on first clear), 5 EP once.' + (r.exclusive.equipment.length ? ' Repeat clears: ' + Math.round(MD.raids.REPEAT_GEAR_CHANCE * 100) + '% chance to get its exclusive gear again with a new quality roll (the better one is kept); you can also reforge it in Gear & Crafting.' : '') + '</div></div>' + K.tes.raidLine(id) +
        '<div class="row between" style="margin-top:10px"><span class="dim">Key: ' + keyItem.icon + ' ' + esc(keyItem.name) + ' ×' + MD.resources.itemCount(r.key) + (keyRec ? (MD.equipment.recipeKnown(keyRec) ? ' (craft in Gear & Crafting)' : ' (recipe not yet known)') : '') + ' · cleared ' + cleared + '× · best ' + best + '/' + r.phases.length + '</span>' + action + '</div></div>';
    },
    /** Simulated Run (v1.107.0, PATHSTRIDER's style feature): start a run, records per Path, the last run. */
    simrun() {
      const SR = MD.simrun, S = SR.st(), r = SR.run(); if (!SR.available() && !r) return '';
      const P = MD.data.starrailConfig.paths, c = MD.data.simrunConfig, path = r ? r.path : SR.path(), last = S.last, BL = MD.data.simrunBlessings;
      SR.week();
      const recs = Object.keys(P).map(p => { const x = S.records[p]; return '<div class="item-row' + (p === path ? ' active' : '') + '"><div class="body"><div class="nm">' + P[p].icon + ' ' + esc(P[p].name) + (x && x.clears ? ' <span class="chip good">cleared ×' + x.clears + '</span>' : '') + '</div><div class="ds">' + (x ? (x.level ? 'highest difficulty cleared ' + x.level + ' · ' : '') + (x.best ? 'best clear ' + MD.fmtTime(x.best) + ' · ' : '') + 'furthest fight ' + x.furthest + '/' + c.fights : 'not run yet') + '</div></div></div>'; }).join('');
      const why = !r && !SR.canStart() ? (SR.busy() ? 'Finish what you are doing first.' : '') : '', lvSel = Math.min(SR.maxLevel(), U.srLevel || SR.maxLevel());
      return '<div class="card sr-card-main sr-' + path + '"><div class="card-head"><h2>✦ Simulated Run</h2><span class="chip">' + Object.keys(P).filter(p => S.records[p] && S.records[p].clears).length + ' / 9 Paths cleared</span></div>' +
        '<p class="muted" style="margin-top:0">Herta\'s simulation: ' + c.fights + ' fights against enemies from the realms you have reached. Difficulty 1 matches your frontier zone; each level is ×' + c.step + ' stronger, and clearing one opens the next (elites at ' + c.elites.join(' and ') + ', a boss at ' + c.boss + '). After each fight, take one of ' + c.choices + ' blessings of your Path; hold ' + c.resonanceAt + ' of one Path to wake its Resonance. Blessings last for the run. A defeat ends it, and you keep what you earned.</p>' +
        '<div class="row between" style="gap:8px;flex-wrap:wrap"><div><div class="kicker">Your Path</div><b>' + P[path].icon + ' ' + esc(P[path].name) + '</b> <span class="dim">(' + esc(P[path].aeon) + ') · set next to the PATHSTRIDER switch</span></div>' +
        (r ? '<div class="row" style="gap:6px"><span class="chip">fight ' + r.fight + '/' + c.fights + '</span><button class="btn sm" data-action="tab" data-tab="combat">To the fight</button><button class="btn sm danger" data-action="srLeave">Leave</button></div>'
          : '<div class="row" style="gap:6px"><select class="btn" data-change="srLevel" aria-label="Difficulty">' + Array.from({ length: SR.maxLevel() }, (_, j) => SR.maxLevel() - j).map(lv => '<option value="' + lv + '"' + (lv === lvSel ? ' selected' : '') + '>Difficulty ' + lv + (lv === SR.maxLevel() ? ' (newest)' : lv < SR.maxLevel() - 1 ? ' (rewards ×' + c.lowLevel + ')' : '') + '</option>').join('') + '</select><button class="btn primary" data-action="srStart"' + (SR.canStart() ? '' : ' disabled') + '>✦ Start a run</button></div>') + '</div>' +
        (why ? '<p class="dim" style="margin:4px 0 0">' + why + '</p>' : '') +
        '<div class="dim" style="font-size:12px;margin-top:6px">Rewards: ' + MD.cards.rewardText(MD.cards.topRealm(), c.perWin) + ' per fight won; a full clear adds ' + MD.cards.rewardText(MD.cards.topRealm(), c.clearBox) + (S.weekly ? ' (this week\'s ×' + c.weeklyMult + ' bonus is claimed)' : ', ×' + c.weeklyMult + ' on the first clear this week') + '. The box comes with your first clear each day' + (S.day === MD.beingX.dayKey() ? ' (claimed today)' : '') + '. First clear on each Path: a title.</div>' +
        (last && !r ? '<div class="sr-last"><div class="kicker">Last run</div><b>' + (last.won ? '✓ Cleared' : '✗ Ended at fight ' + (last.wins + 1)) + '</b> · difficulty ' + (last.level || 1) + ' · ' + esc(P[last.path].name) + ' · ' + last.wins + '/' + c.fights + ' · ' + MD.fmtTime(last.secs) + (last.res ? ' · ' + esc(MD.data.simrunResonance[last.res].name) : '') +
          '<div class="dim" style="font-size:12px">' + last.picks.map(b => BL[b] ? esc(BL[b].name) : '').join(', ') + '</div>' + (last.rewards && last.rewards.length ? '<div style="font-size:12px">' + last.rewards.map(esc).join(' · ') + '</div>' : '') + '</div>' : '') +
        '<details style="margin-top:8px"><summary>Records per Path</summary><div class="list">' + recs + '</div></details></div>';
    },
    /** Demon Purge (v1.106.0, code RIP-AND-TEAR): the level list. Shown whenever the code's switch is on, events unlocked or not. */
    fps() {
      if (!MD.codes.on('ripAndTear')) return '';
      const S = MD.state.fps, LV = MD.data.fpsLevels, R = MD.data.fpsConfig.reward, A = MD.data.fpsConfig.allReward;
      return '<div class="card fps-card"><div class="card-head"><h2>💥 Demon Purge</h2><span class="chip">' + LV.filter(l => S.cleared[l.id]).length + ' / ' + LV.length + ' cleared</span></div>' +
        '<p class="muted" style="margin-top:0">A retro shooter. WASD or arrows to move, the mouse or Q/E to turn, click or Space to fire, 1-3 for Water Blade, Acid Spit and Predator, Esc to leave. Phones get on-screen buttons. First clear of a level: a reward box (' + R.mins + ' min of income, ' + R.frags + ' Realm Fragments, ' + R.mats + ' materials); all three: a bigger one' + (S.all ? ' (claimed)' : '') + '.</p>' +
        '<div class="list">' + LV.map((l, i) => { const ok = MD.fps.unlocked(i);
          return '<div class="item-row' + (ok ? '' : ' locked') + '"><div class="body"><div class="nm">' + l.icon + ' ' + esc(l.name) + (S.cleared[l.id] ? ' <span class="chip good">cleared</span>' : '') + (l.boss ? ' <span class="chip bad">boss</span>' : '') + '</div><div class="ds">' + (ok ? (S.best[l.id] ? 'Best time ' + S.best[l.id] + ' s' : 'Not cleared yet') : 'Clear ' + esc(LV[i - 1].name) + ' first') + '</div></div>' +
            '<button class="btn sm' + (ok && !S.cleared[l.id] ? ' primary' : '') + '" data-action="fpsPlay" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>▶ Play</button></div>'; }).join('') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + S.runs + ' runs · ' + S.kills + ' demons purged</div></div>';
    },
    /** Slime Dash (v1.114.0, code BOUNCE): best score, today's materials, Play. Shown whenever the code's switch is on. */
    dash() {
      if (!MD.dash.visible()) return '';
      const S = MD.state.dash, C = MD.data.dashConfig, left = MD.dash.dailyLeft(), realm = MD.dash.realm();
      return '<div class="card dash-card"><div class="card-head"><h2>💧 Slime Dash</h2><span class="chip">Best ' + fmt(S.best) + '</span></div>' +
        '<p class="muted" style="margin-top:0">An endless runner through ' + esc(MD.data.realms[realm].name) + '. Space or ↑ to jump (hold for higher), ↓ to duck, E for Predator to eat small enemies for a burst of speed. It speeds up as you go; night falls every ' + C.dayNight + ' m. Phones get on-screen buttons. It also opens by itself if your connection to the Multiverse drops.</p>' +
        '<div class="item-row"><div class="body"><div class="nm">Realm materials</div><div class="ds">One every ' + C.reward.perUnit + ' m · ' + left + ' of ' + C.reward.dailyUnits + ' left today</div></div><button class="btn sm primary" data-action="dashPlay">▶ Play</button></div>' +
        (S.last ? '<div class="dim" style="font-size:12px;margin-top:6px">Last run: ' + fmt(S.last.score) + ' (' + fmt(S.last.metres) + ' m, ' + S.last.eaten + ' eaten' + (S.last.by ? ', stopped by ' + esc(S.last.by) : '') + ')</div>' : '') +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + S.runs + ' runs · ' + fmt(S.total) + ' m run · ' + S.eaten + ' eaten</div></div>';
    },
    build() {
      const st = MD.state, RD = MD.raids, act = RD.active(), V = U.rqView;
      // Subtabs: Raids · Events (Walpurgis, Loops, Holy Grail War) · Quests (Axel Guild)
      const evUnlocked = MD.walpurgis.unlocked() || st.walpurgis.sessions || MD.loops.unlocked() || MD.grailWar.unlocked();
      const evReady = MD.walpurgis.canConvene() || !!(st.loops && st.loops.run);
      const qReady = MD.guild.unlocked() && st.guild.quests.some(q => q.progress >= q.need);
      const tabs = '<div class="subtabs">' + [['raids', '⚑ Raids', act], ['events', '✦ Events & Minigames', evReady], ['cards', '🃏 Card Table', !!(MD.cards.game() && !MD.cards.game().result)], ['quests', '📜 Quests', qReady]].map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="rqView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="badge-dot"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'cards') return tabs + PANELS.cards.build();
      if (V === 'events') return tabs + (evUnlocked ? PANELS.raids.walpurgis() + PANELS.raids.loops() + PANELS.raids.grailWar() + PANELS.raids.grailDraft() : '<div class="card dashed"><p class="dim" style="margin:0">Events open as you go: Return by Death Loops in Re:Zero, the Holy Grail War after Heracles, and the Walpurgis Banquet once you are a True Demon Lord.</p></div>') + PANELS.raids.simrun() + PANELS.raids.fps() + PANELS.raids.dash();
      // Realm filter for raids: this realm (default), all, or one realm
      const realmsWith = MD.data.realmOrder.filter(r => MD.realms.unlocked(r) || !MD.data.realms[r].secret).filter(r => Object.keys(MD.data.raids).some(id => MD.data.raids[id].realm === r));
      let RF = U.raidRealm === 'here' ? st.realm.current : U.raidRealm;
      if (RF !== 'all' && realmsWith.indexOf(RF) < 0) RF = 'all';
      const raidIds = Object.keys(MD.data.raids).filter(id => !MD.data.raids[id].duel && realmsWith.indexOf(MD.data.raids[id].realm) >= 0 && (RF === 'all' || MD.data.raids[id].realm === RF));
      const chips = '<div class="filter-row"><button class="chip-btn' + (U.raidRealm === 'here' ? ' on' : '') + '" data-action="raidRealm" data-v="here">This realm</button><button class="chip-btn' + (U.raidRealm === 'all' ? ' on' : '') + '" data-action="raidRealm" data-v="all">All</button>' +
        realmsWith.map(r => { const ids = Object.keys(MD.data.raids).filter(id => MD.data.raids[id].realm === r && !MD.data.raids[id].duel), done = ids.filter(id => st.raids.cleared[id]).length, open = ids.some(id => RD.unlocked(id) && !st.raids.cleared[id]);
          return '<button class="chip-btn' + (U.raidRealm === r ? ' on' : '') + '" data-action="raidRealm" data-v="' + r + '">' + esc(MD.data.realms[r].name) + ' <span class="dim">' + done + '/' + ids.length + '</span>' + (open ? ' <span class="badge-dot" title="a raid is open and not yet cleared"></span>' : '') + '</button>'; }).join('') + '</div>';
      const cards = raidIds.map(id => PANELS.raids.raidCard(id)).join('');
      const G = MD.guild, gg = st.guild;
      const guild = !G.unlocked() ? '<div class="card dashed"><p class="dim" style="margin:0">The Axel Adventurers\' Guild opens once you reach the KonoSuba realm.</p></div>' :
        '<div class="card"><div class="card-head"><h2>Axel Adventurers\' Guild</h2><span class="kicker">' + esc(G.rankName()) + ' rank · ' + gg.completed + ' quests</span></div>' +
        '<p class="muted" style="font-size:13px">Bounties count while you fight in KonoSuba. Every ' + G.PER_RANK + ' quests raise your rank: +2 luck and +2% Essence each, permanently. Current bonus: +' + G.bonus().luck + ' luck, +' + MD.fmtPct(G.bonus().essencePct) + ' Essence.</p><div class="list">' +
        gg.quests.map((q, i) => '<div class="item-row' + (q.progress >= q.need ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(q.text) + ' <span class="lv">' + q.progress + '/' + q.need + '</span></div><div class="bar xp" style="margin:4px 0"><i style="width:' + (100 * q.progress / q.need).toFixed(0) + '%"></i></div><div class="ds">Reward: ' + esc(G.rewardText(q)) + '</div></div>' +
          (q.progress >= q.need ? '<button class="btn primary" data-action="claimQuest" data-i="' + i + '">Claim</button>' : '<button class="btn sm ghost" data-action="rerollQuest" data-i="' + i + '" data-can="reroll" data-tip="Swap this bounty for a new one (once every 30 minutes of play).">Swap</button>') + '</div>').join('') + '</div></div>';
      const autoKeys = MD.sage.has('autoKeys') ? '<div style="margin:-4px 0 12px">' + toggle(st.automation.autoKeys !== false, 'toggleAutoKeys', 'Great Sage crafts raid keys automatically') + '</div>' : '';
      if (V === 'quests') return tabs + '<div class="section-title"><h2>Quests</h2></div>' + guild;
      return tabs + PANELS.ciel('raids') +
        '<div class="section-title"><h2>Raids</h2><span class="dim">multi-phase fights · active play only (never progress offline) · HP and mana carry between phases</span></div>' + autoKeys +
        (act ? '<div class="card telegraph" style="animation:none;margin-bottom:12px">Raid in progress: ' + esc(MD.data.raids[act.id].name) + ' — see the Combat tab.</div>' : '') +
        chips + '<div class="grid grid-2">' + cards + '</div>';
    }
  };
})(window.MD);

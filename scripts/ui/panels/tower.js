/* ui/panels/tower.js — the tower panel (PANELS.tower).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle, U, modText } = K;

  PANELS.tower = {
    /** A floor event waiting on the stairs (Combat banner and Tower tab). */
    eventCard() {
      const T = MD.tower, c = MD.state.tower.climb; if (!c || !c.event) return '';
      const ev = MD.data.towerEvents[c.event.id], left = Math.max(0, MD.data.towerEventConfig.autoAfter - (Date.now() - c.event.at) / 1000);
      return '<div class="card tower-event"><div class="card-head"><h3>' + ev.icon + ' ' + esc(ev.name) + '</h3><span class="kicker">before floor ' + c.floor + '</span></div><p class="muted" style="margin:0 0 8px;font-size:13px">' + esc(ev.text) + '</p>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap">' + ev.options.map((o, i) => '<button class="btn' + (i === 0 ? ' primary' : o.id === 'leave' ? ' ghost' : '') + '" data-action="towerEvent" data-v="' + o.id + '" data-can="towerEvent:' + o.id + '" data-tip="' + esc(o.desc) + '">' + esc(o.label) + (o.cost ? ' · ◆ ' + fmt(T.optionCost(o)) : '') + '</button>').join('') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:6px">' + ev.options.map(o => '<b>' + esc(o.label) + ':</b> ' + esc(o.desc)).join(' · ') + '</div>' +
        '<div class="dim" style="font-size:12px;margin-top:4px">The climb waits for you' + (MD.evolution.tier('greatSage') >= 1 && MD.state.ciel.rooms !== false ? ' — Raphael will choose in a moment.' : ' (you walk on by yourself after ' + Math.ceil(left) + 's).') + '</div></div>';
    },
    floorRow(f, cur, given) {
      const fl = given || MD.tower.floor(f), e = MD.data.enemies[fl.enemy], k = MD.tower.k(), known = MD.sage.analysis(e.id) > 0 || MD.state.stats.killsBy[e.id];
      const o = MD.combat.estimate(e, fl.mult);
      return '<div class="item-row' + (cur ? ' active' : '') + '"><div class="ic">' + (fl.boss ? '★' : f) + '</div><div class="body"><div class="nm">' + (fl.boss ? 'Floor ' + f + ' — guardian: ' : 'Floor ' + f + ': ') + (known ? e.icon + ' ' + esc(e.name) : '❔ Unknown foe') + (fl.rift ? '' : ' <span class="chip">' + MD.threat.of(e, fl.mult, 'bare') + '</span>') + '</div>' +
        '<div class="ds">' + (fl.rules.length ? fl.rules.map(r => '<span class="chip status bad" title="' + esc(MD.data.towerRules[r].text(k)) + '">' + MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name) + ': ' + esc(MD.data.towerRules[r].text(k)) + '</span>').join(' ') : '<span class="dim">no rules</span>') + '</div>' +
        '<div class="ds ' + (o.win ? '' : 'c-bad') + '">Great Sage (before rules): ' + (o.win ? (o.margin > 2 ? 'a safe win' : 'winnable') : 'you would probably lose') + '</div></div></div>';
    },
    build() {
      const RF = MD.rift, open = RF.unlocked();
      if (MD.tower.rift()) U.towerView = 'rift'; else if (MD.tower.active()) U.towerView = 'tower';
      const V = open ? U.towerView : 'tower';
      const tabs = '<div class="subtabs">' + [['tower', '♜ Infinite Tower'], ['rift', '🌀 Multiverse Rift' + (open ? '' : ' 🔒')]].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="towerView" data-v="' + t[0] + '"' + (t[0] === 'rift' && !open ? ' data-tip="Defeat the final boss of the last realm (' + esc(MD.data.enemies[MD.ascension.finalBoss().boss].name) + ') to tear the Rift open."' : '') + '>' + t[1] + '</button>').join('') + '</div>';
      return tabs + (V === 'rift' ? PANELS.tower.rift() : PANELS.tower.towerView());
    },
    rift() {
      const RF = MD.rift, s = RF.st(), cfg = MD.data.riftConfig, wk = RF.weekly(), bn = MD.data.riftBoons[wk.boon], k = MD.tower.k();
      RF.roll();
      const rules = wk.rules.map(r => '<span class="chip status bad" title="' + esc(MD.data.towerRules[r].text(1)) + '">' + MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name) + ': ' + esc(MD.data.towerRules[r].text(1)) + '</span>').join(' ');
      const head = '<div class="card"><div class="card-head"><h2>🌀 Multiverse Rift</h2><span class="kicker">this week: floor ' + s.best + ' · best ever: ' + s.bestEver + ' · 💠 ' + fmt(s.shards) + ' Rift Shards</span></div>' +
        '<p class="muted" style="font-size:13px">Space tears open beyond the last realm. Enemies from every world, one per floor, starting where the last realm ends (×' + fmt(RF.base()) + ', +' + +((cfg.GROWTH - 1) * 100).toFixed(1) + '% per floor); every ' + cfg.BOSS_EVERY + 'th floor a guardian. One life per run; you recover ' + Math.round(RF.heal() * 100) + '% HP between floors. Every floor gives Rift Shards (' + cfg.SHARDS(1) + ' + 1 per 10 floors, guardians ×' + cfg.BOSS_SHARDS + ').</p>' +
        '<div class="section-title"><h3>This week</h3><span class="dim" data-until="' + RF.weekEnds() + '">new set in ' + MD.fmtTime((RF.weekEnds() - Date.now()) / 1000) + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap;gap:6px">' + rules + ' <span class="chip status good">' + bn.icon + ' ' + esc(bn.name) + ': ' + esc(bn.text) + '</span></div>' +
        (s.history.length ? '<p class="dim" style="font-size:12.5px;margin:8px 0 0">Earlier weeks: ' + s.history.map(h => 'floor ' + h.best + ' (' + new Date(RF.weekStart(h.week)).toLocaleDateString() + ')').join(' · ') + '</p>' : '') + '</div>';
      let body;
      if (RF.active()) {
        const c = MD.state.tower.climb, rows = []; for (let f = c.floor; f < c.floor + 3; f++) rows.push(PANELS.tower.floorRow(f, f === c.floor, RF.floor(f, c.week)));
        body = '<div class="section-title"><h2>In the Rift — floor ' + c.floor + '</h2><span class="dim">started at floor ' + c.start + '</span></div><div class="list">' + rows.join('') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="towerLeave">Leave the Rift</button></div>';
      } else {
        const starts = RF.starts(), rows = []; for (let f = s.best + 1; f < s.best + 3; f++) rows.push(PANELS.tower.floorRow(f, false, RF.floor(f)));
        body = '<div class="section-title"><h2>Enter the Rift</h2><span class="dim">from floor 1 or a checkpoint of this week (every ' + cfg.CHECKPOINT + ')</span></div>' +
          '<div class="row" style="flex-wrap:wrap">' + starts.map(f => '<button class="btn' + (f === starts[starts.length - 1] ? ' primary' : '') + '" data-action="riftStart" data-f="' + f + '" data-can="riftStart:' + f + '">Floor ' + f + '</button>').join('') + '</div>' +
          '<div class="section-title"><h2>Next floors</h2></div><div class="list">' + rows.join('') + '</div>';
      }
      const SH = MD.data.riftShop, shop = Object.keys(SH).map(id => { const it = SH[id], g = it.kind === 'gear' ? MD.data.equipment[it.equip] : null, out = RF.soldOut(id), lv = RF.level(id);
        const name = g ? g.name : it.name, desc = g ? g.desc + ' ' + modText(g.mods, 1).join(' · ') : typeof it.text === 'function' ? it.text(lv + 1) : (it.text || (it.kind === 'title' ? 'A title for your name (Achievements tab).' : ''));
        return '<div class="item-row' + (out ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(name) + (g ? ' <span class="rarity ' + g.rarity + '">' + esc(MD.data.gearGrades[g.rarity].name) + '</span>' : '') + (it.kind === 'level' ? ' <span class="lv">' + lv + '/' + it.max + '</span>' : it.kind === 'factor' && lv ? ' <span class="dim">bought ' + lv + '×</span>' : '') + '</div><div class="ds">' + esc(desc) + '</div></div>' +
          (out ? '<span class="chip weak">' + (it.kind === 'level' ? 'Max' : 'Owned') + '</span>' : '<button class="btn sm" data-action="riftBuy" data-id="' + id + '" data-can="riftBuy:' + id + '">💠 ' + RF.cost(id) + '</button>') + '</div>'; }).join('');
      return '<div class="grid grid-2"><div class="stack">' + head + '<div class="card">' + body + '</div></div><div class="card"><div class="card-head"><h2>Rift shop</h2><span class="kicker">💠 ' + fmt(s.shards) + ' Rift Shards</span></div><div class="list">' + shop + '</div></div></div>';
    },
    towerView() {
      const T = MD.tower, st = MD.state, tw = st.tower, c = MD.data.towerConfig;
      if (!T.unlocked()) return '<div class="card"><div class="card-head"><h2>♜ Infinite Tower</h2><span class="chip">Locked</span></div><p class="muted">Endless floors. Each one has a single opponent drawn from every realm, and from floor ' + c.RULES_FROM + ' on, rules that change how the fight works.</p>' +
        '<ul class="reqs">' + c.unlock.map(q => { const r = MD.evolution.check(q); return '<li class="' + (r.ok ? 'ok' : '') + '">' + (r.ok ? '✓' : '✗') + ' ' + esc(r.text) + '</li>'; }).join('') + '</ul></div>';
      const preview = T.R().towerCartography ? 5 : 1;
      const auto = T.R().towerAutomation ? '<div style="margin-top:8px">' + toggle(tw.autoRetry, 'towerAutoRetry', 'Climbing Routine: start again from the best checkpoint after a defeat') + '</div>' : '';
      const head = '<div class="card"><div class="card-head"><h2>♜ Infinite Tower</h2><span class="kicker">record: floor ' + tw.best + ' · climbs: ' + tw.climbs + '</span></div>' +
        '<p class="muted" style="font-size:13px">One opponent per floor, from every realm; every ' + c.BOSS_EVERY + 'th floor is a guardian. From floor ' + c.RULES_FROM + ' each floor has rules (a second from ' + c.TWO_RULES_FROM + ', a third from ' + c.THREE_RULES_FROM + '). Floors are always the same. Between floors you recover ' + Math.round((T.R().ascentMomentum ? 0.5 : c.HEAL_BETWEEN) * 100) + '% HP and ' + Math.round(c.MANA_BETWEEN * 100) + '% mana — nothing else heals. A defeat ends the climb; your record stays.</p>' +
        '<p class="dim" style="font-size:12.5px;margin:0">First clears: Essence and a Realm Fragment per floor; guardian floors give 3 Fragments, a Tower Seal and 2 EP. Checkpoints every ' + T.checkpointEvery() + ' floors. About one floor in seven has an event on the stairs — a merchant, a cursed treasure, a shortcut, a quiet room or a fallen climber\'s notes (' + (tw.events || 0) + ' met).</p>' + auto + '</div>';
      if (T.active()) {
        const cf = tw.climb.floor, rows = []; for (let f = cf; f < cf + preview; f++) rows.push(PANELS.tower.floorRow(f, f === cf));
        return head + PANELS.tower.eventCard() + '<div class="section-title"><h2>Climbing — floor ' + cf + '</h2><span class="dim">started at floor ' + tw.climb.start + '</span></div><div class="list">' + rows.join('') + '</div>' +
          '<div class="row" style="margin-top:10px"><button class="btn" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="towerLeave">Stop climbing</button></div>';
      }
      const starts = T.starts();
      const rows = []; for (let f = tw.best + 1; f < tw.best + 1 + preview; f++) rows.push(PANELS.tower.floorRow(f, false));
      return head + '<div class="section-title"><h2>Start a climb</h2><span class="dim">' + (MD.raids.active() || MD.dungeons.active() ? 'finish your raid or dungeon first' : 'from floor 1 or a checkpoint') + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap">' + starts.map(f => '<button class="btn' + (f === starts[starts.length - 1] ? ' primary' : '') + '" data-action="towerStart" data-f="' + f + '" data-can="towerStart:' + f + '">Floor ' + f + '</button>').join('') + '</div>' +
        '<div class="section-title"><h2>Next unclimbed floor' + (preview > 1 ? 's' : '') + '</h2>' + (preview === 1 ? '<span class="dim">Tower Cartography shows 5</span>' : '') + '</div><div class="list">' + rows.join('') + '</div>';
    }
  };
})(window.MD);

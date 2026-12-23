/* ui/panels/achievements.js — the achievements panel (PANELS.achievements).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, U } = K;

  /* ---------------- Achievements & titles ---------------- */
  PANELS.achievements = {
    build() {
      const V = U.achView;
      const tabs = '<div class="subtabs">' + [['list', '🏆 Achievements'], ['stats', '📈 Statistics']].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="achView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      return tabs + (V === 'stats' ? PANELS.achievements.statsHTML() : PANELS.achievements.list());
    },
    statsHTML() {
      const st = MD.state, S = st.stats, SX = MD.statistics, D = MD.data;
      const kv = rows => '<dl class="kv">' + rows.filter(Boolean).map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('') + '</dl>';
      const card = (title, body) => '<div class="card"><div class="card-head"><h2>' + title + '</h2></div>' + body + '</div>';
      const b = S.bestHit, en = b.enemy && D.enemies[b.enemy];
      const general = card('General', kv([['Playtime', MD.fmtTime(st.meta.playtime)], ['Started', new Date(st.meta.created).toLocaleDateString()], ['Enemies defeated', fmt(S.kills)], ['Bosses defeated', fmt(S.bossKills)],
        ['Defeats', fmt(S.deaths)], ['Absorptions', fmt(S.absorbs)], ['Skills cast', fmt(S.spellCasts || 0)], ['Critical hits', fmt(S.crits)], ['Lucky saves', fmt(S.luckSaves || 0)], ['Jackpots', fmt(S.luckJackpots || 0)], ['Raids cleared', fmt(S.raidClears)],
        ['Essence earned', fmt(S.essenceEarned)], ['Reincarnations', fmt(st.prestige.count)], ['Souls earned', fmt(st.prestige.totalSouls || 0)],
        (st.army.done || st.tourism.visitors || st.labyrinth.adventurers || st.caravans.trips) ? ['Tempest', [st.caravans.trips ? fmt(st.caravans.trips) + ' caravan trips' : '', st.army.done ? fmt(st.army.done) + ' army missions (' + fmt(st.army.routed) + ' routed)' : '', st.tourism.visitors >= 1 ? fmt(st.tourism.visitors) + ' visitors' : '', st.labyrinth.adventurers >= 1 ? fmt(st.labyrinth.adventurers) + ' adventurers' : ''].filter(Boolean).join(' · ')] : null,
        st.dragon.count ? ['Ascensions', fmt(st.dragon.count) + ' · ' + fmt(st.dragon.totalFactors) + ' Dragon Factors'] : null]));
      const dmax = Object.keys(st.dungeons.best).reduce((a, k) => Math.max(a, st.dungeons.best[k] || 0), 0);
      const records = card('Records', kv([['Biggest hit', b.dmg > 0 ? '<b>' + fmt(b.dmg) + '</b> with ' + esc(SX.sourceName(b.source)) + (en ? ' on ' + esc(en.name) : '') + (b.t ? '<br><span class="dim">' + esc(new Date(b.t).toLocaleString()) + '</span>' : '') : '<span class="dim">tracked from v1.51.0 on</span>'],
        ['Infinite Tower', 'floor ' + fmt(st.tower.best)], st.rift.runs ? ['Multiverse Rift', 'floor ' + fmt(st.rift.bestEver) + ' (best week) · ' + fmt(st.rift.totalShards) + ' shards earned · ' + fmt(st.rift.runs) + ' runs'] : null, ['Deepest dungeon floor', dmax ? 'floor ' + fmt(dmax) : '—'], ['Holy Grail War titles', fmt(st.grailWar.titles || 0)],
        st.tourism.tournaments ? ['Martial Arts Tournaments', fmt(st.tourism.tournaments) + ' entered · ' + fmt(st.tourism.wins) + ' rounds won · ' + fmt(st.tourism.champions) + ' titles'] : null,
        ['Loops solved', fmt(st.loops.solved || 0)], ['Highest player level', fmt(Math.max(st.player.level, (st.prestige.best && st.prestige.best.level) || 0))],
        ['Achievements', Object.keys(st.achievements.done).length + ' / ' + Object.keys(D.achievements).length]]));
      const pr = SX.perRealm(), kmax = Math.max(1, ...pr.map(r => r.kills));
      const realms = card('By realm', pr.length ? '<div class="stat-table"><div class="st-h"><span>Realm</span><span>Defeated</span><span></span><span>Time played</span></div>' + pr.map(r => '<div class="st-r"><span>' + esc(r.name) + '</span><b>' + fmt(r.kills) + '</b><span class="dps-bar"><i style="width:' + (100 * r.kills / kmax).toFixed(1) + '%"></i></span><span class="dim">' + (r.time ? MD.fmtTime(r.time) : '—') + '</span></div>').join('') + '</div><p class="dim" style="font-size:12px;margin:6px 0 0">Time counts live play since v1.51.0 (not offline time).</p>' : '<p class="dim">Nothing yet.</p>');
      const list = (arr, unit) => arr.length ? '<ol class="stat-list">' + arr.map(x => '<li><span>' + esc(x.name) + '</span><b>' + fmt(x.n) + '</b>' + unit + '</li>').join('') + '</ol>' : '<p class="dim">Nothing yet.</p>';
      const hunted = card('Most hunted', list(SX.top(S.killsBy, 10), ''));
      const deadly = card('Deadliest enemies', list(SX.top(S.deathsBy, 10), '') + (Object.keys(S.deathsBy).length ? '' : '<p class="dim" style="font-size:12px">Defeats are tracked by enemy from v1.51.0 on.</p>'));
      const NC = MD.codes, ch = Object.keys(D.codes).filter(NC.isChallenge), cb = (st.challenge && st.challenge.bosses) || {};
      const codes = card('Codes & challenges', kv([['Fun codes found', NC.count() - ch.filter(NC.redeemed).length + ' / ' + (Object.keys(D.codes).length - ch.length)], ['Challenges found', ch.filter(NC.redeemed).length + ' / ' + ch.length], ['Lore secrets', NC.loreCount() + ' / ' + Object.keys(D.loreCodes).length]].concat(
        ch.filter(id => NC.redeemed(id)).map(id => [D.codes[id].icon + ' ' + esc(D.codes[id].name), fmt(cb[id] || 0) + ' bosses' + (NC.on(id) ? ' <span class="chip bad">on</span>' : '')]))));
      return '<div class="grid grid-2">' + general + records + '</div><div class="grid grid-2" style="margin-top:14px">' + realms + '<div class="stack">' + hunted + deadly + '</div></div><div class="grid grid-2" style="margin-top:14px">' + codes + '</div>';
    },
    list() {
      const AC = MD.achievements, st = MD.state, pts = AC.points(), tot = AC.totalPoints(), done = Object.keys(st.achievements.done).length, all = Object.keys(MD.data.achievements).length;
      const titles = AC.titles();
      const sel = '<select class="btn" data-change="setTitle" aria-label="Title"><option value="">— no title —</option>' + titles.map(id => '<option value="' + id + '"' + (st.achievements.title === id ? ' selected' : '') + '>' + esc(MD.data.achievements[id].title) + '</option>').join('') + '</select>';
      const cats = Object.keys(MD.data.achievementCats).map(c => {
        const list = Object.keys(MD.data.achievements).filter(id => MD.data.achievements[id].cat === c);
        const cards = list.map(id => {
          const a = MD.data.achievements[id], has = AC.has(id), hide = a.secret && !has;
          let prog = ''; if (!has && !hide && a.progress) { try { const [h, n] = a.progress(st); prog = '<div class="bar xp" style="margin-top:4px"><i style="width:' + (100 * h / n).toFixed(0) + '%"></i></div><div class="ds">' + fmt(h) + ' / ' + fmt(n) + '</div>'; } catch (e) { prog = ''; } }
          return '<div class="ach' + (has ? ' done' : '') + '"><div class="ic">' + (has ? '🏆' : hide ? '❔' : '🏅') + '</div><div style="min-width:0;flex:1"><div class="nm">' + (hide ? '???' : esc(a.name)) + '</div><div class="ds">' + (hide ? 'A secret. Keep exploring.' : esc(a.desc)) + (a.title && !hide ? ' <span class="c-essence">Title: “' + esc(a.title) + '”</span>' : '') + '</div>' + prog +
            (has ? '<div class="ds dim">Earned ' + new Date(st.achievements.done[id]).toLocaleDateString() + '</div>' : '') + '</div><div class="pts">' + a.pts + ' pts</div></div>';
        }).join('');
        return '<div class="section-title"><h2>' + esc(MD.data.achievementCats[c]) + '</h2><span class="dim">' + list.filter(id => AC.has(id)).length + ' / ' + list.length + '</span></div><div class="ach-grid">' + cards + '</div>';
      }).join('');
      return '<div class="card"><div class="card-head"><h2>🏆 Achievements</h2><span class="kicker">' + done + ' / ' + all + ' · ' + pts + ' / ' + tot + ' points</span></div>' +
        '<p class="muted" style="font-size:13px">Every 10 points: +1% Essence and +1% damage, permanently (now +' + Math.floor(pts / 10) + '%). Achievements survive reincarnation.' + (st.flags.adminUsed ? ' <span class="c-warn">This save has used admin mode.</span>' : '') + '</p>' +
        '<label class="row" style="gap:10px"><span>Title shown next to your name:</span>' + (titles.length ? sel : '<span class="dim">earn an achievement with a title first</span>') + '</label></div>' + cats;
    }
  };
})(window.MD);

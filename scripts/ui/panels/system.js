/* ui/panels/system.js — the system panel (PANELS.system).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS } = K;

  /* ---------------- Settings ---------------- */
  /* ---------------- The System (v1.104.0): code PLAYER ---------------- */
  PANELS.system = {
    build() {
      const SY = MD.system; if (!SY.awakened()) return '<div class="card dashed"><p class="muted">The System has not chosen you yet.</p></div>';
      const S = SY.st(), K = MD.data.systemConfig, D = MD.data, card = (t, b, extra) => '<div class="card sys-card"' + (extra || '') + '><div class="card-head"><h2>' + t + '</h2></div>' + b + '</div>';
      const bar = (v, max) => '<div class="bar sys-bar"><i style="width:' + Math.max(0, Math.min(100, Math.round(100 * v / Math.max(1, max)))) + '%"></i></div>';
      const pct = v => (v * 100).toFixed(v * 100 < 10 ? 2 : 1) + '%';
      // Status window
      const need = SY.need(), J = S.job && D.systemJobs[S.job], T = S.title && D.systemHidden[S.title];
      const rows = Object.keys(D.systemStats).map(k => { const x = D.systemStats[k], p = S.alloc[k] || 0, e = SY.eff(k);
        const bonus = Object.keys(x.per).map(m => (m === 'atkPct' ? 'ATK ×' + (1 + x.per[m] * e).toFixed(3) : m === 'hpPct' ? 'HP ×' + (1 + x.per[m] * e).toFixed(3) : '+' + pct(x.per[m] * e) + ' ' + ({ speedPct: 'speed', playerEvasion: 'evasion', manaPct: 'mana', abilityDmgPct: 'ability dmg', crit: 'crit', windupPct: 'wind-ups' })[m])).join(' · ');
        const btn = (v, l) => '<button class="btn sm" data-action="sysAssign" data-id="' + k + '" data-v="' + v + '"' + (S.points ? '' : ' disabled') + '>' + l + '</button>';
        return '<div class="sys-stat"><span class="sys-k" data-tip="' + esc(x.name + ': ' + x.text) + '">' + x.icon + ' ' + x.short + '</span><b class="mono">' + p + '</b><span class="dim sys-eff">' + bonus + '</span><span class="row" style="gap:4px">' + btn(1, '+1') + btn(5, '+5') + btn('all', 'All') + '</span></div>'; }).join('');
      const status = card('⬛ STATUS', '<dl class="kv"><dt>Name</dt><dd>' + esc(MD.state.player.name || 'Slime') + '</dd><dt>Player Level</dt><dd><b>' + S.level + '</b>' + (S.level >= K.maxLevel ? ' (max)' : '') + '</dd><dt>Job</dt><dd>' + (J ? J.icon + ' ' + esc(J.name) : 'None') + '</dd><dt>Title</dt><dd>' + (T ? '“' + esc(T.title) + '”' : 'None') + '</dd></dl>' +
        (S.level < K.maxLevel ? '<div class="bar-label"><span>XP</span><b class="mono">' + fmt(S.xp) + ' / ' + fmt(need) + '</b></div>' + bar(S.xp, need) : '') +
        '<p class="dim" style="font-size:12.5px">Every enemy defeated gives 1 Player XP, a boss ' + K.xp.boss + (S.job === 'devourer' ? ', every absorption 1' : '') + '. Each level gives ' + K.pointsPerLevel + ' stat points. Points past ~' + K.soft + ' in one stat count for less.</p>' +
        '<div class="row" style="justify-content:space-between;margin:8px 0 4px"><span>Available points: <b class="mono">' + S.points + '</b></span><button class="btn sm ghost" data-action="sysRespec"' + (SY.canRespec() ? '' : ' disabled data-tip="Free once per day' + (SY.spent() ? '; used today' : '') + '"') + '>Reset stats</button></div>' +
        '<div class="sys-stats">' + rows + '</div>');
      // Daily Quests
      const Dq = S.daily, P = S.penalty;
      const qrows = Dq.quests.map(q => { const d = D.systemQuests[q.id], v = Math.min(q.n, SY.progress(q));
        return '<div class="sys-quest"><div class="bar-label"><span>' + d.icon + ' ' + esc(d.name) + '</span><b class="mono">' + fmt(v) + ' / ' + fmt(q.n) + (v >= q.n ? ' ✓' : '') + '</b></div>' + bar(v, q.n) + '</div>'; }).join('');
      const pen = P ? '<div class="sys-penalty"><b>⚠ PENALTY ZONE</b><p>' + (P.active ? 'Survive: <b class="mono">' + MD.fmtTime(Math.max(0, P.left)) + '</b> left. Enemies have +' + Math.round((K.daily.penaltyMult - 1) * 100) + '% HP and attack. Only ordinary zone fights count; a defeat ends it.' :
        'Yesterday\'s Daily Quest was not completed. Survive ' + Math.round(K.daily.penaltySecs / 60) + ' minutes against stronger enemies (+' + Math.round((K.daily.penaltyMult - 1) * 100) + '% HP and attack) to keep your streak of ' + Dq.streak + '. Ignore it until tomorrow and the streak is lost.') + '</p>' +
        (P.active ? '' : '<button class="btn danger sm" data-action="sysPenalty">Enter the Penalty Zone</button>') + '</div>' : '';
      const daily = card('⬛ DAILY QUEST: Preparation to Become Powerful', pen + qrows +
        '<p class="dim" style="font-size:12.5px;margin-top:8px">' + (Dq.done ? '✓ Completed today. New quests tomorrow.' : 'Reward: +' + K.daily.points + ' stat points, a full heal and a System box (≈' + K.daily.box.mins + ' min of Essence income, Realm Fragments, materials)' + (MD.state.sage.research.done.systemInterface ? ', and a free level of Daily Quest: Strength Training' : '') + '.') +
        ' Streak: <b>' + Dq.streak + '</b> · best ' + Dq.best + ' · completed ' + Dq.total + '. Skipping a day opens the Penalty Zone.</p>');
      // Job Change
      let job;
      const jobCard = id => { const x = D.systemJobs[id], open = SY.jobOpen(id), cur = S.job === id;
        return '<div class="item-row' + (cur ? ' active' : '') + '"><div class="body"><div class="nm">' + x.icon + ' ' + esc(x.name) + (cur ? ' <span class="chip">current</span>' : '') + '</div><div class="ds">' + esc(x.text) + (open || cur ? '' : ' <span class="dim">Needs: ' + esc(x.needs) + '</span>') + '</div></div>' +
          (cur ? '' : '<button class="btn sm' + (S.jobReady ? ' primary' : '') + '" data-action="sysJob" data-id="' + id + '"' + (open ? '' : ' disabled') + '>' + (S.jobReady || id === 'monarch' ? 'Choose' : 'Change') + '</button>') + '</div>'; };
      const pick = Object.keys(D.systemJobs).filter(id => !D.systemJobs[id].from || S.job === D.systemJobs[id].from || S.job === id);
      if (S.job || S.jobReady) job = (S.jobReady ? '<p><b>The knight kneels.</b> Choose your job (free).</p>' : '<p class="dim" style="font-size:12.5px">Changing job later costs about an hour of Essence income. The Shadow Monarch is the Necromancer\'s second Job Change (free).</p>') + '<div class="list">' + pick.map(jobCard).join('') + '</div>';
      else if (S.jobQuest) job = '<p>Quest accepted: survive the Hall of Knights (Solo Leveling), then defeat the knight on the throne. Leaving the hall or a defeat starts it over.</p><div class="bar-label"><span>Foes</span><b class="mono">' + Math.min(K.job.kills, S.jobQuest.kills) + ' / ' + K.job.kills + '</b></div>' + bar(S.jobQuest.kills, K.job.kills) +
        '<p class="dim" style="font-size:12.5px">' + (SY.inHall() ? (S.jobQuest.kills >= K.job.kills ? 'Now defeat the knight on the throne.' : 'You are in the hall.') : 'Travel to The Job Change: Hall of Knights to begin.') + '</p><button class="btn sm ghost" data-action="sysJobCancel">Give up the quest</button>';
      else { const lack = SY.jobLack(); job = '<p>At Player Level ' + K.job.level + ', with the Hall of Knights cleared, the System offers the Job Change: survive ' + K.job.kills + ' foes in the hall, then defeat its knight without leaving. Then pick one of three jobs.</p>' +
        (lack.length ? '<p class="dim">Still needed: ' + lack.map(esc).join(', ') + '.</p>' : '') + '<button class="btn primary sm" data-action="sysJobStart"' + (lack.length ? ' disabled' : '') + '>Accept the Job Change quest</button>' +
        '<div class="list" style="margin-top:8px;opacity:.75">' + Object.keys(D.systemJobs).filter(id => !D.systemJobs[id].from).map(id => '<div class="item-row"><div class="body"><div class="nm">' + D.systemJobs[id].icon + ' ' + esc(D.systemJobs[id].name) + '</div><div class="ds">' + esc(D.systemJobs[id].text) + '</div></div></div>').join('') + '</div>'; }
      // Hidden quests and titles
      const H = D.systemHidden, got = Object.keys(H).filter(id => S.hidden[id]);
      const titles = card('⬛ TITLES', '<p class="dim" style="font-size:12.5px">Hidden quests appear only when you clear them. Found ' + got.length + ' / ' + Object.keys(H).length + '. One System title at a time, beside your achievement title.</p>' +
        (got.length ? '<div class="list">' + got.map(id => '<div class="item-row' + (S.title === id ? ' active' : '') + '"><div class="body"><div class="nm">“' + esc(H[id].title) + '”</div><div class="ds">' + esc(H[id].text) + ' <b>' + esc(H[id].eff) + '</b></div></div>' +
          '<button class="btn sm" data-action="sysTitle" data-id="' + (S.title === id ? '' : id) + '">' + (S.title === id ? 'Unequip' : 'Equip') + '</button></div>').join('') + '</div>' : '<p class="muted">No hidden quest cleared yet. The System is watching.</p>'));
      return '<div class="sys-panel">' + status + daily + card('⬛ JOB CHANGE', job) + titles + '</div>';
    }
  };
})(window.MD);

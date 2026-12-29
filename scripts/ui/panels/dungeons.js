/* ui/panels/dungeons.js — the dungeons panel (PANELS.dungeons).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, loreBox, PANELS, MOD_LABELS, modText } = K;

  /* ---------------- Dungeons (roguelike delves) ---------------- */
  const ROOM_ICON = { fight: '⚔', elite: '☠', boss: '★', treasure: '💰', rest: '⛺', event: '❓' };
  const ROOM_NAME = { fight: 'Fight', elite: 'Elite', boss: 'Floor Guardian', treasure: 'Treasure', rest: 'Rest', event: 'Event' };
  PANELS.dungeons = {
    roomCard(r, i) {
      const own = MD.dungeons.lines(r).map(l => '<div class="ds ' + (l.cls || 'dim') + '">' + esc(l.text) + '</div>').join(''), blind = MD.dungeons.sight().blind;
      let body = '';
      if (r.enemy && blind) { // the Elder Scroll is open: what comes is known, what it is called is not
        body = '<div class="ds">❔ ' + esc(blind) + '</div><div class="ds dim">' + (r.type === 'boss' ? 'Loot ×3, +3 Fragments, choose a boon' : r.type === 'elite' ? 'Loot ×2, +1 Fragment, choose a boon' : 'Loot to the satchel') + '</div>';
      } else if (r.enemy) {
        const e = MD.data.enemies[r.enemy], known = MD.sage.analysis(e.id) > 0 || MD.state.stats.killsBy[e.id];
        const o = MD.combat.estimate(e, r.mult, null, { room: r });
        body = '<div class="ds">' + (known ? e.icon + ' ' + esc(e.name) : '❔ Unknown foe') + ' · ' + MD.threat.of(e, r.mult) + '</div>' +
          '<div class="ds ' + (o.win ? (o.margin > 2 ? 'c-good' : '') : 'c-bad') + '">Great Sage: ' + (o.win ? (o.margin > 2 ? 'a safe win' : 'winnable, but it will hurt') : 'you would probably lose') + '</div>' +
          '<div class="ds dim">' + (r.type === 'boss' ? 'Loot ×3, +3 Fragments, choose a boon' : r.type === 'elite' ? 'Loot ×2, +1 Fragment, choose a boon' : 'Loot to the satchel') + '</div>';
      } else if (r.type === 'treasure') body = '<div class="ds">Essence, materials and maybe a Realm Fragment — no fight.</div>';
      else if (r.type === 'rest') body = '<div class="ds">Recover 40% HP and all mana.</div>';
      else if (r.type === 'event') body = '<div class="ds">Something unusual. You choose what to do.</div>';
      return '<div class="card dg-room ' + r.type + '"><div class="row between"><h3>' + ROOM_ICON[r.type] + ' ' + ROOM_NAME[r.type] + '</h3></div>' + body + own +
        '<button class="btn ' + (r.type === 'boss' ? 'primary' : '') + '" data-action="dgChoose" data-i="' + i + '" style="margin-top:8px">Enter</button></div>';
    },
    /** The floors read in advance (run.ahead): what kind of rooms they offer. */
    ahead(run) {
      const fl = Object.keys(run.ahead || {}).map(Number).sort((a, b) => a - b); if (!fl.length) return '';
      return '<p class="dim dg-ahead" style="margin-top:14px">📜 It is written: ' + fl.map(f => '<b>F' + f + '</b> ' + run.ahead[f].map(r => ROOM_ICON[r.type] + ' ' + ROOM_NAME[r.type]).join(', ')).join(' · ') + '</p>';
    },
    build() {
      const st = MD.state, DG = MD.dungeons, R = MD.data.dungeonRules;
      if (DG.active()) {
        const run = DG.run(), d = DG.def(run.id), sa = run.satchel;
        const satchel = '◆ ' + fmt(sa.essence) + ' Essence' + (sa.fragments ? ' · ✦ ' + sa.fragments + ' Fragments' : '') + Object.keys(sa.items).map(k => ' · ' + MD.data.items[k].icon + ' ' + sa.items[k] + ' ' + esc(MD.data.items[k].name)).join('');
        // Boons: stacked counts with what they add in total (e.g. Might ×2 · +40% ATK), plus the run's combined bonus
        const BN = MD.data.boons, bcount = {}; for (const b of run.boons) bcount[b] = (bcount[b] || 0) + 1;
        const bonusText = mods => mods.lootPct != null && Object.keys(mods).length === 1 ? ['+' + MD.fmtPct(mods.lootPct) + ' loot in the satchel'] : Object.keys(mods).map(k => k === 'lootPct' ? '+' + MD.fmtPct(mods[k]) + ' loot in the satchel' : MOD_LABELS[k] ? MOD_LABELS[k](mods[k]) : k);
        const scaled = (b, n) => { const m = {}; for (const k in BN[b].mods) m[k] = BN[b].mods[k] * n; return m; };
        const boons = run.boons.length ? '<div class="boon-list">' + Object.keys(bcount).map(b => '<span class="chip weak boon-chip" title="' + esc(BN[b].text) + ' per boon">' + BN[b].icon + ' ' + esc(BN[b].name) + (bcount[b] > 1 ? ' ×' + bcount[b] : '') + ' · <b>' + esc(bonusText(scaled(b, bcount[b])).join(', ')) + '</b></span>').join(' ') + '</div>' : '<span class="dim">none yet</span>';
        let main;
        if (run.boonChoice) {
          main = '<div class="section-title"><h2>Choose a boon</h2><span class="dim">lasts until the run ends · boons stack</span></div><div class="grid grid-cards">' + run.boonChoice.map(b => {
            const have = bcount[b] || 0;
            return '<div class="card dg-room boon-card"><h3>' + BN[b].icon + ' ' + esc(BN[b].name) + (have ? ' <span class="chip">have ×' + have + '</span>' : '') + '</h3>' +
              '<p class="boon-add">' + esc(bonusText(BN[b].mods).join(', ')) + '</p>' +
              (have ? '<p class="dim" style="margin:0 0 6px;font-size:12.5px">Total after taking it: <b>' + esc(bonusText(scaled(b, have + 1)).join(', ')) + '</b></p>' : '') +
              '<button class="btn primary" data-action="dgBoon" data-id="' + b + '">Take it</button></div>';
          }).join('') + '</div>';
        } else if (run.ask) { // a dungeon's own question (MD.dungeons.own)
          const q = DG.question();
          main = '<div class="section-title"><h2>' + q.icon + ' ' + esc(q.title) + '</h2></div>' + (q.text ? '<p class="muted" style="margin-top:-4px">' + esc(q.text) + '</p>' : '') + '<div class="grid grid-cards">' + q.options.map(o =>
            '<div class="card dg-room boon-card"><h3>' + esc(o.label) + '</h3><p class="boon-add">' + esc(o.text) + '</p><button class="btn primary" data-action="dgAnswer" data-opt="' + esc(o.id) + '">Choose</button></div>').join('') + '</div>';
        } else if (run.event) {
          const ev = MD.data.dungeonEvents[run.event];
          main = '<div class="card"><div class="card-head"><h2>' + ev.icon + ' ' + esc(ev.name) + '</h2></div><p class="muted">' + esc(ev.text) + '</p><div class="row">' + ev.options.map(o => '<button class="btn" data-action="dgEvent" data-opt="' + o.id + '">' + esc(o.label) + '</button>').join('') + '</div></div>';
        } else if (run.room) {
          main = '<div class="card"><p>Fighting <b>' + esc(MD.data.enemies[run.room.enemy].name) + '</b> (' + ROOM_NAME[run.room.type] + ', ' + MD.threat.of(MD.data.enemies[run.room.enemy], run.room.mult) + ').</p><div class="row"><button class="btn primary" data-action="tab" data-tab="combat">Go to combat</button><button class="btn danger" data-action="dgGiveUp">Give up (keep half)</button></div></div>';
        } else {
          main = '<div class="section-title"><h2>Floor ' + run.floor + (DG.isBossFloor(run.floor) ? ' — guardian floor' : '') + '</h2><span class="dim">pick a room · HP does not regenerate between rooms</span></div>' +
            '<div class="grid grid-cards">' + run.choices.map(PANELS.dungeons.roomCard).join('') + '</div>' + PANELS.dungeons.ahead(run) + K.tes.scroll() +
            '<div class="row" style="margin-top:12px"><button class="btn" data-action="dgLeave">Leave with the satchel</button><span class="dim" style="font-size:12.5px">Leaving between rooms keeps everything; dying keeps ' + Math.round(MD.dungeons.deathKeep() * 100) + '%.</span></div>';
        }
        const le = run.lastEvent;
        if (le) main = '<div class="dg-result ' + le.kind + '" role="status"><span class="ic">' + le.icon + '</span><div><b>' + esc(le.name) + '</b><div>' + esc(le.text) + '</div></div></div>' + main;
        return PANELS.ciel('dungeons') + '<div class="card"><div class="card-head"><h2>' + d.icon + ' ' + esc(d.name) + '</h2><span class="kicker">floor ' + run.floor + ' · ' + MD.threat.text(MD.threat.poolEp(DG.pool(run.id), DG.threat(run.id, run.floor)), true) + ' · best ' + (st.dungeons.best[run.id] || 0) + '</span></div>' +
          '<dl class="kv"><dt>HP</dt><dd>' + fmt(Math.max(0, st.player.hp)) + ' / ' + fmt(MD.stats.get().maxHp) + '</dd><dt>Satchel</dt><dd>' + satchel + '</dd><dt>Boons</dt><dd>' + boons + '</dd></dl></div>' + main;
      }
      const cards = Object.keys(MD.data.dungeons).map(id => {
        const d = MD.data.dungeons[id], un = DG.unlocked(id), best = st.dungeons.best[id] || 0, relic = MD.data.equipment[d.relic];
        if (DG.hidden(id)) { const R0 = MD.data.realms[d.realm]; // a secret realm's dungeon stays secret until the realm opens (or you have been inside before)
          return '<div class="card raid-card locked dashed"><div class="card-head"><h2>✧ ???</h2><span class="kicker">hidden dungeon</span></div><p class="muted">A dungeon in a realm you have not found yet.</p>' + (R0.secretHint ? '<p class="dim" style="font-size:12.5px;margin:0">' + esc(R0.secretHint) + '</p>' : '') + '</div>'; }
        const ms = Object.keys(DG.MILESTONES).map(f => { const m = DG.MILESTONES[f], done = st.dungeons.milestones[id + ':' + f]; return '<span class="chip' + (done ? ' weak' : '') + '">' + (done ? '✓ ' : '') + 'F' + f + ': ' + (m.ep ? '+' + m.ep + ' EP' : m.relic ? esc(relic.name) : '+' + m.fragments + ' ✦') + '</span>'; }).join(' ');
        // The deep-floor secret: ??? (with a hint) until claimed
        const secretChip = DG.SECRET_KINDS.map(w => { const sc = d[w]; if (!sc) return ''; return DG.secretClaimed(id, w) ? ' <span class="chip weak secret-chip">✓ F' + sc.floor + ': ' + esc(DG.secretName(sc)) + '</span>' : ' <span class="chip secret-chip" data-tip="' + esc(sc.hint) + '">✧ F' + sc.floor + ': ???</span>'; }).join('');
        const reqs = un ? '' : '<ul class="reqs">' + d.unlock.concat([{ type: 'realm', realm: d.realm }]).map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
        return '<div class="card raid-card' + (un ? '' : ' locked') + '"><div class="card-head"><h2>' + d.icon + ' ' + esc(d.name) + '</h2><span class="kicker">' + esc(MD.data.realms[d.realm].name) + ' · from ' + MD.threat.text(MD.threat.poolEp(DG.pool(id), d.baseMult), true) + ', +' + +((d.growth - 1) * 100).toFixed(1) + '%/floor, half past F' + R.DEEP_FROM + ', a quarter past F' + R.ABYSS_FROM + '</span></div>' +
          reqs + loreBox(d.desc, 'dungeon-' + id) +
          '<div style="margin:6px 0">' + ms + secretChip + '</div>' +
          '<div class="dim" style="font-size:12px">Floor 10 relic (dungeon-exclusive): <b>' + esc(relic.name) + '</b> — ' + esc(modText(relic.mods).join(', ')) + '. Guardian floors past 10 have a ' + Math.round(R.RELIC_REPEAT_CHANCE * 100) + '% chance to drop it again (better quality kept).</div>' +
          '<div class="row between" style="margin-top:10px"><span class="dim">Deepest floor: ' + best + ' · runs: ' + fmt(st.dungeons.runsBy[id] || 0) + '</span><button class="btn primary" data-action="dgEnter" data-id="' + id + '" data-can="dgEnter:' + id + '">' + (st.realm.current === d.realm ? 'Enter' : 'Travel & enter') + '</button></div></div>';
      }).join('');
      return PANELS.ciel('dungeons') + '<div class="section-title"><h2>Dungeons</h2><span class="dim">roguelike delves · choose rooms, collect boons, push deeper · active play only</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:-4px">Every floor offers 2–3 rooms; every ' + R.BOSS_EVERY + 'th floor is a guardian. Loot gathers in your satchel: leave between rooms to keep it all, or die and keep half. HP carries from room to room. Kills still give their normal Essence, XP, analysis and absorption.</p>' +
        '<div class="grid grid-2">' + cards + '</div>' + (st.dungeons.runs ? '<p class="dim" style="font-size:12.5px;margin-top:8px">' + fmt(st.dungeons.runs) + ' dungeon runs in total' + (Object.values(st.dungeons.runsBy).reduce((a, b) => a + b, 0) < st.dungeons.runs ? ' (runs before v1.98.0 were not counted per dungeon)' : '') + '.</p>' : '');
    }
  };
})(window.MD);

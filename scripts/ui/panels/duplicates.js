/* ui/panels/duplicates.js — the duplicates panel (PANELS.duplicates).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, itemList } = K;

  PANELS.duplicates = {
    build() {
      const X = MD.expeditions, st = MD.state;
      if (!X.unlocked()) return '<div class="card future-panel"><div class="card-head"><h2>Duplicates</h2><span class="chip">Locked</span></div><p class="muted">Research <b>Body Double</b> (Great Sage, needs the Demon Slime evolution) to split off copies of yourself and send them to farm zones you have cleared — even while you are away.</p></div>';
      const pw = X.power(), slots = X.slots();
      const active = slots.map((x, i) => {
        const xi = X.idx(x), z = MD.data.realms[x.realm].zones[xi], h = X.hunt(x), o = X.odds(x.realm, xi, h);
        return '<div class="item-row active"><div class="ic">⧉</div><div class="body"><div class="nm">' + esc(z.name) + ' <span class="dim">· ' + esc(MD.data.realms[x.realm].name) + '</span></div><div class="ds">≈ ' + fmt(o.rates.essence * 3600) + ' Essence/h · ' + fmt(o.rates.encountersPerSec * 3600 * (1 - o.lossShare)) + ' fights/h · earned ' + fmt(x.earned.essence) + ' so far · ' + x.earned.kills + ' kills' +
          (o.lossShare > 0 ? ' · <span class="c-bad">at risk (' + MD.fmtPct(o.lossShare) + ' of fights unwinnable)</span>' : '') + '</div>' +
          '<div class="ds dup-mats"><span class="dim">Materials farmed:</span> ' + (itemList(x.earned.items) || '<span class="dim">none yet</span>') + '</div>' +
          '<div class="ds dup-mats"><span class="dim">' + (isFinite(X.lifetime(x.realm, xi, h)) ? 'Expected while it lasts (~' + MD.fmtTime(X.lifetime(x.realm, xi, h)) + ' on average):' : 'Expected:') + '</span> ' + (itemList(X.materialRates(x.realm, xi, h), true) || '<span class="dim">' + (st.predator.autoAbsorb ? 'nothing absorbable here' : 'turn on auto-absorb to collect materials') + '</span>') + '</div>' +
          '</div><div class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">' + (MD.sage.has('scentTracking') ? '<button class="btn sm ghost" data-action="dupHuntPick" data-i="' + i + '" data-tip="Give this duplicate a hunt target (Scent Tracking)">🎯 ' + (h ? esc(MD.data.enemies[h].name) : 'Hunt') + '</button>' : '') + '<button class="btn sm ghost" data-action="recallDup" data-i="' + i + '">Recall</button></div></div>';
      }).join('') || '<p class="muted">No duplicates deployed.</p>';
      const targets = MD.realms.list().filter(r => r.implemented && MD.realms.unlocked(r.id)).map(r => {
        let n = 0, safe = 0;
        const rows = r.zones.map((z, i) => {
          if (!MD.combat.zoneClearedIn(r.id, i)) return '';
          const o = X.odds(r.id, i), c = X.deployCost(r.id, i), busy = slots.some(x => x.realm === r.id && x.zone === z.id), l = itemList(X.materialRates(r.id, i), true), lt = X.lifetime(r.id, i);
          n++; if (!(o.lossShare > 0)) safe++;
          return '<div class="dup-zone' + (busy ? ' busy' : '') + (o.lossShare > 0 ? ' risky' : '') + '"><div class="row between"><b class="nm">' + esc(z.name) + '</b><span class="chip" data-tip="Zone level ×' + z.mult + '">' + MD.threat.zone(z, 'bare') + '</span></div>' +
            '<div class="ds">◆ ' + fmt(o.rates.essence * 3600) + '/h · ' + z.pool.map(p => MD.data.enemies[p.enemy].icon).join('') + ' · ' + (o.lossShare > 0 ? '<span class="c-bad" data-tip="Great Sage: ' + MD.fmtPct(o.lossShare) + ' of fights here would destroy a duplicate' + (isFinite(lt) ? ' (it lasts ~' + MD.fmtTime(lt) + ')' : '') + '.">⚠ ' + MD.fmtPct(o.lossShare) + ' risk</span>' : '<span class="c-good">safe</span>') + '</div>' +
            (l ? '<div class="ds dup-mats">' + l + '</div>' : '') +
            (busy ? '<span class="chip weak">Deployed</span>' : '<button class="btn sm" data-action="deployDup" data-realm="' + r.id + '" data-zone="' + i + '" data-can="deploy:' + r.id + '|' + i + '">Deploy · ◆ ' + fmt(c.essence) + ' · ' + c.mana + ' MP</button>') + '</div>';
        }).join('');
        return rows ? '<details class="rgroup"' + (safe || r.id === st.realm.current || slots.some(x => x.realm === r.id) ? ' open' : '') + ' data-dk="dup-' + r.id + '"><summary><span>' + esc(r.name) + '</span><span class="dim">' + n + ' cleared zone' + (n > 1 ? 's' : '') + ' · ' + safe + ' safe</span></summary><div class="dup-grid">' + rows + '</div></details>' : '';
      }).join('') || '<p class="muted">Clear a zone first; duplicates only go where you have already won.</p>';
      return '<div class="card"><div class="card-head"><h2>Duplicates</h2><span class="kicker">' + slots.length + '/' + X.slotCount() + ' deployed · ' + MD.fmtPct(pw) + ' of your power</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0 0 6px">Duplicates farm Essence, materials and analysis, absorb on your behalf (counts toward decoding) and keep working offline. They never fight bosses or raids. Duplicate mastery, research and species raise their power.</p>' +
        '<p class="dim" style="font-size:12px;margin:0 0 8px">Slots: ' + X.slotSources().map(x => '<span class="' + (x.ok ? 'c-good' : '') + '">' + (x.ok ? '✓ ' : '○ ') + esc(x.text) + '</span>').join(' · ') + '</p>' +
        '<div class="list cols-2">' + active + '</div></div>' +
        '<div class="section-title" style="margin-top:14px"><h2>Send a duplicate</h2><span class="dim">realms with a safe zone, your current realm and deployed realms start open · click to fold</span></div>' + targets;
    }
  };
})(window.MD);

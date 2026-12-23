/* ui/panels/upgrades.js — the upgrades panel (PANELS.upgrades).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, STAT_LABELS, toggle, U, MOD_LABELS } = K;

  /* ---------------- Upgrades ---------------- */
  PANELS.upgrades = {
    row(id, realmLabel) {
      const u = MD.data.upgrades[id], lvl = MD.resources.upgradeLevel(id), maxed = MD.resources.upgradeMaxed(id);
      const effOf = P => Object.keys(P).map(k => STAT_LABELS[k] ? STAT_LABELS[k](P[k]) : MOD_LABELS[k] ? MOD_LABELS[k](P[k]) : k).join(', ');
      const B = u.beyond, inB = B && lvl >= B.from, eff = effOf(inB ? B.perLevel : u.perLevel); // a later tier (e.g. Stomach Expansion's Bottomless levels) has its own effect
      const tierNote = !B ? '' : inB ? ' <span class="dim">(' + esc(B.name) + ': Lv ' + (B.from + 1) + (u.maxLevel ? '–' + u.maxLevel : '+') + '; the first ' + B.from + ' levels gave ' + esc(effOf(u.perLevel)) + ' each)</span>' : ' <span class="dim">Lv ' + (B.from + 1) + (u.maxLevel ? '–' + u.maxLevel : '+') + ' (' + esc(B.name) + '): ' + esc(effOf(B.perLevel)) + ' each.</span>';
      const cost = MD.resources.upgradeCost(id), it = u.cost.item ? MD.data.items[u.cost.item] : null;
      const costLabel = it ? it.icon + ' ' + fmt(cost) + ' ' + it.name : '◆ ' + fmt(cost);
      const have = it ? ' <span class="dim">(have ' + fmt(MD.resources.itemCount(u.cost.item)) + ')</span>' : '';
      const ms = !u.cost.item && !u.maxLevel;
      const msText = ms ? ' <span class="dim">Effect ×' + MD.stats.milestoneMult(lvl).toFixed(2) + (MD.stats.nextMilestone(lvl) ? ' · next ×' + MD.stats.MILESTONE_MULT + ' at Lv ' + MD.stats.nextMilestone(lvl) : '') + '</span>' : '';
      const auto = ms && MD.automation.canAutoBuy() ? '<div style="margin-top:4px">' + toggle(MD.state.automation.autoBuy[id], 'toggleAutoBuy', 'Auto-buy', 'data-id="' + id + '"') + '</div>' : '';
      const left = u.maxLevel ? u.maxLevel - lvl : Infinity;
      const bulk = n => { const b = MD.resources.upgradeBulk(id, n); return n === Infinity ? 'Buys every level you can afford now: ' + b.afford + ' (' + (it ? fmt(b.total) + ' ' + it.name : '◆ ' + fmt(b.total)) + ')' : 'Buys up to ' + n + ' levels. All ' + Math.min(n, left) + ' cost ' + (it ? fmt(b.total) + ' ' + it.name : '◆ ' + fmt(b.total)) + '; you can afford ' + b.afford + ' now.'; };
      const multi = [10, 100].filter(n => left > n).map(n => '<button class="btn sm ghost" data-action="buyUpgradeN" data-id="' + id + '" data-n="' + n + '" data-can="upgrade:' + id + '" data-tip="' + esc(bulk(n)) + '">×' + n + '</button>').join('') +
        '<button class="btn sm ghost" data-action="buyUpgradeN" data-id="' + id + '" data-n="max" data-can="upgrade:' + id + '" data-tip="' + esc(bulk(Infinity)) + '">Max</button>';
      return '<div class="item-row up-row"><div class="body">' + (realmLabel ? '<div class="kicker up-realm">' + esc(realmLabel) + '</div>' : '') + '<div class="nm">' + esc(u.name) + ' <span class="lv">Lv ' + lvl + (u.maxLevel ? '/' + u.maxLevel : '') + '</span></div>' +
        '<div class="ds">' + esc(u.desc) + ' <b>Per level:</b> ' + esc(eff) + '.' + tierNote + have + msText + '</div>' + auto + '</div>' +
        (maxed ? '<span class="chip">Maxed</span>' : '<div class="up-buy"><button class="btn" data-action="buyUpgrade" data-id="' + id + '" data-can="upgrade:' + id + '"><span class="cost ' + (it ? '' : 'c-essence') + '">' + costLabel + '</span></button><div class="up-bulk">' + multi + '</div></div>') + '</div>';
    },
    build() {
      const ids = Object.keys(MD.data.upgrades), U2 = MD.data.upgrades, V = U.upView;
      const ess = ids.filter(id => U2[id].group === 'essence'), mats = ids.filter(id => U2[id].group === 'material');
      const ready = list => list.filter(id => MD.resources.upgradeVisible(id) && MD.resources.canBuyUpgrade(id)).length;
      const nE = ready(ess), nM = ready(mats);
      const tabs = '<div class="subtabs">' + [['essence', '◆ Essence Upgrades', nE], ['material', '◈ Material Upgrades', nM]].map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="upView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="badge-dot" title="' + t[2] + ' affordable"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'essence') return tabs + '<div class="section-title"><h2>Essence Upgrades</h2><span class="dim">effects ×' + MD.stats.MILESTONE_MULT + ' at Lv 10, 25, 50, 100…</span></div><div class="list cols-3 up-grid">' + ess.map(id => PANELS.upgrades.row(id)).join('') + '</div>';
      const groups = [['jura', mats.filter(id => !U2[id].realm || U2[id].realm === 'jura')]].concat(MD.data.realmOrder.filter(r => r !== 'jura' && !(MD.data.realms[r].secret && !MD.realms.unlocked(r))).map(r => [r, mats.filter(id => U2[id].realm === r)]));
      const shown = groups.filter(g => g[1].length), F = shown.some(g => g[0] === U.upRealm) ? U.upRealm : 'all';
      const chips = '<div class="filter-row"><button class="chip-btn' + (F === 'all' ? ' on' : '') + '" data-action="upRealm" data-v="all">All</button>' + shown.map(([r, rs]) => { const n = ready(rs);
        return '<button class="chip-btn' + (F === r ? ' on' : '') + '" data-action="upRealm" data-v="' + r + '">' + esc(MD.data.realms[r].name) + ' <span class="dim">' + rs.filter(MD.resources.upgradeVisible).length + '/' + rs.length + '</span>' + (n ? ' <span class="badge-dot" title="' + n + ' affordable"></span>' : '') + '</button>'; }).join('') + '</div>';
      const cards = shown.filter(g => F === 'all' || g[0] === F).map(([r, rs]) => { const vis = rs.filter(MD.resources.upgradeVisible), hid = rs.length - vis.length;
        return vis.map(id => PANELS.upgrades.row(id, F === 'all' ? MD.data.realms[r].name : '')).join('') + (hid ? '<div class="item-row dashed up-hidden"><div class="body"><div class="nm dim">' + esc(MD.data.realms[r].name) + ' · ' + hid + ' more</div><div class="ds dim">Appear' + (hid > 1 ? '' : 's') + ' when you first bring home ' + (hid > 1 ? 'their materials' : 'its material') + '.</div></div></div>' : ''); }).join('');
      return tabs + '<div class="section-title"><h2>Material Upgrades</h2><span class="dim">materials come only from Predator · every realm\'s upgrades carry a piece of its rules into every world</span></div>' + chips + '<div class="list cols-3 up-grid mat-up">' + cards + '</div>';
    },
    // Costs and item counts change through events (upgrade:bought, items:changed); affordability via data-can.
  };
})(window.MD);

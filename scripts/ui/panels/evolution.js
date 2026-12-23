/* ui/panels/evolution.js — the evolution panel (PANELS.evolution).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle } = K;

  /* ---------------- Evolution ---------------- */
  function reqList(reqs) {
    return '<ul class="reqs">' + reqs.map(r => {
      const c = MD.evolution.check(r);
      return '<li class="' + (c.ok ? 'ok' : c.locked ? 'locked' : '') + '">' + (c.ok ? '✓' : c.locked ? '🔒' : '✗') + ' ' + esc(c.text) + (c.have != null && !c.ok ? ' <span class="dim">(' + fmt(c.have) + ')</span>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function chain(list, cur) {
    return '<div class="chain">' + list.map((t, i) => '<span class="chain-step' + (i === cur ? ' cur' : i < cur ? ' past' : '') + '">' + esc(t.name) + '</span>').join('<span class="chain-arrow">→</span>') + '</div>';
  }
  PANELS.evolution = {
    /** Attuned Paths: which archetypes are active (v1.75.0). */
    pathCard() {
      const E = MD.evolution, P = E.paths(), A = MD.data.archetypes, C = MD.data.archetypeConfig;
      const nm = k => k ? '<b style="color:' + A[k].color + '">' + esc(A[k].name) + '</b>' : '<span class="dim">— none —</span>';
      return '<div class="card path-card"><div class="card-head"><h2>Attuned Paths</h2><span class="kicker">' + esc(E.title()) + '</span></div>' +
        '<div class="path-slots"><div><span class="kicker">★ Primary</span><div>' + nm(P.primary) + '</div><div class="dim" style="font-size:12px">every node you own, its keystone and its ranks</div></div>' +
        '<div><span class="kicker">☆ Secondary</span><div>' + nm(P.secondary) + '</div><div class="dim" style="font-size:12px">its first ' + C.secondaryNodes + ' nodes at ' + Math.round(C.secondaryPower * 100) + '%</div></div></div>' +
        (E.reattuning() ? '<div class="event-strip" role="note">🔄 <b>Re-attuning</b> — archetype effects at ' + Math.round(C.reattunePower * 100) + '% for <span class="mono" data-until="' + P.until + '"></span></div>' : '') +
        '<p class="muted" style="font-size:13px;margin-bottom:0">Nodes you own stay owned, but only your two paths apply; the others rest. Filling an empty path is free; changing one re-attunes you for ' + C.reattuneMin + ' minutes. Mastered archetypes earn ranks on the primary path.</p></div>';
    },
    build() {
      const E = MD.evolution, st = MD.state, src = MD.data.epSources;
      const sp = E.nextSpecies();
      const speciesCard = '<div class="card"><div class="card-head"><h2>Species</h2><span class="kicker">' + esc(E.species().name) + '</span></div>' +
        chain(MD.data.species, E.ev().species) +
        '<p class="muted" style="margin-top:8px">' + esc(E.species().desc) + '</p>' +
        (sp ? '<div class="next"><div class="kicker">Next: ' + esc(sp.name) + ' · ' + sp.cost + ' EP</div><p class="muted" style="margin:4px 0">' + esc(sp.desc) + '</p>' +
          (sp.unlocks ? '<ul class="fx">' + sp.unlocks.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + reqList(sp.req) +
          '<button class="btn primary" data-action="evolveSpecies" data-can="species">Evolve · ' + sp.cost + ' EP</button></div>' : '<p class="c-good">Final form reached.</p>') + '</div>';
      const uniq = ['greatSage', 'predator'].map(sk => {
        const list = MD.data.uniques[sk], cur = E.tier(sk), n = E.nextUnique(sk);
        return '<div class="card"><div class="card-head"><h2>' + esc(E.uniqueName(sk)) + '</h2><span class="kicker">' + esc(list[cur].title) + '</span></div>' +
          chain(list, cur) +
          '<ul class="fx" style="margin-top:8px">' + list[cur].effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
          (n ? '<div class="next"><div class="kicker">Next: ' + esc(n.name) + ' · ' + n.cost + ' EP</div><p class="sage-voice" style="margin:4px 0">' + esc(n.title) + '</p><ul class="fx">' + n.effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' + reqList(n.req) +
            '<button class="btn primary" data-action="evolveUnique" data-skill="' + sk + '" data-can="unique:' + sk + '">Evolve · ' + n.cost + ' EP</button></div>' : '<p class="c-good">Final form reached.</p>') + '</div>';
      }).join('');
      const tracks = Object.keys(MD.data.archetypes).map(k => {
        const a = MD.data.archetypes[k], have = E.nodes(k), att = E.attunement(k), next = a.thresholds[Math.min(have, 4)];
        const nodes = a.nodes.map((nd, i) => {
          const ns = E.nodeStatus(k, i);
          const pw = ns.state === 'owned' ? E.nodePower(k, i) : 1, tag = ns.state !== 'owned' ? '' : pw === 0 ? ' <span class="chip">dormant</span>' : pw < 1 ? ' <span class="chip">×' + pw + '</span>' : '';
          return '<li class="node ' + ns.state + (ns.state === 'owned' && pw === 0 ? ' dormant' : '') + '"><span class="dot"></span><div><b>' + esc(nd.name) + '</b>' + (i === 4 ? ' <span class="dim">keystone</span>' : '') + tag + ' <span class="dim">· ' + nd.cost + ' EP</span><div class="ds">' + esc(nd.text) + '</div>' +
            (ns.state !== 'owned' && ns.state !== 'ready' && ns.state !== 'later' ? '<div class="dim" style="font-size:12px">' + esc(ns.why) + '</div>' : '') + '</div></li>';
        }).join('');
        const st0 = E.nodeStatus(k, have), path = E.pathOf(k), rk = E.rank(k), rs = E.rankStatus(k);
        const pathBtns = '<div class="row" style="margin:6px 0">' + (path === 'primary' ? '<span class="chip weak">★ Primary path</span>' : '<button class="btn sm" data-action="setPath" data-slot="primary" data-track="' + k + '">Make primary</button>') +
          (path === 'secondary' ? '<span class="chip">☆ Secondary path</span>' : '<button class="btn sm" data-action="setPath" data-slot="secondary" data-track="' + k + '">Make secondary</button>') + '</div>';
        const ranks = have >= 5 ? '<div class="bar-label" style="margin-top:6px"><span>Rank ' + rk + ' / ' + MD.data.archetypeConfig.rankMax + (rk ? ' · ' + esc(a.rankText) + ' each' + (path === 'primary' ? '' : ' (primary only)') : '') + '</span>' +
          (rs.state === 'maxed' ? '<b>max</b>' : '<b class="nowrap">' + fmt(att) + ' / ' + fmt(E.rankNeed(k, rk + 1)) + '</b>') + '</div>' +
          (rs.state === 'maxed' ? '' : '<button class="btn sm" data-action="buyRank" data-track="' + k + '" data-can="rank:' + k + '">Rank ' + (rk + 1) + ' · ' + E.rankCost(rk + 1) + ' EP</button>') : '';
        return '<div class="card arch' + (path ? ' on-path' : ' dormant-arch') + '" style="--arch:' + a.color + '"><div class="card-head"><h2>' + esc(a.name) + '</h2><span class="kicker">' + have + '/5' + (rk ? ' · R' + rk : '') + '</span></div>' +
          pathBtns +
          '<p class="muted" style="font-size:13px">' + esc(a.desc) + '</p>' +
          '<div class="bar-label"><span>Attunement: ' + esc(a.attune.label) + '</span><b class="nowrap">' + fmt(att) + (have < 5 ? (att >= next ? ' ✓' : ' / ' + fmt(next)) : '') + '</b></div><div class="bar"><i style="width:' + (have >= 5 ? 100 : Math.min(100, 100 * att / next)).toFixed(0) + '%;background:' + a.color + '"></i></div>' +
          '<ul class="nodes">' + nodes + '</ul>' +
          '<div class="row">' + (have < 5 ? '<button class="btn" data-action="buyNode" data-track="' + k + '" data-can="node:' + k + '">Gain ' + esc(a.nodes[have].name) + ' · ' + a.nodes[have].cost + ' EP</button>' : '<span class="chip weak">Mastered</span>') +
          (have ? '<button class="btn sm danger" data-action="respecTrack" data-track="' + k + '" data-can="respec:' + k + '">Respec · ◆ ' + fmt(E.respecCost()) + '</button>' : '') + '</div>' + ranks + '</div>';
      }).join('');
      return '<div class="grid grid-2">' +
        '<div class="card ep-card"><div class="card-head"><h2>Evolution Points</h2><span class="kicker">Archetype: ' + esc(E.title()) + '</span></div>' +
        '<div class="ep-big">' + fmt(E.ep()) + ' <span>EP</span></div>' +
        '<p class="muted" style="font-size:13px">Every point is a choice: species, unique skills, archetype nodes and ability branches all compete for the same EP. Respecs refund EP but cost Essence.</p>' +
        '<details data-dk="ep-src"><summary>How to earn EP</summary><ul class="fx"><li>Clear a zone: ' + src.zoneClear + ' EP</li><li>Defeat a boss: ' + Object.keys(src.boss).map(b => { const r = MD.statistics.enemyRealm(b); return (r && MD.realms.secretHidden(r) ? '???' : MD.data.enemies[b].name) + ' ' + src.boss[b]; }).join(', ') + ' EP</li>' +
        '<li>Every ' + src.levelEvery + ' player levels: 1 EP</li><li>Every ' + src.predatorEvery + ' Predator levels: 1 EP</li><li>Every ' + src.sageEvery + ' Great Sage levels: 1 EP</li>' +
        '<li>An ability reaching mastery ' + src.masteryAt.join(' / ') + ': 1 EP</li><li>Discovering a synergy: ' + src.synergy + ' EP</li></ul></details></div>' +
        speciesCard + '</div>' +
        '<div class="section-title"><h2>Unique Skills</h2><span class="dim">Great Sage → Raphael → Ciel · Predator → Gluttony → Beelzebuth → Azathoth</span></div><div class="grid grid-2">' + uniq + '</div>' +
        '<div class="section-title"><h2>Archetypes</h2><span class="dim">nodes 4–5 need Demon Slime · attunement grows from how you play</span></div>' + PANELS.evolution.pathCard() + '<div class="grid grid-cards">' + tracks + '</div>' +
        '<p class="dim" style="margin-top:14px;font-size:12.5px">Ability evolution branches are chosen on each ability card in the Abilities tab.' +
        (E.raphael() ? '</p><div style="margin-top:8px">' + toggle(MD.state.automation.autoModes, 'toggleAutoModes', 'Raphael switches ability modes per enemy') + '</div>' : '</p>');
    }
  };
})(window.MD);

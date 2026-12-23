/* ui/panels/research.js — the research panel (PANELS.research).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { bar, esc, fmt, PANELS, setText, setW, U, jitMark, costText, modText } = K;

  /* ---------------- Research (Great Sage) ---------------- */
  PANELS.sage = {
    tabs() {
      const TE = MD.tech, n = Object.keys(MD.data.techNodes).filter(TE.done).length, ready = TE.unlocked() && Object.keys(MD.data.techNodes).some(TE.canStart);
      return '<div class="subtabs">' + [['sage', '◉ ' + esc(MD.evolution.uniqueName('greatSage')) + '\'s Research', ''], ['tech', '⚙ Technology', n + '/' + Object.keys(MD.data.techNodes).length]].map(t =>
        '<button class="subtab' + ((U.resView || 'sage') === t[0] ? ' on' : '') + '" data-action="resView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="dim">' + t[2] + '</span>' : '') + (t[0] === 'tech' && ready ? ' <span class="badge-dot" title="A project can start"></span>' : '') + '</button>').join('') + '</div>';
    },
    tech() {
      const TE = MD.tech, N = MD.data.techNodes, cfg = MD.data.techConfig, st = MD.state.tech;
      const head = '<div class="section-title"><h2>⚙ Technology</h2><span class="dim">Kaijin, Vester and the dwarves combine what you bring home from different worlds · real time, offline too</span></div>';
      if (!TE.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Reach a second realm and build the <b>Research Institute</b> in Tempest. Its dwarves want to know what happens when you mix magic ore with steel from another world.</p></div>';
      const outText = o => [o.item ? '◈ material: ' + MD.data.items[o.item].name : '', o.recipe ? '⚒ recipe: ' + MD.data.equipment[MD.data.recipes[o.recipe].out.equip].name : '', o.ability ? '✦ skill: ' + MD.data.abilities[o.ability].name : '', o.mods ? '★ permanent: ' + modText(o.mods).join(', ') : ''].filter(Boolean).join(' · ');
      const card = id => { const n = N[id], sti = TE.state(id), a = TE.active(id);
        if (TE.spoiler(id)) return '<div class="tech-node locked"><div class="row between"><b>✧ ???</b><span class="chip">🔒</span></div><div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + n.realms.map(r => '<span class="chip' + (MD.realms.unlocked(r) ? '' : ' bad') + '">' + esc(MD.realms.secretHidden(r) ? '???' : MD.data.realms[r].name) + '</span>').join(' ') + '</div><div class="ds dim">The dwarves need something from a world you have not found yet.</div></div>';
        const realms = n.realms.map(r => '<span class="chip' + (MD.realms.unlocked(r) ? '' : ' bad') + '">' + esc(MD.realms.unlocked(r) || !MD.data.realms[r].secret ? MD.data.realms[r].name : '???') + '</span>').join(' ');
        const req = n.req.length ? '<div class="ds">Needs: ' + n.req.map(q => '<span class="' + (TE.done(q) ? 'c-good' : 'c-warn') + '">' + esc(TE.spoiler(q) ? '???' : N[q].name) + '</span>').join(', ') + '</div>' : '';
        const act = sti === 'done' ? '<span class="chip weak">✓ Done</span>' : a ? '<span class="chip">⏳ <span class="mono" data-until="' + a.end + '">' + MD.fmtTime(Math.max(0, a.end - Date.now()) / 1000) + '</span></span>'
          : '<button class="btn sm' + (sti === 'available' ? ' primary' : '') + '" data-action="techStart" data-id="' + id + '" data-can="tech:' + id + '">Build · ' + MD.fmtTime(TE.minutes(id) * 60) + jitMark('tech', id, TE.canStart(id)) + '</button>';
        return '<div class="tech-node ' + sti + '"><div class="row between"><b>' + n.icon + ' ' + esc(n.name) + '</b>' + act + '</div><div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + realms + '</div>' +
          '<div class="ds">' + esc(n.desc) + '</div><div class="ds c-accent">' + esc(outText(n.out)) + '</div>' + req + (sti === 'done' ? '' : '<div class="ds dim">' + costText(n.cost) + '</div>') + '</div>'; };
      const tiers = [1, 2, 3, 4].map(t => { const ids = Object.keys(N).filter(id => N[id].tier === t);
        return '<div class="tech-tier"><div class="kicker">Tier ' + t + '</div>' + ids.map(card).join('') + '</div>'; }).join('');
      return head + '<p class="dim" style="font-size:12.5px;margin:-4px 0 10px">Workshops: ' + st.active.length + '/' + TE.slots() + ' (a second one at Research Institute level ' + cfg.slotAt + ') · −' + Math.round(cfg.speedPerLevel * 100) + '% time per Institute level (now Lv ' + TE.level() + '). Materials made here are crafted in Gear &amp; Crafting. Finished technology is kept through reincarnation.</p><div class="tech-tiers">' + tiers + '</div>';
    },
    build() {
      if ((U.resView || 'sage') === 'tech') return PANELS.sage.tabs() + PANELS.sage.tech();
      return PANELS.sage.tabs() + PANELS.sage.buildSage();
    },
    buildSage() {
      const st = MD.state, sg = st.sage, R = sg.research, name = MD.evolution.uniqueName('greatSage');
      const row = id => {
        const r = MD.data.research[id], state = MD.sage.researchState(id), lvl = MD.sage.rlevel(id);
        if (MD.sage.spoiler(id)) return '<div class="item-row"><div class="body"><div class="nm">✧ ???</div><div class="ds dim">Research about a world Great Sage has not seen yet.</div></div><span class="chip">🔒</span></div>';
        const right = PANELS.sage.action(id);
        return '<div class="item-row ' + (state === 'done' ? 'done' : state === 'active' || state === 'queued' ? 'active' : '') + '"><div class="body"><div class="nm">' + esc(r.name) + (r.repeatable ? ' <span class="lv">Lv ' + lvl + '</span>' : '') + '</div><div class="ds">' + esc(r.desc) + '</div></div>' + right + '</div>';
      };
      const groups = [['core', 'Core'], ['advanced', 'Advanced'], ['duplicate', 'Duplicate'], ['veldora', 'The Sealed Storm Dragon'], ['realm', 'Realm research'], ['dungeon', 'Dungeons'], ['raid', 'Raids'], ['tower', 'Infinite Tower'], ['repeat', 'Repeatable']];
      // Filter chips: what to list. Groups are collapsible; a group with nothing matching the filter is left out.
      const BUCKET = { available: 'available', active: 'progress', queued: 'progress', done: 'done', lockedSage: 'locked', lockedReq: 'locked', lockedNeeds: 'locked' };
      const F = U.rf, allIds = Object.keys(MD.data.research), cnt = { available: 0, progress: 0, locked: 0, done: 0, all: allIds.length };
      for (const id of allIds) cnt[BUCKET[MD.sage.researchState(id)]]++;
      const fchips = '<div class="filter-row" role="group" aria-label="Show research">' + [['available', 'Available'], ['progress', 'In progress'], ['locked', 'Locked'], ['done', 'Completed'], ['all', 'All']].map(([v, t]) =>
        '<button class="chip-btn' + (F === v ? ' on' : '') + '" data-action="resFilter" data-v="' + v + '" aria-pressed="' + (F === v) + '">' + t + ' <span class="n">' + cnt[v] + '</span></button>').join('') + '</div>';
      const rs = groups.map(([g, title]) => {
        const ids = allIds.filter(id => (MD.data.research[id].group || 'core') === g);
        const doneN = ids.filter(id => R.done[id]).length;
        const show = ids.filter(id => F === 'all' || BUCKET[MD.sage.researchState(id)] === F);
        if (!show.length) return '';
        // The sealed dragon stays a mystery until its first seal can be studied
        const hidden = g === 'veldora' && !R.done.seal1 && !ids.some(id => ['available', 'active', 'queued'].indexOf(MD.sage.researchState(id)) >= 0);
        const avail = ids.filter(id => MD.sage.researchState(id) === 'available').length;
        return '<details class="rgroup" data-dk="rg-' + g + '" open><summary><span>' + title + '</span><span class="dim">' + (g === 'repeat' ? 'never runs out' : doneN + '/' + ids.length + ' complete') + (avail ? ' · <b class="c-research">' + avail + ' available</b>' : '') + '</span></summary>' +
          (hidden ? '<p class="dim" style="margin:4px 0 8px">Something vast is sealed in the cave where you were born. Explore and analyse to learn more.</p>' : '<div class="list cols-2">' + show.map(row).join('') + '</div>') + '</details>';
      }).join('') || '<p class="muted">Nothing here. ' + (F === 'available' ? 'Everything you can research right now is running, queued or done — check <b>Locked</b> for what comes next.' : '') + '</p>';
      const seen = Object.keys(MD.data.enemies).filter(id => st.sage.analysis[id] > 0 || st.stats.killsBy[id]);
      const best = seen.map(id => {
        const e = MD.data.enemies[id], a = MD.sage.analysis(id), t = MD.sage.tier(id);
        return '<tr><td>' + e.icon + ' ' + esc(e.name) + (e.boss ? ' ★' : '') + '</td><td style="min-width:120px"><div class="bar research"><i style="width:' + a.toFixed(0) + '%"></i></div></td><td class="r mono">' + a.toFixed(0) + '%</td>' +
          '<td>' + MD.sage.TIER_TEXT[t] + '</td><td class="r mono">' + fmt(st.stats.killsBy[id] || 0) + '</td><td class="r mono">' + fmt(st.predator.absorbed[id] || 0) + '</td></tr>';
      }).join('');
      const slots = [];
      for (let i = 0; i < MD.sage.slotCount(); i++) {
        const act = R.slots[i];
        slots.push(act ? '<div style="margin-bottom:10px"><div class="bar-label"><span>' + esc(MD.data.research[act.id].name) + '</span><b data-k="rtime' + i + '"></b></div>' + bar('research thick', 'rbar' + i) +
          '<div style="margin-top:6px"><button class="btn sm danger" data-action="cancelResearch" data-id="' + act.id + '">Cancel (50% refund)</button></div></div>'
          : '<p class="muted" style="margin:0 0 10px">Slot ' + (i + 1) + ' idle.</p>');
      }
      const queue = MD.sage.queueMax() ? '<div class="kicker" style="margin-top:6px">Queue ' + R.queue.length + '/' + MD.sage.queueMax() + '</div>' + (R.queue.length ? '<ol style="margin:4px 0 0;padding-left:20px">' + R.queue.map(id => '<li>' + esc(MD.data.research[id].name) + '</li>').join('') + '</ol>' : '<p class="dim" style="margin:4px 0 0">Empty. Starting research while busy adds it here.</p>') : '';
      return '<div class="stack"><div class="grid grid-2">' +
        '<div class="card sage-card"><div class="card-head"><h2>' + esc(name) + '</h2><span class="kicker">Lv ' + sg.level + '</span></div>' +
        '<p class="sage-voice">' + (MD.evolution.raphael() ? '“Notice: I am Raphael. I will find the optimal path.”' : '“Answer: I will analyse, compute and advise. Your survival is the priority.”') + '</p>' +
        '<div class="bar-label"><span>Computation XP</span><b data-k="sgxpt"></b></div>' + bar('research', 'sgxp') +
        '<dl class="kv" style="margin-top:10px"><dt>Analysis speed</dt><dd>×' + MD.sage.analysisMult().toFixed(2) + '</dd><dt>Research speed</dt><dd>×' + MD.sage.researchSpeed().toFixed(2) + '</dd>' +
        '<dt>Research slots</dt><dd>' + MD.sage.slotCount() + '</dd>' +
        '<dt>Research Data</dt><dd>+' + fmt(MD.resources.rates().research, 2) + '/s</dd><dt>Analysis to Research Data</dt><dd>0.1 per 1%</dd></dl>' +
        '<p class="dim" style="font-size:12px;margin-top:8px">Levels from analysing enemies and finishing research. Evolves in the Evolution tab.</p></div>' +
        '<div class="card"><div class="card-head"><h2>Current Research</h2></div>' + slots.join('') + queue + '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h2>Research Projects</h2><div class="row" style="gap:8px"><span class="dim">' + cnt.done + '/' + allIds.length + ' complete · ' + cnt.available + ' available</span>' +
          (MD.admin.labOn() ? '<div class="seg" role="group" aria-label="Research view">' + [['tree', '✦ Constellation'], ['map', '🚇 Network'], ['list', '☰ List']].map(([v, t]) => '<button class="seg-btn' + (U.rmode === v ? ' on' : '') + '" data-action="resMode" data-v="' + v + '" aria-pressed="' + (U.rmode === v) + '">' + t + '</button>').join('') + '</div>' : '') + '</div></div>' +
          (!MD.admin.labOn() ? fchips + rs : U.rmode === 'tree' ? PANELS.sage.tree() : U.rmode === 'map' ? PANELS.sage.metro() : fchips + rs) + '</div>' +
        '<details class="card bestiary" data-dk="bestiary"><summary><h2 style="display:inline">Bestiary</h2> <span class="dim">· ' + seen.length + ' enemies · analysis improves with every encounter, win or lose</span></summary>' +
        '<div style="overflow-x:auto;margin-top:8px">' + (best ? '<table class="tbl"><thead><tr><th>Enemy</th><th>Analysis</th><th class="r">%</th><th>Known</th><th class="r">Defeated</th><th class="r">Absorbed</th></tr></thead><tbody>' + best + '</tbody></table>' : '<p class="muted">No enemies analysed yet.</p>') + '</div></details></div>';
    },
    /** The action for one project: start/queue button or a state chip. */
    action(id) {
      const r = MD.data.research[id], state = MD.sage.researchState(id), R = MD.state.sage.research;
      if (state === 'done') return '<span class="chip weak">✓ Complete</span>';
      if (state === 'active') return '<span class="chip">In progress</span>';
      if (state === 'queued') return '<button class="btn sm ghost" data-action="cancelResearch" data-id="' + id + '" data-tip="Remove from queue (full refund)">Queued · remove</button>';
      if (state === 'lockedSage') return '<span class="chip">Needs Sage Lv ' + MD.sage.sageReq(r.id) + '</span>';
      if (state === 'lockedReq') return '<span class="chip">Needs ' + esc(r.req.filter(q => !R.done[q]).map(q => MD.data.research[q].name).join(', ')) + '</span>';
      if (state === 'lockedNeeds') return '<span class="chip">Needs ' + esc(MD.sage.needsStatus(id).list.filter(x => !x.ok).map(x => x.text).join(', ')) + '</span>';
      const queueing = !(MD.sage.freeSlot() && r.req.every(q => R.done[q]));
      return '<button class="btn" data-action="research" data-id="' + id + '" data-can="research:' + id + '" data-tip="' + (queueing ? (MD.sage.queueMax() ? 'Adds it to the research queue.' : 'All research slots are busy. Research Scheduling unlocks a queue.') : 'Start research') + '"><span class="cost c-research">◉ ' + fmt(MD.sage.cost(id)) + '</span> · ' + MD.fmtTime(MD.sage.time(id) / MD.sage.researchSpeed()) + (queueing && MD.sage.queueMax() ? ' · queue' : '') + '</button>';
    },

    /** Details of the selected project (shared by the constellation and the metro map). */
    detail(hiddenVeldora) {
      const RS = MD.data.research, R = MD.state.sage.research;
      const pick = U.rsel && RS[U.rsel] ? U.rsel : Object.keys(RS).find(id => MD.sage.researchState(id) === 'available') || Object.keys(RS).find(id => MD.sage.researchState(id) === 'active');
      let det = '<p class="muted">Pick a node.</p>';
      if (pick) {
        const r = RS[pick], st = MD.sage.researchState(pick), ln = PANELS.sage.LINES.find(l => l[0] === (r.group || 'core'));
        const secret = ((r.group === 'veldora') && pick !== 'stormEcho' && hiddenVeldora && st !== 'done') || MD.sage.spoiler(pick);
        const reqs = r.req.map(q => '<li class="' + (R.done[q] ? 'ok' : '') + '">' + (R.done[q] ? '✓' : '✗') + ' ' + esc(RS[q].name) + '</li>').join('') +
          (r.sage > 1 ? '<li class="' + (MD.state.sage.level >= r.sage ? 'ok' : '') + '">' + (MD.state.sage.level >= r.sage ? '✓' : '✗') + ' Great Sage level ' + r.sage + '</li>' : '') +
          (r.needs ? MD.sage.needsStatus(pick).list.map(x => '<li class="' + (x.ok ? 'ok' : '') + '">' + (x.ok ? '✓' : '✗') + ' ' + esc(x.text) + '</li>').join('') : '');
        const next = Object.keys(RS).filter(o => RS[o].req.indexOf(pick) >= 0);
        det = '<div class="mx-det-line" style="--c:' + ln[2] + '"><span></span>' + esc(ln[1]) + (U.rmode === 'map' ? ' line' : ' cluster') + '</div>' +
          '<h3 style="margin:6px 0 4px">' + esc(secret ? '???' : r.name) + (r.repeatable ? ' <span class="lv">Lv ' + MD.sage.rlevel(pick) + '</span>' : '') + '</h3>' +
          '<p class="muted" style="margin:0 0 10px">' + esc(secret ? 'Something vast is sealed in the cave where you were born. Explore and analyse to learn more.' : r.desc) + '</p>' +
          (reqs ? '<div class="kicker">Requires</div><ul class="reqs" style="margin:4px 0 10px">' + reqs + '</ul>' : '') +
          (next.length && !secret ? '<div class="kicker">Leads to</div><p class="dim" style="margin:4px 0 10px;font-size:12.5px">' + next.map(o => esc(RS[o].name)).join(' · ') + '</p>' : '') +
          (secret ? '' : '<div>' + PANELS.sage.action(pick) + '</div>');
      }
      if (pick) { const r = RS[pick], kind = r.kind || 'notable'; det = '<div class="kicker" style="margin-bottom:2px">' + ({ minor: 'Minor node', notable: 'Notable', keystone: 'Keystone' })[kind] + '</div>' + det; }
      return det;
    },
    /** Is the sealed Storm Dragon still a secret? */
    veldoraHidden() { const R = MD.state.sage.research; return !R.done.seal1 && !['seal1', 'seal2', 'seal3', 'sealFissure', 'stormLogic'].some(id => MD.data.research[id] && ['available', 'active', 'queued'].indexOf(MD.sage.researchState(id)) >= 0); },

    /* ---------- Constellation: a Path-of-Exile style passive tree around Great Sage ---------- */
    // Neighbouring clusters are the ones that feed each other: Core → Advanced → Realms → Dungeons/Raids/Infinite Tower; Core → Repeatable/Duplicate/Storm Dragon
    CLUSTERS: { core: [-90, 'Core'], advanced: [-38, 'Advanced'], realm: [12, 'Realms'], dungeon: [52, 'Dungeons'], raid: [90, 'Raids'], tower: [128, 'Infinite Tower'],
      repeat: [168, 'Repeatable'], duplicate: [205, 'Duplicate'], veldora: [240, 'Storm Dragon'] },
    /** Static radial layout (computed once): ring = requirement depth, angle = the node's cluster, pulled towards its parents. */
    treeLayout() {
      if (PANELS.sage._tree) return PANELS.sage._tree;
      const RS = MD.data.research, ids = Object.keys(RS), depth = {}, CL = PANELS.sage.CLUSTERS, rad = x => x * Math.PI / 180;
      const dep = id => depth[id] != null ? depth[id] : (depth[id] = RS[id].req.length ? 1 + Math.max(...RS[id].req.map(dep)) : 0);
      ids.forEach(dep);
      const R0 = 130, STEP = 112, ang = {}, buckets = {};
      for (const id of ids) { const k = (RS[id].group || 'core') + '|' + depth[id]; (buckets[k] = buckets[k] || []).push(id); }
      const order = Object.keys(buckets).sort((a, b) => +a.split('|')[1] - +b.split('|')[1]);
      for (const k of order) {
        const [g, d] = k.split('|'), r = R0 + (+d) * STEP, home = rad(CL[g][0]), list = buckets[k];
        // desired angle: average of same-cluster parents, else the cluster's direction
        const want = id => { const ps = RS[id].req.filter(q => ang[q] != null && (RS[q].group || 'core') === g); return ps.length ? ps.reduce((a, q) => a + ang[q], 0) / ps.length : home; };
        list.sort((a, b) => want(a) - want(b) || RS[a].cost - RS[b].cost);
        const sep = 78 / r, mid = list.reduce((a, id) => a + want(id), 0) / list.length;
        list.forEach((id, i) => { ang[id] = mid + (i - (list.length - 1) / 2) * sep; });
      }
      const maxR = R0 + Math.max(...ids.map(id => depth[id])) * STEP, C = maxR + 140, pos = {};
      for (const id of ids) { const r = R0 + depth[id] * STEP; pos[id] = { x: C + r * Math.cos(ang[id]), y: C + r * Math.sin(ang[id]) }; }
      return (PANELS.sage._tree = { pos, size: 2 * C, C, maxR, depth });
    },
    tree() {
      const T = PANELS.sage.treeLayout(), RS = MD.data.research, R = MD.state.sage.research, CL = PANELS.sage.CLUSTERS;
      const LC = {}; PANELS.sage.LINES.forEach(([g, , c]) => { LC[g] = c; });
      const hiddenV = PANELS.sage.veldoraHidden(), Z = U.czoom, S = T.size;
      const state = id => { const x = MD.sage.researchState(id); return x === 'done' ? 'done' : x === 'available' ? 'avail' : x === 'active' || x === 'queued' ? 'run' : 'locked'; };
      let edges = '', nodes = '', labels = '';
      // cluster names around the rim, and faint orbit rings
      for (let d = 0; d <= 9; d++) edges += '<circle class="ct-orbit" cx="' + T.C + '" cy="' + T.C + '" r="' + (130 + d * 112) + '"/>';
      for (const g in CL) { const a = CL[g][0] * Math.PI / 180, r = T.maxR + 80; labels += '<text class="ct-cluster" x="' + (T.C + r * Math.cos(a)) + '" y="' + (T.C + r * Math.sin(a)) + '" text-anchor="middle" style="fill:' + LC[g] + '">' + esc(CL[g][1]) + '</text>'; }
      // hub → root
      const hubLink = id => '<line class="ct-edge ' + (R.done[id] ? 'on' : 'next') + '" x1="' + T.C + '" y1="' + T.C + '" x2="' + T.pos[id].x + '" y2="' + T.pos[id].y + '"/>';
      for (const id in RS) {
        const p = T.pos[id];
        if (!RS[id].req.length) edges += hubLink(id);
        for (const q of RS[id].req) {
          const a = T.pos[q], cls = R.done[q] && R.done[id] ? 'on' : R.done[q] ? 'next' : 'off';
          edges += '<line class="ct-edge ' + cls + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + p.x + '" y2="' + p.y + '"/>';
        }
        const r = RS[id], g = r.group || 'core', kind = r.kind || 'notable', st = state(id), secret = (g === 'veldora' && id !== 'stormEcho' && hiddenV && st !== 'done') || MD.sage.spoiler(id);
        const size = kind === 'minor' ? 8 : kind === 'keystone' ? 20 : 13, name = secret ? '???' : r.name;
        nodes += '<g class="ct-node ' + kind + ' ' + st + (U.rsel === id ? ' sel' : '') + '" data-action="resSelect" data-id="' + id + '" tabindex="0" role="button" aria-label="' + esc(name + ' (' + kind + ', ' + ({ done: 'complete', avail: 'available', run: 'in progress', locked: 'locked' })[st] + ')') + '" transform="translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ')" style="--c:' + LC[g] + '">' +
          '<title>' + esc(name + (secret ? '' : ' — ' + r.desc)) + '</title><circle class="ct-hit" r="' + (size + 8) + '"/>' +
          (kind === 'keystone' ? '<circle class="ct-halo" r="' + (size + 6) + '"/>' : '') +
          '<circle class="ct-dot" r="' + size + '"/>' + (kind !== 'minor' ? '<circle class="ct-core" r="' + (size * 0.45) + '"/>' : '') +
          (r.repeatable ? '<text class="ct-lv" y="4" text-anchor="middle">' + MD.sage.rlevel(id) + '</text>' : '') + '</g>';
        if (kind !== 'minor') labels += '<text class="ct-label ' + st + '" x="' + p.x.toFixed(1) + '" y="' + (p.y + size + 15).toFixed(1) + '" text-anchor="middle">' + esc(name.length > 26 ? name.slice(0, 25) + '…' : name) + '</text>';
      }
      const hub = '<g class="ct-hub"><circle r="34" class="ct-hub-ring"/><circle r="24" class="ct-hub-core"/><text y="7" text-anchor="middle">◉</text></g>';
      const nDone = Object.keys(RS).filter(id => R.done[id]).length;
      const tools = '<div class="ct-tools"><span class="dim">' + nDone + '/' + Object.keys(RS).length + ' nodes · drag to move</span>' +
        '<button class="btn sm ghost" data-action="resZoom" data-v="out" aria-label="Zoom out">−</button><button class="btn sm ghost" data-action="resZoom" data-v="in" aria-label="Zoom in">+</button><button class="btn sm ghost" data-action="resZoom" data-v="fit">Overview</button></div>';
      const legend = '<div class="mx-legend"><span><i class="lg ct minor"></i>Minor node — a small bonus on the way</span><span><i class="lg ct notable"></i>Notable</span><span><i class="lg ct keystone"></i>Keystone — build-defining</span>' +
        '<span><i class="lg done"></i>Allocated</span><span><i class="lg avail"></i>Available</span><span><i class="lg locked"></i>Locked</span></div>';
      return '<div class="metro">' + '<div>' + tools + '<div class="tree-map" data-pan data-keep-scroll="tree" data-center="' + (T.C * Z) + ',' + (T.C * Z) + '">' +
        '<svg class="ct" width="' + (S * Z).toFixed(0) + '" height="' + (S * Z).toFixed(0) + '" viewBox="0 0 ' + S + ' ' + S + '">' +
        '<g class="ct-edges">' + edges + '</g><g transform="translate(' + T.C + ' ' + T.C + ')">' + hub + '</g>' + labels + nodes + '</svg></div>' + legend + '</div>' +
        '<aside class="metro-det card">' + PANELS.sage.detail(hiddenV) + '</aside></div>';
    },

    /* ---------- Research network: a metro map. Each group is a line, each project a station; cross-line requirements are transfers. ---------- */
    LINES: [['core', 'Core', '#4fd6e8'], ['advanced', 'Advanced', '#8f7bff'], ['duplicate', 'Duplicate', '#6ee7a8'], ['veldora', 'Storm Dragon', '#60a5fa'], ['realm', 'Realms', '#f59e0b'],
      ['dungeon', 'Dungeons', '#a3e635'], ['raid', 'Raids', '#f87171'], ['tower', 'Infinite Tower', '#e879f9'], ['repeat', 'Repeatable', '#94a3b8']],
    /** Static layout (computed once): x column per station so that every requirement sits to its left. */
    layout() {
      if (PANELS.sage._layout) return PANELS.sage._layout;
      const RS = MD.data.research, ids = Object.keys(RS), depth = {};
      const dep = id => depth[id] != null ? depth[id] : (depth[id] = RS[id].req.length ? 1 + Math.max(...RS[id].req.map(dep)) : 0);
      ids.forEach(dep);
      const order = ids.slice().sort((a, b) => depth[a] - depth[b] || (RS[a].sage || 0) - (RS[b].sage || 0) || RS[a].cost - RS[b].cost);
      const lastX = {}, col = {}, lines = {};
      for (const id of order) {
        const g = RS[id].group || 'core';
        col[id] = Math.max((lastX[g] == null ? -1 : lastX[g]) + 1, ...RS[id].req.map(q => col[q] + 1));
        lastX[g] = col[id]; (lines[g] = lines[g] || []).push(id);
      }
      for (const g in lines) lines[g].sort((a, b) => col[a] - col[b]);
      const cols = Math.max(...Object.values(col)) + 1;
      return (PANELS.sage._layout = { col, lines, cols });
    },
    metro() {
      const L = PANELS.sage.layout(), RS = MD.data.research, R = MD.state.sage.research;
      const CW = 104, RH = 96, LEFT = 150, TOP = 74, rows = PANELS.sage.LINES.filter(([g]) => L.lines[g]);
      const W = LEFT + L.cols * CW + 60, H = TOP + rows.length * RH;
      const pos = {}; rows.forEach(([g], ri) => L.lines[g].forEach(id => { pos[id] = { x: LEFT + L.col[id] * CW, y: TOP + ri * RH, g }; }));
      const color = {}; rows.forEach(([g, , c]) => { color[g] = c; });
      const hiddenVeldora = PANELS.sage.veldoraHidden();
      let svg = '', heads = '';
      // transfers (requirements on another line): orthogonal + 45° segments, behind the lines
      for (const id in pos) for (const q of RS[id].req) {
        const a = pos[q], b = pos[id]; if (!a || a.g === b.g) continue;
        const dy = b.y - a.y, run = Math.min(Math.abs(dy), b.x - a.x - 16), mx = b.x - run;
        const done = !!R.done[q];
        svg += '<path class="mx-transfer' + (done ? ' done' : '') + '" d="M' + a.x + ' ' + a.y + ' L' + mx + ' ' + a.y + ' L' + b.x + ' ' + (a.y + Math.sign(dy) * run) + ' L' + b.x + ' ' + b.y + '" stroke="' + color[a.g] + '"/>';
      }
      // lines and stations
      rows.forEach(([g, title, c], ri) => {
        const ids = L.lines[g], y = TOP + ri * RH, x0 = pos[ids[0]].x, x1 = pos[ids[ids.length - 1]].x;
        const doneN = ids.filter(id => R.done[id]).length;
        heads += '<g class="mx-linehead"><rect x="12" y="' + (y - 13) + '" width="' + (LEFT - 36) + '" height="26" rx="13" fill="' + c + '"/><text x="' + (12 + (LEFT - 36) / 2) + '" y="' + (y + 4) + '" text-anchor="middle">' + esc(title) + '</text>' +
          '<text class="mx-count" x="' + (12 + (LEFT - 36) / 2) + '" y="' + (y + 28) + '" text-anchor="middle">' + (g === 'repeat' ? 'endless' : doneN + '/' + ids.length) + '</text></g>';
        svg += '<line class="mx-line" x1="' + (LEFT - 24) + '" y1="' + y + '" x2="' + x0 + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".35"/>';
        // built part of the line (up to the last finished station) is solid, the rest is faded
        let lastDone = -1; ids.forEach((id, i) => { if (R.done[id]) lastDone = i; });
        svg += '<line class="mx-line" x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + c + '" stroke-opacity=".35"/>';
        if (lastDone > 0) svg += '<line class="mx-line" x1="' + x0 + '" y1="' + y + '" x2="' + pos[ids[lastDone]].x + '" y2="' + y + '" stroke="' + c + '"/>';
        ids.forEach((id, i) => {
          const r = RS[id], p = pos[id], st = MD.sage.researchState(id), secret = (g === 'veldora' && id !== 'stormEcho' && hiddenVeldora && st !== 'done') || MD.sage.spoiler(id);
          const cls = st === 'done' ? 'done' : st === 'available' ? 'avail' : st === 'active' || st === 'queued' ? 'run' : 'locked';
          const sel = U.rsel === id ? ' sel' : '', name = secret ? '???' : r.name, short = name.length > 24 ? name.slice(0, 23) + '…' : name;
          const transfer = r.req.some(q => pos[q] && pos[q].g !== g) || Object.keys(pos).some(o => RS[o].req.indexOf(id) >= 0 && pos[o].g !== g);
          svg += '<g class="mx-st ' + cls + sel + '" data-action="resSelect" data-id="' + id + '" tabindex="0" role="button" aria-label="' + esc(name + ' — ' + ({ done: 'complete', avail: 'available', run: 'in progress', locked: 'locked' })[cls]) + '" transform="translate(' + p.x + ' ' + p.y + ')">' +
            '<title>' + esc(name) + '</title>' +
            '<circle class="mx-hit" r="18"/>' +
            (transfer ? '<rect class="mx-ring" x="-12" y="-12" width="24" height="24" rx="12" style="--c:' + c + '"/>' : '<circle class="mx-ring" r="10" style="--c:' + c + '"/>') +
            (cls === 'done' ? '<path class="mx-tick" d="M-4 0 L-1 3 L4 -3"/>' : '') +
            (r.repeatable ? '<text class="mx-lv" y="4" text-anchor="middle">' + MD.sage.rlevel(id) + '</text>' : '') +
            '<text class="mx-label" transform="translate(4 -18) rotate(-28)">' + esc(short) + '</text></g>';
        });
      });
      const det = PANELS.sage.detail(hiddenVeldora);
      const legend = '<div class="mx-legend"><span><i class="lg done"></i>Complete</span><span><i class="lg avail"></i>Available</span><span><i class="lg run"></i>In progress / queued</span><span><i class="lg locked"></i>Locked</span><span><i class="lg transfer"></i>Transfer (needs another line)</span></div>';
      // The line names stay pinned to the left while the map scrolls sideways
      return '<div class="metro"><div class="metro-map" data-keep-scroll="metro"><div class="mx-inner" style="width:' + W + 'px;height:' + H + 'px">' +
        '<div class="mx-heads" style="width:' + (LEFT - 18) + 'px;height:' + H + 'px"><svg width="' + (LEFT - 18) + '" height="' + H + '" class="mx">' + heads + '</svg></div>' +
        '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" class="mx mx-main">' + svg + '</svg></div></div>' +
        '<aside class="metro-det card">' + det + '</aside></div>' + legend;
    },

    live(k) {
      const sg = MD.state.sage;
      setText(k.sgxpt, fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)));
      setW(k.sgxp, sg.xp / MD.sage.xpToLevel(sg.level));
      sg.research.slots.forEach((act, i) => {
        if (!k['rbar' + i]) return;
        const tot = act.time || MD.data.research[act.id].time;
        setW(k['rbar' + i], act.progress / tot);
        setText(k['rtime' + i], MD.fmtTime((tot - act.progress) / MD.sage.researchSpeed()) + ' left');
      });
    }
  };
})(window.MD);

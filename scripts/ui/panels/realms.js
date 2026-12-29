/* ui/panels/realms.js — the realms panel (PANELS.realms, PANELS.ciel).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, loreBox, PANELS, toggle, U } = K;

  /** The Space Between: the current fight's Echo rules, a mirror's copy, the Devourer's state (live, Combat tab strip). */
  U.betweenState = () => {
    const f = MD.combat.rt.fight; if (!f || !f.enemy || f.enemy.hp <= 0) return '';
    const en = f.enemy, BW = MD.between, out = [];
    for (const r of en.echoRules || []) { const i = BW.ruleInfo(r); out.push('<span class="chip" data-tip="' + esc(i.desc) + '">' + esc(i.name) + ' · ' + esc(i.realmName) + '</span>'); }
    if (en.mirror) out.push('🪞 copies <b>' + esc(en.mirror.name) + '</b>');
    const dv = f.dv;
    if (dv) {
      out.push('🕳 its copies: ' + (dv.copies.length ? dv.copies.map(x => esc(x.name)).join(', ') : '<b class="c-good">none left</b>') + (dv.devoured ? ' · <b>' + dv.devoured + '</b> devoured back (+' + Math.round(100 * MD.data.betweenConfig.devourStack * dv.devoured) + '%)' : ' · interrupt them to devour them back'));
      if (dv.sealed) out.push('🔒 ' + esc(MD.abilities.displayName(dv.sealed)) + ' sealed');
      if (dv.snap) out.push('⏪ it resists what you used a moment ago · catches up in ' + Math.ceil(MD.data.betweenConfig.behind.refresh - dv.snapT) + 's');
      if (dv.race) out.push(dv.race.done ? (dv.race.done === 'you' ? '👁 <b class="c-good">you read it first</b> (+30%)' : '👁 <b class="c-bad">it read you first</b> (+30% to it)') : '👁 reading: you ' + Math.floor(dv.race.you) + '% · it ' + Math.floor(dv.race.it) + '% (Focus!)');
    }
    return out.join(' · ');
  };
  /* ---------------- Realms ---------------- */
  PANELS.realms = {
    build() {
      const st = MD.state, realm = MD.combat.realm(), prog = MD.combat.progress();
      const realmCards = MD.realms.list().map(r => {
        const cur = r.id === st.realm.current, un = MD.realms.unlocked(r.id);
        if (r.secret && !un) return '<div class="card zone-card locked secret' + (r.finale ? ' finale' : '') + '"><div class="row between"><h3>✧ ???</h3><span class="chip">' + (r.finale ? 'The last world' : 'Secret realm') + '</span></div><p class="dim" style="margin:0;font-size:13px">' + esc(r.secretHint || 'Somewhere, another world is waiting.') + '</p>' +
          (r.finale ? '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Worlds finished: ' + MD.between.finishedCount() + ' / ' + MD.between.others().length + '</p>' : '') + '</div>';
        const req = un ? '' : '<ul class="reqs">' + (r.unlock || []).map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : c.locked ? 'locked' : '') + '">' + (c.ok ? '✓' : c.locked ? '🔒' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
        const mods = (r.modifiers || []).map(m => '<div class="ds"><b>' + esc(m.name) + ':</b> ' + esc(m.desc) + '</div>').join('');
        return '<div class="card zone-card' + (cur ? ' current' : '') + (r.finale ? ' finale' : '') + (un || r.implemented ? '' : ' locked') + '"><div class="row between"><h3>' + esc(r.name) + '</h3>' +
          (cur ? '<span class="chip weak">You are here</span>' : un ? '<button class="btn sm" data-action="travelRealm" data-id="' + r.id + '" data-can="travelRealm:' + r.id + '">Travel</button>' : '<span class="chip">' + (r.implemented ? 'Locked' : 'Not implemented yet') + '</span>') + '</div>' +
          '<p class="muted" style="margin:0;font-size:13px"><i>' + esc(r.tagline) + '</i></p>' + mods + req + loreBox(r.desc, 'realm-' + r.id) + '</div>';
      }).join('');
      const zones = realm.zones.map((z, i) => {
        if (z.secret && !MD.combat.zoneOpen(i)) return '<div class="card zone-card locked secret"><div class="row between"><h3>✧ ???</h3><span class="chip">Secret</span></div><p class="dim" style="margin:0;font-size:13px">' + esc(z.secretHint || 'Something is hidden here.') + '</p></div>';
        const unlocked = MD.combat.zoneOpen(i), cur = i === MD.combat.zi(), zk = MD.combat.kills(i);
        const pool = z.pool.map(p => { const e = MD.data.enemies[p.enemy]; return (st.stats.killsBy[e.id] || MD.sage.analysis(e.id)) ? e.icon + ' ' + esc(e.name) : '?'; }).join(' · ');
        return '<div class="card zone-card' + (cur ? ' current' : '') + (unlocked ? '' : ' locked') + (z.secret ? ' secret' : '') + '"><div class="row between"><h3>' + (z.secret ? '✧ ' : (realm.zones.slice(0, i + 1).filter(q => !q.secret).length) + '. ') + esc(z.name) + '</h3><span class="chip">' + (z.secret ? 'Secret · ' : '') + MD.threat.zone(z, true) + '</span></div>' +
          (z.house ? K.tes.zoneLine(z) : '') + loreBox(z.desc, 'zone-' + realm.id + '-' + z.id) +
          (unlocked ? '<div class="bar-label"><span>Explored</span><b>' + Math.min(zk, z.killsToClear) + '/' + z.killsToClear + '</b></div><div class="bar xp"><i style="width:' + (100 * Math.min(1, zk / z.killsToClear)).toFixed(0) + '%"></i></div>' +
            '<div class="dim" style="font-size:12px">' + pool + '</div>' +
            (z.boss ? '<div style="font-size:12.5px">Boss: ' + esc(MD.data.enemies[z.boss].name) + ' ' + (MD.combat.bossDone(i) ? '<span class="c-good">defeated</span>' : '<span class="c-warn">undefeated</span>') + '</div>' : '') +
            '<div class="row">' + (cur ? '<span class="chip weak">You are here</span>' : '<button class="btn sm" data-action="travel" data-zone="' + i + '">Travel</button>') + '</div>'
            : '<p class="dim" style="margin:0">' + (i <= MD.combat.maxZone() && !MD.combat.gateOpen(z) ? 'Locked. ' + esc(z.gateText || 'Story requirement not met.') : 'Locked. Clear the previous zone.') + '</p>') + '</div>';
      }).join('');
      // Zones of the realm you are in come first (they are what you click most); the realm list follows
      const zonesHtml = '<div class="section-title"><h2>' + esc(realm.name) + ' — Zones</h2><span class="dim">' + esc(realm.tagline) + '</span></div><div class="grid grid-cards">' + zones + '</div>';
      return zonesHtml + '<div class="section-title" style="margin-top:18px"><h2>The Multiverse</h2><span class="dim">' + (() => { const L = MD.data.realmOrder.map(r => MD.data.realms[r]).filter(r => !r.secret || MD.realms.unlocked(r.id)), n = L.filter(r => MD.realms.unlocked(r.id)).length; return n + ' of ' + L.length + ' realms reached' + (L.length > n ? ' · next: ' + esc(L.find(r => !MD.realms.unlocked(r.id)).name) : ''); })() + '</span></div><div class="grid grid-cards">' + realmCards + '</div>';
    }
  };
  /* ---------------- Raids ---------------- */
  /** Raphael's guidance / Ciel's operations: shown on the Dungeons and Raids tabs. */
  PANELS.ciel = function (where) {
    const CI = MD.ciel, st = MD.state.ciel, pick = CI.canPick(), op = CI.canOperate();
    if (!pick) return '<div class="card ciel-card locked"><div class="card-head"><h2>◈ Automation by your wisdom skill</h2></div><p class="muted" style="margin:0">Evolve Great Sage into <b>Raphael</b> to have dungeon rooms, boons and events chosen for you — and into <b>Ciel</b> to run whole dungeon delves and repeat cleared raids on your behalf (live play only).</p></div>';
    const risk = '<label class="row" style="gap:8px"><span class="dim">Risk</span><select class="btn sm" data-change="cielSet" data-path="risk">' + Object.keys(CI.RISK).map(k => '<option value="' + k + '"' + (st.risk === k ? ' selected' : '') + '>' + CI.RISK[k].label + ' (odds ≥ ' + CI.RISK[k].margin + '×)</option>').join('') + '</select></label>';
    let body = '<div class="row" style="gap:16px;flex-wrap:wrap">' + toggle(st.rooms, 'cielToggle', (op ? 'Ciel' : 'Raphael') + ' picks dungeon rooms, boons and events', 'data-path="rooms"') + risk + '</div>';
    if (!op) body += '<p class="dim" style="font-size:12.5px;margin:8px 0 0">You still enter and leave dungeons yourself. When no room is safe enough, Raphael waits and advises leaving. <b>Ciel</b> takes over whole delves and raid farming.</p>';
    else {
      const dgs = Object.keys(MD.data.dungeons).filter(id => MD.dungeons.unlocked(id) && (MD.state.dungeons.best[id] || 0) >= 1);
      const raids = CI.farmableRaids();
      const did = st.dungeon.id && dgs.indexOf(st.dungeon.id) >= 0 ? st.dungeon.id : null, rid = st.raid.id && raids.indexOf(st.raid.id) >= 0 ? st.raid.id : null;
      const dOp = '<div class="ciel-op' + (st.dungeon.on ? ' on' : '') + '"><div class="row between"><b>⛬ Dungeon delves</b>' + toggle(st.dungeon.on && !!did, 'cielToggle', st.dungeon.on ? 'Running' : 'Off', 'data-path="dungeon.on"', !did) + '</div>' +
        (dgs.length ? '<div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><select class="btn sm" data-change="cielSet" data-path="dungeon.id"><option value="">Choose a dungeon…</option>' + dgs.map(id => '<option value="' + id + '"' + (did === id ? ' selected' : '') + '>' + MD.data.dungeons[id].icon + ' ' + esc(MD.data.dungeons[id].name) + ' (best F' + MD.state.dungeons.best[id] + ')</option>').join('') + '</select>' +
          '<label class="row" style="gap:6px"><span class="dim">Stop at floor</span><input class="btn sm" style="width:64px" type="number" min="0" data-change="cielSet" data-path="dungeon.target" value="' + st.dungeon.target + '"></label>' +
          (did ? '<span class="dim" style="font-size:12.5px">→ delves to <b>F' + CI.floorLimit(did) + '</b> (never deeper than your best; 0 = best)</span>' : '') + '</div>'
          : '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Clear at least floor 1 of a dungeon yourself first.</p>') + '</div>';
      const rOp = '<div class="ciel-op' + (st.raid.on ? ' on' : '') + '"><div class="row between"><b>⚑ Raid farming</b>' + toggle(st.raid.on && !!rid, 'cielToggle', st.raid.on ? 'Running' : 'Off', 'data-path="raid.on"', !rid) + '</div>' +
        (raids.length ? '<div class="row" style="gap:8px;margin-top:6px"><select class="btn sm" data-change="cielSet" data-path="raid.id"><option value="">Choose a cleared raid…</option>' + raids.map(id => { const r = MD.data.raids[id]; return '<option value="' + id + '"' + (rid === id ? ' selected' : '') + '>' + r.icon + ' ' + esc(r.name) + ' (keys: ' + MD.resources.itemCount(r.key) + ')</option>'; }).join('') + '</select><span class="dim" style="font-size:12.5px">crafts keys when it runs out</span></div>'
          : '<p class="dim" style="margin:6px 0 0;font-size:12.5px">Ciel only repeats raids you have cleared yourself.</p>') + '</div>';
      const log = st.log.slice(0, 5).map(l => '<li><span class="dim mono">' + new Date(l.t).toLocaleTimeString() + '</span> ' + esc(l.text) + '</li>').join('');
      body += '<div class="grid grid-2" style="margin-top:10px">' + (where === 'raids' ? rOp + dOp : dOp + rOp) + '</div>' +
        '<div class="row between" style="margin-top:8px"><span class="dim" style="font-size:12.5px">One operation at a time · live play only (never offline) · ' + st.stats.runs + ' delves, ' + st.stats.raids + ' raids so far</span></div>' +
        (log ? '<ul class="ciel-log">' + log + '</ul>' : '');
    }
    return '<div class="card ciel-card' + (op ? ' ciel' : '') + '"><div class="card-head"><h2>◈ ' + (op ? 'Ciel\'s Operations' : 'Raphael\'s Guidance') + '</h2><span class="kicker">' + (op ? 'Manas' : 'Ultimate Skill') + '</span></div>' + body + '</div>';
  };
})(window.MD);

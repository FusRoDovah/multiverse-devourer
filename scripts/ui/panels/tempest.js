/* ui/panels/tempest.js — the tempest panel (PANELS.tempest).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, setW, U, costText, MOD_LABELS, modText } = K;

  /* ---------------- Tempest: town and named allies ---------------- */
  PANELS.tempest = {
    effText(tastes, mult) {
      const e = MD.kitchen.effects(tastes, mult), T = MD.data.tastes, parts = [];
      for (const t in T) { const d = T[t]; if (!d.stat || e[d.stat] == null) continue; const v = e[d.stat];
        parts.push((v >= 0 ? '+' : '−') + (d.fmt === 'pct' ? MD.fmtPct(Math.abs(v)) : Math.round(Math.abs(v) * 10) / 10) + ' ' + d.text); }
      return parts.join(', ') || 'nothing at all';
    },
    cvOrder() {
      const CV = MD.caravans, o = U.caravan, routes = CV.routes(), goods = CV.goods().filter(it => MD.resources.itemCount(it) > 0);
      if (!o.dest || routes.indexOf(o.dest) < 0) o.dest = routes[routes.length - 1] || null;
      if (!o.cargo || goods.indexOf(o.cargo) < 0) o.cargo = goods[0] || null;
      if (o.escort && CV.escortsFree().indexOf(o.escort) < 0) o.escort = '';
      const cap = CV.capacity(o.escort), have = o.cargo ? MD.resources.itemCount(o.cargo) : 0;
      if (!o.qty) o.qty = Math.min(cap, have);
      return { dest: o.dest, cargo: o.cargo, qty: Math.min(o.qty, cap, have), ret: o.ret || null, escort: o.escort || null };
    },
    caravans() {
      const CV = MD.caravans, st = MD.state.caravans, R = MD.data.caravanRoutes, I = MD.data.items, G = MD.data.tradeGoods;
      const head = '<div class="section-title"><h2>🐎 Trade Caravans</h2><span class="dim">' + (CV.unlocked() ? st.list.length + '/' + CV.slots() + ' on the road · ' + st.trips + ' trips · earned ◆ ' + fmt(st.earned) : 'needs the Market District') + '</span></div>';
      if (!CV.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>Market District</b> and Tempest\'s merchants will start sending caravans to the realms you have reached.</p></div>';
      const o = PANELS.tempest.cvOrder(), goods = CV.goods(), sortBy = U.caravan.sort || 'route';
      // Markets sorted as the player chose: route order, best sell price for the cargo, cheapest buy price, or most return goods per unit
      const key = { sell: r => -CV.price(o.cargo, r), buy: r => o.ret ? CV.price(o.ret, r) : 0, rate: r => o.ret ? -CV.rate(o.cargo, o.ret, r, o.escort) : 0 }[sortBy];
      const routes = key && o.cargo ? CV.routes().slice().sort((a, b) => key(a) - key(b)) : CV.routes();
      const sel = (ch, cur, opts) => '<select class="btn" data-change="' + ch + '">' + opts.map(x => '<option value="' + x[0] + '"' + (String(cur || '') === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
      const fmtRate = x => x >= 100 ? fmt(x) : x >= 1 ? x.toFixed(2) : x > 0 ? '1/' + fmt(1 / x, 1) : '0';
      const arrow = t => t > 0 ? '<span class="c-good">▲</span>' : t < 0 ? '<span class="c-warn">▼</span>' : '<span class="dim">→</span>';
      const form = !o.cargo ? '<p class="dim">You have no tradable goods yet — materials from the realms you have reached.</p>' :
        '<div class="cv-form"><label>Route' + sel('cvDest', o.dest, routes.map(r => [r, R[r].icon + ' ' + R[r].name + ' (' + MD.data.realms[r].name + ')'])) + '</label>' +
        '<label>Cargo' + sel('cvCargo', o.cargo, goods.filter(it => MD.resources.itemCount(it) > 0).map(it => [it, I[it].icon + ' ' + I[it].name + ' (have ' + fmt(MD.resources.itemCount(it)) + ')'])) + '</label>' +
        '<label>Amount <span class="row" style="gap:4px"><input class="btn" type="number" min="1" data-change="cvQty" value="' + o.qty + '" style="width:110px;text-align:left"><button class="btn sm ghost" data-action="cvMax">Max</button></span></label>' +
        '<label>Bring back' + sel('cvRet', o.ret || '', [['', '◆ Essence']].concat(goods.map(it => [it, I[it].icon + ' ' + I[it].name]))) + '</label>' +
        '<label>Escort' + sel('cvEscort', o.escort || '', [['', '— none —']].concat(CV.escortsFree().map(a => [a, MD.data.allies[a].icon + ' ' + MD.data.allies[a].name]))) + '</label></div>' +
        (o.escort ? '<div class="dim" style="font-size:12.5px">' + esc(MD.data.allies[o.escort].name) + ' ' + esc(MD.data.escorts[o.escort].text) + '.</div>' : '') +
        (o.dest ? (() => { const unit = CV.price(o.cargo, o.dest), est = o.qty * unit * CV.saleMult(o.escort), ret = o.ret ? Math.floor(est / CV.price(o.ret, o.dest)) : 0;
          return '<div class="cv-est">' + o.qty + '× ' + esc(I[o.cargo].name) + ' sell for about <b>◆ ' + fmt(est) + '</b> in ' + esc(R[o.dest].name) + ' at today\'s prices' + (o.ret ? ' → about <b>' + fmt(ret) + '× ' + esc(I[o.ret].name) + '</b>' + (est - ret * CV.price(o.ret, o.dest) > 1 ? ' and ◆ ' + fmt(est - ret * CV.price(o.ret, o.dest)) + ' change' : '') + ' (exchange rate: 1 ' + esc(I[o.cargo].name) + ' ≈ ' + fmtRate(CV.rate(o.cargo, o.ret, o.dest, o.escort)) + ' ' + esc(I[o.ret].name) + ')' : '') + '. Trip ' + MD.fmtTime(CV.duration(o.dest, o.escort) / 1000) + ' · ambush risk ' + Math.round(CV.risk(o.dest, o.escort) * 100) + '% · capacity ' + CV.capacity(o.escort) + '.</div>'; })() : '') +
        '<button class="btn primary" data-action="cvSend" data-can="cvSend">Send caravan</button>';
      // price board for the chosen cargo (and return good) across routes
      const sortChip = (v, label) => '<button class="chip-btn' + (sortBy === v ? ' on' : '') + '" data-action="cvSort" data-v="' + v + '">' + label + '</button>';
      const sorter = o.cargo ? '<div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:6px"><span class="dim" style="font-size:12px">Sort markets:</span>' + sortChip('route', 'Route') + sortChip('sell', 'Best sell price') +
        (o.ret ? sortChip('buy', 'Cheapest buy price') + sortChip('rate', 'Best exchange rate') : '') + '</div>' : '';
      const board = o.cargo ? sorter + '<table class="cv-board"><tr><th>Market</th><th>' + I[o.cargo].icon + ' sell</th>' + (o.ret ? '<th>' + I[o.ret].icon + ' buy</th>' : '') + '</tr>' + routes.map(r => '<tr data-action="cvPick" data-id="' + r + '" style="cursor:pointer" title="Send the caravan here"' + (r === o.dest ? ' class="on"' : '') + '><td>' + R[r].icon + ' ' + esc(R[r].name) + (G[o.cargo].realm === r ? ' <span class="dim">(home)</span>' : '') + '</td><td>◆ ' + fmt(CV.price(o.cargo, r)) + ' ' + arrow(CV.trend(o.cargo, r)) + '</td>' + (o.ret ? '<td>◆ ' + fmt(CV.price(o.ret, r)) + ' ' + arrow(CV.trend(o.ret, r)) + '</td>' : '') + '</tr>').join('') + '</table><p class="dim" style="font-size:12px;margin:4px 0 0">Per unit, now (▲▼ = next hour). Goods are cheapest at home and dearer the further they travel; prices drift every hour. A caravan sells at the price when it arrives.</p>' : '';
      const active = st.list.map(c => '<div class="cv-trip"><div>' + R[c.dest].icon + ' <b>' + esc(R[c.dest].name) + '</b> · ' + c.qty + '× ' + I[c.cargo].icon + (c.ret ? ' → ' + I[c.ret].icon : '') + (c.escort ? ' · ' + MD.data.allies[c.escort].icon : '') + ' <span class="dim" data-k="cv_' + c.id + '"></span></div><div class="bar xp"><i data-k="cvb_' + c.id + '"></i></div></div>').join('');
      const log = st.log.slice(0, 5).map(e => '<li>' + R[e.dest].icon + ' ' + e.qty + '× ' + I[e.cargo].icon + ' → ' + (e.bought ? e.bought + '× ' + I[e.ret].icon + ' ' : '') + (e.essence > 1 ? '◆ ' + fmt(e.essence) : '') + (e.ambushed ? ' <span class="c-warn">ambushed</span>' : '') + (e.haggled ? ' <span class="c-good">haggled</span>' : '') + '</li>').join('');
      return head + '<div class="card"><div class="grid grid-2"><div>' + form + '</div><div>' + board + '</div></div>' +
        (active ? '<div class="kicker" style="margin-top:12px">On the road</div>' + active : '') + (log ? '<div class="kicker" style="margin-top:12px">Recent trips</div><ul class="fx">' + log + '</ul>' : '') + '</div>';
    },
    senshi() {
      const SE = MD.senshi, st = MD.state.senshi, cfg = MD.data.senshiConfig, E = MD.data.enemies, T = MD.data.tastes;
      const head = '<div class="section-title"><h2>🍲 Senshi\'s Pot</h2><span class="dim">monsters you defeat in the dungeon become meals</span></div>';
      if (!SE.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Somewhere there is a dwarf who has cooked in a dungeon for ten years. Find his world and he will feed you.</p></div>';
      const m = SE.meal(), fx = m ? modText(MD.kitchen.effects(m.tastes, m.mult)).join(', ') : '';
      const top = Object.keys(st.eaten).sort((a, b) => st.eaten[b] - st.eaten[a]).slice(0, 4).map(id => (E[id] ? E[id].icon + ' ' + esc(E[id].name) : id) + ' ×' + st.eaten[id] + (E[id] && T[E[id].taste] ? ' <span class="dim">(' + T[E[id].taste].name + ')</span>' : '')).join(' · ');
      return head + '<div class="card">' + (m ? '<div class="row between"><div><b>' + esc(m.name) + '</b><div class="dim" style="font-size:12px">' + fx + '</div></div><span class="mono" data-until="' + m.until + '">' + MD.fmtTime(Math.max(0, m.until - Date.now()) / 1000) + '</span></div>'
          : '<p style="margin:0">' + (MD.realms.has('dungeonHunger') ? '<b class="c-warn">Hungry</b> — −' + Math.round(100 * cfg.hunger) + '% damage in this realm until Senshi serves a meal.' : '<span class="dim">No meal right now.</span>') + '</p>') +
        '<div class="bar" style="margin:10px 0 6px"><i style="width:' + Math.round(100 * st.wins / cfg.winsPerMeal) + '%"></i></div>' +
        '<div class="dim" style="font-size:12px">In the pot: ' + st.wins + ' / ' + cfg.winsPerMeal + ' monsters' + (top ? ' — ' + top : '') + '. The one you ate most counts double. Meals last ' + Math.round(cfg.duration / 60) + ' minutes and work in every realm; meal power ×' + SE.mult().toFixed(2) + '. ' + st.meals + ' meals so far.</div></div>';
    },
    shadows() {
      const SH = MD.shadows, st = MD.state.shadows, N = MD.data.namedShadows, cfg = MD.data.shadowConfig;
      const head = '<div class="section-title"><h2>🌑 Shadow Army</h2><span class="dim">"Arise." · fights beside you in every realm</span></div>';
      if (!SH.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Somewhere, a Hunter learned to command the dead. Reach his world and the fallen may kneel to you too.</p></div>';
      const mine = SH.named();
      const named = Object.keys(N).filter(id => !N[id].monarch || SH.monarch()).map(id => { const n = N[id], own = mine.includes(id), src = n.from && MD.data.enemies[n.from];
        const met = src && ((MD.state.stats.killsBy[n.from] || 0) > 0 || MD.sage.analysis(n.from) > 0), rk = SH.rank(id), top = SH.maxRank(id);
        const f = 1 + cfg.rankMods * SH.promotions(id), mods = {}; for (const k in n.mods) mods[k] = n.mods[k] * f;
        const promo = own && rk < top ? '<div class="row" style="margin-top:6px"><button class="btn sm" data-action="shadowPromote" data-id="' + id + '" data-can="shadowPromote:' + id + '" data-tip="' + esc('Promote to ' + MD.data.shadowRanks[rk + 1] + ': strikes +' + Math.round(cfg.rankMult * 100) + '%, bonuses +' + Math.round(cfg.rankMods * 100) + '% (of their base). Highest rank for ' + n.name + ': ' + MD.data.shadowRanks[top] + '.') + '">Promote · 🌑 ' + SH.rankCost(id) + '</button></div>'
          : own ? '<div class="dim" style="font-size:12px;margin-top:4px">Highest rank reached.</div>' : '';
        return '<div class="pup' + (own ? ' on' : '') + '"><div class="row between"><b>' + n.icon + ' ' + (own ? esc(n.name) : '???') + '</b><span class="chip' + (rk >= 5 ? ' weak' : '') + '">' + MD.data.shadowRanks[rk] + '</span></div>' +
          '<div class="ds" style="font-size:12px;margin-top:4px">' + (own ? esc(n.desc) + '<br><span class="dim">Strikes for ×' + (SH.strikeMult(id) * SH.power()).toFixed(1) + ' every ' + n.cd + ' s · ' + modText(mods).join(', ') + '</span>'
            : '<span class="dim">Rises from ' + (met ? esc(src.name) : 'a foe you have not met') + ' — ' + cfg.tries + ' tries of ' + Math.round(100 * cfg.namedChance) + '% per defeat.</span>') + '</div>' + promo + '</div>'; }).join('');
      return head + '<div class="card"><div class="row between"><div><b>' + SH.soldiers() + ' / ' + SH.cap() + '</b> shadow soldiers <span class="dim">· volley ×' + SH.volleyMult().toFixed(2) + ' ATK every ' + cfg.army.cd + ' s · power ×' + SH.power().toFixed(2) + '</span></div><span class="dim">' + fmt(st.extracted) + ' shadows extracted</span></div>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 10px">In Solo Leveling\'s realm, every defeated enemy has a ' + Math.round(100 * cfg.soldierChance) + '% chance to rise as a soldier (not in the Tower). More room: the Shadow Legion upgrade. Shadows are bound to your soul — reincarnation keeps them.</p>' +
        '<div class="pup-grid">' + named + '</div></div>';
    },
    pups() {
      const PU = MD.pups, st = MD.state.pups, cfg = MD.data.pupConfig, T = MD.data.pupTraits;
      const head = '<div class="section-title"><h2>🐺 Ranga\'s Pups</h2><span class="dim">breed tempest wolves · up to ' + PU.packSize() + ' run with you</span></div>';
      if (!PU.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Name <b>Ranga</b> and he will want a family. Wolves of Tempest grow up fast — and they take after their parents.</p></div>';
      const chip = t => '<span class="chip pup-trait' + (T[t].rare ? ' weak' : '') + '" data-tip="' + esc(T[t].text + ': ' + modText(T[t].mods).join(', ') + ' (at level 1)') + '">' + T[t].icon + ' ' + esc(T[t].name) + '</span>';
      const pups = st.list.map(p => { const inP = PU.inPack(p.id), busy = st.litter && (st.litter.a === p.id || st.litter.b === p.id);
        return '<div class="pup' + (inP ? ' on' : '') + '"><div class="row between"><b>' + esc(p.name) + '</b><span class="dim mono">Lv ' + p.level + (p.level < cfg.maxLevel ? ' · ' + Math.floor(p.xp) + '/' + PU.xpToLevel(p.level) : ' · grown') + ' · gen ' + p.gen + '</span></div>' +
          '<div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">' + p.traits.map(chip).join('') + '</div>' +
          '<div class="row" style="gap:6px"><button class="btn sm' + (inP ? ' on' : '') + '" data-action="pupPack" data-id="' + p.id + '"' + (!inP && st.pack.length >= PU.packSize() ? ' disabled data-tip="The pack is full (' + PU.packSize() + ')."' : '') + '>' + (inP ? 'In the pack · leave' : 'Take along') + '</button>' +
          '<button class="btn sm ghost" data-action="pupRelease" data-id="' + p.id + '"' + (busy ? ' disabled data-tip="Expecting a litter."' : '') + '>Release</button></div></div>'; }).join('') || '<p class="muted" style="margin:0">No pups yet — pair Ranga with a wolf of his pack for the first litter.</p>';
      const sel = U.pupSel || (U.pupSel = { a: 0, b: st.list.length ? '' : -1 }), opt = cur => '<option value="0"' + (+cur === 0 && cur !== '' ? ' selected' : '') + '>🐺 Ranga (' + MD.data.pupFounder.traits.map(t => T[t].name).join(', ') + ')</option>' +
        '<option value="-1"' + (+cur === -1 && cur !== '' ? ' selected' : '') + '>🐾 ' + esc(MD.data.pupPackWolf.short) + ' (' + MD.data.pupPackWolf.traits.map(t => T[t].name).join(', ') + ')</option>' + st.list.map(p => '<option value="' + p.id + '"' + (+cur === p.id ? ' selected' : '') + '>' + esc(p.name) + ' (' + p.traits.map(t => T[t].name).join(', ') + ')</option>').join('');
      const c = PU.cost(), L = st.litter;
      const breed = L ? '<p style="margin:0">🐾 ' + esc(PU.parentName(L.a)) + ' × ' + esc(PU.parentName(L.b)) + ': the litter arrives in <b class="mono" data-until="' + L.end + '">' + MD.fmtTime(Math.max(0, L.end - Date.now()) / 1000) + '</b>.</p>'
        : '<div class="row" style="gap:6px;flex-wrap:wrap"><select class="btn" data-change="pupA">' + opt(sel.a) + '</select><span>×</span><select class="btn" data-change="pupB"><option value="">— pick a partner —</option>' + opt(sel.b) + '</select>' +
          '<button class="btn primary" data-action="pupBreed" data-can="pupBreed">Breed · ◆ ' + fmt(c.essence) + ' · 🦷 ' + c.wolfFang + '</button></div>' +
          '<p class="dim" style="font-size:12px;margin:6px 0 0">' + cfg.litter[0] + '–' + cfg.litter[1] + ' pups in ' + cfg.breedMin + ' min (real time, offline too). Each parent trait passes on ' + Math.round(cfg.inherit * 100) + '% of the time; ' + Math.round(cfg.mutate * 100) + '% chance of a new one (Alpha and Star Wolf only this way). Kennel ' + st.list.length + '/' + cfg.kennel + '.</p>';
      return head + '<div class="card"><div class="grid grid-2"><div><div class="kicker">Breeding</div>' + breed +
        '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Pack pups add their traits (+' + Math.round(cfg.perLevel * 100) + '% per level, max ' + cfg.maxLevel + ') and bite every ' + cfg.bite.cd + ' s in every fight — raids, dungeons and the Tower too. Only pups in the pack grow. They stay through reincarnation.</p></div>' +
        '<div><div class="kicker">Kennel · pack ' + st.pack.length + '/' + PU.packSize() + '</div><div class="pup-grid">' + pups + '</div></div></div></div>';
    },
    kitchen() {
      const KI = MD.kitchen, C = MD.data.kitchenConfig, T = MD.data.tastes, k = MD.state.kitchen;
      const head = '<div class="section-title"><h2>🍳 Shion\'s Kitchen</h2><span class="dim">' + (KI.chef() ? 'Unique Skill Chef: every meal turns out as she intends' : 'she insists on cooking for you') + '</span></div>';
      if (!KI.unlocked()) return head + '<div class="card dashed"><p class="dim" style="margin:0">Name <b>Shion</b> (she joins after the Orc Disaster) and she will cook for you. Whether that is a good thing is another matter.</p></div>';
      const m = KI.active();
      const meal = m ? '<div class="kitchen-meal' + (m.disaster && !m.devoured ? ' bad' : '') + '"><div class="kicker">Current meal · <span data-k="mealLeft"></span> left</div><b>' + esc(m.name) + '</b><div>' + PANELS.tempest.effText(m.tastes, m.mult) + '</div></div>'
        : '<div class="kitchen-meal empty"><div class="kicker">Current meal</div><span class="dim">Nothing. Your stomach is suspiciously safe.</span></div>';
      const avail = KI.ingredients().filter(id => MD.resources.itemCount(id) >= C.units);
      const sel = U.kitchen.sel.map(v => v && avail.indexOf(v) >= 0 ? v : null); U.kitchen.sel = sel;
      const opt = (i) => '<select class="btn" data-change="kitchenSel" data-i="' + i + '"><option value="">— ingredient ' + (i + 1) + ' —</option>' + avail.map(id => { const t = T[KI.tasteOf(id)];
        return '<option value="' + id + '"' + (sel[i] === id ? ' selected' : '') + '>' + t.icon + ' ' + esc(MD.data.items[id].name) + ' (' + t.name + ', have ' + fmt(MD.resources.itemCount(id)) + ')</option>'; }).join('') + '</select>';
      const full = sel.every(Boolean), d = full ? KI.dish(sel) : null, p = full ? KI.disasterChance(sel) : KI.disasterChance([]);
      const preview = full ? '<div>Dish: <b>' + esc(KI.dishName(d.tastes, d.cursed)) + '</b> · ' + PANELS.tempest.effText(d.tastes, d.mult) + ' for ' + C.mealMin + ' min' + (d.mult >= 1.5 && !d.cursed ? ' <span class="chip weak">focused ×' + C.focusMult + '</span>' : '') + '</div>'
        : '<div class="dim">Pick three ingredients (' + C.units + ' of each). Three of the same taste makes a focused dish (×' + C.focusMult + ').</div>';
      const risk = KI.chef() ? '<span class="chip weak">Chef: no disasters</span>' : '<span class="chip ' + (p > 0.35 ? 'bad' : '') + '" data-tip="Goes down with every meal Shion cooks' + (MD.tempest.named('shuna') ? ' and Shuna helps' : '; Shuna would help') + '. Cursed ingredients make it riskier but stronger.">Disaster chance ' + Math.round(p * 100) + '%</span>' +
        (KI.gluttony() ? ' <span class="chip weak" data-tip="A disaster still feeds you half the power instead of hurting you.">Gluttony devours disasters</span>' : ' <span class="chip" data-tip="Gluttony (Predator\'s evolution) would devour failed meals.">A failed meal is a debuff for ' + C.debuffMin + ' min</span>');
      const legend = Object.keys(T).map(t => '<span class="chip" data-tip="' + esc(T[t].text) + '">' + T[t].icon + ' ' + T[t].name + (T[t].stat ? ' · ' + (T[t].fmt === 'pct' ? '+' + MD.fmtPct(T[t].per) : '+' + T[t].per) + ' ' + T[t].text : '') + '</span>').join(' ');
      return head + '<div class="card kitchen"><div class="grid grid-2"><div>' + meal +
        '<p class="dim" style="font-size:12.5px;margin:10px 0 0">Meals cooked ' + k.cooked + ' · disasters ' + k.disasters + ' · dishes in the cookbook ' + Object.keys(k.book).length + (KI.chef() ? '' : ' · Chef awakens after ' + C.chefAt + ' meals') + '</p>' +
        '<div class="row" style="gap:4px;flex-wrap:wrap;margin-top:8px">' + legend + '</div></div>' +
        '<div><div class="kitchen-sel">' + opt(0) + opt(1) + opt(2) + '</div>' + preview + '<div class="row" style="gap:6px;margin:8px 0;flex-wrap:wrap">' + risk + '</div>' +
        '<button class="btn primary" data-action="cook" data-can="cook">Let Shion cook' + (m ? ' (replaces your meal)' : '') + '</button>' +
        (avail.length < 1 ? '<p class="dim" style="font-size:12.5px">You need ' + C.units + ' of a cookable material — most realm materials qualify.</p>' : '') + '</div></div></div>';
    },
    live(k) {
      if (U.tpView === 'trade') for (const c of MD.state.caravans.list) { const kt = k['cv_' + c.id], kb = k['cvb_' + c.id]; if (!kt) { U.markDirty('tempest'); break; }
        const left = Math.max(0, c.end - Date.now()); const t = MD.fmtTime(left / 1000) + ' left'; if (kt.textContent !== t) kt.textContent = t; setW(kb, 1 - left / Math.max(1, c.end - c.start)); }
      if (k.mealLeft) { const m = MD.kitchen.active(); const t = m ? MD.fmtTime((m.until - Date.now()) / 1000) : '—'; if (k.mealLeft.textContent !== t) k.mealLeft.textContent = t; } },
    assistText(a, id) {
      const as = a.assist, bits = [];
      if (as.mult) bits.push(as.mult + '× ATK ' + (as.element ? MD.data.elements[as.element].name.toLowerCase() : 'physical') + ' damage' + (as.pierce ? ', ignores ' + MD.fmtPct(as.pierce) + ' armour' : ''));
      for (const sx of as.statuses || []) bits.push(MD.data.statuses[sx.id].name.toLowerCase() + ' ' + sx.dur + 's' + (sx.id === 'stun' ? ' (interrupts)' : ''));
      if (as.heal) bits.push('heals ' + MD.fmtPct(as.heal) + ' HP');
      if (as.cleanse) bits.push('removes poison, burn, fear and curse marks');
      if (as.evade) bits.push('blocks your next incoming attack');
      if (id && MD.tempest.evolved(id)) return MD.tempest.assistName(id) + ' every ' + (+MD.tempest.cdOf(id).toFixed(1)) + 's: ' + bits.join(', ') + ' (evolved ×' + MD.data.tempestConfig.evo.assist + ')';
      return as.name + ' every ' + as.cd + 's: ' + bits.join(', ');
    },
    /** Town view: every building at a glance (click a tile to jump to its card). */
    townMap() {
      const TP = MD.tempest, B = MD.data.buildings;
      const tiles = Object.keys(B).map(id => { const b = B[id], l = TP.level(id), open = l > 0 || TP.buildingOpen(id), post = MD.state.tempest.posts[id];
        const cls = !open ? ' locked' : !l ? ' empty' : l >= b.max ? ' max' : '';
        return '<button class="town-tile' + cls + '" data-action="tpFocus" data-id="' + id + '" data-tip="' + esc(b.name) + (l ? ' — ' + esc(b.text(l)) : open ? ' — not built yet' : ' — locked') + (post && TP.named(post) ? ' · ' + esc(MD.data.allies[post].name) + ' is posted here' : '') + '">' +
          '<span class="tt-icon">' + (open ? b.icon : '🔒') + '</span><span class="tt-name">' + esc(b.name) + '</span>' +
          '<span class="tt-pips">' + Array.from({ length: b.max }, (_, i) => '<i class="' + (i < l ? 'on' : '') + '"></i>').join('') + '</span>' +
          (post && TP.named(post) ? '<span class="tt-post">' + MD.data.allies[post].icon + '</span>' : '') + '</button>'; }).join('');
      const built = Object.keys(B).filter(id => TP.level(id) > 0).length, lv = Object.keys(B).reduce((a, id) => a + TP.level(id), 0);
      return '<div class="card"><div class="card-head"><h2>🗺 Tempest</h2><span class="kicker">' + built + '/' + Object.keys(B).length + ' buildings · ' + lv + ' levels · population ' + fmt(TP.population()) + '</span></div><div class="town-map">' + tiles + '</div></div>';
    },
    /** Diplomacy: the Embassy and treaties. */
    diplomacy() {
      const DP = MD.diplomacy, T = MD.data.treaties;
      if (!DP.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>🕊 Embassy</b> (Town) to receive envoys: sign treaties with Blumund, the Armed Nation of Dwargon and the Beast Kingdom of Eurazania for lasting bonuses. Testarossa, once named, is the Embassy\'s specialist.</p></div>';
      const f = DP.factor();
      return '<div class="card"><div class="card-head"><h2>🕊 Diplomacy</h2><span class="kicker">' + Object.keys(MD.state.diplomacy.treaties).length + '/' + Object.keys(T).length + ' treaties · bonuses ×' + f.toFixed(2) + '</span></div><p class="muted" style="font-size:13px;margin:0">A treaty is signed once and works while the Embassy stands. Its bonus grows 5% per Embassy level' + (MD.tempest.postMult('embassy') > 1 ? ' and with the envoy posted there' : ' — and with an envoy posted there (Testarossa ×' + MD.data.tempestConfig.postSpecialty + ')') + '.</p></div>' +
        '<div class="grid grid-cards" style="align-items:start">' + Object.keys(T).map(id => { const t = T[id], ok = DP.signed(id), why = DP.why(id);
          const fx = Object.keys(t.mods).map(k => { const L = MOD_LABELS[k]; return L ? L(t.mods[k] * f) : k; }).join(', ');
          return '<div class="card tp-ally' + (ok ? ' named' : why.length ? ' locked' : '') + '"><div class="row between"><h3>' + t.icon + ' ' + esc(t.name) + '</h3><span class="chip">' + (ok ? 'Treaty ✓' : why.length ? 'Locked' : 'Ready') + '</span></div><div class="dim" style="font-size:12px">' + esc(t.ruler) + '</div>' +
            '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(t.desc) + '</p><ul class="fx"><li>' + esc(fx) + '</li></ul>' +
            (ok ? '' : why.length ? '<ul class="reqs">' + t.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>'
              : '<button class="btn primary sm" data-action="dpSign" data-id="' + id + '" data-can="dpSign:' + id + '">Sign · ' + costText(DP.cost(id)) + '</button>') + '</div>'; }).join('') + '</div>';
    },
    /** Tourism and the Founder's Festival (Town subtab). */
    tourism() {
      const TO = MD.tourism, C = MD.data.tourismConfig, st = MD.state.tourism;
      if (!TO.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>♨ Hot Spring Inn</b> and Tempest opens to the world: visitors arrive every hour and spend Essence (offline too), and every ' + C.festival.periodH + ' hours the <b>Founder\'s Festival</b> brings crowds and a Martial Arts Tournament.</p></div>';
      const on = TO.festivalOn(), vph = TO.visitorsPerHour(), eph = TO.essencePerHour();
      const fr = TO.frontier();
      const tour = '<div class="card"><div class="card-head"><h2>♨ Tourism</h2><span class="kicker">' + fmt(st.visitors) + ' visitors · ◆ ' + fmt(st.earned) + ' earned</span></div>' +
        '<div class="ds">' + fmt(vph) + ' visitors an hour' + (on ? ' <span class="c-good">(festival ×' + C.festival.visitors + ')</span>' : '') + ' · ◆ ' + fmt(eph) + ' an hour</div>' +
        '<div class="dim" style="font-size:12px">A visitor spends ' + MD.fmtPct(C.spendShare) + ' of what a monster of ' + esc(fr.zone.name) + ' (' + esc(MD.data.realms[fr.realm].name) + ') is worth. More visitors: Hot Spring Inn, Restaurant Street, the Colosseum, Festival Fame.</div></div>';
      let fest;
      if (!on) fest = '<div class="card"><div class="card-head"><h2>🎆 The Founder\'s Festival</h2><span class="kicker">next in <span data-until="' + TO.nextStart() + '">' + MD.fmtTime((TO.nextStart() - Date.now()) / 1000) + '</span></span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">Every ' + C.festival.periodH + ' hours, for ' + C.festival.durationMin + ' minutes (the same for everyone): ×' + C.festival.visitors + ' visitors, +' + MD.fmtPct(C.festival.mods.essencePct) + ' Essence and +' + MD.fmtPct(C.festival.mods.xpPct) + ' XP everywhere, and the Martial Arts Tournament — one entry per festival.</p>' +
        (st.tournaments ? '<div class="ds dim">Tournaments: ' + st.tournaments + ' · rounds won ' + st.wins + ' · champions ' + st.champions + '</div>' : '') + '</div>';
      else {
        const cand = Object.keys(MD.state.tempest.allies).filter(id => MD.tempest.active(id));
        if (cand.indexOf(U.champion) < 0) U.champion = cand.slice().sort((a, b) => TO.chance(b, 0) - TO.chance(a, 0))[0] || '';
        const ch = U.champion, held = TO.held();
        fest = '<div class="card" style="border-color:var(--good)"><div class="card-head"><h2>🎆 The Founder\'s Festival!</h2><span class="kicker">ends in <span data-until="' + TO.endsAt() + '">' + MD.fmtTime((TO.endsAt() - Date.now()) / 1000) + '</span></span></div>' +
          '<p class="muted" style="font-size:13px;margin:0 0 6px">Crowds from every nation: ×' + C.festival.visitors + ' visitors, +' + MD.fmtPct(C.festival.mods.essencePct) + ' Essence and +' + MD.fmtPct(C.festival.mods.xpPct) + ' XP everywhere.</p>' +
          (held ? '<div class="ds">🏆 This festival\'s tournament is over' + (st.log[0] ? ': ' + esc(MD.data.allies[st.log[0].ally].name) + ' won ' + st.log[0].won + '/' + C.tournament.rounds + ' rounds' : '') + '. Come back for the next festival.</div>'
            : !cand.length ? '<div class="ds dim">Name an ally to send a champion to the Martial Arts Tournament.</div>'
            : '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="dim">Champion:</span><select class="btn sm" data-change="tourChamp">' + cand.map(id => '<option value="' + id + '"' + (id === ch ? ' selected' : '') + '>' + MD.data.allies[id].icon + ' ' + esc(MD.data.allies[id].name) + ' (Lv ' + MD.tempest.allyLevel(id) + ')</option>').join('') + '</select>' +
              '<button class="btn primary sm" data-action="tourHold" data-can="tourHold">🏆 Enter the tournament</button></div>' +
              '<div class="ds">Opponents: ' + TO.foes(ch).map((f, i) => '<span data-tip="' + esc(f.desc) + '">' + esc(f.name) + '</span> <span class="dim">(' + MD.fmtPct(TO.chance(ch, i)) + ')</span>').join(' → ') + '</div>' +
              '<div class="dim" style="font-size:12px">Medals per round won: ' + C.tournament.medals.join(' / ') + ', +' + C.tournament.champion + ' for the title. Odds grow with the ally\'s level, rank and evolution.</div>') + '</div>';
      }
      return tour + fest;
    },
    /** Ramiris' Labyrinth under Tempest: guardians, adventurers, masters. */
    labyrinth() {
      const LB = MD.labyrinth, C = MD.data.labyrinthConfig, st = MD.state.labyrinth, M = MD.data.labyrinthMasters, E = MD.data.enemies;
      if (!LB.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Ramiris wants to move her labyrinth under Tempest. Reach <b>floor 10</b> in any dungeon, then build the <b>🌀 Labyrinth Gate</b> (Town): place fully analysed monsters as floor guardians, and adventurers will pay to delve — offline too. Labyrinth Masters join later.</p></div>';
      const cands = LB.candidates().sort((a, b) => LB.guardianBonus(b) - LB.guardianBonus(a));
      const head = '<div class="card"><div class="card-head"><h2>🌀 Ramiris\' Labyrinth</h2><span class="kicker">' + fmt(st.adventurers) + ' adventurers · ◆ ' + fmt(st.earned) + ' earned</span></div>' +
        '<div class="ds">' + fmt(LB.adventurersPerHour()) + ' adventurers an hour' + (MD.tourism.festivalOn() ? ' <span class="c-good">(festival ×' + C.festival + ')</span>' : '') + ' · ◆ ' + fmt(LB.essencePerHour()) + ' an hour · guardians and masters +' + MD.fmtPct(LB.bonus()) + '</div>' +
        '<p class="dim" style="font-size:12px;margin:4px 0 0">Nobody really dies in here — Ramiris revives the ones who fall, and they pay to try again. A guardian adds ' + MD.fmtPct(C.guardianBase) + ' + ' + MD.fmtPct(C.guardianPerStep) + ' per realm step of its home (bosses ×' + C.bossFactor + '); every master +' + MD.fmtPct(C.masterBonus) + '. Only fully analysed monsters can guard a floor.</p></div>';
      const floors = '<div class="section-title"><h2>Floors</h2><span class="dim">one guardian per floor · more floors with the Gate</span></div><div class="grid grid-cards" style="align-items:start">' +
        Array.from({ length: LB.level() }, (_, i) => { const g = E[st.floors[i]] ? st.floors[i] : '';
          const opts = '<option value="">— empty —</option>' + (g ? '<option value="' + g + '" selected>' + E[g].icon + ' ' + esc(E[g].name) + '</option>' : '') + cands.map(id => '<option value="' + id + '">' + E[id].icon + ' ' + esc(E[id].name) + ' (+' + MD.fmtPct(LB.guardianBonus(id)) + ')</option>').join('');
          return '<div class="card"><div class="row between"><h3>Floor ' + (i + 1) + '</h3>' + (g ? '<span class="chip">+' + MD.fmtPct(LB.guardianBonus(g)) + '</span>' : '<span class="chip weak">empty</span>') + '</div>' +
            '<select class="btn sm" style="margin-top:6px;max-width:100%" data-change="lbFloor" data-f="' + i + '">' + opts + '</select></div>'; }).join('') + '</div>';
      const masters = '<div class="section-title"><h2>Labyrinth Masters</h2></div><div class="grid grid-cards" style="align-items:start">' + Object.keys(M).map(id => { const m = M[id], has = LB.master(id), why = LB.masterWhy(id);
        const fx = Object.keys(m.mods).map(k => { const f = MOD_LABELS[k]; return f ? f(m.mods[k]) : k; }).join(', ');
        return '<div class="card tp-ally' + (has ? ' named' : why.length ? ' locked' : '') + '"><div class="row between"><h3>' + (has || !why.length ? m.icon + ' ' + esc(m.name) : '❔ ???') + '</h3><span class="chip">' + (has ? 'Master' : why.length ? 'Locked' : 'Ready') + '</span></div>' +
          (has || !why.length ? '<div class="dim" style="font-size:12px">' + esc(m.title) + '</div><p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(m.desc) + '</p>' : '') +
          '<ul class="fx"><li>' + esc(fx) + ', +' + MD.fmtPct(C.masterBonus) + ' adventurers</li></ul>' +
          (has ? '' : why.length ? '<ul class="reqs">' + m.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>'
            : '<button class="btn primary sm" data-action="lbRecruit" data-id="' + id + '" data-can="lbRecruit:' + id + '">Invite · ◆ ' + fmt(m.cost) + '</button>') + '</div>'; }).join('') + '</div>';
      return head + floors + masters;
    },
    /** Tempest Army: missions to other realms. */
    army() {
      const AR = MD.army, C = MD.data.armyConfig, UN = MD.data.armyUnits, st = MD.state.army, o = U.army;
      if (!AR.unlocked()) return '<div class="card dashed"><p class="dim" style="margin:0">Build the <b>🏯 Barracks</b> (Town) and the Federation\'s army can march: name a commander and their corps takes timed missions to the realms you have reached, bringing back Essence and the monsters\' materials — offline too.</p></div>';
      const free = Object.keys(UN).filter(id => AR.ready(id) && !AR.busy(id)), targets = AR.targets();
      if (o.unit && free.indexOf(o.unit) < 0) o.unit = '';
      if (!o.unit && free.length) o.unit = free[0];
      if (!o.realm || targets.indexOf(o.realm) < 0) o.realm = MD.state.realm.current && targets.indexOf(MD.state.realm.current) >= 0 ? MD.state.realm.current : targets[0];
      let plan = '';
      if (o.unit && o.realm) {
        const rk = AR.risk(o.unit, o.realm, o.hours), h = AR.haul(o.unit, o.realm, o.hours), z = AR.zoneOf(o.realm);
        const its = Object.keys(h.items).filter(k => h.items[k] >= 1 && MD.data.items[k]).sort((a, b) => h.items[b] - h.items[a]).slice(0, 5).map(k => MD.data.items[k].icon + ' ~' + fmt(Math.floor(h.items[k])) + ' ' + esc(MD.data.items[k].name)).join(', ');
        plan = '<div class="ds" style="margin-top:8px">Fights in <b>' + esc(z.name) + '</b> · expected ◆ ' + fmt(h.essence) + (its ? ', ' + its : '') + '</div>' +
          '<div class="ds">Risk of a rout: <span class="' + (rk > 0.3 ? 'c-bad' : rk > 0.1 ? 'c-warn' : 'c-good') + '">' + MD.fmtPct(rk) + '</span> <span class="dim">(a routed corps brings back ' + MD.fmtPct(C.routKeep) + ')</span></div>';
      }
      const form = '<div class="card"><div class="card-head"><h2>⚔ Missions</h2><span class="kicker">' + st.missions.length + '/' + AR.slots() + ' marching · ' + st.done + ' returned' + (st.routed ? ' · ' + st.routed + ' routed' : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0 0 8px">A corps clears the furthest zone you have opened in a realm and brings back ' + MD.fmtPct(C.essenceShare) + ' of the Essence and some of the materials. Beyond a corps\' reach (realm steps it can handle) the risk of a rout grows; levels and an evolved commander extend it.</p>' +
        (free.length ? '<div class="row" style="gap:8px;flex-wrap:wrap"><select class="btn sm" data-change="armyUnit">' + free.map(id => '<option value="' + id + '"' + (o.unit === id ? ' selected' : '') + '>' + UN[id].icon + ' ' + esc(UN[id].name) + ' (Lv ' + AR.level(id) + ')</option>').join('') + '</select>' +
          '<select class="btn sm" data-change="armyRealm">' + targets.map(r => '<option value="' + r + '"' + (o.realm === r ? ' selected' : '') + '>' + esc(MD.data.realms[r].name) + '</option>').join('') + '</select>' +
          C.hours.map(hh => '<button class="btn sm' + (+o.hours === hh ? ' on' : '') + '" data-action="armyHours" data-v="' + hh + '">' + hh + 'h</button>').join('') +
          '<button class="btn primary sm" data-action="armySend" data-can="armySend">March</button></div>' + plan
          : '<p class="dim" style="margin:0">' + (Object.keys(UN).some(id => AR.ready(id)) ? 'Every corps is on a mission or the slots are full.' : 'Name a commander (Gobta, Benimaru, Shion, Geld, Gabiru or Souei) to raise their corps.') + '</p>') + '</div>';
      const marching = st.missions.length ? '<div class="section-title"><h2>On the march</h2></div><div class="grid grid-cards">' + st.missions.map(m => { const d = UN[m.unit], z = MD.data.realms[m.realm].zones.find(x => x.id === m.zone);
        return '<div class="card"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">' + m.hours + 'h</span></div><div class="ds">' + esc(MD.data.realms[m.realm].name) + (z ? ' · ' + esc(z.name) : '') + '</div>' +
          '<div class="ds">Back in <span data-until="' + m.end + '">' + MD.fmtTime((m.end - Date.now()) / 1000) + '</span> · risk ' + MD.fmtPct(m.risk) + '</div>' +
          '<button class="btn sm" style="margin-top:6px" data-action="armyRecall" data-id="' + m.id + '" data-tip="Call them back now: they bring nothing home.">Recall</button></div>'; }).join('') + '</div>' : '';
      const corps = '<div class="section-title"><h2>Corps</h2><span class="dim">a corps marches once its commander is named</span></div><div class="grid grid-cards" style="align-items:start">' + Object.keys(UN).map(id => {
        const d = UN[id], a = MD.data.allies[d.commander], ok = AR.ready(id), u = st.units[id] || { xp: 0, missions: 0, routs: 0 }, lv = AR.level(id);
        if (!ok) return '<div class="card tp-ally locked"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">🔒</span></div><div class="dim" style="font-size:12.5px">Commander: ' + (MD.evolution.checkAll(a.req).ok ? esc(a.name) : '???') + ' (name them in Allies)</div></div>';
        const next = Math.pow(lv + 1, 2) * 2;
        return '<div class="card tp-ally named"><div class="row between"><h3>' + d.icon + ' ' + esc(d.name) + '</h3><span class="chip">Lv ' + lv + '</span></div><div class="dim" style="font-size:12px">' + a.icon + ' ' + esc(a.name) + (AR.evolved(id) ? ' · 🌾 evolved' : '') + '</div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(d.desc) + '</p><ul class="fx"><li>Reach: ' + AR.reach(id) + ' realm steps</li><li>Pace ×' + d.pace + ' · Essence ×' + (+AR.lootMult(id).toFixed(2)) + ' · materials ×' + (+AR.matMult(id).toFixed(2)) + ' · risk ×' + d.risk + '</li>' +
          (lv < C.maxLevel ? '<li class="dim">' + fmt(u.xp) + '/' + fmt(next) + ' XP to the next level</li>' : '') + '<li class="dim">' + u.missions + ' mission' + (u.missions === 1 ? '' : 's') + (u.routs ? ', ' + u.routs + ' routed' : '') + '</li></ul>' +
          (AR.busy(id) ? '<span class="chip weak">On a mission</span>' : '') + '</div>';
      }).join('') + '</div>';
      const log = st.log.length ? '<div class="section-title"><h2>Returned</h2></div><div class="card"><ul class="fx">' + st.log.map(e => '<li' + (e.routed ? ' class="c-warn"' : '') + '>' + UN[e.unit].icon + ' ' + esc(UN[e.unit].name) + ' · ' + esc(MD.data.realms[e.realm].name) + ' (' + e.hours + 'h)' + (e.routed ? ' — routed' : '') + ': ◆ ' + fmt(e.essence) +
        Object.keys(e.items || {}).slice(0, 4).map(k => MD.data.items[k] ? ', ' + MD.data.items[k].icon + ' ' + e.items[k] : '').join('') + '</li>').join('') + '</ul></div>' : '';
      return form + marching + corps + log;
    },
    /** Harvest Festival card: evolve every ready ally at once (one festival, they sleep together). */
    festival() {
      const TP = MD.tempest, E = MD.data.tempestConfig.evo;
      if (!MD.evolution.checkAll(E.req).ok) return '';
      const ready = TP.evoReady(), asleep = Object.keys(MD.state.tempest.allies).filter(id => TP.sleeping(id));
      const done = Object.keys(MD.data.allyEvolutions).filter(id => TP.evolved(id)).length, total = Object.keys(MD.data.allyEvolutions).length;
      return '<div class="card"><div class="card-head"><h2>🌾 Harvest Festival</h2><span class="kicker">' + done + '/' + total + ' evolved' + (MD.state.tempest.festivals ? ' · ' + MD.state.tempest.festivals + ' festival' + (MD.state.tempest.festivals > 1 ? 's' : '') : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">You awoke as a True Demon Lord, and the souls flow on to the ones you named. An ally at level ' + E.minLevel + '+ can evolve: they sleep for ' + E.sleepH + 'h (no aura, assist or post — offline counts), then wake with aura ×' + E.aura + ', assist ×' + E.assist + ' every ×' + E.cd + ' the time, and a level cap of ' + E.maxLevel + '.</p>' +
        (asleep.length ? '<p style="font-size:13px;margin:6px 0 0">💤 Sleeping: ' + asleep.map(id => esc(MD.data.allies[id].name) + ' <span class="dim">(<span data-until="' + MD.state.tempest.allies[id].sleepUntil + '">' + MD.fmtTime((MD.state.tempest.allies[id].sleepUntil - Date.now()) / 1000) + '</span>)</span>').join(', ') + '</p>' : '') +
        (ready.length > 1 ? '<button class="btn primary sm" style="margin-top:8px" data-action="tpFestival" data-can="tpFestival">Evolve all ready (' + ready.length + ') · ' + costText(TP.festivalCost()) + '</button>' : '') + '</div>';
    },
    build() {
      const TP = MD.tempest, st = MD.state, tp = st.tempest;
      if (!TP.unlocked()) return '<div class="card"><div class="card-head"><h2>🏘 Tempest</h2><span class="chip">Locked</span></div><p class="muted">Name the wolf pack and the goblins — evolve into a <b>Demon Slime</b> — and a town will grow around you: buildings that strengthen you, and named allies who fight at your side.</p></div>';
      const allyOpts = cur => '<option value="">— nobody —</option>' + Object.keys(tp.allies).filter(id => !TP.sleeping(id)).map(id => { const where = TP.inParty(id) ? ' (in party)' : TP.postOf(id) && id !== cur ? ' (posted elsewhere)' : ''; return '<option value="' + id + '"' + (cur === id ? ' selected' : '') + '>' + esc(MD.data.allies[id].name) + where + '</option>'; }).join('');
      const buildings = Object.keys(MD.data.buildings).map(id => {
        const b = MD.data.buildings[id], l = TP.level(id), max = l >= b.max, post = tp.posts[id], spec = Object.keys(MD.data.allies).filter(a => MD.data.allies[a].post === id).map(a => MD.data.allies[a].name);
        return '<div class="card tp-building" id="tpb-' + id + '"><div class="row between"><h3>' + b.icon + ' ' + esc(b.name) + '</h3><span class="chip">Lv ' + l + '/' + b.max + '</span></div>' +
          '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(b.desc) + '</p>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(b.text(l)) + (TP.postMult(id) > 1 ? ' <span class="c-good">×' + TP.postMult(id) + ' (' + esc(MD.data.allies[post].name) + ')</span>' : '') : '<span class="dim">Not built</span>') + '</div>' +
          (max ? '' : '<div class="ds dim">Next: ' + esc(b.text(l + 1)) + '</div>') +
          (b.req && !TP.buildingOpen(id) ? '<ul class="reqs">' + b.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>' : '') +
          '<label class="row" style="margin-top:6px;font-size:12.5px"><span class="dim">Post an ally:</span><select class="btn sm" data-change="tpPost" data-b="' + id + '">' + allyOpts(post) + '</select></label>' +
          (spec.length ? '<div class="dim" style="font-size:12px">Specialist: ' + esc(spec.join(', ')) + ' (×' + MD.data.tempestConfig.postSpecialty + '; anyone else ×' + MD.data.tempestConfig.postOther + ')</div>' : '<div class="dim" style="font-size:12px">Any ally here: ×' + MD.data.tempestConfig.postOther + '</div>') +
          (max ? '<span class="chip weak" style="margin-top:6px">Max level</span>' : '<button class="btn sm" style="margin-top:6px" data-action="tpBuild" data-id="' + id + '" data-can="tpBuild:' + id + '">' + (l ? 'Upgrade' : 'Build') + ' · ' + costText(TP.cost(id)) + '</button>') + '</div>';
      }).join('');
      const allies = Object.keys(MD.data.allies).map(id => {
        const a = MD.data.allies[id], named = TP.named(id), reqOk = MD.evolution.checkAll(a.req).ok;
        if (!named) {
          const reqs = '<ul class="reqs">' + a.req.map(q => { const c = MD.evolution.check(q); return '<li class="' + (c.ok ? 'ok' : '') + '">' + (c.ok ? '✓' : '✗') + ' ' + esc(c.text) + '</li>'; }).join('') + '</ul>';
          return '<div class="card tp-ally' + (reqOk ? '' : ' locked') + '"><div class="row between"><h3>' + (reqOk ? a.icon + ' ' + esc(a.name) : '❔ ???') + '</h3><span class="chip">' + (reqOk ? 'Ready to name' : 'Unnamed') + '</span></div>' +
            (reqOk ? '<p class="muted" style="font-size:12.5px;margin:4px 0">' + esc(a.desc) + '</p>' : '') + reqs +
            (reqOk ? '<button class="btn primary sm" data-action="tpName" data-id="' + id + '" data-can="tpName:' + id + '">Name · ◆ ' + fmt(a.cost) + '</button>' : '') + '</div>';
        }
        const lvl = TP.allyLevel(id), pw = TP.allyPower(id), inP = TP.inParty(id), post = TP.postOf(id), evo = TP.evolved(id), zz = TP.sleeping(id), ed = TP.evoDef(id);
        const aura = Object.keys(a.aura).map(k => { const f = MOD_LABELS[k]; return f ? f(a.aura[k] * pw * TP.auraF(id)) : k; }).join(', ');
        const why = ed && !evo ? TP.evoWhy(id) : [];
        const evoHtml = zz ? '<div class="ds c-good">💤 Evolution sleep — wakes in <span data-until="' + MD.state.tempest.allies[id].sleepUntil + '">' + MD.fmtTime((MD.state.tempest.allies[id].sleepUntil - Date.now()) / 1000) + '</span> → ' + esc(ed.title) + '</div>'
          : evo ? '<div class="ds dim" style="font-size:12px">🌾 ' + esc(ed.text) + '</div>'
          : ed && MD.evolution.checkAll(MD.data.tempestConfig.evo.req).ok ? (why.length ? '<div class="ds dim" style="font-size:12px">🌾 Evolution: ' + esc(why.join(', ')) + '</div>' : '<button class="btn sm primary" style="margin-top:6px" data-action="tpEvolve" data-id="' + id + '" data-can="tpEvolve:' + id + '">🌾 Evolve → ' + esc(ed.title) + ' · ' + costText(TP.evoCost(id)) + '</button>') : '';
        return '<div class="card tp-ally named' + (inP ? ' in-party' : '') + (zz ? ' locked' : '') + '"><div class="row between"><h3>' + a.icon + ' ' + esc(a.name) + '</h3><span class="chip">' + (evo ? '🌾 ' : '') + 'Lv ' + lvl + (lvl >= TP.maxLevel(id) ? ' (max)' : '') + '</span></div><div class="dim" style="font-size:12px">' + esc(TP.titleOf(id)) + '</div>' +
          '<ul class="fx"><li>Aura (in party): ' + esc(aura) + '</li><li>' + esc(PANELS.tempest.assistText(a, id)) + (pw > 1 ? ' <span class="dim">(power ×' + pw.toFixed(2) + ')</span>' : '') + '</li>' +
          (a.post ? '<li>Specialist: ' + esc(MD.data.buildings[a.post].name) + '</li>' : '') + '</ul>' +
          '<div class="row">' + (zz ? '' : inP ? '<button class="btn sm on" data-action="tpLeave" data-id="' + id + '">In party · remove</button>' : '<button class="btn sm" data-action="tpJoin" data-id="' + id + '" data-can="tpJoin:' + id + '">Join party</button>') +
          (post ? '<span class="chip weak">Posted: ' + esc(MD.data.buildings[post].name) + '</span>' : '') + '</div>' + evoHtml + '</div>';
      }).join('');
      const party = tp.party.map(id => MD.data.allies[id].icon + ' ' + esc(MD.data.allies[id].name)).join(', ') || '<span class="dim">nobody</span>';
      const V = U.tpView, AR = MD.army;
      const tabs = '<div class="subtabs">' + [['town', '🏘 Town', ''],
        ['allies', '👥 Allies', Object.keys(tp.allies).length + '/' + Object.keys(MD.data.allies).length],
        ['labyrinth', '🌀 Labyrinth' + (MD.labyrinth.unlocked() ? '' : ' 🔒'), MD.labyrinth.unlocked() ? MD.labyrinth.guardians().length + '/' + MD.labyrinth.level() : ''],
        ['diplomacy', '🕊 Diplomacy' + (MD.diplomacy.unlocked() ? '' : ' 🔒'), MD.diplomacy.unlocked() ? Object.keys(MD.state.diplomacy.treaties).length + '/' + Object.keys(MD.data.treaties).length : ''],
        ['army', '⚔ Army' + (AR.unlocked() ? '' : ' 🔒'), AR.unlocked() ? AR.st().missions.length + '/' + AR.slots() : ''],
        ['life', '🍲 Daily Life', ''], ['trade', '🐎 Trade', MD.caravans.unlocked() ? MD.state.caravans.list.length + '/' + MD.caravans.slots() : '']]
        .map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="tpView" data-v="' + t[0] + '">' + t[1] + (t[2] ? ' <span class="dim">' + t[2] + '</span>' : '') + '</button>').join('') + '</div>';
      const body = V === 'allies' ? PANELS.tempest.festival() + '<div class="section-title"><h2>Named allies</h2><span class="dim">naming costs Essence — the magicules transform them</span></div><div class="grid grid-cards">' + allies + '</div>'
        : V === 'army' ? PANELS.tempest.army()
        : V === 'labyrinth' ? PANELS.tempest.labyrinth()
        : V === 'life' ? PANELS.tempest.kitchen() + PANELS.tempest.senshi() + PANELS.tempest.pups() + PANELS.tempest.shadows()
        : V === 'trade' ? PANELS.tempest.caravans()
        : V === 'diplomacy' ? PANELS.tempest.diplomacy()
        : PANELS.tempest.townMap() + PANELS.tempest.tourism() + '<div class="section-title"><h2>Buildings</h2></div><div class="grid grid-cards">' + buildings + '</div>';
      return '<div class="card"><div class="card-head"><h2>🏘 Jura Tempest Federation</h2><span class="kicker">population ' + fmt(TP.population()) + ' · ' + Object.keys(tp.allies).length + ' named</span></div>' +
        '<p class="muted" style="font-size:13px;margin:0">Party (' + tp.party.length + '/' + TP.partySize() + '): ' + party + ' <span class="dim">— party allies lend their aura and assist in every fight (raids, dungeons and the Tower too); an ally either fights or works at a building.</span></p></div>' +
        tabs + body;
    }
  };
})(window.MD);

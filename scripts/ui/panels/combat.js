/* ui/panels/combat.js — the combat panel (PANELS.combat).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { bar, esc, fmt, PANELS, setCls, setHTML, setText, setW, tierOf, toggle, U, affinityChips, approx, statusChips } = K;

  /* ---------------- Combat ---------------- */
  PANELS.combat = {
    /** The live card of the current style's feature (v1.105.0): Analysis Report, Exploit, Aha's masks, Results Screen. */
    /** Simulated Run (v1.107.0): the blessing pick and the run's blessings, at the top of the Combat tab's right column. */
    simrunHTML() {
      const SR = MD.simrun, r = SR.run(); if (!r) return '';
      const BL = MD.data.simrunBlessings, P = MD.data.starrailConfig.paths, stars = n => '★'.repeat(n);
      const chip = id => { const b = BL[id]; return '<span class="chip sr-chip sr-' + b.path + '" data-tip="' + esc(P[b.path].name + ' ' + stars(b.star) + ': ' + b.text) + '">' + P[b.path].icon + ' ' + esc(b.name) + '</span>'; };
      if (r.offer) return '<div class="card style-card sr-pick"><div class="card-head"><h2>✦ Choose a blessing</h2><span class="dim">' + (r.fight === 1 && !r.wins ? 'before the first fight' : 'fight ' + r.fight + ' next') + '</span></div><div class="sr-offer">' +
        r.offer.ids.map(id => { const b = BL[id], cnt = SR.count(b.path); return '<button class="sr-card sr-' + b.path + (b.path !== r.path ? ' other' : '') + '" data-action="srPick" data-id="' + id + '"><span class="sr-stars">' + stars(b.star) + '</span><b>' + esc(b.name) + '</b><span class="dim">' + P[b.path].icon + ' ' + esc(P[b.path].name) + (cnt ? ' · you hold ' + cnt : '') + '</span><span>' + esc(b.text) + '</span></button>'; }).join('') +
        '</div><p class="dim" style="margin:6px 0 0;font-size:12px">' + (r.res ? '' : 'Hold ' + MD.data.simrunConfig.resonanceAt + ' blessings of one Path to wake its Resonance. ') + 'Herta picks the first one for you after a minute.' + (MD.mgs.has('hertaMagic') ? ' <button class="btn sm" data-action="simReroll"' + (MD.mgs.canReroll(r) ? '' : ' disabled') + ' data-tip="It\'s Magic, I Added Some Magic: one free reroll of the offer per fight.">✦ Reroll (' + (MD.mgs.canReroll(r) ? 'free this fight' : 'used') + ')</button>' : '') + '</p></div>';
      return '<div class="card style-card sr-held"><div class="card-head"><h2>✦ Blessings</h2>' + (r.res ? '<span class="chip good" data-tip="' + esc(MD.data.simrunResonance[r.res].text) + '">' + esc(MD.data.simrunResonance[r.res].name) + '</span>' : '') + '</div>' +
        (r.picks.length ? '<div class="row" style="gap:4px;flex-wrap:wrap">' + r.picks.map(chip).join('') + '</div>' : '<p class="dim" style="margin:0">None yet.</p>') + '</div>';
    },
    styleHTML() {
      const ST = MD.styles, S = ST.st(), look = ST.look(), f = MD.combat.rt.fight, pct = v => Math.round(v * 100) + '%';
      const card = (cls, t, b) => '<div class="card style-card ' + cls + '"><div class="card-head"><h2>' + t + '</h2></div>' + b + '</div>';
      const list = (rows, empty) => rows.length ? '<ul class="fx">' + rows.map(r => '<li>' + esc(r.k) + ' <b>' + pct(r.pct) + '</b></li>').join('') + '</ul>' : '<p class="dim" style="margin:0">' + empty + '</p>';
      if (look === 'sage') {
        if (MD.codes.silent()) return '';
        const r = S.report, fc = S.forecast, out = [];
        if (fc && f && f.enemy && f.enemy.name === fc.enemy && f.enemy.boss) out.push('<div class="style-line"><b>Forecast · ' + esc(fc.enemy) + ':</b> ' + (fc.win ? 'you should win' : 'you are likely to lose') + ' (odds ×' + fc.margin.toFixed(2) + '). This fight is decided by <b>' + fc.need + '</b>.</div>');
        if (r) { out.push('<div class="style-line"><b>' + (r.won ? '✓ Victory' : '✗ Defeat') + ' · ' + esc(r.enemy) + '</b> <span class="dim">in ' + r.secs + ' s</span></div>' +
          '<div class="grid grid-2"><div><div class="kicker">Your damage</div>' + list(r.dealt, 'None recorded.') + '</div><div><div class="kicker">Damage taken</div>' + list(r.taken, 'Nothing hit you.') + '</div></div>' +
          (r.next ? '<div class="style-line"><b>Next step:</b> ' + esc(r.next.name) + ' for ◆ ' + fmt(r.next.cost) + (r.next.can ? ' (you can afford it now)' : '') + '.</div>' : '')); }
        if (!out.length) return '';
        const who = MD.evolution.uniqueName('greatSage');
        return card('sage-report', '◉ ' + esc(who) + ' · Analysis Report', out.join(''));
      }
      if (look === 'silverWolf') {
        const x = f && f.exploit;
        if (x) { const left = Math.max(0, Math.ceil((x.until - Date.now()) / 1000));
          return card('exploit', '🐺 EXPLOIT · ' + left + ' s', '<div class="exploit-seq">' + x.seq.map((g, i) => '<span class="' + (i < x.i ? 'done' : i === x.i ? 'cur' : '') + '">' + g + '</span>').join('') + '</div>' +
            '<div class="exploit-pad">' + x.pool.map(g => '<button class="btn" data-action="exploitPress" data-v="' + esc(g) + '">' + g + '</button>').join('') + '</div><p class="dim" style="margin:6px 0 0;font-size:12px">Enter the sequence in order.</p>'); }
        if (ST.exploitReady()) return card('exploit', '🐺 EXPLOIT', '<p style="margin:0 0 8px">A boss. Implant a bug: solve the sequence in ' + MD.data.styleConfig.exploit.secs + ' s and it is weak to every hit for ' + MD.data.styleConfig.exploit.dur + ' s.</p><button class="btn primary" data-action="exploitStart">Run exploit.exe</button>');
        if (f && f.enemy && f.enemy.bug && f.elapsed < f.enemy.bug.until) return card('exploit', '🐺 BUG ACTIVE', '<p style="margin:0">' + esc(f.enemy.name) + ' is weak to every hit for <b>' + Math.ceil(f.enemy.bug.until - f.elapsed) + ' s</b>.</p>');
        return '';
      }
      if (look === 'aha') {
        const m = S.mask, now = MD.state.meta.playtime, A = MD.data.ahaMasks;
        if (m.offer) return card('masks', '🎭 Aha\'s Masquerade · ' + Math.ceil(m.until - now) + ' s', '<p class="dim" style="margin:0 0 8px">Pick one. Aha promises at least one is a joke.</p><div class="mask-row">' +
          m.offer.map(id => '<button class="btn mask-btn" data-action="takeMask" data-id="' + id + '"><span class="mask-ic">' + A[id].icon + '</span><b>' + esc(A[id].name) + '</b><span class="dim">' + esc(A[id].text) + '</span></button>').join('') + '</div>');
        if (m.active && now < m.activeUntil) return card('masks', '🎭 ' + esc(A[m.active].name), '<p style="margin:0">' + esc(A[m.active].text) + ' <span class="dim">' + Math.ceil(m.activeUntil - now) + ' s left.</span></p>');
        return card('masks', '🎭 Aha\'s Masquerade', '<p class="dim" style="margin:0">The next masks in ' + MD.fmtTime(Math.max(0, (m.next || now + MD.data.styleConfig.mask.every) - now)) + ' of play.</p>');
      }
      if (look === 'blood') {
        const r = S.last; if (!r) return card('results', '🩸 RESULTS', '<p class="dim" style="margin:0">Win a zone fight to be ranked.</p>');
        const key = MD.state.realm.current + ':' + MD.state.realm.zone, best = S.ranks[key], R = MD.data.realms[MD.state.realm.current], main = R.zones.filter(z => !z.secret), ps = main.filter(z => S.ranks[R.id + ':' + z.id] === 5).length;
        return card('results', '🩸 RESULTS', '<div class="uk-res"><div class="uk-res-rank r-' + r.rank + '">' + r.rank + '</div><dl class="kv"><dt>Enemy</dt><dd>' + esc(r.enemy) + '</dd><dt>Time</dt><dd>' + r.secs + ' s</dd><dt>Damage taken</dt><dd>' + pct(r.hurt) + ' of max HP</dd><dt>Skills used</dt><dd>' + r.skills + '</dd><dt>Best here</dt><dd>' + (best != null ? ['D', 'C', 'B', 'A', 'S', 'P'][best] : '—') + '</dd></dl></div>' +
          '<p class="dim" style="margin:6px 0 0;font-size:12px">P-ranks in ' + esc(R.name) + ': ' + ps + ' / ' + main.length + (S.badges[R.id] ? ' · 🩸 badge earned' : ' · all of them earn a badge') + '. Badges: ' + Object.keys(S.badges).length + '.</p>');
      }
      return '';
    },
    build() {
      const st = MD.state, prog = MD.combat.progress(), zones = MD.combat.realm().zones, z = MD.combat.zone();
      const auto = MD.sage.has('autocast'), routine = MD.combat.automation();
      let opts = '';
      zones.forEach((zz, i) => { if (MD.combat.zoneOpen(i)) opts += '<option value="' + i + '"' + (i === MD.combat.zi() ? ' selected' : '') + '>' + (zz.secret ? '✧ ' : (zones.slice(0, i + 1).filter(q => !q.secret).length) + '. ') + esc(zz.name) + (MD.combat.zoneCleared(i) ? ' ✓' : '') + '</option>'; });
      // Every slot is a .slot-wrap: the button on top and a control row below. The control row is always reserved once
      // Auto-Cast exists, so all buttons in the grid have the same height and the toggles line up.
      const ctl = inner => auto || inner ? '<div class="slot-auto">' + (inner || '') + '</div>' : '';
      const wrap = (btn, inner) => '<div class="slot-wrap">' + btn + ctl(inner) + '</div>';
      const slots = st.loadout.map((id, i) => {
        if (!id) return wrap('<button class="slot empty" data-action="tab" data-tab="abilities"><span class="nm">Empty slot ' + (i + 1) + '</span><span class="meta">Equip in Abilities</span></button>');
        const d = MD.data.abilities[id], modes = MD.evolution.hasModes(id);
        return wrap('<button class="slot" data-action="cast" data-slot="' + i + '" data-can="cast:' + i + '" data-k="slot' + i + '" data-tip="' + esc(d.description) + ' (key ' + (i + 1) + ')">' +
          '<span class="key">' + (i + 1) + '</span><span class="nm">' + esc(MD.abilities.displayName(id)) + '</span><span class="meta" data-k="slotm' + i + '"></span><span class="cd" data-k="slotcd' + i + '"></span></button>',
          (auto ? toggle(st.autoCast[id], 'toggleAuto', 'Auto', 'data-id="' + id + '"') : '') +
          (modes ? '<button class="btn sm ghost" data-action="cycleMode" data-id="' + id + '" data-can="modeSwitch:' + id + '" data-tip="Switch mode (' + MD.evolution.MODE_SWITCH_CD + 's cooldown in combat)">⇄ mode</button>' : ''));
      }).join('');
      // Stand slot (JoJo): shown once you own a Stand or have reached the JoJo realm
      const hasStands = Object.keys(st.abilities).some(id => MD.abilities.isStand(id)), sid = st.stand;
      const standSlot = !(hasStands || st.realm.unlocked.jojo) ? '' : !sid
        ? wrap('<button class="slot stand empty" data-action="tab" data-tab="abilities"><span class="key">S</span><span class="nm">「Stand」 empty</span><span class="meta">' + (hasStands ? 'Summon one in Abilities' : 'Copy one from a Stand user') + '</span></button>')
        : wrap('<button class="slot stand" data-action="castStand" data-can="castStand" data-k="standslot" data-tip="' + esc(MD.data.abilities[sid].description) + ' (key S)"><span class="key">S</span><span class="nm">「' + esc(MD.abilities.displayName(sid)) + '」</span><span class="meta" data-k="standm"></span><span class="cd" data-k="standcd"></span></button>',
          auto ? toggle(st.autoCast[sid], 'toggleAuto', 'Auto', 'data-id="' + sid + '"') : '');
      // Hero slot (To Be Hero X): shown once you own a hero power or have found the realm
      const hasHeroes = MD.heroX.owned().length > 0, hid = MD.heroX.slotted();
      const heroSlot = !(hasHeroes || st.realm.unlocked.herox) ? '' : !hid
        ? wrap('<button class="slot hero empty" data-action="tab" data-tab="abilities"><span class="key">H</span><span class="nm">⭐ Hero: none</span><span class="meta">' + (hasHeroes ? 'Choose one in Abilities › Heroes' : 'Spar with heroes in the Hero Tower') + '</span></button>')
        : wrap('<button class="slot hero" data-action="castHero" data-can="castHero" data-k="heroslot" data-tip="' + esc(MD.data.abilities[hid].description) + ' Power ×' + MD.heroX.heroMult().toFixed(2) + ' from Trust (key H)"><span class="key">H</span><span class="nm">⭐ ' + esc(MD.abilities.displayName(hid)) + '</span><span class="meta" data-k="herom"></span><span class="cd" data-k="herocd"></span></button>',
          auto ? toggle(st.autoCast[hid], 'toggleAuto', 'Auto', 'data-id="' + hid + '"') : '');
      // Arm slot (ULTRAKILL): Feedbacker or Knuckleblaster, key G. Shown once you own an arm or have found the realm.
      const UK = MD.ultrakill, aid = st.arm, hasArms = UK.arms().some(id => MD.abilities.owned(id));
      const armSlot = !(hasArms || st.realm.unlocked.ultrakill) ? '' : !aid
        ? wrap('<button class="slot arm empty" data-action="armView"><span class="key">G</span><span class="nm">🤜 Arm: none</span><span class="meta">' + (hasArms ? 'Choose one in Abilities › Arsenal' : 'Handed out in Hell') + '</span></button>')
        : !UK.armUsable()
        ? wrap('<button class="slot arm locked" data-action="armView" data-tip="' + esc(MD.data.abilities[aid].description) + '"><span class="key">G</span><span class="nm">🔒 ' + esc(MD.abilities.displayName(aid)) + '</span><span class="meta">Earn it: beat Minos Prime</span></button>')
        : wrap('<button class="slot arm" data-action="castArm" data-can="castArm" data-k="armslot" data-tip="' + esc(MD.data.abilities[aid].description) + ' (key G)"><span class="key">G</span><span class="nm">🤜 ' + esc(MD.abilities.displayName(aid)) + '</span><span class="meta" data-k="armm"></span><span class="cd" data-k="armcd"></span></button>',
          auto ? toggle(st.autoCast[aid], 'toggleAuto', 'Auto', 'data-id="' + aid + '"') : '');
      // Servant slot (Fate): the button releases the Noble Phantasm at 100% NP; the control row spends a Command Seal
      const hasServants = MD.fate.owned().length > 0, vid = MD.fate.servant();
      const sealBtn = '<button class="btn sm ghost" data-action="commandSeal" data-can="commandSeal" data-k="sealbtn" data-tip="Command Seal: fill the NP gauge to 100% at once. One returns every ' + Math.round(MD.fate.sealEvery() / 60) + ' minutes.">✋ Seal</button>';
      const drafting = MD.grailWar.drafting();
      const servantSlot = !(hasServants || st.realm.unlocked.fate) ? '' : !vid && drafting
        ? wrap('<button class="slot servant empty" data-action="tab" data-tab="raids"><span class="key">N</span><span class="nm">Grail Draft</span><span class="meta">Send a drafted Servant (Raids › Events)</span></button>')
        : !vid
        ? wrap('<button class="slot servant empty" data-action="tab" data-tab="abilities"><span class="key">N</span><span class="nm">Servant: none</span><span class="meta">' + (hasServants ? 'Form a contract in Abilities' : 'Analyse a Servant fully') + '</span></button>')
        : wrap('<button class="slot servant" data-action="releaseNP" data-can="releaseNP" data-k="npslot" data-tip="' + esc(MD.abilities.hidden(vid) ? '???' : MD.fate.npName(vid)) + ' — fires when the NP gauge is full (key N)"><span class="key">N</span><span class="nm">' + MD.data.servantClasses[MD.fate.cls()].icon + ' ' + esc(MD.abilities.shownName(vid)) + '</span><span class="meta" data-k="npm"></span><span class="np-fill" data-k="npfill"></span></button>',
          (auto && MD.abilities.owned(vid) ? toggle(st.autoCast[vid], 'toggleAuto', 'Auto', 'data-id="' + vid + '"') : '') + sealBtn);
      // Path slot (Honkai: Star Rail): shown once the realm is found; opens the Paths dialog (key W)
      const SRp = MD.starrail.path(), PP = MD.data.starrailConfig.paths, pOpen = Object.keys(PP).filter(MD.starrail.pathOpen).length;
      const pathSlot = !st.realm.unlocked.starrail ? '' : !SRp
        ? wrap('<button class="slot path empty" data-action="srPath" data-tip="Choose a Path to walk (key W)."><span class="key">W</span><span class="nm">✦ Walk a Path</span><span class="meta">' + pOpen + '/9 Paths lit</span></button>')
        : wrap('<button class="slot path" data-action="srPath" data-tip="' + esc(PP[SRp].name + ' (' + PP[SRp].aeon + '): ' + PP[SRp].text + (SRp === 'elation' && MD.starrail.godMode() ? '. ' + MD.data.starrailConfig.ahaFavourite.text : '')) + '. Click to change Path (key W)."><span class="key">W</span><span class="nm">' + PP[SRp].icon + ' ' + esc(PP[SRp].name) + '</span><span class="meta">' + (SRp === 'elation' && MD.starrail.godMode() ? '★ Aha\'s fave' : esc(PP[SRp].aeon) + ' · ' + pOpen + '/9 lit') + '</span></button>');
      return '<div class="grid grid-combat"><div class="stack"><div class="card">' +
        '<div data-k="raidbar"></div>' +
        (MD.codes.on('ironman') ? '<div class="event-strip iron-strip" role="note">⛓ <b>Ironman</b> — one defeat deletes the game in save slot ' + MD.saveManager.active() + '.</div>' : '') +
        (MD.beingX.trial() ? '<div class="event-strip" role="note">' + esc(MD.beingX.trialText()) + (MD.beingX.here() ? ' <b>Active here.</b>' : '') + '</div>' : '') +
        (MD.cabbage.unlocked() && MD.cabbage.active() && !MD.combat.rt.raid ? '<div class="event-strip">🥬 <b>Cabbage Season</b> in KonoSuba — <span data-k="cabbageLeft"></span> left · ' + MD.state.cabbage.caught + ' caught' + (MD.state.realm.current !== 'konosuba' ? ' <button class="btn sm" data-action="goCabbage">Go to KonoSuba</button>' : '') + (MD.mgs.canExplode() ? ' <button class="btn sm primary" data-action="mgsExplode" data-tip="Once per season: Explosion catches the whole flock (' + MD.data.minigameConfig.explosion.catches + ' cabbages).">💥 EXPLOSION!</button>' : '') + '</div>' : '') +
        (MD.alchemy.active() ? (() => { const k = MD.alchemy.stone() ? null : MD.alchemy.material(), pick = MD.state.alchemy.pick;
          return '<div class="event-strip" role="note">⚗ <b>Equivalent Exchange</b> — ' + (MD.alchemy.stone() ? 'the Philosopher\'s Stone pays for every cast' : k ? 'casts are paid with ' + MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) + ' (' + fmt(MD.resources.itemCount(k)) + ')' + (pick && k === pick ? ', your choice' : ', the most plentiful') : 'nothing to pay with: double mana') +
            ' <button class="btn sm ghost" data-action="alchemyPick" style="margin-left:6px">Choose…</button></div>'; })() : '') +
        (MD.quartet.active() ? (() => { const w = MD.quartet.worlds(), all = MD.data.quartetConfig.worlds, miss = all.filter(r => !w.includes(r)), pct = Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1));
          return '<div class="event-strip" role="note">🔴 <b>Band Together!</b> ' + w.length + '/4 worlds in your loadout (' + (pct > 0 ? '+' : '') + pct + '% damage' + (w.length === all.length ? ', +30% XP and Essence' : '') + ')' + (miss.length ? ' · missing: ' + miss.map(r => esc(MD.data.realms[r].name)).join(', ') : '') + '</div>'; })() : '') +
        (MD.diaries.active() ? '<div class="event-strip" role="note">' + MD.diaries.season().icon + ' <b>' + esc(MD.diaries.season().name) + ' in Tempest</b> — ' + esc(MD.diaries.season().desc) + ' · next season in <span class="mono" data-until="' + (Date.now() + MD.diaries.left()) + '">' + MD.fmtTime(MD.diaries.left() / 1000) + '</span></div>' : '') +
        (MD.fool.active() ? '<div class="event-strip" role="note">🃏 <b>The Fool\'s World</b> <span class="mono" data-k="foolState"></span> — every ' + MD.data.foolConfig.period + ' s the field is sealed for ' + MD.data.foolConfig.sealed + ' s: magic skills cannot be cast, basic attacks and physical skills +' + Math.round(100 * MD.data.foolConfig.fist) + '%, enemy casters\' spells fizzle. Bring a physical skill.</div>' : '') +
        (MD.realms.has('weaknessBreak') ? (() => { const p = MD.starrail.path(), P = MD.data.starrailConfig.paths;
          return '<div class="event-strip" role="note">✦ ' + (MD.realms.has('weaknessBreak') ? '<b>Weakness Break</b> — weak elements wear Toughness down; a break stuns and opens a +25% window · ' : '') + 'Path: ' + (p ? P[p].icon + ' <b>' + esc(P[p].name) + '</b>' : 'none') + ' (slot W)</div>'; })() : '') +
        U.ukStrip() +
        (MD.between.inRealm() ? '<div class="event-strip finale" role="note">🔊 <b>Echoes</b> — every enemy here brings a rule from its world. <span data-k="betweenState"></span></div>' : '') +
        (MD.kaguya.active() ? '<div class="event-strip" role="note">' + (MD.kaguya.quiet() ? '🌕 <b>No signal</b> — nobody watches on the Moon: no fan bonus, +50% Essence and XP.'
          : '🎤 <b>Going Live!</b> <span class="mono" data-k="kaguyaState"></span> — mix skills, crit, interrupt: a good show earns fans, won or lost.') + '</div>' : '') +
        K.tes.strip() +
        (MD.gintama.active() && !MD.combat.rt.raid ? '<div class="event-strip" role="note">' + MD.gintama.def().icon + ' <b>' + esc(MD.gintama.def().name) + '</b> — ' + esc(MD.gintama.def().desc) + '</div>' : '') +
        (MD.abyss.level() ? '<div class="event-strip abyss-strip" role="note">🩸 <b>Strain of ascending</b> (layer ' + MD.abyss.level() + ': ' + esc(MD.data.abyssConfig.layers[MD.abyss.level()]) + ') — −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP' + (MD.abyss.numb() ? ', no telegraphs' : '') + ' · <span class="mono" data-until="' + MD.state.abyss.until + '">' + MD.fmtTime(MD.abyss.left()) + '</span> left</div>' : '') +
        '<div class="zone-bar"' + (MD.combat.rt.raid || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active() ? ' style="display:none"' : '') + '><select data-change="zone" aria-label="Zone">' + opts + '</select>' +
        '<div class="zp"><div class="bar-label"><span data-tip="' + esc(z.desc) + '">Exploring ' + esc(z.name) + ' <span class="dim">ⓘ</span></span><b data-k="zkills"></b></div>' + bar('xp', 'zbar') + '</div>' +
        (MD.sage.has('scentTracking') ? (() => { const t = MD.combat.huntTarget(z); return '<button class="btn sm' + (t ? ' primary' : '') + '" data-action="huntPick" data-tip="' + (t ? 'Hunting ' + esc(MD.data.enemies[t].name) + ': about ' + Math.round(MD.combat.huntShare() * 100) + '% of encounters. Click to change or stop.' : 'Scent Tracking: choose an enemy of this zone to hunt.') + '">🎯 ' + (t ? esc(MD.data.enemies[t].name) : 'Hunt') + '</button>'; })() : '') +
        (z.boss ? '<button class="btn sm" data-action="boss" data-can="boss" data-k="bossbtn" data-tip="Challenge ' + esc(MD.data.enemies[z.boss].name) + '. Available after exploring the zone.">★ Challenge ' + esc(MD.data.enemies[z.boss].name) + '</button>' : '') +
        '</div>' +
        '<div class="arena">' +
        '<div class="fighter"><div class="who">' + U.pfpAvatar() + '<div><div class="nm">' + esc(st.player.name) + '</div><div class="sub" data-k="psub"></div></div></div>' +
        '<div><div class="bar-label"><span>HP</span><b data-k="php"></b></div>' + bar('hp thick', 'phpb') + '</div>' +
        '<div><div class="bar-label"><span>Mana</span><b data-k="pmp"></b></div>' + bar('mana', 'pmpb') + '</div>' +
        '<div><div class="bar-label"><span>Next attack</span></div>' + bar('xp', 'patk') + '</div>' +
        '<div class="statuses" data-k="pst"></div></div>' +
        '<div class="vs">VS</div>' +
        '<div class="fighter" data-k="efighter"><div data-k="ebody"></div></div>' +
        '</div>' +
        '<div class="actions">' + slots +
        (MD.combat.autoAttack() ? '' : wrap('<button class="slot attack" data-action="attack" data-can="attack" data-tip="A basic attack. Auto-attack is off, so you swing yourself. Key A."><span class="key">A</span><span class="nm">⚔ Attack</span><span class="meta" data-k="atkm"></span><span class="cd" data-k="atkcd"></span></button>')) +
        wrap('<button class="slot focus" data-action="focus" data-can="focus" data-tip="Great Sage concentrates on the current enemy: +' + MD.sage.FOCUS_AMOUNT + '% analysis (before bonuses). Key F."><span class="key">F</span><span class="nm">◉ Focus Analysis</span><span class="meta" data-k="focm"></span><span class="cd" data-k="foccd"></span></button>') +
        wrap('<button class="slot absorb" data-action="absorbCorpse" data-can="absorbCorpse" data-tip="Predator absorbs the last enemy you defeated but did not absorb (auto-absorb off, or not enough mana). Costs mana. Key B."><span class="key">B</span><span class="nm">🌀 Absorb</span><span class="meta" data-k="absm"></span></button>') +
        '</div>' + (standSlot + heroSlot + armSlot + servantSlot + pathSlot ? '<div class="actions actions-extra" aria-label="Stand, Hero, Arm, Servant and Path">' + standSlot + heroSlot + armSlot + servantSlot + pathSlot + '</div>' : '') +
        (!auto ? '<p class="dim" style="margin:8px 0 0;font-size:12.5px">Abilities are manual (click or number keys) until Great Sage researches <b>Parallel Thought: Auto-Cast</b>. Manual casts always train mastery twice as fast.</p>' : '') +
        (st.tempest.party.length ? '<div class="party-row" data-k="party"></div>' : '') +
        (st.realm.current === 'herox' ? '<div class="trust-row" data-tip="Trust is your power in this realm (−30% to +50% damage). Wins raise it; defeats cost ' + (-MD.data.trustConfig.perDefeat) + '.">🤝 Trust <b data-k="trustc"></b> / ' + MD.data.trustConfig.max + '</div>' : '') +
        (MD.presets.list().length ? '<div class="preset-row"><span class="dim">Presets</span>' + MD.presets.list().map((p, i) => '<button class="chip-btn' + (MD.presets.matches(i) ? ' on' : '') + '" data-action="presetApply" data-i="' + i + '">' + esc(p.name) + '</button>').join('') + '</div>' : '') +
        '<div class="actions-sub">' +
        toggle(MD.combat.autoAttack(), 'toggleAutoAttack', 'Auto-attack') +
        toggle(st.predator.autoAbsorb, 'toggleAbsorb', 'Auto-absorb (costs mana)') +
        (routine ? toggle(st.combat.autoAdvance, 'toggleAutoAdvance', 'Auto-advance zones') + toggle(st.combat.autoBoss, 'toggleAutoBoss', 'Auto-challenge bosses') : '<span class="dim" style="font-size:12.5px" data-tip="Research Combat Routine: Auto-Advance to automate zone progression.">Zone automation: not yet researched</span>') +
        '</div></div>' +
        (MD.codes.on('dpsMeter') ? '<div class="card"><div class="card-head"><h2>📊 DPS meter</h2><span class="dim" style="font-size:12px">last ' + MD.codes.WINDOW + ' s of game time</span></div><div data-k="dps"></div></div>' : '') +
        '<div class="card"><div class="card-head"><h2>Combat Log</h2><span class="dim" style="font-size:12px">' + (MD.tes.order() ? 'in alphabetical order' : 'newest first') + '</span></div><ul class="log" data-k="clog"></ul></div>' +
        '</div>' +
        '<div class="stack"><div data-k="style"></div><div class="card sage-card"><div class="card-head"><h2>' + esc(MD.evolution.uniqueName('greatSage')) + ' · Analysis</h2><span class="kicker" data-k="sagelvl"></span></div><div data-k="sagebody"></div></div></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state, rt = MD.combat.rt, s = MD.stats.get(), p = st.player, z = MD.combat.zone(), prog = MD.combat.progress();
      const zk = MD.combat.kills(MD.combat.zi());
      setText(k.zkills, Math.min(zk, z.killsToClear) + '/' + z.killsToClear + (z.boss ? (MD.combat.bossDone(MD.combat.zi()) ? ' · boss ✓' : ' · boss') : ''));
      setW(k.zbar, zk / z.killsToClear);
      setText(k.psub, 'Lv ' + p.level + ' · ATK ' + fmt(s.atk, 1) + ' · DEF ' + fmt(s.def, 1));
      setText(k.php, fmt(Math.max(0, p.hp)) + ' / ' + fmt(s.maxHp));
      setW(k.phpb, p.hp / s.maxHp);
      setText(k.pmp, fmt(p.mana, 1) + ' / ' + fmt(s.maxMana));
      setW(k.pmpb, p.mana / s.maxMana);
      setW(k.patk, rt.phase === 'fighting' ? rt.pTimer / s.interval : 0);
      setHTML(k.pst, statusChips(rt.playerStatuses, true));

      // Enemy side
      const f = rt.fight;
      if (rt.phase === 'fighting' && f) {
        const en = f.enemy, tier = tierOf(en.id), key = en.id + '|' + en.boss + '|' + tier + '|' + en.name;
        if (k.ebody._key !== key || k.ebody._f !== f) { // a new fight can bring the same enemy with other numbers, without a pause in between
          k.ebody._key = key; k.ebody._f = f;
          k.ebody.innerHTML = '<div class="who"><div class="avatar">' + MD.codes.icon(en.def) + '</div><div><div class="nm">' + (en.boss ? '★ ' : '') + esc(en.name) + '</div><div class="sub">' + esc(en.def.kind) + ' · ' + MD.threat.text(Math.sqrt(en.maxHp * en.atk) * MD.threat.EP_K, true) + ' · ' + (tier >= 1 ? 'ATK ' + approx(en.atk, tier) + ' · DEF ' + approx(en.armor, tier) : 'stats unknown') + '</div></div></div>' +
            '<div><div class="bar-label"><span>HP</span><b data-e="hp"></b></div><div class="bar hp thick"><i data-e="hpb"></i></div></div>' +
            '<div class="dim" style="font-size:12.5px" data-e="tm"></div><div data-e="tele"></div><div class="statuses" data-e="st"></div>';
          k.ebody._e = {}; k.ebody.querySelectorAll('[data-e]').forEach(n => { k.ebody._e[n.dataset.e] = n; });
          setCls(k.efighter, 'boss', en.boss); setCls(k.efighter, 'named', !!en.named); // Named Monster: Magicule Sense
          setCls(k.efighter, 'menacing', en.boss && MD.codes.on('menacing') && !st.settings.reduceMotion); // MENACING
        }
        const E = k.ebody._e;
        const prevHp = k.efighter._hp;
        setText(E.hp, tier >= 2 ? fmt(Math.max(0, en.hp)) + ' / ' + fmt(en.maxHp) : tier === 1 ? MD.fmtPct(Math.max(0, en.hp / en.maxHp)) : '?');
        setW(E.hpb, en.hp / en.maxHp);
        if (prevHp != null && en.hp < prevHp - en.maxHp * 0.01 && !st.settings.reduceMotion) { k.efighter.classList.remove('hit'); void k.efighter.offsetWidth; k.efighter.classList.add('hit'); }
        k.efighter._hp = en.hp;
        const tr = en.def.traits, s2 = MD.stats.get(), bits = [];
        if (tr.deadline) { const lim = tr.deadline.sec * (tr.deadline.curse ? 1 + s2.curseTime : 1); bits.push('⏳ ' + Math.max(0, lim - f.elapsed).toFixed(0) + 's left'); }
        if (tr.flee) bits.push('Flees in ' + Math.max(0, tr.flee.after - f.elapsed).toFixed(1) + 's');
        if (en.barrierUp) bits.push('🛡 Barrier: needs a single hit ≥ ' + tr.barrier.minMult + '× ATK');
        if (en.stolen > 0) bits.push('Holding ' + fmt(en.stolen) + ' of your Essence');
        if (en.atkStacks > 0) bits.push('Gorged: ATK ×' + (1 + en.atkStacks).toFixed(1));
        if (rt.raid && tr.devour) bits.push('Corpses left: ' + rt.raid.corpses);
        const insg = MD.combat.insight(en.id); if (insg > 0) bits.push('Insight ' + insg + ' (+' + (6 * insg) + '% dmg, −' + (6 * insg) + '% taken)');
        if (tr.possession && en.possessions) bits.push('Possessed ' + en.possessions + '/' + tr.possession.times + ' times');
        if (tr.servantClass) { const sc = MD.data.servantClasses[tr.servantClass], fa = MD.fate.affinity(en.def); bits.push(sc.icon + ' ' + sc.name + ' class — ' + fa.text); }
        if (en.charging && !MD.combat.chargeVisible(en)) bits.push('…something is building up');
        if (MD.abyss.depth()) bits.push('🕳 Layer ' + MD.abyss.depth() + ' (+' + Math.round(100 * MD.data.abyssConfig.lootPerLayer * MD.abyss.depth()) + '% Essence and materials)');
        if (MD.abyss.level()) bits.push('🩸 Strain of ascending (layer ' + MD.abyss.level() + '): −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP, ' + MD.fmtTime(MD.abyss.left()) + ' left' + (MD.abyss.numb() ? ' — your senses are gone' : MD.abyss.bleeding() ? ' — bleeding' : ''));
        if (MD.fool.active()) bits.push(MD.fool.sealed() ? '🃏 SEALED — no magic, fists +' + Math.round(100 * MD.data.foolConfig.fist) + '% (' + MD.fool.left().toFixed(0) + 's)' : '🃏 Seal in ' + MD.fool.left().toFixed(0) + 's');
        if (tr.caster && MD.fool.active()) bits.push('Caster: its spells fizzle while sealed');
        if (MD.shield.active()) bits.push('🛡 Legendary Shield: your hits 10%; every hit you take is countered (×' + MD.shield.counterMult().toFixed(1) + ' ATK); Raphtalia and Filo strike');
        if (en.tough != null && MD.starrail.active()) { const els = Object.keys(en.def.affinity).filter(e => en.def.affinity[e] > 1); bits.push(MD.starrail.broken(en) ? '💥 Broken: +25% damage taken' : 'Toughness ' + Math.ceil(en.tough) + '/' + en.toughMax + ' · weak to ' + (MD.starrail.godMode() ? 'everything (God Mode)' : els.length ? els.map(e => MD.data.elements[e].icon).join('') : 'nothing')); }
        if (MD.kaguya.live()) bits.push(MD.kaguya.encoreOn() ? '🎶 ENCORE +40% (' + MD.state.kaguya.encore.toFixed(0) + 's)' : '🎤 Hype ' + Math.round(MD.state.kaguya.hype) + '%');
        for (const x of K.tes.bits(en, f)) bits.push(x);
        if (MD.gintama.active()) { const d = MD.gintama.def(); bits.push(d.icon + ' ' + d.name + ' · ' + MD.state.gintama.left + ' wins to the next episode'); }
        if (MD.alchemy.active()) { const ex = MD.alchemy.stone() ? 'the Philosopher\'s Stone' : MD.alchemy.material(); bits.push('⚗ Equivalent Exchange: ' + (ex ? 'casts paid with ' + esc(MD.data.items[ex] ? MD.data.items[ex].name + ' (' + fmt(MD.resources.itemCount(ex)) + ')' : ex) + ', +50% damage' : 'nothing to pay with — double mana')); }
        if (MD.quartet.active()) { const w = MD.quartet.worlds(); bits.push('🔴 Quartet ' + w.length + '/4 (' + (w.length ? '+' : '') + Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1)) + '% damage)'); }
        if (MD.saiki.active()) bits.push('👀 Attention ' + Math.round(MD.saiki.attention()) + '%' + (MD.saiki.noticed() ? ' — everyone noticed' : ''));
        if (tr.domain && !MD.jujutsu.domainOn(en)) bits.push('🌀 Domain in ' + Math.max(0, tr.domain.every - (en.domainT || 0)).toFixed(0) + 's');
        if (tr.diablosDrop && !en.dropped) bits.push('🩸 Drop of Diablos below ' + MD.fmtPct(tr.diablosDrop.below));
        if (en.trial) { const tr0 = MD.data.towerRules[en.trial]; bits.push('⚖ Being X\'s trial: ' + tr0.icon + ' ' + tr0.name); }
        const nerd = MD.codes.nerd(en); if (nerd) bits.push(nerd);
        setText(E.tm, bits.join(' · '));
        setHTML(E.st, statusChips(en.statuses, false) + (en.enraged ? '<span class="chip status bad">⚡ Enraged' + (en.statuses.some(x => x.id === 'weaken') ? ' (suppressed)' : '') + '</span>' : '') + (en.reforms ? '<span class="chip status bad">Reformed ' + en.reforms + '×</span>' : '') +
          (MD.jujutsu.domainOn(en) ? '<span class="chip status bad">🌀 ' + esc(tr.domain.name) + ' · sure-hit ×' + MD.jujutsu.domainMult(en, s2).toFixed(1) + ' · ' + Math.max(0, en.domainUntil - f.elapsed).toFixed(1) + 's</span>' : ''));
        if (en.charging && MD.combat.chargeVisible(en)) {
          if (E.tele._c !== en.charging) {
            E.tele._c = en.charging;
            E.tele.innerHTML = '<div class="telegraph">⚠ Charging ' + esc(en.charging.name) + ' — interrupt or dodge!<div class="bar danger"><i></i></div></div>';
            E.tele._bar = E.tele.querySelector('i');
          }
          setW(E.tele._bar, 1 - en.charging.t / en.charging.total);
        } else if (E.tele._c) { E.tele._c = null; E.tele.innerHTML = ''; }
      } else {
        const msg = rt.phase === 'recovering' ? 'Reforming your body… ' + rt.timer.toFixed(1) + 's' : 'Searching for the next encounter…';
        if (k.ebody._key !== 'idle') { k.ebody._key = 'idle'; k.ebody.innerHTML = '<div class="phase-note" data-e="msg"></div>'; k.ebody._e = { msg: k.ebody.firstChild }; setCls(k.efighter, 'boss', false); k.efighter._hp = null; }
        setText(k.ebody._e.msg, msg);
      }

      // Slots
      st.loadout.forEach((id, i) => {
        if (!id || !k['slot' + i]) return;
        const d = MD.data.abilities[id], cd = rt.cooldowns[id] || 0, info = MD.abilities.activeInfo(id);
        const sealed = MD.fool.blocks(id); // Akashic Records: The Fool's World
        setText(k['slotm' + i], sealed ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k['slotcd' + i].style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k['slot' + i], 'ready', !sealed && cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k['slot' + i], 'nomana', sealed || p.mana < info.cost);
      });
      if (k.npslot && MD.fate.servant()) {
        const np = MD.fate.np;
        setText(k.npm, 'NP ' + Math.floor(np) + '% · ✋' + MD.fate.seals());
        k.npfill.style.width = np.toFixed(0) + '%';
        setCls(k.npslot, 'ready', np >= 100 && rt.phase === 'fighting');
      }
      if (k.sealbtn) setText(k.sealbtn, '✋ Seal ×' + MD.fate.seals());
      if (st.hero && k.heroslot) {
        const hd = st.hero, cd = rt.cooldowns[hd] || 0, info = MD.abilities.activeInfo(hd);
        setText(k.herom, MD.fool.blocks(hd) ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.herocd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.heroslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k.heroslot, 'nomana', p.mana < info.cost);
      }
      if (k.trustc) setText(k.trustc, String(Math.floor(MD.state.trust.value)));
      if (k.betweenState) setHTML(k.betweenState, U.betweenState());
      if (k.kaguyaState) { const K = MD.kaguya, S = MD.state.kaguya; setText(k.kaguyaState, K.rank().name + ' · ' + fmt(S.fans) + ' fans · ' + (K.encoreOn() ? 'ENCORE +40% (' + S.encore.toFixed(0) + 's)' : 'hype ' + Math.round(S.hype) + '%')); }
      K.tes.update(k);
      if (k.foolState) setText(k.foolState, !MD.combat.rt.fight ? '' : MD.fool.sealed() ? '· SEALED ' + MD.fool.left().toFixed(0) + 's' : '· seal in ' + MD.fool.left().toFixed(0) + 's');
      if (k.cabbageLeft) { const left = MD.cabbage.endsAt() - Date.now(); if (left <= 0 || !MD.cabbage.active()) U.markDirty('combat'); else setText(k.cabbageLeft, MD.fmtTime(left / 1000)); }
      else if (MD.cabbage.active() && MD.cabbage.unlocked() && !MD.combat.rt.raid && U._cabbageOn !== true) { U._cabbageOn = true; U.markDirty('combat'); }
      if (!MD.cabbage.active()) U._cabbageOn = false;
      if (st.arm && k.armslot) {
        const ad = st.arm, cd = rt.cooldowns[ad] || 0, info = MD.abilities.activeInfo(ad);
        setText(k.armm, (info.cost ? fmt(info.cost, 1) + ' MP · ' : '') + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.armcd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.armslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
      }
      if (k.ukRank) { const UK = MD.ultrakill, C0 = MD.data.ultrakillConfig, ri = UK.rankIndex(), R = C0.ranks, nx = R[ri + 1], pts = UK.points();
        if (k.ukRank._r !== ri) { k.ukRank._r = ri; k.ukRank.className = 'uk-rank r' + ri; setText(k.ukRank, R[ri].name.toUpperCase()); }
        k.ukMeter.style.width = (100 * (nx ? (pts - R[ri].pts) / (nx.pts - R[ri].pts) : 1)).toFixed(1) + '%';
        if (k.ukFishT) setText(k.ukFishT, UK.fishing() ? 'Fishing… ' + Math.ceil(UK.st().fishing) + ' s' : 'Fish');
        if (k.ukEatT) setText(k.ukEatT, UK.eatCd > 0 ? Math.ceil(UK.eatCd) + ' s' : '');
        setText(k.ukMult, '×' + UK.rewardMult().toFixed(2) + ' rewards · ' + Math.round(pts) + ' style' + (UK.hardShown() > 0 ? ' · 🩸 Hard Damage −' + fmt(UK.hardShown()) + ' max HP' : '')); }
      if (st.stand && k.standslot) {
        const sd = st.stand, cd = rt.cooldowns[sd] || 0, info = MD.abilities.activeInfo(sd);
        setText(k.standm, MD.fool.blocks(sd) ? '🃏 sealed' : fmt(info.cost, 1) + ' MP · ' + (cd > 0 ? cd.toFixed(1) + 's' : 'ready'));
        k.standcd.style.height = (100 * cd / info.cooldown).toFixed(0) + '%';
        setCls(k.standslot, 'ready', cd <= 0 && p.mana >= info.cost && rt.phase === 'fighting');
        setCls(k.standslot, 'nomana', p.mana < info.cost);
      }
      if (k.party) setHTML(k.party, '<span class="dim">Party:</span> ' + st.tempest.party.map(id => { const a = MD.data.allies[id], cd = MD.tempest.cds[id]; return '<span class="chip' + (cd != null && cd <= 0.5 ? ' weak' : '') + '" title="' + esc(a.assist.name) + '">' + a.icon + ' ' + esc(a.name) + ' · ' + (rt.phase === 'fighting' && cd != null ? (cd > 0 ? cd.toFixed(0) + 's' : 'now') : esc(a.assist.name)) + '</span>'; }).join(' '));
      if (k.atkm) { const iv = MD.stats.get().interval, left = Math.max(0, iv - rt.pTimer); setText(k.atkm, left > 0.05 ? left.toFixed(1) + 's' : 'ready'); k.atkcd.style.height = (100 * left / iv).toFixed(0) + '%'; setCls(k.atkm.parentNode, 'ready', MD.combat.canAttack()); }
      { const c = rt.corpse; setText(k.absm, c ? c.name + ' · ' + fmt(MD.predator.manaCost(c.id), 1) + ' MP' : 'no target'); }
      setText(k.focm, MD.sage.FOCUS_COST + ' MP · ' + (rt.focusCd > 0 ? rt.focusCd.toFixed(1) + 's' : 'ready'));
      if (k.foccd) k.foccd.style.height = (100 * rt.focusCd / MD.sage.FOCUS_CD).toFixed(0) + '%';
      if (k.bossbtn && f && f.enemy.boss) setText(k.bossbtn, '★ Boss fight in progress');

      // Raid banner
      if (rt.raid) {
        const r = MD.data.raids[rt.raid.id], ph = r.phases[rt.raid.phase];
        setHTML(k.raidbar, '<div class="raid-banner' + (MD.data.realms[r.realm].finale ? ' finale' : '') + '"><div><div class="kicker">Raid · ' + esc(MD.data.realms[r.realm].name) + '</div><b>' + r.icon + ' ' + esc(r.name) + '</b> — phase ' + (rt.raid.phase + 1) + '/' + r.phases.length + ': ' + esc(ph ? ph.name : '') +
          (ph && ph.waves > 1 ? ' (wave ' + Math.min(ph.waves, rt.raid.wave + 1) + '/' + ph.waves + ')' : '') + '</div><button class="btn sm danger" data-action="abandonRaid">Abandon</button></div>');
      } else if (MD.grailWar.active() && MD.grailWar.drafting()) {
        const c = MD.grailWar.current(), m = MD.data.grailMasters[c.master], cfg = MD.data.grailWarConfig, r = MD.grailWar.run(), sv = r.active && MD.data.abilities[r.active];
        const left = MD.grailWar.draftAlive().length, what = r.phase === 'draft' ? 'Draft your Servants' : r.phase === 'pick' ? 'Choose who fights' : '';
        setHTML(k.raidbar, '<div class="raid-banner grail-banner"><div><div class="kicker">Grail Draft · ' + cfg.rounds[c.round] + ' (' + (c.round + 1) + '/3) · ' + left + '/' + MD.data.grailDraftConfig.picks + ' Servants standing</div><b>' + m.icon + ' ' + esc(m.name) + '</b> — Servant ' + (c.wave + 1) + '/3' + (c.wave === 2 ? ' (ace)' : '') + ' · ' + esc(MD.data.enemies[c.enemy].name) +
          (sv ? ' · yours: ' + MD.data.servantClasses[sv.servant].icon + ' ' + esc(MD.abilities.shownName(r.active)) : '') + '</div><div class="row" style="gap:6px">' + (what ? '<button class="btn sm primary" data-action="tab" data-tab="raids">' + what + '</button>' : '') + '<button class="btn sm danger" data-action="gdForfeit">Leave</button></div></div>');
      } else if (MD.grailWar.active()) {
        const c = MD.grailWar.current(), m = MD.data.grailMasters[c.master], cfg = MD.data.grailWarConfig;
        setHTML(k.raidbar, '<div class="raid-banner grail-banner"><div><div class="kicker">Holy Grail War · ' + cfg.rounds[c.round] + ' (' + (c.round + 1) + '/3)</div><b>' + m.icon + ' ' + esc(m.name) + '</b> — Servant ' + (c.wave + 1) + '/3' + (c.wave === 2 ? ' (ace)' : '') + ' · ' + esc(MD.data.enemies[c.enemy].name) + '</div><button class="btn sm danger" data-action="gwForfeit">Forfeit</button></div>');
      } else if (MD.simrun.active()) {
        const r = MD.simrun.run(), P = MD.data.starrailConfig.paths[r.path], kind = MD.simrun.kind(r.fight);
        setHTML(k.raidbar, '<div class="raid-banner sr-banner sr-' + r.path + '"><div><div class="kicker">Simulated Run · difficulty ' + r.level + ' · the Path of ' + esc(P.name) + ' · ' + r.picks.length + ' blessing' + (r.picks.length === 1 ? '' : 's') + (r.res ? ' · Resonance' : '') + '</div><b>' + P.icon + ' Fight ' + r.fight + '/' + MD.data.simrunConfig.fights + '</b>' + (kind !== 'regular' ? ' — ' + kind : '') + (r.offer ? ' · <b>choose a blessing</b>' : '') + '</div><button class="btn sm danger" data-action="srLeave" data-tip="End the run now. You keep the rewards for the fights you won.">Leave</button></div>');
      } else if (MD.rift.active()) {
        const c = MD.state.tower.climb, fl = MD.tower.cur(c.floor), wk = MD.rift.weekly(c.week), bn = MD.data.riftBoons[wk.boon];
        setHTML(k.raidbar, '<div class="raid-banner tower-banner rift-banner"><div><div class="kicker">Multiverse Rift · this week\'s best ' + MD.rift.st().best + ' · 💠 ' + fmt(MD.rift.st().shards) + '</div><b>🌀 Floor ' + fl.floor + '</b>' + (fl.boss ? ' — guardian' : '') + ' — ' + fl.rules.map(r => MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name)).join(' · ') + ' · ' + bn.icon + ' ' + esc(bn.name) + '</div><button class="btn sm danger" data-action="towerLeave">Leave the Rift</button></div>');
      } else if (MD.tower.active()) {
        const fl = MD.tower.floor(MD.state.tower.climb.floor);
        setHTML(k.raidbar, '<div class="raid-banner tower-banner"><div><div class="kicker">Infinite Tower · record ' + MD.state.tower.best + '</div><b>♜ Floor ' + fl.floor + '</b>' + (fl.rules.length ? ' — ' + fl.rules.map(r => MD.data.towerRules[r].icon + ' ' + esc(MD.data.towerRules[r].name)).join(', ') : '') + '</div><button class="btn sm danger" data-action="towerLeave">Stop climbing</button></div>' + PANELS.tower.eventCard());
      } else if (MD.dungeons.active()) {
        const run = MD.dungeons.run(), dd = MD.dungeons.def(run.id);
        setHTML(k.raidbar, '<div class="raid-banner dungeon-banner"><div><div class="kicker">Dungeon · ' + esc(MD.data.realms[dd.realm].name) + '</div><b>' + dd.icon + ' ' + esc(dd.name) + '</b> — floor ' + run.floor + (run.boons.length ? ' · ' + run.boons.length + ' boon' + (run.boons.length > 1 ? 's' : '') : '') + ' · satchel ◆ ' + fmt(run.satchel.essence) + '</div>' +
          (run.room ? '<button class="btn sm danger" data-action="dgGiveUp">Give up</button>' : '<button class="btn sm primary" data-action="tab" data-tab="dungeons">Choose next room</button>') + '</div>');
      } else setHTML(k.raidbar, '');
      // Log
      const lines = rt.clog.slice().reverse(); if (MD.tes.order()) lines.sort((a, b) => a.text < b.text ? -1 : a.text > b.text ? 1 : 0); // ten minutes of order
      setHTML(k.clog, lines.map(l => '<li class="' + l.type + '">' + esc(l.text) + '</li>').join(''));

      if (k.dps) { const D = MD.codes.dpsRows(), top = D.rows.slice(0, 10), mx = top.length ? top[0].dps : 1;
        setHTML(k.dps, !top.length ? '<p class="dim" style="margin:0">No damage dealt yet.</p>' : '<div class="dps-total">Total <b>' + fmt(D.total, 1) + '</b> /s</div>' +
          top.map(r => '<div class="dps-row"><span class="nm">' + esc(r.key) + '</span><span class="dps-bar"><i style="width:' + (100 * r.dps / mx).toFixed(1) + '%"></i></span><b>' + fmt(r.dps, 1) + '</b><span class="dim">' + MD.fmtPct(r.dps / Math.max(1e-9, D.total)) + '</span></div>').join('')); }
      if (k.style) setHTML(k.style, PANELS.combat.simrunHTML() + PANELS.combat.styleHTML()); // one feature per interface style (v1.105.0)
      document.body.classList.toggle('aha-tiny', MD.styles.joke('tiny'));
      // Great Sage card
      setText(k.sagelvl, 'Sage Lv ' + st.sage.level);
      setHTML(k.sagebody, PANELS.combat.sageHTML());
    },
    sageHTML() {
      const rt = MD.combat.rt, f = rt.fight;
      if (MD.codes.silent()) return '<p class="sage-voice">🔇 “…”</p><p class="dim" style="font-size:12.5px">Great Sage is silent (NO-SAGE challenge). It still analyses in the background — it just will not tell you anything.</p>';
      if (!f) return '<p class="sage-voice">“' + (MD.tes.order() ? 'Report: everything is in order. Question: can it stay that way?' : 'Report: no hostile presence. Proceeding to next encounter.') + '”</p>';
      const en = f.enemy, e = en.def, a = MD.sage.analysis(e.id), t = tierOf(e.id), st = MD.state;
      let h = (MD.tes.order() ? '<p class="sage-voice">“Report: everything is in order. Question: can it stay that way?”</p>' : '') + '<div class="bar-label"><span' + (t >= 1 ? ' data-tip="' + esc(e.desc) + '"' : '') + '>' + esc(e.name) + (t >= 1 ? ' <span class="dim">ⓘ</span>' : '') + ' · ' + MD.sage.TIER_TEXT[t] + '</span><b>' + a.toFixed(0) + '%</b></div><div class="bar research"><i style="width:' + a.toFixed(1) + '%"></i></div>';
      if (t < 1) h += '<p class="muted" style="margin-top:8px;font-size:13px"><span class="unknown">Unidentified ' + esc(e.kind) + '.</span></p>'; // the description: tooltip on the name (v1.98.0)
      h += '<dl class="kv">' +
        '<dt>Health</dt><dd>' + approx(en.maxHp, t) + '</dd><dt>Attack</dt><dd>' + approx(en.atk, t) + '</dd><dt>Defence</dt><dd>' + approx(en.armor, t) + '</dd>' +
        '<dt>Attack interval</dt><dd>' + (t >= 2 ? (e.interval ? e.interval + 's' : '—') : '???') + '</dd></dl>';
      h += '<div style="margin-top:8px" class="row">' + (t >= 2 ? affinityChips(e) : '<span class="unknown">Affinities: need 50% analysis</span>') + '</div>';
      // Absorption progress
      if (e.absorb && e.absorb.grants.length) {
        const n = st.predator.absorbed[e.id] || 0;
        h += '<div style="margin-top:10px"><div class="kicker">Predator</div>' + e.absorb.grants.map(g => {
          const owned = MD.abilities.owned(g.ability), req = MD.predator.required(g);
          const name = t >= 3 || owned ? esc(MD.data.abilities[g.ability].name) : '<span class="unknown">Unknown ability</span>';
          return '<div class="bar-label" style="margin-top:4px"><span>' + name + '</span><b>' + (owned ? '✓ acquired' : Math.min(n, req) + '/' + req + ' absorbed') + '</b></div>';
        }).join('') + '<div class="dim" style="font-size:12px">Absorb cost ' + fmt(MD.predator.manaCost(e.id), 1) + ' mana</div></div>';
      }
      h += '<ul class="advice">' + MD.sage.advise(f).map(x => '<li class="' + x.k + '">' + esc(x.t) + '</li>').join('') + '</ul>';
      return h;
    }
  };
})(window.MD);

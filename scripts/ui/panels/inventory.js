/* ui/panels/inventory.js — the inventory panel (PANELS.inventory).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle, U, jit, jitMark, realmPass, realmSelect, costText, modText } = K;

  /* ---------------- Gear & Crafting ---------------- */
  const SLOT_ICON = { weapon: '⚔', armor: '🛡', accessory: '💍', accessory2: '💍', artifact: '✺' };
  PANELS.inventory = {
    gearCard(id) {
      const EQ = MD.equipment, d = EQ.def(id), o = EQ.eq().owned[id], slot = EQ.equippedIn(id), f = EQ.power(id);
      const up = o.level < EQ.maxLevel() ? EQ.upgradeCost(id) : null;
      let btns = slot ? '<button class="btn sm on" data-action="unequipGear" data-id="' + id + '">Equipped · remove</button>' : '<button class="btn sm" data-action="equipGear" data-id="' + id + '">Equip</button>';
      if (up) btns += '<button class="btn sm" data-action="upgradeGear" data-id="' + id + '" data-can="gearUp:' + id + '">Upgrade · ' + costText(up.fragments ? up : { essence: up.essence }) + '</button>';
      if (d.hidden && !o.analysed) btns += '<button class="btn sm" data-action="analyseGear" data-id="' + id + '" data-can="gearAnalyse:' + id + '" data-tip="Great Sage reveals and activates its hidden effect.">Analyse · ◉ ' + fmt(EQ.analyseCost(id)) + '</button>';
      if (d.raidOnly) btns += '<button class="btn sm wrap" data-action="reforgeGear" data-id="' + id + '" data-can="reforge:' + id + '" data-tip="Re-roll its quality with materials from ' + esc(MD.data.raids[d.raidOnly].name) + '; the better roll is kept. Repeat clears also have a 50% chance to drop it again.">Reforge · ' + costText(MD.equipment.reforgeCost(id)) + '</button>';
      { const blk = EQ.absorbBlock(id); btns += blk ? '<button class="btn sm" disabled data-tip="' + esc(blk) + '">Absorb</button>' : '<button class="btn sm danger" data-action="absorbGear" data-id="' + id + '" data-tip="' + esc(EQ.absorbText(id)) + ' — destroys the item.">Absorb</button>'; }
      return '<div class="card ability gear ' + d.rarity + '"><div class="title"><h3>' + esc(d.name) + '</h3><span class="rarity ' + d.rarity + '">' + MD.data.gearGrades[d.rarity].name + '</span></div>' +
        '<div class="tags"><span class="chip">' + MD.data.equipSlots[d.slot] + '</span><span class="chip">' + (d.riftOnly ? '🌀 Multiverse Rift' : esc((MD.data.realms[d.realm] || { name: '—' }).name)) + '</span><span class="chip">Lv ' + o.level + '/' + EQ.maxLevel() + '</span><span class="chip">' + EQ.qText(o.quality) + '</span>' + (d.raidOnly ? '<span class="chip weak">Raid-exclusive</span>' : d.riftOnly ? '<span class="chip weak">Rift shop</span>' : '') + '</div>' +
        '<p class="desc">' + esc(d.desc) + '</p><ul class="fx">' + modText(d.mods, f).map(x => '<li>' + esc(x) + '</li>').join('') +
        (d.hidden ? '<li class="' + (o.analysed ? 'c-good' : 'dim') + '">' + (o.analysed ? esc(d.hidden.text) : 'Hidden effect: ??? (analyse to reveal)') + '</li>' : '') +
        (d.absorbTrait ? '<li class="c-accent">' + esc(d.absorbTrait.text) + '</li>' : '') + '</ul>' +
        '<div class="foot">' + btns + '</div></div>';
    },
    /** Predator's imprints (v1.99.0): absorbed gear, strongest first; only the first imprintCap() count. */
    imprintsHTML() {
      const EQ = MD.equipment, all = Object.keys(MD.state.equipment.imprints || {}).filter(id => EQ.def(id)); if (!all.length) return '';
      const on = EQ.activeImprints(), cap = EQ.imprintCap();
      all.sort((a, b) => EQ.imprintWeight(b) - EQ.imprintWeight(a));
      const chips = all.map(id => { const im = EQ.imprint(id), act = on.indexOf(id) >= 0;
        return '<span class="chip' + (act ? ' weak' : '') + '" data-tip="' + esc(Math.round(EQ.imprintWeight(id) * 100) + '% of its stats' + (act ? '' : ' — not counting: the stomach is full')) + '">' + esc(EQ.def(id).name) + ' · Lv ' + im.n + '</span>'; }).join(' ');
      return '<details class="lore-box" data-dk="imprints" style="margin-top:6px"><summary>🫧 Imprints: ' + on.length + ' / ' + cap + ' counting (' + all.length + ' absorbed)</summary><p class="dim" style="font-size:12.5px">Every absorbed item leaves a share of its stats. Stomach Expansion (+2 each level) and Predator\'s evolutions (+5 each) let more of them count; the strongest count first.</p><div>' + chips + '</div></details>';
    },
    /** Great Sage's Loot Ledger, Named Monsters, chests, Zone Trophies and pristine materials. */
    ledgerView() {
      const LT = MD.loot, st = LT.st(), D = MD.data, C = D.lootConfig, sage = MD.evolution.uniqueName('greatSage');
      const name = id => (D.items[id] || D.equipment[id] || { name: id }).name;
      const rows = Object.keys(st.ledger).filter(e => D.enemies[e]).sort((a, b) => (MD.state.stats.killsBy[b] || 0) - (MD.state.stats.killsBy[a] || 0)).slice(0, 60).map(e => {
        const L = st.ledger[e];
        return '<div class="item-row"><div class="ic">' + MD.codes.icon(D.enemies[e]) + '</div><div class="body"><div class="nm">' + esc(D.enemies[e].name) + ' <span class="dim">· ' + fmt(MD.state.stats.killsBy[e] || 0) + ' defeated</span></div><div class="ds">' +
          Object.keys(L).map(k => { const g = L[k][0], x = L[k][1], dv = x > 0 ? Math.round((g / x - 1) * 100) : 0; return esc(name(k)) + ': <b>' + fmt(g) + '</b> / ' + fmt(x, 1) + ' expected' + (x >= 1 ? ' <span class="' + (dv >= 0 ? 'c-good' : 'c-bad') + '">(' + (dv > 0 ? '+' : '') + dv + '%)</span>' : ''); }).join(' · ') + '</div></div></div>'; }).join('');
      const t = LT.totals(), odds = LT.tierOdds(), T = C.chest.tiers;
      const tz = LT.trophyZones(), here = tz.filter(x => x.realm === MD.state.realm.current);
      const trophies = here.map(x => { const k = LT.zoneKey(x.realm, x.zone.id), n = st.zoneKills[k] || 0, done = !!st.trophies[k];
        return '<li class="' + (done ? '' : 'dim') + '">' + (done ? '🏆 ' : '') + esc(x.zone.name) + ': ' + (done ? 'trophy' : n.toLocaleString('en') + ' / ' + C.trophy.kills.toLocaleString('en')) + '</li>'; }).join('');
      const pris = Object.keys(st.pristine).filter(id => st.pristine[id] > 0 && D.items[id]).map(id => esc(D.items[id].name) + ' ×' + st.pristine[id]).join(', ');
      return '<div class="section-title" style="margin-top:14px"><h2>' + esc(sage) + '\'s Loot Ledger</h2><span class="dim">Drops you got against the drops luck says you should have got (since v1.86.0).</span></div>' +
        '<div class="card"><p style="margin:0">' + fmt(t.got) + ' drops · ' + fmt(t.exp, 1) + ' expected. <i>' + esc(sage) + ': ' + esc(LT.verdict()) + '</i></p></div>' +
        '<div class="grid grid-2" style="margin-top:12px">' +
        '<div class="card"><div class="card-head"><h2>✨ Named Monsters</h2><span class="kicker">' + MD.fmtPct(LT.namedChance(), 2) + ' of spawns</span></div><p class="muted" style="font-size:13px">A Named monster has ×' + C.named.hp + ' HP and flees after ' + C.named.flee + ' s. Catch it for ×' + C.named.loot + ' drops and Essence and ×' + C.named.absorb + ' absorption. Every catch in a row raises the chance (up to ' + MD.fmtPct(C.named.maxChance) + ' before luck).</p>' +
          '<dl class="kv kv-2"><dt>Caught</dt><dd>' + fmt(st.named.caught || 0) + '</dd><dt>Escaped</dt><dd>' + fmt(st.named.escaped || 0) + '</dd><dt>Streak</dt><dd>' + fmt(st.named.streak || 0) + '</dd><dt>Best streak</dt><dd>' + fmt(st.named.best || 0) + '</dd></dl></div>' +
        '<div class="card"><div class="card-head"><h2>📦 Treasure Chests</h2><span class="kicker">' + MD.fmtPct(C.chest.chance) + ' of regular victories</span></div><p class="muted" style="font-size:13px">' +
          ['wooden', 'silver', 'gold', 'rainbow'].map(k => T[k].icon + ' ' + T[k].name + ' ' + MD.fmtPct(odds[k], 1)).join(' · ') + '. Luck lifts Silver and Gold, and Rainbow far more. ' + (MD.rareFinds.spell('detectMimics') ? 'Detect Mimics: no Mimics.' : MD.fmtPct(C.chest.mimic) + ' are Mimics.') + '</p>' +
          '<dl class="kv kv-2"><dt>Opened</dt><dd>' + fmt(st.chests.opened || 0) + '</dd><dt>Mimics</dt><dd>' + fmt(st.chests.mimics || 0) + '</dd>' + ['wooden', 'silver', 'gold', 'rainbow'].map(k => '<dt>' + T[k].name + '</dt><dd>' + fmt(st.chests.tiers[k] || 0) + '</dd>').join('') + '</dl></div>' +
        '<div class="card"><div class="card-head"><h2>🏆 Zone Trophies</h2><span class="kicker">' + LT.trophyCount() + ' / ' + tz.length + '</span></div><p class="muted" style="font-size:13px">' + C.trophy.kills.toLocaleString('en') + ' victories in a zone, counted across every life: +0.5% Essence and materials each, and +1 luck every ' + C.trophy.luckEvery + ' trophies.</p><ul class="fx">' + (trophies || '<li class="dim">No regular zones here.</li>') + '</ul></div>' +
        '<div class="card"><div class="card-head"><h2>✨ Pristine Materials</h2><span class="kicker">' + fmt(st.pristineUsed || 0) + ' used</span></div><p class="muted" style="font-size:13px">Absorbing a fully analysed enemy keeps ' + MD.fmtPct(C.pristine.chance) + ' of its material stacks pristine. Crafting gear uses one of each pristine material in the recipe: +' + C.pristine.quality.toFixed(2) + ' quality each, up to +' + C.pristine.maxQuality.toFixed(2) + '.</p><p>' + (pris || '<span class="dim">None yet.</span>') + '</p></div>' +
        '</div><div class="section-title" style="margin-top:14px"><h2>By enemy</h2><span class="dim">most defeated first</span></div><div class="list cols-2">' + (rows || '<p class="muted">Nothing recorded yet. Defeat something.</p>') + '</div>';
    },
    /** Rare Finds: the Dragon Radar, Shenron, the Grimoire and every one-in-ten-thousand drop. */
    rareView() {
      const RF = MD.rareFinds, st = RF.st(), D = MD.data, C = D.rareFindConfig;
      const realmName = r => r === '*' ? 'every realm' : (D.realms[r].secret && !MD.realms.unlocked(r) ? 'a realm you have not found' : D.realms[r].name);
      const hidden = id => { const d = D.rareFinds[id]; return d.realm !== '*' && D.realms[d.realm].secret && !MD.realms.unlocked(d.realm) && !st.found[id]; };
      // Dragon Radar
      const balls = [1, 2, 3, 4, 5, 6, 7].map(n => { const id = 'db' + n, d = D.rareFinds[id], held = RF.ballHeld(n);
        return '<div class="mat-tile' + (held ? '' : ' dim') + '" data-tip="' + esc(held ? d.desc : 'Somewhere in ' + realmName(d.realm) + ' — ' + MD.equipment.rareText(d.chance) + ' per regular kill' + (n === 4 ? ' (or the Four-Star artifact from the Gravity Chamber)' : '')) + '"><span class="ic">' + (held ? '🟠' : '⚪') + '</span><span class="nm">' + n + '★</span><b class="mono">' + (held ? 'found' : 'missing') + '</b></div>'; }).join('');
      const stone = RF.stoneLeft();
      let shenron = '';
      if (RF.canSummon()) shenron = '<p class="c-accent" style="margin:8px 0 6px">🐉 The sky is dark. Shenron waits: <i>"Speak your wish."</i></p><div class="list">' + Object.keys(D.shenronWishes).map(w => { const x = D.shenronWishes[w], open = RF.wishOpen(w);
        return '<div class="item-row"><div class="ic">' + x.icon + '</div><div class="body"><div class="nm">' + esc(x.name) + (x.max ? ' <span class="lv">' + RF.wishes(w) + '/' + x.max + '</span>' : '') + '</div><div class="ds">' + esc(x.text) + '</div></div>' +
          (open ? '<button class="btn sm primary" data-action="rfWish" data-id="' + w + '">Wish</button>' : '<span class="chip weak">Granted</span>') + '</div>'; }).join('') + '</div>';
      else if (stone > 0) shenron = '<p class="dim" style="margin-top:8px">The Dragon Balls are stone. They scatter again in <span class="mono" data-until="' + st.stoneUntil + '">' + MD.fmtTime(stone / 1000) + '</span>.</p>';
      else shenron = '<p class="dim" style="margin-top:8px">' + RF.ballsHeld() + ' / 7 Dragon Balls. Gather all seven to summon Shenron.</p>';
      const granted = Object.keys(D.shenronWishes).filter(w => RF.wishes(w)).map(w => D.shenronWishes[w].name + (RF.wishes(w) > 1 ? ' ×' + RF.wishes(w) : ''));
      const radar = '<div class="card"><div class="card-head"><h2>📡 Dragon Radar</h2><span class="kicker">' + RF.ballsHeld() + ' / 7' + (st.wished ? ' · ' + st.wished + ' wish' + (st.wished === 1 ? '' : 'es') : '') + '</span></div><div class="mat-grid">' + balls + '</div>' + shenron +
        (granted.length ? '<p class="dim" style="font-size:12.5px;margin-top:6px">Granted: ' + esc(granted.join(', ')) + '</p>' : '') + '</div>';
      // Grimoire
      const spells = Object.keys(D.uselessSpells).map(id => { const sp = D.uselessSpells[id], l = RF.spell(id);
        return '<li class="' + (l ? '' : 'dim') + '">' + (l ? '<b>' + esc(sp.name) + '</b> <span class="lv">' + l + '/' + C.spellMax + '</span> — ' + esc(sp.text) + ' <span class="dim">· ' + esc(sp.note) + '</span>' : '???') + '</li>'; }).join('');
      const grim = '<div class="card"><div class="card-head"><h2>📜 Useless Spell Grimoire</h2><span class="kicker">' + RF.spellsKnown() + ' / ' + Object.keys(D.uselessSpells).length + (RF.grimoireDone() ? ' · complete: every effect ×2' : '') + '</span></div>' +
        '<p class="muted" style="font-size:13px">Grimoire Pages: ' + MD.equipment.rareText(D.rareFinds.grimoirePage.chance) + ' per regular kill in ' + esc(realmName('frieren')) + '. A page you know levels the spell (max ' + C.spellMax + ').' + (st.mimics ? ' Mimics survived: ' + st.mimics + '.' : '') + '</p><ul class="fx">' + spells + '</ul></div>';
      // Everything else
      const others = D.rareFindOrder.filter(id => D.rareFinds[id].kind === 'once' || D.rareFinds[id].kind === 'eat').map(id => { const d = D.rareFinds[id], n = RF.count(id), seen = st.found[id];
        if (hidden(id)) return '<div class="item-row"><div class="ic">❔</div><div class="body"><div class="nm">???</div><div class="ds dim">A rare find from a realm you have not found.</div></div></div>';
        let right = '';
        if (d.kind === 'eat') right = n ? '<span style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;align-items:center"><span class="chip">' + n + ' left</span>' + [[1, '1'], [10, '10'], ['all', 'All']].map(([v, l]) => '<button class="btn sm' + (v === 1 ? ' primary' : '') + '" data-action="rfEat" data-id="' + id + '" data-n="' + v + '"' + (v === 10 && n < 10 ? ' disabled' : '') + '>Consume ' + l + '</button>').join('') + '</span>' : '<span class="chip weak">' + (st.eaten[id] ? 'eaten ' + st.eaten[id] : 'none') + '</span>';
        else if (id === 'truckBumper') right = n ? '<span class="chip">' + (st.dents || 0) + ' dents · Souls ×' + RF.soulMult().toFixed(2) + '</span>' : '<span class="chip weak">' + (st.isekais ? 'used ' + st.isekais + '×' : 'not found') + '</span>';
        else right = n ? '<span class="chip">owned</span>' : '<span class="chip weak">not found</span>';
        const extra = id === 'cidNotebook' && n ? ' · next atomic in ' + (st.atomic.ready ? 'the next fight' : (C.atomicEvery - (st.atomic.kills || 0)) + ' victories') : id === 'ainzScript' && n ? (st.ainzDay === RF.today() ? ' · used today' : ' · ready today') : id === 'shonenJump' && n && new Date().getDay() === 1 ? ' · it is Monday: +30%' : '';
        return '<div class="item-row' + (n ? ' active' : '') + '"><div class="ic">' + (seen || n ? d.icon : '❔') + '</div><div class="body"><div class="nm">' + esc(d.name) + ' <span class="dim">· ' + esc(realmName(d.realm)) + ' · ' + esc(MD.equipment.rareText(d.chance)) + '</span></div><div class="ds">' + esc(d.desc) + esc(extra) + '</div></div>' + right + '</div>'; }).join('');
      const buffs = [];
      if (RF.speed() > 1) buffs.push('🍮 Coffee Jelly: ×2 speed · <span class="mono" data-until="' + st.jellyUntil + '">' + MD.fmtTime((st.jellyUntil - Date.now()) / 1000) + '</span>');
      if (st.bento.buffUntil > RF.playtime()) buffs.push('🍱 Shion\'s bento: +100% ATK · ' + MD.fmtTime(st.bento.buffUntil - RF.playtime()));
      if (st.bento.poisonUntil > RF.playtime()) buffs.push('🍱 Poisoned by Shion\'s bento · ' + MD.fmtTime(st.bento.poisonUntil - RF.playtime()));
      return '<div class="section-title" style="margin-top:14px"><h2>Rare Finds</h2><span class="dim">One-in-ten-thousand drops from regular monsters (not bosses or raids). Luck ×' + fmt(MD.equipment.luckMult(MD.stats.get().luck || 0), 1) + ' raises every one. Kept through every reincarnation.</span></div>' +
        (buffs.length ? '<div class="event-strip" role="note">' + buffs.join(' · ') + '</div>' : '') +
        '<div class="grid grid-2">' + radar + grim + '</div>' + (RF.has('stellaronCore') ? (() => { const P = D.starrailConfig.paths, X = D.stellaronExtras, cur = MD.starrail.path(), n = RF.conqueredCount();
          return '<div class="card" style="margin-top:12px"><div class="card-head"><h2>🌌 Stellaron Core</h2><span class="kicker">' + n + ' realm' + (n === 1 ? '' : 's') + ' conquered · +' + n + '% ATK, DEF, max HP</span></div><p class="muted" style="font-size:13px">Every Path is open to you, and the Path you walk blesses you twice. The Stellaron Hunters ambush you now and then (' + MD.fmtPct(D.stellaronConfig.ambush) + ' of victories): beat them for loot ×' + D.stellaronConfig.hunterReward + '.' + (st.hunters ? ' Hunters seen off: ' + st.hunters + '.' : '') + '</p><div class="list cols-2">' +
            Object.keys(P).map(id => '<div class="item-row' + (id === cur ? ' active' : '') + '"><div class="ic">' + P[id].icon + '</div><div class="body"><div class="nm">' + esc(P[id].name) + ' <span class="dim">· ' + esc(P[id].aeon) + '</span></div><div class="ds">' + esc(P[id].text) + ', twice' + (X[id] ? '; ' + esc(X[id].text) : '') + '</div></div>' + (id === cur ? '<span class="chip">walking it</span>' : '<button class="btn sm" data-action="rfPath" data-id="' + id + '">Walk</button>') + '</div>').join('') + '</div></div>'; })() : '') +
        '<div class="card" style="margin-top:12px"><div class="card-head"><h2>✨ Finds</h2><span class="kicker">' + D.rareFindOrder.filter(id => st.found[id]).length + ' / ' + D.rareFindOrder.length + ' ever found</span></div><div class="list cols-2">' + others + PANELS.inventory.rareSkillRows() + '</div></div>';
    },
    /** Skills as rare as a Rare Find (0.01%): the Luck Goddess' Panties (stolen) and Serious Punch (a drop). They stay skills,
        with their own levels; the Finds list shows them for completeness. */
    rareSkills: [
      { id: 'goddessPanties', icon: '🩲', realm: 'konosuba', how: 'per Steal', chance: () => MD.data.enemies.pickpocket.traits.stealRare.chance,
        text: 'Stolen, not dropped: a successful Steal on a Pickpocket Thief (luck raises it), or a certain wish to Shenron. A Divine Protection: it lives in your Abilities, with its own levels.' },
      { id: 'seriousPunch', icon: '👊', realm: 'onepunch', how: 'per regular kill', chance: () => { for (const e of Object.values(MD.data.enemies)) for (const d of e.drops || []) if (d.ability === 'seriousPunch') return d.chance; return 0.0001; },
        text: 'Dropped by One Punch Man\'s regular monsters (luck raises it). 1000× ATK once every five minutes. A Unique Skill: it lives in your Abilities, with its own levels.' }
    ],
    rareSkillRows() {
      return PANELS.inventory.rareSkills.map(r => {
        const a = MD.data.abilities[r.id], own = MD.abilities.owned(r.id);
        if (!own && !MD.realms.unlocked(r.realm)) return '<div class="item-row" data-rs="' + r.id + '"><div class="ic">❔</div><div class="body"><div class="nm">???</div><div class="ds dim">A skill as rare as a Rare Find, in a realm you have not found.</div></div></div>';
        return '<div class="item-row' + (own ? ' active' : '') + '" data-rs="' + r.id + '"><div class="ic">' + (own ? r.icon : '❔') + '</div><div class="body"><div class="nm">' + esc(a.name) + ' <span class="dim">· ' + esc(MD.data.realms[r.realm].name) + ' · ' + esc(MD.equipment.rareText(r.chance())) + ' ' + r.how + '</span></div>' +
          '<div class="ds">' + esc(r.text) + '</div></div>' +
          (own ? '<button class="btn sm ghost" data-action="rfSkill" data-tip="Open it in the Abilities tab">owned · skill</button>' : '<span class="chip weak">not found</span>') + '</div>';
      }).join('');
    },
    /** Utility skills (v1.111.0): one block per owned skill, with its controls. Empty when you own none. */
    utilityCard() {
      const UT = MD.utility, u = UT.st(), CF = MD.data.utilityConfig, parts = [], nm = id => esc(MD.abilities.displayName(id));
      const opt = (v, label, cur) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + esc(label) + '</option>';
      if (UT.has('analyst')) {
        const list = UT.trailable(), cur = U.utilTrail || (u.trail || {}).item || '', src = cur ? UT.sources(cur) : [], b = src[0];
        parts.push('<h3>🧵 ' + nm('analyst') + '</h3><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select class="btn sm" data-change="utilTrail" aria-label="Material to trail"><option value="">Choose a material…</option>' + list.map(it => opt(it, MD.data.items[it].name, cur)).join('') + '</select>' +
          (b ? '<button class="btn sm primary" data-action="utilFollow">Follow the trail</button>' : '') + '</div>' +
          (cur ? '<p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (b ? 'Best: <b>' + esc(b.zoneName) + '</b> (' + esc(MD.data.realms[b.realm].name) + ') · ≈' + fmt(b.perKill) + ' per kill' + (b.enemy ? ' · ' + esc(MD.data.enemies[b.enemy].name) + ' ≈' + fmt(b.enemyPer) + (MD.sage.has('scentTracking') ? ' (hunted with Scent Tracking)' : '') : '') + (src[1] ? ' · next: ' + esc(src[1].zoneName) + ' ≈' + fmt(src[1].perKill) : '') : 'No zone you can reach yields it.') + '</p>' : '') +
          (u.trail ? '<p class="dim" style="font-size:12px;margin:4px 0 0">Trailing ' + esc(MD.data.items[u.trail.item].name) + ': duplicates in that zone bring it ×' + CF.trailMult + '.</p>' : ''));
      }
      if (UT.has('gospelInstructions')) parts.push('<h3>📖 ' + nm('gospelInstructions') + '</h3><div style="margin-top:6px">' + toggle(u.gospel, 'utilToggle', 'Start the cheapest research when a slot is free', 'data-v="gospel"') + '</div>');
      if (UT.has('mitsugoshiCompany')) parts.push('<h3>💴 ' + nm('mitsugoshiCompany') + '</h3><div style="margin-top:6px">' + toggle(u.mitsugoshi, 'utilToggle', 'Send every free caravan with the best surplus', 'data-v="mitsugoshi"') + '</div>' +
        '<label class="row" style="gap:6px;margin-top:6px"><span class="dim">Keep at home</span><select class="btn sm" data-change="utilKeep" aria-label="Share kept at home">' + [0, 25, 50, 75, 90].map(v => opt(String(v), v + '% of each good', String(Math.round(UT.keep() * 100)))).join('') + '</select></label>' + (MD.caravans.unlocked() ? '' : '<p class="c-warn" style="font-size:12.5px;margin:6px 0 0">Needs the Market in Tempest.</p>'));
      if (UT.has('spiritTimeRoom')) { const bk = UT.bank(), can = UT.canSpend(60);
        parts.push('<h3>⏳ ' + nm('spiritTimeRoom') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0">Stored: <b>' + MD.fmtTime(bk) + '</b> / ' + MD.fmtTime(CF.bankCap) + ' (10 min per hour of play)</p><div class="row" style="gap:6px;flex-wrap:wrap">' +
          [[1800, '30 min'], [3600, '1 h'], ['all', 'All']].map(x => '<button class="btn sm" data-action="utilRoom" data-v="' + x[0] + '"' + (can && (x[0] === 'all' || bk >= x[0]) ? '' : ' disabled') + '>Spend ' + x[1] + '</button>').join('') + '</div>'); }
      if (UT.has('treasuryGuardian')) { const have = Object.keys(MD.state.items).filter(it => UT.vaultable(it) && MD.resources.itemCount(it) > 0), v = u.vault || '';
        if (v && have.indexOf(v) < 0) have.push(v);
        parts.push('<h3>🎩 ' + nm('treasuryGuardian') + '</h3><label class="row" style="gap:6px;margin-top:6px"><span class="dim">Vault</span><select class="btn sm" data-change="utilVault" aria-label="Vault material"><option value="">Nothing</option>' + have.sort().map(it => opt(it, MD.data.items[it].name, v)).join('') + '</select></label>' +
          '<p class="dim" style="font-size:12px;margin:4px 0 0">Automation never spends it; ' + Math.round(UT.carryShare() * 100) + '% survives reincarnation' + (v ? ' (now ' + fmt(Math.floor(MD.resources.itemCount(v) * UT.carryShare())) + ')' : '') + '.</p>'); }
      if (UT.has('partyTricks')) parts.push('<h3>🎉 ' + nm('partyTricks') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (UT.showOn() ? '<b class="c-good">Aqua\'s show is on: ×' + CF.showMult + ' visitors!</b>' : 'Every Founder\'s Festival opens with a show: ×' + CF.showMult + ' visitors for ' + CF.showMin + ' minutes.') + '</p>');
      if (UT.has('monsterUserShield')) parts.push('<h3>🐣 ' + nm('monsterUserShield') + '</h3><div style="margin-top:6px">' + toggle(u.autoBreed, 'utilToggle', 'Pair the two best wolves again after each litter', 'data-v="autoBreed"') + '</div>' +
        '<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" data-action="utilEgg"' + (UT.eggReady() ? '' : ' disabled') + '>🥚 Egg lottery</button><span class="dim" style="font-size:12px">' + (u.eggDay === UT.dayKey() ? 'Back tomorrow.' : !MD.pups.unlocked() ? 'Needs Ranga\'s pups.' : MD.pups.room() < 1 ? 'The kennel is full.' : 'A free pup with a rare trait, once a day.') + '</span></div>');
      if (UT.has('removeRust')) { const t = UT.polishTarget(); parts.push('<h3>🗿 ' + nm('removeRust') + '</h3><p class="muted" style="font-size:12.5px;margin:6px 0 0">' + (u.polishDay === UT.dayKey() ? 'Polished today. ' : '') + (t ? 'Next: ' + esc(MD.data.equipment[t].name) + ' (' + MD.equipment.qText(MD.state.equipment.owned[t].quality) + ').' : 'Every piece of gear already shines.') + '</p>'); }
      return parts.length ? '<div class="section-title" style="margin-top:14px"><h2>⚙ Utility skills</h2></div><div class="card util-card">' + parts.join('<hr class="soft">') + '</div>' : '';
    },
    /** Where each material comes from: { itemId: realmId } (enemies' absorb/drops, raid rewards, trade goods). Computed once. */
    itemHome() {
      if (PANELS.inventory._home) return PANELS.inventory._home;
      const h = {};
      for (const r of MD.data.realmOrder) for (const z of MD.data.realms[r].zones) for (const p of z.pool) { const e = MD.data.enemies[p.enemy]; if (!e) continue;
        for (const it in ((e.absorb || {}).items || {})) if (!h[it]) h[it] = r; for (const d of e.drops || []) if (d.item && !h[d.item]) h[d.item] = r; }
      for (const id in MD.data.raids) { const r = MD.data.raids[id]; for (const it in r.repeat.items) if (!h[it]) h[it] = r.realm; }
      for (const it in MD.data.tradeGoods) if (!h[it]) h[it] = MD.data.tradeGoods[it].realm;
      return (PANELS.inventory._home = h);
    },
    /** Short list of what a material is spent on (upgrades, recipes, buildings). */
    itemUses(id) {
      const out = [];
      for (const u in MD.data.upgrades) if (MD.data.upgrades[u].cost.item === id) out.push(MD.data.upgrades[u].name);
      for (const r in MD.data.recipes) if (MD.data.recipes[r].cost[id] != null && MD.equipment.recipeKnown(r)) { const o = MD.data.recipes[r].out; out.push(o.equip ? MD.data.equipment[o.equip].name : MD.data.items[o.item].name); }
      for (const b in MD.data.buildings) if (MD.data.buildings[b].cost.mats && MD.data.buildings[b].cost.mats[id]) out.push(MD.data.buildings[b].name);
      return out.length > 6 ? out.slice(0, 6).join(', ') + ' +' + (out.length - 6) + ' more' : out.join(', ');
    },
    build() {
      const st = MD.state, EQ = MD.equipment, eqs = st.equipment, view = U.inv.view;
      const tabs = '<div class="subtabs">' + [['gear', '⚔ Gear'], ['craft', '⚒ Crafting'], ['mats', '◈ Materials'], ['rare', '✨ Rare Finds'], ['ledger', '📒 Ledger']].map(t => '<button class="subtab' + (view === t[0] ? ' on' : '') + '" data-action="invView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>';
      // Compact equipped strip (always visible)
      const strip = '<div class="equip-strip">' + Object.keys(MD.data.equipSlots).map(sl => {
        const id = eqs.equipped[sl], d = id && EQ.def(id);
        return '<div class="eq-slot' + (d ? ' ' + d.rarity : ' empty') + '"' + (d ? ' data-tip="' + esc(modText(d.mods, EQ.power(id)).join(' · ')) + '"' : '') + '><span class="si">' + SLOT_ICON[sl] + '</span><span class="sl">' + MD.data.equipSlots[sl] + '</span><b class="' + (d ? 'rarity-text ' + d.rarity : 'dim') + '">' + (d ? esc(d.name) : 'Empty') + '</b>' +
          (d ? '<button class="x" data-action="unequipGear" data-id="' + id + '" title="Unequip">×</button>' : '') + '</div>';
      }).join('') + '</div>';
      const sets = Object.keys(MD.data.realms).map(r => ({ r, n: EQ.setCount(r) })).filter(x => x.n >= 2).map(x => MD.data.realms[x.r].name + ' set (' + Math.min(3, x.n) + '): ' + modText(MD.data.equipSets[Math.min(3, x.n)]).join(', ')).join(' · ');
      const traits = Object.keys(eqs.traits).map(id => esc(EQ.def(id).absorbTrait.text.replace(/^Absorb it: /, '')));
      const head = '<div class="section-title"><h2>Equipped</h2><span class="dim">' + (sets ? esc(sets) : 'wear 2–3 pieces from one realm for a set bonus') + '</span></div>' + strip +
        (traits.length ? '<p class="c-accent" style="font-size:13px;margin:6px 0 0">Absorbed traits: ' + traits.join(' · ') + '</p>' : '') + PANELS.inventory.imprintsHTML();
      let body = '';
      if (view === 'gear') {
        const f = U.inv.slot, owned = Object.keys(eqs.owned).filter(id => (f === 'all' || slotGroup(EQ.def(id).slot) === f) && realmPass('gear', id, U.inv.realm || 'all'));
        owned.sort((a, b) => (EQ.equippedIn(b) ? 1 : 0) - (EQ.equippedIn(a) ? 1 : 0));
        body = '<div class="section-title"><h2>Collection</h2><span class="dim">' + Object.keys(eqs.owned).length + ' / ' + Object.keys(MD.data.equipment).length + ' collected · ✦ ' + fmt(st.resources.fragments) + ' Realm Fragments</span></div>' + filterRow('invSlot', f, false) + realmSelect('invRealm', 'gear', Object.keys(eqs.owned), U.inv.realm || 'all') +
          (owned.length ? '<div class="grid grid-cards">' + owned.map(PANELS.inventory.gearCard).join('') + '</div>' : '<p class="muted">' + (Object.keys(eqs.owned).length ? 'Nothing in this slot yet.' : 'No gear yet. Craft it, steal it, find it — or earn it in raids.') + '</p>');
      } else if (view === 'craft') {
        const f = U.inv.slot, only = U.inv.craftable;
        const all = Object.keys(MD.data.recipes).filter(id => EQ.recipeKnown(id)), unknown = Object.keys(MD.data.recipes).length - all.length;
        const known = all.filter(id => { const r = MD.data.recipes[id]; const g = r.out.equip ? slotGroup(EQ.def(r.out.equip).slot) : 'item'; return (f === 'all' || g === f) && (!only || EQ.canCraft(id) || jit('craft2', id, false)); });
        known.sort((a, b) => (EQ.canCraft(b) ? 1 : 0) - (EQ.canCraft(a) ? 1 : 0));
        const recipes = known.map(id => {
          const r = MD.data.recipes[id], d = r.out.equip && EQ.def(r.out.equip), outName = d ? d.name : MD.data.items[r.out.item].name;
          const ownedNote = d && EQ.owned(r.out.equip) ? ' <span class="chip">owned · reforges quality</span>' : r.out.item ? ' <span class="dim">(have ' + MD.resources.itemCount(r.out.item) + ')</span>' : '';
          const prN = MD.loot.pristineFor(id).length, prNote = prN ? ' <span class="chip c-accent" data-tip="Uses ' + prN + ' pristine material' + (prN > 1 ? 's' : '') + ' from this recipe.">✨ +' + Math.min(MD.data.lootConfig.pristine.maxQuality, prN * MD.data.lootConfig.pristine.quality).toFixed(2) + ' quality</span>' : '';
          const desc = d ? modText(d.mods).join(', ') : MD.data.items[r.out.item].desc;
          const ic = d ? '<div class="ic slot-ic" title="' + MD.data.equipSlots[d.slot] + '">' + SLOT_ICON[d.slot] + '</div>' : '<div class="ic slot-ic" title="Item">' + MD.data.items[r.out.item].icon + '</div>';
          return '<div class="item-row">' + ic + '<div class="body"><div class="nm">' + (d ? '<span class="rarity-text ' + d.rarity + '">' + esc(outName) + '</span> <span class="chip">' + MD.data.equipSlots[d.slot] + ' · ' + MD.data.gearGrades[d.rarity].name + '</span>' : esc(outName) + ' <span class="chip">Item</span>') + ownedNote + prNote + '</div><div class="ds">' + esc(desc) + '</div><div class="ds">' + costText(EQ.costOf(id)) + '</div></div><button class="btn" data-action="craft2" data-id="' + id + '" data-can="craft2:' + id + '">Craft' + jitMark('craft2', id, EQ.canCraft(id)) + '</button></div>';
        }).join('');
        body = '<div class="section-title"><h2>Recipes</h2><span class="dim">' + all.length + ' known' + (unknown ? ' · ' + unknown + ' still to discover (analyse enemies, beat bosses, explore realms)' : '') + '</span></div>' + filterRow('invSlot', f, true) +
          '<div style="margin:-2px 0 10px">' + toggle(only, 'invCraftable', 'Only show what I can craft now') + '</div>' +
          '<div class="list cols-2">' + (recipes || '<p class="muted">' + (all.length ? 'No recipes match the filter.' : 'No recipes yet. Great Sage works them out from full analyses.') + '</p>') + '</div>';
      } else if (view === 'rare') {
        body = PANELS.inventory.rareView();
      } else if (view === 'ledger') {
        body = PANELS.inventory.ledgerView();
      } else {
        const have = Object.keys(MD.data.items).filter(id => id !== 'fullPotion' && MD.resources.itemCount(id) > 0), home = PANELS.inventory.itemHome();
        const keys = new Set(Object.values(MD.data.raids).map(r => r.key));
        const groups = {}; for (const id of have) { const g = keys.has(id) ? 'keys' : home[id] || 'other'; (groups[g] = groups[g] || []).push(id); }
        const order = MD.data.realmOrder.concat(['keys', 'other']).filter(g => groups[g]);
        const tile = id => { const it = MD.data.items[id], uses = PANELS.inventory.itemUses(id);
          const pr = MD.loot.pristine(id);
          return '<div class="mat-tile" data-tip="' + esc(it.desc + (it.id === 'marksmanCoin' && MD.ultrakill.coinHint() ? ' ' + MD.ultrakill.coinHint() : '') + (uses ? ' · Used for: ' + uses : '') + (pr ? ' · ✨ ' + pr + ' pristine (raise crafted gear quality)' : '')) + '"><span class="ic">' + it.icon + '</span><span class="nm">' + esc(it.name) + (pr ? ' <span class="c-accent">✨' + pr + '</span>' : '') + '</span><b class="mono">×' + fmt(MD.resources.itemCount(id)) + '</b></div>'; };
        const mats = order.map(g => '<div class="mat-group"><div class="kicker">' + (g === 'keys' ? '🗝 Raid keys' : g === 'other' ? 'Other' : esc(MD.data.realms[g].name)) + ' <span class="dim">' + groups[g].length + '</span></div><div class="mat-grid">' + groups[g].map(tile).join('') + '</div></div>').join('') || '<p class="muted">No materials yet. Predator collects them by absorbing.</p>';
        const potion = MD.sage.has('potion');
        body = '<div class="mat-layout" style="margin-top:14px"><div><div class="section-title"><h2>Materials</h2><span class="dim">' + have.length + ' kinds · hover a material for what it is used for</span></div>' + mats + '</div>' +
          '<div><div class="section-title"><h2>Synthesis</h2></div><div class="card"><h3>🧪 Full Potion</h3><p class="muted" style="margin-top:6px">' + MD.resources.POTION_HERBS + ' Hipokute Herbs → 1 Full Potion (heals 60% below 30% HP). Carry up to ' + MD.resources.POTION_MAX + '. You have ' + MD.resources.itemCount('fullPotion') + '.</p>' +
          (potion ? '<button class="btn primary" data-action="craft" data-can="craft">Synthesise</button>' : '<p class="c-warn">Requires research: Full Potion Synthesis.</p>') +
          (MD.automation.canAutoSynth() ? '<div style="margin-top:10px">' + toggle(MD.state.automation.autoSynth, 'toggleAutoSynth', 'Great Sage synthesises automatically') + '</div>' : '') + '</div>' + PANELS.inventory.utilityCard() + '</div></div>';
      }
      return tabs + head + body;
    }
  };
  function slotGroup(slot) { return slot === 'accessory2' ? 'accessory' : slot; }
  function filterRow(action, cur, withItems) {
    const opts = [['all', 'All']].concat(['weapon', 'armor', 'accessory', 'artifact'].map(s => [s, SLOT_ICON[s] + ' ' + MD.data.equipSlots[s]]));
    if (withItems) opts.push(['item', '🗝 Items']);
    return '<div class="filter-row">' + opts.map(o => '<button class="chip-btn' + (cur === o[0] ? ' on' : '') + '" data-action="' + action + '" data-v="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';
  }
})(window.MD);

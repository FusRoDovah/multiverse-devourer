/* wiki.js — the player wiki (wiki.html). It reads the game's data files (MD.data) and nothing else: no game logic runs, no save
   is read or written. Pages are hash routes: #home, #realms, #realm/<id>, #enemies, #enemy/<id>, #abilities, #ability/<id>,
   #items, #item/<id>, #gear, #gear/<id>, #raids, #raid/<id>, #dungeons, #dungeon/<id>, #growth, #achievements, #search/<q>.
   Spoilers (secret realms and everything in them, hidden zones, secret achievements, Great Sage's hidden notes, hidden skills)
   stay out until "Show spoilers" is ticked; the choice is kept in localStorage under md-wiki-spoilers (not the game save).
   Cross references ("where to get it", "used in", "found in") are built once at start by WK.index(). */
(function (MD) {
  'use strict';
  const D = MD.data, E = MD.esc, F = (v) => MD.fmt(v);
  const $ = (id) => document.getElementById(id);
  const span = (r) => (Array.isArray(r) ? (r[0] === r[1] ? String(r[0]) : r.join('–')) : String(r));
  const pct = (v) => (v > 0 ? '+' : '') + Math.round(v * 1000) / 10 + '%';
  const human = (k) => k.replace(/Pct$/, '').replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase());
  const MOD = {
    hp: ['Max HP', 'n'], hpPct: ['Max HP', 'p'], atk: ['ATK', 'n'], atkPct: ['ATK', 'p'], def: ['DEF', 'n'], defPct: ['DEF', 'p'],
    mana: ['Max mana', 'n'], manaPct: ['Max mana', 'p'], manaRegen: ['Mana regen', 'n'], manaRegenPct: ['Mana regen', 'p'],
    regen: ['HP regen /s', 'n'], regenPct: ['HP regen (of max HP) /s', 'p'], crit: ['Crit chance', 'p'], critMult: ['Crit damage', 'p'],
    accuracy: ['Accuracy', 'p'], lifesteal: ['Lifesteal', 'p'], luck: ['Luck', 'n'], essencePct: ['Essence', 'p'], essenceRate: ['Essence /s', 'n'],
    xpPct: ['XP', 'p'], researchPct: ['Research', 'p'], researchRate: ['Research /s', 'n'], materialPct: ['Materials', 'p'], speedPct: ['Attack speed', 'p'],
    cooldownPct: ['Cooldown reduction', 'p'], abilityDmgPct: ['Ability damage', 'p'], dmgPct: ['Damage', 'p'], basicPct: ['Basic attack damage', 'p'],
    bossDmgPct: ['Damage to bosses', 'p'], analysisPct: ['Analysis speed', 'p'], absorbCostPct: ['Absorb cost', 'p'], manaCostPct: ['Mana costs', 'p'],
    playerEvasion: ['Evasion', 'p'], enemyAtkReduce: ['Enemy ATK', 'neg'], stealPct: ['Steal chance', 'p'], masteryPct: ['Mastery gain', 'p'],
    revive: ['Revives', 'n'], weaknessBonus: ['Damage vs. weaknesses', 'p'], statusTakenPct: ['Status duration on you', 'p'], curseTime: ['Curse/deadline time', 'p']
  };
  const modText = (mods) => {
    if (!mods) return [];
    const out = [];
    for (const k in mods) {
      const v = mods[k];
      if (k === 'resist' && v && typeof v === 'object') { for (const el in v) out.push(pct(v[el]) + ' ' + ((D.elements[el] && D.elements[el].name) || el) + ' resistance'); continue; }
      if (typeof v !== 'number') continue;
      const m = MOD[k];
      if (m) out.push(m[1] === 'p' ? pct(v) + ' ' + m[0] : m[1] === 'neg' ? pct(-v) + ' ' + m[0] : (v > 0 ? '+' : '') + F(v) + ' ' + m[0]);
      else out.push((/Pct$/.test(k) || Math.abs(v) < 1 ? pct(v) : (v > 0 ? '+' : '') + F(v)) + ' ' + human(k));
    }
    return out;
  };

  const WK = MD.wiki = {
    spoilers: false,
    ix: null,
    secretRealms: new Set(),

    /* ---------- names and links ---------- */
    realmName(id) { const r = D.realms[id]; return r ? r.name : id; },
    link(kind, id, label) { return '<a href="#' + kind + '/' + encodeURIComponent(id) + '">' + label + '</a>'; },
    enemyLink(id) { const e = D.enemies[id]; if (!e) return E(id); if (!WK.enemyVisible(id)) return '<span class="spoiler">???</span>'; return WK.link('enemy', id, (e.icon ? e.icon + ' ' : '') + E(e.name)); },
    abilityLink(id) { const a = D.abilities[id]; if (!a) return E(id); if (!WK.abilityVisible(id)) return '<span class="spoiler">???</span>'; return WK.link('ability', id, E(a.name)); },
    itemLink(id, n) { const it = D.items[id]; if (id === 'essence') return '◆ ' + (n != null ? F(n) + ' ' : '') + 'Essence'; if (!it) return (n != null ? F(n) + ' ' : '') + E(human(id)); if (!WK.vis('items', id, WK.itemRealm(id))) return '<span class="spoiler">???</span>'; return WK.link('item', id, (it.icon ? it.icon + ' ' : '') + (n != null ? F(n) + '× ' : '') + E(it.name)); },
    gearLink(id) { const q = D.equipment[id]; if (!q) return E(id); if (!WK.vis('equipment', id, q.realm)) return '<span class="spoiler">???</span>'; return WK.link('gear', id, E(q.name)); },
    raidLink(id) { const r = D.raids[id]; if (!r) return E(id); if (!WK.vis('raids', id, r.realm)) return '<span class="spoiler">???</span>'; return WK.link('raid', id, (r.icon ? r.icon + ' ' : '') + E(r.name)); },
    dungeonLink(id) { const d = D.dungeons[id]; if (!d) return E(id); if (!WK.vis('dungeons', id, d.realm)) return '<span class="spoiler">???</span>'; return WK.link('dungeon', id, (d.icon ? d.icon + ' ' : '') + E(d.name)); },
    realmLink(id) { if (!D.realms[id]) return E(id); if (!WK.show(id)) return '<span class="spoiler">a secret realm</span>'; return WK.link('realm', id, E(WK.realmName(id))); },
    /** Is a realm's content visible? (null = not tied to a realm) */
    show(realm) { return WK.spoilers || !realm || !WK.secretRealms.has(realm); },
    /** Visible = its realm is not secret, and neither is the realm of the data file it comes from (spoilers off). */
    vis(table, id, realm) { return WK.show(realm) && WK.show(WK.originRealm(table, id)) && (WK.spoilers || !WK.dsecret.has(table + '/' + id)); },
    dsecret: new Set(), // dungeon secrets (floor 40 / floor 100 rewards): spoilers too
    /** The realm a data entry belongs to by its data file (a file that adds exactly one realm), or null. */
    originRealm(table, id) { const f = WK.origin[table] && WK.origin[table][id]; return (f && WK.fileRealm[f]) || null; },
    origin: {},
    fileRealm: {},
    /** An enemy is a spoiler when it belongs to a secret realm (by location or data file), or only lives in hidden zones. */
    enemyVisible(id) {
      if (!WK.vis('enemies', id, WK.enemyRealm(id))) return false;
      if (WK.spoilers) return true;
      const l = (WK.ix && WK.ix.enemyLoc[id]) || [];
      return !l.length || l.some(x => WK.show(x.realm) && (x.raid || !x.zone.secret));
    },
    abilityVisible(id, depth) { const a = D.abilities[id]; if (!a) return false; if (!WK.spoilers && (a.hiddenUntilOwned || a.draftHidden)) return false;
      const fu = !WK.spoilers && a.source && a.source.type === 'fusion' && D.skillFusions[id]; // a fusion with a secret ingredient is a secret too
      if (fu && (depth || 0) < 4 && fu.inputs.some(x => !WK.abilityVisible(x.id, (depth || 0) + 1))) return false; return WK.vis('abilities', id, WK.abilityRealm(id)); },

    /** What a skill is called at stage n of its evolution (the game's logic, MD.abilities.stageDef, is not loaded here). */
    stageName(id, n) { const ev = D.skillEvolutions[id]; let name = (D.abilities[id] || {}).name || id; for (const s of ev ? [ev].concat(ev.stages || []).slice(0, n) : []) name = s.name || name; return name; },
    /** The Elder Scrolls: every zone is a game with a rule of its own. */
    houseRule(z) { const r = z.house && D.tesConfig && D.tesConfig.rules[z.house]; return r ? '<br>' + r.icon + ' <b>' + E(r.name) + '</b> <span class="dim">(' + E(r.game) + ')</span>: ' + E(r.text || r.good + ' ' + r.bad) : ''; },

    /* ---------- conditions (unlocks, discoveries, requirements) ---------- */
    cond(c) {
      if (!c || typeof c !== 'object') return '';
      const v = c.value;
      switch (c.type) {
        case 'boss': return 'Defeat ' + WK.enemyLink(c.enemy);
        case 'item': return 'Hold ' + WK.itemLink(c.item, v || 1);
        case 'analysis': return 'Analyse ' + WK.enemyLink(c.enemy) + ' to ' + v + '%';
        case 'owns': return 'Own ' + WK.abilityLink(c.ability);
        case 'realm': return 'Unlock ' + WK.realmLink(c.realm);
        case 'raid': return 'Clear the raid ' + WK.raidLink(c.raid);
        case 'zoneCleared': { const r = D.realms[c.realm], z = r && r.zones.find(x => x.id === c.zone); return 'Clear ' + (z && WK.show(c.realm) ? E(z.name) : '???') + ' (' + WK.realmLink(c.realm) + ')'; }
        case 'absorb': return 'Absorb ' + WK.enemyLink(c.enemy);
        case 'copy': return 'Copy it from ' + WK.enemyLink(c.enemy);
        case 'steal': return 'Steal it from ' + WK.enemyLink(c.enemy);
        case 'level': return 'Reach level ' + F(v);
        case 'predatorLevel': return 'Predator level ' + v;
        case 'species': return 'Species tier ' + v;
        case 'towerFloor': return 'Reach floor ' + v + ' of the Infinite Tower';
        case 'dungeonFloor': return 'Reach dungeon floor ' + v;
        case 'raidsCleared': return 'Clear ' + v + ' raids';
        case 'absorbs': return 'Absorb ' + F(v) + ' enemies in total';
        case 'prestige': return 'Reincarnate ' + v + ' time' + (v === 1 ? '' : 's');
        case 'favour': return 'Favour ' + v + ' with ' + E(human(c.lord || '')) + ' (Walpurgis)';
        case 'walpurgis': return 'Attend a Walpurgis Council';
        case 'draftTitle': return 'Win a Draft title';
        case 'ultrakillRank': return WK.spoilers ? 'Reach the ULTRAKILL style rank' : 'A secret condition';
        case 'tes': return WK.spoilers ? 'Call yourself ' + ({ cyrus: 'Cyrus', todd: 'Todd' }[c.key] || '???') + ' (Settings, or on the clerk\'s form)' : 'A secret condition';
        default: return E(human(c.type || '?')) + (v != null ? ' ' + E(String(v)) : '');
      }
    },
    conds(list) { return (list || []).map(WK.cond).filter(Boolean); },

    /* ---------- cross references ---------- */
    index() {
      const ix = { enemyLoc: {}, itemFrom: {}, itemUse: {}, gearFrom: {}, enemyGrants: {}, realmRaids: {}, realmDungeons: {}, recipeFor: {}, abilityFrom: {} };
      const push = (o, k, v) => { (o[k] || (o[k] = [])).push(v); };
      for (const rid of D.realmOrder) {
        const r = D.realms[rid]; if (!r) continue;
        if (r.secret) WK.secretRealms.add(rid);
        r.zones.forEach((z, i) => {
          for (const p of z.pool || []) push(ix.enemyLoc, p.enemy, { realm: rid, zone: z, i, boss: false });
          if (z.boss) push(ix.enemyLoc, z.boss, { realm: rid, zone: z, i, boss: true });
        });
      }
      for (const id in D.raids) {
        const r = D.raids[id]; push(ix.realmRaids, r.realm, id);
        for (const ph of r.phases || []) push(ix.enemyLoc, ph.enemy, { realm: r.realm, raid: id, phase: ph.name });
        const ex = r.exclusive || {};
        for (const q of ex.equipment || []) push(ix.gearFrom, q, () => 'Raid reward: ' + WK.raidLink(id));
        for (const a of ex.abilities || []) push(ix.abilityFrom, a, id);
        if (r.repeat && r.repeat.items) for (const it in r.repeat.items) push(ix.itemFrom, it, () => 'Repeat clears of ' + WK.raidLink(id));
        if (r.key) push(ix.itemUse, r.key, () => 'Key for the raid ' + WK.raidLink(id));
      }
      for (const id in D.dungeons) {
        const d = D.dungeons[id]; push(ix.realmDungeons, d.realm, id);
        for (const s of [d.secret, d.deep, d.abyss]) if (s) { if (s.equip) WK.dsecret.add('equipment/' + s.equip); if (s.ability) WK.dsecret.add('abilities/' + s.ability); }
        if (d.secret && d.secret.equip) push(ix.gearFrom, d.secret.equip, () => WK.dungeonLink(id) + ', floor ' + d.secret.floor + ' (secret)');
        if (d.deep && d.deep.equip) push(ix.gearFrom, d.deep.equip, () => WK.dungeonLink(id) + ', floor ' + d.deep.floor + ' (deep secret)');
      }
      for (const id in D.enemies) {
        const e = D.enemies[id];
        if (e.absorb && e.absorb.items) for (const it in e.absorb.items) push(ix.itemFrom, it, () => 'Absorb ' + WK.enemyLink(id));
        if (e.absorb && e.absorb.grants) for (const g of e.absorb.grants) if (g.ability) push(ix.enemyGrants, id, g);
        for (const dr of e.drops || []) if (dr.equip) push(ix.gearFrom, dr.equip, () => 'Dropped by ' + WK.enemyLink(id) + ' (' + Math.round(dr.chance * 1000) / 10 + '%)');
      }
      for (const id in D.recipes) {
        const r = D.recipes[id], out = r.out || {};
        if (out.equip) { push(ix.gearFrom, out.equip, 'Crafted (Gear & Crafting)'); ix.recipeFor[out.equip] = r; }
        if (out.item) { push(ix.itemFrom, out.item, 'Crafted (Gear & Crafting)'); ix.recipeFor[out.item] = r; }
        const name = () => out.equip ? WK.gearLink(out.equip) : out.item ? WK.itemLink(out.item) : E(id);
        for (const it in r.cost || {}) if (it !== 'essence') push(ix.itemUse, it, () => 'Crafting ' + name() + ' (' + F(r.cost[it]) + ')');
      }
      const UC = D.ultrakillConfig;
      if (UC && UC.fish) for (const f of UC.fish) if (f.give) for (const it in f.give) push(ix.itemFrom, it, () => WK.spoilers ? 'Fishing in Wrath (' + E(f.name) + ')' : '<span class="spoiler">a secret</span>');
      WK.ix = ix;
    },
    enemyRealm(id) { const l = WK.ix && WK.ix.enemyLoc[id]; if (l && l.length) return l[0].realm; return WK.originRealm('enemies', id); },
    abilityRealm(id) {
      const a = D.abilities[id], s = a && a.source || {};
      if (s.enemy) return WK.enemyRealm(s.enemy);
      if (s.raid) return D.raids[s.raid] && D.raids[s.raid].realm;
      if (s.dungeon) return D.dungeons[s.dungeon] && D.dungeons[s.dungeon].realm;
      if (s.realm) return s.realm;
      const fr = WK.ix && WK.ix.abilityFrom[id]; if (fr && fr.length) return D.raids[fr[0]].realm;
      return WK.originRealm('abilities', id);
    },
    itemRealm(id) {
      const from = [];
      for (const eid in D.enemies) { const e = D.enemies[eid]; if (e.absorb && e.absorb.items && e.absorb.items[id]) from.push(WK.enemyRealm(eid)); }
      if (!from.length) return null;
      return from.some(r => !WK.secretRealms.has(r)) ? null : from[0]; // spoiler only when every source is secret
    },
    sourceText(id) {
      const a = D.abilities[id], s = a.source || {};
      switch (s.type) {
        case 'start': return 'You start with it.';
        case 'absorb': return 'Absorb ' + WK.enemyLink(s.enemy) + ' (Predator decodes it after enough absorptions).';
        case 'copy': return 'Copy it from ' + WK.enemyLink(s.enemy) + ' (fight and analyse it).';
        case 'steal': return 'Steal it from ' + WK.enemyLink(s.enemy) + '.';
        case 'boss': return 'Defeat ' + WK.enemyLink(s.enemy) + '.';
        case 'raid': return 'Raid reward: ' + WK.raidLink(s.raid) + '.';
        case 'dungeon': return 'Found in ' + WK.dungeonLink(s.dungeon) + '.';
        case 'quest': return 'A quest (' + E(human(s.quest || '')) + ').';
        case 'fusion': { const f = D.skillFusions[id]; return 'Skill fusion' + (f ? ' of ' + f.inputs.map(x => WK.abilityLink(x.id) + (x.evolved ? ' (evolved)' : '')).join(' + ') + ' (' + f.ep + ' EP)' : '') + '.'; }
        case 'research': return 'Great Sage research.';
        case 'tournament': return 'The tournament.';
        case 'tech': return 'The tech tree.';
        case 'den': return 'Won in the Gamblers\' Den.';
        case 'saiki': return 'Win a boss fight in Saiki\'s realm at Attention 0.';
        case 'festival': return 'Beat Masayuki ' + D.minigameConfig.chosenWins + ' times in the Founder\'s Festival tournament.';
        case 'foodChain': return 'Food Chain: an evolved Tempest ally (' + E((D.allies[s.ally] || {}).name || '?') + ') teaches it once Predator is Gluttony.';
        case 'drop': case 'realm': return 'Found in ' + WK.realmLink(s.realm) + '.';
        case 'draft': case 'draftReward': return 'The Draft.';
        case 'loops': return 'The time loops.';
        case 'arrow': return 'The Stand Arrow.';
        case 'absorbItem': return 'Absorb ' + WK.gearLink(s.item) + ' with Predator (Inventory).';
        default: return WK.spoilers ? E(human(s.type || 'unknown')) + '.' : 'A secret.';
      }
    },

    /* ---------- page pieces ---------- */
    card(title, body, extra) { return '<section class="wk-card' + (extra ? ' ' + extra : '') + '">' + (title ? '<h3>' + title + '</h3>' : '') + body + '</section>'; },
    list(items, empty) { items = (items || []).map(x => typeof x === 'function' ? x() : x).filter(Boolean); return items.length ? '<ul class="wk-list">' + items.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<p class="dim">' + (empty || 'None.') + '</p>'; },
    hiddenCount(n) { return n > 0 ? '<p class="dim wk-hidden-n">🔒 ' + n + ' more hidden as spoilers. Tick <b>Show spoilers</b> to see them.</p>' : ''; },
    rarity(r) { const x = D.rarities[r]; return '<span class="wk-chip r-' + E(r) + '">' + E(x ? x.name : r) + '</span>'; },
    element(e) { const x = e && D.elements[e]; return x ? '<span class="wk-chip">' + (x.icon || '') + ' ' + E(x.name) + '</span>' : ''; },
    realmFilter(cur, ids) {
      const opts = ['<option value="">All realms</option>'].concat(D.realmOrder.filter(r => D.realms[r] && WK.show(r) && (!ids || ids.has(r))).map(r => '<option value="' + r + '"' + (cur === r ? ' selected' : '') + '>' + E(WK.realmName(r)) + '</option>'));
      return '<select class="wk-filter" data-filter="realm" aria-label="Filter by realm">' + opts.join('') + '</select>';
    },
    table(head, rows) { return '<div class="wk-table-wrap"><table class="wk-table"><thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; },

    /* ---------- pages ---------- */
    pages: {
      home() {
        const n = (o) => Object.keys(o).length;
        const visRealms = D.realmOrder.filter(r => D.realms[r] && WK.show(r));
        return '<h1>Welcome, little slime</h1><p class="lead">This wiki lists everything in Multiverse Devourer: where it comes from, what it does and how to unlock it. Everything is read from the game\'s own files, so it matches the version you play.</p>' +
          '<div class="wk-stats">' + [['realms', visRealms.length + (WK.spoilers ? '' : '+'), 'Realms'], ['enemies', n(D.enemies), 'Enemies'], ['abilities', n(D.abilities), 'Abilities'], ['items', n(D.items), 'Items'], ['gear', n(D.equipment), 'Gear'], ['raids', n(D.raids), 'Raids'], ['dungeons', n(D.dungeons), 'Dungeons'], ['achievements', n(D.achievements), 'Achievements']]
            .map(x => '<a class="wk-stat" href="#' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></a>').join('') + '</div>' +
          WK.card('🌱 Your first hour', WK.list([
            'Combat runs by itself. You fight the zone\'s enemies, earn <b>Essence</b> (◆) and XP, and level up.',
            '<b>Predator</b> absorbs defeated enemies (it costs mana; auto-absorb is in the Combat tab). Absorbing gives materials, and after enough absorptions Great Sage decodes the enemy\'s ability for you.',
            '<b>Great Sage</b> analyses every enemy you fight. Higher analysis shows its stats and weaknesses, unlocks recipes and makes some enemies absorbable. Press <b>F</b> (Focus Analysis) to study the current enemy faster.',
            'Put active abilities in your loadout slots (Abilities tab) and cast them with the number keys. Evolving your species adds more slots. Passives always apply, slotted or not.',
            'Spend Essence in <b>Upgrades</b>, and start <b>Research</b>. Research brings automation such as auto-cast and auto-advance.',
            'Clear a zone (its kill count), beat its boss, and the next zone opens. Bosses open new realms, raids and dungeons.'
          ])) +
          WK.card('🧭 Where to go next', WK.list([
            '<b>Realms</b> are worlds from other series. Each one has its zones, a rule of its own (a modifier) and its own abilities and gear. See <a href="#realms">Realms</a>.',
            '<b>Raids</b> are multi-phase boss fights. You need a key item, usually crafted from that realm\'s materials. Raid rewards are exclusive.',
            '<b>Dungeons</b> are roguelike runs with boons. Deep floors hide secret gear.',
            '<b>Evolution</b>: species tiers, evolving skills (branches) and fusing two skills into a new one. EP comes from bosses.',
            '<b>Reincarnation</b> (once you are a True Demon Lord) resets the world for Souls, spent in the Soul Tree on permanent bonuses. Your abilities, gear and analysis are kept.',
            'Stuck on an enemy? Open its page here. It lists its weaknesses, traits and Great Sage\'s notes (spoilers), and the abilities that counter it.'
          ])) +
          WK.card('💡 Tips', WK.list([
            'Enemies hit by an element they are weak to take extra damage; the wiki shows each enemy\'s weaknesses and resistances.',
            'A charging enemy (⚠ wind-up) can be interrupted, dodged or parried. Abilities with the interrupt tag stop it.',
            'Gear has hidden traits that Great Sage reveals over time, and some gear can be absorbed for a permanent bonus.',
            'Secret realms exist. They are hidden here until you tick <b>Show spoilers</b>; finding them yourself is half the fun.'
          ]));
      },
      realms() {
        let hidden = 0;
        const rows = D.realmOrder.filter(r => D.realms[r]).map(rid => {
          const r = D.realms[rid]; if (!WK.show(rid)) { hidden++; return ''; }
          return '<a class="wk-tile" href="#realm/' + rid + '"><b>' + E(r.name) + (r.secret ? ' <span class="wk-chip warn">secret</span>' : '') + '</b><span class="dim">' + E(r.tagline || r.desc || '') + '</span><span class="wk-sub">' + r.zones.filter(z => !z.secret || WK.spoilers).length + ' zones · ' + ((WK.ix.realmRaids[rid] || []).length) + ' raids · ' + ((WK.ix.realmDungeons[rid] || []).length) + ' dungeons</span></a>';
        });
        return '<h1>Realms</h1><p class="lead">In the order the game opens them.</p><div class="wk-tiles">' + rows.join('') + '</div>' + WK.hiddenCount(hidden);
      },
      realm(id) {
        const r = D.realms[id]; if (!r) return WK.notFound();
        if (!WK.show(id)) return WK.spoilerPage();
        const un = WK.conds(r.unlock);
        const zones = r.zones.map(z => {
          if (z.secret && !WK.spoilers) return '<li class="dim">🔒 A hidden zone (spoiler)</li>';
          return '<li><b>' + E(z.name) + '</b>' + (z.secret ? ' <span class="wk-chip warn">hidden zone</span>' : '') + ' <span class="dim">· ' + E(MD.threat.zone(z)) + ' (level ×' + F(z.mult) + ') · ' + (z.clearText || z.killsToClear + ' kills to clear') + '</span>' + WK.houseRule(z) + '<br><span class="dim">' + E(z.desc || '') + '</span><br>' +
            (z.pool || []).map(p => WK.enemyLink(p.enemy)).join(' · ') + (z.boss ? ' · Boss: ' + WK.enemyLink(z.boss) : '') +
            (z.secret && WK.spoilers ? '<br><span class="dim">Opens with: ' + WK.conds(z.secret).join(', ') + '</span>' : '') + '</li>';
        }).join('');
        const mods = (r.modifiers || []).map(m => '<li><b>' + E(m.name) + '</b>: ' + E(m.desc || '') + '</li>').join('');
        return '<p class="wk-crumb"><a href="#realms">Realms</a> ›</p><h1>' + E(r.name) + (r.secret ? ' <span class="wk-chip warn">secret realm</span>' : '') + '</h1><p class="lead">' + E(r.desc || '') + '</p>' +
          WK.card('🔓 How to unlock', WK.list(un, 'Open from the start.') + (r.secret && r.secretHint ? '<p class="dim">Hint: ' + E(r.secretHint) + '</p>' : '')) +
          (mods ? WK.card('🌐 Realm rule', '<ul class="wk-list">' + mods + '</ul>') : '') +
          WK.card('🗺 Zones', '<ol class="wk-list wk-zones">' + zones + '</ol>') +
          WK.card('⚔ Raids', WK.list((WK.ix.realmRaids[id] || []).map(WK.raidLink))) +
          WK.card('🕳 Dungeons', WK.list((WK.ix.realmDungeons[id] || []).map(WK.dungeonLink))) +
          WK.card('✦ Abilities from here', WK.list(Object.keys(D.abilities).filter(a => WK.abilityRealm(a) === id && WK.abilityVisible(a)).map(WK.abilityLink))) +
          WK.card('🛡 Gear from here', WK.list(Object.keys(D.equipment).filter(q => D.equipment[q].realm === id).map(WK.gearLink)));
      },
      enemies(q, f) {
        let hidden = 0; const realm = f.realm || '';
        const ids = Object.keys(D.enemies).filter(id => { const r = WK.enemyRealm(id); if (!WK.enemyVisible(id)) { hidden++; return false; } return !realm || r === realm; });
        const rows = ids.map(id => { const e = D.enemies[id], r = WK.enemyRealm(id);
          return '<tr><td>' + WK.enemyLink(id) + (e.boss ? ' <span class="wk-chip warn">boss</span>' : '') + (e.raid ? ' <span class="wk-chip">raid</span>' : '') + '</td><td>' + (r ? WK.realmLink(r) : '<span class="dim">—</span>') + '</td><td>' + WK.element(e.element) + '</td><td class="num">' + F(e.hp) + '</td><td class="num">' + F(e.atk) + '</td><td class="num">' + F(e.def) + '</td></tr>'; });
        return '<h1>Enemies</h1><p class="lead">Base stats; each zone multiplies them by its level (×), and from level ×150 on the threat curve adds more. The realm page shows each zone\'s TenSura rank and EP.</p><div class="wk-tools">' + WK.realmFilter(realm) + ' <span class="dim">' + ids.length + ' shown</span></div>' +
          WK.table(['Enemy', 'Realm', 'Element', 'HP', 'ATK', 'DEF'], rows) + WK.hiddenCount(hidden);
      },
      enemy(id) {
        const e = D.enemies[id]; if (!e) return WK.notFound();
        if (!WK.enemyVisible(id)) return WK.spoilerPage();
        const loc = (WK.ix.enemyLoc[id] || []).filter(l => WK.show(l.realm) && (!l.zone || !l.zone.secret || WK.spoilers)).map(l => l.raid ? 'Raid ' + WK.raidLink(l.raid) + ' — ' + E(l.phase) : E(l.zone.name) + (l.boss ? ' (boss)' : '') + ' in ' + WK.realmLink(l.realm));
        const aff = e.affinity || {}, weak = Object.keys(aff).filter(k => aff[k] > 1), res = Object.keys(aff).filter(k => aff[k] < 1);
        const ab = e.absorb;
        const grants = (WK.ix.enemyGrants[id] || []).map(g => WK.abilityLink(g.ability) + ' <span class="dim">(after ' + g.req + ' absorption' + (g.req === 1 ? '' : 's') + ')</span>');
        const copies = Object.keys(D.abilities).filter(a => { const s = D.abilities[a].source; return s && s.enemy === id && s.type !== 'absorb'; }).map(a => WK.abilityLink(a) + ' <span class="dim">(' + E(D.abilities[a].source.type) + ')</span>');
        const counters = Object.keys(D.abilities).filter(a => WK.abilityVisible(a) && (D.abilities[a].counters || []).some(c => c.indexOf(e.name) >= 0)).map(WK.abilityLink);
        const traits = Object.keys(e.traits || {}).map(t => { const v = e.traits[t]; return '<b>' + E(human(t)) + '</b>' + (v && v.name ? ': ' + E(v.name) : ''); });
        return '<p class="wk-crumb"><a href="#enemies">Enemies</a> ›</p><h1>' + (e.icon || '') + ' ' + E(e.name) + (e.boss ? ' <span class="wk-chip warn">boss</span>' : '') + '</h1><p class="lead">' + E(e.desc || '') + '</p>' +
          WK.card('📍 Where', WK.list(loc, 'Appears through a special event or system.')) +
          WK.card('📊 Stats', '<p>HP ' + F(e.hp) + ' · ATK ' + F(e.atk) + ' · DEF ' + F(e.def) + ' · attacks every ' + e.interval + ' s · ' + WK.element(e.element) + '</p><p class="dim">Base values. Zones and raids multiply HP, ATK and DEF by their level. Rewards: ' + F(e.essence) + ' Essence, ' + F(e.xp) + ' XP (also multiplied).</p>' +
            (weak.length ? '<p>Weak to: ' + weak.map(k => WK.element(k) + ' ×' + aff[k]).join(' ') + '</p>' : '') + (res.length ? '<p>Resists: ' + res.map(k => WK.element(k) + ' ×' + aff[k]).join(' ') + '</p>' : '') +
            (traits.length ? '<p>Traits: ' + traits.join(' · ') + '</p>' : '')) +
          WK.card('🫧 Predator', ab ? '<p>Absorb cost: ' + F(ab.mana) + ' mana' + (ab.conditions && ab.conditions.length ? ' · needs ' + WK.conds(ab.conditions.map(c => Object.assign({ enemy: id }, c))).join(', ') : '') + '</p>' +
            (ab.items && Object.keys(ab.items).length ? '<p>Materials: ' + Object.keys(ab.items).map(it => WK.itemLink(it) + ' <span class="dim">(' + span(ab.items[it]) + ')</span>').join(', ') + '</p>' : '') +
            (grants.length ? '<p>Decoded abilities:</p>' + WK.list(grants) : '') : '<p class="dim">Cannot be absorbed.</p>') +
          (copies.length ? WK.card('✦ Other abilities from it', WK.list(copies)) : '') +
          (counters.length ? WK.card('🗡 Counters', WK.list(counters)) : '') +
          (e.hidden ? WK.card('🧠 Great Sage\'s note', WK.spoilers ? '<p>' + E(e.hidden) + '</p>' : '<p class="dim">🔒 Revealed in game at full analysis. Tick Show spoilers to read it here.</p>') : '');
      },
      abilities(q, f) {
        let hidden = 0; const realm = f.realm || '', rar = f.rarity || '';
        const ids = Object.keys(D.abilities).filter(id => { if (!WK.abilityVisible(id)) { hidden++; return false; } return (!realm || WK.abilityRealm(id) === realm) && (!rar || D.abilities[id].rarity === rar); });
        ids.sort((a, b) => ((D.rarities[D.abilities[b].rarity] || {}).order || 0) - ((D.rarities[D.abilities[a].rarity] || {}).order || 0) || D.abilities[a].name.localeCompare(D.abilities[b].name));
        const rsel = '<select class="wk-filter" data-filter="rarity" aria-label="Filter by class"><option value="">All classes</option>' + Object.keys(D.rarities).map(r => '<option value="' + r + '"' + (rar === r ? ' selected' : '') + '>' + E(D.rarities[r].name) + '</option>').join('') + '</select>';
        const rows = ids.map(id => { const a = D.abilities[id], r = WK.abilityRealm(id);
          return '<tr><td>' + WK.abilityLink(id) + '</td><td>' + WK.rarity(a.rarity) + '</td><td>' + (a.active ? 'Active' : 'Passive') + '</td><td>' + (r ? WK.realmLink(r) : '<span class="dim">—</span>') + '</td><td class="dim">' + E(human(a.source.type || '')) + '</td></tr>'; });
        return '<h1>Abilities</h1><div class="wk-tools">' + WK.realmFilter(realm) + ' ' + rsel + ' <span class="dim">' + ids.length + ' shown</span></div>' + WK.table(['Ability', 'Class', 'Type', 'Realm', 'Source'], rows) + WK.hiddenCount(hidden);
      },
      ability(id) {
        const a = D.abilities[id]; if (!a) return WK.notFound();
        if (!WK.abilityVisible(id)) return WK.spoilerPage();
        const act = a.active, pas = a.passive;
        const actText = act ? '<p>' + [act.kind ? E(human(act.kind)) : '', act.cost != null ? F(act.cost) + ' MP' : '', act.cooldown != null ? act.cooldown + ' s cooldown' : '', act.mult ? '×' + act.mult + ' ATK' : '', act.hits > 1 ? act.hits + ' hits' : '', act.element ? WK.element(act.element) : ''].filter(Boolean).join(' · ') + '</p>' +
          ((act.statuses || []).length ? '<p class="dim">Inflicts: ' + act.statuses.map(s => E(((D.statuses[s.id] || {}).name) || human(s.id)) + (s.dur ? ' (' + s.dur + ' s)' : '')).join(', ') + '</p>' : '') +
          ((act.tags || []).length ? '<p class="dim">Tags: ' + act.tags.map(E).join(', ') + '</p>' : '') : '';
        const pasMods = pas && modText(pas.mods || pas);
        const fusionsUsing = Object.keys(D.skillFusions).filter(fid => D.skillFusions[fid].inputs.some(x => x.id === id)).map(WK.abilityLink);
        return '<p class="wk-crumb"><a href="#abilities">Abilities</a> ›</p><h1>' + E(a.name) + ' ' + WK.rarity(a.rarity) + ' ' + WK.element(a.element) + '</h1><p class="lead">' + E(a.description || '') + '</p>' +
          WK.card('🔓 How to get it', '<p>' + WK.sourceText(id) + '</p>' + (a.raidOnly || a.dungeonOnly || a.tournamentOnly || a.draftOnly ? '<p class="dim">Exclusive: only from this source.</p>' : '')) +
          (act ? WK.card('⚡ Active', actText) : '') +
          (pasMods && pasMods.length ? WK.card('🛡 Passive' + (act ? ' <span class="dim">· always on, slotted or not; trains mastery from every kill</span>' : ''), WK.list(pasMods)) : '') +
          ((a.notes || []).length ? WK.card('📝 Notes', WK.list(a.notes.map(E))) : '') +
          ((a.counters || []).length ? WK.card('🗡 Good against', WK.list(a.counters.map(E))) : '') +
          ((a.synergies || []).length ? WK.card('⚯ Works well with', WK.list(a.synergies.map(WK.abilityLink))) : '') +
          ((a.restrictions || []).length ? WK.card('⚠ Restrictions', WK.list(a.restrictions.map(E))) : '') +
          (fusionsUsing.length ? WK.card('⚗ Fuses into', WK.list(fusionsUsing)) : '');
      },
      items(q, f) {
        let hidden = 0;
        const ids = Object.keys(D.items).filter(id => { if (!WK.vis('items', id, WK.itemRealm(id))) { hidden++; return false; } return true; }).sort((a, b) => D.items[a].name.localeCompare(D.items[b].name));
        const rows = ids.map(id => '<tr><td>' + WK.itemLink(id) + '</td><td class="dim">' + E(D.items[id].desc || '') + '</td><td class="num">' + ((WK.ix.itemFrom[id] || []).length) + '</td></tr>');
        return '<h1>Items and materials</h1>' + WK.table(['Item', 'Description', 'Sources'], rows) + WK.hiddenCount(hidden);
      },
      item(id) {
        const it = D.items[id]; if (!it) return WK.notFound();
        if (!WK.vis('items', id, WK.itemRealm(id))) return WK.spoilerPage();
        const rec = WK.ix.recipeFor[id];
        return '<p class="wk-crumb"><a href="#items">Items</a> ›</p><h1>' + (it.icon || '') + ' ' + E(it.name) + '</h1><p class="lead">' + E(it.desc || '') + '</p>' +
          WK.card('📦 Where to get it', WK.list(WK.ix.itemFrom[id], 'A reward from a special system or event.')) +
          (rec ? WK.card('🔨 Recipe', '<p>' + Object.keys(rec.cost).map(k => WK.itemLink(k, rec.cost[k])).join(' + ') + '</p>' + (rec.discover ? '<p class="dim">Recipe appears after: ' + WK.conds(rec.discover).join(', ') + '</p>' : '')) : '') +
          WK.card('🧩 Used for', WK.list(WK.ix.itemUse[id], 'Nothing known (it may be sold, traded or kept as a trophy).'));
      },
      gear(q, f) {
        let hidden = 0; const realm = f.realm || '', slot = f.slot || '';
        const ids = Object.keys(D.equipment).filter(id => { const g = D.equipment[id]; if (!WK.vis('equipment', id, g.realm)) { hidden++; return false; } return (!realm || g.realm === realm) && (!slot || g.slot === slot); });
        const ssel = '<select class="wk-filter" data-filter="slot" aria-label="Filter by slot"><option value="">All slots</option>' + ['weapon', 'armor', 'accessory', 'artifact'].map(s => '<option value="' + s + '"' + (slot === s ? ' selected' : '') + '>' + E(D.equipSlots[s]) + '</option>').join('') + '</select>';
        const rows = ids.map(id => { const g = D.equipment[id]; return '<tr><td>' + WK.gearLink(id) + '</td><td>' + E(D.equipSlots[g.slot] || g.slot) + '</td><td>' + E(human(g.rarity || '')) + '</td><td>' + (g.realm ? WK.realmLink(g.realm) : '<span class="dim">—</span>') + '</td><td class="dim">' + E(modText(g.mods).join(', ')) + '</td></tr>'; });
        return '<h1>Gear</h1><div class="wk-tools">' + WK.realmFilter(realm) + ' ' + ssel + ' <span class="dim">' + ids.length + ' shown</span></div>' + WK.table(['Gear', 'Slot', 'Grade', 'Realm', 'Stats'], rows) + WK.hiddenCount(hidden);
      },
      gearItem(id) {
        const g = D.equipment[id]; if (!g) return WK.notFound();
        if (!WK.vis('equipment', id, g.realm)) return WK.spoilerPage();
        const rec = WK.ix.recipeFor[id], from = (WK.ix.gearFrom[id] || []).slice();
        if (!from.length) from.push({ den: 'Won in the Gamblers\' Den', steal: 'Stolen from an enemy', rift: 'The Multiverse Rift shop', quest: 'A gift for a certain deed. The description says which.' }[g.source] || E(human(g.source || 'unknown')));
        return '<p class="wk-crumb"><a href="#gear">Gear</a> ›</p><h1>' + E(g.name) + ' <span class="wk-chip">' + E(D.equipSlots[g.slot] || g.slot) + '</span> <span class="wk-chip">' + E(human(g.rarity || '')) + '</span></h1><p class="lead">' + E(g.desc || '') + '</p>' +
          WK.card('📊 Stats', WK.list(modText(g.mods))) +
          WK.card('📦 Where to get it', WK.list(from) + (rec ? '<p>Recipe: ' + Object.keys(rec.cost).map(k => WK.itemLink(k, rec.cost[k])).join(' + ') + '</p>' + (rec.discover ? '<p class="dim">Recipe appears after: ' + WK.conds(rec.discover).join(', ') + '</p>' : '') : '')) +
          (g.hidden ? WK.card('🧠 Hidden trait', WK.spoilers ? '<p>' + E(g.hidden.text || '') + '</p>' + WK.list(modText(g.hidden.mods)) : '<p class="dim">🔒 Great Sage reveals it in game. Tick Show spoilers to read it here.</p>') : '') +
          (g.absorbTrait ? WK.card('🫧 Absorb it', '<p>' + E(g.absorbTrait.text || '') + '</p>') : '');
      },
      raids() {
        let hidden = 0;
        const rows = D.realmOrder.flatMap(rid => (WK.ix.realmRaids[rid] || [])).map(id => { const r = D.raids[id]; if (!WK.vis('raids', id, r.realm)) { hidden++; return ''; }
          return '<tr><td>' + WK.raidLink(id) + '</td><td>' + WK.realmLink(r.realm) + '</td><td>' + (r.phases || []).length + '</td><td>' + WK.itemLink(r.key) + '</td><td>' + E(MD.threat.raid(r, true)) + '</td></tr>'; });
        return '<h1>Raids</h1><p class="lead">Multi-phase fights. Each one needs its key item and has rewards you cannot get anywhere else.</p>' + WK.table(['Raid', 'Realm', 'Phases', 'Key', 'Threat'], rows) + WK.hiddenCount(hidden);
      },
      raid(id) {
        const r = D.raids[id]; if (!r) return WK.notFound();
        if (!WK.vis('raids', id, r.realm)) return WK.spoilerPage();
        const ex = r.exclusive || {};
        return '<p class="wk-crumb"><a href="#raids">Raids</a> ›</p><h1>' + (r.icon || '') + ' ' + E(r.name) + '</h1><p class="lead">' + E(r.desc || '') + '</p>' +
          WK.card('🔓 Unlock', WK.list(WK.conds(r.unlock).concat(['Key: ' + WK.itemLink(r.key)]))) +
          WK.card('⚔ Phases', '<ol class="wk-list">' + (r.phases || []).map(p => '<li><b>' + E(p.name) + '</b>: ' + WK.enemyLink(p.enemy) + (p.waves > 1 ? ' ×' + p.waves + ' waves' : '') + '<br><span class="dim">' + E(p.briefing || '') + '</span></li>').join('') + '</ol><p class="dim">Enemy level ×' + F(r.mult) + '.</p>') +
          WK.card('🏆 Exclusive rewards', WK.list((ex.abilities || []).map(WK.abilityLink).concat((ex.equipment || []).map(WK.gearLink)))) +
          (r.repeat ? WK.card('🔁 Repeat clears', WK.list(Object.keys(r.repeat.items || {}).map(it => WK.itemLink(it) + ' <span class="dim">(' + span(r.repeat.items[it]) + ')</span>'))) : '');
      },
      dungeons() {
        let hidden = 0;
        const rows = Object.keys(D.dungeons).map(id => { const d = D.dungeons[id]; if (!WK.vis('dungeons', id, d.realm)) { hidden++; return ''; } return '<tr><td>' + WK.dungeonLink(id) + '</td><td>' + (d.realm ? WK.realmLink(d.realm) : '—') + '</td><td class="dim">' + E(d.desc || '') + '</td></tr>'; });
        return '<h1>Dungeons</h1><p class="lead">Roguelike runs: floors get harder, boons stack up, and deep floors hide secrets.</p>' + WK.table(['Dungeon', 'Realm', 'Description'], rows) + WK.hiddenCount(hidden);
      },
      dungeon(id) {
        const d = D.dungeons[id]; if (!d) return WK.notFound();
        if (!WK.vis('dungeons', id, d.realm)) return WK.spoilerPage();
        const sec = (s, label) => s ? '<li><b>' + label + ', floor ' + s.floor + '</b>: ' + (WK.spoilers ? (s.equip ? WK.gearLink(s.equip) : s.ability ? WK.abilityLink(s.ability) : s.evolve ? WK.abilityLink(s.evolve) + ' → ' + E(WK.stageName(s.evolve, s.stage || 1)) : s.wish ? E(s.name + ': ' + s.text) : '?') : '<span class="spoiler">???</span>') + '<br><span class="dim">' + E(s.hint || '') + '</span></li>' : '';
        const abil = Object.keys(D.abilities).filter(a => D.abilities[a].source && D.abilities[a].source.dungeon === id).map(WK.abilityLink);
        return '<p class="wk-crumb"><a href="#dungeons">Dungeons</a> ›</p><h1>' + (d.icon || '') + ' ' + E(d.name) + '</h1><p class="lead">' + E(d.desc || '') + '</p>' +
          WK.card('🔓 Unlock', WK.list(WK.conds(d.unlock), 'Open once its realm is.')) +
          WK.card('🗝 Secrets', '<ul class="wk-list">' + sec(d.secret, 'Secret') + sec(d.deep, 'Deep secret') + sec(d.abyss, 'Abyss secret (floor 200)') + '</ul>') +
          (abil.length ? WK.card('✦ Abilities found here', WK.list(abil)) : '');
      },
      growth() {
        let hidden = 0; const ups = Object.values(D.upgrades).filter(u => WK.vis('upgrades', u.id, u.realm) || (hidden++, false)), groups = {};
        for (const u of ups) (groups[u.group || 'other'] || (groups[u.group || 'other'] = [])).push(u);
        const upHtml = Object.keys(groups).map(g => WK.card('▲ ' + E(human(g)) + ' upgrades', WK.list(groups[g].map(u => '<b>' + E(u.name) + '</b> <span class="dim">— ' + E(u.desc || '') + '</span>' + (u.perLevel ? ' <span class="wk-sub">' + E(modText(u.perLevel).join(', ')) + ' per level</span>' : '') + (u.beyond ? ' <span class="wk-sub">· Lv ' + (u.beyond.from + 1) + (u.maxLevel ? '–' + u.maxLevel : '+') + ' (' + E(u.beyond.name) + '): ' + E(modText(u.beyond.perLevel).join(', ')) + ' per level</span>' : ''))))).join('');
        const res = Object.values(D.research).filter(r => WK.vis('research', r.id, r.realm) || (hidden++, false)).map(r => '<b>' + E(r.name) + '</b> <span class="dim">(Great Sage Lv ' + (MD.sage && MD.sage.sageReq ? MD.sage.sageReq(r.id) : r.sage || 1) + ', ' + F(r.cost) + ' research' + (r.req && r.req.length ? ', after ' + r.req.map(x => E((D.research[x] || {}).name || x)).join(', ') : '') + ')</span><br>' + E(r.desc || ''));
        const sp = Object.values(D.species).map(s => '<b>' + E(s.name) + '</b> <span class="dim">(' + WK.conds(s.req).join(', ') + ')</span><br>' + E(s.desc || '') + (s.unlocks ? '<br><span class="wk-sub">' + s.unlocks.map(E).join(' · ') + '</span>' : ''));
        return '<h1>Growth: upgrades, research, species</h1>' + upHtml + WK.card('◉ Research', WK.list(res)) + WK.card('🧬 Species evolution', WK.list(sp)) + WK.hiddenCount(hidden);
      },
      achievements() {
        const cats = D.achievementCats; let hidden = 0;
        const by = {};
        for (const id in D.achievements) { const a = D.achievements[id]; if (a.secret && !WK.spoilers) { hidden++; continue; } if (!WK.vis('achievements', id, a.realm)) { hidden++; continue; } (by[a.cat] || (by[a.cat] = [])).push(a); }
        return '<h1>Achievements</h1>' + Object.keys(cats).filter(c => by[c]).map(c => WK.card(E(cats[c]), WK.list(by[c].map(a => '<b>' + E(a.name) + '</b> <span class="dim">· ' + a.pts + ' pts' + (a.title ? ' · title <i>' + E(a.title) + '</i>' : '') + '</span><br>' + E(a.desc || ''))))).join('') + WK.hiddenCount(hidden);
      },
      codes() {
        const C = D.codes || {}, ids = Object.keys(C); let hidden = 0;
        const vis = id => { if (WK.spoilers) return true; const r = WK.codeRealm(id); if (r && WK.secretRealms.has(r)) { hidden++; return false; } return true; };
        const ach = c => { for (const id in D.achievements) { const a = D.achievements[id]; if (a.desc && a.desc.indexOf(c.code + ' challenge') >= 0) return a; } return null; };
        const row = id => { const c = C[id], a = c.kind === 'challenge' && ach(c);
          return '<tr><td><code class="wk-code">' + E(c.code) + '</code></td><td>' + (c.icon || '') + ' ' + E(c.name) + '</td><td>' + E(c.desc || '') + (c.permadeath ? ' <span class="wk-chip warn">permadeath</span>' : '') + '</td>' + (c.kind === 'challenge' ? '<td>' + (a ? '<b>' + E(a.name) + '</b><br><span class="dim">' + E(a.desc) + (a.title ? ' Title: <i>' + E(a.title) + '</i>' : '') + '</span>' : '—') + '</td>' : '') + '</tr>'; };
        const fun = ids.filter(id => C[id].kind !== 'challenge' && !C[id].theme && vis(id)), themes = ids.filter(id => C[id].theme && vis(id)), ch = ids.filter(id => C[id].kind === 'challenge' && vis(id));
        const L = D.loreCodes || {}, lr = {}; let lsec = 0;
        for (const id in L) { const h = L[id].host || [], r = WK.hostRealm(h[0], h[1]) || WK.LORE_REALM[h[1]] || null; if (r && WK.secretRealms.has(r) && !WK.spoilers) lsec++; else { const n = r ? WK.realmName(r) : 'the base game'; lr[n] = (lr[n] || 0) + 1; } }
        return '<h1>Codes</h1><p class="lead">Enter codes in <b>Settings → Code</b>. They are not case-sensitive, and spaces or underscores work in place of dashes. A wrong code does nothing. Once redeemed, a code shows up in Settings with an on/off switch and is saved with your game.</p>' +
          WK.card('🎉 Fun codes', '<p class="dim">Cosmetic or extra information only. They never skip progress or change your stats.</p>' + WK.table(['Code', 'Name', 'Effect'], fun.map(row))) +
          WK.card('🎨 Themes', '<p class="dim">One theme at a time: switching one on switches the others off.</p>' + WK.table(['Code', 'Name', 'Effect'], themes.map(row))) +
          WK.card('🔥 Challenge modes', '<p class="dim">These <b>do</b> change the rules. A redeemed challenge starts switched off, and switching it on asks first. Bosses you beat while it is on are counted and earn a secret achievement with a title.</p>' + WK.table(['Code', 'Name', 'Effect', 'Achievement'], ch.map(row))) +
          WK.card('📜 Lore codes', '<p>' + Object.keys(L).length + ' more codes are hidden in the game\'s own texts (item, skill, enemy and achievement descriptions), written in CAPITALS. Redeeming one is permanent and earns a secret achievement with a title; finding them all earns <i>Lorekeeper</i>. They are not listed anywhere: finding them is the point.</p>' +
            '<p class="dim">Where they hide: ' + Object.keys(lr).map(n => E(n) + (lr[n] > 1 ? ' (' + lr[n] + ')' : '')).join(', ') + (lsec ? ', and ' + lsec + ' in secret realms' : '') + '.</p>') +
          (WK.spoilers ? WK.card('🛠 Special codes', WK.table(['Code', 'Effect'], ['<tr><td><code class="wk-code">RIMURU-TEMPEST</code></td><td><b>Admin mode.</b> Adds an Admin tab for testing: resources, items, abilities, gear, realms and more. It skips progress, so use it on a copy of your save.</td></tr>', '<tr><td><code class="wk-code">GREAT-SAGE-LAB</code></td><td><b>Experimental features.</b> A switch in Settings → Code that shows work-in-progress features.</td></tr>'])) : '') +
          WK.hiddenCount(hidden + (WK.spoilers ? 0 : 2));
      },
      search(q) {
        q = (q || '').trim().toLowerCase(); if (q.length < 2) return '<h1>Search</h1><p class="dim">Type at least two letters.</p>';
        const hit = (s) => s && String(s).toLowerCase().indexOf(q) >= 0;
        const groups = [
          ['Realms', Object.keys(D.realms).filter(id => WK.show(id) && (hit(D.realms[id].name) || hit(D.realms[id].desc))).map(WK.realmLink)],
          ['Enemies', Object.keys(D.enemies).filter(id => WK.enemyVisible(id) && (hit(D.enemies[id].name) || hit(D.enemies[id].desc))).map(WK.enemyLink)],
          ['Abilities', Object.keys(D.abilities).filter(id => WK.abilityVisible(id) && (hit(D.abilities[id].name) || hit(D.abilities[id].description))).map(WK.abilityLink)],
          ['Items', Object.keys(D.items).filter(id => WK.vis('items', id, WK.itemRealm(id)) && (hit(D.items[id].name) || hit(D.items[id].desc))).map(id => WK.itemLink(id))],
          ['Gear', Object.keys(D.equipment).filter(id => WK.vis('equipment', id, D.equipment[id].realm) && (hit(D.equipment[id].name) || hit(D.equipment[id].desc))).map(WK.gearLink)],
          ['Raids', Object.keys(D.raids).filter(id => WK.vis('raids', id, D.raids[id].realm) && (hit(D.raids[id].name) || hit(D.raids[id].desc))).map(WK.raidLink)],
          ['Dungeons', Object.keys(D.dungeons).filter(id => WK.vis('dungeons', id, D.dungeons[id].realm) && (hit(D.dungeons[id].name) || hit(D.dungeons[id].desc))).map(WK.dungeonLink)]
        ];
        const total = groups.reduce((n, g) => n + g[1].length, 0);
        return '<h1>Search: “' + E(q) + '”</h1><p class="dim">' + total + ' result' + (total === 1 ? '' : 's') + (WK.spoilers ? '' : ' (spoilers excluded)') + '</p>' +
          groups.filter(g => g[1].length).map(g => WK.card(g[0] + ' <span class="dim">' + g[1].length + '</span>', '<p class="wk-results">' + g[1].slice(0, 200).join(' · ') + '</p>')).join('');
      }
    },
    /** Safety net with spoilers off: names of secret realms, hidden zones and secret-realm entries (two words or more, so common
        words are left alone) are blanked out of any text, such as a description that mentions where something is found. */
    terms: null,
    secretTerms() {
      if (WK.terms) return WK.terms;
      const out = new Set(), keep = new Set(), T = ['enemies', 'abilities', 'items', 'equipment', 'raids', 'dungeons', 'upgrades', 'research'];
      for (const r of WK.secretRealms) { out.add(D.realms[r].name); for (const z of D.realms[r].zones) out.add(z.name); }
      for (const rid in D.realms) for (const z of D.realms[rid].zones) if (z.secret) out.add(z.name);
      for (const t of T) for (const id in D[t] || {}) { const r = WK.originRealm(t, id), n = D[t][id].name; if (!n) continue; if ((r && WK.secretRealms.has(r)) || WK.dsecret.has(t + '/' + id)) { if (/\s/.test(n.trim())) out.add(n); } else keep.add(n); }
      for (const n of keep) out.delete(n);
      for (const rid in D.realms) if (!WK.secretRealms.has(rid)) out.delete(D.realms[rid].name);
      const list = [...out].filter(n => n && n.length > 3).sort((a, b) => b.length - a.length);
      WK.terms = list.length ? new RegExp(list.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') : null;
      return WK.terms;
    },
    redact(root) {
      const re = WK.secretTerms(); if (!re) return;
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
      while (walk.nextNode()) nodes.push(walk.currentNode);
      for (const n of nodes) { re.lastIndex = 0; if (re.test(n.nodeValue)) { re.lastIndex = 0; n.nodeValue = n.nodeValue.replace(re, '???'); } }
    },
    /** The realm an entry of any table belongs to, as best the data says. */
    hostRealm(t, id) {
      const x = (D[t] || {})[id] || {};
      if (t === 'enemies') return WK.enemyRealm(id);
      if (t === 'abilities') return WK.abilityRealm(id);
      if (x.realm) return x.realm;
      if (t === 'items') { for (const eid in D.enemies) { const e = D.enemies[eid]; if (e.absorb && e.absorb.items && e.absorb.items[id]) { const r = WK.enemyRealm(eid); if (r) return r; } } }
      return WK.originRealm(t, id);
    },
    /** Lore code hosts the data does not tie to a realm (a quest skill, an achievement, a Grail item). */
    LORE_REALM: { luckyThief: 'konosuba', stormBlessing: 'jura', witchBlessing: 'rezero', grailShard: 'fate' },
    /** The realm a code belongs to (a theme or challenge of a secret realm is a spoiler). */
    CODE_REALM: { silverWolf: 'starrail', aha: 'starrail', paths: 'starrail', bloodIsFuel: 'ultrakill', mustDie: 'ultrakill', goodGrief: 'saiki', nokotan: 'nokotan' },
    codeRealm(id) {
      if (WK.CODE_REALM[id]) return WK.CODE_REALM[id];
      const c = D.codes[id], t = (c.code + ' ' + c.name + ' ' + c.desc).toLowerCase();
      for (const r of WK.secretRealms) if (t.indexOf(D.realms[r].name.toLowerCase()) >= 0 || t.indexOf(r.toLowerCase()) >= 0) return r;
      return null;
    },
    notFound() { return '<h1>Not found</h1><p>That page does not exist. <a href="#home">Back to the start</a>.</p>'; },
    spoilerPage() { return '<h1>🔒 Spoiler</h1><p>This page belongs to a secret. Tick <b>Show spoilers</b> at the top to read it.</p>'; },

    /* ---------- routing ---------- */
    NAV: [['home', '🏠 Start'], ['codes', '🔑 Codes'], ['realms', '🌐 Realms'], ['enemies', '👹 Enemies'], ['abilities', '✦ Abilities'], ['items', '📦 Items'], ['gear', '🛡 Gear'], ['raids', '⚔ Raids'], ['dungeons', '🕳 Dungeons'], ['growth', '▲ Growth'], ['achievements', '🏆 Achievements']],
    filters: {},
    route() {
      const h = decodeURIComponent((location.hash || '#home').slice(1)), i = h.indexOf('/');
      const page = i < 0 ? h : h.slice(0, i), arg = i < 0 ? '' : h.slice(i + 1);
      return { page: page || 'home', arg };
    },
    render() {
      const { page, arg } = WK.route(), P = WK.pages;
      const fn = { realm: P.realm, enemy: P.enemy, ability: P.ability, item: P.item, gear: arg ? P.gearItem : P.gear, raid: P.raid, dungeon: P.dungeon, search: P.search }[page] || P[page];
      const f = WK.filters[page] || (WK.filters[page] = {});
      let html;
      try { html = fn ? fn(arg, f) : WK.notFound(); } catch (e) { html = '<h1>Something went wrong</h1><pre>' + E(e.message) + '</pre>'; if (window.console) console.error(e); }
      const main = $('wk-main'); main.innerHTML = html;
      if (!WK.spoilers) WK.redact(main);
      const navKey = { realm: 'realms', enemy: 'enemies', ability: 'abilities', item: 'items', raid: 'raids', dungeon: 'dungeons' }[page] || page;
      $('wk-nav').innerHTML = WK.NAV.map(n => '<a href="#' + n[0] + '"' + (n[0] === navKey ? ' aria-current="page"' : '') + '>' + n[1] + '</a>').join('');
      const t = main.querySelector('h1'); document.title = (t ? t.textContent + ' — ' : '') + 'Multiverse Devourer Wiki';
    },
    init() {
      if (MD.uncapUpgrades) MD.uncapUpgrades(); // realm material upgrades past their old cap
      try { WK.spoilers = localStorage.getItem('md-wiki-spoilers') === '1'; } catch (e) { /* private mode */ }
      WK.index();
      const sp = $('wk-spoilers'); sp.checked = WK.spoilers;
      sp.addEventListener('change', () => { WK.spoilers = sp.checked; try { localStorage.setItem('md-wiki-spoilers', sp.checked ? '1' : '0'); } catch (e) { /* ignore */ } WK.render(); });
      const q = $('wk-q'); let timer = 0;
      q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { location.hash = q.value.trim() ? '#search/' + encodeURIComponent(q.value.trim()) : '#home'; }, 200); });
      document.addEventListener('keydown', e => { if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); } });
      document.addEventListener('change', e => { const s = e.target.closest('[data-filter]'); if (!s) return; const { page } = WK.route(); (WK.filters[page] || (WK.filters[page] = {}))[s.dataset.filter] = s.value; WK.render(); });
      window.addEventListener('hashchange', () => { WK.render(); if (!/^#search\//.test(location.hash)) window.scrollTo(0, 0); });
      $('wk-ver').textContent = 'v' + MD.VERSION;
      WK.render();
    }
  };
  /* Load the data files one by one (wiki.html lists them in WIKI_DATA) and note which file adds which entry. */
  const TABLES = ['realms', 'enemies', 'abilities', 'items', 'equipment', 'raids', 'dungeons', 'achievements', 'upgrades', 'research'];
  WK.load = function (files, done) {
    let i = 0;
    const next = () => {
      if (i >= files.length) { done(); return; }
      const f = files[i++], before = {};
      for (const t of TABLES) before[t] = new Set(Object.keys(MD.data[t] || {}));
      const el = document.createElement('script'); el.src = f;
      el.onload = el.onerror = () => {
        const added = {};
        for (const t of TABLES) { added[t] = Object.keys(MD.data[t] || {}).filter(k => !before[t].has(k)); const o = WK.origin[t] || (WK.origin[t] = {}); for (const k of added[t]) o[k] = f; }
        if (added.realms.length === 1) WK.fileRealm[f] = added.realms[0];
        next();
      };
      document.body.appendChild(el);
    };
    next();
  };
  // scripts/codes.js holds the code list (MD.data.codes, MD.data.loreCodes, hashes only); its logic only runs when called
  if (typeof document !== 'undefined' && document.getElementById && document.getElementById('wk-main')) WK.load((window.WIKI_DATA || []).concat(['scripts/codes.js']), WK.init);
})(window.MD);

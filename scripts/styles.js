/* scripts/styles.js — one feature per interface style (MD.styles, v1.105.0). Each works only while its look is in use.
   - Analysis Report (the default look: no code theme): a report after every boss win and every defeat — what hurt most both
     ways; Raphael adds a forecast before each boss; Ciel adds the cheapest next upgrade. Silent under NO-SAGE.
   - Command Line (RETRO): typed commands (MD.styles.command) — the UI shows the prompt and the output.
   - Exploit (SILVER-WOLF): once per boss fight, a glyph puzzle; solved, the boss is weak to every hit for 20 s (combat.hitEnemy).
   - Aha's Masquerade (AHA): every 10 min of play, three masks for 2 min; small boons (stats.js) or harmless jokes.
   - Results Screen (BLOOD-IS-FUEL): a rank D–P after every zone victory; best rank per zone; a P in every main zone of a realm = a badge.
   state.styles = { report, forecast, ranks:{ 'realm:zone': 0..5 }, badges:{ realm: true }, last, mask:{ next, offer, until, active, activeUntil }, exploits }
   (Fight scratch lives in combat.rt.fight.sty.) Nothing here is lost on reincarnation; it is all records and cosmetics. */
(function (MD) {
  'use strict';
  const K = () => MD.data.styleConfig, RANKS = ['D', 'C', 'B', 'A', 'S', 'P'];

  const ST = MD.styles = {
    st() { return MD.state.styles; },
    /** Which style's feature is live. */
    look() { const th = MD.codes.uiTheme(); return th === 'silverWolf' ? 'silverWolf' : th === 'aha' ? 'aha' : th === 'bloodIsFuel' ? 'blood' : th ? th : MD.codes.on('retro') ? 'retro' : 'sage'; },
    on(f) { return !!MD.state && ST.look() === f; },
    fight() { const f = MD.combat.rt.fight; if (!f) return null; if (!f.sty) f.sty = { dealt: {}, taken: {}, skills: {} }; return f.sty; },

    /* ---------- combat hooks (cheap; called for every hit) ---------- */
    onDealt(source, label, dmg) {
      const y = ST.fight(); if (!y || !(dmg > 0)) return;
      const key = label || (source === 'basic' ? 'Basic attacks' : source === 'ally' ? 'Allies' : !source ? 'Damage over time' : (MD.data.abilities[source] ? MD.abilities.displayName(source) : source));
      y.dealt[key] = (y.dealt[key] || 0) + dmg;
      if (source && MD.data.abilities[source] && source !== 'basic') y.skills[source] = 1;
    },
    onTaken(label, dmg) { const y = ST.fight(); if (!y || !(dmg > 0)) return; y.taken[label] = (y.taken[label] || 0) + dmg; },
    /** Exploit: the boss counts every hit as a weakness while the bug runs. */
    affinity(en, aff) { const b = en && en.bug; return b && MD.combat.rt.fight && MD.combat.rt.fight.elapsed < b.until ? Math.max(aff, K().exploit.aff) : aff; },

    /* ---------- Analysis Report ---------- */
    top(obj, n) { const tot = Object.values(obj).reduce((a, v) => a + v, 0) || 1; return Object.keys(obj).sort((a, b) => obj[b] - obj[a]).slice(0, n).map(k => ({ k, pct: obj[k] / tot })); },
    tier() { return MD.evolution.tier('greatSage'); },
    report(won, en) {
      if (!ST.on('sage') || MD.codes.silent()) return null;
      const f = MD.combat.rt.fight, y = ST.fight(); if (!f || !y) return null;
      const r = { won, enemy: en.name, boss: !!en.boss, secs: +(f.elapsed || 0).toFixed(1), dealt: ST.top(y.dealt, 3), taken: ST.top(y.taken, 3), t: MD.state.meta.playtime };
      if (ST.tier() >= 2) r.next = ST.nextStep();
      ST.st().report = r; MD.bus.emit('styles:report', r);
      return r;
    },
    /** Ciel: the cheapest Essence upgrade you can buy now that raises ATK or HP. */
    nextStep() {
      let best = null; const U = MD.data.upgrades;
      for (const id in U) { const u = U[id]; if (!u.cost || u.cost.res !== 'essence' || !(u.perLevel && (u.perLevel.atk || u.perLevel.hp || u.perLevel.atkPct || u.perLevel.hpPct))) continue;
        if (MD.resources.upgradeVisible && !MD.resources.upgradeVisible(id)) continue;
        const c = MD.resources.upgradeCost ? MD.resources.upgradeCost(id) : null; if (!(c > 0) || (u.maxLevel && (MD.state.upgrades[id] || 0) >= u.maxLevel)) continue;
        if (!best || c < best.cost) best = { id, name: u.name, cost: c, can: MD.state.resources.essence >= c }; }
      return best;
    },
    /** Raphael: before a boss, the odds and whether damage or survival decides it. */
    forecast(d, mult) {
      if (!ST.on('sage') || MD.codes.silent() || ST.tier() < 1) return null;
      const o = MD.combat.estimate(d, mult, null, { boss: true }); if (!o) return null;
      const r = { enemy: d.name, margin: o.margin, win: o.win, need: o.tte < o.ttk ? 'survival' : 'damage', t: MD.state.meta.playtime };
      ST.st().forecast = r; MD.bus.emit('styles:forecast', r); return r;
    },

    /* ---------- Results Screen ---------- */
    grade(arr, v, lowerIsBetter) { let p = 0; arr.forEach((x, i) => { if (lowerIsBetter ? v <= x : v >= x) p = Math.max(p, lowerIsBetter ? arr.length - i : i + 1); }); return p; },
    rankOf(secs, hurtPct, skills) {
      const R = K().rank, pts = ST.grade(R.fast, secs, true) + (hurtPct <= 0 ? 3 : ST.grade(R.hurt.slice(1), hurtPct, true)) + ST.grade(R.skills, skills, false);
      let name = 'D'; for (const [min, n] of R.names) if (pts >= min) name = n; return { pts, rank: name, i: RANKS.indexOf(name) };
    },
    result(en) {
      if (!ST.on('blood')) return null;
      const f = MD.combat.rt.fight, y = ST.fight(); if (!f || !y) return null;
      const taken = Object.values(y.taken).reduce((a, v) => a + v, 0), hurt = taken / Math.max(1, MD.stats.get().maxHp);
      const r = Object.assign(ST.rankOf(f.elapsed || 0, hurt, Object.keys(y.skills).length), { enemy: en.name, secs: +(f.elapsed || 0).toFixed(1), hurt, skills: Object.keys(y.skills).length });
      const S = ST.st(), key = MD.state.realm.current + ':' + MD.state.realm.zone; S.last = r;
      if (!(S.ranks[key] >= r.i)) { S.ranks[key] = r.i; ST.checkBadge(MD.state.realm.current); }
      MD.bus.emit('styles:result', r); return r;
    },
    checkBadge(realm) {
      const R = MD.data.realms[realm], S = ST.st(); if (!R || S.badges[realm]) return false;
      const main = R.zones.filter(z => !z.secret); if (!main.length || !main.every(z => S.ranks[realm + ':' + z.id] === 5)) return false;
      S.badges[realm] = true; MD.log('🩸 P-RANK on every zone of ' + R.name + '. Badge earned.', 'level'); MD.bus.emit('styles:badge', { realm }); return true;
    },

    /* ---------- Exploit ---------- */
    exploitReady() { const f = MD.combat.rt.fight; return ST.on('silverWolf') && !!(f && f.enemy && f.enemy.boss && (f.enemy.exploited || 0) < MD.mgs.exploitRuns() && !f.exploit && MD.combat.rt.phase === 'fighting'); },
    exploitStart(r) {
      if (!ST.exploitReady()) return null; r = r || Math.random; const E = K().exploit, f = MD.combat.rt.fight;
      const pool = E.glyphs.slice().sort(() => r() - 0.5).slice(0, E.choices), seq = Array.from({ length: E.len }, () => pool[Math.floor(r() * pool.length)]);
      f.enemy.exploited = (f.enemy.exploited || 0) + 1; f.exploit = { seq, pool, i: 0, until: Date.now() + (E.secs + MD.mgs.exploitSecs()) * 1000 };
      return f.exploit;
    },
    exploitPress(g) {
      const f = MD.combat.rt.fight, x = f && f.exploit; if (!x) return null;
      if (Date.now() > x.until || g !== x.seq[x.i]) { f.exploit = null; MD.combat.clog('🐺 Exploit failed. The patch held.', 'miss'); return 'fail'; }
      x.i++; if (x.i < x.seq.length) return 'next';
      f.exploit = null; f.enemy.bug = { until: (f.elapsed || 0) + K().exploit.dur }; ST.st().exploits++;
      MD.combat.clog('🐺 Bug implanted! ' + f.enemy.name + ' is weak to every hit for ' + K().exploit.dur + ' s.', 'crit');
      return 'done';
    },

    /* ---------- Aha's Masquerade ---------- */
    maskMods() { const m = ST.st().mask, a = m.active && MD.data.ahaMasks[m.active]; return a && a.mods && MD.state.meta.playtime < m.activeUntil ? a.mods : {}; },
    joke(id) { const m = ST.st().mask, a = m.active && MD.data.ahaMasks[m.active]; return !!(a && a.joke === id && MD.state.meta.playtime < m.activeUntil && ST.on('aha')); },
    offerMasks(r) {
      r = r || Math.random; const M = MD.data.ahaMasks, ids = Object.keys(M), jokes = ids.filter(k => M[k].joke), boons = ids.filter(k => !M[k].joke);
      const pick = a => a[Math.floor(r() * a.length)], out = [pick(jokes)];
      while (out.length < K().mask.choices) { const c = pick(r() < 0.6 ? boons : jokes); if (out.indexOf(c) < 0) out.push(c); }
      return out.sort(() => r() - 0.5);
    },
    takeMask(id) {
      const m = ST.st().mask; if (!m.offer || m.offer.indexOf(id) < 0) return false; const a = MD.data.ahaMasks[id];
      m.active = id; m.activeUntil = MD.state.meta.playtime + a.secs; m.offer = null;
      MD.log('🎭 You put on the ' + a.name + '. ' + a.text, 'level'); MD.stats.invalidate(); MD.bus.emit('styles:mask', { id }); return true;
    },

    tick() {
      if (!MD.state) return; const S = ST.st(), m = S.mask, now = MD.state.meta.playtime;
      if (m.active && now >= m.activeUntil) { m.active = null; MD.stats.invalidate(); MD.bus.emit('styles:mask', {}); }
      if (m.offer && now >= m.until) { m.offer = null; MD.bus.emit('styles:mask', {}); }
      if (ST.on('aha')) { if (!m.next) m.next = now + K().mask.every; else if (now >= m.next && !m.offer) { m.offer = ST.offerMasks(); m.until = now + K().mask.offer; m.next = now + K().mask.every; MD.bus.emit('styles:offer', {}); } }
    },
    sanitize(st) {
      const S = st.styles, n = v => Math.max(0, +v || 0);
      if (!S.ranks || typeof S.ranks !== 'object') S.ranks = {}; for (const k in S.ranks) { const v = Math.floor(+S.ranks[k]); if (!(v >= 0 && v <= 5) || !MD.data.realms[k.split(':')[0]]) delete S.ranks[k]; else S.ranks[k] = v; }
      if (!S.badges || typeof S.badges !== 'object') S.badges = {}; for (const k in S.badges) if (!MD.data.realms[k] || !S.badges[k]) delete S.badges[k]; else S.badges[k] = true;
      const m = S.mask = S.mask && typeof S.mask === 'object' ? S.mask : {};
      m.next = n(m.next); m.until = n(m.until); m.activeUntil = n(m.activeUntil);
      m.offer = Array.isArray(m.offer) && m.offer.every(id => MD.data.ahaMasks[id]) ? m.offer.slice(0, K().mask.choices) : null;
      if (!MD.data.ahaMasks[m.active]) m.active = null;
      S.exploits = Math.floor(n(S.exploits));
      for (const k of ['report', 'forecast', 'last']) if (S[k] && typeof S[k] !== 'object') S[k] = null;
    }
  };

  /* ---------- Command Line (RETRO) ---------- */
  const out = (...l) => l;
  const realmBy = q => { q = String(q || '').toLowerCase(); const D = MD.data.realms; return MD.data.realmOrder.find(id => MD.realms.unlocked(id) && (id.toLowerCase() === q || D[id].name.toLowerCase().startsWith(q) || D[id].name.toLowerCase().indexOf(q) >= 0)); };
  const CMD = {
    help: () => out('Commands: help, stats, where, realms, goto <realm> [zone#], zone <#>, boss, absorb [on|off], preset <#>, research, save, tab <name>, clear, whoami'),
    whoami: () => out(MD.state.player.name || 'slime', 'Species: ' + (MD.evolution.species() || { name: 'Slime' }).name + ' · Level ' + MD.state.player.level),
    stats: () => { const s = MD.stats.get(); return out('HP ' + MD.fmt(s.maxHp) + ' · ATK ' + MD.fmt(s.atk) + ' · DEF ' + MD.fmt(s.def), 'Crit ' + (s.crit * 100).toFixed(1) + '% ×' + s.critMult.toFixed(2) + ' · Luck ' + Math.round(s.luck) + ' · Mana ' + MD.fmt(s.maxMana)); },
    where: () => { const C = MD.combat; return out(MD.data.realms[MD.state.realm.current].name + ' › ' + C.zone().name + ' (zone ' + (C.zi() + 1) + ')'); },
    realms: () => out(...MD.data.realmOrder.filter(id => MD.realms.unlocked(id)).map(id => '  ' + id.padEnd(14) + MD.data.realms[id].name)),
    goto: a => { const id = realmBy(a[0]); if (!id) return out('goto: no reached realm matches "' + (a[0] || '') + '"');
      if (id !== MD.state.realm.current && MD.realms.travel(id) === false) return out('goto: cannot travel right now');
      if (a[1]) return CMD.zone([a[1]]); return CMD.where(); },
    zone: a => { const i = Math.floor(+a[0]) - 1; if (!(i >= 0) || !MD.combat.zoneOpen(i)) return out('zone: zone ' + (a[0] || '?') + ' is not open'); MD.combat.selectZone(i); return CMD.where(); },
    boss: () => { if (!MD.combat.bossAvailable()) return out('boss: no boss available here yet'); MD.combat.challengeBoss(); return out('Challenging ' + MD.data.enemies[MD.combat.zone().boss].name + '…'); },
    absorb: a => { const want = a[0] === 'on' ? true : a[0] === 'off' ? false : !MD.state.predator.autoAbsorb; if (want !== MD.state.predator.autoAbsorb) MD.predator.toggleAuto(); return out('Auto-absorb ' + (MD.state.predator.autoAbsorb ? 'on' : 'off')); },
    preset: a => { const i = Math.floor(+a[0]) - 1, p = MD.presets.list()[i]; if (!p) return out('preset: no preset ' + (a[0] || '?') + ' (' + MD.presets.list().length + ' saved)'); MD.presets.apply(i); return out('Preset "' + p.name + '" applied'); },
    research: () => { const R = MD.state.sage.research, D = MD.data.research; return out('Running: ' + (R.slots.map(s => D[s.id] ? D[s.id].name : s.id).join(', ') || 'nothing'), 'Queued: ' + (R.queue.map(id => D[id] ? D[id].name : id).join(', ') || 'nothing')); },
    save: () => { MD.saveManager.save(); return out('Saved.'); },
    sudo: a => out(a.join(' ').indexOf('absorb') >= 0 && a.join(' ').toLowerCase().indexOf('veldora') >= 0 ? '«Notice.» Request denied. Veldora is a friend, not a snack.' : '«Notice.» You are already root. You are a slime.'),
    ls: () => out('predator/  great_sage/  stomach/  definitely_not_veldora.bin'),
    rm: () => out('«Notice.» Great Sage declines to delete anything.'),
    exit: () => out('There is no exit. Only the next world.')
  };
  /** Runs a typed command; returns { lines, tab?, clear? } (the UI switches tabs and clears). */
  ST.command = function (raw) {
    const parts = String(raw || '').trim().split(/\s+/).filter(Boolean); if (!parts.length) return { lines: [] };
    const c = parts[0].toLowerCase(), a = parts.slice(1);
    if (c === 'clear') return { lines: [], clear: true };
    if (c === 'tab') { const t = (a[0] || '').toLowerCase(); return { lines: [t ? 'Opening ' + t + '…' : 'tab: which one?'], tab: t || null }; }
    const fn = CMD[c]; if (!fn) return { lines: [c + ': command not found. Type help.'] };
    try { return { lines: fn(a) }; } catch (e) { return { lines: [c + ': ' + (e && e.message || 'failed')] }; }
  };
  ST.commandNames = () => Object.keys(CMD).concat(['clear', 'tab']).sort();

  MD.bus.on('combat:spawn', () => { const C = MD.combat, f = MD.state && C.rt.fight; if (f && f.enemy && f.enemy.boss && !C.rt.raid) ST.forecast(f.enemy.def, f.zoneMult); });
  MD.bus.on('combat:victory', p => {
    if (!MD.state || !MD.combat.rt.fight) return; const en = MD.combat.rt.fight.enemy; if (!en) return;
    if (en.boss) ST.report(true, en);
    if (!p.raid && !p.tower && !p.dungeon && !p.grailWar) ST.result(en);
    if (ST.joke('ha')) MD.combat.clog('🎭 ' + MD.data.ahaLines.ha[Math.floor(Math.random() * MD.data.ahaLines.ha.length)], 'crit');
    else if (ST.joke('rhyme')) MD.combat.clog('🎭 ' + MD.data.ahaLines.rhyme[Math.floor(Math.random() * MD.data.ahaLines.rhyme.length)], 'good');
  });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.affinity', 100, 'styles.exploit', h => { h.aff = MD.styles.affinity(h.en, h.aff); }); // SILVER-WOLF: Exploit
    C.rule('deal.after', 200, 'styles', c => MD.styles.onDealt(c.source, c.meter, c.dmg));
    C.rule('defeat.start', 200, 'styles.report', c => MD.styles.report(false, c.en)); // the Analysis Report
    C.rule('attack.taken', 100, 'styles.onTaken', a => MD.styles.onTaken(a.label || a.en.name + '\'s attack', a.dmg));
  }
})(window.MD);

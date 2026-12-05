/* codes.js — fun, challenge and lore codes (Settings → Code). Each code, once redeemed, appears in Settings → Codes with an on/off switch.
   They never skip progress: cosmetic effects and extra information only. Documented in CODES.md.
   state.settings.codes = { codeId: true|false } (key present = redeemed; value = switched on).
   state.splits = { key: playtime seconds | 0 (reached before tracking started; except realm:jura) } — always recorded, shown by SPEEDRUN.
   Admin (RIMURU-TEMPEST) and lab (GREAT-SAGE-LAB) codes stay in admin.js. */
(function (MD) {
  'use strict';
  const norm = s => String(s || '').trim().toUpperCase().replace(/[\s_]+/g, '-');

  MD.data.codes = {
    explosion: { code: 'EXPLOSION', icon: '💥', name: 'Explosion!', desc: 'Your critical hits shout "EXPLOSION!" in the combat log and light up the background (at most every 4 seconds).' },
    goodGrief: { code: 'GOOD-GRIEF', icon: '😑', name: 'Good Grief', desc: 'A deadpan inner monologue comments on some of your victories, Saiki-style.' },
    nokotan: { code: 'NOKOTAN', icon: '🦌', name: 'Everything Is a Deer', desc: 'Every enemy is shown as a deer. The Deer Club approves.' },
    arise: { code: 'ARISE', icon: '🌑', name: 'Roll Call', desc: 'Your shadow soldiers call out their numbers in the combat log, and your named shadows strike with a flourish.' },
    atomic: { code: 'I-AM-ATOMIC', icon: '☢', name: 'I Am Atomic', desc: 'The next boss you defeat gets a dramatic finale. Switch the code off and on again to arm it once more.' },
    statsNerd: { code: 'STATS-NERD', icon: '⚙', name: 'Stats Nerd', desc: 'Shows Great Sage\'s raw odds on the enemy card: time to kill, time to die and their ratio — the numbers the game is tuned with.' },
    speedrun: { code: 'SPEEDRUN', icon: '⏱', name: 'Speedrun', desc: 'An in-game timer and a list of splits (first time reaching each realm, clearing each raid, each reincarnation) on the Overview.' },
    // Challenge modes: they DO change the rules. Redeemed switched off; switching on asks first. Boss wins while on are counted.
    hardcore: { code: 'HARDCORE-SLIME', kind: 'challenge', icon: '🔥', name: 'Hardcore Slime', desc: 'Every enemy has +50% HP and +50% attack — zones, raids, dungeons, the Tower. In return: +25% Essence and +25% XP.' },
    noPredator: { code: 'NO-PREDATOR', kind: 'challenge', icon: '🚫', name: 'No Predator', desc: 'Predator sleeps: no absorbing — no skills from absorption, no Predator XP, no absorb counts (species that need absorptions wait). Great Sage gathers half the materials instead and analyses 50% faster.' },
    onePunch: { code: 'ONE-PUNCH', kind: 'challenge', icon: '👊', name: 'One Punch', desc: 'Skills are sealed: you cannot cast actives (passives, Stands\' passives and allies still work). Every 10th basic attack is a serious one: ×30 damage, ignores armour.' }
  };
  // Lore codes: phrases in CAPITALS hidden in item, ability, enemy and achievement texts. Redeeming one is permanent and earns
  // a secret achievement with a title (data/achievements.js `lore`). state.flags.lore = { id: true }.
  // Only a hash of each code is stored (`NC.hash`, cyrb53), so the codes cannot be read from the source; find them in the
  // texts. `host` = [data table, id, field] holding the phrase (a test checks a capitalised phrase there matches the hash).
  // The plain list is in the private project doc claude/lore-codes.md, not in the repo.
  MD.data.loreCodes = {
    thief: { hash: '1391d427330e7e', icon: '🩲', name: 'Stolen Goods', host: ['achievements', 'luckyThief', 'desc'] },
    veldora: { hash: 'ff13ff143f9fd', icon: '🐉', name: 'Proper Respect', host: ['abilities', 'stormBlessing', 'description'] },
    crimson: { hash: '1a2a9d004dec2b', icon: '🧣', name: 'A Friend at Last', host: ['enemies', 'crimsonDemon', 'desc'] },
    tomb: { hash: 'f8b2c95ca8fa', icon: '💀', name: 'Hail to the Supreme One', host: ['abilities', 'graspHeart', 'description'] },
    loop: { hash: '10588d3e7a17a9', icon: '❄', name: 'Maji Tenshi', host: ['abilities', 'witchBlessing', 'description'] },
    dio: { hash: '1321a567ffe119', icon: '⏱', name: 'It Was Me, DIO!', host: ['enemies', 'dio', 'desc'] },
    grail: { hash: '28f04f090ea7f', icon: '⚔', name: 'I Am the Bone of My Sword', host: ['items', 'grailShard', 'desc'] },
    scouter: { hash: 'd21dfec2fc843', icon: '📟', name: 'It\'s Over Nine Thousand!', host: ['equipment', 'scouter', 'desc'] },
    creamPuff: { hash: 'f7588ea55221d', icon: '💪', name: 'Mash\'s Note', host: ['items', 'creamPuff', 'desc'] },
    lotus: { hash: '69e62198b1797', icon: '💍', name: 'What Himmel Would Do', host: ['equipment', 'mirrorLotusRing', 'desc'] }
  };
  MD.data.challengeConfig = { hardcore: { stats: 1.5, essencePct: 0.25, xpPct: 0.25 }, noPredator: { materials: 0.5, analysisPct: 0.5 }, onePunch: { every: 10, mult: 30 } };

  const GRIEF = ['Good grief.', 'That went exactly as planned. Unfortunately.', 'Nobody saw that. Good.', 'I could have done that faster. I chose not to.',
    'Another one. My coffee jelly is getting warm.', 'If anyone asks, it tripped.', 'This is what a normal day looks like. Apparently.', 'Hm. Average. Perfectly average.'];
  const NC = MD.codes = {
    lastBoom: 0,
    redeem(raw) {
      const c = norm(raw), id = Object.keys(MD.data.codes).find(k => MD.data.codes[k].code === c);
      if (!id) return NC.redeemLore(c);
      const se = MD.state.settings; if (!se.codes || typeof se.codes !== 'object') se.codes = {};
      se.codes[id] = !NC.isChallenge(id); if (id === 'atomic') MD.state.flags.atomicArmed = true; // challenges start switched off
      MD.log(MD.data.codes[id].icon + ' Code accepted: ' + MD.data.codes[id].name + '.', 'level');
      MD.bus.emit('codes:changed', { id });
      return id;
    },
    /** Lore codes: returns 'lore:<id>' (new) or 'lore-again:<id>' (already found), null when it is not one. */
    redeemLore(c) {
      const h = NC.hash(c), id = Object.keys(MD.data.loreCodes).find(k => MD.data.loreCodes[k].hash === h); if (!id) return null;
      const fl = MD.state.flags; if (!fl.lore || typeof fl.lore !== 'object') fl.lore = {};
      if (fl.lore[id]) return 'lore-again:' + id;
      fl.lore[id] = true;
      MD.log(MD.data.loreCodes[id].icon + ' Lore secret found: ' + MD.data.loreCodes[id].name + '.', 'level');
      MD.bus.emit('codes:lore', { id }); if (MD.achievements && MD.achievements.check) MD.achievements.check(false);
      return 'lore:' + id;
    },
    /** cyrb53: a fast 53-bit string hash (not cryptographic; enough to keep the codes out of plain sight). */
    hash(s, seed = 0x5ea9e) {
      let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
      for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
    },
    /** Capitalised phrases in a text, normalised like typed codes (the candidates for a lore code). */
    capsPhrases(text) { return (String(text || '').match(/\b[A-Z0-9]{2,}(?:[ -][A-Z0-9]{2,})*\b/g) || []).map(norm); },
    loreFound(id) { const l = MD.state && MD.state.flags && MD.state.flags.lore; return !!(l && l[id]); },
    loreCount() { return Object.keys(MD.data.loreCodes).filter(NC.loreFound).length; },
    redeemed(id) { return !!(MD.state && MD.state.settings.codes && id in MD.state.settings.codes); },
    on(id) { return !!(MD.state && MD.state.settings.codes && MD.state.settings.codes[id]); },
    toggle(id) { if (!NC.redeemed(id)) return; const c = MD.state.settings.codes; c[id] = !c[id]; if (id === 'atomic' && c[id]) MD.state.flags.atomicArmed = true; if (MD.data.codes[id].kind === 'challenge') { MD.stats.invalidate(); MD.log(MD.data.codes[id].icon + ' Challenge ' + (c[id] ? 'on' : 'off') + ': ' + MD.data.codes[id].name + '.', c[id] ? 'warn' : 'info'); } MD.bus.emit('codes:changed', { id }); },
    count() { return Object.keys(MD.data.codes).filter(NC.redeemed).length; },
    isChallenge(id) { return MD.data.codes[id] && MD.data.codes[id].kind === 'challenge'; },
    challenges() { return Object.keys(MD.data.codes).filter(id => NC.isChallenge(id) && NC.on(id)); },
    /** Challenge stat changes (stats.js). */
    mods() { const out = {}, K = MD.data.challengeConfig; if (!MD.state) return out;
      if (NC.on('hardcore')) { out.essencePct = K.hardcore.essencePct; out.xpPct = K.hardcore.xpPct; }
      if (NC.on('noPredator')) out.analysisPct = (out.analysisPct || 0) + K.noPredator.analysisPct;
      return out; },
    enemyMult() { return NC.on('hardcore') ? MD.data.challengeConfig.hardcore.stats : 1; },
    /** NO-PREDATOR: Great Sage gathers half the materials instead of absorbing. Returns true when it handled the kill. */
    gatherInstead(enemyId, n) {
      if (!NC.on('noPredator')) return false; const e = MD.data.enemies[enemyId]; if (!e || !e.absorb || !e.absorb.items) return true;
      const s = MD.stats.get(), k = MD.data.challengeConfig.noPredator.materials;
      for (const id in e.absorb.items) { const [lo, hi] = e.absorb.items[id]; const avg = (lo + hi) / 2 * k * (1 + s.materialPct) * (n || 1); const got = Math.floor(avg) + (Math.random() < avg % 1 ? 1 : 0); if (got > 0) MD.resources.addItem(id, got); }
      return true; },
    /** ONE-PUNCH: actives are sealed; every Nth basic hit is serious. */
    sealed() { return NC.on('onePunch'); },
    seriousBasic() { if (!NC.on('onePunch')) return 1; const rt = MD.combat.rt; rt.punches = (rt.punches || 0) + 1; return rt.punches % MD.data.challengeConfig.onePunch.every === 0 ? MD.data.challengeConfig.onePunch.mult : 1; },

    // ---- effects (called from combat / ui) ----
    onCrit() {
      if (!NC.on('explosion')) return; const now = Date.now(); if (now - NC.lastBoom < 4000) return; NC.lastBoom = now;
      MD.combat.log('💥 EXPLOSION!', 'crit'); if (MD.background && MD.background.flash) MD.background.flash('warn');
    },
    onVictory(en) {
      if ((en.boss || en.def.boss) && NC.challenges().length) { const c = MD.state.challenge || (MD.state.challenge = { bosses: {}, raids: {} }); for (const id of NC.challenges()) { c.bosses[id] = (c.bosses[id] || 0) + 1; if (en.def.raid) c.raids[id] = (c.raids[id] || 0) + 1; } }
      if (NC.on('goodGrief') && Math.random() < 0.15) MD.combat.log('😑 ' + GRIEF[Math.floor(Math.random() * GRIEF.length)], 'info');
      if (NC.on('atomic') && MD.state.flags.atomicArmed && (en.boss || en.def.boss)) {
        MD.state.flags.atomicArmed = false;
        MD.bus.emit('codes:atomic', { name: en.name });
      }
    },
    icon(def) { return NC.on('nokotan') ? '🦌' : def.icon; },
    soldierName() { const n = MD.shadows.soldiers(); return NC.on('arise') && n > 0 ? '🌑 "Shadow #' + (1 + Math.floor(Math.random() * n)) + ', reporting!" — your soldiers (' + n + ') strike' : null; },
    namedFlourish(n) { return NC.on('arise') ? n.icon + ' ' + n.name + ' bows to you, then strikes' : null; },
    nerd(en) {
      if (!NC.on('statsNerd')) return null; const f = MD.combat.rt.fight; if (!f) return null;
      if (!en._est || en._estAt + 5 < f.elapsed) { en._est = MD.combat.estimate(en.def, f.zoneMult); en._estAt = f.elapsed; }
      const o = en._est, t = x => isFinite(x) ? x.toFixed(1) + 's' : '∞';
      return '⚙ TTK ' + t(o.ttk) + ' · TTD ' + t(o.tte) + ' · odds ×' + (isFinite(o.tte / o.ttk) ? (o.tte / o.ttk).toFixed(2) : '∞');
    },

    // ---- speedrun splits (always recorded) ----
    splitDefs() {
      const D = MD.data, st = MD.state, out = [];
      for (const r of D.realmOrder) out.push({ key: 'realm:' + r, text: 'Reached ' + D.realms[r].name, done: !!st.realm.unlocked[r], secret: !!D.realms[r].secret });
      for (const id in D.raids) out.push({ key: 'raid:' + id, text: 'Cleared ' + D.raids[id].name, done: !!st.raids.cleared[id] });
      for (let i = 1; i <= Math.max(st.prestige.count, 0); i++) out.push({ key: 'reincarnation:' + i, text: 'Reincarnation ' + i, done: true });
      return out;
    },
    tickSplits() {
      const st = MD.state; if (!st) return;
      const first = !st.splits || typeof st.splits !== 'object'; if (first) st.splits = {};
      for (const s of NC.splitDefs()) if (s.done && !(s.key in st.splits)) st.splits[s.key] = first && s.key !== 'realm:jura' ? 0 : Math.floor(st.meta.playtime);
    },
    splits() { const st = MD.state; return NC.splitDefs().filter(s => st.splits && s.key in st.splits).map(s => Object.assign({ t: st.splits[s.key] }, s)).sort((a, b) => a.t - b.t); }
  };
})(window.MD);

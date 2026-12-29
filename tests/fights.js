/* tests/fights.js — the fight recorder: thousands of fights with fixed dice, every number written down and compared with
   the recording in tests/fights.golden.json. A refactor of the combat code must match it exactly (to the last bit of
   every number); a change to combat or its data on purpose shows where fights now go differently, then gets re-recorded.
   Usage: node tests/fights.js                compare with the recording (exit 1 on any difference)
          node tests/fights.js --record       write a new recording (after an intended change: say so in the PR)
          node tests/fights.js --only=<regex> run only the matching groups (e.g. --only=realm:jura)
          node tests/fights.js --dump=<dir>   also write every group's full trace, to diff two versions line by line
          node tests/fights.js --threads=N    worker threads (default: one per CPU; results do not depend on it)
          node tests/fights.js --list         list the groups
   The groups (each in a fresh copy of the game with its own fixed dice and a fake clock; half of them at night):
     realm:<id>         the max preset (every raid cleared): every enemy of every zone, bosses too, each fight with another
                        kit (four skills, Stand, hero, arm, Servant; or skills only; or basic attacks only); then every
                        raid phase on its own and the realm's dungeon (first floors)
     realm:<id>/bot009  the same with the 9-hour balance-bot save, a real build that can lose
     realm:<id>/fresh   the same with a new level-20 slime and basic attacks: the enemy's charges, deadlines and curses land
     tower, simrun, grailwar (and /fresh)   the activities, their choices made by a simple driver
     code:<id>          the challenge and fun codes that change combat, a dozen fights each
     bot:<id>           the balance-bot saves (data/adminpresets): ten minutes of ordinary play, nothing scaled
   Enemies are scaled to the build (see matcher): fights last seconds, not milliseconds, and some are lost. Every step
   writes the fight (enemy, statuses, charge, the fight's own fields), the player's HP, mana, statuses and cooldowns, every
   combat and game log line and any error into a hash; every fight ends with a hash of the whole state. The dice never
   change here (--seed is ignored). Record and compare on Node 24, as CI does: other V8 versions round Math.pow differently
   in the last digit (the recording notes its Node version and says so on another one). */
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), os = require('os'), WT = require('worker_threads');
const { mulberry32 } = require('./seed');
const root = path.join(__dirname, '..'), GOLDEN = path.join(__dirname, 'fights.golden.json');
const argv = process.argv.slice(2), flag = n => { const a = argv.find(x => x === '--' + n || x.startsWith('--' + n + '=')); return a ? (a.split('=')[1] || true) : null; };
const RECORD = !!flag('record'), DUMP = flag('dump'), ONLY = flag('only') ? new RegExp(flag('only')) : null;

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const FILES = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^scripts\/ui\/|ui\.js|main\.js/.test(f));
const SRC = FILES.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]);
const BOTS = fs.readdirSync(path.join(root, 'data/adminpresets')).filter(f => /\.js$/.test(f)).map(f => f.replace(/\.js$/, '')).sort();
const strHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const sha = s => crypto.createHash('sha1').update(s).digest('hex');

/** A fresh copy of the game with a fake clock and its own dice. */
function boot(name) {
  Math.random = mulberry32(strHash(name));
  const clock = { t: 0 }, BASE = Date.UTC(2026, 11, 1, strHash(name) % 2 ? 23 : 12); // half the groups at night (Jack the Ripper)
  class FDate extends Date { constructor(...a) { if (a.length) super(...a); else super(BASE + clock.t * 1000); } static now() { return BASE + clock.t * 1000; } }
  const errors = [];
  const quiet = { log() {}, info() {}, debug() {}, warn(...a) { errors.push('W ' + a.join(' ')); }, error(...a) { errors.push('E ' + a.map(x => x && x.stack ? x.stack.split('\n')[0] : String(x)).join(' ')); } };
  const ctx = { console: quiet, Date: FDate, Math, JSON, TextEncoder, TextDecoder, MD_LAB_CLOCK: clock,
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
  ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  for (const [f, src] of SRC) vm.runInContext(src, ctx, { filename: f });
  const MD = ctx.MD; MD.newGame(); MD.state.settings.admin = true;
  return { MD, clock, ctx, errors };
}

/** Writes everything that happens into a hash (and, with --dump, into lines). */
function recorder(env, name) {
  const { MD, errors } = env, C = MD.combat, rt = C.rt;
  let all = crypto.createHash('sha1'), sub = null, subName = '', lines = DUMP ? [] : null;
  const R = { name, subs: [], steps: 0, wins: 0, losses: 0, errors: 0 };
  const add = s => { all.update(s + '\n'); if (sub) sub.update(s + '\n'); if (lines) lines.push(s); };
  MD.bus.on('combat:log', () => { const l = rt.clog[rt.clog.length - 1]; if (l) add('c ' + l.type + ' ' + l.text); });
  MD.bus.on('combat:victory', () => { R.wins++; add('V'); });
  MD.bus.on('combat:defeat', () => { R.losses++; add('D'); });
  const log = MD.log; MD.log = function (t, k) { add('l ' + k + ' ' + t); return log.apply(this, arguments); };
  const sts = l => l.map(x => x.id + ':' + x.t + ':' + x.power + ':' + x.srcAtk).join(',');
  const noDef = (k, v) => (k === 'def' ? undefined : v);
  R.step = () => {
    const f = rt.fight, p = MD.state.player;
    add('s ' + rt.phase + ' ' + rt.timer + ' ' + rt.pTimer + ' ' + p.hp + ' ' + p.mana + ' ' + sts(rt.playerStatuses) + ' ' + JSON.stringify(rt.cooldowns) + ' ' + (f ? JSON.stringify(f, noDef) : '-'));
    while (errors.length) { R.errors++; add(errors.shift()); }
    R.steps++;
  };
  R.begin = n => { R.end(); sub = crypto.createHash('sha1'); subName = n; add('# ' + n); };
  R.end = () => { if (!sub) return; add('S ' + sha(JSON.stringify(MD.state))); R.subs.push([subName, sub.digest('hex').slice(0, 12)]); sub = null; };
  R.finish = () => { R.end(); R.hash = all.digest('hex'); if (lines) { fs.mkdirSync(DUMP, { recursive: true }); fs.writeFileSync(path.join(DUMP, name.replace(/[^\w.-]+/g, '_') + '.txt'), lines.join('\n')); } return R; };
  return R;
}

/** One loop step, with the activity choices a player would make. */
function step(env, R, k) {
  const { MD, clock } = env;
  const dg = MD.dungeons.active() && MD.dungeons.run();
  if (dg) {
    if (dg.boonChoice) MD.dungeons.takeBoon(dg.boonChoice[k % dg.boonChoice.length]);
    else if (dg.ask) MD.dungeons.answer(dg.ask.options[k % dg.ask.options.length]);
    else if (dg.event) { const o = MD.data.dungeonEvents[dg.event].options; MD.dungeons.resolveEvent(o[k % o.length].id); }
    else if (MD.dungeons.canChoose() && dg.choices.length) MD.dungeons.choose(k % dg.choices.length);
  }
  const tev = MD.tower.active() && MD.tower.event();
  if (tev) { const o = MD.data.towerEvents[tev.id].options, ok = o.filter(x => MD.tower.canChoose(x.id)); if (ok.length) MD.tower.choose(ok[k % ok.length].id); }
  const sr = MD.simrun.run();
  if (sr && sr.offer) MD.simrun.choose(sr.offer.ids[k % sr.offer.ids.length]);
  MD.loop.simulate(0.1); clock.t += 0.1;
  if (env.tick) env.tick();
  R.step();
}

/** The max preset with every slot kind available, plus lists to rotate loadouts through. */
function maxPreset(env) {
  const { MD } = env, A = MD.data.abilities;
  MD.admin.loadPreset('max'); for (const id in MD.data.raids) MD.admin.clearRaid(id); MD.state.tower.best = 240;
  const own = Object.keys(A).filter(id => MD.abilities.owned(id));
  const kits = {
    skills: own.filter(id => A[id].active && A[id].slottable && !A[id].stand && !A[id].hero && !A[id].arm && !A[id].servant),
    stands: own.filter(id => A[id].stand), heroes: own.filter(id => A[id].hero), arms: own.filter(id => A[id].arm), servants: own.filter(id => A[id].servant)
  };
  for (const id of own) if (A[id].active) MD.state.autoCast[id] = true;
  return kits;
}
/** Loadout number k, in a cycle of six: three full kits (four skills in turn, a Stand, hero, arm and Servant), skills only,
    basic attacks only (the enemy gets to act), and one skill with a Stand. */
function kit(env, kits, k) {
  const { MD } = env, st = MD.state, n = kits.skills.length, mode = k % 6, slots = mode < 3 || mode === 5, pick = (l, i) => (!slots || !l.length ? null : l[i % l.length]);
  st.loadout = st.loadout.map((_, i) => (mode === 4 || (mode === 5 && i > 0) ? null : kits.skills[(k * st.loadout.length + i) % n]));
  st.stand = pick(kits.stands, k); st.hero = mode === 5 ? null : pick(kits.heroes, k); st.arm = mode === 5 ? null : pick(kits.arms, k); st.servant = mode === 5 ? null : pick(kits.servants, k);
  MD.fate.np = 0; MD.stats.invalidate();
  const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
}
/** Kit k for the max preset; any other profile keeps its loadout and starts each fight at full HP and mana. */
function gear(env, kits, k) {
  if (kits) return kit(env, kits, k);
  const { MD } = env, s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; MD.fate.np = 0;
}
/** Scale each enemy to the build: its ATK so that it would kill you in 20, 6 or 1.5 seconds (steered by the hits that land), and its HP measured — the first
    second it cannot die, then its HP becomes 5, 12, 25 or 40 times the damage you dealt in that second. */
function matcher(env) {
  const { MD } = env, C = MD.combat, rt = C.rt; let k = 0, probe = null;
  const deal = C.dealEnemy, hitYou = C.enemyAttack; let want = 0;
  // after each normal hit that lands, steer the enemy's ATK towards the hit size it should have (it converges in a few hits)
  C.enemyAttack = function (mult) { const dmg = hitYou.apply(this, arguments), en = rt.fight && rt.fight.enemy; if (en && want > 0 && mult === 1 && dmg > 0 && isFinite(dmg)) en.atk *= Math.max(0.1, Math.min(10, want / dmg)); return dmg; };
  C.dealEnemy = function (dmg) { if (probe && rt.fight && rt.fight.enemy === probe.en && dmg > 0 && dmg < 1e200) probe.dealt += dmg; return deal.apply(this, arguments); };
  MD.bus.on('combat:spawn', () => {
    const f = rt.fight; probe = null; if (!f) return;
    const en = f.enemy, d = en.def; if (d.traits.devourer || (!(d.interval > 0) && !d.atk)) return;
    const s = MD.stats.get(), die = [20, 6, 1.5][Math.floor(k / 6) % 3]; k++;
    want = 0; if (d.atk > 0 && d.interval > 0) { const t = want = s.maxHp * d.interval / die; en.atk = (t + Math.sqrt(t * t + 4 * t * s.def)) / 2; }
    probe = { en, dealt: 0, steps: 10, orig: en.maxHp, times: [5, 12, 25, 40][k % 4] }; en.hp = en.maxHp = 1e300;
  });
  env.tick = () => {
    if (!probe) return; const en = probe.en;
    if (!rt.fight || rt.fight.enemy !== en) { probe = null; return; }
    if (--probe.steps > 0) return;
    if (probe.dealt > 0) { en.maxHp = probe.dealt * probe.times; en.hp = Math.max(1, en.maxHp - probe.dealt); } else en.hp = en.maxHp = probe.orig;
    probe = null;
  };
}
/** Steps a fight may take: 40 s, or long enough for an enemy's deadline to run out. */
const cap = d => (d && d.traits.deadline ? (d.traits.deadline.sec * 1.6 + 10) * 10 : 400);
/** Run until cond() is false or the step cap is reached. */
function until(env, R, cond, cap, k) { for (let i = 0; i < cap && cond(); i++) step(env, R, k + i); }

/* ---------------- Groups ---------------- */
const GROUPS = [];
const META = boot('meta').MD.data;
for (const rid of Object.keys(META.realms)) for (const who of [null, 'bot009', 'fresh']) GROUPS.push({ name: 'realm:' + rid + (who ? '/' + who : ''), run: env => realmGroup(env, rid, who) });
for (const who of [null, 'fresh']) GROUPS.push({ name: 'tower' + (who ? '/' + who : ''), run: env => towerGroup(env, who) }, { name: 'simrun' + (who ? '/' + who : ''), run: env => simrunGroup(env, who) }, { name: 'grailwar' + (who ? '/' + who : ''), run: env => grailGroup(env, who) });
for (const id of ['hardcore', 'noPredator', 'onePunch', 'noSage', 'glassSlime', 'elinium', 'beingXTrial', 'mustDie', 'ironman', 'explosion', 'nokotan', 'atomic', 'beingX', 'silverWolf', 'aha', 'bloodIsFuel', 'ripAndTear', 'arise', 'goodGrief', 'menacing'])
  GROUPS.push({ name: 'code:' + id, run: env => codeGroup(env, id) });
for (const b of BOTS) GROUPS.push({ name: 'bot:' + b, run: env => botGroup(env, b) });

/** The player: the max preset (returns the kits to rotate), a bot save, or 'fresh': a new slime at level 20 with basic
    attacks only and every raid open, so the enemy's charges, deadlines and curses land and fights are lost. */
function profile(env, who) {
  const { MD } = env;
  MD.raids.unlocked = () => true; // every raid opens (Walpurgis, the duels, the Sakura Labyrinth, Hunger Itself need long chains)
  if (!who) return maxPreset(env);
  if (who === 'fresh') {
    MD.admin.loadPreset('fresh'); MD.state.settings.admin = true; MD.state.player.level = 20; MD.admin.unlockRealms();
    for (const id in MD.data.raids) MD.admin.clearRaid(id); MD.state.tower.best = 240; MD.state.loadout = MD.state.loadout.map(() => null); MD.state.stand = MD.state.hero = MD.state.arm = MD.state.servant = null;
    MD.stats.invalidate(); return null;
  }
  loadBot(env, who); return null;
}
/** Every enemy of every zone, then the realm's raids and its dungeon (first floors). With the max preset (every raid
    cleared) each fight has another kit; a bot save (a real build that can lose) and a fresh slime keep their own. */
function realmGroup(env, rid, bot) {
  const { MD } = env, C = MD.combat, rt = C.rt, R = recorder(env, 'realm:' + rid + (bot ? '/' + bot : '')), r = MD.data.realms[rid];
  const kits = profile(env, bot);
  if (!r.implemented) return R.finish();
  MD.admin.goTo(rid, 0); matcher(env); let k = 0;
  r.zones.forEach(z => {
    for (const id of z.pool.map(p => p.enemy).concat(z.boss ? [z.boss] : [])) {
      R.begin(z.id + ' ' + id); C.reset(true); MD.state.realm.zone = z.id; gear(env, kits, k);
      C.spawn(id); const f = rt.fight; until(env, R, () => rt.fight === f, cap(MD.data.enemies[id]), k); k++;
    }
  });
  for (const id of Object.keys(MD.data.raids).filter(x => MD.data.raids[x].realm === rid)) MD.data.raids[id].phases.forEach((ph, pi) => {
    R.begin('raid ' + id + ' ' + pi); C.reset(true); gear(env, kits, k); k++; MD.resources.addItem(MD.data.raids[id].key, 1);
    if (!MD.raids.enter(id)) { R.begin('raid ' + id + ' (closed)'); return; }
    if (pi > 0) { rt.raid.phase = pi; rt.raid.corpses = 3; C.startRaidPhase(); } // each phase on its own: the late ones (DIO, the Destroyer's core) are reached too; corpses for the Orc Lord
    until(env, R, () => MD.raids.active() && rt.raid.phase === pi, cap(MD.data.enemies[ph.enemy]) * Math.min(3, ph.waves || 1), k);
    if (MD.raids.active()) MD.raids.abandon();
  });
  for (const id of Object.keys(MD.data.dungeons).filter(x => MD.data.dungeons[x].realm === rid)) {
    R.begin('dungeon ' + id); C.reset(true); gear(env, kits, k); k++;
    if (MD.dungeons.enter(id)) { until(env, R, () => MD.dungeons.active() && MD.dungeons.run().floor <= 4, 1000, k); if (MD.dungeons.active()) MD.dungeons.leave(); }
  }
  return R.finish();
}
function towerGroup(env, who) {
  const { MD } = env, C = MD.combat, R = recorder(env, 'tower' + (who ? '/' + who : '')), kits = profile(env, who); matcher(env); let k = 0;
  const starts = MD.tower.starts();
  for (const f0 of [0, 0.1, 0.25, 0.45, 0.7, 1].map(x => starts[Math.round(x * (starts.length - 1))])) {
    R.begin('from ' + f0); C.reset(true); gear(env, kits, k++);
    if (MD.tower.start(f0)) { until(env, R, () => MD.tower.active(), 1200, k); if (MD.tower.active()) MD.tower.leave('test'); }
  }
  return R.finish();
}
function simrunGroup(env, who) {
  const { MD } = env, C = MD.combat, R = recorder(env, 'simrun' + (who ? '/' + who : '')), kits = profile(env, who); matcher(env); let k = 0;
  MD.state.settings.codes.paths = true;
  for (const path of Object.keys(MD.data.starrailConfig.paths).slice(0, 8)) {
    R.begin('path ' + path); C.reset(true); gear(env, kits, k++); MD.state.settings.pathTheme = path;
    if (MD.simrun.start(1)) { until(env, R, () => MD.simrun.active(), 1500, k); if (MD.simrun.active()) MD.simrun.leave(); }
  }
  return R.finish();
}
function grailGroup(env, who) {
  const { MD } = env, C = MD.combat, R = recorder(env, 'grailwar' + (who ? '/' + who : '')), kits = profile(env, who);
  matcher(env); let k = 0;
  if (who) MD.admin.clearRealm('fate'); // the Grail War opens after Heracles
  for (let i = 0; i < 3; i++) {
    R.begin('war ' + i); C.reset(true); gear(env, kits, k++);
    if (MD.grailWar.enter()) { until(env, R, () => MD.grailWar.active(), 1500, k); if (MD.grailWar.active() && MD.grailWar.leave) MD.grailWar.leave(); }
    env.clock.t += 86400 * 3; // the next rotation
  }
  return R.finish();
}
/** A code switched on: a dozen fights in three realms. */
function codeGroup(env, id) {
  const { MD } = env, C = MD.combat, rt = C.rt, R = recorder(env, 'code:' + id), kits = maxPreset(env); matcher(env); let k = 0;
  MD.state.settings.codes[id] = true; MD.stats.invalidate();
  for (const rid of ['jura', 'jojo', 'ultrakill']) {
    if (!MD.data.realms[rid] || !MD.data.realms[rid].implemented) continue;
    MD.admin.goTo(rid, 0); const z = MD.data.realms[rid].zones;
    for (let i = 0; i < 4; i++) {
      const zz = z[(i * 3) % z.length], id2 = i === 3 && zz.boss ? zz.boss : zz.pool[i % zz.pool.length].enemy;
      R.begin(rid + ' ' + zz.id + ' ' + id2); C.reset(true); MD.state.realm.zone = zz.id; kit(env, kits, k);
      C.spawn(id2); const f = rt.fight; until(env, R, () => rt.fight === f, 400, k); k++;
    }
  }
  return R.finish();
}
function loadBot(env, b) {
  const { MD, ctx } = env;
  vm.runInContext(fs.readFileSync(path.join(root, 'data/adminpresets', b + '.js'), 'utf8'), ctx, { filename: b });
  MD.admin.loadPreset('code', MD.adminPresets[b], b); MD.state.settings.admin = true; MD.combat.reset();
}
/** A balance-bot save: ten minutes of ordinary play, no scaling, no loadout changes. */
function botGroup(env, b) {
  const { MD } = env, R = recorder(env, 'bot:' + b);
  loadBot(env, b);
  for (let m = 0; m < 10; m++) { R.begin('minute ' + m); until(env, R, () => true, 600, m * 600); }
  return R.finish();
}

/* ---------------- Run (in parallel worker threads) and compare ---------------- */
function runGroup(name) {
  const g = GROUPS.find(x => x.name === name), t = Date.now(), env = boot(g.name), R = g.run(env);
  return { name, hash: R.hash, steps: R.steps, wins: R.wins, losses: R.losses, errors: R.errors, subs: R.subs, sec: (Date.now() - t) / 1000 };
}
if (!WT.isMainThread) {
  WT.parentPort.on('message', name => { if (name) WT.parentPort.postMessage(runGroup(name)); else WT.parentPort.close(); });
  return;
}
if (flag('list')) { for (const g of GROUPS) console.log(g.name); process.exit(0); }
const todo = GROUPS.map(g => g.name).filter(n => !ONLY || ONLY.test(n)), t0 = Date.now(), results = {};
const line = r => '  ' + r.name.padEnd(28) + String(r.subs.length).padStart(4) + ' fights ' + String(r.steps).padStart(6) + ' steps ' + String(r.wins).padStart(4) + ' won ' + String(r.losses).padStart(4) + ' lost' + (r.errors ? '  ' + r.errors + ' errors' : '') + '  ' + r.sec.toFixed(1) + ' s';
const threads = Math.max(1, Math.min(todo.length, +(flag('threads') || os.cpus().length)));
let next = 0, done = 0;
for (let w = 0; w < threads; w++) {
  const worker = new WT.Worker(__filename, { argv: process.argv.slice(2) });
  worker.on('message', r => {
    results[r.name] = r; console.log(line(r));
    worker.postMessage(next < todo.length ? todo[next++] : null);
    if (++done === todo.length) setImmediate(finish);
  });
  worker.on('error', e => { console.error(e); process.exit(2); });
  worker.postMessage(next < todo.length ? todo[next++] : null);
}
function finish() {
  console.log(todo.length + ' groups in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s (' + threads + ' threads)');
  const golden = fs.existsSync(GOLDEN) ? JSON.parse(fs.readFileSync(GOLDEN, 'utf8')) : {}, NODE = process.versions.node.split('.')[0];
  // Math.pow and friends round the last digit differently between V8 versions (Node 22 and 24 do), so a recording only
  // matches on the Node major version it was made with (CI uses the same one).
  if (!RECORD && golden._node && golden._node !== NODE) console.log('NOTE  the recording was made with Node ' + golden._node + ', this is Node ' + NODE + ': last-digit differences are expected. Use Node ' + golden._node + '.');
  const keep = r => ({ hash: r.hash, steps: r.steps, wins: r.wins, losses: r.losses, errors: r.errors, subs: r.subs });
  if (RECORD) {
    const out = ONLY ? golden : {}; out._node = NODE;
    for (const n of GROUPS.map(g => g.name)) if (results[n]) out[n] = keep(results[n]);
    fs.writeFileSync(GOLDEN, '{\n' + Object.keys(out).sort((a, b) => (a === '_node' ? -1 : b === '_node' ? 1 : 0)).map(n => JSON.stringify(n) + ': ' + JSON.stringify(out[n])).join(',\n') + '\n}\n');
    console.log('Recorded ' + Object.keys(results).length + ' groups to ' + path.relative(process.cwd(), GOLDEN) + ' (Node ' + NODE + ').');
    process.exit(0);
  }
  let bad = 0;
  for (const name of todo) {
    const a = results[name], g = golden[name];
    if (!g) { bad++; console.log('NEW   ' + name + ' (not in the recording: run with --record)'); continue; }
    if (a.hash === g.hash) continue;
    if (++bad > 20) continue; // the first 20 are enough to see the pattern
    const i = a.subs.findIndex((s, j) => !g.subs[j] || s[0] !== g.subs[j][0] || s[1] !== g.subs[j][1]);
    console.log('DIFF  ' + name + ': first different fight #' + i + ' ' + (a.subs[i] ? a.subs[i][0] : '(fewer fights)') + ' (steps ' + g.steps + ' → ' + a.steps + ', won ' + g.wins + ' → ' + a.wins + ', lost ' + g.losses + ' → ' + a.losses + ', errors ' + g.errors + ' → ' + a.errors + ')');
  }
  if (bad > 20) console.log('… and ' + (bad - 20) + ' more.');
  if (!ONLY) for (const name in golden) if (name !== '_node' && !results[name]) { bad++; console.log('GONE  ' + name); }
  console.log(bad ? bad + ' group(s) differ from the recording. Same on purpose? node tests/fights.js --record' : 'All ' + todo.length + ' groups match the recording.');
  process.exit(bad ? 1 : 0);
}

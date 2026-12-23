/* tests/balance.js — run the balance-pass bot (scripts/balancebot.js) from the command line; the Balance lab page
   (lab.html) runs the same bot in a browser.
   Usage: node tests/balance.js [gameHours=1] [--no-prestige] [--save=<file with an export code>] [--start-hour=N] [--no-system] [--out=<dir>]
   Writes report.json and saves/<hour>h.txt to --out when given. With the default 1 hour it doubles as a smoke test. */
'use strict';
require('./seed').install(); // seeded Math.random: replay a run with --seed=N
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const args = process.argv.slice(2), flag = n => { const a = args.find(x => x.startsWith('--' + n)); return a ? (a.split('=')[1] || true) : null; };
const hours = +(args.find(a => !a.startsWith('--')) || 1);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^scripts\/ui\/|ui\.js|main\.js/.test(f)).concat(['scripts/balancebot.js']);
const clock = { t: 0 }, BASE = Date.UTC(2026, 11, 1);
class FDate extends Date { constructor(...a) { if (a.length) super(...a); else super(BASE + clock.t * 1000); } static now() { return BASE + clock.t * 1000; } }
const ctx = { console, Date: FDate, Math, JSON, setInterval, clearInterval, TextEncoder, TextDecoder, MD_LAB_CLOCK: clock,
  btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const MD = ctx.MD;
const out = flag('out');
if (out) fs.mkdirSync(path.join(out, 'saves'), { recursive: true });
const t0 = Date.now();
const bot = MD.balanceBot.create({
  prestige: !flag('no-prestige'), system: !flag('no-system'), start: flag('save') ? fs.readFileSync(flag('save'), 'utf8') : null, startHour: +(flag('start-hour') || 0),
  onEvent: e => { if (/realm|prestige|death|error|stuck|goal/.test(e.kind)) console.log(String(e.h.toFixed(2)).padStart(7) + ' h  ' + e.text); },
  onSnapshot: s => { console.log(String(s.h).padStart(4) + ' h  · ' + MD.data.realms[s.realm].name + ', level ' + s.level + ', life ' + s.lives + ' — ' + s.waiting); if (out) fs.writeFileSync(path.join(out, 'saves', String(s.h).padStart(3, '0') + 'h.txt'), s.code); }
});
let ok = true;
for (let h = 0; h < hours && ok; h += 0.25) ok = bot.run(Math.min(0.25, hours - h) * 3600);
const rep = bot.report();
if (out) fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep));
const errs = rep.events.filter(e => e.kind === 'error');
console.log('\n' + hours + ' game hours in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s · ' + rep.realms.filter(r => !r.before).length + ' realm openings · ' + Object.values(rep.deaths).reduce((a, n) => a + n, 0) + ' deaths · ' + errs.length + ' bot errors');
const fail = !ok || errs.length || !rep.snapshots.length;
console.log(fail ? 'BALANCE BOT FAILED' : 'Balance bot ran cleanly');
process.exitCode = fail ? 1 : 0;

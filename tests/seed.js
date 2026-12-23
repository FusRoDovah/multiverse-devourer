/* tests/seed.js — a seeded Math.random for the test runners, so a failing run can be replayed exactly.
   The seed comes from --seed=N, else the TEST_SEED environment variable, else a fresh random one. It is printed when the
   run starts and again, with the command to replay it, when the run fails.
   Node runners: require('./seed').install() before the game scripts load (they share the host's Math).
   Browser runner: page.addInitScript(seed.browserScript(n)) installs the same generator in the page. */
'use strict';
const path = require('path');

/** mulberry32: a small, fast 32-bit generator; good enough for games and tests. */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** The seed for this run (an unsigned 32-bit integer). */
function pick() {
  const arg = process.argv.find(a => a.startsWith('--seed='));
  const raw = arg ? arg.slice(7) : process.env.TEST_SEED;
  if (raw != null && raw !== '') {
    const n = Number(raw);
    if (!Number.isInteger(n)) throw new Error('--seed / TEST_SEED must be an integer, got "' + raw + '"');
    return n >>> 0;
  }
  return Math.floor(Math.random() * 4294967296) >>> 0;
}

/** The command-line arguments without --seed=… (so positional arguments keep their place). */
function args() { return process.argv.slice(2).filter(a => !a.startsWith('--seed=')); }

/** Print the seed now and, if the run fails, how to replay it. */
function announce(seed) {
  const script = path.relative(process.cwd(), process.argv[1] || 'test');
  console.log('seed ' + seed + ' (replay: node ' + script + ' --seed=' + seed + ')');
  process.on('exit', code => {
    if (code || process.exitCode) console.log('Failed with seed ' + seed + '. Replay: node ' + script + ' ' + args().concat('--seed=' + seed).join(' '));
  });
}

/** Replace Math.random with the seeded generator. Returns the seed. */
function install() {
  const seed = pick();
  Math.random = mulberry32(seed);
  announce(seed);
  return seed;
}

/** Source for page.addInitScript: the same generator, installed before any page script runs. */
function browserScript(seed) {
  return '(' + function (mb, s) { Math.random = mb(s); }.toString() + ')(' + mulberry32.toString() + ', ' + (seed >>> 0) + ');';
}

module.exports = { install, pick, announce, args, mulberry32, browserScript };

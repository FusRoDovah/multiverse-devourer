/* tests/sim.js — headless checks + pacing simulation. Run: node tests/sim.js [minutes]
   Loads the real game scripts (no DOM), plays with a simple bot, and asserts invariants. */
'use strict';
const seed = require('./seed'); seed.install(); // seeded Math.random: replay a failure with --seed=N
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/^scripts\/ui\/|ui\.js|main\.js/.test(f));

const ctx = { console, Date, Math, JSON, setInterval, clearInterval, TextEncoder, TextDecoder, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const MD = ctx.MD;

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('  FAIL', msg); } else console.log('  ok  ', msg); };

// ---------- Unit-ish checks ----------
console.log('Static checks');
MD.newGame();
ok(MD.fmt(1234) === '1.23K' && MD.fmt(1e15) === '1.00Qa' && MD.fmt(1e300).length < 12, 'number formatting ' + MD.fmt(1e300));
ok(MD.fmt(NaN) === '0', 'NaN formats as 0');
for (const id in MD.data.enemies) {
  const e = MD.data.enemies[id];
  for (const g of (e.absorb ? e.absorb.grants : [])) ok(!!MD.data.abilities[g.ability], 'grant ' + g.ability + ' exists');
  for (const it in (e.absorb ? e.absorb.items : {})) ok(!!MD.data.items[it], 'item ' + it + ' exists');
}
for (const r of Object.values(MD.data.realms)) for (const z of r.zones) {
  for (const p of z.pool) ok(!!MD.data.enemies[p.enemy], 'zone ' + z.id + ' enemy ' + p.enemy);
  if (z.boss) ok(!!MD.data.enemies[z.boss], 'boss ' + z.boss);
}
for (const u of Object.values(MD.data.upgrades)) if (u.cost.item) ok(!!MD.data.items[u.cost.item], 'upgrade item ' + u.cost.item);
for (const r of Object.values(MD.data.research)) for (const q of r.req) ok(!!MD.data.research[q], 'research req ' + q);
for (const id in MD.data.branches) { ok(!!MD.data.abilities[id], 'branch ability ' + id); for (const b of MD.data.branches[id]) for (const st of (b.mods.addStatuses || [])) ok(!!MD.data.statuses[st.id], 'branch status ' + st.id); }
for (const id in MD.data.synergies) for (const a of MD.data.synergies[id].pair) ok(!!MD.data.abilities[a], 'synergy ' + id + ' ability ' + a);
for (const k in MD.data.uniques) ok(MD.data.uniques[k].length >= 3, 'unique chain ' + k + ': ' + MD.data.uniques[k].map(t => t.name).join(' → '));
// branch effects resolve
MD.newGame(); MD.abilities.acquire('steelThread'); MD.state.evolution.branches.steelThread = 'storm';
ok(MD.abilities.activeInfo('steelThread').hits === 3 && MD.abilities.displayName('steelThread') === 'Thread Storm', 'branch: Thread Storm hits 3×');
MD.abilities.acquire('bodyArmor'); MD.state.abilities.bodyArmor.stage = 1; MD.stats.invalidate();
ok(MD.stats.get().speedPct > -0.05 && MD.stats.get().resist.fire > 0, 'skill evolution: Multilayer Barrier is lighter and adds resist');
// node respec refunds
MD.state.resources.evoPoints = 10; MD.state.stats.absorbs = 100; MD.state.resources.essence = 1e6;
ok(MD.evolution.buyNode('devourer') && MD.evolution.buyNode('devourer') && MD.state.resources.evoPoints === 7, 'nodes cost EP');
ok(MD.evolution.respec('devourer') && MD.state.resources.evoPoints === 10 && MD.evolution.nodes('devourer') === 0, 'respec refunds EP');
// EP claims are one-time
MD.state.player.level = 10; MD.evolution.claimAll(); const ep1 = MD.state.resources.evoPoints; MD.evolution.claimAll();
ok(ep1 === 12 && MD.state.resources.evoPoints === ep1, 'EP milestones claimed once');

// Costs deducted
MD.state.resources.essence = 100;
const c0 = MD.resources.upgradeCost('condensation');
ok(MD.resources.buyUpgrade('condensation') && Math.abs(MD.state.resources.essence - (100 - c0)) < 1e-9, 'upgrade deducts cost');
ok(MD.stats.get().essenceRate > 1, 'upgrade raises production');
MD.state.resources.essence = 0;
ok(!MD.resources.buyUpgrade('condensation'), 'cannot buy when broke');

// Save round trip
MD.state.resources.essence = 12345.5; MD.state.items.magicOre = 3;
const exp = MD.saveManager.exportString();
MD.newGame();
MD.saveManager.importString(exp);
ok(MD.state.resources.essence === 12345.5 && MD.state.items.magicOre === 3, 'export/import round trip');
ok(MD.saveManager.save(), 'save to storage');
MD.state.resources.essence = 1;
MD.saveManager.load();
ok(Math.abs(MD.state.resources.essence - 12345.5) < 1e-6, 'load restores state');
let threw = false; try { MD.saveManager.importString('not base64!!'); } catch (e) { threw = true; }
ok(threw, 'bad import rejected');
// Corrupt data sanitised
const bad = MD.stateSchema.sanitize({ player: { level: -3, hp: NaN }, resources: { essence: Infinity }, loadout: 'x', realm: { zone: 99 } });
ok(bad.player.level === 1 && bad.resources.essence === 0 && Array.isArray(bad.loadout) && bad.realm.zone === 'sealedCave', 'sanitize repairs broken values');

// Offline
MD.newGame(); MD.combat.reset();
MD.state.meta.lastSave = Date.now() + 100000;
ok(MD.offline.elapsedSinceSave(Date.now()).seconds === 0, 'future timestamp gives no offline time');
MD.state.meta.lastSave = Date.now() - 3600 * 1000;
const el = MD.offline.elapsedSinceSave(Date.now()).seconds;
const sum = MD.offline.apply(el, {});
ok(sum && sum.essence > 3000 && sum.kills > 0, 'offline hour: +' + MD.fmt(sum.essence) + ' essence, ' + sum.kills + ' kills');
const sum2 = MD.offline.apply(100 * 3600, {});
ok(sum2.capped && sum2.applied === 8 * 3600, 'offline capped at 8h');

// Absorb requirements
MD.newGame(); MD.combat.reset();
ok(!MD.predator.eligibility('goblin').ok && MD.predator.eligibility('goblin').hard, 'goblin not absorbable');
ok(!MD.predator.eligibility('armorsaurus').ok, 'armorsaurus needs analysis/level');
MD.state.sage.analysis.flameSpirit = 100; MD.state.predator.level = 3;
ok(!MD.predator.eligibility('flameSpirit', { killingElement: 'physical' }).ok, 'flame spirit needs water finish');
ok(MD.predator.eligibility('flameSpirit', { killingElement: 'water' }).ok, 'flame spirit absorbable with water finish');

// ---------- Pacing simulation ----------
const minutes = +(seed.args()[0] || 120);
console.log('\nPacing simulation: ' + minutes + ' min of game time with a simple bot');
MD.newGame(); MD.combat.reset();
const st = () => MD.state;
const seen = {}; const t0 = 0; let t = 0;
const mark = (k, msg) => { if (!seen[k]) { seen[k] = true; console.log('  ' + (t / 60).toFixed(1).padStart(6) + ' min  ' + msg); } };
MD.bus.on('ability:acquired', p => mark('ab:' + p.id, 'acquired ' + MD.data.abilities[p.id].name));

MD.bus.on('research:done', p => mark('r:' + p.id, 'research ' + p.id));
MD.bus.on('combat:victory', p => { if (p.boss) mark('boss:' + p.id, 'BOSS defeated: ' + p.id); });
const raidTries = {};
MD.bus.on('raid:changed', () => { if (!MD.raids.active() && global.RESTORE) { MD.state.loadout = global.RESTORE; global.RESTORE = null; } });
MD.bus.on('raid:complete', p => mark('raid:' + p.id + (p.first ? '1' : '2'), 'RAID CLEARED: ' + p.id + ' (attempt ' + raidTries[p.id] + ')'));
MD.bus.on('realm:unlocked', p => mark('realm:' + p.id, 'REALM unlocked: ' + p.id));
MD.bus.on('veldora:freed', () => mark('veldora', 'VELDORA FREED (Black Lightning)'));
MD.bus.on('research:done', p => { if (/^seal/.test(p.id) || p.id === 'bodyDouble') mark('r3b:' + p.id, 'research ' + p.id); });
MD.bus.on('equipment:gained', p => mark('eq:' + p.id, 'gear: ' + p.id));
MD.bus.on('zone:unlocked', p => mark('z:' + MD.state.realm.current + p.zone, 'zone unlocked: ' + MD.state.realm.current + ' ' + MD.combat.zone(p.zone).name));
const deathsBy = {}; MD.bus.on('combat:defeat', p => { deathsBy[p.id] = (deathsBy[p.id] || 0) + 1; });
process.on('exit', () => console.log('  deathsBy', JSON.stringify(deathsBy)));
MD.state.combat.autoAdvance = true;
let lastBot = 0;
function bot() {
  const S = st();
  // move to frontier zone manually until auto-advance exists
  if (!MD.combat.automation() && MD.combat.zi() < MD.combat.maxZone() && MD.combat.zoneCleared(MD.combat.zi())) MD.combat.selectZone(MD.combat.maxZone());
  if (MD.combat.bossAvailable() && !MD.combat.bossDone(MD.combat.zi()) && MD.combat.rt.phase === 'resting' && MD.combat.rt.bossRetry <= 0) {
    const odds = MD.combat.estimate(MD.data.enemies[MD.combat.zone().boss], MD.combat.zone().mult);
    if (odds.win && odds.margin > 1.1) MD.combat.challengeBoss();
  }
  for (const id of Object.keys(MD.data.research)) if (MD.sage.canStart(id)) MD.sage.start(id);
  // Phase 2: use evolution systems
  const Ev = MD.evolution;
  if (process.env.NOEVO) return;
  if (Ev.canEvolveSpecies()) { Ev.evolveSpecies(); mark('sp:' + Ev.ev().species, 'EVOLVED: ' + Ev.species().name); }
  for (const sk of ['predator', 'greatSage']) if (Ev.canEvolveUnique(sk)) { Ev.evolveUnique(sk); mark('u:' + sk + Ev.tier(sk), 'UNIQUE: ' + Ev.uniqueName(sk)); }
  for (const id in MD.data.branches) for (const b of MD.data.branches[id]) if (Ev.branchStatus(id, b).ok) { Ev.chooseBranch(id, b.id); mark('b:' + id, 'branch ' + b.name); }
  for (const id in MD.data.skillEvolutions) if (MD.abilities.canEvolveSkill(id).ok) { MD.abilities.evolveSkill(id); mark('se:' + id, 'SKILL EVOLVED: ' + MD.data.skillEvolutions[id].name); }
  for (const id in MD.data.skillFusions) if (MD.abilities.canFuse(id).ok) { MD.abilities.fuse(id); mark('fu:' + id, 'FUSED: ' + MD.data.abilities[id].name); }
  for (const tr of (global.SIM_TRACKS || ['devourer', 'architect', 'arcane', 'chronarch', 'chimera'])) while (Ev.nodeStatus(tr, Ev.nodes(tr)).state === 'ready' && Ev.nodes(tr) < 5) { Ev.buyNode(tr); mark('n:' + tr + Ev.nodes(tr), 'node ' + tr + ' ' + Ev.nodes(tr)); }
  for (const id in MD.data.upgrades) if (!MD.data.upgrades[id].cost.item && !S.automation.autoBuy[id]) S.automation.autoBuy[id] = true;
  // Phase 3: crafting, gear, realms, raids
  const EQ = MD.equipment, RO = { low: 0, normal: 1, special: 2, rare: 3, unique: 4, legend: 5, god: 6 };
  for (const id in MD.data.recipes) {
    const o = MD.data.recipes[id].out;
    if ((o.equip && !EQ.owned(o.equip)) || (o.item && MD.resources.itemCount(o.item) < 1)) if (EQ.canCraft(id)) { EQ.craft(id); mark('craft:' + id, 'crafted ' + id); }
  }
  for (const id in S.equipment.owned) {
    const d = MD.data.equipment[id]; if (EQ.equippedIn(id)) continue;
    const slots = EQ.slotsFor(d), free = slots.find(sl => !S.equipment.equipped[sl]);
    const worst = slots.map(sl => S.equipment.equipped[sl]).filter(Boolean).sort((a, b) => RO[MD.data.equipment[a].rarity] - RO[MD.data.equipment[b].rarity])[0];
    if (free) EQ.equip(id, free); else if (worst && RO[d.rarity] > RO[MD.data.equipment[worst].rarity]) EQ.equip(id, EQ.equippedIn(worst));
    if (EQ.canAnalyse(id)) EQ.analyse(id);
  }
  for (const id in S.equipment.owned) if (EQ.equippedIn(id) && EQ.canUpgrade(id) && S.resources.essence > EQ.upgradeCost(id).essence * 3) EQ.upgrade(id);
  // Phase 3b: duplicates go to the richest safe zone; guild quests get claimed
  const X = MD.expeditions;
  if (X.unlocked()) {
    while (X.slots().length < X.slotCount()) {
      let best = null;
      for (const r of MD.realms.list()) if (r.implemented && MD.realms.unlocked(r.id)) r.zones.forEach((z, i) => {
        if (!X.canDeploy(r.id, i)) return; const o = X.odds(r.id, i);
        if (o.lossShare === 0 && (!best || o.rates.essence > best.v)) best = { r: r.id, i, v: o.rates.essence };
      });
      if (!best || !X.deploy(best.r, best.i)) break;
      mark('dup:' + X.slots().length, 'DUPLICATE deployed to ' + best.r + ' zone ' + best.i);
    }
  }
  if (MD.guild.unlocked()) for (let i = S.guild.quests.length - 1; i >= 0; i--) if (S.guild.quests[i].progress >= S.guild.quests[i].need) MD.guild.claim(i);
  // Realm/raid routing: go do a winnable raid if possible, otherwise push the newest realm
  let target = null;
  if (!process.env.SKIP_RAIDS) for (const rid in MD.data.raids) {
    const r = MD.data.raids[rid];
    if ((S.raids.cleared[rid] || 0) >= 2 || !MD.raids.unlocked(rid)) continue;
    let saved = null;
    if (rid === 'destroyer') { if (!MD.abilities.owned('explosion') || !MD.abilities.owned('steal')) continue; saved = S.loadout.slice(); S.loadout[0] = 'explosion'; S.loadout[1] = 'steal'; for (let i = 2; i < S.loadout.length; i++) if (S.loadout[i] === 'explosion' || S.loadout[i] === 'steal') S.loadout[i] = 'waterBlade'; MD.stats.invalidate(); }
    const stealable = ph => MD.data.enemies[ph.enemy].traits.stealItem && MD.data.enemies[ph.enemy].traits.stealItem.completes && S.loadout.indexOf('steal') >= 0;
    const ok3 = r.phases.every(ph => stealable(ph) || MD.combat.estimate(MD.data.enemies[ph.enemy], r.mult).margin > 1.25);
    if (!ok3) { if (saved) S.loadout = saved; continue; }
    if (saved) global.RESTORE = saved;
    if (MD.resources.itemCount(r.key) < 1) { const rec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key); if (rec && EQ.canCraft(rec)) EQ.craft(rec); }
    if (MD.resources.itemCount(r.key) >= 1) { target = rid; break; }
  }
  if (target && !MD.raids.active() && MD.combat.rt.phase !== 'fighting') {
    if (S.realm.current !== MD.data.raids[target].realm) MD.realms.travel(MD.data.raids[target].realm);
    if (MD.raids.enter(target)) raidTries[target] = (raidTries[target] || 0) + 1;
  } else if (!target && !MD.raids.active() && MD.abilities.owned('blackFlame')) {
    const newest = MD.data.realmOrder.filter(id => MD.realms.unlocked(id)).pop();
    if (newest !== S.realm.current && MD.realms.travel(newest)) mark('travel:' + newest + S.stats.kills, 'TRAVEL to ' + newest);
  }
  while (MD.resources.canCraftPotion()) MD.resources.craftPotion();
  // spend: cheapest essence upgrade or ability level
  for (let i = 0; i < 20; i++) {
    const opts = [];
    for (const id in MD.data.upgrades) if (MD.resources.canBuyUpgrade(id)) opts.push({ c: MD.data.upgrades[id].cost.item ? 0 : MD.resources.upgradeCost(id), f: () => MD.resources.buyUpgrade(id) });
    for (const id in S.abilities) if (MD.abilities.canLevel(id)) opts.push({ c: MD.abilities.levelCost(id) * 1.5, f: () => MD.abilities.levelUp(id) });
    if (!opts.length) break;
    opts.sort((a, b) => a.c - b.c); opts[0].f();
  }
}
// manual casting before auto-cast research (an active player would cast)
const end = minutes * 60;
let manualCasts = 0;
while (t < end) {
  MD.loop.simulate(0.1); t += 0.1;
  if (!MD.sage.has('autocast') && MD.combat.rt.phase === 'fighting') {
    if (MD.combat.rt.fight && MD.sage.analysis(MD.combat.rt.fight.enemy.id) < 100 && MD.state.player.mana > 30) MD.combat.focus();
    for (const id of st().loadout) if (id && MD.combat.canCast(id) && MD.combat.shouldAutoCast(id)) { MD.combat.cast(id, true); manualCasts++; }
  }
  if (t - lastBot >= 1) { lastBot = t; bot(); }
  // invariants
  const S = st();
  if (!isFinite(S.resources.essence) || !isFinite(S.player.hp) || S.player.mana < -1e-6) { console.log('  FAIL invariant broken at', t); fails++; break; }
}
const S = st();
console.log('  --- after ' + minutes + ' min ---');
console.log('  level', S.player.level, '| predator', S.predator.level, '| sage', S.sage.level, '| zone', MD.combat.zone().name, '(frontier ' + MD.combat.progress().frontier + ')');
console.log('  kills', S.stats.kills, 'deaths', S.stats.deaths, 'absorbs', S.stats.absorbs, '| essence', MD.fmt(S.resources.essence), '/s', MD.fmt(MD.stats.get().essenceRate, 1));
console.log('  EP left', S.resources.evoPoints, '| species', MD.evolution.species().name, '| uniques', MD.evolution.uniqueName('predator') + '/' + MD.evolution.uniqueName('greatSage'), '| title', MD.evolution.title(), '| nodes', JSON.stringify(S.evolution.nodes), '| branches', JSON.stringify(S.evolution.branches), '| synergies', Object.keys(S.evolution.synergies).join(','));
console.log('  guild', MD.guild.rankName(), S.guild.completed, '| dups', S.expeditions.slots.map(x => x.realm + x.zone + ':' + MD.fmt(x.earned.essence)).join(','), '| repeat', JSON.stringify(S.sage.research.levels), '| sage', S.sage.level);
console.log('  realm', S.realm.current, '| raids', JSON.stringify(S.raids.cleared), 'tries', JSON.stringify(raidTries), '| gear', Object.keys(S.equipment.owned).join(','), '| equipped', JSON.stringify(S.equipment.equipped), '| luck', MD.stats.get().luck.toFixed(1));
{ const z = MD.combat.zone(); const ids = z.pool.map(p => p.enemy).concat(z.boss ? [z.boss] : []); console.log('  odds here', ids.map(id => { const e = MD.combat.estimate(MD.data.enemies[id], z.mult); return id + ' ttk ' + e.ttk.toFixed(1) + ' tte ' + e.tte.toFixed(1); }).join(' | ')); console.log('  loadout', S.loadout.join(',')); for (const rid in MD.data.raids) { const r = MD.data.raids[rid]; console.log('  raid odds', rid, r.phases.map(ph => { const e = MD.combat.estimate(MD.data.enemies[ph.enemy], r.mult); return ph.enemy + ' ' + e.ttk.toFixed(1) + '/' + e.tte.toFixed(1); }).join(' | ')); } }
console.log('  abilities', Object.keys(S.abilities).length, '| research', Object.keys(S.sage.research.done).join(','));
console.log('  stats', JSON.stringify(Object.fromEntries(Object.entries(MD.stats.get()).filter(([k, v]) => typeof v === 'number').map(([k, v]) => [k, +v.toFixed(2)]))));
console.log('  upgrades', JSON.stringify(S.upgrades), 'manualCasts', manualCasts);
console.log('  analysis', JSON.stringify(Object.fromEntries(Object.entries(S.sage.analysis).map(([k, v]) => [k, Math.round(v)]))));
console.log('  absorbed', JSON.stringify(S.predator.absorbed));
console.log(fails ? '\n' + fails + ' FAILURES' : '\nAll checks passed');
process.exitCode = fails ? 1 : 0;

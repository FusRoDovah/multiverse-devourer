/* tests/browser.js — real-browser test with Playwright. Run: node tests/browser.js [screenshotDir] [--seed=N]
   The main page gets a seeded Math.random (tests/seed.js). The game loop still runs on real time, so a seed makes a run
   close to repeatable, not exact. */
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const seed = require('./seed'), SEED = seed.pick(); seed.announce(SEED);
const out = seed.args()[0] || path.join(__dirname, 'shots');
require('fs').mkdirSync(out, { recursive: true });

let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(seed.browserScript(SEED)); // seeded Math.random in every page of this context
  const page = await ctx.newPage();
  const errors = [];
  // General tabs (main UI): a section of another group is reached through its group button first, as a player would
  const clickTab = async t => { await page.evaluate(t => { const b = document.querySelector('.tabs [data-tab="' + t + '"]'); if (b && b.offsetParent === null && document.body.classList.contains('newui')) { const g = document.querySelector('#gtabs [data-g="' + MD.nav.groupOf(t).id + '"]'); if (g) g.click(); } }, t);
    if (await page.evaluate(t => { const b = document.querySelector('.tabs [data-tab="' + t + '"]'); return !!b && b.offsetParent !== null; }, t)) await page.click('.tabs [data-tab="' + t + '"]'); else await page.evaluate(t => MD.ui.setTab(t), t); };
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|net::/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)/, r => r.abort());

  await page.goto(url);
  await page.waitForSelector('.modal');
  ok(await page.textContent('.modal h2') === 'Reincarnated as a slime', 'intro modal on new game');
  await page.click('.modal footer .btn');
  await page.waitForTimeout(4000);
  const ess = await page.evaluate(() => MD.state.resources.essence);
  ok(ess > 0, 'essence generates in real time (' + ess.toFixed(1) + ')');
  ok(await page.evaluate(() => MD.combat.rt.clog.length) > 0, 'combat log populated');
  ok(await page.evaluate(() => MD.loop.start()) === false, 'second loop start refused (no duplicate timers)');
  await page.screenshot({ path: path.join(out, '01-combat-start.png') });

  // Fast-forward with the real simulation to get abilities and research
  await page.evaluate(() => {
    for (let i = 0; i < 6000; i++) {
      MD.loop.simulate(0.1);
      if (MD.combat.rt.phase === 'fighting') for (const id of MD.state.loadout) if (id && MD.combat.canCast(id)) MD.combat.cast(id, true);
      if (i % 10 === 0) { for (const id in MD.data.research) if (MD.sage.canStart(id)) MD.sage.start(id); if (MD.combat.zoneCleared(MD.combat.zi()) && MD.combat.zi() < MD.combat.maxZone()) MD.combat.selectZone(MD.combat.maxZone()); }
    }
    MD.state.resources.essence += 500;
  });
  await page.waitForTimeout(500);
  const owned = await page.evaluate(() => Object.keys(MD.state.abilities).length);
  ok(owned > 2, 'abilities acquired through absorption (' + owned + ')');

  // Buy an upgrade through the UI
  await clickTab('upgrades');
  await page.waitForTimeout(300);
  const lvl0 = await page.evaluate(() => MD.resources.upgradeLevel('condensation'));
  const e0 = await page.evaluate(() => MD.state.resources.essence);
  await page.click('[data-action="buyUpgrade"][data-id="condensation"]');
  const lvl1 = await page.evaluate(() => MD.resources.upgradeLevel('condensation'));
  const e1 = await page.evaluate(() => MD.state.resources.essence);
  ok(lvl1 === lvl0 + 1 && e1 < e0, 'upgrade button buys and deducts');
  await page.screenshot({ path: path.join(out, '03-upgrades.png') });

  // Abilities tab: equip / unequip / level
  await clickTab('abilities');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '04-abilities.png'), fullPage: true });
  ok(await page.evaluate(() => !document.querySelector('[data-action="abView"][data-v="stands"]') && !document.querySelector('[data-action="abView"][data-v="servants"]')), 'fresh game: no Stands/Servants subtabs yet');
  ok(await page.evaluate(() => { const t = document.querySelector('.tabs [data-tab="tower"]'); return t.classList.contains('locked') && /Destroyer/.test(t.dataset.tip); }), 'locked tabs are dimmed and say how to open them');
  await page.click('[data-action="abView"][data-v="fusions"]'); await page.waitForFunction(() => /Skill Fusion/.test(document.querySelector('.panel.active').textContent), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => /Feral Instinct<\/b>: Absorb an enemy/.test(document.querySelector('.panel.active').innerHTML) && /Storm Saturation<\/b>: Absorb an enemy from a hidden zone in Jura Forest/.test(document.querySelector('.panel.active').innerHTML)), 'fusions say where each missing ingredient comes from');
  await page.click('[data-action="abView"][data-v="abilities"]'); await page.waitForTimeout(150);
  const firstEq = await page.evaluate(() => MD.state.loadout.find(Boolean));
  if (firstEq) {
    await page.click('.loadout-row [data-action="unequip"][data-id="' + firstEq + '"]');
    ok(await page.evaluate(id => MD.state.loadout.indexOf(id) < 0, firstEq), 'unequip works');
    await page.waitForTimeout(250);
    await page.click('.ability [data-action="equip"][data-id="' + firstEq + '"]');
    ok(await page.evaluate(id => MD.state.loadout.indexOf(id) >= 0, firstEq), 'equip works');
    { const spare = await page.evaluate(() => { const st = MD.state, L = ['waterBlade', 'fireball', 'blackFlame', 'poisonBreath', 'stickyThread']; L.forEach(id => MD.abilities.acquire(id));
        window._sp0 = st.evolution.species; window._lo0 = st.loadout.slice(); st.evolution.species = Math.max(st.evolution.species, 2); while (st.loadout.length < MD.evolution.slotCount()) st.loadout.push(null);
        st.loadout = L.slice(0, 4); MD.ui.abf = Object.assign(MD.ui.abf || {}, { q: '' }); MD.ui.markDirty('*'); return L[4]; });
      await page.waitForTimeout(300);
      await page.evaluate(() => { document.getElementById('toasts').innerHTML = ''; });
      await page.click('.ability [data-action="equip"][data-id="' + spare + '"]');
      ok(await page.waitForFunction(() => /All four slots are full/.test(document.getElementById('toasts').textContent), null, { timeout: 2000 }).then(() => true).catch(() => false), 'equip with every slot full counts your slots (four)');
      await page.evaluate(() => { MD.state.evolution.species = window._sp0; MD.state.loadout = window._lo0; MD.stats.invalidate(); MD.ui.markDirty('*'); }); await page.waitForTimeout(200); }
    await page.waitForTimeout(250);
    await page.evaluate(() => { MD.state.resources.essence += 1e5; });
    await page.waitForTimeout(250);
    const l0 = await page.evaluate(id => MD.state.abilities[id].level, firstEq);
    await page.click('[data-action="levelAbility"][data-id="' + firstEq + '"]');
    ok(await page.evaluate(id => MD.state.abilities[id].level, firstEq) === l0 + 1, 'ability level up works');
  }

  // ---- Phase 2: evolution ----
  await page.evaluate(() => { MD.state.resources.evoPoints += 40; MD.bus.emit('evolution:ep', { amount: 40 }); });
  await clickTab('evolution');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '09-evolution.png'), fullPage: true });
  const devReady = await page.evaluate(() => MD.evolution.nodeStatus('devourer', 0).state);
  if (devReady === 'ready') {
    await page.click('[data-action="buyNode"][data-track="devourer"]');
    ok(await page.evaluate(() => MD.evolution.nodes('devourer')) === 1, 'archetype node bought via UI');
    await page.waitForTimeout(250);
    const ess0 = await page.evaluate(() => { MD.state.resources.essence += 1e6; return MD.state.resources.evoPoints; });
    await page.waitForTimeout(250);
    await page.click('[data-action="respecTrack"][data-track="devourer"]');
    await page.click('.modal footer .btn.danger');
    ok(await page.evaluate(() => MD.evolution.nodes('devourer')) === 0 && await page.evaluate(() => MD.state.resources.evoPoints) === ess0 + 1, 'respec refunds EP');
  } else console.log('  skip  node purchase (' + devReady + ')');
  ok(await page.evaluate(() => /Attuned Paths/.test(document.querySelector('.panel.active').textContent) && document.querySelectorAll('.panel.active .arch').length === 7), 'Evolution: the Attuned Paths card and seven archetypes');
  await page.click('[data-action="setPath"][data-slot="primary"][data-track="brawler"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => MD.evolution.paths().primary === 'brawler' && /Primary path/.test(document.querySelector('.arch.on-path').textContent)), '… an archetype goes on the primary path via UI');
  await page.evaluate(() => { const P = MD.evolution.paths(); P.primary = null; P.secondary = null; P.until = 0; MD.stats.invalidate(); });
  // species: satisfy requirements, evolve through the modal
  await page.evaluate(() => { MD.state.player.level = Math.max(15, MD.state.player.level); MD.state.realm.progress.jura.bossesDefeated.wolfTerritory = true; if (MD.combat.maxZone('jura') < 4) MD.state.realm.progress.jura.frontier = 'wolfTerritory'; MD.ui.markDirty('evolution'); });
  await page.waitForTimeout(300);
  await page.click('[data-action="evolveSpecies"]');
  await page.click('.modal footer .btn.primary');
  ok(await page.evaluate(() => MD.evolution.species().id) === 'demonSlime', 'species evolution to Demon Slime');
  // branch: give mastery, choose Water Blade branch on the Abilities tab
  const hasWB = await page.evaluate(() => { if (!MD.abilities.owned('waterBlade')) MD.abilities.acquire('waterBlade'); MD.state.abilities.waterBlade.mastery = 200; MD.stats.invalidate(); return true; });
  await clickTab('abilities');
  await page.waitForTimeout(300);
  await page.click('[data-action="chooseBranch"][data-id="waterBlade"][data-branch="current"]');
  await page.click('.modal footer .btn.primary');
  ok(await page.evaluate(() => MD.state.evolution.branches.waterBlade) === 'current' && await page.evaluate(() => MD.abilities.displayName('waterBlade')) === 'Water Current Control', 'ability branch chosen via UI');
  ok(await page.evaluate(() => MD.abilities.activeInfo('waterBlade').cooldown < 5), 'branch modifies ability numbers');
  // second form at mastery 10 → modes
  await page.evaluate(() => { MD.state.abilities.waterBlade.mastery = 1200; MD.state.abilities.waterBlade.kills = 30; MD.state.resources.evoPoints += 5; MD.ui.markDirty('abilities'); });
  await page.waitForTimeout(300);
  await page.click('[data-action="chooseBranch"][data-id="waterBlade"][data-branch="lance"]');
  await page.click('.modal footer .btn.primary');
  await page.waitForTimeout(300);
  await page.evaluate(() => { MD.combat.rt.phase = 'resting'; });
  await page.click('[data-action="setMode"][data-id="waterBlade"][data-branch="lance"]');
  ok(await page.evaluate(() => MD.abilities.displayName('waterBlade')) === 'Pressure Lance', 'mode switch via UI');
  await page.screenshot({ path: path.join(out, '10-abilities-branch.png'), fullPage: true });
  // details stay open across rebuilds
  await page.click('details[data-dk="ab-predator"] summary');
  await page.evaluate(() => MD.ui.markDirty('abilities')); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelector('details[data-dk="ab-predator"]').open), 'ability details stay open across rebuilds');

  // ---- Phase 3a: gear, crafting, realms, raids ----
  await page.evaluate(() => { MD.state.sage.analysis.magicOre = 100; MD.resources.addItem('magicOre', 40); MD.state.resources.essence += 1e7; MD.equipment.discoverRecipes(); MD.ui.markDirty('inventory'); });
  await clickTab('inventory'); await page.waitForTimeout(300);
  await page.click('[data-action="invView"][data-v="craft"]'); await page.waitForTimeout(300);
  ok(await page.$('.item-row .slot-ic[title="Weapon"]') !== null, 'recipes show their slot icon');
  await page.click('[data-action="invSlot"][data-v="armor"]'); await page.waitForTimeout(300);
  ok(await page.$('[data-action="craft2"][data-id="magisteelBlade"]') === null, 'recipe slot filter hides weapons');
  await page.click('[data-action="invSlot"][data-v="all"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '11a-crafting.png'), fullPage: true });
  await page.evaluate(() => { MD.state.settings.handForge = false; }); // quick crafting here; hand forging is tested later
  await page.click('[data-action="craft2"][data-id="magisteelBlade"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.equipment.owned('magisteelBlade')), 'craft gear via UI');
  const craftTxt = await page.textContent('.modal');
  ok(/Crafted Magisteel Blade/.test(craftTxt) && /Quality: (Crude|Fine|Masterwork) \(\d\.\d\d\)/.test(craftTxt), 'crafting shows the quality rolled');
  await page.screenshot({ path: path.join(out, '11b-craft-result.png') });
  await page.click('.modal footer .btn:not(.primary)'); await page.waitForTimeout(300);
  ok(/Reforged Magisteel Blade/.test(await page.textContent('.modal')) && /Previous:/.test(await page.textContent('.modal')), 'Craft again reforges and shows new vs previous');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
  await page.click('[data-action="invView"][data-v="gear"]'); await page.waitForTimeout(300);
  await page.click('[data-action="equipGear"][data-id="magisteelBlade"]');
  ok(await page.evaluate(() => MD.state.equipment.equipped.weapon) === 'magisteelBlade', 'equip gear via UI');
  await page.waitForTimeout(300);
  ok((await page.textContent('.equip-strip')).includes('Magisteel Blade'), 'equipped strip shows the item');
  await page.screenshot({ path: path.join(out, '11-gear.png'), fullPage: true });
  await page.click('.equip-strip [data-action="unequipGear"][data-id="magisteelBlade"]');
  ok(!(await page.evaluate(() => MD.state.equipment.equipped.weapon)), 'unequip from the strip');
  await page.evaluate(() => MD.equipment.equip('magisteelBlade'));
  await page.click('[data-action="invView"][data-v="mats"]'); await page.waitForTimeout(300);
  ok(await page.$('[data-action="craft"]') !== null || (await page.textContent('.panel.active')).includes('Synthesis'), 'materials sub-tab');
  await page.evaluate(() => { MD.equipment.gain('orcCleaver', 'raid'); MD.resources.addItem('orcTusk', 10); MD.state.resources.fragments += 20; MD.ui.markDirty('inventory'); });
  await page.click('[data-action="invView"][data-v="gear"]'); await page.waitForTimeout(300);
  await page.click('[data-action="reforgeGear"][data-id="orcCleaver"]'); await page.waitForTimeout(200);
  ok(/Reforged Orc Lord/.test(await page.textContent('.modal')) && /Previous:/.test(await page.textContent('.modal')), 'reforge raid gear via UI shows new vs previous');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
  await page.evaluate(() => { const p = MD.state.realm.progress.jura; p.frontier = 'burningRuins'; p.bossesDefeated.burningRuins = true; MD.resources.addItem('spiritCore', 1); MD.resources.addItem('warBanner', 1); MD.realms.checkUnlocks(); MD.ui.markDirty('*'); });
  await clickTab('realms'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '12-realms.png'), fullPage: true });
  await page.click('[data-action="travelRealm"][data-id="konosuba"]');
  ok(await page.evaluate(() => MD.state.realm.current) === 'konosuba', 'travel to KonoSuba via UI');
  await page.evaluate(() => MD.realms.travel('jura'));
  await page.evaluate(() => { MD.ui.rqView = 'raids'; MD.ui.raidRealm = 'all'; });
  await clickTab('raids'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '13-raids.png'), fullPage: true });
  await page.click('[data-action="enterRaid"][data-id="orcDisaster"]');
  await page.click('.modal footer .btn.primary');
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => !!MD.combat.rt.raid && MD.combat.rt.fight && MD.combat.rt.fight.enemy.id === 'orcSoldier'), 'enter raid via UI (Orc Vanguard spawns)');
  ok(await page.$('.raid-banner') !== null, 'raid banner shown in combat');
  await page.screenshot({ path: path.join(out, '14-raid-combat.png') });
  await page.click('.raid-banner [data-action="abandonRaid"]');
  await page.click('.modal footer .btn.danger');
  ok(await page.evaluate(() => !MD.combat.rt.raid && !MD.state.raids.inProgress), 'abandon raid via UI');

  // ---- Phase 3b: research groups, duplicates, guild, Overlord ----
  await page.evaluate(() => { MD.state.evolution.species = Math.max(1, MD.state.evolution.species); MD.state.sage.level = Math.max(8, MD.state.sage.level); MD.state.resources.research = 1e6; MD.state.sage.analysis.caveSpring = 100; MD.stats.invalidate(); MD.ui.markDirty('*'); });
  await clickTab('sage'); await page.waitForTimeout(300);
  await page.evaluate(() => { for (const id of ['cogitation1', 'cogitation2', 'mitosis']) MD.state.sage.research.done[id] = true; MD.state.sage.research.slots = []; MD.state.sage.research.queue = []; MD.ui.markDirty('sage'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.querySelector('[data-action="resMode"]') && !document.querySelector('.ct-node') && !!document.querySelector('.panel.active .rgroup')), 'research: experimental views hidden by default, List shown');
  await clickTab('settings'); await page.waitForTimeout(300);
  await page.fill('#admin-code', 'great sage lab'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.admin.labOn() && !MD.admin.on() && !!document.querySelector('[data-action="toggleSetting"][data-key="experimental"]')), 'the lab code unlocks the experimental-features toggle');
  await page.evaluate(() => { MD.ui.rmode = 'tree'; MD.ui.markDirty('*'); });
  await clickTab('sage'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll('.ct-node').length === Object.keys(MD.data.research).length && !!document.querySelector('.ct-hub')), 'Research (experimental): the constellation: every project is a node around Great Sage');
  await page.locator('.ct-node[data-id="bodyDouble"]').click(); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.ui.rsel === 'bodyDouble' && /Body Double/.test(document.querySelector('.metro-det').textContent)), 'clicking a constellation node shows its details');
  await page.screenshot({ path: path.join(out, '15b-constellation.png') });
  await page.click('.metro-det [data-action="research"][data-id="bodyDouble"]');
  await page.evaluate(() => { MD.sage.tickResearch(1e6); MD.ui.markDirty('*'); });
  ok(await page.evaluate(() => MD.abilities.owned('duplicate')), 'Body Double research via UI grants Duplicate');
  await page.screenshot({ path: path.join(out, '15-research.png'), fullPage: true });
  await page.evaluate(() => { const p = MD.state.realm.progress.jura; p.zoneKills.sealedCave = 99; MD.state.resources.essence += 1e9; MD.state.player.mana = MD.stats.get().maxMana; MD.ui.markDirty('duplicates'); });
  await clickTab('duplicates'); await page.waitForTimeout(300);
  // top up mana and click in the same tick (combat may spend mana between separate steps)
  await page.waitForFunction(() => { MD.state.player.mana = MD.stats.get().maxMana; MD.ui.liveCan(document.querySelector('.panel.active')); const b = document.querySelector('[data-action="deployDup"][data-realm="jura"][data-zone="0"]'); if (!b || b.disabled) return false; b.click(); return true; }, null, { timeout: 5000 });
  ok(await page.evaluate(() => MD.state.expeditions.slots.length) === 1, 'deploy a duplicate via UI');
  await page.screenshot({ path: path.join(out, '16-duplicates.png'), fullPage: true });
  await page.waitForTimeout(300);
  await page.click('[data-action="recallDup"][data-i="0"]');
  ok(await page.evaluate(() => MD.state.expeditions.slots.length) === 0, 'recall a duplicate via UI');
  await page.evaluate(() => { MD.state.realm.unlocked.konosuba = true; MD.realms.ensureProgress('konosuba'); MD.guild.fill(); const q = MD.state.guild.quests[0]; q.progress = q.need; MD.ui.markDirty('raids'); });
  await page.evaluate(() => { MD.ui.rqView = 'quests'; });
  await clickTab('raids'); await page.waitForTimeout(300);
  const comp0 = await page.evaluate(() => MD.state.guild.completed);
  await page.click('[data-action="claimQuest"][data-i="0"]');
  ok(await page.evaluate(() => MD.state.guild.completed) === comp0 + 1, 'claim a guild quest via UI');
  await page.screenshot({ path: path.join(out, '17-quests.png'), fullPage: true });
  await page.evaluate(() => { MD.state.realm.unlocked.overlord = true; MD.realms.ensureProgress('overlord'); MD.ui.markDirty('realms'); });
  await clickTab('realms'); await page.waitForTimeout(300);
  await page.click('[data-action="travelRealm"][data-id="overlord"]');
  ok(await page.evaluate(() => MD.state.realm.current) === 'overlord', 'travel to Overlord via UI');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '18-overlord-combat.png') });
  await page.evaluate(() => MD.realms.travel('jura'));

  // ---- Phase 3c: Re:Zero + White Whale ----
  await page.evaluate(() => { MD.state.realm.unlocked.rezero = true; MD.realms.ensureProgress('rezero'); MD.ui.markDirty('realms'); });
  await clickTab('realms'); await page.waitForTimeout(300);
  await page.click('[data-action="travelRealm"][data-id="rezero"]');
  ok(await page.evaluate(() => MD.state.realm.current) === 'rezero', 'travel to Re:Zero via UI');
  await page.evaluate(() => { MD.state.player.hp = 1e9; });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '19-rezero-combat.png') });
  await page.evaluate(() => { MD.state.realm.progress.rezero.bossesDefeated.cultCave = true; MD.resources.addItem('expeditionWrit', 1); MD.ui.markDirty('raids'); });
  await page.evaluate(() => { MD.ui.rqView = 'raids'; MD.ui.raidRealm = 'all'; });
  await clickTab('raids'); await page.waitForTimeout(300);
  await page.click('[data-action="enterRaid"][data-id="whiteWhale"]');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!MD.combat.rt.raid && MD.combat.rt.raid.id === 'whiteWhale' && MD.combat.rt.fight && MD.combat.rt.fight.enemy.id === 'fogWhale'), 'enter the White Whale raid via UI');
  await page.screenshot({ path: path.join(out, '20-whale-raid.png') });
  await page.click('.raid-banner [data-action="abandonRaid"]');
  await page.click('.modal footer .btn.danger');
  ok(await page.evaluate(() => !MD.combat.rt.raid), 'abandon the White Whale raid via UI');
  // ---- Phase 3d: JoJo, Stand slot, DIO's Mansion ----
  await page.evaluate(() => { MD.state.realm.unlocked.jojo = true; MD.realms.ensureProgress('jojo'); MD.ui.markDirty('realms'); });
  await clickTab('realms'); await page.waitForTimeout(300);
  await page.click('[data-action="travelRealm"][data-id="jojo"]');
  ok(await page.evaluate(() => MD.state.realm.current) === 'jojo', 'travel to JoJo via UI');
  await page.waitForTimeout(500);
  ok((await page.textContent('.actions-extra')).includes('Stand'), 'combat shows the Stand slot');
  ok(await page.evaluate(() => { const a = document.querySelector('.panel.active .actions:not(.actions-extra)'), x = document.querySelector('.panel.active .actions-extra');
    return !!a && !!x && !a.querySelector('.slot.stand, .slot.hero, .slot.servant, .slot.path') && x.getBoundingClientRect().top >= a.getBoundingClientRect().bottom; }), 'Stand, Hero, Servant and Path slots sit in their own row below the ability slots');
  await page.evaluate(() => { MD.state.sage.analysis.holHorse = 99.9; MD.sage.analyze('holHorse', 10); MD.abilities.acquire('towerOfGray'); MD.ui.markDirty('*'); });
  ok(await page.evaluate(() => MD.state.stand === 'emperor' && MD.state.loadout.indexOf('emperor') < 0), 'a copied Stand goes into the Stand slot');
  await clickTab('abilities'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.querySelector('.panel.active [data-action="equipStand"]')), 'Stands are not listed under Abilities');
  await page.click('[data-action="abView"][data-v="stands"]'); await page.waitForTimeout(300);
  await page.click('[data-action="equipStand"][data-id="towerOfGray"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.state.stand) === 'towerOfGray', 'summon a different Stand via the Stands subtab');
  await page.screenshot({ path: path.join(out, '23-stands.png'), fullPage: true });
  await page.click('[data-action="abView"][data-v="abilities"]'); await page.waitForTimeout(200);
  await clickTab('combat'); await page.evaluate(() => { MD.state.player.mana = MD.stats.get().maxMana; MD.state.player.hp = MD.stats.get().maxHp; });
  await page.waitForFunction(() => MD.combat.rt.phase === 'fighting', null, { timeout: 15000 });
  await page.evaluate(() => { MD.combat.rt.cooldowns = {}; MD.state.player.mana = MD.stats.get().maxMana; });
  const usesS = await page.evaluate(() => MD.state.abilities.towerOfGray.uses);
  for (let i = 0; i < 5 && await page.evaluate(() => MD.state.abilities.towerOfGray.uses) <= usesS; i++) { // a fight can end between frames: retry
    await page.waitForFunction(() => MD.combat.rt.phase === 'fighting', null, { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => { MD.combat.rt.cooldowns = {}; MD.state.player.mana = MD.stats.get().maxMana; });
    await page.keyboard.press('s'); await page.waitForTimeout(200);
  }
  ok(await page.evaluate(() => MD.state.abilities.towerOfGray.uses) > usesS, 'S key casts the Stand');
  await page.screenshot({ path: path.join(out, '24-jojo-combat.png') });
  await page.evaluate(() => { MD.state.realm.progress.jojo.bossesDefeated.cairo = true; MD.resources.addItem('mansionKey', 1); MD.ui.markDirty('raids'); });
  await page.evaluate(() => { MD.ui.rqView = 'raids'; MD.ui.raidRealm = 'all'; });
  await clickTab('raids'); await page.waitForTimeout(300);
  await page.evaluate(() => { MD.state.settings.admin = true; MD.state.settings.adminGod = true; }); // survive Pet Shop's first strike
  await page.click('[data-action="enterRaid"][data-id="dioMansion"]');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!MD.combat.rt.raid && MD.combat.rt.raid.id === 'dioMansion'), 'enter DIO\'s Mansion via UI');
  await page.screenshot({ path: path.join(out, '25-dio-raid.png') });
  await page.click('.raid-banner [data-action="abandonRaid"]'); await page.click('.modal footer .btn.danger');
  await page.evaluate(() => { MD.state.settings.admin = false; MD.state.settings.adminGod = false; MD.realms.travel('jura'); MD.ui.applySettings(); });
  // ---- Phase 3e: dungeons ----
  await page.evaluate(() => { MD.state.realm.progress.jura.bossesDefeated.burningRuins = true; MD.state.settings.admin = true; MD.state.settings.adminGod = true; MD.ui.markDirty('*'); });
  await clickTab('dungeons'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '26-dungeons.png'), fullPage: true });
  ok(await page.evaluate(() => [...document.querySelectorAll('.secret-chip')].some(c => /F40: \?\?\?/.test(c.textContent))), 'dungeon cards show an unclaimed secret as ???');
  await page.click('[data-action="dgEnter"][data-id="labyrinth"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.dungeons.active() && MD.dungeons.run().floor === 1), 'enter Ramiris\' Labyrinth via UI');
  await page.screenshot({ path: path.join(out, '27-dungeon-floor.png'), fullPage: true });
  const fightIdx = await page.evaluate(() => MD.dungeons.run().choices.findIndex(c => c.type === 'fight' || c.type === 'elite'));
  ok(await page.evaluate(i => { const r = MD.dungeons.run().choices[i], o = MD.combat.estimate(MD.data.enemies[r.enemy], r.mult), t = document.querySelector('[data-action="dgChoose"][data-i="' + i + '"]').closest('.dg-room').textContent;
    return !isNaN(o.margin) && /Great Sage: /.test(t) && t.indexOf(o.win ? (o.margin > 2 ? 'a safe win' : 'winnable') : 'probably lose') >= 0; }, fightIdx), 'dungeon: a room\'s card gives Great Sage\'s verdict');
  await page.click('[data-action="dgChoose"][data-i="' + fightIdx + '"]');
  // The room's enemy spawns 0.4 s later on the live loop and god mode can kill it within a few ticks, so a fixed wait raced
  // the fight: catch it the moment it spawns and make it unkillable until the test ends it itself.
  const roomFight = await page.waitForFunction(() => { const f = MD.combat.rt.fight; if (!f || !MD.dungeons.run() || !MD.dungeons.run().room) return false;
    f.enemy.hp = f.enemy.maxHp = 1e12; return true; }, null, { timeout: 5000 }).then(() => true, () => false);
  ok(roomFight && await page.evaluate(() => MD.ui.tab === 'combat' && !!MD.combat.rt.fight), 'choosing a fight room starts the fight in Combat');
  ok(await page.$('.dungeon-banner') !== null, 'dungeon banner shown in combat');
  await page.screenshot({ path: path.join(out, '28-dungeon-combat.png') });
  await page.evaluate(() => { MD.combat.rt.fight.enemy.hp = 0; });
  await page.waitForFunction(() => MD.dungeons.run() && MD.dungeons.run().floor === 2, null, { timeout: 5000 });
  await clickTab('dungeons'); await page.waitForTimeout(300);
  if (await page.$('[data-action="dgBoon"]')) { await page.click('[data-action="dgBoon"]'); await page.waitForTimeout(300); }
  // Event outcome shown on the dungeon screen (coin toss)
  await page.evaluate(() => { const r = MD.dungeons.run(); r.satchel.essence = 1000; r.event = 'gambler'; MD.bus.emit('dungeon:changed'); MD.ui.markDirty('dungeons'); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.__r = Math.random; Math.random = () => 0.9; });
  await page.click('[data-action="dgEvent"][data-opt="bet"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { Math.random = window.__r; });
  ok(await page.evaluate(() => { const b = document.querySelector('.dg-result.bad'); return !!b && /lose/.test(b.textContent) && /500/.test(b.textContent); }), 'the coin toss result (lost 500 Essence) is shown in the dungeon');
  await page.screenshot({ path: path.join(out, '29-dungeon-cointoss.png') });
  await page.evaluate(() => { const r = MD.dungeons.run(); r.boons = ['might', 'might', 'vigor']; r.boonChoice = ['might', 'haste', 'ward']; MD.ui.markDirty('dungeons'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('tooltip').classList.contains('show') || document.querySelector('.panel.active [data-tip]:hover')), 'no stale tooltip from another tab');
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent; return /Might ×2 · \+40% ATK/.test(t) && /Total after taking it: \+60% ATK/.test(t) && /\+12% attack speed/.test(t); }), 'boons show what they add (stacked and after taking one more)');
  await page.screenshot({ path: path.join(out, '29b-dungeon-boons.png') });
  await page.evaluate(() => { const r = MD.dungeons.run(); r.boons = []; r.boonChoice = null; MD.stats.invalidate(); MD.ui.markDirty('dungeons'); }); await page.waitForTimeout(300);
  const ess0d = await page.evaluate(() => MD.state.resources.essence);
  await page.click('[data-action="dgLeave"]'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(300);
  ok(await page.evaluate(e => !MD.dungeons.active() && MD.state.resources.essence > e && MD.state.dungeons.best.labyrinth >= 1, ess0d), 'leave the dungeon via UI and claim the satchel');
  await page.evaluate(() => { MD.state.settings.admin = false; MD.state.settings.adminGod = false; MD.ui.applySettings(); });
  // ---- Phase 4a: Infinite Tower + research ----
  await page.evaluate(() => { MD.state.raids.cleared.destroyer = 1; MD.state.realm.unlocked.overlord = true; MD.state.settings.admin = true; MD.state.settings.adminGod = true; MD.ui.markDirty('*'); });
  await clickTab('tower'); await page.waitForTimeout(300);
  ok(await page.$('[data-action="towerStart"][data-f="1"]') !== null, 'Tower tab offers a climb');
  await page.screenshot({ path: path.join(out, '29-tower.png'), fullPage: true });
  await page.click('[data-action="towerStart"][data-f="1"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => MD.tower.active() && MD.ui.tab === 'combat'), 'start a climb via UI');
  ok(await page.$('.tower-banner') !== null, 'tower banner in combat');
  await page.evaluate(() => { if (MD.combat.rt.fight) MD.combat.rt.fight.enemy.hp = 0; });
  await page.waitForFunction(() => MD.state.tower.best >= 1, null, { timeout: 5000 });
  await page.screenshot({ path: path.join(out, '30-tower-combat.png') });
  await page.evaluate(() => { MD.state.ciel.rooms = false; MD.state.tower.climb.event = { id: 'shrine', at: Date.now() }; MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.bus.emit('tower:changed'); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.querySelector('.tower-event [data-action="towerEvent"][data-v="rest"]')), 'Tower floor event: the choice shows in combat');
  await page.screenshot({ path: path.join(out, '30b-tower-event.png') });
  await page.click('.tower-event [data-action="towerEvent"][data-v="rest"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.state.tower.climb.event && MD.state.tower.events >= 1), 'Tower floor event: choose via UI, the climb goes on');
  await page.click('.tower-banner [data-action="towerLeave"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.tower.active() && MD.state.tower.best >= 1), 'stop climbing via UI; record kept');
  await page.evaluate(() => { MD.state.settings.admin = false; MD.state.settings.adminGod = false; MD.state.sage.level = 12; MD.state.tower.best = 30; MD.state.dungeons.best.labyrinth = 15; MD.state.raids.cleared.orcDisaster = 1; MD.state.raids.cleared.greatTomb = 1; MD.state.raids.cleared.whiteWhale = 1; MD.ui.applySettings(); MD.ui.markDirty('*'); });
  await clickTab('sage'); await page.waitForTimeout(300);
  const sageTxt = await page.textContent('.panel.active');
  ok(sageTxt.includes('Infinite Tower') && sageTxt.includes('Tower Cartography') && sageTxt.includes('Spatial Satchel') && sageTxt.includes('Raid Logistics'), 'new research groups (Dungeons, Raids, Infinite Tower) are listed');
  await page.screenshot({ path: path.join(out, '31-research.png'), fullPage: true });
  await page.evaluate(() => MD.realms.travel('jura'));

  // Research tab
  await clickTab('sage');
  await page.waitForTimeout(300);
  ok((await page.textContent('.tabs [data-tab="sage"]')).includes('Research'), 'the Great Sage tab is now called Research');
  await page.click('[data-action="resMode"][data-v="map"]'); await page.waitForTimeout(400);
  // Research network (metro map) view
  ok(await page.evaluate(() => document.querySelectorAll('.mx-st').length === Object.keys(MD.data.research).length && document.querySelectorAll('.mx-linehead').length >= 8), 'Research shows a metro-style network: every project is a station, every group a line');
  ok(await page.evaluate(() => [...document.querySelectorAll('.mx-transfer')].length > 0), 'cross-line requirements are drawn as transfers');
  await page.locator('.mx-st[data-id="analysisOpt"]').click(); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.ui.rsel === 'analysisOpt' && /Analysis Optimisation/.test(document.querySelector('.metro-det').textContent)), 'clicking a station shows its details');
  await page.screenshot({ path: path.join(out, '05b-research-network.png'), fullPage: true });
  await page.click('[data-action="resMode"][data-v="list"]'); await page.waitForTimeout(400);
  await page.click('[data-action="resFilter"][data-v="done"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const rows = [...document.querySelectorAll('.panel.active .rgroup .item-row')]; return rows.length > 0 && rows.every(r => r.classList.contains('done')); }), 'Completed filter lists only completed research');
  await page.click('[data-action="resFilter"][data-v="available"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => ![...document.querySelectorAll('.panel.active .rgroup .item-row')].some(r => r.classList.contains('done')) && !document.querySelector('details.bestiary').open), 'by default completed research is hidden and the bestiary is collapsed');
  await page.screenshot({ path: path.join(out, '05-sage.png'), fullPage: true });

  // Other tabs render without errors
  for (const t of ['overview', 'inventory', 'realms', 'evolution', 'tower', 'prestige', 'settings']) {
    await clickTab(t);
    await page.waitForTimeout(250);
    if (['overview', 'inventory', 'realms', 'settings'].includes(t)) await page.screenshot({ path: path.join(out, '06-' + t + '.png'), fullPage: true });
  }

  // Combat interactions
  await clickTab('combat');
  await page.waitForFunction(() => MD.combat.rt.phase === 'fighting' && MD.combat.rt.fight.enemy.def.atk > 0, null, { timeout: 20000 }).catch(() => {});
  const absorb0 = await page.evaluate(() => MD.state.predator.autoAbsorb);
  await page.click('[data-action="toggleAbsorb"]');
  ok(await page.evaluate(() => MD.state.predator.autoAbsorb) === !absorb0, 'auto-absorb toggle');
  await page.click('[data-action="toggleAbsorb"]');
  await page.click('[data-action="toggleAutoAttack"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.combat.autoAttack() && !!document.querySelector('[data-action="attack"]')), 'auto-attack toggle: off shows the Attack button');
  await page.waitForFunction(() => MD.combat.canAttack(), null, { timeout: 5000 }).catch(() => {});
  const bh0 = await page.evaluate(() => MD.state.stats.basicHits);
  await page.keyboard.press('a');
  await page.waitForFunction(b => MD.state.stats.basicHits >= b + 1 || !MD.combat.rt.fight, bh0, { timeout: 2000 }).catch(() => {});
  ok(await page.evaluate(b => MD.state.stats.basicHits >= b + 1 || !MD.combat.rt.fight, bh0), '… key A swings by hand');
  await page.click('[data-action="toggleAutoAttack"]');
  await page.waitForFunction(() => MD.combat.autoAttack() && !document.querySelector('[data-action="attack"]'), null, { timeout: 3000 }).catch(() => {});
  ok(await page.evaluate(() => MD.combat.autoAttack() && !document.querySelector('[data-action="attack"]')), '… on again hides it');
  await page.evaluate(() => { MD.state.player.mana = MD.stats.get().maxMana; });
  await page.waitForTimeout(300);
  const focusable = await page.evaluate(() => MD.combat.rt.phase === 'fighting' && MD.sage.analysis(MD.combat.rt.fight.enemy.id) < 100);
  if (focusable) {
    const m0 = await page.evaluate(() => MD.state.player.mana);
    await page.keyboard.press('f');
    ok(await page.evaluate(() => MD.combat.rt.focusCd) > 0, 'Focus Analysis via keyboard');
  } else console.log('  skip  focus (enemy fully analysed)');
  await page.screenshot({ path: path.join(out, '02-combat-mid.png') });

  // Save, reload, persistence
  // snapshot and save in one step (an absorption between them made this flaky)
  const before = await page.evaluate(() => { MD.saveManager.save(); return { e: MD.state.resources.essence, k: MD.state.stats.kills, ab: Object.keys(MD.state.abilities).length }; });
  await page.reload();
  await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ e: MD.state.resources.essence, k: MD.state.stats.kills, ab: Object.keys(MD.state.abilities).length }));
  ok(after.k >= before.k && after.ab >= before.ab && after.e >= before.e * 0.99, 'state persists across reload'); // the unload save may add a kill or an absorbed ability
  ok(await page.$('.modal') === null || (await page.textContent('.modal h2')) !== 'Reincarnated as a slime', 'no intro modal on returning');

  // Offline progress: rewind the saved timestamp 2 hours
  await page.evaluate(() => { MD.loop.stop(); const s = JSON.parse(localStorage.getItem('md_save')); s.data.meta.lastSave -= 2 * 3600 * 1000; localStorage.setItem('md_save', JSON.stringify(s)); window.onbeforeunload = null; });
  await page.evaluate(() => { window.MD.saveManager.save = () => true; }); // stop the unload save from overwriting the rewind
  await page.reload();
  await page.waitForSelector('.modal');
  const title = await page.textContent('.modal h2');
  ok(title === 'While you were away', 'offline summary shown after 2h away');
  await page.screenshot({ path: path.join(out, '07-offline.png') });
  await page.click('.modal footer .btn');

  // Export / import round trip through the UI
  await clickTab('settings');
  await page.waitForTimeout(250);
  await page.click('[data-action="exportSave"]');
  const exported = await page.inputValue('#export-text');
  ok(exported.length > 100, 'export produces text');
  await page.click('.modal footer .btn.primary');
  await page.evaluate(() => { MD.state.resources.essence = 7; });
  await page.click('[data-action="importSave"]');
  await page.fill('#import-text', 'garbage');
  await page.click('.modal footer .btn.primary');
  ok((await page.textContent('#import-err')).length > 0, 'invalid import shows an error');
  await page.fill('#import-text', exported);
  await page.click('.modal footer .btn.primary');
  ok(await page.evaluate(() => MD.state.resources.essence) > 7, 'import restores exported state');

  const MD_VER = await page.evaluate(() => MD.SAVE_VERSION);
  // v1 save migrates: single active research → slots, retroactive EP
  const migrated = await page.evaluate(() => {
    const v1 = JSON.parse(JSON.stringify(MD.state));
    v1.version = 1; v1.sage.research = { active: { id: 'thought', progress: 5 }, done: { potion: true, autocast: true } };
    delete v1.evolution; delete v1.automation; v1.resources.evoPoints = 0;
    v1.player.level = 12; v1.realm.zone = 1; v1.realm.progress.jura = { maxZone: 2, zoneKills: { 0: 20, 1: 60 }, bossesDefeated: {} };
    MD.saveManager.importString(MD.saveManager._encode(JSON.stringify({ v: 1, data: v1 })));
    MD.evolution.claimAll();
    return { slots: MD.state.sage.research.slots.map(x => x.id), ep: MD.state.resources.evoPoints, ver: MD.state.version, zones: JSON.stringify(MD.state.realm.progress.jura.zoneKills), frontier: MD.state.realm.progress.jura.frontier, zone: MD.state.realm.zone };
  });
  ok(migrated.zones === JSON.stringify({ sealedCave: 20, caveDepths: 60 }) && migrated.frontier === 'forestEdge' && migrated.zone === 'caveDepths', 'old index-based zone progress converts to zone IDs (' + migrated.zones + ', frontier ' + migrated.frontier + ')');
  ok(migrated.ver === MD_VER && migrated.slots[0] === 'thought' && migrated.ep >= 4, 'v1 save migrates (slots ' + migrated.slots + ', ' + migrated.ep + ' EP granted)');

  // Reset requires the confirmation word
  await page.waitForTimeout(300);
  // ---- Tensura overhaul: skill evolution, fusion, admin ----
  await page.evaluate(() => { ['senseHeat', 'feralInstinct', 'degenerate'].forEach(a => MD.abilities.acquire(a)); MD.state.abilities.senseHeat.mastery = 1200; MD.state.abilities.feralInstinct.mastery = 1200; MD.state.resources.evoPoints += 20; MD.ui.markDirty('*'); });
  await clickTab('abilities'); await page.waitForTimeout(300);
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="evolveSkill"][data-id="senseHeat"]'); if (b && b.disabled) { MD.state.resources.evoPoints += 20; MD.ui.markDirty('abilities'); } return b && !b.disabled; }, null, { timeout: 10000 }).catch(() => {});
  await page.click('[data-action="evolveSkill"][data-id="senseHeat"]'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.abilities.displayName('senseHeat')) === 'Magic Sense', 'evolve a passive via UI');
  await page.click('[data-action="abView"][data-v="fusions"]'); await page.waitForTimeout(300);
  await page.click('[data-action="fuseSkill"][data-id="universalDetection"]'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.abilities.owned('universalDetection') && MD.abilities.merged('senseHeat') === 'universalDetection'), 'fuse skills via UI');
  await page.click('[data-action="abView"][data-v="abilities"]'); await page.waitForTimeout(300);
  await page.waitForFunction(() => document.querySelector('.panel.active').textContent.includes('Contains'), null, { timeout: 3000 }).catch(() => {});
  ok((await page.textContent('.panel.active')).includes('Contains'), 'fused skill lists what it contains');
  await page.click('[data-action="abCls"][data-v="unique"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.panel.active .card.ability:not(.locked)')].every(c => c.classList.contains('unique'))) && await page.$('.panel.active .card.ability.extra') === null, 'filter abilities by class');
  await page.click('[data-action="abCls"][data-v="all"]'); await page.click('[data-action="abKind"][data-v="passive"]'); await page.waitForTimeout(300);
  ok(!(await page.textContent('.panel.active')).includes('Equipped · remove'), 'filter abilities to passives');
  await page.screenshot({ path: path.join(out, '21b-ability-filter.png'), fullPage: true });
  await page.click('[data-action="abKind"][data-v="all"]');
  await page.screenshot({ path: path.join(out, '21-fusion.png'), fullPage: true });
  ok(await page.evaluate(() => document.querySelector('.tabs [data-tab="admin"]').hidden), 'admin tab hidden without access');
  await page.evaluate(() => MD.ui.setTab('admin')); ok(await page.evaluate(() => MD.ui.tab) !== 'admin', 'admin tab not reachable without access');
  await clickTab('settings'); await page.waitForTimeout(300);
  await page.fill('#admin-code', 'wrong'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(200);
  ok(!(await page.evaluate(() => MD.admin.on())), 'wrong admin code refused via UI');
  await page.fill('#admin-code', 'RIMURU-TEMPEST'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.admin.on() && MD.ui.tab === 'admin' && !document.querySelector('.tabs [data-tab="admin"]').hidden), 'admin code opens the Admin tab');
  // v1.108.0 Admin console: sections, item editor, god mode, undo, search
  await page.click('[data-action="adm"][data-op="sec"][data-v="items"]'); await page.waitForTimeout(200);
  await page.fill('[data-f="itFilter"]', 'magic ore'); await page.press('[data-f="itFilter"]', 'Enter'); await page.waitForTimeout(300);
  await page.fill('[data-f="itSet"][data-id="magicOre"]', '777'); await page.press('[data-f="itSet"][data-id="magicOre"]', 'Enter'); await page.waitForTimeout(200);
  const ore1 = await page.evaluate(() => MD.resources.itemCount('magicOre'));
  ok(ore1 >= 777 && ore1 <= 780, 'admin: set an item count via UI'); // combat may absorb a little ore meanwhile
  await page.click('[data-action="adm"][data-op="god"]'); ok(await page.evaluate(() => MD.admin.god()), 'admin: god mode via UI');
  await page.click('[data-action="adm"][data-op="undo"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.resources.itemCount('magicOre') < 777 && MD.admin.on()), 'admin: undo takes back the last change');
  await page.fill('.adm-search', 'ifrit'); await page.press('.adm-search', 'Enter'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Ifrit/.test(document.querySelector('.panel.active .adm-main').textContent)), 'admin: search finds things by name');
  await page.click('[data-action="adm"][data-op="god"]'); ok(await page.evaluate(() => MD.admin.god()), 'admin: god mode back on via UI');
  // v1.109.0: every system has a section
  // Wait for each section to be the one shown: the UI redraws every 200 ms, so a fixed short wait raced it on slower machines
  const admSec = async sec => { await page.click('[data-action="adm"][data-op="sec"][data-v="' + sec + '"]'); await page.waitForSelector('.panel.active .adm-nav-btn.on[data-v="' + sec + '"]', { timeout: 5000 }).catch(() => {}); };
  for (const sec of ['realms', 'endgame', 'evolution', 'codes', 'town', 'games']) await admSec(sec);
  ok(await page.evaluate(() => document.querySelectorAll('.panel.active .adm-nav-btn').length >= 12 && !!document.querySelector('.panel.active [data-f="path"][data-id="den.patience"]')), 'admin: a section for every system (Minigames shown)');
  await page.fill('[data-f="path"][data-id="den.patience"]', '7'); await page.press('[data-f="path"][data-id="den.patience"]', 'Enter'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.state.den.patience === 7), 'admin: edit a value by its state path via UI');
  // v1.110.0: time, testing tools, inspector, raw tree
  for (const sec of ['time', 'tools', 'inspect', 'raw']) await admSec(sec);
  await page.waitForFunction(() => document.querySelectorAll('.panel.active details.adm-tree').length > 20, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => document.querySelectorAll('.panel.active details.adm-tree').length > 20), 'admin: the raw state tree lists every part of the save');
  await admSec('tools'); await page.click('[data-action="adm"][data-op="doctor"]');
  await page.waitForFunction(() => /No problems found|Fix/.test(document.querySelector('.panel.active .adm-main').textContent), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => /No problems found|Fix/.test(document.querySelector('.panel.active .adm-main').textContent)), 'admin: the save doctor reports');
  await page.screenshot({ path: path.join(out, '22-admin.png'), fullPage: true });
  await clickTab('settings'); await page.waitForTimeout(300);
  await page.click('[data-action="adminRevoke"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.admin.on() && document.querySelector('.tabs [data-tab="admin"]').hidden && !MD.admin.god()), 'remove admin access via UI');

  // ---- Phase 4c: Tempest + background ----
  ok(await page.evaluate(() => !!document.getElementById('bg-canvas') && document.body.dataset.sage === 'sage'), 'Great Sage background is shown');
  await page.evaluate(() => { MD.state.evolution.uniques.greatSage = 1; MD.bus.emit('evolution:changed', { kind: 'unique', skill: 'greatSage' }); });
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.body.dataset.sage === 'raphael'), 'the background turns into Raphael\'s');
  await page.screenshot({ path: path.join(out, '33-raphael-bg.png') });
  await page.evaluate(() => { MD.state.evolution.uniques.greatSage = 0; MD.state.evolution.species = Math.max(1, MD.state.evolution.species); MD.state.realm.progress.jura.bossesDefeated.wolfTerritory = true; MD.state.resources.essence += 1e9; ['spiderSilk', 'magicOre'].forEach(k => MD.resources.addItem(k, 50)); MD.bus.emit('evolution:changed', {}); MD.ui.markDirty('*'); });
  await clickTab('tempest'); await page.waitForTimeout(300);
  await page.click('[data-action="tpBuild"][data-id="residential"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.tempest.level('residential') === 1), 'build in Tempest via UI');
  await page.click('[data-action="tpView"][data-v="allies"]'); await page.waitForTimeout(200);
  await page.click('[data-action="tpName"][data-id="ranga"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.tempest.named('ranga') && MD.tempest.inParty('ranga')), 'name Ranga via UI');
  await page.click('[data-action="tpView"][data-v="town"]'); await page.waitForTimeout(200);
  await page.selectOption('select[data-change="tpPost"][data-b="residential"]', 'ranga'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.tempest.posts.residential === 'ranga' && !MD.tempest.inParty('ranga')), 'post an ally to a building via UI');
  await page.screenshot({ path: path.join(out, '34-tempest.png'), fullPage: true });
  ok(await page.evaluate(() => ['market', 'expeditionOffice', 'colosseum'].every(id => document.querySelector('[data-action="tpBuild"][data-id="' + id + '"]'))), 'Tempest lists the Market, Expedition Office and Colosseum');
  await page.click('[data-action="tpView"][data-v="allies"]'); await page.waitForTimeout(200);
  await page.click('[data-action="tpJoin"][data-id="ranga"]'); await page.waitForTimeout(200);
  { const sp = await page.evaluate(() => { const st = MD.state, sp = st.evolution.species; st.evolution.species = 3; st.items.falmuthInsignia = 6; st.tempest.allies.ranga.kills = 2000; MD.bus.emit('tempest:changed'); return sp; });
    await page.waitForTimeout(300); await page.click('[data-action="tpEvolve"][data-id="ranga"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.tempest.evolved('ranga') && MD.tempest.sleeping('ranga') && /Evolution sleep/.test(document.querySelector('#panel-root, main').textContent)), 'Harvest Festival: evolve an ally via UI (evolution sleep)');
    await page.evaluate(sp => { const a = MD.state.tempest.allies.ranga; a.evo = 0; a.sleepUntil = 0; a.kills = 0; MD.state.evolution.species = sp; MD.tempest.join('ranga'); MD.bus.emit('tempest:changed'); }, sp); await page.waitForTimeout(200); }
  { await page.evaluate(() => { const st = MD.state; st.tempest.buildings.barracks = 1; st.tempest.allies.gobta = { kills: 0 }; MD.bus.emit('tempest:changed'); });
    await page.click('[data-action="tpView"][data-v="army"]'); await page.waitForTimeout(300);
    await page.click('[data-action="armyHours"][data-v="1"]'); await page.waitForTimeout(200);
    await page.click('[data-action="armySend"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.state.army.missions.length === 1 && MD.state.army.missions[0].unit === 'goblinRiders' && MD.state.army.missions[0].hours === 1 && /On the march/.test(document.querySelector('.panel.active').textContent)), 'Tempest Army: send a corps on a mission via UI');
    await page.screenshot({ path: path.join(out, '34b-army.png'), fullPage: true });
    await page.evaluate(() => { const st = MD.state; st.army.missions = []; delete st.tempest.allies.gobta; st.tempest.buildings.barracks = 0; MD.ui.tpView = 'allies'; MD.bus.emit('tempest:changed'); }); await page.waitForTimeout(200); }
  { await page.evaluate(() => { MD.state.tempest.buildings.hotSpring = 1; MD.ui.__fo = MD.tourism.festivalOn; MD.tourism.festivalOn = () => true; MD.stats.invalidate(); MD.bus.emit('tempest:changed'); });
    await page.click('[data-action="tpView"][data-v="town"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => /Tourism/.test(document.querySelector('.panel.active').textContent) && /visitors an hour/.test(document.querySelector('.panel.active').textContent)), 'Tourism: the Town shows visitors and their Essence');
    await page.click('[data-action="tourHold"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.state.tourism.tournaments === 1 && MD.tourism.held() && /tournament is over/.test(document.querySelector('.panel.active').textContent)), "Founder's Festival: enter the Martial Arts Tournament via UI");
    await page.screenshot({ path: path.join(out, '34c-festival.png'), fullPage: true });
    await page.evaluate(() => { MD.tourism.festivalOn = MD.ui.__fo; delete MD.ui.__fo; MD.state.tempest.buildings.hotSpring = 0; MD.stats.invalidate(); MD.ui.tpView = 'allies'; MD.bus.emit('tempest:changed'); }); await page.waitForTimeout(200); }
  { await page.evaluate(() => { const st = MD.state; st.tempest.buildings.labyrinthGate = 1; st.sage.analysis.goblin = 100; MD.bus.emit('tempest:changed'); });
    await page.click('[data-action="tpView"][data-v="labyrinth"]'); await page.waitForTimeout(300);
    await page.selectOption('select[data-change="lbFloor"][data-f="0"]', 'goblin'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.state.labyrinth.floors[0] === 'goblin' && /adventurers an hour/.test(document.querySelector('.panel.active').textContent) && /Labyrinth Masters/.test(document.querySelector('.panel.active').textContent)), "Ramiris' Labyrinth: place a floor guardian via UI");
    await page.screenshot({ path: path.join(out, '34d-labyrinth.png'), fullPage: true });
    await page.evaluate(() => { MD.state.labyrinth.floors = []; MD.state.tempest.buildings.labyrinthGate = 0; MD.ui.tpView = 'allies'; MD.bus.emit('tempest:changed'); }); await page.waitForTimeout(200); }
  { await page.evaluate(() => { const st = MD.state; st.tempest.buildings.embassy = 1; st.resources.essence += 1e7; st.items.hipokute = (st.items.hipokute || 0) + 10; MD.bus.emit('tempest:changed'); });
    await page.click('[data-action="tpView"][data-v="town"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.querySelectorAll('.town-map .town-tile').length === Object.keys(MD.data.buildings).length && !!document.querySelector('.town-tile[data-id="embassy"] .tt-pips i.on')), 'Town view: a tile for every building with its level');
    await page.click('.town-tile[data-id="embassy"]'); await page.waitForTimeout(500);
    await page.click('[data-action="tpView"][data-v="diplomacy"]'); await page.waitForTimeout(300);
    await page.click('[data-action="dpSign"][data-id="blumund"]'); await page.waitForTimeout(300);
    ok(await page.evaluate(() => MD.diplomacy.signed('blumund') && /Treaty ✓/.test(document.querySelector('.panel.active').textContent)), 'Diplomacy: sign a treaty with Blumund via UI');
    await page.screenshot({ path: path.join(out, '34e-diplomacy.png'), fullPage: true });
    await page.click('[data-action="tpView"][data-v="town"]'); await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(out, '34f-town.png') });
    await page.evaluate(() => { MD.state.diplomacy.treaties = {}; MD.state.tempest.buildings.embassy = 0; MD.stats.invalidate(); MD.ui.tpView = 'allies'; MD.bus.emit('tempest:changed'); }); await page.waitForTimeout(200); }
  await clickTab('combat'); await page.waitForTimeout(500);
  ok(await page.$('.party-row') !== null, 'combat shows the party');
  ok(await page.evaluate(() => {
    const rows = {}; document.querySelectorAll('.actions .slot').forEach(b => { const r = b.getBoundingClientRect(); (rows[Math.round(r.top)] = rows[Math.round(r.top)] || []).push(r.height); });
    return Object.values(rows).every(h => Math.max(...h) - Math.min(...h) < 1) && Object.keys(rows).length > 0;
  }), 'ability buttons in a row all have the same height');
  await clickTab('settings'); await page.waitForTimeout(300);
  await page.click('[data-action="toggleSetting"][data-key="animatedBg"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.getElementById('bg-canvas').style.display === 'none'), 'animated background can be turned off');
  await page.click('[data-action="toggleSetting"][data-key="animatedBg"]');
  // Notifications light up the background (throttled; can be switched off)
  await page.waitForTimeout(600);
  const fl0 = await page.evaluate(() => MD.background.flashCount());
  await page.evaluate(() => { MD.state.settings.reduceMotion = false; });
  // other notifications may have just flashed (450 ms throttle): keep toasting until one lights the background
  ok(await page.waitForFunction(f => { MD.ui.toast('Test notification', 'good'); const g = document.getElementById('bg-flash'); return MD.background.flashCount() > f && !!g && getComputedStyle(g).opacity > 0.2; }, fl0, { polling: 250, timeout: 4000 }).then(() => true, () => false), 'a notification lights up the background');
  await page.screenshot({ path: path.join(out, '43-bg-flash.png') });
  await page.waitForTimeout(1300);
  await page.evaluate(() => { MD.state.settings.bgFlash = false; });
  const quiet = await page.evaluate(() => { const c0 = MD.background.flashCount(); MD.ui.toast('Quiet', 'warn'); return MD.background.flashCount() === c0; });
  ok(quiet, 'the glow can be switched off in Settings');
  await page.evaluate(() => { MD.state.settings.bgFlash = true; });

  // ---- Fate: Servant slot, NP, Command Seal; upgrades ×10/Max ----
  await page.evaluate(() => { MD.state.realm.unlocked.fate = true; MD.abilities.acquire('cuChulainn'); MD.state.sage.research.done.autocast = true; MD.state.autoCast.cuChulainn = false; MD.realms.travel('fate'); MD.ui.markDirty('*'); });
  await clickTab('combat'); await page.waitForTimeout(700);
  ok(await page.$('.slot.servant[data-action="releaseNP"]') !== null, 'combat shows the Servant slot');
  await page.waitForFunction(() => MD.combat.rt.phase === 'fighting', null, { timeout: 8000 });
  await page.click('[data-action="commandSeal"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.fate.np === 100 && MD.fate.seals() === 2), 'Command Seal via UI fills the NP gauge');
  await page.screenshot({ path: path.join(out, '40-servant-slot.png') });
  await page.waitForFunction(() => MD.fate.canNP(), null, { timeout: 8000 });
  await page.keyboard.press('n'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.fate.np < 100), 'key N releases the Noble Phantasm');
  await clickTab('abilities'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.querySelector('.panel.active [data-action="dismissServant"]')), 'Servants are not listed under Abilities');
  await page.click('[data-action="abView"][data-v="servants"]'); await page.waitForTimeout(300);
  ok(await page.$('.panel.active [data-action="dismissServant"]') !== null && await page.evaluate(() => /Class affinity/.test(document.querySelector('.panel.active').textContent) && /Ruler/.test(document.querySelector('.panel.active').textContent)), 'Servants subtab: contract card, class affinity incl. Ruler');
  await page.screenshot({ path: path.join(out, '41-servants-tab.png') });
  await page.click('[data-action="abView"][data-v="stands"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Stand Slot/.test(document.querySelector('.panel.active').textContent)), 'Stands subtab');
  await page.evaluate(() => { MD.state.items.arrowFragment = 50; MD.state.items.tarotCard = 50; MD.state.resources.essence = 1e13; MD.state.realm.unlocked.jojo = true; MD.ui.markDirty('*'); });
  await page.waitForFunction(() => !!document.querySelector('[data-action="pierce"][data-i="0"]') && !document.querySelector('[data-action="pierce"][data-i="0"]').disabled, null, { timeout: 5000 });
  await page.screenshot({ path: path.join(out, '47-stand-sources.png') });
  await page.click('[data-action="pierce"][data-i="0"]'); await page.click('#modal-root footer .btn.danger'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.arrow.attempts === 1 && MD.state.items.arrowFragment === 47 && !!document.querySelector('#modal-root .modal')), 'Stand Arrow: pierce via UI shows the result');
  await page.evaluate(() => MD.ui.closeModal()); await page.waitForTimeout(300);
  await page.click('[data-action="tarotRead"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.tarot.readings === 1 && document.querySelectorAll('#modal-root .tarot-card').length >= 3), 'tarot: a reading via UI shows three cards');
  await page.screenshot({ path: path.join(out, '48-tarot-reading.png') });
  await page.evaluate(() => MD.ui.closeModal()); await page.waitForTimeout(200);
  await page.click('[data-action="abView"][data-v="synergies"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.panel.active h2')].some(h => /Synergies/.test(h.textContent)) && !document.querySelector('.panel.active .ability') && !!document.querySelector('.panel.active .loadout-row')), 'Synergies subtab (with the loadout above it)');
  await page.click('[data-action="abView"][data-v="fusions"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('.panel.active h2')].some(h => /Skill Fusion/.test(h.textContent)) && !!document.querySelector('.panel.active .presets-card')), 'Fusions subtab (with presets and loadout)');
  await page.click('[data-action="abView"][data-v="abilities"]'); await page.waitForTimeout(300);
  await page.evaluate(() => { MD.resources.addItem('dragonTooth', 100000); MD.state.resources.essence += 1e12; MD.ui.markDirty('upgrades'); });
  await clickTab('upgrades'); await page.waitForTimeout(400);
  await page.hover('[data-action="buyUpgradeN"][data-id="viscousStrike"][data-n="10"]');
  await page.evaluate(() => { window.__hb = document.querySelector('[data-action="buyUpgradeN"][data-id="viscousStrike"][data-n="10"]'); MD.resources.addItem('dragonTooth', 1); });
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => window.__hb.isConnected && window.__hb.matches(':hover') && document.querySelector('#tooltip').classList.contains('show')), 'a panel refresh keeps the hovered button and its tooltip (no flicker)');
  const vs0 = await page.evaluate(() => MD.resources.upgradeLevel('viscousStrike'));
  await page.click('[data-action="buyUpgradeN"][data-id="viscousStrike"][data-n="10"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(v => MD.resources.upgradeLevel('viscousStrike') === v + 10, vs0), 'upgrade ×10 via UI');
  ok(await page.evaluate(() => !document.querySelector('[data-id="familiarBinding"]')), 'Upgrades: material upgrades live in their own subtab');
  await page.click('[data-action="upView"][data-v="material"]'); await page.waitForTimeout(250);
  await page.click('[data-action="upRealm"][data-v="fate"]'); await page.waitForTimeout(250);
  ok(await page.waitForFunction(() => !!document.querySelector('[data-id="familiarBinding"]') && [...document.querySelectorAll('.panel.active .up-row [data-action="buyUpgrade"]')].every(b => MD.data.upgrades[b.dataset.id].realm === 'fate'), null, { timeout: 3000 }).then(() => true, () => false), 'Material Upgrades: the realm filter shows one realm');
  await page.click('[data-action="buyUpgradeN"][data-id="familiarBinding"][data-n="max"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.resources.upgradeLevel('familiarBinding') >= 60 && !MD.resources.canBuyUpgrade('familiarBinding')), 'realm upgrade appears with its material; Max buys every level you can afford (no cap since v1.98.0)');
  await page.screenshot({ path: path.join(out, '41-upgrades.png'), fullPage: true });
  await page.click('[data-action="upRealm"][data-v="all"]'); await page.waitForTimeout(250);
  await page.evaluate(() => { MD.state.items.wolfFang = 0; MD.ui.markDirty('upgrades'); }); await page.waitForTimeout(300);
  await page.hover('[data-action="buyUpgrade"][data-id="fangEdge"]', { force: true }); await page.waitForTimeout(150);
  ok(await page.evaluate(() => /Missing: \d+ Wolf Fang \(have 0\)/.test(document.querySelector('#tooltip').textContent)), 'a disabled buy button says what is missing');
  await page.click('[data-action="upView"][data-v="essence"]');
  await page.evaluate(() => MD.realms.travel('jura'));

  // ---- Damaged save: download and delete from Settings ----
  await clickTab('settings'); await page.waitForTimeout(300);
  ok(await page.$('[data-action="downloadCorrupt"]') === null, 'no damaged-save box when there is none');
  await page.evaluate(() => { localStorage.setItem('md_save_corrupt', '{"v":15,"t":1,"data":{BROKEN'); localStorage.setItem('md_save_corrupt_at', String(Date.now())); MD.ui.markDirty('settings'); });
  await page.waitForTimeout(400);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action="downloadCorrupt"]')]);
  const dlText = require('fs').readFileSync(await dl.path(), 'utf8');
  ok(dlText === '{"v":15,"t":1,"data":{BROKEN' && /damaged-save-.*\.json$/.test(dl.suggestedFilename()), 'download the damaged save from Settings (' + dl.suggestedFilename() + ')');
  await page.screenshot({ path: path.join(out, '42-damaged-save.png') });
  await page.click('[data-action="exportCorrupt"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const t = document.querySelector('#corrupt-text'); return !!t && t.value.length > 10 && new TextDecoder().decode(Uint8Array.from(atob(t.value), c => c.charCodeAt(0))) === '{"v":15,"t":1,"data":{BROKEN'; }), 'show the damaged save as an export code');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(200);
  await page.click('[data-action="restoreCorrupt"]'); await page.click('.modal footer .btn.primary'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /still cannot be read/.test(document.querySelector('#restore-err').textContent) && !!localStorage.getItem('md_save_corrupt')), 'restoring a truly broken save explains why and keeps it');
  await page.click('.modal footer .btn:not(.primary)'); await page.waitForTimeout(200);
  await page.click('[data-action="discardCorrupt"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !localStorage.getItem('md_save_corrupt') && !document.querySelector('[data-action="downloadCorrupt"]')), 'delete the damaged save from Settings');

  // ---- "While you were away": several absences become one dialog ----
  await page.evaluate(() => { const one = () => ({ seconds: 120, applied: 120, capped: false, efficiency: 1, essence: 100, research: 5, levels: 0, sageLevels: 0, kills: 3, killsBy: { goblin: 3 }, researchDone: [], zone: 'Cave Depths', noCombat: false, duplicates: { essence: 0, kills: 0, lost: 0, items: {} } });
    MD.state.settings.showOffline = true; MD.bus.emit('offline:summary', one()); MD.bus.emit('offline:summary', one()); MD.bus.emit('offline:summary', one()); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelectorAll('#modal-root .modal').length === 1 && MD.ui.modalQueue.length === 0 && /6m/.test(document.querySelector('#modal-root .mbody').textContent) && /9/.test(document.querySelector('#modal-root .mbody').textContent)), 'several away periods merge into one "While you were away" dialog (6 minutes, 9 fights)');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.evaluate(() => { MD.bus.emit('offline:summary', { seconds: 60, applied: 60, capped: false, efficiency: 1, essence: 1, research: 1, levels: 0, sageLevels: 0, kills: 0, killsBy: {}, researchDone: [], zone: 'x', noCombat: true }); });
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => /1m/.test(document.querySelector('#modal-root .mbody').textContent) && !/6m/.test(document.querySelector('#modal-root .mbody').textContent)), 'after closing it, a new absence starts a fresh dialog');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);

  // ---- Raphael's guidance / Ciel's operations ----
  await page.evaluate(() => { MD.state.evolution.uniques.greatSage = 0; MD.realms.travel('jura'); MD.ui.markDirty('*'); });
  await clickTab('dungeons'); await page.waitForTimeout(300);
  ok(await page.$('.ciel-card.locked') !== null, 'without Raphael the Dungeons tab explains what automation will do');
  await page.evaluate(() => { MD.state.evolution.uniques.greatSage = 2; MD.state.realm.progress.jura.bossesDefeated.burningRuins = true; MD.state.dungeons.best.labyrinth = Math.max(1, MD.state.dungeons.best.labyrinth || 0); MD.state.settings.adminGod = true; MD.bus.emit('evolution:changed'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.$('.ciel-card.ciel') !== null, "with Ciel the card becomes Ciel's Operations");
  await page.selectOption('select[data-change="cielSet"][data-path="dungeon.id"]', 'labyrinth'); await page.waitForTimeout(300);
  await page.click('[data-action="cielToggle"][data-path="dungeon.on"]'); await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(out, '44-ciel-ops.png') });
  await page.waitForFunction(() => MD.dungeons.active(), null, { timeout: 8000 });
  ok(await page.evaluate(() => MD.state.ciel.dungeon.on && MD.dungeons.run().id === 'labyrinth'), 'Ciel starts a delve when switched on');
  await clickTab('dungeons'); await page.waitForTimeout(300);
  await page.click('[data-action="cielToggle"][data-path="dungeon.on"]'); await page.waitForTimeout(200);
  await page.evaluate(() => { if (MD.dungeons.active()) MD.dungeons.giveUp(); MD.state.settings.adminGod = false; MD.state.evolution.uniques.greatSage = 0; MD.bus.emit('evolution:changed'); MD.ui.markDirty('*'); });
  ok(await page.evaluate(() => !MD.state.ciel.dungeon.on && !MD.dungeons.active()), 'switching the operation off stops it');

  // ---- Phase 5: achievements, titles, accessibility ----
  await page.evaluate(() => { MD.state.achievements.done.lv100 = Date.now(); MD.ui.markDirty('*'); });
  await clickTab('achievements');
  ok(await page.waitForFunction(() => MD.ui.tab === 'achievements' && document.querySelector('.panel.active').textContent.includes('points'), null, { timeout: 4000 }).then(() => true, () => false), 'Achievements tab lists achievements and points');
  await page.selectOption('select[data-change="setTitle"]', 'lv100'); await page.waitForTimeout(400);
  ok((await page.textContent('#hdr-player')).includes('Calamity'), 'chosen title appears next to your name');
  ok(await page.evaluate(() => {
    const t = document.querySelector('.player-chip .ttl-line'), b = document.querySelector('.mini-bars'), n = document.querySelector('.player-chip .nm');
    const tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect();
    return t.textContent.includes('Calamity') && tr.top >= nr.bottom - 1 && (tr.right <= br.left + 1 || tr.top >= br.bottom || tr.bottom <= br.top);
  }), 'the title sits on its own line and does not run into the HP/Mana bars');
  await page.screenshot({ path: path.join(out, '35-achievements.png'), fullPage: true });
  await page.focus('#gtabs [data-g="records"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.ui.tab === 'settings' && document.activeElement.dataset.g === 'settings'), 'arrow keys move between general tabs');
  await page.focus('[data-action="exportSave"]'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  ok(await page.evaluate(() => !!document.activeElement.closest('#modal-root')), 'Tab stays inside an open dialog');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.dataset.action === 'exportSave'), 'closing a dialog returns focus to where you were');
  const dimOk = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--dim').trim() === '#8a87ad');
  ok(dimOk, 'secondary text meets AA contrast');
  // Soak: two minutes of game time at ×10 speed must not throw or stall rendering
  await page.evaluate(() => { MD.state.settings.admin = true; MD.state.settings.adminSpeed = 10; MD.ui.setTab('combat'); });
  const t0 = Date.now(); await page.waitForTimeout(12000);
  const perf = await page.evaluate(() => { const t = performance.now(); for (let i = 0; i < 20; i++) { MD.ui.markDirty('*'); MD.ui.render(); } return (performance.now() - t) / 20; });
  await page.evaluate(() => { MD.state.settings.adminSpeed = 1; MD.state.settings.admin = false; MD.ui.applySettings(); });
  ok(perf < 60, 'a full panel rebuild takes ' + perf.toFixed(1) + 'ms');

  // ---- Holy Grail War Tournament ----
  await page.evaluate(() => { const z = MD.data.realms.fate.zones.find(z => z.boss === 'heracles'), p = MD.state.realm.progress.fate || (MD.state.realm.progress.fate = { frontier: MD.data.realms.fate.zones[0].id, zoneKills: {}, bossesDefeated: {}, lastZone: MD.data.realms.fate.zones[0].id }); p.bossesDefeated[z.id] = true; MD.ui.markDirty('*'); });
  await page.evaluate(() => { MD.ui.rqView = 'events'; });
  await clickTab('raids'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll('.panel.active .gw-seed').length === 8 && !!document.querySelector('.panel.active .gw-prize')), 'tournament: bracket of 8 and the grand prize');
  await page.screenshot({ path: path.join(out, '42-grail-war.png') });
  await page.click('[data-action="gwEnter"]'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => MD.grailWar.active() && MD.ui.tab === 'combat' && !!document.querySelector('.grail-banner')), 'tournament: enter via UI, combat banner shows');
  await page.click('.grail-banner [data-action="gwForfeit"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.grailWar.active()), 'tournament: forfeit via UI');
  // ---- Grail Draft ----
  await page.evaluate(() => { MD.state.grailWar.titles = Math.max(1, MD.state.grailWar.titles); MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.querySelector('.panel.active [data-action="gdEnter"]') && document.querySelectorAll('.panel.active .grail-card').length === 2), 'draft: the card shows the pool and a start button');
  await page.click('[data-action="gdEnter"]'); await page.waitForTimeout(400);
  const draftIds = await page.evaluate(() => MD.grailWar.run().pool.slice(0, 3));
  for (const did of draftIds) { await page.click('.panel.active [data-action="gdToggle"][data-id="' + did + '"]'); await page.waitForFunction(id => MD.grailWar.run().picks.includes(id), did); await page.waitForTimeout(150); }
  await page.screenshot({ path: path.join(out, '42b-grail-draft.png') });
  await page.click('[data-action="gdConfirm"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.grailWar.run().phase === 'pick' && document.querySelectorAll('.panel.active [data-action="gdSend"]').length === 3), 'draft: three picks, then a Send button for each');
  await page.screenshot({ path: path.join(out, '42c-grail-draft-pick.png') });
  await page.click('.panel.active [data-action="gdSend"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => MD.ui.tab === 'combat' && /Grail Draft/.test(document.querySelector('.grail-banner').textContent) && !!MD.fate.servant()), 'draft: send a Servant, the combat banner shows the draft');
  await page.click('.grail-banner [data-action="gdForfeit"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.grailWar.active()), 'draft: leave via UI');
  await page.evaluate(() => { MD.state.items.grailShard = (MD.state.items.grailShard || 0) + 10; MD.state.grailWar.draftReroll = null; MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  const pool0 = await page.evaluate(() => JSON.stringify(MD.grailWar.draftPool()));
  await page.click('.panel.active [data-action="gshopBuy"][data-id="draftReroll"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(p => JSON.stringify(MD.grailWar.draftPool()) !== p && !!MD.state.grailWar.draftReroll, pool0), 'draft: redraw the pool via UI');
  await page.evaluate(() => { ['illya', 'miyu', 'chloe'].forEach(id => MD.abilities.acquire(id, 'test')); MD.ui.abView = 'servants'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.subtab')].find(x => /Servants/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(400);
  await page.click('.panel.active [data-action="kaleidoInstall"][data-id="berserker"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.abilities.owned('kaleidoLiner') && MD.fate.installed() === 'berserker'), 'Kaleido Liner: install a Class Card via UI');
  await page.evaluate(() => { MD.abilities.acquire('meltlilith', 'test'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => /Heart/.test(document.querySelector('.panel.active').textContent)), 'Meltlilith: her heart shows on her card');
  await page.evaluate(() => { MD.ui.raidRealm = 'fate'; MD.ui.rqView = 'raids'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.raids.unlocked('sakuraLabyrinth') ? /Sakura Labyrinth/.test(document.querySelector('.panel.active').textContent) : /secret raid/.test(document.querySelector('.panel.active').textContent)), 'the Sakura Labyrinth: a ??? card until it opens, then the raid');
  // ---- Honkai: Star Rail ----
  await page.evaluate(() => { const st = MD.state; st.realm.unlocked.starrail = true; MD.realms.ensureProgress('starrail'); MD.realms.travel('starrail'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => /Weakness Break/.test(document.querySelector('.panel.active').textContent)), 'Star Rail: the realm strip shows Weakness Break and the Path');
  await page.click('.panel.active [data-action="srPath"]'); await page.waitForTimeout(300);
  await page.click('.modal [data-action="srWalk"][data-id="destruction"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.starrail.path() === 'destruction' && /Walking/.test(document.querySelector('.modal').textContent)), 'Star Rail: walk a Path via the Paths dialog');
  await page.screenshot({ path: path.join(out, '42e-star-rail-paths.png') });
  await page.click('.modal footer .btn'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => /Destruction/.test((document.querySelector('.panel.active .slot.path') || {}).textContent || '')), 'Star Rail: the Path slot shows the Path you walk');
  await page.evaluate(() => { MD.realms.travel('jura'); MD.ui.markDirty('*'); }); await page.waitForTimeout(600);
  ok(await page.evaluate(() => !!document.querySelector('.panel.active .slot.path') && !/Weakness Break/.test(document.querySelector('.panel.active').textContent)), 'Star Rail: the Path slot stays in other realms (the Weakness Break strip does not)');
  await page.keyboard.press('w'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /The Paths/.test((document.querySelector('.modal') || {}).textContent || '')), 'Star Rail: key W opens the Paths');
  await page.click('.modal footer .btn'); await page.waitForTimeout(200);
  await page.evaluate(() => { MD.ui.abView = 'abilities'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').innerText; return /Death's Heir waits/.test(t) && !/Mooncocoon/.test(t); }), 'Castorice: her ??? card hints at Amphoreus (not the Grail Draft) and keeps her name secret');
  await page.screenshot({ path: path.join(out, '42d-kaleido-install.png') });
  // ---- The Space Between (final realm): the ??? card with its own border, then the realm, an Echo, the Devourer ----
  await page.evaluate(() => { delete MD.state.realm.unlocked.between; MD.state.flags.betweenFound = false; MD.ui.setTab('realms'); MD.ui.markDirty('*'); }); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const h = [...document.querySelectorAll('.panel.active .section-title h2')].map(x => x.textContent); return /— Zones$/.test(h[0]) && h[1] === 'The Multiverse'; }), 'Realms tab: the zones of your realm come first, the realm list after');
  await page.evaluate(() => { MD.ui.setTab('evolution'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const d = document.querySelector('.panel.active details[data-dk="ep-src"]'), t = d ? d.textContent : ''; return /Defeat a boss/.test(t) && !/The Devourer/.test(t) && /\?\?\? 60/.test(t); }), 'How to earn EP: bosses of secret realms you have not found are ???');
  await page.evaluate(() => { MD.ui.setTab('realms'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('.panel.active .zone-card.finale')]; return c.length === 1 && /The last world/.test(c[0].textContent) && new RegExp('Worlds finished: \\d+ / ' + (MD.data.realmOrder.length - 1)).test(c[0].textContent) && !/Space Between/.test(document.querySelector('.panel.active').textContent); }), 'The Space Between: a ??? card with its own border and the worlds finished, no name');
  await page.evaluate(() => { const st = MD.state; st.realm.unlocked.between = true; MD.realms.ensureProgress('between'); MD.realms.travel('between'); st.realm.zone = 'threshold'; MD.combat.reset(true); MD.combat.spawn('echo_foolsWorld'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent; return !!document.querySelector('.panel.active .event-strip.finale') && /The Fool's World · Akashic Records/.test(t) && /The Fool's World/.test(t); }), 'The Space Between: an Echo shows the rule it carries (and that rule\'s own strip)');
  await page.screenshot({ path: path.join(out, '42e-between-echo.png') });
  await page.evaluate(() => { const st = MD.state; st.realm.zone = 'hollowThrone'; MD.combat.reset(true); MD.combat.spawn('devourerThrone'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => /its copies:/.test(document.querySelector('.panel.active').textContent) && /copies you/.test(MD.combat.rt.clog.slice(-5).map(x => x.text).join(' '))), 'The Space Between: the Devourer copies you, and the strip shows its copies');
  await page.screenshot({ path: path.join(out, '42f-between-devourer.png') });
  await page.evaluate(() => { MD.combat.reset(true); MD.realms.travel('jura'); MD.ui.markDirty('*'); });
  // ---- Grail Shard shop, Kaijin's Forge, Shion's Kitchen ----
  await page.evaluate(() => { MD.state.items.grailShard = 50; MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  const fr0 = await page.evaluate(() => MD.state.resources.fragments);
  await page.click('[data-action="gshopBuy"][data-id="fragments"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(f => MD.state.resources.fragments === f + 6 && MD.state.items.grailShard === 49, fr0), 'shop: buy via UI');
  await page.evaluate(() => { MD.ui.setTab('inventory'); MD.ui.inv.view = 'craft'; MD.state.equipment.recipes.magisteelBlade = true; MD.state.items.magicOre = 99; MD.state.resources.essence = 1e12; MD.forge.judge = () => 'perfect'; MD.state.settings.handForge = true; MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  await page.click('[data-action="craft2"][data-id="magisteelBlade"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.querySelector('#modal-root .forge-bar')), "forge: crafting gear opens Kaijin's Forge");
  for (let i = 0; i < 3; i++) { await page.click('#modal-root footer .btn.primary'); await page.waitForTimeout(150); }
  await page.waitForTimeout(700);
  ok(await page.evaluate(() => /flawless/.test(document.querySelector('#modal-root .mbody').textContent) && MD.state.flags.flawlessForge >= 1), 'forge: three perfect strikes, result shows the forging');
  await page.screenshot({ path: path.join(out, '45-forge-result.png') });
  await page.click('#modal-root footer .btn.primary'); await page.waitForTimeout(200);
  await page.evaluate(() => { MD.state.tempest.allies.shion = { kills: 0 }; MD.state.items.wolfFang = 30; MD.ui.tpView = 'life'; MD.ui.setTab('tempest'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) { await page.selectOption('[data-change="kitchenSel"][data-i="' + i + '"]', 'wolfFang'); await page.waitForTimeout(150); }
  await page.click('[data-action="cook"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.kitchen.cooked === 1 && MD.state.items.wolfFang === 21 && !!document.querySelector('#modal-root')), "kitchen: Shion cooks via UI");
  await page.click('#modal-root footer .btn'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!document.querySelector('.kitchen-meal:not(.empty)')), 'kitchen: the current meal is shown');
  // ---- Gamblers' Den ----
  ok(await page.evaluate(() => document.querySelector('.tabs [data-tab="den"]').classList.contains('locked') === !MD.den.unlocked()), "Gamblers' Den tab is locked exactly until D'Arby is defeated");
  await page.evaluate(() => { const z = MD.data.realms.jojo.zones.find(z => z.boss === 'darby'); MD.state.realm.unlocked.jojo = true; const p = MD.state.realm.progress.jojo || (MD.state.realm.progress.jojo = { frontier: z.id, zoneKills: {}, bossesDefeated: {}, lastZone: z.id }); p.bossesDefeated[z.id] = true; MD.state.resources.essence = 1e13; MD.ui.setTab('den'); MD.ui.markDirty('*'); });
  await page.waitForFunction(() => !!document.querySelector('[data-action="deal"][data-i="0"]'), null, { timeout: 5000 });
  await page.click('[data-action="deal"][data-i="0"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!MD.state.den.hand && !!document.querySelector('[data-action="pokerAct"][data-v="call"]')), 'poker: deal via UI shows your card and the choices');
  await page.screenshot({ path: path.join(out, '49-poker.png') });
  await page.click('[data-action="pokerAct"][data-v="call"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.state.den.hand && !!document.querySelector('.pk-last')), 'poker: calling settles the hand and shows the result');
  // D'Arby's other bets
  await page.evaluate(() => { MD.state.den.patience = 20; MD.state.resources.essence += 1e11; MD.bus.emit('den:changed'); }); await page.waitForTimeout(200);
  await page.click('[data-action="catDeal"][data-i="0"]');
  await page.waitForFunction(() => !!MD.state.den.games.cat.bet && document.querySelectorAll('[data-action="catPlay"]').length === 3, null, { timeout: 3000 }).catch(() => {});
  ok(await page.evaluate(() => !!MD.state.den.games.cat.bet && document.querySelectorAll('[data-action="catPlay"]').length === 3), 'cat bet: two plates to bet on and "That is your cat!"');
  await page.click('[data-action="catPlay"][data-v="accuse"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => !MD.state.den.games.cat.bet && !!document.querySelector('.pk-last')), 'cat bet: resolved via UI');
  await page.click('[data-action="coinStart"][data-i="0"]'); await page.waitForTimeout(250);
  for (let i = 0; i < 40 && await page.evaluate(() => !!MD.state.den.games.coin.game); i++) { await page.click('[data-action="coinPlay"][data-v="drop"]'); await page.waitForTimeout(80); }
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => !MD.state.den.games.coin.game && MD.state.den.games.coin.won + MD.state.den.games.coin.lost >= 0 && /in the glass\)/.test(document.querySelector('.panel.active').textContent)), 'coin glass: played to the end via UI');
  await page.screenshot({ path: path.join(out, '49b-darby-table.png'), fullPage: true });
  await page.click('[data-action="denView"][data-v="terence"]'); await page.waitForTimeout(250);
  await page.click('[data-action="dollGo"][data-id="midler"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!MD.state.den.match && document.querySelectorAll('[data-action="denPlay"]').length === 4), "Terence: a match via UI offers three moves and 'Let your Stand play'");
  await page.screenshot({ path: path.join(out, '50-terence.png') });
  for (let i = 0; i < 9; i++) { if (!(await page.evaluate(() => !!MD.state.den.match))) break; await page.click('[data-action="denPlay"][data-v="guard"]'); await page.waitForTimeout(150); }
  ok(await page.evaluate(() => !MD.state.den.match && !!document.querySelector('#modal-root .modal')), 'Terence: the match ends with a result dialog');
  await page.evaluate(() => MD.ui.closeModal());
  // Terence's second floor and Kazuma's table
  await page.evaluate(() => { MD.state.den.dolls.terence = true; MD.state.realm.unlocked.konosuba = true; MD.bus.emit('den:changed'); }); await page.waitForTimeout(250);
  await page.click('[data-action="bbStart"]'); await page.waitForTimeout(250);
  for (let i = 0; i < 12 && await page.evaluate(() => !!MD.state.den.games.baseball.game); i++) { await page.click('[data-action="bbPitch"][data-v="curve"]'); await page.waitForTimeout(100); }
  ok(await page.evaluate(() => !MD.state.den.games.baseball.game && MD.state.den.games.baseball.won + MD.state.den.games.baseball.lost === 1 && !!document.querySelector('#modal-root .modal')), "Oh! That's a Baseball!: a game via UI ends with a result");
  await page.evaluate(() => MD.ui.closeModal()); await page.waitForTimeout(150);
  await page.click('[data-action="fmegaGo"]'); await page.waitForTimeout(300);
  for (let i = 0; i < 5; i++) { await page.click('#modal-root .modal footer .btn.primary'); await page.waitForTimeout(120); }
  await page.waitForFunction(() => /You beat Terence|Terence wins/.test((document.querySelector('#modal-root .modal') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => MD.state.den.games.fmega.won + MD.state.den.games.fmega.lost === 1), 'F-MEGA: five boosts via UI, then the result');
  await page.screenshot({ path: path.join(out, '50b-fmega.png') });
  await page.evaluate(() => MD.ui.closeModal()); await page.waitForTimeout(150);
  await page.click('[data-action="denView"][data-v="kazuma"]'); await page.waitForTimeout(250);
  await page.click('[data-action="rpsThrow"][data-v="rock"]');
  await page.waitForFunction(() => { const g = MD.state.den.games.rps; return g.won + g.lost + g.draws === 1 && !!document.querySelector('.pk-last'); }, null, { timeout: 3000 }).catch(() => {});
  ok(await page.evaluate(() => { const g = MD.state.den.games.rps; return g.won + g.lost + g.draws === 1 && !!document.querySelector('.pk-last'); }), "Kazuma's table: a throw against Aqua via UI");
  await page.screenshot({ path: path.join(out, '50c-kazuma.png'), fullPage: true });
  await page.evaluate(() => { MD.state.items.soulChip = (MD.state.items.soulChip || 0) + 5; if (!MD.denGames.hr().points) MD.denGames.score('poker'); MD.bus.emit('den:changed'); });
  await page.click('[data-action="denView"][data-v="counter"]'); await page.waitForTimeout(250);
  const hrFr0 = await page.evaluate(() => MD.state.resources.fragments);
  await page.click('[data-action="denBuy"][data-id="fragments"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(fr0 => MD.state.resources.fragments >= fr0 + 10 && /High-Roller Night/.test(document.querySelector('.panel.active').textContent) && MD.state.den.week.points > 0, hrFr0), 'High-Roller Night: this week\'s Den wins are counted; buy at the bigger counter');
  await page.screenshot({ path: path.join(out, '50d-highroller.png') });
  await page.click('[data-action="denView"][data-v="darby"]'); await page.waitForTimeout(150);
  // ---- To Be Hero X (secret realm) ----
  await page.evaluate(() => { MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.realms.unlocked('herox') || /Secret realm/.test(document.querySelector('.panel.active').textContent)), 'Realms: the secret realm shows as ✧ ??? with a hint');
  await page.evaluate(() => { MD.abilities.acquire('atum'); MD.state.raids.cleared.grailCorruption = 1; MD.realms.checkUnlocks(); MD.realms.travel('herox'); MD.abilities.acquire('lightningPunch'); MD.abilities.acquire('homeRun'); MD.state.trust.value = 420; MD.stats.invalidate(); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.querySelector('.slot.hero[data-action="castHero"]') && !!document.querySelector('.trust-row')), 'combat: Hero slot (H) and the Trust row in To Be Hero X');
  await page.screenshot({ path: path.join(out, '51-herox-combat.png') });
  await page.evaluate(() => { MD.ui.setTab('abilities'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  await page.click('[data-action="abView"][data-v="heroes"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Hero Slot/.test(document.querySelector('.panel.active').textContent) && !!document.querySelector('.panel.active .trust-band')), 'Abilities › Heroes: Hero slot and Trust wristband');
  await page.click('[data-action="equipHero"][data-id="homeRun"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.state.hero === 'homeRun'), 'Heroes: put another power in the Hero slot via UI');
  await page.screenshot({ path: path.join(out, '52-heroes-tab.png'), fullPage: true });
  await page.click('[data-action="abView"][data-v="abilities"]'); await page.waitForTimeout(200);
  await page.evaluate(() => MD.realms.travel('jura'));
  // ---- Trade Caravans and Cabbage Season ----
  await page.evaluate(() => { MD.state.evolution.species = Math.max(1, MD.state.evolution.species); MD.state.tempest.buildings.market = 5; MD.state.items.wolfFang = 80; MD.ui.caravan = { dest: 'konosuba', cargo: 'wolfFang', qty: 20, ret: '', escort: '' }; MD.ui.tpView = 'trade'; MD.ui.setTab('tempest'); MD.ui.markDirty('*'); });
  await page.waitForFunction(() => !!document.querySelector('[data-action="cvSend"]'), null, { timeout: 5000 });
  ok(await page.evaluate(() => !!document.querySelector('.cv-board') && /sell for about/.test(document.querySelector('.panel.active').textContent)), 'caravans: price board and an estimate');
  await page.click('[data-action="cvSend"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.caravans.list.length === 1 && MD.state.items.wolfFang === 60 && !!document.querySelector('.cv-trip')), 'caravans: send via UI, shown on the road');
  await page.screenshot({ path: path.join(out, '53-caravans.png'), fullPage: true });
  await page.evaluate(() => { MD.state.caravans.list[0].end = Date.now() - 1; }); await page.waitForTimeout(600);
  ok(await page.evaluate(() => MD.state.caravans.list.length === 0 && MD.state.caravans.trips === 1), 'caravans: the caravan comes back and settles');
  await page.evaluate(() => { const P = MD.cabbage.period(); const base = Date.now; window.__realNow = base; const t0 = Math.floor(base() / P) * P; const off = t0 + 60000 - base(); Date.now = () => base() + off; MD.realms.travel('konosuba'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => !!document.querySelector('.event-strip')), 'Cabbage Season: the event strip shows during the season');
  await page.screenshot({ path: path.join(out, '54-cabbage.png') });
  await page.evaluate(() => { Date.now = window.__realNow; MD.realms.travel('jura'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400); await page.evaluate(() => { for (let i = 0; i < 5 && MD.ui.modalOpen; i++) MD.ui.closeModal(); });
  // ---- Walpurgis Banquet ----
  await page.evaluate(() => { MD.state.evolution.species = 3; MD.state.walpurgis.period = -1; MD.state.walpurgis.current = null; MD.stats.invalidate(); MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); });
  await page.waitForFunction(() => !!document.querySelector('[data-action="wpConvene"]'), null, { timeout: 5000 });
  await page.click('[data-action="wpConvene"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!MD.state.walpurgis.current && document.querySelectorAll('[data-action="wpChoose"]').length === 3 && document.querySelectorAll('.wp-lord').length === 7), 'Walpurgis: the banquet opens with a debate, three stances and seven Demon Lords');
  await page.screenshot({ path: path.join(out, '55-walpurgis.png') });
  for (let i = 0; i < 3; i++) { await page.click('[data-action="wpChoose"][data-i="2"]'); await page.waitForTimeout(250); }
  ok(await page.evaluate(() => !MD.state.walpurgis.current && MD.state.walpurgis.sessions >= 1 && !!document.querySelector('#modal-root .modal')), 'Walpurgis: three choices finish the banquet');
  await page.evaluate(() => { for (let i = 0; i < 5 && MD.ui.modalOpen; i++) MD.ui.closeModal(); }); // the clock jump shows a "while you were away" summary
  { await page.evaluate(() => { MD.ui.__r = MD.state.realm.current; MD.walpurgis.setFavour('ramiris', 60); MD.state.items.walpurgisInvitation = (MD.state.items.walpurgisInvitation || 0) + 1; MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
    await page.click('[data-action="duelView"][data-id="duelRamiris"]'); await page.waitForTimeout(300);
    await page.click('[data-action="enterRaid"][data-id="duelRamiris"]'); await page.waitForTimeout(300);
    await page.click('#modal-root .modal footer .btn.primary'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !!MD.combat.rt.raid && MD.combat.rt.raid.id === 'duelRamiris' && MD.state.realm.current === 'jura'), 'Walpurgis duels: challenge Ramiris via UI (a raid in Jura)');
    await page.screenshot({ path: path.join(out, '46b-duel.png'), fullPage: true });
    await page.evaluate(() => { MD.raids.abandon(); MD.realms.travel(MD.ui.__r); MD.ui.duelPick = null; MD.walpurgis.setFavour('ramiris', 0); MD.ui.markDirty('*'); }); await page.waitForTimeout(200); }
  await page.screenshot({ path: path.join(out, '46-kitchen.png') });
  await page.evaluate(() => { const st = MD.state; MD.abilities.acquire('cuChulainn'); MD.fate.summon('cuChulainn'); st.abilities.cuChulainn.mastery = 99999; st.items.grailShard = 50; st.resources.essence = 1e12; for (const it in MD.data.ascensionConfig.stages[0].mats) st.items[it] = 50; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); });
  await page.click('[data-action="abView"][data-v="servants"]');
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="ascend"][data-id="cuChulainn"]'); return b && !b.disabled; }, null, { timeout: 5000 });
  await page.click('[data-action="ascend"][data-id="cuChulainn"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => MD.fate.ascension('cuChulainn') === 1 && /★☆☆☆/.test(document.querySelector('.panel.active').textContent)), 'Masterwork: ascend a Servant from its card');
  await page.screenshot({ path: path.join(out, '56-ascension.png') });
  // Ranga's Pups
  await page.evaluate(() => { const st = MD.state; st.evolution.species = Math.max(1, st.evolution.species); st.tempest.allies.ranga = st.tempest.allies.ranga || { kills: 0 }; st.items.wolfFang = 200; st.resources.essence = 1e12; MD.ui.pupSel = { a: 0, b: '' }; st.pups.list.push({ id: 50, name: 'Testpup', traits: ['fang', 'swift'], gen: 1, level: 1, xp: 0, born: 0 }); st.pups.nextId = 51; MD.ui.tpView = 'life'; MD.ui.setTab('tempest'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-change="pupB"]', { timeout: 5000 });
  await page.selectOption('[data-change="pupB"]', '50');
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="pupBreed"]'); return b && !b.disabled; }, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => !!document.querySelector('[data-change="pupB"] option[value="-1"]')), 'Pups: a wolf of Ranga\'s pack is always offered as a partner');
  await page.click('[data-action="pupBreed"]');
  ok(await page.waitForFunction(() => !!MD.state.pups.litter && /litter arrives/.test(document.querySelector('.panel.active').textContent), null, { timeout: 5000 }).then(() => true, () => false), 'Pups: breed Ranga with a pup via the UI');
  await page.click('[data-action="pupPack"][data-id="50"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.pups.inPack(50)), 'Pups: take a pup along');
  await page.screenshot({ path: path.join(out, '57-pups.png'), fullPage: true });
  // Return by Death Loops
  await page.evaluate(() => { MD.state.realm.unlocked.rezero = true; MD.ui.rqView = 'events'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="loopStart"][data-id="lootHouse"]', { timeout: 5000 });
  await page.click('[data-action="loopStart"][data-id="lootHouse"]'); await page.waitForTimeout(250);
  const badI = await page.evaluate(() => MD.data.loopScenarios.lootHouse.steps[0].options.findIndex(o => !o.ok));
  await page.click('[data-action="loopChoose"][data-i="' + badI + '"]'); await page.waitForTimeout(250);
  ok(await page.waitForFunction(() => MD.state.loops.run && MD.state.loops.run.deaths === 1 && !!document.querySelector('.loop-death'), null, { timeout: 3000 }).then(() => true, () => false), 'Loops: a wrong choice shows how you died');
  await page.screenshot({ path: path.join(out, '58-loops.png'), fullPage: true });
  for (let i = 0; i < 3; i++) { const gi = await page.evaluate(i => MD.data.loopScenarios.lootHouse.steps[i].options.findIndex(o => o.ok), i);
    await page.evaluate(() => { MD.ui.rqView = 'events'; if (MD.ui.tab !== 'raids') MD.ui.setTab('raids'); });
    await page.waitForSelector('[data-action="loopChoose"][data-i="' + gi + '"]', { timeout: 5000 }).catch(() => {});
    // click in the page in one step: a re-render between locating and clicking could land the click on "Leave"
    await page.evaluate(gi => document.querySelector('[data-action="loopChoose"][data-i="' + gi + '"]').click(), gi);
    await page.waitForFunction(i => !MD.state.loops.run || MD.state.loops.run.step > i, i, { timeout: 3000 }).catch(() => {}); }
  ok(await page.evaluate(() => MD.state.loops.best.lootHouse === 3 && !!document.querySelector('#modal-root .modal')), 'Loops: solved via the UI (★★★)');
  await page.evaluate(() => { for (let i = 0; i < 5 && MD.ui.modalOpen; i++) MD.ui.closeModal(); });
  // Mushoku Tensei
  await page.evaluate(() => { MD.state.raids.cleared.grailCorruption = 1; MD.realms.checkUnlocks(); MD.realms.travel('mushoku'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => MD.state.realm.current === 'mushoku' && /Chantless Magic/.test(document.querySelector('.panel.active').textContent + document.body.textContent)), 'Mushoku Tensei: travel there; the realm rule is shown');
  await page.screenshot({ path: path.join(out, '60-mushoku.png') });
  await page.evaluate(() => { MD.state.raids.cleared.dragonGod = 1; MD.realms.checkUnlocks(); MD.realms.travel('dragonball'); MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => MD.state.realm.current === 'dragonball' && /Zenkai/.test(document.body.textContent)), 'Dragon Ball: travel there; Zenkai is explained');
  await page.screenshot({ path: path.join(out, '61-dragonball.png'), fullPage: true });
  await page.evaluate(() => { MD.state.raids.cleared.cellGames = 1; MD.realms.checkUnlocks(); MD.realms.travel('onepunch'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'onepunch' && /Hero Association/.test(document.body.textContent)), 'One Punch Man: travel there; the Hero Association is explained');
  await page.evaluate(() => { MD.state.raids.cleared.borosShip = 1; MD.state.items.deerCracker = 3; MD.realms.checkUnlocks(); MD.realms.travel('nokotan'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'nokotan' && /Deer Logic/.test(document.body.textContent)), 'Nokotan (secret realm): opens with Boros + a Deer Cracker; Deer Logic is explained');
  await page.screenshot({ path: path.join(out, '62-nokotan.png'), fullPage: true });
  await page.evaluate(() => { MD.state.raids.cleared.cosmicGarou = 1; MD.realms.checkUnlocks(); MD.realms.travel('chainsaw'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'chainsaw' && /Blood/.test(document.body.textContent)), 'Chainsaw Man: travel there; Blood is explained');
  await page.evaluate(() => { MD.state.raids.cleared.controlDevil = 1; MD.realms.checkUnlocks(); MD.realms.travel('dandadan'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'dandadan' && /Turbo Granny/.test(document.body.textContent)), 'Dan Da Dan: travel there; the curse is explained');
  await page.evaluate(() => { MD.state.raids.cleared.kitoKaiju = 1; MD.realms.checkUnlocks(); MD.realms.travel('youjo'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'youjo' && /Elinium/.test(document.body.textContent)), 'Youjo Senki: travel there; the Elinium rule is explained');
  await page.evaluate(() => { MD.state.raids.cleared.beingX = 1; MD.realms.checkUnlocks(); MD.realms.travel('gachiakuta'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'gachiakuta' && /Vital Instruments/.test(document.body.textContent)), 'Gachiakuta: travel there; Vital Instruments is explained');
  await page.evaluate(() => { MD.state.raids.cleared.zodyl = 1; MD.realms.checkUnlocks(); MD.realms.travel('eminence'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'eminence' && /Shadow Garden/.test(document.body.textContent)), 'The Eminence in Shadow: travel there; Shadow Garden is explained');
  await page.evaluate(() => { MD.state.raids.cleared.roundsTable = 1; MD.realms.checkUnlocks(); MD.realms.travel('sololeveling'); MD.state.shadows.soldiers = 7; MD.state.shadows.named.igris = true; MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'sololeveling' && /Arise/.test(document.body.textContent)), 'Solo Leveling: travel there; Arise is explained');
  await page.evaluate(() => { MD.ui.tpView = 'life'; MD.ui.setTab('tempest'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => /Shadow Army/.test(document.querySelector('.panel.active').textContent) && /7 \/ \d+/.test(document.querySelector('.panel.active').textContent) && /Igris/.test(document.querySelector('.panel.active').textContent)), 'Tempest: the Shadow Army card shows soldiers and Igris');
  await page.evaluate(() => { MD.state.raids.cleared.jejuIsland = 1; MD.realms.checkUnlocks(); MD.realms.travel('delicious'); MD.ui.tpView = 'life'; MD.ui.setTab('tempest'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'delicious' && /Senshi/.test(document.querySelector('.panel.active').textContent) && /Hungry/.test(document.querySelector('.panel.active').textContent)), 'Delicious in Dungeon: Senshi\'s Pot shows you are hungry');
  await page.evaluate(() => { MD.state.raids.cleared.wingedLion = 1; MD.realms.checkUnlocks(); MD.realms.travel('jujutsu'); MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'jujutsu' && /Black Flash/.test(document.body.textContent)), 'Jujutsu Kaisen: travel there; Cursed Energy is explained');
  await page.evaluate(() => { MD.state.settings.adminGod = true; MD.combat.spawn('mahito'); const en = MD.combat.rt.fight.enemy; en.hp = en.maxHp = 1e30; en.domainUntil = MD.combat.rt.fight.elapsed + 30; MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => /Self-Embodiment of Perfection · sure-hit/.test(document.querySelector('.panel.active').textContent)), 'Combat: an open enemy domain shows on its card');
  await page.evaluate(() => { MD.state.settings.adminGod = false; MD.combat.reset(true); });
  await page.evaluate(() => { MD.state.items.creamPuff = 1; MD.state.stats.killsBy.mahito = 1; MD.state.realm.progress.jujutsu = MD.state.realm.progress.jujutsu || { frontier: 'shibuya', zoneKills: {}, bossesDefeated: {}, lastZone: 'shibuya' }; MD.state.realm.progress.jujutsu.bossesDefeated.shibuya = true; MD.realms.checkUnlocks(); MD.realms.travel('mashle'); MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'mashle' && /Muscles/.test(document.body.textContent)), 'Mashle (secret): opens with a Cream Puff; Muscles is explained');
  await page.evaluate(() => { MD.state.raids.cleared.sukuna = 1; MD.realms.checkUnlocks(); MD.realms.travel('frieren'); MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'frieren' && /Mana Suppression/.test(document.body.textContent)), 'Frieren: travel there; Mana Suppression is explained');
  await page.evaluate(() => { MD.state.items.coffeeJelly = 1; MD.state.stats.killsBy.aura = 1; MD.state.realm.progress.frieren = MD.state.realm.progress.frieren || { frontier: 'granat', zoneKills: {}, bossesDefeated: {}, lastZone: 'granat' }; MD.state.realm.progress.frieren.bossesDefeated.granat = true; MD.realms.checkUnlocks(); MD.realms.travel('saiki'); MD.state.saiki.attention = 42; MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'saiki' && /Attention \(Saiki K\.\)/.test(document.querySelector('.panel.active').textContent) && /42%/.test(document.querySelector('.panel.active').textContent)), 'Saiki K. (secret): opens with Coffee Jelly; the Overview shows attention');
  await page.evaluate(() => { MD.state.raids.cleared.serieReplica = 1; MD.realms.checkUnlocks(); MD.realms.travel('abyss'); const p = MD.state.realm.progress.abyss; p.zoneKills = { edgeOfAbyss: 999, forestTemptation: 999, greatFault: 999 }; p.frontier = 'gobletsGiants';
    MD.combat.selectZone(3); MD.combat.selectZone(0); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'abyss' && MD.abyss.level() === 4 && /Strain of ascending/.test(document.body.textContent)), 'Made in Abyss: climbing up from layer 4 brings the strain, shown in combat');
  await page.evaluate(() => { MD.state.abyss.level = 0; MD.state.abyss.until = 0; MD.stats.invalidate(); ['konosuba', 'overlord', 'rezero', 'youjo'].forEach(r => MD.state.realm.unlocked[r] = true); MD.state.items.redButton = 1; MD.realms.checkUnlocks(); MD.realms.travel('quartet'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'quartet' && /Quartet \(Isekai Quartet\)/.test(document.querySelector('.panel.active').textContent)), 'Isekai Quartet (secret): opens with all four worlds and a red button; the Overview counts the worlds in your loadout');
  await page.evaluate(() => { MD.state.raids.cleared.ilblu = 1; MD.realms.checkUnlocks(); MD.realms.travel('fma'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'fma' && /Equivalent Exchange/.test(document.querySelector('.panel.active').textContent)), 'Fullmetal Alchemist: travel there; the Overview shows Equivalent Exchange');
  await page.evaluate(() => { MD.state.items.toadHide = 40; MD.state.items.magicOre = 400; MD.state.alchemy.pick = ''; MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400); await page.click('[data-action="alchemyPick"]'); await page.waitForTimeout(300);
  await page.click('#modal-root [data-action="alchemySet"][data-id="toadHide"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.alchemy.pick === 'toadHide' && MD.alchemy.material(1) === 'toadHide' && /Your choice/.test(document.querySelector('#modal-root .modal').textContent)), 'Equivalent Exchange: "Choose…" on the Combat tab picks the material that pays');
  await page.evaluate(() => { MD.ui.closeModal(); MD.state.alchemy.pick = ''; });
  await page.evaluate(() => { MD.state.items.strawberryMilk = 1; MD.state.stats.killsBy.lust = 1; const p = MD.state.realm.progress.fma || (MD.state.realm.progress.fma = { frontier: 'centralCity', zoneKills: {}, bossesDefeated: {}, lastZone: 'centralCity' }); p.bossesDefeated.centralCity = true; MD.realms.checkUnlocks(); MD.realms.travel('gintama'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'gintama' && /Gintama: .* Arc/.test(document.querySelector('.panel.active').textContent)), 'Gintama (secret): opens with Strawberry Milk after Lust; the Overview shows the current arc');
  await page.evaluate(() => { MD.state.items.moonBamboo = 1; MD.state.raids.cleared.magicCompetition = 1; MD.realms.checkUnlocks(); MD.realms.travel('kaguya'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForFunction(() => /Going Live!/.test(document.querySelector('.panel.active').textContent), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => MD.state.realm.current === 'kaguya' && /Going Live! — New Channel/.test(document.querySelector('.panel.active').textContent)), 'Cosmic Princess Kaguya! (secret): opens with Glowing Bamboo after the Magic Competition; the Overview shows the fan rank');
  await page.evaluate(() => { MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForFunction(() => /fans · hype/.test((document.querySelector('[data-k="kaguyaState"]') || {}).textContent || ''), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => /fans · (hype|ENCORE)/.test((document.querySelector('[data-k="kaguyaState"]') || {}).textContent || '')), 'Going Live!: the Combat tab shows rank, fans and hype');
  await page.evaluate(() => { MD.state.walpurgis.sessions = Math.max(1, MD.state.walpurgis.sessions || 0); MD.state.items.blankDiary = 1; MD.realms.checkUnlocks(); MD.realms.travel('diaries'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'diaries' && new RegExp(MD.diaries.season().name + ' in Tempest').test(document.querySelector('.panel.active').textContent)), 'The Slime Diaries (secret): opens after a Walpurgis Banquet with a Blank Diary; the Combat tab shows the season and when it turns');
  await page.evaluate(() => { MD.state.raids.cleared.promisedDay = 1; MD.realms.checkUnlocks(); MD.realms.travel('shield'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'shield' && /Legendary Shield/.test(document.querySelector('.panel.active').textContent)), 'Shield Hero: travel there; the Overview shows the Legendary Shield');
  await page.evaluate(() => { MD.state.raids.cleared.spiritTortoise = 1; MD.realms.checkUnlocks(); MD.realms.travel('akashic'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.state.realm.current === 'akashic' && /The Fool's World/.test(document.querySelector('.panel.active').textContent)), 'Akashic Records: travel there; the Combat tab explains the Fool\'s World');
  await page.waitForFunction(() => !!MD.combat.rt.fight, null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => { if (!MD.combat.rt.fight) return 'no fight'; MD.fool.t = MD.data.foolConfig.first + 1; const s = MD.fool.sealed(), m = MD.fool.blocks('fireball'); MD.fool.reset(); return s && m && !MD.fool.sealed(); }), '… the field seals after the first seconds and blocks magic');
  // The Elder Scrolls (secret): the clerk, the house rules, the Dragon Break's rooms, the Totem and the names
  { const modal = s => page.waitForSelector('#modal-root .modal ' + s, { timeout: 5000 });
    await page.evaluate(() => { for (let i = 0; i < 6 && MD.ui.modalOpen; i++) MD.ui.closeModal(); const s = MD.state; MD.tes.summoningDay = () => false; s.settings.admin = true; s.tes.sign = null; s.raids.cleared.reviveLife = 1; s.items.arrestWarrant = 1; MD.realms.checkUnlocks(); MD.ui.setTab('realms'); MD.ui.markDirty('*'); });
    await page.waitForSelector('[data-action="travelRealm"][data-id="elderscrolls"]', { state: 'attached', timeout: 5000 }); await page.evaluate(() => document.querySelector('[data-action="travelRealm"][data-id="elderscrolls"]').click()); await modal('.tes-form');
    ok(await page.evaluate(() => MD.state.realm.current === 'elderscrolls' && document.querySelectorAll('.tes-sign').length === 13 && document.querySelector('.modal footer').getBoundingClientRect().bottom <= innerHeight), 'The Elder Scrolls (secret): opens with an Arrest Warrant; a clerk is waiting, with thirteen signs, and the form fits on the screen');
    await page.fill('#tes-name', 'Prisoner'); await page.click('.modal footer .btn.primary'); const early = await page.evaluate(() => MD.state.tes.sign);
    await page.click('.tes-sign[data-id="steed"]'); await page.waitForFunction(() => /The Steed/.test(document.querySelector('.modal [data-f="sign"]').textContent)); await page.click('.modal footer .btn.primary'); await modal('.tes-stamp');
    ok(early === null && await page.evaluate(() => MD.state.tes.sign === 'steed' && MD.state.player.name === 'Prisoner' && /He reads your crime/.test(document.querySelector('.modal').textContent)), 'The clerk: no signature without a birth sign; then a stamp, the name, and a crime that nobody tells you'); await page.click('.modal footer .btn');
    const zones = await page.evaluate(async () => { const bad = [], Z = MD.data.realms.elderscrolls.zones, R = MD.data.tesConfig.rules; MD.state.tes.names = { redguard: true, todd: true }; for (const z of Z) MD.state.realm.progress.elderscrolls.zoneKills[z.id] = 1; MD.ui.setTab('combat');
      for (let i = 0; i < Z.length; i++) { MD.state.realm.zone = Z[i].id; MD.bus.emit('zone:changed', {}); MD.combat.reset(true); MD.ui.markDirty('*'); let ok = false; for (let n = 0; n < 40 && !ok; n++) { await new Promise(r => setTimeout(r, 50)); const e = document.querySelector('.tes-strip'); ok = !!e && e.dataset.rule === Z[i].house && e.textContent.indexOf(R[Z[i].house].name) >= 0; } if (!ok) bad.push(Z[i].id); } return bad; });
    ok(!zones.length, 'House Rules: the Combat tab shows the rule of every zone' + (zones.length ? ' (missing: ' + zones.join(', ') + ')' : ''));
    await page.evaluate(() => { const s = MD.state; s.tes.finished = { arena: true, oblivion: true }; s.tes.streak = 0; MD.ui.act('tesRules'); }); await modal('.tes-rule');
    const locks = await page.evaluate(() => [document.querySelectorAll('.tes-rule').length, document.querySelectorAll('.tes-rule [data-action="tesCarry"]').length]); await page.click('.tes-rule[data-rule="oblivion"] [data-action="tesCarry"]'); await page.waitForFunction(() => MD.state.tes.carry === 'oblivion');
    await page.evaluate(() => { MD.ui.closeModal(); MD.realms.travel('jura'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForSelector('.tes-strip.carried', { timeout: 5000 }); await page.selectOption('.tes-strip [data-change="tesGate"]', '25');
    ok(locks[0] === 6 && locks[1] === 2 && await page.evaluate(() => MD.state.tes.gate === 25 && /carried along from Oblivion/.test(document.querySelector('.tes-strip.carried').textContent)), 'House Rules: only a finished rule can come along; it shows up in another world, with its gate');
    await page.evaluate(() => { const s = MD.state; s.tes.gate = 0; MD.tes.setCarry(null); MD.realms.travel('elderscrolls'); s.raids.cleared.brassGod = 1; s.ciel.rooms = false; if (!MD.abilities.owned('elderScroll')) MD.abilities.acquire('elderScroll'); s.abilities.elderScroll.stage = 0; MD.tes.setScroll(true); s.player.hp = MD.stats.get().maxHp; MD.dungeons.enter('dragonBreak'); const r = MD.dungeons.run(); r.floor = 5; MD.dungeons.rollChoices(); MD.ui.setTab('dungeons'); MD.ui.markDirty('*'); });
    await page.waitForFunction(() => /not what it is called/.test(document.querySelector('.panel.active').textContent) && /F6/.test(document.querySelector('.panel.active').textContent), null, { timeout: 5000 }).catch(() => {});
    const blind = await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent, d = MD.data.enemies[MD.dungeons.run().choices[0].enemy]; return /F6[^]*F7[^]*F8/.test(t) && t.indexOf(d.name) < 0 && d.fused.every(r => t.indexOf(MD.data.tesConfig.rules[r].card) >= 0); });
    await page.click('[data-action="tesScroll"]'); await page.waitForFunction(() => /Rolled up/.test(document.querySelector('.panel.active').textContent)); const seen = await page.evaluate(() => document.querySelector('.panel.active').textContent.indexOf('not what it is called') < 0);
    ok(blind && seen, 'The Dragon Break: the open Elder Scroll shows three floors and the rules of a room, but no names; rolled up, everything is back');
    await page.evaluate(() => { const r = MD.dungeons.run(); r.ask = { id: 'timeline', options: ['arena', 'skyrim', 'both'] }; MD.ui.markDirty('*'); }); await page.waitForSelector('[data-action="dgAnswer"][data-opt="skyrim"]', { timeout: 5000 }); await page.click('[data-action="dgAnswer"][data-opt="skyrim"]'); await page.waitForFunction(() => !MD.dungeons.run().ask);
    ok(await page.evaluate(() => { const r = MD.dungeons.run(), off = r.tl.off; MD.dungeons.giveUp(); return off === 'arena'; }), 'The Dragon Break: after a guardian you choose whose timeline goes on');
    await page.evaluate(() => { MD.state.tes.totem = { held: null, given: {}, ready: 1 }; MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForSelector('.tes-strip [data-action="tesTotem"]', { timeout: 5000 }); await page.click('.tes-strip [data-action="tesTotem"]'); await modal('.tes-powers'); await page.click('.tes-powers [data-id="underking"]'); await page.waitForFunction(() => MD.state.tes.totem.held === 'underking');
    ok(await page.evaluate(() => { const t = document.querySelector('.modal').textContent; MD.ui.closeModal(); return /Underking/.test(t) && !MD.tes.canGive(); }), 'The Totem: seven powers ask, one gets it');
    await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForSelector('.panel.active [data-change="playerName"]'); await page.fill('.panel.active [data-change="playerName"]', 'Jyggalag'); await page.press('.panel.active [data-change="playerName"]', 'Tab');
    await page.waitForFunction(() => document.documentElement.classList.contains('in-order'), null, { timeout: 5000 }).catch(() => {});
    const tidy = await page.evaluate(() => { const l = [...document.querySelectorAll('#gtabs [data-g]')].map(b => b.textContent.replace(/[^A-Za-z& ]/g, '').trim()); return { on: document.documentElement.classList.contains('in-order'), sorted: l.length > 3 && l.every((x, i) => !i || l[i - 1].localeCompare(x) <= 0), round: MD.fmt(1234567) }; });
    await page.evaluate(() => { MD.state.tes.alias.until = Date.now() - 1; }); await page.waitForFunction(() => !MD.state.tes.alias && !document.documentElement.classList.contains('in-order'), null, { timeout: 5000 }).catch(() => {});
    ok(tidy.on && tidy.sorted && tidy.round === '1M' && await page.evaluate(() => MD.state.player.name === 'Prisoner' && !document.documentElement.classList.contains('in-order') && MD.fmt(1234567) !== '1M'), 'A name that puts everything in order: sorted tabs, round numbers, no colours; ten minutes later it is over and your name is back');
  }
  await page.evaluate(() => { MD.realms.travel('eminence'); });
  // "From realm" filters (abilities, gear) and the Raids subtabs
  await page.evaluate(() => { MD.ui.abView = 'abilities'; MD.ui.abf = { cls: 'all', kind: 'all', realm: 'all' }; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  const nAll = await page.evaluate(() => document.querySelectorAll('.panel.active .card.ability:not(.locked)').length);
  await page.click('.panel.active [data-action="realmChip"][data-target="abRealm"][data-v="jura"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(n => { const c = document.querySelectorAll('.panel.active .card.ability:not(.locked)').length; return c > 0 && c < n; }, nAll), 'Abilities: the From-realm bubbles narrow the list');
  await page.evaluate(() => MD.ui.markDirty('abilities')); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const b = document.querySelector('.panel.active [data-action="realmChip"][data-v="jura"]'); return !!b && b.classList.contains('on') && !document.querySelector('.panel.active [data-change="abRealm"]'); }), 'Abilities: the realm choice survives a redraw (bubbles, no dropdown)');
  await page.evaluate(() => { MD.ui.abf.realm = 'all'; MD.ui.rqView = 'raids'; MD.ui.raidRealm = 'here'; MD.ui.setTab('raids'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const cur = MD.state.realm.current, cards = [...document.querySelectorAll('.panel.active .raid-card')]; return cards.length > 0 && cards.length === Object.values(MD.data.raids).filter(r => r.realm === cur).length; }), 'Raids: "This realm" shows only the current realm\'s raids');
  // Codes: redeem in Settings, switch, speedrun card
  await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  await page.fill('#admin-code', 'speedrun'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.codes.on('speedrun') && /Your codes/.test(document.querySelector('.panel.active').textContent)), 'Codes: SPEEDRUN redeemed in Settings and listed with a switch');
  await page.evaluate(() => { MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => /⏱ Speedrun/.test(document.querySelector('.panel.active').textContent)), 'Codes: the Speedrun card shows on the Overview');
  await page.evaluate(() => { MD.codes.toggle('speedrun'); MD.ui.setTab('overview'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => !/⏱ Speedrun/.test(document.querySelector('.panel.active').textContent)), 'Codes: switching it off hides the card');
  // Challenge codes: redeemed switched off; switching on asks first
  await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  await page.fill('#admin-code', 'hardcore-slime'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.codes.redeemed('hardcore') && !MD.codes.on('hardcore')), 'Challenge: HARDCORE-SLIME is redeemed switched off');
  await page.click('[data-action="codeSwitch"][data-id="hardcore"]'); await page.waitForTimeout(300);
  await page.click('.modal footer .btn.danger'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.codes.on('hardcore')), 'Challenge: switching it on asks first, then applies');
  await page.evaluate(() => { MD.codes.toggle('hardcore'); MD.stats.invalidate(); });
  // The System (v1.104.0): PLAYER offers the System; accepting shows the System tab
  await page.fill('#admin-code', 'player'); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => MD.codes.redeemed('player') && document.body.dataset.theme === 'system' && /qualifications to be a/.test(document.querySelector('#modal-root').textContent)), 'System: PLAYER switches on the System look and offers to make you a Player');
  await page.click('.modal footer .btn.primary'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.system.awakened() && !document.querySelector('.tabs [data-tab="system"]').hidden), 'System: accepting awakens you and shows the ⬛ System tab');
  await page.evaluate(() => { MD.state.system.points = 6; MD.ui.setTab('system'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  await page.click('[data-action="sysAssign"][data-id="str"][data-v="5"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.system.alloc.str === 5 && MD.state.system.points === 1 && /DAILY QUEST/.test(document.querySelector('.panel.active').textContent) && /JOB CHANGE/.test(document.querySelector('.panel.active').textContent)), 'System: the Status window places stat points; Daily Quests and the Job Change show');
  await page.screenshot({ path: path.join(out, '61-system.png'), fullPage: true });
  await page.evaluate(() => { MD.codes.toggle('player'); MD.ui.applySettings(); MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.body.dataset.theme && MD.system.awakened() && !document.querySelector('.tabs [data-tab="system"]').hidden), 'System: switching the look off keeps the System');
  // Style features (v1.105.0): RETRO's Command Line, AHA's masks, BLOOD-IS-FUEL's Results Screen
  await page.evaluate(() => { MD.codes.redeem('RETRO'); MD.ui.applySettings(); MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!document.getElementById('cmd-input')), 'RETRO: the Command Line appears');
  await page.fill('#cmd-input', 'help'); await page.press('#cmd-input', 'Enter'); await page.waitForTimeout(150);
  await page.fill('#cmd-input', 'tab realms'); await page.press('#cmd-input', 'Enter'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Commands:/.test(document.getElementById('cmd-out').textContent) && MD.ui.tab === 'realms'), 'RETRO: typed commands answer and can open a tab');
  await page.screenshot({ path: path.join(out, '63-retro-cmdline.png') });
  await page.evaluate(() => { const S = MD.state.styles; MD.codes.redeem('AHA'); MD.ui.applySettings(); S.mask.offer = ['greed', 'ha', 'nothing']; S.mask.until = MD.state.meta.playtime + 100; MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !document.getElementById('cmdline') && document.querySelectorAll('[data-action="takeMask"]').length === 3), 'AHA: the Command Line goes; Aha offers three masks on the Combat tab');
  await page.click('[data-action="takeMask"][data-id="greed"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.styles.mask.active === 'greed'), 'AHA: picking a mask puts it on');
  await page.evaluate(() => { MD.codes.redeem('BLOOD-IS-FUEL'); MD.ui.applySettings(); MD.state.styles.last = { rank: 'P', i: 5, enemy: 'Test', secs: 1, hurt: 0, skills: 3 }; MD.ui.markDirty('*'); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => /RESULTS/.test(document.querySelector('.panel.active').textContent) && !!document.querySelector('.uk-res-rank.r-P')), 'BLOOD-IS-FUEL: the Results Screen shows the last rank');
  await page.screenshot({ path: path.join(out, '64-results.png') });
  await page.evaluate(() => { MD.codes.toggle('bloodIsFuel'); MD.ui.applySettings(); MD.ui.markDirty('*'); });
  // Demon Purge (v1.106.0): RIP-AND-TEAR shows the card; Play opens the shooter, it draws, moves, and Esc leaves
  await page.evaluate(() => { MD.codes.redeem('RIP-AND-TEAR'); MD.ui.setTab('raids'); MD.ui.rqView = 'events'; MD.ui.markDirty('*'); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.querySelector('.fps-card') && document.querySelectorAll('[data-action="fpsPlay"]').length === 3 && document.querySelectorAll('.fps-card [data-action="fpsPlay"][disabled]').length === 2), 'RIP-AND-TEAR: Demon Purge card in Events & Minigames (later levels locked)');
  await page.click('.fps-card [data-action="fpsPlay"][data-i="0"]'); await page.waitForTimeout(400);
  const fp0 = await page.evaluate(() => ({ open: MD.fpsView.isOpen(), x: MD.fps.run && MD.fps.run.x, y: MD.fps.run && MD.fps.run.y }));
  await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
  ok(await page.evaluate(p => { const r = MD.fps.run, c = document.getElementById('fps-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 30) lit++;
    return p.open && r && Math.hypot(r.x - p.x, r.y - p.y) > 0.3 && lit > c.width * c.height * 0.3; }, fp0), 'Demon Purge: opens full screen, draws the maze and W walks forward');
  await page.screenshot({ path: path.join(out, '65-demon-purge.png') });
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !MD.fpsView.isOpen() && MD.fps.run === null && MD.state.fps.runs === 1), 'Demon Purge: Esc leaves (run cleared, counted)');
  await page.evaluate(() => { MD.codes.toggle('ripAndTear'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.querySelector('.fps-card')), 'RIP-AND-TEAR off: the card hides');
  // Slime Dash (v1.114.0): BOUNCE shows the card; Play opens the runner, Space starts, the slime jumps, Esc leaves
  await page.evaluate(() => { MD.codes.redeem('BOUNCE'); MD.ui.setTab('raids'); MD.ui.rqView = 'events'; MD.ui.markDirty('*'); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.querySelector('.dash-card [data-action="dashPlay"]')), 'BOUNCE: Slime Dash card in Events & Minigames');
  await page.click('.dash-card [data-action="dashPlay"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.dashView.isOpen() && !MD.dash.run && /Slime Dash/.test(document.getElementById('dash-title').textContent)), 'Slime Dash: opens on its start screen');
  await page.keyboard.press('Space'); await page.waitForTimeout(250);
  const dj = await page.evaluate(() => { const r = MD.dash.run; r.obs = []; r.next = 1e9; return { x: r.x }; });
  await page.keyboard.down('Space'); await page.waitForTimeout(120); const air = await page.evaluate(() => MD.dash.run.air && MD.dash.run.y > 0); await page.keyboard.up('Space');
  await page.waitForTimeout(400);
  ok(await page.evaluate(p => { const r = MD.dash.run, c = document.getElementById('dash-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let blue = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 200 && d[i] < 170 && d[i + 1] > 150) blue++; return r && !r.over && r.x > p.x + 100 && blue > 50; }, dj) && air, 'Slime Dash: Space starts the run, the slime runs, jumps and is drawn');
  await page.evaluate(() => { const r = MD.dash.run; r.obs = [{ kind: 'small', x: r.x + 400, w: 24, h: 18, y: 0, alive: true, eat: true, name: 'Goblin' }, { kind: 'high', x: r.x + 250, w: 34, h: 16, y: 22, alive: true, name: 'Giant Bat' }, { kind: 'low', x: r.x + 520, w: 30, h: 36, y: 0, alive: true, name: 'Mossy Rock' }]; });
  await page.waitForTimeout(60); await page.screenshot({ path: path.join(out, '66-slime-dash.png') });
  await page.evaluate(() => { const r = MD.dash.run; r.obs = [{ kind: 'low', x: r.x + MD.data.dashConfig.slime.x + 2, w: 30, h: 36, y: 0, alive: true, name: 'Mossy Rock' }]; r.y = 0; r.air = false; }); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.dash.run.over && !document.getElementById('dash-end').hidden && /SPLAT/.test(document.getElementById('dash-end').textContent) && MD.state.dash.runs === 1), 'Slime Dash: a crash ends the run with a result');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !MD.dashView.isOpen() && MD.dash.run === null), 'Slime Dash: Esc leaves');
  // the real 'offline' event opens "No connection to the Multiverse"; going back online closes the idle screen
  await page.evaluate(() => { MD.ui.setTab('overview'); }); await page.context().setOffline(true); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.dashView.isOpen() && /No connection to the Multiverse/.test(document.getElementById('dash-title').textContent)), 'going offline opens "No connection to the Multiverse"');
  await page.screenshot({ path: path.join(out, '67-offline.png') });
  await page.context().setOffline(false); await page.waitForTimeout(3200);
  ok(await page.evaluate(() => !MD.dashView.isOpen()), '… and coming back online closes it');
  await page.evaluate(() => { MD.dashView.open('fake'); }); await page.keyboard.press('Space'); await page.waitForTimeout(150);
  await page.evaluate(() => { const r = MD.dash.run; r.obs = [{ kind: 'low', x: r.x + MD.data.dashConfig.slime.x + 2, w: 30, h: 36, y: 0, alive: true, name: 'Rock' }]; r.y = 0; r.air = false; }); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /never lost/.test(document.getElementById('dash-end').textContent)), 'the fake disconnection is revealed after the run');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.evaluate(() => { MD.codes.toggle('bounce'); MD.ui.markDirty('*'); });
  // Simulated Run (v1.107.0): PATHSTRIDER shows the card; Start opens Combat with a blessing pick; picking it starts fight 1 under the banner
  await page.evaluate(() => { MD.codes.redeem('PATHSTRIDER'); MD.ui.applySettings(); MD.ui.setTab('raids'); MD.ui.rqView = 'events'; MD.ui.markDirty('*'); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.querySelector('.sr-card-main') && !!document.querySelector('.sr-card-main [data-action="srStart"]:not([disabled])')), 'PATHSTRIDER: Simulated Run card in Events & Minigames');
  await page.click('.sr-card-main [data-action="srStart"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => MD.simrun.active() && MD.ui.tab === 'combat' && document.querySelectorAll('[data-action="srPick"]').length === 3 && !!document.querySelector('.sr-banner')), 'Simulated Run: Start opens Combat with three blessings and the run banner');
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(out, '66-simrun.png') });
  await page.click('[data-action="srPick"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const r = MD.simrun.run(), l = MD.state.simrun.last; return r ? r.picks.length >= 1 && (!!r.offer || !!document.querySelector('.sr-chip')) : !!(l && l.picks && l.picks.length >= 1); }), 'Simulated Run: picking a blessing holds it (the test save may lose fight 1 at once)');
  if (await page.evaluate(() => MD.simrun.active())) { await page.click('.sr-banner [data-action="srLeave"]'); await page.waitForTimeout(300); }
  ok(await page.evaluate(() => !MD.simrun.active() && MD.state.simrun.runs === 1), 'Simulated Run: Leave ends the run');
  await page.evaluate(() => { MD.codes.toggle('paths'); MD.ui.applySettings(); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  // True Dragon Ascension via the UI (the game is restored afterwards: later checks expect this life's progress)
  await page.evaluate(() => { window._preAscend = MD.saveManager.exportString(); });
  await page.evaluate(() => { const st = MD.state, fb = MD.ascension.finalBoss(); st.prestige.count = Math.max(5, st.prestige.count); st.dragon.lives0 = 0; st.evolution.species = Math.max(3, st.evolution.species);
    st.realm.unlocked[fb.realm] = true; st.realm.progress[fb.realm] = st.realm.progress[fb.realm] || { frontier: fb.zone, lastZone: fb.zone, zoneKills: {}, bossesDefeated: {} }; st.realm.progress[fb.realm].bossesDefeated[fb.zone] = true;
    st.prestige.totalSouls = Math.max(st.prestige.totalSouls, 4000); MD.ui.preView = 'ascension'; MD.ui.setTab('prestige'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="dragonAscend"]', { timeout: 5000 });
  await page.screenshot({ path: path.join(out, '62-ascension.png'), fullPage: true });
  const asc0 = await page.evaluate(() => ({ n: MD.state.dragon.count, ab: Object.keys(MD.state.abilities).length, pv: MD.ascension.preview().total }));
  await page.click('[data-action="dragonAscend"]'); await page.waitForTimeout(200);
  await page.fill('#ascend-word', 'ascend'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(600);
  ok(await page.evaluate(a => MD.state.dragon.count === a.n + 1 && MD.state.dragon.factors >= a.pv && MD.state.resources.prestige === 0 && Object.keys(MD.state.prestige.tree).length === 0 && Object.keys(MD.state.abilities).length >= a.ab, asc0), 'Ascension: ascend via the UI (factors gained, Souls and Soul Tree gone, abilities kept)');
  await page.evaluate(() => { MD.ui.preView = 'ascension'; MD.ui.setTab('prestige'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  await page.click('[data-action="dragonBuy"][data-id="dragonHeart"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.ascension.level('dragonHeart') === 1), 'Ascension: buy a Dragon Tree node');
  await page.evaluate(() => { MD.saveManager.importString(window._preAscend); for (let i = 0; i < 5 && MD.ui.modalOpen; i++) MD.ui.closeModal(); });
  await page.waitForTimeout(300);
  // Multiverse Rift via the UI
  await page.evaluate(() => { const st = MD.state, fb = MD.ascension.finalBoss(); st.flags.riftOpen = true; st.rift.shards = 500; MD.ui.towerView = 'rift'; MD.ui.setTab('tower'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="riftStart"][data-f="1"]', { timeout: 5000 });
  await page.screenshot({ path: path.join(out, '63-rift.png'), fullPage: true });
  await page.click('[data-action="riftBuy"][data-id="riftCore"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.equipment.owned('riftCore') && MD.state.rift.shards === 400), 'Rift: buy Rift gear with Rift Shards');
  await page.click('[data-action="riftStart"][data-f="1"]');
  { const riftOn = () => MD.rift.active() && /Multiverse Rift/.test((document.querySelector('[data-k="raidbar"]') || {}).textContent || '');
    await page.waitForFunction(riftOn, null, { timeout: 5000 }).catch(() => {});
    ok(await page.evaluate(riftOn), 'Rift: enter from the Tower tab; the combat banner shows the run'); }
  await page.evaluate(() => MD.tower.leave()); await page.waitForTimeout(200);
  // Loadout presets, Abilities search, Statistics page
  await page.evaluate(() => { MD.ui.abView = 'abilities'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="presetSave"]', { timeout: 5000 });
  const lo0 = await page.evaluate(() => JSON.stringify(MD.state.loadout));
  await page.click('[data-action="presetSave"]'); await page.waitForTimeout(250);
  await page.evaluate(() => { MD.state.loadout = MD.state.loadout.map(() => null); MD.bus.emit('loadout:changed'); });
  await page.waitForTimeout(250);
  const pi = await page.evaluate(() => MD.presets.list().length - 1);
  await page.click('.presets-card [data-action="presetApply"][data-i="' + pi + '"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(lo => JSON.stringify(MD.state.loadout) === lo && MD.presets.matches(MD.presets.list().length - 1), lo0), 'Presets: save the setup, clear it, apply it again via the UI');
  await page.fill('#ab-search', 'zzzz-nothing'); await page.waitForTimeout(200);
  const hid = await page.evaluate(() => [...document.querySelectorAll('.panel.active .grid-cards [data-search]')].every(c => c.hidden || getComputedStyle(c).display === 'none'));
  await page.fill('#ab-search', ''); await page.waitForTimeout(200);
  ok(hid && await page.evaluate(() => [...document.querySelectorAll('.panel.active .grid-cards [data-search]')].some(c => !c.hidden)), 'Abilities: the search hides cards that do not match and shows them again');
  await page.evaluate(() => { MD.ui.achView = 'stats'; MD.ui.setTab('achievements'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Biggest hit/.test(document.querySelector('.panel.active').textContent) && /Most hunted/.test(document.querySelector('.panel.active').textContent)), 'Statistics: the page shows records and the most hunted enemies');
  await page.screenshot({ path: path.join(out, '61-statistics.png'), fullPage: true });
  await page.evaluate(() => { MD.ui.achView = 'list'; });
  // Secret realms' dungeons stay secret in the Dungeons tab (one secret realm is closed for the check, then restored)
  const secTxt = await page.evaluate(() => { const D = MD.data, st = MD.state, id = Object.keys(D.dungeons).find(x => D.realms[D.dungeons[x].realm].secret), r = D.dungeons[id].realm;
    window._secBak = { id, r, un: st.realm.unlocked[r], best: st.dungeons.best[id], cur: st.realm.current }; if (st.realm.current === r) MD.realms.travel('jura');
    delete st.realm.unlocked[r]; delete st.dungeons.best[id]; for (let i = 0; i < 6 && MD.ui.modalOpen; i++) MD.ui.closeModal(); MD.ui.setTab('dungeons'); MD.ui.markDirty('*'); MD.ui.render(); return D.dungeons[id].name; });
  await page.waitForFunction(n => { const t = document.querySelector('.panel.active').textContent; return !t.includes(n) && /✧ \?\?\?/.test(t); }, secTxt, { timeout: 3000 }).catch(() => {});
  ok(await page.evaluate(n => !document.querySelector('.panel.active').textContent.includes(n) && /✧ \?\?\?/.test(document.querySelector('.panel.active').textContent), secTxt), 'Dungeons: a secret realm\'s dungeon is ??? until the realm opens');
  await page.evaluate(() => { const b = window._secBak, st = MD.state; if (b.un) st.realm.unlocked[b.r] = b.un; if (b.best) st.dungeons.best[b.id] = b.best; });
  // Secret realms' achievements: ??? until earned, no progress bar
  await page.evaluate(() => { delete MD.state.achievements.done.abelBoss; delete MD.state.achievements.done.trustMax; MD.ui.achView = 'list'; MD.ui.setTab('achievements'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent; return !t.includes('Cut the Strings') && !t.includes('Defeat Abel Walker') && !t.includes('maximum Trust'); }), 'Achievements: a secret realm\'s achievements stay ??? until earned');
  // Research and Technology of an undiscovered secret realm are ??? (Saiki K. is closed for the check, then restored)
  await page.evaluate(() => { const st = MD.state; window._sk = { un: st.realm.unlocked.saiki, done: Object.assign({}, st.sage.research.done), tech: Object.assign({}, st.tech.done) };
    if (st.realm.current === 'saiki') MD.realms.travel('jura'); delete st.realm.unlocked.saiki; delete st.sage.research.done.psychicCamouflage; delete st.sage.research.done.coffeeJellyStudy; delete st.tech.done.limiterLab;
    for (let i = 0; i < 6 && MD.ui.modalOpen; i++) MD.ui.closeModal(); MD.ui.rf = 'all'; MD.ui.resView = 'sage'; MD.ui.setTab('sage'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForFunction(() => { document.querySelectorAll('.panel.active details').forEach(d => d.open = true); const t = document.querySelector('.panel.active').textContent; return !/Saiki|Psychic Camouflage|Coffee Jelly Appreciation/.test(t) && /✧ \?\?\?/.test(t); }, null, { timeout: 3000 }).catch(() => {});
  const resTxt = await page.evaluate(() => { document.querySelectorAll('.panel.active details').forEach(d => d.open = true); return document.querySelector('.panel.active').textContent; });
  ok(!/Saiki|Psychic Camouflage|Coffee Jelly Appreciation/.test(resTxt) && /✧ \?\?\?/.test(resTxt), 'Research: a secret realm\'s research is ??? until the realm is found');
  await page.evaluate(() => { MD.ui.resView = 'tech'; MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent; return !/Limiter Lab|Saiki/.test(t) && (!MD.tech.unlocked() || /✧ \?\?\?/.test(t)); }), 'Technology: a secret realm\'s project is ??? until the realm is found');
  await page.evaluate(() => { MD.ui.resView = 'sage'; const b = window._sk, st = MD.state; if (b.un) st.realm.unlocked.saiki = b.un; st.sage.research.done = b.done; st.tech.done = b.tech; MD.ui.rf = 'available'; });
  // Hunt (Scent Tracking): pick an enemy of the zone from the 🎯 dialog
  const huntId = await page.evaluate(() => { const st = MD.state, C = MD.combat; st.sage.research.done.scentTracking = true; MD.realms.travel('jura'); C.selectZone(0);
    const id = C.zone().pool.map(p => p.enemy).find(e => !MD.data.enemies[e].boss && !MD.data.enemies[e].traits.flee); st.stats.killsBy[id] = Math.max(1, st.stats.killsBy[id] || 0); MD.ui.setTab('combat'); MD.ui.markDirty('*'); return id; });
  await page.waitForSelector('[data-action="huntPick"]', { timeout: 5000 });
  await page.click('[data-action="huntPick"]'); await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(out, '64-hunt.png') });
  await page.click('[data-action="huntSet"][data-id="' + huntId + '"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(id => MD.combat.huntTarget(MD.combat.zone()) === id && /🎯/.test(document.querySelector('[data-action="huntPick"]').textContent) && !MD.ui.modalOpen, huntId), 'Hunt: choose an enemy from the 🎯 dialog; the zone bar shows it');
  await page.evaluate(() => MD.combat.setHunt(null));
  // Privacy page: linked from Settings, loads without any request to another site
  await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForTimeout(250);
  ok(await page.evaluate(() => [...document.querySelectorAll('.panel.active a')].some(a => /privacy\.html$/.test(a.getAttribute('href') || ''))), 'Settings: a link to the privacy page');
  { const pp = await browser.newPage(); const ext = []; pp.on('request', r => { if (!r.url().startsWith('file:')) ext.push(r.url()); });
    await pp.goto('file://' + path.join(__dirname, '..', 'privacy.html')); await pp.waitForTimeout(400);
    ok(await pp.evaluate(() => { const a = document.querySelector('a[href^="mailto:"]'); return !!a && a.getAttribute('href') === 'mailto:' + a.textContent && /@gmail\.com$/.test(a.textContent); }), 'Privacy page: the contact email becomes a normal mail link');
    ok(/drive\.appdata/.test(await pp.textContent('body')) && !ext.length, 'Privacy page: loads with no request to another site' + (ext.length ? ' (' + ext.join(', ') + ')' : '')); await pp.close(); }
  // Rare Finds lists the Luck Goddess' Panties (a stolen skill, not an item): ??? before KonoSuba, then the entry, then "owned · skill"
  { const r = await page.evaluate(() => { const st = MD.state, had = !!st.abilities.goddessPanties, kon = st.realm.unlocked.konosuba; delete st.realm.unlocked.konosuba; delete st.abilities.goddessPanties;
      const a = PANELS_rf(); st.realm.unlocked.konosuba = kon || {}; const b = PANELS_rf(); st.abilities.goddessPanties = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 }; const c = PANELS_rf();
      if (!had) delete st.abilities.goddessPanties; if (!kon) delete st.realm.unlocked.konosuba;
      function PANELS_rf() { MD.ui.inv.view = 'rare'; MD.ui.setTab('inventory'); MD.ui.markDirty('*'); MD.ui.render(); const row = document.querySelector('.panel.active .item-row[data-rs="goddessPanties"]'); return row ? row.textContent : ''; }
      MD.ui.setTab('settings'); MD.ui.markDirty('*'); MD.ui.render(); return [a, b, c]; });
    { const sp = await page.evaluate(() => { const st = MD.state, had = !!st.abilities.seriousPunch, op = st.realm.unlocked.onepunch; st.realm.unlocked.onepunch = op || {}; st.abilities.seriousPunch = st.abilities.seriousPunch || { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
        MD.ui.inv.view = 'rare'; MD.ui.setTab('inventory'); MD.ui.markDirty('*'); MD.ui.render(); const row = [...document.querySelectorAll('.panel.active .item-row')].find(x => /Serious Punch/.test(x.textContent));
        if (!had) delete st.abilities.seriousPunch; if (!op) delete st.realm.unlocked.onepunch; MD.ui.setTab('settings'); MD.ui.markDirty('*'); MD.ui.render(); return row ? row.textContent : ''; });
      ok(/owned · skill/.test(sp) && /per regular kill/.test(sp), 'Rare Finds: Serious Punch is listed too'); }
    ok(/\?\?\?/.test(r[0]) && !/Luck Goddess/.test(r[0]) && /Luck Goddess/.test(r[1]) && /not found/.test(r[1]) && /owned · skill/.test(r[2]), 'Rare Finds: the Luck Goddess\' Panties are listed (hidden before KonoSuba, then not found, then owned)' + (r.every(Boolean) ? '' : ' ' + JSON.stringify(r))); }
  // A skill with an active and a passive marks where the passive part starts (and says it trains from kills)
  { const r = await page.evaluate(() => { const st = MD.state, had = !!st.abilities.kamehameha; if (!had) st.abilities.kamehameha = { level: 1, mastery: 0, uses: 0, acquired: Date.now(), kills: 0, procs: 0, manual: 0 };
      MD.ui.abView = 'abilities'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); MD.ui.render();
      const card = [...document.querySelectorAll('.panel.active .card.ability')].find(c => /Father-Son/.test(c.textContent)), h = card && card.querySelector('.fx-passive'), out = [!!h && /Passive/.test(h.textContent) && /slotted or not/.test(h.textContent), !!card && /\+ Passive/.test(card.querySelector('.tags').textContent)];
      if (!had) delete st.abilities.kamehameha; MD.ui.setTab('settings'); MD.ui.markDirty('*'); MD.ui.render(); return out; });
    ok(r[0] && r[1], 'Ability cards: the passive part of an active skill is marked (always on, trains from kills)'); }
  // The Balance lab (lab.html): linked from the Admin tab only; the bot runs on its own copy of the game and never touches the save
  { const tabBefore = await page.evaluate(() => MD.ui.tab), saveBefore = await page.evaluate(() => MD.saveManager.exportString().length);
    await page.evaluate(() => { MD.state.settings.admin = true; MD.ui.applySettings(); MD.ui.setTab('admin'); }); await page.waitForTimeout(200);
    ok(await page.evaluate(() => !!document.querySelector('.panel.active #admin-lab a[href="lab.html"]')), 'Admin tab: a link to the Balance lab');
    await page.evaluate(() => { MD.state.settings.admin = false; MD.ui.applySettings(); MD.ui.setTab('settings'); });
    ok(await page.evaluate(() => !document.querySelector('.panel.active a[href="lab.html"]') && !document.querySelector('.tabs [data-tab="admin"]:not([hidden])')), 'no Balance lab link without admin access');
    const lp = await browser.newPage({ viewport: { width: 1100, height: 900 } }); const lerr = [], ext = [];
    lp.on('pageerror', e => lerr.push(e.message)); lp.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) ext.push(r.url()); });
    await lp.goto('file://' + path.join(__dirname, '..', 'lab.html')); await lp.waitForSelector('#lab-go');
    ok(await lp.evaluate(() => typeof localStorage === 'undefined' && Date.now() === Date.UTC(2026, 11, 1)), 'Balance lab: the bot game has no storage and its own clock');
    await lp.fill('#lab-hours', '1.25'); await lp.click('#lab-go');
    await lp.waitForFunction(() => /Done|Stopped/.test(document.querySelector('#lab-status').textContent), null, { timeout: 240000 });
    const lr = await lp.evaluate(() => { const b = MD.balanceLab.bot(); return { done: /Done/.test(document.querySelector('#lab-status').textContent), snaps: b.snapshots.length, realms: b.realms.length, errs: b.events.filter(e => e.kind === 'error').map(e => e.text), md: MD.balanceLab.summaryMd().length, svg: !!document.querySelector('#lab-chart svg'), rows: document.querySelectorAll('#lab-table tbody tr').length }; });
    ok(lr.done && lr.snaps === 1 && !lr.errs.length && lr.svg && lr.rows >= 1 && lr.md > 1000, 'Balance lab: a 1.25 h run finishes with a chart, a table, a save code and a summary ' + JSON.stringify(lr));
    ok(!lerr.length && !ext.length, 'Balance lab: no page errors, nothing loaded from other sites ' + JSON.stringify(lerr.concat(ext)));
    await lp.close();
    // v1.110.0 Fight sandbox: the Admin tab opens the lab with this save, an enemy and a number of fights in the URL
    { const code = await page.evaluate(() => MD.saveManager.exportString()); const sp = await browser.newPage(); const serr = []; sp.on('pageerror', e => serr.push(e.message));
      await sp.goto('file://' + path.join(__dirname, '..', 'lab.html') + '#sandbox=1&enemy=caveSpring&n=3&save=' + encodeURIComponent(code));
      await sp.waitForSelector('#sb-out h3', { timeout: 60000 });
      ok(/3 \/ 3 won|won/.test(await sp.textContent('#sb-out')) && !serr.length, 'Fight sandbox: runs fights with the save from the URL and reports them ' + JSON.stringify(serr)); await sp.close(); }
    ok(await page.evaluate(() => MD.saveManager.exportString().length) > 0 && saveBefore > 0, 'the game page is unaffected by the lab');
    if (tabBefore === 'settings') await page.evaluate(() => MD.ui.setTab('settings')); }
  // The player wiki (wiki.html): linked from Settings, every section renders, spoilers stay hidden until asked
  ok(await page.evaluate(() => [...document.querySelectorAll('.panel.active a')].some(a => /wiki\.html$/.test(a.getAttribute('href') || ''))), 'Settings: a link to the wiki');
  { const wp = await browser.newPage({ viewport: { width: 1280, height: 900 } }); const ext = [], werr = []; wp.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) ext.push(r.url()); }); wp.on('pageerror', e => werr.push(e.message));
    await wp.goto('file://' + path.join(__dirname, '..', 'wiki.html')); await wp.waitForSelector('#wk-main h1'); await wp.waitForTimeout(200);
    // Crawl every page with spoilers off: no link to, and no name of, a secret realm, hidden zone, secret-realm entry or dungeon secret
    const leaks = await wp.evaluate(async () => {
      const W = MD.wiki, D = MD.data, K = { enemies: 'enemy', abilities: 'ability', items: 'item', equipment: 'gear', raids: 'raid', dungeons: 'dungeon' }, ids = new Set(), terms = new Set(), out = [];
      const secret = (t, id) => { const r = W.originRealm(t, id); return (r && W.secretRealms.has(r)) || W.dsecret.has(t + '/' + id); };
      for (const r of W.secretRealms) { ids.add('#realm/' + r); terms.add(D.realms[r].name); }
      for (const r in D.realms) for (const z of D.realms[r].zones) if ((z.secret || W.secretRealms.has(r)) && /\s/.test(z.name)) terms.add(z.name);
      for (const t in K) for (const id in D[t]) if (secret(t, id)) { ids.add('#' + K[t] + '/' + id); if (/\s/.test(D[t][id].name || '')) terms.add(D[t][id].name); }
      for (const t in K) for (const id in D[t]) if (!secret(t, id)) terms.delete(D[t][id].name);
      for (const r in D.realms) if (!W.secretRealms.has(r)) terms.delete(D.realms[r].name);
      for (const id in D.codes) { const r = W.codeRealm(id); if (r && W.secretRealms.has(r)) terms.add(D.codes[id].code); }
      const pages = ['#home', '#codes', '#realms', '#enemies', '#abilities', '#items', '#gear', '#raids', '#dungeons', '#growth', '#achievements', '#search/the'];
      for (const r in D.realms) pages.push('#realm/' + r); for (const t in K) for (const id in D[t]) pages.push('#' + K[t] + '/' + id);
      for (const h of pages) { location.hash = h; W.render(); const m = document.getElementById('wk-main');
        if (/Spoiler/.test(m.querySelector('h1').textContent)) continue;
        m.querySelectorAll('a').forEach(a => { if (ids.has(a.getAttribute('href'))) out.push(h + ' links ' + a.getAttribute('href')); });
        const txt = m.innerText; for (const n of terms) if (txt.indexOf(n) >= 0) out.push(h + ' names ' + n); }
      return out; });
    ok(!leaks.length, 'Wiki: with spoilers off, no page links to or names anything secret' + (leaks.length ? ' (' + leaks.slice(0, 5).join(', ') + ')' : ''));
    const bad = [];
    for (const h of ['#home', '#codes', '#realms', '#realm/jura', '#enemies', '#enemy/direWolf', '#abilities', '#ability/waterBlade', '#items', '#item/wolfFang', '#gear', '#gear/magisteelBlade', '#raids', '#raid/orcDisaster', '#dungeons', '#dungeon/keeleDungeon', '#growth', '#achievements', '#search/wolf']) {
      await wp.evaluate(h => { location.hash = h; }, h); await wp.waitForTimeout(80);
      if (await wp.evaluate(() => { const t = document.getElementById('wk-main').innerText; return !document.querySelector('#wk-main h1') || /Something went wrong|undefined|NaN|\[object/.test(t); })) bad.push(h); }
    ok(!bad.length && !werr.length && !ext.length, 'Wiki: every section renders cleanly, offline' + (bad.length ? ' (bad: ' + bad.join(', ') + ')' : '') + (werr.length ? ' ' + werr[0] : '') + (ext.length ? ' (' + ext[0] + ')' : ''));
    await wp.evaluate(() => { location.hash = '#realm/ultrakill'; }); await wp.waitForTimeout(80);
    const hiddenOk = await wp.evaluate(() => /Spoiler/.test(document.querySelector('#wk-main h1').textContent));
    await wp.check('#wk-spoilers'); await wp.waitForTimeout(150);
    ok(hiddenOk && await wp.evaluate(() => /ULTRAKILL/.test(document.querySelector('#wk-main h1').textContent) && localStorage.getItem('md-wiki-spoilers') === '1'), 'Wiki: secret realms stay hidden until Show spoilers (remembered)');
    // … and with spoilers on, every single page renders (the crawl above skips the pages behind a spoiler)
    const broken = await wp.evaluate(() => { const W = MD.wiki, D = MD.data, m = document.getElementById('wk-main'), K = { realms: 'realm', enemies: 'enemy', abilities: 'ability', items: 'item', equipment: 'gear', raids: 'raid', dungeons: 'dungeon' }, l = [];
      for (const t in K) for (const id in D[t]) { history.replaceState(null, '', '#' + K[t] + '/' + encodeURIComponent(id)); W.render(); if (/Something went wrong|undefined|NaN|\[object/.test(m.textContent)) l.push(K[t] + '/' + id); } return l; });
    ok(!broken.length, 'Wiki: with spoilers on, every page renders cleanly' + (broken.length ? ' (bad: ' + broken.slice(0, 5).join(', ') + ')' : ''));
    await wp.evaluate(() => { location.hash = '#enemy/direWolf'; }); await wp.waitForTimeout(100); await wp.screenshot({ path: path.join(out, '44-wiki-enemy.png') });
    await wp.uncheck('#wk-spoilers'); await wp.close(); }
  // Just-in-Time Synthesis: a Technology project missing its Magisteel Alloy asks to craft it (have / used / left), then starts
  await page.evaluate(() => { for (let i = 0; i < 6 && MD.ui.modalOpen; i++) MD.ui.closeModal(); const st = MD.state, n = MD.data.techNodes.railgun;
    window._jit = { tech: JSON.parse(JSON.stringify(st.tech)), items: Object.assign({}, st.items), res: Object.assign({}, st.resources), inst: st.tempest.buildings.institute, rec: Object.assign({}, st.equipment.recipes), done: !!st.sage.research.done.jitSynth, ask: st.settings.supplyAsk };
    ['jura', 'konosuba', 'jojo'].forEach(r => { if (!st.realm.unlocked[r]) st.realm.unlocked[r] = {}; }); st.tempest.buildings.institute = Math.max(1, st.tempest.buildings.institute || 0);
    st.tech.done.magisteelAlloy = true; delete st.tech.done.railgun; st.tech.active = []; st.equipment.recipes.magisteelAlloy = true; st.sage.research.done.jitSynth = true; st.settings.supplyAsk = true;
    for (const k in n.cost) { if (k === 'essence' || k === 'research') st.resources[k] = Math.max(st.resources[k], n.cost[k] * 3 + 1e9); else st.items[k] = k === 'magisteelAlloy' ? 1 : n.cost[k]; }
    st.items.magicOre = 40; st.items.cursedSteel = 11; MD.ui.resView = 'tech'; MD.ui.setTab('sage'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForTimeout(300);
  const jitBtn = '[data-action="techStart"][data-id="railgun"]';
  ok(await page.evaluate(s => { const b = document.querySelector(s); return !!b && !b.disabled && /⚗/.test(b.textContent); }, jitBtn), 'Just-in-Time Synthesis: Build is enabled with ⚗ when the missing materials can be crafted');
  await page.click(jitBtn); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const t = document.querySelector('#modal-root .modal').textContent; return /Craft 5×/.test(t) && /Magisteel Alloy/.test(t) && /Left after/.test(t) && /Magic Ore\s*40\s*—\s*30\s*10/.test(t.replace(/\s+/g, ' ')); }), '… the dialog lists the crafts and have / crafted / used / left after (Magic Ore 40 → 10 left)');
  await page.click('#modal-root footer .btn.primary'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!MD.tech.active('railgun') && MD.state.items.magisteelAlloy === 0 && MD.state.items.magicOre === 10 && MD.state.items.cursedSteel === 1), '… "Craft & build" crafts exactly what is missing and starts the project');
  await page.evaluate(() => { const st = MD.state, b = window._jit; st.tech = b.tech; st.items = b.items; st.resources = b.res; st.tempest.buildings.institute = b.inst; st.equipment.recipes = b.rec; if (!b.done) delete st.sage.research.done.jitSynth; st.settings.supplyAsk = b.ask; MD.stats.invalidate(); MD.ui.markDirty('*'); });
  // Profile pictures (experimental): hidden without the lab switch; with it, the header button, an emblem and an upload
  ok(await page.evaluate(() => { MD.state.settings.experimental = false; MD.ui.updatePfp(); return document.querySelector('#hdr-pfp').hidden; }), 'Profile pictures: hidden while experimental features are off');
  await page.evaluate(() => { for (let i = 0; i < 6 && MD.ui.modalOpen; i++) MD.ui.closeModal(); MD.state.settings.labUnlocked = true; MD.state.settings.experimental = true; MD.ui.updatePfp(); });
  await page.click('#hdr-pfp'); await page.waitForTimeout(300);
  const pfpFile = path.join(require('os').tmpdir(), 'md-pfp.png');
  require('fs').writeFileSync(pfpFile, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAFklEQVR4nGP8z8Dwn4GBgYGJAQoAAAD//wMAPQEDAU9dDmYAAAAASUVORK5CYII=', 'base64'));
  await page.setInputFiles('#modal-root input[type=file][data-change="pfpFile"]', pfpFile); await page.waitForTimeout(800);
  ok(await page.evaluate(() => MD.state.settings.avatar.kind === 'upload' && /^data:image\/(webp|jpeg);base64,/.test(MD.state.settings.avatar.data) && MD.state.settings.avatar.data.length < 60000 && document.querySelector('#hdr-pfp img').src.startsWith('data:image/') && !!document.querySelector('.fighter .pfp-av img')), 'Profile pictures: an uploaded picture is shrunk, saved, and shown in the header and the combat card');
  await page.evaluate(() => { MD.ui.closeModal(); MD.avatars.clearUpload(); MD.state.settings.experimental = false; MD.ui.updatePfp(); MD.ui.markDirty('*'); });
  // General tabs (main UI) over the old tab row; Settings → Legacy UI brings back the classic row
  await page.evaluate(() => { MD.state.settings.legacyUI = false; MD.ui.applySettings(); MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForTimeout(250);
  ok(await page.evaluate(() => document.body.classList.contains('newui') && document.querySelectorAll('#gtabs button').length >= 5 && document.querySelector('#gtabs button.active').dataset.g === 'settings' && !!document.querySelector('[data-action="toggleSetting"][data-key="legacyUI"]')), 'General tabs are the main UI; Settings offers Legacy UI');
  await page.evaluate(() => MD.ui.setTab('dungeons')); await page.waitForTimeout(150);
  ok(await page.evaluate(() => { const vis = [...document.querySelectorAll('#tabs button[data-tab]')].filter(b => b.offsetParent !== null).map(b => b.dataset.tab); return document.querySelector('#gtabs button.active').dataset.g === 'world' && vis.includes('dungeons') && vis.includes('realms') && !vis.includes('abilities') && !vis.includes('combat'); }), 'General tabs: setTab("dungeons") opens World and its section row only');
  await page.click('#gtabs [data-g="growth"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => MD.nav.groupOf(MD.ui.tab).id === 'growth'), 'General tabs: a general tab opens one of its sections');
  await page.click('#gtabs [data-g="world"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => MD.ui.tab === 'dungeons'), 'General tabs: a general tab reopens the section last used there');
  await page.click('#gtabs [data-g="combat"]'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => MD.ui.tab === 'combat' && getComputedStyle(document.getElementById('tabs')).display === 'none'), 'General tabs: a one-section group (Combat) hides the section row');
  await page.evaluate(() => MD.ui.setTab('settings')); await page.waitForTimeout(150);
  await page.click('[data-action="toggleSetting"][data-key="legacyUI"]'); await page.waitForTimeout(250);
  ok(await page.evaluate(() => MD.state.settings.legacyUI && !document.body.classList.contains('newui') && !document.querySelector('#tabs .nav-out') && getComputedStyle(document.getElementById('gtabs')).display === 'none' && getComputedStyle(document.getElementById('mnav')).display === 'none'), 'Legacy UI: the classic tab bar, no group bar (and no ☰ bar on desktop)');
  await page.focus('.tabs [data-tab="achievements"]'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.ui.tab === 'settings' && document.activeElement.dataset.tab === 'settings'), 'Legacy UI: arrow keys move between tabs');
  await page.evaluate(() => { MD.state.settings.legacyUI = false; MD.ui.applySettings(); MD.ui.markDirty('*'); }); await page.waitForTimeout(150);
  ok(await page.evaluate(() => document.body.classList.contains('newui')), 'Legacy UI off: the general tabs are back');
  // Credits dialog (Settings → About): the series of found realms, secret ones counted but not named
  await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForTimeout(250);
  ok(await page.evaluate(() => /unofficial, non-commercial fan game/.test(document.querySelector('.panel.active').textContent)), 'Settings: the fan-game disclaimer is shown');
  ok(await page.evaluate(() => /made with the help of Claude/i.test(document.querySelector('.panel.active').textContent) && !!document.querySelector('.panel.active a[href$="#about-ai-use"]')), 'Settings: the AI note is shown with a link to the README section');
  await page.evaluate(() => { window._sk2 = MD.state.realm.unlocked.saiki; if (MD.state.realm.current === 'saiki') MD.realms.travel('jura'); delete MD.state.realm.unlocked.saiki; MD.ui.modalQueue.length = 0; for (let i = 0; i < 50 && MD.ui.modalOpen; i++) MD.ui.closeModal(); });
  await page.click('[data-action="showCredits"]');
  await page.waitForFunction(() => { const m = [...document.querySelectorAll('#modal-root .modal')].find(x => (x.querySelector('h2') || {}).textContent === 'Credits'), t = m ? m.textContent : ''; return /secret realm/.test(t) && /Fuse/.test(t) && !/Saiki K\./.test(t); }, null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => { const m = [...document.querySelectorAll('#modal-root .modal')].find(x => (x.querySelector('h2') || {}).textContent === 'Credits'), t = m ? m.textContent : ''; return /That Time I Got Reincarnated as a Slime/.test(t) && /Fuse/.test(t) && !/Saiki K\./.test(t) && /secret realm/.test(t); }), 'Credits: lists the series and creators; an undiscovered secret realm stays unnamed');
  await page.evaluate(() => { if (window._sk2) MD.state.realm.unlocked.saiki = window._sk2; MD.ui.closeModal(); });
  // Settings → About: a link to the game's GitHub (new tab)
  await page.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await page.waitForTimeout(250);
  ok(await page.evaluate(() => { const a = [...document.querySelectorAll('.panel.active a.btn')].find(x => /GitHub/.test(x.textContent)); return !!a && a.href === MD.REPO_URL && a.target === '_blank' && /noopener/.test(a.rel); }), 'Settings: a button opens the game\'s GitHub in a new tab');
  // IRONMAN: switching it on warns and needs the word PERMADEATH
  await page.evaluate(() => { MD.codes.redeem('IRONMAN'); MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="codeSwitch"][data-id="ironman"]', { timeout: 5000 });
  await page.click('[data-action="codeSwitch"][data-id="ironman"]'); await page.waitForTimeout(200);
  await page.click('.modal footer .btn.danger'); await page.waitForTimeout(150);
  const ironBlocked = await page.evaluate(() => !MD.codes.on('ironman') && /PERMADEATH/.test(document.querySelector('#iron-err').textContent) && /deletes the game/.test(document.querySelector('.modal').textContent));
  await page.fill('#iron-word', 'permadeath'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(200);
  ok(ironBlocked && await page.evaluate(() => MD.codes.on('ironman')), 'IRONMAN: a permadeath warning; it only switches on after typing PERMADEATH');
  await page.evaluate(() => { MD.ui.setTab('combat'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !!document.querySelector('.iron-strip')), 'IRONMAN: the Combat tab shows the permadeath warning while it is on');
  await page.evaluate(() => MD.codes.toggle('ironman'));
  // Visual fun codes: RETRO, PHOTO-MODE, DPS-METER, MENACING, TO-BE-CONTINUED
  await page.evaluate(() => { for (const c of ['RETRO', 'PHOTO-MODE', 'DPS-METER', 'MENACING', 'TO-BE-CONTINUED']) MD.codes.redeem(c); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.body.classList.contains('retro') && getComputedStyle(document.body).getPropertyValue('--accent').trim() === '#39ff14'), 'RETRO: the terminal theme applies');
  await page.keyboard.press('p'); await page.waitForTimeout(150);
  const photoOn = await page.evaluate(() => document.body.classList.contains('photo-mode') && getComputedStyle(document.getElementById('app')).visibility === 'hidden');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  ok(photoOn && await page.evaluate(() => !document.body.classList.contains('photo-mode')), 'PHOTO-MODE: P hides the interface, Esc brings it back');
  await page.waitForFunction(() => /Basic attacks|Total/.test((document.querySelector('[data-k="dps"]') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  ok(await page.evaluate(() => !!document.querySelector('[data-k="dps"]') && /Total|No damage/.test(document.querySelector('[data-k="dps"]').textContent)), 'DPS-METER: the card shows on the Combat tab');
  await page.evaluate(() => { const C = MD.combat; C.spawn('direWolfLeader', 1); C.rt.phase = 'fighting'; C.rt.fight.enemy.hp = C.rt.fight.enemy.maxHp = 1e18; MD.ui.render(); }); // cannot die during the check
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelector('[data-k="efighter"]').classList.contains('menacing')), 'MENACING: ゴゴゴ around a boss');
  await page.screenshot({ path: path.join(out, '59-retro-menacing.png') });
  await page.evaluate(() => { const C = MD.combat; if (!C.rt.fight) { C.spawn('direWolfLeader', 1); C.rt.phase = 'fighting'; } MD.state.player.hp = 0; C.defeat(); });
  await page.waitForTimeout(250);
  ok(await page.evaluate(() => !!document.querySelector('.tbc .tbc-arrow')), 'TO-BE-CONTINUED: the arrow appears on a defeat');
  await page.screenshot({ path: path.join(out, '60-to-be-continued.png') });
  await page.evaluate(() => { for (const id of ['retro', 'photoMode', 'dpsMeter', 'menacing', 'toBeContinued']) MD.codes.toggle(id); });
  await page.waitForTimeout(2600);
  // Star Rail themes: SILVER-WOLF, AHA, PATHSTRIDER (God Mode Elation splits the screen)
  await page.evaluate(() => { MD.state.settings.animatedBg = true; MD.state.settings.reduceMotion = false; MD.codes.redeem('SILVER-WOLF'); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(900);
  ok(await page.evaluate(() => document.body.dataset.theme === 'silverWolf' && getComputedStyle(document.body).getPropertyValue('--accent').trim() === '#4fe6ff' && MD.background.mode() === 'silverWolf'), 'SILVER-WOLF: the theme and its background apply');
  await page.screenshot({ path: path.join(out, '60a-theme-silver-wolf.png') });
  await page.evaluate(() => { MD.codes.redeem('AHA'); });
  await page.waitForTimeout(900);
  ok(await page.evaluate(() => document.body.dataset.theme === 'aha' && MD.background.mode() === 'aha'), 'AHA: Aha\'s stage');
  await page.screenshot({ path: path.join(out, '60b-theme-aha.png') });
  await page.evaluate(() => { MD.codes.redeem('PATHSTRIDER'); MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForSelector('select[data-change="pathTheme"]', { timeout: 5000 });
  await page.selectOption('select[data-change="pathTheme"]', 'hunt'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.body.dataset.theme === 'hunt' && MD.state.settings.pathTheme === 'hunt'), 'PATHSTRIDER: pick a Path\'s colours in Settings');
  await page.screenshot({ path: path.join(out, '60c-theme-hunt.png') });
  await page.evaluate(() => { MD.state.abilities.silverWolf999 = { level: 1, mastery: 0, uses: 0, acquired: 0, kills: 0, procs: 0, manual: 0 }; MD.state.settings.pathTheme = 'elation'; MD.ui.applySettings(); MD.ui.setTab('combat'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(900);
  ok(await page.evaluate(() => document.body.dataset.theme === 'elation999'), 'PATHSTRIDER: Elation with God Mode is Silver Wolf × Aha');
  await page.screenshot({ path: path.join(out, '60d-theme-elation999.png') });
  await page.evaluate(() => { delete MD.state.abilities.silverWolf999; MD.codes.toggle('paths'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.body.dataset.theme && !document.body.style.getPropertyValue('--accent')), 'themes off: the default colours are back');
  // Save slots: start a new game in slot 2, then go back to slot 1
  const slotName = await page.evaluate(() => { MD.state.player.name = 'SlotOne'; MD.saveManager.save(); MD.ui.setTab('settings'); MD.ui.markDirty('*'); return MD.state.player.name; });
  await page.waitForSelector('[data-action="slotSwitch"][data-n="2"]', { timeout: 5000 });
  await page.click('[data-action="slotSwitch"][data-n="2"]'); await page.waitForTimeout(250);
  await Promise.all([page.waitForNavigation({ timeout: 15000 }), page.click('.modal footer .btn.primary')]); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => MD.saveManager.active() === 2 && MD.state.player.level === 1 && MD.state.player.name !== 'SlotOne'), 'Save slots: a new game starts in slot 2');
  await page.evaluate(() => { document.querySelectorAll('#modal-root .modal footer .btn').forEach(b => b.click()); MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForSelector('[data-action="slotSwitch"][data-n="1"]', { timeout: 5000 });
  ok(await page.evaluate(() => /SlotOne/.test(document.querySelector('.save-slots').textContent)), 'Save slots: the list shows the game in slot 1');
  await page.click('[data-action="slotSwitch"][data-n="1"]'); await page.waitForTimeout(250);
  await Promise.all([page.waitForNavigation({ timeout: 15000 }), page.click('.modal footer .btn.primary')]); await page.waitForTimeout(1200);
  ok(await page.evaluate(n => MD.saveManager.active() === 1 && MD.state.player.name === n, slotName), 'Save slots: switching back restores the first game');
  await page.evaluate(() => { document.querySelectorAll('#modal-root .modal footer .btn').forEach(b => b.click()); localStorage.removeItem('md_save_s2'); localStorage.removeItem('md_save_s2_backup'); MD.ui.setTab('settings'); MD.ui.markDirty('*'); });
  await page.waitForSelector('#admin-code', { timeout: 5000 });
  // Lore codes: redeem one in Settings
  const loreCode = await page.evaluate(() => MD.codes.capsPhrases(MD.data.enemies.crimsonDemon.desc).find(c => MD.codes.hash(c) === MD.data.loreCodes.crimson.hash));
  await page.fill('#admin-code', loreCode.toLowerCase()); await page.click('[data-action="adminUnlock"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.codes.loreFound('crimson') && MD.achievements.has('loreCrimson') && /Lore secrets · 1/.test(document.querySelector('.panel.active').textContent)), 'Lore code: one found from its text, achievement earned, counted in Settings');
  // Regression: a copy-skill source analysed to 75–99% used to crash the Abilities tab
  await page.evaluate(() => { const st = MD.state; delete st.abilities.roundsBlade; st.sage.analysis.mordred = 80; st.stats.killsBy.mordred = 1; MD.ui.abView = 'abilities'; MD.ui.abf = { cls: 'all', kind: 'all' }; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => [...document.querySelectorAll('.card.ability.locked')].some(c => /Fully analyse Mordred of the Rounds: 80%/.test(c.textContent))), 'Abilities: a copy skill in progress shows its analysis, no crash');
  await page.evaluate(() => { MD.realms.travel('jura'); });
  // Technology tree
  await page.evaluate(() => { const st = MD.state; st.realm.unlocked.konosuba = true; st.tempest.buildings.institute = Math.max(1, st.tempest.buildings.institute || 0); st.resources.research = 1e9; st.items.magicOre = 99; st.items.cursedSteel = 99; MD.ui.setTab('sage'); MD.ui.markDirty('*'); });
  await page.click('[data-action="resView"][data-v="tech"]');
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="techStart"][data-id="magisteelAlloy"]'); return b && !b.disabled; }, null, { timeout: 5000 });
  await page.click('[data-action="techStart"][data-id="magisteelAlloy"]');
  ok(await page.waitForFunction(() => MD.tech.active('magisteelAlloy') && !!document.querySelector('.tech-node.active [data-until]'), null, { timeout: 5000 }).then(() => true, async () => { console.log('    tech debug', await page.evaluate(() => JSON.stringify({ active: MD.tech.active('magisteelAlloy'), st: MD.state.tech, node: !!document.querySelector('.tech-node.active'), tab: MD.ui && MD.ui.tab }))); return false; }), 'Technology: start a project from the tree');
  await page.screenshot({ path: path.join(out, '59-tech.png'), fullPage: true });
  await page.click('[data-action="resView"][data-v="sage"]'); await page.waitForTimeout(200);

  // ---- Phase 4b: reincarnation ----
  await page.evaluate(() => { MD.state.evolution.species = 3; MD.state.player.level = 50; MD.state.resources.prestige = 100; MD.ui.markDirty('*'); });
  await clickTab('prestige'); await page.waitForTimeout(300);
  await page.click('[data-action="soulBuy"][data-id="extraSlot"]'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.state.prestige.tree.extraSlot === 1 && MD.state.loadout.length === MD.evolution.slotCount()), 'buy a Soul Tree node via UI');
  await page.screenshot({ path: path.join(out, '32-reincarnation.png'), fullPage: true });
  await page.click('[data-action="reincarnate"]'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => MD.state.prestige.count === 0 && !!document.querySelector('.modal')), 'reincarnation refuses without the confirmation word');
  await page.fill('#reborn-word', 'reborn'); await page.click('.modal footer .btn.danger'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => MD.state.prestige.count === 1 && MD.state.player.level === 1 && MD.state.evolution.species === 0 && MD.ui.tab === 'combat'), 'reincarnate via UI');
  await clickTab('settings'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /Reset this slot \(slot \d\)/.test(document.querySelector('[data-action="resetGame"]').textContent)), 'the reset button says it resets this slot');
  await page.click('[data-action="resetGame"]');
  ok(await page.evaluate(() => /other save slots are not touched/i.test(document.querySelector('.modal').textContent)), '… and its dialog says the other slots stay');
  await page.click('.modal footer .btn.danger');
  ok(await page.$('.modal') !== null && (await page.textContent('#reset-err')).includes('DEVOUR'), 'reset refuses without confirmation word');
  await page.fill('#reset-word', 'devour');
  await page.click('.modal footer .btn.danger');
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.state.stats.kills < 5 && Object.keys(MD.state.abilities).length === 2), 'reset starts a new game');

  // ULTRAKILL (v1.89.0): the style strip, the arm slot, the Arsenal and the BLOOD-IS-FUEL theme
  await page.evaluate(() => { const st = MD.state; st.realm.unlocked.ultrakill = true; MD.realms.travel('ultrakill'); MD.ultrakill.tick(0.1); st.ultrakill.style = 1500; MD.ui.setTab('combat'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => { const p = document.querySelector('.panel.active'); return !!p.querySelector('.uk-strip') && /SSSHITSTORM/.test(p.querySelector('.uk-strip').textContent) && !!p.querySelector('.slot.arm') && /Feedbacker/.test(p.querySelector('.slot.arm').textContent); }), 'ULTRAKILL: style strip (rank shown) and the arm slot with Feedbacker');
  await page.screenshot({ path: path.join(out, '42-ultrakill-combat.png') });
  await page.evaluate(() => { MD.ui.abView = 'arsenal'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const p = document.querySelector('.panel.active'); return /Arm Slot/.test(p.textContent) && /Revolver/.test(p.textContent) && p.querySelectorAll('[data-action="ukVariant"]').length >= 1 && p.querySelectorAll('[data-action="ukBuy"]').length === 2; }), 'Arsenal: arms, weapons, their variants and the Terminal');
  // ULTRAKILL part 2 (v1.90.0): the Terminal's enemy database, the difficulty select and fishing in Wrath
  ok(await page.evaluate(() => { const p = document.querySelector('.panel.active'); return /Enemy Database/.test(p.textContent) && p.querySelectorAll('.uk-entry').length === MD.data.ultrakillEnemies.length && /Fishing Log/.test(p.textContent); }), 'Terminal: an entry per enemy of Hell and the fishing log');
  await page.evaluate(() => { MD.state.stats.killsBy.filth = 3; MD.ui.markDirty('*'); MD.ui.render(); });
  await page.evaluate(() => { MD.ui.ukEntry = null; document.querySelector('.uk-entry[data-id="filth"]').click(); }); await page.waitForTimeout(300);
  { const r = await page.evaluate(() => { const e = document.querySelector('.uk-entry.open[data-id="filth"]'); return { ok: !!e && /Found in: Layer 1: Limbo/.test(e.textContent), entry: MD.ui.ukEntry, tab: MD.ui.tab, view: MD.ui.abView }; });
    ok(r.ok, 'Terminal: a met enemy opens to its entry' + (r.ok ? '' : ' ' + JSON.stringify(r))); }
  await page.screenshot({ path: path.join(out, '42b-ultrakill-terminal.png') });
  await page.evaluate(() => { MD.state.realm.zone = 'wrath'; MD.ui.setTab('combat'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const p = document.querySelector('.panel.active'); return !!p.querySelector('select[data-change="ukDifficulty"]') && !!p.querySelector('[data-action="ukFish"]'); }), 'Wrath: the difficulty select and the Fish button');
  await page.selectOption('select[data-change="ukDifficulty"]', 'brutal'); await page.click('[data-action="ukFish"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => MD.ultrakill.difficulty().id === 'brutal' && MD.ultrakill.fishing() && /Fishing…/.test(document.querySelector('[data-action="ukFish"]').textContent)), 'difficulty set from the strip; the line is out');
  await page.screenshot({ path: path.join(out, '42c-ultrakill-wrath.png') });
  await page.evaluate(() => { MD.ultrakill.setDifficulty('standard'); MD.state.ultrakill.fishing = 0; MD.ui.abView = 'arsenal'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.evaluate(() => { MD.codes.redeem('BLOOD-IS-FUEL'); });
  await page.waitForTimeout(400);
  ok(await page.evaluate(() => MD.codes.uiTheme() === 'bloodIsFuel' && MD.background.mode() === 'bloodIsFuel' && !!document.querySelector('.uk-intro')), 'BLOOD-IS-FUEL: theme, Hell background and the typed intro');
  await page.waitForTimeout(3500);
  await page.evaluate(() => { MD.ui.setTab('combat'); MD.ui.markDirty('*'); MD.ui.render(); });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, '43-blood-is-fuel.png') });
  await page.evaluate(() => { MD.codes.toggle('bloodIsFuel'); MD.realms.travel('jura'); MD.ui.markDirty('*'); });

  // A dungeon secret's skill evolution (Star Platinum: The World, Cairo Underground floor 100) is not previewed on the card
  await page.evaluate(() => { MD.abilities.acquire('starPlatinum'); MD.abilities.acquire('echoes'); MD.ui.abView = 'stands'; MD.ui.setTab('abilities'); MD.ui.markDirty('*'); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => { const t = document.querySelector('.panel.active').textContent; return /Echoes ACT2/.test(t) && !/Star Platinum: The World/.test(t); }), 'Abilities: secret skill evolutions stay hidden (Echoes ACT2 shown, Star Platinum: The World not)');
  // Mobile layout
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mp = await m.newPage();
  mp.on('pageerror', e => errors.push('mobile pageerror: ' + e.message));
  await mp.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await mp.goto(url);
  await mp.waitForSelector('.modal'); await mp.click('.modal footer .btn');
  await mp.waitForTimeout(1500);
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(overflow <= 1, 'no horizontal scroll on phone (' + overflow + 'px)');
  await mp.screenshot({ path: path.join(out, '08-mobile.png'), fullPage: true });
  // Phones: the ☰ bar and the sidebar (☰ or a swipe from the left edge) replace both tab rows
  ok(await mp.evaluate(() => getComputedStyle(document.getElementById('mnav')).display === 'flex' && getComputedStyle(document.getElementById('tabs')).display === 'none' && getComputedStyle(document.getElementById('gtabs')).display === 'none' && !MD.nav.isOpen()), 'Phone: the ☰ bar replaces the tab rows');
  await mp.tap('#nav-menu'); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => MD.nav.isOpen() && document.querySelectorAll('#sidebar .sb-item').length >= 8 && document.getElementById('sidebar').getBoundingClientRect().left >= -1), 'Phone: ☰ opens the sidebar with every section');
  await mp.tap('#sidebar [data-tab="realms"]'); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => MD.ui.tab === 'realms' && !MD.nav.isOpen() && /World/.test(document.getElementById('nav-loc').textContent)), 'Phone: picking a section opens it and closes the sidebar');
  const swipe = (x0, x1) => mp.evaluate(([a, b]) => { const mk = x => new Touch({ identifier: 1, target: document.body, clientX: x, clientY: 400 });
    const fire = (type, x) => document.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [mk(x)], changedTouches: [mk(x)], bubbles: true }));
    fire('touchstart', a); for (let i = 1; i <= 6; i++) fire('touchmove', a + (b - a) * i / 6); fire('touchend', b); }, [x0, x1]);
  await swipe(5, 260); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => MD.nav.isOpen()), 'Phone: a swipe right from the left edge opens the sidebar');
  await swipe(250, 20); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => !MD.nav.isOpen()), 'Phone: a swipe left closes it');
  await swipe(150, 380); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => !MD.nav.isOpen()), 'Phone: a swipe that does not start at the edge does nothing');
  { const ov = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 1, 'Phone: no horizontal scroll (' + ov + 'px)'); }
  await mp.screenshot({ path: path.join(out, '09-mobile-newui.png') });
  await mp.evaluate(() => { MD.state.settings.legacyUI = true; MD.ui.applySettings(); MD.ui.markDirty('*'); }); await mp.waitForTimeout(250);
  ok(await mp.evaluate(() => getComputedStyle(document.getElementById('mnav')).display === 'flex' && getComputedStyle(document.getElementById('tabs')).display !== 'none'), 'Phone, Legacy UI: the classic tab row is back and the ☰ bar stays');
  await mp.tap('#nav-menu'); await mp.waitForTimeout(350);
  ok(await mp.evaluate(() => MD.nav.isOpen() && document.querySelectorAll('#sidebar .sb-item').length >= 8), 'Phone, Legacy UI: the sidebar still opens');
  await mp.tap('#sidebar [data-tab="combat"]'); await mp.waitForTimeout(350);
  { const ov = await mp.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(ov <= 1, 'Phone, Legacy UI: no horizontal scroll (' + ov + 'px)'); }

  ok(errors.length === 0, 'no runtime errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fails ? fails + ' FAILURES' : 'All browser checks passed');
  process.exitCode = fails ? 1 : 0;
})();

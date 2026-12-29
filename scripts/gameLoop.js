/* gameLoop.js — the single timer. Fixed-step simulation, throttled rendering, autosave.
   Gaps longer than GAP_SEC (sleep, suspended tab) are handed to the offline model at full efficiency. */
(function (MD) {
  'use strict';
  const STEP = 0.1, TICK_MS = 100, MAX_STEPS = 50, GAP_SEC = 5, RENDER_MS = 200;
  let handle = null, last = 0, acc = 0, lastRender = 0, saveTimer = 0;

  const L = MD.loop = {
    STEP,
    /** Advance every system by dt seconds. Pure logic: safe to call from tests. */
    simulate(dt) {
      MD.resources.produce(dt);
      MD.sage.tickResearch(dt);
      MD.combat.step(dt);
      MD.evolution.tick(dt);
      MD.automation.tick(dt);
      MD.realms.tick(dt);
      MD.equipment.tick(dt);
      MD.expeditions.tick(dt);
      MD.tower.tick();
      MD.tempest.tick(dt);
      MD.tourism.tick(dt); MD.labyrinth.tick(dt);
      MD.fate.tick(dt);
      MD.kitchen.tick(); MD.senshi.tick(); MD.jujutsu.tick(); MD.saiki.tick(dt); MD.ultrakill.tick(dt); MD.abyss.tick(dt); MD.tes.tick(dt); MD.diaries.tick(); MD.evolution.pathTick();
      MD.cabbage.tick();
      MD.caravans.tick(); MD.army.tick();
      MD.pups.tick();
      MD.utility.tick(dt); // utility skills (Food Chain, autopilots, the time bank)
      MD.tech.tick();
      MD.cloud.tick(dt);
      MD.ciel.tick(dt);
      MD.starrail.tick(dt); // Silver Wolf LV.999: God Mode when everything is done
      MD.grailWar.tick(dt); MD.grailWar.sealTick(); // Grail War automation research (live only)
      MD.rareFinds.tick(dt); MD.system.tick(dt); MD.styles.tick(); MD.simrun.tick(); MD.achievements.tick(dt); MD.codes.tickSplits(); MD.codes.tick(); MD.ascension.tick(dt); MD.rift.tick();
      if (MD.admin.god()) { const s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; }
      MD.state.meta.playtime += dt; MD.statistics.tick(dt);
    },
    tick() {
      const now = Date.now();
      let dt = (now - last) / 1000; last = now;
      if (!(dt > 0)) dt = 0;
      if (dt > GAP_SEC) {
        const sum = MD.offline.apply(dt, { efficiency: 1 });
        acc = 0;
        if (sum && sum.seconds >= 60) MD.bus.emit('offline:summary', sum);
      } else {
        acc += dt * (MD.admin ? MD.admin.rate() : 1) * MD.rareFinds.speed(); // Coffee Jelly: twice as fast
        let n = 0;
        while (acc >= STEP && n < MAX_STEPS) { L.simulate(STEP); acc -= STEP; n++; }
        if (n >= MAX_STEPS) acc = 0;
      }
      MD.state.meta.lastTick = now;
      saveTimer += dt;
      if (saveTimer >= MD.state.settings.autosaveSec) { saveTimer = 0; MD.saveManager.save(); }
      if (now - lastRender >= RENDER_MS && MD.ui) { lastRender = now; MD.ui.render(); }
    },
    start() {
      if (handle) return false; // never create a second timer
      last = Date.now(); acc = 0; saveTimer = 0;
      handle = setInterval(() => { try { L.tick(); } catch (e) { console.error('[loop]', e); } }, TICK_MS);
      return true;
    },
    stop() { if (handle) { clearInterval(handle); handle = null; } },
    running() { return !!handle; },
    resetSaveTimer() { saveTimer = 0; }
  };
})(window.MD);

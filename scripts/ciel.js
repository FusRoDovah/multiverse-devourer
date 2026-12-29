/* ciel.js — the wisdom skill takes over repetitive dungeon and raid work.
   Raphael: picks dungeon rooms, boons and event answers for you (you still start and leave runs yourself).
   Ciel:    additionally runs whole operations — dungeon delves up to your best floor (leaving with the satchel when the
            odds turn), and farming raids you have already cleared (crafting keys when needed).
   Live play only: nothing here runs offline. One automatic activity at a time.
   state.ciel = { rooms, risk, dungeon:{ on, id, target }, raid:{ on, id }, log:[{t,text}], stats:{ runs, raids } } */
(function (MD) {
  'use strict';
  const RISK = { cautious: { label: 'Cautious', margin: 3 }, balanced: { label: 'Balanced', margin: 1.8 }, bold: { label: 'Bold', margin: 1.2 } };
  const BOON_PRIORITY = { might: 3, precision: 2.8, arcana: 2.7, haste: 2.6, vigor: 2.5, ward: 2.4, renewal: 2.2, vampiric: 2, greed: 1.8, focus: 1.5 };
  let acc = 0, waitUntil = 0, deaths = 0;

  const CI = MD.ciel = {
    RISK,
    st() { return MD.state.ciel; },
    /** Raphael or higher: automatic room/boon/event choices. */
    canPick() { return MD.evolution.tier('greatSage') >= 1; },
    /** Ciel: automatic dungeon and raid operations. */
    canOperate() { return MD.evolution.ciel(); },
    log(text) {
      const L = CI.st().log; L.unshift({ t: Date.now(), text }); if (L.length > 30) L.length = 30;
      MD.log('◈ ' + text, 'sage'); MD.bus.emit('ciel:changed');
    },
    busy() { return MD.dungeons.active() || MD.raids.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active(); },

    /* ---------- Settings ---------- */
    set(path, value) {
      const st = CI.st();
      if (path === 'rooms') st.rooms = !!value;
      else if (path === 'risk' && RISK[value]) st.risk = value;
      else if (path === 'dungeon.on') { st.dungeon.on = !!value && CI.canOperate(); if (st.dungeon.on) { st.raid.on = false; deaths = 0; waitUntil = 0; } }
      else if (path === 'dungeon.id' && MD.data.dungeons[value]) st.dungeon.id = value;
      else if (path === 'dungeon.target') st.dungeon.target = Math.max(0, Math.floor(+value || 0));
      else if (path === 'raid.on') { st.raid.on = !!value && CI.canOperate(); if (st.raid.on) { st.dungeon.on = false; waitUntil = 0; } }
      else if (path === 'raid.id' && MD.data.raids[value]) st.raid.id = value;
      else return false;
      MD.bus.emit('ciel:changed');
      return true;
    },
    /** Floor the delve stops at: the target if set, never deeper than your best floor so far. */
    floorLimit(id) { const best = MD.state.dungeons.best[id] || 0, t = CI.st().dungeon.target; return t > 0 ? Math.min(t, best) : best; },
    farmableRaids() { return Object.keys(MD.data.raids).filter(id => !MD.data.raids[id].duel && (MD.state.raids.cleared[id] || 0) > 0 && MD.raids.unlocked(id)); },

    /* ---------- Room, boon and event choices (Raphael and Ciel) ---------- */
    /** Safety margin of a fight from current HP (Great Sage's odds model). */
    margin(enemyId, mult, room) {
      const o = MD.combat.estimate(MD.data.enemies[enemyId], mult, null, { room }), s = MD.stats.get();
      const hpShare = Math.max(0.05, MD.state.player.hp / s.maxHp);
      return o.ttk > 0 ? o.tte * hpShare / o.ttk : 99;
    },
    /** Index of the best room, or -1 when no room is safe enough. */
    pickRoom() {
      const run = MD.dungeons.run(); if (!run) return -1;
      const s = MD.stats.get(), hp = MD.state.player.hp / s.maxHp, need = RISK[CI.st().risk].margin;
      let best = -1, score = -Infinity;
      run.choices.forEach((r, i) => {
        let sc;
        if (r.enemy) { const m = CI.margin(r.enemy, r.mult, r); if (m < need * (r.type === 'elite' ? 1.3 : 1)) return; sc = (r.type === 'elite' ? 7 : r.type === 'boss' ? 6 : 4) + Math.min(2, m / need - 1); }
        else if (r.type === 'rest') sc = hp < 0.5 ? 9 : hp < 0.8 ? 5 : 0.5;
        else if (r.type === 'treasure') sc = 6;
        else if (r.type === 'event') sc = 3;
        else sc = 1;
        if (sc > score) { score = sc; best = i; }
      });
      return best;
    },
    pickBoon(choices) {
      const have = {}; for (const b of MD.dungeons.run().boons) have[b] = (have[b] || 0) + 1;
      const usesAbilities = MD.state.loadout.some(id => id && (MD.data.abilities[id].active || {}).kind === 'damage');
      const val = b => (BOON_PRIORITY[b] || 1) * Math.pow(0.85, have[b] || 0) + (b === 'arcana' && usesAbilities ? 0.5 : 0) + (b === 'greed' && CI.st().dungeon.on ? 0.6 : 0);
      return choices.slice().sort((a, b) => val(b) - val(a))[0];
    },
    pickEvent(ev) {
      const hp = MD.state.player.hp / MD.stats.get().maxHp, risk = CI.st().risk;
      if (ev === 'shrine') return hp > 0.6 ? 'bleed' : 'leave';
      if (ev === 'gambler') return risk === 'bold' ? 'bet' : 'leave';
      if (ev === 'spring') return hp < 0.8 ? 'sip' : 'bottle';
      return 'leave';
    },
    /** One decision step inside a running dungeon. Returns true if something was done. */
    stepDungeon() {
      const DG = MD.dungeons, run = DG.run(); if (!run || run.room) return false;
      if (run.boonChoice) { const b = CI.pickBoon(run.boonChoice); DG.takeBoon(b); return true; }
      if (run.ask) { const h = DG.hook(run.id, 'pick'); DG.answer(h ? h(run, run.ask) : run.ask.options[0]); return true; }
      if (run.event) { DG.resolveEvent(CI.pickEvent(run.event)); return true; }
      if (!DG.canChoose()) return false;
      const op = CI.canOperate() && CI.st().dungeon.on;
      // Ciel's delve ends at its floor limit
      if (op && run.floor > CI.floorLimit(run.id)) { const f = run.floor - 1; DG.leave(); CI.log('Delve complete: ' + DG.def(run.id).name + ' to floor ' + f + '. Satchel secured.'); CI.st().stats.runs++; waitUntil = Date.now() + 3000; return true; }
      const i = CI.pickRoom();
      if (i < 0) {
        if (op) { DG.leave(); CI.log('Floor ' + run.floor + ' looks too dangerous (' + RISK[CI.st().risk].label + '). Left with the satchel.'); CI.st().stats.runs++; waitUntil = Date.now() + 5000; return true; }
        if (!run.cielWarned) { run.cielWarned = run.floor; MD.log('◈ Great Sage: no room on this floor is safe enough. Consider leaving with your satchel.', 'sage'); }
        return false;
      }
      DG.choose(i);
      return true;
    },

    /* ---------- Operations (Ciel) ---------- */
    startDungeon() {
      const st = CI.st(), id = st.dungeon.id;
      if (!id || !MD.dungeons.unlocked(id)) { CI.log('Dungeon operation stopped: pick an unlocked dungeon.'); st.dungeon.on = false; return; }
      if (CI.floorLimit(id) < 1) { CI.log('Dungeon operation stopped: clear floor 1 of ' + MD.data.dungeons[id].name + ' yourself first.'); st.dungeon.on = false; return; }
      if (MD.dungeons.enter(id)) CI.log('Delving into ' + MD.data.dungeons[id].name + ' (to floor ' + CI.floorLimit(id) + ').');
    },
    startRaid() {
      const st = CI.st(), id = st.raid.id, r = MD.data.raids[id];
      if (!id || !(MD.state.raids.cleared[id] > 0)) { CI.log('Raid operation stopped: Ciel only repeats raids you have already cleared.'); st.raid.on = false; return; }
      if (!MD.raids.unlocked(id)) { CI.log('Raid operation stopped: ' + r.name + ' is not open in this life yet.'); st.raid.on = false; return; }
      if (MD.resources.itemCount(r.key) < 1) {
        const rec = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === r.key);
        if (rec && MD.equipment.canCraft(rec)) { MD.equipment.craft(rec); CI.log('Crafted a key: ' + MD.data.items[r.key].name + '.'); }
        else { CI.log('Raid operation stopped: no ' + MD.data.items[r.key].name + ' and not enough materials to craft one.'); st.raid.on = false; return; }
      }
      const need = RISK[st.risk].margin, weak = r.phases.find(p => { const o = MD.combat.estimate(MD.data.enemies[p.enemy], r.mult); return o.tte / Math.max(1e-6, o.ttk) < need; });
      if (weak) { CI.log('Raid operation stopped: ' + MD.data.enemies[weak.enemy].name + ' is too risky at ' + RISK[st.risk].label + ' risk.'); st.raid.on = false; return; }
      if (MD.state.realm.current !== r.realm && !MD.realms.travel(r.realm)) return;
      if (MD.raids.enter(id)) CI.log('Raid: ' + r.name + '.');
      else { CI.log('Raid operation paused: cannot enter ' + r.name + ' right now.'); waitUntil = Date.now() + 10000; }
    },

    /** Called from the game loop (live only). */
    tick(dt) {
      acc += dt; if (acc < 0.5) return; acc = 0;
      const st = CI.st(), DG = MD.dungeons;
      // Room/boon/event choices: Raphael (if enabled) or a Ciel operation
      if (DG.active() && ((CI.canPick() && st.rooms) || (CI.canOperate() && st.dungeon.on))) CI.stepDungeon();
      if (!CI.canOperate() || CI.busy() || Date.now() < waitUntil) return;
      if (MD.combat.rt.phase === 'recovering') return;
      if (st.dungeon.on) CI.startDungeon();
      else if (st.raid.on) CI.startRaid();
    }
  };

  // Outcomes of Ciel's own operations
  MD.bus.on('raid:complete', p => { const st = MD.state && MD.state.ciel; if (st && st.raid.on && p.id === st.raid.id) { st.stats.raids++; CI.log('Raid cleared: ' + MD.data.raids[p.id].name + '.'); waitUntil = Date.now() + 3000; } });
  MD.bus.on('raid:failed', p => { const st = MD.state && MD.state.ciel; if (st && st.raid.on) { st.raid.on = false; CI.log('Raid failed' + (p && p.id ? ': ' + MD.data.raids[p.id].name : '') + '. Operation stopped — grow stronger or lower the risk.'); } });
  MD.bus.on('dungeon:failed', () => {
    const st = MD.state && MD.state.ciel; if (!st || !st.dungeon.on) return;
    deaths++; st.stats.runs++;
    if (deaths >= 2) { st.dungeon.on = false; CI.log('Two defeats in a row. Dungeon operation stopped.'); }
    else { CI.log('Defeated in the dungeon. Trying again after recovering.'); waitUntil = Date.now() + 4000; }
  });
  MD.bus.on('dungeon:left', () => { deaths = 0; });
})(window.MD);

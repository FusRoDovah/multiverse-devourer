/* raids.js — multi-phase raids (Phase 3). Active-only; exclusive rewards on first clear.
   state.raids = { cleared:{ [id]: count }, best:{ [id]: phasesCleared }, inProgress: id|null }
   The live raid (phase, wave, corpses) sits in MD.combat.rt.raid and is never saved; a raid interrupted by
   closing the game refunds its key on the next load. */
(function (MD) {
  'use strict';
  const BREATHER = 2.5;

  const RD = MD.raids = {
    REPEAT_GEAR_CHANCE: 0.5,
    repeatGearChance() { return MD.sage.has('spoilsOfWar') ? 0.75 : RD.REPEAT_GEAR_CHANCE; },
    def(id) { return MD.data.raids[id]; },
    st() { return MD.state.raids; },
    active() { return MD.combat.rt.raid || null; },
    unlocked(id) { return MD.evolution.checkAll(RD.def(id).unlock).ok && MD.realms.unlocked(RD.def(id).realm); },
    /** Everything but the key is in place. */
    ready(id) { return RD.unlocked(id) && !RD.active() && !MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(); },
    canEnter(id) { return RD.ready(id) && MD.resources.itemCount(RD.def(id).key) >= 1; },
    enter(id) {
      if (!RD.canEnter(id)) return false;
      const r = RD.def(id);
      if (MD.state.realm.current !== r.realm && !MD.realms.travel(r.realm)) return false; // like dungeons: travel there first
      MD.resources.spendItem(r.key, 1);
      RD.st().inProgress = id;
      MD.combat.rt.raid = { id, phase: 0, wave: 0, corpses: 0, reinforce: 0 };
      MD.log('RAID BEGINS: ' + r.name + '. ' + r.phases[0].briefing, 'boss');
      MD.combat.startRaidPhase();
      MD.saveManager.save();
      MD.bus.emit('raid:changed');
      return true;
    },
    phase() { const a = RD.active(); return a ? RD.def(a.id).phases[a.phase] : null; },
    mult() { const a = RD.active(); return a ? RD.def(a.id).mult : 1; },

    /** Called by combat after a raid enemy dies. Returns true if the raid continues. */
    onVictory() {
      const a = RD.active(), r = RD.def(a.id), ph = r.phases[a.phase];
      if (ph.enemy === 'orcSoldier') a.corpses++;
      a.wave++;
      if (a.wave < ph.waves) { MD.combat.queueRaidSpawn(0.6); return true; }
      a.phase++; a.wave = 0;
      RD.st().best[a.id] = Math.max(RD.st().best[a.id] || 0, a.phase);
      if (a.phase >= r.phases.length) { RD.complete(); return false; }
      MD.combat.healPlayer(MD.stats.get().maxHp * (MD.sage.has('phaseRecovery') ? 0.4 : 0.2));
      MD.log('Raid phase cleared. Next: ' + r.phases[a.phase].name + ' — ' + r.phases[a.phase].briefing, 'boss');
      MD.combat.queueRaidSpawn(BREATHER);
      MD.bus.emit('raid:changed');
      return true;
    },
    complete() {
      const a = RD.active(), r = RD.def(a.id), st = RD.st(), first = !st.cleared[a.id];
      st.cleared[a.id] = (st.cleared[a.id] || 0) + 1;
      st.inProgress = null;
      MD.combat.rt.raid = null;
      MD.log('RAID CLEARED: ' + r.name + '!', 'level');
      if (first) {
        for (const ab of r.exclusive.abilities) MD.abilities.acquire(ab, 'raid-exclusive: ' + r.name);
        for (const eq of r.exclusive.equipment) if (!MD.equipment.owned(eq)) MD.equipment.gain(eq, 'raid');
      } else {
        // A raid ability that went missing (it was not granted on the first clear) comes with the next clear
        for (const ab of r.exclusive.abilities) if (!MD.abilities.owned(ab)) MD.abilities.acquire(ab, 'raid-exclusive: ' + r.name);
        // Repeat clears: a 50% chance per exclusive item to get it again — a fresh quality roll, the better one is kept.
        // Not only while it is owned: an item Predator absorbed drops again too, so it can be absorbed again (v1.114.1).
        for (const eq of r.exclusive.equipment) if (Math.random() < RD.repeatGearChance()) MD.equipment.gain(eq, 'raid');
      }
      const spoils = MD.sage.has('spoilsOfWar') ? 1.5 : 1;
      for (const it in r.repeat.items) { const [lo, hi] = r.repeat.items[it]; MD.resources.addItem(it, Math.round((lo + Math.floor(Math.random() * (hi - lo + 1))) * spoils)); }
      MD.resources.add('fragments', Math.round(r.repeat.fragments * (first ? 3 : 1) * spoils));
      MD.evolution.claim('raid:' + a.id, 5, 'raid ' + r.name + ' cleared');
      MD.stats.invalidate();
      MD.bus.emit('raid:complete', { id: a.id, first });
      MD.bus.emit('raid:changed');
    },
    /** Raid lost: analysis is kept (Great Sage already recorded it), key is gone. */
    fail(reason) {
      const a = RD.active(); if (!a) return;
      const r = RD.def(a.id);
      RD.st().inProgress = null;
      MD.combat.rt.raid = null;
      MD.log('Raid failed at ' + r.phases[a.phase].name + (reason ? ' — ' + reason : '') + '. Great Sage kept everything it learned.', 'warn');
      MD.bus.emit('raid:changed');
      MD.bus.emit('raid:failed', { id: a.id, reason });
    },
    /** Leave voluntarily (counts as a failure). */
    abandon() { if (!RD.active()) return false; RD.fail('abandoned'); MD.combat.reset(true); return true; },
    /** On load: a raid that was running when the game closed refunds its key. */
    recoverInterrupted() {
      const id = RD.st().inProgress; if (!id) return;
      RD.st().inProgress = null;
      if (RD.def(id)) { MD.resources.addItem(RD.def(id).key, 1); MD.log('Your raid was interrupted when the game closed. The raid key was returned.', 'warn'); }
    },
    /** Orc Lord: corpses come from the vanguard and from reinforcements every 15s; Predator can devour them first. */
    tickCorpses(dt, en) {
      const a = RD.active(); if (!a || !en.def.traits.devour) return;
      a.reinforce += dt;
      if (a.reinforce >= 20) { a.reinforce = 0; a.corpses++; MD.combat.clog('Orc reinforcements fall in the melee (+1 corpse).', 'hurt'); }
      const st = MD.state, rate = MD.evolution.gluttony() ? 6 : 10;
      a.denyT = (a.denyT || 0) + dt;
      if (st.predator.autoAbsorb && a.corpses > 0 && a.denyT >= rate && MD.resources.spendMana(5)) {
        a.denyT = 0; a.corpses--;
        MD.combat.clog(MD.evolution.uniqueName('predator') + ' devours a corpse before the Orc Lord can (' + a.corpses + ' left).', 'absorb');
      }
    }
  };
})(window.MD);

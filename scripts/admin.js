/* admin.js — admin mode: unlocked with a code in Settings; adds an Admin tab with full control.
   state.settings.admin (bool), adminGod (bool), adminSpeed (1–10). state.flags.adminUsed stays true once used, so
   later systems (e.g. achievements) can tell an admin-touched save apart. */
(function (MD) {
  'use strict';
  const CODE = 'RIMURU-TEMPEST', LAB = 'GREAT-SAGE-LAB';
  const norm = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '-');

  const AD = MD.admin = {
    on() { return !!(MD.state && MD.state.settings.admin); },
    god() { return AD.on() && !!MD.state.settings.adminGod; },
    speed() { return AD.on() ? Math.max(1, Math.min(10, MD.state.settings.adminSpeed || 1)) : 1; },

    /** Experimental features (e.g. the Constellation and Network research views): unlocked by a code, then a toggle. */
    labOn() { return !!(MD.state && MD.state.settings.labUnlocked && MD.state.settings.experimental); },
    unlockLab(code) {
      if (norm(code) !== LAB) return false;
      MD.state.settings.labUnlocked = true; MD.state.settings.experimental = true;
      MD.log('Great Sage opens the laboratory: experimental features are available (Settings → Code).', 'sage');
      MD.bus.emit('admin:changed');
      return true;
    },
    unlock(code) {
      if (norm(code) !== CODE) return false;
      MD.state.settings.admin = true; MD.state.flags.adminUsed = true;
      MD.log('Admin access granted.', 'warn');
      MD.bus.emit('admin:changed');
      return true;
    },
    revoke() {
      const se = MD.state.settings;
      se.admin = false; se.adminGod = false; se.adminSpeed = 1;
      MD.log('Admin access removed.', 'info');
      MD.bus.emit('admin:changed');
      return true;
    },
    setGod(v) { if (!AD.on()) return; MD.state.settings.adminGod = !!v; },
    setSpeed(v) { if (!AD.on()) return; MD.state.settings.adminSpeed = Math.max(1, Math.min(10, Math.floor(+v) || 1)); },

    /** Every helper below refuses to run without admin access. */
    guard() { if (!AD.on()) throw new Error('Admin access required'); },
    done(what) { MD.stats.invalidate(); MD.log('Admin: ' + what + '.', 'warn'); MD.bus.emit('admin:changed'); return true; },

    addResource(k, n) {
      AD.guard(); n = +n; if (!isFinite(n)) return false;
      if (k === 'level') { MD.state.player.level = Math.max(1, Math.floor(n)); return AD.done('player level set to ' + MD.state.player.level); }
      if (k === 'predatorLevel') { MD.state.predator.level = Math.max(1, Math.floor(n)); MD.predator.recheckAll(); return AD.done('Predator level set to ' + n); }
      if (k === 'sageLevel') { MD.state.sage.level = Math.max(1, Math.floor(n)); MD.sage.fillSlots(); return AD.done('Great Sage level set to ' + n); }
      if (!(k in MD.state.resources)) return false;
      MD.state.resources[k] = Math.max(0, MD.state.resources[k] + n);
      return AD.done((n >= 0 ? '+' : '') + MD.fmt(n) + ' ' + k);
    },
    giveItem(id, n) { AD.guard(); if (!MD.data.items[id]) return false; MD.resources.addItem(id, Math.max(1, Math.floor(+n || 1))); return AD.done('gave ' + n + '× ' + MD.data.items[id].name); },
    giveAllItems(n) { AD.guard(); for (const id in MD.data.items) MD.resources.addItem(id, Math.max(1, Math.floor(+n || 1))); return AD.done('gave ' + n + '× every item'); },
    giveAbility(id) { AD.guard(); if (!MD.data.abilities[id] || MD.abilities.owned(id)) return false; MD.abilities.acquire(id, 'admin'); return AD.done('granted ' + MD.data.abilities[id].name); },
    giveAllAbilities() { AD.guard(); for (const id in MD.data.abilities) if (MD.data.abilities[id].source.type !== 'fusion') MD.abilities.acquire(id, 'admin'); return AD.done('granted every ability'); },
    maxMastery() { AD.guard(); for (const id in MD.state.abilities) MD.state.abilities[id].mastery = Math.max(MD.state.abilities[id].mastery, 1150); return AD.done('every owned ability at mastery 10'); },
    maxLevels() { AD.guard(); for (const id in MD.state.abilities) { const d = MD.abilities.view(id); if (d.upgrade) MD.state.abilities[id].level = d.upgrade.maxLevel; } return AD.done('every owned ability at max level'); },
    giveGear(id) { AD.guard(); if (!MD.data.equipment[id]) return false; MD.equipment.gain(id, 'raid'); return AD.done('gave ' + MD.data.equipment[id].name); },
    giveAllGear() { AD.guard(); for (const id in MD.data.equipment) if (!MD.equipment.owned(id)) MD.equipment.gain(id, 'raid'); return AD.done('gave every piece of gear'); },
    analyseAll() { AD.guard(); for (const id in MD.data.enemies) MD.sage.analyze(id, 1000); for (const id in MD.data.enemies) MD.state.sage.analysis[id] = 100; return AD.done('every enemy fully analysed'); },
    finishResearch() {
      AD.guard(); const R = MD.state.sage.research;
      for (const id in MD.data.research) if (!MD.data.research[id].repeatable) R.done[id] = true;
      R.slots = []; R.queue = [];
      MD.bus.emit('research:changed');
      return AD.done('all research completed');
    },
    unlockRealms() {
      AD.guard();
      for (const id in MD.data.realms) if (MD.data.realms[id].implemented) { MD.state.realm.unlocked[id] = true; MD.realms.ensureProgress(id); }
      return AD.done('every realm unlocked');
    },
    clearRealm(rid) {
      AD.guard(); const r = MD.data.realms[rid]; if (!r || !r.implemented) return false;
      MD.state.realm.unlocked[rid] = true; MD.realms.ensureProgress(rid);
      const p = MD.state.realm.progress[rid];
      for (const z of r.zones) { p.zoneKills[z.id] = Math.max(p.zoneKills[z.id] || 0, z.killsToClear); if (z.boss) { p.bossesDefeated[z.id] = true; const g = MD.data.enemies[z.boss].grantOnDefeat; if (g) MD.abilities.acquire(g, 'admin'); } }
      const main = r.zones.filter(z => !z.secret); p.frontier = main[main.length - 1].id;
      return AD.done(r.name + ' cleared');
    },
    clearRaid(id) {
      AD.guard(); const r = MD.data.raids[id]; if (!r) return false;
      const st = MD.state.raids, first = !st.cleared[id];
      st.cleared[id] = (st.cleared[id] || 0) + 1; st.best[id] = r.phases.length;
      if (first) { for (const a of r.exclusive.abilities) MD.abilities.acquire(a, 'admin: ' + r.name); for (const e of r.exclusive.equipment) if (!MD.equipment.owned(e)) MD.equipment.gain(e, 'raid'); }
      MD.bus.emit('raid:changed');
      return AD.done(r.name + ' marked cleared');
    },
    setSpecies(i) { AD.guard(); i = Math.floor(+i); if (!(i >= 0 && i < MD.data.species.length)) return false; MD.state.evolution.species = i; const slots = MD.evolution.slotCount(); while (MD.state.loadout.length < slots) MD.state.loadout.push(null); MD.state.loadout.length = slots; MD.bus.emit('loadout:changed'); return AD.done('species set to ' + MD.data.species[i].name); },
    setUnique(skill, i) {
      AD.guard(); i = Math.floor(+i); const chain = MD.data.uniques[skill]; if (!chain || !(i >= 0 && i < chain.length)) return false;
      MD.state.evolution.uniques[skill] = i;
      for (let t = 1; t <= i; t++) { const c = chain[t].consumes; if (c && MD.state.abilities[c]) { MD.state.abilities[c].mergedInto = skill; MD.abilities.unequip(c); } }
      if (skill === 'greatSage') { MD.sage.fillSlots(); MD.evolution.grantRaphaelBranches(); }
      return AD.done(skill + ' set to ' + chain[i].name);
    },
    evolveAllSkills() { AD.guard(); for (const id in MD.data.skillEvolutions) if (MD.abilities.owned(id) && MD.abilities.stage(id) < MD.abilities.maxStage(id)) { const a = MD.state.abilities[id]; a.stage = MD.abilities.maxStage(id); a.level = 1; a.mastery = 0; } MD.stats.invalidate(); return AD.done('every owned skill evolved to its last stage'); },
    heal() { AD.guard(); const s = MD.stats.get(); MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; return AD.done('fully healed'); },
    killEnemy() { AD.guard(); const f = MD.combat.rt.fight; if (!f) return false; f.enemy.hp = 0; f.enemy.def.traits && (f.enemy.undyingUsed = true); return AD.done('enemy struck down'); },
    timeSkip(minutes) {
      AD.guard(); const sec = Math.max(1, Math.min(24 * 60, +minutes || 0)) * 60;
      const sum = MD.offline.apply(sec, { efficiency: 1, ignoreCap: true });
      if (sum) MD.bus.emit('offline:summary', sum);
      return AD.done('skipped ' + MD.fmtTime(sec));
    },
    stateJSON() { AD.guard(); return JSON.stringify(MD.state, null, 1); },
    applyJSON(text) {
      AD.guard();
      let raw; try { raw = JSON.parse(text); } catch (e) { throw new Error('Not valid JSON: ' + e.message); }
      const st = MD.stateSchema.sanitize(raw);
      st.settings.admin = true; st.flags.adminUsed = true;
      MD.state = st; MD.combat.reset();
      MD.bus.emit('state:loaded', { source: 'admin' });
      MD.saveManager.save();
      return AD.done('state replaced from JSON');
    }
  };
})(window.MD);

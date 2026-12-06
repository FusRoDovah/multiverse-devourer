/* tech.js — the Technology tree. state.tech = { done:{ id: true }, active:[{ id, end }] }.
   Projects run in real time (offline too). Kept through reincarnation (the dwarves' engineering does not unlearn itself). */
(function (MD) {
  'use strict';
  const C = () => MD.data.techConfig, N = () => MD.data.techNodes;
  const TE = MD.tech = {
    /** A project that needs a secret realm you have not found yet: shown as ???. */
    spoiler(id) { const n = MD.data.techNodes[id]; return !!(n && !(MD.state.tech && MD.state.tech.done[id]) && n.realms.some(r => MD.realms.secretHidden(r))); },
    st() { return MD.state.tech; },
    level() { return MD.tempest.level(C().building); },
    unlocked() { return MD.evolution.checkAll(C().unlock).ok && TE.level() >= C().buildingLevel; },
    slots() { return C().slots + (TE.level() >= C().slotAt ? 1 : 0); },
    done(id) { return !!TE.st().done[id]; },
    active(id) { return TE.st().active.find(a => a.id === id) || null; },
    minutes(id) { return N()[id].min * Math.max(0.4, 1 - C().speedPerLevel * TE.level()); },
    realmsOk(id) { return N()[id].realms.every(r => MD.realms.unlocked(r)); },
    reqOk(id) { return N()[id].req.every(TE.done); },
    /** 'done' | 'active' | 'available' | 'locked' (realm or earlier project missing) */
    state(id) { return TE.done(id) ? 'done' : TE.active(id) ? 'active' : TE.realmsOk(id) && TE.reqOk(id) ? 'available' : 'locked'; },
    lack(id) {
      const n = N()[id], out = [];
      for (const r of n.realms) if (!MD.realms.unlocked(r)) out.push('reach ' + MD.data.realms[r].name);
      for (const q of n.req) if (!TE.done(q)) out.push('finish ' + N()[q].name);
      if (TE.st().active.length >= TE.slots()) out.push('a free workshop (' + TE.slots() + ' busy)');
      for (const k in n.cost) { const need = n.cost[k];
        if (k === 'essence' || k === 'research') { const have = MD.state.resources[k]; if (have < need) out.push((k === 'essence' ? '◆ ' : '◉ ') + MD.fmt(need - have) + (k === 'essence' ? ' Essence' : ' Research Data')); }
        else { const have = MD.resources.itemCount(k); if (have < need) out.push((need - have) + ' ' + MD.data.items[k].name + ' (have ' + MD.fmt(have) + ')'); } }
      return out;
    },
    canStart(id) { return TE.unlocked() && TE.state(id) === 'available' && !TE.lack(id).length; },
    /** Everything but the cost is in place (Just-in-Time Synthesis may craft missing materials). */
    ready(id) { return TE.unlocked() && TE.state(id) === 'available' && TE.st().active.length < TE.slots(); },
    start(id) {
      if (!TE.canStart(id)) return false;
      const n = N()[id];
      for (const k in n.cost) { if (k === 'essence' || k === 'research') MD.resources.spend(k, n.cost[k]); else MD.resources.spendItem(k, n.cost[k]); }
      TE.st().active.push({ id, end: Date.now() + TE.minutes(id) * 60000 });
      MD.log('⚙ The workshop starts on ' + n.name + '.', 'info');
      MD.bus.emit('tech:changed'); return true;
    },
    /** Finish what is due (also after offline time). */
    tick(now) {
      const st = TE.st(), t = now || Date.now(); if (!st.active.length) return;
      const due = st.active.filter(a => a.end <= t); if (!due.length) return;
      st.active = st.active.filter(a => a.end > t);
      for (const a of due) TE.complete(a.id);
    },
    complete(id) {
      const n = N()[id], o = n.out, st = TE.st(); if (st.done[id]) return;
      st.done[id] = true;
      const got = [];
      if (o.item) { const r = Object.keys(MD.data.recipes).find(k => MD.data.recipes[k].out.item === o.item); if (r) MD.state.equipment.recipes[r] = true; got.push('the ' + MD.data.items[o.item].name + ' recipe'); }
      if (o.recipe) { MD.state.equipment.recipes[o.recipe] = true; got.push('the ' + MD.data.equipment[MD.data.recipes[o.recipe].out.equip].name + ' recipe'); }
      if (o.ability && !MD.abilities.owned(o.ability)) { MD.abilities.acquire(o.ability, 'tech'); got.push(MD.data.abilities[o.ability].name); }
      if (o.mods) { MD.stats.invalidate(); got.push('a permanent bonus'); }
      MD.log('⚙ Technology complete: ' + n.name + ' — ' + got.join(', ') + '.', 'level');
      MD.bus.emit('tech:done', { id, got }); MD.bus.emit('tech:changed');
    },
    /** Permanent bonuses of finished projects. */
    mods() {
      const out = {}; if (!MD.state || !MD.state.tech) return out;
      for (const id in TE.st().done) { const n = N()[id]; if (n && n.out.mods) for (const k in n.out.mods) out[k] = (out[k] || 0) + n.out.mods[k]; }
      return out;
    }
  };
})(window.MD);

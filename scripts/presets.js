/* presets.js — loadout presets: up to MAX named sets of ability slots, Stand, Hero, Servant, Path and gear.
   state.presets = [{ name, loadout: [id|null], stand, hero, servant, path?, gear: { slot: equipId } }].
   `arm` (ULTRAKILL, v1.89.0) is saved once you have an arm or the realm; `path` (Honkai: Star Rail, v1.82.1) is saved once the realm is found; presets without the key leave your Path alone.
   apply() uses the normal equip functions, skips what you no longer own (or a slot you do not have) and reports it. */
(function (MD) {
  'use strict';
  const trim = lo => { const a = lo.slice(); while (a.length && !a[a.length - 1]) a.pop(); return a; };
  const PR = MD.presets = {
    MAX: 5,
    list() { return MD.state.presets; },
    snapshot(name) {
      const st = MD.state;
      return { name: String(name || 'Preset').slice(0, 24), loadout: st.loadout.slice(), stand: st.stand || null, hero: st.hero || null, servant: st.servant || null, ...(st.ultrakill && (st.arm || MD.realms.unlocked('ultrakill')) ? { arm: st.arm || null } : {}), gear: Object.assign({}, st.equipment.equipped), ...(st.realm.unlocked.starrail ? { path: MD.starrail.path() } : {}) };
    },
    /** Save the current setup as a new preset, or over preset i. */
    save(name, i) {
      const L = PR.list();
      if (i != null && L[i]) { L[i] = PR.snapshot(name || L[i].name); }
      else { if (L.length >= PR.MAX) return false; L.push(PR.snapshot(name || 'Preset ' + (L.length + 1))); }
      MD.bus.emit('presets:changed'); return true;
    },
    rename(i, name) { const p = PR.list()[i]; if (!p || !String(name || '').trim()) return false; p.name = String(name).trim().slice(0, 24); MD.bus.emit('presets:changed'); return true; },
    remove(i) { const L = PR.list(); if (!L[i]) return false; L.splice(i, 1); MD.bus.emit('presets:changed'); return true; },
    /** Apply preset i. Returns { ok, missing: [names] }. */
    apply(i) {
      const p = PR.list()[i], st = MD.state, A = MD.abilities, EQ = MD.equipment, missing = []; if (!p) return { ok: false, missing };
      const nm = id => (MD.data.abilities[id] ? A.displayName(id) : MD.data.equipment[id] ? MD.data.equipment[id].name : id);
      // abilities: clear, then place each in its slot
      for (let s = 0; s < st.loadout.length; s++) st.loadout[s] = null;
      p.loadout.forEach((id, s) => { if (!id) return; if (s >= st.loadout.length || !A.equip(id, s)) missing.push(nm(id)); });
      if (p.stand) { if (!A.equipStand(p.stand)) missing.push(nm(p.stand)); } else A.unequipStand();
      if (p.hero) { if (!MD.heroX.equip(p.hero)) missing.push(nm(p.hero)); } else MD.heroX.unequip();
      if (p.servant) { if (st.servant !== p.servant && !MD.fate.summon(p.servant)) missing.push(nm(p.servant)); } else MD.fate.dismiss();
      if ('arm' in p && st.arm !== p.arm) { if (p.arm) { if (!MD.ultrakill.equipArm(p.arm)) missing.push(nm(p.arm)); } else MD.ultrakill.unequipArm(); } // ULTRAKILL: the arm slot
      if ('path' in p && MD.starrail.path() !== p.path) { if (!MD.starrail.walk(p.path)) missing.push('the Path of ' + MD.data.starrailConfig.paths[p.path].name); }
      // gear: unequip what the preset does not wear there, then equip
      const eq = st.equipment.equipped;
      for (const s of Object.keys(eq)) if (eq[s] !== p.gear[s]) EQ.unequip(eq[s]);
      for (const s in p.gear) { const id = p.gear[s]; if (id && eq[s] !== id && !EQ.equip(id, s)) missing.push(nm(id)); }
      MD.stats.invalidate(); MD.bus.emit('loadout:changed'); MD.bus.emit('presets:changed');
      return { ok: true, missing };
    },
    /** Does the current setup match preset i? */
    matches(i) {
      const p = PR.list()[i]; if (!p) return false; const c = PR.snapshot(p.name);
      // order-independent: gear by sorted slot, loadout without trailing empty slots
      const norm = x => JSON.stringify([trim(x.loadout), x.stand || null, x.hero || null, x.servant || null, 'path' in p ? x.path || null : 0, 'arm' in p ? x.arm || null : 0, Object.keys(x.gear).filter(k => x.gear[k]).sort().map(k => k + ':' + x.gear[k])]);
      return norm(c) === norm(p);
    }
  };
})(window.MD);

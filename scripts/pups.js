/* pups.js — Ranga's Pups. state.pups = { list:[{ id, name, traits:[], gen, level, xp, born }], pack:[pupId], litter: null|{ a, b, end, n },
   bred, nextId, nameI }. Parents a/b are pup ids, or 0 for Ranga. Litters arrive in real time (offline too). */
(function (MD) {
  'use strict';
  const C = () => MD.data.pupConfig, T = () => MD.data.pupTraits;
  const PU = MD.pups = {
    cds: {},
    st() { return MD.state.pups; },
    unlocked() { return MD.evolution.checkAll(C().unlock).ok; },
    get(id) { return PU.st().list.find(p => p.id === +id) || null; },
    packSize() { return MD.tempest.level('council') >= 5 ? C().packSizeTempest : C().packSize; },
    inPack(id) { return PU.st().pack.indexOf(+id) >= 0; },
    packed() { return PU.st().pack.map(PU.get).filter(Boolean); },
    power(p) { return 1 + C().perLevel * (p.level - 1); },
    xpToLevel(l) { return Math.ceil(C().xpBase * Math.pow(C().xpGrowth, l - 1)); },
    founder(id) { return +id === 0 ? MD.data.pupFounder : +id === -1 ? MD.data.pupPackWolf : null; }, // Ranga (0) and his pack (−1) are always there
    parentTraits(id) { const f = PU.founder(id); return f ? f.traits : ((PU.get(id) || {}).traits || []); },
    parentName(id) { const f = PU.founder(id); return f ? f.name : ((PU.get(id) || {}).name || '?'); },
    cost() { const c = C().cost, g = Math.pow(C().costGrowth, PU.st().bred); return { essence: Math.ceil(c.essence * g), wolfFang: Math.ceil(c.wolfFang * Math.sqrt(g)) }; },
    room() { return C().kennel - PU.st().list.length; },
    canBreed(a, b) {
      if (!PU.unlocked() || PU.st().litter || PU.room() < 1) return false;
      a = +a; b = +b; if (a === b || (!PU.founder(a) && !PU.get(a)) || (!PU.founder(b) && !PU.get(b))) return false;
      const c = PU.cost(); return MD.resources.canAfford('essence', c.essence) && MD.resources.itemCount('wolfFang') >= c.wolfFang;
    },
    breed(a, b) {
      if (!PU.canBreed(a, b)) return false;
      const c = PU.cost(), st = PU.st();
      MD.resources.spend('essence', c.essence); MD.resources.spendItem('wolfFang', c.wolfFang);
      st.litter = { a: +a, b: +b, end: Date.now() + C().breedMin * 60000 * MD.utility.litterMult() }; // Monster User Shield: twice as fast
      st.bred++;
      MD.log('🐺 ' + PU.parentName(a) + ' and ' + PU.parentName(b) + ' are expecting a litter.', 'info');
      MD.bus.emit('pups:changed');
      return true;
    },
    /** Traits for a newborn: each parent trait passes on with `inherit`, then a mutation may add a new one. */
    rollTraits(a, b, rng) {
      const r = rng || Math.random, cfg = C(), out = [];
      for (const t of PU.parentTraits(a).concat(PU.parentTraits(b))) if (out.indexOf(t) < 0 && r() < cfg.inherit) out.push(t);
      if (r() < cfg.mutate || !out.length) {
        const pool = Object.keys(T()).filter(t => out.indexOf(t) < 0); let tot = 0; for (const t of pool) tot += T()[t].w;
        let x = r() * tot; for (const t of pool) { x -= T()[t].w; if (x <= 0) { out.push(t); break; } }
      }
      // keep the best (rare first) when there are too many
      out.sort((x, y) => T()[x].w - T()[y].w);
      return out.slice(0, cfg.maxTraits);
    },
    nextName() { const st = PU.st(), n = C().names; const nm = n[st.nameI % n.length] + (st.nameI >= n.length ? ' ' + (Math.floor(st.nameI / n.length) + 1) : ''); st.nameI++; return nm; },
    /** A litter that is due is born (also after offline time). */
    tick(now) {
      const st = PU.st(), L = st.litter; if (!L || (now || Date.now()) < L.end) return;
      st.litter = null;
      const cfg = C(), n = cfg.litter[0] + Math.floor(Math.random() * (cfg.litter[1] - cfg.litter[0] + 1)), gen = Math.max(L.a > 0 ? (PU.get(L.a) || {}).gen || 0 : 0, L.b > 0 ? (PU.get(L.b) || {}).gen || 0 : 0) + 1;
      const born = [];
      for (let i = 0; i < n && PU.room() > 0; i++) {
        const p = { id: st.nextId++, name: PU.nextName(), traits: PU.rollTraits(L.a, L.b), gen, level: 1, xp: 0, born: L.end };
        st.list.push(p); born.push(p);
      }
      MD.log('🐺 A litter is born: ' + born.map(p => p.name + ' (' + p.traits.map(t => T()[t].name).join(', ') + ')').join(' · ') + '.', 'level');
      if (born.some(p => p.traits.indexOf('starWolf') >= 0)) MD.state.flags.starWolfPup = true;
      MD.bus.emit('pups:born', { born });
      MD.bus.emit('pups:changed');
    },
    togglePack(id) {
      const st = PU.st(), p = PU.get(id); if (!p) return false;
      const i = st.pack.indexOf(p.id);
      if (i >= 0) st.pack.splice(i, 1); else { if (st.pack.length >= PU.packSize()) return false; st.pack.push(p.id); }
      MD.stats.invalidate(); MD.bus.emit('pups:changed'); return true;
    },
    release(id) {
      const st = PU.st(), p = PU.get(id); if (!p) return false;
      if (st.litter && (st.litter.a === p.id || st.litter.b === p.id)) return false; // a parent of the coming litter stays
      st.list = st.list.filter(x => x.id !== p.id); st.pack = st.pack.filter(x => x !== p.id);
      MD.log(p.name + ' leaves to join a wild pack in the Forest of Jura.', 'info');
      MD.stats.invalidate(); MD.bus.emit('pups:changed'); return true;
    },
    /** Stat bonuses of the pack. */
    mods() {
      const out = {}; if (!MD.state || !MD.state.pups) return out;
      for (const p of PU.packed()) { const pw = PU.power(p); for (const t of p.traits) { const m = T()[t].mods; for (const k in m) out[k] = (out[k] || 0) + m[k] * pw; } }
      return out;
    },
    biteMult(p) { let m = C().bite.mult * PU.power(p); for (const t of p.traits) if (T()[t].biteMult) m *= T()[t].biteMult; return m; },
    biteElement(p) { for (const t of p.traits) if (T()[t].biteElement) return T()[t].biteElement; return 'physical'; },
    /** Every pack pup bites on its own cooldown (called from combat like the party assists). */
    combatTick(dt, en) {
      const Cb = MD.combat, cd = C().bite.cd;
      for (const p of PU.packed()) {
        PU.cds[p.id] = (PU.cds[p.id] == null ? cd * (0.3 + 0.2 * (p.id % 3)) : PU.cds[p.id]) - dt;
        if (PU.cds[p.id] > 0 || en.hp <= 0) continue;
        PU.cds[p.id] = cd;
        Cb.hitEnemy(PU.biteMult(p), PU.biteElement(p), { name: '🐺 ' + p.name + ' bites', source: 'ally', meter: '🐺 Pups' });
      }
    },
    /** Expected pack bite damage (Σ mult / cooldown) for the odds model. */
    assistDps(aff) { let m = 0; for (const p of PU.packed()) { const a = aff[PU.biteElement(p)]; m += PU.biteMult(p) * (a == null ? 1 : a) / C().bite.cd; } return m; },
    /** Only pups in the pack grow (the slot rule): every win gives them XP. */
    onKill() {
      for (const p of PU.packed()) {
        if (p.level >= C().maxLevel) continue;
        p.xp += C().xpPerKill;
        while (p.level < C().maxLevel && p.xp >= PU.xpToLevel(p.level)) { p.xp -= PU.xpToLevel(p.level); p.level++; MD.stats.invalidate(); if (p.level === C().maxLevel) MD.log('🐺 ' + p.name + ' is fully grown (level ' + p.level + ').', 'level'); }
      }
    }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.kill', 200, 'pups', () => MD.pups.onKill());
  MD.combat.rule('step.allies', 500, 'pups', t => { if (t.en.hp > 0) MD.pups.combatTick(t.dt, t.en); });
})(window.MD);

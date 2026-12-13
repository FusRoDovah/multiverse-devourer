/* scripts/utility.js — utility skills (MD.utility, v1.111.0). Skills from data/utility.js that take a chore off your hands.
   Every rule is one skill's own; the systems they touch call in here (caravans, pups, tourism, expeditions, prestige, alchemy).
   state.utility = { bank (s), gospel, mitsugoshi, keep, autoBreed, eggDay, polishDay, vault: itemId|null,
                     trail: null | { item, realm, zone, enemy } }  (default-filled, kept through reincarnation)
   - Analyst: Material Trail (best zone and enemy for a material; follow it; duplicates there bring it ×1.5)
   - Gospel's Instructions: research autopilot (your queue first, then the cheapest project; one-time before repeatable)
   - Mitsugoshi Company: caravan autopilot (fills every free caravan with the best surplus good, sells 10% higher)
   - Room of Spirit and Time: a time bank (10 min stored per hour of play, cap 4 h); spending it runs that time at once
   - Treasury Guardian: one vault material that automation never spends and that partly survives reincarnation
   - Party Tricks: every Founder's Festival opens with a show (×3 visitors for 10 minutes)
   - Monster User Shield: litters twice as fast, auto-breed, a daily egg lottery
   - Spell to Remove Rust from Bronze Statues: once a day, your least polished gear gains +0.03 quality
   - Food Chain (with Gluttony): evolved, awake allies teach their Unique (MD.data.foodChain) */
(function (MD) {
  'use strict';
  const C = () => MD.data.utilityConfig;
  let acc = 0, slow = 0;

  /* The ✦ line on each card (rules below). */
  Object.assign(MD.sig.SIG, {
    analyst: { text: 'Material Trail: Great Sage names the best zone and enemy for any material and takes you there (hunting it with Scent Tracking); duplicates in the trailed zone bring that material ×1.5' },
    gospelInstructions: { text: 'Research autopilot: whenever a research slot is free and the queue is empty, the Gospel starts the cheapest project you can afford (one-time projects before repeatable ones)' },
    mitsugoshiCompany: { text: 'Caravan autopilot: every free caravan leaves at once with the most profitable surplus good (half of each good stays home), and Mitsugoshi caravans sell 10% higher' },
    spiritTimeRoom: { text: 'A day outside is a year inside: every hour of play stores 10 minutes (up to 4 h); spend it to live that time at once — research, caravans, litters, duplicates and farming' },
    treasuryGuardian: { text: 'The Treasury: one vault material that automation never spends, and 10% of it survives every reincarnation (25% with Pandora\'s Vault in the Soul Tree)' },
    partyTricks: { text: 'Crowd pleaser: every Founder\'s Festival opens with Aqua\'s show — three times the visitors for its first 10 minutes' },
    monsterUserShield: { text: 'Monster raising: litters arrive twice as fast, Great Sage can pair the two best wolves again after each litter, and a daily egg lottery hatches a free pup with a rare trait' },
    removeRust: { text: 'Polished: once a day, your least polished piece of gear gains +0.03 quality (up to Masterwork 1.25)' }
  });

  /* Pandora's Vault: Soul Tree node that raises the Treasury's carry-over (owner's pick, 2026-12-13). */
  MD.data.soulTree.treasuryVault = { name: 'Pandora\'s Vault', icon: '🎩', max: 1, base: 25, growth: 1,
    text: () => 'Treasury Guardian keeps 25% of the vault material through reincarnation (instead of 10%)', mods: () => ({}) };

  const U = MD.utility = {
    st() { return MD.state.utility; },
    has(id) { return MD.abilities.owned(id) && !MD.abilities.merged(id); },
    dayKey(now) { const d = new Date(now || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
    owned() { return Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].utility && U.has(id)); },

    /* ---------- Food Chain ---------- */
    foodChainTick() {
      if (MD.evolution.tier('predator') < 1) return;
      for (const ally in MD.data.foodChain) {
        const sk = MD.data.foodChain[ally];
        if (MD.abilities.owned(sk) || !MD.tempest.evolved(ally) || MD.tempest.sleeping(ally)) continue;
        MD.abilities.acquire(sk, 'Food Chain: ' + MD.data.allies[ally].name);
      }
    },

    /* ---------- Analyst: Material Trail ---------- */
    /** Expected units of `item` from one kill of enemy `eid` (absorbed, plus drops). */
    perEnemy(eid, item) {
      const e = MD.data.enemies[eid]; if (!e) return 0;
      let n = 0; const a = e.absorb && e.absorb.items && e.absorb.items[item]; if (a) n += (a[0] + a[1]) / 2;
      for (const d of e.drops || []) if (d.item === item) n += (d.chance || 0) * (d.n || 1);
      return n;
    },
    /** Zones you can reach that yield `item`, best first: { realm, i, zone, perKill, enemy, enemyPer }. */
    sources(item) {
      const out = [];
      for (const rid of MD.data.realmOrder) {
        const R = MD.data.realms[rid]; if (!R || !R.implemented || !MD.realms.unlocked(rid)) continue;
        MD.realms.ensureProgress(rid);
        R.zones.forEach((z, i) => {
          if (!MD.combat.zoneOpen(i, rid)) return;
          let tw = 0, per = 0, best = null, bestN = 0;
          for (const p of z.pool) tw += p.w;
          for (const p of z.pool) { const n = U.perEnemy(p.enemy, item); per += p.w / tw * n; if (n > bestN && !MD.data.enemies[p.enemy].boss) { bestN = n; best = p.enemy; } }
          if (per > 0) out.push({ realm: rid, i, zone: z.id, zoneName: z.name, perKill: per, enemy: best, enemyPer: bestN, mult: z.mult });
        });
      }
      return out.sort((a, b) => b.perKill - a.perKill || a.mult - b.mult);
    },
    /** Materials worth trailing: everything any zone you can reach yields. */
    trailable() {
      const set = {};
      for (const rid of MD.data.realmOrder) { const R = MD.data.realms[rid]; if (!R || !MD.realms.unlocked(rid)) continue;
        for (const z of R.zones) for (const p of z.pool) { const e = MD.data.enemies[p.enemy]; if (!e) continue;
          for (const it in (e.absorb && e.absorb.items) || {}) set[it] = true; for (const d of e.drops || []) if (d.item) set[d.item] = true; } }
      return Object.keys(set).filter(it => MD.data.items[it]).sort((a, b) => MD.data.items[a].name.localeCompare(MD.data.items[b].name));
    },
    /** Follow a material's trail: go to its best zone and hunt its best enemy (Scent Tracking). Returns the source or null. */
    follow(item) {
      if (!U.has('analyst')) return null;
      if (!item) { U.st().trail = null; MD.bus.emit('utility:changed'); return null; }
      const s = U.sources(item)[0]; if (!s) return null;
      if (MD.state.realm.current !== s.realm && !MD.realms.travel(s.realm)) return null;
      if (MD.state.realm.current !== s.realm) return null;
      if (MD.combat.zi() !== s.i && !MD.combat.selectZone(s.i)) return null;
      if (s.enemy && MD.sage.has('scentTracking')) MD.combat.setHunt(s.enemy);
      U.st().trail = { item, realm: s.realm, zone: s.zone, enemy: s.enemy };
      MD.log('🧵 Analyst: ' + MD.data.items[item].name + ' — best found in ' + s.zoneName + (s.enemy ? ' (' + MD.data.enemies[s.enemy].name + ')' : '') + '.', 'sage');
      MD.bus.emit('utility:changed');
      return s;
    },
    /** Extra units a duplicate brings of the trailed material (expeditions). */
    trailExtra(slot, item, got) {
      const t = U.st().trail; if (!t || t.item !== item || !got || !U.has('analyst') || slot.realm !== t.realm || slot.zone !== t.zone) return 0;
      const x = got * (C().trailMult - 1); return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);
    },

    /* ---------- Gospel's Instructions: research autopilot ---------- */
    gospelPick() {
      const S = MD.sage, R = MD.state.sage.research; let best = null, bestRep = null;
      for (const id in MD.data.research) {
        const r = MD.data.research[id];
        if (S.spoiler(id) || !S.canStart(id) || !r.req.every(q => R.done[q])) continue;
        const c = S.cost(id);
        if (r.repeatable) { if (!bestRep || c < bestRep.c) bestRep = { id, c }; } else if (!best || c < best.c) best = { id, c };
      }
      return (best || bestRep || {}).id || null;
    },
    gospelTick() {
      const st = U.st(); if (!st.gospel || !U.has('gospelInstructions')) return;
      const R = MD.state.sage.research;
      for (let n = 0; n < 3 && MD.sage.freeSlot() && !R.queue.length; n++) { const id = U.gospelPick(); if (!id || !MD.sage.start(id)) break; }
    },

    /* ---------- Mitsugoshi Company: caravan autopilot ---------- */
    keep() { const k = U.st().keep; return k >= 0 && k <= 0.95 ? k : C().keepDefault; },
    /** The best caravan to send now: { cargo, dest, qty, value } or null. */
    mitsugoshiPlan() {
      const CV = MD.caravans; if (!CV.unlocked() || CV.st().list.length >= CV.slots()) return null;
      const cap = CV.capacity(null), loss = MD.data.caravanConfig.ambushLoss, routes = CV.routes(); let best = null;
      for (const cargo of CV.goods()) {
        if (U.vaulted(cargo)) continue;
        const have = MD.resources.itemCount(cargo), qty = Math.min(cap, Math.floor(have - Math.ceil(have * U.keep())));
        if (qty < 1) continue;
        for (const dest of routes) { const v = qty * CV.price(cargo, dest) * (1 - CV.risk(dest, null) * loss); if (!best || v > best.value) best = { cargo, dest, qty, value: v }; }
      }
      return best;
    },
    mitsugoshiTick() {
      if (!U.st().mitsugoshi || !U.has('mitsugoshiCompany')) return;
      for (let n = 0; n < 8; n++) { const p = U.mitsugoshiPlan(); if (!p) break; const c = MD.caravans.send({ dest: p.dest, cargo: p.cargo, qty: p.qty }); if (!c) break; c.mg = true; }
    },
    saleBonus(c) { return c && c.mg && U.has('mitsugoshiCompany') ? C().mitsugoshiSale : 0; },

    /* ---------- Room of Spirit and Time: the time bank ---------- */
    bank() { return Math.max(0, Math.min(C().bankCap, U.st().bank || 0)); },
    busy() { return MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active(); },
    canSpend(sec) { return U.has('spiritTimeRoom') && !U.busy() && U.bank() >= Math.min(sec || 60, 60) && U.bank() >= 1; },
    /** Live `sec` seconds of banked time now. Returns the offline-style summary (with `room: true`) or null. */
    spend(sec) {
      if (!U.canSpend(sec)) return null;
      sec = Math.min(U.bank(), sec || U.bank()); if (!(sec > 0)) return null;
      const st = MD.state, ms = sec * 1000;
      U.st().bank = U.bank() - sec;
      for (const c of st.caravans.list) { c.start -= ms; c.end -= ms; }            // caravans travel through the extra time
      if (st.pups.litter) st.pups.litter.end -= ms;                               // the litter is due sooner
      for (const id in st.tempest.allies) { const a = st.tempest.allies[id]; if (a.sleepUntil) a.sleepUntil = Math.max(0, a.sleepUntil - ms); } // evolution sleep
      const sum = MD.offline.apply(sec, { efficiency: 1, ignoreCap: true });
      MD.caravans.tick(); MD.pups.tick(); MD.tempest.wake();
      if (sum) sum.room = true;
      MD.log('⏳ Room of Spirit and Time: ' + MD.fmtTime(sec) + ' passed inside. Outside, nobody noticed.', 'level');
      MD.bus.emit('utility:room', sum); MD.bus.emit('utility:changed');
      return sum;
    },
    bankTick(dt) { if (U.has('spiritTimeRoom')) U.st().bank = Math.min(C().bankCap, U.bank() + dt * C().bankPerHour / 3600); },

    /* ---------- Treasury Guardian: the vault ---------- */
    vault() { const v = U.st().vault; return v && MD.data.items[v] && U.has('treasuryGuardian') ? v : null; },
    vaulted(item) { return !!item && U.vault() === item; },
    vaultable(item) { const raidKeys = new Set(Object.values(MD.data.raids).map(r => r.key)); return !!MD.data.items[item] && !raidKeys.has(item) && item !== 'fullPotion'; },
    setVault(item) { if (!U.has('treasuryGuardian') || (item && !U.vaultable(item))) return false; U.st().vault = item || null; MD.bus.emit('utility:changed'); return true; },
    carryShare() { return MD.prestige.level('treasuryVault') ? C().vaultCarryNode : C().vaultCarry; },
    /** What the Treasury keeps through a reincarnation: { item, n } or null (read before materials reset). */
    carry() { const v = U.vault(); if (!v) return null; const n = Math.floor(MD.resources.itemCount(v) * U.carryShare()); return n > 0 ? { item: v, n } : null; },

    /* ---------- Party Tricks: the festival show ---------- */
    showOn(now) {
      if (!MD.state || !U.has('partyTricks')) return false;
      const TO = MD.tourism, t = now == null ? Date.now() : now;
      return TO.festivalOn(t) && t - TO.start(TO.index(t)) < C().showMin * 60000;
    },
    showMult(now) { return U.showOn(now) ? C().showMult : 1; },

    /* ---------- Monster User Shield ---------- */
    litterMult() { return U.has('monsterUserShield') ? C().litterSpeed : 1; },
    /** Breeding value of a parent: rare traits count most (by mutation weight). */
    parentScore(id) { const T = MD.data.pupTraits; return MD.pups.parentTraits(id).reduce((a, t) => a + (T[t] ? 10 / T[t].w : 0), 0) + (MD.pups.get(id) ? MD.pups.get(id).level * 0.01 : 0); },
    bestPair() {
      const ids = [0, -1].concat(MD.pups.st().list.map(p => p.id)).sort((a, b) => U.parentScore(b) - U.parentScore(a));
      return ids.length >= 2 ? [ids[0], ids[1]] : null;
    },
    autoBreedTick() {
      if (!U.st().autoBreed || !U.has('monsterUserShield') || !MD.pups.unlocked() || MD.pups.st().litter) return;
      const p = U.bestPair(); if (p && MD.pups.canBreed(p[0], p[1])) MD.pups.breed(p[0], p[1]);
    },
    eggReady() { return U.has('monsterUserShield') && MD.pups.unlocked() && MD.pups.room() > 0 && U.st().eggDay !== U.dayKey(); },
    /** The daily egg lottery: a free pup with one rare trait (and one common one). */
    egg(rng) {
      if (!U.eggReady()) return null;
      const r = rng || Math.random, T = MD.data.pupTraits, PU = MD.pups, st = PU.st(), w = C().eggRare;
      let x = r(), rare = 'alpha'; for (const k in w) { x -= w[k]; if (x <= 0) { rare = k; break; } }
      const common = Object.keys(T).filter(t => !T[t].rare), extra = common[Math.floor(r() * common.length)];
      const p = { id: st.nextId++, name: PU.nextName(), traits: [rare].concat(extra ? [extra] : []), gen: 1, level: 1, xp: 0, born: Date.now(), egg: true };
      st.list.push(p); U.st().eggDay = U.dayKey();
      if (rare === 'starWolf') MD.state.flags.starWolfPup = true;
      MD.log('🥚 The egg lottery hatches ' + p.name + ' (' + p.traits.map(t => T[t].name).join(', ') + ').', 'level');
      MD.bus.emit('pups:born', { born: [p] }); MD.bus.emit('pups:changed'); MD.bus.emit('utility:changed');
      return p;
    },

    /* ---------- Spell to Remove Rust from Bronze Statues ---------- */
    polishTarget() {
      const own = MD.state.equipment.owned; let best = null;
      for (const id in own) if (own[id].quality < C().polishCap && (!best || own[id].quality < own[best].quality)) best = id;
      return best;
    },
    polishTick() {
      if (!U.has('removeRust') || U.st().polishDay === U.dayKey()) return;
      const id = U.polishTarget(); U.st().polishDay = U.dayKey(); if (!id) return;
      const o = MD.state.equipment.owned[id]; o.quality = Math.round(Math.min(C().polishCap, o.quality + C().polish) * 100) / 100;
      MD.log('🗿 You polish ' + MD.data.equipment[id].name + ' the way Frieren polishes Himmel\'s statues: quality ' + MD.equipment.qText(o.quality) + '.', 'loot');
      MD.stats.invalidate(); MD.bus.emit('equipment:changed'); MD.bus.emit('utility:changed');
    },

    /* ---------- loop ---------- */
    tick(dt) {
      if (!MD.state || !MD.state.utility) return;
      U.bankTick(dt);
      acc += dt; if (acc < 1) return; acc = 0;
      U.foodChainTick(); U.gospelTick(); U.mitsugoshiTick(); U.autoBreedTick();
      slow += 1; if (slow >= 10) { slow = 0; U.polishTick(); }
    },
    toggle(key) { const st = U.st(); if (['gospel', 'mitsugoshi', 'autoBreed'].indexOf(key) < 0) return false; st[key] = !st[key]; MD.bus.emit('utility:changed'); return true; },
    setKeep(v) { v = Number(v); if (!(v >= 0 && v <= 0.95)) return false; U.st().keep = v; MD.bus.emit('utility:changed'); return true; },
    sanitize(st) {
      const u = st.utility;
      u.bank = Math.max(0, Math.min(C().bankCap, +u.bank || 0));
      for (const k of ['gospel', 'mitsugoshi', 'autoBreed']) u[k] = !!u[k];
      u.keep = u.keep >= 0 && u.keep <= 0.95 ? +u.keep : C().keepDefault;
      for (const k of ['eggDay', 'polishDay']) if (typeof u[k] !== 'string') u[k] = '';
      if (u.vault && !MD.data.items[u.vault]) u.vault = null;
      const t = u.trail; if (t && (typeof t !== 'object' || !MD.data.items[t.item] || !MD.data.realms[t.realm])) u.trail = null;
    }
  };
})(window.MD);

/* loot.js — v1.86.0: Named Monsters, Treasure Chests, Zone Trophies, Great Sage's Loot Ledger and Pristine Materials.
   state.loot = { named:{ streak, caught, escaped, best }, chests:{ opened, mimics, tiers:{} }, zoneKills:{ 'realm:zone': n },
     trophies:{ 'realm:zone': true }, ledger:{ [enemyId]: { [dropKey]: [got, expected] } }, pristine:{ [itemId]: n }, pristineUsed }
   Kept through every reset. Hooks: combat.spawn (onSpawn), combat fight step (fleeCheck), combat.victory (onVictory),
   equipment.rollDrops (record), predator.absorb (pristineFrom), equipment.craft (pristineBonus), stats (mods). */
(function (MD) {
  'use strict';
  const CF = () => MD.data.lootConfig;
  const pick = (a, rnd) => a[Math.floor((rnd || Math.random)() * a.length)];

  const LT = MD.loot = {
    st() { return MD.state.loot; },
    /** Ordinary fights only: no raids, Tower, Grail War or dungeons. */
    ordinary() { const rt = MD.combat.rt; return !rt.raid && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active() && !MD.dungeons.active(); },
    luckMult() { return MD.equipment.luckMult(MD.stats.get().luck || 0); },

    /* ---------- Named Monsters ---------- */
    namedChance() { const c = CF().named, st = LT.st(); return Math.min(1, Math.min(c.maxChance, c.chance + c.streakStep * (st.named.streak || 0)) * Math.sqrt(LT.luckMult())); },
    nameFor(en, realm, rnd) {
      const nm = pick(MD.data.namedNames, rnd), fl = MD.data.namedFlavour[realm];
      const fill = t => t.replace(/\{N\}/g, nm).replace(/\{E\}/g, en.def.name);
      return { name: fl ? fill(fl.name) : nm + ' the ' + en.def.name, line: fl ? fill(fl.line) : 'Someone named this ' + en.def.name + ' "' + nm + '". In this world, a name is power.' };
    },
    onSpawn(en) {
      if (!MD.state.loot || en.boss || en.def.raid || !LT.ordinary()) return;
      if (Math.random() >= LT.namedChance()) return;
      const c = CF().named, n = LT.nameFor(en, MD.state.realm.current);
      en.named = true; en.name = n.name;
      en.maxHp *= c.hp; en.hp = en.maxHp; en.atk *= c.atk; en.rewardMult *= c.essence;
      MD.combat.log('✨ ' + n.line, 'boss');
      MD.combat.log('◉ ' + MD.evolution.uniqueName('greatSage') + ': «Notice. A Named individual. It will flee in ' + c.flee + ' seconds. Its loot: ×' + c.loot + '.»', 'sage');
      MD.bus.emit('loot:named', { id: en.id });
    },
    /** Called each fight step: a Named monster runs after a while. true = it escaped (the fight is over). */
    fleeCheck(f) {
      const en = f.enemy; if (!en.named || en.hp <= 0 || f.elapsed < CF().named.flee) return false;
      const st = LT.st(); st.named.escaped = (st.named.escaped || 0) + 1; st.named.streak = 0;
      MD.combat.log('💨 ' + en.name + ' got away! ' + MD.evolution.uniqueName('greatSage') + ': ' + pick(MD.data.namedEscapeLines), 'miss');
      return true;
    },
    dropMult(en) { return (en && en.named ? CF().named.loot : 1) * (en && en.hunter ? MD.data.stellaronConfig.hunterReward : 1); },

    /* ---------- Victory ---------- */
    onVictory(en) {
      if (!MD.state.loot) return;
      const st = LT.st(), d = en.def, c = CF();
      if (en.hunter) { MD.state.rareFinds.hunters = (MD.state.rareFinds.hunters || 0) + 1; MD.log('🌌 ' + en.name + ' retreats. "Fine. Keep it warm for us." Loot ×' + MD.data.stellaronConfig.hunterReward + '.', 'level'); }
      if (en.named) {
        st.named.caught = (st.named.caught || 0) + 1; st.named.streak = (st.named.streak || 0) + 1; st.named.best = Math.max(st.named.best || 0, st.named.streak);
        MD.state.predator.absorbed[d.id] = (MD.state.predator.absorbed[d.id] || 0) + c.named.absorb - 1; // counts ×5 toward decoding
        MD.sage.analyze(d.id, d.analysisRate * (c.named.analysis - 1));
        MD.log('✨ Caught ' + en.name + '! Loot ×' + c.named.loot + ', Essence ×' + c.named.essence + ', absorption ×' + c.named.absorb + '. Name streak: ' + st.named.streak + '.', 'level');
      }
      if (!LT.ordinary() || en.boss || d.raid) return;
      LT.countZoneKill();
      if (Math.random() < c.chest.chance) LT.openChest(d);
    },

    /* ---------- Zone Trophies ---------- */
    zoneKey(realm, zone) { return realm + ':' + zone; },
    trophyZones() {
      const out = []; for (const r of MD.data.realmOrder) for (const z of MD.data.realms[r].zones) if ((z.pool || []).some(p => MD.data.enemies[p.enemy] && !MD.data.enemies[p.enemy].boss)) out.push({ realm: r, zone: z });
      return out;
    },
    trophyCount() { return Object.keys(LT.st().trophies).length; },
    countZoneKill() {
      const st = LT.st(), z = MD.combat.zone(); if (!z) return;
      const k = LT.zoneKey(MD.state.realm.current, z.id), n = (st.zoneKills[k] || 0) + 1; st.zoneKills[k] = n;
      if (n >= CF().trophy.kills && !st.trophies[k]) {
        st.trophies[k] = true; MD.stats.invalidate();
        MD.log('🏆 Zone Trophy: ' + z.name + ' (' + MD.data.realms[MD.state.realm.current].name + '). ' + CF().trophy.kills + ' victories here. +0.5% Essence and materials, for good.' + (LT.trophyCount() % CF().trophy.luckEvery === 0 ? ' Every ' + CF().trophy.luckEvery + ' trophies: +1 luck.' : ''), 'level');
        MD.bus.emit('loot:trophy', { key: k });
      }
    },

    /* ---------- Treasure Chests ---------- */
    /** Tier odds now: Silver and Gold rise with √(luck multiplier), Rainbow with the full multiplier; Wooden never below 10%. */
    tierOdds() {
      const T = CF().chest.tiers, m = LT.luckMult(), k = Math.sqrt(m);
      const w = { silver: T.silver.weight * k, gold: T.gold.weight * k, rainbow: T.rainbow.weight * m };
      const up = w.silver + w.gold + w.rainbow, wood = Math.max(CF().chest.woodenFloor, T.wooden.weight / (T.wooden.weight + up));
      return { wooden: wood, silver: (1 - wood) * w.silver / up, gold: (1 - wood) * w.gold / up, rainbow: (1 - wood) * w.rainbow / up };
    },
    rollTier(rnd) { const o = LT.tierOdds(); let r = (rnd || Math.random)(); for (const t of ['rainbow', 'gold', 'silver']) { if (r < o[t]) return t; r -= o[t]; } return 'wooden'; },
    zoneMaterials() {
      const z = MD.combat.zone(), out = {}; if (!z) return out;
      for (const p of z.pool || []) { const e = MD.data.enemies[p.enemy]; if (!e || !e.absorb || !e.absorb.items) continue; for (const id in e.absorb.items) if (MD.data.items[id]) out[id] = Math.max(out[id] || 0, e.absorb.items[id][1] || 1); }
      return out;
    },
    openChest(d, tier, rnd) {
      rnd = rnd || Math.random;
      const st = LT.st(), c = CF().chest, realm = MD.state.realm.current, s = MD.stats.get();
      tier = tier || LT.rollTier(rnd);
      const T = c.tiers[tier], box = MD.data.chestNames[realm] || 'Treasure Chest', got = [];
      st.chests.opened = (st.chests.opened || 0) + 1; st.chests.tiers[tier] = (st.chests.tiers[tier] || 0) + 1;
      if (!MD.rareFinds.spell('detectMimics') && rnd() < c.mimic) {
        st.chests.mimics = (st.chests.mimics || 0) + 1;
        MD.state.player.hp = Math.max(1, MD.state.player.hp - s.maxHp * c.mimicBite);
        MD.log('📦 The ' + box + ' has teeth. It is a Mimic. It bites, chews, and coughs the loot up anyway.', 'warn');
      }
      const mats = LT.zoneMaterials();
      for (const id in mats) { const n = Math.max(1, Math.round(mats[id] * T.mats * (0.7 + rnd() * 0.6))); MD.resources.addItem(id, n); got.push(n + '× ' + MD.data.items[id].name); }
      if (T.essence) { const e = (d.essence || 0) * (MD.combat.rt.fight ? MD.combat.rt.fight.zoneMult : 1) * (1 + s.essencePct) * T.essence; if (e > 0) { MD.resources.add('essence', e, 'combat'); got.push(MD.fmt(e) + ' Essence'); } }
      if (T.fragments) { const f = T.fragments[0] + Math.floor(rnd() * (T.fragments[1] - T.fragments[0] + 1)); MD.resources.add('fragments', f); got.push(f + ' Realm Fragments'); }
      if (T.key && rnd() < T.key) { const keys = Object.values(MD.data.raids).filter(r => r.realm === realm && r.key && MD.data.items[r.key]).map(r => r.key); if (keys.length) { const k = pick(keys, rnd); MD.resources.addItem(k, 1); got.push('a ' + MD.data.items[k].name); } }
      if (T.gear) {
        const pool = Object.keys(MD.data.equipment).filter(id => { const g = MD.data.equipment[id]; return g.realm === realm && g.source === 'craft' && !MD.equipment.owned(id); });
        if (pool.length) { const id = pick(pool, rnd); MD.equipment.gain(id, 'craft'); got.push(MD.data.equipment[id].name); }
        else { MD.resources.add('fragments', T.gearFallback); got.push(T.gearFallback + ' Realm Fragments'); }
      }
      if (T.rareMult) {
        const found = MD.rareFinds.rollRealm(realm, T.rareMult, rnd);
        got.push(found.length ? found.map(id => MD.data.rareFinds[id].name).join(', ') : 'no Rare Find this time');
        const treat = pick(T.treat, rnd); MD.rareFinds.gain(treat, 1); got.push(MD.data.rareFinds[treat].name);
        if (MD.ultrakill.chestCoin(rnd)) got.push('🪙 a dented Marksman Coin');
      }
      MD.log(T.icon + ' ' + T.name + ' ' + box + '! ' + got.join(', ') + '.', tier === 'wooden' ? 'loot' : 'level');
      MD.bus.emit('loot:chest', { tier });
      return { tier, got };
    },

    /* ---------- Great Sage's Loot Ledger ---------- */
    record(enemyId, key, got, expected) {
      if (!MD.state.loot) return;
      const L = LT.st().ledger, e = L[enemyId] = L[enemyId] || {}, r = e[key] = e[key] || [0, 0];
      r[0] += got; r[1] += expected;
    },
    totals() { let g = 0, x = 0; const L = LT.st().ledger; for (const e in L) for (const k in L[e]) { g += L[e][k][0]; x += L[e][k][1]; } return { got: g, exp: x }; },
    verdict() {
      const t = LT.totals(); if (t.exp < 1) return '«Insufficient data. Defeat more things.»';
      const r = t.got / t.exp, p = Math.round((r - 1) * 100), line = MD.data.ledgerLines.find(l => r >= l.min);
      return line.text.replace('{P}', (p > 0 ? '+' : '') + p).replace('+' + '+', '+');
    },

    /* ---------- Pristine Materials ---------- */
    pristine(id) { return LT.st().pristine[id] || 0; },
    /** A full analysis lets Predator keep some materials perfect. */
    pristineFrom(enemyId, gained, rnd) {
      if (!MD.state.loot || MD.sage.analysis(enemyId) < 100) return 0;
      rnd = rnd || Math.random; let n = 0;
      for (const id in gained) if (gained[id] > 0 && rnd() < CF().pristine.chance) { LT.st().pristine[id] = LT.pristine(id) + 1; n++; }
      return n;
    },
    /** Pristine materials a recipe would use (one per cost material you hold one of). */
    pristineFor(recipeId) {
      const r = MD.data.recipes[recipeId]; if (!r || !r.out.equip) return [];
      return Object.keys(MD.equipment.costOf(recipeId)).filter(k => MD.data.items[k] && LT.pristine(k) > 0).slice(0, Math.round(CF().pristine.maxQuality / CF().pristine.quality));
    },
    /** Spend them on a craft; returns the quality bonus. */
    usePristine(recipeId) {
      const ids = LT.pristineFor(recipeId); if (!ids.length) return 0;
      for (const id of ids) LT.st().pristine[id]--;
      LT.st().pristineUsed = (LT.st().pristineUsed || 0) + ids.length;
      return Math.min(CF().pristine.maxQuality, ids.length * CF().pristine.quality);
    },

    mods() {
      const out = {}; if (!MD.state || !MD.state.loot) return out;
      const n = LT.trophyCount(), t = CF().trophy; if (!n) return out;
      out.essencePct = n * t.essencePct; out.materialPct = n * t.materialPct; out.luck = Math.floor(n / t.luckEvery);
      return out;
    }
  };
})(window.MD);

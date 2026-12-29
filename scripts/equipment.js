/* equipment.js — equipment, artifacts and crafting (Phase 3).
   state.equipment = { owned:{ [id]:{ level, quality, analysed } }, equipped:{ [slot]: id }, traits:{ [id]:true }, recipes:{ [id]:true },
                       imprints:{ [id]:{ n, q, h } } }   // v1.99.0: Predator absorbs any item for a permanent imprint
   Gear is unique per id: getting a copy you own reforges it (keeps the better quality) or, for drops, converts to Realm Fragments. */
(function (MD) {
  'use strict';
  let acc = 0;
  const RARITY_MULT = { low: 0.8, normal: 1, special: 1, rare: 1.5, unique: 2, legend: 3, god: 3.5 };
  const MAX_LEVEL = 10; // base cap; Magisteel Refinement research raises it to 15 (EQ.maxLevel())

  const EQ = MD.equipment = {
    MAX_LEVEL,
    maxLevel() { return MAX_LEVEL + (MD.sage.has('gearRefinement') ? 5 : 0); },
    eq() { return MD.state.equipment; },
    def(id) { return MD.data.equipment[id]; },
    owned(id) { return !!EQ.eq().owned[id]; },
    slotsFor(def) { return def.slot === 'accessory' ? ['accessory', 'accessory2'] : [def.slot]; },
    equippedIn(id) { const e = EQ.eq().equipped; for (const s in e) if (e[s] === id) return s; return null; },

    lastResult: null,
    /** Add an item to the collection. source: 'craft' | 'drop' | 'steal' | 'raid' | 'quest' (a one-time gift). Sets EQ.lastResult. */
    gain(id, source, forge) {
      const d = EQ.def(id); if (!d) return false;
      const own = EQ.eq().owned[id], q = EQ.rollQuality(source, forge);
      if (forge && !forge.record) MD.mgs.onForge(id, forge); // Researcher: a flawless forge is studied
      EQ.lastResult = { id, quality: q, isNew: !own, old: own ? own.quality : null, kept: own ? Math.max(own.quality, q) : q, improved: !own || q > own.quality };
      if (own) {
        // Crafting, raids and steals re-roll quality and keep the better roll; random drops become fragments
        if (source === 'craft' || source === 'raid' || source === 'steal') {
          const verb = source === 'craft' ? 'Reforged' : source === 'raid' ? 'Another ' + d.name + ' from the raid —' : 'Stole another ' + d.name + ' —';
          if (q > own.quality) { own.quality = q; MD.log((source === 'craft' ? 'Reforged ' + d.name + ':' : verb) + ' quality ' + EQ.qText(q) + '.', 'loot'); }
          else MD.log((source === 'craft' ? 'Reforged ' + d.name + ', but' : verb) + ' the result (' + EQ.qText(q) + ') was not better. Kept the old one.', 'info');
        } else {
          MD.resources.add('fragments', 2);
          MD.log('Duplicate ' + d.name + ' broken down into 2 Realm Fragments.', 'loot');
        }
      } else {
        EQ.eq().owned[id] = { level: 1, quality: q, analysed: false };
        MD.log('Obtained ' + d.name + (source === 'raid' ? ' (raid-exclusive)' : '') + ' — quality ' + EQ.qText(q) + '!', 'level');
        MD.bus.emit('equipment:gained', { id });
      }
      MD.bus.emit('equipment:changed');
      return true;
    },
    /** forge = { bonus, cap } from Kaijin's Forge (hand forging), added to the roll; three perfect strikes lift the cap. */
    rollQuality(source, forge) {
      const luck = MD.stats.get().luck, fb = forge ? forge.bonus || 0 : 0, cap = 1.25 + (forge ? forge.cap || 0 : 0);
      // Raid and stolen gear and gifts are always at least Fine: 1.00–1.20, luck pushes it towards 1.25
      if (source === 'raid' || source === 'steal' || source === 'quest') return Math.round(Math.max(1, Math.min(cap, 1 + Math.random() * 0.2 + luck * 0.002 + fb)) * 100) / 100;
      return Math.round(Math.max(0.8, Math.min(cap, 0.85 + Math.random() * 0.3 + luck * 0.002 + (MD.sage.has('precisionCrafting') ? 0.05 : 0) + MD.stats.get().craftQuality + fb)) * 100) / 100;
    },
    qText(q) { return q >= 1.15 ? 'Masterwork (' + q.toFixed(2) + ')' : q >= 1 ? 'Fine (' + q.toFixed(2) + ')' : 'Crude (' + q.toFixed(2) + ')'; },

    equip(id, slot) {
      const d = EQ.def(id); if (!d || !EQ.owned(id)) return false;
      const slots = EQ.slotsFor(d), e = EQ.eq().equipped;
      if (!slot) slot = slots.find(s => !e[s]) || slots[0];
      if (slots.indexOf(slot) < 0) return false;
      const cur = EQ.equippedIn(id); if (cur) delete e[cur];
      e[slot] = id;
      MD.stats.invalidate(); MD.bus.emit('equipment:changed');
      return true;
    },
    unequip(id) { const s = EQ.equippedIn(id); if (!s) return false; delete EQ.eq().equipped[s]; MD.stats.invalidate(); MD.bus.emit('equipment:changed'); return true; },

    /* ---- Upgrades: Essence always; Realm Fragments from level 5 ---- */
    upgradeCost(id) {
      const d = EQ.def(id), o = EQ.eq().owned[id], m = RARITY_MULT[d.rarity] || 1;
      const realmScale = d.realm === 'jura' ? 1 : 20;
      return { essence: Math.ceil(1000 * m * realmScale * Math.pow(1.8, o.level - 1) * (1 - Math.min(0.6, MD.stats.get().gearCostPct))), fragments: o.level >= 5 ? Math.ceil(m * (o.level - 3)) : 0 };
    },
    canUpgrade(id) {
      const o = EQ.eq().owned[id]; if (!o || o.level >= EQ.maxLevel()) return false;
      const c = EQ.upgradeCost(id);
      return MD.resources.canAfford('essence', c.essence) && MD.resources.canAfford('fragments', c.fragments);
    },
    upgrade(id) {
      if (!EQ.canUpgrade(id)) return false;
      const c = EQ.upgradeCost(id);
      MD.resources.spend('essence', c.essence); MD.resources.spend('fragments', c.fragments);
      EQ.eq().owned[id].level++;
      MD.stats.invalidate(); MD.bus.emit('equipment:changed');
      return true;
    },
    /** Effect multiplier: quality × (1 + 10% per level above 1). */
    power(id) { const o = EQ.eq().owned[id]; return o ? o.quality * (1 + 0.1 * (o.level - 1)) : 1; },

    /* ---- Raid gear: reforge with the raid's own materials ---- */
    reforgeCost(id) {
      const d = EQ.def(id), r = d && d.raidOnly && MD.data.raids[d.raidOnly]; if (!r) return null;
      const c = { fragments: 10 };
      for (const it in r.repeat.items) c[it] = r.repeat.items[it][1] * 2;
      return c;
    },
    canReforge(id) {
      const c = EQ.reforgeCost(id); if (!c || !EQ.owned(id)) return false;
      for (const k in c) { if (k === 'fragments') { if (!MD.resources.canAfford(k, c[k])) return false; } else if (MD.resources.itemCount(k) < c[k]) return false; }
      return true;
    },
    reforge(id, forge) {
      if (!EQ.canReforge(id)) return null;
      const c = EQ.reforgeCost(id);
      for (const k in c) { if (k === 'fragments') MD.resources.spend(k, c[k]); else MD.resources.spendItem(k, c[k]); }
      EQ.gain(id, 'raid', forge);
      if (forge) MD.bus.emit('forge:struck', forge);
      return Object.assign({ kind: 'equip', forge }, EQ.lastResult);
    },

    /* ---- Great Sage analysis reveals hidden effects ---- */
    analyseCost(id) { return Math.ceil(40 * (RARITY_MULT[EQ.def(id).rarity] || 1) * (EQ.def(id).realm === 'jura' ? 1 : 5)); },
    canAnalyse(id) { const o = EQ.eq().owned[id]; return !!(o && EQ.def(id).hidden && !o.analysed && MD.resources.canAfford('research', EQ.analyseCost(id))); },
    analyse(id) {
      if (!EQ.canAnalyse(id)) return false;
      MD.resources.spend('research', EQ.analyseCost(id));
      EQ.eq().owned[id].analysed = true;
      MD.log(MD.evolution.uniqueName('greatSage') + ' analysed ' + EQ.def(id).name + ': ' + EQ.def(id).hidden.text + '.', 'sage');
      MD.stats.invalidate(); MD.bus.emit('equipment:changed');
      return true;
    },

    /* ---- Predator: absorb any item (v1.99.0). It is destroyed and leaves a permanent imprint: a share of its stats
       (by grade), stronger for every copy absorbed (up to IMPRINT_MAX). Stomach Expansion sets how many imprints count;
       the strongest ones count first. Items with an `absorbTrait` also give that trait (the first time); an `absorbSkill`
       gives that skill. Sapient or quest-critical items carry `noAbsorb: 'reason'`. ---- */
    IMPRINT_PCT: { low: 0.1, normal: 0.1, special: 0.1, rare: 0.1, unique: 0.15, legend: 0.15, god: 0.2 },
    IMPRINT_MAX: 5,
    imprint(id) { return (EQ.eq().imprints || {})[id] || null; },
    imprintCap() {
      return 5 + 2 * MD.resources.upgradeLevel('stomach') + 5 * MD.evolution.tier('predator') + (MD.abilities.owned('firstSlimeCore') ? 5 : 0) + MD.system.imprintBonus(); // Gluttony +5, Beelzebuth +10, Azathoth +15; the First Slime +5
    },
    absorbBlock(id) {
      const d = EQ.def(id); if (!d) return 'Unknown item';
      if (d.noAbsorb) return d.noAbsorb;
      if (!EQ.owned(id)) return 'Not owned';
      const im = EQ.imprint(id), traitLeft = d.absorbTrait && !EQ.eq().traits[id], skillLeft = d.absorbSkill && !MD.abilities.owned(d.absorbSkill);
      if (im && im.n >= EQ.IMPRINT_MAX && !traitLeft && !skillLeft) return 'Imprint already at its maximum (' + EQ.IMPRINT_MAX + ')';
      return null;
    },
    canAbsorb(id) { return !EQ.absorbBlock(id); },
    /** What absorbing it gives now, for the button and the confirm dialog. */
    absorbText(id) {
      const d = EQ.def(id), im = EQ.imprint(id), n = im ? im.n : 0, out = [];
      if (n < EQ.IMPRINT_MAX) out.push('Imprint ' + (n ? 'Lv ' + n + ' → ' + (n + 1) : 'Lv 1') + ': ' + Math.round(EQ.IMPRINT_PCT[d.rarity] * 100) + '% of its stats per level, forever');
      if (d.absorbTrait && !EQ.eq().traits[id]) out.push(d.absorbTrait.text.replace(/^Absorb it: /, 'Trait: '));
      if (d.absorbSkill && !MD.abilities.owned(d.absorbSkill)) out.push('Skill: ' + MD.data.abilities[d.absorbSkill].name);
      return out.join(' · ');
    },
    absorb(id) {
      if (!EQ.canAbsorb(id)) return false;
      const d = EQ.def(id), o = EQ.eq().owned[id], pw = EQ.power(id), eqs = EQ.eq();
      EQ.unequip(id);
      delete eqs.owned[id];
      eqs.imprints = eqs.imprints || {};
      const im = eqs.imprints[id] || (eqs.imprints[id] = { n: 0, q: 0, h: false });
      im.n = Math.min(EQ.IMPRINT_MAX, im.n + 1); im.q = Math.max(im.q, pw); im.h = im.h || !!(o && o.analysed && d.hidden);
      const got = ['imprint Lv ' + im.n];
      if (d.absorbTrait && !eqs.traits[id]) { eqs.traits[id] = true; got.push('trait: ' + d.absorbTrait.text.replace(/^Absorb it: /, '')); }
      if (d.absorbSkill && !MD.abilities.owned(d.absorbSkill)) { MD.abilities.acquire(d.absorbSkill, 'absorb: ' + d.name); got.push('skill: ' + MD.data.abilities[d.absorbSkill].name); }
      MD.log(MD.evolution.uniqueName('predator') + ' absorbed ' + d.name + ' — ' + got.join(', ') + '.', 'absorb');
      MD.bus.emit('equipment:absorbed', { id });
      MD.stats.invalidate(); MD.bus.emit('equipment:changed');
      return true;
    },
    /** Imprint strength of one item (for sorting): grade share × copies × best power. */
    imprintWeight(id) { const im = EQ.imprint(id), d = EQ.def(id); return im && d ? (EQ.IMPRINT_PCT[d.rarity] || 0.1) * im.n * im.q : 0; },
    /** Ids of the imprints that count now: the strongest, up to the stomach's capacity. */
    activeImprints() {
      const ids = Object.keys(EQ.eq().imprints || {}).filter(id => EQ.def(id));
      ids.sort((a, b) => EQ.imprintWeight(b) - EQ.imprintWeight(a) || (a < b ? -1 : 1));
      return ids.slice(0, EQ.imprintCap());
    },

    /** Summed stat mods from equipped gear, absorbed traits and realm set bonuses (read by stats.js). */
    mods() {
      const out = {}, add = (m, f) => {
        for (const k in m) {
          if (k === 'resist') { out.resist = out.resist || {}; for (const el in m.resist) out.resist[el] = (out.resist[el] || 0) + m.resist[el] * f; }
          else if (k === 'overheat') out.overheat = 1;
          else out[k] = (out[k] || 0) + m[k] * (k === 'luck' ? f : f);
        }
      };
      const e = EQ.eq().equipped, perRealm = {};
      for (const slot in e) {
        const id = e[slot], d = EQ.def(id), o = EQ.eq().owned[id]; if (!d || !o) continue;
        const f = EQ.power(id);
        add(d.mods, f);
        if (d.hidden && o.analysed) add(d.hidden.mods, f);
        perRealm[d.realm] = (perRealm[d.realm] || 0) + 1;
      }
      for (const id in EQ.eq().traits) { const d = EQ.def(id); if (d && d.absorbTrait) add(d.absorbTrait.mods, 1); }
      for (const id of EQ.activeImprints()) { const d = EQ.def(id), f = EQ.imprintWeight(id); add(d.mods, f); if (EQ.imprint(id).h && d.hidden) add(d.hidden.mods, f); }
      for (const r in perRealm) {
        const n = Math.min(3, perRealm[r]);
        if (n >= 2) add(MD.data.equipSets[n], 1);
      }
      return out;
    },
    setCount(realm) { let n = 0; const e = EQ.eq().equipped; for (const s in e) if (EQ.def(e[s]) && EQ.def(e[s]).realm === realm) n++; return n; },

    /* ---- Crafting ---- */
    recipeKnown(id) { return !!EQ.eq().recipes[id]; },
    discoverRecipes() {
      for (const id in MD.data.recipes) {
        if (EQ.recipeKnown(id)) continue;
        if (MD.evolution.checkAll(MD.data.recipes[id].discover).ok) {
          EQ.eq().recipes[id] = true;
          const o = MD.data.recipes[id].out, name = o.equip ? EQ.def(o.equip).name : MD.data.items[o.item].name;
          MD.log('Great Sage worked out a recipe: ' + name + '.', 'sage');
          MD.bus.emit('equipment:recipe', { id });
        }
      }
    },
    /** Recipe cost after research (Raid Logistics: raid keys need 25% fewer materials). */
    costOf(id) {
      const r = MD.data.recipes[id], c = Object.assign({}, r.cost);
      const isKey = r.out.item && Object.values(MD.data.raids).some(x => x.key === r.out.item);
      if (isKey && MD.sage.has('raidLogistics')) for (const k in c) if (MD.data.items[k]) c[k] = Math.max(1, Math.ceil(c[k] * 0.75));
      return c;
    },
    canCraft(id) {
      if (!EQ.recipeKnown(id)) return false;
      const c = EQ.costOf(id);
      for (const k in c) {
        if (k === 'essence' || k === 'fragments' || k === 'research') { if (!MD.resources.canAfford(k, c[k])) return false; }
        else if (MD.resources.itemCount(k) < c[k]) return false;
      }
      return true;
    },
    craft(id, forge, quiet) { // quiet: no log line (Just-in-Time Synthesis writes one summary)
      if (!EQ.canCraft(id)) return false;
      const r = MD.data.recipes[id], c = EQ.costOf(id);
      for (const k in c) { if (k === 'essence' || k === 'fragments' || k === 'research') MD.resources.spend(k, c[k]); else MD.resources.spendItem(k, c[k]); }
      MD.bus.emit('equipment:crafted', { id });
      let result;
      if (r.out.equip) { const pb = MD.loot.usePristine(id); EQ.gain(r.out.equip, 'craft', pb ? Object.assign({}, forge || {}, { bonus: ((forge && forge.bonus) || 0) + pb }) : forge); if (pb && !quiet) MD.log('✨ Pristine materials: +' + pb.toFixed(2) + ' quality.', 'loot'); if (forge) MD.bus.emit('forge:struck', forge); result = Object.assign({ kind: 'equip', forge }, EQ.lastResult); }
      else { MD.resources.addItem(r.out.item, r.out.n || 1); if (!quiet) MD.log('Crafted ' + MD.data.items[r.out.item].name + '.', 'loot'); result = { kind: 'item', id: r.out.item, n: r.out.n || 1 }; }
      MD.bus.emit('equipment:changed');
      return result;
    },

    /* Kazuma luck (v1.84.0): drops double every 50 luck, uncapped. A chance past 100% gives extra copies,
       a failed roll can be rolled again ("…and yet it dropped anyway"), and a jackpot kill rolls every drop ×10
       and pays the enemy's best Predator haul ×10. */
    LUCK_DOUBLING: 50,
    luckMult(luck) { return Math.pow(2, Math.max(0, luck || 0) / EQ.LUCK_DOUBLING); },
    /** The chance after luck. It can go past 1: the whole part is guaranteed copies. */
    luckChance(base, luck) { return base * EQ.luckMult(luck); },
    /** Chance that a failed drop roll gets a second roll: 0.1% per luck point, up to 25%. */
    luckReroll(luck) { return Math.min(0.25, Math.max(0, luck || 0) * 0.001); },
    /** Chance that a kill is a jackpot: 1 in (2000 − 5 × luck), never better than 1 in 200. */
    jackpotChance(luck) { return 1 / Math.max(200, 2000 - 5 * Math.max(0, luck || 0)); },
    /** Average copies one luckRoll gives: the chance itself, plus the second roll a failed drop gets (only when it can fail). */
    luckExpected(base, luck) {
      const c = EQ.luckChance(base, luck);
      return c < 1 ? c + (1 - c) * EQ.luckReroll(luck) * c : c;
    },
    /** Rolls one drop. Returns { n: copies, saved: true when only the second roll gave it }. */
    luckRoll(base, luck, rnd) {
      rnd = rnd || Math.random;
      const c = EQ.luckChance(base, luck); let n = Math.floor(c);
      if (rnd() < c - n) n++;
      if (n === 0 && rnd() < EQ.luckReroll(luck) && rnd() < c) return { n: 1, saved: true };
      return { n, saved: false };
    },
    /** "0.01% → 0.16% (Luck ×16)" for the Great Sage's readouts. */
    rareText(base) {
      const luck = MD.stats.get().luck || 0, c = EQ.luckChance(base, luck), pct = v => (v * 100 < 0.1 ? (v * 100).toFixed(3) : v * 100 < 10 ? (v * 100).toFixed(2) : MD.fmt(v * 100, 1)) + '%';
      return luck > 0 ? pct(base) + ' → ' + pct(c) + ' (Luck ×' + MD.fmt(EQ.luckMult(luck), 1) + ')' : pct(base);
    },
    luckTip(luck) {
      return 'Great Sage: every drop chance ×' + MD.fmt(EQ.luckMult(luck), 2) + ' (it doubles every ' + EQ.LUCK_DOUBLING + ' luck, no cap; past 100% the rest becomes extra copies). ' +
        'A failed drop rolls again ' + (EQ.luckReroll(luck) * 100).toFixed(1) + '% of the time. Jackpot kills: 1 in ' + MD.fmt(1 / EQ.jackpotChance(luck)) + '. Luck also raises crit and Steal.';
    },
    _lastPile: 0,
    /** A drop the first roll refused and luck's second roll gave. chance (optional): its chance after luck (Savvy? under 1%). */
    luckySaved(what, chance) {
      const st = MD.state; st.stats.luckSaves = (st.stats.luckSaves || 0) + 1;
      if (chance) MD.achievements.captain.onLuckSave(chance);
      const quips = ['…and yet it dropped anyway.', 'The roll failed. The universe did not care.', 'It should not have dropped. It dropped.', 'Aqua: "HOW?!"'];
      let msg = '🍀 ' + quips[Math.floor(Math.random() * quips.length)] + ' (' + what + ')';
      if (MD.stats.get().luck >= 100 && Math.random() < 0.34) msg += ' ' + MD.evolution.uniqueName('greatSage') + ': «Probability: irrelevant.»';
      MD.log(msg, 'crit');
    },

    /** Drops on defeat. Luck doubles every chance per 50 points (see luckRoll). */
    rollDrops(enemyDef, opts) {
      const st = MD.state, luck = MD.stats.get().luck, plain = !!(opts && opts.plain); // plain: extra rolls (Turbo Granny) — no jackpot, no Rare Finds
      const jackpot = !plain && Math.random() < EQ.jackpotChance(luck), dropPct = (1 + MD.rareFinds.dropPct()) * ((opts && opts.mult) || 1); // mult: Named Monsters
      if (jackpot) {
        st.stats.luckJackpots = (st.stats.luckJackpots || 0) + 1;
        MD.log('💰 JACKPOT! ' + enemyDef.name + ' explodes into loot. Aqua: "THAT\'S NOT FAIR, I\'M A GODDESS!"', 'level');
        const ab = enemyDef.absorb && enemyDef.absorb.items, got = [], s = MD.stats.get();
        if (ab) for (const id in ab) {
          const n = Math.round(ab[id][1] * 10 * (1 + s.materialPct + MD.predator.levelMaterialBonus()));
          if (n > 0 && MD.data.items[id]) { MD.resources.addItem(id, n); got.push(n + '× ' + MD.data.items[id].name); }
        }
        if (got.length) MD.log('💰 Jackpot haul: ' + got.join(', ') + '.', 'loot');
        MD.bus.emit('luck:jackpot', { id: enemyDef.id });
      }
      if (!plain) MD.rareFinds.onKill(enemyDef, jackpot);
      if (!enemyDef.drops) return;
      for (const d of enemyDef.drops) {
        const base = d.chance * dropPct * (jackpot ? 10 : 1), r = EQ.luckRoll(base, luck);
        let n = r.n;
        if (jackpot && !d.ability) n *= 10;
        if (!d.ability) MD.loot.record(enemyDef.id, d.item || d.equip, n, EQ.luckExpected(base, luck) * (jackpot ? 10 : 1)); // Loot Ledger: the second roll counts in what you should get
        if (!n) continue;
        if (d.ability) {
          if (!MD.abilities.owned(d.ability)) { MD.abilities.acquire(d.ability, 'drop'); MD.log('‼ ' + enemyDef.name + ' dropped something impossible: ' + MD.data.abilities[d.ability].name + '!', 'level'); MD.bus.emit('ability:rareDrop', { id: d.ability }); }
        } else if (d.equip) {
          EQ.gain(d.equip, 'drop');
          if (n > 1) { MD.resources.add('fragments', 2 * (n - 1)); MD.log('🍀 …and ' + (n - 1) + ' more ' + EQ.def(d.equip).name + '. Broken down into ' + 2 * (n - 1) + ' Realm Fragments.', 'loot'); }
        } else if (d.item) {
          MD.resources.addItem(d.item, (d.n || 1) * n);
          if (n > 1 && !jackpot && Date.now() - EQ._lastPile > 10000) { EQ._lastPile = Date.now(); MD.log('🍀 Luck: ' + MD.data.items[d.item].name + ' ×' + MD.fmt(n) + ' from one ' + enemyDef.name + '.', 'loot'); }
        }
        if (r.saved) EQ.luckySaved(d.ability ? MD.data.abilities[d.ability].name : d.equip ? EQ.def(d.equip).name : MD.data.items[d.item].name, EQ.luckChance(base, luck));
      }
    },
    tick(dt) { acc += dt; if (acc < 1) return; acc = 0; EQ.discoverRecipes(); }
  };
})(window.MD);

/* minigames.js — Kaijin's Forge (timing strikes for crafting), Shion's Kitchen (meals), the Grail Shard shop.
   state.kitchen = { meal: null | { name, tastes:{taste:n}, mult, disaster, devoured, until }, cooked, disasters, book:{ key: name } }
   state.grailWar.blessing (Grail Blessing level) · state.grailWar.reroll = { period, n }
   The forge itself is transient (the UI runs the strikes and hands the result to MD.equipment.craft / reforge). */
(function (MD) {
  'use strict';

  /* ================= Kaijin's Forge ================= */
  const FC = () => MD.data.forgeConfig;
  const FG = MD.forge = {
    /** Half-widths of the perfect and good zones (bar runs 0..1). */
    zone() {
      const c = FC(), TP = MD.tempest;
      let p = c.perfectHalf + c.perSmithyLevel * TP.level('smithy');
      if (TP.named('kaijin')) p += c.kaijinNamed;
      if (TP.st().posts.smithy === 'kaijin') p += c.kaijinPosted;
      return { perfect: p, good: p * c.goodMult };
    },
    /** Sweeps per second: higher grades are harder to time. */
    speed(equipId) { const d = MD.data.equipment[equipId], g = d ? MD.data.gearGrades[d.rarity] : null; return FC().speedBase + FC().speedPerGrade * (g ? g.order : 2); },
    /** Marker position (0..1) after `t` seconds: a triangle wave, there and back. */
    pos(t, speed) { const x = (t * speed) % 2; return x <= 1 ? x : 2 - x; },
    judge(pos, center) { const z = FG.zone(), d = Math.abs(pos - center); return d <= z.perfect ? 'perfect' : d <= z.good ? 'good' : 'miss'; },
    /** Sweet-spot centres for a forging, kept away from the edges. */
    centers(n) { const out = []; for (let i = 0; i < (n || FC().strikes); i++) out.push(0.2 + Math.random() * 0.6); return out; },
    /** { bonus, cap } from the strike results. */
    result(marks) {
      const c = FC(); let bonus = 0;
      for (const m of marks) bonus += c[m] || 0;
      const all = marks.length >= c.strikes && marks.every(m => m === 'perfect');
      return { bonus: Math.round(bonus * 1000) / 1000, cap: all ? c.perfectCapBonus : 0, marks: marks.slice() };
    },
    handMode() { return MD.state.settings.handForge !== false; }
  };

  /* ================= Shion's Kitchen ================= */
  const KC = () => MD.data.kitchenConfig, T = () => MD.data.tastes;
  const KI = MD.kitchen = {
    st() { return MD.state.kitchen; },
    unlocked() { return MD.evolution.checkAll(KC().unlock).ok; },
    chef() { return KI.st().cooked >= KC().chefAt; },
    gluttony() { return MD.evolution.tier('predator') >= 1; },
    ingredients() { return Object.keys(MD.data.ingredients).filter(id => MD.data.items[id]); },
    /** Ingredients you have enough of right now. */
    available() { return KI.ingredients().filter(id => MD.resources.itemCount(id) >= KC().units); },
    tasteOf(id) { return MD.data.ingredients[id] || null; },
    /** Taste counts and strength of a dish (before Shion gets to it). */
    dish(ings) {
      const tastes = {}; let cursed = 0;
      for (const id of ings) { const t = KI.tasteOf(id); if (!t) continue; if (t === 'cursed') cursed++; else tastes[t] = (tastes[t] || 0) + 1; }
      const kinds = Object.keys(tastes);
      let mult = Math.pow(KC().cursedMult, cursed);
      if (kinds.length === 1 && tastes[kinds[0]] === KC().slots) mult *= KC().focusMult; // three of a kind: a focused dish
      if (KI.chef()) mult *= 1.25;
      return { tastes, cursed, mult };
    },
    disasterChance(ings) {
      if (KI.chef()) return 0;
      const c = KC(), d = KI.dish(ings || []);
      let p = c.disasterBase - c.perMeal * KI.st().cooked - (MD.tempest.named('shuna') ? c.shuna : 0);
      p = Math.max(c.minChance, p) + c.cursedAdd * d.cursed;
      return Math.min(0.95, Math.max(0, p));
    },
    /** Stat bonuses of a dish: { stat: value } (negative for a disaster that was not devoured). */
    effects(tastes, mult) {
      const out = {};
      for (const t in tastes) { const def = T()[t]; if (!def || !def.stat) continue; out[def.stat] = (out[def.stat] || 0) + def.per * tastes[t] * mult; }
      return out;
    },
    canCook(ings) {
      if (!KI.unlocked() || !Array.isArray(ings) || ings.length !== KC().slots) return false;
      const need = {}; for (const id of ings) { if (!KI.tasteOf(id)) return false; need[id] = (need[id] || 0) + KC().units; }
      for (const id in need) if (MD.resources.itemCount(id) < need[id]) return false;
      return Object.keys(KI.dish(ings).tastes).length > 0; // something edible has to be in it
    },
    dishName(tastes, cursed) {
      const top = Object.keys(tastes).sort((a, b) => tastes[b] - tastes[a]).map(t => T()[t].name);
      const base = top.length === 1 ? (tastes[Object.keys(tastes)[0]] === 3 ? 'Triple ' + top[0] + ' Feast' : top[0] + ' Stew') : top.slice(0, 2).join('-') + ' Platter';
      return (cursed ? 'Forbidden ' : '') + base;
    },
    cook(ings, rng) {
      if (!KI.canCook(ings)) return null;
      const c = KC(), st = KI.st(), r = rng || Math.random;
      const p = KI.disasterChance(ings), d = KI.dish(ings);
      for (const id of ings) MD.resources.spendItem(id, c.units);
      const disaster = r() < p, devoured = disaster && KI.gluttony();
      const name = disaster ? 'Shion\'s ' + MD.data.disasterNames[Math.floor(r() * MD.data.disasterNames.length)] : 'Shion\'s ' + KI.dishName(d.tastes, d.cursed);
      const mult = disaster ? (devoured ? d.mult * c.gluttonyShare : -d.mult) : d.mult;
      const mins = disaster && !devoured ? c.debuffMin : c.mealMin;
      const sh = MD.codes.shion(name); // SHION-COOKING: cosmetic
      st.meal = { name: sh.name, tastes: d.tastes, mult: Math.round(mult * 1000) / 1000, disaster, devoured, until: Date.now() + mins * 60000 };
      st.cooked++; if (disaster) st.disasters++;
      const key = ings.slice().sort().join('+');
      if (!disaster) st.book[key] = name;
      const wasChef = st.cooked - 1 >= c.chefAt;
      MD.stats.invalidate();
      MD.log(disaster ? (devoured ? '🍳 ' + sh.name + '… Gluttony devours it before it can hurt you. Some of its power stays.' : '🍳 ' + sh.name + '. Shion is very proud. You are not well.') : '🍳 ' + sh.name + ' — delicious!', disaster && !devoured ? 'warn' : 'good');
      if (sh.note) MD.log('🍳 ' + sh.note, 'info');
      if (!wasChef && KI.chef()) { MD.log('Shion awakens the Unique Skill Chef: from now on her cooking turns out exactly as she wants.', 'level'); MD.bus.emit('kitchen:chef'); }
      MD.bus.emit('kitchen:changed', { disaster, devoured });
      return Object.assign({ chance: p }, st.meal);
    },
    active() { const m = KI.st().meal; return m && m.until > Date.now() ? m : null; },
    mods() { const m = KI.active(); return m ? KI.effects(m.tastes, m.mult) : {}; },
    tick() { const m = KI.st().meal; if (m && m.until <= Date.now()) { KI.st().meal = null; MD.stats.invalidate(); MD.log('Your meal wears off.', 'info'); MD.bus.emit('kitchen:changed', {}); } }
  };

  /* ================= Grail Shard shop ================= */
  const SH = () => MD.data.grailShop;
  const GS = MD.grailShop = {
    shards() { return MD.resources.itemCount('grailShard'); },
    blessing() { return MD.state.grailWar.blessing || 0; },
    cost(id) { const it = SH()[id]; return id === 'blessing' ? it.cost + it.growth * GS.blessing() : it.cost; },
    can(id) {
      const it = SH()[id]; if (!it || !MD.grailWar.unlocked() || GS.shards() < GS.cost(id)) return false;
      const gw = MD.state.grailWar;
      if (id === 'seal') return MD.state.fate.seals < MD.data.fateConfig.seals;
      if (id === 'reroll') return !MD.grailWar.active() && !(gw.reroll && gw.reroll.period === MD.grailWar.period());
      if (id === 'draftReroll') return MD.grailWar.draftUnlocked() && !MD.grailWar.active() && !(gw.draftReroll && gw.draftReroll.period === MD.grailWar.period());
      if (id === 'manual') return !!MD.fate.servant();
      if (id === 'blessing') return GS.blessing() < it.max;
      return true;
    },
    buy(id) {
      if (!GS.can(id)) return false;
      const gw = MD.state.grailWar, cost = GS.cost(id);
      MD.resources.spendItem('grailShard', cost);
      if (id === 'seal') { MD.state.fate.seals++; MD.bus.emit('fate:seal'); }
      else if (id === 'reroll') { const P = MD.grailWar.period(); gw.reroll = { period: P, n: 1 }; }
      else if (id === 'draftReroll') gw.draftReroll = { period: MD.grailWar.period(), n: 1 };
      else if (id === 'manual') MD.abilities.gainMastery(MD.fate.servant(), 120);
      else if (id === 'blessing') { gw.blessing = GS.blessing() + 1; MD.stats.invalidate(); }
      else if (id === 'fragments') MD.resources.add('fragments', 6);
      MD.log('Grail Shard shop: ' + SH()[id].name + ' (−' + cost + ' 🏆).', 'loot');
      MD.bus.emit('grailwar:changed');
      return true;
    },
    mods() { const b = GS.blessing(); return b ? { atkPct: 0.02 * b, hpPct: 0.02 * b } : {}; }
  };
  MD.bus.on('forge:struck', f => { if (f && f.cap && MD.state) MD.state.flags.flawlessForge = (MD.state.flags.flawlessForge || 0) + 1; });
})(window.MD);

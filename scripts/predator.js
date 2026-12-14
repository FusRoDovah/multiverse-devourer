/* predator.js — absorption: eligibility, costs, materials, ability decoding, Predator levelling. */
(function (MD) {
  'use strict';

  const P = MD.predator = {
    xpToLevel(l) { return Math.floor(30 * Math.pow(1.7, l - 1)); },
    /** Material bonus from Predator's level: +10% per level. */
    levelMaterialBonus() { return 0.1 * (MD.state.predator.level - 1); },

    /** Absorptions needed to decode a granted ability, reduced by Predator level. */
    required(grant) {
      const lvl = MD.state.predator.level;
      return Math.max(1, Math.ceil(grant.req * Math.max(0.4, 1 - 0.08 * (lvl - 1))) - MD.stats.get().decodeReduce);
    },
    manaCost(enemyId) {
      const e = MD.data.enemies[enemyId]; if (!e || !e.absorb) return 0;
      const s = MD.stats.get(), lvl = MD.state.predator.level;
      return Math.max(0, e.absorb.mana * (1 + s.absorbCostPct) * Math.pow(0.95, lvl - 1));
    },

    /** Check conditions. ctx (optional) = { killingElement } from the finished fight. */
    eligibility(enemyId, ctx) {
      const e = MD.data.enemies[enemyId], st = MD.state, reasons = [];
      if (!e || !e.absorb) return { ok: false, reasons: ['Cannot be absorbed.'], hard: true };
      let hard = false;
      for (const c of e.absorb.conditions) {
        if (c.type === 'never') { reasons.push(c.text); hard = true; }
        else if (c.type === 'analysis' && (st.sage.analysis[enemyId] || 0) < c.value) reasons.push('Needs ' + c.value + '% analysis (have ' + Math.floor(st.sage.analysis[enemyId] || 0) + '%).');
        else if (c.type === 'predatorLevel' && st.predator.level < c.value) reasons.push('Needs Predator level ' + c.value + '.');
        else if (c.type === 'killingBlow' && ctx && ctx.killingElement !== c.element) reasons.push('Must be finished with ' + MD.data.elements[c.element].name + ' damage.');
      }
      return { ok: reasons.length === 0, reasons, hard };
    },

    /** Attempt absorption after a victory. Returns a result object for logging. */
    tryAbsorb(enemyId, zoneMult, ctx, manual) {
      const st = MD.state, e = MD.data.enemies[enemyId];
      if (!st.predator.autoAbsorb && !manual) return { done: false, reason: 'off' };
      if (MD.codes.gatherInstead(enemyId, 1)) return { done: false, reason: 'NO-PREDATOR: Great Sage gathers instead.' }; // challenge
      const el = P.eligibility(enemyId, ctx);
      if (!el.ok) return { done: false, reason: el.reasons[0], hard: el.hard };
      const cost = P.manaCost(enemyId);
      if (!MD.resources.spendMana(cost)) return { done: false, reason: 'Not enough mana to absorb (' + MD.fmt(cost, 1) + ').' };
      return P.absorb(enemyId, zoneMult);
    },

    absorb(enemyId, zoneMult) {
      const st = MD.state, e = MD.data.enemies[enemyId], s = MD.stats.get();
      // Extra absorption counts: Analytical Devourer synergy and the Devourer capstone
      let count = 1;
      if (MD.evolution.synergy('analyticalDevourer') && MD.sage.analysis(enemyId) >= 100) count++;
      if (s.devourChance && Math.random() < Math.min(0.75, s.devourChance)) count++;
      if (MD.evolution.beelzebuth()) count *= 2; // Beelzebuth: every absorption counts double
      MD.achievements.captain.note(enemyId); // The Compass: what Predator has started decoding, and since when
      st.predator.absorbed[enemyId] = (st.predator.absorbed[enemyId] || 0) + count;
      st.stats.absorbs++;
      MD.abilities.gainMastery('predator', 1);
      st.abilities.predator.uses++;

      // Materials
      const gained = [], gainedN = {};
      for (const id in e.absorb.items) {
        const [lo, hi] = e.absorb.items[id];
        let n = (lo + Math.floor(Math.random() * (hi - lo + 1))) * count; // Insatiable / Analytical Devourer: double absorption = double materials
        const bonus = (s.materialPct + P.levelMaterialBonus()) * n;
        n += Math.floor(bonus) + (Math.random() < bonus % 1 ? 1 : 0);
        if (n > 0) { MD.resources.addItem(id, n); gained.push(n + '× ' + MD.data.items[id].name); gainedN[id] = n; }
      }
      if (MD.loot.pristineFrom(enemyId, gainedN)) gained.push('✨ pristine');
      // Predator XP
      const xp = (4 + e.xp) * (zoneMult || 1) * (st.sage.research.done.digestion ? 1.5 : 1);
      P.addXp(xp);

      MD.log(MD.evolution.uniqueName('predator') + ' absorbed ' + e.name + (count > 1 ? ' (×' + count + ')' : '') + (gained.length ? ': ' + gained.join(', ') : '') + '.', 'absorb');
      // On-absorb effects (Devourer nodes, Predatory Instinct, Mending Absorption)
      if (s.absorbHealPct) MD.combat.healPlayer(s.maxHp * s.absorbHealPct);
      if (s.absorbMana) MD.resources.addMana(s.absorbMana);
      if (s.feast) MD.combat.addFeast();

      // Ability decoding
      const total = st.predator.absorbed[enemyId], acquired = [], compass = MD.achievements.captain.target();
      for (const g of e.absorb.grants) {
        if (!MD.abilities.owned(g.ability) && total >= P.required(g)) {
          if (MD.abilities.acquire(g.ability, 'absorbed ' + e.name)) acquired.push(g.ability);
        }
      }
      MD.achievements.captain.decoded(compass, acquired);
      MD.bus.emit('predator:absorbed', { enemyId, acquired });
      return { done: true, acquired };
    },

    /** Absorption performed by a duplicate: no mana, no per-kill log; still yields materials and decode progress. */
    absorbQuiet(enemyId, zoneMult, n) {
      const st = MD.state, e = MD.data.enemies[enemyId], s = MD.stats.get();
      const out = {};
      if (!e || !e.absorb || n <= 0) return out;
      if (MD.codes.gatherInstead(enemyId, n)) return out; // NO-PREDATOR challenge
      MD.achievements.captain.note(enemyId); // The Compass
      st.predator.absorbed[enemyId] = (st.predator.absorbed[enemyId] || 0) + n;
      st.stats.absorbs += n;
      for (const id in e.absorb.items) {
        const [lo, hi] = e.absorb.items[id];
        const avg = (lo + hi) / 2 * (1 + s.materialPct + P.levelMaterialBonus()) * (1 + s.duplicateLoot) * n;
        const got = Math.floor(avg) + (Math.random() < avg % 1 ? 1 : 0);
        if (got > 0) { MD.resources.addItem(id, got); out[id] = got; }
      }
      P.addXp((4 + e.xp) * (zoneMult || 1) * n * 0.5);
      const compass = MD.achievements.captain.target(), got = [];
      for (const g of e.absorb.grants) if (!MD.abilities.owned(g.ability) && st.predator.absorbed[enemyId] >= P.required(g) && MD.abilities.acquire(g.ability, 'a duplicate absorbed ' + e.name)) got.push(g.ability);
      MD.achievements.captain.decoded(compass, got);
      return out;
    },
    addXp(amount) {
      const pr = MD.state.predator; pr.xp += amount;
      while (pr.xp >= P.xpToLevel(pr.level)) {
        pr.xp -= P.xpToLevel(pr.level); pr.level++;
        MD.log('Predator reached level ' + pr.level + '. Absorption is cheaper and decodes faster.', 'level');
        MD.bus.emit('predator:level', { level: pr.level });
        // A lower requirement may already be met by past absorptions
        P.recheckAll();
      }
    },

    /** After Predator levels up, decode anything whose requirement is now satisfied. */
    recheckAll() {
      const st = MD.state;
      for (const enemyId in st.predator.absorbed) {
        const e = MD.data.enemies[enemyId]; if (!e || !e.absorb) continue;
        for (const g of e.absorb.grants) {
          if (!MD.abilities.owned(g.ability) && st.predator.absorbed[enemyId] >= P.required(g)) MD.abilities.acquire(g.ability, 'stored absorption data');
        }
      }
    },

    /** On load: grant what the save already earned but never received (a decode rule fixed later, e.g. Automaton Core,
        Black Tide Hunger and Void Hunger; a copy skill of an enemy analysed to 100% before the skill existed). */
    reconcile() {
      const st = MD.state; if (!st || (MD.tower && MD.tower.active())) return; // inside the Tower everything would be borrowed
      P.recheckAll();
      for (const id in st.sage.analysis) MD.sage.copyCheck(id);
    },
    toggleAuto() {
      MD.state.predator.autoAbsorb = !MD.state.predator.autoAbsorb;
      MD.log('Auto-absorb ' + (MD.state.predator.autoAbsorb ? 'enabled' : 'disabled — mana is saved for abilities') + '.', 'info');
      MD.bus.emit('predator:toggle');
    }
  };
  MD.bus.on('state:loaded', () => P.reconcile());
})(window.MD);

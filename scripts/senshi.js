/* scripts/senshi.js — Senshi's cooking (Delicious in Dungeon). In that realm, monsters you defeat go into Senshi's pot:
   every `winsPerMeal` wins he cooks the two monsters you ate most into a dish (tastes from MD.data.tastes: the top one counts
   double). The meal lasts `duration` seconds of real time and works everywhere, next to Shion's meal. Realm rule "Dungeon
   Hunger": inside the realm you deal less damage while you have not eaten. Wins in the Tower do not count.
   state.senshi = { eaten: { enemyId: n }, wins, meal: null | { name, tastes, mult, until }, meals }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.senshiConfig;

  const SE = MD.senshi = {
    st() { return MD.state.senshi; },
    unlocked() { return !!MD.state && (MD.realms.unlocked('delicious') || SE.st().meals > 0); },
    meal() { const m = MD.state && MD.state.senshi && MD.state.senshi.meal; return m && m.until > Date.now() ? m : null; },
    mult() { return C().mult * (1 + (MD.stats.get().mealPowerPct || 0)); },
    hungry() { return MD.realms.has('dungeonHunger') && !MD.tower.active() && !SE.meal(); },

    /** A win in the realm: the monster goes into the pot (non-sapient monsters with a `taste`). */
    onVictory(en) {
      if (!MD.realms.has('dungeonHunger') || MD.tower.active()) return;
      const d = en.def; if (!d.taste) return;
      const st = SE.st(); st.eaten[d.id] = (st.eaten[d.id] || 0) + 1; st.wins++;
      if (st.wins >= C().winsPerMeal) SE.cook();
    },
    /** Senshi cooks the two monsters eaten most since the last meal. */
    cook() {
      const st = SE.st(), E = MD.data.enemies;
      const top = Object.keys(st.eaten).filter(id => E[id] && E[id].taste).sort((a, b) => st.eaten[b] - st.eaten[a]).slice(0, 2);
      if (!top.length) return false;
      const tastes = {}; tastes[E[top[0]].taste] = (tastes[E[top[0]].taste] || 0) + 2; if (top[1]) tastes[E[top[1]].taste] = (tastes[E[top[1]].taste] || 0) + 1;
      const dishes = C().dishes, name = (top[1] ? E[top[1]].dishName + ' and ' : '') + E[top[0]].dishName + ' ' + dishes[st.meals % dishes.length];
      st.meal = { name, tastes, mult: SE.mult(), until: Date.now() + C().duration * 1000 };
      st.meals++; st.wins = 0; st.eaten = {};
      MD.stats.invalidate();
      MD.log('🍲 Senshi serves ' + name + '. "Eat. You cannot fight on an empty stomach."', 'good');
      MD.bus.emit('senshi:meal', { name });
      return true;
    },
    mods() { const m = SE.meal(); return m ? MD.kitchen.effects(m.tastes, m.mult) : {}; },
    tick() { const st = MD.state && MD.state.senshi; if (st && st.meal && st.meal.until <= Date.now()) { st.meal = null; MD.stats.invalidate(); MD.log('Senshi\'s meal wears off. He is already sharpening the knife.', 'info'); MD.bus.emit('senshi:meal', {}); } }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.kill', 400, 'senshi', v => MD.senshi.onVictory(v.en));
})(window.MD);

/* loops.js — Return by Death Loops. state.loops = { best:{ scenarioId: stars 0..3 }, run: null|{ id, step, deaths, known:{ "step:option": true },
   cleared:{ "step:option": true }, last: null|{ step, option, text } }, solved, deaths }.
   Live play only; a run can be left and resumed (it is saved). Dying resets to step 0 but keeps what you learned. */
(function (MD) {
  'use strict';
  const SC = () => MD.data.loopScenarios;
  const LP = MD.loops = {
    st() { return MD.state.loops; },
    unlocked() { return MD.evolution.checkAll(MD.data.loopConfig.unlock).ok; },
    open(id) { const s = SC()[id]; return !!s && LP.unlocked() && MD.evolution.checkAll(s.unlock).ok; },
    run() { return LP.st().run; },
    stars(id, deaths) { const s = SC()[id]; return deaths <= 1 ? 3 : deaths <= s.steps.length ? 2 : 1; },
    /** Great Sage rules out one fatal choice per step from Raphael on. */
    sageHint(id, step) {
      if (MD.evolution.tier('greatSage') < 1) return -1;
      const opts = SC()[id].steps[step].options; return opts.findIndex(o => !o.ok);
    },
    start(id) {
      if (!LP.open(id) || LP.run()) return false;
      LP.st().run = { id, step: 0, deaths: 0, known: {}, last: null };
      MD.bus.emit('loops:changed'); return true;
    },
    abandon() { if (!LP.run()) return false; LP.st().run = null; MD.bus.emit('loops:changed'); return true; },
    /** Choose option i at the current step. Returns { ok, died, solved, text }. */
    choose(i) {
      const L = LP.st(), run = L.run; if (!run) return null;
      const sc = SC()[run.id], step = sc.steps[run.step], o = step && step.options[+i]; if (!o) return null;
      if (!o.ok) {
        run.deaths++; L.deaths++;
        run.known[run.step + ':' + i] = true;
        run.last = { step: run.step, option: +i, text: o.death };
        run.step = 0;
        MD.log('☠ Return by Death. ' + o.death, 'warn');
        MD.bus.emit('loops:died', { id: run.id }); MD.bus.emit('loops:changed');
        return { died: true, text: o.death };
      }
      run.last = null; run.step++;
      if (run.step < sc.steps.length) { MD.bus.emit('loops:changed'); return { ok: true }; }
      return LP.finish();
    },
    finish() {
      const L = LP.st(), run = L.run, sc = SC()[run.id], stars = LP.stars(run.id, run.deaths), prev = L.best[run.id] || 0, rw = sc.reward;
      L.run = null;
      const first = !prev;
      if (first) {
        L.solved++;
        MD.evolution.claim('loops:' + run.id, rw.ep, 'Return by Death: ' + sc.name);
        MD.resources.add('essence', Math.max(1e6, MD.stats.get().essenceRate * rw.essenceMin * 60));
        for (const it in rw.items) MD.resources.addItem(it, rw.items[it]);
      } else MD.resources.add('essence', Math.max(1e5, MD.stats.get().essenceRate * rw.essenceMin * 6)); // replays: a tenth
      if (stars > prev) L.best[run.id] = stars;
      if (stars === 3 && prev < 3) for (const it in rw.items) MD.resources.addItem(it, rw.items[it]); // ★★★ doubles the items once
      MD.log('⟲ ' + sc.name + ' solved after ' + run.deaths + ' death' + (run.deaths === 1 ? '' : 's') + ': ' + '★'.repeat(stars) + '☆'.repeat(3 - stars) + '.', 'level');
      if (Object.keys(SC()).every(id => (L.best[id] || 0) >= 3) && !MD.abilities.owned('witchBlessing')) MD.abilities.acquire('witchBlessing', 'loops');
      MD.bus.emit('loops:solved', { id: run.id, stars, deaths: run.deaths, first });
      MD.bus.emit('loops:changed');
      return { solved: true, stars, deaths: run.deaths, first };
    }
  };
})(window.MD);

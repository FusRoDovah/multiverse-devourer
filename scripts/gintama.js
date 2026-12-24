/* scripts/gintama.js — Genre Shift (secret realm Gintama).
   The realm runs in arcs: every `episode` (12) wins in its zones the arc changes to another one at random.
   Comedy: enemies −35% ATK at spawn; you +20% damage, +25% Essence. Serious: enemies +50% HP and ATK, rewards ×2; you +30% damage,
   +100% materials. Parody: skills whose home is another world hit +40% (combat.applyAbility), telegraphs are censored
   (combat.chargeVisible) and enemy names get a bleep. Zone fights only for the enemy side (not raids, not the Tower).
   state.gintama = { arc, left, episodes }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.gintamaConfig;
  const GT = MD.gintama = {
    st() { return MD.state.gintama; },
    active() { return !!MD.state && MD.realms.has('genreShift') && !MD.tower.active(); },
    arc() { return GT.active() ? (C().arcs[GT.st().arc] ? GT.st().arc : 'comedy') : null; },
    /** The current arc's definition (an unknown arc in an old save reads as Comedy). */
    arcDef() { return C().arcs[GT.st().arc] || C().arcs.comedy; },
    def() { return GT.active() ? GT.arcDef() : null; },
    /** Change the arc (to a different one). */
    next(force) {
      const st = GT.st(), ids = Object.keys(C().arcs).filter(a => a !== st.arc), a = force || ids[Math.floor(Math.random() * ids.length)];
      st.arc = a; st.left = C().episode; st.episodes++;
      MD.stats.invalidate();
      const d = C().arcs[a]; MD.log('📺 Next episode: the ' + d.icon + ' ' + d.name + ' begins. ' + d.desc, 'info');
      MD.bus.emit('gintama:arc', { arc: a });
    },
    onSpawn(en) {
      const d = GT.def(); if (!d) return;
      if (d.enemyHp) { en.maxHp *= d.enemyHp; en.hp = en.maxHp; }
      if (d.enemyAtk) en.atk *= d.enemyAtk;
      if (d.reward) en.rewardMult *= d.reward;
      if (GT.arc() === 'parody') en.name = GT.bleep(en.name);
    },
    /** "Kag█ra": one letter of the longest word censored. */
    bleep(name) {
      const words = String(name).split(' '); let w = 0; words.forEach((x, i) => { if (x.length > words[w].length) w = i; });
      const x = words[w]; if (x.length < 4) return name;
      const i = 1 + Math.floor(x.length / 2) - 1; words[w] = x.slice(0, i) + '█' + x.slice(i + 1); return words.join(' ');
    },
    onVictory() {
      if (!GT.active() || MD.combat.rt.raid || MD.dungeons.active()) return;
      const st = GT.st(); if (--st.left <= 0) GT.next();
    },
    /** Parody arc: a skill from another world hits harder. */
    abilityMult(id) { return GT.arc() === 'parody' && MD.statistics.homeOf('ability', id) !== 'gintama' ? 1 + C().arcs.parody.borrowed : 1; },
    censored() { return GT.arc() === 'parody'; },
    mods() { const d = GT.def(); return d && d.mods ? Object.assign({}, d.mods) : {}; }
  };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('spawn.start', 510, 'gintama', c => { if (!C.rt.raid && !MD.tower.active()) MD.gintama.onSpawn(c.en); }); // the current arc
    C.rule('charge.visible', 400, 'gintama.parody', c => { if (MD.gintama.censored()) { c.v = false; return true; } }); // the Parody Arc censors every telegraph
    C.rule('victory.kill', 800, 'gintama', () => MD.gintama.onVictory());
    C.rule('ability.scale', 100, 'gintama.parody', a => { a.mult *= MD.gintama.abilityMult(a.id); }); // the Parody Arc
  }
})(window.MD);

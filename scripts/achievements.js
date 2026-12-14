/* achievements.js — achievements and titles (Phase 5).
   state.achievements = { done:{ [id]: timestamp }, title: achievementId|null, raidsEver:{ [raidId]: true } }
   Checked every 2 seconds and after loading (retroactive). Every 10 achievement points: +1% Essence and +1% damage,
   permanently. Titles are cosmetic and shown next to your name. Earned achievements survive reincarnation. */
(function (MD) {
  'use strict';
  let acc = 0, modIds = null; // modIds: achievements that carry their own mods (found once)

  const AC = MD.achievements = {
    st() { return MD.state.achievements; },
    has(id) { return !!AC.st().done[id]; },
    points() { let p = 0; for (const id in AC.st().done) { const a = MD.data.achievements[id]; if (a) p += a.pts; } return p; },
    totalPoints() { return Object.values(MD.data.achievements).reduce((a, b) => a + b.pts, 0); },
    /** Permanent bonus from points (read by stats.js), plus the few achievements that carry `mods` of their own ("Captain" Jack Sparrow). */
    mods() {
      const k = Math.floor(AC.points() / 10) * 0.01, out = k ? { essencePct: k, dmgPct: k } : {};
      if (!modIds) modIds = Object.keys(MD.data.achievements).filter(id => MD.data.achievements[id].mods);
      for (const id of modIds) if (AC.has(id)) { const m = MD.data.achievements[id].mods; for (const key in m) out[key] = (out[key] || 0) + m[key]; }
      return out;
    },
    check(quiet) {
      const st = MD.state, got = [];
      for (const id in MD.data.achievements) {
        if (AC.has(id)) continue;
        let ok = false; try { ok = !!MD.data.achievements[id].check(st); } catch (e) { ok = false; }
        if (ok) { AC.st().done[id] = Date.now(); got.push(id); }
      }
      if (got.length) {
        MD.stats.invalidate();
        for (const id of got) {
          const a = MD.data.achievements[id];
          if (!quiet) MD.log('🏆 Achievement: ' + a.name + ' (+' + a.pts + ' points' + (a.title ? ', title “' + a.title + '”' : '') + ').', 'level');
          MD.bus.emit('achievement:earned', { id, quiet: !!quiet });
        }
      }
      return got;
    },
    titles() { return Object.keys(AC.st().done).filter(id => MD.data.achievements[id] && MD.data.achievements[id].title); },
    setTitle(id) {
      if (id && (!AC.has(id) || !MD.data.achievements[id].title)) return false;
      AC.st().title = id || null; MD.bus.emit('achievement:title'); return true;
    },
    titleText() { const id = AC.st().title; return id && MD.data.achievements[id] ? MD.data.achievements[id].title : ''; },
    tick(dt) { acc += dt; if (acc < 2) return; acc = 0; AC.check(false); }
  };
  /* The Captain's achievements (v1.113.0): "Captain" Jack Sparrow, Savvy?, The Compass, Why Is the Rum Gone?
     state.achievements.captain = { corrected, savvy, rum, compass, wanted: { abilityId: playtime when Predator started decoding it } }.
     Kept through every reset, like the rest of state.achievements. */
  const CAP = AC.captain = {
    st() { return AC.st().captain; },
    sage() { return MD.evolution.uniqueName('greatSage'); },
    /** A name typed in the code box or the name field (upper case; a leading THE, spaces and punctuation ignored).
        Returns 'corrected' (the pirate's name without his rank: Great Sage corrects you and the achievement unlocks),
        'captain' (with the rank: a "Confirmed" only), or null. */
    name(raw) {
      const n = String(raw || '').toUpperCase().replace(/[^A-Z]+/g, ' ').trim().replace(/^THE /, '');
      if (n === 'JACK SPARROW') {
        const first = !CAP.st().corrected; CAP.st().corrected = true;
        MD.log(CAP.sage() + ': «…Captain Jack Sparrow, Master.»', 'sage');
        if (first) AC.check(false);
        return 'corrected';
      }
      if (n === 'CAPTAIN JACK SPARROW') { MD.log(CAP.sage() + ': «Confirmed. Most people forget the title.»', 'sage'); return 'captain'; }
      return null;
    },
    /** Savvy?: a win with under 5% HP left (read before any on-kill heal). */
    onVictory(hp, maxHp) { if (hp > 0 && maxHp > 0 && hp < maxHp * 0.05) { CAP.st().savvy++; if (CAP.st().savvy === 1) MD.log('🏴 Savvy? You won that with ' + Math.max(1, Math.round(hp / maxHp * 1000) / 10) + '% HP left. It was the plan all along.', 'crit'); } },
    /** Savvy?: a drop whose chance (after luck) was under 1% that the first roll refused and luck's second roll gave anyway. */
    onLuckSave(chance) { if (chance > 0 && chance < 0.01) CAP.st().savvy++; },
    /** Why Is the Rum Gone?: a fight that started with a full stack of Full Potions and drank the last one. */
    onPotion(f) {
      if (!f || !f.rumFull || MD.resources.itemCount('fullPotion') > 0) return;
      f.rumFull = false; CAP.st().rum++;
      MD.combat.clog('🍾 The last Full Potion is gone. ' + CAP.sage() + ': «Answer: you drank them, Master. All of them.»', 'sage');
    },
    /** The Compass: note the abilities Predator has started decoding (first absorption of their enemy). */
    note(enemyId) {
      const e = MD.data.enemies[enemyId], w = CAP.st().wanted; if (!e || !e.absorb) return;
      for (const g of e.absorb.grants) if (!MD.abilities.owned(g.ability) && !(g.ability in w)) w[g.ability] = MD.state.meta.playtime;
    },
    /** The ability the Compass points to: the one you have wanted longest and still do not own. */
    target() {
      const w = CAP.st().wanted; let best = null;
      for (const id in w) { if (MD.abilities.owned(id)) { delete w[id]; continue; } if (best === null || w[id] < w[best]) best = id; }
      return best;
    },
    /** After a decode: the Compass is found when what it pointed to (wanted for an hour of play or more) is now yours. */
    decoded(target, acquired) {
      const w = CAP.st().wanted;
      if (target && acquired.indexOf(target) >= 0 && MD.state.meta.playtime - w[target] >= CAP.COMPASS_WAIT && !CAP.st().compass) {
        CAP.st().compass = true;
        MD.log('🧭 ' + CAP.sage() + ': «The Compass pointed to ' + MD.data.abilities[target].name + ' all along, Master. It points to what you want most.»', 'sage');
      }
      for (const id of acquired) delete w[id];
    },
    COMPASS_WAIT: 3600
  };
  // Remember raids across reincarnations (raid progress resets, the achievement for clearing all of them should not)
  MD.bus.on('raid:complete', p => { if (MD.state) MD.state.achievements.raidsEver[p.id] = true; });
})(window.MD);

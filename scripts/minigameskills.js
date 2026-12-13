/* scripts/minigameskills.js — minigame skills and riders (MD.mgs, v1.112.0). Data in data/minigameskills.js.
   Each rule belongs to one skill; the minigames call the hooks here. Nothing here plays a minigame for you.
   state.mgs = { records:{ equipId: true }, telepathy (on/off), masayuki (wins), explosion (season index) }
   - Researcher (Kurobe): the forge sweeps at 70% speed on strikes 2–3; an item forged flawlessly once can be forged
     again at "good" on every strike without playing (its record)
   - Telepathy (Saiki): every cheat is called and every poker tell is true, but each game costs D'Arby 2 patience (toggle)
   - Tempter (Diablo): once per banquet, the Lord most against your stance is talked round; +1 Walpurgis Summons per banquet
   - Chosen One (Masayuki): the first lost tournament round of a festival counts as a win; +25% Founder's Medals
   - Just as Planned (Demiurge): once per Realm Conquest, a card that flips nothing flips the weakest enemy neighbour
   - Riders (MD.data.minigameRiders): Great Sage line in the Gamble, Fool's World in duels, Predator line in the Draft and
     Demon Purge, Black Lightning and Thought Acceleration in Demon Purge, Herta's magic in the Simulated Run, Explosion in
     Cabbage Season, Silver Wolf's Exploit, Saitama's training in the System's daily quests. */
(function (MD) {
  'use strict';
  const C = () => MD.data.minigameConfig;

  Object.assign(MD.sig.SIG, {
    researcher: { text: 'Study the work: Kaijin\'s Forge sweeps at 70% speed on the 2nd and 3rd strike, and an item you once forged with three perfect strikes can be forged again at "good" quality without striking' },
    tempter: { text: 'Temptation: once per Walpurgis Banquet, the Demon Lord most against your stance is talked round to approve it, and every banquet leaves an extra Walpurgis Summons for a duel' },
    telepathy: { text: 'Hear every thought: in the Gamblers\' Den every cheat is called out and every poker tell is true — but D\'Arby hates it, and each game costs him twice the patience (switch it off in the Den)' },
    chosenOne: { text: 'The crowd decides: in each festival tournament, the first round your champion loses counts as a win anyway, and Founder\'s Medals are +25%' },
    justAsPlanned: { text: 'All part of the plan: once per Realm Conquest, a card that would flip nothing flips the weakest enemy card next to it anyway' }
  });

  const G = MD.mgs = {
    st() { return MD.state.mgs; },
    has(id) { return MD.abilities.owned(id) && !MD.abilities.merged(id); },
    rider(id) { return MD.data.minigameRiders[id] || null; },
    sageTier() { return G.has('greatSage') || MD.evolution.tier('greatSage') >= 1 ? 1 + Math.max(0, MD.evolution.tier('greatSage')) : 0; },
    predTier() { return MD.evolution.tier('predator'); },

    /* ---------- Researcher: Kaijin's Forge ---------- */
    forgeSpeedMult(strike) { return G.has('researcher') && strike >= 1 ? C().researcherSlow : 1; },
    hasRecord(equipId) { return G.has('researcher') && !!G.st().records[equipId]; },
    onForge(equipId, res) { if (res && res.cap && G.has('researcher') && MD.data.equipment[equipId] && !G.st().records[equipId]) { G.st().records[equipId] = true; MD.log('🔨 Researcher: Kurobe has studied ' + MD.data.equipment[equipId].name + ' — you can forge it again without striking.', 'good'); } },
    recordResult() { return MD.forge.result(['good', 'good', 'good']); },

    /* ---------- Telepathy: Gamblers' Den ---------- */
    telepathy() { return G.has('telepathy') && G.st().telepathy !== false; },
    patienceCost() { return G.telepathy() ? C().telepathyPatience : 1; },

    /* ---------- Tempter: Walpurgis ---------- */
    /** Changes the favour deltas of a stance in place (once per banquet). Returns the lord talked round, or null. */
    tempt(cur, eff) {
      if (!G.has('tempter') || !cur || cur.tempted) return null;
      let worst = null; for (const id in eff) if (eff[id] < 0 && (!worst || eff[id] < eff[worst])) worst = id;
      if (!worst) return null;
      eff[worst] = -eff[worst]; cur.tempted = worst;
      MD.log('😈 Tempter: Diablo has a quiet word with ' + (MD.data.demonLords[worst] || { name: worst }).name + ', who now agrees with you.', 'good');
      return worst;
    },
    banquetSummons() { return G.has('tempter') ? 1 : 0; },

    /* ---------- Chosen One: festival tournament ---------- */
    onTournament(foes, won) {
      const st = G.st(); for (let i = 0; i < won; i++) if (foes[i] && foes[i].id === 'masayuki') st.masayuki++;
      if (st.masayuki >= C().chosenWins && !MD.abilities.owned('chosenOne')) MD.abilities.acquire('chosenOne', 'beat Masayuki ' + C().chosenWins + ' times');
    },
    medalMult() { return G.has('chosenOne') ? 1 + C().chosenMedals : 1; },

    /* ---------- Telepathy's source: a quiet boss win in Saiki's realm ---------- */
    onSaikiWin(en) { if (en && en.def && en.def.boss && MD.saiki.attention() < 1 && !MD.abilities.owned('telepathy')) MD.abilities.acquire('telepathy', 'a boss beaten without anyone noticing'); },

    /* ---------- Just as Planned: Realm Conquest ---------- */
    planned(g, i, card, flips) {
      if (flips.length || g.planned || !G.has('justAsPlanned')) return null;
      const opts = MD.cards.neighbours(i).filter(j => g.board[j].o === 'foe');
      if (!opts.length) return null;
      const j = opts.reduce((a, b) => MD.cards.cellPower(g.board[b].c, g.board[b]) < MD.cards.cellPower(g.board[a].c, g.board[a]) ? b : a);
      g.planned = true; return j;
    },

    /* ---------- Riders: Great Sage's Gamble ---------- */
    bustChance(g) { const V = MD.data.cardConfig.gamble.bj.values, t = MD.cards.total(g.you); let n = 0; for (let v = 1; v <= V; v++) if (t + v > 21) n++; return n / V; },
    /* ---------- Rider: Fool's World in the Skill Deck Duel ---------- */
    canFool(m) { return G.has('foolsWorld') && !!m && !m.over && !m.foolUsed; },
    fool(m) { if (!G.canFool(m)) return false; m.fool = true; m.foolUsed = true; return true; },
    /* ---------- Riders: Predator Draft ---------- */
    draftEats() { return G.predTier() >= 2 ? 2 : 1; },
    draftOffer(g, foeCards, offer) {
      if (G.predTier() < 3 || !foeCards.length) return offer;
      const best = foeCards.reduce((a, b) => b.p > a.p ? b : a);
      return offer.indexOf(best) >= 0 ? offer : [best].concat(offer.slice(0, Math.max(0, offer.length - 1)));
    },
    /* ---------- Riders: Demon Purge ---------- */
    bossShare(w) { return G.predTier() >= 2 ? 1 : w.bossShare; },
    weaponOk(id) { const w = MD.data.fpsWeapons[id]; return !!w && (!w.needs || G.has(w.needs)); },
    canSlow() { return !!MD.state.sage.research.done.thought; },
    /* ---------- Rider: Simulated Run ---------- */
    canReroll(r) { return G.has('hertaMagic') && !!r && !!r.offer && r.rerolled !== r.fight; },
    /* ---------- Rider: Cabbage Season ---------- */
    canExplode() { return G.has('explosion') && MD.cabbage.unlocked() && MD.cabbage.active() && G.st().explosion !== MD.cabbage.index(); },
    explode() {
      if (!G.canExplode()) return null;
      const E = C().explosion, en = MD.data.enemies.seasonCabbage, k = MD.cabbage.index();
      G.st().explosion = k;
      for (let i = 0; i < E.catches; i++) MD.cabbage.onCatch();
      MD.resources.addItem('cabbageHeart', E.hearts);
      const s = MD.stats.get(), essence = Math.max(en.essence * E.catches, s.essenceRate * 60 * E.essenceMin);
      MD.resources.add('essence', essence);
      MD.log('💥 EXPLOSION! The whole flock comes down at once: ' + E.catches + ' cabbages, +' + E.hearts + ' Cabbage Hearts, +◆ ' + MD.fmt(essence) + '. Megumin collapses, happy.', 'loot');
      MD.bus.emit('mgs:changed');
      return { essence, hearts: E.hearts };
    },
    /* ---------- Rider: Exploit ---------- */
    exploitSecs() { return G.has('silverWolf999') ? C().exploitSecs : 0; },
    exploitRuns() { return G.has('silverWolf999') ? C().exploitRuns : 1; },
    /* ---------- Rider: System daily quests ---------- */
    questMult(id) { return id === 'kills' && G.has('dailyTraining') ? C().trainingMult : 1; },
    penaltySpeed() { return G.has('dailyTraining') ? C().penaltySpeed : 1; },

    toggleTelepathy() { G.st().telepathy = !G.telepathy(); MD.bus.emit('mgs:changed'); return G.st().telepathy; },
    sanitize(st) {
      const s = st.mgs;
      if (!s.records || typeof s.records !== 'object') s.records = {};
      for (const k in s.records) if (!MD.data.equipment[k] || !s.records[k]) delete s.records[k]; else s.records[k] = true;
      s.telepathy = s.telepathy !== false;
      s.masayuki = Math.max(0, Math.floor(+s.masayuki || 0));
      s.explosion = Number.isFinite(+s.explosion) ? Math.floor(+s.explosion) : -1;
    }
  };
})(window.MD);

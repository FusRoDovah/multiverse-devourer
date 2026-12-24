/* stands.js — the Stand Arrow's Awakening Trials and Avdol's tarot readings.
   state.arrow = { attempts, awakened, rejections, streak, rejectedUntil }
   state.tarot = { readings, progress:{ cardId: points }, fated:{ enemyId: 'pending'|'met' }, last:[{ card, pos, effect }] } */
(function (MD) {
  'use strict';
  const AC = () => MD.data.arrowConfig, TC = () => MD.data.tarotConfig;

  /* ================= The Stand Arrow ================= */
  const AR = MD.arrow = {
    st() { return MD.state.arrow; },
    unlocked() { return MD.evolution.checkAll(AC().unlock).ok; },
    tier(i) { return AC().resolve[i]; },
    cost(i) { const t = AR.tier(i); return { arrowFragment: t.fragments, essence: t.essence }; },
    rejected() { return AR.st().rejectedUntil > Date.now(); },
    /** Requiem: Golden Spirit while Gold Experience is summoned, fully mastered and not yet evolved. */
    requiemReady(i) { return i === 2 && MD.state.stand === 'goldExperience' && MD.abilities.owned('goldExperience') && MD.abilities.stage('goldExperience') === 0 && MD.abilities.masteryLevel('goldExperience') >= MD.abilities.MASTERY_MAX; },
    chance(i) {
      if (AR.st().streak >= AC().pity) return 1;
      return Math.min(1, AR.tier(i).success + (MD.equipment.equippedIn('standArrow') ? AC().arrowBonus : 0));
    },
    /** Weighted odds of each Stand at this resolve (owned Stands are less likely). */
    odds(i) {
      const w = AR.tier(i).weights, out = {}; let tot = 0;
      for (const id in w) { const v = w[id] * (MD.abilities.owned(id) ? AC().ownedWeight : 1); if (v > 0) { out[id] = v; tot += v; } }
      for (const id in out) out[id] /= tot;
      return out;
    },
    can(i) {
      const t = AR.tier(i); if (!t || !AR.unlocked() || AR.rejected()) return false;
      return MD.resources.itemCount('arrowFragment') >= t.fragments && MD.resources.canAfford('essence', t.essence);
    },
    /** Pierce yourself with the Arrow. Returns { ok, stand, isNew, requiem, rejected } or null. */
    pierce(i, rng) {
      if (!AR.can(i)) return null;
      const r = rng || Math.random, st = AR.st(), t = AR.tier(i), requiem = AR.requiemReady(i);
      MD.resources.spendItem('arrowFragment', t.fragments); MD.resources.spend('essence', t.essence);
      st.attempts++;
      const ok = r() < AR.chance(i);
      let res;
      if (!ok) {
        st.rejections++; st.streak++; st.rejectedUntil = Date.now() + t.rejectMin * 60000;
        MD.stats.invalidate();
        MD.log('🏹 The Arrow rejects you. (' + t.rejectMin + ' min: ' + Math.round(-AC().rejectDmg * 100) + '% less damage.)', 'warn');
        res = { ok: false, rejected: true, minutes: t.rejectMin };
      } else if (requiem) {
        st.streak = 0; st.awakened++;
        const a = MD.state.abilities.goldExperience; a.stage = 1; a.level = 1; a.mastery = 0;
        MD.stats.invalidate(); MD.bus.emit('ability:evolved', { id: 'goldExperience' });
        MD.log('🏹 The Arrow pierces Gold Experience. GOLD EXPERIENCE REQUIEM.', 'level');
        res = { ok: true, stand: 'goldExperience', requiem: true };
      } else {
        st.streak = 0; st.awakened++;
        const odds = AR.odds(i); let x = r(), pick = null;
        for (const id in odds) { pick = id; x -= odds[id]; if (x < 0) break; }
        const isNew = !MD.abilities.owned(pick);
        if (isNew) MD.abilities.acquire(pick, 'arrow');
        else MD.abilities.gainMastery(pick, AC().dupMastery);
        MD.log('🏹 The Arrow awakens ' + (isNew ? 'a new Stand: 「' + MD.data.abilities[pick].name + '」!' : '「' + MD.abilities.displayName(pick) + '」 again — it grows stronger.'), 'level');
        res = { ok: true, stand: pick, isNew };
      }
      MD.bus.emit('arrow:pierced', res);
      return res;
    },
    mods() { return AR.rejected() ? { dmgPct: AC().rejectDmg } : {}; }
  };

  /* ================= Avdol's tarot readings ================= */
  const TA = MD.tarot = {
    st() { return MD.state.tarot; },
    unlocked() { return MD.evolution.checkAll(TC().unlock).ok; },
    card(id) { return MD.data.majorArcana.find(c => c.id === id); },
    can() {
      if (!TA.unlocked()) return false;
      const c = TC().cost; return MD.resources.itemCount('tarotCard') >= c.tarotCard && MD.resources.canAfford('essence', c.essence);
    },
    /** A card's Stand is settled once you own it. */
    done(card) { return !!card.stand && MD.abilities.owned(card.stand); },
    /** Draw three cards (past, present, future) and apply them. Returns [{ card, pos, text }]. */
    read(rng) {
      if (!TA.can()) return null;
      const r = rng || Math.random, st = TA.st(), C = TC(), deck = MD.data.majorArcana.slice(), out = [];
      MD.resources.spendItem('tarotCard', C.cost.tarotCard); MD.resources.spend('essence', C.cost.essence);
      st.readings++;
      const draw = () => deck.splice(Math.floor(r() * deck.length), 1)[0];
      const positions = ['Past', 'Present', 'Future'];
      for (let p = 0; p < positions.length && deck.length; p++) {
        const card = draw(); out.push({ card: card.id, pos: positions[p], text: TA.apply(card, p === 2 ? 2 : 1, out) });
      }
      st.last = out;
      MD.bus.emit('tarot:read', out);
      return out;
    },
    apply(card, weight, out) {
      const st = TA.st(), C = TC();
      if (card.stand) {
        if (TA.done(card)) { MD.abilities.gainMastery(card.stand, C.ownedMastery * weight); return '「' + MD.abilities.displayName(card.stand) + '」 resonates: +' + C.ownedMastery * weight + ' mastery.'; }
        if (st.fated[card.user]) return MD.data.enemies[card.user].name + ' is already on the way.';
        st.progress[card.id] = (st.progress[card.id] || 0) + weight;
        if (st.progress[card.id] >= C.need) {
          st.fated[card.user] = 'pending'; delete st.progress[card.id];
          MD.log('🃏 The cards have spoken: ' + MD.data.enemies[card.user].name + ' (' + MD.data.abilities[card.stand].name + ') will find you in the JoJo realm.', 'level');
          MD.bus.emit('tarot:fated', { enemy: card.user });
          return 'Destiny is sealed: ' + MD.data.enemies[card.user].name + ' will cross your path in the JoJo realm.';
        }
        return 'A Stand user stirs (' + st.progress[card.id] + '/' + C.need + ').';
      }
      if (card.owned) {
        if (MD.abilities.owned(card.owned)) { MD.abilities.gainMastery(card.owned, C.ownedMastery * weight); return '「' + MD.abilities.displayName(card.owned) + '」 resonates: +' + C.ownedMastery * weight + ' mastery.'; }
        if (!card.omen) { MD.resources.add('essence', C.essenceOmen * weight); return 'A Stand you do not have yet… the card turns to Essence (+' + MD.fmt(C.essenceOmen * weight) + ').'; }
      }
      switch (card.omen) {
        case 'refund': MD.resources.addItem('tarotCard', 2); break;
        case 'research': MD.resources.add('research', C.researchOmen * weight); break;
        case 'essence': MD.resources.add('essence', C.essenceOmen * weight); break;
        case 'fragment': MD.resources.addItem('arrowFragment', weight); break;
        case 'redraw': {
          const rest = MD.data.majorArcana.filter(c => c.id !== 'judgement' && !out.some(o => o.card === c.id));
          const extra = rest[Math.floor(Math.random() * rest.length)];
          return card.text + ' → ' + extra.name + ': ' + TA.apply(extra, 1, out.concat([{ card: extra.id }]));
        }
      }
      return card.text;
    },
    /** Fated users still to meet or still to copy. */
    pendingUsers() { const f = TA.st().fated; return Object.keys(f).filter(e => { const c = MD.data.enemies[e].copy; return f[e] === 'pending' || (c && !MD.abilities.owned(c.ability)); }); },
    /** Combat hook: which fated user (if any) appears instead of a normal encounter in a JoJo zone. */
    encounter(rng) {
      const st = MD.state; if (st.realm.current !== 'jojo') return null;
      const z = MD.combat.zone(); if (!z || z.secret) return null;
      const f = TA.st().fated, r = rng || Math.random;
      const pend = Object.keys(f).filter(e => f[e] === 'pending');
      if (pend.length) { const e = pend[0]; f[e] = 'met'; MD.log('🃏 ' + MD.data.enemies[e].name + ' appears — just as the cards foretold.', 'boss'); return e; }
      const rec = TA.pendingUsers().filter(e => f[e] === 'met');
      if (rec.length && r() < TC().recurChance) return rec[Math.floor(r() * rec.length)];
      return null;
    }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('spawn.pick', 100, 'jojo.tarot', c => { const x = MD.tarot.encounter(); if (x) { c.id = x; return true; } }); // fated Stand users in JoJo zones
  MD.combat.rule('hit.damage', 200, 'jojo.standRules', h => { if (h.en.def.traits.standUser && !MD.state.stand) h.dmg *= 0.5; }); // only a Stand can face a Stand
})(window.MD);

/* sage.js — Great Sage: enemy analysis tiers, research projects, combat advice, Sage levelling. */
(function (MD) {
  'use strict';
  const N = MD.num;

  const S = MD.sage = {
    TIERS: [0, 25, 50, 75, 100],
    TIER_TEXT: ['Unknown', 'Basic stats (approximate)', 'Exact stats, weaknesses & resistances', 'Mechanics & absorption requirements', 'Complete: hidden insight, +10% damage'],
    FOCUS_COST: 5, FOCUS_CD: 8, FOCUS_AMOUNT: 15,

    xpToLevel(l) { return Math.floor(40 * Math.pow(1.9, l - 1)); },
    has(researchId) { return !!MD.state.sage.research.done[researchId]; },

    analysis(enemyId) { return MD.state.sage.analysis[enemyId] || 0; },
    tier(enemyId) { const a = S.analysis(enemyId); let t = 0; while (t < 4 && a >= S.TIERS[t + 1]) t++; return t; },
    analysisMult() { const s = MD.stats.get(); return (1 + 0.2 * (MD.state.sage.level - 1)) * (1 + s.analysisPct); },

    /** Add analysis to an enemy. base is in percentage points before multipliers. */
    analyze(enemyId, base) {
      const st = MD.state, before = S.analysis(enemyId);
      if (before >= 100) return 0;
      const gain = Math.min(100 - before, base * S.analysisMult());
      st.sage.analysis[enemyId] = before + gain;
      const tb = S.tierOf(before), ta = S.tier(enemyId);
      MD.resources.add('research', gain * 0.1);
      S.addXp(gain * 0.5);
      MD.abilities.gainMastery('greatSage', gain * 0.05);
      if (ta > tb) {
        const e = MD.data.enemies[enemyId];
        MD.log('Great Sage: ' + e.name + ' analysis ' + S.TIERS[ta] + '% — ' + S.TIER_TEXT[ta] + '.', 'sage');
        MD.bus.emit('sage:tier', { enemyId, tier: ta });
      }
      return gain;
    },
    tierOf(a) { let t = 0; while (t < 4 && a >= S.TIERS[t + 1]) t++; return t; },

    addXp(amount) {
      const sg = MD.state.sage; sg.xp += amount;
      while (sg.xp >= S.xpToLevel(sg.level)) {
        sg.xp -= S.xpToLevel(sg.level); sg.level++;
        MD.stats.invalidate();
        MD.log('Great Sage reached level ' + sg.level + '. Analysis and research are faster.', 'level');
        MD.bus.emit('sage:level', { level: sg.level });
      }
    },

    /* ---------- Research ---------- */
    researchSpeed() { return 1 + 0.1 * (MD.state.sage.level - 1); },
    researchState(id) {
      const r = MD.data.research[id], sg = MD.state.sage;
      if (sg.research.done[id]) return 'done';
      if (sg.research.active && sg.research.active.id === id) return 'active';
      if (sg.level < r.sage) return 'lockedSage';
      if (r.req.some(q => !sg.research.done[q])) return 'lockedReq';
      return 'available';
    },
    canStart(id) {
      return S.researchState(id) === 'available' && !MD.state.sage.research.active && MD.resources.canAfford('research', MD.data.research[id].cost);
    },
    start(id) {
      if (!S.canStart(id)) return false;
      MD.resources.spend('research', MD.data.research[id].cost);
      MD.state.sage.research.active = { id, progress: 0 };
      MD.log('Great Sage began researching ' + MD.data.research[id].name + '.', 'sage');
      MD.bus.emit('research:changed');
      return true;
    },
    cancel() {
      const act = MD.state.sage.research.active; if (!act) return false;
      const r = MD.data.research[act.id];
      MD.resources.add('research', r.cost * 0.5);
      MD.state.sage.research.active = null;
      MD.log('Research cancelled. 50% of the Research Data was recovered.', 'warn');
      MD.bus.emit('research:changed');
      return true;
    },
    /** Advance research by dt seconds. Returns ids completed. */
    tickResearch(dt) {
      const sg = MD.state.sage, act = sg.research.active; if (!act) return [];
      const r = MD.data.research[act.id];
      act.progress += dt * S.researchSpeed();
      if (act.progress >= r.time) {
        sg.research.done[act.id] = true; sg.research.active = null;
        S.addXp(r.cost);
        MD.stats.invalidate();
        MD.log('Research complete: ' + r.name + '.', 'sage');
        MD.bus.emit('research:done', { id: r.id });
        MD.bus.emit('research:changed');
        return [r.id];
      }
      return [];
    },

    /* ---------- Combat advice ---------- */
    advise(fight) {
      const out = [];
      if (!fight || !fight.enemy) {
        out.push({ k: 'info', t: 'Awaiting the next encounter.' });
        return out;
      }
      const en = fight.enemy, e = en.def, t = S.tier(e.id), st = MD.state, s = MD.stats.get();
      const owned = id => MD.abilities.owned(id);
      const equipped = id => st.loadout.indexOf(id) >= 0;
      const abilityName = id => MD.data.abilities[id].name;
      const ownedActives = Object.keys(st.abilities).filter(id => MD.data.abilities[id].active);

      if (t === 0) out.push({ k: 'info', t: 'Insufficient data on ' + e.name + '. Analysis continues with every encounter. Focus Analysis speeds it up.' });

      if (t >= 2) {
        const weak = Object.keys(e.affinity).filter(el => e.affinity[el] > 1);
        for (const el of weak) {
          const have = ownedActives.filter(id => MD.data.abilities[id].active.element === el);
          if (have.length) out.push({ k: equipped(have[0]) ? 'good' : 'tip', t: 'Weak to ' + MD.data.elements[el].name + '. ' + (equipped(have[0]) ? abilityName(have[0]) + ' is equipped.' : 'Equip ' + abilityName(have[0]) + '.') });
          else out.push({ k: 'tip', t: 'Weak to ' + MD.data.elements[el].name + ', but you have no ' + MD.data.elements[el].name.toLowerCase() + ' ability yet.' });
        }
        const res = Object.keys(e.affinity).filter(el => e.affinity[el] < 1);
        if (res.length) out.push({ k: 'warn', t: 'Resists ' + res.map(el => MD.data.elements[el].name + (e.affinity[el] === 0 ? ' (immune)' : '')).join(', ') + '.' });
        if (e.def >= 8) out.push({ k: owned('poisonBreath') || owned('steelThread') ? 'tip' : 'warn', t: 'Heavy armour. ' + (owned('poisonBreath') || owned('steelThread') ? 'Poison and Steel Thread bypass it.' : 'Poison or armour-piercing skills would help.') });
      }
      if (t >= 3) {
        const tr = e.traits;
        if (tr.evasion) out.push({ k: s.accuracy > 0 ? 'good' : 'tip', t: 'Evades ' + MD.fmtPct(tr.evasion) + ' of attacks. ' + (s.accuracy > 0 ? 'Your accuracy offsets ' + MD.fmtPct(Math.min(tr.evasion, s.accuracy)) + '.' : 'Accuracy (Sense Heat) counters this.') });
        if (tr.charge) {
          const counters = ownedActives.filter(id => (MD.data.abilities[id].active.tags || []).some(g => g === 'interrupt' || g === 'dodge'));
          out.push({ k: counters.length ? 'tip' : 'warn', t: 'Telegraphs ' + tr.charge.name + ' (×' + tr.charge.mult + ' damage) every ' + tr.charge.every + ' attacks. ' + (counters.length ? 'Answer it with ' + counters.map(abilityName).join(' or ') + '.' : 'Stun it or dodge it — you have no counter yet.') });
        }
        if (tr.enrage) out.push({ k: 'tip', t: 'Frenzies below ' + MD.fmtPct(tr.enrage.below) + ' health. ' + (owned('coercion') ? 'Coercion suppresses it.' : 'Burst it down quickly.') });
        if (tr.aura) out.push({ k: 'warn', t: 'Burning aura damages you every second. ' + (owned('heatResist') ? 'Thermal Resistance reduces it.' : 'Fire resistance would help.') });
        if (tr.onHit) out.push({ k: 'tip', t: 'Its attacks can inflict ' + MD.data.statuses[tr.onHit.status].name + ' (' + MD.fmtPct(tr.onHit.chance) + ').' });
        if (tr.reform) out.push({ k: 'warn', t: 'Reforms unless finished with ' + MD.data.elements[tr.reform.element].name + '. Save a ' + MD.data.elements[tr.reform.element].name.toLowerCase() + ' attack for the final blow.' });
        if (tr.regen) out.push({ k: 'tip', t: 'Regenerates ' + MD.fmtPct(tr.regen, 0) + ' health per second. Sustained damage beats it.' });
        // Absorption
        const el = MD.predator.eligibility(e.id, null);
        if (e.absorb && el.hard) out.push({ k: 'info', t: el.reasons[0] });
        else if (e.absorb && el.reasons.length) out.push({ k: 'tip', t: 'Absorption: ' + el.reasons.join(' ') });
      }
      if (t >= 4 && e.hidden) out.push({ k: 'good', t: 'Insight: ' + e.hidden });

      // Odds (Sage level 2+)
      if (st.sage.level >= 2 && t >= 1) {
        const odds = MD.combat.estimate(e, fight.zoneMult);
        const label = odds.win ? (odds.margin > 2 ? 'Overwhelming' : odds.margin > 1.3 ? 'Favourable' : 'Narrow') : 'Unfavourable';
        out.push({ k: odds.win ? (odds.margin > 1.3 ? 'good' : 'warn') : 'bad', t: 'Projected outcome: ' + label + '.' + (odds.win ? '' : ' Consider upgrades or an earlier zone.') });
      }
      return out;
    }
  };
})(window.MD);

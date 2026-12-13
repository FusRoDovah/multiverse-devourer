/* expeditions.js — Duplicate (Body Double): send copies of yourself to farm cleared zones in the background.
   state.expeditions.slots = [{ realm, zone: zoneId, since, carry:{ [enemyId]: fractional kills }, earned:{ essence, kills, items:{ [itemId]: n } } }]
   (public functions take zone indices; slots store zone IDs so zones can be reordered)
   Duplicates fight at a share of your power (see power()), use Great Sage's odds model, run offline too,
   absorb on your behalf (counts toward decoding) and can be destroyed if sent somewhere too dangerous. */
(function (MD) {
  'use strict';
  let acc = 0;
  const ABSORB_SHARE = 1; // share of a duplicate's kills it absorbs (exact, via a fractional carry — live and offline agree)

  const X = MD.expeditions = {
    unlocked() { return MD.abilities.owned('duplicate'); },
    /** Where duplicate slots come from: [{ text, ok }] (5 in total). */
    slotSources() {
      return [
        { text: 'Body Double', ok: true },
        { text: 'Research: Parallel Bodies', ok: MD.sage.has('parallelBodies') },
        { text: 'Species: Demon Slime or higher', ok: MD.evolution.ev().species >= 2 },
        { text: 'Research: Parallel Bodies II', ok: MD.sage.has('parallelBodies2') },
        { text: 'Tempest: Expedition Office level ' + MD.data.tempestConfig.officeSlotLevel, ok: MD.tempest.level('expeditionOffice') >= MD.data.tempestConfig.officeSlotLevel }
      ];
    },
    slotCount() {
      if (!X.unlocked()) return 0;
      return X.slotSources().filter(x => x.ok).length;
    },
    slots() { return MD.state.expeditions.slots; },
    idx(slot) { return MD.combat.zoneIndexOf(slot.realm, slot.zone); },
    power() {
      const s = MD.stats.get();
      return Math.min(0.9, 0.3 + 0.03 * MD.abilities.masteryLevel('duplicate') + s.duplicatePower + 0.05 * MD.evolution.ev().species);
    },
    deployCost(realm, zone) {
      const z = MD.data.realms[realm].zones[zone];
      return { essence: Math.ceil(300 * Math.pow(z.mult, 1.6)), mana: Math.ceil(MD.stats.get().maxMana * 0.3) };
    },
    /** Odds for a duplicate in this zone: { rates, lossShare } where lossShare = fraction of encounters it would lose. */
    odds(realm, zone, hunt) {
      const z = MD.data.realms[realm].zones[zone], pw = X.power();
      const rates = MD.combat.zoneRates(zone, realm, pw, hunt);
      let tw = 0, lw = 0;
      for (const e of MD.combat.dupPool(z, hunt)) { tw += e.w; if (!MD.combat.estimate(MD.data.enemies[e.enemy], z.mult, pw, { abilities: false }).win) lw += e.w; }
      return { rates, lossShare: tw ? lw / tw : 0 };
    },
    ABSORB_SHARE,
    /** Expected materials per hour from a duplicate here, while it survives: { [itemId]: n }.
        Uses exactly the numbers simulate() uses (win rates, absorb share, material bonuses). */
    materialRates(realm, zone, hunt) {
      const out = {}, o = X.odds(realm, zone, hunt), s = MD.stats.get();
      if (!MD.state.predator.autoAbsorb) return out;
      const f = ABSORB_SHARE * (1 + s.materialPct + MD.predator.levelMaterialBonus()) * (1 + s.duplicateLoot);
      for (const id in o.rates.killRates) {
        const e = MD.data.enemies[id]; if (!e.absorb || !MD.predator.eligibility(id, null).ok) continue;
        for (const it in e.absorb.items) { const [lo, hi] = e.absorb.items[it]; out[it] = (out[it] || 0) + o.rates.killRates[id] * 3600 * (lo + hi) / 2 * f; }
      }
      return out;
    },
    /** Expected seconds before a duplicate is destroyed here (Infinity when every fight is winnable). */
    lifetime(realm, zone, hunt) {
      const o = X.odds(realm, zone, hunt), loss = o.lossShare * o.rates.encountersPerSec;
      return loss > 0 ? 1 / loss : Infinity;
    },
    /** A duplicate's hunt target, if it is still valid (Scent Tracking, met, huntable here). */
    hunt(x) { if (!x || !x.hunt || !MD.sage.has('scentTracking')) return null; const z = MD.data.realms[x.realm].zones[X.idx(x)]; return z && MD.combat.huntable(z, x.hunt) ? x.hunt : null; },
    /** Give duplicate i a hunt target (null: none). */
    setHunt(i, id) {
      const x = X.slots()[i]; if (!x) return false;
      if (!id) { delete x.hunt; MD.bus.emit('expeditions:changed'); return true; }
      const z = MD.data.realms[x.realm].zones[X.idx(x)];
      if (!MD.sage.has('scentTracking') || !MD.combat.huntable(z, id)) return false;
      x.hunt = id; MD.bus.emit('expeditions:changed'); return true;
    },
    canDeploy(realm, zone) {
      if (X.slots().length >= X.slotCount()) return false;
      if (!MD.combat.zoneClearedIn(realm, zone)) return false;
      if (X.slots().some(x => x.realm === realm && x.zone === MD.data.realms[realm].zones[zone].id)) return false;
      const c = X.deployCost(realm, zone);
      return MD.resources.canAfford('essence', c.essence) && MD.state.player.mana >= c.mana;
    },
    deploy(realm, zone) {
      if (!X.canDeploy(realm, zone)) return false;
      const c = X.deployCost(realm, zone);
      MD.resources.spend('essence', c.essence); MD.resources.spendMana(c.mana);
      X.slots().push({ realm, zone: MD.data.realms[realm].zones[zone].id, since: Date.now(), carry: {}, earned: { essence: 0, kills: 0, items: {} } });
      MD.log('A duplicate splits off and heads for ' + MD.data.realms[realm].zones[zone].name + ' (' + MD.data.realms[realm].name + ').', 'absorb');
      MD.bus.emit('expeditions:changed');
      return true;
    },
    recall(i) {
      const x = X.slots()[i]; if (!x) return false;
      X.slots().splice(i, 1);
      MD.log('Duplicate recalled from ' + MD.data.realms[x.realm].zones[X.idx(x)].name + ' (earned ' + MD.fmt(x.earned.essence) + ' Essence, ' + x.earned.kills + ' kills).', 'info');
      MD.bus.emit('expeditions:changed');
      return true;
    },

    /** Advance every expedition by dt seconds (live: called once per second; offline: with the whole gap). */
    simulate(dt) {
      const st = MD.state, out = { essence: 0, kills: 0, lost: 0, items: {} };
      if (!X.unlocked() || !X.slots().length) return out;
      for (let i = X.slots().length - 1; i >= 0; i--) {
        const x = X.slots()[i], xi = X.idx(x), z = MD.data.realms[x.realm].zones[xi];
        const o = X.odds(x.realm, xi, X.hunt(x)), r = o.rates;
        // Danger: each lost encounter destroys the duplicate
        const lossPerSec = o.lossShare * r.encountersPerSec;
        if (lossPerSec > 0 && Math.random() < 1 - Math.exp(-lossPerSec * dt)) {
          X.slots().splice(i, 1); out.lost++;
          MD.log('A duplicate was destroyed in ' + z.name + '. Great Sage warned it was too dangerous.', 'warn');
          MD.bus.emit('expeditions:changed');
          continue;
        }
        const ess = r.essence * dt * 0.5; // half goes to sustaining the duplicate's body
        MD.resources.add('essence', ess, 'duplicates'); x.earned.essence += ess; out.essence += ess;
        MD.resources.addXp(r.xp * dt * 0.25);
        for (const id in r.killRates) {
          x.carry[id] = (x.carry[id] || 0) + r.killRates[id] * dt;
          const n = Math.floor(x.carry[id]); if (n <= 0) continue;
          x.carry[id] -= n; x.earned.kills += n; out.kills += n;
          st.stats.killsBy[id] = (st.stats.killsBy[id] || 0) + n; st.stats.kills += n;
          MD.sage.analyze(id, MD.data.enemies[id].analysisRate * Math.min(n, 5) * 0.25);
          if (st.predator.autoAbsorb && MD.predator.eligibility(id, null).ok) {
            x.absorbCarry = (x.absorbCarry || 0) + n * ABSORB_SHARE;
            const a = Math.floor(x.absorbCarry); x.absorbCarry -= a;
            const got = a > 0 ? MD.predator.absorbQuiet(id, z.mult, a) : {};
            const it = x.earned.items || (x.earned.items = {});
            for (const k in got) { const tx = MD.utility.trailExtra(x, k, got[k]); if (tx) { MD.resources.addItem(k, tx); got[k] += tx; } // Analyst: the trailed material ×1.5
              it[k] = (it[k] || 0) + got[k]; out.items[k] = (out.items[k] || 0) + got[k]; }
          }
        }
        MD.abilities.gainMastery('duplicate', dt / 120);
      }
      return out;
    },
    tick(dt) { acc += dt; if (acc < 1) return; const t = acc; acc = 0; X.simulate(t); }
  };
})(window.MD);

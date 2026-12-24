/* scripts/shield.js — the Legendary Shield (realm The Rising of the Shield Hero).
   In the realm your own hits (combat.hitEnemy without source 'ally') deal 10%; you take −30% damage (combat.enemyAttack); every hit you
   take is countered with a hit of (60% + shieldCounter) × 3 × your ATK (hitEnemy, source 'shield'); Raphtalia and Filo strike on their
   own timers (combat.fightStep → combatTick, hitEnemy with source 'ally'). Outside the realm only the stat shieldCounter counters.
   Shield forms: abilities with `shieldForm` (they carry shieldCounter). state.shield = { counters, best }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.shieldConfig;
  const t = {}; // party timers (transient)
  const SH = MD.shield = {
    active() { return !!MD.state && MD.realms.has('legendaryShield') && !MD.tower.active(); },
    /** Counter strength (0.6 in the realm + stat shieldCounter); the counter blow is this × counterMult × ATK. */
    counterPct(s) { s = s || MD.stats.get(); return (SH.active() ? C().counter : 0) + (s.shieldCounter || 0); },
    /** Multiplier for the player's own hits. */
    dealMult(opts) { return SH.active() && !(opts && (opts.source === 'ally' || opts.source === 'shield')) ? C().ownDmg : 1; },
    takenMult() { return SH.active() ? C().taken : 1; },
    forms() { return Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].shieldForm && MD.abilities.owned(id)); },
    /** Counter strength as a multiple of your ATK (counterPct × counterMult). */
    counterMult(s) { return SH.counterPct(s) * C().counterMult; },
    /** After an enemy hit landed: the shield answers with a hit of counterMult × your ATK (armour, crits and weaknesses apply). */
    onHit() {
      const m = SH.counterMult(); if (!(m > 0) || !MD.combat.rt.fight) return;
      const en = MD.combat.rt.fight.enemy; if (!en || en.hp <= 0) return;
      const dmg = MD.combat.hitEnemy(m, 'physical', { source: 'shield', name: '🛡 Shield counter hits', meter: 'Shield counter' });
      const st = MD.state.shield; if (st && dmg > 0) { st.counters++; if (dmg > st.best) st.best = dmg; }
    },
    combatTick(dt, en) {
      if (!SH.active() || !en || en.hp <= 0) return;
      for (const m of C().party) {
        t[m.id] = (t[m.id] || 0) + dt;
        if (t[m.id] >= m.every) { t[m.id] = 0; MD.combat.hitEnemy(m.mult, 'physical', { source: 'ally', name: m.icon + ' ' + m.text, meter: m.name }); if (en.hp <= 0) return; }
      }
    },
    /** Odds model: party assist (Σ mult / every, like tempest.assistDps). */
    assistDps() { return SH.active() ? C().party.reduce((a, m) => a + m.mult / m.every, 0) : 0; }
  };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.damage', 1400, 'shield', h => { h.dmg *= MD.shield.dealMult(h.opts); }); // the shield cannot attack
    C.rule('step.allies', 300, 'shield', t => { if (t.en.hp > 0) MD.shield.combatTick(t.dt, t.en); }); // Raphtalia and Filo
    C.rule('attack.damage', 400, 'shield', a => { a.dmg *= MD.shield.takenMult(); }); // the shield protects
    C.rule('attack.taken', 700, 'shield.counter', a => { if (a.dmg > 0) MD.shield.onHit(); }); // every hit is countered
  }
})(window.MD);

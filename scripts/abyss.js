/* scripts/abyss.js — the Curse of the Abyss (realm Made in Abyss).
   Zones carry a `depth` (layer). Fighting deeper pays (+8% Essence and materials per layer, in the realm). Moving to a shallower
   layer, or leaving the realm, brings the strain of ascending from the layer you left: −7% damage and max HP per layer for 25 s
   per layer (real time, so it also wears off while you are away); from the 4th layer you bleed (live play), from the 5th your
   senses go (telegraphs hidden). Stat `curseStrain` (0…1) shortens and softens it; at 1 you are immune.
   A new strain never weakens one you already carry (the stronger level and the later end win).
   state.abyss = { level, until, ascents, worst, deepest }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.abyssConfig;
  let lastOn = false;
  const AB = MD.abyss = {
    st() { return MD.state.abyss; },
    inRealm() { return MD.state && MD.state.realm.current === 'abyss' && MD.realms.has('abyssCurse') && !MD.tower.active(); },
    /** Layer of a zone (0 outside the Abyss). */
    depthOf(realmId, zoneId) {
      if (realmId !== 'abyss') return 0;
      const z = (MD.data.realms.abyss.zones || []).find(x => x.id === zoneId); return z && z.depth ? z.depth : 0;
    },
    depth() { return AB.inRealm() ? AB.depthOf('abyss', MD.state.realm.zone) : 0; },
    resist() { return Math.max(0, Math.min(1, (MD.stats.get().curseStrain || 0))); },
    level() { const s = MD.state && MD.state.abyss; return s && s.level > 0 && Date.now() < s.until ? s.level : 0; },
    left() { const s = MD.state && MD.state.abyss; return s && AB.level() ? Math.max(0, (s.until - Date.now()) / 1000) : 0; },
    /** The power of the strain (−damage/−HP), after resistance (stats.js passes its own curseStrain: no recursion). */
    power(resist) { const l = AB.level(); return l ? C().strainPerLayer * l * (1 - Math.max(0, Math.min(1, resist == null ? AB.resist() : resist))) : 0; },
    bleeding() { return AB.level() >= C().bleedFrom && AB.resist() < 1; },
    numb() { return AB.level() >= C().numbFrom && AB.resist() < 1; },
    /** Called after the player moved (zone or realm). from: { realm, zone } before the move. */
    moved(from) {
      if (!MD.state || !MD.state.abyss || !from) return;
      const d0 = AB.depthOf(from.realm, from.zone), d1 = AB.depthOf(MD.state.realm.current, MD.state.realm.zone), st = AB.st();
      if (d1 > st.deepest) st.deepest = d1;
      if (!(d0 > d1) || MD.tower.active()) return;
      const r = AB.resist(); st.ascents++;
      if (r >= 1) { MD.log('🕳 You climb up from layer ' + d0 + '. The Curse of the Abyss passes through you without a trace.', 'good'); return; }
      const dur = C().strainSec * d0 * (1 - r), cur = AB.level();
      st.level = Math.max(cur, d0); st.until = Math.max(cur ? st.until : 0, Date.now() + dur * 1000);
      if (d0 > st.worst) st.worst = d0;
      MD.log('🕳 The strain of ascending (layer ' + d0 + '): ' + C().layers[d0] + '. −' + MD.fmtPct(C().strainPerLayer * d0 * (1 - r)) + ' damage and max HP for ' + MD.fmtTime(dur) + '.', 'warn');
      MD.stats.invalidate(); lastOn = true; const p = MD.state.player, mx = MD.stats.get().maxHp; if (p.hp > mx) p.hp = mx;
      MD.bus.emit('abyss:strain', { level: st.level });
    },
    tick(dt) {
      if (!MD.state || !MD.state.abyss) return;
      const on = AB.level() > 0;
      if (on !== lastOn) { lastOn = on; MD.stats.invalidate(); if (!on && MD.state.abyss.level) { MD.state.abyss.level = 0; MD.log('🕳 The strain of ascending has passed.', 'info'); MD.bus.emit('abyss:strain', { level: 0 }); } }
      if (on && AB.bleeding() && MD.state.player.hp > 1) { const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * C().bleedPct * (1 - AB.resist()) * dt); }
    },
    /** The riches of the layer you fight in (the strain itself is applied in stats.js, after curseStrain is known). */
    mods() {
      const out = {}; if (!MD.state || !MD.state.abyss) return out;
      const d = AB.depth(); if (d) { out.essencePct = C().lootPerLayer * d; out.materialPct = C().lootPerLayer * d; }
      return out;
    }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('charge.visible', 300, 'abyss.numb', c => { if (MD.abyss.numb()) { c.v = false; return true; } }); // the 5th layer's strain takes your senses
  MD.combat.rule('zone.moved', 100, 'abyss.ascent', c => MD.abyss.moved(c.from)); // going back up hurts
})(window.MD);

/* scripts/saiki.js — Keep a Low Profile (secret realm: The Disastrous Life of Saiki K.).
   In that realm you are absurdly strong, and that is the problem: quick wins and flashy skills raise ATTENTION (0–100). The
   lower your attention, the stronger and richer you are there (+200% damage, +100% Essence at 0; nothing at 100, and −50%
   damage once everyone has noticed). Attention calms down by itself while you are in the realm (−0.25 per second).
   The stats use attention in steps of 5, so the stat cache is only cleared when the step changes.
   state.saiki = { attention, noticed, quietWins }. */
(function (MD) {
  'use strict';
  const C = () => MD.data.saikiConfig;
  let lastStep = -1;

  const SK = MD.saiki = {
    st() { return MD.state.saiki; },
    active() { return MD.realms.has('lowProfile') && !MD.tower.active(); },
    attention() { return MD.state && MD.state.saiki ? MD.state.saiki.attention : 0; },
    step() { return Math.floor(SK.attention() / 5) * 5; },
    noticed() { return SK.attention() >= 100; },
    gainMult() { return Math.max(0.1, 1 + (MD.stats.get().attentionGainPct || 0)); },
    add(n, why) {
      if (!SK.active() || n <= 0) return;
      const st = SK.st(), before = st.attention;
      st.attention = Math.min(100, st.attention + n * SK.gainMult());
      if (before < 100 && st.attention >= 100) { st.noticed++; MD.combat.log('👀 Everyone noticed you. Teruhashi waves. Nendou wants to hang out. Kaidou thinks you are with the Dark Reunion. Good grief.', 'danger'); MD.bus.emit('saiki:noticed', {}); }
      SK.sync();
    },
    /** A win in the realm: quick wins draw attention, slow ones barely any. */
    onVictory(en, elapsed) {
      if (!SK.active()) return;
      const c = C(), g = elapsed < c.fast ? c.gainFast : elapsed < c.medium ? c.gainMedium : c.gainSlow;
      if (SK.attention() < c.quiet) SK.st().quietWins++;
      MD.mgs.onSaikiWin(en);
      SK.add(g * (en.def.boss ? 2 : 1));
    },
    onCast(id) { const info = MD.abilities.activeInfo(id); if (info && info.active && (info.active.tags || []).includes('burst')) SK.add(C().gainFlashy); },
    tick(dt) {
      if (!MD.state || !MD.state.saiki || !SK.active()) return;
      const st = SK.st(); if (st.attention > 0) { st.attention = Math.max(0, st.attention - C().decay * dt); SK.sync(); }
    },
    sync() { const s = SK.step(); if (s !== lastStep) { lastStep = s; MD.stats.invalidate(); } },
    mods() {
      if (!MD.state || !MD.state.saiki || !SK.active()) return {};
      const c = C(), q = 1 - SK.step() / 100;
      return { dmgPct: c.dmg * q - (SK.step() >= 100 ? c.noticedPenalty : 0), essencePct: c.essence * q };
    }
  };
  /* Combat rules (MD.combat.rule) */
  MD.combat.rule('victory.kill', 500, 'saiki', v => MD.saiki.onVictory(v.en, MD.combat.rt.fight.elapsed));
  MD.combat.rule('cast.paid', 100, 'saiki.attention', c => MD.saiki.onCast(c.id)); // flashy skills draw attention
})(window.MD);

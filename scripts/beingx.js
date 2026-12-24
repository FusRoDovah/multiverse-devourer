/* beingx.js — Being X (ability overhaul, phase 3, v1.101.0).
   Faith and the Miracle (the skill "Being X's Miracle", its rules in scripts/signatures.js), Pray or Defy, and the
   Daily Trial.
   state.beingX = { faith: 0–100, miracle: bool, choice: null | 'pray' | 'defy', life: 'prestige:dragon' when chosen }
   - Faith: holy casts +5, Deus Lo Vult +25 (×2 from Elinium Sync on, ×1.5 with the Elinium Type 95 worn). At 100 the
     Miracle is ready: the next cast is ×5 (×8 at Miracle of God), you heal fully and one killing blow is refused.
   - Mental pollution: −0.4% mana regeneration per Faith point and a small chance per cast to pray instead of acting.
   - Pray or Defy: one choice per life. Defy turns Faith and the Miracle off for good this life and gives +8% cooldown
     speed and +20% XP instead (Tanya's way).
   - Daily Trial (from Youjo Senki on): each local day one reached realm has a handicap (no healing / a 30 s clock on
     every fight / only your first loadout slot can cast) and pays double Essence and XP. Not in raids, dungeons or the Tower. */
(function (MD) {
  'use strict';
  const RULES = {
    noHeal: { name: 'No Mercy', text: 'You cannot heal or regenerate.' },
    hourglass: { name: 'The Hourglass', text: 'Every fight must end within 30 seconds.' },
    oneSkill: { name: 'One Prayer', text: 'Only the skill in your first loadout slot can be cast.' }
  };
  const B = MD.beingX = {
    RULES, TRIAL_REWARD: 2, HOURGLASS: 30,
    st() { let s = MD.state.beingX; if (!s || typeof s !== 'object') s = MD.state.beingX = { faith: 0, miracle: false, choice: null, life: null }; return s; },
    lifeKey() { const st = MD.state; return (st.prestige ? st.prestige.count : 0) + ':' + (st.dragon ? st.dragon.count : 0); },
    owned() { return MD.abilities.owned('prayerOfFaith') && !MD.abilities.merged('prayerOfFaith'); },
    /** This life's choice ('pray', 'defy' or null). A choice from an earlier life no longer counts. */
    choice() { const s = B.st(); return s.life === B.lifeKey() ? s.choice : null; },
    defied() { return B.owned() && B.choice() === 'defy'; },
    active() { return B.owned() && B.choice() !== 'defy'; },
    choose(c) {
      if (!B.owned() || B.choice() || (c !== 'pray' && c !== 'defy')) return false;
      const s = B.st(); s.choice = c; s.life = B.lifeKey();
      if (c === 'defy') { s.faith = 0; s.miracle = false; MD.log('✝ You defy Being X. "I will not pray to you. Not in this life." He sounds delighted.', 'level'); }
      else MD.log('✝ You pray to Being X. It tastes like ash. The Miracle will come.', 'level');
      MD.stats.invalidate(); MD.bus.emit('beingx:choice', { choice: c }); return true;
    },
    faith() { return B.active() ? B.st().faith : 0; },
    gainMult() { return (MD.abilities.stage('prayerOfFaith') >= 1 ? 2 : 1) * (MD.equipment.equippedIn('type95') ? 1.5 : 1); },
    gain(n) {
      if (!n || !B.active()) return; const s = B.st(), was = s.faith;
      s.faith = Math.min(100, s.faith + n * B.gainMult());
      if (s.faith >= 100 && !s.miracle) { s.miracle = true; MD.combat.log('✝ Faith is full. The next thing you do will be a Miracle.', 'crit'); }
      if (Math.floor(was / 10) !== Math.floor(s.faith / 10)) MD.stats.invalidate(); // mental pollution changes with Faith
    },
    miracleReady() { return B.active() && !!B.st().miracle; },
    /** Spend the Miracle: full heal now, a killing blow refused this fight; the cast multiplier comes from the caller. */
    spendMiracle() {
      const s = B.st(), f = MD.combat.rt.fight; s.miracle = false; s.faith = 0;
      MD.state.player.hp = MD.stats.get().maxHp; if (f) f.miracleWard = true;
      MD.combat.log('✨ MIRACLE. Light pours down on you. Somewhere, Being X is smiling.', 'crit');
      MD.stats.invalidate(); MD.bus.emit('beingx:miracle');
    },

    /* ---------- Daily Trial ---------- */
    unlocked() { return !!(MD.state.realm.unlocked && MD.state.realm.unlocked.youjo); },
    dayKey(now) { const d = new Date(now || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
    hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
    /** Today's trial: { realm, rule } among the realms you have reached, or null before Youjo Senki. */
    trial(now) {
      if (!B.unlocked()) return null;
      const order = MD.data.realmOrder || Object.keys(MD.data.realms), un = MD.state.realm.unlocked;
      const pool = order.filter(r => un[r] && MD.data.realms[r] && r !== 'between'); if (!pool.length) return null;
      const h = B.hash('beingX:' + B.dayKey(now)), rules = Object.keys(RULES);
      return { realm: pool[h % pool.length], rule: rules[(h >>> 8) % rules.length] };
    },
    /** The trial applies right now: its realm, an ordinary fight (no raid, dungeon, Tower or Grail War). */
    here() {
      const t = B.trial(); if (!t || MD.state.realm.current !== t.realm) return null;
      const C = MD.combat; if (C.rt.raid || MD.dungeons.active() || MD.tower.active() || (MD.grailWar && MD.grailWar.active && MD.grailWar.active()) || (MD.simrun && MD.simrun.active())) return null;
      return t;
    },
    rule(id) { const t = B.here(); return !!(t && t.rule === id); },
    onSpawn(en) {
      const t = B.here(); if (!t) return;
      en.rewardMult = (en.rewardMult || 1) * B.TRIAL_REWARD; en.beingXTrial = t.rule;
      if (t.rule === 'hourglass') en.timeLimit = en.timeLimit ? Math.min(en.timeLimit, B.HOURGLASS) : B.HOURGLASS;
    },
    blocksHeal() { return B.rule('noHeal') && !!MD.combat.rt.fight; },
    blocksCast(id) { return B.rule('oneSkill') && MD.state.loadout[0] !== id; },
    trialText(t) { t = t || B.trial(); if (!t) return ''; const R = RULES[t.rule]; return '⚖ Being X\'s Daily Trial — ' + MD.data.realms[t.realm].name + ': ' + R.name + '. ' + R.text + ' Double Essence and XP there today.'; }
  };
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('spawn.after', 200, 'beingX', c => MD.beingX.onSpawn(c.en)); // Being X's Daily Trial
    C.rule('cast.block', 300, 'beingX.onePrayer', c => !!MD.beingX.blocksCast(c.id)); // Daily Trial: One Prayer
    C.rule('heal.block', 100, 'beingX.noMercy', () => !!MD.beingX.blocksHeal()); // Daily Trial: No Mercy
  }
})(window.MD);

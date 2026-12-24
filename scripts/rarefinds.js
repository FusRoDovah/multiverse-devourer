/* rarefinds.js — Rare Finds (v1.85.0): the one-in-ten-thousand drops of data/rarefinds.js and what they do.
   state.rareFinds = { have:{ [id]: n }, found:{ [id]: true } (ever), eaten:{ [id]: n }, balls:{ [star]: true }, stoneUntil,
     wishes:{ [wishId]: n }, nagged, spells:{ [spellId]: level }, mimics, dents, bumpers, ainzDay, atomic:{ kills, ready, used },
     sukuna, bento:{ buffUntil, poisonUntil }, jellyUntil, ambushes }
   Kept through reincarnation and ascension: nothing resets it. Hooks: equipment.rollDrops (onKill), combat (immortal, ainzSave,
   josephDodge, dmgMult, takenMult, onSpawn, onCrit, onDefeat, insightGain), prestige (isekai), gameLoop (tick, speed), stats (mods). */
(function (MD) {
  'use strict';
  const D = () => MD.data, CF = () => MD.data.rareFindConfig;

  const RF = MD.rareFinds = {
    st() { return MD.state.rareFinds; },
    def(id) { return MD.data.rareFinds[id]; },
    count(id) { return (RF.st().have[id] || 0); },
    has(id) { return RF.count(id) > 0; },
    wishes(id) { return RF.st().wishes[id] || 0; },
    playtime() { return MD.state.meta.playtime; },
    today() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },

    /* ---------- Dragon Balls ---------- */
    ballHeld(star) { return !!RF.st().balls[star] || (star === 4 && MD.equipment.owned('fourStarBall')); },
    ballsHeld() { let n = 0; for (let s = 1; s <= 7; s++) if (RF.ballHeld(s)) n++; return n; },
    stoneLeft() { return Math.max(0, (RF.st().stoneUntil || 0) - Date.now()); },
    canSummon() { return RF.ballsHeld() === 7 && RF.stoneLeft() === 0; },
    wishOpen(id) { const w = D().shenronWishes[id]; return !!w && (!w.max || RF.wishes(id) < w.max); },
    /** Speak a wish. Returns a short text of what happened, or false. */
    wish(id) {
      if (!RF.canSummon() || !RF.wishOpen(id)) return false;
      const st = RF.st(), s = MD.stats.get(), p = MD.state.player, w = D().shenronWishes[id];
      let out = '';
      if (id === 'moreWishes') {
        st.nagged = (st.nagged || 0) + 1;
        if (st.nagged === 3) { st.pityLuck = (st.pityLuck || 0) + 1; MD.stats.invalidate(); out = 'Shenron sighs so deeply the sky shakes. "…Fine. Have one luck. Now choose a REAL wish."'; }
        else out = st.nagged > 3 ? 'Shenron stares at you. You stare at Shenron. Choose a real wish.' : '"That is beyond my power. Choose again."';
        MD.log('🐉 ' + out, 'sage'); MD.bus.emit('rare:changed');
        return out;
      }
      st.wishes[id] = RF.wishes(id) + 1;
      if (id === 'immortality') out = 'You are immortal. Mostly. Once a fight.';
      else if (id === 'youth') out = 'You feel younger. You were a slime anyway.';
      else if (id === 'wealth') { const e = s.essenceRate * 86400; MD.resources.add('essence', e); MD.resources.add('fragments', 200); out = 'Essence rains from the sky: +' + MD.fmt(e) + ' Essence and 200 Realm Fragments.'; }
      else if (id === 'stronger') { const half = MD.state.player.level > CF().strongerHalfAbove; st.strongerPower = (st.strongerPower || 0) + (half ? 0.5 : 1); out = half ? '"That is beyond my power." Shenron manages half of it.' : 'Power floods in. +10% ATK, DEF and max HP.'; }
      else if (id === 'revive') {
        MD.combat.rt.cooldowns = {}; p.hp = s.maxHp; p.mana = s.maxMana;
        const al = MD.state.tempest.allies; for (const a in al) if (al[a]) al[a].sleepUntil = 0;
        out = 'Everyone gets back up. Every cooldown is ready.';
      } else if (id === 'oolong') {
        if (!MD.abilities.owned('goddessPanties')) { MD.abilities.acquire('goddessPanties', 'Oolong\'s wish'); out = 'Something silky falls from the sky. Oolong is furious. You now hold the Luck Goddess\' Panties.'; }
        else { st.oolongLuck = (st.oolongLuck || 0) + 25; out = 'Another pair falls from the sky. Oolong is in tears. +25 luck.'; }
      }
      // The balls scatter and turn to stone
      st.balls = {}; st.stoneUntil = Date.now() + CF().stoneHours * 3600 * 1000; st.wished = (st.wished || 0) + 1;
      MD.stats.invalidate();
      MD.log('🐉 "Your wish has been granted." ' + w.name + ': ' + out + ' The Dragon Balls scatter across the worlds and turn to stone for ' + CF().stoneHours + ' hours.', 'level');
      MD.bus.emit('rare:wish', { id }); MD.bus.emit('rare:changed');
      return out;
    },
    immortal() { return RF.wishes('immortality') > 0; },

    /* ---------- Frieren's Grimoire ---------- */
    spell(id) { return RF.st().spells[id] || 0; },
    spellsKnown() { return Object.keys(D().uselessSpells).filter(id => RF.spell(id) > 0).length; },
    grimoireDone() { return RF.spellsKnown() === Object.keys(D().uselessSpells).length; },
    /** A page: a new spell (Detect Mimics always last), or a level for one you know. */
    readPage(rnd) {
      rnd = rnd || Math.random;
      const st = RF.st(), all = Object.keys(D().uselessSpells), unknown = all.filter(id => !RF.spell(id));
      const pool = unknown.length > 1 ? unknown.filter(id => id !== 'detectMimics') : unknown;
      if (!RF.spell('detectMimics') && rnd() < CF().mimicChance) {
        st.mimics = (st.mimics || 0) + 1;
        const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * CF().mimicBite);
        MD.log('📦 The page was inside a chest. The chest was a Mimic. You are stuck in it head-first. "It\'s dark… help." (It spits you out, and the page, eventually.)', 'warn');
      }
      let id, lvlUp = false;
      if (pool.length) id = pool[Math.floor(rnd() * pool.length)];
      else { const up = all.filter(x => RF.spell(x) < CF().spellMax); if (!up.length) { MD.resources.add('fragments', 50); MD.log('📜 You already know every useless spell by heart. Frieren files the page anyway (+50 Realm Fragments).', 'loot'); return null; } id = up[Math.floor(rnd() * up.length)]; lvlUp = true; }
      st.spells[id] = RF.spell(id) + 1;
      const sp = D().uselessSpells[id];
      MD.log('📜 ' + (lvlUp ? 'You practise ' + sp.name + ' (level ' + st.spells[id] + ').' : 'New useless spell: ' + sp.name + '! ' + sp.note) + (RF.grimoireDone() && !lvlUp ? ' The Grimoire is complete. Great Sage: «These spells were useless. Together, they are slightly less useless.»' : ''), 'level');
      MD.stats.invalidate();
      return id;
    },
    dropPct() { const sp = D().uselessSpells.findAccessories; return (sp.dropPct || 0) * RF.spell('findAccessories') * (RF.grimoireDone() ? 2 : 1); },

    /* ---------- Truck-kun ---------- */
    soulMult() { const b = CF().bumper; return b.mult + b.perDent * Math.min(b.maxDents, RF.st().dents || 0); },
    canIsekai() { return RF.has('truckBumper') && !MD.raids.active() && !MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(); },
    isekai() {
      if (!RF.canIsekai()) return false;
      const st = RF.st(), mult = RF.soulMult();
      st.isekaiNow = true;
      const gain = MD.prestige.reincarnate(true, mult);
      st.isekaiNow = false;
      if (gain === false) return false;
      st.have.truckBumper = 0; st.dents = 0; st.isekais = (st.isekais || 0) + 1;
      MD.log('🚚 HONK. Truck-kun drives off into the sunset. Souls ×' + mult.toFixed(2) + '. Great Sage: «Previous reincarnation: stabbing. This one: truck. Both valid.»', 'level');
      MD.bus.emit('rare:changed');
      return gain;
    },

    /* ---------- Eating ---------- */
    /** Eat n of a stack (default 1; Infinity or more than you hold eats them all). Returns how many were eaten (0 = none). */
    eat(id, n) {
      const st = RF.st(), d = RF.def(id); if (!d || d.kind !== 'eat' || !RF.has(id)) return 0;
      const k = Math.min(RF.count(id), Math.max(1, Math.floor(n || 1))), x = k > 1 ? ' ×' + k : '';
      st.have[id] -= k; st.eaten[id] = (st.eaten[id] || 0) + k;
      const c = CF();
      if (id === 'walkingMushroom') MD.log('🍄' + x + ' Senshi nods. Perfectly cooked. +' + k + '% ATK, DEF and max HP, for good.', 'level');
      else if (id === 'coffeeJelly') { st.jellyUntil = Math.max(Date.now(), st.jellyUntil || 0) + k * c.jelly.sec * 1000; MD.log('🍮' + x + ' Coffee jelly. Everything moves twice as fast for ' + MD.fmtTime(k * c.jelly.sec) + '. Saiki: "Good grief. …This is nice."', 'level'); }
      else if (id === 'shionBento') {
        let good = 0; for (let i = 0; i < k; i++) if (Math.random() < 0.5) good++;
        if (good) st.bento.buffUntil = RF.playtime() + c.bento.buffSec;
        if (good < k) st.bento.poisonUntil = RF.playtime() + c.bento.poisonSec;
        if (k === 1) MD.log(good ? '🍱 You eat Shion\'s bento. It tastes like… power? +100% ATK for 10 minutes. Shion beams.' : '🍱 You eat Shion\'s bento. Benimaru, who watched, faints. You are poisoned for 30 seconds. Great Sage: «Analysis impossible. Recommend not eating.»', good ? 'level' : 'warn');
        else MD.log('🍱 You eat ' + k + ' of Shion\'s bentos. ' + good + ' tasted like power' + (good ? ' (+100% ATK for 10 minutes)' : '') + ', ' + (k - good) + ' did not' + (good < k ? ' (poisoned for 30 seconds; Benimaru faints)' : '') + '. Shion beams anyway.', good ? 'level' : 'warn');
      }
      MD.stats.invalidate(); MD.bus.emit('rare:changed');
      return k;
    },
    speed() { return MD.state && MD.state.rareFinds && (MD.state.rareFinds.jellyUntil || 0) > Date.now() ? CF().jelly.speed : 1; },

    /* ---------- Drops ---------- */
    /** Can this find drop right now (where you are, and what you hold)? */
    eligible(id, realm) {
      const d = RF.def(id), st = RF.st();
      if (d.realm !== '*' && d.realm !== realm) return false;
      if (d.zone && (!MD.combat.zone() || MD.combat.zone().id !== d.zone)) return false; // Stellaron Core: the Hideout only
      if (d.kind === 'ball') return !RF.ballHeld(d.star) && RF.stoneLeft() === 0;
      if (d.kind === 'once') return !RF.has(id) && (d.reusable || !st.found[id]);
      return true;
    },
    gain(id, n) {
      const st = RF.st(), d = RF.def(id); n = n || 1;
      const first = !st.found[id]; st.found[id] = true;
      if (d.kind === 'ball') st.balls[d.star] = true;
      else if (d.kind === 'page') { for (let i = 0; i < n; i++) RF.readPage(); }
      else if (d.kind === 'once') st.have[id] = 1;
      else st.have[id] = RF.count(id) + n;
      st.total = (st.total || 0) + n;
      if (d.kind !== 'page') MD.log('‼ RARE FIND: ' + d.name + (n > 1 ? ' ×' + n : '') + '! ' + d.desc, 'level');
      if (d.kind === 'ball' && RF.ballsHeld() === 7) MD.log('🐉 The seven Dragon Balls glow. The sky darkens. Summon Shenron in Inventory → Rare Finds.', 'level');
      MD.stats.invalidate();
      MD.bus.emit('rare:found', { id, first }); MD.bus.emit('rare:changed');
    },
    /** A regular kill: roll every Rare Find of this realm. Jackpots roll them ×10. */
    onKill(enemyDef, jackpot) {
      if (!MD.state || !MD.state.rareFinds) return;
      const rt = MD.combat.rt;
      if (rt.raid || MD.tower.active() || MD.grailWar.active() || MD.simrun.active() || enemyDef.boss || enemyDef.raid) return;
      RF.rollRealm(MD.state.realm.current, jackpot ? 10 : 1);
      RF.afterKill(enemyDef);
    },
    /** Roll every Rare Find of a realm at mult × its chance (luck on top). Returns the ids found. */
    rollRealm(realm, mult, rnd) {
      const luck = MD.stats.get().luck, out = [];
      for (const id of D().rareFindOrder) {
        if (!RF.eligible(id, realm)) continue;
        const base = RF.def(id).chance * (mult || 1) * (1 + (MD.stats.get().rareFindPct || 0)), r = MD.equipment.luckRoll(base, luck, rnd); // Dragon Radar
        if (!r.n) continue;
        RF.gain(id, RF.def(id).kind === 'eat' || RF.def(id).kind === 'page' ? r.n : 1); out.push(id);
        if (r.saved) MD.equipment.luckySaved(RF.def(id).name, MD.equipment.luckChance(base, luck));
      }
      return out;
    },
    /* ---------- Stellaron Core ---------- */
    /** The Core's extra for the Path you walk (Star Rail's Paths), or null. */
    path() { if (!RF.has('stellaronCore')) return null; const p = MD.starrail.path(); return p ? (MD.data.stellaronExtras[p] || {}) : null; },
    setPath(id) { if (!RF.has('stellaronCore') || !MD.starrail.walk(id)) return false; MD.log('🌌 The Stellaron hums along.', 'level'); MD.bus.emit('rare:changed'); return true; },
    realmConquered(r) { const zs = MD.data.realms[r].zones; return zs.every((z, i) => z.secret || MD.combat.zoneClearedIn(r, i)); },
    conqueredCount() { return Object.keys(RF.st().conquered || {}).length; },
    onHitTaken(en, dmg) { const p = RF.path(); if (p && p.reflect && dmg > 0 && en.hp > 0) en.hp -= dmg * p.reflect; },
    afterKill(enemyDef) {
      const st = RF.st(), c = CF();
      // The Stellaron remembers every world you conquered (kept for good)
      { const r = MD.state.realm.current; if (!st.conquered[r] && RF.realmConquered(r)) { st.conquered[r] = true; if (RF.has('stellaronCore')) { MD.stats.invalidate(); MD.log('🌌 The Stellaron Core grows: ' + MD.data.realms[r].name + ' is conquered (+1% ATK, DEF and max HP).', 'level'); } } }
      if (RF.has('stellaronCore')) {
        const sc = MD.data.stellaronConfig, p = RF.path();
        if (!st.hunterNext && Math.random() < sc.ambush) st.hunterNext = 1 + Math.floor(Math.random() * sc.hunters.length);
        if (p && p.aha && Math.random() < p.aha) { const f = MD.combat.rt.fight, e = (enemyDef.essence || 0) * (f ? f.zoneMult : 1) * (1 + MD.stats.get().essencePct); if (e > 0) { MD.resources.add('essence', e, 'combat'); st.ahas = (st.ahas || 0) + 1; MD.log('🎭 Aha laughs and doubles it: +' + MD.fmt(e) + ' Essence. "Because it is funnier."', 'loot'); } }
      }
      // Cid: count to the next atomic
      if (RF.has('cidNotebook')) { st.atomic.kills = (st.atomic.kills || 0) + 1; if (st.atomic.kills >= c.atomicEvery) { st.atomic.kills = 0; st.atomic.ready = true; } }
      // Turbo Granny wants her ball back
      if (RF.has('goldenBall') && Math.random() < c.ambush.chance) {
        const p = MD.state.player, s = MD.stats.get();
        p.hp = Math.max(1, p.hp - s.maxHp * c.ambush.bite);
        for (let i = 0; i < c.ambush.rolls; i++) MD.equipment.rollDrops(enemyDef, { plain: true });
        MD.resources.add('essence', (enemyDef.essence || 0) * c.ambush.essence * (MD.combat.rt.fight ? MD.combat.rt.fight.zoneMult : 1), 'combat');
        st.ambushes = (st.ambushes || 0) + 1;
        MD.log('👵 TURBO GRANNY: "GIVE IT BACK!" She hits you at 100 km/h, trips over ' + enemyDef.name + ' and runs off, dropping everything it had. You keep the ball.', 'loot');
      }
    },

    /* ---------- Combat hooks ---------- */
    /** Ainz's Script: once a day a lost (ordinary) fight becomes a win. */
    ainzSave() {
      if (!MD.state.rareFinds || !RF.has('ainzScript')) return false;
      const rt = MD.combat.rt;
      if (rt.raid || MD.tower.active() || MD.dungeons.active() || MD.grailWar.active() || MD.simrun.active()) return false;
      const st = RF.st(), day = RF.today(); if (st.ainzDay === day) return false;
      st.ainzDay = day; st.ainzSaves = (st.ainzSaves || 0) + 1;
      MD.combat.log('📜 "Everything went according to plan." The enemy falls over for reasons nobody can explain. Demiurge: "As expected of Lord Ainz." (Ainz is sweating.)', 'crit');
      return true;
    },
    josephDodge(label, en) {
      if (!label || !MD.state.rareFinds || !RF.has('josephsLine') || Math.random() >= CF().joseph) return false;
      const L = D().josephLines, line = L[Math.floor(Math.random() * L.length)].replace('{L}', label);
      MD.combat.log('🎩 ' + line + ' — ' + en.name + ': "' + label + '!… huh?!" You were already out of the way.', 'good');
      RF.st().josephs = (RF.st().josephs || 0) + 1;
      return true;
    },
    onSpawn(en) {
      if (!MD.state.rareFinds) return;
      const rt = MD.combat.rt, f = rt.fight, st = RF.st(), c = CF();
      if (!f) return;
      if (RF.has('finger21') && Math.random() < c.sukuna.chance) { f.sukuna = true; st.sukuna = (st.sukuna || 0) + 1; MD.combat.log('👁 Sukuna takes over. "Know your place, fool." You deal double damage — and take 25% more.', 'danger'); }
      if (st.hunterNext && !en.boss && !en.named && !rt.raid && !MD.tower.active() && !MD.dungeons.active() && !MD.grailWar.active() && !MD.simrun.active()) {
        const sc = MD.data.stellaronConfig, h = sc.hunters[st.hunterNext - 1] || sc.hunters[0]; st.hunterNext = 0;
        en.hunter = true; en.name = h.name + ' (Stellaron Hunter)'; en.maxHp *= sc.hunterHp; en.hp = en.maxHp; en.atk *= sc.hunterAtk; en.rewardMult *= sc.hunterReward;
        MD.combat.log('🌌 ' + h.line + ' She took the place of ' + en.def.name + '.', 'boss');
      }
      if (st.atomic.ready && RF.has('cidNotebook')) {
        st.atomic.ready = false; st.atomic.used = (st.atomic.used || 0) + 1;
        en.hp = Math.max(1, en.hp - en.maxHp * (en.boss ? c.atomicBossHit : c.atomicHit));
        MD.combat.log('☢ "I… AM… ATOMIC." ' + en.name + ' loses ' + Math.round(100 * (en.boss ? c.atomicBossHit : c.atomicHit)) + '% of its HP before it finishes appearing.', 'crit');
      }
    },
    dmgMult() { const f = MD.combat.rt.fight, p = MD.state.rareFinds && RF.path(); return (f && f.sukuna ? CF().sukuna.dmg : 1) * (p && p.huntDmg && f && (f.enemy.boss || f.enemy.named) ? 1 + p.huntDmg : 1); },
    takenMult() { const f = MD.combat.rt.fight; return f && f.sukuna ? CF().sukuna.taken : 1; },
    onCrit() { if (MD.state.rareFinds && RF.has('cidNotebook') && Math.random() < CF().chuuniChance) { const L = D().chuuniLines; MD.combat.log('📓 ' + L[Math.floor(Math.random() * L.length)], 'crit'); } },
    insightGain() { return MD.state.rareFinds && RF.has('tracksuit') ? 2 : 1; },
    onDefeat() { if (MD.state.rareFinds && RF.has('tracksuit')) MD.combat.log('🧥 …Return by Death.', 'danger'); },

    /* ---------- Loop and stats ---------- */
    _day: null,
    tick(dt) {
      if (!MD.state.rareFinds) return;
      const st = RF.st(), p = MD.state.player;
      if (st.bento.poisonUntil > RF.playtime()) p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * CF().bento.poisonPct * dt);
      const day = new Date().getDay(); if (RF._day !== day) { RF._day = day; MD.stats.invalidate(); } // Shōnen Jump Mondays
      if (st.bento.buffUntil && st.bento.buffUntil <= RF.playtime()) { st.bento.buffUntil = 0; MD.stats.invalidate(); }
    },
    mods() {
      const out = {}; if (!MD.state || !MD.state.rareFinds) return out;
      const st = RF.st(), add = (k, v) => { out[k] = (out[k] || 0) + v; };
      const done = RF.grimoireDone() ? 2 : 1;
      for (const id in st.spells) { const sp = MD.data.uselessSpells[id]; if (!sp) continue; for (const k in sp.mods) add(k, sp.mods[k] * st.spells[id] * done); }
      if (RF.wishes('youth')) add('xpPct', 0.15 * RF.wishes('youth'));
      if (st.strongerPower) { add('atkPct', 0.1 * st.strongerPower); add('hpPct', 0.1 * st.strongerPower); add('defPct', 0.1 * st.strongerPower); }
      if (st.pityLuck) add('luck', st.pityLuck);
      if (st.oolongLuck) add('luck', st.oolongLuck);
      const m = st.eaten.walkingMushroom || 0; if (m) { add('atkPct', 0.01 * m); add('defPct', 0.01 * m); add('hpPct', 0.01 * m); }
      if (RF.has('shonenJump')) { const v = new Date().getDay() === 1 ? 0.3 : 0.1; for (const k of ['atkPct', 'hpPct', 'defPct', 'essencePct', 'xpPct']) add(k, v); }
      if (st.bento.buffUntil > RF.playtime()) add('atkPct', CF().bento.atkPct);
      if (RF.has('stellaronCore')) { const n = RF.conqueredCount() * MD.data.stellaronConfig.perRealm, p = RF.path(); add('atkPct', n); add('defPct', n); add('hpPct', n); const sp = MD.starrail.path(); if (sp) { const m = MD.data.starrailConfig.paths[sp].mods; for (const k in m) add(k, m[k]); } } // the Path's blessing, twice
      return out;
    }
  };

  // Truck-kun's Bumper grows a Dent with every normal reincarnation it waits through
  MD.bus.on('prestige:done', () => { const st = MD.state && MD.state.rareFinds; if (st && !st.isekaiNow && (st.have.truckBumper || 0) > 0) { st.dents = Math.min(CF().bumper.maxDents, (st.dents || 0) + 1); MD.log('🚚 Truck-kun\'s Bumper gains a dent (' + st.dents + '/' + CF().bumper.maxDents + '). Souls ×' + RF.soulMult().toFixed(2) + ' when you use it.', 'loot'); } });
  /* Combat rules (MD.combat.rule) */
  { const C = MD.combat;
    C.rule('hit.crit', 300, 'rareFinds.crit', () => MD.rareFinds.onCrit());
    C.rule('attack.avoid', 700, 'rareFinds.joseph', a => !a.unseen && MD.rareFinds.josephDodge(a.label, a.en)); // Joseph's Next Line
    C.rule('attack.raw', 100, 'rareFinds.taken', a => { a.raw *= MD.rareFinds.takenMult(); });
    C.rule('attack.taken', 200, 'rareFinds.onHitTaken', a => MD.rareFinds.onHitTaken(a.en, a.dmg)); // Stellaron Core: Preservation reflects
    C.rule('player.lethal', 100, 'rareFinds.shenron', t => { const f = t.f; if (t.p.hp <= 0 && t.en.hp > 0 && MD.rareFinds.immortal() && !f.immortalUsed) { f.immortalUsed = true; t.p.hp = 1; C.clog('♾ Shenron\'s wish holds: you cannot die. Not this time.', 'good'); } });
    C.rule('player.defeat', 100, 'rareFinds.ainz', t => { if (MD.rareFinds.ainzSave()) { t.p.hp = 1; t.en.hp = 0; t.en.killingElement = 'plan'; C.victory(); return true; } }); // Ainz's Script
    C.rule('spawn.after', 100, 'rareFinds', c => MD.rareFinds.onSpawn(c.en)); // Sukuna takes over, I am atomic
    C.rule('insight.gain', 100, 'rareFinds.tracksuit', g => { g.n *= MD.rareFinds.insightGain(); }); // Subaru's Tracksuit: double
    C.rule('defeat.start', 500, 'rareFinds', () => MD.rareFinds.onDefeat());
    C.rule('hit.damage', 100, 'rareFinds.finger', h => { h.dmg *= MD.rareFinds.dmgMult(); }); // Sukuna's Twenty-First Finger
  }
})(window.MD);

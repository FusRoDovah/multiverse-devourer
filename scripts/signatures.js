/* signatures.js — signature effects (ability overhaul, v1.100.0).
   Every skill can carry one rule that is more than numbers: a finisher, a combo, a revive, a field. Uniques and Ultimates
   each get their own (no two share one); lower classes may share a pattern with lore-fitting numbers.
   Entries live in SIG below, keyed by ability id (or 'eq:<gear id>' for gear that must be worn). Hooks, all optional:
     text                     line shown in the ability's effect list ("✦ …"); may be a function of the stage
     castMult(c)  → number    extra damage multiplier for this skill's own cast
     element(c)   → element   overrides the element of this skill's own cast
     after(c)                 after this skill's own cast resolved (c.dealt = total damage)
     hold(c)      → bool      auto-cast waits while true
     start(c)                 a fight begins (owned + working passive, or worn)
     incoming(c)  → bool      an enemy attack is about to land; true = it does not happen
     lethal(c)                you are at 0 HP with the enemy alive; may set c.p.hp
     defeat(c)    → bool      you lost the fight; true = cancel the defeat (the fight restarts)
     kill(c)                  you won the fight
     charge(c)    → bool      the enemy starts a charged attack; true = cancel it
     tick(c, dt)              every combat step
     deal(c)      → number    multiplier on every hit you deal (c.opts = the hit's options)
     stats(s, c)              adjust derived stats (count-based or conditional passives); called by stats.js
     regen(c)     → number    multiplier on your regeneration
   c = { id, en, f, s, p, st, sg (per-fight scratch for this id), stage, info, dealt, opts, label, mult }. */
(function (MD) {
  'use strict';
  const N = MD.num;
  const C = () => MD.combat, rt = () => MD.combat.rt, A = () => MD.abilities;
  const log = (t, type) => MD.combat.clog(t, type || 'skill');
  const has = (list, id) => !!(list && list.some(x => x.id === id));
  const isUndead = en => en && en.def && (en.def.kind === 'undead' || /vampire|pillar man|zombie|dio/i.test(en.def.name || ''));
  const hpFrac = c => c.p.hp / Math.max(1, c.s.maxHp);
  const enFrac = en => en.hp / Math.max(1, en.maxHp);
  const interrupt = (en, why) => { if (en.charging && !en.def.traits.unstoppable) { log(why + ' — ' + en.charging.name + ' is cancelled!', 'good'); en.charging = null; en.timer = 0; return true; } return false; };
  const kill = (en, msg) => { if (en.hp > 0) { log(msg, 'crit'); MD.combat.dealEnemy(en.hp + 1, 'physical', 'signature'); en.killingElement = 'signature'; } };

  const SIG = {
    /* ================= TenSura: Jura Forest ================= */
    waterBlade: { text: 'Finisher: a non-boss left under 8% HP after the cut is cut in half',
      after(c) { if (!c.en.boss && c.en.hp > 0 && enFrac(c.en) < 0.08) kill(c.en, '💧 Water Blade finishes ' + c.en.name + '.'); } },
    ultrasonic: { text: 'Echolocation: each cast also gives Great Sage +3 analysis of the target',
      after(c) { MD.sage.analyze(c.en.id, 3); } },
    poisonBreath: { text: 'Lingering: a poisoned target keeps its poison 4 s longer with each breath',
      after(c) { const x = c.en.statuses.find(y => y.id === 'poison'); if (x) { x.t += 4; x.max = Math.max(x.max || 0, x.t); } } },
    senseHeat: { text: 'Heat signature: +25% crit chance against an enemy that is charging',
      deal(c) { return c.en.charging && c.opts && c.opts.source !== 'ally' && Math.random() < 0.25 ? c.s.critMult : 1; } },
    stickyThread: { text: 'Combo: Steel Thread on a slowed target ignores all of its armour' },
    steelThread: { text: 'Combo: against a slowed target (Sticky Thread) it ignores all armour and hits twice as hard',
      castMult(c) { if (!has(c.en.statuses, 'slow')) return 1; c.pierce = 1; return 2; } },
    bodyArmor: {
      text: c => [
        'Hard scales: the first hit of every fight deals 50% less',
        'Multilayer Barrier: the first hit of every fight is blocked completely',
        'Absolute Defense: one hit every 8 s is blocked completely',
        'Uriel, Lord of Vows: one hit every 6 s is blocked; every third blocked hit is returned as the Vow\'s judgement (3× ATK, ignores armour)'][Math.min(3, c.stage)],
      incoming(c) {
        const g = c.sg, t = c.f.elapsed;
        if (c.stage === 0) { if (!g.used) { g.used = true; g.half = true; } return false; }
        if (c.stage === 1) { if (g.used) return false; g.used = true; log('🛡 Multilayer Barrier stops the first blow.', 'good'); return true; }
        const cd = c.stage >= 3 ? 6 : 8; if (g.next != null && t < g.next) return false;
        g.next = t + cd; g.blocks = (g.blocks || 0) + 1;
        log(c.stage >= 3 ? '🛡 Uriel holds — the vow is kept.' : '🛡 Absolute Defense.', 'good');
        if (c.stage >= 3 && g.blocks % 3 === 0) { const v = c.s.atk * 3; MD.combat.dealEnemy(v, 'holy', 'bodyArmor'); log('⚖ Uriel\'s judgement returns ' + MD.fmt(v) + ' damage.', 'crit'); }
        return true;
      },
      taken(c) { if (c.stage === 0 && c.sg.half) { c.sg.half = false; return 0.5; } return 1; } },
    regeneration: { text: 'Second wind: regeneration doubles below 30% HP', regen(c) { return hpFrac(c) < 0.3 ? 2 : 1; } },
    blackFlame: { text: 'Spreading flame: if the target dies while burning, the next enemy starts the fight burning',
      kill(c) { if (has(c.en.statuses, 'burn')) rt().sigCarryBurn = true; },
      start(c) { if (rt().sigCarryBurn) { rt().sigCarryBurn = false; MD.combat.addEnemyStatus('burn', 4, 0.3); log('🔥 The black flame jumps to ' + c.en.name + '.', 'good'); } } },
    blackLightning: { text: 'Conduction: against a Soaked target it hits 30% harder and stuns twice as long',
      castMult(c) { return has(c.en.statuses, 'soaked') ? 1.3 : 1; },
      after(c) { if (has(c.en.statuses, 'soaked')) MD.combat.addEnemyStatus('stun', 1, 0); } },
    stormBlessing: { text: 'Storm Dragon\'s favour: your lightning skills deal 50% more',
      deal(c) { const d = c.opts && c.opts.source && MD.data.abilities[c.opts.source]; return d && d.active && d.active.element === 'lightning' ? 1.5 : 1; } },

    /* ================= Walpurgis: the Demon Lords ================= */
    demonLordHaki: { text: 'Haki: every fight opens with ordinary enemies frozen in fear (stunned 2 s) and bosses weakened for 4 s',
      start(c) { if (c.en.boss) MD.combat.addEnemyStatus('weaken', 4, 0); else MD.combat.addEnemyStatus('stun', 2, 0); } },
    dragoNova: {
      text: c => ['Milim\'s temper: damage ×0.5 at low HP up to ×1.5 at full HP',
        'Drago Buster: as Drago Nova, and the blast stuns for 2 s',
        'Satanael, Lord of Wrath: as Drago Buster; your wrath grows — +3% damage on every hit for each second of the fight (up to +120%)'][Math.min(2, c.stage)],
      castMult(c) { return 0.5 + hpFrac(c); },
      after(c) { if (c.stage >= 1 && c.en.hp > 0) MD.combat.addEnemyStatus('stun', 2, 0); },
      deal(c) { return c.stage >= 2 ? 1 + Math.min(1.2, 0.03 * c.f.elapsed) : 1; } },
    napalmBurst: { text: 'Guy\'s napalm: the burn grows 15% stronger every second it keeps burning',
      tick(c, dt) { const x = c.en.statuses.find(y => y.id === 'burn' && y.napalm); if (x) x.power *= Math.pow(1.15, dt); },
      after(c) { const x = c.en.statuses.find(y => y.id === 'burn'); if (x) x.napalm = true; } },
    illusionMaze: { text: 'Lost in the maze: a blinded enemy that misses has a 50% chance to lose its charged attack',
      incoming(c) { if (has(c.en.statuses, 'blind') && c.en.charging && Math.random() < 0.5) interrupt(c.en, '🌀 It wanders in Ramiris\' maze'); return false; } },
    ashuraForm: { text: 'Three heads, six arms: every third basic attack strikes three times',
      deal(c) { if (!c.opts || !c.opts.basic) return 1; c.sg.n = (c.sg.n || 0) + 1; return c.sg.n % 3 === 0 ? 3 : 1; } },
    embracingDrain: { text: 'Luminous\' embrace: heals for 25% of the damage it deals and drains 10% of it as mana',
      after(c) { if (c.dealt > 0) { MD.combat.healPlayer(c.dealt * 0.25); MD.resources.addMana(Math.min(c.s.maxMana * 0.2, c.dealt * 0.1)); } } },
    metatronLight: { text: 'Purity King\'s light: ignores barriers and erases the target\'s regeneration',
      after(c) { c.en.statuses = c.en.statuses.filter(x => x.id !== 'regen'); if (c.en.barrierUp) { c.en.barrierUp = false; log('✚ The light of Metatron passes through the barrier.', 'crit'); } } },
    slothfulRest: { text: 'Deeno\'s nap: while you are not casting anything for 5 s, regeneration ×3',
      after() {}, regen(c) { const last = rt().sigLastCast || 0; return MD.state.meta.playtime - last >= 5 ? 3 : 1; } },

    /* ================= The Slime Diaries ================= */
    shionCooking: { text: 'Shion\'s lunch: each serving is a surprise — 60% poisonous, 25% the enemy faints (3 s), 15% it is somehow delicious (you heal 20%)',
      after(c) { const r = Math.random();
        if (r < 0.25) { MD.combat.addEnemyStatus('stun', 3, 0); log('🍱 ' + c.en.name + ' tastes it and faints.', 'good'); }
        else if (r < 0.4) { MD.combat.healPlayer(c.s.maxHp * 0.2); log('🍱 …it is actually delicious? You feel great.', 'good'); } } },
    mangaMastery: {
      text: c => ['Manga logic: +2% crit damage for every enemy type you have fully analysed (up to +60%)',
        'Investigator: as Manga Mastery, and fully analysed enemies take 25% more damage',
        'Faust, Lord of Investigation: every enemy is fully analysed the moment it appears; weakness hits deal far more'][Math.min(2, c.stage)],
      stats(s, c) { s.critMult += Math.min(0.6, 0.02 * MD.evolution.analysedFull()); },
      start(c) { if (c.stage >= 2 && MD.sage.analysis(c.en.id) < 100) { MD.sage.analyze(c.en.id, 1e9); log('📖 Faust reads ' + c.en.name + ' to the last page.', 'sage'); } },
      deal(c) { return c.stage >= 1 && MD.sage.analysis(c.en.id) >= 100 ? 1.25 : 1; } },
    snowballBarrage: { text: 'Hakuro\'s snowballs: each hit chills; five chills freeze the target solid (stun 2 s)',
      after(c) { c.sg.chill = (c.sg.chill || 0) + (c.info.hits || 1); if (c.sg.chill >= 5 && c.en.hp > 0) { c.sg.chill -= 5; MD.combat.addEnemyStatus('stun', 2, 0); log('❄ ' + c.en.name + ' freezes solid.', 'good'); } } },
    presentDelivery: { text: 'Presents: every boss you defeat leaves a present (Realm Fragments)',
      kill(c) { if (c.en.boss) { const n = 3 + Math.floor(Math.random() * 4); MD.resources.add('fragments', n); log('🎁 A present for you: ' + n + ' Realm Fragments.', 'loot'); } } },
    fireworks: {
      text: c => ['Finale: the last firework detonates the burn — its remaining damage lands at once ("Tamaya!")',
        'Hell Flare: the burn is black flame — it ignores fire resistance and burns twice as hot',
        'Amaterasu, Lord of Heat: the field itself burns — for the rest of the fight the enemy burns without end, three times as hot, immunity or not'][Math.min(2, c.stage)],
      after(c) {
        const x = c.en.statuses.find(y => y.id === 'burn'); if (!x || c.en.hp <= 0) return;
        if (c.stage === 0) { const v = x.power * x.srcAtk * x.t; c.en.statuses.splice(c.en.statuses.indexOf(x), 1); MD.combat.dealEnemy(v, 'fire', 'fireworks'); log('🎆 Tamaya! The burn bursts for ' + MD.fmt(v) + '.', 'crit'); }
        else if (c.stage === 1) { x.power *= 2; x.black = true; }
        else { c.sg.amaterasu = true; x.power *= 3; x.t = 9999; x.black = true; log('☀ Amaterasu: the battlefield becomes a sun.', 'crit'); }
      },
      tick(c, dt) { if (c.sg.amaterasu && c.en.hp > 0 && (c.en.def.affinity.fire === 0)) MD.combat.dealEnemy(c.s.atk * 0.6 * dt, 'fire', 'fireworks'); } },

    /* ================= KonoSuba ================= */
    explosion: {
      text: c => ['Charge: +25% damage for every second of the fight before you cast it (up to ×3); auto-cast waits for a full charge',
        'Daily Explosion: as before, and the first Explosion of each fight costs no mana and does not exhaust you',
        'Crimson Demon\'s Pride: the charge goes up to ×5, and whatever survives is stunned for 4 s'][Math.min(2, c.stage)],
      castMult(c) { const cap = c.stage >= 2 ? 5 : 3, m = Math.min(cap, 1 + 0.25 * c.f.elapsed); if (m >= 2) log('💥 EXPLOSION — charged ×' + m.toFixed(1) + '!', 'crit'); return m; },
      hold(c) { const cap = c.stage >= 2 ? 5 : 3; return 1 + 0.25 * c.f.elapsed < cap && c.en.boss; },
      after(c) { if (c.stage >= 1 && !c.sg.free) { c.sg.free = true; rt().playerStatuses = rt().playerStatuses.filter(x => x.id !== 'exhausted'); MD.resources.addMana(rt().explosionSpent || c.info.cost); rt().explosionSpent = 0; }
        if (c.stage >= 2 && c.en.hp > 0) MD.combat.addEnemyStatus('stun', 4, 0); } },
    drainTouch: { text: 'Drain: also restores mana equal to 20% of the damage' ,
      after(c) { if (c.dealt > 0 && !MD.evolution.branch('drainTouch')) MD.resources.addMana(Math.min(c.s.maxMana * 0.15, c.dealt * 0.2)); } },
    goddessPanties: { text: 'Lady Eris\' blessing: your Luck is 50% higher (crits, steals, rare finds)',
      stats(s) { s.luck *= 1.5; } },
    despairAura: { text: 'Despair: an ordinary enemy under 25% HP may give up (20% each time it attacks)',
      incoming(c) { if (!c.en.boss && enFrac(c.en) < 0.25 && Math.random() < 0.2) { kill(c.en, '😨 ' + c.en.name + ' gives up in despair.'); return true; } return false; } },

    /* ================= Overlord ================= */
    holySmite: { text: 'Smite the dead: ×2 against undead', castMult(c) { return isUndead(c.en) ? 2 : 1; } },
    graspHeart: { text: 'If the heart does not stop, the grip still stuns for 3 s',
      after(c) { if (c.en.hp > 0) MD.combat.addEnemyStatus('stun', 3, 0); } },
    hellfire: { text: 'A spark that swells: the burn grows 25% hotter every second',
      after(c) { const x = c.en.statuses.find(y => y.id === 'burn'); if (x) x.swell = true; },
      tick(c, dt) { const x = c.en.statuses.find(y => y.id === 'burn' && y.swell); if (x) x.power *= Math.pow(1.25, dt); } },
    realitySlash: { text: 'Cuts space itself: breaks any barrier, whatever its threshold', after() {},
      castMult(c) { if (c.en.barrierUp) { c.en.barrierUp = false; log('✂ Reality Slash cuts the barrier along with the space it stands in.', 'crit'); } return 1; } },
    fallenDown: { text: 'Super-tier: it cannot be resisted (resisting or immune targets take full damage) and can be cast once per fight',
      castMult(c) { const aff = c.en.def.affinity.holy; return aff != null && aff < 1 ? 1 / Math.max(0.25, aff || 0.25) : 1; },
      after(c) { MD.combat.rt.cooldowns.fallenDown = 9999; } },
    goalOfDeath: { text: 'The Goal of All Life is Death: a 12 s countdown, then every ordinary enemy dies and a boss loses 30% of its max HP',
      after(c) { c.sg.at = c.f.elapsed + 12; log('⏳ A clock appears behind you. 12 seconds.', 'crit'); },
      tick(c) { if (c.sg.at != null && c.f.elapsed >= c.sg.at) { c.sg.at = null;
        if (c.en.boss) { const v = c.en.maxHp * 0.3; MD.combat.dealEnemy(v, 'arcane', 'goalOfDeath'); log('☠ The clock strikes. ' + c.en.name + ' loses ' + MD.fmt(v) + ' HP.', 'crit'); }
        else kill(c.en, '☠ The clock strikes. ' + c.en.name + ' simply dies.'); } } },

    /* ================= Re:Zero ================= */
    unseenHand: { text: 'Sloth\'s hands: each cast within 15 s of the last adds a hand — +1 hit and +0.3 s stun (up to 7 hands)',
      castMult(c) { const g = c.sg, now = c.f.elapsed; g.hands = g.last != null && now - g.last <= 15 ? Math.min(7, (g.hands || 1) + 1) : 1; g.last = now; return g.hands; },
      after(c) { if ((c.sg.hands || 1) > 1 && c.en.hp > 0) { MD.combat.addEnemyStatus('stun', 0.3 * (c.sg.hands - 1), 0); log('✋ ' + c.sg.hands + ' unseen hands.', 'skill'); } } },
    earthSpirit: { text: 'Rooted: for the first 10 s of every fight, regeneration ×4', regen(c) { return c.f && c.f.elapsed < 10 ? 4 : 1; } },
    swordSaint: { text: 'Reid is drawn: the first skill you cast against a boss deals triple damage',
      deal(c) { if (!c.en.boss || !c.opts || !c.opts.source || !MD.data.abilities[c.opts.source] || c.sg.used) return 1; c.sg.used = true; log('⚔ The Dragon Sword leaves its sheath.', 'crit'); return 3; } },
    returnByDeath: { text: 'Return by Death: once per hour of play, a lost fight starts over — full HP, and Great Sage remembers everything about the enemy',
      defeat(c) { const st = MD.state, now = st.meta.playtime, last = st.sigRbd || -1e9; if (now - last < 3600 || rt().raid) return false;
        st.sigRbd = now; const en = c.en, s = MD.stats.get(); MD.sage.analyze(en.id, 1e9);
        en.hp = en.maxHp; en.statuses = []; en.charging = null; en.timer = 0; en.enraged = false; en.atkStacks = 0; c.f.elapsed = 0;
        MD.state.player.hp = s.maxHp; MD.state.player.mana = s.maxMana; rt().playerStatuses = [];
        log('🕰 …You open your eyes. It is a few minutes earlier. You remember everything.', 'good'); return true; } },
    divineDragonBreath: { text: 'Volcanica\'s breath: a target it hits cannot regenerate or enrage for 10 s',
      after(c) { c.en.enraged = false; MD.combat.addEnemyStatus('weaken', 3, 0); } },

    /* ================= JoJo ================= */
    sunlightOverdrive: { text: 'Hamon: ×3 against undead and vampires', castMult(c) { return isUndead(c.en) ? 3 : 1; } },
    killerQueen: {
      text: c => ['First Bomb: plants a bomb on the target; it detonates (2× ATK fire) the next time the target attacks',
        'Sheer Heart Attack: as before, and a little tank hunts the target — 1.5× ATK fire every 5 s',
        'Bites the Dust: as before, and when the target starts a charged attack, time rewinds — the charge is undone and the bomb goes off (every 20 s)'][Math.min(2, c.stage)],
      after(c) { c.sg.bomb = true; if (c.stage >= 1) c.sg.tank = c.sg.tank || c.f.elapsed; },
      incoming(c) { if (c.sg.bomb) { c.sg.bomb = false; const v = c.s.atk * 2; MD.combat.dealEnemy(v, 'fire', 'killerQueen'); log('💣 Killer Queen has already touched it. ' + MD.fmt(v) + '.', 'crit'); } return false; },
      tick(c) { if (c.stage >= 1 && c.sg.tank != null && c.f.elapsed - c.sg.tank >= 5 && c.en.hp > 0) { c.sg.tank = c.f.elapsed; const v = c.s.atk * 1.5; MD.combat.dealEnemy(v, 'fire', 'killerQueen'); log('💣 Sheer Heart Attack: "LOOK HERE!" ' + MD.fmt(v) + '.', 'hit'); } },
      charge(c) { if (c.stage < 2 || c.en.def.traits.unstoppable || (c.sg.btd != null && c.f.elapsed - c.sg.btd < 20)) return false; c.sg.btd = c.f.elapsed;
        const v = c.s.atk * 2; MD.combat.dealEnemy(v, 'fire', 'killerQueen'); log('⏪ Bites the Dust. The charge never happened — and the bomb did. ' + MD.fmt(v) + '.', 'crit'); return true; } },
    heavensDoor: { text: 'Heaven\'s Door writes a line: "I cannot use my special attack." The target never charges again this fight',
      after(c) { c.en.noCharge = true; interrupt(c.en, '📖 Heaven\'s Door'); } },
    hierophantGreen: { text: '20-metre Emerald Splash: while summoned, a charged attack is interrupted automatically once every 20 s',
      charge(c) { if (c.en.def.traits.unstoppable || (c.sg.t != null && c.f.elapsed - c.sg.t < 20)) return false; c.sg.t = c.f.elapsed; log('💎 Emerald Splash! The barrier of threads catches it.', 'good'); return true; } },
    crazyDiamond: { text: 'Restoration: removes your burns, poisons and curses and heals 10% max HP for each one removed',
      after(c) { const bad = ['poison', 'burn', 'curseMark', 'slow', 'weaken', 'timeStop', 'fear'], before = rt().playerStatuses.length;
        rt().playerStatuses = rt().playerStatuses.filter(x => bad.indexOf(x.id) < 0); const n = before - rt().playerStatuses.length;
        if (n) { MD.combat.healPlayer(c.s.maxHp * 0.1 * n); log('💎 Crazy Diamond restores you (' + n + ').', 'good'); } } },
    silverChariot: {
      text: c => ['Armour Off: below 50% HP, the rapier strikes 4 more times', 'Requiem: each cast may (25%) turn the target\'s next attack against itself'][Math.min(1, c.stage)],
      castMult(c) { return hpFrac(c) < 0.5 ? 1 + 4 / Math.max(1, c.info.hits || 1) : 1; },
      after(c) { if (c.stage >= 1 && Math.random() < 0.25) c.sg.swap = true; },
      incoming(c) { if (c.sg.swap) { c.sg.swap = false; const v = c.en.atk * (c.mult || 1) * 2; MD.combat.dealEnemy(v, 'arcane', 'silverChariot'); log('🗡 Requiem: ' + c.en.name + '\'s soul hits its own body for ' + MD.fmt(v) + '.', 'crit'); return true; } return false; } },
    goldExperience: {
      text: c => ['Life giver: a quarter of the blows that hit you rebound on the attacker (Gold Experience\'s living counter)', 'Requiem: as before, and once per fight the blow that kills you returns to zero — you are back where you were before it, and the attacker is sent to die over and over (−25% of its max HP)'][Math.min(1, c.stage)],
      incoming(c) { if (Math.random() < 0.25) { const v = c.en.atk * (c.mult || 1); MD.combat.dealEnemy(v, 'physical', 'goldExperience'); log('🌹 The blow rebounds on ' + c.en.name + ' (' + MD.fmt(v) + ').', 'good'); } return false; },
      lethal(c) { if (c.stage >= 1 && !c.sg.used) { c.sg.used = true; c.p.hp = Math.max(1, c.sg.hpBefore || c.s.maxHp * 0.5); const v = c.en.maxHp * 0.25; MD.combat.dealEnemy(v, 'arcane', 'goldExperience');
        log('🌹 Gold Experience Requiem: your death returns to zero. ' + c.en.name + ' will never reach the truth (' + MD.fmt(v) + ').', 'crit'); } },
      tick(c) { c.sg.hpBefore = c.p.hp; } },
    kingCrimson: { text: 'Time Erase: for 6 s nothing the enemy does happens — no attacks, no charges; Epitaph shows you everything',
      after(c) { c.sg.until = c.f.elapsed + 6; interrupt(c.en, '👑 King Crimson erases time'); },
      incoming(c) { return c.sg.until != null && c.f.elapsed < c.sg.until; },
      charge(c) { return c.sg.until != null && c.f.elapsed < c.sg.until; } },

    towerOfGray: { text: 'Tongue spear: the first cast of each fight strikes before anyone can react — double damage',
      castMult(c) { if (c.sg.used) return 1; c.sg.used = true; return 2; } },
    yellowTemperance: { text: 'Flesh-eating jelly: blows sink into it — you take 15% less, and each blow that lands feeds it 1% of the attacker\'s max HP',
      taken() { return 0.85; }, incoming(c) { MD.combat.dealEnemy(c.en.maxHp * 0.01, 'poison', 'yellowTemperance'); return false; } },
    emperor: { text: 'The bullets are part of the Stand: they curve after their target — +30% against evasive enemies',
      castMult(c) { return c.en.def.traits.evasion ? 1.3 : 1; } },
    hangedMan: { text: 'From inside the reflection: the blade comes through no armour at all',
      castMult(c) { c.pierce = 1; return 1; } },
    geb: { text: 'Hunts by sound: ×1.6 against an enemy that is winding up a charged attack (it is making noise)',
      castMult(c) { return c.en.charging ? 1.6 : 1; } },
    bastet: { text: 'Magnetism: every third cast pins the target — slowed 4 s and its armour dented (broken 5 s)',
      after(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 3 === 0 && c.en.hp > 0) { MD.combat.addEnemyStatus('slow', 4, 0); MD.combat.addEnemyStatus('armorBreak', 5, 0); log('🧲 ' + c.en.name + ' is pulled flat against the wall.', 'good'); } } },
    sethan: { text: 'Regression: the shadow makes the target younger — each cast takes 5% of its attack for the fight (up to 30%) and ends its frenzy',
      after(c) { c.sg.n = c.sg.n || 0; if (c.sg.n < 6) { c.sg.n++; c.en.atk *= 0.95; } c.en.enraged = false; } },
    osiris: { text: 'Soul gamble: each cast is double or half — and a target killed by a winning cast leaves its soul behind (+50% rewards)',
      castMult(c) { c.sg.won = Math.random() < 0.5; return c.sg.won ? 2 : 0.5; },
      after(c) { if (c.sg.won && c.en.hp <= 0) { c.en.rewardMult = (c.en.rewardMult || 1) * 1.5; log('🎲 "Good!" D\'Arby collects ' + c.en.name + '\'s soul for you.', 'loot'); } } },
    theWorld: { text: 'ZA WARUDO: DIO grows used to stopped time — each time stop in a fight lasts 0.5 s longer than the one before (up to +3 s)',
      after(c) { const n = c.sg.n = Math.min(6, (c.sg.n || 0) + 1), x = c.en.statuses.find(y => y.id === 'timeStop'); if (x && n > 1) { x.t += 0.5 * (n - 1); log('⏱ Time stays stopped for ' + x.t.toFixed(1) + ' s.', 'crit'); } } },
    starPlatinum: {
      text: c => ['Precision: every seventh blow of the rush is a guaranteed critical (ORA!)', 'Star Platinum: The World — against a target in stopped time, the rush lands twice'][Math.min(1, c.stage)],
      castMult(c) { return c.stage >= 1 && has(c.en.statuses, 'timeStop') ? 2 : 1; },
      deal(c) { if (!c.opts || c.opts.source !== 'starPlatinum') return 1; c.sg.h = (c.sg.h || 0) + 1; return c.sg.h % 7 === 0 ? c.s.critMult : 1; } },
    death13: { text: 'In the dream, nobody can help it: the target\'s first attack after the scythe never happens — it is still asleep',
      after(c) { c.sg.asleep = true; }, incoming(c) { if (!c.sg.asleep) return false; c.sg.asleep = false; log('💤 ' + c.en.name + ' attacks in its sleep — nothing happens.', 'good'); return true; } },
    echoes: {
      text: c => ['ACT1 "BOING": the sound sticks — the target\'s next attack bounces off you 30% weaker',
        'ACT2 "SIZZLE": the word sticks — the target\'s next attack burns its attacker (1.5× ATK fire)',
        'ACT3 "3 FREEZE": a slowed target is too heavy to wind up a charged attack'][Math.min(2, c.stage)],
      after(c) { if (c.stage === 0) c.sg.boing = true; else if (c.stage === 1) c.sg.sizzle = true; },
      taken(c) { if (c.stage === 0 && c.sg.boing) { c.sg.boing = false; return 0.7; } return 1; },
      incoming(c) { if (c.stage === 1 && c.sg.sizzle) { c.sg.sizzle = false; const v = c.s.atk * 1.5; MD.combat.dealEnemy(v, 'fire', 'echoes'); log('🔊 SIZZLE! ' + c.en.name + ' burns for ' + MD.fmt(v) + '.', 'hit'); } return false; },
      charge(c) { return c.stage >= 2 && has(c.en.statuses, 'slow') && !c.en.def.traits.unstoppable; } },
    stickyFingers: { text: 'Arrivederci: once per fight, a zipper opens in the floor and you slip away from a charged attack',
      incoming(c) { if (!c.label || c.sg.used) return false; c.sg.used = true; log('🤐 A zipper opens — ' + c.label + ' hits empty floor.', 'good'); return true; } },
    highPriestess: { text: 'A razor in a mirror: hidden in metal, the first cast of each fight is a sure critical',
      castMult(c) { if (c.sg.used) return 1; c.sg.used = true; return c.s.critMult; } },
    empress: { text: 'Parasite: each cast plants a growth that feeds on the target — 0.15× ATK per second per growth (up to 5)',
      after(c) { c.sg.n = Math.min(5, (c.sg.n || 0) + 1); },
      tick(c, dt) { if (c.sg.n && c.en.hp > 0) MD.combat.dealEnemy(c.s.atk * 0.15 * c.sg.n * dt, 'poison', 'empress'); } },
    ebonyDevil: { text: 'Grudge: every blow you take this fight feeds the doll — +15% damage per hit taken (up to ×2.5)',
      castMult(c) { return 1 + Math.min(1.5, 0.15 * (c.sg.hits || 0)); },
      incoming(c) { c.sg.hits = (c.sg.hits || 0) + 1; return false; } },
    darkBlueMoon: { text: 'Whirlpool: drags the target under — Soaked and slowed for 4 s',
      after(c) { if (c.en.hp > 0) { MD.combat.addEnemyStatus('soaked', 4, 0); MD.combat.addEnemyStatus('slow', 4, 0); } } },
    judgement: { text: 'Three wishes: the first three casts each fight raise a clay copy that strikes again (+50%)',
      castMult(c) { c.sg.n = (c.sg.n || 0) + 1; return c.sg.n <= 3 ? 1.5 : 1; } },
    khnum: { text: 'Another face: the enemy does not recognise you — its first attack each fight goes to someone else',
      incoming(c) { if (c.sg.used) return false; c.sg.used = true; log('🎭 ' + c.en.name + ' attacks the wrong person.', 'good'); return true; } },
    thoth: { text: 'The comic already drew it: you take 35% less from charged attacks',
      taken(c) { return c.label ? 0.65 : 1; } },
    atum: { text: 'Yes or no: each read gives Great Sage +5 analysis; an ordinary enemy fully read and under 15% HP loses its soul',
      after(c) { MD.sage.analyze(c.en.id, 5); if (!c.en.boss && c.en.hp > 0 && enFrac(c.en) < 0.15 && MD.sage.analysis(c.en.id) >= 100) kill(c.en, '♟ Atum takes ' + c.en.name + '\'s soul.'); } },

    /* ================= Fate: Servants (Noble Phantasms) ================= */
    artoria: { text: 'Anti-Fortress: Excalibur deals more the more HP the target has left (up to ×2 at full HP)', castMult(c) { return 1 + enFrac(c.en); } },
    mordred: { text: 'Secret of Pedigree: Clarent\'s hatred grows as you fall — up to ×2 at low HP', castMult(c) { return 2 - hpFrac(c); } },
    atalanta: { text: 'Calydonian Hunt: ×2 against beasts', castMult(c) { return c.en.def.kind === 'beast' ? 2 : 1; } },
    karna: { text: 'Vasavi Shakti: Karna trades his golden armour for Indra\'s spear — the first release each fight ignores all armour and deals ×1.5',
      castMult(c) { if (c.sg.used) return 1; c.pierce = 1; return 1.5; }, after(c) { c.sg.used = true; } },
    iskandar: { text: 'Ionioi Hetairoi: his companions answer — +2 hits for every ally in your Tempest party', castMult(c) { const n = ((MD.state.tempest && MD.state.tempest.party) || []).length; return 1 + 0.2 * n; } },
    gilles: { text: 'Horrors multiply: each release makes the poison on the target 25% stronger for the rest of the fight',
      after(c) { c.sg.n = (c.sg.n || 0) + 1; const x = c.en.statuses.find(y => y.id === 'poison'); if (x) x.power *= 1 + 0.25 * c.sg.n; } },
    semiramis: { text: 'The Empty Garden: the poison does not end while you stand in the gardens — each release adds 6 s to it',
      after(c) { const x = c.en.statuses.find(y => y.id === 'poison'); if (x) x.t += 6; } },
    luBu: { text: 'God Force, five forms: the halberd changes form each release — odd releases pierce all armour, even releases stun for 2 s',
      castMult(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 2) c.pierce = 1; return 1; }, after(c) { if (c.sg.n % 2 === 0 && c.en.hp > 0) MD.combat.addEnemyStatus('stun', 2, 0); } },
    jeanne: { text: 'La Pucelle\'s flag: the release also cleanses every debuff on you', after() { rt().playerStatuses = rt().playerStatuses.filter(x => ['poison', 'burn', 'slow', 'weaken', 'fear', 'curseMark'].indexOf(x.id) < 0); } },
    hassan: { text: 'Zabaniya: the replica heart is crushed — an ordinary enemy has a 20% chance to die outright',
      after(c) { if (!c.en.boss && c.en.hp > 0 && Math.random() < 0.2) kill(c.en, '🖤 Zabaniya crushes ' + c.en.name + '\'s heart.'); } },
    cuChulainn: { text: 'Reversal of causality: Gáe Bolg has already pierced the heart — the wound stops the target healing for the rest of the fight',
      after(c) { c.en.statuses = c.en.statuses.filter(x => x.id !== 'regen'); c.en.cursedWound = true; } },
    medusa: { text: 'Mystic Eyes of Petrification: Bellerophon\'s target is turned to stone for 2 s',
      after(c) { if (c.en.hp > 0 && !c.en.def.traits.unstoppable) MD.combat.addEnemyStatus('stun', 2, 0); } },
    kojiro: { text: 'Three arcs at the same instant: Tsubame Gaeshi can not be blocked by barriers', castMult(c) { if (c.en.barrierUp) c.en.barrierUp = false; return 1; } },
    heracles: { text: 'God Hand: the Twelve Labours are twelve lives — while he is summoned, a killing blow is refused up to 3 times per fight (at 50%, then 30%, then 10% HP)',
      lethal(c) { const n = c.sg.n || 0; if (n >= 3) return; c.sg.n = n + 1; c.p.hp = c.s.maxHp * [0.5, 0.3, 0.1][n]; log('💪 God Hand: the blow is refused (' + (n + 1) + '/3).', 'good'); } },
    emiya: { text: 'Unlimited Blade Works: each release traces more swords — +1 hit per release this fight (up to +5)',
      castMult(c) { c.sg.n = Math.min(5, (c.sg.n || 0) + 1); return 1 + (c.sg.n - 1) / Math.max(1, c.info.hits || 5); } },
    gilgamesh: { text: 'Enuma Elish: Ea is an anti-world sword — it ignores all armour, breaks any barrier and ends the target\'s frenzy',
      castMult(c) { c.pierce = 1; if (c.en.barrierUp) { c.en.barrierUp = false; log('🌀 Ea tears the barrier apart with the world around it.', 'crit'); } return 1; },
      after(c) { c.en.enraged = false; c.en.atkStacks = 0; } },
    lancelotServant: { text: 'Knight of Owner: whatever he grabs becomes his — each release takes 10% of the target\'s attack for the rest of the fight (up to 30%)',
      after(c) { c.sg.n = c.sg.n || 0; if (c.sg.n < 3) { c.sg.n++; c.en.atk *= 0.9; log('🖤 Lancelot takes ' + c.en.name + '\'s weapon for his own.', 'good'); } } },
    medea: { text: 'Rule Breaker: the dagger severs every contract — barriers break and the target\'s summoned helpers and blessings end',
      castMult(c) { if (c.en.barrierUp) { c.en.barrierUp = false; log('🗡 Rule Breaker dissolves the barrier.', 'crit'); } c.en.extraRegen = 0; return 1; } },
    saberAlter: { text: 'Mana Burst: Excalibur Morgan grows with your mana — up to ×1.8 at full mana', castMult(c) { return 1 + 0.8 * (c.p.mana / Math.max(1, c.s.maxMana)); } },
    astolfo: { text: 'Trap of Argalia: a knocked-down enemy also cannot enrage for 6 s', after(c) { c.en.enraged = false; MD.combat.addEnemyStatus('weaken', 6, 0); } },

    /* ================= To Be Hero X (heroes) ================= */
    perfectFlight: { text: 'The perfect image: while you are above 90% HP, every hit you deal is +40% — everyone believes Nice cannot be touched',
      deal(c) { return hpFrac(c) > 0.9 ? 1.4 : 1; } },
    shadowlessBlade: { text: 'Before the shadow: the first cut of every cast is a guaranteed critical',
      castMult(c) { return 1 + (c.s.critMult - 1) / Math.max(1, c.info.hits || 1); } },
    unload: { text: 'Overload: Dragon Boy stores half of every wound you take this fight — Unload lets it all out at once',
      after(c) { const t = c.f.taken || 0, v = (t - (c.sg.used || 0)) * 0.5; c.sg.used = t; if (v > 0 && c.en.hp > 0) { MD.combat.dealEnemy(v, 'physical', 'unload'); log('🐉 Unload: ' + MD.fmt(v) + ' stored damage released.', 'crit'); } } },
    lawOfAllThings: { text: 'Her barrier, her rules: the target\'s attack timer is written back to zero — and a charged attack starts its wind-up over',
      after(c) { c.en.timer = 0; if (c.en.charging) c.en.charging.t = c.en.charging.total; } },
    absoluteLuck: { text: 'Absolute luck: a blow that would kill you misses whenever a luck roll succeeds (Luck ÷ 5 %)',
      incoming(c) { const raw = c.en.atk * (c.mult || 1); if (raw < c.p.hp || Math.random() >= Math.min(0.6, c.s.luck / 500)) return false; log('🍀 Lucky Cyan: it should have killed you. It missed.', 'good'); return true; } },

    /* ================= Mushoku Tensei ================= */
    humanGodAdvice: { text: 'Advice from a white dream: every fight starts with a tip — usually +30% damage, but one time in five it was a trap (−20%)',
      start(c) { c.sg.m = Math.random() < 0.2 ? 0.8 : 1.3; if (c.sg.m < 1) log('😇 The Man-God\'s advice was… not in your interest.', 'danger'); },
      deal(c) { return c.sg.m || 1; } },
    demonEye: { text: 'Demon Eye of Foresight: you see a moment ahead — every fifth enemy attack is dodged before it starts',
      incoming(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 5) return false; log('👁 You saw it coming.', 'good'); return true; } },
    magicArmor: { text: 'Magic Armor Version One: you take 40% less damage while it has mana — and it drinks 1% of your max mana every second',
      taken(c) { return c.p.mana > 0 ? 0.6 : 1; },
      tick(c, dt) { c.p.mana = Math.max(0, c.p.mana - c.s.maxMana * 0.01 * dt); } },

    /* ================= Dragon Ball ================= */
    superSaiyan: {
      text: c => ['Saiyan rage: below 50% HP, every hit you deal is +20%',
        'Super Saiyan 2: the rage runs deeper — below 50% HP, every hit is +35%',
        'Super Saiyan 3: +40% on every hit — but the form burns 1% of your max mana every second',
        'Super Saiyan God: a god\'s ki — +30% on every hit, and while above half HP you heal 1% per second',
        'Super Saiyan Blue: god ki under perfect control — +50% on every hit, and your skills cost 20% less mana',
        'Ultra Instinct: your body moves on its own — 30% of attacks miss you, and each dodge adds +10% damage this fight (up to +100%)'][Math.min(5, c.stage)],
      deal(c) { const st = c.stage, low = hpFrac(c) < 0.5;
        if (st === 0) return low ? 1.2 : 1; if (st === 1) return low ? 1.35 : 1; if (st === 2) return 1.4; if (st === 3) return 1.3; if (st === 4) return 1.5;
        return 1 + Math.min(1, 0.1 * (c.sg.dodges || 0)); },
      tick(c, dt) { if (c.stage === 2) c.p.mana = Math.max(0, c.p.mana - c.s.maxMana * 0.01 * dt); else if (c.stage === 3 && hpFrac(c) > 0.5) MD.combat.healPlayer(c.s.maxHp * 0.01 * dt); },
      incoming(c) { if (c.stage < 5 || Math.random() >= 0.3) return false; c.sg.dodges = (c.sg.dodges || 0) + 1; if (c.sg.dodges <= 3) log('🌀 Ultra Instinct: your body moved before you thought.', 'good'); return true; },
      cost(id, stage) { return stage >= 4 ? 0.8 : 1; } },
    kaioken: { text: c => c.stage >= 2 ? 'Blue Kaioken: Kaioken on top of Super Saiyan Blue — the cast deals ×1.5 while you are in Blue or beyond, and the recoil is doubled' : null,
      castMult(c) { return c.stage >= 2 && MD.abilities.stage('superSaiyan') >= 4 ? 1.5 : 1; },
      after(c) { if (c.stage >= 2) c.p.hp = Math.max(1, c.p.hp - c.s.maxHp * 0.06); } },
    kamehameha: { text: 'Beam struggle: fired into a charging attack, the Kamehameha overpowers it — the charge is cancelled and half its power is added to the wave',
      castMult(c) { if (!c.en.charging || c.en.def.traits.unstoppable) return 1; c.sg.beat = true; return 1 + 0.5 * (c.en.charging.mult || 1); },
      after(c) { if (c.sg.beat) { c.sg.beat = false; interrupt(c.en, '🌊 The Kamehameha pushes the beam back'); } } },
    spiritBomb: { text: 'Lend me your energy: +15% for every ally named in Tempest (up to ×3)',
      castMult(c) { const n = Object.keys((MD.state.tempest && MD.state.tempest.allies) || {}).length; return 1 + Math.min(2, 0.15 * n); } },

    /* ================= One Punch Man ================= */
    kingEngine: { text: 'The King Engine: monsters hear the heartbeat — one ordinary enemy in ten runs away before the fight starts',
      start(c) { if (!c.en.boss && Math.random() < 0.1) kill(c.en, '💓 Ba-dum. Ba-dum. ' + c.en.name + ' hears the King Engine and runs.'); } },
    collapsingStar: { text: 'Meteoric Burst: Boros burns his own life for power — the cast costs 10% of your HP and deals double',
      castMult(c) { c.p.hp = Math.max(1, c.p.hp - c.s.maxHp * 0.1); return 2; } },
    heroHunter: { text: 'Every technique used on you becomes yours: after a charged attack hits you once, that attack only does 10% for the rest of the fight',
      taken(c) { if (!c.label) return 1; const L = c.sg.learned = c.sg.learned || {}; if (L[c.label]) return 0.1; L[c.label] = true; return 1; } },
    seriousPunch: { text: 'Serious: an ordinary enemy simply ceases to be; a boss loses at least 30% of its max HP',
      after(c) { if (c.en.hp <= 0) return; if (!c.en.boss) kill(c.en, '👊 ' + c.en.name + ' is gone. So are the clouds.'); else { const miss = c.en.maxHp * 0.3 - (c.dealt || 0); if (miss > 0) MD.combat.dealEnemy(miss, 'physical', 'seriousPunch'); } } },
    onePunch: {
      text: c => ['One punch: an ordinary enemy at or below half HP never needs a second one',
        'Consecutive Normal Punches: he is only warming up — each cast in the same fight deals +50% more than the last',
        'Serious Series: Side Hops — for 4 s after the cast nothing touches you; Table Flip — the target\'s armour is broken for 10 s',
        'Zero Punch: time rewinds to before the enemy ever hit you — every HP this fight cost you comes back, and your damage stays'][Math.min(3, c.stage)],
      castMult(c) { if (c.stage !== 1) return 1; c.sg.n = (c.sg.n || 0) + 1; return 1 + 0.5 * (c.sg.n - 1); },
      after(c) {
        if (c.stage === 0) { if (!c.en.boss && c.en.hp > 0 && enFrac(c.en) <= 0.5) kill(c.en, '👊 OK.'); }
        else if (c.stage === 2) { c.sg.until = c.f.elapsed + 4; if (c.en.hp > 0) MD.combat.addEnemyStatus('armorBreak', 10, 0); log('👊 Serious Side Hops. Serious Table Flip.', 'crit'); }
        else if (c.stage >= 3) { const back = c.f.taken || 0; c.f.taken = 0; if (back > 0) { MD.combat.healPlayer(back); log('↩ Zero Punch: the fight rewinds — ' + MD.fmt(back) + ' HP back, the damage stays.', 'crit'); } } },
      incoming(c) { return c.stage === 2 && c.sg.until != null && c.f.elapsed < c.sg.until; } },

    /* ================= My Deer Friend Nokotan ================= */
    exYankee: { text: 'The old days: below 50% HP the model president snaps — every basic attack hits twice as hard',
      deal(c) { return c.opts && c.opts.basic && hpFrac(c) < 0.5 ? 2 : 1; } },
    shikanokoSong: {
      text: c => ['Earworm: the song never leaves — every 6 s for the rest of the fight the target stops to dance (stunned 1 s)',
        'Full version: every 5 s the target dances for 2 s, and dancing enemies take 25% more'][Math.min(1, c.stage)],
      after(c) { c.sg.on = true; c.sg.next = c.f.elapsed + (c.stage ? 5 : 6); },
      tick(c) { if (!c.sg.on || c.f.elapsed < c.sg.next || c.en.hp <= 0) return; c.sg.next = c.f.elapsed + (c.stage ? 5 : 6); MD.combat.addEnemyStatus('stun', c.stage ? 2 : 1, 0); },
      deal(c) { return c.stage >= 1 && c.sg.on && has(c.en.statuses, 'stun') ? 1.25 : 1; } },
    antlerSaber: { text: 'Antler parry: after the swing, the antler blocks the target\'s next attack',
      after(c) { c.sg.parry = true; }, incoming(c) { if (!c.sg.parry) return false; c.sg.parry = false; log('🦌 The antler catches it.', 'good'); return true; } },
    deerForm: { text: 'Everyone acts like you are a deer: ordinary enemies forget to attack you one time in three',
      incoming(c) { return !c.en.boss && Math.random() < 1 / 3; } },

    /* ================= Chainsaw Man ================= */
    darknessFear: { text: 'Primal fear: no one moves in the dark — every enemy, bosses too, is frozen for the first 3 s of the fight',
      start(c) { MD.combat.addEnemyStatus('frozen', 3, 0); } },
    foxContract: { text: 'Kon!: the fox does not bite — it takes a bite: 8% of the target\'s current HP goes with it',
      after(c) { if (c.en.hp > 0) MD.combat.dealEnemy(c.en.hp * 0.08, 'physical', 'foxContract'); } },
    chainsawMan: {
      text: c => ['Pull the cord: every kill revs the chainsaw — you heal 5%, and the next fight opens with 10 s of +20% damage',
        'Hero of Hell: what it eats feeds it — every kill heals 8%, and the next fight opens with 10 s of +40% damage'][Math.min(1, c.stage)],
      kill(c) { MD.combat.healPlayer(c.s.maxHp * (c.stage ? 0.08 : 0.05)); rt().sigRev = true; },
      start(c) { if (rt().sigRev) { rt().sigRev = false; c.sg.rev = 10; } },
      deal(c) { return c.sg.rev && c.f.elapsed < c.sg.rev ? (c.stage ? 1.4 : 1.2) : 1; } },
    bloodHammer: { text: 'Blood is power: each swing drinks 10% of the damage as HP, and every swing this fight adds +20% to the next (up to +100%)',
      castMult(c) { const n = c.sg.n || 0; c.sg.n = Math.min(5, n + 1); return 1 + 0.2 * n; },
      after(c) { if (c.dealt > 0) MD.combat.healPlayer(c.dealt * 0.1); } },
    controlContract: { text: 'Dominion: every enemy you defeat is yours for the next fight — it attacks beside you (its ATK every 1.5 s)',
      kill(c) { rt().sigControlled = { name: c.en.name, atk: c.en.atk }; },
      start(c) { const x = rt().sigControlled; if (x) { c.sg.ally = x; c.sg.t = 0; rt().sigControlled = null; log('⛓ ' + x.name + ' fights for you now.', 'good'); } },
      tick(c, dt) { const a = c.sg.ally; if (!a || c.en.hp <= 0) return; c.sg.t += dt; if (c.sg.t >= 1.5) { c.sg.t -= 1.5; MD.combat.dealEnemy(a.atk, 'physical', 'controlContract'); } } },

    /* ================= ULTRAKILL ================= */
    ukJudgement: { text: 'THY END IS NOW: against a target below half HP the spear strikes twice as hard',
      castMult(c) { return enFrac(c.en) < 0.5 ? 2 : 1; } },
    knuckleblaster: { text: 'Shotgun in a fist: the blast caves in the target\'s armour (broken for 6 s)',
      after(c) { if (c.en.hp > 0) MD.combat.addEnemyStatus('armorBreak', 6, 0); } },
    whiplash: { text: 'Hooked: the target is pulled into your next basic attack — a guaranteed critical',
      after(c) { c.sg.hooked = true; }, deal(c) { if (!c.sg.hooked || !c.opts || !c.opts.basic) return 1; c.sg.hooked = false; return c.s.critMult; } },
    railcannon: {
      text: c => ['Electric: the beam passes through all armour, and the target cannot regenerate for the rest of the fight',
        'Malicious: the beam explodes — double damage through all armour, and the blast singes you (5% HP)'][Math.min(1, c.stage)],
      castMult(c) { c.pierce = 1; if (c.stage >= 1) { c.p.hp = Math.max(1, c.p.hp - c.s.maxHp * 0.05); return 2; } return 1; },
      after(c) { c.en.extraRegen = 0; c.en.cursedWound = true; } },
    rocketLauncher: { text: 'Freezeframe: the rockets hang in the air — the target is frozen 2 s, then they all land at once (+1× ATK)',
      after(c) { if (c.en.hp <= 0) return; MD.combat.addEnemyStatus('frozen', 2, 0); c.sg.land = c.f.elapsed + 2; },
      tick(c) { if (c.sg.land != null && c.f.elapsed >= c.sg.land) { c.sg.land = null; if (c.en.hp > 0) MD.combat.dealEnemy(c.s.atk, 'fire', 'rocketLauncher'); } } },

    /* ================= Dan Da Dan ================= */
    evilGlare: { text: 'The Evil Eye wants to play: every fourth attack against you is turned back on its owner',
      incoming(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 4) return false; const v = c.en.atk * (c.mult || 1); MD.combat.dealEnemy(v, 'arcane', 'evilGlare'); log('👁 The Evil Eye turns ' + c.en.name + '\'s attack around (' + MD.fmt(v) + ').', 'good'); return true; } },
    turboPower: {
      text: c => ['Turbo: every basic attack in a row adds +3% damage (up to +45%); taking a hit resets it',
        'Turbo Form: every basic attack in a row adds +6% (up to +90%); taking a hit resets it',
        'Full Turbo: every basic attack in a row adds +10% (up to +150%), and getting hit only halves it'][Math.min(2, c.stage)],
      deal(c) { if (!c.opts || !c.opts.basic) return 1; const per = [0.03, 0.06, 0.1][Math.min(2, c.stage)], cap = [0.45, 0.9, 1.5][Math.min(2, c.stage)];
        const m = 1 + Math.min(cap, per * (c.sg.n || 0)); c.sg.n = (c.sg.n || 0) + 1; return m; },
      incoming(c) { c.sg.n = c.stage >= 2 ? Math.floor((c.sg.n || 0) / 2) : 0; return false; } },
    psychokinesis: { text: 'Aura hands: Momo lifts the target (stunned 1.5 s) and slams it back down (+1× ATK)',
      after(c) { if (c.en.hp <= 0) return; MD.combat.addEnemyStatus('stun', 1.5, 0); MD.combat.dealEnemy(c.s.atk, 'physical', 'psychokinesis'); } },
    mantisPunch: { text: 'Cavitation: the punch boils the water around it — the collapsing bubble hits again for half',
      castMult() { return 1.5; } },

    /* ================= Youjo Senki ================= */
    prayerOfFaith: {
      text: c => {
        const base = 'Faith: holy skills fill it (Deus Lo Vult a quarter at once). At full Faith comes the Miracle: your next skill ×' + (c.stage >= 2 ? 8 : 5) + ', a full heal, and one killing blow refused that fight. Mental pollution: the more Faith, the less mana regeneration — and now and then you pray instead of acting.';
        return ['Being X\'s Miracle. ' + base, 'Elinium Sync: Faith fills twice as fast. ' + base, 'Miracle of God: Faith fills twice as fast and the Miracle is ×8. ' + base][Math.min(2, c.stage)] + ' (Defy him instead, and you get cold, rational bonuses.)'; },
      anyCast(c) { const B = MD.beingX; if (!B || !B.active()) return 1;
        if (B.miracleReady()) { B.spendMiracle(); return c.stage >= 2 ? 8 : 5; }
        if (Math.random() < B.faith() / 100 * 0.06) { log('✝ You find yourself praying. "Deus lo vult…" The cast is wasted.', 'danger'); return 0; }
        return 1; },
      afterAny(c) { const B = MD.beingX; if (!B || !B.active()) return; const d = MD.data.abilities[c.id], el = c.info && c.info.active && c.info.active.element;
        B.gain(c.id === 'deusLoVult' ? 25 : el === 'holy' ? 5 : 0); },
      lethal(c) { if (!c.f.miracleWard) return; c.f.miracleWard = false; c.p.hp = c.s.maxHp; log('✝ The Miracle holds. Being X will want thanks for this.', 'good'); },
      stats(s) { const B = MD.beingX; if (!B) return; if (B.defied()) { s.cooldownPct += 0.08; s.xpPct += 0.2; } else if (B.active()) s.manaRegen *= 1 - 0.004 * B.faith(); } },
    deusLoVult: { text: 'God wills it: +40% for every quarter of Faith you hold — and it fills a quarter of the meter itself',
      castMult(c) { return MD.beingX && MD.beingX.active() ? 1 + 0.4 * Math.floor(MD.beingX.faith() / 25) : 1; } },

    /* ================= Gear: absorbed God items and worn Floor-100 effects ================= */
    ramirisBlessing: { text: 'Nobody really dies in the labyrinth: dying in a dungeon keeps your whole satchel' },
    lichPhylactery: { text: 'An arch-wizard\'s centuries: tiered magic costs 30% less mana, and every kill restores 10% of your mana',
      cost(id) { return MD.data.abilities[id] && MD.data.abilities[id].tier ? 0.7 : 1; },
      kill(c) { MD.resources.addMana(c.s.maxMana * 0.1); } },
    staffOfAinz: { text: 'The guild weapon summons a Primal Fire Elemental: it burns the target for 12 s (1.2× ATK per second)', after(c) { MD.combat.addEnemyStatus('burn', 12, 1.2); } },
    gateOfBabylon: { text: 'Gate of Babylon: every treasure strikes as the element the target is weakest to',
      element(c) { const aff = c.en.def.affinity || {}; let best = 'physical', v = aff.physical == null ? 1 : aff.physical; for (const k in aff) if (aff[k] > v) { v = aff[k]; best = k; } return best; } },
    avalonUtopia: { text: 'Everdistant Utopia: once per fight, the first blow that would kill you never arrives — Avalon shuts out the world',
      incoming(c) { if (c.sg.used) return false; const raw = c.en.atk * (c.mult || 1); if (raw < c.p.hp) return false; c.sg.used = true; log('✨ Avalon: the blow cannot reach you.', 'good'); return true; } },
    'eq:keelePhylactery': { text: 'Worn: Drain Touch and Death Sentence cost no mana', cost(id) { return id === 'drainTouch' || id === 'deathSentence' ? 0 : 1; } }
  };

  /* ---------------- engine ---------------- */
  const S = MD.sig = {
    SIG,
    def(id) { return SIG[id] || null; },
    text(id) { const d = SIG[id]; if (!d || !d.text) return null; return typeof d.text === 'function' ? d.text({ stage: MD.abilities.stage(id) }) : d.text; },
    /** Signatures that work right now: owned abilities whose passive works (Stands, Servants: in their slot) and worn gear. */
    list() {
      const s = MD.stats.get(); if (s._sigList) return s._sigList;
      const out = [];
      for (const k in SIG) {
        if (k.indexOf('eq:') === 0) { if (MD.equipment.equippedIn(k.slice(3))) out.push(k); continue; }
        if (!MD.state.abilities[k] || MD.abilities.merged(k)) continue;
        if (MD.data.abilities[k] && (MD.data.abilities[k].stand || MD.data.abilities[k].servant) && !MD.abilities.passiveActive(k)) continue;
        out.push(k);
      }
      Object.defineProperty(s, '_sigList', { value: out, enumerable: false, configurable: true });
      return out;
    },
    ctx(id, extra) {
      const f = rt().fight, c = Object.assign({ id, f, en: f ? f.enemy : null, s: MD.stats.get(), p: MD.state.player, st: MD.state, stage: MD.abilities.stage(id) }, extra || {});
      if (f) { f.sig = f.sig || {}; c.sg = f.sig[id] = f.sig[id] || {}; } else c.sg = {};
      return c;
    },
    each(hook, fn) { for (const id of S.list()) { const d = SIG[id]; if (d[hook]) { const r = fn(d, id); if (r === true) return true; } } return false; },

    castMult(id, info) { rt().sigLastCast = MD.state.meta.playtime; const d = SIG[id]; if (!d || !d.castMult || !rt().fight) return 1;
      const c = S.ctx(id, { info }), m = N.safe(d.castMult(c), 1); if (c.pierce) rt().sigPierce = Math.max(rt().sigPierce || 0, c.pierce); return m; },
    element(id, el) { const d = SIG[id]; return d && d.element ? (d.element(S.ctx(id)) || el) : el; },
    after(id, info, dealt) { const d = SIG[id]; if (d && d.after && rt().fight) d.after(S.ctx(id, { info, dealt })); },
    /** Every cast: multipliers from owned rules that watch all casts (Being X's Miracle, the forced prayer). */
    anyCast(id, info) { let m = 1; if (rt().fight) S.each('anyCast', (d, k) => { m *= N.safe(d.anyCast(S.ctx(k, { info, castId: id })), 1); }); return m; },
    afterAny(id, info, dealt) { if (rt().fight) S.each('afterAny', (d, k) => { const c = S.ctx(k, { info, dealt }); c.id = id; c.owner = k; d.afterAny(c); }); },
    hold(id) { const d = SIG[id]; return !!(d && d.hold && rt().fight && d.hold(S.ctx(id))); },
    start() { if (rt().fight) S.each('start', (d, id) => { d.start(S.ctx(id)); }); },
    incoming(label, mult) { if (!rt().fight) return false; return S.each('incoming', (d, id) => d.incoming(S.ctx(id, { label, mult })) === true); },
    taken(label) { let m = 1; if (rt().fight) S.each('taken', (d, id) => { m *= N.safe(d.taken(S.ctx(id, { label })), 1); }); return m; },
    /** Mana cost multiplier for an ability (Phylactery of the Arch-Wizard, Keele's Phylactery worn). Cheap: no stats needed. */
    costMult(id) { let m = 1; for (const k in SIG) { const d = SIG[k]; if (!d.cost) continue;
      if (k.indexOf('eq:') === 0 ? MD.equipment.equippedIn(k.slice(3)) : MD.state.abilities[k] && !MD.abilities.merged(k)) m *= d.cost(id, k.indexOf('eq:') === 0 ? 0 : MD.abilities.stage(k)); } return m; },
    lethal() { const p = MD.state.player; S.each('lethal', (d, id) => { if (p.hp > 0) return true; d.lethal(S.ctx(id)); return p.hp > 0; }); },
    defeat() { if (!rt().fight) return false; return S.each('defeat', (d, id) => d.defeat(S.ctx(id)) === true); },
    kill() { if (rt().fight) S.each('kill', (d, id) => { d.kill(S.ctx(id)); }); },
    charge() { const en = rt().fight && rt().fight.enemy; if (!en) return false; if (en.noCharge) return true; return S.each('charge', (d, id) => d.charge(S.ctx(id)) === true); },
    tick(dt) { if (rt().fight) S.each('tick', (d, id) => { d.tick(S.ctx(id), dt); }); },
    deal(opts) { let m = 1; if (rt().fight) S.each('deal', (d, id) => { m *= N.safe(d.deal(S.ctx(id, { opts })), 1); }); return m; },
    regen() { let m = 1; if (rt().fight) S.each('regen', (d, id) => { m *= N.safe(d.regen(S.ctx(id)), 1); }); return m; },
    /** Called by stats.js with the stats under construction (no fight context needed). */
    stats(s) {
      for (const k in SIG) { const d = SIG[k]; if (!d.stats || !MD.state.abilities[k] || MD.abilities.merged(k)) continue;
        if (MD.data.abilities[k] && (MD.data.abilities[k].stand || MD.data.abilities[k].servant) && !MD.abilities.passiveActive(k)) continue;
        d.stats(s, { id: k, stage: MD.abilities.stage(k) }); }
    },
    owned(id) { return !!MD.state.abilities[id]; }
  };
})(window.MD);

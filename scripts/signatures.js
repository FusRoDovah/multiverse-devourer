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
     taken(c)     → number    multiplier on damage you take (c.label, c.mult = the attack's power)
     dodge(c)                 you dodged an attack
     anyCast / afterAny       every cast of any skill (c.castId / c.id = the skill cast)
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

    /* ================= Phase 4 (v1.102.0): Gachiakuta → The Space Between, secret realms, absorbed God items ================= */
    // ---- Gachiakuta
    neurotoxinClaws: { text: 'Neurotoxin: each strike adds a dose; the third locks the target\'s nerves — stunned 2 s, doses spent',
      after(c) { if (c.en.hp <= 0) return; c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n >= 3) { c.sg.n = 0; MD.combat.addEnemyStatus('stun', 2, 0); log('🧪 The neurotoxin locks ' + c.en.name + '\'s nerves.', 'good'); } } },
    umbreaker: { text: 'Open, then close: for 4 s the open umbrella catches the next blow whole — the next Umbreaker swing returns it twice over',
      after(c) { if (c.sg.stored) { const v = c.sg.stored * 2; c.sg.stored = 0; if (c.en.hp > 0) { MD.combat.dealEnemy(v, 'physical', 'umbreaker'); log('☂ Umbreaker closes and returns ' + MD.fmt(v) + '.', 'crit'); } } c.sg.open = c.f.elapsed + 4; },
      incoming(c) { if (c.sg.open == null || c.f.elapsed > c.sg.open) return false; c.sg.open = null; c.sg.stored = (c.sg.stored || 0) + c.en.atk * (c.mult || 1); log('☂ The umbrella opens — nothing gets through.', 'good'); return true; } },
    giveLife: {
      text: c => ['Give Life: every cast wakes one more piece of junk that fights on its own (0.5× ATK every 3 s, up to 5 at once)',
        'Awakened: up to 8 pieces of junk, each striking for 0.75× ATK', 'Everything Was Loved: up to 12 pieces, each striking for 1× ATK — and none of them can be thrown away again'][Math.min(2, c.stage)],
      after(c) { const cap = [5, 8, 12][Math.min(2, c.stage)]; c.sg.junk = Math.min(cap, (c.sg.junk || 0) + 1); },
      tick(c, dt) { if (!c.sg.junk) return; c.sg.t = (c.sg.t || 0) + dt; if (c.sg.t < 3) return; c.sg.t -= 3; MD.combat.dealEnemy(c.s.atk * c.sg.junk * [0.5, 0.75, 1][Math.min(2, c.stage)], 'arcane', 'giveLife'); } },
    tokushin: { text: 'Spun: while the thread binds the target (6 s), each of its attacks has a 30% chance to tangle and never land',
      after(c) { c.sg.until = c.f.elapsed + 6; },
      incoming(c) { if (!(c.sg.until > c.f.elapsed) || Math.random() >= 0.3) return false; log('🧵 ' + c.en.name + ' tangles in the thread.', 'good'); return true; } },
    vitalInstrument: { text: 'Reduce, Reuse, Recycle: whenever a skill ends its cooldown unused for 10 s, its next cast is recycled — +40% damage',
      anyCast(c) { const last = c.sg.last && c.sg.last[c.castId]; (c.sg.last = c.sg.last || {})[c.castId] = c.f.elapsed; return last == null || c.f.elapsed - last >= 10 + ((MD.data.abilities[c.castId] || {}).active || {}).cooldown ? 1.4 : 1; } },
    // ---- The Eminence in Shadow
    bloodQueen: { text: 'The Queen rises: the first time you fall below 25% HP in a fight, you dissolve into bats — untouchable for 2 s, and you heal 30%',
      tick(c) { if (c.sg.used || hpFrac(c) >= 0.25) return; c.sg.used = true; c.sg.bats = c.f.elapsed + 2; MD.combat.healPlayer(c.s.maxHp * 0.3); log('🦇 The Blood Queen scatters into bats.', 'good'); },
      incoming(c) { return c.sg.bats > c.f.elapsed; } },
    roundsBlade: { text: 'Clarent Blood Arthur: rebellion against the king — against bosses it strikes 60% harder',
      castMult(c) { return c.en.boss ? 1.6 : 1; } },
    recoveryAtomic: { text: 'Side effect: the light also undoes curses — it clears your debuffs (each one heals 5% more) and lifts the Curse of the Abyss strain',
      after(c) { const bad = ['exhausted', 'fear', 'swallowed', 'curseMark', 'poison', 'burn', 'bleed', 'blind', 'slow', 'weaken'], ps = rt().playerStatuses; let n = 0;
        for (let i = ps.length - 1; i >= 0; i--) if (bad.includes(ps[i].id)) { ps.splice(i, 1); n++; }
        if (n) MD.combat.healPlayer(c.s.maxHp * 0.05 * n);
        const A = c.st.abyss; if (A && A.until > Date.now()) { A.until = 0; A.level = 0; log('✨ The blue-violet light lifts the Curse of the Abyss.', 'good'); MD.stats.invalidate(); } } },
    iAmAtomic: {
      text: c => ['Dramatic timing: auto-cast waits for the moment — the target below 25% HP or charging — and then deals double',
        'All-Range: as I Am Atomic, and every critical hit you landed this fight adds +10% (up to +100%) — it was a cool fight'][Math.min(1, c.stage)],
      hold(c) { return !(enFrac(c.en) < 0.25 || c.en.charging) && c.f.elapsed < 40; },
      castMult(c) { const drama = enFrac(c.en) < 0.25 || c.en.charging ? 2 : 1; return drama * (c.stage >= 1 ? 1 + Math.min(1, 0.1 * (c.sg.crits || 0)) : 1); },
      deal(c) { if (c.opts && c.opts.crit && c.opts.source !== 'ally') c.sg.crits = (c.sg.crits || 0) + 1; return 1; } },
    mundaneMann: { text: 'Nobody suspects a thing: for the first 2 s of each fight the enemy does not even notice you, and your first basic attack is an ambush',
      start(c) { MD.combat.addPlayerStatus('ambush', 8); c.sg.until = 2; },
      incoming(c) { return c.f.elapsed < (c.sg.until || 0); } },
    sevenShadows: { text: 'Shadow Garden: one of the Seven Shadows is always nearby — each fight Alpha (+25% damage), Beta (records it: +50% XP), Gamma (+50% Essence), Delta (strikes 3× ATK every 4 s), Epsilon (blocks the first blow), Zeta (the target starts weakened) or Eta (heals 2%/s)',
      start(c) { const k = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta'][Math.floor(Math.random() * 7)]; c.sg.who = k;
        if (k === 'beta') c.en.rewardMult *= 1.25; if (k === 'gamma') c.en.rewardMult *= 1.25; if (k === 'zeta') MD.combat.addEnemyStatus('weaken', 12, 0);
        log('🌑 ' + k[0].toUpperCase() + k.slice(1) + ' of the Seven Shadows is here.', 'good'); },
      deal(c) { return c.sg.who === 'alpha' && c.opts && c.opts.source !== 'ally' ? 1.25 : 1; },
      incoming(c) { if (c.sg.who !== 'epsilon' || c.sg.used) return false; c.sg.used = true; log('🌑 Epsilon\'s slime blocks the blow.', 'good'); return true; },
      tick(c, dt) { if (c.sg.who === 'eta') MD.combat.healPlayer(c.s.maxHp * 0.02 * dt);
        if (c.sg.who === 'delta') { c.sg.t = (c.sg.t || 0) + dt; if (c.sg.t >= 4) { c.sg.t -= 4; MD.combat.dealEnemy(c.s.atk * 3, 'physical', 'sevenShadows'); } } } },
    slimeBodysuit: { text: 'Liquid armour: the slime hardens where the blow lands — every hit taken is 4% weaker than the one before (up to −40%), for the fight',
      taken(c) { const n = c.sg.n || 0; c.sg.n = Math.min(10, n + 1); return 1 - 0.04 * n; } },
    // ---- Solo Leveling
    igrisSword: { text: 'The Blood-Red Commander: with Igris kneeling in your Shadow Army, the combo is his — seven cuts instead of five',
      castMult() { return MD.shadows.named().includes('igris') ? 1.4 : 1; } },
    daggerRush: {
      text: c => ['Quick hands: each throw takes 1 s off every other skill\'s cooldown',
        'Mutilation: every cut leaves the target 1% more open to everything (up to +30% damage taken) this fight',
        'Monarch\'s Domain: while its domain lasts (8 s), your Shadow Army strikes twice as often — and every cut still opens the target'][Math.min(2, c.stage)],
      after(c) { if (c.stage === 0) { const cd = rt().cooldowns; for (const k in cd) if (k !== c.id) cd[k] = Math.max(0, cd[k] - 1); }
        else c.sg.open = Math.min(30, (c.sg.open || 0) + ((c.info && c.info.active && c.info.active.hits) || 8));
        if (c.stage >= 2) c.sg.dom = c.f.elapsed + 8; },
      deal(c) { return c.stage >= 1 && c.sg.open ? 1 + c.sg.open / 100 : 1; },
      tick(c, dt) { if (c.stage >= 2 && c.sg.dom > c.f.elapsed) for (const k in MD.shadows.cds) MD.shadows.cds[k] -= dt; } },
    rulersAuthority: { text: 'Pull it all in: the next victory after a cast gives +30% loot (Essence and XP)',
      after() { rt().sigRuler = true; }, start(c) { if (rt().sigRuler) { rt().sigRuler = false; c.en.rewardMult *= 1.3; } } },
    shadowExchange: { text: 'Exchange: for 4 s the attack aimed at you hits a shadow soldier instead — and it hits back (1× ATK, +5% per soldier you command)',
      after(c) { c.sg.until = c.f.elapsed + 4; },
      incoming(c) { if (!(c.sg.until > c.f.elapsed)) return false; c.sg.until = 0; const v = c.s.atk * (1 + 0.05 * MD.shadows.soldiers()); MD.combat.dealEnemy(v, 'arcane', 'shadowExchange'); log('🌑 A shadow takes the blow — and answers (' + MD.fmt(v) + ').', 'good'); return true; } },
    monarchOfShadows: { text: 'The Shadow Monarch: your army\'s room doubles, Arise works on bosses and in every realm (not the Tower), and Bellion, the Grand Marshal, kneels to you' },
    avarice: { text: 'Avarice: every hit you deal has a 4% chance to steal something — Essence equal to 2% of the target\'s reward',
      deal(c) { if (c.opts && c.opts.source !== 'ally' && Math.random() < 0.04) { MD.resources.add('essence', (c.en.def.essence || 0) * (c.f.zoneMult || 1) * 0.02, 'combat'); } return 1; } },
    // ---- Delicious in Dungeon
    shapeshift: { text: 'Which one is real?: while the target is blinded, half of its attacks hit the copy it was sure was you — and hurt itself',
      incoming(c) { if (!has(c.en.statuses, 'blind') || Math.random() >= 0.5) return false; const v = c.en.atk * (c.mult || 1); MD.combat.dealEnemy(v, 'physical', 'shapeshift'); log('🪞 ' + c.en.name + ' attacks the wrong one — itself.', 'good'); return true; } },
    redDragonFlame: {
      text: c => ['Cooked: an enemy that dies burning is a meal — you heal 10% and the next fight opens with +10% ATK',
        'Well Done: as Cooked, healing 15% and +15% ATK next fight', 'Chimera Falin\'s Breath: as Well Done, and Falin\'s gentleness — the flame heals you for 5% of what it deals'][Math.min(2, c.stage)],
      kill(c) { if (!has(c.en.statuses, 'burn')) return; MD.combat.healPlayer(c.s.maxHp * (c.stage ? 0.15 : 0.1)); rt().sigMeal = c.stage ? 0.15 : 0.1; },
      start(c) { if (rt().sigMeal) { c.sg.meal = rt().sigMeal; rt().sigMeal = 0; } },
      deal(c) { return c.sg.meal ? 1 + c.sg.meal : 1; },
      after(c) { if (c.stage >= 2 && c.dealt > 0) MD.combat.healPlayer(c.dealt * 0.05); } },
    ancientMagic: { text: 'Forbidden revival: if you fall within 10 s of casting it, Marcille brings you back at 40% HP — once a fight, and the resurrected body is weaker (−10% max HP for the fight)',
      after(c) { c.sg.at = c.f.elapsed; },
      lethal(c) { if (c.sg.used || c.sg.at == null || c.f.elapsed - c.sg.at > 10) return; c.sg.used = true; c.p.hp = c.s.maxHp * 0.4; log('🦴 Ancient magic: bones, blood and a little dragon meat. You live.', 'good'); } },
    devourDemon: { text: 'Eat the desire: every bite takes 15% of the target\'s ATK for the fight, and each bite you take makes you 5% stronger in it',
      after(c) { if (c.en.hp <= 0) return; c.en.atk *= 0.85; c.sg.n = (c.sg.n || 0) + 1; },
      deal(c) { return 1 + 0.05 * (c.sg.n || 0); } },
    golemFarm: { text: 'Harvest: every 10th victory the golems\' vegetables are ripe — a free meal: full heal at the start of the next fight and +15% damage in it',
      kill() { rt().sigHarvest = (rt().sigHarvest || 0) + 1; },
      start(c) { if ((rt().sigHarvest || 0) >= 10) { rt().sigHarvest = 0; c.sg.ripe = true; c.p.hp = c.s.maxHp; log('🥬 The golem vegetables are ripe. Senshi cooks.', 'good'); } },
      deal(c) { return c.sg.ripe ? 1.15 : 1; } },
    kensukeBite: { text: 'It bites: whenever something hits you, Kensuke bites back from the hilt (0.5× ATK) and drinks a little (heal 1%)',
      taken(c) { if (c.en.hp > 0) { MD.combat.dealEnemy(c.s.atk * 0.5, 'physical', 'kensukeBite'); MD.combat.healPlayer(c.s.maxHp * 0.01); } return 1; } },
    // ---- Jujutsu Kaisen
    curseManipulation: { text: 'Curse stock: every victory swallows a curse (up to 20); the next boss fight opens by releasing them all — 0.5× ATK each',
      kill(c) { if (!c.en.boss) rt().sigCurses = Math.min(20, (rt().sigCurses || 0) + 1); },
      start(c) { const n = rt().sigCurses || 0; if (!c.en.boss || !n) return; rt().sigCurses = 0; MD.combat.dealEnemy(c.s.atk * 0.5 * n, 'arcane', 'curseManipulation'); log('👁 ' + n + ' curses pour out at ' + c.en.name + '.', 'good'); } },
    boogieWoogie: { text: 'Feint: half of the claps are fakes — the enemy flinches anyway, and the clap costs no cooldown',
      after(c) { if (Math.random() < 0.5) { rt().cooldowns[c.id] = 0; log('👏 A fake clap. It worked anyway.', 'good'); } } },
    selfEmbodiment: { text: 'Idle Transfiguration: you reshape the target\'s soul — its max HP shrinks 10% per cast (bosses 4%)',
      after(c) { if (c.en.hp <= 0) return; const f = c.en.boss ? 0.96 : 0.9; c.en.maxHp *= f; c.en.hp = Math.min(c.en.hp, c.en.maxHp); } },
    blackFlash: {
      text: c => ['Sparks: a Black Flash within 10 s of the last hits 50% harder, stacking (up to ×3)',
        'The Zone: within 15 s of the last, each Black Flash hits 75% harder, stacking (up to ×4)'][Math.min(1, c.stage)],
      castMult(c) { const w = c.stage ? 15 : 10, per = c.stage ? 0.75 : 0.5, cap = c.stage ? 4 : 3;
        c.sg.n = c.sg.last != null && c.f.elapsed - c.sg.last <= w ? (c.sg.n || 0) + 1 : 0; c.sg.last = c.f.elapsed; return Math.min(cap, 1 + per * c.sg.n); } },
    malevolentShrine: { text: 'Cleave adapts: every one of its 12 slashes also cuts 1% of the target\'s max HP (bosses 0.25%)',
      after(c) { if (c.en.hp > 0) MD.combat.dealEnemy(c.en.maxHp * (c.en.boss ? 0.0025 : 0.01) * 12, 'arcane', 'malevolentShrine'); } },
    chimeraGarden: { text: 'Ten Shadows: while the domain stands, your shadows and pups strike 60% harder',
      deal(c) { return c.opts && c.opts.source === 'ally' && MD.jujutsu.playerDomain() ? 1.6 : 1; } },
    limitless: {
      text: c => ['Infinity: any attack weaker than 6% of your max HP never arrives',
        'Blue: Infinity, and the pull drags the target into your next basic attack — a guaranteed critical',
        'Red: as Blue; Red blows the target away — its charged attack is cancelled, and it is stunned',
        'Hollow Purple: as Red; the imaginary mass erases 8% of the target\'s max HP outright (bosses 2%)',
        'Unlimited Void: as Hollow Purple; inside the domain the target receives infinite information — it cannot act for 6 s and cannot open a domain of its own'][Math.min(4, c.stage)],
      incoming(c) { const raw = c.en.atk * (c.mult || 1); if (raw >= c.s.maxHp * 0.06) return false; c.sg.inf = (c.sg.inf || 0) + 1; if (c.sg.inf === 1) log('∞ Infinity: the attack never arrives.', 'good'); return true; },
      after(c) { if (c.stage >= 1) c.sg.pull = true;
        if (c.stage >= 2) { interrupt(c.en, '🔴 Red'); MD.combat.addEnemyStatus('stun', 1, 0); }
        if (c.stage >= 3 && c.en.hp > 0) MD.combat.dealEnemy(c.en.maxHp * (c.en.boss ? 0.02 : 0.08), 'arcane', 'limitless');
        if (c.stage >= 4) { MD.combat.addEnemyStatus('frozen', 6, 0); c.en.statuses = c.en.statuses.filter(x => x.id !== 'domain'); } },
      deal(c) { if (!c.sg.pull || !c.opts || !c.opts.basic) return 1; c.sg.pull = false; return c.opts.crit ? 1 : c.s.critMult; } },
    prisonSeal: { text: 'Gate Open: once a fight, when a boss falls below half HP, the Prison Realm closes over it — sealed (frozen) for 6 s',
      tick(c) { if (c.sg.used || !c.en.boss || enFrac(c.en) >= 0.5) return; c.sg.used = true; MD.combat.addEnemyStatus('frozen', 6, 0); log('⬛ Gate open. The Prison Realm seals ' + c.en.name + '.', 'good'); } },
    // ---- Mashle
    swordMagic: { text: 'A sky full of swords: the swords that miss stay in the ground — each cast leaves 2, and the next cast fires them all too (0.4× ATK each, up to 12)',
      after(c) { const n = c.sg.n || 0; if (n && c.en.hp > 0) MD.combat.dealEnemy(c.s.atk * 0.4 * n, 'physical', 'swordMagic'); c.sg.n = Math.min(12, n + 2); } },
    headmasterApproval: { text: 'Interesting!: every victory in a row adds +2% damage (up to +30%); losing a fight starts over',
      kill() { rt().sigStreak = Math.min(15, (rt().sigStreak || 0) + 1); }, defeat() { rt().sigStreak = 0; return false; },
      deal(c) { return 1 + 0.02 * (rt().sigStreak || 0); } },
    muscleSprint: { text: 'Leg day: every attack you dodge adds +25% to your next basic attack (stacks up to 4)',
      dodge(c) { c.sg.n = Math.min(4, (c.sg.n || 0) + 1); },
      deal(c) { if (!c.opts || !c.opts.basic || !c.sg.n) return 1; const m = 1 + 0.25 * c.sg.n; c.sg.n = 0; return m; } },
    justAPunch: {
      text: c => ['It was just a punch: against a charging target it knocks the charge right back into it — the attack is cancelled and the punch hits 50% harder',
        'Full Power: as before, and the cancelled attack\'s own power is added to the punch', 'Divine Visionary: as Full Power, and the punch cannot be blocked by barriers'][Math.min(2, c.stage)],
      castMult(c) { if (c.stage >= 2 && c.en.barrierUp) { c.en.barrierUp = false; log('💪 It was just a punch. The barrier is gone.', 'crit'); }
        if (!c.en.charging || c.en.def.traits.unstoppable) return 1; const ch = c.en.charging; c.en.charging = null; c.en.timer = 0;
        log('💪 Mash punches ' + c.en.name + '\'s ' + ch.name + ' back.', 'crit'); return c.stage >= 1 ? 1.5 + (ch.mult || 1) * 0.2 : 1.5; } },
    muscleFlight: { text: 'Jump: charged attacks are thrown at where you were — you take 40% less from them',
      taken(c) { return (c.mult || 1) > 1.5 ? 0.6 : 1; } },
    dailyTraining: { text: 'Daily training: every 1,000 basic attacks you have ever landed add +1% basic attack damage (up to +50%)',
      deal(c) { if (!c.opts || !c.opts.basic) return 1; return 1 + Math.min(0.5, Math.floor((c.st.stats.basicHits || 0) / 1000) / 100); } },
    // ---- Frieren
    diagolze: { text: 'Gold, forever: nobody alive can undo it — Diagolze\'s armour break and slow last the whole fight',
      after(c) { for (const x of c.en.statuses) if (x.id === 'armorBreak' || x.id === 'slow') { x.t = 9999; x.max = 9999; } } },
    scalesOfObedience: { text: 'The scales: if your max mana outweighs the target (×20 of it against its current HP), it obeys — a non-boss kills itself, a boss kneels (stunned 4 s); if not, the scales stun you 1 s',
      after(c) { if (c.en.hp <= 0) return; if (c.s.maxMana * 20 > c.en.hp) { if (c.en.boss) MD.combat.addEnemyStatus('stun', 4, 0); else kill(c.en, '⚖ "Kill yourself." ' + c.en.name + ' obeys.'); }
        else { MD.combat.addPlayerStatus('fear', 1); log('⚖ The scales tip the wrong way.', 'danger'); } } },
    manaRelease: {
      text: c => ['A thousand years of concealment: the first release of each fight deals double and leaves the target weakened 10 s — it misjudged you',
        'Frieren the Slayer: as before, and three times as hard against anything it misjudged twice (bosses)'][Math.min(1, c.stage)],
      castMult(c) { if (c.sg.done) return 1; c.sg.done = true; MD.combat.addEnemyStatus('weaken', 10, 0); return c.stage >= 1 && c.en.boss ? 3 : 2; } },
    manaConcealment: { text: 'Concealment: until you cast your first skill in a fight, you deal 40% more and take 20% less',
      anyCast(c) { c.sg.shown = true; return 1; }, deal(c) { return c.sg.shown ? 1 : 1.4; }, taken(c) { return c.sg.shown ? 1 : 0.8; } },
    // ---- Saiki K.
    deduction: { text: 'I knew it: against an enemy you have fully analysed, your first hit each fight is a critical that hits twice as hard',
      deal(c) { if (c.sg.done || !c.opts || c.opts.source === 'ally') return 1; c.sg.done = true; return MD.sage.analysis(c.en.id) >= 100 ? (c.opts.crit ? 2 : c.s.critMult * 2) : 1; } },
    geniusInventions: { text: 'Kusuke\'s invention of the day: each fight brings a random gadget — +30% damage, a shield that blocks one blow, or a regenerator (1%/s)',
      start(c) { c.sg.g = Math.floor(Math.random() * 3); },
      deal(c) { return c.sg.g === 0 ? 1.3 : 1; },
      incoming(c) { if (c.sg.g !== 1 || c.sg.used) return false; c.sg.used = true; log('🔧 Kusuke\'s barrier gadget holds. It explodes afterwards.', 'good'); return true; },
      tick(c, dt) { if (c.sg.g === 2) MD.combat.healPlayer(c.s.maxHp * 0.01 * dt); } },
    teleportation: {
      text: c => ['Blink: you reappear behind the target — your next skill within 4 s hits 40% harder',
        'Apportation: as Blink, and the target\'s weapon is now a stick of celery — it stays disarmed for the fight'][Math.min(1, c.stage)],
      after(c) { c.sg.behind = c.f.elapsed + 4; if (c.stage >= 1) for (const x of c.en.statuses) if (x.id === 'disarmed') { x.t = 9999; x.max = 9999; } },
      deal(c) { if (!(c.sg.behind > c.f.elapsed) || !c.opts || c.opts.basic || c.opts.source === 'ally' || c.opts.source === 'teleportation') return 1; c.sg.behind = 0; return 1.4; } },
    psychokinesisFull: {
      text: c => ['No Limiters: the more people are paying attention, the more he holds back — damage ×2 at no attention, down to ×1 at full attention',
        'Time Reversal: as No Limiters; once a fight, if you would die, time rewinds 5 s — your HP is what it was then'][Math.min(1, c.stage)],
      castMult() { return 2 - Math.min(1, MD.saiki.attention() / 100); },
      tick(c) { if (c.stage < 1) return; const h = c.sg.h || (c.sg.h = []); h.push([c.f.elapsed, c.p.hp]); while (h.length && c.f.elapsed - h[0][0] > 5) h.shift(); },
      lethal(c) { if (c.stage < 1 || c.sg.used || !c.sg.h || !c.sg.h.length) return; c.sg.used = true; c.p.hp = Math.max(1, c.sg.h[0][1]); log('⏪ Saiki rewinds the last five seconds. Nobody notices. Good.', 'good'); } },
    astralProjection: { text: 'Out of body: for the first 3 s of each fight your body is empty — attacks pass through it, and your spirit hits 30% harder',
      incoming(c) { return c.f.elapsed < 3; }, deal(c) { return c.f.elapsed < 3 ? 1.3 : 1; } },
    stoneGaze: { text: 'Without the glasses: each of your hits has a 2% chance to turn the target to stone — a non-boss crumbles, a boss is frozen 2 s',
      deal(c) { if (!c.opts || c.opts.source === 'ally' || Math.random() >= 0.02 || c.sg.stone > c.f.elapsed) return 1; c.sg.stone = c.f.elapsed + 3;
        if (c.en.boss) MD.combat.addEnemyStatus('frozen', 2, 0); else { kill(c.en, '🪨 ' + c.en.name + ' meets your eyes and turns to stone.'); } return 1; } },
    // ---- Made in Abyss
    thousandMenPinion: { text: 'The strength of a thousand men: basic attacks against anything with more max HP than you hit 50% harder',
      deal(c) { return c.opts && c.opts.basic && c.en.maxHp > c.s.maxHp ? 1.5 : 1; } },
    gangway: { text: 'Ascend to the Morning Star: the beam cuts through every target and leaves the floor untouched — the next two fights open with 20% of its damage',
      after(c) { if (c.dealt > 0) rt().sigGangway = { v: c.dealt * 0.2, n: 2 }; },
      start(c) { const g = rt().sigGangway; if (!g || !g.n) return; g.n--; MD.combat.dealEnemy(g.v, 'holy', 'gangway'); log('✴ The Morning Star\'s light is still travelling.', 'good'); } },
    abyssBlessing: {
      text: c => ['Red Whistle: the Curse of the Abyss strain is halved',
        'Blue Whistle: strain −60%', 'Moon Whistle: strain −70%; in the realm of the Abyss, each layer below you adds +3% damage',
        'Black Whistle: strain −80%; each layer below you adds +5% damage in the realm',
        'White Whistle: immune to the strain; each layer adds +8% damage in the realm, and once a fight your White Whistle saves you from a killing blow (the Cradle of Desire answers)'][Math.min(4, c.stage)],
      deal(c) { if (c.stage < 2) return 1; const d = MD.abyss.depth(); return 1 + d * [0, 0, 0.03, 0.05, 0.08][Math.min(4, c.stage)]; },
      lethal(c) { if (c.stage < 4 || c.sg.used) return; c.sg.used = true; c.p.hp = c.s.maxHp * 0.5; log('🔔 Your White Whistle rings. Only you do not hear it.', 'good'); } },
    incinerator: {
      text: c => ['Nanachi keeps watch: while you are passed out after firing it, nothing gets to you',
        'Full Output: as before, and when you wake up you are fully rested (+50% HP)'][Math.min(1, c.stage)],
      after(c) { c.sg.out = c.f.elapsed + (c.stage ? 6 : 8); c.sg.wake = true; },
      incoming(c) { return c.sg.out > c.f.elapsed; },
      tick(c) { if (c.stage >= 1 && c.sg.wake && c.f.elapsed >= c.sg.out) { c.sg.wake = false; MD.combat.healPlayer(c.s.maxHp * 0.5); log('🐰 "Naa. You\'re awake." Nanachi has been keeping watch.', 'good'); } } },
    blazeReapSkill: { text: 'Everlasting gunpowder: every fifth basic attack explodes for an extra 3× ATK',
      deal(c) { if (!c.opts || !c.opts.basic) return 1; c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 5 === 0 && c.en.hp > 0) { MD.combat.dealEnemy(c.s.atk * 3, 'fire', 'blazeReapSkill'); log('⛏ Blaze Reap explodes.', 'crit'); } return 1; } },
    // ---- Isekai Quartet
    demiurgeCommand: { text: '"Kneel.": the skill you cast next against the kneeling target hits 50% harder',
      after(c) { c.sg.kneel = true; }, deal(c) { if (!c.sg.kneel || !c.opts || c.opts.basic || c.opts.source === 'ally' || c.opts.source === 'demiurgeCommand') return 1; c.sg.kneel = false; return 1.5; } },
    cavalryCharge: { text: 'Headbands: each charge grabs one — +6% damage for the rest of the fight per headband (up to 5)',
      after(c) { c.sg.n = Math.min(5, (c.sg.n || 0) + 1); }, deal(c) { return 1 + 0.06 * (c.sg.n || 0); } },
    sixElements: { text: 'Class is in session: the six strikes are fire, water, wind, earth, light and darkness — whatever the target is weak to counts double',
      castMult(c) { const aff = c.en.def.affinity || {}, els = ['fire', 'water', 'lightning', 'physical', 'holy', 'arcane']; let sum = 0;
        for (const e of els) { const a = aff[e] == null ? 1 : aff[e]; sum += a > 1 ? a * 2 : a; } const base = aff.arcane == null ? 1 : aff.arcane; return sum / 6 / Math.max(0.25, base); } },
    godBlow: {
      text: c => ['A goddess\'s anger: three times as hard against undead and spirits',
        'God Requiem: as God Blow, and the song heals you 20%', 'Sacred Turn Undead: as God Requiem; an undead or spirit target below half HP is purified outright'][Math.min(2, c.stage)],
      castMult(c) { return isUndead(c.en) || c.en.def.kind === 'spirit' ? 3 : 1; },
      after(c) { if (c.stage >= 1) MD.combat.healPlayer(c.s.maxHp * 0.2);
        if (c.stage >= 2 && (isUndead(c.en) || c.en.def.kind === 'spirit') && c.en.hp > 0 && enFrac(c.en) < 0.5 && !c.en.boss) kill(c.en, '💧 Sacred Turn Undead! ' + c.en.name + ' is purified.'); } },
    fieldDayChamp: { text: 'Win at all costs: in a boss fight, every 10 s it lasts adds +10% damage (up to +60%)',
      deal(c) { return c.en.boss ? 1 + Math.min(0.6, 0.1 * Math.floor(c.f.elapsed / 10)) : 1; } },
    // ---- Fullmetal Alchemist
    destructionArm: {
      text: c => ['Deconstruction: the target\'s armour comes apart for good — 10% less per cast for the fight, stacking',
        'Reconstruction: as Deconstruction, and what comes apart is rebuilt into spikes — +0.5× ATK per stack on every cast'][Math.min(1, c.stage)],
      after(c) { if (c.en.hp <= 0) return; c.sg.n = (c.sg.n || 0) + 1; c.en.armor *= 0.9; if (c.stage >= 1) MD.combat.dealEnemy(c.s.atk * 0.5 * c.sg.n, 'arcane', 'destructionArm'); } },
    ultimateSpear: { text: 'The Ultimate Spear cannot be blocked: against a stunned target every nail is a critical',
      castMult(c) { return has(c.en.statuses, 'stun') || has(c.en.statuses, 'frozen') ? c.s.critMult : 1; } },
    clapAlchemy: {
      text: c => ['Equivalent Exchange: once a fight, a skill with a long cooldown (10 s+) is ready again at once — paid with 10% of your current HP',
        'The Gate of Truth: twice a fight, and Truth waives the toll'][Math.min(1, c.stage)],
      afterAny(c) { const g = c.f.sig[c.owner] = c.f.sig[c.owner] || {}, uses = c.stage >= 1 ? 2 : 1; if ((g.n || 0) >= uses) return;
        const cd = rt().cooldowns[c.id]; if (!(cd >= 10)) return; g.n = (g.n || 0) + 1; rt().cooldowns[c.id] = 0;
        if (c.stage < 1) c.p.hp = Math.max(1, c.p.hp * 0.9); log('👏 Clap. ' + ((MD.data.abilities[c.id] || {}).name || 'It') + ' is ready again.', 'good'); } },
    strongArm: { text: 'Strong Arm: the stone spears stay in the ground as cover — the next blow within 5 s deals half',
      after(c) { c.sg.cover = c.f.elapsed + 5; }, taken(c) { if (!(c.sg.cover > c.f.elapsed)) return 1; c.sg.cover = 0; return 0.5; } },
    flameAlchemy: { text: 'Useless in the rain: against a Soaked or water-element target it barely sparks (×0.2) — on a clear day, +50%',
      castMult(c) { return has(c.en.statuses, 'soaked') || c.en.def.element === 'water' ? 0.2 : 1.5; } },
    alkahestry: { text: 'The Dragon\'s Pulse: while you carry a debuff, your regeneration doubles, and every 5 s the flow washes away poison and bleeding',
      regen() { return rt().playerStatuses.some(x => ['poison', 'burn', 'bleed', 'weaken', 'slow', 'curseMark'].includes(x.id)) ? 2 : 1; },
      tick(c, dt) { c.sg.t = (c.sg.t || 0) + dt; if (c.sg.t < 5) return; c.sg.t = 0; rt().playerStatuses = rt().playerStatuses.filter(x => x.id !== 'poison' && x.id !== 'bleed'); } },
    philosophersStone: { text: 'The stone pays: once a fight, your most expensive skill costs nothing and its cooldown is reset at once',
      afterAny(c) { const g = c.f.sig[c.owner] = c.f.sig[c.owner] || {}; if (g.used) return; const d = MD.data.abilities[c.id]; if (!d || !d.active || d.active.cost < 40) return;
        g.used = true; rt().cooldowns[c.id] = 0; MD.resources.addMana(d.active.cost * MD.sig.costMult(c.id)); log('🔴 The Philosopher\'s Stone pays for ' + d.name + '.', 'good'); } },
    // ---- Gintama
    sadisticBazooka: {
      text: c => ['Aimed at the vice-commander: one shot in five is fired with real feeling — triple damage', 'Full Clip: one shot in three'][Math.min(1, c.stage)],
      castMult(c) { if (Math.random() >= (c.stage ? 1 / 3 : 0.2)) return 1; log('💥 "Die, Hijikata." The enemy was just in the way.', 'crit'); return 3; } },
    nightKingFist: { text: 'Yato in the shade: +50% at night (8 pm to 6 am your time); in daylight the sun weakens it (−20%)',
      castMult() { return MD.combat.isNight() ? 1.5 : 0.8; } },
    shiroyashaSoul: {
      text: c => ['Asleep on the couch: −10% damage against ordinary enemies. Against a boss he wakes up: +40% damage, and a killing blow leaves you at 1 HP, unkillable for 3 s (once a fight)',
        'The White Demon: always awake — +40% damage against everything, and the 3 s of refusing to die come twice a fight'][Math.min(1, c.stage)],
      deal(c) { if (!c.opts || c.opts.source === 'ally') return 1; return c.en.boss || c.stage >= 1 ? 1.4 : 0.9; },
      lethal(c) { if (c.sg.until > c.f.elapsed) { c.p.hp = 1; return; } if (!c.en.boss && c.stage < 1) return; if ((c.sg.n || 0) >= (c.stage ? 2 : 1)) return;
        c.sg.n = (c.sg.n || 0) + 1; c.sg.until = c.f.elapsed + 3; c.p.hp = 1; log('🗡 The Shiroyasha refuses to fall.', 'good'); } },
    elizabethSign: { text: 'Elizabeth holds up a sign: "STOP" (stunned 2 s more), "WEAK POINT" (armour broken 8 s), "IT\'S NOT ZURA, IT\'S KATSURA" (a bomb: 3× ATK) or a blank sign',
      after(c) { if (c.en.hp <= 0) return; const r = Math.floor(Math.random() * 4);
        if (r === 0) MD.combat.addEnemyStatus('stun', 2, 0); else if (r === 1) MD.combat.addEnemyStatus('armorBreak', 8, 0); else if (r === 2) MD.combat.dealEnemy(c.s.atk * 3, 'fire', 'elizabethSign');
        log('🪧 Elizabeth\'s sign: ' + ['"STOP"', '"WEAK POINT"', '"IT\'S NOT ZURA, IT\'S KATSURA"', '(blank)'][r] + '.', 'good'); } },
    silverSoul: { text: 'Everybody shows up: after each cast, your next 3 basic attacks are joined by a friend (+1× ATK each)',
      after(c) { c.sg.friends = 3; }, deal(c) { if (!c.opts || !c.opts.basic || !c.sg.friends) return 1; c.sg.friends--; if (c.en.hp > 0) MD.combat.dealEnemy(c.s.atk, 'holy', 'silverSoul'); return 1; } },
    lakeToya: { text: 'It cuts what he means to cut: every basic attack this fight adds +1% damage (up to +30%)',
      deal(c) { if (!c.opts || c.opts.source === 'ally') return 1; const m = 1 + Math.min(0.3, 0.01 * (c.sg.n || 0)); if (c.opts.basic) c.sg.n = (c.sg.n || 0) + 1; return m; } },
    // ---- Cosmic Princess Kaguya!
    raiTraps: { text: 'The trap stays set: the next attack that reaches you within 8 s springs it (3× ATK)',
      after(c) { c.sg.until = c.f.elapsed + 8; },
      taken(c) { if (c.sg.until > c.f.elapsed) { c.sg.until = 0; if (c.en.hp > 0) { MD.combat.dealEnemy(c.s.atk * 3, 'lightning', 'raiTraps'); log('🪤 ' + c.en.name + ' steps into the trap.', 'good'); } } return 1; } },
    emperorsCrest: { text: 'The crest opens slowly: every third cast in a fight is a guaranteed critical hit that ignores all armour',
      castMult(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 3) return 1; c.pierce = 1; log('👁 The red crest opens.', 'crit'); return c.s.critMult; } },
    boostBazooka: {
      text: c => ['Teamwork: every different skill you cast since the last shot loads the bazooka, +20% damage each (up to +80%)', 'Both lanes at once: +30% each (up to +150%)'][Math.min(1, c.stage)],
      castMult(c) { const n = Object.keys(c.sg.seen || {}).length; c.sg.seen = {}; return 1 + Math.min(c.stage ? 1.5 : 0.8, n * (c.stage ? 0.3 : 0.2)); },
      afterAny(c) { if (c.id === 'boostBazooka') return; const g = c.f.sig.boostBazooka = c.f.sig.boostBazooka || {}; (g.seen = g.seen || {})[c.id] = true; } },
    eightThousandYears: { text: 'She can wait: +5% damage for every second since its last cast in this fight (up to +150%)',
      castMult(c) { const m = 1 + Math.min(1.5, 0.05 * (c.f.elapsed - (c.sg.last || 0))); c.sg.last = c.f.elapsed; return m; } },
    oneMoreSong: {
      text: c => ['Encore: every other skill you have on cooldown comes back 3 s sooner', 'The song never ends: 5 s sooner, and you heal 10% of your max HP'][Math.min(1, c.stage)],
      after(c) { const cd = rt().cooldowns; for (const k in cd) if (k !== 'oneMoreSong') cd[k] = Math.max(0, cd[k] - (c.stage ? 5 : 3)); if (c.stage) MD.combat.healPlayer(c.s.maxHp * 0.1); } },
    // ---- The Elder Scrolls (the count of the staff's pieces and the third word survive between fights)
    staffOfChaos: { text: 'Eight pieces: every cast finds one (+12% damage each). With the eighth the staff is whole and hits three times as hard; then it falls apart again',
      castMult() { const n = rt().chaosN = (rt().chaosN || 0) % 8 + 1; if (n < 8) return 1 + 0.12 * n; log('🪄 The eighth piece. The Staff of Chaos is whole.', 'crit'); return 3; } },
    necromancersMoon: { text: 'Under the moon: whatever you killed last gets up once more and strikes for you (3× ATK; a boss 6×)',
      kill(c) { rt().moonDead = { name: c.en.name, boss: c.en.boss }; },
      after(c) { const x = rt().moonDead; if (!x || c.en.hp <= 0) return; rt().moonDead = null; log('🌘 ' + x.name + ' gets up once more, on your side.', 'good'); MD.combat.dealEnemy(c.s.atk * (x.boss ? 6 : 3), 'poison', 'necromancersMoon'); } },
    icarianFlight: { text: 'The jump hits 80% harder. The landing costs you 15% of your max HP, unless the target breaks your fall for good (it never kills you)',
      castMult() { return 1.8; },
      after(c) { if (c.en.hp <= 0) return; c.p.hp = Math.max(1, c.p.hp - c.s.maxHp * 0.15); log('🪂 Nobody told you about the landing.', 'hurt'); } },
    oblivionGate: { text: 'The gate stays open for 8 s: every 2 s something comes out of it and hits for 2× ATK',
      after(c) { c.sg.until = c.f.elapsed + 8; c.sg.t = 0; },
      tick(c, dt) { if (!(c.sg.until > c.f.elapsed)) return; c.sg.t += dt; if (c.sg.t < 2) return; c.sg.t -= 2; MD.combat.dealEnemy(c.s.atk * 2, 'fire', 'oblivionGate'); log('🔥 Something steps out of the gate, looks around and joins in.', 'hit'); } },
    unrelentingForce: { text: 'Three words, one per cast: 0.7×, 1.2× and 2.2× damage. The third one throws the target (3 s stun) and cancels its charge',
      castMult() { const n = rt().thuum = (rt().thuum || 0) % 3 + 1; return [0.7, 1.2, 2.2][n - 1]; },
      after(c) { if (rt().thuum !== 3 || c.en.hp <= 0 || c.en.def.traits.unstoppable) return; interrupt(c.en, '🗣 The third word'); MD.combat.addEnemyStatus('stun', 3, 0); log('🗣 The third word. ' + c.en.name + ' learns to fly.', 'crit'); } },
    stealthArcher: {
      text: c => ['Unseen: your first arrow of every fight hits three times as hard', 'You were going to be a mage: the first arrow of a fight hits four times as hard, and every other skill you cast since the last arrow adds 15% (up to +75%)'][Math.min(1, c.stage)],
      castMult(c) { const first = !c.sg.shot; c.sg.shot = true; let m = first ? (c.stage ? 4 : 3) : 1; if (c.stage) { m *= 1 + Math.min(0.75, 0.15 * (c.sg.spells || 0)); c.sg.spells = 0; } if (first) log('🏹 Nobody has seen you.', 'good'); return m; },
      afterAny(c) { if (c.stage && c.id !== 'stealthArcher') c.sg.spells = (c.sg.spells || 0) + 1; } },
    emptySoul: { text: 'There is nobody in there to kill: after a defeat you are back on your feet at once' },
    refusal: { text: 'No: for the rest of the fight the target has no barrier, no charged attacks and no rage, and each of them that it had makes this hit 25% harder (once a fight; the unstoppable disagree)',
      castMult(c) { const en = c.en, t = en.def.traits; if (t.unstoppable || c.sg.said) return 1; c.sg.said = true; let n = 0;
        if (en.barrierUp) { n++; en.barrierUp = false; }
        if (t.charge && !en.noCharge) { n++; en.noCharge = true; en.charging = null; }
        if (t.enrage) { n++; en.enraged = false; en.def = Object.assign({}, en.def, { traits: Object.assign({}, t, { enrage: { below: -1, atkMult: 1, speedMult: 1 } }) }); }
        if (n) log('🗿 You disagree with ' + en.name + '. ' + ['', 'One thing', 'Two things', 'Three things'][n] + ' about it simply stop' + (n === 1 ? 's' : '') + '.', 'crit'); return 1 + 0.25 * n; } },
    wabbajack: { text: 'Nobody knows. One of eight things happens. So far there has been a piano, a cheese, a twin, a promotion, an apology, perfect health, a swap, and something in another cupboard',
      castMult(c) { return MD.tes.wabbajack(c); } },
    elderScroll: { text: c => ['Read it in a dungeon: you see the rooms of the next three floors before you get there. While it is open you cannot make out names or odds (Dungeons tab: open or roll it up)', 'Read it with open eyes: you see the next three floors, names and odds included, and you choose one of Tamriel\'s six house rules whose bad half does not count for you'][Math.min(1, c.stage)] },
    // ---- The Rising of the Shield Hero
    soulEaterShield: { text: 'It eats: every blow you take restores mana equal to 3% of its power',
      taken(c) { MD.resources.addMana(c.en.atk * (c.mult || 1) * 0.03); return 1; } },
    circleDance: { text: 'Zero Order: if the last dance is still in the air (within 10 s), the circle cuts twice more (+33%)',
      castMult(c) { const m = c.sg.last != null && c.f.elapsed - c.sg.last <= 10 ? 4 / 3 : 1; c.sg.last = c.f.elapsed; return m; } },
    filolialKick: {
      text: c => ['Queen of the filolials: after a kick, your next basic attack comes at once', 'Haikuikku: as before, and the kick lands twice — the second one free'][Math.min(1, c.stage)],
      after(c) { rt().pTimer = c.s.interval; if (c.stage >= 1 && c.dealt > 0 && c.en.hp > 0) MD.combat.dealEnemy(c.dealt * 0.5, 'physical', 'filolialKick'); } },
    shieldOfWrath: {
      text: c => ['Wrath I — Self Curse Burning: your rage grows with every blow taken (+1% damage per 1% of max HP taken this fight, up to +60%); the curse burns you 0.3% HP per second',
        'Wrath II — Iron Maiden: as Wrath I (up to +80%); once you have taken half your max HP in a fight, the Iron Maiden closes (12× ATK, once)',
        'Wrath III — Blood Sacrifice: as Wrath II (up to +100%); below 30% HP the Blood Sacrifice jaw closes (25× ATK) — paid with 30% of your current HP and half your DEF for the fight',
        'Wrath IV: as Wrath III (up to +150%), and every counter burns the enemy'][Math.min(3, c.stage)],
      incoming(c) { c.sg.taken = (c.sg.taken || 0) + c.en.atk * (c.mult || 1); return false; },
      deal(c) { const cap = [0.6, 0.8, 1, 1.5][Math.min(3, c.stage)]; return 1 + Math.min(cap, (c.sg.taken || 0) / Math.max(1, c.s.maxHp)); },
      tick(c, dt) { c.p.hp = Math.max(1, c.p.hp - c.s.maxHp * 0.003 * dt);
        if (c.stage >= 1 && !c.sg.maiden && (c.sg.taken || 0) >= c.s.maxHp * 0.5 && c.en.hp > 0) { c.sg.maiden = true; MD.combat.dealEnemy(c.s.atk * 12, 'arcane', 'shieldOfWrath'); log('⚙ Iron Maiden!', 'crit'); }
        if (c.stage >= 2 && !c.sg.sac && hpFrac(c) < 0.3 && c.en.hp > 0) { c.sg.sac = true; c.p.hp *= 0.7; MD.combat.dealEnemy(c.s.atk * 25, 'arcane', 'shieldOfWrath'); log('🩸 Blood Sacrifice!', 'crit'); }
        if (c.stage >= 3 && c.en.hp > 0 && !has(c.en.statuses, 'burn')) MD.combat.addEnemyStatus('burn', 3, 0.3); },
      taken(c) { return c.sg.sac ? 1.3 : 1; } },
    tortoiseShield: { text: 'The tortoise\'s barrier: every tenth blow you take, it releases the souls it gathered — you heal 30%',
      taken(c) { c.sg.n = (c.sg.n || 0) + 1; if (c.sg.n % 10 === 0) { MD.combat.healPlayer(c.s.maxHp * 0.3); log('🐢 The Spirit Tortoise releases what it gathered.', 'good'); } return 1; } },
    airStrikeShield: { text: 'Second Shield: for 4 s after casting, two blows are caught, not one',
      after(c) { c.sg.until = c.f.elapsed + 4; c.sg.n = 0; },
      incoming(c) { if (!(c.sg.until > c.f.elapsed) || c.sg.n >= 2) return false; c.sg.n++; log('🛡 Air Strike Shield' + (c.sg.n === 2 ? ' — Second Shield!' : '.'), 'good'); return true; } },
    shieldCompassionSkill: { text: 'Compassion: while you are above 70% HP your regeneration doubles, and the shield counters 30% harder',
      regen(c) { return hpFrac(c) > 0.7 ? 2 : 1; },
      stats(s) { s.shieldCounter = (s.shieldCounter || 0) * 1.3; } },
    // ---- Akashic Records
    penetrator: { text: 'Not a spell: the Fool\'s World cannot stop it, and against a target that is chanting (charging) it hits three times as hard',
      castMult(c) { if (!c.en.charging) return 1; interrupt(c.en, '🔫 Penetrator'); return 3; } },
    extinctionRay: {
      text: c => ['Five-layer glyph: auto-cast waits for 90% mana; the ray spends all of it — up to double damage at full mana',
        'Celica\'s Original: as before, and what it touches is gone — a non-boss below 30% HP afterwards is erased'][Math.min(1, c.stage)],
      hold(c) { return c.p.mana < c.s.maxMana * 0.9; },
      castMult(c) { const f = Math.max(0, c.p.mana) / Math.max(1, c.s.maxMana); c.p.mana = 0; return 1 + f; },
      after(c) { if (c.stage >= 1 && !c.en.boss && c.en.hp > 0 && enFrac(c.en) < 0.3) kill(c.en, '✴ The Extinction Ray erases ' + c.en.name + '.'); } },
    theWorldCard: { text: 'All-knowing: every enemy you face is already a little understood — Great Sage starts each fight with +5 analysis of it',
      start(c) { MD.sage.analyze(c.en.id, 5); } },
    // ---- Honkai: Star Rail (Eidolons strengthen these rules: +10% each, doubled at E6)
    shapeShift: { text: 'Abundance: below half HP, half of what it deals heals you',
      after(c) { if (hpFrac(c) < 0.5 && c.dealt > 0) MD.combat.healPlayer(Math.min(c.s.maxHp * 0.25, c.dealt * 0.5)); } },
    canvasColor: { text: 'Palette: the colour it paints is the element of your last skill — that element hits 40% harder for 10 s',
      afterAny(c) { const g = c.f.sig[c.owner] = c.f.sig[c.owner] || {}; const d = MD.data.abilities[c.id], el = d && d.active && d.active.element;
        if (c.id === 'canvasColor') { g.el = g.lastEl; g.until = c.f.elapsed + 10; } else if (el) g.lastEl = el; },
      deal(c) { if (!c.sg.el || !(c.sg.until > c.f.elapsed) || !c.opts || !c.opts.source) return 1; const d = MD.data.abilities[c.opts.source]; return d && d.active && d.active.element === c.sg.el ? 1.4 : 1; } },
    kafkaStrings: { text: '"Listen.": the strings tighten — every lingering burn and poison on the target goes off at once',
      after(c) { if (c.en.hp <= 0) return; let v = 0; for (const x of c.en.statuses) if (x.id === 'burn' || x.id === 'poison') v += (x.power || 0) * (x.srcAtk || c.s.atk) * Math.max(0, x.t); if (v > 0) { MD.combat.dealEnemy(v, 'lightning', 'kafkaStrings'); log('🕸 "Listen." Everything detonates (' + MD.fmt(v) + ').', 'crit'); } } },
    allowChanges: { text: 'Allow Changes?: the enemy\'s save is edited — its next charged attack is deleted before it starts',
      after(c) { c.sg.hack = true; },
      charge(c) { if (!c.sg.hack) return false; c.sg.hack = false; log('💾 Silver Wolf deletes ' + c.en.name + '\'s charged attack.', 'good'); return true; } },
    stardustAce: { text: 'Destruction: the more you are hurt, the faster you swing again — its cooldown drops 1 s for each 10% HP you are missing',
      after(c) { const m = Math.floor((1 - hpFrac(c)) * 10) * MD.eidolons.rule('stardustAce'); rt().cooldowns[c.id] = Math.max(0, (rt().cooldowns[c.id] || 0) - m); } },
    warFlamingLance: { text: 'Preservation: the lance is also a wall — a shield worth 30% of your max HP for 8 s, which blows absorb first',
      after(c) { c.sg.shield = c.s.maxHp * 0.3 * MD.eidolons.rule('warFlamingLance'); c.sg.until = c.f.elapsed + 8; },
      incoming(c) { if (!(c.sg.until > c.f.elapsed) || !(c.sg.shield > 0)) return false; const raw = c.en.atk * (c.mult || 1); c.sg.shield -= raw; if (c.sg.shield >= 0) return true; c.sg.shield = 0; return false; } },
    azureAqua: { text: 'Righteous Heart: the water soaks the target (8 s), and a Soaked target takes the three strikes as a weakness (+50%)',
      castMult(c) { return has(c.en.statuses, 'soaked') ? 1 + 0.5 * MD.eidolons.rule('azureAqua') : 1; }, after(c) { if (c.en.hp > 0) MD.combat.addEnemyStatus('soaked', 8, 0); } },
    voxHarmonique: { text: 'In tempo: every third strike of an ally, shadow or pup is an encore — it lands twice',
      deal(c) { if (!c.opts || c.opts.source !== 'ally') return 1; c.sg.n = (c.sg.n || 0) + 1; return c.sg.n % 3 === 0 ? 1 + MD.eidolons.rule('voxHarmonique') : 1; } },
    memosprite: { text: 'Mem charges back in: every skill you cast charges Mem 10%; at full charge Mem strikes for 4× ATK',
      afterAny(c) { const g = c.f.sig[c.owner] = c.f.sig[c.owner] || {}; g.ch = (g.ch || 0) + 10; if (g.ch < 100 || !c.en || c.en.hp <= 0) return; g.ch = 0;
        const v = c.s.atk * 4 * MD.eidolons.rule('memosprite'); MD.combat.dealEnemy(v, 'arcane', 'memosprite'); log('🧸 Mem charges back in (' + MD.fmt(v) + ').', 'good'); } },
    ahaInstant: { text: 'Elation: Aha rolls for every hit — each of the eight lands anywhere between ×0 and ×3',
      castMult(c) { let t = 0; for (let i = 0; i < 8; i++) t += Math.random() * 3; const m = t / 8 * (1 + (MD.eidolons.rule('ahaInstant') - 1) * 0.5); if (m > 2) log('🎭 Aha laughs. Ha!', 'crit'); return m; } },
    hertaMagic: { text: 'Spin: against a target below half HP, Herta spins once more — the whole cast lands again',
      after(c) { if (c.en.hp > 0 && enFrac(c.en) < 0.5 && c.dealt > 0) { MD.combat.dealEnemy(c.dealt * MD.eidolons.rule('hertaMagic'), 'water', 'hertaMagic'); log('🌀 Kururing!', 'good'); } } },
    trailblazerSwing: { text: 'Home run: every basic attack against a boss has a 5% chance to be knocked out of the park — ×5',
      deal(c) { return c.opts && c.opts.basic && c.en.boss && Math.random() < 0.05 ? 5 : 1; } },
    blackTideHunger: { text: 'The Black Tide\'s hunger: +1% damage for every 1% of HP you are missing — but your regeneration is 30% weaker',
      deal(c) { return 1 + (1 - hpFrac(c)); }, regen() { return 0.7; } },
    // ---- The Space Between
    firstSlimeCore: { text: 'More room in the stomach: Predator keeps 5 more imprints at once' },
    // ---- Absorbed God items from the Phase 3 realms
    seatOfX: { text: 'Believed in: you deal up to +30% more, by how much the city trusts its heroes right now (Trust)',
      deal(c) { return c.opts && c.opts.source !== 'ally' ? 1 + 0.3 * MD.heroX.frac() : 1; } },
    waterKingStaff: { text: 'Roxy\'s lesson: water skills hit 40% harder against a target already Soaked',
      deal(c) { const d = c.opts && c.opts.source && MD.data.abilities[c.opts.source]; return d && d.active && d.active.element === 'water' && has(c.en.statuses, 'soaked') ? 1.4 : 1; } },
    dragonRadar: { text: 'Dragon Radar: rare finds and named monsters turn up 50% more often', stats(s) { s.rareFindPct = (s.rareFindPct || 0) + 0.5; } },
    meteoricBurst: { text: 'Meteoric Burst: once a fight, below half HP, your body runs faster than it can bear — +100% damage for 10 s, then −30% for the rest of the fight',
      tick(c) { if (c.sg.at == null && hpFrac(c) < 0.5) { c.sg.at = c.f.elapsed; log('☄ Meteoric Burst!', 'crit'); } },
      deal(c) { if (c.sg.at == null || !c.opts || c.opts.source === 'ally') return 1; return c.f.elapsed - c.sg.at < 10 ? 2 : 0.7; } },
    antlerCatch: { text: 'Antlers: charged attacks are caught on them — half damage, and each catch leaves the attacker slowed 3 s',
      taken(c) { if ((c.mult || 1) <= 1.5) return 1; MD.combat.addEnemyStatus('slow', 3, 0); return 0.5; } },
    pullTheCord: { text: 'Pull the cord: the first time you would die in a fight, you pull it — back up at 30% HP, and the next 5 s are a frenzy (+50% damage)',
      lethal(c) { if (c.sg.used) return; c.sg.used = true; c.sg.frenzy = c.f.elapsed + 5; c.p.hp = c.s.maxHp * 0.3; log('⛓ Vrrrm. You pull the cord.', 'good'); },
      deal(c) { return c.sg.frenzy > c.f.elapsed ? 1.5 : 1; } },
    staminaDash: { text: 'Dash: three bars of stamina — each blow you dash through costs one and never lands; a bar refills every 4 s',
      start(c) { c.sg.bars = 3; c.sg.t = 0; },
      tick(c, dt) { if (c.sg.bars < 3) { c.sg.t += dt; if (c.sg.t >= 4) { c.sg.t = 0; c.sg.bars++; } } },
      incoming(c) { if (!(c.sg.bars > 0)) return false; c.sg.bars--; return true; } },
    manekiLuck: { text: 'The cat beckons: every 10th enemy you meet brings double loot', start(c) { rt().sigCat = (rt().sigCat || 0) + 1; if (rt().sigCat % 10 === 0) { c.en.rewardMult *= 2; log('🐈 The Beckoning Cat waves. Double loot.', 'good'); } } },
    devilOfRhine: { text: 'Devil of the Rhine: every victory without being hit adds +5% damage (up to +50%); a hit clears it',
      kill(c) { if (!c.sg.hit) rt().sigRhine = Math.min(10, (rt().sigRhine || 0) + 1); }, taken(c) { c.sg.hit = true; rt().sigRhine = 0; return 1; },
      deal() { return 1 + 0.05 * (rt().sigRhine || 0); } },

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
    'eq:otherEnding': { text: 'Worn: both endings happen. The first damaging skill of every fight lands twice; if the first ending was enough, the next enemy gets the second one',
      afterAny(c) { if (c.sg.used || !(c.dealt > 0)) return; c.sg.used = true; if (c.en.hp <= 0) { rt().otherEnding = c.dealt; return; } log('🚪 The other ending: ' + MD.fmt(c.dealt) + ' more.', 'crit'); MD.combat.dealEnemy(c.dealt, 'arcane', 'signature'); },
      start(c) { const v = rt().otherEnding; if (!v) return; rt().otherEnding = 0; log('🚪 The other ending arrives a little late (' + MD.fmt(v) + ').', 'crit'); MD.combat.dealEnemy(v, 'arcane', 'signature'); } },
    'eq:keelePhylactery': { text: 'Worn: Drain Touch and Death Sentence cost no mana', cost(id) { return id === 'drainTouch' || id === 'deathSentence' ? 0 : 1; } }
  };

  /* ---------------- engine ---------------- */
  /** Uniques and Ultimates whose one-of-a-kind rule lives in their realm's own script, not here. */
  const NATIVE = { slamStorage: 'scripts/ultrakill.js (Slam Storage charge)', wrathOfApostle: 'scripts/ultrakill.js (Last Stand)', foolsWorld: 'scripts/akashic.js (the sealed field)',
    castorice: 'scripts/starrail.js (Mooncocoon)', echoStep: 'scripts/between.js', mirrorGuard: 'scripts/between.js', lastChapter: 'scripts/between.js', voidHunger: 'scripts/between.js',
    imaginarySpace: 'scripts/between.js', paradesMemory: 'scripts/between.js', devourMultiverse: 'scripts/combat.js (devour)' };
  const S = MD.sig = {
    SIG, NATIVE,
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

    castMult(id, info) { rt().sigLastCast = MD.state.meta.playtime; const d = SIG[id]; if (!rt().fight) return 1; if (!d || !d.castMult) return MD.data.eidolonSkills && MD.data.eidolonSkills[id] ? MD.eidolons.dmg(id) : 1;
      const c = S.ctx(id, { info }), m = N.safe(d.castMult(c), 1) * (MD.data.eidolonSkills && MD.data.eidolonSkills[id] ? MD.eidolons.dmg(id) : 1); if (c.pierce) rt().sigPierce = Math.max(rt().sigPierce || 0, c.pierce); return m; },
    element(id, el) { const d = SIG[id]; return d && d.element ? (d.element(S.ctx(id)) || el) : el; },
    after(id, info, dealt) { const d = SIG[id]; if (d && d.after && rt().fight) d.after(S.ctx(id, { info, dealt })); },
    /** Every cast: multipliers from owned rules that watch all casts (Being X's Miracle, the forced prayer). */
    anyCast(id, info) { let m = 1; if (rt().fight) S.each('anyCast', (d, k) => { m *= N.safe(d.anyCast(S.ctx(k, { info, castId: id })), 1); }); return m; },
    afterAny(id, info, dealt) { if (rt().fight) S.each('afterAny', (d, k) => { const c = S.ctx(k, { info, dealt }); c.id = id; c.owner = k; d.afterAny(c); }); },
    hold(id) { const d = SIG[id]; return !!(d && d.hold && rt().fight && d.hold(S.ctx(id))); },
    start() { if (rt().fight) S.each('start', (d, id) => { d.start(S.ctx(id)); }); },
    incoming(label, mult) { if (!rt().fight) return false; return S.each('incoming', (d, id) => d.incoming(S.ctx(id, { label, mult })) === true); },
    taken(label, mult) { let m = 1; if (rt().fight) S.each('taken', (d, id) => { m *= N.safe(d.taken(S.ctx(id, { label, mult })), 1); }); return m; },
    dodge(label, mult) { if (rt().fight) S.each('dodge', (d, id) => { d.dodge(S.ctx(id, { label, mult })); }); },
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

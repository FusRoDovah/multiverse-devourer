/* dungeons.js — roguelike delves (Phase 3e).
   state.dungeons = { best:{ [id]: deepest floor cleared }, milestones:{ [id+':'+floor]: true }, runs (all dungeons), runsBy:{ [id]: runs of that dungeon (counted since v1.98.0) }, run: null | Run }
   Run = { id, floor, boons:[boonId], satchel:{ essence, fragments, items:{} }, choices:[Room], room: Room|null,
           boonChoice: [boonId]|null, event: eventId|null, ask: Question|null, cleared: rooms cleared }
   Room = { type:'fight'|'elite'|'boss'|'treasure'|'rest'|'event', enemy?, mult?, event? }
   Question = { id, options:[string] } asked after a guardian (or whenever a dungeon's own script sets one); no room can be chosen until it is answered
   A dungeon's own rules (MD.dungeons.own(id, hooks), registered by its realm's script; all optional):
     enter(run) · room(room, run): add to a freshly rolled room · spawned(en, room, run): the room's enemy has appeared ·
     again(en, room, run) → true: the room is not over, its next enemy comes · loot(loot, room, run, en): before it goes into the satchel ·
     after(room, run): the room is done (may set run.ask) · answer(run, option, ask) · event(run, eventId, option, result) → true: handled ·
     pick(run, ask) → option (Raphael's and Ciel's answer) · for the panel: question(run, ask) → { icon, title, text, options:{ [option]: { label, text } } }
     and lines(room, run) → [{ text, cls }] on the room's card
   An event with `dungeon: id` appears only in that dungeon. A dungeon's `bosses: [enemyId]` replaces the realm's zone bosses.
   run.ahead = { [floor]: [Room] }: floors rolled in advance because somebody read them (DG.sight); they come exactly as rolled.
   The run lives in the save. Fights use the normal combat engine (MD.combat), are active-only, and never progress
   offline: a fight interrupted by closing the game or a long pause simply restarts when you return. HP carries
   between rooms (no resting heal inside a dungeon). Leave between rooms to keep the satchel; die and keep half. */
(function (MD) {
  'use strict';
  const RULES = () => MD.data.dungeonRules;
  const N = MD.num;
  const HOOKS = {}; // dungeon id → its own rules (DG.own)

  const DG = MD.dungeons = {
    st() { return MD.state.dungeons; },
    run() { return MD.state.dungeons.run; },
    active() { return !!(MD.state && MD.state.dungeons && MD.state.dungeons.run); },
    def(id) { return MD.data.dungeons[id]; },
    /** A secret realm's dungeon you have not discovered: shown as ??? (Dungeons tab). */
    hidden(id) { const d = MD.data.dungeons[id], R = d && MD.data.realms[d.realm], st = MD.state; return !!(R && R.secret && !st.realm.unlocked[d.realm] && !(st.dungeons.best[id] > 0)); },
    unlocked(id) { const d = DG.def(id); return MD.realms.unlocked(d.realm) && MD.evolution.checkAll(d.unlock).ok; },
    canEnter(id) { return DG.unlocked(id) && !DG.active() && !MD.raids.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(); },

    /** Enemies and bosses this dungeon draws from (the realm's own). */
    pool(id) {
      if (DG.def(id).pool) return DG.def(id).pool.slice(); // a dungeon with its own residents (Hero Tower)
      const r = MD.data.realms[DG.def(id).realm], seen = {}, out = [];
      for (const z of r.zones) for (const p of z.pool) if (!seen[p.enemy]) { seen[p.enemy] = 1; out.push(p.enemy); }
      return out;
    },
    bosses(id) { return DG.def(id).bosses ? DG.def(id).bosses.slice() : MD.data.realms[DG.def(id).realm].zones.filter(z => z.boss).map(z => z.boss); },
    /** Register a dungeon's own rules (see the header). */
    own(id, hooks) { HOOKS[id] = hooks; },
    hook(id, name) { const h = HOOKS[id]; return (h && h[name]) || null; },
    /** How many floors you can read ahead, and why the rooms' names and odds are hidden ('' = they are not). The Elder Scroll replaces it. */
    sight() { return { ahead: 0, blind: '' }; },
    /** The events that can appear in a dungeon: the common ones and its own. */
    events(id) { return Object.keys(MD.data.dungeonEvents).filter(k => !MD.data.dungeonEvents[k].dungeon || MD.data.dungeonEvents[k].dungeon === id); },
    /** Threat of a floor. Past floor 50 it grows half as fast, so the floor-100 secrets are a long climb, not a wall;
        past floor 100 a quarter as fast, so floor 200 (the abyss secrets, v1.99.0) is reachable too. */
    threat(id, floor) {
      const d = DG.def(id), g = d.growth - (MD.sage.has('labyrinthCartography') ? 0.01 : 0), cap = RULES().DEEP_FROM, abyss = RULES().ABYSS_FROM;
      if (floor <= cap) return Math.round(d.baseMult * Math.pow(g, floor - 1));
      const atCap = d.baseMult * Math.pow(g, cap - 1);
      if (floor <= abyss) return Math.round(atCap * Math.pow(1 + (g - 1) / 2, floor - cap));
      return Math.round(atCap * Math.pow(1 + (g - 1) / 2, abyss - cap) * Math.pow(1 + (g - 1) / 4, floor - abyss));
    },
    isBossFloor(floor) { return floor % RULES().BOSS_EVERY === 0; },

    /* ---------- Run lifecycle ---------- */
    enter(id) {
      if (!DG.canEnter(id)) return false;
      const d = DG.def(id), st = MD.state;
      if (st.realm.current !== d.realm && !MD.realms.travel(d.realm)) return false;
      st.dungeons.run = { id, floor: 1, boons: [], satchel: { essence: 0, fragments: 0, items: {} }, choices: [], room: null, boonChoice: null, event: null, cleared: 0 };
      st.dungeons.runs++; st.dungeons.runsBy[id] = (st.dungeons.runsBy[id] || 0) + 1;
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.combat.reset(true); MD.combat.rt.phase = 'dungeon';
      { const h = DG.hook(id, 'enter'); if (h) h(DG.run()); }
      DG.rollChoices();
      MD.log('You enter ' + d.name + '. Choose your path — loot goes into your satchel.', 'boss');
      MD.bus.emit('dungeon:changed');
      MD.saveManager.save();
      return true;
    },
    /** Leave between rooms: everything in the satchel is yours. */
    leave() {
      const run = DG.run(); if (!run || run.room) return false;
      DG.payOut(1, 'You leave ' + DG.def(run.id).name + ' with your satchel.');
      DG.end();
      MD.bus.emit('dungeon:left', { id: run.id });
      return true;
    },
    /** Death (or giving up mid-fight): keep half of the satchel. */
    fail(reason) {
      const run = DG.run(); if (!run) return;
      DG.payOut(DG.deathKeep(), 'Defeated on floor ' + run.floor + (reason ? ' (' + reason + ')' : '') + '. You escape with half of your satchel.');
      DG.end();
      MD.bus.emit('dungeon:failed', { id: run.id, reason });
    },
    deathKeep() { if (MD.abilities.owned('ramirisBlessing')) return 1; return MD.sage.has('satchelSewing') ? 0.75 : RULES().DEATH_KEEP; }, // Labyrinth Blessing: nobody really dies
    giveUp() { if (!DG.active()) return false; MD.combat.rt.fight = null; DG.fail('gave up'); MD.combat.reset(true); return true; },
    end() {
      MD.state.dungeons.run = null;
      MD.combat.reset(true);
      MD.stats.invalidate();
      MD.bus.emit('dungeon:changed');
      MD.saveManager.save();
    },
    payOut(share, msg) {
      const sa = DG.run().satchel, got = [];
      const ess = Math.floor(sa.essence * share), fr = Math.floor(sa.fragments * share);
      if (ess > 0) { MD.resources.add('essence', ess); got.push(MD.fmt(ess) + ' Essence'); }
      if (fr > 0) { MD.resources.add('fragments', fr); got.push(fr + ' Realm Fragments'); }
      for (const k in sa.items) { const n = Math.floor(sa.items[k] * share); if (n > 0) { MD.resources.addItem(k, n); got.push(n + '× ' + MD.data.items[k].name); } }
      MD.log(msg + (got.length ? ' Gained: ' + got.join(', ') + '.' : ''), share >= 1 ? 'level' : 'warn');
      MD.bus.emit('dungeon:payout', { share, got });
    },

    /* ---------- Rooms ---------- */
    rollChoices() {
      const run = DG.run(), f = run.floor;
      run.choices = (run.ahead && run.ahead[f]) || DG.rollFloor(f, run.lastType === 'rest'); // what was read comes as read
      DG.foresee();
    },
    /** The rooms of a floor. After a rest there is no second one. */
    rollFloor(f, rested) {
      const run = DG.run();
      if (DG.isBossFloor(f)) {
        const bs = DG.bosses(run.id), boss = bs[(f / RULES().BOSS_EVERY - 1) % bs.length];
        return [DG.dress({ type: 'boss', enemy: boss, mult: Math.round(DG.threat(run.id, f) * RULES().BOSS_MULT) }, f)];
      }
      const weights = [{ t: 'fight', w: 4 }, { t: 'elite', w: f >= 2 ? 1.5 : 0 }, { t: 'treasure', w: 1.2 }, { t: 'rest', w: rested ? 0 : 1 }, { t: 'event', w: 1.2 }];
      const n = MD.sage.has('delverInstinct') || N.chance(0.5) ? 3 : 2, out = [];
      for (let i = 0; i < n; i++) {
        const pick = N.pickWeighted(weights.filter(x => x.w > 0 && !(x.t !== 'fight' && out.some(o => o.type === x.t))));
        out.push(DG.makeRoom(pick.t, f));
      }
      if (!out.some(r => r.type === 'fight' || r.type === 'elite')) out[0] = DG.makeRoom('fight', f); // always at least one way forward through a fight
      return out;
    },
    makeRoom(type, f) {
      const run = DG.run(), pool = DG.pool(run.id), t = DG.threat(run.id, f);
      if (type === 'fight') return DG.dress({ type, enemy: pool[Math.floor(Math.random() * pool.length)], mult: t }, f);
      if (type === 'elite') return DG.dress({ type, enemy: pool[Math.floor(Math.random() * pool.length)], mult: Math.round(t * RULES().ELITE_MULT) }, f);
      if (type === 'event') { const ev = DG.events(run.id); return { type, event: ev[Math.floor(Math.random() * ev.length)] }; }
      return { type };
    },
    /** A dungeon's own script may add to a freshly rolled room of floor f. */
    dress(room, f) { const run = DG.run(), h = DG.hook(run.id, 'room'); if (h) h(room, run, f); return room; },
    /** Read ahead (DG.sight): the next floors are rolled now and kept. Without the sight nothing is rolled, so nobody else's dice move. */
    foresee() {
      const run = DG.run(), f = run.floor, ahead = {};
      for (const k in run.ahead || {}) if (+k > f) ahead[k] = run.ahead[k];
      for (let k = f + 1; k <= f + DG.sight().ahead; k++) if (!ahead[k]) ahead[k] = DG.rollFloor(k, false);
      if (Object.keys(ahead).length) run.ahead = ahead; else delete run.ahead;
    },
    /** The open question, ready to show: { icon, title, text, options:[{ id, label, text }] } (null: none). */
    question() {
      const run = DG.run(), ask = run && run.ask; if (!ask) return null;
      const h = DG.hook(run.id, 'question'), q = (h && h(run, ask)) || {};
      return { icon: q.icon || '❔', title: q.title || 'A question', text: q.text || '', options: ask.options.map(o => Object.assign({ id: o, label: o, text: '' }, q.options && q.options[o])) };
    },
    /** What a dungeon's own rules add to a room's card. */
    lines(room) { const run = DG.run(), h = run && DG.hook(run.id, 'lines'); return (h && h(room, run)) || []; },
    canChoose() { const run = DG.run(); return !!run && !run.room && !run.boonChoice && !run.event && !run.ask; },
    /** Answer the question a dungeon asks (run.ask). */
    answer(opt) {
      const run = DG.run(); if (!run || !run.ask || run.boonChoice || run.ask.options.indexOf(opt) < 0) return false;
      const ask = run.ask, h = DG.hook(run.id, 'answer'); delete run.ask;
      if (h) h(run, opt, ask);
      MD.stats.invalidate(); MD.bus.emit('dungeon:changed'); MD.saveManager.save();
      return true;
    },
    choose(i) {
      const run = DG.run(); if (!DG.canChoose()) return false;
      const room = run.choices[i]; if (!room) return false;
      run.lastType = room.type; run.lastEvent = null;
      if (room.type === 'fight' || room.type === 'elite' || room.type === 'boss') {
        run.room = room;
        MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.4; // nextEncounter spawns it
      } else if (room.type === 'treasure') {
        DG.addLoot(DG.treasureLoot()); MD.log('Treasure! Loot added to your satchel.', 'loot'); DG.advance();
      } else if (room.type === 'rest') {
        const s = MD.stats.get(); MD.combat.healPlayer(s.maxHp * 0.4); MD.state.player.mana = s.maxMana;
        MD.log('You rest: +40% HP, mana restored.', 'good'); DG.advance();
      } else if (room.type === 'event') {
        run.event = room.event;
      }
      MD.bus.emit('dungeon:changed');
      return true;
    },
    /** Called by combat when it needs the next enemy during a run. */
    spawnPending() {
      const run = DG.run();
      if (!run || !run.room) { MD.combat.rt.phase = 'dungeon'; return; }
      const r = run.room, C = MD.combat;
      C.spawn(r.enemy, r.mult);
      const en = C.rt.fight.enemy;
      if (r.type === 'elite') { en.name = 'Elite ' + en.name; en.rewardMult = 1.5; }
      { const h = DG.hook(run.id, 'spawned'); if (h) h(en, r, run); }
      C.clog('DUNGEON floor ' + run.floor + ' — ' + (r.type === 'boss' ? 'Floor guardian' : r.type === 'elite' ? 'Elite' : 'Fight'), 'boss');
    },
    onVictory(en) {
      const run = DG.run(), r = run.room; if (!r) return;
      { const h = DG.hook(run.id, 'again'); if (h && h(en, r, run)) { MD.combat.rt.fight = null; MD.combat.rt.phase = 'resting'; MD.combat.rt.timer = 0.2; MD.bus.emit('dungeon:changed'); return; } } // the room goes on
      const d = MD.data.enemies[r.enemy], mult = r.mult;
      const loot = { essence: d.essence * mult * 0.6, fragments: 0, items: {} };
      if (d.absorb && d.absorb.items) for (const k in d.absorb.items) { const [lo, hi] = d.absorb.items[k]; const n = Math.max(1, Math.round((lo + hi) / 2)); loot.items[k] = (loot.items[k] || 0) + n; }
      if (r.type === 'elite') { loot.essence *= 2; loot.fragments += 1; }
      if (r.type === 'boss') { loot.essence *= 3; loot.fragments += 3; }
      { const h = DG.hook(run.id, 'loot'); if (h) h(loot, r, run, en); }
      DG.addLoot(loot);
      run.room = null;
      if (r.type === 'elite' || r.type === 'boss') DG.offerBoons();
      { const h = DG.hook(run.id, 'after'); if (h) h(r, run); } // may ask a question (run.ask)
      DG.advance(r.type === 'boss');
    },
    advance(bossFloor) {
      const run = DG.run(), st = DG.st(), f = run.floor;
      run.cleared++;
      // Records and first-time milestones
      if ((st.best[run.id] || 0) < f) { st.best[run.id] = f; MD.bus.emit('dungeon:record', { id: run.id, floor: f }); }
      DG.milestone(run.id, f);
      MD.bus.emit('dungeon:floor', { id: run.id, floor: f });
      DG.claimSecret(run.id, f);
      // The floor-10 relic drops again on later guardian floors, also after Predator absorbed it (v1.114.1)
      if (bossFloor && f >= RULES().RELIC_FLOOR && Math.random() < RULES().RELIC_REPEAT_CHANCE) MD.equipment.gain(DG.def(run.id).relic, 'raid');
      run.floor++;
      DG.rollChoices();
      MD.combat.rt.fight = null; MD.combat.rt.phase = 'dungeon';
      MD.bus.emit('dungeon:changed');
      MD.saveManager.save();
    },
    MILESTONES: { 5: { ep: 2 }, 10: { relic: true }, 15: { ep: 3 }, 20: { fragments: 25 }, 25: { ep: 5 }, 30: { fragments: 50 } },
    milestone(id, f) {
      const m = DG.MILESTONES[f], key = id + ':' + f, st = DG.st();
      if (!m || st.milestones[key]) return;
      st.milestones[key] = true;
      if (m.ep) MD.evolution.claim('dungeon:' + key, m.ep, DG.def(id).name + ' floor ' + f);
      if (m.fragments) { MD.resources.add('fragments', m.fragments); MD.log(DG.def(id).name + ' floor ' + f + ': +' + m.fragments + ' Realm Fragments.', 'level'); }
      if (m.relic && !MD.equipment.owned(DG.def(id).relic)) MD.equipment.gain(DG.def(id).relic, 'raid');
    },
    /** The dungeon's hidden rewards: `secret` (floor 40/50), `deep` (floor 100) and `abyss` (floor 200, v1.99.0).
        Each once, the first time that floor is cleared. A secret gives `ability`, `equip`, `evolve` (+ `stage`, default 1)
        or a `wish` (+ `name`, `text`; the Holy Grail: a fifth Servant ascension). */
    SECRET_KINDS: ['secret', 'deep', 'abyss'],
    SECRET_KEYS: { secret: ':secret', deep: ':deep', abyss: ':abyss' },
    secretClaimed(id, which) { return !!DG.st().milestones[id + DG.SECRET_KEYS[which || 'secret']]; },
    secretName(sc) { return sc.name ? sc.name : sc.ability ? MD.data.abilities[sc.ability].name : sc.equip ? MD.data.equipment[sc.equip].name : MD.abilities.stageDef(sc.evolve, sc.stage || 1).name; },
    claimSecret(id, f) {
      let any = false;
      for (const which of DG.SECRET_KINDS) {
        const sc = DG.def(id)[which]; if (!sc || f < sc.floor || DG.secretClaimed(id, which)) continue;
        DG.st().milestones[id + DG.SECRET_KEYS[which]] = true;
        if (sc.ability) MD.abilities.acquire(sc.ability, 'dungeon');
        else if (sc.equip) MD.equipment.gain(sc.equip, 'raid');
        else if (sc.evolve) MD.abilities.reachStage(sc.evolve, sc.stage || 1, 'dungeon');
        else if (sc.wish) MD.stats.invalidate(); // the Holy Grail: read through secretClaimed (MD.fate.maxAsc)
        const name = DG.secretName(sc);
        MD.log('✨ ' + DG.def(id).name + ', floor ' + sc.floor + ' — a secret: ' + name + '!', 'level');
        MD.bus.emit('dungeon:secret', { id, name, floor: sc.floor });
        any = true;
      }
      return any;
    },
    treasureLoot() {
      const run = DG.run(), t = DG.threat(run.id, run.floor), pool = DG.pool(run.id), items = {};
      for (let i = 0; i < 3; i++) {
        const e = MD.data.enemies[pool[Math.floor(Math.random() * pool.length)]];
        if (e.absorb && e.absorb.items) for (const k in e.absorb.items) items[k] = (items[k] || 0) + Math.max(1, e.absorb.items[k][1]);
      }
      return { essence: 60 * t * (1 + run.floor * 0.1), fragments: N.chance(0.35) ? 1 : 0, items };
    },
    addLoot(l) {
      const sa = DG.run().satchel, f = 1 + DG.mods().lootPct + (MD.stats.get().dungeonLootPct || 0); // boons + Labyrinth Gate
      sa.essence += (l.essence || 0) * f;
      sa.fragments += Math.round((l.fragments || 0) * f);
      for (const k in l.items || {}) sa.items[k] = (sa.items[k] || 0) + Math.round(l.items[k] * f);
    },

    /* ---------- Boons ---------- */
    offerBoons() {
      const run = DG.run(), ids = Object.keys(MD.data.boons), pick = [];
      const want = MD.sage.has('boonAttunement') ? 4 : 3;
      while (pick.length < want && pick.length < ids.length) { const b = ids[Math.floor(Math.random() * ids.length)]; if (pick.indexOf(b) < 0) pick.push(b); }
      run.boonChoice = pick;
    },
    takeBoon(id) {
      const run = DG.run(); if (!run || !run.boonChoice || run.boonChoice.indexOf(id) < 0) return false;
      run.boons.push(id); run.boonChoice = null;
      MD.stats.invalidate();
      MD.log('Boon: ' + MD.data.boons[id].name + ' (' + MD.data.boons[id].text + ').', 'level');
      MD.bus.emit('dungeon:changed');
      return true;
    },
    /** Summed boon modifiers for the current run (read by stats.js). */
    mods() {
      const out = { lootPct: 0 }, run = DG.active() ? DG.run() : null; if (!run) return out;
      for (const b of run.boons) { const m = MD.data.boons[b].mods; for (const k in m) out[k] = (out[k] || 0) + m[k]; }
      return out;
    },

    /* ---------- Events ---------- */
    resolveEvent(opt) {
      const run = DG.run(); if (!run || !run.event) return false;
      const ev = run.event, p = MD.state.player, s = MD.stats.get(), E = MD.data.dungeonEvents[ev];
      // The outcome stays on screen (run.lastEvent) until the next room is chosen.
      const result = (kind, text) => { run.lastEvent = { icon: E.icon, name: E.name, kind, text, floor: run.floor }; MD.log(text, kind === 'bad' ? 'warn' : kind === 'good' ? 'good' : 'info'); };
      const own = DG.hook(run.id, 'event');
      if (own && own(run, ev, opt, result)) { /* the dungeon's own event */ }
      else if (ev === 'shrine' && opt === 'bleed') { const hp = s.maxHp * 0.25; p.hp = Math.max(1, p.hp - hp); DG.offerBoons(); result('info', 'The shrine drinks your blood (−' + MD.fmt(hp) + ' HP). Choose a boon.'); }
      else if (ev === 'gambler' && opt === 'bet') {
        const stake = run.satchel.essence * 0.5;
        if (stake <= 0) result('info', 'Your satchel is empty — the Gambler shrugs. Nothing won, nothing lost.');
        else if (N.chance(0.5)) { run.satchel.essence += stake; result('good', '🪙 Heads — you win! +' + MD.fmt(stake) + ' Essence. The satchel now holds ' + MD.fmt(run.satchel.essence) + '.'); }
        else { run.satchel.essence -= stake; result('bad', '🪙 Tails — you lose. −' + MD.fmt(stake) + ' Essence. The satchel now holds ' + MD.fmt(run.satchel.essence) + '.'); }
      } else if (ev === 'spring' && opt === 'sip') { const before = p.hp; MD.combat.healPlayer(s.maxHp * 0.35); result('good', 'The spring heals you: +' + MD.fmt(p.hp - before) + ' HP.'); }
      else if (ev === 'spring' && opt === 'bottle') {
        const room = Math.max(0, MD.resources.POTION_MAX - MD.resources.itemCount('fullPotion')), n = Math.min(3, room);
        if (n > 0) MD.resources.addItem('fullPotion', n);
        result(n > 0 ? 'good' : 'info', n > 0 ? 'You bottle the spring: +' + n + ' Full Potion' + (n > 1 ? 's' : '') + '.' : 'You have no room for more potions.');
      } else result('info', 'You leave ' + E.name + ' behind.');
      run.event = null;
      DG.advance();
      return true;
    },

    /** A long pause or reload during a fight: the fight restarts when you return (nothing is lost). */
    pause() {
      const run = DG.run(); if (!run) return;
      MD.combat.rt.fight = null;
      MD.combat.rt.phase = run.room ? 'resting' : 'dungeon'; MD.combat.rt.timer = 0.5;
    }
  };
  /* Combat: the dungeon is an activity (MD.combat.activity) */
  MD.combat.activity({ id: 'dungeon', order: 100, flag: 'dungeon', absorb: true, fall: 'You fall in the dungeon. Reforming…',
    active: () => DG.active(), spawnPending: () => DG.spawnPending(), onVictory: en => DG.onVictory(en), fail: en => DG.fail('defeated by ' + en.name) });
})(window.MD);

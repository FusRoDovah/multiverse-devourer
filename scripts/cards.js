/* scripts/cards.js — Great Sage's Card Table (v1.103.0): Skill Deck Duel, Predator Draft, Great Sage's Gamble, Realm Conquest.
   Config and card backs: data/cards.js. Logic only (no DOM); the UI lives in PANELS.cards (scripts/ui/panels/cards.js).
   state.cards = { auto, deck:[abilityId] (custom deck, copies allowed), back, backs:{id:true}, daily:{ day, n },
                   duel:{ wins, losses, beat:{ realm: wins } }, draft:{ runs, best, clears },
                   conquest:{ wins, losses, draws, sweeps }, gamble:{ hlBest, hlWins, bjHands, tricks, staked, paid },
                   game: null | the one game in progress (see the start functions) }
   A card is a snapshot { id, p, el, k }: power, element, kind (attack/guard/hex/aura). `id` is an ability id, '_filler', or
   '!enemyId' (a boss's own card). Snapshots keep a game fair if a skill levels up mid-game, and keep saves self-contained.
   Every function that rolls takes an optional rng (tests). */
(function (MD) {
  'use strict';
  const C = () => MD.data.cardConfig, KINDS = ['attack', 'guard', 'hex', 'aura'];
  const rnd = r => r || Math.random;
  const pick = (arr, r) => arr[Math.floor(rnd(r)() * arr.length)];
  const shuffle = (arr, r) => { r = rnd(r); const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const sample = (arr, n, r) => shuffle(arr, r).slice(0, n);

  const CT = MD.cards = {
    st() { return MD.state.cards; },
    unlocked() { return CT.ownedIds().length >= C().unlockAbilities; },
    game() { return CT.st().game; },
    busy() { return !!CT.st().game; },
    dayKey(now) { const d = new Date(now || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); },
    /** Rewarded wins left today (Duel, Draft and Conquest share them). */
    dailyLeft() { const d = CT.st().daily; return d.day === CT.dayKey() ? Math.max(0, C().dailyRewards - d.n) : C().dailyRewards; },
    useDaily() { const d = CT.st().daily, k = CT.dayKey(); if (d.day !== k) { d.day = k; d.n = 0; } d.n++; },

    /* ================= Cards ================= */
    /** Card power from the skill's class (plus Relic, mastery and evolution for a skill you own when `own`). */
    power(id, own) {
      const d = MD.data.abilities[id]; if (!d) return 1;
      const cls = own ? MD.abilities.skillClass(id) : d.rarity, cfg = C();
      let p = cfg.classPower[cls] || 3;
      if (MD.abilities.isRelic(id)) p += cfg.relicPower;
      if (own && MD.abilities.owned(id)) p += Math.min(cfg.masteryMax, Math.floor(MD.abilities.masteryLevel(id) / cfg.masteryStep)) + Math.min(cfg.stageMax, MD.abilities.stage(id));
      return p;
    },
    kindOf(id) {
      const v = MD.abilities.view(id); if (!v) return 'attack';
      if (!v.active) return 'aura';
      return v.active.kind === 'defend' ? 'guard' : v.active.kind === 'status' ? 'hex' : 'attack';
    },
    elementOf(id) { const v = MD.abilities.view(id), e = v && (v.element || (v.active && v.active.element)); return MD.data.elements[e] ? e : 'physical'; },
    make(id, own) { return { id, p: CT.power(id, own), el: CT.elementOf(id), k: CT.kindOf(id) }; },
    filler() { const f = C().filler; return { id: '_filler', p: f.p, el: f.el, k: f.k }; },
    name(c) {
      if (!c) return '';
      if (c.id === '_filler') return C().filler.name;
      if (c.id[0] === '!') { const e = MD.data.enemies[c.id.slice(1)]; return e ? e.name : 'Boss'; }
      return MD.data.abilities[c.id] ? MD.abilities.shownName ? MD.abilities.shownName(c.id) : MD.data.abilities[c.id].name : '?';
    },
    valid(c) { return !!(c && typeof c === 'object' && typeof c.id === 'string' && isFinite(c.p) && c.p >= 0 && MD.data.elements[c.el] && KINDS.indexOf(c.k) >= 0); },
    /** Does element a overpower element b on Great Sage's Wheel? */
    beats(a, b) { const W = MD.data.cardWheel, i = W.indexOf(a); return i >= 0 && W[(i + 1) % W.length] === b; },

    /* ================= Your deck ================= */
    /** Skills that can be cards: owned, not borrowed, not merged into another, not secret. */
    ownedIds() {
      const st = MD.state;
      return Object.keys(st.abilities).filter(id => MD.data.abilities[id] && !st.abilities[id].temp && !MD.abilities.merged(id));
    },
    autoDeck() {
      const ids = CT.ownedIds().sort((a, b) => CT.power(b, true) - CT.power(a, true) || (a < b ? -1 : 1)), out = [];
      for (let c = 0; c < C().copies; c++) for (const id of ids) if (out.length < C().deckSize) out.push(id);
      return out.sort((a, b) => CT.power(b, true) - CT.power(a, true));
    },
    /** The deck as ability ids (custom or automatic), at most 20; short decks are padded with filler when played. */
    deckIds() {
      const s = CT.st(); if (s.auto) return CT.autoDeck();
      const owned = new Set(CT.ownedIds()), n = {}, out = [];
      for (const id of s.deck) if (owned.has(id) && (n[id] || 0) < C().copies && out.length < C().deckSize) { n[id] = (n[id] || 0) + 1; out.push(id); }
      return out;
    },
    deckCards() { const out = CT.deckIds().map(id => CT.make(id, true)); while (out.length < C().deckSize) out.push(CT.filler()); return out; },
    deckPower() { const d = CT.deckCards(); return d.reduce((a, c) => a + c.p, 0) / d.length; },
    copiesIn(id) { return CT.st().deck.filter(x => x === id).length; },
    setAuto(on) { const s = CT.st(); if (!on && s.auto) s.deck = CT.autoDeck(); s.auto = !!on; MD.bus.emit('cards:changed'); },
    addToDeck(id) { const s = CT.st(); if (s.auto || CT.ownedIds().indexOf(id) < 0 || CT.copiesIn(id) >= C().copies || CT.deckIds().length >= C().deckSize) return false; s.deck.push(id); MD.bus.emit('cards:changed'); return true; },
    removeFromDeck(id) { const s = CT.st(), i = s.deck.indexOf(id); if (s.auto || i < 0) return false; s.deck.splice(i, 1); MD.bus.emit('cards:changed'); return true; },

    /* ================= Opponents ================= */
    /** Realms whose final boss sits at the table: every realm reached in any life, in realm order. */
    bossRealms() { return MD.data.realmOrder.filter(r => MD.realms.reached(r) && MD.avatars.bossOf(r)); },
    boss(realm) { const b = MD.avatars.bossOf(realm); return b ? b.boss : null; },
    /** Skills a realm's boss plays: skills found in that realm (never secret ones). */
    realmPool(realm) {
      const secret = MD.abilities.secretAbilities();
      return Object.keys(MD.data.abilities).filter(id => { const d = MD.data.abilities[id]; return !d.hiddenUntilOwned && !secret.has(id) && MD.statistics.homeOf('ability', id) === realm; });
    },
    /** An enemy card around a target power: stronger classes stay a little above it, weaker ones below. */
    enemyCard(id, target, r) {
      const d = MD.data.abilities[id], base = C().classPower[d.rarity] || 3;
      return { id, p: Math.max(1, Math.round(target + C().enemyClassBias * (base - 4) + (Math.floor(r() * 3) - 1))), el: CT.elementOf(id), k: CT.kindOf(id) };
    },
    bossTarget(realm) { const c = C().duel.bossCurve; return c.base + c.span * (1 - Math.exp(-Math.max(0, MD.data.realmOrder.indexOf(realm)) / c.scale)); },
    /** A boss's deck: n cards from its realm's skills, plus (unless `noSignature`) the boss itself as its strongest card. */
    bossDeck(realm, n, r, noSignature) {
      r = rnd(r); const pool = CT.realmPool(realm), T = CT.bossTarget(realm), out = [];
      for (let i = 0; i < n - (noSignature ? 0 : 1); i++) out.push(pool.length ? CT.enemyCard(pick(pool, r), T, r) : { id: '_filler', p: Math.max(1, Math.round(T)), el: 'physical', k: 'attack' });
      const b = CT.boss(realm), e = MD.data.enemies[b];
      if (!noSignature) out.push({ id: '!' + b, p: Math.round(T) + 3, el: e && MD.data.elements[e.element] ? e.element : 'physical', k: 'attack' }); // the boss itself
      return shuffle(out, r);
    },
    /** Great Sage has fully analysed this boss: you see its hand. */
    seesHand(enemyId) { return MD.sage.analysis(enemyId) >= 100; },

    /* ================= Clash engine (Duel and Draft) ================= */
    newMatch(youDeck, foeDeck, o, r) {
      const side = deck => ({ hp: o.hp, max: o.hp, deck, hand: [], disc: [], mod: 0 });
      const m = { you: side(youDeck), foe: side(foeDeck), turn: 0, limit: o.turns, reshuffle: !!o.reshuffle, log: [], over: null };
      for (let i = 0; i < o.hand; i++) { CT.draw(m, 'you', r); CT.draw(m, 'foe', r); }
      return m;
    },
    draw(m, who, r) {
      const s = m[who];
      if (!s.deck.length && m.reshuffle && s.disc.length) { s.deck = shuffle(s.disc, rnd(r)); s.disc = []; }
      if (s.deck.length) s.hand.push(s.deck.shift());
    },
    /** The foe's pick: usually its strongest card, sometimes a gamble; a Guard when it is nearly beaten. */
    foePick(m, r) {
      const h = m.foe.hand; if (!h.length) return -1;
      if (m.foe.hp <= 3) { const g = h.findIndex(c => c.k === 'guard'); if (g >= 0 && r() < 0.7) return g; }
      if (r() < 0.55) { let b = 0; h.forEach((c, i) => { if (c.p > h[b].p) b = i; }); return b; }
      return Math.floor(r() * h.length);
    },
    /** Play your card at hand index i against the foe's pick. Returns the clash, or null. */
    clash(m, i, r) {
      r = rnd(r); const D = C().duel;
      if (!m || m.over || !(i >= 0 && i < m.you.hand.length)) return null;
      const fi = CT.foePick(m, r), y = m.you.hand.splice(i, 1)[0], f = fi >= 0 ? m.foe.hand.splice(fi, 1)[0] : { id: '_filler', p: 0, el: 'physical', k: 'attack' };
      const fm = m.fool ? 0 : 1, yp = Math.max(0, y.p + m.you.mod * fm + (CT.beats(y.el, f.el) ? D.advantage : 0)), fp = Math.max(0, f.p + m.foe.mod * fm + (CT.beats(f.el, y.el) ? D.advantage : 0));
      m.you.mod = 0; m.foe.mod = 0;
      const fool = !!m.fool; m.fool = false; // Fool's World: hexes and auras fail this turn
      if (!fool) { if (y.k === 'hex') m.foe.mod -= D.hexPower; if (f.k === 'hex') m.you.mod -= D.hexPower;
      if (y.k === 'aura') m.you.mod += D.auraPower; if (f.k === 'aura') m.foe.mod += D.auraPower; }
      let toYou = 0, toFoe = 0, heal = 0, foeHeal = 0;
      const hit = (win, lose) => { let d = Math.min(D.maxDmg, Math.abs(yp - fp) + 1); if (win.k === 'guard') d = 1; if (lose.k === 'guard') d = Math.ceil(d / 2); return d; };
      if (yp > fp) { toFoe = hit(y, f); if (y.k === 'guard') heal = D.guardHeal; }
      else if (fp > yp) { toYou = hit(f, y); if (f.k === 'guard') foeHeal = D.guardHeal; }
      else { toYou = y.k === 'guard' ? 0 : 1; toFoe = f.k === 'guard' ? 0 : 1; }
      m.you.hp = Math.min(m.you.max, m.you.hp - toYou + heal); m.foe.hp = Math.min(m.foe.max, m.foe.hp - toFoe + foeHeal);
      m.you.disc.push(y); if (fi >= 0) m.foe.disc.push(f);
      m.turn++;
      CT.draw(m, 'you', r); CT.draw(m, 'foe', r);
      const c = { y, f, yp, fp, toYou, toFoe, heal, foeHeal, fool };
      m.log.unshift(c); if (m.log.length > 6) m.log.length = 6;
      if (m.you.hp <= 0 || m.foe.hp <= 0) m.over = m.you.hp <= 0 && m.foe.hp <= 0 ? 'draw' : m.you.hp <= 0 ? 'loss' : 'win';
      else if (m.turn >= m.limit || !m.you.hand.length || !m.foe.hand.length) m.over = m.you.hp > m.foe.hp ? 'win' : m.you.hp < m.foe.hp ? 'loss' : 'draw';
      return c;
    },

    /* ================= Rewards ================= */
    materials(realm) { return Object.keys(MD.data.tradeGoods).filter(it => MD.data.tradeGoods[it].realm === realm && MD.data.items[it]); },
    /** Give a reward spec { frags, mats, mins } (scaled to the realm) times n. Returns the lines for the log. */
    /** The reward step of a realm: its place in realm order, capped at the furthest main realm reached. */
    rewardStep(realm) {
      const O = MD.data.realmOrder, main = O.reduce((a, r, i) => !MD.data.realms[r].secret && MD.realms.reached(r) ? i : a, 0);
      return Math.min(Math.max(0, O.indexOf(realm)), main);
    },
    give(realm, spec, r, n) {
      r = rnd(r); n = n || 1; const R = C().rewards, i = CT.rewardStep(realm), got = [];
      const frags = Math.round(spec.frags * n * Math.pow(R.fragGrowth, i)), mats = Math.round(spec.mats * n * Math.pow(R.matGrowth, i));
      const inc = MD.resources.income().essence, ess = Math.floor(Math.max(inc.total, inc.passive) * 60 * spec.mins * n);
      if (ess > 0) { MD.resources.add('essence', ess); got.push('◆ ' + MD.fmt(ess) + ' (≈' + spec.mins * n + ' min of income)'); }
      if (frags > 0) { MD.resources.add('fragments', frags); got.push(MD.fmt(frags) + ' Realm Fragments'); }
      const pool = CT.materials(realm);
      if (mats > 0 && pool.length) { const it = pick(pool, r); MD.resources.addItem(it, mats); got.push(MD.fmt(mats) + '× ' + MD.data.items[it].name); }
      return got;
    },
    /** What a reward spec would give at this realm, as text (for the UI). */
    rewardText(realm, spec, n) {
      n = n || 1; const R = C().rewards, i = CT.rewardStep(realm), out = ['≈' + spec.mins * n + ' min of Essence income'];
      const frags = Math.round(spec.frags * n * Math.pow(R.fragGrowth, i)), mats = Math.round(spec.mats * n * Math.pow(R.matGrowth, i));
      if (frags) out.push(MD.fmt(frags) + ' Realm Fragments'); if (mats && CT.materials(realm).length) out.push(MD.fmt(mats) + ' ' + MD.data.realms[realm].name + ' materials');
      return out.join(', ');
    },
    /** The furthest realm reached (Draft rewards scale with it). */
    topRealm() { const rs = CT.bossRealms(); return rs.length ? rs.reduce((a, b) => MD.data.realmOrder.indexOf(b) > MD.data.realmOrder.indexOf(a) ? b : a) : 'jura'; },
    unlockBack(id) { const s = CT.st(); if (s.backs[id]) return false; s.backs[id] = true; return true; },
    backs() { return ['slime', 'stomach', 'sage', 'conqueror'].concat(MD.data.realmOrder).filter(id => id === 'slime' || CT.st().backs[id]); },
    backDef(id) { const b = MD.data.cardBacks[id]; if (b) return b; const r = MD.data.realms[id]; return r ? { name: r.name, emblem: id, bg: 'linear-gradient(135deg,#1c1830,#3a3358)', text: 'Beat ' + (MD.data.enemies[CT.boss(id)] || {}).name + ' in a Skill Deck Duel.' } : MD.data.cardBacks.slime; },
    setBack(id) { if (CT.backs().indexOf(id) < 0) return false; CT.st().back = id; MD.bus.emit('cards:changed'); return true; },
    /** Close a finished game (after its result was shown). */
    close() { const g = CT.game(); if (!g || !g.result) return false; CT.st().game = null; MD.bus.emit('cards:changed'); return true; },
    end(result) { const g = CT.game(); g.result = result; MD.bus.emit('cards:changed'); MD.bus.emit('cards:ended', { mode: g.mode, result }); return result; },

    /* ================= Skill Deck Duel ================= */
    canDuel(realm) { return CT.unlocked() && !CT.busy() && CT.bossRealms().indexOf(realm) >= 0; },
    duelStart(realm, r) {
      if (!CT.canDuel(realm)) return null; r = rnd(r);
      const D = C().duel, m = CT.newMatch(shuffle(CT.deckCards(), r), CT.bossDeck(realm, C().deckSize, r), { hp: D.hp, hand: D.hand, turns: D.turns }, r);
      CT.st().game = { mode: 'duel', realm, boss: CT.boss(realm), m, result: null };
      MD.bus.emit('cards:changed');
      return CT.st().game;
    },
    /** Play a card in the current Duel or Draft fight. */
    play(i, r) {
      const g = CT.game(); if (!g || g.result || !g.m || (g.mode === 'draft' && g.phase !== 'fight')) return null;
      const c = CT.clash(g.m, i, r); if (!c) return null;
      if (g.m.over) { if (g.mode === 'duel') CT.duelEnd(r); else CT.draftFought(r); }
      MD.bus.emit('cards:changed');
      return c;
    },
    duelEnd(r) {
      const g = CT.game(), s = CT.st().duel, out = g.m.over, rewards = [];
      if (out === 'win') {
        s.wins++;
        const first = !s.beat[g.realm]; s.beat[g.realm] = (s.beat[g.realm] || 0) + 1;
        if (first) {
          rewards.push(...CT.give(g.realm, C().rewards.duelFirst, r));
          if (CT.unlockBack(g.realm)) rewards.push('the ' + MD.data.realms[g.realm].name + ' card back');
        } else if (CT.dailyLeft() > 0) {
          CT.useDaily(); rewards.push(...CT.give(g.realm, C().rewards.win, r));
        }
        MD.log('🃏 Skill Deck Duel: you beat ' + CT.name({ id: '!' + g.boss }) + (rewards.length ? ' (' + rewards.join(', ') + ').' : '. No rewarded wins left today.'), 'loot');
      } else { s.losses++; MD.log('🃏 Skill Deck Duel: ' + CT.name({ id: '!' + g.boss }) + (out === 'draw' ? ' fought you to a draw.' : ' won the duel.'), 'info'); }
      return CT.end({ outcome: out, rewards });
    },
    forfeit() {
      const g = CT.game(); if (!g || g.result) return false;
      if (g.mode === 'duel') { g.m.over = 'loss'; CT.duelEnd(); }
      else if (g.mode === 'draft') { if (g.m) g.m.over = 'loss'; CT.draftEnd(false); }
      else if (g.mode === 'conquest') { CT.st().conquest.losses++; CT.end({ outcome: 'loss', rewards: [], you: 0, foe: 9 }); }
      else if (g.mode === 'hl') return CT.hlCash();
      else if (g.mode === 'bj') return !!CT.bjStand();
      return true;
    },

    /* ================= Predator Draft ================= */
    /** Skills the draft may offer: any skill from a realm you have reached (secret skills only once you own them). */
    draftPool() {
      const secret = MD.abilities.secretAbilities();
      return Object.keys(MD.data.abilities).filter(id => {
        const d = MD.data.abilities[id], own = MD.abilities.owned(id);
        if ((d.hiddenUntilOwned || secret.has(id)) && !own) return false;
        const home = MD.statistics.homeOf('ability', id);
        return home ? MD.realms.reached(home) : own;
      });
    },
    draftTarget(floor) { const c = C().draft.curve; return c.base + c.per * (floor - 1); },
    draftOffer(floor, r) {
      const pool = CT.draftPool(), T = CT.draftTarget(floor) + C().draft.offerAbove;
      const near = pool.filter(id => Math.abs(CT.power(id, false) - T) <= 2);
      return sample(near.length >= C().draft.offer ? near : pool, C().draft.offer, r).map(id => CT.make(id, false));
    },
    canDraft() { return CT.unlocked() && !CT.busy(); },
    draftStart(r) {
      if (!CT.canDraft()) return null; r = rnd(r);
      const pool = CT.draftPool(), low = pool.filter(id => CT.power(id, false) <= 3);
      const deck = Array.from({ length: C().draft.start }, () => CT.make(pick(low.length ? low : pool, r), false));
      CT.st().game = { mode: 'draft', floor: 1, deck, phase: 'pick', offer: CT.draftOffer(1, r), devour: null, enemy: null, m: null, result: null };
      CT.st().draft.runs++;
      MD.bus.emit('cards:changed');
      return CT.st().game;
    },
    /** Floor enemies: monsters of the realms you have reached; the last floor is a realm boss. */
    draftEnemy(floor, r) {
      const realms = CT.bossRealms(); const realm = realms.length ? pick(realms, r) : 'jura';
      if (floor >= C().draft.floors) return CT.boss(realm);
      const z = pick(MD.data.realms[realm].zones.filter(z => !z.secret), r);
      return pick(z.pool, r).enemy;
    },
    /** Take offered card i (or -1 to skip) and fight this floor. */
    draftPick(i, r) {
      const g = CT.game(); if (!g || g.mode !== 'draft' || g.phase !== 'pick' || g.result) return false; r = rnd(r);
      if (i >= 0 && g.offer[i]) g.deck.push(g.offer[i]);
      g.offer = null;
      const N = C().draft, T = CT.draftTarget(g.floor), pool = CT.draftPool();
      g.enemy = CT.draftEnemy(g.floor, r);
      const foe = Array.from({ length: 8 }, () => CT.enemyCard(pick(pool, r), T, r));
      if (g.floor >= N.floors) foe[0] = { id: '!' + g.enemy, p: Math.round(T) + 3, el: MD.data.elements[(MD.data.enemies[g.enemy] || {}).element] ? MD.data.enemies[g.enemy].element : 'physical', k: 'attack' };
      g.m = CT.newMatch(shuffle(g.deck, r), shuffle(foe, r), { hp: N.hp, hand: N.hand, turns: N.turns, reshuffle: true }, r);
      g.phase = 'fight';
      MD.bus.emit('cards:changed');
      return true;
    },
    draftFought(r) {
      const g = CT.game();
      if (g.m.over !== 'win') return CT.draftEnd(false);
      if (g.floor >= C().draft.floors) return CT.draftEnd(true);
      const foeCards = g.m.foe.deck.concat(g.m.foe.hand, g.m.foe.disc).filter(c => c.id[0] !== '!');
      g.devour = MD.mgs.draftOffer(g, foeCards, sample(foeCards, C().draft.devour, rnd(r))); g.eats = MD.mgs.draftEats();
      g.phase = 'devour';
      return null;
    },
    /** Predator eats card i of the beaten enemy (or -1: nothing) and you climb a floor. */
    draftDevour(i, r) {
      const g = CT.game(); if (!g || g.mode !== 'draft' || g.phase !== 'devour' || g.result) return false;
      if (i >= 0 && g.devour[i]) { g.deck.push(g.devour[i]); g.eats = (g.eats || 1) - 1; if (g.eats > 0) { g.devour.splice(i, 1); if (g.devour.length) { MD.bus.emit('cards:changed'); return true; } } }
      g.devour = null; g.eats = 0; g.m = null; g.floor++; g.phase = 'pick'; g.offer = CT.draftOffer(g.floor, r);
      MD.bus.emit('cards:changed');
      return true;
    },
    draftEnd(clear) {
      const g = CT.game(), s = CT.st().draft, N = C().draft, cleared = clear ? g.floor : g.floor - 1, rewards = [];
      s.best = Math.max(s.best, cleared);
      if (clear) { s.clears++; if (CT.unlockBack('stomach')) rewards.push('the Inside the Stomach card back'); }
      if (cleared > 0 && CT.dailyLeft() > 0) { CT.useDaily(); const top = CT.topRealm(); rewards.unshift(...CT.give(top, C().rewards.draftFloor, null, cleared).concat(clear ? CT.give(top, C().rewards.draftClear) : [])); }
      g.phase = 'done';
      MD.log('🃏 Predator Draft: ' + (clear ? 'all ' + N.floors + ' floors cleared!' : cleared + ' floor' + (cleared === 1 ? '' : 's') + ' cleared.') + (rewards.length ? ' ' + rewards.join(', ') + '.' : ''), clear ? 'loot' : 'info');
      return CT.end({ outcome: clear ? 'win' : 'loss', rewards, floors: cleared });
    },

    /* ================= Realm Conquest ================= */
    canConquest(realm) { return CT.canDuel(realm); },
    conquestStart(realm, r) {
      if (!CT.canConquest(realm)) return null; r = rnd(r);
      const realms = CT.bossRealms(), W = MD.data.cardWheel, n = C().conquest.hand;
      const board = Array.from({ length: 9 }, () => ({ r: pick(realms, r), el: pick(W, r), o: null, c: null }));
      CT.st().game = { mode: 'conquest', realm, boss: CT.boss(realm), board, you: shuffle(CT.deckCards(), r).slice(0, n), foe: CT.bossDeck(realm, n, r, true), last: [], result: null };
      MD.bus.emit('cards:changed');
      return CT.st().game;
    },
    neighbours(i) { const x = i % 3, y = Math.floor(i / 3), out = []; if (x > 0) out.push(i - 1); if (x < 2) out.push(i + 1); if (y > 0) out.push(i - 3); if (y < 2) out.push(i + 3); return out; },
    cellPower(c, cell) { return c.p + (c.el === cell.el ? C().conquest.cellBonus : 0); },
    /** Cells a card would flip from cell i (it attacks every enemy neighbour it overpowers). */
    flips(board, i, card, who) {
      return CT.neighbours(i).filter(j => { const n = board[j]; return n.o && n.o !== who && CT.cellPower(card, board[i]) + (CT.beats(card.el, n.c.el) ? C().duel.advantage : 0) > CT.cellPower(n.c, n); });
    },
    place(g, hi, i, who) {
      const hand = g[who], card = hand.splice(hi, 1)[0], f = CT.flips(g.board, i, card, who);
      const pj = who === 'you' ? MD.mgs.planned(g, i, card, f) : null; if (pj != null) { f.push(pj); g.plannedAt = pj; }
      g.board[i].o = who; g.board[i].c = card; for (const j of f) g.board[j].o = who;
      g.last = [i].concat(f);
      return f;
    },
    /** The boss's move: the placement that flips the most, then the strongest card. */
    conquestFoe(r) {
      const g = CT.game(); let best = null;
      g.foe.forEach((c, hi) => g.board.forEach((cell, i) => { if (cell.o) return; const n = CT.flips(g.board, i, c, 'foe').length, sc = n * 10 + CT.cellPower(c, cell) * 0.5 - c.p * 0.3 + rnd(r)() * 0.5; if (!best || sc > best.sc) best = { hi, i, sc }; }));
      if (best) CT.place(g, best.hi, best.i, 'foe');
    },
    conquestPlace(hi, i, r) {
      const g = CT.game(); r = rnd(r);
      if (!g || g.mode !== 'conquest' || g.result || !g.you[hi] || !g.board[i] || g.board[i].o) return false;
      CT.place(g, hi, i, 'you');
      if (g.board.some(c => !c.o) && g.foe.length) CT.conquestFoe(r);
      if (g.board.every(c => c.o)) CT.conquestEnd(r);
      MD.bus.emit('cards:changed');
      return true;
    },
    conquestEnd(r) {
      const g = CT.game(), s = CT.st().conquest, rewards = [];
      const you = g.board.filter(c => c.o === 'you').length + g.you.length, foe = g.board.filter(c => c.o === 'foe').length + g.foe.length;
      const out = you > foe ? 'win' : you < foe ? 'loss' : 'draw';
      if (out === 'win') {
        s.wins++;
        if (g.board.every(c => c.o === 'you')) { s.sweeps++; if (CT.unlockBack('conqueror')) rewards.push('the Nine Worlds card back'); }
        if (CT.dailyLeft() > 0) { CT.useDaily(); rewards.unshift(...CT.give(g.realm, C().rewards.win, r)); }
      } else if (out === 'loss') s.losses++; else s.draws++;
      MD.log('🃏 Realm Conquest against ' + CT.name({ id: '!' + g.boss }) + ': ' + you + '–' + foe + (out === 'win' ? ', you win' : out === 'loss' ? ', you lose' : ', a draw') + (rewards.length ? ' (' + rewards.join(', ') + ').' : '.'), out === 'win' ? 'loot' : 'info');
      return CT.end({ outcome: out, rewards, you, foe });
    },

    /* ================= Great Sage's Gamble ================= */
    stake(i) { const G = C().gamble, m = G.stakes[i]; if (m == null) return 0; return Math.max(G.minStake, Math.floor(MD.resources.income().essence.total * 60 * m)); },
    luck() { return Math.max(0, MD.stats.get().luck || 0); },
    edge() { const e = C().gamble.edge; return Math.max(e.min, e.base - e.perLuck * CT.luck()); },
    bjSave() { const b = C().gamble.bj; return Math.min(b.saveMax, b.saveBase + b.savePerLuck * CT.luck()); },
    canGamble(i) { const s = CT.stake(i); return CT.unlocked() && !CT.busy() && s > 0 && MD.resources.canAfford('essence', s); },
    pay(n) { if (n > 0) MD.resources.add('essence', n); },
    /** A gamble card: a value and a skill you own to show it with. */
    gcard(v, r) { const ids = CT.ownedIds(); return { v, id: ids.length ? pick(ids, r) : 'predator' }; },

    /* Higher or Lower: guess the next card; each right guess multiplies the pot at fair odds minus the edge. Ties push. */
    hlOdds(cur, dir) { const n = C().gamble.hl.ranks, k = dir === 'hi' ? n - cur : cur - 1; return k / (n - 1); },
    hlMult(cur, dir) { const p = CT.hlOdds(cur, dir); return p > 0 ? (1 - CT.game().edge) / p : 0; },
    hlStart(i, r) {
      if (!CT.canGamble(i)) return null; r = rnd(r);
      const stake = CT.stake(i); MD.resources.spend('essence', stake);
      CT.st().game = { mode: 'hl', stake, pot: stake, cur: CT.gcard(1 + Math.floor(r() * C().gamble.hl.ranks), r), step: 0, edge: CT.edge(), last: null, result: null };
      CT.st().gamble.staked += stake;
      MD.bus.emit('cards:changed');
      return CT.st().game;
    },
    hlGuess(dir, r) {
      const g = CT.game(), H = C().gamble.hl; r = rnd(r);
      if (!g || g.mode !== 'hl' || g.result || (dir !== 'hi' && dir !== 'lo') || CT.hlOdds(g.cur.v, dir) <= 0) return null;
      const mult = CT.hlMult(g.cur.v, dir), nx = CT.gcard(1 + Math.floor(r() * H.ranks), r);
      g.last = { from: g.cur.v, to: nx.v, dir };
      if (nx.v === g.cur.v) { g.last.push = true; g.cur = nx; MD.bus.emit('cards:changed'); return g.last; }
      const right = dir === 'hi' ? nx.v > g.cur.v : nx.v < g.cur.v;
      g.cur = nx;
      if (!right && MD.mgs.sageTier() >= 3 && !g.ciel) { g.ciel = true; g.last.push = true; g.last.ciel = true; MD.bus.emit('cards:changed'); return g.last; } // Ciel rewrites one miss a game
      if (!right) { g.pot = 0; g.last.right = false; CT.end({ outcome: 'loss', rewards: [], paid: 0 }); return g.last; }
      g.last.right = true; g.pot = Math.floor(g.pot * mult); g.step++;
      const s = CT.st().gamble; s.hlBest = Math.max(s.hlBest, g.step);
      if (g.step >= H.maxSteps && CT.unlockBack('sage')) MD.log('🃏 Great Sage\'s Ledger card back unlocked: ten steps without a miss.', 'loot');
      if (g.step >= H.maxSteps || g.pot >= g.stake * H.maxMult) CT.hlCash();
      else MD.bus.emit('cards:changed');
      return g.last;
    },
    hlCash() {
      const g = CT.game(); if (!g || g.mode !== 'hl' || g.result) return false;
      CT.pay(g.pot); CT.st().gamble.paid += g.pot; if (g.step > 0) CT.st().gamble.hlWins++;
      MD.log('🃏 Higher or Lower: cashed out ◆ ' + MD.fmt(g.pot) + ' after ' + g.step + ' step' + (g.step === 1 ? '' : 's') + '.', g.pot > g.stake ? 'loot' : 'info');
      CT.end({ outcome: g.pot > g.stake ? 'win' : g.pot === g.stake ? 'draw' : 'loss', rewards: [], paid: g.pot });
      return true;
    },

    /* Twenty-One: cards 1–11; Great Sage (the dealer) shows one card and draws to 17. Two-card 21 pays 3:2, five cards
       without going over win outright. Luck: when a card would bust you, a small chance Great Sage "re-reads" it. */
    total(cards) { return cards.reduce((a, c) => a + c.v, 0); },
    bjDraw(r) { return CT.gcard(1 + Math.floor(r() * C().gamble.bj.values), r); },
    bjStart(i, r) {
      if (!CT.canGamble(i)) return null; r = rnd(r);
      const stake = CT.stake(i); MD.resources.spend('essence', stake);
      const g = CT.st().game = { mode: 'bj', stake, you: [CT.bjDraw(r), CT.bjDraw(r)], dealer: [CT.bjDraw(r), CT.bjDraw(r)], saved: 0, result: null };
      CT.st().gamble.staked += stake; CT.st().gamble.bjHands++;
      if (CT.total(g.you) === 21) CT.bjSettle(CT.total(g.dealer) === 21 ? 'push' : 'natural');
      MD.bus.emit('cards:changed');
      return g;
    },
    bjHit(r) {
      const g = CT.game(), B = C().gamble.bj; r = rnd(r);
      if (!g || g.mode !== 'bj' || g.result) return null;
      let c = CT.bjDraw(r);
      if (CT.total(g.you) + c.v > 21 && r() < CT.bjSave()) { c = CT.bjDraw(r); g.saved++; }
      g.you.push(c);
      const t = CT.total(g.you);
      if (t > 21) CT.bjSettle('bust');
      else if (g.you.length >= B.trick) CT.bjSettle('trick');
      else if (t === 21) CT.bjStand(r);
      MD.bus.emit('cards:changed');
      return c;
    },
    bjStand(r) {
      const g = CT.game(), B = C().gamble.bj; r = rnd(r);
      if (!g || g.mode !== 'bj' || g.result) return null;
      while (CT.total(g.dealer) < B.dealerStands) g.dealer.push(CT.bjDraw(r));
      const y = CT.total(g.you), d = CT.total(g.dealer);
      return CT.bjSettle(d > 21 || y > d ? 'win' : y < d ? 'loss' : 'push');
    },
    bjSettle(how) {
      const g = CT.game(), B = C().gamble.bj, s = CT.st().gamble;
      const paid = how === 'natural' ? Math.floor(g.stake * (1 + B.natural)) : how === 'win' || how === 'trick' ? g.stake * 2 : how === 'push' ? g.stake : 0;
      CT.pay(paid); s.paid += paid; if (how === 'trick') s.tricks++;
      const text = { natural: 'Twenty-One in two cards', win: 'you beat Great Sage', trick: 'five cards without going over', push: 'a push', bust: 'bust', loss: 'Great Sage wins' }[how];
      MD.log('🃏 Twenty-One: ' + text + (paid ? ' (◆ ' + MD.fmt(paid) + ' back).' : '.'), paid > g.stake ? 'loot' : 'info');
      MD.bus.emit('cards:changed');
      return CT.end({ outcome: paid > g.stake ? 'win' : paid === g.stake ? 'draw' : 'loss', how, rewards: [], paid });
    },

    /* ================= Save ================= */
    /** Clean state.cards on load: a broken game in progress is dropped (a gamble's stake is returned). */
    sanitize(st) {
      const s = st.cards, KEYS = { duel: ['wins', 'losses'], draft: ['runs', 'best', 'clears'], conquest: ['wins', 'losses', 'draws', 'sweeps'], gamble: ['hlBest', 'hlWins', 'bjHands', 'tricks', 'staked', 'paid'] };
      for (const k in KEYS) for (const f of KEYS[k]) s[k][f] = Math.max(0, Math.floor(+s[k][f] || 0));
      s.auto = s.auto !== false;
      s.deck = Array.isArray(s.deck) ? s.deck.filter(id => typeof id === 'string' && MD.data.abilities[id]).slice(0, C().deckSize) : [];
      if (!s.backs || typeof s.backs !== 'object') s.backs = {};
      for (const k in s.backs) if (!(MD.data.cardBacks[k] || MD.data.realms[k]) || !s.backs[k]) delete s.backs[k]; else s.backs[k] = true;
      if (typeof s.back !== 'string' || !(s.back === 'slime' || s.backs[s.back])) s.back = 'slime';
      if (!s.daily || typeof s.daily !== 'object') s.daily = { day: '', n: 0 }; s.daily.day = String(s.daily.day || ''); s.daily.n = Math.max(0, Math.floor(+s.daily.n || 0));
      const b = s.duel.beat; for (const k in b) if (!MD.data.realms[k] || !(b[k] > 0)) delete b[k]; else b[k] = Math.floor(b[k]);
      if (s.game && !CT.validGame(s.game)) {
        const g = s.game; if (g && (g.mode === 'hl' || g.mode === 'bj') && isFinite(g.stake) && g.stake > 0 && !g.result) st.resources.essence += g.stake;
        s.game = null;
      }
    },
    validGame(g) {
      const V = CT.valid, cards = a => Array.isArray(a) && a.every(V);
      const match = m => m && typeof m === 'object' && ['you', 'foe'].every(k => m[k] && isFinite(m[k].hp) && isFinite(m[k].max) && isFinite(m[k].mod) && cards(m[k].deck) && cards(m[k].hand) && cards(m[k].disc)) && isFinite(m.turn) && isFinite(m.limit) && Array.isArray(m.log);
      if (!g || typeof g !== 'object') return false;
      if (g.mode === 'duel') return !!(MD.data.realms[g.realm] && MD.data.enemies[g.boss] && match(g.m));
      if (g.mode === 'draft') return cards(g.deck) && g.floor >= 1 && g.floor <= C().draft.floors && (g.phase === 'pick' ? cards(g.offer) : g.phase === 'fight' ? match(g.m) : g.phase === 'devour' ? cards(g.devour) : g.phase === 'done' && !!g.result);
      if (g.mode === 'conquest') return !!(MD.data.realms[g.realm] && MD.data.enemies[g.boss] && Array.isArray(g.board) && g.board.length === 9 && g.board.every(c => c && MD.data.elements[c.el] && (c.o === null || ((c.o === 'you' || c.o === 'foe') && V(c.c)))) && cards(g.you) && cards(g.foe));
      const gc = c => c && isFinite(c.v) && c.v >= 1 && typeof c.id === 'string';
      if (g.mode === 'hl') return isFinite(g.stake) && isFinite(g.pot) && isFinite(g.edge) && gc(g.cur);
      if (g.mode === 'bj') return isFinite(g.stake) && Array.isArray(g.you) && g.you.every(gc) && Array.isArray(g.dealer) && g.dealer.every(gc);
      return false;
    }
  };
})(window.MD);

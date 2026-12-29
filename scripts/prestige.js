/* prestige.js — Reincarnation (Phase 4b).
   A True Demon Lord can reincarnate: the current life's progress becomes Souls (resources.prestige), spent in the
   Soul Tree for permanent upgrades. Abilities, unique skills, gear, analysis and records are kept; the world resets.
   state.prestige = { count, totalSouls, tree:{ [nodeId]: level }, lifeEssence0: stats.essenceEarned at life start, best:{ souls } } */
(function (MD) {
  'use strict';

  /* Soul Tree. cost(level) = base × growth^level. `max` caps the level. Effects are read by stats.js and below. */
  MD.data.soulTree = {
    soulResonance: { name: 'Soul Resonance', icon: '◆', max: 20, base: 2, growth: 1.35, text: l => '+' + (25 * l) + '% Essence income', mods: l => ({ essencePct: 0.25 * l }) },
    magiculeDensity: { name: 'Magicule Density', icon: '⚔', max: 20, base: 3, growth: 1.4, text: l => '+' + (10 * l) + '% ATK and max HP', mods: l => ({ atkPct: 0.1 * l, hpPct: 0.1 * l }) },
    sageMemory: { name: 'Great Sage\'s Memory', icon: '◉', max: 10, base: 3, growth: 1.45, text: l => '+' + (20 * l) + '% research speed and Research Data', mods: l => ({ researchPct: 0.2 * l, researchSpeedPct: 0.2 * l }) },
    predatorHunger: { name: 'Predator\'s Hunger', icon: '🍖', max: 10, base: 3, growth: 1.45, text: l => '+' + (15 * l) + '% materials', mods: l => ({ materialPct: 0.15 * l }) },
    swiftAscent: { name: 'Swift Ascent', icon: '⬆', max: 5, base: 5, growth: 1.8, text: l => 'Start each life at level ' + (1 + 5 * l), mods: () => ({}) },
    headStart: { name: 'Head Start', icon: '💰', max: 5, base: 4, growth: 1.8, text: l => 'Start each life with ' + MD.fmt(Math.pow(10, 3 + l)) + ' Essence', mods: () => ({}) },
    akashicRecords: { name: 'Akashic Records', icon: '📚', max: 2, base: 15, growth: 3, text: l => l >= 2 ? 'Keep all research (repeatables included)' : l === 1 ? 'Keep automation research' : '', mods: () => ({}) },
    sageEcho: { name: 'Great Sage\'s Echo', icon: '🜁', max: 5, base: 6, growth: 1.8, text: l => 'Great Sage keeps up to level ' + (1 + 3 * l) + ' when you are reborn', mods: () => ({}) },
    realmMemory: { name: 'Realm Memory', icon: '◎', max: 1, base: 20, growth: 1, text: () => 'Keep realm unlocks (zones and raids still reset)', mods: () => ({}) },
    extraSlot: { name: 'Expanded Soul', icon: '✦', max: 1, base: 40, growth: 1, text: () => '+1 ability slot (permanent)', mods: () => ({}) }
  };
  const AUTOMATION_RESEARCH = ['autocast', 'autoAdvance', 'scentTracking', 'autoBuy', 'autoSynth', 'researchQueue', 'autoKeys', 'jitSynth', 'towerAutomation', 'grailProtocol', 'sealTactics', 'shardLedger'];

  const P = MD.prestige = {
    st() { return MD.state.prestige; },
    souls() { return MD.state.resources.prestige; },
    level(id) { return P.st().tree[id] || 0; },
    count() { return P.st().count; },

    /* ---------- Souls from this life ---------- */
    canReincarnate() { return MD.evolution.ev().species >= 3 && !MD.raids.active() && !MD.dungeons.active() && !MD.tower.active() && !MD.grailWar.active() && !MD.simrun.active(); },
    lifeEssence() { return Math.max(0, MD.state.stats.essenceEarned - P.st().lifeEssence0); },
    /** Breakdown of the Souls a reincarnation would give now. */
    preview() {
      const st = MD.state, parts = [];
      const bosses = Object.values(st.realm.progress).reduce((n, p) => n + Object.keys(p.bossesDefeated || {}).length, 0);
      const raids = Object.keys(st.raids.cleared).filter(k => st.raids.cleared[k] > 0).length;
      const dsum = Object.values(st.dungeons.best).reduce((a, b) => a + b, 0);
      parts.push({ label: 'Level ' + st.player.level, n: Math.floor(st.player.level / 5) });
      parts.push({ label: bosses + ' zone bosses defeated', n: 2 * bosses });
      parts.push({ label: raids + ' raids cleared', n: 5 * raids });
      parts.push({ label: MD.fmt(P.lifeEssence()) + ' Essence earned this life', n: Math.floor(2 * Math.max(0, Math.log10(Math.max(1, P.lifeEssence())) - 6)) });
      parts.push({ label: 'Tower record: floor ' + st.tower.best, n: Math.floor(st.tower.best / 5) });
      parts.push({ label: 'Dungeon depths (sum ' + dsum + ')', n: Math.floor(dsum / 5) });
      const base = parts.reduce((a, b) => a + b.n, 0);
      const mult = (1 + (MD.evolution.tier('predator') >= 2 ? 0.2 : 0) + (MD.evolution.tier('predator') >= 3 ? 0.5 : 0)) * MD.ascension.soulMult(); // Soul Forge (Dragon Tree)
      return { parts, base, mult, total: Math.floor(base * mult) };
    },

    /** force (IRONMAN): a defeat ends the life even before reincarnation is normally open. */
    reincarnate(force, soulMult) { // soulMult: Truck-kun's Bumper
      if (force ? (MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) : !P.canReincarnate()) return false;
      const st = MD.state, pr = P.st(), gain = Math.floor(P.preview().total * (soulMult || 1)), ev = st.evolution;
      // Souls
      st.resources.prestige += gain; pr.totalSouls += gain; pr.count++;
      pr.best.souls = Math.max(pr.best.souls || 0, gain); pr.best.level = Math.max(pr.best.level || 0, st.player.level); // Statistics: highest level
      // Evolution: species, archetype nodes and ranks reset, every EP spent on them is refunded
      let refund = 0;
      for (let i = 1; i <= ev.species; i++) refund += MD.data.species[i].cost;
      for (const t in ev.nodes) for (let i = 0; i < ev.nodes[t]; i++) refund += MD.data.archetypes[t].nodes[i].cost;
      for (const t in ev.ranks || {}) if (MD.data.archetypes[t]) refund += MD.evolution.rankSpent(t); // archetype ranks too (Attuned Paths keep their choice)
      ev.species = 0; ev.nodes = {}; ev.ranks = {}; if (ev.paths) ev.paths.until = 0;
      st.resources.evoPoints += refund;
      // The world resets
      const sw = P.level('swiftAscent'), hs = P.level('headStart');
      st.player.level = 1 + 5 * sw + MD.ascension.startLevels(); st.player.xp = 0; // True Dragon Form
      st.resources.essence = hs ? Math.pow(10, 3 + hs) : 0; st.resources.research = 0;
      const vault = MD.utility.carry(); // Treasury Guardian: part of the vault material survives
      const coin = st.items.marksmanCoin || 0; // ULTRAKILL: the Marksman Coin is kept (a keepsake, not a material)
      st.upgrades = {}; st.items = coin > 0 ? { marksmanCoin: Math.min(1, coin) } : {};
      if (vault) { st.items[vault.item] = (st.items[vault.item] || 0) + vault.n; MD.log('🎩 Pandora\'s Actor salutes: ' + vault.n + '× ' + MD.data.items[vault.item].name + ' kept safe in the Treasury.', 'loot'); }
      st.predator.level = 1; st.predator.xp = 0;
      st.sage.level = Math.min(st.sage.level, 1 + 3 * P.level('sageEcho')); st.sage.xp = 0; // Great Sage's Echo keeps some of its levels
      if (MD.sage.recall(st.sage)) MD.log('◉ Great Sage remembers its bestiary: it starts this life at level ' + st.sage.level + '.', 'sage'); // analysis is kept, so its XP is too
      const R = st.sage.research, ak = Math.max(P.level('akashicRecords'), MD.ascension.keepAutomation() ? 1 : 0); // Eternal Memory
      R.slots = []; R.queue = [];
      if (ak < 2) {
        const keep = {}; if (ak >= 1) for (const id of AUTOMATION_RESEARCH) if (R.done[id]) keep[id] = true;
        R.done = keep; R.levels = {};
        // kept research keeps its path (its prerequisites)
        const close = id => { for (const q of MD.data.research[id].req) if (!R.done[q]) { R.done[q] = true; close(q); } };
        for (const id in keep) close(id);
      }
      const unlocked = P.level('realmMemory') || MD.ascension.keepRealms() ? st.realm.unlocked : { jura: true };
      st.realm = { current: 'jura', zone: 'sealedCave', unlocked: Object.assign({}, unlocked, { jura: true }), progress: { jura: { frontier: 'sealedCave', zoneKills: {}, bossesDefeated: {}, lastZone: 'sealedCave' } } };
      st.raids.cleared = {}; st.raids.best = {}; st.raids.inProgress = null;
      st.expeditions.slots = [];
      st.guild.quests = [];
      st.dungeons.run = null; st.tower.climb = null;
      st.tempest.buildings = {}; st.tempest.posts = {}; st.tempest.potionT = 0; // the town is rebuilt; your named allies stay
      // Ciel's operations need cleared raids / opened dungeons again: switch them off instead of failing later
      if (st.ciel.dungeon.on || st.ciel.raid.on) { st.ciel.dungeon.on = false; st.ciel.raid.on = false; MD.log('◈ Ciel paused her operations: this life has to clear its dungeons and raids again.', 'sage'); }
      st.walpurgis.current = null; // a banquet in progress is abandoned (favour stays)
      st.kaguya.fans = 0; st.kaguya.hype = 0; st.kaguya.encore = 0; // a new life is a new channel (best rank, counters and the Happy Ending stay)
      MD.tes.rebirth(); // a new prisoner: sign, crime, streak, souls and the Totem's bonus of this life go; names, titles, counters and choices stay
      st.trust.value = 0; st.zenkai.stacks = 0; st.heroAssoc.points = 0; // Zenkai lives in the body: a new body starts over (best is remembered) // a reborn slime has no reputation (best Trust is remembered; hero powers stay)
      MD.system.onReincarnate(); // the System stays; an unfinished Job Change trial is cancelled
      MD.simrun.onReincarnate(); // records stay; an open run (only possible in a forced reset) ends
      st.den.hand = null; st.den.match = null; // an unfinished hand is folded, an unfinished match forfeited
      if (st.cards.game && (st.cards.game.mode === 'hl' || st.cards.game.mode === 'bj')) st.cards.game = null; // an unfinished gamble is lost like a Den hand (card games keep going)
      st.den.games.cat.bet = null; st.den.games.coin.game = null; st.den.games.baseball.game = null; // …and every other unfinished Den game
      // Kept on purpose: Holy Grail War titles and Grail Blessing, Shion's cooking (and the current meal), tarot destinies,
      // the Arrow's record, Stands/Servants (they are abilities). Materials (Grail Shards, Arrow Fragments, Tarot Cards) reset.
      pr.lifeEssence0 = st.stats.essenceEarned;
      // Loadout fits the new slot count
      const slots = MD.evolution.slotCount();
      st.loadout = st.loadout.filter(Boolean).slice(0, slots); while (st.loadout.length < slots) st.loadout.push(null);
      MD.combat.reset(); MD.stats.invalidate();
      const s = MD.stats.get(); st.player.hp = s.maxHp; st.player.mana = s.maxMana;
      MD.log('REINCARNATION ' + pr.count + ': +' + gain + ' Souls. You wake up in a sealed cave… again. Everything you learned is still with you.', 'level');
      MD.bus.emit('prestige:done', { gain, count: pr.count });
      MD.bus.emit('state:loaded', { source: 'prestige' });
      MD.saveManager.save();
      return gain;
    },

    /* ---------- Soul Tree ---------- */
    cost(id) { const n = MD.data.soulTree[id]; return Math.ceil(n.base * Math.pow(n.growth, P.level(id))); },
    canBuy(id) { const n = MD.data.soulTree[id]; return !!n && P.level(id) < n.max && P.souls() >= P.cost(id); },
    buy(id) {
      if (!P.canBuy(id)) return false;
      MD.state.resources.prestige -= P.cost(id);
      P.st().tree[id] = P.level(id) + 1;
      if (id === 'extraSlot') while (MD.state.loadout.length < MD.evolution.slotCount()) MD.state.loadout.push(null);
      MD.stats.invalidate();
      MD.bus.emit('prestige:changed');
      return true;
    },
    /** Summed Soul Tree modifiers (read by stats.js). */
    mods() {
      const out = {};
      for (const id in P.st().tree) { const l = P.st().tree[id], n = MD.data.soulTree[id]; if (!n || !l) continue; const m = n.mods(l); for (const k in m) out[k] = (out[k] || 0) + m[k]; }
      return out;
    }
  };
})(window.MD);

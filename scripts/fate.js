/* fate.js — the Servant slot, Noble Phantasms, Command Seals and class affinity (Fate realm).
   state.servant = abilityId|null · state.fate = { seals, sealT }
   The NP gauge (FT.np, 0–100) is transient: it fills from basic attacks, casts and hits taken, and carries between fights. */
(function (MD) {
  'use strict';
  const CFG = () => MD.data.fateConfig;

  const FT = MD.fate = {
    np: 0,
    st() { return MD.state.fate; },
    isServant(id) { const d = MD.data.abilities[id]; return !!(d && d.servant); },
    servant() {
      if (MD.grailWar && MD.grailWar.drafting()) return MD.grailWar.draftServant(); // Grail Draft: the Servant you sent (or none between matches)
      const id = MD.state.servant; return id && FT.isServant(id) && MD.abilities.owned(id) ? id : null;
    },
    /** Grail Draft: this Servant fights at the draft's fixed power (no levels, mastery or ascension). */
    drafted(id) { return !!(MD.grailWar && MD.grailWar.drafting() && MD.grailWar.draftServant() === id); },
    cls(id) { const d = MD.data.abilities[id || FT.servant()]; return d && d.servant ? d.servant : null; },
    owned() { return Object.keys(MD.state.abilities).filter(id => FT.isServant(id) && MD.abilities.owned(id)); },
    summon(id) {
      if (!FT.isServant(id) || !MD.abilities.owned(id) || MD.grailWar.drafting()) return false;
      if (MD.state.servant !== id) { FT.np = 0; if (id === 'meltlilith') { const L = MD.data.meltLines.summon; MD.log('💧 ' + L[Math.floor(Math.random() * L.length)], 'level'); } } // a new contract starts with an empty gauge
      MD.state.servant = id; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true;
    },
    dismiss() { if (!MD.state.servant || MD.grailWar.drafting()) return false; MD.state.servant = null; FT.np = 0; MD.stats.invalidate(); MD.bus.emit('loadout:changed'); return true; },

    /* ---------- Class skills (read by stats.js) ---------- */
    mods() {
      const c = FT.cls(), id = FT.servant(), out = {};
      const add = (base, k) => { for (const key in base) { const v = base[key]; if (key === 'resist') { out.resist = out.resist || {}; for (const e in v) out.resist[e] = (out.resist[e] || 0) + v[e] * k; } else out[key] = (out[key] || 0) + v * k; } };
      if (c && id) {
        add(MD.data.servantClasses[c].mods, 1 + MD.data.ascensionConfig.classSkillPer * FT.ascension(id));
        const asc = FT.ascension(id); if (asc) out.npGainPct = (out.npGainPct || 0) + MD.data.ascensionConfig.npGainPer * asc;
      }
      const ins = FT.installed(); if (ins && ins !== (id ? c : null)) add(MD.data.servantClasses[ins].mods, 1); // Kaleido Liner: Install a Class Card
      return out;
    },
    /* ---------- Meltlilith: heart (bond), numbness, Crime Ballet, Melt Virus ---------- */
    melt() { const m = MD.state.melt; return m && typeof m === 'object' ? m : (MD.state.melt = { heart: 0, bosses: 0 }); },
    heart() { return Math.min(MD.data.meltConfig.heartMax, FT.melt().heart || 0); },
    heartMax() { return FT.heart() >= MD.data.meltConfig.heartMax; },
    addHeart(n, why) {
      const m = FT.melt(), max = MD.data.meltConfig.heartMax; if (m.heart >= max) return false;
      m.heart = Math.min(max, m.heart + n);
      MD.log('💧 Meltlilith\'s heart ' + m.heart + '/' + max + (why ? ' (' + why + ')' : '') + ': ' + MD.data.meltLines.heart[m.heart - 1], 'level');
      MD.bus.emit('melt:heart', { heart: m.heart }); return true;
    },
    /** The Noble Phantasm's name (Meltlilith's upgraded NP at a full heart). */
    npName(id) { const d = MD.data.abilities[id]; return d.npHeart && FT.heartMax() && !FT.drafted(id) ? d.npHeart : d.np; },
    /** The summoned Servant's quirk flags: numb (stun/fear slide off, potions weaker), ballet (evades), meltVirus (drain). */
    quirk(k) { const id = FT.servant(); return !!(id && MD.data.abilities[id][k]); },
    virusCap() { const V = MD.data.meltConfig.virus; return MD.evolution.synergy('twoHungers') ? V.capHunger : V.cap; },
    /* ---------- Kaleido Liner (Prisma☆Illya): barrier at the start of a fight (combat.spawn), Install a Class Card ---------- */
    kaleido() { return !!(MD.state && MD.state.abilities.kaleidoLiner); },
    installed() { const c = MD.state && MD.state.fate.install; return FT.kaleido() && c && MD.data.kaleidoConfig.cards.indexOf(c) >= 0 ? c : null; },
    install(c) {
      if (!FT.kaleido() || (c && MD.data.kaleidoConfig.cards.indexOf(c) < 0)) return false;
      MD.state.fate.install = c || null; MD.stats.invalidate(); MD.bus.emit('loadout:changed');
      if (c) MD.log('Install: ' + MD.data.servantClasses[c].name + ' Class Card — ' + MD.data.servantClasses[c].skill + '.', 'level');
      return true;
    },

    /* ---------- Ascension (Masterwork Servants) ---------- */
    ascension(id) { return FT.drafted(id) ? 0 : (MD.state.ascension && MD.state.ascension[id]) || 0; },
    /** Ascension stage as owned (UI, ascending) — ascension() is what applies right now (0 in a draft). */
    stageOwned(id) { return (MD.state.ascension && MD.state.ascension[id]) || 0; },
    powerMult(id) { return 1 + MD.data.ascensionConfig.powerPer * FT.ascension(id); },
    /** Highest ascension stage: 4 (Masterwork), 5 once the Holy Grail is claimed (Ryuudou Great Cavern, floor 200). */
    maxAsc(st) { st = st || MD.state; const m = st && st.dungeons && st.dungeons.milestones; return MD.data.ascensionConfig.max + (m && m['grailCavern:abyss'] ? 1 : 0); },
    ascendCost(id) { const n = FT.stageOwned(id), c = MD.data.ascensionConfig; return n >= FT.maxAsc() ? null : c.stages[n]; },
    ascendCheck(id) {
      const st = MD.state, c = FT.ascendCost(id), why = [];
      if (!FT.isServant(id) || !MD.abilities.owned(id)) return { ok: false, why: ['Not your Servant'] };
      if (!c) return { ok: false, why: ['Masterwork reached'] };
      if (MD.abilities.masteryLevel(id) < c.mastery) why.push('Mastery ' + c.mastery + ' (now ' + MD.abilities.masteryLevel(id) + ')');
      if (MD.resources.itemCount('grailShard') < c.shards) why.push(c.shards + ' Grail Shards');
      if (!MD.resources.canAfford('essence', c.essence)) why.push(MD.fmt(c.essence) + ' Essence');
      for (const it in c.mats) if (MD.resources.itemCount(it) < c.mats[it]) why.push(c.mats[it] + ' ' + MD.data.items[it].name);
      return { ok: !why.length, why };
    },
    ascend(id) {
      if (!FT.ascendCheck(id).ok) return false;
      const c = FT.ascendCost(id), st = MD.state;
      MD.resources.spendItem('grailShard', c.shards); MD.resources.spend('essence', c.essence);
      for (const it in c.mats) MD.resources.spendItem(it, c.mats[it]);
      st.ascension[id] = FT.stageOwned(id) + 1;
      MD.stats.invalidate();
      const n = st.ascension[id], max = MD.data.ascensionConfig.max;
      MD.log('⚜ ' + MD.data.abilities[id].name + ' ascends to stage ' + n + (n > max ? ' — the Holy Grail\'s wish, beyond Masterwork!' : n >= max ? ' — a Masterwork Servant!' : '.'), 'level');
      MD.bus.emit('servant:ascended', { id, stage: n });
      return true;
    },

    /* ---------- Class affinity ---------- */
    /** { deal, take } multipliers against an enemy definition. */
    affinity(def, cls) { // cls: a class to test instead of the summoned Servant's (Grail Draft: who to send)
      const ec = def && def.traits && def.traits.servantClass, mine = cls !== undefined ? cls : FT.servant() ? FT.cls() : null, C = CFG();
      let deal = 1, take = 1;
      if (!ec) return { deal, take, text: '' };
      if (!mine) return { deal: C.grailRule, take: 1, text: 'no Servant: you deal ' + Math.round(C.grailRule * 100) + '%' };
      const SCx = MD.data.servantClasses;
      if (mine === 'alterEgo' || ec === 'alterEgo') { // Alter Ego: strong vs Rider/Caster/Assassin, weak vs Saber/Archer/Lancer
        const other = mine === 'alterEgo' ? ec : mine, AE = SCx.alterEgo;
        let d = 1, t = 1, tag = 'neutral';
        if (mine === 'alterEgo' && ec === 'alterEgo') tag = 'neutral';
        else if ((mine === 'alterEgo' && AE.strong.indexOf(other) >= 0) || (ec === 'alterEgo' && AE.weak.indexOf(other) >= 0)) { d = C.advantage.deal; t = C.advantage.take; tag = 'class advantage'; }
        else if ((mine === 'alterEgo' && AE.weak.indexOf(other) >= 0) || (ec === 'alterEgo' && AE.strong.indexOf(other) >= 0)) { d = C.disadvantage.deal; t = C.disadvantage.take; tag = 'class disadvantage'; }
        if (other === 'berserker') { d *= C.berserker.deal; t *= C.berserker.take; tag = 'berserk exchange'; }
        return { deal: d, take: t, text: tag + ' (deal ×' + d.toFixed(2) + ', take ×' + t.toFixed(2) + ')' };
      }
      if (mine === 'avenger') { const vs = ec === 'ruler', d = vs ? C.avenger.vsRuler : C.avenger.deal, t = vs ? C.advantage.take : 1;
        return { deal: d, take: t, text: (vs ? 'Avenger beats Ruler' : 'Avenger: vengeance') + ' (deal ×' + d.toFixed(2) + ', take ×' + t.toFixed(2) + ')' }; }
      if (mine === 'ruler' && ec === 'avenger') return { deal: C.disadvantage.deal, take: C.disadvantage.take, text: 'class disadvantage: Avenger beats Ruler (deal ×' + C.disadvantage.deal.toFixed(2) + ', take ×' + C.disadvantage.take.toFixed(2) + ')' };
      if (mine === 'ruler') return { deal: 1, take: C.rulerTake, text: 'Ruler: neutral (deal ×1.00, take ×' + C.rulerTake.toFixed(2) + ')' };
      if (mine === 'berserker') { deal *= C.berserker.deal; take *= C.berserker.take; }
      if (ec === 'berserker') { deal *= C.berserker.deal; take *= C.berserker.take; }
      const SC = MD.data.servantClasses;
      const ca = MD.sage.has('classAnalysis'); // Class Analysis research: sharper advantage, softer disadvantage
      if (SC[ec].extra || SC[ec].ruler) return { deal, take, text: 'neutral (deal ×' + deal.toFixed(2) + ', take ×' + take.toFixed(2) + ')' }; // Ruler/Avenger enemies sit outside the triangle
      if (SC[mine].beats === ec) { deal *= ca ? 1.75 : C.advantage.deal; take *= C.advantage.take; }
      else if (SC[ec].beats === mine) { deal *= C.disadvantage.deal; take *= ca ? 1.3 : C.disadvantage.take; }
      const tag = deal > 1 && take <= 1 ? 'class advantage' : deal < 1 ? 'class disadvantage' : deal > 1 ? 'berserk exchange' : 'neutral';
      return { deal, take, text: tag + ' (deal ×' + deal.toFixed(2) + ', take ×' + take.toFixed(2) + ')' };
    },

    /* ---------- NP gauge ---------- */
    spent: false, // Arash's Stella: the gauge stays empty until the next fight (reset in combat.spawn)
    gain(n) {
      if (!FT.servant() || FT.spent) return;
      const s = MD.stats.get();
      FT.np = Math.min(100, FT.np + n * (1 + (s.npGainPct || 0)));
    },
    onBasic() { FT.gain(CFG().npPerBasic); },
    onCast() { FT.gain(CFG().npPerCast); },
    onHitTaken() {
      let n = CFG().npPerHitTaken;
      if (FT.cls() === 'avenger' && FT.servant()) { const a = CFG().avenger, p = MD.state.player; n *= p.hp < MD.stats.get().maxHp * a.lowHp ? a.npTakenLow : a.npTaken; } // Avenger: hatred fills the gauge
      FT.gain(n);
    },
    canNP() { if (MD.codes.sealed()) return false; // ONE-PUNCH
      const id = FT.servant(), C = MD.combat;
      return !!id && FT.np >= 100 && C.rt.phase === 'fighting' && !!C.rt.fight && C.rt.fight.enemy.hp > 0 && !C.playerDisabled();
    },
    /** Release the Noble Phantasm (no mana, no cooldown: the gauge is the cost). */
    releaseNP(manual) {
      if (!FT.canNP()) return false;
      const id = FT.servant(), info = MD.abilities.activeInfo(id), own = MD.state.abilities[id];
      FT.np = 0;
      if (own) { own.uses++; if (manual) own.manual++; } // a borrowed draft Servant has no record
      MD.abilities.gainMastery(id, manual ? 2 : 1);
      MD.combat.clog('✨ Noble Phantasm — ' + (MD.abilities.hidden(id) ? '???' : FT.npName(id)) + '!', 'crit');
      if (id === 'meltlilith') { const L = MD.data.meltLines.np; MD.combat.clog('💧 ' + L[Math.floor(Math.random() * L.length)], 'crit'); }
      MD.combat.applyAbility(id, info, false);
      MD.bus.emit('combat:cast', { id, np: true });
      return true;
    },
    /** Auto-release when the gauge is full (with Auto-Cast research and the Servant's auto toggle on). */
    auto() { const id = FT.servant(); if (id && MD.sage.has('autocast') && MD.state.autoCast[id] !== false && (MD.state.autoCast[id] || !MD.abilities.owned(id)) && FT.canNP()) FT.releaseNP(false); },

    /* ---------- Command Seals ---------- */
    seals() { return FT.st().seals; },
    sealEvery() { return CFG().sealRegenSec / (MD.sage.has('manaSupply') ? 2 : 1); },
    canSeal() { return !!FT.servant() && FT.st().seals >= 1 && FT.np < 100; },
    useSeal() {
      if (!FT.canSeal()) return false;
      FT.st().seals--; FT.st().used = (FT.st().used || 0) + 1; FT.np = 100;
      MD.log('By the Command Seal: ' + MD.abilities.displayName(FT.servant()) + ', release your Noble Phantasm! (' + FT.st().seals + ' left)', 'level');
      MD.bus.emit('fate:seal');
      return true;
    },
    /** Seals come back over time (also offline). */
    tick(dt) {
      const f = FT.st(), C = CFG();
      if (f.seals >= C.seals) { f.sealT = 0; return; }
      f.sealT += dt;
      const every = FT.sealEvery();
      while (f.sealT >= every && f.seals < C.seals) { f.sealT -= every; f.seals++; MD.bus.emit('fate:seal'); }
      if (f.seals >= C.seals) f.sealT = 0;
    },
    /** Odds model: expected Noble Phantasm damage multiplier per second (× ATK, before armour). */
    npRate(interval) {
      const id = FT.servant(); if (!id) return 0;
      const s = MD.stats.get(), info = MD.abilities.activeInfo(id);
      const perSec = (CFG().npPerBasic / interval + 0.5) * (1 + (s.npGainPct || 0));
      return info.mult * info.hits / (100 / perSec);
    }
  };
  // Meltlilith's heart: +1 per Sakura Labyrinth clear, +1 per 25 boss wins with her summoned (max 10)
  MD.bus.on('raid:complete', p => { if (MD.state && p.id === 'sakuraLabyrinth' && MD.abilities.owned('meltlilith')) MD.fate.addHeart(1, 'the labyrinth'); });
  MD.bus.on('ability:acquired', p => { if (MD.state && p.id === 'meltlilith') MD.log('💧 ' + MD.data.meltLines.contract, 'level'); });
  MD.bus.on('combat:victory', p => { if (!MD.state || !p.boss || MD.fate.servant() !== 'meltlilith' || MD.fate.drafted('meltlilith')) return;
    const m = MD.fate.melt(); m.bosses = (m.bosses || 0) + 1; if (m.bosses % MD.data.meltConfig.heartPerBoss === 0) MD.fate.addHeart(1, m.bosses + ' bosses together'); });
  /* Combat rules (MD.combat.rule): class affinity, Andersen's story, the Melt Virus */
  { const C = MD.combat;
    C.rule('hit.damage', 300, 'fate.classAffinity', h => { if (h.en.def.traits.servantClass) h.dmg *= MD.fate.affinity(h.en.def).deal; }); // Holy Grail War: class affinity / no Servant
    C.rule('hit.damage', 700, 'fate.andersen', h => { if (h.opts.source !== 'ally' && C.rt.playerStatuses.some(x => x.id === 'story')) h.dmg *= 1.3; }); // your story, rewritten
    C.rule('hit.damage', 800, 'fate.meltVirus', h => { // what she liquefies is yours
      const en = h.en;
      if (h.opts.source !== 'ally' && MD.fate.quirk('meltVirus')) { h.dmg *= 1 + MD.data.meltConfig.virus.per * (en.melt || 0); en.melt = Math.min(MD.fate.virusCap(), (en.melt || 0) + 1); }
    });
    C.rule('attack.avoid', 400, 'fate.crimeBallet', a => {
      const f = a.f;
      if (f.ballet > 0 && MD.fate.quirk('ballet')) { f.ballet--; { const L = MD.data.meltLines.ballet; C.clog('Crime Ballet: she pirouettes you past ' + (a.label || a.en.name + '\'s attack') + '. ' + L[Math.floor(Math.random() * L.length)], 'good'); } return true; }
    });
    C.rule('attack.damage', 100, 'fate.classAffinity', a => { if (a.en.def.traits.servantClass) a.dmg *= MD.fate.affinity(a.en.def).take; });
    C.rule('attack.damage', 200, 'fate.meltVirus', a => { if (a.en.melt) a.dmg *= Math.max(0, 1 - MD.data.meltConfig.virus.per * a.en.melt); }); // it has less left to hit with
    C.rule('attack.damage', 300, 'fate.melted', a => { if (a.f.melted) a.dmg *= 1 + MD.data.meltConfig.drain.per * a.f.melted; });
    C.rule('attack.damage', 900, 'fate.kaleidostick', a => { // Kaleido Liner: the Kaleidostick's barrier soaks hits
      const f = a.f;
      if (f.kaleido > 0 && a.dmg > 0) { const soak = Math.min(f.kaleido, a.dmg); f.kaleido -= soak; a.dmg -= soak; if (f.kaleido <= 0) C.clog('The Kaleidostick\'s barrier breaks.', 'hurt'); }
    });
    C.rule('step.status', 100, 'fate.meltDrain', t => { // Meltlilith (Level 999): the Melt Virus drains you every few seconds
      const en = t.en, f = t.f;
      if (en.def.traits.meltVirus && en.hp > 0) {
        const M = MD.data.meltConfig.drain; f.meltT = (f.meltT || 0) + t.dt;
        if (f.meltT >= M.every) { f.meltT = 0; if ((f.melted || 0) < M.max) { f.melted = (f.melted || 0) + 1; if (f.melted % 3 === 1) { const L = MD.data.meltLines.drain; C.clog('💧 Melt Virus: you are ' + Math.round(M.per * f.melted * 100) + '% less of yourself. ' + L[Math.floor(f.melted / 3) % L.length], 'hurt'); } } }
      }
    });
    C.rule('step.potion', 100, 'fate.numb', t => { if (MD.fate.quirk('numb')) t.mult *= MD.data.meltConfig.potionMult; }); // Meltlilith: you barely feel it
    C.rule('step.allies', 100, 'fate.noblePhantasm', t => { if (t.en.hp > 0) MD.fate.auto(); }); // a Servant's Noble Phantasm when the gauge is full
    C.rule('basic.landed', 100, 'fate.npGauge', () => MD.fate.onBasic());
    C.rule('player.cc', 200, 'fate.numb', c => { if (!c.god) c.numb = MD.fate.quirk('numb'); }); // Meltlilith: stun and fear slide off
    C.rule('spawn.start', 200, 'fate.newFight', () => { MD.fate.spent = false; if (MD.fate.quirk('ballet')) C.rt.fight.ballet = MD.data.meltConfig.ballet; }); // Arash's Stella: a new arrow; Crime Ballet: two evades a fight
    C.rule('spawn.start', 400, 'fate.kaleido', () => { if (MD.fate.kaleido()) C.rt.fight.kaleido = MD.stats.get().maxHp * MD.data.kaleidoConfig.barrier; }); // Kaleido Liner: a Kaleidostick's physical protection
    C.rule('attack.erased', 100, 'fate.npGauge', () => { MD.fate.np = 0; }); // the fog erases the NP gauge too
    C.rule('cast.after', 200, 'fate', () => MD.fate.onCast());
    // Noble Phantasm conditions (Grail Draft Servants)
    C.rule('ability.mult', 200, 'fate.meltlilith', a => { // her heart: +5% per point; full heart: buffs stripped first, Melt Virus to the cap
      const en = a.en;
      if (a.id === 'meltlilith' && !MD.fate.drafted(a.id)) {
        a.mult *= 1 + MD.data.meltConfig.npPerHeart * MD.fate.heart();
        if (MD.fate.heartMax()) { en.enraged = false; en.atkStacks = 0; en.statuses = en.statuses.filter(x => x.id !== 'regen'); if (en.charging && !en.def.traits.unstoppable) { en.charging = null; en.timer = 0; } en.melt = MD.fate.virusCap(); }
      }
    });
    C.rule('ability.mult', 300, 'fate.dragonSlayer', a => { if (a.tg.indexOf('dragonSlayer') >= 0 && C.isDragon(a.en.def)) { a.mult *= 2; C.clog('Dragon-Slayer: ' + a.en.name + ' is a dragon (×2).', 'crit'); } });
    C.rule('ability.mult', 400, 'fate.beloved', a => { if (a.tg.indexOf('beloved') >= 0 && a.en.boss) a.mult *= 1.5; });
    C.rule('ability.mult', 500, 'fate.night', a => { if (a.tg.indexOf('night') >= 0 && C.isNight()) { a.mult *= 1.5; C.clog('Night falls over the fog (×1.5).', 'crit'); } });
    C.rule('ability.mult', 600, 'fate.warmonger', a => { if (a.tg.indexOf('warmonger') >= 0) a.mult *= 1 + Math.min(3, 2 * (a.f.taken || 0) / Math.max(1, a.s.maxHp)); });
    C.rule('ability.after', 200, 'fate.retaliate', a => { const en = a.en, f0 = a.f; if (a.tg.indexOf('retaliate') >= 0 && en.hp > 0 && f0.taken > 0) { const back = f0.taken * 3 * a.info.power; C.dealEnemy(back, 'arcane', a.id); C.clog(a.name + ' returns ' + MD.fmt(back) + ' damage — every wound you took.', 'crit'); } });
    C.rule('ability.after', 300, 'fate.lastShot', a => { if (a.tg.indexOf('lastShot') >= 0) { MD.fate.spent = true; C.clog(a.name + ' gave everything to that arrow. No more Noble Phantasm in this fight.', 'skill'); } });
    C.rule('ability.after', 900, 'fate.meltCleanse', a => { if (a.tg.indexOf('erase') >= 0 && C.rt.fight.melted) C.rt.fight.melted = Math.max(0, C.rt.fight.melted - MD.data.meltConfig.drain.cleanse); }); // stripping her buffs slows the drain
    C.rule('stun.interrupt', 100, 'fate.meltCleanse', () => { const f = C.rt.fight; if (f.melted) { f.melted = Math.max(0, f.melted - MD.data.meltConfig.drain.cleanse); C.clog('You pull part of yourself back out of the Melt Virus. ' + MD.data.meltLines.take, 'good'); } });
    C.rule('attack.taken', 450, 'fate.onHitTaken', a => { if (a.dmg > 0) MD.fate.onHitTaken(); }); // Spartacus and Angra Mainyu
    C.rule('hit.damage', 900, 'fate.melted', h => { const f = C.rt.fight; if (f.melted) h.dmg *= Math.max(0, 1 - MD.data.meltConfig.drain.per * f.melted); }); // her Melt Virus, on you
  }
})(window.MD);

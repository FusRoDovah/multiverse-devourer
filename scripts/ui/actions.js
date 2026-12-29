/* ui/actions.js — what buttons and inputs do: SUPPLY (Just-in-Time Synthesis), CAN / LACK (why a button is disabled), ACTIONS
   (data-action handlers) and CHANGES (data-change handlers).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { $, esc, fmt, N, PANELS, U } = K;

  /* Just-in-Time Synthesis: what a Build / Craft / Enter raid button would craft first ({ ok, crafts, rows, what } or null). */
  const SUPPLY = {
    tech: id => MD.tech.ready(id) ? { cost: MD.data.techNodes[id].cost, what: MD.data.techNodes[id].name } : null,
    craft2: id => { if (!MD.equipment.recipeKnown(id)) return null; const o = MD.data.recipes[id].out; return { cost: MD.equipment.costOf(id), what: o.equip ? MD.data.equipment[o.equip].name : MD.data.items[o.item].name }; },
    raid: id => MD.raids.ready(id) ? { cost: { [MD.data.raids[id].key]: 1 }, what: MD.data.raids[id].name } : null
  };
  const supplyPlan = (kind, id) => { const s = SUPPLY[kind](id); if (!s) return null; const p = MD.supply.plan(s.cost); return p.ok ? Object.assign(p, { what: s.what }) : null; };
  /** The button can only go ahead by crafting first (research done): ⚗ mark + tooltip. */
  const jit = (kind, id, can) => !can && MD.supply.has() && !!supplyPlan(kind, id);
  const jitMark = (kind, id, can) => jit(kind, id, can) ? ' <span data-tip="Great Sage crafts the missing materials first (Just-in-Time Synthesis)">⚗</span>' : '';
  /** Missing-materials hint for players without the research. */
  const jitHint = (kind, id) => !MD.supply.has() && supplyPlan(kind, id) ? ['(Just-in-Time Synthesis research would craft the missing materials for you)'] : [];
  U.supplyHtml = p => {
    const R = MD.resources, nm = k => MD.data.items[k] ? MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) : (k === 'essence' ? '◆ ' : k === 'research' ? '◉ ' : '✦ ') + esc(R.names[k] || k);
    const crafts = p.crafts.map(c => { const r = MD.data.recipes[c.recipe], per = r.out.n || 1; return '<li>Craft <b>' + c.times + '×</b> ' + nm(c.item) + (per > 1 ? ' <span class="dim">(makes ' + c.n + ')</span>' : '') + '</li>'; }).join('');
    const rank = r => r.crafted ? 0 : MD.data.items[r.k] ? 1 : 2; // crafted first, then materials, then Essence / Research
    const rows = p.rows.filter(r => r.used > 1e-9 || r.crafted).sort((a, b) => rank(a) - rank(b)).map(r => '<tr><td>' + nm(r.k) + '</td><td class="r mono">' + fmt(r.have) + '</td><td class="r mono">' + (r.crafted ? '+' + fmt(r.crafted) : '—') + '</td><td class="r mono">' + fmt(r.used) + '</td><td class="r mono"><b>' + fmt(Math.max(0, r.left)) + '</b></td></tr>').join('');
    return '<p>You are missing materials for <b>' + esc(p.what) + '</b>, but Great Sage knows how to make them. First:</p><ul style="margin:0 0 10px">' + crafts + '</ul>' +
      '<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Material</th><th class="r">Have</th><th class="r">Crafted</th><th class="r">Used</th><th class="r">Left after</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<label style="display:flex;gap:8px;align-items:center;margin:10px 0 0;cursor:pointer"><input type="checkbox" id="jit-noask"><span class="dim">Don\'t ask again — craft missing materials right away (Settings → Preferences)</span></label>';
  };
  /** Craft what a button is missing (asking first unless switched off), then continue. */
  U.supplyThen = (kind, id, verb, then) => {
    if (!MD.supply.has()) return; const p = supplyPlan(kind, id); if (!p) return;
    const go = () => { const p2 = supplyPlan(kind, id); if (p2 && MD.supply.run(p2, p2.what)) { U.markDirty('inventory', 'sage', 'raids'); then(); } else U.toast('Great Sage could not craft the missing materials (something changed).', 'warn'); };
    if (!MD.supply.ask()) { go(); return; }
    U.modal({ title: '⚗ Craft the missing materials?', html: U.supplyHtml(p),
      buttons: [{ label: 'Cancel' }, { label: 'Craft & ' + verb, cls: 'primary', onClick: m => { const c = m && m.querySelector('#jit-noask'); if (c && c.checked) { MD.state.settings.supplyAsk = false; U.markDirty('settings'); } go(); } }] });
  };
  /* ======================================================================
     Capability checks for data-can
     ====================================================================== */
  const CAN = {
    riftStart: f => MD.rift.canStart(+f),
    riftBuy: id => MD.rift.canBuy(id),
    dragonBuy: id => MD.ascension.canBuy(id),
    presetSave: () => MD.presets.list().length < MD.presets.MAX,
    upgrade: id => MD.resources.canBuyUpgrade(id),
    ablevel: id => MD.abilities.canLevel(id),
    research: id => MD.sage.canStart(id),
    craft: () => MD.resources.canCraftPotion(),
    branch: x => { const [a, b] = x.split('|'); const br = MD.data.branches[a].find(y => y.id === b); return MD.evolution.branchStatus(a, br).ok; },
    resetBranch: id => MD.resources.canAfford('essence', MD.evolution.branchRespecCost()),
    species: () => MD.evolution.canEvolveSpecies(),
    unique: sk => MD.evolution.canEvolveUnique(sk),
    node: tr => MD.evolution.nodeStatus(tr, MD.evolution.nodes(tr)).state === 'ready',
    rank: tr => MD.evolution.rankStatus(tr).state === 'ready',
    respec: tr => MD.evolution.canRespec(tr),
    gearUp: id => MD.equipment.canUpgrade(id),
    gearAnalyse: id => MD.equipment.canAnalyse(id),
    craft2: id => MD.equipment.canCraft(id) || jit('craft2', id, false),
    travelRealm: id => !MD.raids.active() && MD.realms.unlocked(id),
    raid: id => MD.raids.canEnter(id) || jit('raid', id, false),
    grailwar: () => MD.grailWar.canEnter(),
    grailDraft: () => MD.grailWar.canDraft(),
    gdConfirm: () => { const r = MD.grailWar.run(); return !!(r && r.mode === 'draft' && r.phase === 'draft' && r.picks.length === MD.data.grailDraftConfig.picks); },
    gshop: id => MD.grailShop.can(id),
    tech: id => MD.tech.canStart(id) || jit('tech', id, false),
    pupBreed: () => { const s = U.pupSel || {}; return s.b !== '' && s.b != null && MD.pups.canBreed(s.a, s.b); },
    pierce: i => MD.arrow.can(+i),
    tarot: () => MD.tarot.can(),
    deal: i => MD.den.canDeal(+i),
    ascend: id => MD.fate.ascendCheck(id).ok,
    shadowPromote: id => MD.shadows.canPromote(id),
    cvSend: () => MD.caravans.canSend(PANELS.tempest.cvOrder()),
    dollGo: id => MD.den.canChallenge(id),
    denBuy: id => MD.den.canBuy(id),
    catDeal: i => MD.denGames.canCat(+i),
    cardGamble: i => MD.cards.canGamble(+i),
    coinStart: i => MD.denGames.canCoin(+i),
    rpsThrow: () => MD.denGames.canRps(U.den.rpsStake || 0),
    floor2: () => MD.denGames.canFloor2(),
    cook: () => MD.kitchen.canCook(U.kitchen.sel),
    reroll: () => MD.guild.canReroll(),
    deploy: x => { const [r, z] = x.split('|'); return MD.expeditions.canDeploy(r, +z); },
    reforge: id => MD.equipment.canReforge(id),
    dgEnter: id => MD.dungeons.canEnter(id),
    towerStart: f => MD.tower.canStart(+f),
    tpBuild: id => MD.tempest.canBuild(id),
    lbRecruit: id => MD.labyrinth.canRecruit(id),
    dpSign: id => MD.diplomacy.canSign(id),
    tpName: id => MD.tempest.canName(id),
    tpJoin: id => MD.tempest.inParty(id) || MD.state.tempest.party.length < MD.tempest.partySize(),
    tpEvolve: id => MD.tempest.canEvolve(id),
    towerEvent: id => MD.tower.canChoose(id),
    armySend: () => MD.army.canSend(U.army.unit, U.army.realm, +U.army.hours),
    tourHold: () => MD.tourism.canHold(U.champion),
    tpFestival: () => MD.tempest.evoReady().length > 0 && MD.tempest.afford(MD.tempest.festivalCost()),
    soulBuy: id => MD.prestige.canBuy(id),
    skillEvo: id => MD.abilities.canEvolveSkill(id).ok,
    fuse: id => MD.abilities.canFuse(id).ok,
    modeSwitch: id => !(MD.combat.rt.phase === 'fighting' && (MD.combat.rt.modeCd[id] || 0) > 0),
    cast: slot => { const id = MD.state.loadout[+slot]; return id && MD.combat.canCast(id); },
    castStand: () => !!MD.state.stand && MD.combat.canCast(MD.state.stand),
    castArm: () => !!MD.state.arm && MD.ultrakill.armUsable() && MD.combat.canCast(MD.state.arm),
    ukBuy: x => { const [w, v] = x.split('|'); return MD.ultrakill.buyStatus(w, v).ok; },
    ukFish: () => MD.ultrakill.canFish() && !MD.ultrakill.fishing(),
    ukCook: () => MD.ultrakill.canCook(),
    ukEat: () => MD.ultrakill.canEat(),
    castHero: () => !!MD.heroX.slotted() && MD.combat.canCast(MD.state.hero),
    releaseNP: () => MD.fate.canNP(),
    commandSeal: () => MD.fate.canSeal(),
    attack: () => MD.combat.canAttack(),
    absorbCorpse: () => MD.combat.canAbsorbCorpse(),
    focus: () => MD.combat.rt.phase === 'fighting' && MD.combat.rt.focusCd <= 0 && MD.state.player.mana >= MD.sage.FOCUS_COST && MD.sage.analysis(MD.combat.rt.fight.enemy.id) < 100,
    boss: () => !MD.combat.rt.raid && MD.combat.bossAvailable() && !(MD.combat.rt.fight && MD.combat.rt.fight.enemy.boss)
  };
  /* What is missing for a `data-can` button (shown in its tooltip while it is disabled). Each returns a short text or ''. */
  const lackCost = cost => {
    const R = MD.resources, out = [];
    for (const k in cost || {}) { const need = cost[k]; if (!need) continue;
      if (k === 'essence' || k === 'research' || k === 'fragments') { const have = MD.state.resources[k] || 0; if (have < need - 1e-9) out.push((k === 'essence' ? '◆ ' : k === 'research' ? '◉ ' : '✦ ') + fmt(need - have) + (k === 'essence' ? ' Essence' : k === 'research' ? ' Research Data' : ' Realm Fragments')); }
      else if (k === 'ep') { const have = MD.evolution.ep(); if (have < need) out.push((need - have) + ' EP'); }
      else if (k === 'souls') { const have = MD.prestige.souls(); if (have < need) out.push(fmt(need - have) + ' Souls'); }
      else if (k === 'mana') { const have = MD.state.player.mana; if (have < need) out.push(fmt(need - have) + ' mana'); }
      else if (MD.data.items[k]) { const have = R.itemCount(k); if (have < need) out.push((need - have) + ' ' + MD.data.items[k].name + ' (have ' + fmt(have) + ')'); }
    }
    return out;
  };
  const busyWhy = () => MD.raids.active() ? 'a raid is in progress' : MD.dungeons.active() ? 'a dungeon run is in progress' : MD.tower.active() ? 'you are climbing the Infinite Tower' : MD.grailWar.active() ? (MD.grailWar.drafting() ? 'you are in the Grail Draft' : 'you are in the Holy Grail War') : MD.simrun.active() ? 'you are in a Simulated Run' : '';
  const reqsWhy = reqs => (reqs || []).map(q => MD.evolution.check(q)).filter(c => !c.ok).map(c => c.text);
  const LACK = {
    riftStart: () => [MD.tower.active() ? 'you are already climbing' : 'finish your raid, dungeon or Grail War match first'],
    riftBuy: id => MD.rift.soldOut(id) ? ['owned'] : ['needs ' + MD.rift.cost(id) + ' Rift Shards (you have ' + fmt(MD.rift.st().shards) + ')'],
    dragonBuy: id => { const n = MD.data.dragonTree[id]; return MD.ascension.level(id) >= n.max ? ['maxed'] : ['needs ' + MD.ascension.cost(id) + ' Dragon Factors (you have ' + fmt(MD.ascension.factors()) + ')']; },
    presetSave: () => ['all ' + MD.presets.MAX + ' places used — use “Save here” on one or delete one'],
    upgrade: id => { const u = MD.data.upgrades[id]; if (MD.resources.upgradeMaxed(id)) return ['maxed']; const c = MD.resources.upgradeCost(id); return lackCost(u.cost.item ? { [u.cost.item]: c } : { [u.cost.res]: c }); },
    ablevel: id => { const d = MD.abilities.view(id), a = MD.state.abilities[id]; if (d && d.upgrade && a && a.level >= d.upgrade.maxLevel) return ['max level']; return lackCost({ essence: MD.abilities.levelCost(id) }); },
    research: id => { const r = MD.data.research[id], S = MD.sage, st = S.researchState(id);
      if (st === 'done') return ['already researched']; if (st === 'active' || st === 'queued') return ['already ' + st];
      const out = lackCost({ research: S.cost(id) });
      if (st !== 'available') { (r.req || []).filter(q => !MD.state.sage.research.done[q]).forEach(q => out.push('research ' + MD.data.research[q].name)); if (r.sage && MD.state.sage.level < r.sage) out.push('Great Sage level ' + r.sage); if (r.needs) out.push.apply(out, reqsWhy(r.needs)); }
      else if (!S.freeSlot() && MD.state.sage.research.queue.length >= S.queueMax()) out.push('a free research slot or queue space');
      return out; },
    craft: () => !MD.sage.has('potion') ? ['research Full Potion Synthesis'] : MD.resources.itemCount('fullPotion') >= MD.resources.POTION_MAX ? ['potion bag full (' + MD.resources.POTION_MAX + ')'] : lackCost({ hipokute: MD.resources.POTION_HERBS }),
    craft2: id => lackCost(MD.equipment.costOf(id)).concat(jitHint('craft2', id)),
    gearUp: id => { const o = MD.equipment.eq().owned[id]; if (o && o.level >= MD.equipment.maxLevel()) return ['max level']; return lackCost(MD.equipment.upgradeCost(id)); },
    gearAnalyse: id => lackCost({ research: MD.equipment.analyseCost(id) }),
    reforge: id => lackCost(MD.equipment.reforgeCost(id)),
    raid: id => { const r = MD.data.raids[id], out = reqsWhy(r.unlock); if (!MD.realms.unlocked(r.realm)) out.push('reach ' + MD.data.realms[r.realm].name); const b = busyWhy(); if (b) out.push('not while ' + b); return out.concat(lackCost({ [r.key]: 1 }), jitHint('raid', id)); },
    dgEnter: id => { const b = busyWhy(); return b ? ['not while ' + b] : reqsWhy(MD.dungeons.def(id).unlock); },
    towerStart: () => { const b = busyWhy(); return b ? ['not while ' + b] : []; },
    grailwar: () => { const b = busyWhy(); return b ? ['not while ' + b] : MD.grailWar.unlocked() ? [] : ['defeat Heracles']; },
    grailDraft: () => { const b = busyWhy(); return b ? ['not while ' + b] : MD.grailWar.draftUnlocked() ? [] : ['win the Holy Grail War Tournament once']; },
    gdConfirm: () => { const r = MD.grailWar.run(), n = MD.data.grailDraftConfig.picks; return r && r.mode === 'draft' && r.picks.length < n ? ['pick ' + (n - r.picks.length) + ' more'] : []; },
    gshop: id => { const GS = MD.grailShop, it = MD.data.grailShop[id], gw = MD.state.grailWar, out = lackCost({ grailShard: GS.cost(id) });
      if (id === 'seal' && MD.state.fate.seals >= MD.data.fateConfig.seals) out.push('Command Seals already full');
      if (id === 'reroll' && gw.reroll && gw.reroll.period === MD.grailWar.period()) out.push('already re-drawn this rotation');
      if (id === 'reroll' && MD.grailWar.active()) out.push('not during a tournament run');
      if (id === 'draftReroll' && !MD.grailWar.draftUnlocked()) out.push('the Grail Draft opens after your first tournament title');
      if (id === 'draftReroll' && gw.draftReroll && gw.draftReroll.period === MD.grailWar.period()) out.push('already redrawn this rotation');
      if (id === 'draftReroll' && MD.grailWar.active()) out.push('not during a run');
      if (id === 'manual' && !MD.fate.servant()) out.push('a summoned Servant');
      if (id === 'blessing' && GS.blessing() >= it.max) out.push('maxed'); return out; },
    pierce: i => MD.arrow.rejected() ? ['the Arrow rejected you — wait ' + MD.fmtTime((MD.arrow.st().rejectedUntil - Date.now()) / 1000)] : lackCost(MD.arrow.cost(+i)),
    tarot: () => lackCost(MD.data.tarotConfig.cost),
    deal: i => MD.den.st().hand ? ['finish the current hand'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denConfig.stakes[+i] * 2 }),
    dollGo: id => { const D = MD.data.soulDolls, i = MD.den.dollIndex(id), prev = D.slice(0, i).filter(d => !MD.den.freed(d.id)); return (MD.den.st().match ? ['finish the current match'] : []).concat(prev.length ? ['free ' + prev[0].name + ' first'] : [], lackCost({ essence: MD.data.denConfig.entry })); },
    cardGamble: i => MD.cards.busy() ? ['finish the game on the table first'] : lackCost({ essence: MD.cards.stake(+i) }),
    catDeal: i => MD.den.st().hand || MD.denGames.st().cat.bet ? ['finish the current bet'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denGames.cat.stakes[+i] }),
    coinStart: i => MD.denGames.st().coin.game ? ['finish the current glass'] : MD.den.patience() < MD.mgs.patienceCost() ? ['D\'Arby\'s patience (one returns every few minutes)'] : lackCost({ essence: MD.data.denGames.coin.stakes[+i] }),
    rpsThrow: () => MD.denGames.purse() < 1 ? ['Aqua is out of money (her purse refills over time)'] : lackCost({ essence: MD.data.denGames.rps.stakes[U.den.rpsStake || 0] }),
    floor2: () => MD.denGames.st().baseball.game ? ['finish the current game'] : MD.den.st().match ? ['finish the match downstairs'] : lackCost({ essence: MD.data.denGames.floor2.entry }),
    denBuy: id => { const it = MD.data.denShop[id], g = it.give; if ((g.equip && MD.equipment.owned(g.equip)) || (g.flag && MD.den.st().bought[g.flag])) return ['already owned'];
      if (g.refill === 'patience' && MD.den.patience() >= MD.data.denConfig.handsPerHour) return ['D\'Arby\'s patience is already full'];
      if (g.refill === 'purse') return !MD.denGames.rpsUnlocked() ? ['reach KonoSuba'] : MD.denGames.purse() >= MD.data.denGames.rps.purse ? ['Aqua\'s purse is already full'] : lackCost({ soulChip: it.cost });
      return lackCost({ soulChip: it.cost }); },
    ascend: id => MD.fate.ascendCheck(id).why,
    shadowPromote: id => MD.shadows.canPromote(id) ? [] : MD.shadows.rank(id) >= MD.shadows.maxRank(id) ? ['the highest rank'] : [MD.shadows.rankCost(id) + ' Shadow Essence'],
    deploy: x => { const [r, z] = x.split('|'), X = MD.expeditions; if (X.slots().length >= X.slotCount()) return ['a free duplicate slot (' + X.slotCount() + ' in use)']; return lackCost(X.deployCost(r, +z)); },
    tpBuild: id => { const b = MD.data.buildings[id]; return MD.tempest.level(id) >= b.max ? ['max level'] : (b.req ? reqsWhy(b.req) : []).concat(lackCost(MD.tempest.cost(id))); },
    dpSign: id => MD.diplomacy.why(id).concat(lackCost(MD.diplomacy.cost(id))),
    lbRecruit: id => MD.labyrinth.masterWhy(id).concat(lackCost({ essence: MD.data.labyrinthMasters[id].cost })),
    tpName: id => { const a = MD.data.allies[id]; return reqsWhy(a.req).concat(lackCost({ essence: a.cost })); },
    tpJoin: () => ['party full (' + MD.tempest.partySize() + ')'],
    towerEvent: id => { const c = MD.state.tower.climb, o = c && c.event && MD.data.towerEvents[c.event.id].options.find(x => x.id === id); return o && o.cost ? lackCost({ essence: MD.tower.optionCost(o) }) : []; },
    tpEvolve: id => MD.tempest.evoWhy(id).concat(lackCost(MD.tempest.evoCost(id))),
    armySend: () => { const o = U.army; return (o.unit ? MD.army.why(o.unit, o.realm, +o.hours) : ['choose a corps']).concat(o.realm ? [] : ['choose a realm']); },
    tpFestival: () => lackCost(MD.tempest.festivalCost()),
    soulBuy: id => { const n = MD.data.soulTree[id]; return MD.prestige.level(id) >= n.max ? ['maxed'] : lackCost({ souls: MD.prestige.cost(id) }); },
    skillEvo: id => MD.abilities.canEvolveSkill(id).why,
    fuse: id => MD.abilities.canFuse(id).why,
    node: tr => { const s = MD.evolution.nodeStatus(tr, MD.evolution.nodes(tr)); return s.why ? [s.why] : []; },
    rank: tr => { const s = MD.evolution.rankStatus(tr); return s.why ? [s.why] : []; },
    branch: x => { const [a, b] = x.split('|'); const br = MD.data.branches[a].find(y => y.id === b); return MD.evolution.branchStatus(a, br).why || []; },
    species: () => { const n = MD.evolution.nextSpecies(); return n ? reqsWhy(n.req).concat(lackCost({ ep: n.cost })) : []; },
    unique: sk => { const n = MD.evolution.nextUnique(sk); return n ? reqsWhy(n.req).concat(lackCost({ ep: n.cost })) : []; },
    respec: () => lackCost({ essence: MD.evolution.respecCost() }),
    resetBranch: () => lackCost({ essence: MD.evolution.branchRespecCost() }),
    cook: () => { const sel = U.kitchen.sel || [], need = {}; if (sel.length < MD.data.kitchenConfig.slots) return ['pick ' + MD.data.kitchenConfig.slots + ' ingredients']; sel.forEach(id => need[id] = (need[id] || 0) + MD.data.kitchenConfig.units); return lackCost(need); },
    cvSend: () => { const CV = MD.caravans, o = PANELS.tempest.cvOrder(), out = []; if (CV.st().list.length >= CV.slots()) out.push('a free caravan slot (' + CV.slots() + ' on the road)'); if (o && o.cargo) { const q = Math.floor(o.qty); if (q > CV.capacity(o.escort)) out.push('at most ' + CV.capacity(o.escort) + ' per caravan'); out.push.apply(out, lackCost({ [o.cargo]: q })); } return out; },
    reroll: () => ['a swap is ready every 30 minutes of play'],
    tech: id => MD.tech.lack(id).concat(jitHint('tech', id)),
    pupBreed: () => { const PU = MD.pups, s = U.pupSel || {}, st = MD.state.pups; if (st.litter) return ['a litter is on the way']; if (PU.room() < 1) return ['room in the kennel (' + MD.data.pupConfig.kennel + ')']; if (s.b === '' || s.b == null) return ['pick a partner']; if (+s.a === +s.b) return ['two different parents']; return lackCost(PU.cost()); }
  };
  /** Text for a disabled `data-can` button: "Missing: …" (or ''). */
  U.lackText = el => {
    if (!el || !el.dataset.can || !el.disabled) return '';
    const i = el.dataset.can.indexOf(':'), kind = i < 0 ? el.dataset.can : el.dataset.can.slice(0, i), id = i < 0 ? '' : el.dataset.can.slice(i + 1);
    const fn = LACK[kind]; if (!fn) return '';
    let w; try { w = fn(id) || []; } catch (e) { return ''; }
    return w.length ? 'Missing: ' + w.join(' · ') : '';
  };
  /* ======================================================================
     Actions (click) and changes (select/input)
     ====================================================================== */
  const ACTIONS = {
    tab: d => U.setTab(d.tab),
    saveNow: () => { MD.saveManager.save(); MD.loop.resetSaveTimer(); },
    cast: d => { const id = MD.state.loadout[+d.slot]; if (id) MD.combat.cast(id, true); },
    castStand: () => { if (MD.state.stand) MD.combat.cast(MD.state.stand, true); },
    castHero: () => { if (MD.heroX.slotted()) MD.combat.cast(MD.state.hero, true); },
    equipHero: d => { MD.heroX.equip(d.id); U.markDirty('abilities', 'combat'); },
    castArm: () => { MD.ultrakill.castArm(); },
    equipArm: d => { MD.ultrakill.equipArm(d.id); U.markDirty('abilities', 'combat'); },
    unequipArm: () => { MD.ultrakill.unequipArm(); U.markDirty('abilities', 'combat'); },
    armView: () => { U.abView = 'arsenal'; U.setTab('abilities'); U.markDirty('abilities'); },
    ukVariant: d => { if (!MD.ultrakill.setVariant(d.id, d.v)) U.toast(MD.ultrakill.canSwitch(d.id) ? 'Variant switch on cooldown.' : 'Outside Hell your weapons stay in their last variant until you beat Minos Prime.', 'warn'); U.markDirty('abilities', 'combat'); },
    ukBuy: d => { MD.ultrakill.buy(d.id, d.v); U.markDirty('abilities', 'inventory'); },
    ukStrip: () => { MD.state.settings.ukStripHide = true; U.markDirty('combat'); },
    ukFish: () => { MD.ultrakill.fish(); },
    ukCook: () => { MD.ultrakill.cook(); },
    ukEat: () => { MD.ultrakill.eat(); },
    ukAutoFish: () => { MD.ultrakill.toggleAutoFish(); },
    ukTerminal: d => { U.ukEntry = U.ukEntry === d.id ? null : d.id; U.markDirty('abilities'); },
    unequipHero: () => { MD.heroX.unequip(); U.markDirty('abilities', 'combat'); },
    equipStand: d => MD.abilities.equipStand(d.id),
    summonServant: d => MD.fate.summon(d.id),
    kaleidoInstall: d => { MD.fate.install(d.id || null); U.markDirty('abilities'); },
    dismissServant: () => MD.fate.dismiss(),
    releaseNP: () => MD.fate.releaseNP(true),
    commandSeal: () => MD.fate.useSeal(),
    unequipStand: () => MD.abilities.unequipStand(),
    focus: () => { if (CAN.focus()) MD.combat.focus(); },
    absorbCorpse: () => { if (MD.combat.absorbCorpse()) U.markDirty('combat'); },
    attack: () => { MD.combat.attack(); },
    toggleAutoAttack: () => { MD.state.combat.autoAttack = !MD.combat.autoAttack(); MD.log('Auto-attack ' + (MD.combat.autoAttack() ? 'on.' : 'off — press Attack (A) to swing.'), 'info'); U.markDirty('combat'); },
    boss: () => { MD.combat.challengeBoss(); U.markDirty('combat'); },
    toggleAbsorb: () => MD.predator.toggleAuto(),
    toggleAutoAdvance: () => { MD.state.combat.autoAdvance = !MD.state.combat.autoAdvance; U.markDirty('combat'); },
    toggleAutoBoss: () => { MD.state.combat.autoBoss = !MD.state.combat.autoBoss; U.markDirty('combat'); },
    buyUpgrade: d => MD.resources.buyUpgrade(d.id),
    buyUpgradeN: d => { const n = MD.resources.buyUpgradeMany(d.id, d.n === 'max' ? Infinity : +d.n || 1); if (n > 1) U.toast(MD.data.upgrades[d.id].name + ': +' + n + ' levels.', 'good'); },
    levelAbility: d => MD.abilities.levelUp(d.id),
    equip: d => { if (!MD.abilities.equip(d.id)) { const n = MD.state.loadout.length, w = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'][n] || String(n); U.toast((n === 1 ? 'Your only slot is' : 'All ' + w + ' slots are') + ' full. Unequip an ability first.', 'warn'); } },
    unequip: d => MD.abilities.unequip(d.id),
    toggleAuto: d => MD.abilities.toggleAutoCast(d.id),
    research: d => MD.sage.start(d.id),
    cancelResearch: d => {
      if (MD.state.sage.research.queue.indexOf(d.id) >= 0) { MD.sage.cancel(d.id); return; }
      U.modal({
        title: 'Cancel research?', html: '<p>You will recover <b>50%</b> of the Research Data spent on <b>' + esc(MD.data.research[d.id].name) + '</b>. Progress is lost.</p>',
        buttons: [{ label: 'Keep researching' }, { label: 'Cancel research', cls: 'danger', onClick: () => { MD.sage.cancel(d.id); } }]
      });
    },
    chooseBranch: d => {
      const b = MD.data.branches[d.id].find(x => x.id === d.branch), first = !MD.evolution.ownedBranches(d.id).length, cost = MD.evolution.branchCost(d.id, b);
      const other = MD.data.branches[d.id].filter(x => x.id !== d.branch).map(x => x.name).join(', ');
      U.modal({
        title: (first ? 'Evolve ' : 'Unlock second form of ') + MD.data.abilities[d.id].name + '?',
        html: '<p><b>' + esc(b.name) + '</b>: ' + esc(b.desc) + '</p><p>Costs <b>' + cost + ' EP</b>.' + (first ? ' ' + esc(other) + ' can be unlocked later as a second form (mastery 10, or free with Raphael).' : (MD.data.stackableBranches.indexOf(d.id) >= 0 ? ' Both forms will apply at once.' : ' You can then switch between the two as modes.')) + '</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.chooseBranch(d.id, d.branch); } }]
      });
    },
    resetBranch: d => U.modal({
      title: 'Revert ' + MD.abilities.displayName(d.id) + '?',
      html: '<p>Return to the base ability, removing all its evolved forms, and refund <b>' + (MD.state.evolution.branchSpent[d.id] || 0) + ' EP</b>. Costs <b>◆ ' + fmt(MD.evolution.branchRespecCost()) + '</b> Essence; the price rises 50% after each revert.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Revert', cls: 'danger', onClick: () => { MD.evolution.resetBranch(d.id); } }]
    }),
    evolveSpecies: () => {
      const n = MD.evolution.nextSpecies();
      U.modal({
        title: 'Evolve into ' + n.name + '?', html: '<p>' + esc(n.desc) + '</p><ul>' + (n.unlocks || []).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>Costs <b>' + n.cost + ' EP</b>. Species evolution is permanent (prestige will revisit it).</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.evolveSpecies(); } }]
      });
    },
    evolveUnique: d => {
      const n = MD.evolution.nextUnique(d.skill);
      U.modal({
        title: MD.evolution.uniqueName(d.skill) + ' → ' + n.name, html: '<p class="sage-voice">' + esc(n.title) + '</p><ul>' + n.effects.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>Costs <b>' + n.cost + ' EP</b>. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.evolution.evolveUnique(d.skill); } }]
      });
    },
    buyNode: d => MD.evolution.buyNode(d.track),
    buyRank: d => MD.evolution.buyRank(d.track),
    setPath: d => MD.evolution.setPath(d.slot, d.track || null),
    evolveSkill: d => {
      const ev = MD.abilities.evolutionFor(d.id); if (!ev) return;
      U.modal({ title: 'Evolve ' + MD.abilities.view(d.id).name + ' into ' + ev.name + '?', html: '<p>' + esc(ev.description) + '</p><p>Costs <b>' + ev.ep + ' EP</b>. The skill is replaced; its level and mastery start over and it can be upgraded again. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Evolve', cls: 'primary', onClick: () => { MD.abilities.evolveSkill(d.id); } }] });
    },
    fuseSkill: d => {
      const f = MD.data.skillFusions[d.id], c = MD.abilities.canFuse(d.id);
      if (!c.ok) { U.toast('Needs: ' + c.why.join(' · '), 'warn'); return; }
      U.modal({ title: 'Fuse into ' + MD.data.abilities[d.id].name + '?', html: '<p>' + esc(MD.data.abilities[d.id].description) + '</p><p>' + f.inputs.map(i => '<b>' + esc(MD.abilities.view(i.id).name) + '</b>').join(' + ') + ' merge into the new skill: they disappear from your list but keep their effects. Costs <b>' + f.ep + ' EP</b>. Permanent.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Fuse', cls: 'primary', onClick: () => { MD.abilities.fuse(d.id); } }] });
    },
    setMode: d => { if (!MD.evolution.setMode(d.id, d.branch)) U.toast('Mode switch on cooldown.', 'warn'); },
    cycleMode: d => { if (!MD.evolution.cycleMode(d.id)) U.toast('Mode switch on cooldown.', 'warn'); },
    toggleAutoModes: () => { MD.state.automation.autoModes = !MD.state.automation.autoModes; U.markDirty('evolution', 'abilities'); },
    respecTrack: d => U.modal({
      title: 'Respec ' + MD.data.archetypes[d.track].name + '?',
      html: '<p>Removes all ' + MD.evolution.nodes(d.track) + ' nodes in this track and refunds their EP. Other tracks are untouched.</p><p>Costs <b>◆ ' + fmt(MD.evolution.respecCost()) + '</b> Essence; each respec triples the next price.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Respec', cls: 'danger', onClick: () => { MD.evolution.respec(d.track); } }]
    }),
    toggleAutoBuy: d => MD.automation.toggleBuy(d.id),
    equipGear: d => MD.equipment.equip(d.id),
    unequipGear: d => MD.equipment.unequip(d.id),
    upgradeGear: d => MD.equipment.upgrade(d.id),
    analyseGear: d => MD.equipment.analyse(d.id),
    absorbGear: d => U.modal({
      title: 'Absorb ' + MD.data.equipment[d.id].name + '?',
      html: '<p>' + esc(MD.equipment.absorbText(d.id)) + '.</p><p><b>The item is destroyed.</b> You keep the imprint forever instead of wearing it. Get the item again and absorb it again to raise the imprint (up to Lv ' + MD.equipment.IMPRINT_MAX + ').</p>' +
        '<p class="dim">Imprints that count: ' + Math.min(MD.equipment.activeImprints().length, MD.equipment.imprintCap()) + ' / ' + MD.equipment.imprintCap() + ' (Stomach Expansion and Predator\'s evolutions raise this; the strongest count first).</p>',
      buttons: [{ label: 'Keep the item' }, { label: 'Absorb', cls: 'danger', onClick: () => { if (MD.equipment.absorb(d.id)) U.markDirty('inventory', 'abilities', 'overview'); } }]
    }),
    craft2: d => {
      if (!MD.equipment.canCraft(d.id)) { if (!d.supplied) U.supplyThen('craft2', d.id, 'craft', () => ACTIONS.craft2(Object.assign({}, d, { supplied: true }))); return; }
      const rec = MD.data.recipes[d.id];
      if (rec && rec.out.equip && MD.forge.handMode() && !d.forged) {
        if (!MD.equipment.canCraft(d.id)) return;
        U.forge(rec.out.equip, 'Kaijin\'s Forge — ' + MD.data.equipment[rec.out.equip].name, f => ACTIONS.craft2(Object.assign({}, d, { forged: true, forge: f })));
        return;
      }
      const r = MD.equipment.craft(d.id, d.forge || null); if (!r) return;
      if (r.kind === 'item') { U.toast('Crafted ' + r.n + '× <b>' + esc(MD.data.items[r.id].name) + '</b> (you have ' + MD.resources.itemCount(r.id) + ').', 'level'); return; }
      U.gearResult(r, 'Craft again · ' + K.costText(MD.equipment.costOf(d.id)), () => MD.equipment.canCraft(d.id), () => ACTIONS.craft2({ id: d.id }));
    },
    reforgeGear: d => {
      if (MD.forge.handMode() && !d.forged) {
        if (!MD.equipment.canReforge(d.id)) { U.toast('Not enough raid materials.', 'warn'); return; }
        U.forge(d.id, 'Reforge — ' + MD.data.equipment[d.id].name, f => ACTIONS.reforgeGear({ id: d.id, forged: true, forge: f }));
        return;
      }
      const r = MD.equipment.reforge(d.id, d.forge || null); if (!r) { U.toast('Not enough raid materials.', 'warn'); return; }
      U.gearResult(r, 'Reforge again · ' + K.costText(MD.equipment.reforgeCost(d.id)), () => MD.equipment.canReforge(d.id), () => ACTIONS.reforgeGear({ id: d.id }));
    },
    abCls: d => { U.abf.cls = d.v; U.markDirty('abilities'); },
    abKind: d => { U.abf.kind = d.v; U.markDirty('abilities'); },
    resSelect: d => { U.rsel = d.id; U.markDirty('sage'); },
    resMode: d => { U.rmode = d.v; U.markDirty('sage'); },
    resZoom: d => { const a = $('.tree-map'); if (a) U.scrollMemo.tree = null;
      const fit = a ? Math.min(a.clientWidth, a.clientHeight) / PANELS.sage.treeLayout().size : 0.4;
      U.czoom = Math.max(0.3, Math.min(1.4, d.v === 'fit' ? fit : U.czoom + (d.v === 'in' ? 0.15 : -0.15))); U.markDirty('sage'); },
    resFilter: d => { U.rf = d.v; U.markDirty('sage'); },
    abView: d => { U.abView = d.v; U.markDirty('abilities'); },
    huntPick: () => {
      const C = MD.combat, z = C.zone(), cur = C.huntTarget(z), E = MD.data.enemies, seen = new Set();
      const rows = z.pool.filter(p => !seen.has(p.enemy) && seen.add(p.enemy)).map(p => { const d = E[p.enemy], ok = C.huntable(z, p.enemy), met = (MD.state.stats.killsBy[p.enemy] || 0) > 0 || MD.sage.analysis(p.enemy) > 0;
        const why = !met ? 'not met yet' : d.boss ? 'a boss' : d.traits.flee ? 'flees' : '';
        return '<button class="btn hunt-opt' + (cur === p.enemy ? ' primary' : '') + '" data-action="huntSet" data-id="' + p.enemy + '"' + (ok ? '' : ' disabled') + '>' + (met ? MD.codes.icon(d) + ' ' + esc(d.name) : '❔ ???') + (why ? ' <span class="dim">· ' + why + '</span>' : '') + (cur === p.enemy ? ' <span class="chip weak">hunting</span>' : '') + '</button>'; }).join('');
      U.modal({ title: '🎯 Hunt in ' + esc(z.name), html: '<p class="muted" style="margin-top:0">About <b>' + Math.round(C.huntShare() * 100) + '%</b> of encounters here become the enemy you choose; the rest stay as usual. ' + (C.huntShare() > 0.7 ? 'Ranga\'s nose helps.' : 'Ranga in your party, or a pack pup with Keen Nose: 85%.') + ' Offline time follows your hunt too. Each zone remembers its own choice.</p><div class="stack hunt-list">' + rows + '</div>',
        buttons: [{ label: 'Close' }].concat(cur ? [{ label: 'Stop hunting', cls: 'ghost', onClick: () => { C.setHunt(null); U.markDirty('combat'); } }] : []) });
    },
    huntSet: d => { if (MD.combat.setHunt(d.id)) { U.closeModal(); U.toast('🎯 Hunting ' + esc(MD.data.enemies[d.id].name) + ' in ' + esc(MD.combat.zone().name) + '.', 'good'); U.markDirty('combat'); } },
    pfpPick: () => {
      const AV = MD.avatars, D = MD.data.avatars, a = AV.st();
      const cells = Object.keys(D).filter(id => !AV.hidden(id) || AV.earned(id)).map(id => { const e = D[id], got = AV.earned(id), on = a.kind === 'emblem' && a.id === id, b = e.realm ? AV.bossOf(e.realm) : null;
        const how = e.mastered ? (got ? esc(MD.data.abilities[e.mastered].name) + ', fully mastered' : MD.abilities.owned(e.mastered) ? 'Master ' + esc(MD.data.abilities[e.mastered].name) + ' fully (' + MD.abilities.masteryLevel(e.mastered) + '/10)' : 'An invincible player\'s secret') : e.ability ? (got ? esc(MD.data.abilities[e.ability].name) : 'A secret of the far side of the Moon') : e.den ? 'Soul Chip counter' : !e.realm ? 'Default' : esc(MD.data.realms[e.realm].name) + (b ? ' · ' + (got ? esc(MD.data.enemies[b.boss].name) : 'defeat its boss') : '');
        return '<button class="pfp-cell' + (on ? ' on' : '') + (got ? '' : ' locked') + '"' + (got ? ' data-action="pfpSet" data-id="' + id + '"' : ' disabled') + '><img class="px" src="' + esc(AV.url(id)) + '" alt=""><b>' + (got ? esc(e.name) : '???') + '</b><span class="q">' + how + '</span></button>'; });
      const secret = Object.keys(D).filter(id => AV.hidden(id) && !AV.earned(id)).length;
      U.modal({ title: '🖼 Profile picture (experimental)', html: '<p class="muted" style="margin-top:0">Pixel emblems you earn by defeating each realm\'s boss — or upload any picture. An uploaded picture is shrunk to 128×128 and stays in your save on this device (and in your own exports / Google Drive copy); it is never sent anywhere else.</p>' +
        '<div class="pfp-grid">' + cells.join('') + (secret ? '<div class="pfp-cell locked"><img class="px" src="' + esc(AV.url('slime')) + '" alt=""><b>???</b><span class="q">' + secret + ' secret' + (secret > 1 ? 's' : '') + '</span></div>' : '') + '</div>' +
        '<div class="pfp-upl">' + (a.data ? '<img class="pfp" src="' + esc(a.data) + '" alt="">' : '<div class="pfp pfp-empty">＋</div>') + '<div style="flex:1"><b>Your own picture</b><div class="muted" style="font-size:13px">PNG, JPG, GIF or WebP · shrunk to 128×128 · stays on your device</div></div>' +
        (a.data && a.kind !== 'upload' ? '<button class="btn sm" data-action="pfpUseUpload">Use it</button>' : '') + (a.data ? '<button class="btn sm ghost" data-action="pfpClear">Remove</button>' : '') +
        '<label class="btn sm">Upload…<input type="file" accept="image/*" data-change="pfpFile" hidden></label></div>', buttons: [{ label: 'Close' }] });
    },
    pfpSet: d => { if (MD.avatars.choose(d.id)) { U.closeModal(); ACTIONS.pfpPick(); } },
    pfpUseUpload: () => { const a = MD.avatars.st(); if (a.data) { a.kind = 'upload'; MD.bus.emit('avatar:changed'); U.closeModal(); ACTIONS.pfpPick(); } },
    pfpClear: () => { MD.avatars.clearUpload(); U.closeModal(); ACTIONS.pfpPick(); },
    srPath: () => {
      const SR = MD.starrail, P = MD.data.starrailConfig.paths, cur = SR.path();
      const row = id => { const p = P[id], open = SR.pathOpen(id), from = p.from && MD.data.raids[p.from];
        return '<div class="row" style="gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line)"><span>' + p.icon + ' <b>' + esc(p.name) + '</b> <span class="dim">· ' + esc(p.aeon) + '</span><br><span class="dim" style="font-size:12.5px">' + esc(open ? p.text : 'Lit by the raid ' + (from ? from.name : '?') + '.') + '</span></span>' +
          (open ? '<button class="btn sm' + (cur === id ? ' primary' : ' ghost') + '" data-action="srWalk" data-id="' + id + '">' + (cur === id ? '✓ Walking' : 'Walk') + '</button>' : '<span class="chip">🔒</span>') + '</div>'; };
      U.modal({ title: '✦ The Paths', html: '<p class="muted" style="margin-top:0">Walk one Path at a time; its Aeon\'s blessing follows you into every world.' + (SR.godMode() ? ' God Mode on the Path of Elation: ' + esc(MD.data.starrailConfig.ahaFavourite.text) + '.' : '') + '</p>' +
        '<div style="max-height:55vh;overflow:auto">' + Object.keys(P).map(row).join('') + '</div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-action="srWalk" data-id="">Walk no Path</button></div>', buttons: [{ label: 'Close' }] });
    },
    srWalk: d => { if (MD.starrail.walk(d.id || null)) { U.closeModal(); ACTIONS.srPath(); U.markDirty('combat', 'overview'); } },
    alchemyPick: () => {
      const AL = MD.alchemy, a = MD.state.alchemy, I = MD.data.items, lock = a.locked || {}, cur = AL.stone() ? null : AL.material();
      const own = Object.keys(MD.data.tradeGoods).filter(k => AL.payable(k) && MD.resources.itemCount(k) > 0).sort((x, y) => MD.resources.itemCount(y) - MD.resources.itemCount(x));
      const row = k => '<div class="row" style="gap:8px;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--line)"><span>' + I[k].icon + ' ' + esc(I[k].name) + ' <span class="dim mono">' + fmt(MD.resources.itemCount(k)) + '</span>' + (k === cur ? ' <span class="chip">pays next</span>' : '') + '</span><span class="row" style="gap:6px">' +
        '<button class="btn sm' + (a.pick === k ? ' primary' : ' ghost') + '" data-action="alchemySet" data-id="' + k + '">' + (a.pick === k ? '✓ Your choice' : 'Pay with this') + '</button>' +
        '<button class="btn sm ghost" data-action="alchemyLock" data-id="' + k + '" data-tip="' + (lock[k] ? 'Locked: the automatic choice never uses it' : 'Lock it: the automatic choice will leave it alone') + '">' + (lock[k] ? '🔒' : '🔓') + '</button></span></div>';
      U.modal({ title: '⚗ Equivalent Exchange: what pays?', html: '<p class="muted" style="margin-top:0">In Fullmetal Alchemist every skill is paid in materials, 1 unit per 10 mana. <b>Automatic</b> pays with your most plentiful material that is not locked. <b>Your choice</b> pays first while it lasts, then the automatic choice takes over. Deer Crackers, Coffee Jelly, Strawberry Milk, potions, Manatite, Tarot Cards, Arrow Fragments, Grail Shards and Soul Chips are never used.' + (AL.stone() ? ' <b>The Philosopher\'s Stone is equipped: it pays for everything.</b>' : '') + '</p>' +
        '<div class="row" style="gap:8px;margin-bottom:8px"><button class="btn sm' + (!a.pick ? ' primary' : ' ghost') + '" data-action="alchemySet" data-id="">' + (!a.pick ? '✓ ' : '') + 'Automatic (most plentiful)</button></div>' +
        '<div style="max-height:50vh;overflow:auto">' + (own.map(row).join('') || '<p class="muted">You have no material that can pay.</p>') + '</div>', buttons: [{ label: 'Close' }] });
    },
    alchemySet: d => { if (MD.alchemy.setPick(d.id || '')) { U.closeModal(); ACTIONS.alchemyPick(); } },
    alchemyLock: d => { if (MD.alchemy.toggleLock(d.id)) { U.closeModal(); ACTIONS.alchemyPick(); } },
    dupHuntPick: d => {
      const X = MD.expeditions, x = X.slots()[+d.i]; if (!x) return;
      const C = MD.combat, z = MD.data.realms[x.realm].zones[X.idx(x)], cur = X.hunt(x), E = MD.data.enemies, seen = new Set();
      const rows = z.pool.filter(p => !seen.has(p.enemy) && seen.add(p.enemy)).map(p => { const e = E[p.enemy], ok = C.huntable(z, p.enemy), met = (MD.state.stats.killsBy[p.enemy] || 0) > 0 || MD.sage.analysis(p.enemy) > 0;
        const why = !met ? 'not met yet' : e.boss ? 'a boss' : e.traits.flee ? 'flees' : '';
        return '<button class="btn hunt-opt' + (cur === p.enemy ? ' primary' : '') + '" data-action="dupHuntSet" data-i="' + d.i + '" data-id="' + p.enemy + '"' + (ok ? '' : ' disabled') + '>' + (met ? MD.codes.icon(e) + ' ' + esc(e.name) : '❔ ???') + (why ? ' <span class="dim">· ' + why + '</span>' : '') + '</button>'; }).join('');
      U.modal({ title: '🎯 Duplicate hunt in ' + esc(z.name), html: '<p class="muted" style="margin-top:0">About <b>' + Math.round(C.huntShare() * 100) + '%</b> of this duplicate\'s encounters become the enemy you choose — for its materials and skills. Great Sage recalculates its earnings and risk for the new mix.</p><div class="hunt-list">' + rows + '</div>',
        buttons: [{ label: 'Close' }].concat(cur ? [{ label: 'Stop hunting', cls: 'ghost', onClick: () => { X.setHunt(+d.i, null); U.markDirty('duplicates'); } }] : []) });
    },
    dupHuntSet: d => { if (MD.expeditions.setHunt(+d.i, d.id)) { U.closeModal(); U.toast('🎯 The duplicate hunts ' + esc(MD.data.enemies[d.id].name) + '.', 'good'); U.markDirty('duplicates'); } },
    realmChip: d => { const fn = CHANGES[d.target]; if (fn) fn(d.v); },
    achView: d => { U.achView = d.v; U.markDirty('achievements'); },
    presetSave: () => { if (MD.presets.save()) U.toast('Current setup saved as a preset.', 'good'); else U.toast('All ' + MD.presets.MAX + ' preset places are used — overwrite or delete one.', 'warn'); },
    presetApply: d => { const r = MD.presets.apply(+d.i); if (!r.ok) return; const p = MD.presets.list()[+d.i];
      U.toast('Preset “' + esc(p.name) + '” applied.' + (r.missing.length ? ' Not available: ' + esc(r.missing.join(', ')) + '.' : ''), r.missing.length ? 'warn' : 'good'); },
    presetOverwrite: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Overwrite “' + esc(p.name) + '”?', html: '<p>The preset is replaced by your current abilities, Stand, Hero, Servant and gear.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Overwrite', cls: 'primary', onClick: () => { MD.presets.save(p.name, +d.i); U.toast('Preset updated.', 'good'); } }] }); },
    presetRename: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Rename preset', html: '<input class="btn" style="text-align:left;width:100%" id="preset-name" maxlength="24" value="' + esc(p.name) + '">',
      buttons: [{ label: 'Cancel' }, { label: 'Rename', cls: 'primary', onClick: m => { const v = (m && m.querySelector ? m.querySelector('#preset-name') : document.getElementById('preset-name')).value; MD.presets.rename(+d.i, v); } }] }); },
    presetDelete: d => { const p = MD.presets.list()[+d.i]; if (!p) return; U.modal({ title: 'Delete “' + esc(p.name) + '”?', html: '<p>Only the preset is deleted; your current setup does not change.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Delete', cls: 'danger', onClick: () => MD.presets.remove(+d.i) }] }); },
    notifyToggle: () => { const se = MD.state.settings;
      if (se.notify) { se.notify = false; U.markDirty('settings'); return; }
      if (!MD.notify.supported()) { U.toast('This browser does not offer notifications here (a page opened from a file usually cannot).', 'warn'); return; }
      MD.notify.request().then(perm => { if (perm === 'granted') { se.notify = true; U.toast('Notifications on: you hear from Great Sage when long timers finish while the game is in the background.', 'good'); } else U.toast('Notifications are blocked for this page. Allow them in the browser\'s site settings, then try again.', 'warn'); U.markDirty('settings'); }); },
    notifyTest: () => { if (!MD.notify.test()) U.toast('Could not show a notification (permission missing or not supported here).', 'warn'); },
    pupBreed: () => { const s = U.pupSel || {}; if (MD.pups.breed(s.a, s.b)) { U.pupSel.b = ''; U.markDirty('tempest'); } },
    pupPack: d => { MD.pups.togglePack(d.id); U.markDirty('tempest', 'combat'); },
    pupRelease: d => { const p = MD.pups.get(d.id); if (!p) return; U.modal({ title: 'Release ' + esc(p.name) + '?', html: '<p>' + esc(p.name) + ' (level ' + p.level + ') will join a wild pack. This cannot be undone.</p>', buttons: [{ label: 'Keep' }, { label: 'Release', cls: 'danger', onClick: () => { MD.pups.release(d.id); U.markDirty('tempest'); } }] }); },
    loopStart: d => { if (MD.loops.start(d.id)) U.markDirty('raids'); },
    loopChoose: d => { const r = MD.loops.choose(d.i); if (r && r.solved) U.modal({ title: '⟲ ' + esc(MD.data.loopScenarios[d.sid].name), html: '<p>Solved after <b>' + r.deaths + '</b> death' + (r.deaths === 1 ? '' : 's') + ': <b>' + '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars) + '</b>' + (r.first ? ' — first solve rewards collected.' : '.') + '</p>', buttons: [{ label: 'Onward', cls: 'primary' }] }); U.markDirty('raids'); },
    loopAbandon: () => { MD.loops.abandon(); U.markDirty('raids'); },
    gwAuto: d => { const a = MD.grailWar.auto(); a[d.k] = !a[d.k]; if (d.k === 'enter') a.warned = -1; U.markDirty('raids'); },
    resView: d => { U.resView = d.v; U.markDirty('sage'); },
    techStart: d => { const go = () => { if (MD.tech.start(d.id)) U.markDirty('sage'); }; if (MD.tech.canStart(d.id)) go(); else U.supplyThen('tech', d.id, 'build', go); },
    upView: d => { U.upView = d.v; U.markDirty('upgrades'); },
    upRealm: d => { U.upRealm = d.v; U.markDirty('upgrades'); },
    rqView: d => { U.rqView = d.v; U.markDirty('raids'); },
    fpsPlay: d => { if (MD.fpsView) MD.fpsView.open(+d.i || 0); },
    dashPlay: () => { if (MD.dashView) MD.dashView.open('code'); },
    srStart: () => { if (MD.simrun.start(U.srLevel || MD.simrun.maxLevel())) U.setTab('combat'); },
    srPick: d => { MD.simrun.choose(d.id); },
    srLeave: () => { MD.simrun.leave(); },
    // Great Sage's Card Table (v1.103.0)
    cardView: d => { U.cardView = d.v; U.markDirty('raids'); },
    cardDuel: d => { if (!MD.cards.duelStart(d.id)) U.toast('Finish the game on the table first.', 'warn'); },
    cardConquest: d => { U.cq.sel = null; if (!MD.cards.conquestStart(d.id)) U.toast('Finish the game on the table first.', 'warn'); },
    cardPlay: d => { MD.cards.play(+d.i); },
    cardForfeit: () => { MD.cards.forfeit(); },
    cardClose: () => { MD.cards.close(); U.cq.sel = null; },
    draftStart: () => { MD.cards.draftStart(); },
    draftPick: d => { MD.cards.draftPick(+d.i); },
    draftDevour: d => { MD.cards.draftDevour(+d.i); },
    cqSel: d => { U.cq.sel = U.cq.sel === +d.i ? null : +d.i; U.markDirty('raids'); },
    cqPlace: d => { if (U.cq.sel != null && MD.cards.conquestPlace(U.cq.sel, +d.i)) U.cq.sel = null; },
    hlStart: d => { MD.cards.hlStart(+d.i); },
    hlGuess: d => { MD.cards.hlGuess(d.v); },
    hlCash: () => { MD.cards.hlCash(); },
    bjStart: d => { MD.cards.bjStart(+d.i); },
    bjHit: () => { MD.cards.bjHit(); },
    bjStand: () => { MD.cards.bjStand(); },
    deckAuto: () => { MD.cards.setAuto(!MD.cards.st().auto); },
    deckAdd: d => { MD.cards.addToDeck(d.id); },
    deckRemove: d => { MD.cards.removeFromDeck(d.id); },
    cardBack: d => { MD.cards.setBack(d.id); },
    // Style features (v1.105.0)
    exploitStart: () => { MD.styles.exploitStart(); U.markDirty('combat'); },
    exploitPress: d => { MD.styles.exploitPress(d.v); },
    takeMask: d => { MD.styles.takeMask(d.id); },
    // The System (v1.104.0)
    sysAwaken: () => U.sysOffer(),
    sysAssign: d => { MD.system.assign(d.id, d.v === 'all' ? MD.system.st().points : +d.v || 1); },
    sysRespec: () => U.modal({ title: '⬛ Reset your stats?', html: '<p>Every point you placed comes back to spend again. Free once per day.</p>', buttons: [{ label: 'Keep them' }, { label: 'Reset', cls: 'primary', onClick: () => { MD.system.respec(); } }] }),
    sysPenalty: () => { if (!MD.system.penaltyStart()) U.toast('Enter the Penalty Zone from an ordinary zone fight (not a raid, dungeon, the Tower or the Grail War).', 'warn'); else U.setTab('combat'); },
    sysJobStart: () => { if (MD.system.jobStart()) { const i = MD.system.jobZoneIndex(); if (MD.state.realm.current === 'sololeveling' && i >= 0 && MD.combat.zoneOpen(i)) MD.combat.selectZone(i); } },
    sysJobCancel: () => MD.system.jobCancel(),
    sysJob: d => { const S = MD.system.st(), free = S.jobReady || d.id === 'monarch';
      if (free) { MD.system.chooseJob(d.id); return; }
      U.modal({ title: '⬛ Change your job?', html: '<p>Changing to <b>' + esc(MD.data.systemJobs[d.id].name) + '</b> costs ◆ ' + fmt(MD.system.changeCost()) + ' (about an hour of Essence income).</p>',
        buttons: [{ label: 'Cancel' }, { label: 'Change', cls: 'primary', onClick: () => { if (!MD.system.chooseJob(d.id)) U.toast('Not enough Essence.', 'warn'); } }] }); },
    sysTitle: d => { MD.system.setTitle(d.id || null); },
    raidRealm: d => { U.raidRealm = d.v; U.markDirty('raids'); },
    rfPath: d => { MD.rareFinds.setPath(d.id); U.markDirty('inventory'); },
    rfSkill: () => { U.abView = 'abilities'; U.setTab('abilities'); U.markDirty('abilities'); },
    rfEat: d => { MD.rareFinds.eat(d.id, d.n === 'all' ? Infinity : Number(d.n) || 1); U.markDirty('inventory'); },
    rfWish: d => { const out = MD.rareFinds.wish(d.id); if (out) U.modal({ title: '🐉 Shenron', html: '<p>' + esc(out) + '</p>', buttons: [{ label: 'OK', cls: 'primary' }] }); U.markDirty('inventory'); },
    rfIsekai: () => {
      U.modal({ title: '🚚 Get Isekai\'d?', html: '<p>Truck-kun ends this life right now, even without the True Demon Lord evolution. You gain <b>' + Math.floor(MD.prestige.preview().total * MD.rareFinds.soulMult()) + ' Souls</b> (×' + MD.rareFinds.soulMult().toFixed(2) + '). It is a reincarnation in every other way. The Bumper is used up.</p><p>Type <b>HONK</b> to confirm.</p><input class="btn" style="text-align:left;width:100%" id="honk-word" autocomplete="off"><p class="c-bad" id="honk-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not yet' }, { label: 'Get Isekai\'d', cls: 'danger', onClick: m => {
          if (m.querySelector('#honk-word').value.trim().toUpperCase() !== 'HONK') { m.querySelector('#honk-err').textContent = 'Type HONK to confirm.'; return false; }
          if (MD.rareFinds.isekai() === false) { m.querySelector('#honk-err').textContent = 'Not possible right now.'; return false; }
          U.setTab('combat');
        } }] });
    },
    invView: d => { U.inv.view = d.v; U.inv.slot = 'all'; U.markDirty('inventory'); },
    invSlot: d => { U.inv.slot = d.v; U.markDirty('inventory'); },
    invCraftable: () => { U.inv.craftable = !U.inv.craftable; U.markDirty('inventory'); },
    claimQuest: d => MD.guild.claim(+d.i),
    rerollQuest: d => MD.guild.reroll(+d.i),
    toggleAutoKeys: () => { MD.state.automation.autoKeys = MD.state.automation.autoKeys === false; U.markDirty('raids'); },
    deployDup: d => { if (!MD.expeditions.deploy(d.realm, +d.zone)) U.toast('Cannot deploy there right now.', 'warn'); },
    recallDup: d => MD.expeditions.recall(+d.i),
    travelRealm: d => { MD.realms.travel(d.id); U.setTab('combat'); if (MD.tes.clerkWaits() && !MD.state.tes.visits) ACTIONS.tesClerk(); }, // the very first arrival: he would like a word
    pierce: d => {
      const i = +d.i, t = MD.data.arrowConfig.resolve[i], req = MD.arrow.requiemReady(i);
      const go = () => {
        const r = MD.arrow.pierce(i); if (!r) return;
        U.markDirty('abilities', 'combat');
        const nm = r.stand ? MD.abilities.displayName(r.stand) : '';
        U.modal({ title: r.ok ? (r.requiem ? '✨ Gold Experience Requiem' : '🏹 Awakening') : '🏹 Rejected',
          html: !r.ok ? '<p>The Arrow pierces you — and rejects you. You survive, barely.</p><p class="c-warn">For ' + r.minutes + ' minutes you deal ' + Math.round(-MD.data.arrowConfig.rejectDmg * 100) + '% less damage and cannot try again.</p><p class="dim">Each rejection brings you closer: after ' + MD.data.arrowConfig.pity + ' in a row, the next piercing always awakens something.</p>'
            : r.requiem ? '<p>The Arrow chooses Gold Experience. It transcends into <b>Gold Experience Requiem</b>: every action against you returns to zero.</p>'
            : r.isNew ? '<p>Something stands behind you. A new Stand: <b>「' + esc(nm) + '」</b>.</p><p class="dim">' + esc(MD.data.abilities[r.stand].description) + '</p>'
            : '<p><b>「' + esc(nm) + '」</b> answers the Arrow again and grows stronger (+' + MD.data.arrowConfig.dupMastery + ' mastery).</p>',
          buttons: r.ok && r.isNew ? [{ label: 'Later' }, { label: 'Summon it', cls: 'primary', onClick: () => { MD.abilities.equipStand(r.stand); } }] : [{ label: 'OK', cls: 'primary' }] });
      };
      U.modal({ title: '🏹 Pierce yourself — ' + t.name, html: '<p>Cost: 🏹 ' + t.fragments + ' Arrow Fragments, ◆ ' + fmt(t.essence) + ' Essence. Chance: <b>' + Math.round(MD.arrow.chance(i) * 100) + '%</b>.</p>' +
        (req ? '<p class="c-good"><b>Gold Experience is summoned and fully mastered: if the Arrow accepts you, it becomes Requiem.</b></p>' : '') +
        '<p class="dim">If the Arrow rejects you: ' + t.rejectMin + ' minutes of ' + Math.round(-MD.data.arrowConfig.rejectDmg * 100) + '% less damage.</p>', buttons: [{ label: 'Not yet' }, { label: 'Pierce', cls: 'danger', onClick: () => { setTimeout(go, 0); } }] });
    },
    tarotRead: () => {
      const r = MD.tarot.read(); if (!r) return;
      U.markDirty('abilities');
      U.modal({ title: '🃏 Avdol\'s reading', html: '<div class="tarot-spread">' + r.map(x => { const c = MD.tarot.card(x.card);
        return '<div class="tarot-card' + (c.stand ? ' stand' : c.owned ? ' owned' : '') + '"><div class="kicker">' + x.pos + (x.pos === 'Future' ? ' ×2' : '') + '</div><div class="tc-n">' + c.n + '</div><b>' + esc(c.name) + '</b><p>' + esc(x.text) + '</p></div>'; }).join('') + '</div>',
        buttons: [{ label: 'Read again', onClick: () => { if (!MD.tarot.can()) { U.toast('Not enough Tarot Cards or Essence.', 'warn'); return false; } setTimeout(() => ACTIONS.tarotRead(), 0); } }, { label: 'OK', cls: 'primary' }] });
    },
    deal: d => { if (MD.den.deal(+d.i)) U.markDirty('den'); },
    shadowPromote: d => { if (MD.shadows.promote(d.id)) U.markDirty('tempest', 'combat'); },
    bxPray: () => { if (MD.beingX.choose('pray')) { U.toast('✝ You pray. Faith will bring the Miracle.', 'level'); U.markDirty('abilities', 'combat'); } },
    bxDefy: () => U.modal({ title: 'Defy Being X?', html: '<p>For the rest of this life: no Faith, no Miracle and no mental pollution. Instead, <b>+8% cooldown speed</b> and <b>+20% XP</b>. You choose again after reincarnating.</p>',
      buttons: [{ label: 'Defy him', cls: 'primary', onClick: () => { if (MD.beingX.choose('defy')) { U.toast('✝ You defy Being X.', 'level'); U.markDirty('abilities', 'combat'); } } }, { label: 'Not yet' }] }),
    ascend: d => { if (MD.fate.ascend(d.id)) { const n = MD.fate.ascension(d.id); U.toast('⚜ ' + esc(MD.data.abilities[d.id].name) + (n >= MD.data.ascensionConfig.max ? ' is now a <b>Masterwork Servant</b>!' : ' ascends to ★' + n + '.'), 'level'); U.markDirty('abilities', 'combat'); } },
    wpConvene: () => { if (MD.walpurgis.convene()) U.markDirty('raids'); },
    wpChoose: d => {
      const r = MD.walpurgis.choose(+d.i); if (!r) return; U.markDirty('raids', 'overview');
      const L = MD.data.demonLords, ch = Object.keys(r.eff).map(id => L[id].icon + ' ' + L[id].name + ' ' + (r.eff[id] > 0 ? '+' : '') + r.eff[id]).join(' · ');
      if (ch) U.toast(esc(ch), 'info');
      if (r.done) U.modal({ title: '🌙 The banquet ends', html: '<p>+◆ ' + fmt(r.essence) + ' and a <b>Walpurgis Summons</b>.</p>' + (r.first ? '<p>Clayman refuses to accept the council\'s verdict. <b>The trial</b> is open in Raids (Jura) — the Summons is your key.</p>' : '') + '<p class="dim">The next banquet convenes in ' + MD.fmtTime((MD.walpurgis.nextPeriod() - Date.now()) / 1000) + '.</p>', buttons: [{ label: 'OK', cls: 'primary' }] });
    },
    cvSend: () => { const c = MD.caravans.send(PANELS.tempest.cvOrder()); if (c) { U.toast('🐎 Caravan on its way to ' + esc(MD.data.caravanRoutes[c.dest].name) + '.', 'good'); U.caravan.qty = 0; U.markDirty('tempest'); } },
    cvSort: d => { U.caravan.sort = d.v; U.markDirty('tempest'); },
    cvPick: d => { U.caravan.dest = d.id; U.markDirty('tempest'); },
    cvMax: () => { const o = PANELS.tempest.cvOrder(); U.caravan.qty = Math.min(MD.caravans.capacity(o.escort), MD.resources.itemCount(o.cargo || '')); U.markDirty('tempest'); },
    goCabbage: () => { if (MD.realms.travel('konosuba') || MD.state.realm.current === 'konosuba') U.setTab('combat'); },
    pokerAct: d => {
      const r = MD.den.act(d.v); if (!r) return;
      U.markDirty('den');
      U.den.last = r;
    },
    dollGo: d => { if (MD.den.challenge(d.id)) { U.den.last = null; U.markDirty('den'); } },
    denPlay: d => {
      const r = MD.den.play(d.v); if (!r) return; U.markDirty('den', 'abilities');
      if (r.end) {
        const dl = MD.data.soulDolls.find(x => x.id === r.doll);
        U.modal({ title: r.end === 'won' ? '🎮 You win!' : '🎮 Terence wins', html: r.end === 'won'
          ? '<p>' + (dl.final ? 'Terence stares at the screen. For once, his Stand read nothing useful.' : 'The doll\'s glass eyes clear: <b>' + esc(dl.name) + '</b>\'s soul is free.') + '</p>' + (r.stand ? '<p>Great Sage reads the freed soul and replicates its Stand: <b>「' + esc(MD.data.abilities[r.stand].name) + '」</b>.</p>' : '') + '<p>+' + r.chips + ' 🪙 Soul Chips.</p>'
          : '<p>"Yes… no… yes. I could read every answer in your soul." Your entry fee stays on the table.</p><p class="dim">Tip: Great Sage\'s hint gets better with Raphael and Ciel; mind protection and a higher wisdom tier make you harder to read. Letting your Stand play is random — but unreadable.</p>',
          buttons: [{ label: 'OK', cls: 'primary' }] });
      }
    },
    denForfeit: () => { MD.den.forfeit(); U.markDirty('den'); },
    denView: d => { U.denView = d.v; U.markDirty('den'); },
    catDeal: d => { if (MD.denGames.catDeal(+d.i)) { U.den.catLast = null; U.markDirty('den'); } },
    catPlay: d => { const r = MD.denGames.catPlay(d.v); if (r) { U.den.catLast = r; U.markDirty('den', 'inventory'); } },
    coinStart: d => { if (MD.denGames.coinStart(+d.i)) { U.den.coinLast = null; U.markDirty('den'); } },
    coinPlay: d => { const r = MD.denGames.coinPlay(d.v); if (r && r.end) { U.den.coinLast = r; U.markDirty('den', 'inventory'); } },
    rpsStake: d => { U.den.rpsStake = +d.i; U.markDirty('den'); },
    rpsThrow: d => { const r = MD.denGames.rps(U.den.rpsStake || 0, d.v); if (r) { U.den.rpsLast = r; U.markDirty('den', 'inventory'); } },
    fmegaGo: () => { if (MD.denGames.fmegaStart()) U.fmega(); },
    bbStart: () => { if (MD.denGames.bbStart()) { U.den.bbLast = null; U.markDirty('den'); } },
    bbPitch: d => { const r = MD.denGames.bbPitch(d.v); if (r) { U.den.bbLast = r; if (r.end) PANELS.den.f2Result('⚾ Oh! That\'s a Baseball!', r.end === 'won', r.reward, (r.end === 'won' ? 'Six strikes — Terence never read a thing.' : 'Three hits — Atum read you.')); U.markDirty('den', 'inventory'); } },
    bbForfeit: () => { MD.denGames.bbForfeit(); U.markDirty('den'); },
    denBuy: d => { if (MD.den.buy(d.id)) { U.toast(MD.data.denShop[d.id].name + ' bought.', 'good'); U.markDirty('den', 'inventory'); } },
    gshopBuy: d => { if (MD.grailShop.buy(d.id)) { U.toast(MD.data.grailShop[d.id].name + ' bought.', 'good'); U.markDirty('raids', 'combat'); } },
    cook: () => {
      const r = MD.kitchen.cook(U.kitchen.sel); if (!r) return;
      U.markDirty('tempest', 'overview');
      const eff = PANELS.tempest.effText(r.tastes, r.mult);
      U.modal({ title: '🍳 ' + r.name, html: r.disaster
        ? (r.devoured ? '<p>It glows. It moves. Gluttony swallows it whole before it can do anything to you — and keeps some of its power.</p><p>For ' + MD.data.kitchenConfig.mealMin + ' minutes: <b class="c-good">' + eff + '</b></p>'
          : '<p>Shion beams at you. You eat it, because you love her. It does not love you back.</p><p>For ' + MD.data.kitchenConfig.debuffMin + ' minutes: <b class="c-warn">' + eff + '</b></p>')
        : '<p>Against all odds, it is delicious.</p><p>For ' + MD.data.kitchenConfig.mealMin + ' minutes: <b class="c-good">' + eff + '</b></p>',
        buttons: [{ label: r.disaster && !r.devoured ? 'Thank you, Shion…' : 'Thank you, Shion!', cls: 'primary' }] });
    },
    gwEnter: () => { if (MD.grailWar.enter()) U.setTab('combat'); },
    gdEnter: () => { MD.grailWar.draftEnter(); U.markDirty('raids'); },
    gdToggle: d => { MD.grailWar.draftToggle(d.id); U.markDirty('raids'); },
    gdConfirm: () => { MD.grailWar.draftConfirm(); U.markDirty('raids', 'combat'); },
    gdSend: d => { if (MD.grailWar.draftSend(d.id)) U.setTab('combat'); },
    gdBest: () => { const id = MD.grailWar.draftBest(); if (id && MD.grailWar.draftSend(id)) U.setTab('combat'); },
    gdForfeit: () => U.modal({ title: 'Leave the Grail Draft?', html: '<p>Your draft ends here. Grail Shards from matches you already won stay yours.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Leave', cls: 'danger', onClick: () => { MD.grailWar.forfeit(); } }] }),
    gwForfeit: () => U.modal({ title: 'Forfeit the Holy Grail War?', html: '<p>You leave the bracket. Grail Shards from matches you already won stay yours.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Forfeit', cls: 'danger', onClick: () => { MD.grailWar.forfeit(); } }] }),
    enterRaid: d => {
      if (!MD.raids.canEnter(d.id)) { if (!d.supplied) U.supplyThen('raid', d.id, 'enter', () => ACTIONS.enterRaid(Object.assign({}, d, { supplied: true }))); return; }
      const r = MD.data.raids[d.id];
      U.modal({
        title: 'Enter ' + r.name + '?',
        html: '<p>Consumes 1 <b>' + esc(MD.data.items[r.key].name) + '</b>. If you lose, the key is gone but Great Sage keeps everything it learned about the phases you reached.</p><ol>' + r.phases.map(ph => '<li><b>' + esc(ph.name) + '</b> — ' + esc(ph.briefing) + '</li>').join('') + '</ol><p class="dim">Prepare your loadout and modes first. Raids never progress while you are away.</p>',
        buttons: [{ label: 'Not yet' }, { label: 'Begin raid', cls: 'primary', onClick: () => { if (MD.raids.enter(d.id)) U.setTab('combat'); } }]
      });
    },
    soulBuy: d => MD.prestige.buy(d.id),
    preView: d => { U.preView = d.v; U.markDirty('prestige'); },
    dragonBuy: d => MD.ascension.buy(d.id),
    autoRebirth: () => { const a = MD.state.dragon.auto; a.on = !a.on; U.markDirty('prestige'); },
    dragonAscend: () => {
      const pv = MD.ascension.preview();
      U.modal({ title: '🐉 Ascend as a True Dragon?', html: '<p>You gain <b>' + pv.total + ' Dragon Factors</b>. This life ends like a reincarnation — <b>and your Souls (' + fmt(MD.prestige.souls()) + ') and the whole Soul Tree are gone</b>. Abilities, gear, achievements and everything reincarnation keeps stay.</p>' +
        '<p>Type <b>ASCEND</b> to confirm.</p><input class="btn" style="text-align:left;width:100%" id="ascend-word" autocomplete="off"><p class="c-bad" id="ascend-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not yet' }, { label: 'Ascend', cls: 'danger', onClick: m => {
          if (m.querySelector('#ascend-word').value.trim().toUpperCase() !== 'ASCEND') { m.querySelector('#ascend-err').textContent = 'Type ASCEND to confirm.'; return false; }
          if (MD.ascension.ascend() === false) { m.querySelector('#ascend-err').textContent = 'Not possible right now.'; return false; }
          U.preView = 'ascension'; U.setTab('prestige');
        } }] });
    },
    reincarnate: () => {
      const pv = MD.prestige.preview();
      U.modal({ title: 'Reincarnate?', html: '<p>You gain <b>' + pv.total + ' Souls</b> and wake up in the sealed cave as a Slime. Abilities, unique skills, gear, analysis and records stay; levels, Essence, upgrades, materials, research and realm progress reset; species and archetype EP (nodes and ranks) is refunded; your Attuned Paths stay chosen.</p>' + (() => { const held = [['grailShard', 'Grail Shards'], ['arrowFragment', 'Arrow Fragments'], ['tarotCard', 'Tarot Cards'], ['soulChip', 'Soul Chips'], ['deerCracker', 'Deer Crackers'], ['cabbageHeart', 'Cabbage Hearts']].filter(x => MD.resources.itemCount(x[0]) > 0).map(x => fmt(MD.resources.itemCount(x[0])) + ' ' + x[1]); return held.length ? '<p class="c-warn">You still hold ' + held.join(', ') + ' — like every material, they are lost. Spend them first (Grail Shard shop, the Stand Arrow, tarot readings).</p>' : ''; })() + (() => { const st = MD.state, r = []; if (st.trust && st.trust.value) r.push(fmt(st.trust.value) + ' Trust'); if (st.zenkai && st.zenkai.stacks) r.push(st.zenkai.stacks + ' Zenkai stacks'); if (st.heroAssoc && st.heroAssoc.points) r.push('Hero Association Class ' + MD.heroAssoc.className() + ' (' + fmt(st.heroAssoc.points) + ' points)'); return r.length ? '<p class="c-warn">Your standing resets too: ' + r.join(', ') + '. Your best records are kept.</p>' : ''; })() + '<p>Type <b>REBORN</b> to confirm.</p><input type="text" id="reborn-word" autocomplete="off"><div class="err" id="reborn-err"></div>',
        buttons: [{ label: 'Not yet' }, { label: 'Reincarnate', cls: 'danger', onClick: m => {
          if (m.querySelector('#reborn-word').value.trim().toUpperCase() !== 'REBORN') { m.querySelector('#reborn-err').textContent = 'Type REBORN to confirm.'; return false; }
          MD.prestige.reincarnate(); U.setTab('combat');
        } }] });
    },
    tpBuild: d => MD.tempest.build(d.id),
    lbRecruit: d => MD.labyrinth.recruit(d.id),
    dpSign: d => MD.diplomacy.sign(d.id),
    tpFocus: d => { const el = document.getElementById('tpb-' + d.id); if (el) { el.scrollIntoView({ behavior: MD.state.settings.reduceMotion ? 'auto' : 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1200); } },
    tpName: d => MD.tempest.name(d.id),
    tpJoin: d => { if (!MD.tempest.join(d.id)) U.toast('The party is full (' + MD.tempest.partySize() + '). Remove someone first.', 'warn'); },
    tpLeave: d => MD.tempest.leave(d.id),
    tpEvolve: d => MD.tempest.evolve(d.id),
    tpFestival: () => MD.tempest.evolve(MD.tempest.evoReady()),
    towerStart: d => { if (MD.tower.start(+d.f)) U.setTab('combat'); else U.toast('You cannot start a climb right now.', 'warn'); },
    towerLeave: () => U.modal({ title: 'Stop climbing?', html: '<p>The climb ends. Your record and everything you earned stay.</p>', buttons: [{ label: 'Keep climbing' }, { label: 'Stop', cls: 'danger', onClick: () => { MD.tower.leave(); } }] }),
    tpView: d => { U.tpView = d.v; U.markDirty('tempest'); },
    towerEvent: d => { const r = MD.tower.choose(d.v); if (r) { U.toast(esc(MD.data.towerEvents[r.id].name) + ': ' + esc(r.text), 'info'); U.markDirty('tower', 'combat'); } },
    duelView: d => { U.duelPick = U.duelPick === d.id ? null : d.id; U.markDirty('raids'); },
    tourHold: () => { const r = MD.tourism.hold(U.champion); if (r) U.toast('🏆 ' + esc(MD.data.allies[U.champion].name) + (r.champion ? ' is the champion of the Founder\'s Festival!' : ' won ' + r.won + ' round' + (r.won === 1 ? '' : 's') + '.') + (r.medals ? ' +' + r.medals + ' 🎖' : ''), r.champion ? 'level' : r.won ? 'good' : 'warn'); },
    armySend: () => { const o = U.army, m = MD.army.send(o.unit, o.realm, +o.hours); if (m) { U.toast(MD.data.armyUnits[m.unit].icon + ' ' + esc(MD.data.armyUnits[m.unit].name) + ' march on ' + esc(MD.data.realms[m.realm].name) + '.', 'good'); U.army.unit = ''; } },
    armyRecall: d => MD.army.recall(+d.id),
    armyHours: d => { U.army.hours = +d.v; U.markDirty('tempest'); },
    towerView: d => { if (d.v === 'rift' && !MD.rift.unlocked()) return; U.towerView = d.v; U.markDirty('tower'); },
    riftStart: d => { if (MD.rift.start(+d.f)) U.setTab('combat'); else U.toast('You cannot enter the Rift right now.', 'warn'); },
    riftBuy: d => { if (MD.rift.buy(d.id)) U.toast('Bought: ' + esc(MD.data.riftShop[d.id].name || MD.data.equipment[MD.data.riftShop[d.id].equip].name) + '.', 'good'); },
    towerAutoRetry: () => { MD.state.tower.autoRetry = !MD.state.tower.autoRetry; U.markDirty('tower'); },
    dgEnter: d => { if (MD.dungeons.enter(d.id)) U.markDirty('*'); else U.toast('You cannot enter right now (finish your raid first).', 'warn'); },
    dgChoose: d => { MD.dungeons.choose(+d.i); const r = MD.dungeons.run(); if (r && r.room) U.setTab('combat'); },
    dgBoon: d => MD.dungeons.takeBoon(d.id),
    dgAnswer: d => MD.dungeons.answer(d.opt),
    cielToggle: d => MD.ciel.set(d.path, !(d.path === 'rooms' ? MD.state.ciel.rooms : MD.state.ciel[d.path.split('.')[0]].on)),
    dgEvent: d => MD.dungeons.resolveEvent(d.opt),
    dgLeave: () => U.modal({ title: 'Leave the dungeon?', html: '<p>You keep <b>everything</b> in your satchel. The run ends; your deepest floor is recorded.</p>',
      buttons: [{ label: 'Keep delving' }, { label: 'Leave with the satchel', cls: 'primary', onClick: () => { MD.dungeons.leave(); } }] }),
    dgGiveUp: () => U.modal({ title: 'Give up this run?', html: '<p>Like dying: you keep <b>' + Math.round(MD.dungeons.deathKeep() * 100) + '%</b> of your satchel. (Leave between rooms to keep all of it.)</p>',
      buttons: [{ label: 'Keep fighting' }, { label: 'Give up', cls: 'danger', onClick: () => { MD.dungeons.giveUp(); } }] }),
    abandonRaid: () => U.modal({ title: 'Abandon the raid?', html: '<p>This counts as a failure. The key is not refunded.</p>', buttons: [{ label: 'Keep fighting' }, { label: 'Abandon', cls: 'danger', onClick: () => { MD.raids.abandon(); } }] }),
    toggleAutoSynth: () => MD.automation.toggleSynth(),
    mgsTelepathy: () => { MD.mgs.toggleTelepathy(); U.markDirty('den'); },
    mgsExplode: () => { if (MD.mgs.explode()) U.markDirty('inventory', 'combat'); },
    mgsFool: () => { if (MD.mgs.fool(MD.cards.game() && MD.cards.game().m)) { U.toast('⏸ The Fool\'s World: hexes and auras fail this turn.'); MD.bus.emit('cards:changed'); } },
    simReroll: () => { if (MD.simrun.reroll()) U.toast('✦ Herta rerolls the blessings.'); },
    utilToggle: d => { MD.utility.toggle(d.v); U.markDirty('inventory'); },
    utilFollow: () => { const it = U.utilTrail || (MD.utility.st().trail || {}).item; if (!it) return; if (MD.utility.follow(it)) U.toast('🧵 Following the trail of ' + esc(MD.data.items[it].name) + '.', 'good'); else U.toast('No reachable zone yields that material right now.', 'warn'); U.markDirty('inventory', 'combat'); },
    utilRoom: d => { const sec = d.v === 'all' ? MD.utility.bank() : Number(d.v) || 0; if (!MD.utility.spend(sec)) U.toast('The Room cannot be used right now (finish your raid, dungeon, climb or run first).', 'warn'); },
    utilEgg: () => { const p = MD.utility.egg(); if (p) U.toast('🥚 ' + esc(p.name) + ' hatched from the egg lottery!', 'level'); U.markDirty('inventory', 'tempest'); },
    craft: () => MD.resources.craftPotion(),
    travel: d => { MD.combat.selectZone(+d.zone); U.setTab('combat'); },
    adminUnlock: () => {
      const inp = document.getElementById('admin-code');
      const cap = MD.achievements.captain.name(inp ? inp.value : ''); // a certain pirate's name (secret achievement)
      if (cap) { U.toast(cap === 'corrected' ? '🏴 ' + esc(MD.achievements.captain.sage()) + ': «…<em>Captain</em> Jack Sparrow, Master.»' : '🏴 ' + esc(MD.achievements.captain.sage()) + ': «Confirmed. Most people forget the title.»', cap === 'corrected' ? 'level' : 'info'); U.markDirty('settings', 'achievements'); if (inp) inp.value = ''; return; }
      const cid = MD.codes.redeem(inp ? inp.value : '');
      if (cid && /^lore/.test(cid)) { const L = MD.data.loreCodes[cid.split(':')[1]]; U.toast(cid.startsWith('lore-again') ? L.icon + ' You already found this secret: ' + L.name + '.' : L.icon + ' Lore secret found: ' + L.name + '! (' + MD.codes.loreCount() + ' / ' + Object.keys(MD.data.loreCodes).length + ')', cid.startsWith('lore-again') ? 'info' : 'level'); U.markDirty('settings', 'achievements'); if (inp) inp.value = ''; }
      else if (cid) { const c = MD.data.codes[cid]; U.toast(c.icon + ' ' + c.name + (c.permadeath ? ' — a permadeath challenge. Read the warning before you switch it on.' : MD.codes.isChallenge(cid) ? ' — challenge unlocked. Switch it on below when you are ready.' : ' — ' + c.desc), 'level'); U.markDirty('settings'); if (inp) inp.value = ''; }
      else if (MD.admin.unlockLab(inp ? inp.value : '')) { U.toast('Experimental features unlocked — toggle them in Settings → Code.', 'level'); U.markDirty('settings', 'sage'); if (inp) inp.value = ''; }
      else if (MD.admin.unlock(inp ? inp.value : '')) { U.toast('Admin access granted. The Admin tab is now available.', 'level'); U.setTab('admin'); }
      else { U.toast('Wrong code.', 'warn'); if (inp) inp.value = ''; }
    },
    adminRevoke: () => U.modal({ title: 'Remove admin access?', html: '<p>The Admin tab disappears and god mode and game speed are switched off. You can enter the code again later.</p>',
      buttons: [{ label: 'Keep it' }, { label: 'Remove access', cls: 'danger', onClick: () => { MD.admin.revoke(); U.toast('Admin access removed.'); } }] }),
    adm: d => { if (MD.adminUI) MD.adminUI.act(d); }, // the Admin console (scripts/adminui.js)
    codeSwitch: d => { const c = MD.data.codes[d.id];
      if (c.permadeath && !MD.codes.on(d.id)) return U.modal({ title: '☠ Ironman: permadeath', html: '<p class="c-bad"><b>Read this carefully.</b></p><p>With Ironman on, <b>one defeat deletes the game in this save slot (slot ' + MD.saveManager.active() + ') for good</b> — level, abilities, gear, research, achievements, reincarnations, the Dragon Tree, everything. There is no undo and no backup. It does not matter where you fall: a zone, a raid, a dungeon, the Tower or the Rift.</p>' +
        '<p>Other save slots are not affected. To try it without risking this game, use <b>Settings → Save slots → Copy here</b> first and play Ironman on the copy.</p><p>Type <b>PERMADEATH</b> to switch it on.</p><input class="btn" style="text-align:left;width:100%" id="iron-word" autocomplete="off"><p class="c-bad" id="iron-err" style="min-height:1.2em"></p>',
        buttons: [{ label: 'Not now', cls: 'primary' }, { label: 'Switch on permadeath', cls: 'danger', onClick: m => { if (m.querySelector('#iron-word').value.trim().toUpperCase() !== 'PERMADEATH') { m.querySelector('#iron-err').textContent = 'Type PERMADEATH to confirm.'; return false; } MD.codes.toggle(d.id); U.markDirty('settings', 'overview', 'combat'); } }] });
      if (MD.codes.isChallenge(d.id) && !MD.codes.on(d.id)) return U.modal({ title: c.icon + ' Start the challenge: ' + c.name + '?', html: '<p>' + esc(c.desc) + '</p><p class="dim">You can switch it off again at any time. Bosses you defeat while it is on count towards its achievement.</p>',
        buttons: [{ label: 'Not now' }, { label: 'Switch it on', cls: 'danger', onClick: () => { MD.codes.toggle(d.id); U.markDirty('settings', 'overview', 'combat'); } }] });
      MD.codes.toggle(d.id); },
    navGroup: d => { const t = MD.nav.target(d.g); if (t) U.setTab(t); },
    navMenu: () => { if (MD.nav.isOpen()) MD.nav.close(); else MD.nav.open(); },
    navClose: () => MD.nav.close(),
    toggleSetting: d => { MD.state.settings[d.key] = !MD.state.settings[d.key]; U.applySettings(); U.updatePfp(); U.markDirty('settings', 'sage', 'combat'); },
    exportSave: () => {
      const str = MD.saveManager.exportString();
      U.modal({
        title: 'Export save',
        html: '<p>Copy this text and keep it somewhere safe. Import it on any browser to continue.</p><textarea readonly id="export-text">' + esc(str) + '</textarea>',
        onOpen: m => { const t = m.querySelector('textarea'); t.focus(); t.select(); },
        buttons: [
          { label: 'Download file', onClick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([str], { type: 'text/plain' })); a.download = 'multiverse-devourer-save.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return false; } },
          { label: 'Copy', onClick: m => { const t = m.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(str) : Promise.reject()).then(() => U.toast('Save copied to clipboard.'), () => { document.execCommand('copy'); U.toast('Save copied.'); }); return false; } },
          { label: 'Done', cls: 'primary' }
        ]
      });
    },
    downloadCorrupt: () => {
      const c = MD.saveManager.corruptSave(); if (!c) { U.toast('No damaged save is stored.', 'warn'); return; }
      const stamp = c.at ? new Date(c.at).toISOString().slice(0, 19).replace(/[:T]/g, '-') : 'unknown-date';
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c.text], { type: 'application/json' }));
      a.download = 'multiverse-devourer-damaged-save-' + stamp + '.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      U.toast('Damaged save downloaded.');
    },
    restoreCorrupt: () => U.modal({
      title: 'Restore the damaged save?',
      html: '<p>Great Sage will try to load the stored save again. If it works, it <b>replaces your current game</b> (export first if you want to keep it).</p><div class="err" id="restore-err"></div>',
      buttons: [{ label: 'Cancel' }, { label: 'Restore it', cls: 'primary', onClick: m => {
        try { MD.saveManager.restoreCorrupt(); U.markDirty('*'); U.toast('Your save is back. Welcome home.', 'good'); }
        catch (e) { m.querySelector('#restore-err').textContent = e.message; return false; }
      } }]
    }),
    exportCorrupt: () => {
      const str = MD.saveManager.corruptExportString(); if (!str) { U.toast('No damaged save is stored.', 'warn'); return; }
      U.modal({
        title: 'Damaged save: export code',
        html: '<p>This is the save that could not be loaded, as an export code. Paste it to whoever is helping you, or use <b>Import</b> later to try it again. Your current game is not touched.</p><textarea readonly id="corrupt-text">' + esc(str) + '</textarea>',
        onOpen: m => { const t = m.querySelector('textarea'); t.focus(); t.select(); },
        buttons: [
          { label: 'Copy', onClick: m => { const t = m.querySelector('textarea'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(str) : Promise.reject()).then(() => U.toast('Export code copied.'), () => { document.execCommand('copy'); U.toast('Export code copied.'); }); return false; } },
          { label: 'Done', cls: 'primary' }
        ]
      });
    },
    discardCorrupt: () => U.modal({
      title: 'Delete the damaged save?',
      html: '<p>This removes the stored copy of the save that could not be loaded. Download it first if you might want it later. Your current game is not affected.</p>',
      buttons: [{ label: 'Cancel' }, { label: 'Delete it', cls: 'danger', onClick: () => { MD.saveManager.discardCorrupt(); U.markDirty('settings'); U.toast('Damaged save deleted.'); } }]
    }),
    photoMode: () => U.photo(true),
    showCredits: () => {
      const D = MD.data, hidden = D.realmOrder.filter(r => MD.realms.secretHidden(r)).length;
      const rows = D.realmOrder.filter(r => !MD.realms.secretHidden(r)).map(r => '<li><b>' + esc(D.credits[r].title) + '</b><br><span class="dim">' + esc(D.credits[r].by) + '</span></li>').join('');
      U.modal({ title: 'Credits', html: '<p class="muted" style="margin-top:0">' + esc(D.disclaimer) + '</p><p>Every realm is a love letter to a series. Thank you to their creators:</p><ul class="fx credits-list">' + rows + '</ul>' +
        (hidden ? '<p class="dim">…and ' + hidden + ' secret realm' + (hidden === 1 ? '' : 's') + ', credited here once you find ' + (hidden === 1 ? 'it' : 'them') + '.</p>' : '') +
        '<p class="dim" style="font-size:12.5px">' + D.creditsOther.map(o => esc(o.title) + ': ' + esc(o.by)).join('<br>') + '</p><p class="dim" style="font-size:12.5px">Made by FusRoDovah, with the help of Claude (Anthropic) · <a href="' + MD.REPO_URL + '#about-ai-use" target="_blank" rel="noopener noreferrer">About AI use</a> · <a href="' + MD.REPO_URL + '" target="_blank" rel="noopener noreferrer">GitHub</a></p>', buttons: [{ label: 'Close', cls: 'primary' }] });
    },
    // Save slots: switching saves this game and reloads the page into the other slot
    slotSwitch: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active) return;
      U.modal({ title: sl.empty ? 'Start a new game in slot ' + n + '?' : 'Switch to save slot ' + n + '?',
        html: '<p>Your current game is saved in slot ' + MD.saveManager.active() + ' and stays there.</p>' + (sl.empty ? '<p>Slot ' + n + ' is empty: a new slime awakens there.</p>' : '<p>Slot ' + n + ': <b>' + esc(sl.info && sl.info.name || '?') + '</b>' + (sl.info && sl.info.level ? ', level ' + sl.info.level : '') + '. Time away from it counts as offline progress, as usual.</p>') + '<p class="dim">The page reloads.</p>',
        buttons: [{ label: 'Cancel' }, { label: sl.empty ? 'Start new game' : 'Switch', cls: 'primary', onClick: () => { if (MD.saveManager.switchTo(n)) { MD.loop.stop(); location.reload(); } else U.toast('Could not save the current game, so the slot was not switched.', 'warn'); } }] }); },
    slotCopy: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active) return;
      const go = () => { if (MD.saveManager.copyTo(n)) { U.toast('Your game was copied to slot ' + n + '.', 'good'); U.markDirty('settings'); } else U.toast('Copy failed.', 'warn'); };
      if (sl.empty) go(); else U.modal({ title: 'Replace slot ' + n + '?', html: '<p>Slot ' + n + ' holds <b>' + esc(sl.info && sl.info.name || 'a game') + '</b>' + (sl.info && sl.info.level ? ' (level ' + sl.info.level + ')' : '') + '. Copying your current game there replaces it for good.</p>',
        buttons: [{ label: 'Keep it' }, { label: 'Replace', cls: 'danger', onClick: go }] }); },
    slotDelete: d => { const n = +d.n, sl = MD.saveManager.slots()[n - 1]; if (!sl || sl.active || sl.empty) return;
      U.modal({ title: 'Delete save slot ' + n + '?', html: '<p><b>' + esc(sl.info && sl.info.name || 'This game') + '</b>' + (sl.info && sl.info.level ? ' (level ' + sl.info.level + ')' : '') + ' is deleted from this device for good. Export it first if you might want it back. The slot is then free for a new game.</p>' + U.cloudCopyOption(n),
        buttons: [{ label: 'Keep it' }, { label: 'Delete', cls: 'danger', onClick: m => { const cloud = U.cloudCopyChecked(m); MD.saveManager.deleteSlot(n); U.toast('Slot ' + n + ' deleted.'); U.markDirty('settings'); if (cloud) U.deleteCloudCopy(n); } }] }); },
    importSave: () => U.modal({
      title: 'Import save',
      html: '<p>Paste exported save text (or the contents of a downloaded save file). <b>This replaces your current game.</b> Export first if you want to keep it.</p><textarea id="import-text" placeholder="Paste here…"></textarea><label class="btn sm" style="margin-top:6px">📂 Load a save file… <input type="file" accept=".json,.txt,application/json,text/plain" style="display:none" onchange="(f=>{if(!f)return;const r=new FileReader();r.onload=()=>{document.getElementById(\'import-text\').value=r.result;};r.readAsText(f);})(this.files[0])"></label><div class="err" id="import-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Import', cls: 'primary', onClick: m => {
          try { MD.saveManager.importString(m.querySelector('textarea').value); U.toast('Save imported.'); }
          catch (e) { m.querySelector('#import-err').textContent = e.message; return false; }
        }
      }]
    }),
    cloudConnect: () => { MD.cloud.connect().then(() => { U.toast('☁ Connected to Google Drive' + (MD.cloud.st().email ? ' as <b>' + esc(MD.cloud.st().email) + '</b>' : '') + '.', 'good'); U.markDirty('settings'); }, e => U.toast(esc(e.message), 'warn')); },
    cloudSave: () => { MD.cloud.upload().then(up => { U.toast(up.length ? '☁ Saved to Google Drive: slot' + (up.length === 1 ? ' ' : 's ') + up.join(', ') + '.' : 'Nothing to save yet.', 'good'); U.markDirty('settings'); }, e => U.toast(esc(e.message), 'warn')); },
    cloudLoad: () => {
      MD.cloud.list().then(files => {
        const SMg = MD.saveManager, act = SMg.active(), slots = SMg.slots();
        if (!Object.keys(files).length) { U.toast('There is nothing in your Google Drive yet — save first.', 'warn'); return; }
        const when = t => (t ? new Date(+t).toLocaleString() : 'unknown');
        const rows = slots.map(sl => { const f = files[sl.n], ap = (f && f.appProperties) || {}, li = sl.info || {};
          return '<div class="item-row"><div class="body"><div class="nm">Slot ' + sl.n + (sl.n === act ? ' <span class="chip weak">playing</span>' : '') + '</div>' +
            '<div class="ds">☁ ' + (f ? esc(ap.name || 'Save') + ' · level ' + esc(ap.level || '?') + ' · ' + esc(when(ap.t || Date.parse(f.modifiedTime))) : '<span class="dim">nothing in the cloud</span>') + '</div>' +
            '<div class="ds dim">This device: ' + (sl.empty ? 'empty' : esc(li.name || '?') + ' · level ' + (li.level || '?') + (li.t ? ' · ' + esc(when(li.t)) : '')) + '</div></div>' +
            (f ? '<button class="btn sm' + (sl.empty ? ' primary' : ' danger') + '" data-action="cloudLoadSlot" data-n="' + sl.n + '">' + (sl.empty ? 'Load' : 'Replace with cloud') + '</button>' : '') + '</div>'; }).join('');
        U.modal({ title: '☁ Load from Google Drive', html: '<p class="muted" style="margin-top:0">Each slot loads from its own cloud file. <b>Loading replaces the game in that slot on this device</b>' + (files[act] ? ' — for slot ' + act + ', the game you are playing.' : '.') + '</p><div class="list">' + rows + '</div>', buttons: [{ label: 'Close' }] });
      }, e => U.toast(esc(e.message), 'warn'));
    },
    cloudLoadSlot: d => {
      const n = +d.n; MD.cloud.download(n).then(r => {
        if (!r) { U.toast('Slot ' + n + ' has no cloud save.', 'warn'); return; }
        try { MD.cloud.load(r.text, n); U.closeModal(); U.toast('☁ Cloud save loaded into slot ' + n + '.', 'good'); U.markDirty('*'); } catch (e) { U.toast(esc(e.message), 'warn'); }
      }, e => U.toast(esc(e.message), 'warn'));
    },
    cloudAuto: () => { const c = MD.cloud.st(); c.auto = !c.auto; U.markDirty('settings'); },
    cloudDisconnect: () => { MD.cloud.disconnect(); U.toast('Disconnected from Google Drive.'); U.markDirty('settings'); },
    resetGame: () => { const n = MD.saveManager.active(); U.modal({
      title: 'Reset save slot ' + n + '?',
      html: '<p>This permanently deletes the game in <b>save slot ' + n + '</b> (the one you are playing), including its backup, and starts a new slime there. It cannot be undone. <b>Your other save slots are not touched.</b></p>' + U.cloudCopyOption(n) + '<p>Type <b>DEVOUR</b> to confirm.</p><input type="text" id="reset-word" autocomplete="off"><div class="err" id="reset-err"></div>',
      buttons: [{ label: 'Cancel' }, {
        label: 'Reset slot ' + n, cls: 'danger', onClick: m => {
          if (m.querySelector('#reset-word').value.trim().toUpperCase() !== 'DEVOUR') { m.querySelector('#reset-err').textContent = 'Type DEVOUR to confirm.'; return false; }
          const cloud = U.cloudCopyChecked(m); MD.saveManager.reset(); U.toast('A new slime is born in slot ' + n + '.'); if (cloud) U.deleteCloudCopy(n);
        }
      }] }); }
  };
  /* Home realm of an ability or a piece of gear (for "From realm" filters): MD.statistics.homeOf. */
  U.homeRealm = (kind, id) => MD.statistics.homeOf(kind, id);
  /** A compact "From realm" select for a list of ids. */
  /** "From realm" filter as selection bubbles (like the skill-class chips): no form control, so a panel redraw never closes it. */
  function realmSelect(change, kind, ids, cur) {
    const n = {}; let other = 0; ids.forEach(id => { const r = U.homeRealm(kind, id); if (r) n[r] = (n[r] || 0) + 1; else other++; });
    const chip = (v, label, k) => '<button class="chip-btn' + (cur === v ? ' on' : '') + '" data-action="realmChip" data-target="' + change + '" data-v="' + v + '" aria-pressed="' + (cur === v) + '">' + label + ' <span class="dim">' + k + '</span></button>';
    return '<div class="filter-row" role="group" aria-label="From realm"><span class="dim" style="margin-right:2px">From</span>' + chip('all', 'All realms', ids.length) +
      MD.data.realmOrder.filter(r => n[r]).map(r => chip(r, esc(MD.data.realms[r].name), n[r])).join('') + (other ? chip('_other', kind === 'gear' ? 'Other (Technology, Rift)' : 'Fusions & technology', other) : '') + '</div>';
  }
  const realmPass = (kind, id, f) => f === 'all' || (f === '_other' ? !U.homeRealm(kind, id) : U.homeRealm(kind, id) === f);
  const CHANGES = {
    srLevel: v => { U.srLevel = Math.max(1, Math.floor(+v || 1)); U.markDirty('raids'); },
    pathTheme: v => { MD.state.settings.pathTheme = MD.data.starrailConfig.paths[v] ? v : 'follow'; U.applySettings(); },
    pfpFile: (v, el) => { const f = el && el.files && el.files[0]; if (!f) return; MD.avatars.upload(f).then(() => { U.toast('🖼 Profile picture updated.', 'good'); U.closeModal(); ACTIONS.pfpPick(); }, e => U.toast(esc(e.message), 'warn')); },
    rebirthTarget: v => { const n = Math.max(1, Math.floor(+v || 0)); MD.state.dragon.auto.target = n; U.markDirty('prestige'); },
    abRealm: v => { U.abf.realm = v; U.markDirty('abilities'); },
    invRealm: v => { U.inv.realm = v; U.markDirty('inventory'); },
    utilTrail: v => { U.utilTrail = v; U.markDirty('inventory'); },
    utilVault: v => { MD.utility.setVault(v || null); U.markDirty('inventory'); },
    utilKeep: v => { MD.utility.setKeep(Number(v) / 100); U.markDirty('inventory'); },
    pupA: v => { (U.pupSel = U.pupSel || { a: 0, b: '' }).a = v; U.markDirty('tempest'); },
    pupB: v => { (U.pupSel = U.pupSel || { a: 0, b: '' }).b = v; U.markDirty('tempest'); },
    gwReserve: v => { MD.grailWar.auto().reserve = Math.max(0, Math.floor(+v || 0)); U.markDirty('raids'); },
    cvDest: v => { U.caravan.dest = v; U.markDirty('tempest'); },
    armyUnit: v => { U.army.unit = v; U.markDirty('tempest'); },
    tourChamp: v => { U.champion = v; U.markDirty('tempest'); },
    lbFloor: (v, el) => { MD.labyrinth.place(+el.dataset.f, v || null); },
    armyRealm: v => { U.army.realm = v; U.markDirty('tempest'); },
    cvCargo: v => { U.caravan.cargo = v; U.caravan.qty = 0; U.markDirty('tempest'); },
    cvQty: v => { U.caravan.qty = Math.max(0, Math.floor(+v || 0)); U.markDirty('tempest'); },
    cvRet: v => { U.caravan.ret = v; U.markDirty('tempest'); },
    cvEscort: v => { U.caravan.escort = v; U.markDirty('tempest'); },
    kitchenSel: (v, el) => { U.kitchen.sel[+el.dataset.i] = v || null; U.markDirty('tempest'); },
    zone: v => MD.combat.selectZone(+v),
    ukDifficulty: v => { MD.ultrakill.setDifficulty(v); U.markDirty('combat'); },
    numberFormat: v => { MD.state.settings.numberFormat = v === 'sci' ? 'sci' : 'suffix'; U.markDirty('*'); },
    autosave: v => { MD.state.settings.autosaveSec = N.clamp(+v || 30, 10, 300); },
    setTitle: v => { MD.achievements.setTitle(v || null); U.markDirty('achievements'); },
    tpPost: (v, el) => MD.tempest.post(el.dataset.b, v || null),
    cielSet: (v, el) => MD.ciel.set(el.dataset.path, v),
    adm: (v, t) => { if (MD.adminUI) MD.adminUI.change(v, t); },
    playerName: v => { const r = MD.tes.nameTyped(v); MD.state.player.name = r.name; if (r.line) U.toast(esc(r.line), 'level'); U.markDirty('settings', 'overview', 'combat');
      if (MD.achievements.captain.name(v) === 'corrected') { MD.state.player.name = 'Captain Jack Sparrow'; U.toast('🏴 ' + esc(MD.achievements.captain.sage()) + ': «…<em>Captain</em> Jack Sparrow, Master.» (name corrected)', 'level'); U.markDirty('settings', 'achievements', 'overview', 'combat'); } }
  };
  Object.assign(K, { jit, jitMark, CAN, ACTIONS, realmSelect, realmPass, CHANGES });
})(window.MD);

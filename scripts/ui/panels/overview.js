/* ui/panels/overview.js — the overview panel (PANELS.overview).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { bar, esc, fmt, PANELS, setHTML, setW } = K;

  /* ---------------- Overview ---------------- */
  PANELS.overview = {
    objectives() {
      const st = MD.state, out = [], z = MD.combat.zone(), prog = MD.combat.progress(), zi = MD.combat.zi();
      const zk = MD.combat.kills(zi), nxt = MD.combat.nextMain(zi);
      if (zk < z.killsToClear) out.push('Explore ' + z.name + ': ' + zk + '/' + z.killsToClear + ' encounters won.');
      else if (z.boss && !MD.combat.bossDone(zi)) out.push('Defeat the boss ' + MD.data.enemies[z.boss].name + ' (Combat → Challenge).');
      else if (nxt >= 0 && nxt <= MD.combat.maxZone()) out.push('Move on to ' + MD.combat.zone(nxt).name + '.');
      if (MD.combat.nextMain(MD.combat.maxZone()) < 0 && MD.combat.zoneCleared(MD.combat.maxZone())) out.push(MD.combat.realm().name + ' is conquered. Check the Realms tab for what comes next.');
      if (!MD.sage.has('autocast')) out.push('Great Sage: research Parallel Thought: Auto-Cast (needs Sage level 2) to automate abilities.');
      // nearest decode
      let best = null;
      for (const id in MD.data.enemies) {
        const e = MD.data.enemies[id]; if (!e.absorb || !(st.stats.killsBy[id] || st.sage.analysis[id])) continue;
        const el = MD.predator.eligibility(id); if (el.hard) continue;
        for (const g of e.absorb.grants) {
          if (MD.abilities.owned(g.ability)) continue;
          const need = MD.predator.required(g) - (st.predator.absorbed[id] || 0);
          const cand = { need, text: el.ok ? 'Absorb ' + e.name + ' ' + need + ' more time' + (need > 1 ? 's' : '') + ' to decode ' + (MD.sage.tier(id) >= 3 ? MD.data.abilities[g.ability].name : 'a new ability') + '.' : e.name + ': ' + el.reasons[0] };
          if (!best || (el.ok && cand.need < best.need)) best = cand;
        }
      }
      if (best) out.push(best.text);
      const buyable = Object.keys(MD.data.upgrades).filter(id => MD.resources.canBuyUpgrade(id)).length;
      if (buyable) out.push(buyable + ' upgrade' + (buyable > 1 ? 's' : '') + ' affordable in Upgrades.');
      if (!st.sage.research.slots.length) { const avail = Object.keys(MD.data.research).filter(id => MD.sage.researchState(id) === 'available'); if (avail.length) out.push('Great Sage is idle: start a research project.'); }
      const Ev = MD.evolution;
      if (Ev.canEvolveSpecies()) out.push('You can evolve into ' + Ev.nextSpecies().name + ' (Evolution tab).');
      for (const sk of ['greatSage', 'predator']) if (Ev.canEvolveUnique(sk)) out.push(Ev.uniqueName(sk) + ' can evolve into ' + Ev.nextUnique(sk).name + '.');
      const readyNodes = Object.keys(MD.data.archetypes).filter(k => Ev.nodeStatus(k, Ev.nodes(k)).state === 'ready');
      if (readyNodes.length) out.push('Archetype nodes ready: ' + readyNodes.map(k => MD.data.archetypes[k].name).join(', ') + '.');
      if (MD.evolution.paths().primary && MD.evolution.rankStatus(MD.evolution.paths().primary).state === 'ready') out.push('A new ' + MD.data.archetypes[MD.evolution.paths().primary].name + ' rank is ready (primary path).');
      if (!MD.evolution.paths().secondary && Object.keys(MD.data.archetypes).some(k => MD.evolution.nodes(k) > 0 && !MD.evolution.pathOf(k))) out.push('Your secondary path is empty — put an archetype on it in Evolution.');
      const readyBranches = Object.keys(MD.data.branches).filter(id => MD.data.branches[id].some(b => Ev.branchStatus(id, b).ok));
      const evoReady = Object.keys(MD.data.skillEvolutions).filter(id => MD.abilities.canEvolveSkill(id).ok);
      if (evoReady.length) out.push('Skill evolution ready: ' + evoReady.map(id => MD.abilities.view(id).name + ' → ' + MD.abilities.evolutionFor(id).name).join(', ') + ' (Abilities tab).');
      const fuseReady = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.canFuse(id).ok);
      if (fuseReady.length) out.push('Skill Fusion ready: ' + fuseReady.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities tab).');
      if (readyBranches.length) out.push('Ability evolution available: ' + readyBranches.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities tab).');
      for (const r of MD.realms.list()) if (MD.realms.unlocked(r.id) && r.id !== st.realm.current && !(st.realm.progress[r.id] && Object.keys(st.realm.progress[r.id].zoneKills).length)) out.push('A new realm awaits: travel to ' + r.name + ' (Realms tab).');
      if (MD.prestige.canReincarnate() && !st.prestige.count) out.push('You can reincarnate for ' + MD.prestige.preview().total + ' Souls (Reincarnation tab).');
      if (MD.ascension.canAscend()) out.push('🐉 You can ascend as a True Dragon for ' + MD.ascension.preview().total + ' Dragon Factors (Reincarnation → Ascension).');
      if (MD.tempest.unlocked()) { const nm = Object.keys(MD.data.allies).filter(id => MD.tempest.canName(id)); if (nm.length) out.push('Ready to be named in Tempest: ' + nm.map(id => MD.data.allies[id].name).join(', ') + '.'); }
      if (MD.grailWar.active()) out.unshift((MD.grailWar.drafting() ? 'In the Grail Draft: ' : 'Fighting in the Holy Grail War: ') + MD.data.grailWarConfig.rounds[MD.grailWar.run().round] + '.');
      if (MD.rift.active()) out.unshift('In the Multiverse Rift: floor ' + st.tower.climb.floor + ' (this week\'s best ' + st.rift.best + ').');
      else if (MD.tower.active()) out.unshift('Climbing the Infinite Tower: floor ' + st.tower.climb.floor + ' (record ' + st.tower.best + ').');
      else if (MD.rift.unlocked() && !st.rift.runs) out.push('🌀 The Multiverse Rift has torn open (Tower tab → Multiverse Rift).');
      else if (MD.rift.unlocked() && st.rift.best === 0 && st.rift.week === MD.rift.week()) out.push('🌀 A new Rift week: ' + MD.rift.weekly().rules.map(r => MD.data.towerRules[r].name).join(' + ') + ', boon ' + MD.data.riftBoons[MD.rift.weekly().boon].name + '.');
      else if (MD.tower.unlocked() && !st.tower.climbs) out.push('The Infinite Tower has opened (Tower tab).');
      if (MD.dungeons.active()) { const run = MD.dungeons.run(); out.unshift('Dungeon run in progress: ' + MD.dungeons.def(run.id).name + ', floor ' + run.floor + ' (Dungeons tab).'); }
      else for (const id in MD.data.dungeons) if (MD.dungeons.unlocked(id) && !st.dungeons.best[id]) out.push('A dungeon has opened: ' + MD.data.dungeons[id].name + ' (Dungeons tab).');
      for (const id in MD.data.raids) if (!MD.data.raids[id].duel && MD.raids.unlocked(id) && !st.raids.cleared[id]) out.push('Raid available: ' + MD.data.raids[id].name + (MD.resources.itemCount(MD.data.raids[id].key) ? ' — you have a key.' : ' — craft its key in Gear & Crafting.'));
      const craftable = Object.keys(MD.data.recipes).filter(id => MD.equipment.canCraft(id) && MD.data.recipes[id].out.equip && !MD.equipment.owned(MD.data.recipes[id].out.equip));
      if (craftable.length) out.push('New gear can be crafted: ' + craftable.map(id => MD.data.equipment[MD.data.recipes[id].out.equip].name).join(', ') + '.');
      if (MD.resources.canCraftPotion()) out.push('You have enough Hipokute Herbs to craft a Full Potion (Inventory).');
      // Newer systems
      if (MD.walpurgis.canConvene()) out.push('The Walpurgis Banquet is convening — attend it (Raids & Quests).');
      if (MD.grailWar.unlocked() && !MD.grailWar.active() && !MD.abilities.owned(MD.grailWar.prize())) out.push('Holy Grail War: this rotation\'s grand prize is ' + MD.data.abilities[MD.grailWar.prize()].name + ', a Servant you do not have (Raids & Quests).');
      const asc = Object.keys(st.abilities).filter(id => MD.fate.isServant(id) && MD.fate.ascendCheck(id).ok);
      if (asc.length) out.push('Servant ascension ready: ' + asc.map(id => MD.data.abilities[id].name).join(', ') + ' (Abilities → Servants).');
      if (MD.cabbage.unlocked() && MD.cabbage.active() && st.realm.current !== 'konosuba') out.push('Cabbage Season is on in KonoSuba for ' + MD.fmtTime((MD.cabbage.endsAt() - Date.now()) / 1000) + '!');
      if (MD.caravans.unlocked() && st.caravans.list.length < MD.caravans.slots()) out.push('A caravan is free in Tempest — send goods to another realm\'s market.');
      if (MD.tempest.unlocked() && MD.tempest.evoReady().some(id => MD.tempest.canEvolve(id))) out.push('An ally is ready for the Harvest Festival — evolve them in Tempest → Allies.');
      if (MD.tourism.festivalOn() && !MD.tourism.held()) out.push('The Founder\'s Festival is on — send a champion to the Martial Arts Tournament (Tempest → Town).');
      if (MD.army.unlocked() && st.army.missions.length < MD.army.slots() && Object.keys(MD.data.armyUnits).some(id => MD.army.ready(id) && !MD.army.busy(id))) out.push('A corps of the Tempest Army is free — send it on a mission (Tempest → Army).');
      if (MD.kitchen.unlocked() && !MD.kitchen.active()) out.push('Shion\'s Kitchen: no meal active (Tempest).');
      if (MD.guild.unlocked() && st.guild.quests.some(q => q.progress >= q.need)) out.push('A guild bounty is ready to claim (Raids & Quests).');
      if (MD.tarot.unlocked() && MD.tarot.can()) out.push('Avdol can read your Tarot Cards (Abilities → Stands).');
      return out.slice(0, 10);
    },
    /** Live timers and running activities: [{ icon, name, text, until? }] for everything unlocked. */
    activities() {
      const st = MD.state, out = [], now = Date.now();
      const R = st.sage.research;
      if (R.slots.length) out.push({ icon: '◉', name: 'Research', text: R.slots.map(x => MD.data.research[x.id].name + ' ' + Math.floor(100 * x.progress / (x.time || MD.sage.time(x.id))) + '%').join(', ') + (R.queue.length ? ' · ' + R.queue.length + ' queued' : '') });
      else out.push({ icon: '◉', name: 'Research', text: '<span class="c-warn">idle</span>' });
      const dup = st.expeditions.slots.length; if (MD.expeditions.unlocked()) out.push({ icon: '⧉', name: 'Duplicates', text: dup + '/' + MD.expeditions.slotCount() + ' deployed' });
      if (MD.cabbage.unlocked()) out.push(MD.cabbage.active() ? { icon: '🥬', name: 'Cabbage Season', text: '<b class="c-good">on now</b> · ends in', until: MD.cabbage.endsAt() } : { icon: '🥬', name: 'Cabbage Season', text: 'next in', until: MD.cabbage.nextStart() });
      if (MD.walpurgis.unlocked()) out.push(MD.walpurgis.canConvene() || st.walpurgis.current ? { icon: '🌙', name: 'Walpurgis', text: '<b class="c-good">the council awaits you</b>' } : { icon: '🌙', name: 'Walpurgis', text: 'next banquet in', until: MD.walpurgis.nextPeriod() });
      if (MD.grailWar.unlocked()) out.push({ icon: '🏆', name: 'Grail War', text: (MD.grailWar.active() ? '<b class="c-good">in progress</b> · ' : '') + 'prize ' + esc(MD.data.abilities[MD.grailWar.prize()].name) + (MD.abilities.owned(MD.grailWar.prize()) ? ' (owned)' : '') + ' · rotates in', until: MD.grailWar.nextRotation() });
      if (MD.fate.servant()) out.push({ icon: '⚜', name: 'Command Seals', text: MD.fate.seals() + '/' + MD.data.fateConfig.seals });
      if (MD.kitchen.unlocked()) { const m = MD.kitchen.active(); out.push(m ? { icon: '🍲', name: 'Meal', text: esc(m.name) + (m.disaster ? ' <span class="c-bad">(disaster)</span>' : '') + ' · ', until: m.until } : { icon: '🍲', name: 'Meal', text: 'none' }); }
      if (MD.tourism.unlocked()) { const on = MD.tourism.festivalOn(); out.push({ icon: '🎆', name: 'Founder\'s Festival', text: on ? (MD.tourism.held() ? 'on (tournament held) · ends in' : 'on — the tournament is open · ends in') : 'next in', until: on ? MD.tourism.endsAt() : MD.tourism.nextStart() }); }
      if (MD.army.unlocked()) { const L = st.army.missions; out.push({ icon: '⚔', name: 'Tempest Army', text: L.length + '/' + MD.army.slots() + ' on a mission' + (L.length ? ' · next back in' : ''), until: L.length ? Math.min.apply(null, L.map(m => m.end)) : null }); }
      if (MD.caravans.unlocked()) { const L = st.caravans.list; out.push({ icon: '🐎', name: 'Caravans', text: L.length + '/' + MD.caravans.slots() + ' on the road' + (L.length ? ' · next back in' : ''), until: L.length ? Math.min.apply(null, L.map(c => c.end)) : null }); }
      if (MD.tech.unlocked()) { const A = st.tech.active; out.push({ icon: '⚙', name: 'Technology', text: A.length ? esc(MD.data.techNodes[A[0].id].name) + (A.length > 1 ? ' +' + (A.length - 1) : '') + ' · done in' : Object.keys(MD.data.techNodes).some(MD.tech.canStart) ? '<span class="c-warn">a workshop is idle</span>' : 'idle', until: A.length ? Math.min.apply(null, A.map(a => a.end)) : null }); }
      if (MD.pups.unlocked()) { const L = st.pups.litter; out.push({ icon: '🐺', name: 'Pups', text: st.pups.pack.length + '/' + MD.pups.packSize() + ' in the pack · ' + st.pups.list.length + ' in the kennel' + (L ? ' · litter in' : ''), until: L ? L.end : null }); }
      if (MD.loops.unlocked()) { const S = MD.data.loopScenarios, n = Object.keys(S).filter(id => (st.loops.best[id] || 0) >= 3).length; out.push({ icon: '⟲', name: 'Loops', text: st.loops.run ? '<b class="c-warn">a loop is in progress</b>' : n + '/' + Object.keys(S).length + ' at ★★★' }); }
      if (MD.den.unlocked()) out.push({ icon: '🎲', name: 'Gamblers\' Den', text: 'D\'Arby\'s patience ' + MD.den.patience() + '/' + MD.data.denConfig.handsPerHour });
      if (MD.arrow.unlocked() && MD.arrow.rejected()) out.push({ icon: '🏹', name: 'Stand Arrow', text: 'rejected for', until: MD.arrow.st().rejectedUntil });
      { const ht = MD.combat.huntTarget(MD.combat.zone()); if (ht) out.push({ icon: '🎯', name: 'Hunt', text: esc(MD.data.enemies[ht].name) + ' in ' + esc(MD.combat.zone().name) + ' (~' + Math.round(MD.combat.huntShare() * 100) + '% of encounters)' }); }
      if (MD.realms.unlocked('dragonball') && st.zenkai) out.push({ icon: '🐉', name: 'Zenkai', text: st.zenkai.stacks + '/' + MD.data.zenkaiConfig.max + ' stacks (+' + Math.round(100 * st.zenkai.stacks * MD.data.zenkaiConfig.per) + '% in Dragon Ball)' });
      if (MD.realms.unlocked('onepunch') && st.heroAssoc) { const nx = MD.heroAssoc.next(); out.push({ icon: '👊', name: 'Hero Association', text: 'Class ' + esc(MD.heroAssoc.className()) + ' · ' + fmt(MD.heroAssoc.points()) + ' points' + (nx ? ' · Class ' + esc(nx.id) + ' at ' + fmt(nx.at) : '') }); }
      if (MD.realms.unlocked('nokotan') || MD.resources.itemCount('deerCracker') > 0) out.push({ icon: '🦌', name: 'Deer Crackers', text: fmt(MD.resources.itemCount('deerCracker')) + ' carried' + (MD.resources.itemCount('deerCracker') <= MD.realms.nokotan.CRACKER_RESERVE ? ' <span class="dim">(zone enemies only get them above ' + MD.realms.nokotan.CRACKER_RESERVE + ')</span>' : '') });
      if (MD.realms.unlocked('abyss')) out.push(MD.abyss.level() ? { icon: '🩸', name: 'Strain of ascending', text: 'layer ' + MD.abyss.level() + ', −' + MD.fmtPct(MD.abyss.power()) + ' damage and max HP · ', until: MD.state.abyss.until } : { icon: '🕳', name: 'Curse of the Abyss', text: (MD.abyss.depth() ? 'layer ' + MD.abyss.depth() + ' (+' + Math.round(100 * MD.data.abyssConfig.lootPerLayer * MD.abyss.depth()) + '% Essence and materials)' : 'not in the Abyss') + ' · resistance ' + MD.fmtPct(MD.abyss.resist()) });
      if (MD.realms.unlocked('diaries')) { const s = MD.diaries.season(); out.push({ icon: s.icon, name: 'Seasons of Tempest', text: s.name + ' (' + s.desc.split(':')[1].trim() + ') · next season in ', until: Date.now() + MD.diaries.left() }); }
      if (MD.realms.unlocked('akashic')) out.push({ icon: '🃏', name: 'The Fool\'s World', text: fmt(MD.state.akashic.seals) + ' seals · ' + fmt(MD.state.akashic.fizzles) + ' spells fizzled · ' + fmt(MD.state.akashic.sealedHits) + ' sealed hits' });
      if (MD.realms.unlocked('shield')) out.push({ icon: '🛡', name: 'Legendary Shield', text: 'counter blow ×' + MD.shield.counterMult().toFixed(1) + ' ATK' + (MD.shield.active() ? '' : ' outside Melromarc') + ' · ' + MD.shield.forms().length + ' shield forms · ' + fmt(MD.state.shield.counters) + ' counters' });
      if (MD.realms.unlocked('starrail')) { const p = MD.starrail.path(), P = MD.data.starrailConfig.paths; out.push({ icon: '✦', name: 'Path', text: p ? P[p].icon + ' ' + esc(P[p].name) + ' (' + esc(P[p].aeon) + ')' : 'none walked' }); }
      if (MD.realms.unlocked('between')) { const B = MD.between.st(), k = Object.values(B.copies).reduce((x, y) => x + y, 0); out.push({ icon: '🕳', name: 'The Space Between', text: 'Echo rules met ' + Object.keys(B.echoesSeen).length + '/14' + (B.devouredBack ? ' · skills devoured back ' + fmt(B.devouredBack) : '') + (k ? ' · pieces of other worlds ' + k + '/' + MD.data.betweenConfig.devourMax : '') }); }
      if (MD.abilities.owned('castorice')) { const l = MD.starrail.cocoonLeft(); out.push({ icon: '🦋', name: 'Mooncocoon', text: (l > 0 ? 'ready in ' + MD.fmtTime(l) + ' of play' : 'ready') + ' · every ' + MD.fmtTime(MD.starrail.cocoonCd()) + ' · ' + fmt(MD.state.starrail.cocoons) + ' times caught' }); }
      if (MD.realms.unlocked('kaguya')) { const K = MD.kaguya, nx = K.next(); out.push({ icon: '🎤', name: 'Going Live! — ' + K.rank().name, text: fmt(MD.state.kaguya.fans) + ' fans' + (nx ? ' · ' + esc(nx.name) + ' at ' + fmt(nx.at) : '') + ' · ' + fmt(MD.state.kaguya.encores) + ' encores' + (MD.state.kaguya.happy ? ' · Happy Ending' : '') }); }
      if (MD.realms.unlocked('elderscrolls')) { const T = MD.tes, t = MD.state.tes, c = MD.data.tesConfig, sg = T.sign(), ca = T.carried(); out.push({ icon: '📜', name: 'House Rules', text: (sg ? 'born under ' + esc(sg.name) : '<span class="c-warn">not registered in this life</span>') + ' · ' + c.main.filter(r => t.finished[r]).length + '/' + c.main.length + ' games finished' + (ca ? ' · with you: ' + c.rules[ca].icon + ' ' + esc(c.rules[ca].card) : '') + (T.canGive() ? ' · <span class="c-warn">the Totem is waiting for an answer</span>' : '') + ' · Skyrim has been released ' + (t.releases === 1 ? 'once' : t.releases + ' times') }); }
      if (MD.realms.unlocked('gintama')) { const d = MD.gintama.arcDef(); out.push({ icon: d.icon, name: 'Gintama: ' + d.name, text: MD.state.gintama.left + ' wins to the next episode · ' + MD.state.gintama.episodes + ' episodes so far' }); }
      if (MD.realms.unlocked('fma')) { const ex = MD.alchemy.stone() ? null : MD.alchemy.material(); out.push({ icon: '⚗', name: 'Equivalent Exchange', text: fmt(MD.state.alchemy.exchanges) + ' casts paid · ' + (MD.alchemy.stone() ? 'the Philosopher\'s Stone pays' : ex ? 'next payment: ' + esc(MD.data.items[ex].name) + ' (' + fmt(MD.resources.itemCount(ex)) + ')' : 'no material to pay with') }); }
      if (MD.realms.unlocked('quartet')) { const w = MD.quartet.worlds(); out.push({ icon: '🔴', name: 'Quartet (Isekai Quartet)', text: w.length + '/4 worlds in your loadout' + (w.length ? ': ' + w.map(r => esc(MD.data.realms[r].name)).join(', ') : '') + ' · ' + (w.length ? '+' : '') + Math.round(100 * MD.data.quartetConfig.perWorld * (w.length - 1)) + '% damage there' }); }
      if (MD.realms.unlocked('saiki')) out.push({ icon: '👀', name: 'Attention (Saiki K.)', text: Math.round(MD.saiki.attention()) + '%' + (MD.saiki.noticed() ? ' — everyone noticed' : MD.saiki.attention() < MD.data.saikiConfig.quiet ? ' — perfectly normal' : '') + ' · ' + fmt(MD.state.saiki.quietWins) + ' quiet wins' });
      if (MD.realms.unlocked('jujutsu') || MD.jujutsu.fingers()) out.push({ icon: '☝', name: 'Sukuna\'s fingers', text: MD.jujutsu.fingers() + '/' + MD.data.jujutsuConfig.maxFingers + ' eaten (+' + Math.round(100 * MD.jujutsu.fingers() * MD.data.jujutsuConfig.finger.dmgPct) + '% damage)' });
      if (MD.senshi.unlocked()) { const m = MD.senshi.meal(); out.push(m ? { icon: '🍲', name: 'Senshi\'s meal', text: esc(m.name) + ' · ', until: m.until } : { icon: '🍲', name: 'Senshi\'s meal', text: 'none · ' + MD.state.senshi.wins + '/' + MD.data.senshiConfig.winsPerMeal + ' in the pot' }); }
      if (MD.codes.challenges().length) out.push({ icon: '🔥', name: 'Challenge', text: MD.codes.challenges().map(id => MD.data.codes[id].icon + ' ' + esc(MD.data.codes[id].name)).join(' · ') });
      if (MD.shadows.unlocked()) out.push({ icon: '🌑', name: 'Shadow Army', text: MD.shadows.soldiers() + '/' + MD.shadows.cap() + ' soldiers · ' + MD.shadows.named().length + '/' + Object.keys(MD.data.namedShadows).length + ' named' });
      if (MD.realms.unlocked('herox')) out.push({ icon: '⭐', name: 'Trust', text: fmt(MD.heroX.value()) + '/' + MD.data.trustConfig.max + (MD.state.hero ? ' · hero: ' + esc(MD.abilities.displayName(MD.state.hero)) : '') });
      return out;
    },
    /** Long-term progress, one line per system. */
    speedrun() {
      const sp = MD.codes.splits(), t = s => s.t === 0 && s.key !== 'realm:jura' ? '<span class="dim">before tracking</span>' : '<span class="mono">' + MD.fmtTime(s.t) + '</span>';
      return '<div class="card"><div class="card-head"><h2>⏱ Speedrun</h2><span class="mono">' + MD.fmtTime(MD.state.meta.playtime) + '</span></div>' +
        '<ul class="ov-acts">' + sp.slice(-12).reverse().map(s => '<li><span>' + esc(s.text) + '</span> ' + t(s) + '</li>').join('') + '</ul>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 0">' + sp.length + ' splits · playtime counts only while the game runs (offline time excluded).</p></div>';
    },
    progress() {
      const st = MD.state, rows = [];
      const realms = MD.realms.list().filter(r => r.implemented && MD.realms.unlocked(r.id));
      rows.push(['Realms', realms.map(r => { const n = r.zones.filter((z, i) => !z.secret && MD.combat.zoneClearedIn(r.id, i)).length, t = r.zones.filter(z => !z.secret).length; return '<span class="' + (n >= t ? 'c-good' : '') + '">' + esc(r.name) + ' ' + n + '/' + t + '</span>'; }).join('<br>')]);
      const rAll = Object.keys(MD.data.raids).filter(id => !MD.data.raids[id].duel && (MD.raids.unlocked(id) || st.raids.cleared[id])); rows.push(['Raids', Object.keys(st.raids.cleared).length + ' cleared' + (rAll.length ? ' · ' + rAll.filter(id => !st.raids.cleared[id]).length + ' open, not cleared' : '')]);
      const dg = Object.keys(st.dungeons.best); if (dg.length) rows.push(['Dungeons', dg.map(id => esc(MD.data.dungeons[id].name) + ' F' + st.dungeons.best[id]).join(' · ')]);
      if (st.tower.best) rows.push(['Infinite Tower', 'record floor ' + st.tower.best]);
      if (MD.rift.unlocked()) rows.push(['Multiverse Rift', 'this week floor ' + st.rift.best + ' · best ' + st.rift.bestEver + ' · 💠 ' + fmt(st.rift.shards) + ' shards']);
      const own = f => Object.keys(st.abilities).filter(id => f(MD.data.abilities[id] || {})).length, all = f => Object.keys(MD.data.abilities).filter(id => f(MD.data.abilities[id])).length;
      const kinds = [['abilities', d => !d.stand && !d.servant && !d.hero], ['Stands', d => d.stand], ['Servants', d => d.servant], ['hero powers', d => d.hero]].filter(k => own(k[1]));
      rows.push(['Collection', kinds.map(k => own(k[1]) + '/' + all(k[1]) + ' ' + k[0]).join(' · ') + ' · gear ' + Object.keys(st.equipment.owned).length + '/' + Object.keys(MD.data.equipment).length]);
      rows.push(['Achievements', Object.keys(st.achievements.done).length + '/' + Object.keys(MD.data.achievements).length + ' · ' + MD.achievements.points() + ' pts (+' + Math.floor(MD.achievements.points() / 10) + '% Essence and damage)']);
      if (st.prestige.count || MD.prestige.canReincarnate()) rows.push(['Reincarnation', st.prestige.count + (st.prestige.count === 1 ? ' time · ' : ' times · ') + fmt(MD.prestige.souls()) + ' Souls' + (MD.prestige.canReincarnate() ? ' · now: +' + fmt(MD.prestige.preview().total) : '')]);
      if (st.dragon.count || MD.ascension.canAscend()) rows.push(['Ascension', st.dragon.count + (st.dragon.count === 1 ? ' time · ' : ' times · ') + fmt(st.dragon.factors) + ' Dragon Factors' + (MD.ascension.canAscend() ? ' · now: +' + fmt(MD.ascension.preview().total) : ' · ' + MD.ascension.livesSince() + '/' + MD.data.ascensionRules.REQ_LIVES + ' lives')]);
      if (st.grailWar.titles) rows.push(['Holy Grail War', st.grailWar.titles + ' titles · ' + st.grailWar.matches + ' matches']);
      if (st.grailWar.draft && st.grailWar.draft.matches) rows.push(['Grail Draft', st.grailWar.draft.titles + ' titles (' + st.grailWar.draft.flawless + ' flawless) · ' + st.grailWar.draft.matches + ' matches']);
      return rows;
    },
    build() {
      const st = MD.state, s = MD.stats.get(), pr = st.predator, sg = st.sage, OV = PANELS.overview;
      const acts = OV.activities().map(a => '<li><span class="ic">' + a.icon + '</span><b>' + esc(a.name) + '</b><span>' + a.text + (a.until ? ' <span class="mono" data-until="' + a.until + '">' + MD.fmtTime(Math.max(0, a.until - Date.now()) / 1000) + '</span>' : '') + '</span></li>').join('');
      const prog = OV.progress().map(r => '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>').join('');
      const ttl = st.achievements.title && MD.data.achievements[st.achievements.title] ? MD.data.achievements[st.achievements.title].title : '';
      return '<div class="ov-grid">' +
        // Column 1: you
        '<div class="stack"><div class="card"><div class="card-head"><h2>' + esc(st.player.name) + '</h2><span class="kicker">' + esc(MD.evolution.species().name) + ' · Lv ' + st.player.level + '</span></div>' +
        (ttl ? '<div class="dim" style="margin:-4px 0 6px;font-size:12.5px">“' + esc(ttl) + '” · ' + esc(MD.evolution.title()) + '</div>' : '<div class="dim" style="margin:-4px 0 6px;font-size:12.5px">' + esc(MD.evolution.title()) + '</div>') +
        '<div class="bar-label"><span>Experience</span><b>' + fmt(st.player.xp) + ' / ' + fmt(MD.stats.xpToLevel(st.player.level)) + '</b></div>' + bar('xp', 'xp') +
        '<dl class="kv kv-2" style="margin-top:10px">' +
        '<dt>Max HP</dt><dd>' + fmt(s.maxHp) + '</dd><dt>Attack</dt><dd>' + fmt(s.atk, 1) + '</dd><dt>Defence</dt><dd>' + fmt(s.def, 1) + '</dd>' +
        '<dt>Interval</dt><dd>' + s.interval.toFixed(2) + 's</dd><dt>Critical</dt><dd' + (s.critOverflow > 0 ? ' data-tip="' + MD.fmtPct(s.critOverflow, 1) + ' crit chance over the 75% cap became +' + (2 * s.critOverflow).toFixed(2) + ' crit damage."' : '') + '>' + MD.fmtPct(s.crit, 1) + ' ×' + (+s.critMult).toFixed(2) + (s.critOverflow > 0 ? '*' : '') + '</dd>' +
        '<dt>Accuracy</dt><dd>' + MD.fmtPct(s.accuracy, 1) + '</dd><dt>Lifesteal</dt><dd>' + MD.fmtPct(s.lifesteal, 1) + '</dd>' +
        '<dt>Regen</dt><dd>' + fmt(s.regen + s.regenPct * s.maxHp, 2) + '/s' + (s.regenCapped ? ' <span class="dim" data-tip="Regeneration is capped at ' + MD.fmtPct(MD.stats.REGEN_CAP) + ' of max HP per second (you have ' + fmt(s.regenRaw, 2) + '/s).">(capped)</span>' : '') + '</dd><dt>Mana</dt><dd>' + fmt(s.maxMana) + ' (+' + fmt(s.manaRegen, 2) + '/s)</dd>' +
        '<dt>Luck</dt><dd data-tip="' + esc(MD.equipment.luckTip(s.luck || 0)) + '">' + fmt(s.luck || 0) + '</dd><dt>Evasion</dt><dd>' + MD.fmtPct(s.playerEvasion || 0, 1) + '</dd>' +
        '</dl><p class="dim" style="margin-top:8px;font-size:12px">Essence ' + fmt(s.essenceRate, 2) + '/s passive · kill Essence +' + MD.fmtPct(s.essencePct) + ' · ' + fmt(st.resources.evoPoints) + ' EP unspent · loadout ' + st.loadout.filter(Boolean).length + '/' + st.loadout.length +
        (st.stand ? ' · Stand 「' + esc(MD.abilities.displayName(st.stand)) + '」' : '') + (st.servant ? ' · Servant ' + esc(MD.abilities.displayName(st.servant)) : '') + (st.hero ? ' · Hero ' + esc(MD.abilities.displayName(st.hero)) : '') + '</p></div>' +
        '<div class="card"><div class="card-head"><h2>Unique skills</h2></div>' +
        '<div class="bar-label"><span>' + esc(MD.evolution.uniqueName('predator')) + ' · Lv ' + pr.level + '</span><b>' + fmt(pr.xp) + ' / ' + fmt(MD.predator.xpToLevel(pr.level)) + '</b></div>' + bar('xp', 'prxp') +
        '<p class="muted" style="margin:6px 0 10px;font-size:12.5px">' + fmt(st.stats.absorbs) + ' absorptions · absorbs needed −' + MD.fmtPct(Math.min(0.6, 0.08 * (pr.level - 1))) + ' · +' + MD.fmtPct(s.materialPct + MD.predator.levelMaterialBonus()) + ' materials</p>' +
        '<div class="bar-label"><span>' + esc(MD.evolution.uniqueName('greatSage')) + ' · Lv ' + sg.level + '</span><b>' + fmt(sg.xp) + ' / ' + fmt(MD.sage.xpToLevel(sg.level)) + '</b></div>' + bar('research', 'sgxp') +
        '<p class="muted" style="margin:6px 0 0;font-size:12.5px">Analysis ×' + MD.sage.analysisMult().toFixed(2) + ' · research speed ×' + MD.sage.researchSpeed().toFixed(2) + ' · ' + MD.sage.slotCount() + ' research slot' + (MD.sage.slotCount() > 1 ? 's' : '') + '</p></div></div>' +
        // Column 2: what to do, what is running
        '<div class="stack"><div class="card"><div class="card-head"><h2>Objectives</h2></div><ul class="objectives">' + OV.objectives().map(o => '<li>' + esc(o) + '</li>').join('') + '</ul></div>' +
        '<div class="card"><div class="card-head"><h2>Running &amp; timers</h2></div><ul class="ov-acts">' + acts + '</ul></div></div>' +
        // Column 3: progress and history
        '<div class="stack"><div class="card"><div class="card-head"><h2>Progress</h2></div><dl class="kv ov-prog">' + prog +
        '<dt>Encounters</dt><dd>' + fmt(st.stats.kills) + ' won · ' + fmt(st.stats.deaths) + ' defeats</dd><dt>Essence earned</dt><dd>' + fmt(st.stats.essenceEarned) + '</dd><dt>Playtime</dt><dd>' + MD.fmtTime(st.meta.playtime) + '</dd></dl></div>' +
        (MD.codes.on('speedrun') ? PANELS.overview.speedrun() : '') +
        '<div class="card"><div class="card-head"><h2>Recent Events</h2></div><ul class="log ov-log" data-k="events"></ul></div></div>' +
        '</div>';
    },
    live(k) {
      const st = MD.state;
      setW(k.xp, st.player.xp / MD.stats.xpToLevel(st.player.level));
      setW(k.prxp, st.predator.xp / MD.predator.xpToLevel(st.predator.level));
      setW(k.sgxp, st.sage.xp / MD.sage.xpToLevel(st.sage.level));
      const root = k.events && k.events.closest('.panel'); if (root) root.querySelectorAll('[data-until]').forEach(el => { const t = MD.fmtTime(Math.max(0, +el.dataset.until - Date.now()) / 1000); if (el.textContent !== t) el.textContent = t; });
      setHTML(k.events, st.log.slice().reverse().map(l => '<li class="' + l.type + '"><span class="t">' + new Date(l.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</span>' + esc(l.text) + '</li>').join('') || '<li class="dim">Nothing yet.</li>');
    }
  };
})(window.MD);

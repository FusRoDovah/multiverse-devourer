/* ui/panels/prestige.js — the prestige panel (PANELS.prestige).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { esc, fmt, PANELS, toggle, U } = K;

  PANELS.prestige = {
    build() {
      const showAsc = MD.state.prestige.count > 0 || MD.state.dragon.count > 0;
      if (!showAsc) U.preView = 'life';
      const V = U.preView, tabs = showAsc ? '<div class="subtabs">' + [['life', '☯ Reincarnation'], ['ascension', '🐉 Ascension' + (MD.ascension.canAscend() ? ' <span class="badge-dot"></span>' : '')]].map(t => '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="preView" data-v="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' : '';
      return tabs + (V === 'ascension' ? PANELS.prestige.ascension() : PANELS.prestige.life());
    },
    ascension() {
      const AS = MD.ascension, a = MD.state.dragon, pv = AS.preview(), reqs = AS.reqs(), can = reqs.every(r => r.ok);
      const tree = Object.keys(MD.data.dragonTree).map(id => {
        const n = MD.data.dragonTree[id], l = AS.level(id), max = l >= n.max;
        return '<div class="item-row' + (l ? ' active' : '') + '"><div class="ic">' + n.icon + '</div><div class="body"><div class="nm">' + esc(n.name) + ' <span class="lv">' + l + '/' + n.max + '</span></div>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(n.text(l)) : '<span class="dim">Not learned</span>') + (max ? '' : ' · <span class="dim">next: ' + esc(n.text(l + 1)) + '</span>') + '</div>' +
          (id === 'cycleOfRebirth' && l ? '<div class="row" style="gap:8px;margin-top:6px">' + toggle(a.auto.on, 'autoRebirth', 'Reincarnate automatically at') + '<input class="btn sm" type="number" min="1" style="width:90px;text-align:left" data-change="rebirthTarget" value="' + a.auto.target + '" aria-label="Souls target"><span class="dim">Souls</span></div><div class="dim" style="font-size:12px;margin-top:4px">Live play only, outside raids, dungeons and climbs. It never reincarnates a life that could ascend.</div>' : '') + '</div>' +
          (max ? '<span class="chip weak">Max</span>' : '<button class="btn sm" data-action="dragonBuy" data-id="' + id + '" data-can="dragonBuy:' + id + '">' + AS.cost(id) + ' DF</button>') + '</div>';
      }).join('');
      const keep = ['Everything reincarnation keeps: abilities, gear, analysis, achievements, records, allies, pups, shadows…', 'The Dragon Tree and your Dragon Factors', 'Lifetime statistics, codes and save slots'];
      const lose = ['Everything reincarnation resets (level, Essence, upgrades, materials, research, realm progress)', '<b>All Souls and the whole Soul Tree</b> (Realm Memory, Expanded Soul, Akashic Records… included)'];
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>🐉 True Dragon Ascension</h2><span class="kicker">' + a.count + ' ascension' + (a.count === 1 ? '' : 's') + ' · ' + fmt(a.totalFactors) + ' Dragon Factors earned</span></div>' +
        '<p class="muted" style="font-size:13px">Veldora is a True Dragon: a being that does not die, only returns. Shed the Soul Tree and become something older — the Souls of every life since your last ascension become <b>Dragon Factors</b>.</p>' +
        '<div class="section-title"><h3>Requirements</h3></div><ul class="fx">' + reqs.map(r => '<li class="' + (r.ok ? 'c-good' : '') + '">' + (r.ok ? '✓ ' : '○ ') + esc(r.text) + '</li>').join('') + '</ul>' +
        '<div class="section-title"><h3>Ascending now would give</h3><b class="c-accent">' + pv.total + ' Dragon Factors</b></div>' +
        '<p class="dim" style="font-size:12.5px;margin-top:0">From ' + fmt(pv.souls) + ' Souls since your last ascension (this life\'s ' + fmt(pv.life) + ' included): √(Souls ÷ ' + MD.data.ascensionRules.DIVISOR + ').</p>' +
        '<div class="grid grid-2" style="margin-top:8px"><div><div class="kicker c-good">You keep</div><ul class="fx">' + keep.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><div class="kicker c-bad">You lose</div><ul class="fx">' + lose.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div>' +
        (can ? '<button class="btn primary" data-action="dragonAscend" style="margin-top:10px">Ascend · +' + pv.total + ' Dragon Factors</button>' : '') + '</div>' +
        '<div class="card"><div class="card-head"><h2>Dragon Tree</h2><span class="kicker">' + fmt(a.factors) + ' Dragon Factors</span></div><p class="muted" style="font-size:13px">Permanent across every ascension.</p><div class="list">' + tree + '</div></div></div>';
    },
    life() {
      const P = MD.prestige, st = MD.state, pr = st.prestige, pv = P.preview(), can = P.canReincarnate();
      const tree = Object.keys(MD.data.soulTree).map(id => {
        const n = MD.data.soulTree[id], l = P.level(id), max = l >= n.max;
        return '<div class="item-row' + (l ? ' active' : '') + '"><div class="ic">' + n.icon + '</div><div class="body"><div class="nm">' + esc(n.name) + ' <span class="lv">' + l + '/' + n.max + '</span></div>' +
          '<div class="ds">' + (l ? 'Now: ' + esc(n.text(l)) : '<span class="dim">Not learned</span>') + (max ? '' : ' · <span class="dim">next: ' + esc(n.text(l + 1)) + '</span>') + '</div></div>' +
          (max ? '<span class="chip weak">Max</span>' : '<button class="btn sm" data-action="soulBuy" data-id="' + id + '" data-can="soulBuy:' + id + '">' + P.cost(id) + ' Souls</button>') + '</div>';
      }).join('');
      // Spoiler protection (v1.98.0, owner): a line that names a realm, its mechanics or its people shows only once you have
      // reached that realm in any life (MD.realms.reached). [text, realm] — realm null = always shown.
      const seen = r => !r || MD.realms.reached(r), pick = L => L.filter(x => seen(x[1])).map(x => x[0]);
      const hidden = L => L.filter(x => !seen(x[1])).length;
      const keepL = [['All abilities, their levels, mastery and evolutions'], ['Gluttony, Raphael and later unique skills'], ['Your gear (quality and levels) and absorbed traits'], ['Great Sage\'s analysis and Insight'], ['Dungeon and Tower records, guild rank, lifetime statistics'], ['Your named allies and their levels'],
        ['Stands, the Stand Arrow\'s record and tarot destinies', 'jojo'], ['Servants, Holy Grail War and Grail Draft titles and the Grail Blessing', 'fate'], ['Meltlilith\'s heart', MD.state.melt && MD.state.melt.heart ? null : 'never'], ['The System: Player Level, stats, job, titles and your Daily Quest streak (an unfinished Job Change trial starts over)', MD.system.awakened() ? null : 'never'], ['Demon Purge: cleared levels, best times and its achievement', MD.codes.redeemed('ripAndTear') ? null : 'never'], ['Simulated Run: records and titles per Path, the weekly bonus', MD.codes.redeemed('paths') ? null : 'never'],
        ['Your walked Path in Honkai: Star Rail (each Path re-opens with its arc\'s raid)', 'starrail'], ['Shion\'s cooking experience (and your current meal)'], ['Souls freed from Terence\'s dolls and your poker record', 'jojo'],
        ['Servant ascension (Masterwork)', 'fate'], ['Hero powers and your best Trust', 'herox'], ['Your best Zenkai record', 'dragonball'], ['Your best Hero Association record', 'onepunch'],
        ['Utility skills: the Room of Spirit and Time\'s stored time, your autopilot switches, the trail — and part of the Treasury\'s vault material', MD.utility.owned().length ? null : 'never'], ['Demon Lord favour from the Walpurgis Banquet'], ['Ranga\'s pups (kennel, pack and a litter on the way), caravans on the road'], ['The Tempest Army: corps levels and missions on the march'], ['Harvest Festival evolutions of your allies'], ['Labyrinth guardians and Masters, treaties, tournament records (dormant until the Labyrinth Gate and the Embassy are rebuilt)'],
        ['Your Shadow Army (soldiers and named shadows)', 'sololeveling'], ['Senshi\'s current meal and what is in his pot', 'delicious'], ['Sukuna\'s fingers you have eaten', 'jujutsu'], ['Your attention in Saiki\'s world (it calms down anyway)', 'saiki'], ['The strain of ascending, if you carry it (it wears off by itself)', 'abyss'],
        ['Isekai Quartet\'s Band Together! record', 'quartet'], ['Your Equivalent Exchange record', 'fma'], ['Gintama\'s current arc and episode count', 'gintama'], ['Your best fan count, encores and the Happy Ending', 'kaguya'], ['The Elder Scrolls: finished house rules, the one you carry and CHIM\'s choice, every name you have answered to, every ending of the Totem (Skyrim is released again)', 'elderscrolls'], ['Your shield counter record', 'shield'], ['The Slime Diaries\' season record', 'diaries'], ['Return by Death Loop stars and Witch\'s Scent', 'rezero'],
        ['Finished Technology projects (the workshop reopens with the Research Institute)'], ['Rift Shards, Rift gear and Rift records'], ['Your Dragon Tree and Dragon Factors'], ['Loadout presets (abilities and gear you still own)'], ['Codes, challenge counters and lore secrets'], ['Total EP: species and archetype nodes are refunded in full']];
      if (MD.state.flags.betweenFound) keepL.push(['The Space Between stays found (it does not wait for the other worlds again), and the pieces of other worlds that Devour the Multiverse kept']);
      const keep = pick(keepL);
      const mats = [['Grail Shards', 'fate'], ['Arrow Fragments', 'jojo'], ['Tarot Cards', 'jojo'], ['Soul Chips', 'jojo']].filter(x => seen(x[1])).map(x => x[0]);
      const standing = [['Trust (To Be Hero X)', 'herox'], ['Zenkai stacks (Dragon Ball)', 'dragonball'], ['Hero Association points (One Punch Man)', 'onepunch'], ['Fans and hype (Cosmic Princess Kaguya!)', 'kaguya'], ['your birth sign, the streak at the gate, dragon souls and the Totem\'s bonus for this life (The Elder Scrolls)', 'elderscrolls']].filter(x => seen(x[1])).map(x => x[0]);
      const loseL = [['Level, Essence, Research Data, upgrades and materials' + (mats.length ? ' — including ' + mats.join(', ') : '')], ['Realm, zone and raid progress (back to the sealed cave)' + (P.level('realmMemory') ? ' — realm unlocks kept (Realm Memory)' : '')], ['Predator and Great Sage levels' + (P.level('sageEcho') ? ' — Great Sage keeps up to level ' + (1 + 3 * P.level('sageEcho')) + ' (Great Sage\'s Echo)' : '') + '; Great Sage keeps the levels its bestiary analysis earned'], ['Research' + (P.level('akashicRecords') >= 2 ? ' — kept (Akashic Records II)' : P.level('akashicRecords') ? ' — automation kept (Akashic Records I)' : '')], ['Species, archetype nodes and ranks (EP refunded; your Attuned Paths stay chosen)'], ['Tempest\'s buildings (the town is rebuilt)'], ['Ciel\'s operations are switched off (this life must clear its dungeons and raids again)'],
        [standing.length ? 'Realm standing: ' + standing.join(', ') + ' start from zero' : '', standing.length ? null : 'never'],
        ['Secret realms open again by their own requirements' + (() => { const D = MD.data, keys = D.realmOrder.filter(r => D.realms[r].secret && MD.realms.unlocked(r)).map(r => { const it = (D.realms[r].unlock || []).find(q => q.type === 'item'); return it && D.items[it.item] ? D.realms[r].name + ' needs ' + D.items[it.item].name + ' in your pocket' : null; }).filter(Boolean); return keys.length ? ' — ' + keys.join(', ') : ''; })()]];
      const lose = pick(loseL), unseen = hidden(keepL.filter(x => x[1] !== 'never'));
      if (unseen) keep.push('…and ' + unseen + ' more thing' + (unseen === 1 ? '' : 's') + ' from worlds you have not reached yet');
      return '<div class="grid grid-2"><div class="card"><div class="card-head"><h2>☯ Reincarnation</h2><span class="kicker">' + pr.count + ' reincarnation' + (pr.count === 1 ? '' : 's') + ' · ' + fmt(pr.totalSouls) + ' Souls earned</span></div>' +
        '<p class="muted" style="font-size:13px">A True Demon Lord can die and be born again. The souls you gathered in this life become <b>Souls</b> for the Soul Tree; you keep what you <i>are</i> and lose what you <i>have</i>.</p>' +
        '<div class="section-title"><h3>This life would give</h3><b class="c-accent">' + pv.total + ' Souls</b></div>' +
        '<ul class="fx">' + pv.parts.map(x => '<li>' + esc(x.label) + ': <b>' + x.n + '</b></li>').join('') + (pv.mult > 1 ? '<li>Unique skills: ×' + pv.mult.toFixed(1) + '</li>' : '') + '</ul>' +
        '<div class="grid grid-2" style="margin-top:8px"><div><div class="kicker c-good">You keep</div><ul class="fx">' + keep.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div><div><div class="kicker c-bad">You lose</div><ul class="fx">' + lose.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div></div>' +
        (MD.rareFinds.has('truckBumper') ? '<button class="btn danger" data-action="rfIsekai" style="margin-top:10px;margin-right:8px"' + (MD.rareFinds.canIsekai() ? '' : ' disabled') + ' data-tip="Truck-kun\'s Bumper: reincarnate now, no True Demon Lord needed. ' + (MD.rareFinds.st().dents || 0) + ' dents.">🚚 Get Isekai\'d · +' + Math.floor(pv.total * MD.rareFinds.soulMult()) + ' Souls</button>' : '') +
        (can ? '<button class="btn primary" data-action="reincarnate" style="margin-top:10px">Reincarnate · +' + pv.total + ' Souls</button>'
          : '<p class="c-warn" style="margin-top:10px">' + (MD.evolution.ev().species < 3 ? 'Become a True Demon Lord first (Evolution tab) — the Harvest Festival makes reincarnation possible.' : 'Finish your raid, dungeon run, tower climb or Holy Grail War match first.') + '</p>') + '</div>' +
        '<div class="card"><div class="card-head"><h2>Soul Tree</h2><span class="kicker">' + fmt(P.souls()) + ' Souls</span></div><p class="muted" style="font-size:13px">Permanent across every life.</p><div class="list">' + tree + '</div></div></div>';
    }
  };
})(window.MD);

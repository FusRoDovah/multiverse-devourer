/* ui/panels/abilities.js — the abilities panel (PANELS.abilities).
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { bar, elName, esc, fmt, loreBox, PANELS, setW, toggle, U, realmPass, realmSelect, abilityEffects } = K;

  /* ---------------- Abilities ---------------- */
  PANELS.abilities = {
    card(id) {
      const st = MD.state, d = MD.abilities.view(id), a = st.abilities[id], cls = MD.abilities.skillClass(id);
      const mp = MD.abilities.masteryProgress(id);
      const merged = Object.keys(st.abilities).filter(x => st.abilities[x].mergedInto === id);
      const eq = st.loadout.indexOf(id) >= 0, auto = MD.sage.has('autocast');
      let foot = '';
      if (d.upgrade) {
        foot += a.level >= d.upgrade.maxLevel ? '<span class="chip">Max level</span>' :
          '<button class="btn sm" data-action="levelAbility" data-id="' + id + '" data-can="ablevel:' + id + '">Level up <span class="cost c-essence">◆ ' + fmt(MD.abilities.levelCost(id)) + '</span></button>';
      }
      if (d.stand) {
        foot += st.stand === id ? '<button class="btn sm on" data-action="unequipStand">「Summoned」 · dismiss</button>' : '<button class="btn sm" data-action="equipStand" data-id="' + id + '">Summon to Stand slot</button>';
        if (auto && st.stand === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      if (d.hero) {
        foot += st.hero === id ? '<button class="btn sm on" data-action="unequipHero">⭐ In the Hero slot · remove</button>' : '<button class="btn sm" data-action="equipHero" data-id="' + id + '">Put in Hero slot</button>';
        if (auto && st.hero === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      if (d.servant) {
        const FT = MD.fate, asc = FT.stageOwned(id), AC = MD.data.ascensionConfig, cost = FT.ascendCost(id);
        foot += '<div class="asc-row"><span class="asc-stars" data-tip="Ascension: +' + Math.round(AC.powerPer * 100) + '% power, class skill ×' + (1 + AC.classSkillPer).toFixed(2) + ' and +' + Math.round(AC.npGainPer * 100) + '% NP gain per stage.">' + '★'.repeat(asc) + '☆'.repeat(FT.maxAsc() - asc) + (asc >= AC.max ? ' <b class="c-good">Masterwork</b>' : '') + '</span>' +
          (cost ? '<button class="btn sm" data-action="ascend" data-id="' + id + '" data-can="ascend:' + id + '" data-tip="' + esc('Stage ' + (asc + 1) + ': ' + cost.shards + ' Grail Shards, ' + MD.fmt(cost.essence) + ' Essence, ' + Object.keys(cost.mats).map(it => cost.mats[it] + ' ' + MD.data.items[it].name).join(', ') + '; needs mastery ' + cost.mastery + '.') + '">Ascend ★' + (asc + 1) + ' · 🏆 ' + cost.shards + '</button>' : '') + '</div>';
        if (id === 'meltlilith') { const MC = MD.data.meltConfig, h = FT.heart(), m = FT.melt();
          foot += '<div class="asc-row"><span data-tip="Her heart: +1 per Sakura Labyrinth clear and per ' + MC.heartPerBoss + ' boss wins with her summoned. +' + Math.round(MC.npPerHeart * 100) + '% Noble Phantasm power per point; a full heart upgrades Saraswati Meltout (buffs stripped first, Melt Virus to the cap).">💧 Heart ' + '♥'.repeat(h) + '♡'.repeat(MC.heartMax - h) + '</span>' +
            (h < MC.heartMax ? ' <span class="dim" style="font-size:12px">' + (MC.heartPerBoss - (m.bosses || 0) % MC.heartPerBoss) + ' bosses to the next</span>' : ' <span class="c-good" style="font-size:12px">' + esc(MD.data.abilities.meltlilith.npHeart) + '</span>') + '</div>'; }
        foot += st.servant === id ? '<button class="btn sm on" data-action="dismissServant">Contracted · dismiss</button>' : '<button class="btn sm" data-action="summonServant" data-id="' + id + '">Form a contract</button>';
        if (auto && st.servant === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto NP', 'data-id="' + id + '"');
      }
      if (MD.data.eidolonSkills[id] && MD.abilities.owned(id)) { const EI = MD.eidolons, n = EI.level(id), src = MD.data.eidolonSkills[id], R = MD.data.raids[src]; // Star Rail: Eidolons
        foot += '<div class="asc-row"><span data-tip="' + esc('Each Eidolon: +10% damage of this skill and +10% to its ✦ rule; E6 doubles the rule. ' + (R ? 'Every repeat clear of ' + R.name + ' adds one.' : 'Every 40 floors of a Simulated Universe run add one.') + (EI.cap() < 6 ? ' E6 needs the Simulated Universe\'s floor-200 secret.' : '')) + '">✦ Eidolon <b>E' + n + '</b> / E' + EI.cap() + '</span></div>'; }
      if (id === 'prayerOfFaith' && MD.abilities.owned(id)) { const B = MD.beingX, ch = B.choice(); // Being X: Faith, the Miracle, Pray or Defy
        foot += '<div class="asc-row">' + (ch === 'defy' ? '<span class="dim">You defied Being X this life: +8% cooldown speed, +20% XP.</span>'
          : '<span data-tip="Holy skills +5, Deus Lo Vult +25 (×2 from Elinium Sync, ×1.5 with the Elinium Type 95 worn). Each point of Faith: −0.4% mana regeneration.">✝ Faith <b>' + Math.floor(B.faith()) + '</b> / 100' + (B.miracleReady() ? ' · <b class="c-good">the Miracle is ready</b>' : '') + '</span>') + '</div>'
          + (ch ? '' : '<div class="asc-row"><button class="btn sm" data-action="bxPray">Pray</button> <button class="btn sm" data-action="bxDefy">Defy</button> <span class="dim" style="font-size:12px">once per life</span></div>'); }
      if (d.arm) foot += st.arm === id ? '<button class="btn sm on" data-action="unequipArm">🤜 On your arm · take off</button>' : '<button class="btn sm" data-action="equipArm" data-id="' + id + '">Put on arm (G)</button>';
      if (d.arm && auto && st.arm === id) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      if (d.slottable) {
        foot += eq ? '<button class="btn sm on" data-action="unequip" data-id="' + id + '">Equipped · remove</button>' : '<button class="btn sm" data-action="equip" data-id="' + id + '">Equip</button>';
        if (auto && eq) foot += toggle(st.autoCast[id], 'toggleAuto', 'Auto-cast', 'data-id="' + id + '"');
      }
      return '<div class="card ability ' + cls + (MD.abilities.isRelic(id) ? ' relic' : '') + '" data-search="' + esc(PANELS.abilities.searchText(id)) + '">' +
        '<div class="title"><h3>' + esc(MD.abilities.displayName(id)) + '</h3><span class="rarity ' + cls + '">' + MD.data.skillClasses[cls].name + '</span></div>' +
        (MD.evolution.branch(id) ? '<div class="dim" style="font-size:12px;margin-top:-4px">Evolved from ' + esc(d.name) + '</div>' : '') +
        (MD.abilities.stage(id) ? '<div class="dim" style="font-size:12px;margin-top:-4px">Evolved from ' + esc(MD.data.abilities[id].name) + (MD.abilities.maxStage(id) > 1 ? ' · stage ' + MD.abilities.stage(id) + ' of ' + MD.abilities.maxStage(id) : '') + '</div>' : '') +
        (MD.abilities.isRelic(id) ? '<div class="relic-note" style="font-size:12px;margin-top:-4px">✦ Relic · one power band above its class</div>' : '') +
        (a.temp ? '<div class="c-warn" style="font-size:12px;margin-top:-4px">Temporary — borrowed in the Tower, gone when the climb ends</div>' : '') +
        (merged.length ? '<div class="merged">Contains ' + merged.map(x => '<b>' + esc(MD.abilities.view(x).name) + '</b>').join(', ') + ' <span class="dim">(their effects still apply)</span></div>' : '') +
        '<div class="tags">' + ((/^passive$/i.test(d.category) && (d.passive || (d.active && MD.abilities.effective(id) && MD.abilities.effective(id).passive))) || (/^active$/i.test(d.category) && d.active) ? '' : '<span class="chip">' + esc(d.category) + '</span>') + (d.element ? '<span class="chip">' + elName(d.element) + '</span>' : '') + (d.active && MD.abilities.effective(id) && MD.abilities.effective(id).passive ? '<span class="chip">Active</span><span class="chip">+ Passive</span>' : d.active ? '<span class="chip">Active</span>' : d.passive ? '<span class="chip">Passive</span>' : '') +
        (d.upgrade ? '<span class="chip">Lv ' + a.level + '/' + d.upgrade.maxLevel + '</span>' : '') + '</div>' +
        '<ul class="fx">' + abilityEffects(id).map(x => x.indexOf('§P') === 0 ? '<li class="fx-passive" data-tip="This part of the skill works without casting it. Like every working passive, it gains mastery from each kill.">' + x.slice(2) + '</li>' : '<li>' + x + '</li>').join('') + '</ul>' +
        loreBox(d.description, 'ability-' + id) + // flavour text sits in the Lore panel (owner, v1.99.0), like realms and dungeons
        (d.scaling || id === 'predator' || id === 'greatSage' ? '<div><div class="bar-label"><span>Mastery ' + mp.level + '/' + MD.abilities.MASTERY_MAX + '</span><b>' + (mp.next ? fmt(a.mastery) + '/' + mp.next : 'MAX') + '</b></div>' + bar('research', 'm_' + id) + '</div>' : '') +
        '<details data-dk="ab-' + id + '"><summary>Counters, restrictions &amp; evolution</summary>' +
        (d.counters.length ? '<p><b>Counters:</b> ' + esc(d.counters.join(', ')) + '</p>' : '') +
        (d.restrictions.length ? '<p><b>Restrictions:</b> ' + esc(d.restrictions.join(', ')) + '</p>' : '') +
        PANELS.abilities.synergyLines(id) +
        (id === 'predator' || id === 'greatSage' ? '<p><b>Evolution chain:</b> ' + MD.data.uniques[id].map((t, i) => i === MD.evolution.tier(id) ? '<b class="c-accent">' + esc(t.name) + '</b>' : esc(t.name)).join(' → ') + ' <span class="dim">(Evolution tab)</span></p>' : '') +
        '<p class="dim">Used ' + fmt(a.uses) + ' times.' + (d.source.enemy ? ' Decoded from ' + esc(MD.data.enemies[d.source.enemy].name) + '.' : '') + '</p>' +
        '</details>' +
        PANELS.abilities.branchHTML(id) + PANELS.abilities.weaponHTML(id) + PANELS.abilities.skillEvoHTML(id) +
        (foot ? '<div class="foot">' + foot + '</div>' : '') + '</div>';
    },
    skillEvoHTML(id) {
      const ev = MD.abilities.evolutionFor(id); if (!ev || ev.secretOnly) return ''; // a dungeon secret's reward stays a surprise
      const c = MD.abilities.canEvolveSkill(id);
      return '<div class="branch"><div class="kicker">Skill evolution' + (MD.abilities.maxStage(id) > 1 ? ' · stage ' + (MD.abilities.stage(id) + 1) + ' of ' + MD.abilities.maxStage(id) : '') + ' · replaces this skill</div><div class="branch-opt"><div><b>' + esc(ev.name) + '</b> <span class="chip">' + MD.data.skillClasses[ev.rarity].name + '</span><div class="ds">' + esc(ev.description) + ' Level and mastery start over, and it can be levelled up again.</div>' +
        (c.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(c.why.join(' · ')) + '</div>') + '</div>' +
        '<button class="btn sm" data-action="evolveSkill" data-id="' + id + '" data-can="skillEvo:' + id + '">Evolve · ' + ev.ep + ' EP</button></div></div>';
    },
    fusionSection() {
      const A = MD.abilities, ok = A.canSynthesise();
      const rows = Object.keys(MD.data.skillFusions).map(fid => {
        const f = MD.data.skillFusions[fid], d = MD.data.abilities[fid], done = A.owned(fid), c = A.canFuse(fid);
        const inputs = f.inputs.map(inp => {
          const have = done || A.fusionInputOk(inp), nm = inp.evolved ? MD.data.skillEvolutions[inp.id].name : MD.data.abilities[inp.id].name;
          const known = A.owned(inp.id) || done;
          const where = inp.evolved ? (A.owned(inp.id) ? 'Evolve ' + MD.data.abilities[inp.id].name + ' (mastery 10, Abilities tab).' : 'Evolved form of ' + MD.data.abilities[inp.id].name + ': ' + PANELS.abilities.whereFrom(inp.id)) : A.owned(inp.id) ? 'Owned — raise its mastery to 10.' : PANELS.abilities.whereFrom(inp.id);
          return '<span class="chip' + (have ? ' weak' : '') + '" data-tip="' + esc(where) + '">' + (have ? '✓ ' : '') + esc(nm) + (inp.evolved ? '' : ' · M10') + '</span>';
        }).join(' + ');
        const missing = done ? [] : f.inputs.filter(inp => !A.fusionInputOk(inp)).map(inp => {
          const nm = inp.evolved ? MD.data.skillEvolutions[inp.id].name : MD.data.abilities[inp.id].name;
          const w = inp.evolved ? (A.owned(inp.id) ? 'evolve ' + MD.data.abilities[inp.id].name + ' at mastery 10' : 'evolves from ' + MD.data.abilities[inp.id].name + ' — ' + PANELS.abilities.whereFrom(inp.id)) : A.owned(inp.id) ? 'owned, needs mastery 10' : PANELS.abilities.whereFrom(inp.id);
          return '<div class="ds dim">• <b>' + esc(nm) + '</b>: ' + esc(w) + '</div>'; }).join('');
        return '<div class="item-row' + (done ? ' active' : '') + '"><div class="body"><div class="nm">' + (done || f.inputs.some(i => A.owned(i.id)) ? esc(d.name) : '???') + ' <span class="chip">' + MD.data.skillClasses[d.rarity].name + '</span></div><div class="ds">' + inputs + '</div>' + missing +
          (done || f.inputs.some(i => A.owned(i.id)) ? '<div class="ds">' + esc(d.description) + '</div>' : '') + '</div>' +
          (done ? '<span class="chip weak">Fused</span>' : '<button class="btn sm" data-action="fuseSkill" data-id="' + fid + '" data-can="fuse:' + fid + '"' + (c.ok ? '' : ' data-tip="Needs: ' + esc(c.why.join(' · ')) + '"') + '>Fuse · ' + f.ep + ' EP</button>') + '</div>';
      }).join('');
      return '<div class="section-title"><h2>Skill Fusion</h2><span class="dim">' + (ok ? 'Synthesis (' + (MD.evolution.raphael() ? 'Raphael' : 'Degenerate') + '): fuse evolved skills into new ones — the ingredients merge into the result and keep working' : 'Needs the Unique Skill Degenerate (defeat Ifrit)') + '</span></div><div class="list cols-2">' + rows + '</div>';
    },
    synergyLines(id) {
      const lines = [];
      for (const sid in MD.data.synergies) {
        const sy = MD.data.synergies[sid]; if (sy.pair.indexOf(id) < 0) continue;
        const other = sy.pair.find(x => x !== id), found = MD.evolution.synergy(sid);
        if (found) lines.push('<b class="c-good">' + esc(sy.name) + '</b> with ' + esc(MD.abilities.displayName(other)) + ': ' + esc(sy.desc));
        else if (MD.abilities.owned(other)) lines.push('<span class="dim">Undiscovered synergy with ' + esc(MD.abilities.displayName(other)) + '</span>');
      }
      return lines.length ? '<p><b>Synergies:</b><br>' + lines.join('<br>') + '</p>' : '';
    },
    branchHTML(id) {
      const list = MD.data.branches[id]; if (!list || !MD.abilities.owned(id)) return '';
      const E = MD.evolution, owned = E.ownedBranches(id), active = E.ev().branches[id];
      const revert = owned.length ? '<button class="btn sm ghost" data-action="resetBranch" data-id="' + id + '" data-can="resetBranch:' + id + '" data-tip="Return to the base ability and refund ' + (E.ev().branchSpent[id] || 0) + ' EP.">Revert · ◆ ' + fmt(E.branchRespecCost()) + '</button>' : '';
      if (owned.length === 2 && E.stacks(id)) {
        return '<div class="branch chosen"><div class="kicker">Evolution · both forms active</div>' + list.map(b => '<div><b>' + esc(b.name) + '</b> — ' + esc(b.desc) + '</div>').join('') + '<div>' + revert + '</div></div>';
      }
      if (owned.length === 2) {
        const auto = E.raphael() ? '<div class="dim" style="font-size:12px">' + (MD.state.automation.autoModes ? 'Raphael picks the mode per enemy. Switching by hand overrides it until the next enemy.' : 'Raphael auto-switching is off (Evolution tab).') + '</div>' : '';
        return '<div class="branch chosen"><div class="kicker">Modes · switch any time (' + E.MODE_SWITCH_CD + 's cooldown in combat)</div><div class="modes">' +
          list.map(b => '<button class="btn sm mode' + (b.id === active ? ' on' : '') + '" data-action="setMode" data-id="' + id + '" data-branch="' + b.id + '" data-can="modeSwitch:' + id + '" data-tip="' + esc(b.desc) + '">' + (b.id === active ? '● ' : '') + esc(b.name) + '</button>').join('') +
          '</div>' + auto + '<div>' + revert + '</div></div>';
      }
      if (owned.length === 1) {
        const cur = list.find(b => b.id === owned[0]), other = list.find(b => b.id !== owned[0]), stt = E.branchStatus(id, other);
        const stackNote = MD.data.stackableBranches.indexOf(id) >= 0 ? 'Both forms will be active at once.' : 'You will be able to switch between both as modes.';
        return '<div class="branch chosen"><div class="kicker">Evolution · ' + esc(cur.style) + '</div><div><b>' + esc(cur.name) + '</b> — ' + esc(cur.desc) + '</div>' +
          '<div class="branch-opt"><div><span class="dim">Second form:</span> <b>' + esc(other.name) + '</b> <span class="chip">' + esc(other.style) + '</span><div class="ds">' + esc(other.desc) + ' ' + stackNote + '</div>' +
          (stt.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(stt.why.join(' · ')) + '</div>') + '</div>' +
          '<button class="btn sm" data-action="chooseBranch" data-id="' + id + '" data-branch="' + other.id + '" data-can="branch:' + id + '|' + other.id + '">Unlock · ' + E.branchCost(id, other) + ' EP</button></div>' +
          '<div>' + revert + '</div></div>';
      }
      return '<div class="branch"><div class="kicker">Evolution — choose your first form</div>' + list.map(b => {
        const stt = E.branchStatus(id, b);
        return '<div class="branch-opt"><div><b>' + esc(b.name) + '</b> <span class="chip">' + esc(b.style) + '</span><div class="ds">' + esc(b.desc) + '</div>' +
          (stt.ok ? '' : '<div class="dim" style="font-size:12px">Needs: ' + esc(stt.why.join(' · ')) + '</div>') + '</div>' +
          '<button class="btn sm" data-action="chooseBranch" data-id="' + id + '" data-branch="' + b.id + '" data-can="branch:' + id + '|' + b.id + '">Evolve · ' + b.ep + ' EP</button></div>';
      }).join('') + '<div class="dim" style="font-size:12px">The other form unlocks later (mastery 10, or instantly with Raphael).</div></div>';
    },
    /** Where an enemy lives: { zone, realm, secret, open } or a raid, or null. */
    enemyHome(eid) {
      for (const rid of MD.data.realmOrder) { const R = MD.data.realms[rid];
        for (let i = 0; i < R.zones.length; i++) { const z = R.zones[i];
          if (z.boss === eid || z.pool.some(p => p.enemy === eid)) return { zone: z.name, realm: R.name, hiddenRealm: !!(R.secret && !MD.state.realm.unlocked[rid]), secret: !!z.secret, open: !!(MD.state.realm.unlocked[rid] && MD.combat.zoneOpen(i, rid)) }; } }
      for (const id in MD.data.raids) { const ra = MD.data.raids[id]; if (ra.phases.some(ph => ph.enemy === eid)) return { raid: ra.name, hiddenRealm: !!(MD.data.realms[ra.realm].secret && !MD.state.realm.unlocked[ra.realm]) }; }
      for (const id in MD.data.dungeons) { const dg = MD.data.dungeons[id]; if (dg.pool && dg.pool.indexOf(eid) >= 0) return { dungeon: dg.name, hiddenRealm: !!(MD.data.realms[dg.realm].secret && !MD.state.realm.unlocked[dg.realm]) }; }
      return null;
    },
    /** Plain-language source of an ability, without spoiling hidden things. */
    whereFrom(id) {
      const d = MD.data.abilities[id], src = (d && d.source) || {}, st = MD.state;
      if (src.via === 'tarot') { const met = (st.stats.killsBy[src.enemy] || 0) > 0; return met ? 'Fully analyse ' + MD.data.enemies[src.enemy].name + ' (a fated encounter in the JoJo realm).' : 'Draw its tarot card in Avdol\'s readings (Abilities › Stands) until its user comes for you.'; }
      if (src.type === 'saiki') return 'Win a boss fight in Saiki\'s realm while nobody is paying attention to you (Attention 0).';
      if (src.type === 'festival') return 'Beat ' + MD.data.tournamentFoes.find(f => f.id === src.foe).name + ' ' + MD.data.minigameConfig.chosenWins + ' times in the Founder\'s Festival tournament (Tempest): ' + Math.min(MD.data.minigameConfig.chosenWins, st.mgs.masayuki) + ' so far.';
      if (src.type === 'foodChain') { const al = MD.data.allies[src.ally]; return 'Food Chain: with Gluttony, ' + (al ? al.name : 'an ally') + ' teaches it once evolved at the Harvest Festival (Tempest).'; }
      if (src.type === 'den' && src.game === 'rps') return 'Win ' + MD.data.utilityConfig.rpsWins + ' games of rock-paper-scissors against Aqua (Gamblers\' Den): ' + Math.min(MD.data.utilityConfig.rpsWins, st.den.games.rps.won) + ' so far.';
      if (src.type === 'den') { const dl = MD.data.soulDolls.find(x => x.id === src.doll); return 'Win ' + (dl && dl.final ? 'against Terence himself' : 'the soul doll of ' + (dl ? dl.name : '???')) + ' in Terence\'s game room (Gamblers\' Den).'; }
      if (src.type === 'arrow') return 'Awakened by the Stand Arrow (Abilities › Stands).';
      if (src.enemy && (src.type === 'absorb' || src.type === 'copy' || src.type === 'boss')) {
        const en = MD.data.enemies[src.enemy], h = PANELS.abilities.enemyHome(src.enemy) || {}, met = (st.stats.killsBy[src.enemy] || 0) > 0 || (st.sage.analysis[src.enemy] || 0) > 0;
        const verb = src.type === 'absorb' ? 'Absorb' : src.type === 'copy' ? 'Fully analyse' : 'Defeat';
        const g = src.type === 'absorb' && en.absorb && (en.absorb.grants || []).find(x => x.ability === id);
        const count = g ? ' (' + (st.predator.absorbed[src.enemy] || 0) + '/' + MD.predator.required(g) + ')' : '';
        if (h.hiddenRealm && !met) return verb + ' someone from a realm you have not found yet.';
        if (h.raid) return verb + ' ' + (met ? en.name : 'an enemy') + ' in the raid ' + h.raid + count + '.';
        if (h.dungeon) return verb + ' ' + (met ? en.name : 'a resident') + ' in the dungeon ' + h.dungeon + count + '.';
        if (met) return verb + ' ' + en.name + count + ' — ' + h.zone + ', ' + h.realm + '.';
        if (h.secret && !h.open) return verb + ' an enemy from a hidden zone in ' + h.realm + '.';
        return verb + ' an enemy you have not met yet — ' + h.zone + ', ' + h.realm + '.';
      }
      if (src.type === 'raid') { const r = MD.data.raids[src.raid]; if (r && MD.data.realms[r.realm].secret && !MD.state.realm.unlocked[r.realm]) return 'Reward of a raid in a realm you have not found yet.'; return 'Reward of the raid ' + (r ? r.name : '???') + '.'; }
      if (src.type === 'dungeon') return 'Hidden somewhere deep in a dungeon.';
      if (src.type === 'steal') return 'Only a successful Steal on a Pickpocket Thief can take it — ' + MD.equipment.rareText(0.0001) + ' per steal (KonoSuba).';
      if (src.type === 'drop') return 'A one-in-ten-thousand drop (' + MD.equipment.rareText(0.0001) + ') from the monsters of ' + (MD.realms.unlocked(src.realm) ? MD.data.realms[src.realm].name : 'a realm you have not reached') + '.';
      if (src.type === 'absorbItem') return MD.equipment.owned(src.item) || (MD.state.equipment.imprints || {})[src.item] ? 'Absorb ' + MD.data.equipment[src.item].name + ' with Predator (Inventory).' : 'Absorb a certain legendary item with Predator.';
      if (src.type === 'tech') return 'Invented in the Technology workshop (Research → Technology).';
      if (src.type === 'loops') return 'Solve every Return by Death Loop with ★★★ (Raids & Quests, Re:Zero).';
      if (src.type === 'tournament') return id === MD.data.grailWarConfig.champion ? 'Granted with your first Holy Grail War title.' : 'Tournament-exclusive: win a Holy Grail War Tournament where their Master is the headliner.';
      if (src.type === 'castorice') return MD.state.realm.unlocked.starrail ? 'Amphoreus: after the last Coreflame, Death\'s Heir waits for those who fall there.' : 'Found in a realm you have not found yet.';
      if (MD.abilities.hidden(id)) return 'A secret of the Grail Draft.';
      if (src.type === 'draftReward') return src.how === 'title' ? 'Grail Draft reward: your first draft title brings her.' : src.how === 'avengers' ? 'Grail Draft reward: win a draft with three Avengers on your team (a Night of Avengers helps).' : 'Grail Draft reward.';
      if (src.type === 'kaleido') return 'Own three certain Servants.';
      if (src.type === 'draft') return 'Draft-exclusive: win a Grail Draft with this Servant on your team — and it must not fall (Raids › Events, after your first tournament title).';
      if (src.type === 'quest') return 'Veldora\'s questline (Unlimited Imprisonment research).';
      if (src.type === 'research') return 'Research.';
      if (src.type === 'realm') return MD.realms.secretHidden(src.realm) ? 'Handed out in a realm you have not found yet.' : 'Handed to you on arriving in ' + MD.data.realms[src.realm].name + '.';
      if (src.type === 'fusion') return 'Skill Fusion.';
      return 'Unknown origin.';
    },
    lockedCard(id) {
      const d = MD.data.abilities[id], en = d.source.enemy && MD.data.enemies[d.source.enemy], st = MD.state;
      const known = en && MD.sage.tier(en.id) >= 3;
      let hint = PANELS.abilities.whereFrom(id);
      const g = en && en.absorb && (en.absorb.grants || []).find(x => x.ability === id);
      if (en && known && g) hint = 'Absorb ' + en.name + ': ' + (st.predator.absorbed[en.id] || 0) + '/' + MD.predator.required(g) + '.';
      else if (en && known && d.source.type === 'copy') hint = 'Fully analyse ' + en.name + ': ' + Math.floor(MD.sage.analysis(en.id)) + '% / 100%.'; else if (en && (st.stats.killsBy[en.id] || 0) > 0) hint = 'Source encountered. Reach 75% analysis of it to identify this ability.';
      return '<div class="card ability locked"><div class="title"><h3>' + (known ? esc(d.name) : '???') + '</h3><span class="rarity ' + (known ? d.rarity : '') + '">' + (known ? MD.data.skillClasses[d.rarity].name : 'Unknown') + '</span></div><p class="desc">' + esc(hint) + '</p></div>';
    },
    build() {
      const st = MD.state, order = id => -MD.data.skillClasses[MD.abilities.skillClass(id)].order;
      const special = id => { const d = MD.data.abilities[id]; return !!(d && (d.stand || d.servant || d.hero || d.arm || d.weapon)); };
      const all = Object.keys(st.abilities).filter(id => !st.abilities[id].mergedInto && !special(id)).sort((a, b) => order(a) - order(b));
      const F = U.abf, kindOf = id => { const d = MD.abilities.view(id); return d.active ? 'active' : d.passive ? 'passive' : 'other'; };
      const q = (F.q || '').trim().toLowerCase();
      const owned = all.filter(id => (F.cls === 'all' || MD.abilities.skillClass(id) === F.cls) && (F.kind === 'all' || kindOf(id) === F.kind) && realmPass('ability', id, F.realm || 'all') && (!q || PANELS.abilities.searchText(id).indexOf(q) >= 0));
      const clsKeys = Object.keys(MD.data.skillClasses).filter(k => all.some(id => MD.abilities.skillClass(id) === k));
      const chip = (act, v, cur, label, n) => '<button class="chip-btn' + (cur === v ? ' on' : '') + '" data-action="' + act + '" data-v="' + v + '">' + label + (n != null ? ' <span class="dim">' + n + '</span>' : '') + '</button>';
      const filters = '<div class="filter-row">' + chip('abCls', 'all', F.cls, 'All classes', all.length) + clsKeys.map(k => chip('abCls', k, F.cls, '<span class="rarity-text ' + k + '">' + MD.data.skillClasses[k].name + '</span>', all.filter(id => MD.abilities.skillClass(id) === k).length)).join('') + '</div>' +
        '<div class="filter-row">' + [['all', 'Active & passive'], ['active', 'Active'], ['passive', 'Passive']].map(o => chip('abKind', o[0], F.kind, o[1], o[0] === 'all' ? null : all.filter(id => kindOf(id) === o[0]).length)).join('') + '</div>' +
        realmSelect('abRealm', 'ability', all, F.realm || 'all') +
        '<label class="row" style="gap:8px;margin:2px 0 10px"><span class="dim">Search</span><input class="btn" style="text-align:left;min-width:240px" id="ab-search" type="search" autocomplete="off" spellcheck="false" placeholder="Name, effect or class…" value="' + esc(F.q || '') + '" aria-label="Search abilities"><span class="dim" id="ab-search-n"></span></label>';
      const locked = Object.keys(MD.data.abilities).filter(id => !st.abilities[id] && MD.data.abilities[id].source.type !== 'fusion' && !special(id) && realmPass('ability', id, F.realm || 'all'));
      // Subtabs: Abilities · Stands · Servants · Synergies · Fusions
      const synFound = Object.keys(MD.data.synergies).filter(id => MD.evolution.synergy(id)).length, synAll = Object.keys(MD.data.synergies).length;
      const fuseDone = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.owned(id)).length, fuseAll = Object.keys(MD.data.skillFusions).length;
      const fuseReady = Object.keys(MD.data.skillFusions).filter(id => MD.abilities.canFuse(id).ok).length;
      const V = U.abView;
      const AD = MD.data.abilities, standAll = Object.keys(AD).filter(id => AD[id].stand), servAll = Object.keys(AD).filter(id => AD[id].servant);
      const standN = standAll.filter(id => MD.abilities.owned(id)).length, servN = servAll.filter(id => MD.abilities.owned(id)).length;
      const showStands = standN > 0 || !!st.realm.unlocked.jojo, showServ = servN > 0 || !!st.realm.unlocked.fate;
      const heroAll = Object.keys(AD).filter(id => AD[id].hero), heroN = heroAll.filter(id => MD.abilities.owned(id)).length, showHero = heroN > 0 || !!st.realm.unlocked.herox;
      const ukAll = Object.keys(AD).filter(id => AD[id].arm || AD[id].weapon), ukN = ukAll.filter(id => MD.abilities.owned(id)).length, showUk = ukN > 0 || !!st.realm.unlocked.ultrakill;
      if ((V === 'stands' && !showStands) || (V === 'servants' && !showServ) || (V === 'heroes' && !showHero) || (V === 'arsenal' && !showUk)) V = U.abView = 'abilities';
      const tabs = '<div class="subtabs">' + [['abilities', '✦ Abilities', all.length], showStands && ['stands', '「」 Stands', standN + '/' + standAll.length], showServ && ['servants', '⚜ Servants', servN + '/' + servAll.length], showHero && ['heroes', '⭐ Heroes', heroN + '/' + heroAll.length], showUk && ['arsenal', '🔫 Arsenal', ukN + '/' + ukAll.length], ['synergies', '⚯ Synergies', synFound + '/' + synAll], ['fusions', '⚗ Fusions', fuseDone + '/' + fuseAll]].filter(Boolean).map(t =>
        '<button class="subtab' + (V === t[0] ? ' on' : '') + '" data-action="abView" data-v="' + t[0] + '">' + t[1] + ' <span class="dim">' + t[2] + '</span>' + (t[0] === 'fusions' && fuseReady ? ' <span class="badge-dot" title="' + fuseReady + ' fusion(s) ready"></span>' : '') + '</button>').join('') + '</div>';
      if (V === 'stands') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.standSection(standAll);
      if (V === 'servants') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.servantSection(servAll);
      if (V === 'heroes') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.heroSection(heroAll);
      if (V === 'arsenal') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.arsenalSection(ukAll);
      if (V === 'synergies') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.synergySection();
      if (V === 'fusions') return tabs + PANELS.abilities.loadoutBlock() + PANELS.abilities.fusionSection();
      return tabs + PANELS.abilities.loadoutBlock() +
        '<div class="section-title"><h2>Acquired</h2><span class="dim">' + (owned.length === all.length ? all.length + ' abilities' : owned.length + ' of ' + all.length + ' shown') + '</span></div>' + filters +
        (owned.length ? '<div class="grid grid-cards">' + owned.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No abilities match this filter.</p>') +
        (locked.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + locked.length + ' still to find</span></div><div class="grid grid-cards">' + locked.map(PANELS.abilities.lockedCard).join('') + '</div>' : '');
    },
    searchText(id) { const d = MD.abilities.view(id); return (MD.abilities.displayName(id) + ' ' + (d.description || '') + ' ' + MD.data.skillClasses[MD.abilities.skillClass(id)].name).toLowerCase(); },
    /** Presets card + the loadout editor, shown on every Abilities sub-tab (v1.98.1, owner). */
    loadoutBlock() {
      const st = MD.state, nm = id => esc(MD.abilities.displayName(id));
      const lo = st.loadout.map((id, i) => id ? '<div class="item-row"><div class="body"><div class="nm">' + (i + 1) + '. ' + esc(MD.abilities.displayName(id)) + '</div><div class="ds">' + fmt(MD.abilities.activeInfo(id).cost, 1) + ' MP · ' + MD.abilities.activeInfo(id).cooldown.toFixed(1) + 's cooldown</div></div><button class="btn sm ghost" data-action="unequip" data-id="' + id + '">Remove</button></div>'
        : '<div class="item-row" style="border-style:dashed"><div class="body"><div class="nm dim">' + (i + 1) + '. Empty</div><div class="ds">' + (U.abView === 'abilities' ? 'Equip an active ability below' : 'Equip an active ability on the ✦ Abilities sub-tab') + '</div></div></div>').join('');
      const extra = [st.stand && 'Stand: 「' + nm(st.stand) + '」', st.hero && 'Hero: ' + nm(st.hero), st.servant && 'Servant: ' + nm(st.servant), st.arm && 'Arm: ' + nm(st.arm)].filter(Boolean);
      return PANELS.abilities.presetsCard() + '<div class="section-title"><h2>Loadout</h2><span class="dim">' + st.loadout.length + ' active slots · passives always apply' + (extra.length ? ' · ' + extra.join(' · ') : '') + '</span></div><div class="loadout-row">' + lo + '</div>';
    },
    /** Loadout presets card (Abilities tab). */
    presetsCard() {
      const L = MD.presets.list(), nm = id => (id ? esc(MD.abilities.displayName(id)) : '');
      const rows = L.map((p, i) => { const sum = p.loadout.filter(Boolean).map(nm).concat([p.stand && '「' + nm(p.stand) + '」', p.hero && '⭐ ' + nm(p.hero), p.servant && '⚜ ' + nm(p.servant), p.path && MD.data.starrailConfig.paths[p.path].icon + ' ' + MD.data.starrailConfig.paths[p.path].name].filter(Boolean));
        const g = Object.keys(p.gear).length, on = MD.presets.matches(i);
        return '<div class="item-row' + (on ? ' active' : '') + '"><div class="body"><div class="nm">' + esc(p.name) + (on ? ' <span class="chip weak">in use</span>' : '') + '</div><div class="ds">' + (sum.join(' · ') || '<span class="dim">no abilities</span>') + ' · ' + g + ' gear</div></div>' +
          '<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm' + (on ? '' : ' primary') + '" data-action="presetApply" data-i="' + i + '">Apply</button><button class="btn sm" data-action="presetOverwrite" data-i="' + i + '" data-tip="Replace this preset with your current setup">Save here</button><button class="btn sm ghost" data-action="presetRename" data-i="' + i + '">Rename</button><button class="btn sm ghost" data-action="presetDelete" data-i="' + i + '" aria-label="Delete preset">✕</button></div></div>'; }).join('');
      return '<details class="card presets-card" data-dk="presets" open><summary class="card-head"><h2>Loadout presets</h2><span class="dim" style="font-size:12px">' + L.length + ' / ' + MD.presets.MAX + ' · abilities, Stand, Hero, Servant and gear</span></summary>' +
        (L.length ? '<div class="list">' + rows + '</div>' : '<p class="muted" style="margin:0 0 8px">Save your current setup to switch back to it with one click — e.g. a boss set and a farming set. Presets also show on the Combat tab.</p>') +
        '<div class="row" style="margin-top:8px"><button class="btn" data-action="presetSave" data-can="presetSave">Save current setup as a new preset</button></div></details>';
    },
    /** Where a Stand or Servant comes from, without spoiling secrets. */
    sourceHint(id) { return PANELS.abilities.whereFrom(id); },
    lockedSpecial(id, known) {
      const d = MD.data.abilities[id];
      return '<div class="card ability locked"><div class="title"><h3>' + (known ? esc(d.name) : '???') + '</h3><span class="rarity ' + (known ? d.rarity : '') + '">' + (known ? MD.data.skillClasses[d.rarity].name : 'Unknown') + '</span></div><p class="desc">' + esc(PANELS.abilities.sourceHint(id)) + '</p></div>';
    },
    standSection(ids) {
      const st = MD.state, own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      const cur = st.stand ? '<b>「' + esc(MD.abilities.displayName(st.stand)) + '」</b> is summoned. <button class="btn sm ghost" data-action="unequipStand">Dismiss</button>' : 'No Stand summoned — pick one below.';
      return '<div class="section-title"><h2>Stand Slot</h2><span class="dim">one Stand at a time, separate from the loadout</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        PANELS.abilities.standSources() +
        (own.length ? '<div class="grid grid-cards">' + own.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">You have no Stand yet. Stand users wait in the JoJo realm.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedSpecial(id, MD.data.abilities[id].source.type === 'raid')).join('') + '</div>' : '');
    },
    standSources() {
      const AR = MD.arrow, TA = MD.tarot, AC = MD.data.arrowConfig, TC = MD.data.tarotConfig, ar = MD.state.arrow, tt = MD.state.tarot;
      if (!AR.unlocked()) return '';
      const arrow = '<div class="card stand-src"><div class="card-head"><h3>🏹 The Stand Arrow</h3><span class="kicker">' + ar.awakened + ' awakened · ' + ar.rejections + ' rejected</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Pierce yourself with the Arrow. The more resolve, the rarer the Stand — and the harsher the rejection. Arrow Fragments drop from JoJo Stand users and DIO\'s Mansion.' + (MD.equipment.equippedIn('standArrow') ? ' <b class="c-good">Stand Arrow equipped: +' + Math.round(AC.arrowBonus * 100) + '% chance.</b>' : '') + '</p>' +
        (AR.rejected() ? '<p class="c-warn" style="font-size:13px">Rejected — <span data-k="rejLeft"></span> until you can try again (−' + Math.round(-AC.rejectDmg * 100) + '% damage).</p>' : '') +
        (ar.streak > 0 ? '<p class="dim" style="font-size:12.5px">Rejections in a row: ' + ar.streak + '/' + AC.pity + (ar.streak >= AC.pity ? ' — the next piercing will awaken something.' : '') + '</p>' : '') +
        '<div class="arrow-tiers">' + AC.resolve.map((t, i) => { const od = AR.odds(i);
          const tip = Object.keys(od).sort((a, b) => od[b] - od[a]).map(id => MD.data.abilities[id].name + ' ' + Math.round(od[id] * 100) + '%' + (MD.abilities.owned(id) ? ' (owned)' : '')).join(' · ');
          return '<div class="arrow-tier"><b>' + t.icon + ' ' + t.name + '</b><div class="dim">' + Math.round(AR.chance(i) * 100) + '% to awaken · rejection ' + t.rejectMin + ' min</div><div class="dim" style="font-size:12px" data-tip="' + esc(tip) + '">' + esc(tip.split(' · ').slice(0, 3).join(' · ')) + (Object.keys(od).length > 3 ? ' …' : '') + '</div>' +
            (AR.requiemReady(i) ? '<div class="c-good" style="font-size:12px">Gold Experience → Requiem</div>' : '') +
            '<button class="btn sm' + (i === 2 ? ' danger' : '') + '" data-action="pierce" data-i="' + i + '" data-can="pierce:' + i + '">Pierce · 🏹 ' + t.fragments + ' · ◆ ' + fmt(t.essence) + '</button></div>'; }).join('') + '</div>' +
        '<p class="dim" style="font-size:12px;margin-bottom:0">You have 🏹 ' + fmt(MD.resources.itemCount('arrowFragment')) + ' Arrow Fragments. Echoes evolves into ACT3 at mastery 10; Gold Experience only changes when the Arrow pierces it again (Golden Spirit, summoned, mastery 10).</p></div>';
      const stands = MD.data.majorArcana.filter(c => c.stand);
      const chips = stands.map(c => { const done = TA.done(c), f = tt.fated[c.user], p = tt.progress[c.id] || 0;
        const state = done ? '✓' : f === 'pending' ? 'coming' : f === 'met' ? 'met' : '●'.repeat(Math.min(p, TC.need)) + '○'.repeat(Math.max(0, TC.need - p));
        return '<span class="chip' + (done ? ' weak' : f ? ' warn' : '') + '" data-tip="' + esc(c.name + ' → ' + MD.data.abilities[c.stand].name + (f === 'met' && !done ? ': fully analyse ' + MD.data.enemies[c.user].name + ' in JoJo zones' : '')) + '">' + c.n + ' ' + esc(c.name.replace(/^The /, '')) + ' ' + state + '</span>'; }).join(' ');
      const tarot = '<div class="card stand-src"><div class="card-head"><h3>🃏 Avdol\'s Tarot Readings</h3><span class="kicker">' + tt.readings + ' readings</span></div>' +
        '<p class="muted" style="font-size:13px;margin-top:0">Three cards: past, present, future (counts double). A Stand user\'s card drawn ' + TC.need + ' times seals your fate — they will appear in the JoJo realm until Great Sage has copied their Stand. Cards of Stands you own train them.</p>' +
        '<div class="row" style="gap:4px;flex-wrap:wrap;margin-bottom:10px">' + chips + '</div>' +
        '<button class="btn primary" data-action="tarotRead" data-can="tarot">Read the cards · 🃏 ' + TC.cost.tarotCard + ' · ◆ ' + fmt(TC.cost.essence) + '</button> <span class="dim" style="font-size:12.5px">you have 🃏 ' + fmt(MD.resources.itemCount('tarotCard')) + '</span></div>';
      return '<div class="grid grid-2" style="margin-bottom:14px">' + arrow + tarot + '</div>';
    },
    trustHTML() {
      const HX = MD.heroX, C = MD.data.trustConfig, t = MD.state.trust, f = HX.frac();
      const pct = v => (v >= 0 ? '+' : '−') + Math.round(Math.abs(v) * 100) + '%';
      return '<div class="trust-band"><div class="row between"><b>🤝 Trust Value</b><span><b data-k="trustv">' + Math.floor(t.value) + '</b> / ' + C.max + '</span></div>' +
        '<div class="bar trust"><i data-k="trustbar" style="width:' + (f * 100).toFixed(1) + '%"></i></div>' +
        '<div class="dim" style="font-size:12.5px">Hero slot power ×' + HX.heroMult().toFixed(2) + ' (×' + C.heroPower[0] + ' at 0, ×' + C.heroPower[1] + ' at ' + C.max + ') · in To Be Hero X: ' + pct(C.realmDmg[0] + (C.realmDmg[1] - C.realmDmg[0]) * f) + ' damage, ' + pct(C.realmHp[0] + (C.realmHp[1] - C.realmHp[0]) * f) + ' HP · best ' + Math.floor(t.best) + '</div>' +
        '<div class="dim" style="font-size:12px">Earned in To Be Hero X: +' + C.perKill + ' per win (+' + C.perFearKill + ' against Fear), +' + C.perBoss + ' per boss, +' + C.perRaid + ' per raid; a defeat costs ' + (-C.perDefeat) + '. Reincarnation resets it — a new life has no reputation.</div></div>';
    },
    heroSection(ids) {
      const st = MD.state, HX = MD.heroX;
      const cur = HX.slotted() ? '<b>⭐ ' + esc(MD.abilities.displayName(st.hero)) + '</b> is in the Hero slot. <button class="btn sm ghost" data-action="unequipHero">Remove</button>' : 'The Hero slot is empty — put a hero power in it below (key H casts it).';
      const own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      return '<div class="section-title"><h2>Hero Slot</h2><span class="dim">one hero power at a time · every hero passive always applies · only the hero in the slot trains mastery</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        PANELS.abilities.trustHTML() +
        (own.length ? '<div class="grid grid-cards" style="margin-top:12px">' + own.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No hero powers yet. Heroes spar in the Hero Tower; the strongest wait in the raids.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedSpecial(id, MD.data.abilities[id].source.type === 'raid' && MD.realms.unlocked('herox'))).join('') + '</div>' : '');
    },
    /** ULTRAKILL: weapons (loadout abilities with variants) and arms (the arm slot, key G). */
    arsenalSection(ids) {
      const st = MD.state, UK = MD.ultrakill, AD = MD.data.abilities;
      const own = ids.filter(id => MD.abilities.owned(id)), lock = ids.filter(id => !MD.abilities.owned(id));
      const arms = own.filter(id => AD[id].arm), guns = own.filter(id => AD[id].weapon);
      const cur = st.arm ? '<b>🤜 ' + esc(MD.abilities.displayName(st.arm)) + '</b> is on your arm (key G)' + (UK.armUsable() ? '.' : ' — locked outside Hell until you beat Minos Prime.') + ' <button class="btn sm ghost" data-action="unequipArm">Take off</button>' : 'No arm equipped — pick one below (key G uses it).';
      return '<div class="section-title"><h2>Arm Slot</h2><span class="dim">one arm at a time, separate from the loadout</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' +
        (arms.length ? '<div class="grid grid-cards">' + arms.map(PANELS.abilities.card).join('') + '</div>' : '') +
        '<div class="section-title"><h2>Weapons</h2><span class="dim">loadout abilities · three variants each, bought at the Terminal in Hell' + (UK.minos() ? '' : ' · outside Hell a weapon stays in its last variant until Minos Prime falls') + '</span></div>' +
        (guns.length ? '<div class="grid grid-cards">' + guns.map(PANELS.abilities.card).join('') + '</div>' : '<p class="muted">No weapons yet. Hell hands out a revolver; the rest you take from its machines.</p>') +
        (lock.length ? '<div class="section-title"><h2>Undiscovered</h2><span class="dim">' + lock.length + ' remaining</span></div><div class="grid grid-cards">' + lock.map(id => PANELS.abilities.lockedCard(id)).join('') + '</div>' : '') +
        PANELS.abilities.terminalHTML();
    },
    /** ULTRAKILL part 2: the Terminal's enemy database (??? until met, the full entry at 75% analysis) and the fishing log. */
    terminalHTML() {
      const UK = MD.ultrakill; if (!UK.ready() || !MD.state.realm.unlocked.ultrakill && !Object.keys(UK.st().pranks).length) return '';
      const rows = UK.bestiary(), met = rows.filter(r => r.level > 0).length, full = rows.filter(r => r.level > 1).length, silent = MD.codes.silent();
      const EL = MD.data.elements || {}, elName = e => (EL[e] && (EL[e].icon ? EL[e].icon + ' ' : '') + (EL[e].name || e)) || e;
      const cell = r => {
        const d = r.def, open = U.ukEntry === r.id;
        if (!r.level) return '<div class="uk-entry locked"><span class="nm">???</span><span class="dim">' + (d.boss ? 'boss · ' : '') + 'not encountered</span></div>';
        const tag = d.boss ? (d.raid ? 'raid boss' : 'boss') : (d.raid ? 'raid · ' : '') + (d.kind || '');
        let body = '';
        if (open) {
          body = '<div class="uk-body"><p>' + esc(d.desc || '') + '</p><p class="dim">Found in: ' + esc(UK.whereFound(r.id).join(' · ') || 'unknown') + '</p>';
          if (silent) body += '<p class="dim">🔇 Great Sage is silent: no readouts.</p>';
          else if (r.level > 1) {
            const aff = d.affinity || {}, weak = Object.keys(aff).filter(k => aff[k] > 1), res = Object.keys(aff).filter(k => aff[k] < 1);
            body += '<p class="mono">HP ' + fmt(d.hp) + ' · ATK ' + fmt(d.atk) + ' · DEF ' + fmt(d.def) + ' · attacks every ' + d.interval + ' s · ' + esc(elName(d.element)) + '</p>' +
              (weak.length ? '<p>Weak to: ' + weak.map(k => esc(elName(k)) + ' ×' + aff[k]).join(', ') + '</p>' : '') + (res.length ? '<p>Resists: ' + res.map(k => esc(elName(k)) + ' ×' + aff[k]).join(', ') + '</p>' : '') +
              (d.hidden ? '<p class="sage-voice">' + esc(d.hidden) + '</p>' : '');
          } else body += '<p class="dim">Stats, weaknesses and notes unlock at 75% analysis (now ' + Math.floor(r.analysis) + '%). Fight it, or focus Great Sage on it.</p>';
          body += '</div>';
        }
        return '<button class="uk-entry' + (open ? ' open' : '') + (r.level > 1 ? ' full' : '') + '" data-action="ukTerminal" data-id="' + r.id + '"><span class="nm">' + (d.icon || '') + ' ' + esc(d.name) + '</span><span class="dim">' + esc(tag) + ' · ' + fmt(r.kills) + ' kills' + (silent ? '' : ' · ' + Math.floor(r.analysis) + '%') + '</span>' + body + '</button>';
      };
      const u = UK.st(), F = MD.data.ultrakillConfig.fish, caught = F.filter(f => u.fishLog[f.id]).length;
      const fishLog = '<div class="uk-fishlog">' + F.map(f => u.fishLog[f.id] ? '<span class="chip" data-tip="' + esc(f.desc + (f.inedible ? ' (Not edible.)' : '')) + '">' + f.icon + ' ' + esc(f.name) + ' ×' + u.fishLog[f.id] + '</span>' : '<span class="chip dim">??? </span>').join(' ') + '</div>' +
        '<p class="dim" style="font-size:12px;margin:6px 0 0">Raw: ' + (u.raw || 0) + ' · Cooked: ' + (u.cooked || 0) + ' · Eaten: ' + (u.eaten || 0) + ' · Fish in Wrath, cook at the bonfire, eat in Hell for a full heal.</p>';
      return '<div class="section-title"><h2>🖥 Terminal: Enemy Database</h2><span class="dim">' + met + '/' + rows.length + ' encountered · ' + full + ' full entries (75% analysis)</span></div>' +
        '<div class="uk-terminal">' + rows.map(cell).join('') + '</div>' +
        '<div class="section-title"><h3>🎣 Fishing Log</h3><span class="dim">' + caught + '/' + F.length + ' caught</span></div>' + fishLog;
    },
    /** A weapon's variants and the Terminal. */
    weaponHTML(id) {
      const UK = MD.ultrakill, list = MD.data.ultrakillWeapons[id]; if (!list || !MD.abilities.owned(id)) return '';
      const own = UK.variants(id), cur = UK.mode(id), sw = UK.canSwitch(id);
      return '<div class="branch chosen"><div class="kicker">Variants' + (sw ? ' · switch any time (1s cooldown in combat)' : ' · locked in its last variant outside Hell') + '</div><div class="variant-row">' +
        list.map(v => { const o = own.indexOf(v.id) >= 0;
          if (o) return '<button class="btn sm mode' + (v.id === cur ? ' on' : '') + '" data-action="ukVariant" data-id="' + id + '" data-v="' + v.id + '" data-tip="' + esc(v.desc) + '">' + (v.id === cur ? '● ' : '') + v.icon + ' ' + esc(v.name) + '</button>';
          const b = UK.buyStatus(id, v.id), cost = b.cost ? Object.keys(b.cost).map(k => MD.data.items[k].icon + ' ' + b.cost[k]).join(' ') : '';
          return '<button class="btn sm" data-action="ukBuy" data-id="' + id + '" data-v="' + v.id + '" data-can="ukBuy:' + id + '|' + v.id + '" data-tip="' + esc(v.desc + (b.why.length ? ' Needs: ' + b.why.join(' · ') : '')) + '">🖥 ' + v.icon + ' ' + esc(v.name) + ' · ' + cost + '</button>'; }).join('') +
        '</div><div class="dim" style="font-size:12px">' + esc((list.find(v => v.id === cur) || {}).desc || '') + '</div></div>';
    },
    servantSection(ids) {
      const st = MD.state, SC = MD.data.servantClasses, C = MD.data.fateConfig;
      const cur = MD.fate.servant() ? '<b>' + SC[MD.fate.cls()].icon + ' ' + esc(MD.abilities.displayName(st.servant)) + '</b> (' + SC[MD.fate.cls()].name + ') is contracted. <button class="btn sm ghost" data-action="dismissServant">Dismiss</button>' : 'No Servant contracted — without one you deal only ' + Math.round(C.grailRule * 100) + '% to enemy Servants.';
      const tri = ['saber', 'archer', 'lancer', 'rider', 'caster', 'assassin'].map(k => SC[k].icon + ' ' + SC[k].name + ' › ' + SC[SC[k].beats].name).join(' · ');
      const legend = '<div class="card" style="margin-bottom:12px"><div class="kicker">Class affinity</div><p style="margin:4px 0;font-size:13px">' + esc(tri) + '</p>' +
        '<p class="dim" style="margin:0;font-size:12.5px">Advantage: deal ×' + C.advantage.deal + ', take ×' + C.advantage.take + ' · disadvantage: deal ×' + C.disadvantage.deal + ', take ×' + C.disadvantage.take + '. 💢 Berserker deals ×' + C.berserker.deal + ' and takes ×' + C.berserker.take + ' against everyone. ⚖ Ruler stands outside the triangle: normal damage, takes ×' + C.rulerTake + '. ⛓ Avenger stands outside it too: ×' + C.avenger.deal + ' damage to every class, ×' + C.avenger.vsRuler + ' to Rulers, and hits taken fill its NP gauge faster. 🎭 Alter Ego is strong against Rider, Caster and Assassin and weak against Saber, Archer and Lancer.</p></div>';
      const groups = Object.keys(SC).map(k => {
        const g = ids.filter(id => MD.data.abilities[id].servant === k); if (!g.length) return '';
        const own = g.filter(id => MD.abilities.owned(id)), lock = g.filter(id => !MD.abilities.owned(id));
        return '<div class="section-title"><h3>' + SC[k].icon + ' ' + SC[k].name + '</h3><span class="dim">' + own.length + '/' + g.length + ' · ' + esc(SC[k].skill) + ': ' + esc(SC[k].text) + '</span></div>' +
          '<div class="grid grid-cards">' + own.map(PANELS.abilities.card).join('') + lock.map(id => PANELS.abilities.lockedSpecial(id, !MD.abilities.hidden(id) && ['tournament', 'raid', 'draft', 'draftReward'].indexOf(MD.data.abilities[id].source.type) >= 0)).join('') + '</div>';
      }).join('');
      const K = MD.data.kaleidoConfig, ins = MD.fate.installed();
      const kaleido = !MD.fate.kaleido() ? '' : '<div class="card grail-card" style="margin-bottom:12px"><div class="kicker">🌟 Kaleido Liner · Install a Class Card</div><p class="dim" style="margin:4px 0 8px;font-size:12.5px">Its class skill applies on top of your Servant\'s (not the same class twice). Every fight also starts behind a barrier of ' + Math.round(K.barrier * 100) + '% of your max HP.</p><div class="row" style="gap:6px;flex-wrap:wrap">' +
        K.cards.map(c => '<button class="btn sm' + (ins === c ? ' on' : '') + '" data-action="kaleidoInstall" data-id="' + c + '" data-tip="' + esc(SC[c].skill + ': ' + SC[c].text) + '">' + SC[c].icon + ' ' + SC[c].name + '</button>').join('') +
        '<button class="btn sm ghost' + (!ins ? ' on' : '') + '" data-action="kaleidoInstall" data-id="">None</button></div></div>';
      return '<div class="section-title"><h2>Servant Slot</h2><span class="dim">one Servant at a time · Noble Phantasm fires at 100% NP</span></div><p class="muted" style="margin:0 0 10px">' + cur + '</p>' + kaleido + legend + groups;
    },
    synergySection() {
      const rows = Object.keys(MD.data.synergies).map(sid => {
        const sy = MD.data.synergies[sid], found = MD.evolution.synergy(sid), x = MD.evolution.synergyStatus(sid);
        const names = sy.pair.map(a => MD.abilities.owned(a) || found ? esc(MD.abilities.displayName(a)) : '???').join(' + ');
        let right;
        if (found) right = '<span class="chip weak">✓ Active</span>';
        else if (!x.owned) right = '<span class="chip">Missing an ability</span>';
        else if (!x.sageOk) right = '<span class="chip">Needs Great Sage Lv 3</span>';
        else right = '<span class="chip">Combined mastery ' + x.mastery + '/' + sy.need + '</span>';
        return '<div class="item-row' + (found ? '' : ' done') + '"><div class="body"><div class="nm">' + (found || x.owned ? esc(sy.name) : 'Unknown synergy') + ' <span class="dim">· ' + names + '</span></div><div class="ds">' + (found ? esc(sy.desc) : x.owned ? 'Great Sage is studying how these interact.' : 'Acquire both abilities to begin analysis.') + '</div></div>' + right + '</div>';
      }).join('');
      const n = Object.keys(MD.state.evolution.synergies).length;
      return '<div class="section-title"><h2>Synergies</h2><span class="dim">' + n + '/' + Object.keys(MD.data.synergies).length + ' discovered by Great Sage · each gives 1 EP</span></div><div class="list cols-2">' + rows + '</div>';
    },
    live(k) {
      for (const id in MD.state.abilities) if (k['m_' + id]) setW(k['m_' + id], MD.abilities.masteryProgress(id).frac);
      if (k.rejLeft) { const left = MD.state.arrow.rejectedUntil - Date.now(); if (left <= 0) U.markDirty('abilities'); else { const t = MD.fmtTime(left / 1000); if (k.rejLeft.textContent !== t) k.rejLeft.textContent = t; } }
    }
  };
})(window.MD);

/* ui/widgets.js — small pieces several panels share: status and affinity chips, approximate numbers, ability effect lists,
   modifier labels (MOD_LABELS, modText), cost text and item lists.
   Part of the UI in scripts/ui/ (split from ui.js): files share their helpers through MD.ui.kit; index.html loads them in order. */
(function (MD) {
  'use strict';
  const K = MD.ui.kit, { elName, esc, fmt } = K;

  /* ======================================================================
     Shared renderers
     ====================================================================== */
  function statusChips(list, isPlayer) {
    return list.map(x => {
      const d = MD.data.statuses[x.id];
      const good = isPlayer ? x.id === 'evade' : x.id !== 'evade';
      return '<span class="chip status ' + (good ? 'good' : 'bad') + '" data-tip="' + esc(d.desc) + '">' + d.icon + ' ' + d.name + (x.id === 'curseMark' || x.id === 'flattened' ? ' ×' + x.power : x.t < 999 ? ' ' + x.t.toFixed(1) + 's' : '') + '</span>';
    }).join('');
  }
  function affinityChips(e) {
    const out = [];
    for (const el in e.affinity) {
      const v = e.affinity[el], cls = v === 0 ? 'immune' : v > 1 ? 'weak' : 'resist';
      out.push('<span class="chip ' + cls + '">' + elName(el) + ' ' + (v === 0 ? 'immune' : '×' + v) + '</span>');
    }
    return out.join('') || '<span class="dim">No notable affinities</span>';
  }
  function approx(v, tier) {
    if (tier >= 2) return fmt(v, v < 10 ? 1 : 0);
    if (tier === 1) { const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return '~' + fmt(Math.round(v / mag) * mag); }
    return '???';
  }
  const PASSIVE_SHOWN = { lifesteal: 1, accuracy: 1, crit: 1, def: 1, defPct: 1, speedPct: 1, regenPct: 1, essencePct: 1, critMult: 1, manaPct: 1, hpPct: 1, atkPct: 1, materialPct: 1, devourBonus: 1, absorbMana: 1,
    curseTime: 1, playerEvasion: 1, spiritSight: 1, mindProtection: 1, statusTakenPct: 1, undying: 1, luck: 1, xpPct: 1, enemyAtkReduce: 1, chargeReduce: 1, explosionMult: 1, absorbHealPct: 1, analysisPct: 1, resist: 1 };
  function abilityEffects(id) {
    const d = MD.abilities.view(id), out = [], owned = MD.abilities.owned(id), eff = MD.abilities.effective(id);
    const pw = owned ? MD.stats.abilityPower(id) : 1, s = MD.stats.get();
    if (eff.active) {
      const a = eff.active, info = owned ? MD.abilities.activeInfo(id) : { cost: a.cost, cooldown: a.cooldown, mult: a.mult, power: 1, hits: 1 };
      if (d.servant) {
        const sc = MD.data.servantClasses[d.servant];
        out.push('<b>Noble Phantasm — ' + esc(d.np) + '</b>: released at 100% NP gauge (no mana, no cooldown)');
        out.push(sc.icon + ' Class ' + sc.name + ' · ' + esc(sc.skill) + ' while summoned: ' + esc(sc.text) + (sc.beats ? ' · strong against ' + MD.data.servantClasses[sc.beats].name : ''));
      } else out.push('Costs ' + fmt(info.cost, 1) + ' mana · cooldown ' + info.cooldown.toFixed(1) + 's');
      if (a.mult > 0) out.push('Deals ' + (info.hits > 1 ? info.hits + ' × ' : '') + info.mult.toFixed(2) + '× ATK as ' + elName(a.element) + ' damage (≈' + fmt(s.atk * info.mult) + (info.hits > 1 ? ' each' : '') + ')');
      if (a.pierce) out.push('Ignores ' + MD.fmtPct(a.pierce) + ' of defence');
      for (const sx of a.statuses || []) {
        const sd = MD.data.statuses[sx.id], dur = sx.dur * (1 + 0.5 * (info.power - 1));
        out.push('Inflicts ' + sd.name + ' for ' + dur.toFixed(1) + 's' + (sx.power ? ' (' + MD.fmtPct(sx.power * info.power) + ' ATK per second)' : ''));
      }
      if ((a.tags || []).indexOf('flatten') >= 0) { const F = MD.data.flattenConfig, g = F.base + Math.floor(MD.heroX.effective() / F.perTrust);
        out.push('▱ Flattens: +' + g + ' stack' + (g > 1 ? 's' : '') + ' per snap at your Trust (1 + 1 per ' + F.perTrust + ' Trust), up to ' + F.max + '. Per stack: −' + MD.fmtPct(F.armor) + ' armour, −' + MD.fmtPct(F.dmgDealt) + ' damage dealt, +' + MD.fmtPct(F.dmgTaken) + ' damage taken');
        const k = MD.heroX.frac(), L = x => x[0] + (x[1] - x[0]) * k;
        out.push('At ' + MD.combat.flatNeed() + ' stacks at your Trust (' + F.need[0] + ' at 0 Trust, ' + F.need[1] + ' at full Trust) it becomes two-dimensional: a drawing cannot act for ' + L(F.paper).toFixed(1) + 's (even unstoppable enemies; wind-ups of others are cancelled), erased below ' + MD.fmtPct(L(F.eraseBelow)) + ' HP (bosses: ' + MD.fmtPct(L(F.bossBurst)) + ' of max HP as damage). All three grow with Trust'); }
      for (const sx of a.selfStatuses || []) out.push('Grants ' + MD.data.statuses[sx.id].name + ' for ' + (sx.dur * (1 + 0.5 * (info.power - 1))).toFixed(1) + 's');
    }
    if (eff.passive) {
      const p = eff.passive, pStart = out.length;
      if (p.lifesteal) out.push('Lifesteal ' + MD.fmtPct(p.lifesteal * pw, 1) + ' of basic attack damage');
      if (p.accuracy) out.push('+' + MD.fmtPct(p.accuracy * pw, 1) + ' accuracy (cancels evasion)');
      if (p.crit) out.push('+' + MD.fmtPct(p.crit * pw, 1) + ' critical chance');
      if (p.def) out.push('+' + (p.def * pw).toFixed(1) + ' DEF');
      if (p.defPct) out.push('+' + MD.fmtPct(p.defPct * pw, 1) + ' DEF');
      if (p.speedPct) out.push(p.speedPct < 0 ? MD.fmtPct(p.speedPct) + ' attack speed (trade-off)' : '+' + MD.fmtPct(p.speedPct) + ' attack speed');
      if (p.regenPct) out.push('Regenerate ' + MD.fmtPct(p.regenPct * pw, 2) + ' max HP per second');
      if (p.essencePct) out.push('+' + MD.fmtPct(p.essencePct * pw, 1) + ' all Essence income');
      if (p.critMult) out.push('+' + p.critMult + '× critical damage');
      if (p.manaPct) out.push(p.manaPct < 0 ? MD.fmtPct(p.manaPct) + ' max mana (trade-off)' : '+' + MD.fmtPct(p.manaPct) + ' max mana');
      if (p.hpPct) out.push('+' + MD.fmtPct(p.hpPct * pw, 1) + ' max HP');
      if (p.atkPct) out.push('+' + MD.fmtPct(p.atkPct * pw, 1) + ' ATK');
      if (p.materialPct) out.push('+' + MD.fmtPct(p.materialPct * pw, 1) + ' materials from absorbing');
      if (p.devourBonus) out.push('Devour triggers ' + MD.fmtPct(p.devourBonus) + ' HP earlier');
      if (p.absorbMana) out.push('Absorbing restores ' + p.absorbMana + ' mana');
      if (p.curseTime) out.push('+' + MD.fmtPct(p.curseTime * pw) + ' time against curses and deadlines (more curse marks needed)');
      if (p.playerEvasion) out.push('+' + MD.fmtPct(p.playerEvasion * pw, 1) + ' chance to dodge attacks');
      if (p.spiritSight) out.push('See every telegraph, even unseen attacks');
      if (p.mindProtection) out.push('Mind protection: immune to fear and charm');
      if (p.statusTakenPct) out.push('Harmful statuses ' + MD.fmtPct(p.statusTakenPct) + ' shorter');
      if (p.undying) out.push('Survive one lethal blow per fight at 1 HP');
      if (p.luck) out.push('+' + (p.luck * pw).toFixed(1) + ' luck');
      if (p.xpPct) out.push('+' + MD.fmtPct(p.xpPct * pw, 1) + ' XP');
      if (p.enemyAtkReduce) out.push('Enemies deal ' + MD.fmtPct(p.enemyAtkReduce * pw, 1) + ' less damage');
      if (p.chargeReduce) out.push('Charged attacks deal ' + MD.fmtPct(p.chargeReduce * pw, 1) + ' less');
      if (p.explosionMult) out.push('+' + MD.fmtPct(p.explosionMult * pw) + ' Explosion damage');
      if (p.absorbHealPct) out.push('Absorbing heals ' + MD.fmtPct(p.absorbHealPct) + ' of max HP');
      if (p.analysisPct) out.push('+' + MD.fmtPct(p.analysisPct) + ' analysis speed');
      if (p.resist) for (const el in p.resist) out.push(MD.fmtPct(Math.min(0.8, p.resist[el] * pw)) + ' ' + MD.data.elements[el].name + ' resistance');
      for (const k in p) if (!PASSIVE_SHOWN[k] && MOD_LABELS[k]) out.push(MOD_LABELS[k](p[k] * pw)); // newer stat keys
      if (d.servant) out.push('<span class="dim">The passive and class skill apply only while this Servant is summoned</span>');
      // A skill with an active AND a passive: mark where the passive part starts, and when it applies (and trains mastery)
      if (eff.active && out.length > pStart && !d.servant) {
        const when = d.stand ? 'while the Stand is summoned' : d.hero ? 'always on; trains mastery only in the Hero slot' : d.arm ? 'always on, on your arm or not' : 'always on, slotted or not';
        out.splice(pStart, 0, '§P<b>◈ Passive</b> <span class="dim">· ' + when + (d.hero ? '' : ' · trains mastery from every kill') + '</span>');
      }
    }
    if (MD.ultrakill.weaponStyle(id)) out.push('+' + MD.ultrakill.weaponStyle(id) + ' extra Style per cast while the Style meter runs (ULTRAKILL weapon)');
    if (eff.branch && id === 'shadowMotion' && eff.branch.id === 'step') out.push('After a dodge: next basic attack deals 2.5×');
    for (const n of d.notes || []) out.push(n);
    { const sg = MD.sig.text(id); if (sg) out.push('<span class="sig">✦ ' + esc(sg) + '</span>'); } // signature effect (scripts/signatures.js)
    { const rd = MD.mgs.rider(id); if (rd) out.push('<span class="sig rider">🎲 ' + esc(rd.game) + ': ' + esc(rd.text) + '</span>'); } // minigame rider (scripts/minigameskills.js)
    if (owned && pw > 1) out.push('<span class="dim">Power ×' + pw.toFixed(2) + ' from level and mastery</span>');
    return out;
  }
  /* ---------------- Inventory ---------------- */
  const MOD_LABELS = {
    atkPct: v => '+' + MD.fmtPct(v) + ' ATK', hpPct: v => '+' + MD.fmtPct(v) + ' max HP', defPct: v => '+' + MD.fmtPct(v) + ' DEF',
    bossDmgPct: v => '+' + MD.fmtPct(v) + ' damage to bosses',
    revive: () => 'revive at 50% HP once every 3 minutes of play', heroPowerPct: v => '+' + MD.fmtPct(v) + ' Hero slot power', shadowPowerPct: v => '+' + MD.fmtPct(v) + ' Shadow Army power',
    mealPowerPct: v => '+' + MD.fmtPct(v) + ' meal power (Senshi)', simpleDomain: v => '+' + MD.fmtPct(v) + ' Simple Domain', shieldCounter: v => 'Shield counter +' + (v * MD.data.shieldConfig.counterMult).toFixed(2) + '× ATK per hit you take', curseStrain: v => 'The strain of ascending −' + MD.fmtPct(v) + ' (Made in Abyss)', attentionGainPct: v => (v < 0 ? '−' : '+') + MD.fmtPct(Math.abs(v)) + ' attention gained (Saiki K.)', crit: v => '+' + MD.fmtPct(v, 1) + ' crit chance', critMult: v => '+' + v.toFixed(2) + '× crit damage', luck: v => '+' + v.toFixed(1) + ' luck',
    regenPct: v => 'Regenerate ' + MD.fmtPct(v, 2) + ' max HP/s', manaPct: v => '+' + MD.fmtPct(v) + ' max mana', manaRegenPct: v => '+' + MD.fmtPct(v) + ' mana regen',
    statusTakenPct: v => 'Harmful statuses ' + MD.fmtPct(v) + ' shorter', chargeReduce: v => 'Charged attacks −' + MD.fmtPct(v), lifesteal: v => MD.fmtPct(v, 1) + ' lifesteal',
    basicPct: v => '+' + MD.fmtPct(v) + ' basic attack damage', abilityDmgPct: v => '+' + MD.fmtPct(v) + ' ability damage', curseTime: v => '+' + MD.fmtPct(v) + ' time against curses/deadlines',
    stealPct: v => '+' + MD.fmtPct(v) + ' steal chance', essencePct: v => '+' + MD.fmtPct(v) + ' Essence', xpPct: v => '+' + MD.fmtPct(v) + ' XP', materialPct: v => '+' + MD.fmtPct(v) + ' materials',
    accuracy: v => '+' + MD.fmtPct(v) + ' accuracy', speedPct: v => '+' + MD.fmtPct(v) + ' attack speed', absorbHealPct: v => 'Absorbing heals ' + MD.fmtPct(v), cooldownPct: v => '−' + MD.fmtPct(v) + ' cooldowns',
    overheat: () => 'Overheats: sitting on full mana for 5s burns 3% HP/s',
    mindProtection: () => 'Mind protection (immune to fear)',
    playerEvasion: v => '+' + MD.fmtPct(v) + ' chance to dodge attacks', spiritSight: () => 'Spirit Sight: see every telegraph', insightCap: v => '+' + v + ' Insight cap', insightBonus: v => '+' + v + ' Insight against every enemy',
    analysisPct: v => '+' + MD.fmtPct(v) + ' analysis speed', tierBonus: v => '+' + v.toFixed(0) + ' effective magic tier vs immunities',
    dmgPct: v => '+' + MD.fmtPct(v) + ' all damage', researchPct: v => '+' + MD.fmtPct(v) + ' Research Data', researchSpeedPct: v => '+' + MD.fmtPct(v) + ' research speed',
    masteryPct: v => 'Mastery ' + MD.fmtPct(v) + ' faster', gearCostPct: v => 'Gear upgrades −' + MD.fmtPct(v), craftQuality: v => 'Crafted quality +' + v.toFixed(3),
    offlineCapH: v => 'Offline cap +' + v.toFixed(1) + 'h', offlineEffAdd: v => '+' + MD.fmtPct(v) + ' offline efficiency',
    standPowerPct: v => '+' + MD.fmtPct(v) + ' Stand power', timeStopDmg: v => 'Time-stopped enemies take +' + MD.fmtPct(v) + ' more damage',
    npGainPct: v => '+' + MD.fmtPct(v) + ' NP gain', fearResist: v => '+' + MD.fmtPct(v) + ' Fear resistance', tieredDmgPct: v => '+' + MD.fmtPct(v) + ' tiered-magic damage', enemyAtkReduce: v => 'Enemies deal ' + MD.fmtPct(v) + ' less damage',
    dungeonLootPct: v => '+' + MD.fmtPct(v) + ' dungeon loot',
    visitorPct: v => '+' + MD.fmtPct(v) + ' visitors to Tempest',
    weaknessBonus: v => 'Hits on a weakness deal +' + MD.fmtPct(v) + ' more', analysedBonus: v => '+' + MD.fmtPct(v) + ' damage vs fully analysed enemies', raidDmgPct: v => '+' + MD.fmtPct(v) + ' damage in raids',
    duplicatePower: v => 'Duplicates +' + MD.fmtPct(v) + ' power', def: v => '+' + fmt(v, 1) + ' DEF',
    manaCostPct: v => v < 0 ? 'Abilities cost ' + MD.fmtPct(-v) + ' more mana' : 'Abilities cost ' + MD.fmtPct(v) + ' less mana',
    styleGainPct: v => (v < 0 ? '' : '+') + MD.fmtPct(v) + ' Style gained (ULTRAKILL)', styleDecayPct: v => v < 0 ? 'Style decays ' + MD.fmtPct(-v) + ' slower' : 'Style decays ' + MD.fmtPct(v) + ' faster',
    hardDmgReduce: v => MD.fmtPct(Math.min(0.9, v)) + ' less Hard Damage taken', lowHpRegen: v => 'Regeneration up to +' + MD.fmtPct(v) + ' faster as your HP drops',
    killHealPct: v => 'Each kill heals ' + MD.fmtPct(v, 1) + ' of max HP', poisonPct: v => '+' + MD.fmtPct(v) + ' poison damage and duration',
    basicMult: v => '+' + MD.fmtPct(v) + ' basic attack damage', basicSpell: v => 'Basic attacks gain ' + MD.fmtPct(Math.min(1, v)) + ' of your ability damage bonus',
    duplicateLoot: v => '+' + MD.fmtPct(v) + ' loot from duplicates', windupPct: v => 'Enemy wind-ups last ' + MD.fmtPct(v) + ' longer',
    shrug: () => 'Shrug off the first harmful status of every fight', devourChance: v => MD.fmtPct(Math.min(0.75, v)) + ' chance for an absorption to count twice',
    defeatAnalysis: v => '+' + MD.fmtPct(v) + ' analysis from defeats', foresight: () => 'Foresight: dodge the first charged attack of every fight',
    adaptation: () => 'Adaptation: resist elements that hit you (up to +30% each)', stunDurPct: v => '+' + MD.fmtPct(v) + ' stun duration',
    allyDmgPct: v => '+' + MD.fmtPct(v) + ' ally, shadow and pup damage', caravanCapPct: v => '+' + MD.fmtPct(v) + ' caravan capacity', caravanSlots: v => '+' + Math.round(v) + ' caravan' + (Math.round(v) === 1 ? '' : 's') + ' on the road'
  };
  function modText(mods, f) {
    const out = [];
    for (const k in mods) {
      if (k === 'resist') { for (const el in mods.resist) out.push('+' + MD.fmtPct(mods.resist[el] * (f || 1)) + ' ' + MD.data.elements[el].name + ' resistance'); continue; }
      const fn = MOD_LABELS[k]; out.push(fn ? fn(k === 'overheat' ? 1 : mods[k] * (f || 1)) : k);
    }
    return out;
  }
  function costText(cost) {
    return Object.keys(cost).map(k => k === 'essence' ? '◆ ' + fmt(cost[k]) : k === 'fragments' ? '✦ ' + fmt(cost[k]) + ' Fragments' : k === 'research' ? '◉ ' + fmt(cost[k]) : MD.data.items[k].icon + ' ' + cost[k] + ' ' + MD.data.items[k].name + ' (' + fmt(MD.resources.itemCount(k)) + ')').join(' · ');
  }
  /* ---------------- Duplicates / Expeditions ---------------- */
  function itemList(m, rate) {
    const ks = Object.keys(m || {}).filter(k => m[k] >= (rate ? 0.05 : 1) && MD.data.items[k]);
    return ks.length ? ks.map(k => '<span class="chip" title="' + esc(MD.data.items[k].name) + '">' + MD.data.items[k].icon + ' ' + esc(MD.data.items[k].name) + ' ' + (rate ? '≈' + fmt(m[k], 1) + '/h' : '×' + fmt(m[k])) + '</span>').join(' ') : '';
  }
  Object.assign(K, { statusChips, affinityChips, approx, abilityEffects, MOD_LABELS, modText, costText, itemList });
})(window.MD);

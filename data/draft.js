/* data/draft.js — draft-exclusive Servants (the Grail Draft, see MD.data.grailDraftConfig in data/fate.js) and the
   Avenger class's first three Servants. Pure data. `draftOnly: true` + `source: { type: 'draft' }`: no other source.
   Lore (checked against the TYPE-MOON wiki and FGO's Servant pages, Dec 2026):
   Siegfried — Balmung; the Armor of Fafnir (bathed in dragon blood) shrugs off blows, except on his back; Dragon-Slayer.
   Arash — Stella: one arrow that levels the land and costs him his life (in FGO he dies after his Noble Phantasm).
   Brynhildr — Brynhild Romantia: the more she loves, the bigger her spear (extra damage to her "Beloved"); Primordial Rune.
   Achilles — Troias Tragōidia, the three-horse chariot whose damage grows with speed; Andreias Amarantos (a body only the
     heel can wound); Dromeus Cometes (the fastest hero).
   Hans Christian Andersen — a non-combatant author; Märchen Meines Lebens rewrites a person toward their ideal self.
   Jack the Ripper — Maria the Ripper is a curse that grows stronger with each condition met (night, mist, …); The Mist
     lowers Agility. (Kept tasteful: no detail beyond "curse".)
   Spartacus — Crying Warmonger turns the damage he has taken into power and releases it (FGO: plus a large heal).
   Amakusa Shirou Tokisada — the Ruler who called himself Shirou Kotomine; Twin Arm: Big Crunch strips every buff first.
   Edmond Dantès — the Count of Monte Cristo; Enfer Château d'If: so fast he seems many, lowers DEF; Golden Rule (NP gain).
   Jeanne d'Arc (Alter) — born from the Grail and Gilles de Rais' grief; La Grondement du Haine, flames of hatred and a curse.
   Angra Mainyu (Avenger) — the boy made into "All the World's Evils" (hollow ataraxia); Verg Avesta returns the wounds he
     took. FGO: Avenger, Oblivion Correction and Self-Restoration are the class's passives. */
(function (MD) {
  'use strict';
  // Dragons (Siegfried's Balmung deals ×2 to them): set on enemies defined in earlier data files
  MD.data.dragonEnemies = ['skeletalDragon', 'redWyrm', 'orsted', 'redDragon', 'falinChimera', 'zombieDragon', 'orochi', 'psykorochi', 'veldoraQ', 'santaVeldora'];
  MD.data.dragonEnemies.forEach(id => { const e = MD.data.enemies[id]; if (e) e.traits.dragon = true; });
  MD.data.statuses.story = { name: 'Rewritten Story', icon: '📖', desc: 'Andersen rewrote your story toward its ideal: +30% damage.' };

  const RESTR = ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP', 'Grail Draft: win a draft with this Servant on your team (it must not fall)'];
  const S = (o, cls, np, active, passive, counters) => Object.assign({
    rarity: 'servant', category: 'servant', servant: cls, np, draftOnly: true, source: { type: 'draft' },
    active: Object.assign({ kind: 'damage', cost: 0, cooldown: 1, mult: 0, element: 'physical', statuses: [], selfStatuses: [], tags: [] }, active),
    passive, slottable: false, scaling: { perLevel: 0.1, perMastery: 0.05 }, upgrade: { base: 6e7, growth: 1.6, maxLevel: 10 },
    counters, synergies: [], restrictions: RESTR, evolutionBranches: []
  }, o);
  const A = MD.data.abilities;

  A.siegfried = S({ id: 'siegfried', name: 'Siegfried', element: 'physical',
    description: 'Draft-exclusive. Saber. The dragon-slaying hero of the Nibelungenlied. Bathed in Fafnir\'s blood, his body shrugs off blows — everywhere but one spot on his back. Balmung deals double damage to dragons.' },
  'saber', 'Balmung: Phantasmal Greatsword, Felling of the Sky Demon', { mult: 10, pierce: 0.3, tags: ['dragonSlayer'] }, { defPct: 0.22, hpPct: 0.08 },
  ['Dragons (×2)', 'Lancers (class advantage)']);

  A.arash = S({ id: 'arash', name: 'Arash', element: 'physical',
    description: 'Draft-exclusive. Archer. The Persian hero whose single arrow drew a border across the land — and cost him his life. Stella is one enormous shot; after it, his gauge stays empty until the next fight.' },
  'archer', 'Stella', { mult: 22, pierce: 0.2, tags: ['lastShot'] }, { defPct: 0.12, resist: { poison: 0.3 } },
  ['Bosses (one shot per fight)', 'Sabers (class advantage)']);

  A.brynhildr = S({ id: 'brynhildr', name: 'Brynhildr', element: 'fire',
    description: 'Draft-exclusive. Lancer. A Valkyrie whose love and murderous intent cannot be told apart: the more she loves, the bigger her spear. She "loves" the strongest foe in front of her — ×1.5 against bosses.' },
  'lancer', 'Brynhild Romantia: Until Death Divides Two', { mult: 8, pierce: 0.2, element: 'fire', tags: ['beloved'] }, { crit: 0.05, enemyAtkReduce: 0.05 },
  ['Bosses (×1.5)', 'Archers (class advantage)']);

  A.achilles = S({ id: 'achilles', name: 'Achilles', element: 'physical',
    description: 'Draft-exclusive. Rider. The fastest hero of the Trojan War. His three immortal horses trample everything, and his body can only be wounded at the heel — you are hard to hurt and quick while he is summoned.' },
  'rider', 'Troias Tragōidia: Tempestuous Immortal Chariot', { mult: 1, hits: 9 }, { defPct: 0.18, speedPct: 0.08 },
  ['Evasive enemies (many hits)', 'Casters (class advantage)']);

  A.andersen = S({ id: 'andersen', name: 'Hans Christian Andersen', element: 'arcane',
    description: 'Draft-exclusive. Caster. The fairy-tale author cannot fight at all. Instead his manuscript rewrites your story toward its ideal: a heal and +30% damage for 12 seconds. Grumbling included.' },
  'caster', 'Märchen Meines Lebens', { kind: 'defend', heal: 0.25, element: 'arcane', selfStatuses: [{ id: 'story', dur: 12 }] }, { manaRegenPct: 0.12, abilityDmgPct: 0.08 },
  ['Long fights (a buff, not a blast)', 'Assassins (class advantage)']);

  A.jackRipper = S({ id: 'jackRipper', name: 'Jack the Ripper', element: 'arcane',
    description: 'Draft-exclusive. Assassin. A legend of fog-bound London. Maria the Ripper is a curse, not a blade: it ignores armour, The Mist slows the target, and it grows ×1.5 stronger at night (20:00–6:00 on your clock).' },
  'assassin', 'Maria the Ripper: The Holy Mother of Dismemberment', { mult: 7, pierce: 1, element: 'arcane', statuses: [{ id: 'slow', dur: 6 }], tags: ['night'] }, { playerEvasion: 0.06, crit: 0.06 },
  ['Armoured enemies (a curse ignores armour)', 'Riders (class advantage)']);

  A.spartacus = S({ id: 'spartacus', name: 'Spartacus', element: 'physical',
    description: 'Draft-exclusive. Berserker. The gladiator who smiles through every wound. Crying Warmonger releases the damage you took in this fight as power (up to ×4) and heals you.' },
  'berserker', 'Crying Warmonger', { mult: 4, heal: 0.15, tags: ['warmonger'] }, { regenPct: 0.005, hpPct: 0.15 },
  ['Long, hard-hitting fights', 'Everything — at a price (Berserker)']);

  A.amakusa = S({ id: 'amakusa', name: 'Amakusa Shirou Tokisada', element: 'holy',
    description: 'Draft-exclusive. Ruler. The saint of Shimabara, who lived on for sixty years as the priest Shirou Kotomine. Twin Arm: Big Crunch strips the enemy\'s strength before it strikes: frenzy, regeneration and a charged attack are erased.' },
  'ruler', 'Twin Arm: Big Crunch', { mult: 9, element: 'holy', tags: ['erase'] }, { statusTakenPct: 0.1, crit: 0.04, defPct: 0.06 },
  ['Enraging and regenerating bosses', 'Every class (Ruler)']);

  A.edmondDantes = S({ id: 'edmondDantes', name: 'Edmond Dantès', element: 'arcane',
    description: 'Draft-exclusive. Avenger. The Count of Monte Cristo, who escaped the Château d\'If. Enfer Château d\'If: he moves so fast he seems to be many, and the onslaught breaks armour. Golden Rule speeds up his gauge.' },
  'avenger', 'Enfer Château d\'If', { mult: 0.85, hits: 12, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 6 }] }, { npGainPct: 0.15, speedPct: 0.06 },
  ['Armoured enemies (armour break)', 'Rulers (Avenger)']);

  A.jeanneAlter = S({ id: 'jeanneAlter', name: 'Jeanne d\'Arc (Alter)', element: 'fire',
    description: 'Draft-exclusive. Avenger. A Jeanne born from the Grail and Gilles de Rais\' grief, burning with the hatred the saint never felt. La Grondement du Haine: a pillar of black flame that keeps burning.' },
  'avenger', 'La Grondement du Haine', { mult: 12, element: 'fire', statuses: [{ id: 'burn', dur: 8, power: 0.8 }] }, { critMult: 0.3, atkPct: 0.08 },
  ['Regenerating enemies (burn)', 'Rulers (Avenger)']);

  A.angraAvenger = S({ id: 'angraAvenger', name: 'Angra Mainyu (Avenger)', element: 'arcane',
    description: 'Draft-exclusive. Avenger. A nameless boy his village made into "All the World\'s Evils" — the weakest Servant there is. Verg Avesta returns the wounds he took: three times the damage you took in this fight, ignoring armour, and you recover.' },
  'avenger', 'Verg Avesta', { mult: 0.5, heal: 0.2, element: 'arcane', tags: ['retaliate'] }, { hpPct: 0.05 },
  ['Enemies that hit hard (returns the damage)', 'Rulers (Avenger)']);

  /* ---- Grail Draft rewards (v1.79.0) ----
     Space Ishtar — Avenger from the Servant Universe; Edin Shugurra Quasar; Venus Driver; Devil's Sugar (ATK). Win a draft with
       three Avengers on your team.
     Fate/kaleid liner Prisma☆Illya (Hiroshi Hiroyama): Illya is chosen by the Kaleidostick Magical Ruby, Miyu by Magical Sapphire
       (both made by the Kaleidoscope's Zelretch; they draw prana from parallel worlds — FGO's class skill Infinite Magical Energy);
       Chloe is a sealed-away side of Illya, now her sister, who projects Kanshō and Bakuya like EMIYA's Archer card.
       FGO: Illya (Caster) — Quintett Feuer, 4 hits; Miyu (Caster) — Wish Upon the Stars, a support NP that heals; Chloe (Archer)
       — Kakuyoku Sanren (Triple-Linked Crane Wings), sure hit; Mind's Eye (Fake). Their texts stay magical-girl adventure.
     Unlocks (grailwar.js draftWin): Illya — any draft title; Miyu — a flawless draft title; Chloe — a draft title with EMIYA on
       your team once you own EMIYA and Illya (owner, Dec 7: she never shows up in the pool). Miyu and Chloe are hiddenUntilOwned. Owning all three grants the
       Divine Protection Kaleido Liner (barrier, mana regeneration, Install a Class Card: scripts/fate.js). */
  const SR = ['Servant: summon it in the Servant slot (one at a time); its Noble Phantasm fires at 100% NP'];
  A.spaceIshtar = S({ id: 'spaceIshtar', name: 'Space Ishtar', element: 'arcane', draftHidden: true, source: { type: 'draftReward', how: 'avengers' }, restrictions: SR.concat(['Grail Draft: win a draft with three Avengers on your team']),
    description: 'Special Grail Draft reward. Avenger. A goddess from the Servant Universe who decided the cosmos needed more of her. Venus Driver at full throttle, then Edin Shugurra Quasar: a beam from the morning star. Devil\'s Sugar makes you hit harder while she is summoned.' },
  'avenger', 'Edin Shugurra Quasar', { mult: 13, pierce: 0.25, element: 'arcane' }, { atkPct: 0.12, critMult: 0.2 },
  ['Everything she can see (a big beam)', 'Rulers (Avenger)']);

  A.illya = S({ id: 'illya', name: 'Illyasviel von Einzbern', element: 'arcane', draftHidden: true, source: { type: 'draftReward', how: 'title' }, restrictions: SR.concat(['Grail Draft: your first draft title brings her']),
    description: 'Grail Draft reward. Caster. An ordinary schoolgirl until the Kaleidostick Magical Ruby picked her — loudly. Quintett Feuer: a barrage of magical shots. Infinite Magical Energy from the parallel worlds fills her gauge faster.' },
  'caster', 'Quintett Feuer: Multi-Instrumental Saturation Bombardment', { mult: 2.8, hits: 4, element: 'arcane' }, { npGainPct: 0.15, manaRegenPct: 0.15 },
  ['Single strong foes (four big shots)', 'Assassins (class advantage)']);

  A.miyu = S({ id: 'miyu', name: 'Miyu Edelfelt', element: 'arcane', draftHidden: true, hiddenUntilOwned: true, source: { type: 'draftReward', how: 'flawless' }, restrictions: SR.concat(['A secret of the Grail Draft']),
    description: 'Secret Grail Draft reward. Caster. The quiet partner of the Kaleidostick Magical Sapphire, precise where her best friend is loud. Wish Upon the Stars heals you and wards off the next attacks; her focus sharpens your critical hits.' },
  'caster', 'Wish Upon the Stars', { kind: 'defend', heal: 0.35, element: 'arcane', selfStatuses: [{ id: 'evade', dur: 8 }] }, { critMult: 0.25, npGainPct: 0.15 },
  ['Long fights (healing, a ward)', 'Assassins (class advantage)']);

  A.chloe = S({ id: 'chloe', name: 'Chloe von Einzbern', element: 'physical', draftHidden: true, hiddenUntilOwned: true, source: { type: 'draftReward', how: 'emiya' }, restrictions: SR.concat(['A secret of the Grail Draft']),
    description: 'Secret Grail Draft reward. Archer. Illya\'s mischievous little sister, who uses an Archer\'s projection: twin swords thrown and traced again. Triple-Linked Crane Wings never misses; Mind\'s Eye (Fake) helps you dodge.' },
  'archer', 'Kakuyoku Sanren: Triple-Linked Crane Wings', { mult: 3.6, hits: 3, pierce: 0.3, tags: ['sureHit'] }, { playerEvasion: 0.05, critMult: 0.25 },
  ['Evasive enemies (sure hit)', 'Sabers (class advantage)']);

  // Owning Illya, Miyu and Chloe: Kaleido Liner (Divine Protection). Barrier and Install are in scripts/fate.js (MD.fate.kaleido…).
  MD.data.kaleidoConfig = { trio: ['illya', 'miyu', 'chloe'], barrier: 0.1, cards: ['saber', 'archer', 'lancer', 'rider', 'caster', 'assassin', 'berserker'] };
  A.kaleidoLiner = { id: 'kaleidoLiner', name: 'Kaleido Liner', rarity: 'protection', category: 'passive', element: null, hiddenUntilOwned: true,
    description: 'Divine Protection. Three magical girls, two Kaleidosticks and one very determined sister. Every fight begins behind a Kaleidostick\'s physical protection (a barrier of 10% of your max HP), prana flows in from the parallel worlds (+25% mana regeneration), and you can Install a Class Card: its class skill applies on top of your Servant\'s (Abilities › Servants).',
    source: { type: 'kaleido' }, active: null, passive: { manaRegenPct: 0.25 }, slottable: false,
    scaling: { perLevel: 0.1, perMastery: 0.04 }, upgrade: { base: 8e7, growth: 1.6, maxLevel: 10 },
    counters: [], synergies: [], restrictions: ['Own Illyasviel von Einzbern, Miyu Edelfelt and Chloe von Einzbern'], evolutionBranches: [] };
})(window.MD);

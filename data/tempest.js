/* data/tempest.js — the Jura Tempest Federation: town buildings and named allies (Phase 4c, pure data).
   building: { name, icon, desc, max, cost:{ essence, growth, mats:{ item: per level } }, effect(l) → mods, text(l) }
   ally: { name, title, icon, req:[req], cost (Essence to name), aura:{ mods }, assist:{ name, cd, mult?, element?, pierce?,
           statuses?, heal?, evade? }, post: specialty building (×1.5 when posted there, ×1.2 anywhere else) }
   Ally power grows with level (party kills): ×(1 + 6% per level above 1), level cap 25. */
(function (MD) {
  'use strict';
  MD.data.tempestConfig = { unlock: [{ type: 'species', value: 1 }], partyBase: 2, councilSlotLevel: 5, officeSlotLevel: 5, allyMaxLevel: 25, postSpecialty: 1.5, postOther: 1.2,
    /* Harvest Festival (v1.64.0): once you are a True Demon Lord, a named ally at level `minLevel`+ can evolve. They fall into the
       evolution sleep for `sleepH` real hours (no aura, assist or post — offline counts too), then wake with aura ×aura, assist
       damage/heal ×assist on a cooldown ×cd, and a level cap of `maxLevel`. Cost: max(minCost, naming cost × costMult) Essence
       plus Falmuth Insignias (the souls the festival was paid with). Evolving several at once is one festival: they all sleep together. */
    evo: { req: [{ type: 'species', value: 3 }], minLevel: 15, sleepH: 2, minCost: 4e6, costMult: 40, insignia: 6, aura: 1.6, assist: 1.5, cd: 0.8, maxLevel: 40 } };

  MD.data.buildings = {
    residential: { name: 'Residential District', icon: '🏘', max: 10, cost: { essence: 2000, growth: 2.2, mats: { spiderSilk: 3, magicOre: 2 } },
      desc: 'Homes for goblins, wolves and everyone who follows. A busy town condenses magicules on its own.',
      effect: l => ({ essencePct: 0.05 * l }), text: l => '+' + (5 * l) + '% Essence income' },
    smithy: { name: 'Kaijin\'s Forge', icon: '⚒', max: 10, cost: { essence: 3000, growth: 2.2, mats: { magicOre: 4, wolfFang: 1 } },
      desc: 'Dwarven smiths working magisteel. Better tools, better gear, cheaper upgrades.',
      effect: l => ({ gearCostPct: 0.04 * l, craftQuality: 0.005 * l }), text: l => 'Gear upgrades −' + (4 * l) + '% Essence, crafted quality +' + (0.005 * l).toFixed(3) },
    institute: { name: 'Research Institute', icon: '⚗', max: 10, cost: { essence: 4000, growth: 2.2, mats: { magicOre: 3, hipokute: 4 } },
      desc: 'Where Vester and the dwarves study magicules alongside Great Sage.',
      effect: l => ({ researchSpeedPct: 0.06 * l }), text: l => '+' + (6 * l) + '% research speed' },
    training: { name: 'Training Grounds', icon: '🥋', max: 10, cost: { essence: 4000, growth: 2.2, mats: { wolfFang: 2, spiderSilk: 2 } },
      desc: 'Hakurou\'s grounds. Everyone trains — including you.',
      effect: l => ({ xpPct: 0.06 * l, masteryPct: 0.04 * l }), text: l => '+' + (6 * l) + '% XP, abilities gain mastery ' + (4 * l) + '% faster' },
    greenhouse: { name: 'Hipokute Greenhouse', icon: '🌿', max: 10, cost: { essence: 2500, growth: 2.2, mats: { hipokute: 6 } },
      desc: 'Rows of Hipokute herbs, brewed into Full Potions while you are out fighting.',
      effect: l => ({ regenPct: 0.0005 * l }), text: l => 'Brews a Full Potion every ' + Math.round(600 / Math.max(1, l)) + 's (up to the carry limit); regenerate +' + (0.05 * l).toFixed(2) + '% HP/s' },
    wall: { name: 'Walls & Watchtowers', icon: '🧱', max: 10, cost: { essence: 3000, growth: 2.2, mats: { magicOre: 5, salamanderScale: 1 } },
      desc: 'The town is safe while you are away, so you can stay away longer.',
      effect: l => ({ offlineCapH: 0.5 * l, offlineEffAdd: 0.02 * l }), text: l => 'Offline cap +' + (0.5 * l) + 'h, offline combat efficiency +' + (2 * l) + '%' },
    council: { name: 'Council Hall', icon: '🏛', max: 10, cost: { essence: 6000, growth: 2.3, mats: { magicOre: 4, orcTusk: 1 } },
      desc: 'Where your named officers meet. A stronger council lets more of them fight at your side.',
      effect: l => ({ atkPct: 0.02 * l, hpPct: 0.02 * l }), text: l => '+' + (2 * l) + '% ATK and HP' + (l >= 5 ? ', +1 party slot' : ' (level 5: +1 party slot)') },
    market: { name: 'Market District', icon: '🏪', max: 10, cost: { essence: 5000, growth: 2.2, mats: { spiderSilk: 4, hipokute: 4 } },
      desc: 'Traders from Dwargon and Blumund come to Tempest. Whatever you bring home is worth more — and luck follows money.',
      effect: l => ({ materialPct: 0.04 * l, luck: l }), text: l => '+' + (4 * l) + '% materials, +' + l + ' luck' },
    expeditionOffice: { name: 'Expedition Office', icon: '🗺', max: 10, cost: { essence: 8000, growth: 2.25, mats: { wolfFang: 3, magicOre: 4 } },
      desc: 'Maps, supply caches and scouts for your duplicates. They fight better when someone has planned the route.',
      effect: l => ({ duplicatePower: 0.01 * l }), text: l => 'Duplicates +' + l + '% power' + (l >= 5 ? ', +1 duplicate slot' : ' (level 5: +1 duplicate slot)') },
    colosseum: { name: 'Colosseum', icon: '🏟', max: 10, cost: { essence: 20000, growth: 2.3, mats: { orcTusk: 1, salamanderScale: 2 } },
      desc: 'Your officers spar here every day, and so do you. Raid bosses feel the difference.',
      effect: l => ({ raidDmgPct: 0.03 * l, dmgPct: 0.01 * l }), text: l => '+' + (3 * l) + '% damage in raids, +' + l + '% all damage' }
  };

  MD.data.allies = {
    ranga: { name: 'Ranga', title: 'Tempest Wolf', icon: '🐺', req: [{ type: 'boss', enemy: 'direWolfLeader' }], cost: 2000, post: null,
      desc: 'The dire wolf pack\'s heir, named and grown into a storm wolf. He hides in your shadow.',
      aura: { speedPct: 0.1 }, assist: { name: 'Shadow Pounce', cd: 12, mult: 2.5, element: 'physical', statuses: [{ id: 'stun', dur: 0.8 }] } },
    rigurd: { name: 'Rigurd', title: 'Goblin Lord', icon: '👺', req: [{ type: 'boss', enemy: 'direWolfLeader' }, { type: 'species', value: 1 }], cost: 3000, post: 'residential',
      desc: 'The goblin chief who named his whole village after you. Runs the town while you fight.',
      aura: { essencePct: 0.1 }, assist: { name: 'Hobgoblin Rally', cd: 25, heal: 0.08 } },
    gobta: { name: 'Gobta', title: 'Goblin Rider', icon: '🏇', req: [{ type: 'species', value: 1 }], cost: 3000, post: null,
      desc: 'Somehow survives everything. Somehow lands the hit.',
      aura: { playerEvasion: 0.04 }, assist: { name: 'Lucky Strike', cd: 9, mult: 1.6, element: 'physical' } },
    kaijin: { name: 'Kaijin', title: 'Dwarven Smith', icon: '🔨', req: [{ type: 'gearOwned', value: 3 }], cost: 10000, post: 'smithy',
      desc: 'Exiled from Dwargon, welcomed in Tempest. Nobody works magisteel better.',
      aura: { defPct: 0.1 }, assist: { name: 'Magisteel Spear', cd: 15, mult: 2, element: 'physical', pierce: 0.3 } },
    benimaru: { name: 'Benimaru', title: 'Samurai General', icon: '🔥', req: [{ type: 'raid', raid: 'orcDisaster' }], cost: 50000, post: 'council',
      desc: 'Once an ogre prince, now your commander-in-chief. His black flames end battles.',
      aura: { atkPct: 0.15 }, assist: { name: 'Hell Flare', cd: 20, mult: 4, element: 'fire' } },
    shion: { name: 'Shion', title: 'Secretary', icon: '⚔', req: [{ type: 'raid', raid: 'orcDisaster' }], cost: 50000, post: 'colosseum',
      desc: 'Your secretary and bodyguard. Do not eat her cooking.',
      aura: { hpPct: 0.15 }, assist: { name: 'Ogre Cleaver', cd: 15, mult: 3.5, element: 'physical' } },
    shuna: { name: 'Shuna', title: 'Shrine Maiden', icon: '🌸', req: [{ type: 'raid', raid: 'orcDisaster' }], cost: 50000, post: 'institute',
      desc: 'Benimaru\'s sister: priestess, weaver and analyst. Her prayers heal and purify.',
      aura: { researchPct: 0.15 }, assist: { name: 'Purifying Prayer', cd: 25, heal: 0.12, cleanse: true } },
    souei: { name: 'Souei', title: 'Shadow Agent', icon: '🗡', req: [{ type: 'raid', raid: 'orcDisaster' }], cost: 50000, post: 'expeditionOffice',
      desc: 'Your spymaster. His threads bind an enemy before it can finish what it started.',
      aura: { crit: 0.06 }, assist: { name: 'Sticky Steel Thread', cd: 14, mult: 1.2, element: 'physical', statuses: [{ id: 'stun', dur: 1 }] } },
    hakurou: { name: 'Hakurou', title: 'Sword Master', icon: '🥷', req: [{ type: 'raid', raid: 'orcDisaster' }], cost: 50000, post: 'training',
      desc: 'The old ogre swordmaster. He trains everyone, and cuts what he aims at.',
      aura: { accuracy: 0.08, critMult: 0.2 }, assist: { name: 'Instant Slash', cd: 16, mult: 3, element: 'physical', pierce: 0.5 } },
    geld: { name: 'Geld', title: 'Guardian of Tempest', icon: '🛡', req: [{ type: 'raid', raid: 'orcDisaster' }, { type: 'owns', ability: 'starved' }], cost: 80000, post: 'wall',
      desc: 'Named for the Orc Lord you devoured. His orcs build the roads and walls — and stand in front of you.',
      aura: { defPct: 0.2 }, assist: { name: 'Iron Wall', cd: 18, evade: true } },
    gabiru: { name: 'Gabiru', title: 'Dragonewt', icon: '🦎', req: [{ type: 'boss', enemy: 'charybdis' }], cost: 200000, post: 'greenhouse',
      desc: 'A lizardman with big ideas, turned dragonewt. His people farm the marsh herbs.',
      aura: { hpPct: 0.08, regenPct: 0.003 }, assist: { name: 'Vortex Spear', cd: 12, mult: 2.6, element: 'water' } },
    veldora: { name: 'Veldora', title: 'Storm Dragon', icon: '🐉', req: [{ type: 'research', id: 'seal3' }], cost: 2e6, post: null,
      desc: 'Freed from the Unlimited Imprisonment, the Storm Dragon calls you his best friend — and reads your manga.',
      aura: { atkPct: 0.2, hpPct: 0.2 }, assist: { name: 'Storm Dragon\'s Roar', cd: 45, mult: 6, element: 'lightning', statuses: [{ id: 'stun', dur: 1.5 }] } },
    diablo: { name: 'Diablo', title: 'Primordial Demon', icon: '😈', req: [{ type: 'species', value: 3 }], cost: 1e8, post: 'market',
      desc: 'Summoned at the Harvest Festival. A primordial devil who asked only to serve you.',
      aura: { dmgPct: 0.15 }, assist: { name: 'Temptation World', cd: 40, mult: 2, element: 'arcane', statuses: [{ id: 'weaken', dur: 8 }, { id: 'stun', dur: 1 }] } }
  };

  /* Harvest Festival evolutions. title: the race after the festival; assist: the evolved assist's new name.
     Lore: when Rimuru awakens as a True Demon Lord, everyone tied to him by soul falls asleep and receives "gifts" — new skills
     and, for many, a new race (LN vol. 6 / anime S2). Checked against Japanese character guides (v1.69.0):
     - Benimaru, Shuna, Souei, Hakurou (and Kurobe): kijin → 妖鬼 "Mystic Oni". Benimaru's Flame Spirit (炎霊鬼) and Souei's
       later forms come only after the war with the Empire — not at the festival.
     - Shion: kijin → 悪鬼 "Wicked Oni".
     - Geld (Orc King) and Gabiru (Dragonewt): the race stays the same, the power grows enormously → "(Awakened)".
     - Gobta: stays a hobgoblin → "(Awakened)". Rigurd: Goblin Lord → Goblin King (his canon line).
     - Ranga: Tempest Wolf → Tempest Star Wolf (黒嵐星狼; in the novels he reaches it during the Orc war — here it waits for the
       festival, since the game names him before that war).
     - Diablo is named after the festival (Arch Demon → Demon Lord by naming); his next race, Devil Lord (悪魔王), comes with his
       awakening after the Empire war — used here as his evolution.
     Kaijin (a dwarf) and Veldora (already a True Dragon) do not evolve. */
  MD.data.allyEvolutions = {
    ranga:    { title: 'Tempest Star Wolf', assist: 'Black Lightning Pounce', text: 'Two horns now, and black lightning answers his howl.' },
    rigurd:   { title: 'Goblin King', assist: 'Royal Rally', text: 'From village chief to Goblin King — and an even busier mayor.' },
    gobta:    { title: 'Hobgoblin (Awakened)', assist: 'Impossible Strike', text: 'Still a hobgoblin, still somehow survives everything. Now he lands it twice as hard.' },
    benimaru: { title: 'Mystic Oni', assist: 'Black Hell Flare', text: 'A mystic oni; the black flames burn hotter than ever.' },
    shion:    { title: 'Wicked Oni', assist: 'Ultra Cleaver', text: 'A wicked oni who refused to stay dead. Her cooking is now a unique skill. Still do not eat it.' },
    shuna:    { title: 'Mystic Oni', assist: 'Divine Purification', text: 'Her prayers reach further, and her analysis rivals Great Sage\'s.' },
    souei:    { title: 'Mystic Oni', assist: 'Shadow Thread Prison', text: 'He moves through any shadow; his threads hold even a Demon Lord.' },
    hakurou:  { title: 'Mystic Oni', assist: 'Heaven-Splitting Slash', text: 'The old master is young again in body. His blade is faster than sight.' },
    kurobe:   { title: 'Mystic Oni', assist: 'Masterwork Edge', text: 'The smith\'s hands are stronger, his blades sharper — he says it is the steel.' },
    geld:     { title: 'Orc King (Awakened)', assist: 'Fortress Wall', text: 'Still an Orc King — but his shield has grown into a fortress, and the Yellow Numbers rebuild anything overnight.' },
    gabiru:   { title: 'Dragonewt (Awakened)', assist: 'Dragon Vortex Spear', text: 'Still a dragonewt, far stronger — he finally earns the respect he always claimed.' },
    diablo:   { title: 'Devil Lord', assist: 'Temptation World: Eternal', text: 'A primordial grown into a Devil Lord. He asks only to serve you — eternally.' }
  };
})(window.MD);

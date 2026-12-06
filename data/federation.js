/* data/federation.js — more named allies, diplomacy and the Embassy (v1.68.0, pure data).
   Lore (light novels): Treyni the dryad, guardian of the Jura Forest (later Ramiris' maid); Kurobe, the oni smith who forges the
   Federation's blades; Vester, the dwarven minister turned researcher (Full Potions with Gabiru's marsh herbs); Mjöllmile, the
   merchant who became Rimuru's business partner and runs the festival's finances; and the three primordial demons Diablo
   brought into Tempest's service — Testarossa (white; foreign affairs), Ultima (violet; justice) and Carrera (yellow; her
   Gravity Collapse is better kept far from town).
   Diplomacy: the Embassy (a Tempest building, Testarossa's speciality) lets you sign treaties with the Federation's neighbours —
   the small kingdom of Blumund (Fuze's Free Guild branch), the Armed Nation of Dwargon (King Gazel Dwargo, Kaijin's homeland) and
   the Beast Kingdom of Eurazania (Carillon). A treaty is signed once, for Essence and gifts, and its bonus applies while the
   Embassy stands (kept through reincarnation; the Embassy is rebuilt). */
(function (MD) {
  'use strict';
  const A = MD.data.allies;
  A.treyni = { name: 'Treyni', title: 'Dryad of the Jura Forest', icon: '🌳', req: [{ type: 'raid', raid: 'orcDisaster' }, { type: 'building', id: 'greenhouse', value: 3 }], cost: 60000, post: 'labyrinthGate',
    desc: 'The forest\'s guardian dryad. She asked you to stop the Orc Lord — and later keeps house for Ramiris in the labyrinth.',
    aura: { regenPct: 0.004, hpPct: 0.05 }, assist: { name: 'Aerial Blades', cd: 14, mult: 2.2, element: 'sonic', statuses: [{ id: 'slow', dur: 3 }] } };
  A.kurobe = { name: 'Kurobe', title: 'Oni Swordsmith', icon: '🗡', req: [{ type: 'raid', raid: 'orcDisaster' }, { type: 'building', id: 'smithy', value: 3 }], cost: 60000, post: 'barracks',
    desc: 'The quiet oni who forges Benimaru\'s blade and every katana in the Federation. Arms the army, too.',
    aura: { critMult: 0.15, gearCostPct: 0.05 }, assist: { name: 'Tempered Edge', cd: 13, mult: 2.4, element: 'physical', pierce: 0.4 } };
  A.vester = { name: 'Vester', title: 'Dwarven Researcher', icon: '🧪', req: [{ type: 'building', id: 'institute', value: 3 }, { type: 'realm', realm: 'konosuba' }], cost: 150000, post: 'institute',
    desc: 'Once a minister of Dwargon who wronged you; now the happiest researcher in Tempest. His Full Potions saved many lives.',
    aura: { researchPct: 0.1, researchSpeedPct: 0.05 }, assist: { name: 'Full Potion', cd: 30, heal: 0.15 } };
  A.mjollmile = { name: 'Mjöllmile', title: 'Merchant of Tempest', icon: '💰', req: [{ type: 'building', id: 'market', value: 3 }], cost: 300000, post: 'hotSpring',
    desc: 'A merchant who bet everything on a slime — and won. He runs the Founder\'s Festival\'s money and never misses a deal.',
    aura: { essencePct: 0.08, luck: 3 }, assist: { name: 'Bribe the Opponent', cd: 25, statuses: [{ id: 'weaken', dur: 6 }] } };
  A.testarossa = { name: 'Testarossa', title: 'Primordial of White', icon: '🤍', req: [{ type: 'ally', ally: 'diablo' }, { type: 'raid', raid: 'walpurgisTrial' }], cost: 5e8, post: 'embassy',
    desc: 'The white primordial, now Tempest\'s diplomat. Every treaty she drafts somehow favours you.',
    aura: { dmgPct: 0.1, essencePct: 0.05 }, assist: { name: 'Death Streak', cd: 32, mult: 5, element: 'arcane', pierce: 0.5 } };
  A.ultima = { name: 'Ultima', title: 'Primordial of Violet', icon: '💜', req: [{ type: 'ally', ally: 'diablo' }, { type: 'raid', raid: 'walpurgisTrial' }], cost: 5e8, post: 'training',
    desc: 'The violet primordial, in charge of justice. She looks like a girl; criminals learn otherwise.',
    aura: { atkPct: 0.15 }, assist: { name: 'Venomous Judgement', cd: 22, mult: 3, element: 'poison', statuses: [{ id: 'poison', dur: 8 }] } };
  A.carrera = { name: 'Carrera', title: 'Primordial of Yellow', icon: '💛', req: [{ type: 'ally', ally: 'diablo' }, { type: 'raid', raid: 'walpurgisTrial' }], cost: 5e8, post: 'colosseum',
    desc: 'The yellow primordial. Loud, cheerful and extremely destructive — her Gravity Collapse is fired away from town.',
    aura: { critMult: 0.4, raidDmgPct: 0.1 }, assist: { name: 'Gravity Collapse', cd: 45, mult: 8, element: 'arcane', statuses: [{ id: 'stun', dur: 1 }] } };

  MD.data.escorts.mjollmile = { risk: 0.8, sale: 0.3, text: 'knows every buyer: +30% sale, −20% risk' };
  MD.data.escorts.testarossa = { risk: 0, sale: 0.15, text: 'nobody dares: no ambushes, +15% sale' };

  MD.data.buildings.embassy = { name: 'Embassy', icon: '🕊', max: 10, cost: { essence: 25000, growth: 2.3, mats: { spiderSilk: 4, magicOre: 3 } },
    desc: 'Where envoys of other nations are received — and treaties signed. Every level makes the Federation\'s word weigh more.',
    effect: l => ({ essencePct: 0.01 * l, materialPct: 0.01 * l }), text: l => 'Treaties (level 1/2/3 open the three nations), +' + l + '% Essence and materials, treaty bonuses ×' + (1 + 0.05 * l).toFixed(2) };

  /* Treaties: { name, icon, ruler, desc, req, cost:{ essence, mats }, mods } — mods × (1 + 5% per Embassy level) × post (Testarossa). */
  MD.data.treaties = {
    blumund: { name: 'Blumund', icon: '🏰', ruler: 'The Kingdom of Blumund · Guildmaster Fuze', req: [{ type: 'building', id: 'embassy', value: 1 }],
      desc: 'The small kingdom next door, home of the Free Guild branch that first took you seriously. Adventurers travel to Tempest.',
      cost: { essence: 1e6, mats: { hipokute: 10 } }, mods: { visitorPct: 0.15, luck: 3 } },
    dwargon: { name: 'Dwargon', icon: '🏔', ruler: 'The Armed Nation · King Gazel Dwargo', req: [{ type: 'building', id: 'embassy', value: 2 }, { type: 'ally', ally: 'kaijin' }],
      desc: 'Kaijin\'s homeland. King Gazel was the first to recognise the Federation; dwarven craft and magisteel flow both ways.',
      cost: { essence: 1e7, mats: { magicOre: 20, spiderSilk: 10 } }, mods: { gearCostPct: 0.1, craftQuality: 0.01, researchSpeedPct: 0.05 } },
    eurazania: { name: 'Eurazania', icon: '🦁', ruler: 'The Beast Kingdom · Carillon, the Beast King', req: [{ type: 'building', id: 'embassy', value: 3 }, { type: 'walpurgis', value: 1 }],
      desc: 'After the Walpurgis Banquet the Beast King serves Milim — and his warriors train beside yours.',
      cost: { essence: 1e8, mats: { wolfFang: 20, orcTusk: 4 } }, mods: { atkPct: 0.08, hpPct: 0.08, raidDmgPct: 0.05 } }
  };
})(window.MD);

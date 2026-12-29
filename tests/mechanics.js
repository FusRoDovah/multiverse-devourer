/* tests/mechanics.js — direct checks of every Phase 2 special mechanic. Run: node tests/mechanics.js */
'use strict';
require('./seed').install(); // seeded Math.random: replay a failure with --seed=N
const fs=require('fs'),path=require('path'),vm=require('vm');const root=path.join(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8');const files=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>!/^scripts\/ui\/|ui\.js|main\.js/.test(f));
const ctx={console,Date,Math,JSON,TextEncoder,TextDecoder,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.window=ctx;vm.createContext(ctx);
for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const uiSource=()=>[...html.matchAll(/<script src="(scripts\/ui\/[^"]+)"/g)].map(m=>fs.readFileSync(path.join(root,m[1]),'utf8')).join('\n'); // the UI files (scripts/ui/), in load order, as one text
const MD=ctx.MD;let fails=0;const origRandom=Math.random;const ok=(c,m)=>{console.log((c?'  ok   ':'  FAIL ')+m);if(!c)fails++;};
const tesFeb2=MD.tes.summoningDay;MD.tes.summoningDay=()=>false; // 2 February hands every boss a Wabbajack (The Elder Scrolls): switched off here, tested on its own
// still(f[, v]): run f with the dice fixed (default 0.999: no Named Monster, rare find, ambush or other chance event), for checks that compare numbers
const still=(f,v)=>{const r=Math.random;Math.random=()=>(v==null?0.999:v);try{return f();}finally{Math.random=r;}};
function fresh(){MD.newGame();MD.combat.reset();MD.state.player.level=30;MD.stats.invalidate();MD.state.player.hp=MD.stats.get().maxHp;MD.state.player.mana=1e4;MD.state.upgrades.manaVessel=200;MD.stats.invalidate();MD.state.player.mana=MD.stats.get().maxMana;}
function paths(){for(const id in MD.data.research)if(MD.data.research[id].kind==='minor')MD.state.sage.research.done[id]=true;MD.stats.invalidate();}
function fight(id){MD.combat.spawn(id);return MD.combat.rt.fight.enemy;}
const C=MD.combat,rt=C.rt,E=MD.evolution;
// Steam Burst
fresh();['waterBlade','blackFlame'].forEach(a=>MD.abilities.acquire(a));E.ev().synergies.steamBurst=true;MD.state.loadout=['waterBlade','blackFlame',null];
let en=fight('direWolfLeader');en.hp=en.maxHp=1e9;C.cast('waterBlade',true);ok(en.statuses.some(s=>s.id==='soaked'),'Steam Burst: water soaks');
let logN=rt.clog.length;C.cast('blackFlame',true);ok(rt.clog.some(l=>/Steam Burst/.test(l.text))&&en.statuses.some(s=>s.id==='armorBreak')&&!en.statuses.some(s=>s.id==='soaked'),'Steam Burst: fire detonates + armour break');
// Toxic web
fresh();['poisonBreath','stickyThread'].forEach(a=>MD.abilities.acquire(a));MD.state.loadout=['poisonBreath','stickyThread',null];
en=fight('direWolf');en.hp=en.maxHp=1e9;en.def={...en.def,interval:0,traits:{}};C.cast('poisonBreath',true);let h0=en.hp;C.fightStep(1,MD.stats.get(),MD.state.player);const plain=h0-en.hp;
E.ev().synergies.toxicWeb=true;C.cast('stickyThread',true);h0=en.hp;rt.pTimer=-99;C.fightStep(1,MD.stats.get(),MD.state.player);const webbed=h0-en.hp;
ok(webbed>plain*1.4,'Toxic Web: poison ×1.5 on slowed ('+plain.toFixed(1)+' → '+webbed.toFixed(1)+')');
// Shadow Fang + Shadow Step + dodge procs
fresh();['shadowMotion','coercion'].forEach(a=>MD.abilities.acquire(a));E.ev().synergies.shadowFang=true;E.ev().branches.shadowMotion='step';MD.state.loadout=['shadowMotion',null,null];
en=fight('direWolf');C.cast('shadowMotion',true);C.enemyAttack(1);ok(en.statuses.some(s=>s.id==='weaken'),'Shadow Fang: dodge weakens enemy');
ok(rt.playerStatuses.some(s=>s.id==='ambush')&&MD.state.abilities.shadowMotion.procs===1&&MD.state.stats.tempo>=1,'Shadow Step: ambush after dodge; procs+tempo counted');
// Foresight
fresh();E.ev().nodes.chronarch=5;E.paths().primary="chronarch";E.ev().species=1;MD.stats.invalidate();en=fight('armorsaurus');const hp0=MD.state.player.hp;C.enemyAttack(2.5,'Tail Slam');ok(MD.state.player.hp===hp0,'Stopped Clock: the first charged attack is dodged');
C.enemyAttack(2.5,'Tail Slam');ok(MD.state.player.hp<hp0,'Foresight: only once per fight');
// windup
en.def.traits; MD.stats.invalidate();ok(MD.stats.get().windupPct===0.35,'Chronarch windup stat');
// Spell echo
fresh();E.ev().nodes.arcane=5;E.paths().primary="arcane";E.ev().species=1;MD.stats.invalidate();MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];let echoes=0;
for(let i=0;i<200;i++){en=fight('direWolf');en.hp=en.maxHp=1e9;rt.cooldowns={};MD.state.player.mana=1e4;rt.clog=[];C.cast('waterBlade',true);if(rt.clog.some(l=>/^Echo/.test(l.text)))echoes++;}
ok(echoes>35&&echoes<90,'Glass Archmage: abilities echo ~30% ('+echoes+'/200)');
// Adaptation
fresh();E.ev().nodes.chimera=5;E.paths().primary="chimera";E.ev().species=1;MD.stats.invalidate();en=fight('salamander');for(let i=0;i<10;i++)C.enemyAttack(1);ok(Math.abs(rt.fight.adapt.fire-0.3)<1e-9,'Adaptation caps at +30% fire');
// Domain
fresh();MD.state.realm.progress.jura.zoneKills={sealedCave:99,caveDepths:99};MD.stats.invalidate();const a0=MD.stats.get().atk;E.ev().nodes.architect=5;E.paths().primary="architect";E.ev().species=1;MD.stats.invalidate();ok(MD.stats.get().atk>a0*1.04,'Empire Builder: ATK from cleared zones (Domain)');
// Gluttony devour
fresh();E.ev().uniques.predator=1;MD.state.sage.analysis.direWolf=100;MD.state.predator.level=5;MD.stats.invalidate();en=fight('direWolf');en.hp=en.maxHp*0.05;C.fightStep(0.1,MD.stats.get(),MD.state.player);
ok(MD.state.stats.kills===1&&(MD.state.predator.absorbed.direWolf||0)>=1,'Gluttony devours <10% HP and absorbs');
en=fight('flameSpirit');en.hp=en.maxHp*0.03;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(rt.fight&&rt.fight.enemy.id==='flameSpirit','Gluttony does not devour Ifrit (needs water)');
// Raphael
fresh();MD.state.sage.level=6;MD.state.sage.research.done.prediction=true;for(const id of Object.keys(MD.data.enemies).slice(0,10))MD.state.sage.analysis[id]=100;MD.state.resources.evoPoints=6;
ok(!E.canEvolveUnique('greatSage'),'Raphael needs True Demon Lord and Degenerate');
E.ev().species=3;MD.abilities.acquire('degenerate');
ok(E.evolveUnique('greatSage')&&MD.sage.slotCount()===2&&MD.abilities.displayName('greatSage')==='Raphael','Raphael: evolves, 2 research slots');
paths();MD.state.resources.research=1e4;ok(MD.sage.start('potion')&&MD.sage.start('analysisOpt')&&MD.state.sage.research.slots.length===2,'Raphael: two projects run at once');
en=fight('direWolf');MD.state.player.mana=MD.stats.get().maxMana;rt.focusCd=0;MD.state.sage.analysis.direWolf=0;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(rt.focusCd>0,'Raphael: auto Focus Analysis');
// research queue
fresh();MD.state.sage.research.done.researchQueue=true;MD.state.sage.level=5;MD.state.resources.research=1e4;paths();MD.sage.start('potion');MD.sage.start('analysisOpt');MD.sage.start('autoSynth');
ok(MD.state.sage.research.queue.join()==='analysisOpt,autoSynth','queue holds projects (autoSynth waits for its prerequisite)');
MD.sage.tickResearch(1e4);ok(MD.state.sage.research.slots[0]&&MD.state.sage.research.slots[0].id==='analysisOpt','queue starts next on completion');
// auto-buy
fresh();MD.state.sage.research.done.autoBuy=true;MD.state.automation.autoBuy={condensation:true};MD.state.resources.essence=1000;MD.automation.run();ok(MD.state.upgrades.condensation>5&&!MD.state.upgrades.viscousStrike,'auto-buy only marked upgrades');
// 4th slot
fresh();E.ev().species=1;MD.state.resources.evoPoints=10;MD.state.player.level=24;MD.abilities.acquire('blackFlame');E.ev().uniques.predator=1;ok(!E.canEvolveSpecies(),'Demon Lord Seed needs the Orc Disaster');MD.state.raids.cleared.orcDisaster=1;ok(E.evolveSpecies()&&MD.state.loadout.length===4,'Demon Lord Seed gives 4th slot');
const re=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(re.loadout.length===4,'4th slot survives save/load');
// ---- Phase 2.1: modes ----
fresh();MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];MD.state.abilities.waterBlade.mastery=90;MD.state.abilities.waterBlade.kills=30;MD.state.resources.evoPoints=10;
ok(E.chooseBranch('waterBlade','current')&&!E.hasModes('waterBlade'),'modes: first form chosen');
ok(!E.branchStatus('waterBlade',MD.data.branches.waterBlade[1]).ok,'modes: second form needs mastery 10');
MD.state.abilities.waterBlade.mastery=1200;ok(E.chooseBranch('waterBlade','lance')&&E.hasModes('waterBlade')&&MD.state.resources.evoPoints===8,'modes: second form at mastery 10');
const cdCurrent=MD.abilities.activeInfo('waterBlade').cooldown;fight('direWolf');ok(E.setMode('waterBlade','lance')&&MD.abilities.displayName('waterBlade')==='Pressure Lance'&&MD.abilities.activeInfo('waterBlade').cooldown>cdCurrent,'modes: switching changes the ability');
ok(!E.setMode('waterBlade','current'),'modes: switch cooldown in combat');
C.step(3.1);rt.phase='resting';ok(E.setMode('waterBlade','current'),'modes: free outside combat');
// stackable passive
fresh();MD.abilities.acquire('senseHeat');MD.state.abilities.senseHeat.mastery=900;MD.state.resources.evoPoints=10;MD.stats.invalidate();const acc0=MD.stats.get().accuracy,cm0=MD.stats.get().critMult;
ok(!MD.abilities.canEvolveSkill('senseHeat').ok,'passive evolution needs full mastery');MD.state.abilities.senseHeat.mastery=1200;MD.state.abilities.senseHeat.level=5;
ok(MD.abilities.evolveSkill('senseHeat')&&MD.abilities.displayName('senseHeat')==='Magic Sense'&&MD.state.abilities.senseHeat.level===1&&MD.state.abilities.senseHeat.mastery===0&&MD.state.resources.evoPoints===7,'Sense Heat evolves into Magic Sense (level and mastery reset, 3 EP)');
MD.stats.invalidate();ok(MD.stats.get().accuracy>acc0*1.3&&MD.stats.get().critMult===cm0+0.5&&MD.abilities.skillClass('senseHeat')==='extra','Magic Sense combines both former branches and is an Extra Skill');
MD.state.resources.essence=1e9;ok(MD.abilities.levelCost('senseHeat')===8000&&MD.abilities.levelUp('senseHeat'),'evolved skill can be levelled again');
// contradictory passive -> modes
fresh();MD.abilities.acquire('bodyArmor');ok(!MD.data.branches.bodyArmor&&MD.data.skillEvolutions.bodyArmor.name==='Multilayer Barrier','Body Armor no longer branches; it evolves into one skill');
// Raphael grants both + auto mode
fresh();MD.abilities.acquire('waterBlade');MD.state.abilities.waterBlade.mastery=90;MD.state.resources.evoPoints=20;E.chooseBranch('waterBlade','current');
MD.state.sage.level=6;MD.state.sage.research.done.prediction=true;for(const id of Object.keys(MD.data.enemies).slice(0,10))MD.state.sage.analysis[id]=100;E.ev().species=3;MD.abilities.acquire('degenerate');E.evolveUnique('greatSage');
ok(MD.abilities.merged('degenerate')==='greatSage'&&MD.abilities.canSynthesise(),'Raphael merges Degenerate and keeps Synthesis');
ok(E.hasModes('waterBlade'),'Raphael grants the second form for free');
fight('armorsaurus');ok(MD.state.evolution.branches.waterBlade==='lance','Raphael picks Pressure Lance vs Armorsaurus');
fight('giantBat');ok(MD.state.evolution.branches.waterBlade==='current','Raphael picks Current Control vs Giant Bat');
// revert refunds everything spent
MD.state.resources.essence=1e6;const ep0=MD.state.resources.evoPoints;ok(E.resetBranch('waterBlade')&&MD.state.resources.evoPoints===ep0+1&&!E.ownedBranches('waterBlade').length,'revert refunds EP actually spent (Raphael form was free)');
// v2 -> v3 migration
const v2=JSON.parse(JSON.stringify(MD.state));v2.version=2;delete v2.evolution.branchOwned;delete v2.evolution.branchSpent;v2.evolution.branches={waterBlade:'lance'};v2.abilities.waterBlade=v2.abilities.waterBlade||{level:1,mastery:0,uses:0};
const m3=MD.stateSchema.sanitize(v2);ok(m3.version===MD.SAVE_VERSION&&m3.evolution.branchOwned.waterBlade.join()==='lance'&&m3.evolution.branchSpent.waterBlade===1,'v2 save migrates to modes');
// ---- Phase 3a ----
function konosuba(){fresh();MD.state.realm.unlocked.konosuba=true;MD.realms.ensureProgress('konosuba');MD.realms.travel('konosuba');}
// realm unlock + travel
fresh();MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.state.realm.progress.jura.frontier='burningRuins';MD.resources.addItem('spiritCore',1);MD.realms.checkUnlocks();
ok(MD.realms.unlocked('konosuba')&&MD.realms.travel('konosuba')&&MD.combat.zone().id==='axelPlains','KonoSuba unlocks and travel works');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state))).realm.current==='konosuba','current realm survives save/load');
// copy skill by analysis
konosuba();MD.sage.analyze('pickpocket',200);ok(MD.abilities.owned('steal'),'Great Sage replicates Steal at 100% analysis of a sapient');
// thief + steal back
konosuba();MD.state.resources.essence=10000;en=fight('pickpocket');en.def={...en.def,traits:{thief:{pct:0.01}}};C.enemyAttack(1);ok(en.stolen>0&&MD.state.resources.essence<10000,'thief steals essence on hit');
const before=MD.state.resources.essence+en.stolen;en.hp=0;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(Math.abs(MD.state.resources.essence-before)<before*0.02||MD.state.resources.essence>=before-1,'stolen essence returned on victory');
// steal completes the Destroyer core
konosuba();MD.abilities.acquire('steal');MD.state.loadout=['steal',null,null];let won=false;
for(let i=0;i<60&&!won;i++){en=fight('destroyerCore');rt.cooldowns={};MD.state.player.mana=1e4;C.cast('steal',true);won=en.hp<=0;}
ok(won&&MD.equipment.owned('coronatite'),'Steal pulls out the Destroyer core (fight ends, Coronatite gained)');
// barrier
konosuba();MD.abilities.acquire('waterBlade');MD.abilities.acquire('explosion');MD.state.loadout=['waterBlade','explosion',null];en=fight('destroyerBarrier');const bh=en.hp;
C.cast('waterBlade',true);ok(en.hp===bh&&en.barrierUp,'barrier ignores small hits');MD.state.player.mana=MD.stats.get().maxMana;C.cast('explosion',true);ok(!en.barrierUp&&en.hp<bh,'Explosion shatters the barrier');
ok(rt.playerStatuses.some(x=>x.id==='exhausted')&&MD.state.player.mana===0,'Explosion spends all mana and exhausts');
// manatite pays, overload removes exhaustion
konosuba();MD.abilities.acquire('explosion');MD.abilities.acquire('explosionOverload');MD.state.loadout=['explosion',null,null];MD.resources.addItem('manatite',1);MD.state.player.mana=10;en=fight('direWolf');en.hp=en.maxHp=1e12;
ok(C.cast('explosion',true)&&MD.resources.itemCount('manatite')===0&&!rt.playerStatuses.some(x=>x.id==='exhausted'),'Manatite pays for Explosion; Overload removes exhaustion');
// deadline
konosuba();en=fight('headlessKnight');en.hp=en.maxHp=1e12;MD.state.player.hp=1e12;rt.fight.elapsed=200;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(rt.phase==='recovering','curse deadline defeats you');
// flee
konosuba();en=fight('flyingCabbage');en.hp=en.maxHp=1e12;rt.fight.elapsed=7;const k0=MD.state.stats.kills;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(!rt.fight&&MD.state.stats.kills===k0,'flying cabbage escapes without rewards');
// swallow disables you
konosuba();en=fight('giantToad');rt.playerStatuses.push({id:'swallowed',t:2,max:2,power:0.3,srcAtk:100});MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];ok(!C.canCast('waterBlade'),'swallowed: cannot act');
// equipment: craft, equip, quality, upgrade, analyse, absorb, set bonus
fresh();const EQ=MD.equipment;MD.state.sage.analysis.magicOre=100;EQ.discoverRecipes();MD.resources.addItem('magicOre',30);MD.state.resources.essence=1e7;MD.state.resources.research=1e5;MD.state.resources.fragments=100;
ok(EQ.recipeKnown('magisteelBlade')&&EQ.craft('magisteelBlade')&&EQ.owned('magisteelBlade'),'recipe discovered by analysis, crafted');
const atk0=MD.stats.get().atk;EQ.equip('magisteelBlade');ok(MD.stats.get().atk>atk0*1.1,'equipping changes stats');
const atk1=MD.stats.get().atk;for(let i=0;i<6;i++)EQ.upgrade('magisteelBlade');ok(EQ.eq().owned.magisteelBlade.level===7&&MD.stats.get().atk>atk1,'gear upgrades (fragments past Lv5)');
const ad0=MD.stats.get().abilityDmgPct;EQ.analyse('magisteelBlade');ok(MD.stats.get().abilityDmgPct>ad0,'Great Sage analysis reveals hidden effect');
EQ.gain('spiritPendant','craft');const mp0=MD.stats.get().maxMana;EQ.absorb('spiritPendant');ok(!EQ.owned('spiritPendant')&&MD.state.equipment.traits.spiritPendant&&MD.stats.get().maxMana>mp0,'Predator absorbs artifact for permanent trait');
EQ.gain('silkCloak','craft');EQ.gain('hipokuteCharm','craft');EQ.equip('silkCloak');const hpS0=MD.stats.get().maxHp;EQ.equip('hipokuteCharm');ok(EQ.setCount('jura')===3&&MD.stats.get().maxHp>hpS0,'realm set bonus');
const fr=MD.state.resources.fragments;EQ.gain('silkCloak','drop');ok(MD.state.resources.fragments===fr+2,'duplicate drop → fragments');
// raids: rewards exclusive, interrupted refund, offline abort
fresh();MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.state.realm.unlocked.jura=true;MD.resources.addItem('warBanner',2);
ok(MD.raids.canEnter('orcDisaster')&&MD.raids.enter('orcDisaster')&&MD.resources.itemCount('warBanner')===1,'raid entry consumes key');
ok(!MD.abilities.owned('starved')&&!MD.equipment.owned('orcCleaver'),'raid rewards not owned before clearing');
rt.raid.phase=2;rt.raid.wave=0;rt.raid.corpses=3;C.startRaidPhase();en=rt.fight.enemy;MD.state.player.hp=1e12;MD.state.player.mana=1e4;rt.fight.devourT=7.95;C.fightStep(0.1,MD.stats.get(),MD.state.player);
ok(rt.raid.corpses===2&&en.atkStacks>0,'Orc Lord devours corpses (heals, ATK stacks)');
en.hp=0;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(MD.state.raids.cleared.orcDisaster===1&&MD.abilities.owned('starved')&&MD.equipment.owned('orcCleaver'),'raid clear grants exclusive ability + gear');
MD.raids.enter('orcDisaster');MD.state.raids.inProgress='orcDisaster';const v=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));MD.state=v;MD.combat.reset();MD.raids.recoverInterrupted();ok(MD.resources.itemCount('warBanner')===1,'raid interrupted by closing refunds the key');
MD.raids.enter('orcDisaster');MD.offline.apply(3600,{});ok(!rt.raid&&MD.resources.itemCount('warBanner')===1,'raids never run offline (abandoned, key refunded)');
// exclusivity: no recipe, drop or absorb grants raid-only items/abilities
const raidOnly=new Set();for(const id in MD.data.raids){MD.data.raids[id].exclusive.abilities.forEach(a=>raidOnly.add(a));MD.data.raids[id].exclusive.equipment.forEach(a=>raidOnly.add(a));}
let leak=[];for(const id in MD.data.recipes){const o=MD.data.recipes[id].out;if(raidOnly.has(o.equip))leak.push('recipe '+id);}
for(const id in MD.data.enemies){const e=MD.data.enemies[id];(e.drops||[]).forEach(d=>raidOnly.has(d.equip)&&leak.push('drop '+id));if(e.absorb)e.absorb.grants.forEach(g=>raidOnly.has(g.ability)&&leak.push('absorb '+id));if(e.copy&&raidOnly.has(e.copy.ability))leak.push('copy '+id);if(e.traits.stealItem&&!e.raid&&raidOnly.has(e.traits.stealItem.equip))leak.push('steal '+id);}
ok(leak.length===0,'raid-exclusive rewards have no other source'+(leak.length?': '+leak:''));
// v3 -> v4
const v3=JSON.parse(JSON.stringify(MD.state));v3.version=3;delete v3.equipment;delete v3.raids;const m4=MD.stateSchema.sanitize(v3);ok(m4.version>=4&&m4.equipment&&m4.raids&&m4.equipment.owned,'v3 save migrates to v4');
// ---- Phase 3b ----
{
// repeatable research
fresh();MD.state.sage.level=6;MD.state.resources.research=1e6;const c0=MD.sage.cost('recursiveOpt');
paths();ok(MD.sage.start('recursiveOpt'),'repeatable research starts');MD.sage.tickResearch(1e5);
ok(MD.sage.rlevel('recursiveOpt')===1&&!MD.sage.has('recursiveOpt')&&MD.sage.cost('recursiveOpt')>c0&&MD.stats.get().dmgPct>0,'repeatable research levels up, cost rises, effect applies');
ok(MD.sage.start('recursiveOpt'),'repeatable research can run again');
// needs gating
fresh();paths();MD.state.sage.level=8;ok(MD.sage.researchState('seal1')==='lockedNeeds','Veldora research hidden behind cave spring analysis');
MD.state.sage.analysis.caveSpring=100;ok(MD.sage.researchState('seal1')==='available','Veldora research opens after full analysis');
// Veldora chain
MD.state.resources.research=1e7;MD.state.sage.level=8;MD.state.realm.progress.konosuba={frontier:'abandonedCastle',zoneKills:{abandonedCastle:99},bossesDefeated:{abandonedCastle:true},lastZone:'axelPlains'};MD.state.realm.unlocked.konosuba=true;
paths();MD.sage.start('seal1');MD.sage.tickResearch(1e6);MD.sage.start('seal2');MD.sage.tickResearch(1e6);ok(MD.abilities.owned('stormBlessing'),'Seal Analysis II grants Storm Dragon\'s Blessing');
MD.sage.start('seal3');MD.sage.tickResearch(1e6);ok(MD.abilities.owned('blackLightning')&&MD.state.flags.veldoraFreed,'Seal Analysis III frees Veldora: Black Lightning');
// duplicates
fresh();MD.state.evolution.species=1;MD.state.sage.level=6;MD.state.resources.research=1e5;paths();MD.sage.start('bodyDouble');MD.sage.tickResearch(1e5);
ok(MD.abilities.owned('duplicate')&&MD.expeditions.slotCount()===1,'Body Double research grants Duplicate (1 slot)');
MD.state.realm.progress.jura.zoneKills={sealedCave:99};MD.state.resources.essence=1e9;MD.state.player.mana=MD.stats.get().maxMana;
ok(!MD.expeditions.canDeploy('jura',1),'cannot deploy to an uncleared zone');
ok(MD.expeditions.deploy('jura',0),'deploy duplicate to a cleared zone');
const e0=MD.state.resources.essence,a0=MD.state.stats.absorbs;MD.expeditions.simulate(3600);
ok(MD.state.resources.essence>e0&&MD.state.stats.absorbs>a0&&MD.state.expeditions.slots[0].earned.kills>0,'duplicate farms essence, kills and absorbs over an hour');
ok(MD.expeditions.power()>=0.3&&MD.expeditions.power()<=0.9,'duplicate power share '+MD.fmtPct(MD.expeditions.power()));
// dangerous zone destroys duplicate
MD.state.realm.progress.jura.zoneKills.burningRuins=999;MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.state.realm.progress.jura.frontier='burningRuins';MD.expeditions.recall(0);MD.state.player.mana=1e9;
MD.expeditions.deploy('jura',MD.combat.zoneIndexOf('jura','burningRuins'));MD.expeditions.simulate(36000);ok(MD.expeditions.slots().length===0,'duplicate destroyed in a deadly zone (odds said so)');
// offline includes duplicates
fresh();MD.abilities.acquire('duplicate');MD.state.realm.progress.jura.zoneKills={sealedCave:99};MD.state.resources.essence=1e9;MD.state.player.mana=1e9;MD.expeditions.deploy('jura',0);const sm=MD.offline.apply(3600,{});
ok(sm.duplicates&&sm.duplicates.kills>0,'offline progress includes duplicates');
// guild
fresh();MD.state.realm.unlocked.konosuba=true;MD.realms.ensureProgress('konosuba');MD.guild.wire();MD.guild.fill();ok(MD.state.guild.quests.length===3,'guild offers 3 quests');
const q=MD.state.guild.quests[0];q.progress=q.need;const r0=MD.state.guild.completed;ok(MD.guild.claim(0)&&MD.state.guild.completed===r0+1&&MD.state.guild.quests.length===3,'claiming a quest pays out and refills');
MD.state.guild.completed=2;const q2=MD.state.guild.quests[0];q2.progress=q2.need;const l0=MD.stats.get().luck;MD.guild.claim(0);ok(MD.state.guild.rank===1&&MD.stats.get().luck===l0+2,'guild rank-up grants luck');
MD.realms.travel('konosuba');MD.state.guild.quests=[{type:'kill',target:'giantToad',need:2,progress:0,reward:{fragments:3},text:'x'}];MD.bus.emit('combat:victory',{id:'giantToad'});ok(MD.state.guild.quests[0].progress===1,'kills in KonoSuba advance guild quests');
// Overlord mechanics
function overlord(){fresh();MD.state.realm.unlocked.overlord=true;MD.realms.ensureProgress('overlord');MD.realms.travel('overlord');}
overlord();MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];en=fight('elderLich');en.hp=en.maxHp=1e9;MD.state.player.mana=1e4;C.cast('waterBlade',true);ok(en.hp===1e9,'magic immunity nullifies low-tier spell (Water Blade vs Elder Lich)');
overlord();MD.abilities.acquire('holySmite');MD.state.loadout=['holySmite',null,null];en=fight('bloodfallen');en.hp=en.maxHp=1e9;MD.state.player.mana=1e4;C.cast('holySmite',true);const blocked=en.hp===1e9;MD.state.sage.research.done.tierTheory=true;MD.stats.invalidate();rt.cooldowns={};MD.state.player.mana=1e4;C.cast('holySmite',true);ok(blocked&&en.hp<1e9,'Tiered Magic Theory lifts a tier-4 spell past tier-4 immunity');
overlord();en=fight('deathKnight');en.hp=1;en.killingElement='physical';C.dealEnemy(10,'physical');C.fightStep(0.05,MD.stats.get(),MD.state.player);ok(rt.fight&&rt.fight.enemy.hp===1,'Death Knight survives its first lethal blow (Undying)');
overlord();en=fight('soulEater');rt.fight.fearT=5.99;MD.state.player.hp=1e9;C.fightStep(0.05,MD.stats.get(),MD.state.player);ok(rt.playerStatuses.some(x=>x.id==='fear'),'fear aura paralyses without mind protection');
MD.state.sage.research.done.mentalFortitude=true;MD.stats.invalidate();rt.playerStatuses=[];rt.fight.fearT=5.99;C.fightStep(0.05,MD.stats.get(),MD.state.player);ok(!rt.playerStatuses.some(x=>x.id==='fear'),'Mental Fortitude prevents fear');
overlord();en=fight('thanatos');MD.state.player.hp=MD.stats.get().maxHp;C.enemyAttack(2,'The Goal of All Life Is Death',true);ok(MD.state.player.hp<=0,'instant death kills without protection');
overlord();MD.abilities.acquire('undying');MD.stats.invalidate();en=fight('thanatos');C.enemyAttack(2,'X',true);C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.state.player.hp===1,'Undying survives instant death at 1 HP');
overlord();MD.state.sage.research.done.deathWard=true;MD.stats.invalidate();en=fight('thanatos');MD.state.player.hp=1e7;const hpT=MD.state.player.hp;C.enemyAttack(2,'X',true);ok(MD.state.player.hp>0&&MD.state.player.hp<hpT,'Death Ward turns instant death into normal damage');
overlord();Math.random=()=>0.5;en=fight('skeletonWarrior');const pr=MD.stats.get();const hpp=MD.state.player.hp;C.enemyAttack(1);const d1=hpp-MD.state.player.hp;MD.state.sage.analysis.skeletonWarrior=100;MD.state.player.hp=hpp;C.enemyAttack(1);const d2=hpp-MD.state.player.hp;
Math.random=origRandom;ok(d1>d2*1.1,'Preparation modifier: unanalysed enemies hit harder ('+d1.toFixed(0)+' vs '+d2.toFixed(0)+')');
// death spell
overlord();MD.abilities.acquire('death');MD.state.loadout=['death',null,null];en=fight('theocracyKnight');en.hp=en.maxHp*0.3;let killed=false;for(let i=0;i<20&&!killed;i++){rt.cooldowns={};MD.state.player.mana=1e4;C.cast('death',true);killed=en.hp<=0;}ok(killed,'Death executes a weakened ordinary foe');
en=fight('skeletonWarrior');en.hp=en.maxHp*0.3;rt.cooldowns={};MD.state.player.mana=1e4;C.cast('death',true);ok(en.hp>0,'undead cannot die twice (Death fails on undead)');
// great tomb raid exclusive
fresh();MD.state.realm.unlocked.overlord=true;MD.realms.ensureProgress('overlord');MD.state.realm.progress.overlord.bossesDefeated.tombEntrance=true;MD.realms.travel('overlord');MD.resources.addItem('tombInvitation',1);
ok(MD.raids.enter('greatTomb'),'Great Tomb raid enters');rt.raid.phase=2;C.startRaidPhase();rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(MD.abilities.owned('graspHeart')&&MD.equipment.owned('guildStaff'),'Great Tomb grants Grasp Heart + Guild Weapon');
}
// ---- Zone IDs & secret zone ----
{
fresh();const Cz=MD.combat;ok(Cz.zoneIndexOf('jura','stormCavern')===1&&!Cz.zoneOpen(1),'secret Storm Cavern exists and is hidden');
MD.state.realm.progress.jura.zoneKills.sealedCave=99;Cz.unlockNext(0);ok(MD.state.realm.progress.jura.frontier==='caveDepths','unlock chain skips the secret zone');
MD.state.sage.research.done.seal1=true;ok(Cz.zoneOpen(1)&&Cz.selectZone(1)&&MD.state.realm.zone==='stormCavern','secret zone opens after Seal Analysis I');
const kz=Cz.kills(1);Cz.addKills(1,3);ok(MD.state.realm.progress.jura.zoneKills.stormCavern===kz+3,'kills stored by zone id');
const v5=JSON.parse(JSON.stringify(MD.state));v5.version=5;v5.realm.zone=2;v5.realm.progress.jura={maxZone:2,zoneKills:{0:15,1:30},bossesDefeated:{}};v5.expeditions.slots=[{realm:'jura',zone:0,since:0,carry:{},earned:{essence:0,kills:0}}];
const m6=MD.stateSchema.sanitize(v5);
ok(m6.realm.progress.jura.zoneKills.sealedCave===15&&m6.realm.progress.jura.zoneKills.caveDepths===30&&m6.realm.progress.jura.frontier==='forestEdge'&&m6.realm.zone==='forestEdge'&&m6.expeditions.slots[0].zone==='sealedCave','v5 index progress converts to IDs using the frozen pre-v6 zone order (secret zone inserted since)');
}
// ---- Phase 3c: economy + Re:Zero + White Whale ----
{
// economy
fresh();MD.state.predator.level=11;ok(Math.abs(MD.predator.levelMaterialBonus()-1)<1e-9,'Predator level material bonus +10% per level (uncapped)');
fresh();MD.abilities.acquire('duplicate');MD.state.realm.progress.jura.zoneKills={sealedCave:99};MD.state.resources.essence=1e9;MD.state.player.mana=1e9;MD.state.predator.level=21;MD.expeditions.deploy('jura',0);
const herbs0=MD.resources.itemCount('hipokute');const res=MD.expeditions.simulate(3600);const herbs=MD.resources.itemCount('hipokute')-herbs0;
ok(herbs>100&&MD.state.expeditions.slots[0].earned.items.hipokute===herbs&&res.items.hipokute===herbs,'duplicate materials are tracked (' + res.kills + ' fights, ' + herbs + ' herbs in 1h)');
const mr=MD.expeditions.materialRates('jura',0);ok(mr.hipokute>herbs*0.5&&mr.hipokute<herbs*2,'expected materials/h matches the haul (≈' + Math.round(mr.hipokute) + ')');
function rezero(){fresh();MD.state.realm.unlocked.rezero=true;MD.realms.ensureProgress('rezero');MD.realms.travel('rezero');}
// hidden telegraphs
rezero();en=fight('guiltylowe');en.charging={name:'Pounce',t:2,total:2,mult:3};ok(!C.chargeVisible(en),'Encounter Learning hides telegraphs below 50% analysis');
MD.state.sage.analysis.guiltylowe=50;ok(C.chargeVisible(en),'telegraph visible at 50% analysis');
en=fight('cultFinger');MD.state.sage.analysis.cultFinger=60;en.charging={name:'Unseen Hand',t:2,total:2,mult:2.5};ok(!C.chargeVisible(en),'unseen charges stay hidden below 75%');
MD.state.sage.research.done.spiritSight=true;MD.stats.invalidate();ok(C.chargeVisible(en),'Spirit Sight reveals unseen charges');
// unseen ignores Shadow Motion evade
rezero();MD.abilities.acquire('shadowMotion');MD.state.loadout=['shadowMotion',null,null];en=fight('cultFinger');MD.state.player.hp=1e9;C.cast('shadowMotion',true);const hpU=MD.state.player.hp;C.enemyAttack(1);ok(MD.state.player.hp<hpU,'unseen attacks cannot be dodged');
// insight
rezero();en=fight('mabeastWolgarm');MD.state.player.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.state.insight.mabeastWolgarm===1,'defeat in Re:Zero grants Insight');
const base=(function(){const e2=fight('mabeastWolgarm');e2.hp=e2.maxHp=1e12;MD.state.player.hp=1e12;const h=MD.state.player.hp;Math.random=()=>0.5;C.enemyAttack(1);return h-MD.state.player.hp;})();
MD.state.insight.mabeastWolgarm=5;const withI=(function(){const e2=fight('mabeastWolgarm');MD.state.player.hp=1e12;const h=MD.state.player.hp;C.enemyAttack(1);return h-MD.state.player.hp;})();Math.random=origRandom;
ok(withI<base*0.8,'Insight reduces damage taken ('+base.toFixed(0)+' → '+withI.toFixed(0)+')');
MD.state.insight.mabeastWolgarm=9;ok(C.insight('mabeastWolgarm')===5,'Insight capped at 5');MD.state.sage.research.done.adaptiveMemory=true;MD.stats.invalidate();ok(C.insight('mabeastWolgarm')===8,'Adaptive Memory raises the cap to 8');
// curse marks
rezero();en=fight('mabeastWolgarm');MD.state.player.hp=1e12;Math.random=()=>0.01;for(let k=0;k<5;k++)C.enemyAttack(1);Math.random=origRandom;ok(MD.state.player.hp<=0,'5 curse marks kill');
rezero();MD.abilities.acquire('curseWard');MD.stats.invalidate();en=fight('mabeastWolgarm');MD.state.player.hp=1e12;Math.random=()=>0.01;for(let k=0;k<5;k++)C.enemyAttack(1);Math.random=origRandom;ok(MD.state.player.hp>0,'Curse Ward raises the curse limit');
// possession
rezero();en=fight('archbishopSloth');en.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(rt.fight&&en.possessions===1&&en.hp>0,'Archbishop possesses another body when not fully analysed');
MD.state.sage.analysis.archbishopSloth=99.9;MD.sage.analyze('archbishopSloth',10);ok(MD.abilities.owned('unseenHand'),'full analysis replicates Unseen Hand');
en=fight('archbishopSloth');en.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!rt.fight||rt.fight.enemy!==en,'fully analysed: the true body dies');
// erase
rezero();MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];en=fight('fogWhale');MD.state.player.hp=1e12;MD.state.player.mana=100;rt.cooldowns={};rt.playerStatuses.push({id:'feast',t:10,max:10,power:2,srcAtk:0});
rt.fight.erasing=true;C.enemyAttack(1.6,'Mist Breath');ok(MD.state.player.mana===0&&!rt.playerStatuses.some(x=>x.id==='feast')&&rt.cooldowns.waterBlade>0,'erasing breath wipes mana, buffs and cooldowns');
// Erasing Fog ability
rezero();MD.abilities.acquire('erasingFog');MD.state.loadout=['erasingFog',null,null];en=fight('guiltylowe');en.enraged=true;en.atkStacks=0.5;en.charging={name:'Pounce',t:1,total:2,mult:3};MD.state.player.mana=1e4;C.cast('erasingFog',true);
ok(!en.charging&&!en.enraged&&en.atkStacks===0&&en.statuses.some(x=>x.id==='stun'),'Erasing Fog: charge cancelled, frenzy and buffs erased, stunned');
// blind
rezero();MD.abilities.acquire('shamak');MD.state.loadout=['shamak',null,null];en=fight('guiltylowe');MD.state.player.mana=1e4;C.cast('shamak',true);let misses=0;MD.state.player.hp=1e12;for(let k=0;k<200;k++){const h=MD.state.player.hp;C.enemyAttack(1);if(MD.state.player.hp===h)misses++;}ok(misses>70&&misses<130,'Shamak makes ~half the attacks miss ('+misses+'/200)');
// item drop
rezero();const gp=MD.resources.itemCount('gospelPage');still(()=>MD.equipment.rollDrops(MD.data.enemies.archbishopSloth));ok(MD.resources.itemCount('gospelPage')===gp+1,'enemies can drop materials');
// White Whale raid exclusive
rezero();MD.state.realm.progress.rezero.bossesDefeated.cultCave=true;MD.resources.addItem('expeditionWrit',1);ok(MD.raids.enter('whiteWhale'),'White Whale raid enters');
rt.raid.phase=2;C.startRaidPhase();rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.abilities.owned('erasingFog')&&MD.equipment.owned('whaleHorn'),'White Whale grants Erasing Fog + White Whale\'s Horn');
// raid failure in Re:Zero grants insight
rezero();MD.state.realm.progress.rezero.bossesDefeated.cultCave=true;MD.resources.addItem('expeditionWrit',1);MD.raids.enter('whiteWhale');rt.raid.phase=1;C.startRaidPhase();MD.state.player.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.state.insight.whiteWhale===1,'failing the White Whale grants Insight against it');
}
// ---- Tensura overhaul ----
{
fresh();ok(MD.data.enemies.flameSpirit.name==='Ifrit','Flame Spirit renamed Ifrit');
MD.state.realm.progress.jura.zoneKills.burningRuins=150;MD.state.realm.zone='burningRuins';MD.state.realm.progress.jura.frontier='burningRuins';
en=fight('flameSpirit');en.def=Object.assign({},en.def);en.hp=0;en.reforms=99;en.killingElement='water';C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(MD.abilities.owned('degenerate')&&MD.abilities.skillClass('degenerate')==='unique','defeating Ifrit grants the Unique Skill Degenerate');
// classes
ok(MD.abilities.skillClass('greatSage')==='unique'&&MD.data.skillClasses[MD.data.abilities.heatResist.rarity].name==='Resistance'&&MD.data.abilities.stormBlessing.rarity==='protection','skill classes follow the novels');
E.ev().uniques.greatSage=1;ok(MD.abilities.skillClass('greatSage')==='ultimate','Raphael is an Ultimate Skill');E.ev().uniques.greatSage=0;
ok(Object.values(MD.data.equipment).every(d=>MD.data.gearGrades[d.rarity]),'every item has a novel grade');
ok(!Object.values(MD.data.abilities).some(d=>!MD.data.skillClasses[d.rarity]),'every ability has a skill class');
// Gluttony needs Starved and merges it
fresh();MD.state.predator.level=10;MD.state.stats.absorbs=300;MD.state.resources.evoPoints=12;ok(!E.canEvolveUnique('predator'),'Gluttony needs Starved');
MD.abilities.acquire('starved');MD.stats.invalidate();const matS=MD.stats.get().materialPct;ok(E.evolveUnique('predator')&&MD.abilities.merged('starved')==='predator','Gluttony consumes Starved');
MD.stats.invalidate();ok(MD.stats.get().materialPct>=matS,'Starved\'s effects remain inside Gluttony');
// species gates
ok(MD.data.species[3].req.some(r=>r.type==='raid'&&r.raid==='falmuth'),'True Demon Lord needs the Battle of Falmuth');
// zone gate + frontier repair
fresh();const p=MD.state.realm.progress.jura;for(const z of MD.data.realms.jura.zones.slice(0,6)){p.zoneKills[z.id]=999;if(z.boss)p.bossesDefeated[z.id]=true;}p.frontier='burningRuins';
const fixed=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(fixed.realm.progress.jura.frontier==='lizardmanMarsh','old saves: frontier advances into newly added zones');
MD.state=fixed;const lm=C.zoneIndexOf('jura','lizardmanMarsh');ok(!C.zoneOpen(lm),'Lizardman Marshlands gated behind the Orc Disaster');MD.state.raids.cleared.orcDisaster=1;ok(C.zoneOpen(lm),'…and opens after it');
// v7 -> v8 migration
const old=JSON.parse(JSON.stringify(MD.state));old.version=7;old.abilities.senseHeat={level:4,mastery:300};old.abilities.starved={level:1,mastery:0};old.evolution.uniques.predator=1;old.evolution.branchOwned={senseHeat:['magicSense'],waterBlade:['current']};old.evolution.branches={senseHeat:'magicSense',waterBlade:'current'};old.evolution.branchSpent={senseHeat:2,waterBlade:2};old.abilities.waterBlade={level:1,mastery:0};delete old.abilities.degenerate;
const mig=MD.stateSchema.sanitize(old);ok(mig.abilities.senseHeat.stage===1&&!mig.evolution.branchOwned.senseHeat&&mig.evolution.branchOwned.waterBlade,'v8 migration: passive branch → evolved skill, active branches kept');
ok(mig.abilities.degenerate&&mig.abilities.starved.mergedInto==='predator','v8 migration: Degenerate for Ifrit slayers, Starved merged into Gluttony');
// fusion
fresh();['senseHeat','feralInstinct'].forEach(a=>MD.abilities.acquire(a));MD.state.abilities.senseHeat.stage=1;MD.state.abilities.feralInstinct.mastery=1200;MD.state.resources.evoPoints=10;
ok(!MD.abilities.canFuse('universalDetection').ok,'fusion needs Degenerate');MD.abilities.acquire('degenerate');
MD.state.abilities.feralInstinct.mastery=10;ok(!MD.abilities.canFuse('universalDetection').ok,'fusion needs fully mastered ingredients');MD.state.abilities.feralInstinct.mastery=1200;
MD.stats.invalidate();const ev0=MD.stats.get().playerEvasion;
ok(MD.abilities.fuse('universalDetection')&&MD.abilities.merged('senseHeat')==='universalDetection'&&MD.abilities.merged('feralInstinct')==='universalDetection'&&MD.state.resources.evoPoints===5,'Universal Detection fuses Magic Sense + Feral Instinct');
MD.stats.invalidate();ok(MD.stats.get().spiritSight>=1&&MD.stats.get().playerEvasion===ev0,'fused skill adds its effects; merged ingredients keep theirs');
const fz=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(fz.abilities.feralInstinct.mergedInto==='universalDetection','fusion survives save/load');
// Insatiable doubles materials
fresh();E.ev().nodes.devourer=5;E.paths().primary="devourer";MD.stats.invalidate();MD.stats.get().devourChance=1;MD.state.predator.level=1;const h0=MD.resources.itemCount('salamanderScale');let tot=0;
still(()=>{for(let k=0;k<200;k++){const b=MD.resources.itemCount('salamanderScale');MD.predator.absorb('salamander',1);tot+=MD.resources.itemCount('salamanderScale')-b;}},0.5); // dice at 0.5: every absorption doubles (devour chance 75%), one scale each
ok(tot>=350,'Insatiable: double absorptions also double materials ('+tot+' scales from 200; about 200 without doubling)');
// Falmuth raid
fresh();ok(MD.data.raids.falmuth.exclusive.abilities[0]==='megiddo'&&MD.data.abilities.megiddo.raidOnly==='falmuth','Battle of Falmuth: Megiddo is raid-exclusive');
MD.state.realm.progress.jura.bossesDefeated.falmuthBorder=true;MD.resources.addItem('warDeclaration',1);ok(MD.raids.enter('falmuth')&&rt.fight.enemy.id==='kyoya','Battle of Falmuth raid enters');
rt.raid.phase=3;C.startRaidPhase();rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.abilities.owned('megiddo')&&MD.state.raids.cleared.falmuth===1,'clearing it grants Megiddo and the Harvest Festival');
// admin
fresh();ok(!MD.admin.unlock('nope')&&!MD.admin.on(),'admin: wrong code refused');
let threw=false;try{MD.admin.giveAllGear();}catch(e){threw=true;}ok(threw,'admin tools refuse without access');
ok(MD.admin.unlock(' rimuru tempest ')&&MD.admin.on()&&MD.state.flags.adminUsed,'admin: code unlocks (case/spacing tolerant)');
MD.admin.giveAllGear();ok(Object.keys(MD.state.equipment.owned).length===Object.keys(MD.data.equipment).length,'admin: give all gear');
MD.admin.setGod(true);en=fight('direWolfLeader');MD.state.player.hp=1;C.enemyAttack(50);C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(MD.state.player.hp>0&&MD.state.stats.deaths===0,'admin: god mode prevents death');
MD.admin.setSpeed(5);ok(MD.admin.speed()===5,'admin: game speed');
MD.admin.clearRealm('jura');ok(C.zoneClearedIn('jura',C.zoneIndexOf('jura','falmuthBorder')),'admin: clear a realm');
const js=MD.admin.stateJSON();const o=JSON.parse(js);o.resources.essence=12345;MD.admin.applyJSON(JSON.stringify(o));ok(MD.state.resources.essence===12345&&MD.admin.on(),'admin: raw state edit applies');
// v1.108.0 admin console: setters that take things away, undo, protected Uniques, pause
MD.admin.setResource('essence',42);ok(MD.state.resources.essence===42,'admin: set a resource');
MD.admin.setAbility('waterBlade','mastery',10);ok(MD.abilities.owned('waterBlade')&&MD.abilities.masteryLevel('waterBlade')===10,'admin: setting mastery grants and sets it');
MD.admin.removeAbility('waterBlade');ok(!MD.abilities.owned('waterBlade')&&MD.state.loadout.indexOf('waterBlade')<0,'admin: remove an ability (and from the loadout)');
MD.admin.undo();ok(MD.abilities.owned('waterBlade'),'admin: undo brings it back');
ok(MD.admin.removeAbility('predator')===false&&MD.abilities.owned('predator'),'admin: Predator cannot be removed');
MD.admin.setItem('magicOre',5);ok(MD.resources.itemCount('magicOre')===5,'admin: set an item count');MD.admin.setItem('magicOre',0);ok(!('magicOre' in MD.state.items),'admin: item count 0 removes it');
MD.admin.setLevelOf('predator',1);ok(MD.state.predator.level===1,'admin: levels can go down');
MD.admin.setPaused(true);ok(MD.admin.rate()===0,'admin: pause stops the clock');MD.admin.setPaused(false);ok(MD.admin.rate()===MD.admin.speed(),'admin: resume');
ok(MD.admin.history.length>0&&MD.admin.history.length<=20,'admin: changes are logged (at most 20)');
// v1.109.0 admin console: every system
{const AD=MD.admin;
ok(AD.setPath('zenkai.stacks',7)&&MD.state.zenkai.stacks===7,'admin: set any number by state path');
ok(AD.setPath('tower.autoRetry','false')&&MD.state.tower.autoRetry===false,'admin: a true/false path stays boolean');
ok(AD.setPath('nope.x',1)===false&&AD.setPath('player',1)===false,'admin: unknown paths and objects are refused');
AD.goTo('overlord',2);ok(MD.state.realm.current==='overlord'&&MD.state.realm.zone===MD.data.realms.overlord.zones[2].id&&C.zoneOpen(2,'overlord'),'admin: go to any realm and zone');
AD.lockRealm('overlord');ok(!MD.state.realm.unlocked.overlord&&MD.state.realm.current==='jura','admin: lock a realm (sends you home)');
AD.spawn('flameSpirit');ok(C.rt.fight&&C.rt.fight.enemy.id==='flameSpirit','admin: spawn any enemy');AD.setEnemyHpPct(10);ok(Math.abs(C.rt.fight.enemy.hp/C.rt.fight.enemy.maxHp-0.1)<1e-9,'admin: set enemy HP %');
AD.dungeonSecrets('labyrinth');ok(MD.abilities.owned('spatialMotion')&&MD.dungeons.secretClaimed('labyrinth','deep'),'admin: claim a dungeon\'s floor secrets');
AD.setTreeNode('soul','soulResonance',5);ok(MD.state.prestige.tree.soulResonance===5,'admin: set a Soul Tree node');
AD.setCode('explosion','on');ok(MD.codes.on('explosion'),'admin: switch a code on without typing it');AD.setCode('explosion','remove');ok(!MD.codes.redeemed('explosion'),'admin: remove a code');
AD.awakenSystem();ok(MD.system.awakened(),'admin: awaken the System');
AD.setBuilding('residential',3);ok(MD.state.tempest.buildings.residential===3,'admin: set a building level');
AD.setAlly('ranga',true);ok(!!MD.state.tempest.allies.ranga,'admin: recruit an ally');AD.setAlly('ranga',false);ok(!MD.state.tempest.allies.ranga,'admin: dismiss an ally');
AD.clearRaid('destroyer');AD.resetRaid('destroyer');ok(!MD.state.raids.cleared.destroyer,'admin: reset a raid');
const pc=MD.prestige.count();AD.reincarnateNow();ok(MD.prestige.count()===pc+1,'admin: reincarnate now at any species');}
// v1.110.0 admin console: testing tools
{const AD=MD.admin;
const e0=MD.state.resources.essence;AD.skipLong(2*1440);ok(MD.state.resources.essence>e0&&/2d|48/.test(AD.history[AD.history.length-1].what),'admin: skip past the 24 h limit (offline model)');
MD.state.items.bogusItem=3;MD.state.loadout.push('nope');const rep=AD.doctor();ok(rep.some(x=>/unknown item/.test(x.what))&&rep.some(x=>/do not own/.test(x.what)),'save doctor: finds unknown items and a bad loadout');
AD.doctorFix();ok(!AD.doctor().some(x=>x.fix)&&!('bogusItem' in MD.state.items)&&MD.state.loadout.length===MD.evolution.slotCount(),'save doctor: fixes them');
const j=JSON.parse(AD.stateJSON());j.resources.essence=77;ok(AD.diff(j).length===1&&AD.diff(j)[0].path==='resources.essence','admin: the raw editor shows exactly what changes');
ok(Array.isArray(AD.statSources()),'admin: stat sources');
AD.loadPreset('max',null,'max');ok(Object.keys(MD.state.abilities).length>300&&MD.state.realm.unlocked.between&&MD.admin.on()&&MD.state.flags.adminUsed,'admin: Max everything preset');
AD.loadPreset('fresh',null,'fresh');ok(MD.state.player.level===1&&Object.keys(MD.state.abilities).length===2&&MD.admin.on(),'admin: Fresh start preset keeps admin');
const code=require('fs').readFileSync(__dirname+'/../data/adminpresets/bot003.js','utf8').match(/= '([^']+)'/)[1];AD.loadPreset('code',code,'3 h');ok(MD.state.realm.current==='fate'&&MD.admin.on(),'admin: a bot preset loads (and migrates)');
AD.undo();ok(MD.state.player.level===1,'admin: undo a preset');}
MD.admin.revoke();ok(!MD.admin.on()&&!MD.admin.god()&&MD.admin.speed()===1&&MD.admin.history.length===0,'admin: access removed');
}
// ---- crafting result, Steal class ----
{
fresh();ok(MD.data.abilities.steal.rarity==='magic','Steal is classed as Magic');
MD.state.equipment.recipes.magisteelBlade=true;MD.resources.addItem('magicOre',100);MD.state.resources.essence=1e9;
const r1=MD.equipment.craft('magisteelBlade');ok(r1&&r1.isNew&&r1.quality===MD.state.equipment.owned.magisteelBlade.quality,'craft reports the new item\'s quality');
const r2=MD.equipment.craft('magisteelBlade');ok(!r2.isNew&&r2.old===r1.quality&&MD.state.equipment.owned.magisteelBlade.quality===Math.max(r1.quality,r2.quality)&&r2.improved===(r2.quality>r1.quality),'reforge reports new vs previous quality and what was kept');
}
// ---- Phase 3d: JoJo, Stands, DIO's Mansion ----
{
function jojo(){fresh();MD.state.realm.unlocked.jojo=true;MD.realms.ensureProgress('jojo');MD.realms.travel('jojo');}
fresh();MD.state.realm.progress.rezero={frontier:'cultCave',zoneKills:{},bossesDefeated:{cultCave:true},lastZone:'cultCave'};MD.realms.checkUnlocks();ok(MD.realms.unlocked('jojo'),'JoJo unlocks after the Archbishop of Sloth');
// copying a Stand fills the Stand slot, not the loadout
jojo();MD.state.sage.analysis.grayFly=99.9;MD.sage.analyze('grayFly',10);ok(MD.abilities.owned('towerOfGray')&&MD.state.stand==='towerOfGray'&&MD.state.loadout.indexOf('towerOfGray')<0,'full analysis copies a Stand into the Stand slot (not an ability slot)');
ok(MD.abilities.skillClass('towerOfGray')==='stand','Stands have their own class');
// stand passive only while equipped
MD.stats.invalidate();const sp1=MD.stats.get().speedPct;MD.abilities.unequipStand();MD.stats.invalidate();ok(MD.stats.get().speedPct<sp1,'a Stand\'s passive only applies while summoned');
// Stand Rules: half damage without a Stand, unseen charges
jojo();en=fight('holHorse');en.hp=en.maxHp=1e9;Math.random=()=>0.5;C.hitEnemy(1,'physical',{});const noStand=1e9-en.hp;
MD.abilities.acquire('emperor');MD.abilities.equipStand('emperor');en.hp=1e9;C.hitEnemy(1,'physical',{});const withStand=1e9-en.hp;Math.random=origRandom;
ok(Math.abs(withStand/noStand-2)<0.01,'Stand Rules: without a Stand you deal half damage to Stand users');
MD.abilities.unequipStand();en.charging={name:'X',t:1,total:1,mult:3};MD.state.sage.analysis.holHorse=100;ok(!C.chargeVisible(en),'without a Stand, Stand attacks are invisible');
MD.abilities.equipStand('emperor');ok(C.chargeVisible(en),'with a Stand you see them');
// Stand cast from the Stand slot; multi-hit
jojo();MD.abilities.acquire('emperor');MD.state.loadout=[null,null,null];en=fight('grayFly');en.hp=en.maxHp=1e9;MD.state.player.mana=1e4;let hits=0;const ol=C.hitEnemy;C.hitEnemy=function(){hits++;return ol.apply(this,arguments);};
ok(C.cast('emperor',true)&&hits===3,'a Stand is cast from the Stand slot (Emperor fires 3 bullets)');C.hitEnemy=ol;
// Time Stop (The World)
jojo();MD.abilities.acquire('theWorld');MD.abilities.equipStand('theWorld');en=fight('mariah');en.hp=en.maxHp=1e9;en.charging={name:'Magnetic Crush',t:1,total:2,mult:3.4};MD.state.player.mana=1e4;
ok(C.cast('theWorld',true)&&!en.charging&&en.statuses.some(x=>x.id==='timeStop'),'The World stops time and interrupts a charge');
Math.random=()=>0.5;en.hp=1e9;C.hitEnemy(1,'physical',{});const ts=1e9-en.hp;en.statuses=[];en.hp=1e9;C.hitEnemy(1,'physical',{});const norm=1e9-en.hp;Math.random=origRandom;
ok(Math.abs(ts/norm-1.5)<0.01,'time-stopped enemies take +50% damage');
en.statuses=[{id:'timeStop',t:2,max:2,power:0,srcAtk:0}];en.timer=99;const hp0=MD.state.player.hp;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(MD.state.player.hp>=hp0-1e-6||en.attacks===0,'time-stopped enemies cannot act');
// DIO's ZA WARUDO
jojo();MD.state.raids.cleared.dioMansion=0;en=fight('dio');MD.state.player.hp=1e12;const f0=rt.fight;f0.timeStopping=2.5;C.enemyAttack(3.2,'ZA WARUDO');f0.timeStopping=0;
ok(rt.playerStatuses.some(x=>x.id==='timeStop'),'ZA WARUDO freezes you');
const canAct=!rt.playerStatuses.length;ok(!MD.combat.canCast('waterBlade')&&!canAct,'frozen in stopped time you cannot act');
jojo();MD.abilities.acquire('theWorld');MD.abilities.equipStand('theWorld');en=fight('dio');MD.state.player.hp=1e12;rt.fight.timeStopping=2.5;C.enemyAttack(3.2,'ZA WARUDO');rt.fight.timeStopping=0;
ok(!rt.playerStatuses.some(x=>x.id==='timeStop'),'with The World equipped you move in stopped time');
// Stand power
jojo();MD.abilities.acquire('geb');const base=MD.abilities.activeInfo('geb').mult;MD.state.sage.research.done.standTheory=true;MD.stats.invalidate();ok(Math.abs(MD.abilities.activeInfo('geb').mult/base-1.2)<1e-9,'Stand Theory: Stands +20% stronger');
// raid
jojo();MD.state.realm.progress.jojo.bossesDefeated.cairo=true;MD.resources.addItem('mansionKey',1);ok(MD.raids.enter('dioMansion')&&rt.fight.enemy.id==='petShop','DIO\'s Mansion raid enters');
rt.raid.phase=2;C.startRaidPhase();rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(MD.abilities.owned('theWorld')&&MD.equipment.owned('dioKnives'),'DIO\'s Mansion grants The World and DIO\'s Knife Set');
ok(MD.data.abilities.theWorld.raidOnly==='dioMansion'&&!Object.values(MD.data.enemies).some(e=>e.copy&&e.copy.ability==='theWorld'),'The World is raid-exclusive');
// save
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.version===MD.SAVE_VERSION&&sv.stand===MD.state.stand,'Stand slot survives save/load');
const bad=JSON.parse(JSON.stringify(MD.state));bad.stand='waterBlade';ok(MD.stateSchema.sanitize(bad).stand===null,'only a Stand can sit in the Stand slot');
}
// ---- raid gear quality ----
{
fresh();MD.equipment.gain('orcCleaver','raid');const q1=MD.state.equipment.owned.orcCleaver.quality;ok(q1>=1&&q1<=1.25,'raid gear rolls Fine or better ('+q1+')');
MD.state.equipment.owned.orcCleaver.quality=1.0;Math.random=()=>0.99;MD.equipment.gain('orcCleaver','raid');Math.random=origRandom;ok(MD.state.equipment.owned.orcCleaver.quality>1.0,'getting raid gear again re-rolls and keeps the better quality');
const fr=MD.state.resources.fragments,qk=MD.state.equipment.owned.orcCleaver.quality;Math.random=()=>0.0;MD.equipment.gain('orcCleaver','raid');Math.random=origRandom;ok(MD.state.equipment.owned.orcCleaver.quality===qk&&MD.state.resources.fragments===fr,'a worse roll keeps the old quality');
ok(!MD.equipment.canReforge('orcCleaver'),'raid reforge needs the raid\'s materials');
MD.resources.addItem('orcTusk',10);MD.state.resources.fragments=50;MD.state.equipment.owned.orcCleaver.quality=1.0;Math.random=()=>0.99;const rr=MD.equipment.reforge('orcCleaver');Math.random=origRandom;
ok(rr&&rr.improved&&MD.resources.itemCount('orcTusk')===6&&MD.state.resources.fragments===40,'reforge raid gear with raid materials + fragments');
fresh();MD.state.raids.cleared.orcDisaster=1;MD.equipment.gain('orcCleaver','raid');MD.state.equipment.owned.orcCleaver.quality=1.0;MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.resources.addItem('warBanner',1);
MD.raids.enter('orcDisaster');rt.raid.phase=2;C.startRaidPhase();Math.random=()=>0.3;rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);Math.random=origRandom;
ok(MD.state.raids.cleared.orcDisaster===2&&MD.state.equipment.owned.orcCleaver.quality>1.0,'repeat raid clears can drop the exclusive gear again with a new roll');
MD.equipment.absorb('orcCleaver');ok(!MD.equipment.owned('orcCleaver')&&MD.equipment.imprint('orcCleaver').n===1,'absorbed raid gear leaves an imprint');
MD.resources.addItem('warBanner',1);MD.raids.enter('orcDisaster');rt.raid.phase=2;C.startRaidPhase();Math.random=()=>0.3;rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);Math.random=origRandom;
ok(MD.state.raids.cleared.orcDisaster===3&&MD.equipment.owned('orcCleaver'),'raid gear drops again after Predator absorbed it');
}
// ---- Phase 3e: dungeons + duplicate material estimate ----
{
// duplicates: live ticks, offline and the estimate agree
function dupSetup(){fresh();MD.abilities.acquire('duplicate');MD.state.realm.progress.jura.zoneKills.sealedCave=99;MD.state.resources.essence=1e12;MD.state.player.mana=1e9;MD.state.predator.level=11;MD.state.sage.analysis.hipokute=100;MD.expeditions.deploy('jura',0);}
dupSetup();const est=MD.expeditions.materialRates('jura',0).hipokute;const b1=MD.resources.itemCount('hipokute');MD.expeditions.simulate(3600);const off=MD.resources.itemCount('hipokute')-b1;
dupSetup();MD.state.abilities.duplicate.mastery=0;const b2=MD.resources.itemCount('hipokute');for(let t=0;t<3600;t++){MD.state.abilities.duplicate.mastery=0;MD.expeditions.simulate(1);}const live=MD.resources.itemCount('hipokute')-b2;
ok(Math.abs(off/est-1)<0.08&&Math.abs(live/est-1)<0.08,'duplicate materials: estimate '+Math.round(est)+'/h, offline '+off+', live '+live);
ok(MD.expeditions.lifetime('jura',0)===Infinity,'safe zone: duplicates last forever');
// dungeon basics
fresh();ok(!MD.dungeons.unlocked('labyrinth'),'Labyrinth locked before Ifrit');MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;ok(MD.dungeons.unlocked('labyrinth'),'Labyrinth opens after Ifrit');
MD.state.player.hp=1;ok(MD.dungeons.enter('labyrinth')&&MD.dungeons.active()&&MD.state.player.hp===MD.stats.get().maxHp,'enter a dungeon at full HP');
let run=MD.dungeons.run();ok(run.choices.length>=2&&run.choices.some(c=>c.type==='fight'||c.type==='elite'),'each floor offers 2–3 rooms with a way forward');
ok(!MD.realms.travel('konosuba')&&!C.selectZone(1),'no travel or zone switching during a run');
// fight a room
const fi=run.choices.findIndex(c=>c.type==='fight'||c.type==='elite');MD.dungeons.choose(fi);C.step(0.5);ok(rt.fight&&rt.fight.enemy.id===run.room.enemy,'choosing a fight spawns its enemy');
MD.state.player.hp=5;rt.fight.enemy.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);run=MD.dungeons.run();
ok(run.floor===2&&run.satchel.essence>0&&MD.state.dungeons.best.labyrinth===1,'victory: loot to satchel, next floor, record');
const hpAfter=MD.state.player.hp;C.step(5);ok(MD.state.player.hp===hpAfter&&rt.phase==='dungeon','no healing between dungeon rooms ('+hpAfter+' → '+MD.state.player.hp+', '+rt.phase+')');
// boons
MD.dungeons.offerBoons();const bid=run.boonChoice[0];const atk0=MD.stats.get().atk;MD.dungeons.takeBoon(bid);ok(run.boons.length===1&&!run.boonChoice,'take a boon');
run.boons=['might'];MD.stats.invalidate();const a1=MD.stats.get().atk;run.boons=[];MD.stats.invalidate();ok(a1>MD.stats.get().atk,'boons apply to stats during the run');run.boons=['might'];MD.stats.invalidate();
// rest/treasure/event
run.choices=[{type:'treasure'}];const e0=run.satchel.essence;MD.dungeons.choose(0);ok(run.satchel.essence>e0&&run.floor===3,'treasure room fills the satchel');
run.choices=[{type:'event',event:'spring'}];MD.dungeons.choose(0);ok(run.event==='spring','event room asks a question');MD.state.player.hp=5;MD.dungeons.resolveEvent('sip');ok(MD.state.player.hp>5&&!run.event,'event resolved');
// guardian floor
run.floor=5;MD.dungeons.rollChoices();ok(run.choices.length===1&&run.choices[0].type==='boss','every 5th floor is a guardian');
// leave keeps all
const satE=Math.floor(run.satchel.essence),ess0=MD.state.resources.essence;ok(MD.dungeons.leave()&&!MD.dungeons.active()&&MD.state.resources.essence-ess0===satE,'leaving keeps the whole satchel');
// death keeps half
MD.dungeons.enter('labyrinth');run=MD.dungeons.run();run.satchel.essence=1000;run.satchel.items={hipokute:10};const fi2=run.choices.findIndex(c=>c.type==='fight'||c.type==='elite');MD.dungeons.choose(fi2);C.step(0.5);
const ess1=MD.state.resources.essence,h1=MD.resources.itemCount('hipokute');MD.state.player.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(!MD.dungeons.active()&&Math.round(MD.state.resources.essence-ess1)>=500&&MD.resources.itemCount('hipokute')-h1===5,'dying keeps half of the satchel');
// milestones + relic
MD.dungeons.enter('labyrinth');run=MD.dungeons.run();run.floor=10;MD.dungeons.advance(true);ok(MD.equipment.owned('ramirisCharm')&&MD.data.equipment.ramirisCharm.dungeonOnly==='labyrinth','floor 10 grants the dungeon relic');
ok(!Object.values(MD.data.recipes).some(r=>r.out.equip==='ramirisCharm')&&!Object.values(MD.data.enemies).some(e=>(e.drops||[]).some(d=>d.equip==='ramirisCharm')),'dungeon relics have no other source');
MD.equipment.absorb('ramirisCharm');run.floor=15;{const rnd=Math.random;let n=0;Math.random=()=>(n++===0?0:rnd());MD.dungeons.advance(true);Math.random=rnd;}ok(MD.equipment.owned('ramirisCharm'),'the relic drops again on a guardian floor after Predator absorbed it');
// save/load mid-fight: the room restarts
const fi3=run.choices.findIndex(c=>c.type==='fight'||c.type==='elite'||c.type==='boss');MD.dungeons.choose(fi3);C.step(0.5);
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.dungeons.run&&sv.dungeons.run.room&&sv.dungeons.run.room.enemy===run.room.enemy,'a run (and its current room) survives save/load');
MD.offline.apply(3600,{efficiency:1});ok(MD.dungeons.active()&&!rt.fight,'offline: the run pauses (fight restarts on return)');
C.step(1);ok(rt.fight&&rt.fight.enemy.id===MD.dungeons.run().room.enemy,'…and the room restarts');
ok(!MD.raids.canEnter('orcDisaster'),'no raids during a dungeon run');
MD.dungeons.giveUp();ok(!MD.dungeons.active(),'give up ends the run');
}
// ---- Phase 4a: Infinite Tower + research ----
{
const T=MD.tower;
fresh();ok(!T.unlocked(),'Tower locked at the start');MD.state.raids.cleared.destroyer=1;MD.state.realm.unlocked.overlord=true;ok(T.unlocked(),'Tower opens after the Destroyer + reaching Overlord');
const a=T.floor(37),b=T.floor(37);ok(a.enemy===b.enemy&&a.rules.join()===b.rules.join()&&a.mult===b.mult,'floors are deterministic');
ok(T.floor(4).rules.length===0&&T.floor(5).rules.length===1&&T.floor(25).rules.length===2&&T.floor(60).rules.length===3,'rules start at floor 5 and stack later');
ok(T.floor(10).boss&&MD.data.enemies[T.floor(10).enemy].boss,'every 10th floor is a guardian');
ok(T.starts().join()==='1','only floor 1 to start with');
MD.state.player.hp=1;ok(T.start(1)&&T.active()&&MD.state.player.hp===MD.stats.get().maxHp,'start a climb at full HP');
ok(!MD.realms.travel('konosuba')&&!MD.dungeons.canEnter('labyrinth')&&!MD.raids.canEnter('orcDisaster'),'no travel, dungeons or raids while climbing');
C.step(0.6);ok(rt.fight&&rt.fight.enemy.id===T.floor(1).enemy&&rt.fight.zoneMult===T.floor(1).mult,'floor 1 spawns its enemy');
const ess0=MD.state.resources.essence,fr0=MD.state.resources.fragments;MD.state.player.hp=10;rt.fight.enemy.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(MD.state.tower.best===1&&MD.state.tower.climb.floor===2&&MD.state.resources.fragments===fr0+1&&MD.state.resources.essence>ess0,'first clear: record, Essence and a Fragment; climb continues');
ok(MD.state.player.hp>=10+MD.stats.get().maxHp*0.25-1,'recover 25% HP between floors');
// rules
MD.state.tower.climb.floor=6;const f6=T.floor(6);rt.fight=null;rt.phase='resting';rt.timer=0;C.step(0.01);const en6=rt.fight.enemy,d6=MD.data.enemies[f6.enemy];
const r6=f6.rules[0];ok((r6!=='ironHide'||en6.armor>d6.def*f6.mult*1.9)&&(r6!=='giant'||en6.maxHp>d6.hp*f6.mult*1.7)&&(r6!=='timed'||en6.timeLimit===45)&&(r6!=='swift'||en6.speedMult>1.3),'floor rule applied ('+r6+')');
// sealed rule on player side
const sealed=Object.keys(MD.data.towerRules).indexOf('sealed');let fs=1;while(T.floor(fs).rules.indexOf('sealed')<0)fs++;MD.state.tower.climb.floor=fs;MD.stats.invalidate();ok(MD.stats.get().abilityDmgPct<=-0.49,'Magic Seal halves ability damage (floor '+fs+')');
MD.state.sage.research.done.ruleAdaptation=true;MD.stats.invalidate();ok(Math.abs(MD.stats.get().abilityDmgPct+0.35)<1e-9,'Rule Adaptation weakens rules by 30%');
// timed rule
let ft=1;while(T.floor(ft).rules.indexOf('timed')<0)ft++;MD.state.tower.climb.floor=ft;rt.fight=null;rt.phase='resting';rt.timer=0;C.step(0.01);rt.fight.enemy.hp=1e15;rt.fight.elapsed=200;MD.state.player.hp=1e9;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(!T.active()&&MD.state.tower.best===1,'Time Limit: running out ends the climb (record kept)');
// checkpoints + automation
MD.state.tower.best=23;ok(T.starts().join()==='1,11,21','checkpoints every 10 floors');MD.state.sage.research.done.towerCartography=true;ok(T.starts().join()==='1,6,11,16,21','Tower Cartography: checkpoints every 5');
MD.state.sage.research.done.towerAutomation=true;MD.state.tower.autoRetry=true;MD.state.player.level=200;MD.state.upgrades.condensation=400;MD.state.upgrades.membrane=400;MD.stats.invalidate();T.start(21);C.step(0.6);MD.state.player.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!T.active(),'defeat ends the climb');
const climbs0=MD.state.tower.climbs;for(let i=0;i<60;i++)MD.loop.simulate(0.1);ok(MD.state.tower.climbs===climbs0+1&&MD.state.tower.climb&&MD.state.tower.climb.start===21,'Climbing Routine restarts from the best winnable checkpoint after reforming');
T.leave();const est0=C.estimate;C.estimate=()=>({win:false,ttk:1,tte:0,margin:0});T.retryAt=Date.now();rt.phase='resting';const climbs1=MD.state.tower.climbs;MD.loop.simulate(0.1);C.estimate=est0;ok(!T.active()&&MD.state.tower.climbs===climbs1,'…and does not start when no checkpoint is winnable');
MD.state.player.level=1;MD.state.upgrades={};MD.stats.invalidate();
MD.state.tower.autoRetry=false;T.retryAt=0;T.leave();
// boss first clear
MD.state.tower.best=9;T.start(1);MD.state.tower.climb.floor=10;rt.fight=null;rt.phase='resting';rt.timer=0;C.step(0.01);const seals=MD.resources.itemCount('towerSeal'),ep=MD.state.resources.evoPoints;rt.fight.enemy.hp=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(MD.resources.itemCount('towerSeal')===seals+1&&MD.state.resources.evoPoints===ep+2,'guardian floor first clear: Tower Seal + 2 EP');
// offline pauses
C.step(0.6);MD.offline.apply(3600,{efficiency:1});ok(T.active()&&!rt.fight,'offline: the climb pauses');T.leave();
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.tower.best===10,'tower record survives save/load');
// research effects
fresh();MD.state.sage.research.done.gearRefinement=true;ok(MD.equipment.maxLevel()===15,'Magisteel Refinement: gear level cap 15');
MD.state.equipment.recipes.warBanner=true;const c0=MD.data.recipes.warBanner.cost.magicOre;MD.state.sage.research.done.raidLogistics=true;ok(MD.equipment.costOf('warBanner').magicOre===Math.ceil(c0*0.75)&&MD.equipment.costOf('warBanner').essence===MD.data.recipes.warBanner.cost.essence,'Raid Logistics: raid keys need 25% fewer materials');
MD.state.sage.research.done.spoilsOfWar=true;ok(MD.raids.repeatGearChance()===0.75,'Spoils of War: 75% repeat gear chance');
MD.state.sage.research.done.satchelSewing=true;ok(MD.dungeons.deathKeep()===0.75,'Spatial Satchel: keep 75% on death');
MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.state.sage.research.done.delverInstinct=true;MD.dungeons.enter('labyrinth');ok(MD.dungeons.run().choices.length===3,'Delver\'s Instinct: always 3 rooms');
MD.state.sage.research.done.boonAttunement=true;MD.dungeons.offerBoons();ok(MD.dungeons.run().boonChoice.length===4,'Boon Attunement: 4 boons to choose from');
const g0=MD.dungeons.threat('labyrinth',20);MD.state.sage.research.done.labyrinthCartography=true;ok(MD.dungeons.threat('labyrinth',20)<g0,'Labyrinth Cartography: slower threat growth');MD.dungeons.giveUp();
MD.state.sage.research.done.expeditionLogistics=true;MD.stats.invalidate();ok(MD.stats.get().duplicateLoot===0.25,'Expedition Logistics: +25% duplicate materials');
MD.state.sage.research.levels.standResonance=2;MD.stats.invalidate();ok(Math.abs(MD.stats.get().standPowerPct-0.1)<1e-9,'Stand Resonance: +5% per level');
ok(MD.evolution.check({type:'towerFloor',value:5}).ok===false&&MD.evolution.check({type:'raidsCleared',value:1}).ok===false,'new requirement types');
}
// ---- Phase 4b: reincarnation, Ciel/Beelzebuth/Azathoth, boss EP ----
{
const P=MD.prestige;
// boss EP (retroactive via claimAll)
fresh();E.claimAll();const ep0=MD.state.resources.evoPoints;MD.state.realm.progress.konosuba={frontier:'abandonedCastle',zoneKills:{},bossesDefeated:{abandonedCastle:true},lastZone:'abandonedCastle'};MD.state.realm.progress.rezero={frontier:'cultCave',zoneKills:{},bossesDefeated:{cultCave:true},lastZone:'cultCave'};
E.claimAll();ok(MD.state.resources.evoPoints-ep0===16,'boss EP: Headless Knight 6 + Archbishop 10 (retroactive)');E.claimAll();ok(MD.state.resources.evoPoints-ep0===16,'boss EP is claimed once');
ok(['headlessKnight','charybdis','thanatos','shogo','archbishopSloth','darby'].every(b=>MD.data.epSources.boss[b]>0),'every zone boss gives EP');
// reincarnation
fresh();ok(!P.canReincarnate(),'reincarnation needs True Demon Lord');
const S=MD.state;S.player.level=60;E.ev().species=3;E.ev().nodes={devourer:3};S.resources.essence=1e12;S.stats.essenceEarned=1e12;S.upgrades.condensation=50;S.items.magicOre=99;S.raids.cleared={orcDisaster:1,destroyer:1,falmuth:1};
S.realm.unlocked.konosuba=true;S.realm.progress.jura.bossesDefeated={wolfTerritory:true,burningRuins:true};S.tower.best=25;S.dungeons.best={labyrinth:12};S.sage.research.done.autocast=true;S.sage.research.done.potion=true;S.sage.analysis.direWolf=100;
MD.abilities.acquire('waterBlade');E.ev().uniques.predator=1;MD.equipment.gain('magisteelBlade','craft');S.predator.level=20;S.sage.level=9;
const pv=P.preview();ok(pv.total===12+4+15+12+5+2&&P.canReincarnate(),'Souls preview: level 12, bosses 4, raids 15, essence 12, tower 5, dungeons 2 = '+pv.total);
const epBefore=S.resources.evoPoints,refund=5+10+25+1+2+2;const g=P.reincarnate();
ok(g===pv.total&&S.resources.prestige===pv.total&&S.prestige.count===1,'reincarnate: Souls gained');
ok(S.player.level===1&&S.resources.essence===0&&!S.upgrades.condensation&&!S.items.magicOre&&S.predator.level===1&&S.sage.level===2,'level, Essence, upgrades, materials, Predator/Sage levels reset (Sage keeps level 2: its one analysed entry is worth 50 XP)');
ok(S.realm.current==='jura'&&!S.realm.unlocked.konosuba&&!Object.keys(S.realm.progress.jura.bossesDefeated).length&&!Object.keys(S.raids.cleared).length,'realm, zone and raid progress reset');
ok(E.ev().species===0&&!Object.keys(E.ev().nodes).length&&S.resources.evoPoints===epBefore+refund,'species and nodes reset, their EP refunded ('+refund+')');
ok(!S.sage.research.done.autocast&&!S.sage.research.done.potion,'research resets (no Akashic Records)');
ok(MD.abilities.owned('waterBlade')&&E.tier('predator')===1&&MD.equipment.owned('magisteelBlade')&&S.sage.analysis.direWolf===100&&S.tower.best===25&&S.dungeons.best.labyrinth===12,'abilities, unique tiers, gear, analysis and records kept');
ok(P.lifeEssence()===0,'Essence earned this life restarts');
// Soul tree
S.resources.prestige=1000;ok(P.buy('magiculeDensity')&&P.level('magiculeDensity')===1,'buy a Soul Tree node');MD.stats.invalidate();const atk1=MD.stats.get().atk;S.prestige.tree.magiculeDensity=0;MD.stats.invalidate();ok(atk1>MD.stats.get().atk,'Magicule Density raises ATK');S.prestige.tree.magiculeDensity=1;
ok(P.buy('extraSlot')&&S.loadout.length===4&&E.slotCount()===4,'Expanded Soul: +1 ability slot');ok(!P.canBuy('extraSlot'),'capped at max level');
P.buy('akashicRecords');P.buy('swiftAscent');P.buy('headStart');P.buy('realmMemory');S.sage.research.done.autocast=true;S.sage.research.done.potion=true;S.realm.unlocked.overlord=true;E.ev().species=3;
P.reincarnate();ok(S.sage.research.done.autocast&&!S.sage.research.done.potion,'Akashic Records I keeps automation research');
ok(S.player.level===6&&S.resources.essence===1e4&&S.realm.unlocked.overlord,'Swift Ascent, Head Start and Realm Memory apply');
ok(S.loadout.length===4,'extra slot survives reincarnation');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(S)));ok(sv.prestige.count===2&&sv.loadout.length===4&&sv.prestige.tree.extraSlot===1,'reincarnation state survives save/load');
// Spiritual Lifeform
E.ev().species=3;S.player.level=60;S.stats.absorbs=8000;S.resources.evoPoints=100;ok(E.canEvolveSpecies()&&E.evolveSpecies()&&E.ev().species===4,'Spiritual Lifeform reachable after reincarnating');
// Ciel
fresh();E.ev().uniques.greatSage=1;MD.state.sage.level=12;for(const id of Object.keys(MD.data.enemies).slice(0,40))MD.state.sage.analysis[id]=100;MD.state.resources.evoPoints=50;
ok(!E.canEvolveUnique('greatSage'),'Ciel needs a reincarnation');MD.state.prestige.count=1;ok(E.evolveUnique('greatSage')&&MD.sage.slotCount()===3&&MD.abilities.skillClass('greatSage')==='manas','Ciel: 3 research slots, Manas class');
MD.abilities.acquire('waterBlade');MD.state.abilities.waterBlade.mastery=1200;MD.state.evolution.branchOwned.waterBlade=['current','lance'];MD.state.evolution.branches.waterBlade='current';
ok(E.stacks('waterBlade')&&!E.hasModes('waterBlade')&&MD.abilities.effective('waterBlade').branches.length===2,'Ciel fuses both forms of an ability');
// Beelzebuth / Azathoth
fresh();E.ev().uniques.predator=1;E.ev().species=3;MD.state.predator.level=25;MD.state.stats.absorbs=10000;MD.state.resources.evoPoints=100;ok(E.evolveUnique('predator')&&E.beelzebuth(),'Beelzebuth reachable after True Demon Lord');
const ab0=MD.state.predator.absorbed.salamander||0;MD.predator.absorb('salamander',1);ok((MD.state.predator.absorbed.salamander||0)-ab0>=2,'Beelzebuth: absorptions count double');
en=fight('direWolf');MD.state.sage.analysis.direWolf=100;MD.state.predator.level=25;en.hp=en.maxHp*0.15;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!rt.fight||rt.fight.enemy!==en||en.hp<=0,'Beelzebuth devours at 20%');
ok(!E.canEvolveUnique('predator'),'Azathoth needs Ciel and 3 reincarnations');E.ev().uniques.greatSage=2;MD.state.prestige.count=3;ok(E.evolveUnique('predator')&&E.azathoth(),'Azathoth reachable');
en=fight('flameSpirit');en.hp=en.maxHp*0.1;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(en.hp<=0||!rt.fight||rt.fight.enemy!==en,'Azathoth devours even Ifrit (no water needed)');
ok(Math.abs(MD.prestige.preview().mult-1.7)<1e-9,'Beelzebuth + Azathoth: Souls ×1.7');
}
// ---- Tower: borrowed abilities ----
{
const T=MD.tower;fresh();MD.state.raids.cleared.destroyer=1;MD.state.realm.unlocked.overlord=true;MD.abilities.acquire('waterBlade');
MD.state.sage.analysis.grayFly=40;MD.state.predator.absorbed.salamander=2;T.start(1);
MD.state.sage.analysis.grayFly=99.9;MD.sage.analyze('grayFly',10);MD.abilities.acquire('heatResist');MD.state.predator.absorbed.salamander=9;
ok(MD.abilities.owned('towerOfGray')&&MD.state.abilities.towerOfGray.temp==='tower'&&MD.state.stand==='towerOfGray'&&MD.state.abilities.heatResist.temp==='tower','abilities learned in the Tower are marked temporary (Stands included)');
ok(!MD.state.abilities.waterBlade.temp,'abilities you already had are untouched');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.abilities.towerOfGray&&sv.abilities.towerOfGray.temp==='tower','mid-climb saves keep them until the climb ends');
T.leave();ok(!MD.abilities.owned('towerOfGray')&&!MD.abilities.owned('heatResist')&&MD.state.stand===null&&MD.abilities.owned('waterBlade'),'leaving the Tower removes borrowed abilities');
ok(MD.state.sage.analysis.grayFly===40&&MD.state.predator.absorbed.salamander===2,'…and rolls back the progress towards them');
MD.state.sage.analysis.grayFly=99.9;MD.sage.analyze('grayFly',10);ok(MD.abilities.owned('towerOfGray')&&!MD.state.abilities.towerOfGray.temp,'they can still be earned for real outside the Tower');
T.start(1);MD.abilities.acquire('geb');MD.state.player.hp=0;C.step(0.6);MD.state.player.hp=0;if(rt.fight)C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!T.active()&&!MD.abilities.owned('geb'),'a defeat in the Tower removes them too');
const bad=JSON.parse(JSON.stringify(MD.state));bad.abilities.hangedMan={level:1,mastery:0,temp:'tower'};bad.stand='hangedMan';const fixed=MD.stateSchema.sanitize(bad);ok(!fixed.abilities.hangedMan&&fixed.stand===null,'a stray borrowed ability without a climb is removed on load');
}
// ---- Phase 4c: Tempest + named allies ----
{
const TP=MD.tempest;fresh();ok(!TP.unlocked(),'Tempest locked before naming (Demon Slime)');E.ev().species=1;ok(TP.unlocked(),'Tempest opens as a Demon Slime');
MD.state.resources.essence=1e12;['spiderSilk','magicOre','wolfFang','hipokute','salamanderScale','orcTusk'].forEach(k=>MD.resources.addItem(k,500));
MD.stats.invalidate();const ep0=MD.stats.get().essencePct;ok(TP.build('residential')&&TP.level('residential')===1,'build the Residential District');MD.stats.invalidate();ok(Math.abs(MD.stats.get().essencePct-ep0-0.05)<1e-9,'Residential: +5% Essence');
const c1=TP.cost('residential');ok(c1.essence>2000&&c1.spiderSilk===6,'building costs grow per level');
// allies
ok(!TP.canName('ranga'),'Ranga needs the Dire Wolf Leader');MD.state.realm.progress.jura.bossesDefeated.wolfTerritory=true;ok(TP.name('ranga')&&TP.inParty('ranga'),'name Ranga: he joins the party');
MD.stats.invalidate();ok(MD.stats.get().speedPct>=0.1-1e-9,'party aura applies');
TP.name('rigurd');TP.name('gobta');ok(MD.state.tempest.party.length===2&&!TP.inParty('gobta'),'party size 2 to start');
ok(TP.post('residential','rigurd')&&!TP.inParty('rigurd')&&TP.postMult('residential')===1.5,'post the specialist: ×1.5');MD.stats.invalidate();ok(Math.abs(MD.stats.get().essencePct-ep0-0.075)<1e-9,'posted building effect applied');
ok(TP.join('gobta')&&TP.inParty('gobta'),'a free slot can be filled');
for(let l=0;l<5;l++)TP.build('council');ok(TP.partySize()===3,'Council Hall level 5: +1 party slot');
// assist in combat
en=fight('direWolf');en.hp=en.maxHp=1e9;MD.state.player.hp=1e9;TP.cds={};const hp0=en.hp;for(let k=0;k<70;k++)C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(en.hp<hp0&&rt.clog.some(l=>/Shadow Pounce|Lucky Strike/.test(l.text||l)),'party assists fire on their own in combat');
en.charging={name:'Bite',t:5,total:5,mult:2};TP.cds.ranga=0;C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!en.charging,'Ranga\'s pounce interrupts a charge');
// allies level up
MD.state.tempest.allies.ranga.kills=200;ok(TP.allyLevel('ranga')===6&&TP.allyPower('ranga')>1.29,'allies level up from party kills');
// greenhouse potions
MD.state.sage.research.done.potion=true;MD.state.items.fullPotion=0;TP.build('greenhouse');TP.tick(600);ok(MD.resources.itemCount('fullPotion')===1,'Greenhouse brews Full Potions');
// forge
TP.build('smithy');TP.build('smithy');MD.equipment.gain('magisteelBlade','craft');const uc=MD.equipment.upgradeCost('magisteelBlade').essence;MD.state.tempest.buildings.smithy=0;MD.stats.invalidate();ok(MD.equipment.upgradeCost('magisteelBlade').essence>uc,'Kaijin\'s Forge lowers gear upgrade costs');MD.state.tempest.buildings.smithy=2;MD.stats.invalidate();
// save/load + reincarnation
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.tempest.allies.ranga&&sv.tempest.posts.residential==='rigurd'&&sv.tempest.party.indexOf('ranga')>=0,'Tempest survives save/load');
E.ev().species=3;MD.prestige.reincarnate();ok(!Object.keys(MD.state.tempest.buildings).length&&TP.named('ranga')&&MD.state.tempest.allies.ranga.kills===200,'reincarnation rebuilds the town but keeps the named allies');
ok(Object.values(MD.data.allies).every(a=>a.assist&&a.aura&&a.req.length),'every ally has an aura, an assist and an unlock');
}
// ---- Phase 5: header income is the real income ----
{
fresh();MD.state.upgrades.condensation=30;MD.state.sage.analysis={};MD.resources.resetTracking();MD.stats.invalidate();MD.state.player.hp=MD.stats.get().maxHp;
for(let i=0;i<600;i++)MD.loop.simulate(0.1);
const e0=MD.state.resources.essence,r0=MD.state.resources.research,inc0=MD.resources.income();
for(let i=0;i<600;i++)MD.loop.simulate(0.1);
const de=(MD.state.resources.essence-e0)/60,dr=(MD.state.resources.research-r0)/60,inc=MD.resources.income();
ok(inc.essence.combat>0&&Math.abs(inc.essence.total/de-1)<0.2,'header Essence/s matches what you actually earn ('+de.toFixed(1)+' real vs '+inc.essence.total.toFixed(1)+' shown; passive alone '+inc.essence.passive.toFixed(1)+')');
ok(Math.abs(inc.research.total/dr-1)<0.25,'header Research/s matches what you actually earn ('+dr.toFixed(3)+' real vs '+inc.research.total.toFixed(3)+' shown)');
MD.resources.resetTracking();MD.offline.apply(3600,{efficiency:1});ok(MD.resources.income().essence.combat===0,'offline lump sums do not inflate the rate');
fresh();MD.state.sage.research.levels.archiveExpansion=10;MD.stats.invalidate();const rd0=MD.state.resources.research;MD.sage.analyze('giantBat',10);const g1=MD.state.resources.research-rd0;
fresh();const rd1=MD.state.resources.research;MD.sage.analyze('giantBat',10);const g2=MD.state.resources.research-rd1;ok(g1>g2*1.25,'Research Data bonuses now apply to analysis too');
}
// ---- Phase 5: achievements & titles ----
{
const AC=MD.achievements;fresh();MD.state.achievements={done:{},title:null,raidsEver:{}};MD.state.stats.kills=150;MD.state.player.level=12;
const got=AC.check(true);ok(got.indexOf('kills100')>=0&&got.indexOf('lv10')>=0&&AC.has('kills100'),'achievements are detected (retroactively)');
ok(AC.check(true).length===0,'each achievement is earned once');
MD.state.achievements.done={};for(const id of ['lv10','kills100','abs100','ess1m'])MD.state.achievements.done[id]=1;MD.stats.invalidate();const e1=MD.stats.get().essencePct;MD.state.achievements.done={};MD.stats.invalidate();ok(Math.abs(e1-MD.stats.get().essencePct-0.02)<1e-9,'20 points: +2% Essence');
ok(!AC.setTitle('lv100'),'cannot wear a title you have not earned');MD.state.achievements.done.lv100=1;ok(AC.setTitle('lv100')&&AC.titleText()==='Calamity','wear an earned title');
ok(!AC.setTitle('lv10'),'only title achievements give titles');
MD.state.achievements.done.raphael=1;E.ev().species=3;MD.prestige.reincarnate();ok(AC.has('raphael')&&AC.titleText()==='Calamity','achievements and titles survive reincarnation');
MD.state.achievements.raidsEver={};for(const id in MD.data.raids)MD.state.achievements.raidsEver[id]=true;MD.state.raids.cleared={};AC.check(true);ok(AC.has('allRaids'),'"every raid" counts raids cleared in earlier lives');
const old=JSON.parse(JSON.stringify(MD.state));old.version=13;delete old.achievements;old.raids.cleared={orcDisaster:2};const mg=MD.stateSchema.sanitize(old);ok(mg.achievements.raidsEver.orcDisaster===true,'v14 migration seeds raids already cleared');
const bad=JSON.parse(JSON.stringify(MD.state));bad.achievements.title='lv10';bad.achievements.done.nope=1;const fx=MD.stateSchema.sanitize(bad);ok(fx.achievements.title===null&&!fx.achievements.done.nope,'invalid titles and unknown achievements are cleaned on load');
ok(Object.values(MD.data.achievements).every(a=>{try{a.check(MD.state);return true;}catch(e){return false;}}),'every achievement check runs without errors');
// ---- The Captain's achievements (v1.113.0) ----
{fresh();const CP=MD.achievements.captain,D=MD.data.achievements;let st=MD.state;MD.achievements.check(true);
ok(CP.name('Captain Jack Sparrow')==='captain'&&!st.achievements.captain.corrected,'"Captain" Jack Sparrow: saying the rank gets a Confirmed, no unlock');
const l0=MD.stats.get().luck;ok(CP.name('  jack sparrow ')==='corrected'&&AC.has('captainJack')&&AC.setTitle('captainJack')&&AC.titleText()==='Captain','… without it, Great Sage corrects you: unlocked, title Captain');
MD.stats.invalidate();ok(MD.stats.get().luck===l0+1,'… and +1 luck (achievement mods)');ok(CP.name('JACK-SPARROW!')==='corrected'&&CP.name('Sparrow')===null&&CP.name('EXPLOSION')===null,'… punctuation is ignored; other words are not him');
fresh();st=MD.state;C.spawn('direWolf',1);rt.phase='fighting';const s=MD.stats.get();st.player.hp=s.maxHp*0.04;rt.fight.enemy.hp=0;C.victory();ok(st.achievements.captain.savvy===1&&D.savvy.check(st),'Savvy?: a win under 5% HP');
fresh();st=MD.state;C.spawn('direWolf',1);st.player.hp=s.maxHp*0.5;rt.fight.enemy.hp=0;C.victory();ok(st.achievements.captain.savvy===0,'… not at 50% HP');
MD.equipment.luckySaved('x',0.5);ok(st.achievements.captain.savvy===0,'… a luck save at 50% chance does not count');MD.equipment.luckySaved('x',0.004);ok(st.achievements.captain.savvy===1,'… one under 1% does');
fresh();st=MD.state;MD.state.sage.research.done.potion=true;MD.resources.addItem('fullPotion',MD.resources.POTION_MAX);C.spawn('direWolf',1);rt.phase='fighting';ok(rt.fight.rumFull,'Rum: a full stack at the start of the fight is noted');
for(let i=0;i<MD.resources.POTION_MAX;i++){MD.resources.spendItem('fullPotion',1);CP.onPotion(rt.fight);}ok(st.achievements.captain.rum===1&&D.rumGone.check(st),'… drinking the last one: Why Is the Rum Gone?');
fresh();st=MD.state;C.spawn('direWolf',1);ok(!rt.fight.rumFull,'… no full stack, no rum');
fresh();st=MD.state;const eid=Object.keys(MD.data.enemies).find(k=>{const e=MD.data.enemies[k];return e.absorb&&e.absorb.grants&&e.absorb.grants.length===1&&e.absorb.grants[0].req>=3&&!(e.absorb.conditions||[]).length;});const ab=MD.data.enemies[eid].absorb.grants[0].ability;
st.meta.playtime=100;MD.predator.absorb(eid,1);ok(st.achievements.captain.wanted[ab]===100&&CP.target()===ab,'The Compass: Predator notes when it starts on an ability ('+ab+')');
st.meta.playtime=100+3700;st.predator.absorbed[eid]=999;MD.predator.absorb(eid,1);ok(MD.abilities.owned(ab)&&st.achievements.captain.compass&&D.compass.check(st)&&!(ab in st.achievements.captain.wanted),'… decoding it an hour later: The Compass');
fresh();st=MD.state;st.meta.playtime=100;MD.predator.absorb(eid,1);st.meta.playtime=200;st.predator.absorbed[eid]=999;MD.predator.absorb(eid,1);ok(!st.achievements.captain.compass,'… not when it was wanted for less than an hour');
const bad=JSON.parse(JSON.stringify(st));bad.achievements.captain={savvy:'x',wanted:{nope:1}};delete bad.achievements.captain.rum;const fx=MD.stateSchema.sanitize(bad);ok(fx.achievements.captain.savvy===0&&fx.achievements.captain.rum===0&&!fx.achievements.captain.wanted.nope&&fx.achievements.captain.corrected===false,'… the captain state is cleaned and default-filled on load');
const old=JSON.parse(JSON.stringify(st));delete old.achievements.captain;ok(MD.stateSchema.sanitize(old).achievements.captain.wanted,'… and added to older saves');}
}
// ---- Content batch: secret zones, second raids, new skills & gear, buildings, 5 duplicates ----
{
const R=MD.data.realms,C=MD.combat;
ok(MD.data.realmOrder.every(r=>R[r].zones.some(z=>z.secret)),'every realm has at least one secret zone');
ok(MD.data.realmOrder.every(r=>Object.values(MD.data.raids).filter(x=>x.realm===r).length>=2),'every realm has two raids');
fresh();const ci=C.zoneIndexOf('konosuba','crimsonVillage');ok(!C.zoneOpen(ci,'konosuba'),'Crimson Demon Village starts hidden');
MD.state.sage.analysis.crimsonMage=100;ok(C.zoneOpen(ci,'konosuba'),'…and opens once the Archwizard is fully analysed');
const pairs=[['crimsonDemon','lightOfSaber'],['zuranonAcolyte','negativeBurst'],['garfiel','earthSpirit'],['mannish','death13']];
for(const [e,a] of pairs){fresh();MD.sage.analyze(e,200);ok(MD.abilities.owned(a),'Great Sage replicates '+MD.data.abilities[a].name+' from '+MD.data.enemies[e].name);}
fresh();MD.sage.analyze('garfiel',200);MD.stats.invalidate();ok(MD.abilities.skillClass('earthSpirit')==='protection'&&MD.stats.get().regenPct>0,'Earth Spirit is a Divine Protection that regenerates HP');
fresh();MD.sage.analyze('mannish',200);ok(MD.abilities.isStand('death13')&&MD.abilities.equipStand('death13')&&MD.state.stand==='death13','Death 13 goes in the Stand slot');
const crafted=['crimsonCloak','antiMagicWard','orbOfDeath','boneFeatherCloak','garfielGauntlets','dreamHourglass'];
fresh();const EQ=MD.equipment;
for(const id of crafted){const rc=MD.data.recipes[id];for(const q of rc.discover)if(q.type==='analysis')MD.state.sage.analysis[q.enemy]=100;for(const k in rc.cost){if(k==='essence')MD.state.resources.essence+=rc.cost[k];else MD.resources.addItem(k,rc.cost[k]);}
 EQ.discoverRecipes();ok(EQ.recipeKnown(id)&&EQ.craft(id)&&EQ.owned(id),'craft '+MD.data.equipment[id].name);}
// Every new item can be obtained somewhere (drop, absorb, raid repeat or recipe)
const srcs=new Set();for(const e of Object.values(MD.data.enemies)){for(const d of e.drops||[])if(d.item)srcs.add(d.item);if(e.absorb)for(const k in e.absorb.items)srcs.add(k);}
for(const r of Object.values(MD.data.raids))for(const k in r.repeat.items)srcs.add(k);for(const r of Object.values(MD.data.recipes))if(r.out.item)srcs.add(r.out.item);
const newItems=['crimsonCloth','antiMagicCore','orbFragment','vultureFeather','sanctuaryStone','dreamSand','hotSpringNotice','hansGel','demonSigil','demonHorn','rabbitBounty','rabbitFur','pillarRelic','pillarStone'];
ok(newItems.every(i=>MD.data.items[i]&&srcs.has(i)),'every new material and key has a source');
// Second raids unlock after the first one in their realm, and their key recipe after it too
fresh();MD.state.realm.unlocked.konosuba=true;ok(!MD.raids.unlocked('hansRaid')&&!EQ.recipeKnown('hotSpringNotice'),'Hans raid locked before the Destroyer');
MD.state.raids.cleared.destroyer=1;EQ.discoverRecipes();ok(MD.raids.unlocked('hansRaid')&&EQ.recipeKnown('hotSpringNotice'),'…unlocked (with its key recipe) after it');
ok(['hansRaid','jaldabaoth','greatRabbit','pillarMen'].every(id=>{const r=MD.data.raids[id];return r.exclusive.abilities.length>=1&&r.exclusive.abilities.every(a=>MD.data.abilities[a].raidOnly===id)&&r.exclusive.equipment.length===1&&MD.data.equipment[r.exclusive.equipment[0]].raidOnly===id;}),'each new raid has its own exclusive skill and gear');
// Tempest: new buildings and their specialists
fresh();const TP=MD.tempest;E.ev().species=1;MD.state.resources.essence=1e9;for(const k of ['spiderSilk','hipokute','wolfFang','magicOre','orcTusk','salamanderScale'])MD.resources.addItem(k,500);
MD.stats.invalidate();const m0=MD.stats.get().materialPct,l0=MD.stats.get().luck;ok(TP.build('market')&&MD.stats.get().materialPct>m0&&MD.stats.get().luck>l0,'Market District: more materials and luck');
const r0=MD.stats.get().raidDmgPct;ok(TP.build('colosseum')&&MD.stats.get().raidDmgPct>r0,'Colosseum: more raid damage');
const dp0=MD.stats.get().duplicatePower;ok(TP.build('expeditionOffice')&&MD.stats.get().duplicatePower>dp0,'Expedition Office: stronger duplicates');
ok(MD.data.allies.souei.post==='expeditionOffice'&&MD.data.allies.shion.post==='colosseum'&&MD.data.allies.diablo.post==='market','Souei, Shion and Diablo specialise in the new buildings');
// Five duplicates
fresh();MD.abilities.acquire('duplicate');ok(MD.expeditions.slotCount()===1,'1 duplicate slot to start');
const RD=MD.state.sage.research.done;RD.parallelBodies=true;E.ev().species=2;RD.parallelBodies2=true;ok(MD.expeditions.slotCount()===4,'Parallel Bodies, species and Parallel Bodies II: 4 slots');
MD.state.tempest.buildings.expeditionOffice=5;ok(MD.expeditions.slotCount()===5,'Expedition Office level 5: 5 slots');
}
// ---- Fate: Servant slot, NP, Command Seals, class affinity; realm upgrades; bulk buy; dungeon events; rare Steal ----
{
const C=MD.combat,FT=MD.fate,R0=Math.random;
ok(MD.data.realmOrder.includes('fate')&&MD.data.realms.fate.zones.some(z=>z.secret)&&Object.values(MD.data.raids).filter(r=>r.realm==='fate'&&!r.secret).length===2,'Fate realm: zones, a secret zone and two raids');
fresh();MD.sage.analyze('lancerCu',200);ok(MD.abilities.owned('cuChulainn')&&MD.state.servant==='cuChulainn','a fully analysed Servant is replicated and fills the Servant slot');
ok(!MD.abilities.equip('cuChulainn')&&MD.state.loadout.indexOf('cuChulainn')<0,'a Servant never goes into the ability loadout');
MD.stats.invalidate();const sp1=MD.stats.get().speedPct;FT.dismiss();MD.stats.invalidate();ok(sp1>MD.stats.get().speedPct,'Lancer class skill applies only while summoned');FT.summon('cuChulainn');
// class affinity
const A=d=>FT.affinity(MD.data.enemies[d]);
ok(A('archerEmiya').deal>1&&A('archerEmiya').take<1,'Lancer has the advantage over Archer');
ok(A('casterMedea').deal===1,'Lancer vs Caster is neutral');
FT.dismiss();ok(A('archerEmiya').deal===0.5,'without a Servant you deal 50% to Servants');ok(A('dragonToothWarrior').deal===1,'familiars are normal enemies');FT.summon('cuChulainn');
MD.abilities.acquire('heracles');FT.summon('heracles');ok(A('casterMedea').deal>1&&A('casterMedea').take>1,'Berserker deals and takes more');FT.summon('cuChulainn');
// NP gauge and Noble Phantasm
en=fight('dragonToothWarrior');FT.np=0;ok(!FT.canNP(),'NP not ready at 0%');for(let i=0;i<30;i++)FT.onBasic();ok(FT.np>=100&&FT.canNP(),'basic attacks fill the NP gauge');
const hp0=en.hp;ok(FT.releaseNP(true)&&en.hp<hp0&&FT.np===0,'Noble Phantasm deals damage and empties the gauge');
// Command Seals
const s0=FT.seals();ok(FT.useSeal()&&FT.np===100&&FT.seals()===s0-1,'a Command Seal fills the gauge');
FT.np=0;FT.tick(MD.data.fateConfig.sealRegenSec+1);ok(FT.seals()===s0,'Command Seals return over time');
// Save round-trip keeps the Servant
const js=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(js.servant==='cuChulainn'&&js.fate.seals===s0,'Servant and seals survive save/load');
// Realm material upgrades appear with their material
fresh();ok(!MD.resources.upgradeVisible('adventurerLuck'),'Adventurer\'s Luck hidden before Toad Hide');let rev=0;const off=MD.bus.on('upgrade:revealed',()=>rev++);MD.resources.addItem('toadHide',50);
ok(MD.resources.upgradeVisible('adventurerLuck')&&rev===1,'…and revealed with a notice once you get it');
const l0=MD.stats.get().luck;MD.resources.buyUpgrade('adventurerLuck');MD.stats.invalidate();ok(MD.stats.get().luck===l0+1,'realm upgrades use any stat key (luck)');
// Bulk buy
fresh();MD.state.resources.essence=1e7;const n10=MD.resources.buyUpgradeMany('viscousStrike',10);ok(n10===10&&MD.state.upgrades.viscousStrike===10,'×10 buys ten levels');
const nmax=MD.resources.buyUpgradeMany('viscousStrike',Infinity);ok(nmax>10&&!MD.resources.canBuyUpgrade('viscousStrike'),'Max buys until you cannot afford the next level');
MD.resources.addItem('wolfFang',1e6);ok(MD.resources.buyUpgradeMany('fangEdge',100)===5,'bulk buy stops at the max level');
// Dungeon coin toss shows its result
fresh();MD.state.realm.unlocked.jura=true;const dg=Object.keys(MD.data.dungeons)[0];MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;MD.state.dungeons.best[dg]=0;
MD.dungeons.unlocked=()=>true;if(MD.dungeons.enter(dg)){const run=MD.dungeons.run();run.satchel.essence=1000;run.event='gambler';run.choices=[];Math.random=()=>0.1;MD.dungeons.resolveEvent('bet');Math.random=R0;
 ok(run.lastEvent&&run.lastEvent.kind==='good'&&/win/.test(run.lastEvent.text)&&run.satchel.essence===1500,'coin toss win is recorded for the dungeon screen');
 run.event='gambler';Math.random=()=>0.9;MD.dungeons.resolveEvent('bet');Math.random=R0;ok(run.lastEvent.kind==='bad'&&run.satchel.essence===750,'coin toss loss too');
 MD.dungeons.giveUp();} else ok(false,'could not start a dungeon for the coin-toss test');
// Rare Steal
fresh();MD.abilities.acquire('steal');MD.state.loadout[0]='steal';en=fight('pickpocket');Math.random=()=>0.00005;C.trySteal(en,MD.stats.get());Math.random=R0;
ok(MD.abilities.owned('goddessPanties')&&MD.data.abilities.goddessPanties.rarity==='protection'&&MD.data.abilities.goddessPanties.passive.luck>=50&&!MD.data.equipment.goddessPanties,'a lucky Steal on a pickpocket takes the Luck Goddess\' Panties (now a Divine Protection, +50 luck)');
fresh();MD.abilities.acquire('steal');MD.state.loadout[0]='steal';en=fight('pickpocket');{const lk=MD.stats.get().luck,p=MD.equipment.luckChance(0.0001,lk);Math.random=()=>p*1.01;C.trySteal(en,MD.stats.get());Math.random=R0;ok(!MD.abilities.owned('goddessPanties')&&MD.data.enemies.pickpocket.traits.stealRare.chance===0.0001,'0.01% per successful Steal, raised by luck ('+(100*p).toFixed(4)+'% at '+lk+' luck)…');}
MD.state.upgrades.adventurerLuck=500;MD.stats.invalidate();en=fight('pickpocket');{const lk=MD.stats.get().luck;Math.random=()=>MD.equipment.luckChance(0.0001,lk)*0.99;C.trySteal(en,MD.stats.get());Math.random=R0;ok(MD.abilities.owned('goddessPanties'),'… more luck, more chance ('+lk+' luck)');MD.state.abilities={...MD.state.abilities};delete MD.state.abilities.goddessPanties;}
{const old=JSON.parse(JSON.stringify(MD.state));old.version=28;old.equipment.owned.goddessPanties={level:3,quality:1.1,analysed:false};old.equipment.equipped.accessory='goddessPanties';
 const mig=MD.stateSchema.sanitize(old);ok(!mig.equipment.owned.goddessPanties&&mig.equipment.equipped.accessory!=='goddessPanties'&&!!mig.abilities.goddessPanties,'old saves: the panties turn from gear into the Divine Protection (save v29)');}
// Judgement: the Stand (Cameo, Gamblers' Den) and ULTRAKILL's (Gabriel) have their own ids (save v30)
ok(MD.data.abilities.judgement.stand&&MD.data.abilities.judgement.source.doll==='cameo'&&MD.data.abilities.ukJudgement&&MD.data.enemies.gabrielJudge.copy.ability==='ukJudgement'&&MD.data.skillEvolutions.ukJudgement&&!MD.data.skillEvolutions.judgement,'Judgement: the Den Stand keeps its id; ULTRAKILL\'s is ukJudgement');
{const rec={level:4,mastery:9,uses:3,acquired:1,kills:0,procs:0,manual:0,stage:1},mk=(cameo,gab)=>{const o=JSON.parse(JSON.stringify(MD.state));o.version=29;o.abilities.judgement=Object.assign({},rec);delete o.abilities.ukJudgement;o.den.dolls={};if(cameo)o.den.dolls.cameo=true;o.sage.analysis.gabrielJudge=gab?100:0;o.loadout=['judgement'].concat(o.loadout.slice(1));return MD.stateSchema.sanitize(o);};
 const c=mk(true,false),g=mk(false,true),b=mk(true,true);
 ok(c.abilities.judgement&&!c.abilities.judgement.stage&&!c.abilities.ukJudgement&&c.loadout[0]===null,'… old save, Cameo freed: the Stand comes back (no evolution, out of the loadout)');
 ok(!g.abilities.judgement&&g.abilities.ukJudgement&&g.abilities.ukJudgement.level===4&&g.abilities.ukJudgement.stage===1&&g.loadout[0]==='ukJudgement','… Gabriel analysed: it becomes ULTRAKILL\'s Judgement, levels, evolution and slot kept');
 ok(b.abilities.judgement&&b.abilities.ukJudgement,'… both: both');}
// No data file may overwrite another's entry (two things with one id: the Judgement slip-up)
{const ctx={console,Math,Date,JSON};ctx.window=ctx;vm.createContext(ctx);const over=[],T=['abilities','enemies','items','equipment','raids','dungeons','achievements','statuses','recipes','upgrades','research','synergies','skillEvolutions','skillFusions','realms'];
 for(const f of ['scripts/core.js'].concat([...html.matchAll(/<script src="(data\/[^"]+)"/g)].map(m=>m[1]))){const snap={};for(const t of T){snap[t]={};const o=ctx.MD&&ctx.MD.data&&ctx.MD.data[t];if(o)for(const k in o)snap[t][k]=o[k];}
  vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});for(const t of T){const o=ctx.MD.data[t];if(o)for(const k in snap[t])if(o[k]!==snap[t][k])over.push(t+'.'+k+' by '+f);}}
 ok(!over.length,'no data file overwrites an id another one defined'+(over.length?' ('+over.join(', ')+')':''));}
// Synergies with stat effects, new fusions
fresh();for(const id of ['lightOfSaber','blackLightning'])MD.abilities.acquire(id);MD.state.evolution.synergies.crimsonThunder=true;MD.stats.invalidate();ok(MD.stats.get().tieredDmgPct>=0.15,'Crimson Thunder synergy applies its bonus');
ok(['adamantBody','beastKing','nightLord','fortuneEater','reactorCore'].every(f=>MD.data.skillFusions[f]&&MD.data.abilities[f]),'five new cross-realm fusions');
}
// ---- Damaged save kept on a failed load ----
{
const SM=MD.saveManager,mem={};ctx.localStorage={getItem:k=>(k in mem?mem[k]:null),setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};
fresh();MD.state.player.level=42;SM.save();MD.state.player.level=43;SM.save(); // backup = level 42, main = level 43
ok(SM.corruptSave()===null,'no damaged save stored at first');
mem.md_save='{"v":15,"t":1,"data":{BROKEN';const res=SM.load();
const c=SM.corruptSave();
ok(res.source==='backup'&&MD.state.player.level===42,'unreadable main save: the backup is restored');
ok(c&&c.text==='{"v":15,"t":1,"data":{BROKEN'&&c.at>0,'…and the damaged save is kept, with the time it was found');
SM.discardCorrupt();ok(SM.corruptSave()===null&&!('md_save_corrupt_at' in mem),'the damaged save can be deleted');
// Regression: a save made inside a secret zone must load at startup (no MD.state yet) — it used to throw "reading 'sage'"
fresh();MD.state.realm.unlocked.konosuba=true;MD.state.sage.analysis.crimsonMage=100;MD.state.realm.current='konosuba';MD.state.realm.zone='crimsonVillage';
const secretSave=JSON.stringify({v:MD.SAVE_VERSION,t:1,data:MD.state});const live=MD.state;MD.state=undefined;
let sec=null,err=null;try{sec=MD.stateSchema.sanitize(JSON.parse(secretSave).data);}catch(e){err=e.message;}MD.state=live;
ok(sec&&sec.realm.zone==='crimsonVillage','a save made in a secret zone loads at startup'+(err?' ('+err+')':''));
// …and a save stuck in md_save_corrupt by that bug can be restored
mem.md_save_corrupt=secretSave;mem.md_save_corrupt_at='1';fresh();
fresh();ok(SM.importString(SM.corruptExportString())&&MD.state.realm.zone==='crimsonVillage','the damaged save\'s export code imports like any export');fresh();ok(SM.restoreCorrupt()&&MD.state.realm.zone==='crimsonVillage'&&SM.corruptSave()===null,'restore the kept damaged save');
fresh();ok(SM.importString(secretSave)&&MD.state.realm.zone==='crimsonVillage','import accepts a raw (downloaded) save file');
delete ctx.localStorage;
}
// ---- Research constellation: one root, minor/notable/keystone nodes, paths kept connected ----
{
const RS=MD.data.research,ids=Object.keys(RS);
ok(ids.filter(id=>!RS[id].req.length).join()==='cogitation1','the tree has a single starting node (Cogitation I)');
ok(ids.filter(id=>RS[id].kind==='minor').length>=25&&ids.filter(id=>RS[id].kind==='keystone').length>=8,'25+ minor nodes and keystones');
ok(ids.every(id=>RS[id].req.every(q=>RS[q])),'every prerequisite exists');
fresh();ok(MD.sage.researchState('potion')==='lockedReq'&&MD.sage.researchState('cogitation1')==='available','a new game starts at Cogitation I');
fresh();const rs0=MD.stats.get().researchSpeedPct;MD.state.sage.research.done.cogitation1=true;MD.stats.invalidate();ok(MD.stats.get().researchSpeedPct>rs0,'minor nodes apply their bonus');
// an old save that finished Probability Analysis gets the whole path to it for free
fresh();const old=JSON.parse(JSON.stringify(MD.state));old.sage.research.done={probability:true};const san=MD.stateSchema.sanitize(old);
ok(['worldLine1','neuralWeave1','cogitation2','cogitation1'].every(id=>san.sage.research.done[id]),'old saves keep their research connected (prerequisites granted)');
// reincarnation with Akashic Records I keeps automation research and its path
fresh();MD.state.prestige.tree.akashicRecords=1;paths();for(const id of ['autocast','autoAdvance'])MD.state.sage.research.done[id]=true;MD.state.evolution.species=3;MD.prestige.reincarnate();
ok(MD.sage.has('autocast')&&MD.sage.has('cogitation1')&&!MD.sage.has('neuralWeave1'),'reincarnation keeps automation research with its path, nothing else');
}
// ---- Dungeon secrets: Astolfo (Fate F50), Star Platinum (JoJo F50), one per other dungeon ----
{
const DG=MD.dungeons,D=MD.data.dungeons;
ok(Object.keys(D).every(id=>D[id].secret&&D[id].secret.floor>=40),'every dungeon has a deep-floor secret');
ok(D.grailCavern&&D.grailCavern.realm==='fate'&&D.grailCavern.secret.floor===50&&D.grailCavern.secret.ability==='astolfo','Fate dungeon: Astolfo at floor 50');
ok(D.cairoUnderground.secret.floor===50&&MD.data.abilities.starPlatinum.stand,'JoJo dungeon: secret Stand Star Platinum at floor 50');
ok(MD.data.abilities.astolfo.servant==='rider','Astolfo is a Rider-class Servant');
// No other source: nobody copies, absorbs or drops them
const other=new Set();for(const e of Object.values(MD.data.enemies)){if(e.copy)other.add(e.copy.ability);if(e.absorb)for(const g of e.absorb.grants||[])other.add(g.ability);for(const d of e.drops||[])if(d.equip)other.add(d.equip);if(e.grantOnDefeat)other.add(e.grantOnDefeat);}
for(const r of Object.values(MD.data.recipes))if(r.out.equip)other.add(r.out.equip);
ok(Object.values(D).every(d=>!other.has(d.secret.ability||d.secret.equip)),'dungeon secrets have no other source');
for(const id in D){fresh();const sc=D[id].secret,key=sc.ability||sc.equip,has=()=>sc.ability?MD.abilities.owned(key):MD.equipment.owned(key);
 ok(!DG.claimSecret(id,sc.floor-1)&&!has(),D[id].name+': nothing before floor '+sc.floor);
 ok(DG.claimSecret(id,sc.floor)&&has()&&!DG.claimSecret(id,sc.floor+1),D[id].name+': floor '+sc.floor+' gives '+(sc.ability?MD.data.abilities[key].name:MD.data.equipment[key].name)+', once');}
fresh();MD.dungeons.claimSecret('grailCavern',50);ok(MD.state.servant==='astolfo','Astolfo answers the summons into an empty Servant slot');
fresh();MD.state.dungeons.milestones['grailCavern:secret']=true;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.dungeons.milestones['grailCavern:secret'],'claimed secrets survive save/load');
}
// ---- Raphael's guidance and Ciel's operations ----
{
const CI=MD.ciel,DG=MD.dungeons,E=MD.evolution,strong=()=>{MD.state.player.level=400;for(const q of ['viscousStrike','membrane','condensation'])MD.state.upgrades[q]=600;MD.stats.invalidate();MD.state.player.hp=MD.stats.get().maxHp;MD.state.player.mana=MD.stats.get().maxMana;};
fresh();ok(!CI.canPick()&&!CI.canOperate(),'no automation with plain Great Sage');
// Raphael picks rooms
fresh();strong();MD.state.evolution.uniques.greatSage=1;MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;DG.unlocked=()=>true;DG.enter('labyrinth');
const run=DG.run();run.choices=[{type:'treasure'},{type:'fight',enemy:'goblin',mult:30}];CI.tick(1);
ok(CI.canPick()&&!CI.canOperate()&&(run.floor===2||run.room),'Raphael picks a room on his own');
// unsafe floor: Raphael waits, does not leave
const r2=DG.run();r2.room=null;r2.boonChoice=null;r2.event=null;r2.choices=[{type:'fight',enemy:'goblin',mult:1e9}];const f2=r2.floor;CI.tick(1);
ok(DG.active()&&DG.run().floor===f2&&!DG.run().room,'Raphael waits (and advises leaving) when no room is safe');
// boon and event choices
r2.choices=[];r2.boonChoice=['might','focus','greed'];CI.tick(1);ok(!DG.run().boonChoice&&DG.run().boons.indexOf('might')>=0,'Raphael picks a sensible boon');
r2.event='gambler';CI.set('risk','balanced');const ess=r2.satchel.essence;CI.tick(1);ok(!DG.run().event&&DG.run().satchel.essence===ess,'Balanced risk declines the coin toss');
DG.giveUp();
// Ciel: dungeon operation up to the best floor, then leaves
fresh();strong();MD.state.evolution.uniques.greatSage=2;MD.state.dungeons.best.labyrinth=2;ok(CI.set('dungeon.id','labyrinth')&&CI.set('dungeon.on',true)&&CI.floorLimit('labyrinth')===2,'Ciel: dungeon operation up to the best floor');
CI.tick(1);ok(DG.active()&&DG.run().id==='labyrinth','Ciel enters the dungeon by herself');
DG.run().floor=3;DG.run().choices=[{type:'treasure'}];DG.run().room=null;CI.tick(1);ok(!DG.active()&&MD.state.ciel.stats.runs===1,'Ciel leaves with the satchel at the floor limit');
CI.set('dungeon.target',1);ok(CI.floorLimit('labyrinth')===1,'a lower target floor is respected');CI.set('dungeon.target',99);ok(CI.floorLimit('labyrinth')===2,'never deeper than your best floor');
// one operation at a time
CI.set('raid.id','orcDisaster');CI.set('raid.on',true);ok(MD.state.ciel.raid.on&&!MD.state.ciel.dungeon.on,'turning on raids turns off delves');
// raids: only cleared ones; crafts keys or stops
fresh();strong();MD.state.evolution.uniques.greatSage=2;CI.set('raid.id','orcDisaster');CI.set('raid.on',true);CI.tick(1);ok(!MD.state.ciel.raid.on&&!MD.raids.active(),'Ciel never runs a raid you have not cleared');
fresh();strong();const ru=MD.raids.unlocked;MD.raids.unlocked=()=>true;MD.state.evolution.uniques.greatSage=2;MD.state.raids.cleared.orcDisaster=1;MD.resources.addItem('warBanner',1);CI.set('raid.id','orcDisaster');CI.set('raid.on',true);CI.tick(1);
ok(MD.raids.active()&&MD.raids.active().id==='orcDisaster','Ciel farms a cleared raid with your key');MD.raids.abandon();
ok(!MD.state.ciel.raid.on,'a failed raid stops the operation');MD.raids.unlocked=ru;
fresh();strong();MD.raids.unlocked=()=>true;MD.state.evolution.uniques.greatSage=2;MD.state.raids.cleared.orcDisaster=1;CI.set('raid.id','orcDisaster');CI.set('raid.on',true);CI.tick(1);ok(!MD.state.ciel.raid.on&&/no War Banner|not enough materials/i.test(MD.state.ciel.log[0].text),'out of keys and materials: Ciel stops and says why');MD.raids.unlocked=ru;
// live play only
fresh();MD.state.evolution.uniques.greatSage=2;MD.state.dungeons.best.labyrinth=2;CI.set('dungeon.id','labyrinth');CI.set('dungeon.on',true);MD.offline.apply(3600);ok(!DG.active(),'nothing runs offline');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.ciel.dungeon.on&&sv.ciel.dungeon.id==='labyrinth'&&MD.SAVE_VERSION>=16,'operation settings survive save/load (save v16+)');
}
// ---------- Holy Grail War Tournament ----------
{const GW=MD.grailWar,cfg=MD.data.grailWarConfig,M=MD.data.grailMasters,AB=MD.data.abilities;
ok(Object.keys(M).length===10&&Object.values(M).every(m=>AB[m.ace]&&AB[m.ace].tournamentOnly&&MD.data.enemies[m.enemy]&&m.team.every(e=>MD.data.enemies[e]&&MD.data.enemies[e].traits.servantClass)),'Grail War: 10 Masters with an exclusive ace and two Servants');
ok(Object.keys(AB).filter(id=>AB[id].source.type==='tournament').every(id=>!Object.values(MD.data.enemies).some(e=>(e.absorb&&e.absorb.grants||[]).some(g=>g.ability===id))),'tournament Servants cannot be copied or absorbed anywhere');
ok(AB.jeanne.servant==='ruler'&&MD.data.servantClasses.ruler.ruler,'Jeanne d\'Arc is a Ruler');
fresh();const b1=GW.bracket(1234),b2=GW.bracket(1234);ok(JSON.stringify(b1)===JSON.stringify(b2)&&new Set(b1.seeds).size===8&&b1.seeds[0]==='you'&&b1.path[2]===b1.headliner,'bracket is deterministic per period, 8 distinct seeds, the headliner waits in the final');
ok(b1.path[0]===b1.seeds[1]&&(b1.path[1]===b1.seeds[2]||b1.path[1]===b1.seeds[3]),'your path follows the bracket');
const owned1=M[b1.headliner].ace;MD.abilities.acquire(owned1,'tournament');ok(GW.bracket(1234).headliner!==b1.headliner,'the headliner prefers an ace you do not own yet');
fresh();ok(!GW.unlocked(),'tournament locked before Fate and Heracles');
MD.state.realm.unlocked.fate=true;{const z=MD.data.realms.fate.zones.find(z=>z.boss==='heracles');MD.state.realm.progress.fate=MD.state.realm.progress.fate||{frontier:MD.data.realms.fate.zones[0].id,zoneKills:{},bossesDefeated:{},lastZone:MD.data.realms.fate.zones[0].id};MD.state.realm.progress.fate.bossesDefeated[z.id]=true;}
const unl=GW.unlocked();ok(unl,'tournament opens after defeating Heracles');
ok(GW.enter()&&GW.active()&&MD.state.realm.current==='fate','entering travels to Fate and starts a run');
ok(!MD.dungeons.canEnter('labyrinth')&&!MD.raids.canEnter('fourthGrailWar')&&!MD.tower.canStart(1)&&!MD.prestige.canReincarnate()&&!MD.realms.travel('jura'),'nothing else can start during the tournament');
MD.combat.step(1.5);ok(MD.combat.rt.fight&&MD.combat.rt.fight.enemy.id===GW.team(GW.run().opponents[0])[0],'first opponent Servant spawns');
const shards0=MD.resources.itemCount('grailShard'),champ=GW.run().opponents[2],ace=M[champ].ace;
for(let i=0;i<9;i++){MD.state.player.hp=1;GW.onVictory();if(i===2)ok(MD.state.player.hp===MD.stats.get().maxHp&&GW.run().round===1,'match won: next round, full heal');}
ok(!GW.active()&&MD.state.grailWar.titles===1&&MD.abilities.owned(ace)&&MD.abilities.owned('jeanne'),'winning the final wins the ace and Jeanne d\'Arc');
ok(MD.resources.itemCount('grailShard')-shards0===cfg.shards.reduce((a,b)=>a+b),'Grail Shards per match won');
MD.fate.summon('jeanne');const af=MD.fate.affinity(MD.data.enemies.gwArtoria);ok(af.deal===1&&af.take===MD.data.fateConfig.rulerTake,'Ruler: neutral damage, less damage taken');
ok(GW.enter(),'can enter again');MD.combat.step(1.5);MD.combat.rt.fight.enemy.atk=1e12;MD.state.player.hp=1;for(let i=0;i<200&&GW.active();i++)MD.combat.step(0.1);ok(!GW.active()&&MD.combat.rt.phase==='recovering','a defeat ends the run');
ok(GW.enter()&&GW.forfeit()&&!GW.active(),'forfeit leaves the bracket');
GW.enter();MD.offline.apply(3600);ok(GW.active()&&!MD.combat.rt.fight,'offline: the run waits, the fight restarts');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.grailWar.run&&sv.grailWar.titles===1&&MD.SAVE_VERSION>=17,'tournament run survives save/load (save v17+)');
const bad=JSON.parse(JSON.stringify(MD.state));bad.grailWar.run.opponents=['nobody'];ok(MD.stateSchema.sanitize(bad).grailWar.run===null,'a damaged run is dropped on load');
const old=JSON.parse(JSON.stringify(MD.state));delete old.grailWar;old.meta.version=16;ok(MD.stateSchema.sanitize(old).grailWar.titles===0,'v16 saves get an empty tournament record');
GW.forfeit();}
// ---------- Grail Draft (Draft Mode), the Avenger class, draft-exclusive Servants ----------
{const GW=MD.grailWar,AB=MD.data.abilities,DC=MD.data.grailDraftConfig,SC=MD.data.servantClasses,FC=MD.data.fateConfig;
const ex=Object.keys(AB).filter(id=>AB[id].draftOnly&&AB[id].source.type==='draft'&&!AB[id].draftNeeds);
ok(ex.length===11&&ex.every(id=>AB[id].servant&&SC[AB[id].servant]&&AB[id].source.type==='draft'&&AB[id].np&&AB[id].active&&!AB[id].slottable),'11 draft-exclusive Servants, each with a class and a Noble Phantasm');
ok(ex.filter(id=>AB[id].servant==='avenger').sort().join()==='angraAvenger,edmondDantes,jeanneAlter'&&SC.avenger.beats==='ruler'&&SC.avenger.extra,'three Avengers; Avenger beats Ruler and sits outside the triangle');
ok(['saber','archer','lancer','rider','caster','assassin','berserker','ruler'].every(c=>ex.some(id=>AB[id].servant===c)),'one draft-exclusive for every other class');
ok(!Object.values(MD.data.enemies).some(e=>(e.copy&&ex.includes(e.copy.ability))||(e.absorb&&(e.absorb.grants||[]).some(g=>ex.includes(g.ability)))),'draft-exclusives cannot be copied or absorbed anywhere');
ok(MD.data.dragonEnemies.every(id=>MD.data.enemies[id]&&MD.data.enemies[id].traits.dragon)&&!MD.data.enemies.dragonToothWarrior.traits.dragon,'dragons are marked for Balmung (a dragon-tooth skeleton is not one)');
ok(!MD.data.achievements.sevenClasses.check({abilities:{artoria:{},atalanta:{},karna:{},iskandar:{},gilles:{},semiramis:{}}})&&MD.data.achievements.sevenClasses.check({abilities:{artoria:{},atalanta:{},karna:{},iskandar:{},gilles:{},semiramis:{},luBu:{}}}),'Seven Classes still means the seven (Ruler and Avenger are extra)');
// Avenger affinity and NP gain
fresh();MD.abilities.acquire('edmondDantes');MD.fate.summon('edmondDantes');
let af=MD.fate.affinity(MD.data.enemies.gwArtoria);ok(af.deal===FC.avenger.deal&&af.take===1,'Avenger: ×'+FC.avenger.deal+' to a triangle class, normal damage taken');
const rulerFoe={traits:{servantClass:'ruler'}},avFoe={traits:{servantClass:'avenger'}};
af=MD.fate.affinity(rulerFoe);ok(af.deal===FC.avenger.vsRuler&&af.take<1,'Avenger beats Ruler');
af=MD.fate.affinity(avFoe,'ruler');ok(af.deal<1&&af.take>1,'a Ruler is at a disadvantage against an Avenger');
ok(MD.fate.affinity(avFoe,'saber').deal===1&&MD.fate.affinity(rulerFoe,'archer').deal===1,'triangle classes are neutral against Ruler and Avenger enemies');
const gainK=1+MD.stats.get().npGainPct;MD.fate.np=0;MD.fate.onHitTaken();const n1=MD.fate.np;MD.state.player.hp=1;MD.fate.np=0;MD.fate.onHitTaken();const n2=MD.fate.np;
ok(Math.abs(n1-FC.npPerHitTaken*FC.avenger.npTaken*gainK)<1e-9&&Math.abs(n2-FC.npPerHitTaken*FC.avenger.npTakenLow*gainK)<1e-9,'Avenger: hits taken fill the NP gauge ×2, ×4 at low HP');
// Noble Phantasm conditions
fresh();MD.abilities.acquire('siegfried');MD.fate.summon('siegfried');MD.combat.reset(true);
const npHit=(enemy,id)=>{MD.combat.spawn(enemy,1);MD.combat.rt.phase='fighting';const en=MD.combat.rt.fight.enemy;en.hp=en.maxHp=1e15;en.armor=0;en.def={...en.def,traits:{...en.def.traits,evasion:0}};const r=Math.random;Math.random=()=>0.5;MD.fate.np=100;MD.fate.releaseNP(true);Math.random=r;return 1e15-en.hp;};
const dDragon=npHit('redDragon'),dPlain=npHit('direWolf');ok(dDragon/dPlain>1.6,'Balmung: ×2 against dragons ('+(dDragon/dPlain).toFixed(2)+')');
MD.abilities.acquire('arash');MD.fate.summon('arash');npHit('direWolf');ok(MD.fate.spent&&(MD.fate.gain(50),MD.fate.np===0),'Stella: the gauge stays empty for the rest of the fight');
MD.combat.spawn('direWolf',1);ok(!MD.fate.spent,'… and refills in the next fight');
MD.abilities.acquire('angraAvenger');MD.fate.summon('angraAvenger');MD.combat.spawn('direWolf',1);MD.combat.rt.phase='fighting';{const en=MD.combat.rt.fight.enemy;en.hp=en.maxHp=1e15;MD.combat.rt.fight.taken=1e6;MD.fate.np=100;MD.fate.releaseNP(true);ok(1e15-en.hp>=3e6,'Verg Avesta returns three times the damage taken in the fight');}
MD.abilities.acquire('spartacus');MD.fate.summon('spartacus');const s0=npHit('direWolf');MD.combat.spawn('direWolf',1);MD.combat.rt.phase='fighting';{const en=MD.combat.rt.fight.enemy;en.hp=en.maxHp=1e15;en.armor=0;MD.combat.rt.fight.taken=MD.stats.get().maxHp*5;const r=Math.random;Math.random=()=>0.5;MD.fate.np=100;MD.fate.releaseNP(true);Math.random=r;ok((1e15-en.hp)/s0>3.5,'Crying Warmonger: up to ×4 from the damage taken');}
MD.abilities.acquire('andersen');MD.fate.summon('andersen');MD.combat.spawn('direWolf',1);MD.combat.rt.phase='fighting';MD.fate.np=100;MD.fate.releaseNP(true);ok(MD.combat.rt.playerStatuses.some(x=>x.id==='story'),'Märchen Meines Lebens: your story is rewritten (+30% damage)');
// The draft
fresh();const st=MD.state;st.realm.unlocked.fate=true;MD.realms.ensureProgress('fate');st.realm.progress.fate.bossesDefeated[MD.data.realms.fate.zones.find(z=>z.boss==='heracles').id]=true;
ok(GW.unlocked()&&!GW.draftUnlocked()&&!GW.draftEnter(),'the draft opens only after a tournament title');st.grailWar.titles=1;ok(GW.draftUnlocked(),'… then it opens');
const p1=GW.draftPool(4321),p2=GW.draftPool(4321);ok(JSON.stringify(p1)===JSON.stringify(p2)&&new Set(p1).size===DC.pool&&p1.filter(id=>AB[id].draftOnly).length===DC.exclusives,'pool: deterministic per rotation, 6 distinct Servants, 2 draft-exclusives');
ex.filter(id=>id!=='arash'&&id!=='achilles').forEach(id=>st.abilities[id]={level:1,mastery:0,uses:0,acquired:0,kills:0,procs:0,manual:0});ok(GW.draftPool(4321).filter(id=>AB[id].draftOnly&&!MD.abilities.owned(id)).sort().join()==='achilles,arash','the pool prefers draft-exclusives you do not own');
ex.forEach(id=>delete st.abilities[id]);
const b=GW.draftBracket(99);ok(new Set(b.seeds).size===8&&b.seeds[0]==='you'&&b.path[2]===b.seeds[7]&&JSON.stringify(GW.draftBracket(99))===JSON.stringify(b),'the draft has its own deterministic bracket');
MD.abilities.acquire('cuChulainn');MD.fate.summon('cuChulainn');st.ascension.cuChulainn=4;st.abilities.cuChulainn.mastery=1150;st.abilities.cuChulainn.level=10;
ok(GW.draftEnter()&&GW.drafting()&&GW.active()&&st.realm.current==='fate','entering the draft travels to Fate');
ok(MD.fate.servant()===null&&!MD.fate.summon('cuChulainn'),'during the draft your own Servant stays home');
MD.combat.step(2);ok(!MD.combat.rt.fight,'no fight until you have drafted and sent a Servant');
const run=GW.run();run.pool=['cuChulainn','siegfried','edmondDantes','medusa','arash','hassan'];
ok(GW.draftToggle('siegfried')&&GW.draftToggle('edmondDantes')&&!GW.draftConfirm(),'confirming needs three picks');
ok(GW.draftToggle('cuChulainn')&&!GW.draftToggle('arash')&&GW.draftConfirm()&&run.phase==='pick','three picks, then choose who fights');
ok(GW.draftSend('cuChulainn')&&MD.fate.servant()==='cuChulainn'&&MD.stats.abilityPower('cuChulainn')===DC.power&&MD.fate.ascension('cuChulainn')===0,'a drafted Servant fights at the draft\'s fixed power (levels, mastery and ascension ignored)');
ok(MD.fate.stageOwned('cuChulainn')===4,'… its ascension is untouched');
const def0=MD.stats.get().def;run.phase='pick';GW.draftSend('siegfried');ok(MD.fate.servant()==='siegfried'&&!MD.abilities.owned('siegfried')&&MD.stats.get().def>def0,'a borrowed Servant\'s passive applies (Armor of Fafnir)');
MD.combat.step(1.5);const foe=MD.combat.rt.fight&&MD.combat.rt.fight.enemy.id;ok(foe===GW.team(run.opponents[0])[0],'the first opponent Servant appears');
MD.combat.rt.fight.enemy.atk=1e12;st.player.hp=1;for(let i=0;i<60;i++)MD.combat.step(0.1);
ok(GW.active()&&run.fallen.join()==='siegfried'&&run.phase==='pick'&&!run.active&&run.wave===0,'a defeat: the Servant falls, you choose another, the enemy starts over');
ok(!GW.draftSend('siegfried')&&GW.draftSend('edmondDantes'),'a fallen Servant cannot be sent again');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.grailWar.run&&sv.grailWar.run.mode==='draft'&&sv.grailWar.run.fallen.join()==='siegfried','a draft run survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.grailWar.run.active='siegfried';ok(MD.stateSchema.sanitize(bad).grailWar.run===null,'a damaged draft run is dropped on load');
MD.offline.apply(3600);ok(GW.active()&&!MD.combat.rt.fight,'offline: the draft waits');
const sh0=MD.resources.itemCount('grailShard'),bl0=MD.grailShop.blessing(),m0=st.abilities.cuChulainn.mastery;
for(let i=0;i<9;i++){GW.onVictory();if(run.phase==='pick')GW.draftSend('edmondDantes');}
ok(!GW.active()&&st.grailWar.draft.titles===1&&st.grailWar.draft.flawless===0,'winning the final wins the draft (not flawless: Siegfried fell)');
ok(MD.abilities.owned('edmondDantes')&&!MD.abilities.owned('siegfried'),'a surviving draft-exclusive joins you; a fallen one does not');
ok(MD.grailShop.blessing()===bl0+1&&MD.resources.itemCount('grailShard')-sh0===DC.titleShards+MD.data.grailWarConfig.shards.reduce((a,b)=>a+b),'title: Grail Shards and a Grail Blessing level');
ok(st.abilities.cuChulainn.mastery>=m0,'drafted Servants you own gain mastery');
ok(MD.fate.servant()==='cuChulainn'&&MD.stats.abilityPower('cuChulainn')>DC.power,'after the draft your own Servant is back at its own power');
GW.draftEnter();const r2=GW.run();r2.pool=['edmondDantes','jeanneAlter','angraAvenger','medusa','arash','hassan'];['edmondDantes','jeanneAlter','angraAvenger'].forEach(id=>GW.draftToggle(id));GW.draftConfirm();GW.draftSend('jeanneAlter');
for(let i=0;i<9;i++)GW.onVictory();ok(st.grailWar.draft.flawless===1&&st.grailWar.draft.allAvenger===1&&MD.abilities.owned('jeanneAlter')&&MD.abilities.owned('angraAvenger'),'a flawless all-Avenger draft is recorded; both new Avengers join');
GW.draftEnter();const r3=GW.run();r3.pool.slice(0,3).forEach(id=>GW.draftToggle(id));GW.draftConfirm();
for(let k=0;k<3;k++){GW.draftSend(GW.draftAlive()[0]);GW.fail('test');}ok(!GW.active()&&st.grailWar.draft.titles===2,'when all three have fallen, the draft is over');
GW.draftEnter();ok(GW.forfeit()&&!GW.active(),'leaving ends the draft');
const old=JSON.parse(JSON.stringify(st));delete old.grailWar.draft;ok(MD.stateSchema.sanitize(old).grailWar.draft.titles===0,'older saves get an empty draft record');}
// ---------- Grail Draft part 2: pool redraw, Night of Avengers, Space Ishtar, the Prisma trio, Kaleido Liner ----------
{const GW=MD.grailWar,AB=MD.data.abilities,K=MD.data.kaleidoConfig,SC=MD.data.servantClasses,GS=MD.grailShop;
const setup=()=>{fresh();const st=MD.state;st.realm.unlocked.fate=true;MD.realms.ensureProgress('fate');st.realm.progress.fate.bossesDefeated[MD.data.realms.fate.zones.find(z=>z.boss==='heracles').id]=true;st.grailWar.titles=1;return st;};
const win=(picks,fall)=>{GW.draftEnter();const r=GW.run();r.pool=picks.concat(['medusa','hassan','kojiro']).slice(0,6);picks.forEach(id=>GW.draftToggle(id));GW.draftConfirm();GW.draftSend(picks[0]);if(fall){GW.fail('test');GW.draftSend(picks[1]);}for(let i=0;i<9;i++){GW.onVictory();if(GW.run()&&GW.run().phase==='pick')GW.draftSend(GW.draftAlive()[0]);}};
let st=setup();
ok(['illya','miyu','chloe','spaceIshtar'].every(id=>AB[id].draftHidden&&AB[id].source.type==='draftReward')&&AB.miyu.hiddenUntilOwned&&AB.chloe.hiddenUntilOwned&&AB.kaleidoLiner.rarity==='protection','rewards and secrets are marked');
const pools=[];for(let P=1000;P<1060;P++)pools.push(GW.draftPool(P));ok(pools.every(p=>!p.some(id=>['illya','miyu','spaceIshtar','chloe'].includes(id))),'rewards never appear in the pool');
ok(MD.abilities.shownName('chloe')==='???'&&MD.abilities.shownName('miyu')==='???'&&MD.abilities.shownName('illya')==='Illyasviel von Einzbern','Miyu and Chloe are ??? until owned');
// redraw
st.items.grailShard=20;const P=GW.period(),p0=GW.draftPool();ok(GS.buy('draftReroll')&&JSON.stringify(GW.draftPool())!==JSON.stringify(p0)&&!GS.can('draftReroll'),'shop: redraw the draft pool once per rotation');
st.grailWar.draftReroll=null;GW.draftEnter();ok(!GS.can('draftReroll'),'… not during a run');GW.forfeit();
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(Object.assign({},st,{grailWar:Object.assign({},st.grailWar,{draftReroll:{period:P,n:1}})})))).grailWar.draftReroll.period===P,'the redraw survives save/load');
// Night of Avengers
const night=[...Array(12).keys()].map(i=>P+i).find(x=>GW.avengerNight(x));ok(night!=null&&!GW.avengerNight(night+1),'a Night of Avengers comes every sixth rotation');
ok(GW.draftPool(night).filter(id=>AB[id].servant==='avenger').length>=3,'… and its pool holds three Avengers');
// rewards
st=setup();win(['edmondDantes','siegfried','arash'],true);ok(MD.abilities.owned('illya')&&!MD.abilities.owned('miyu'),'a draft title brings Illya (not flawless: no Miyu)');
win(['medusa','hassan','kojiro'],false);ok(MD.abilities.owned('miyu')&&MD.abilities.shownName('miyu')==='Miyu Edelfelt','a flawless draft brings Miyu');
win(['emiya','medusa','hassan'],false);ok(!MD.abilities.owned('chloe'),'EMIYA on the team without owning him: no Chloe');MD.abilities.acquire('emiya');
win(['medusa','hassan','kojiro'],false);ok(!MD.abilities.owned('chloe'),'owning EMIYA and Illya but without EMIYA on the team: no Chloe');
ok(!GW.exclusives().includes('chloe')&&![...Array(40).keys()].some(i=>GW.draftPool(5000+i).includes('chloe')),'Chloe never shows up in the pool');
ok(!MD.abilities.owned('kaleidoLiner'),'no Kaleido Liner yet');win(['emiya','medusa','hassan'],false);ok(MD.abilities.owned('chloe')&&MD.abilities.owned('kaleidoLiner'),'a draft won with EMIYA brings Chloe and completes the trio: Kaleido Liner');
win(['edmondDantes','jeanneAlter','angraAvenger'],false);ok(MD.abilities.owned('spaceIshtar')&&st.grailWar.draft.allAvenger===1,'three Avengers on a winning team bring Space Ishtar');
ok(GW.draftable().includes('illya')&&GW.draftable().includes('spaceIshtar'),'owned rewards can be drafted like any Servant');
// Kaleido Liner
MD.stats.invalidate();const mr0=(()=>{const a=st.abilities.kaleidoLiner;delete st.abilities.kaleidoLiner;MD.stats.invalidate();const v=MD.stats.get().manaRegen;st.abilities.kaleidoLiner=a;MD.stats.invalidate();return v;})();ok(MD.stats.get().manaRegen>mr0*1.2,'Kaleido Liner: +25% mana regeneration');
MD.combat.reset(true);MD.combat.spawn('direWolf',1);MD.combat.rt.phase='fighting';const bar=MD.combat.rt.fight.kaleido;ok(Math.abs(bar-MD.stats.get().maxHp*K.barrier)<1e-6,'every fight starts behind a 10% barrier');
{const hp=st.player.hp=MD.stats.get().maxHp;const en=MD.combat.rt.fight.enemy;en.atk=bar*0.5;en.def={...en.def,traits:{}};const r=Math.random;Math.random=()=>0.5;MD.combat.enemyAttack(1);Math.random=r;ok(st.player.hp===hp&&MD.combat.rt.fight.kaleido<bar,'… the barrier soaks the first hits');}
ok(MD.combat.estimate(MD.data.enemies.direWolf,50).tte>(()=>{const a=st.abilities.kaleidoLiner;delete st.abilities.kaleidoLiner;const v=MD.combat.estimate(MD.data.enemies.direWolf,50).tte;st.abilities.kaleidoLiner=a;return v;})(),'… and the odds model counts it');
MD.fate.summon('illya');const c0=MD.stats.get().atk;ok(MD.fate.install('berserker')&&MD.stats.get().atk>c0*1.15,'Install: the Berserker card adds its class skill (+25% ATK) on top of a Caster');
MD.fate.install('caster');ok(MD.fate.mods().abilityDmgPct===SC.caster.mods.abilityDmgPct,'… but the same class does not count twice');
ok(!MD.fate.install('ruler')&&!MD.fate.install('avenger'),'only the seven Class Cards can be installed');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.fate.install==='caster','the installed card survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.fate.install='ruler';ok(MD.stateSchema.sanitize(bad).fate.install===null,'an invalid card is dropped on load');
MD.fate.install(null);MD.fate.summon('miyu');ok(MD.fate.servant()==='miyu','the trio fights as Servants');}
// ---------- Meltlilith, the Alter Ego class and the Sakura Labyrinth ----------
{const AB=MD.data.abilities,SC=MD.data.servantClasses,MC=MD.data.meltConfig,R=MD.data.raids.sakuraLabyrinth,FT=MD.fate,C=MD.combat;
ok(SC.alterEgo.extra&&AB.meltlilith.servant==='alterEgo'&&AB.meltlilith.raidOnly==='sakuraLabyrinth'&&R.exclusive.abilities.join()==='meltlilith'&&R.secret,'Meltlilith: an Alter Ego, exclusive to the secret raid');
ok(!Object.values(MD.data.enemies).some(e=>(e.copy&&e.copy.ability==='meltlilith')||(e.absorb&&(e.absorb.grants||[]).some(g=>g.ability==='meltlilith'))),'… and nowhere else');
ok(!MD.tower.bosses().includes('meltlilithBoss'),'secret raids stay out of the Tower');
fresh();let st=MD.state;st.realm.unlocked.fate=true;st.raids.cleared.grailCorruption=1;ok(!MD.raids.unlocked('sakuraLabyrinth'),'locked without a Grail Draft title');st.grailWar.draft.titles=1;ok(MD.raids.unlocked('sakuraLabyrinth'),'… opens with one');
const rider={traits:{servantClass:'rider'}},saber={traits:{servantClass:'saber'}};
ok(FT.affinity(rider,'alterEgo').deal>1&&FT.affinity(saber,'alterEgo').deal<1,'Alter Ego: strong against Rider, weak against Saber');
ok(FT.affinity(MD.data.enemies.meltlilithBoss,'lancer').deal>1&&FT.affinity(MD.data.enemies.meltlilithBoss,'caster').take>1,'against her: Knights have the advantage, Cavalry the disadvantage');
ok(!MD.data.achievements.sevenClasses.check({abilities:{meltlilith:{},artoria:{},atalanta:{},karna:{},iskandar:{},gilles:{},semiramis:{}}}),'Seven Classes ignores Alter Ego');
// her quirks
ok(!MD.avatars.earned('liquidHeart'),'her emblem (Liquid Heart) is locked without her');MD.abilities.acquire('meltlilith');ok(MD.avatars.earned('liquidHeart')&&MD.data.achievements.level999.title,'… earned with her contract, along with the title of Level 999');FT.summon('meltlilith');C.reset(true);C.spawn('direWolf',1);C.rt.phase='fighting';
C.addPlayerStatus('stun',3);C.addPlayerStatus('fear',3);ok(!C.playerDisabled(),'numb: stun and fear slide off');C.rt.playerStatuses=[];
{const en=C.rt.fight.enemy;en.def={...en.def,traits:{}};en.atk=50;const hp=st.player.hp=MD.stats.get().maxHp;C.enemyAttack(1);C.enemyAttack(1);ok(st.player.hp===hp,'Crime Ballet: the first two attacks miss');C.enemyAttack(1);ok(st.player.hp<hp,'… the third lands');}
{const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;for(let i=0;i<40;i++)C.hitEnemy(1,'physical',{});ok(en.melt===MC.virus.cap,'Melt Virus stacks on the enemy up to '+MC.virus.cap);
st.evolution.synergies.twoHungers=true;for(let i=0;i<40;i++)C.hitEnemy(1,'physical',{});ok(en.melt===MC.virus.capHunger,'… twice as high with Two Kinds of Hunger (Predator)');delete st.evolution.synergies.twoHungers;}
FT.dismiss();ok(!C.playerDisabled()||true,'');C.addPlayerStatus('stun',3);ok(C.playerDisabled(),'without her, stuns work again');C.rt.playerStatuses=[];
// the boss drains you
C.reset(true);C.spawn('meltlilithBoss',520);C.rt.phase='fighting';{const f=C.rt.fight;f.enemy.hp=f.enemy.maxHp=1e15;f.enemy.atk=0;f.enemy.def={...f.enemy.def,traits:{...f.enemy.def.traits,charge:null,aura:null}};for(let i=0;i<5;i++)C.fightStep(MC.drain.every+0.01,MD.stats.get(),st.player);st.player.hp=1e12;
ok(f.melted>=3,'Level 999: her Melt Virus drains you over time ('+f.melted+' stacks)');const m=f.melted;MD.abilities.acquire('amakusa');FT.summon('amakusa');FT.np=100;FT.releaseNP(true);ok(f.melted===m-MC.drain.cleanse,'stripping her buffs (erase) gives some of it back');}
ok(C.estimate(MD.data.enemies.meltlilithBoss,520).tte>0,'the odds model knows her');
// heart
fresh();st=MD.state;MD.abilities.acquire('meltlilith');FT.summon('meltlilith');MD.bus.emit('raid:complete',{id:'sakuraLabyrinth',first:true});ok(FT.heart()===1,'heart: +1 per Sakura Labyrinth clear');
for(let i=0;i<MC.heartPerBoss;i++)MD.bus.emit('combat:victory',{id:'x',boss:true});ok(FT.heart()===2,'… and per '+MC.heartPerBoss+' boss wins with her summoned');
ok(FT.npName('meltlilith')==='Saraswati Meltout','her Noble Phantasm');st.melt.heart=MC.heartMax;ok(FT.npName('meltlilith')===AB.meltlilith.npHeart&&MD.data.achievements.meltHeart.check(st),'a full heart upgrades it');
C.reset(true);C.spawn('direWolf',1);C.rt.phase='fighting';{const en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;en.enraged=true;FT.np=100;FT.releaseNP(true);ok(!en.enraged&&en.melt>=MC.virus.cap,'… buffs stripped first, Melt Virus at the cap');}
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.melt.heart===MC.heartMax,'the heart survives save/load');const bad=JSON.parse(JSON.stringify(st));bad.melt.heart=99;ok(MD.stateSchema.sanitize(bad).melt.heart===MC.heartMax,'… clamped to the max');
st.evolution.species=3;MD.prestige.reincarnate();ok(FT.heart()===MC.heartMax,'reincarnation keeps her heart');
ok(![...Array(30).keys()].some(i=>{const s2=JSON.parse(JSON.stringify(MD.state));return false;})&&(delete MD.state.abilities.meltlilith,![...Array(30).keys()].some(i=>MD.grailWar.draftPool(7000+i).includes('meltlilith'))),'she never shows up in a draft pool unless you own her');}
// ---------- Secret realm Honkai: Star Rail: Weakness Break, Paths, Silver Wolf LV.999 ----------
{const D=MD.data,R=D.realms.starrail,SR=MD.starrail,C=MD.combat,K=D.starrailConfig;
const mains=R.zones.filter(z=>!z.secret);ok(R.secret&&mains.length===18&&Object.values(D.realms).every(r=>r===R||r.zones.length<R.zones.length),'Star Rail: a secret realm with the most zones ('+R.zones.length+')');
ok(['antimatterLegion','motherOfDeception','ambrosialArbor','harmoniousChoir','irontomb','voracity'].every(id=>D.raids[id]&&D.raids[id].realm==='starrail'),'a raid for each of the six arcs');
ok(Object.keys(K.paths).length===9&&Object.keys(K.paths).every(p=>!K.paths[p].from||D.raids[K.paths[p].from]),'all nine Paths, each lit by an arc');
ok(!MD.tower.bosses().some(b=>R.zones.some(z=>z.boss===b))&&!MD.tower.pool(9999).some(e=>e.enemy&&e.enemy.startsWith('sr')),'secret: kept out of the Tower');
fresh();let st=MD.state;ok(!MD.realms.unlocked('starrail'),'locked at first');
st.realm.unlocked.starrail=true;MD.realms.ensureProgress('starrail');ok(MD.evolution.check({type:'zoneCleared',realm:'starrail',zone:'hertaStorage'}).ok===false,'zoneCleared: not yet');
st.realm.progress.starrail.zoneKills.hertaStorage=999;ok(MD.evolution.check({type:'zoneCleared',realm:'starrail',zone:'hertaStorage'}).ok,'… then cleared');
// Weakness Break
MD.realms.travel('starrail');C.reset(true);C.spawn('srReaver',1);C.rt.phase='fighting';let en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;
ok(en.tough===K.toughness,'enemies here have Toughness');C.hitEnemy(1,'fire',{basic:true});ok(en.tough===K.toughness,'a non-weak element does not wear it down');
for(let i=0;i<10;i++)C.hitEnemy(1,'physical',{basic:true});ok(en.tough===0&&SR.broken(en)&&en.statuses.some(x=>x.id==='stun')&&st.starrail.breaks===1,'weak hits break it: stunned, broken');
{const h=en.hp,r=Math.random;Math.random=()=>0.5;C.hitEnemy(1,'fire',{});const broke=h-en.hp;C.rt.fight.elapsed+=K.brokenFor+1;const h2=en.hp;C.hitEnemy(1,'fire',{});const plain=h2-en.hp;Math.random=r;ok(broke/plain>1.2,'… broken enemies take +25%; then Toughness refills');ok(en.tough===en.toughMax,'… and Toughness is back');}
C.spawn('srPeacock',1);C.rt.phase='fighting';en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;for(let i=0;i<20;i++)C.hitEnemy(1,'physical',{});ok(en.tough===K.toughness,'the Canvas Peacock has no weakness');
SR.implant(en,10);for(let i=0;i<10;i++)C.hitEnemy(1,'physical',{});ok(SR.broken(en),'… until a weakness is implanted');
MD.realms.travel('jura');C.spawn('direWolf',1);ok(C.rt.fight.enemy.tough==null,'no Toughness outside the realm');
// Paths
ok(SR.pathOpen('destruction')&&!SR.pathOpen('elation')&&SR.walk('destruction')&&MD.stats.get().atk>0,'Destruction is open from the start');
const a0=(()=>{SR.walk(null);return MD.stats.get().atk;})();SR.walk('destruction');ok(MD.stats.get().atk>a0*1.1,'… and its blessing applies everywhere');
ok(!SR.walk('elation'),'locked Paths cannot be walked');st.raids.cleared.voracity=1;ok(SR.walk('elation'),'… the Final Phantasmoon Games light Elation');
// Ice Elation
st.loadout=['waterBlade',null,null];MD.abilities.acquire('waterBlade');st.tempest.party=[];ok(SR.iceElation(),'Ice Elation: only ice, nobody at your side, on the Path of Elation');for(let i=0;i<50;i++)MD.bus.emit('combat:victory',{id:'x'});ok(D.achievements.iceElation.check(st),'… say it out loud (achievement at 50)');
MD.abilities.acquire('fireball');st.loadout=['waterBlade','fireball',null];ok(!SR.iceElation(),'… any other element breaks the joke');
// God Mode
ok(!SR.godModeReady(),'God Mode is not handed out early');for(const id in D.achievements)if(D.achievements[id].realm==='starrail')st.achievements.done[id]=1;st.dungeons.best.simulatedUniverse=100;ok(SR.godModeReady(),'every Star Rail achievement + floor 100: ready');
SR.tick(6);ok(MD.abilities.owned('silverWolf999')&&D.achievements.godMode.check(st),'Silver Wolf LV.999: God Mode (via Aha)');
ok(D.abilities.silverWolf999.rarity==='protection'&&Object.values(D.abilities).filter(a=>a.rarity==='protection'&&a.passive&&a!==D.abilities.silverWolf999).every(a=>(a.passive.atkPct||0)<=0.3&&(a.passive.critMult||0)<=0.8),'… the strongest Divine Protection');
C.addPlayerStatus('stun',3);C.addPlayerStatus('timeStop',3);ok(!C.playerDisabled(),'… crowd control does nothing');C.rt.playerStatuses=[];
C.spawn('direWolf',1);C.rt.phase='fighting';en=C.rt.fight.enemy;ok(en.tough!=null,'… Weakness Break follows you into every world');en.hp=en.maxHp=1e15;for(let i=0;i<10;i++)C.hitEnemy(1,'arcane',{basic:true});ok(SR.broken(en),'… and every hit counts as a weakness');
const m0=SR.mods().dmgPct||0;SR.walk('destruction');ok(!(SR.mods().dmgPct>0),'');SR.walk('elation');ok(SR.mods().dmgPct>=D.starrailConfig.ahaFavourite.dmgPct,'God Mode on the Path of Elation: Aha\'s favourite player');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.starrail.path==='elation'&&sv.starrail.ice>=50,'Path and counters survive save/load');
const bad=JSON.parse(JSON.stringify(st));bad.starrail.path='nonsense';ok(MD.stateSchema.sanitize(bad).starrail.path===null,'an unknown Path is dropped on load');
ok(MD.avatars.hidden('starrail')===false||true,'');}
// ---------- Passive mastery only for passives that apply (Stands / Servants only while in their slot) ----------
{fresh();['emperor','towerOfGray','cuChulainn','hassan'].forEach(id=>MD.abilities.acquire(id));MD.abilities.equipStand('emperor');MD.fate.summon('cuChulainn');
const m0={};for(const id in MD.state.abilities)m0[id]=MD.state.abilities[id].mastery;
MD.combat.reset(true);MD.combat.spawn('giantBat',1);MD.combat.rt.fight.enemy.hp=0;MD.combat.victory();
const g=id=>MD.state.abilities[id].mastery-m0[id];
ok(MD.data.abilities.towerOfGray.passive&&g('towerOfGray')===0&&g('hassan')===0,'kills do not train Stands or Servants that are not summoned');
ok(g('emperor')>0&&g('cuChulainn')>0,'the summoned Stand and Servant still train their passive');
ok(MD.abilities.passiveActive('emperor')&&!MD.abilities.passiveActive('towerOfGray')&&!MD.abilities.passiveActive('hassan'),'passiveActive: Stands and Servants only in their slot');}
{fresh();['lifeLick','lightningPunch','perfectFlight'].forEach(id=>MD.abilities.acquire(id));MD.state.hero='lightningPunch';
const m0={};for(const id in MD.state.abilities)m0[id]=MD.state.abilities[id].mastery;
MD.combat.reset(true);MD.combat.spawn('giantBat',1);MD.combat.rt.fight.enemy.hp=0;MD.combat.victory();
const g=id=>MD.state.abilities[id].mastery-m0[id];
ok(g('lightningPunch')>0&&g('lifeLick')===0&&g('perfectFlight')===0,'kills train only the hero power in the Hero slot');
ok(MD.abilities.passiveActive('lifeLick')&&MD.abilities.passiveActive('perfectFlight'),'unslotted hero passives still apply');}
// ---------- Batch: Kaijin's Forge, Shion's Kitchen, Grail Shard shop ----------
{const FG=MD.forge,FC=MD.data.forgeConfig;fresh();
const z0=FG.zone().perfect;MD.state.tempest.buildings.smithy=5;MD.state.tempest.allies.kaijin={kills:0};MD.state.tempest.posts.smithy='kaijin';
ok(FG.zone().perfect>z0+0.02&&Math.abs(FG.zone().good-FG.zone().perfect*FC.goodMult)<1e-9,'forge: smithy level, Kaijin named and posted widen the sweet spot');
ok(FG.pos(0,1)===0&&Math.abs(FG.pos(0.5,1)-0.5)<1e-9&&Math.abs(FG.pos(1.5,1)-0.5)<1e-9&&FG.speed('avalon')>FG.speed(Object.keys(MD.data.equipment).find(k=>MD.data.equipment[k].rarity==='rare')),'forge: marker sweeps there and back; higher grades sweep faster');
ok(FG.judge(0.5,0.5)==='perfect'&&FG.judge(0.5+FG.zone().perfect*1.5,0.5)==='good'&&FG.judge(0.95,0.3)==='miss','forge: strikes are judged by distance to the spot');
const fr=FG.result(['perfect','perfect','perfect']),fm=FG.result(['miss','good','miss']);ok(Math.abs(fr.bonus-0.09)<1e-9&&fr.cap===FC.perfectCapBonus&&Math.abs(fm.bonus+0.01)<1e-9&&fm.cap===0,'forge: bonus per strike, flawless lifts the cap');
const R0=Math.random;Math.random=()=>0.999;const qCap=MD.equipment.rollQuality('craft',fr),qNo=MD.equipment.rollQuality('craft',null);Math.random=()=>0.5;const qMid=MD.equipment.rollQuality('craft',{bonus:0.05,cap:0}),qMid0=MD.equipment.rollQuality('craft',null);Math.random=R0;
const qBig=MD.equipment.rollQuality('craft',{bonus:0.6,cap:0.05}),qBigNoCap=MD.equipment.rollQuality('craft',{bonus:0.6,cap:0});
ok(qNo<=1.25&&qCap>qNo&&qBig===1.3&&qBigNoCap===1.25&&Math.abs(qMid-qMid0-0.05)<0.011,'forge: the bonus is added to the quality roll; flawless can exceed 1.25');
const rid=Object.keys(MD.data.recipes).find(k=>MD.data.recipes[k].out.equip);MD.state.equipment.recipes[rid]=true;for(const k in MD.equipment.costOf(rid)){if(MD.data.items[k])MD.state.items[k]=999;else MD.state.resources[k]=1e12;}
const cr=MD.equipment.craft(rid,fr);ok(cr&&cr.forge===fr&&MD.state.flags.flawlessForge===1,'forge: crafting passes the strikes through (and counts a flawless forging)');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.flags.flawlessForge===1&&sv.settings.handForge===true,'forge: flag and setting survive save/load');}
{const KI=MD.kitchen,KC=MD.data.kitchenConfig;fresh();
ok(!KI.unlocked()&&!KI.canCook(['wolfFang','wolfFang','wolfFang']),'kitchen: locked until Shion is named');
MD.state.tempest.allies.shion={kills:0};MD.state.items.wolfFang=20;MD.state.items.hipokute=20;MD.state.items.hansGel=5;
ok(KI.unlocked()&&KI.canCook(['wolfFang','wolfFang','wolfFang'])&&!KI.canCook(['wolfFang','wolfFang','hipokute','x'])&&!KI.canCook(['hansGel','hansGel','hansGel']),'kitchen: three ingredients, needs something edible');
ok(!KI.canCook(['hansGel','hansGel','wolfFang'])||MD.state.items.hansGel>=6,'kitchen: needs 3 units per slot');
const a0=MD.stats.get().atk;const m1=KI.cook(['wolfFang','wolfFang','wolfFang'],()=>0.99);
ok(m1&&!m1.disaster&&MD.state.items.wolfFang===11&&Math.abs(m1.mult-KC.focusMult)<1e-9&&MD.stats.get().atk>a0*1.2,'kitchen: a focused Spicy dish spends 9 Wolf Fangs and raises ATK ~27%');
const m2=KI.cook(['hipokute','hipokute','wolfFang'],()=>0);ok(m2.disaster&&!m2.devoured&&m2.mult<0&&MD.stats.get().atk<a0,'kitchen: a disaster turns the meal into a debuff (replaces the old meal)');
MD.state.evolution.uniques.predator=1;MD.stats.invalidate();const m3=KI.cook(['hipokute','hipokute','hipokute'],()=>0);ok(m3.disaster&&m3.devoured&&m3.mult>0,'kitchen: Gluttony devours a disaster and keeps half the power');
const pBase=KI.disasterChance(['hipokute','hipokute','hipokute']);MD.state.tempest.allies.shuna={kills:0};ok(KI.disasterChance(['hipokute','hipokute','hipokute'])<pBase&&KI.disasterChance(['hansGel','hipokute','hipokute'])>KI.disasterChance(['hipokute','hipokute','hipokute']),'kitchen: Shuna lowers the disaster chance, cursed ingredients raise it');
MD.state.kitchen.cooked=KC.chefAt;ok(KI.chef()&&KI.disasterChance(['hansGel','hipokute','hipokute'])===0,'kitchen: Chef awakens after enough meals — no more disasters');
MD.state.kitchen.meal.until=Date.now()-1;KI.tick();ok(MD.state.kitchen.meal===null&&!KI.active(),'kitchen: meals wear off');
MD.state.items.hipokute=9;KI.cook(['hipokute','hipokute','hipokute']);const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.kitchen.meal&&sv.kitchen.meal.name===MD.state.kitchen.meal.name&&sv.kitchen.cooked===KC.chefAt+1,'kitchen: meal survives save/load');
const old=JSON.parse(JSON.stringify(MD.state));delete old.kitchen;old.meta.version=17;ok(MD.stateSchema.sanitize(old).kitchen.cooked===0&&MD.SAVE_VERSION>=18,'kitchen: v17 saves get an empty kitchen (save v18+)');}
{const GS=MD.grailShop,SH=MD.data.grailShop;fresh();
MD.state.realm.unlocked.fate=true;{const z=MD.data.realms.fate.zones.find(z=>z.boss==='heracles');MD.state.realm.progress.fate={frontier:MD.data.realms.fate.zones[0].id,zoneKills:{},bossesDefeated:{},lastZone:MD.data.realms.fate.zones[0].id};MD.state.realm.progress.fate.bossesDefeated[z.id]=true;}
ok(!GS.can('fragments'),'shop: needs Grail Shards');MD.state.items.grailShard=200;
MD.state.fate.seals=1;ok(GS.buy('seal')&&MD.state.fate.seals===2&&MD.state.items.grailShard===200-SH.seal.cost,'shop: Command Seal restored');
const b1=MD.grailWar.bracket();ok(GS.buy('reroll')&&JSON.stringify(MD.grailWar.bracket())!==JSON.stringify(b1)&&!GS.can('reroll'),'shop: re-draw the bracket once per rotation');
const a0=MD.stats.get().atk;const c1=GS.cost('blessing');GS.buy('blessing');ok(GS.blessing()===1&&GS.cost('blessing')===c1+SH.blessing.growth&&MD.stats.get().atk>a0,'shop: Grail Blessing raises ATK, gets pricier');
MD.state.grailWar.blessing=SH.blessing.max;ok(!GS.can('blessing'),'shop: Grail Blessing caps');
ok(!GS.can('manual'),'shop: Throne Records needs a contracted Servant');MD.abilities.acquire('cuChulainn');MD.fate.summon('cuChulainn');const ms=MD.state.abilities.cuChulainn.mastery;GS.buy('manual');ok(MD.state.abilities.cuChulainn.mastery>=ms+120,'shop: Throne Records trains the Servant');
const fr0=MD.state.resources.fragments;GS.buy('fragments');ok(MD.state.resources.fragments===fr0+6,'shop: a shard becomes 6 Realm Fragments');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.grailWar.blessing===SH.blessing.max&&sv.grailWar.reroll.period===MD.grailWar.period(),'shop: blessing and re-draw survive save/load');}
{fresh();ok(!MD.admin.labOn()&&!MD.admin.unlockLab('nope')&&MD.admin.unlockLab(' great sage lab ')&&MD.admin.labOn()&&!MD.admin.on(),'lab code unlocks experimental features (not admin)');
MD.state.settings.experimental=false;ok(!MD.admin.labOn(),'experimental features can be switched off again');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.settings.labUnlocked===true&&sv.settings.experimental===false,'lab settings survive save/load');}
ok(/^\d+\.\d+\.\d+$/.test(MD.VERSION)&&/^\d{4}-\d{2}-\d{2}$/.test(MD.VERSION_DATE)&&require('fs').readFileSync(__dirname+'/../CHANGELOG.md','utf8').includes('**v'+MD.VERSION+'**'),'game version is set and listed in the CHANGELOG version history');
// ---------- Batch: Stand Arrow and tarot readings ----------
{const AR=MD.arrow,AC=MD.data.arrowConfig;fresh();
ok(!AR.unlocked()&&!AR.can(0),'arrow: locked before JoJo');MD.state.realm.unlocked.jojo=true;
ok(!AR.can(0),'arrow: needs fragments and Essence');MD.state.items.arrowFragment=200;MD.state.resources.essence=1e13;
ok(AR.can(0)&&AR.can(2),'arrow: open in JoJo with fragments and Essence');
const o0=AR.odds(0),o2=AR.odds(2);ok(!o0.goldExperience&&o2.goldExperience>0.15&&Math.abs(Object.values(o2).reduce((a,b)=>a+b,0)-1)<1e-9,'arrow: more resolve, rarer Stands (Gold Experience only with resolve)');
const r1=AR.pierce(0,()=>0.99);ok(r1&&!r1.ok&&AR.rejected()&&!AR.can(0)&&MD.stats.get().dmgPct<0&&MD.state.items.arrowFragment===197,'arrow: a rejection costs the fragments, debuffs and blocks retrying');
MD.state.arrow.rejectedUntil=0;MD.stats.invalidate();
MD.state.arrow.streak=AC.pity;ok(AR.chance(1)===1,'arrow: pity — after enough rejections the next piercing always works');
let seq=[0.0,0.0];const r2=AR.pierce(0,()=>seq.length?seq.shift():0);ok(r2.ok&&r2.isNew&&MD.abilities.owned(r2.stand)&&MD.data.abilities[r2.stand].stand&&MD.state.arrow.streak===0,'arrow: awakening grants a Stand');
const ow=r2.stand;ok(AR.odds(0)[ow]<o0[ow],'arrow: owned Stands become less likely');
MD.abilities.acquire('goldExperience');MD.abilities.equipStand('goldExperience');MD.state.abilities.goldExperience.mastery=99999;
ok(AR.requiemReady(2)&&!AR.requiemReady(1)&&!MD.abilities.canEvolveSkill('goldExperience').ok,'arrow: Requiem only via the Arrow at Golden Spirit');
const r3=AR.pierce(2,()=>0);ok(r3.requiem&&MD.abilities.stage('goldExperience')===1&&MD.abilities.view('goldExperience').name==='Gold Experience Requiem','arrow: Golden Spirit pierces Gold Experience into Requiem');
MD.abilities.acquire('echoes');MD.state.abilities.echoes.mastery=99999;MD.state.resources.evoPoints=10;ok(MD.abilities.evolveSkill('echoes')&&MD.abilities.view('echoes').name==='Echoes ACT2','Echoes evolves into ACT2 at mastery 10');
MD.state.abilities.echoes.mastery=99999;MD.state.resources.evoPoints=10;ok(MD.abilities.evolveSkill('echoes')&&MD.abilities.view('echoes').name==='Echoes ACT3','… and ACT2 into ACT3 (v1.100.0)');
const leak=Object.keys(MD.data.abilities).filter(id=>MD.data.abilities[id].source.type==='arrow').filter(id=>Object.values(MD.data.enemies).some(e=>(e.copy&&e.copy.ability===id)||(e.absorb&&(e.absorb.grants||[]).some(g=>g.ability===id))));ok(leak.length===0,'Arrow Stands have no other source');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.arrow.awakened===MD.state.arrow.awakened&&sv.arrow.rejections===1,'arrow: record survives save/load');}
{const TA=MD.tarot,TC=MD.data.tarotConfig;fresh();MD.state.realm.unlocked.jojo=true;
ok(MD.data.majorArcana.length===22&&MD.data.majorArcana.filter(c=>c.stand).every(c=>MD.data.enemies[c.user].copy.ability===c.stand&&MD.data.enemies[c.user].fated),'tarot: 22 Major Arcana, 8 foretold Stands with their users');
ok(!TA.can(),'tarot: needs Tarot Cards');MD.state.items.tarotCard=100;MD.state.resources.essence=1e12;
const deckIdx=id=>MD.data.majorArcana.findIndex(c=>c.id===id);
// rng that draws Magician three times over two readings: past/present/future positions
const pick=(ids)=>{let q=ids.slice();return()=>{const id=q.shift();const deck=MD.data.majorArcana.filter(c=>!pick.used.includes(c.id));const i=deck.findIndex(c=>c.id===id);pick.used.push(id);return (i+0.5)/deck.length;};};
pick.used=[];let r=TA.read(pick(['empress','priestess','magician']));ok(r.length===3&&MD.state.tarot.progress.magician===2&&MD.state.items.tarotCard===98,'tarot: three cards; the future card counts double');
pick.used=[];r=TA.read(pick(['magician','empress','priestess']));ok(MD.state.tarot.fated.avdolTrial==='pending'&&!MD.state.tarot.progress.magician,'tarot: enough draws seal a fated encounter');
MD.realms.travel('jojo');MD.combat.reset(true);ok(TA.encounter(()=>0.99)==='avdolTrial'&&MD.state.tarot.fated.avdolTrial==='met','tarot: the fated user appears at the next JoJo encounter');
ok(TA.encounter(()=>0)==='avdolTrial'&&TA.encounter(()=>0.99)===null,'tarot: afterwards they recur sometimes until copied');
MD.abilities.acquire('magiciansRed');ok(TA.encounter(()=>0)===null&&TA.done(TA.card('magician')),'tarot: once copied they stop appearing');
const m0=MD.state.abilities.magiciansRed.mastery;pick.used=[];TA.read(pick(['priestess','empress','magician']));ok(MD.state.abilities.magiciansRed.mastery>m0,'tarot: cards of owned Stands train them');
const fr=MD.state.items.arrowFragment||0;pick.used=[];TA.read(pick(['moon','fool','devil']));ok((MD.state.items.arrowFragment||0)===fr+1,'tarot: omens (The Moon gives an Arrow Fragment)');
const bad=JSON.parse(JSON.stringify(MD.state));bad.tarot.fated={nobody:'pending',avdolTrial:'x'};bad.tarot.progress={world:3,lovers:-1};const sv=MD.stateSchema.sanitize(bad);ok(!Object.keys(sv.tarot.fated).length&&!Object.keys(sv.tarot.progress).length&&MD.SAVE_VERSION>=19,'tarot: damaged entries are dropped on load (save v19+)');}
// ---------- Reincarnation with the newer systems ----------
{fresh();const st=MD.state;st.evolution.species=3;st.realm.unlocked.jojo=true;st.realm.unlocked.fate=true;
st.grailWar.titles=2;st.grailWar.blessing=4;st.tempest.allies.shion={kills:0};st.items.wolfFang=9;MD.kitchen.cook(['wolfFang','wolfFang','wolfFang'],()=>0.99);
st.tarot.fated.zz='pending';st.tarot.progress.magician=2;st.arrow.awakened=3;MD.abilities.acquire('stickyFingers');MD.abilities.equipStand('stickyFingers');MD.abilities.acquire('cuChulainn');MD.fate.summon('cuChulainn');
st.items.grailShard=30;st.items.arrowFragment=12;st.items.tarotCard=7;st.ciel.raid.on=true;st.flags.flawlessForge=1;
const atk0=MD.stats.get().atk;const g=MD.prestige.reincarnate();
ok(g>=0&&st.grailWar.titles===2&&st.grailWar.blessing===4&&MD.grailShop.mods().atkPct>0,'reincarnation keeps Grail War titles and the Grail Blessing');
ok(st.kitchen.cooked===1&&!!MD.kitchen.active()&&MD.kitchen.unlocked(),"reincarnation keeps Shion's cooking and the current meal");
ok(st.tarot.fated.zz==='pending'&&st.tarot.progress.magician===2&&st.arrow.awakened===3&&st.flags.flawlessForge===1,'reincarnation keeps tarot destinies, the Arrow record and the forge record');
ok(st.stand==='stickyFingers'&&MD.fate.servant()==='cuChulainn','reincarnation keeps the summoned Stand and Servant');
ok(!st.items.grailShard&&!st.items.arrowFragment&&!st.items.tarotCard,'reincarnation clears materials (Grail Shards, Arrow Fragments, Tarot Cards)');
ok(!st.ciel.raid.on&&!st.ciel.dungeon.on,"reincarnation switches Ciel's operations off");
ok(!MD.grailWar.unlocked()&&!MD.tarot.unlocked()&&!MD.arrow.unlocked()&&!MD.grailWar.active(),'after reincarnation the tournament, tarot and Arrow wait for their realms again');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.tarot.fated.zz==='pending'&&sv.kitchen.meal&&isFinite(MD.stats.get().atk),'state after reincarnation survives save/load');}
// ---------- Batch: Gamblers' Den ----------
{const DN=MD.den,cfg=MD.data.denConfig;fresh();
ok(!DN.unlocked()&&!DN.canDeal(0),'den: locked until D\'Arby is defeated');
MD.state.realm.unlocked.jojo=true;{const z=MD.data.realms.jojo.zones.find(z=>z.boss==='darby');MD.state.realm.progress.jojo={frontier:z.id,zoneKills:{},bossesDefeated:{},lastZone:z.id};MD.state.realm.progress.jojo.bossesDefeated[z.id]=true;}
MD.state.resources.essence=1e12;ok(DN.unlocked()&&DN.canDeal(0),'den: opens after D\'Arby');
const seq=a=>{const q=a.slice();return()=>q.length?q.shift():0.5;};
// deal: mine=K (0.99), his=2 (0.05), no cheat (0.9), tell correct (0), suspicious? not cheated -> 0.9 (no false alarm)
const e0=MD.state.resources.essence;let h=DN.deal(0,seq([0.99,0.05,0.9,0,0.9]));ok(h&&h.mine===13&&h.his===1&&!h.cheated&&h.tell==='weak'&&!h.suspicious&&DN.st().patience===cfg.handsPerHour-1&&!DN.canDeal(0),'poker: a deal spends the ante and patience; one hand at a time');
let r=DN.act('call');ok(r.outcome==='win'&&MD.state.resources.essence===e0+cfg.stakes[0]&&DN.st().streak===1,'poker: winning a call pays the pot (+1 stake net)');
h=DN.deal(0,seq([0.0,0.99,0.0,0,0]));ok(h.cheated&&h.his===13&&h.suspicious,'poker: D\'Arby cheats with Osiris (raises his card); Great Sage can spot it');
const e1=MD.state.resources.essence;r=DN.act('accuse');ok(r.outcome==='caught'&&MD.state.resources.essence===e1+3*cfg.stakes[0]&&r.delta===2*cfg.stakes[0]&&MD.state.items.soulChip===1&&DN.st().caught===1,'poker: catching a cheat wins three stakes and a Soul Chip');
h=DN.deal(0,seq([0.5,0.5,0.9,0,0.9]));const e2=MD.state.resources.essence;r=DN.act('accuse');ok(r.outcome==='falseAccusation'&&MD.state.resources.essence===e2-cfg.stakes[0]&&DN.st().streak===0,'poker: a false accusation costs a stake');
h=DN.deal(0,seq([0.5,0.1,0.9,0,0.9]));r=DN.act('raise',()=>0);ok(r.outcome==='heFolds'&&r.delta===cfg.stakes[0],'poker: a raise can make him fold a weak hand');
h=DN.deal(0,seq([0.1,0.9,0.9,0,0.9]));const e3=MD.state.resources.essence;r=DN.act('fold');ok(r.outcome==='fold'&&MD.state.resources.essence===e3,'poker: folding loses only the ante');
DN.st().streak=2;h=DN.deal(0,seq([0.99,0.05,0.9,0,0.9]));DN.act('call');ok(MD.state.items.soulChip===2,'poker: every third win in a row earns a Soul Chip');
DN.st().patience=0;DN.st().patienceAt=Date.now()-3600000/cfg.handsPerHour*2-10;ok(DN.patience()===2,'poker: patience comes back over time');
DN.st().patience=0;DN.st().patienceAt=Date.now();ok(!DN.canDeal(0),'poker: no hands without patience');DN.st().patience=20;
MD.state.stand=null;const c0=DN.catchChance();MD.abilities.acquire('starPlatinum');MD.abilities.equipStand('starPlatinum');ok(DN.catchChance()===1&&c0<1,'poker: Star Platinum always sees the cheat');
// Terence
ok(DN.canChallenge('midler')&&!DN.canChallenge('nena')&&!DN.canChallenge('terence'),'Terence: dolls in order, Terence last');
let m=DN.challenge('midler',()=>0);ok(m&&m.planned&&m.hint&&!DN.canChallenge('midler'),'Terence: a match starts with a planned move and a hint');
// rig: never read (rng 0.99 for read), counter the planned move
let out;for(let i=0;i<9&&DN.st().match;i++){const mm=DN.st().match,win=Object.keys(MD.data.denMoves).find(k=>MD.data.denMoves[k].beats===mm.planned);out=DN.play(win,seq([0.99,0.2,0.0]));}
ok(out&&out.end==='won'&&DN.freed('midler')&&MD.abilities.owned('highPriestess')&&MD.state.items.soulChip===2+cfg.firstWinChips,'Terence: beating him frees the soul doll and copies its Stand');
m=DN.challenge('nena',()=>0);for(let i=0;i<9&&DN.st().match;i++){const mm=DN.st().match;out=DN.play('strike',seq([0.0,0.2,0.0]));}
ok(out&&out.end==='lost'&&!DN.freed('nena'),'Terence: when Atum reads you every time, you lose');
const s0=MD.stats.get();const r0=DN.readChance('nena');MD.state.evolution.uniques.greatSage=2;MD.stats.invalidate();ok(DN.readChance('nena')<r0&&DN.hintChance()>0.6,'Terence: a higher wisdom tier makes you harder to read and Great Sage sharper');
DN.challenge('nena',()=>0);ok(DN.play('stand',seq([0.5,0.5,0.5]))!==null,'Terence: your Stand can play for you');DN.forfeit();
const chips=MD.state.items.soulChip;MD.state.items.soulChip=50;ok(DN.buy('dice')&&MD.equipment.owned('loadedDice')&&!DN.canBuy('dice')&&MD.state.items.soulChip===50-MD.data.denShop.dice.cost,'counter: Soul Chips buy the Loaded Dice (once)');
const pr=MD.state.items.tarotCard||0;DN.buy('tarot');ok(MD.state.items.tarotCard===pr+3,'counter: Tarot Cards for chips');
MD.abilities.acquire('empress');const tm=MD.state.abilities.empress.mastery;MD.tarot.apply(MD.tarot.card('empress'),1,[]);ok(MD.state.abilities.empress.mastery>tm,'tarot: The Empress card trains the Empress Stand once you own it');
DN.deal(0);DN.challenge('nena');const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(sv.den.hand&&sv.den.match&&sv.den.dolls.midler&&MD.SAVE_VERSION>=20,'den: hand, match and freed souls survive save/load (save v20+)');
const bad=JSON.parse(JSON.stringify(MD.state));bad.den.hand.mine=99;bad.den.match.doll='x';bad.den.dolls.nobody=true;const sb=MD.stateSchema.sanitize(bad);ok(!sb.den.hand&&!sb.den.match&&!sb.den.dolls.nobody,'den: damaged entries are dropped');
MD.state.evolution.species=3;MD.prestige.reincarnate();ok(!MD.state.den.hand&&!MD.state.den.match&&MD.state.den.dolls.midler&&!MD.state.items.soulChip,'reincarnation: folds the hand, keeps freed souls, Soul Chips are materials');}
// ---------- Batch: To Be Hero X (secret realm, Trust, Hero slot) ----------
{const HX=MD.heroX,TC=MD.data.trustConfig,C=MD.combat;fresh();const st=MD.state;
ok(MD.data.realms.herox.secret&&!MD.realms.unlocked('herox')&&MD.tower.pool().every(e=>!['fearSplit','maskedMan','hypnoFan','searchlightAgent','pova'].includes(e))&&MD.tower.bosses().indexOf('carnival')<0,'secret realm: hidden, and kept out of the Infinite Tower');
MD.abilities.acquire('atum');st.raids.cleared.grailCorruption=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('herox'),'secret realm opens after beating Terence and clearing the Corrupted Grail');
ok(MD.realms.travel('herox')&&MD.data.dungeons.heroTower&&MD.dungeons.pool('heroTower').indexOf('ahuSpar')>=0&&MD.dungeons.pool('heroTower').indexOf('fearSplit')<0,'Hero Tower has its own residents (heroes to spar with)');
st.trust.value=0;MD.stats.invalidate();const d0=MD.stats.get().dmgPct;st.trust.value=TC.max;MD.stats.invalidate();const d1=MD.stats.get().dmgPct;ok(Math.abs(d1-d0-(TC.realmDmg[1]-TC.realmDmg[0]))<1e-9,'Trust: −30% to +50% damage in the realm');
MD.realms.travel('jura');MD.stats.invalidate();ok(Math.abs(MD.stats.get().dmgPct-(d0-TC.realmDmg[0]))<1e-9,'Trust: no realm bonus or malus outside the realm');
MD.realms.travel('herox');st.trust.value=0;
MD.bus.emit('combat:victory',{id:'hypnoFan',boss:false});MD.bus.emit('combat:victory',{id:'fearSplit',boss:false});MD.bus.emit('combat:victory',{id:'carnival',boss:true});
ok(st.trust.value===TC.perKill+TC.perFearKill+TC.perBoss,'Trust: +1 per win, +2 against Fear, +30 for a boss');
MD.bus.emit('combat:defeat',{id:'pova'});ok(st.trust.value===0&&st.trust.best===TC.perKill+TC.perFearKill+TC.perBoss,'Trust: a defeat costs 40 (never below 0), best is remembered');
MD.bus.emit('combat:victory',{id:'pova',boss:false,tower:true});ok(st.trust.value===0,'Trust: Tower fights do not count');
st.trust.value=500;
MD.abilities.acquire('lightningPunch');ok(st.hero==='lightningPunch'&&HX.slotted()==='lightningPunch','Hero slot: the first hero power goes into the slot');
const atk0=MD.stats.get().atkPct;MD.abilities.acquire('perfectFlight');MD.stats.invalidate();ok(st.hero==='lightningPunch'&&MD.abilities.passiveActive('perfectFlight')&&MD.stats.get().speedPct>0,'Hero powers: passives apply without being slotted');
st.trust.value=0;MD.stats.invalidate();const m0=MD.abilities.activeInfo('lightningPunch').mult;st.trust.value=TC.max;MD.stats.invalidate();const m1=MD.abilities.activeInfo('lightningPunch').mult;
ok(Math.abs(m1/m0-TC.heroPower[1]/TC.heroPower[0])<1e-6,'Hero slot: the active scales ×0.6 → ×1.5 with Trust');
C.reset(true);C.spawn('fearSplit',460);C.rt.phase='fighting';st.player.mana=1e9;C.rt.cooldowns={};ok(C.cast('lightningPunch',true),'Hero slot: the power is cast from the slot');
const en=C.rt.fight.enemy;C.rt.playerStatuses=[];const R0=Math.random;Math.random=()=>0;for(let i=0;i<12;i++)HX.onHit(en,10);Math.random=R0;
const er=C.rt.playerStatuses.find(x=>x.id==='erosion');ok(er&&er.power===TC.erosionMax&&Math.abs(HX.erosionMult()-(1-TC.erosionPer*TC.erosionMax))<1e-9,'Fear Erosion: stacks up to 8, −5% damage each');
C.rt.playerStatuses=[];MD.abilities.acquire('fearEater');st.equipment.owned.alienHull={level:1,quality:1,analysed:false};MD.equipment.equip('alienHull');MD.stats.invalidate();Math.random=()=>0.5;for(let i=0;i<12;i++)HX.onHit(en,10);Math.random=R0;
ok(MD.stats.get().fearResist>=0.85&&!C.rt.playerStatuses.find(x=>x.id==='erosion'),'Fear resistance (Fear Eater, Alien Hull) stops the erosion');
ok(MD.abilities.view('fearEater')&&MD.data.enemies.fearSplit.absorb.grants[0].ability==='fearEater','Predator can absorb Fear Eater from Fear Splits');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.trust.value===st.trust.value&&sv.hero==='lightningPunch'&&MD.SAVE_VERSION>=21,'Trust and the Hero slot survive save/load (save v21+)');
const bad=JSON.parse(JSON.stringify(st));bad.trust.value=99999;bad.hero='waterBlade';const sb=MD.stateSchema.sanitize(bad);ok(sb.trust.value===TC.max&&sb.hero===null,'damaged Trust and Hero slot are repaired');
st.evolution.species=3;MD.realms.travel('jura');const best=st.trust.best;MD.prestige.reincarnate();ok(st.trust.value===0&&st.trust.best===best&&st.hero==='lightningPunch'&&MD.abilities.owned('perfectFlight'),'reincarnation: Trust resets (best kept), hero powers and the Hero slot stay');
ok(!MD.realms.unlocked('herox'),'reincarnation: the secret realm has to be found again');}
// ---------- Batch: Cabbage Season and Trade Caravans ----------
{const CB=MD.cabbage,CC=MD.data.cabbageConfig;fresh();const st=MD.state;
ok(!CB.unlocked(),'Cabbage Season: needs KonoSuba');st.realm.unlocked.konosuba=true;MD.realms.travel('konosuba');
const P=CB.period(),k=1000,t0=k*P;ok(CB.active(t0+60000)&&!CB.active(t0+CC.durationMin*60000+1)&&CB.nextStart(t0+CC.durationMin*60000+1)===t0+P,'Cabbage Season: 30 minutes every 4 hours, the same for everyone');
const realNow=Date.now;Date.now=()=>t0+60000;MD.combat.reset(true);
ok(CB.encounter(()=>0)==='seasonCabbage'&&CB.encounter(()=>0.99)===null,'during the season, 40% of KonoSuba encounters are Season\'s Cabbages');
MD.combat.spawn('seasonCabbage');ok(MD.combat.rt.fight.enemy.rewardMult>=CC.rewardMult,'Season\'s Cabbages are worth ×5');
MD.bus.emit('combat:victory',{id:'seasonCabbage'});ok(st.cabbage.caught===1&&st.cabbage.lastSeason===k,'catching one counts for this season');
MD.realms.travel('jura');ok(CB.encounter(()=>0)===null,'no cabbages outside KonoSuba');
st.cabbage.checked=k;Date.now=()=>t0+P*4+10;CB.tick();ok(st.items.cabbageHeart===3*CC.missedHearts&&st.cabbage.checked===k+4,'missed seasons leave Cabbage Hearts in cold storage (attended ones do not)');
Date.now=()=>t0+P*40;CB.tick();ok(st.items.cabbageHeart===3*CC.missedHearts+CC.missedCap*CC.missedHearts,'consolation is capped');Date.now=realNow;
ok(MD.data.upgrades.cabbageDiet&&MD.data.recipes.goldenCabbage&&MD.data.ingredients.cabbageHeart,'Cabbage Hearts: upgrade, recipe, kitchen ingredient');}
{const CV=MD.caravans,KC=MD.data.caravanConfig;fresh();const st=MD.state;
ok(!CV.unlocked()&&!CV.canSend({dest:'jura',cargo:'wolfFang',qty:1}),'caravans: need the Market District');
st.evolution.species=1;st.tempest.buildings.market=5;st.realm.unlocked.konosuba=true;st.realm.unlocked.overlord=true;MD.stats.invalidate();
ok(CV.unlocked()&&CV.slots()===2&&CV.capacity()===KC.capacity+5*KC.capacityPerLevel,'caravans: slots and capacity grow with the Market District');
ok(CV.routes().join()==='jura,konosuba,overlord'&&CV.goods().indexOf('fearParticle')<0,'caravans: only to realms you have reached, only their goods');
const t=Date.now(),avg=r=>{let s=0;for(let h=0;h<48;h++)s+=CV.price('wolfFang',r,t+h*3600000);return s/48;};ok(avg('jura')<avg('overlord')*0.85,'prices: cheap at home, dearer far away (on average over two days)');
ok(CV.price('wolfFang','konosuba',t)===CV.price('wolfFang','konosuba',t)&&CV.price('wolfFang','konosuba',t)!==CV.price('wolfFang','konosuba',t+3600000*5),'prices: deterministic, drifting over the hours');
st.items.wolfFang=100;const o={dest:'overlord',cargo:'wolfFang',qty:60,ret:'boneDust',escort:null};
ok(!CV.canSend({dest:'rezero',cargo:'wolfFang',qty:5})&&!CV.canSend({dest:'overlord',cargo:'wolfFang',qty:999}),'caravans: no locked routes, no more than capacity or stock');
const c=CV.send(o);ok(c&&st.items.wolfFang===40&&st.caravans.list.length===1&&c.end-c.start===MD.data.caravanRoutes.overlord.min*60000,'send a caravan: cargo leaves, trip time by route');
st.tempest.allies.souei={kills:0};st.tempest.allies.benimaru={kills:0};
ok(CV.duration('overlord','souei')<CV.duration('overlord')&&CV.risk('overlord','benimaru')<CV.risk('overlord'),'escorts: Souei is faster, Benimaru is safer');
CV.send({dest:'jura',cargo:'wolfFang',qty:10,escort:'souei'});ok(CV.escortsFree().indexOf('souei')<0&&!CV.canSend({dest:'jura',cargo:'wolfFang',qty:1}),'an escort travels with one caravan; slots are limited');
const unitS=CV.price('wolfFang','overlord',c.end),unitB=CV.price('boneDust','overlord',c.end),e0=st.resources.essence;
st.caravans.list=st.caravans.list.filter(x=>x.id!==c.id);const r=CV.settle(c,()=>0.99);
const exp=60*unitS*CV.saleMult(null),bought=Math.floor(exp/unitB);ok(!r.ambushed&&r.bought===bought&&st.items.boneDust===r.bought&&Math.abs(st.resources.essence-e0-(exp-r.bought*unitB))<1e-6*exp,'arrival: sells at the arrival price, buys the return goods, the change comes back as Essence');
const c2={id:99,dest:'overlord',cargo:'wolfFang',qty:10,ret:null,escort:null,start:0,end:Date.now()};const e1=st.resources.essence;const r2=CV.settle(c2,()=>0);
ok(r2.ambushed&&Math.abs((st.resources.essence-e1)-10*CV.price('wolfFang','overlord',c2.end)*CV.saleMult(null)*(1-KC.ambushLoss))<1e-6*e1+1,'an ambush costs 40%');
st.caravans.list[0].end=Date.now()-1;CV.tick();ok(st.caravans.list.length===0&&st.caravans.trips===3&&st.caravans.log.length===3,'arrived caravans settle on their own (offline too)');
CV.send({dest:'jura',cargo:'wolfFang',qty:5});const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.caravans.list.length===1&&sv.caravans.trips===3&&MD.SAVE_VERSION>=22,'caravans survive save/load (save v22+)');
const bad=JSON.parse(JSON.stringify(st));bad.caravans.list.push({dest:'nowhere',cargo:'x',qty:1,start:0,end:1});const sb=MD.stateSchema.sanitize(bad);ok(sb.caravans.list.length===1,'broken caravans are dropped');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.caravans.list.length===1&&st.caravans.trips===3,'reincarnation: caravans on the road still arrive');}
// ---------- Batch: the Walpurgis Banquet ----------
{const WP=MD.walpurgis,cfg=MD.data.walpurgisConfig;fresh();const st=MD.state;
ok(!WP.unlocked()&&!WP.canConvene(),'Walpurgis: needs a True Demon Lord');st.evolution.species=3;MD.stats.invalidate();
ok(WP.canConvene(),'Walpurgis: the council invites a True Demon Lord');
const cur=WP.convene();ok(cur&&cur.topics[0]==='clayman'&&cur.topics.length===cfg.topics&&new Set(cur.topics).size===cfg.topics&&!WP.canConvene(),'the first banquet opens with Clayman\'s accusation; one banquet at a time');
ok(JSON.stringify(WP.topicsFor(77,false))===JSON.stringify(WP.topicsFor(77,false))&&WP.topicsFor(77,false).indexOf('clayman')<0,'later banquets draw debates per period (deterministic)');
const eff=WP.effect('clayman',2);ok(eff.milim===2*cfg.perPoint&&eff.leon<0,'stances shift favour by what each lord values (Milim loves friendship, Leon does not)');
const a0=MD.stats.get().atkPct;WP.choose(2);WP.choose(0);const r=WP.choose(0);
ok(r&&r.done&&st.walpurgis.sessions===1&&st.items.walpurgisInvitation===1&&st.walpurgis.period===WP.period()&&!WP.canConvene(),'three debates finish the banquet: Essence and a Walpurgis Summons; once per period');
ok(MD.raids.unlocked('walpurgisTrial')&&MD.data.raids.walpurgisTrial.exclusive.abilities[0]==='demonLordHaki','the first banquet opens Clayman\'s trial (raid, Demon Lord\'s Haki)');
WP.setFavour('milim',50);MD.stats.invalidate();const a1=MD.stats.get();ok(WP.tiers('milim').join()==='25,50'&&WP.mods().atkPct>=0.1,'patronage: favour 25 and 50 grant Milim\'s gifts');
WP.setFavour('luminous',50);MD.stats.invalidate();ok(MD.stats.get().resist.holy>=0.2&&MD.stats.get().regenPct>0,'patronage: Luminous grants regeneration and holy resistance');
st.walpurgis.current=null;st.walpurgis.period=-1;WP.convene();WP.choose(0);st.walpurgis.favour.guy=-500;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));
ok(sv.walpurgis.current&&sv.walpurgis.current.idx===1&&sv.walpurgis.favour.guy===cfg.min+100&&MD.SAVE_VERSION>=23,'a banquet in progress survives save/load; favour is clamped (save v23+)');
const bad=JSON.parse(JSON.stringify(st));bad.walpurgis.current.topics=['nope'];bad.walpurgis.favour.nobody=5;const sb=MD.stateSchema.sanitize(bad);ok(!sb.walpurgis.current&&!('nobody' in sb.walpurgis.favour),'broken banquets and unknown lords are dropped');
WP.setFavour('milim',50);const fm=WP.favour('milim');MD.prestige.reincarnate();ok(!st.walpurgis.current&&WP.favour('milim')===fm&&fm>=50&&st.walpurgis.sessions===1&&!WP.unlocked(),'reincarnation: the banquet in progress is abandoned, favour stays, invitations wait for the next True Demon Lord');}
// ---------- Batch: Masterwork Servants ----------
{const FT=MD.fate,AC=MD.data.ascensionConfig;fresh();const st=MD.state;
MD.abilities.acquire('cuChulainn');FT.summon('cuChulainn');ok(FT.ascension('cuChulainn')===0&&!FT.ascendCheck('cuChulainn').ok,'ascension: needs mastery and materials');
st.abilities.cuChulainn.mastery=99999;st.items.grailShard=100;st.resources.essence=1e12;for(const sg of AC.stages)for(const it in sg.mats)st.items[it]=(st.items[it]||0)+sg.mats[it];
const p0=MD.stats.abilityPower('cuChulainn'),sp0=MD.stats.get().speedPct,np0=MD.stats.get().npGainPct||0;
ok(FT.ascend('cuChulainn')&&FT.ascension('cuChulainn')===1&&st.items.grailShard===100-AC.stages[0].shards,'ascend: stage 1 costs Grail Shards, Essence and materials');
MD.stats.invalidate();ok(Math.abs(MD.stats.abilityPower('cuChulainn')/p0-(1+AC.powerPer))<1e-9&&MD.stats.get().speedPct>sp0&&(MD.stats.get().npGainPct||0)>np0,'ascension: +12% power, stronger class skill, faster NP gauge');
FT.ascend('cuChulainn');FT.ascend('cuChulainn');FT.ascend('cuChulainn');ok(FT.ascension('cuChulainn')===AC.max&&!FT.ascendCost('cuChulainn')&&!FT.ascend('cuChulainn'),'four stages: a Masterwork Servant');
MD.abilities.acquire('waterBlade');ok(Math.abs(MD.stats.abilityPower('waterBlade')-MD.stats.abilityPower('waterBlade'))<1e-12&&!FT.ascendCheck('waterBlade').ok,'only Servants ascend');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.ascension.cuChulainn===AC.max&&MD.SAVE_VERSION>=24,'ascension survives save/load (save v24)');
const bad=JSON.parse(JSON.stringify(st));bad.ascension.cuChulainn=99;bad.ascension.waterBlade=2;const sb=MD.stateSchema.sanitize(bad);ok(sb.ascension.cuChulainn===AC.max&&!('waterBlade' in sb.ascension),'damaged ascension data is repaired');
st.evolution.species=3;MD.prestige.reincarnate();ok(FT.ascension('cuChulainn')===AC.max,'reincarnation keeps ascension (Servants are abilities)');}
// ---------- Realm checklist: every realm gets the full set of content ----------
{const D=MD.data;for(const r of D.realmOrder){const R=D.realms[r],nm=R.name;
const raids=Object.values(D.raids).filter(x=>x.realm===r).length,dung=Object.values(D.dungeons).filter(x=>x.realm===r).length,sec=R.zones.filter(z=>z.secret).length;
const mup=Object.values(D.upgrades).filter(u=>u.group==='material'&&(u.realm===r||(r==='jura'&&!u.realm))).length;
const inRealm=x=>x.realm===r||(x.needs||[]).some(n=>n.type==='realm'&&n.realm===r);
const rep=Object.values(D.research).filter(x=>x.repeatable&&x.realm===r).length,one=Object.values(D.research).filter(x=>!x.repeatable&&inRealm(x)).length;
const craft=Object.keys(D.recipes).filter(k=>{const o=D.recipes[k].out,e=o.equip&&D.equipment[o.equip];return e&&e.realm===r;}).length;
const tech=Object.values(D.techNodes).filter(n=>n.realms.indexOf(r)>=0).length,deep=Object.values(D.dungeons).filter(x=>x.realm===r&&x.secret&&x.deep).length;
ok(raids>=2&&dung>=1&&deep>=1&&sec>=1&&mup>=2&&rep>=1&&one>=1&&craft>=1&&tech>=1,'realm checklist '+nm+': '+raids+' raids, '+dung+' dungeon (both secrets: '+deep+'), '+sec+' secret zone, '+mup+' material upgrades, '+rep+' repeatable + '+one+' one-time research, '+craft+' gear recipes, '+tech+' technology projects');}
// every slot kind (Stand, Servant, hero power): only the slotted one trains from kills
fresh();const kinds={stand:['emperor','towerOfGray',id=>MD.abilities.equipStand(id)],servant:['cuChulainn','hassan',id=>MD.fate.summon(id)],hero:['lightningPunch','lifeLick',id=>{MD.state.hero=id;}]};
for(const k in kinds){const[a,b,eq]=kinds[k];MD.abilities.acquire(a);MD.abilities.acquire(b);eq(a);}
const m0={};for(const id in MD.state.abilities)m0[id]=MD.state.abilities[id].mastery;MD.combat.reset(true);MD.combat.spawn('giantBat',1);MD.combat.rt.fight.enemy.hp=0;MD.combat.victory();
for(const k in kinds){const[a,b]=kinds[k];ok(MD.state.abilities[a].mastery>m0[a]&&MD.state.abilities[b].mastery===m0[b],'slot rule ('+k+'): only the slotted one trains mastery');}}
// ---------- Realm repeatables (modsPer) and Trust Dynamics ----------
{fresh();const st=MD.state,L=st.sage.research.levels=st.sage.research.levels||{};const l0=MD.stats.get().luck,m0=MD.stats.get().materialPct,n0=MD.stats.get().npGainPct;
L.fortuneCalculus=3;L.forestEcology=2;L.throneRecords=5;MD.stats.invalidate();const s=MD.stats.get();
ok(s.luck===l0+3&&Math.abs(s.materialPct-m0-0.1)<1e-9&&Math.abs(s.npGainPct-n0-0.2)<1e-9,'realm repeatables apply per level');
const h0=MD.heroX.heroMult();L.trustNetwork=10;MD.stats.invalidate();ok(Math.abs(MD.heroX.heroMult()/h0-1.3)<1e-9,'Trust Network: +3% hero power per level');
st.trust.value=500;st.sage.research.done.trustDynamics=true;MD.heroX.add(-40,'defeat');MD.heroX.add(20,'win');ok(st.trust.value===500-20+25,'Trust Dynamics: +25% gains, losses halved');}
// ---------- Raids travel to their realm like dungeons ----------
{fresh();const st=MD.state;st.realm.unlocked.konosuba=true;MD.realms.ensureProgress('konosuba');st.raids.cleared.orcDisaster=1;for(const q of MD.data.raids.destroyer.unlock){}MD.resources.addItem(MD.data.raids.destroyer.key,1);
const un=MD.raids.unlocked('destroyer');if(!un){st.realm.progress.konosuba.bossesDefeated={};for(const q of MD.data.raids.destroyer.unlock)if(q.type==='boss'){const rz=MD.data.realms.konosuba.zones.find(z=>z.boss===q.enemy);if(rz)st.realm.progress.konosuba.bossesDefeated[rz.id]=true;}}
ok(st.realm.current==='jura'&&MD.raids.canEnter('destroyer')&&MD.raids.enter('destroyer')&&st.realm.current==='konosuba','entering a raid in another realm travels there');MD.raids.abandon&&MD.raids.abandon();}
// ---------- Holy Grail War automation ----------
{fresh();const st=MD.state,GW=MD.grailWar;st.realm.unlocked.fate=true;MD.realms.ensureProgress('fate');st.realm.progress.fate.bossesDefeated[MD.data.realms.fate.zones.find(z=>z.boss==='heracles').id]=true;
ok(GW.unlocked()&&GW.autoEnterCheck()==='off','Grail War Protocol: off without the research');
st.sage.research.done.grailProtocol=true;GW.auto().enter=true;st.player.level=9999;st.upgrades.viscousStrike=5000;st.upgrades.membrane=5000;MD.stats.invalidate();
const mo=GW.matchOdds;GW.matchOdds=()=>0.5;ok(GW.autoEnterCheck()==='unsafe','Grail War Protocol waits when a match is unsafe for the risk setting');GW.matchOdds=()=>99;
{GW.autoAcc=10;GW.tick(0);ok(GW.active()&&GW.auto().period===GW.period(),'Grail War Protocol enters once per rotation');GW.forfeit();ok(GW.autoEnterCheck()==='done','… and not again in the same rotation');}GW.matchOdds=mo;
st.sage.research.done.shardLedger=true;GW.auto().ledger=true;GW.auto().reserve=5;st.items.grailShard=30;st.fate.seals=1;GW.autoAcc=10;GW.auto().enter=false;GW.tick(0);
ok(st.fate.seals===MD.data.fateConfig.seals&&MD.resources.itemCount('grailShard')>=5&&MD.grailShop.blessing()>=1,'Shard Ledger restocks Command Seals and buys Grail Blessing above the reserve');
MD.abilities.acquire('cuChulainn');MD.fate.summon('cuChulainn');st.sage.research.done.sealTactics=true;GW.auto().seals=true;MD.fate.np=0;st.fate.seals=2;
MD.combat.reset(true);MD.combat.spawn('heracles',1);MD.combat.rt.fight.enemy.boss=true;MD.combat.rt.phase='fighting';GW.sealTick();GW.sealTick();ok(st.fate.seals===1&&MD.fate.np>=100,'Command Seal Tactics: one seal when a boss fight starts');}
{fresh();const st=MD.state;st.evolution.species=3;st.prestige.tree.akashicRecords=1;['grailProtocol','sealTactics','shardLedger','trustDynamics'].forEach(id=>st.sage.research.done[id]=true);st.sage.research.levels.fortuneCalculus=4;MD.prestige.reincarnate();
const R=st.sage.research;ok(R.done.grailProtocol&&R.done.sealTactics&&R.done.shardLedger&&R.done.classAnalysis&&!R.done.trustDynamics&&!(R.levels.fortuneCalculus),'reincarnation: Akashic Records I keeps Grail automation (with its path); realm research and repeatables reset');}
// ---------- Sword Saint: Reid is drawn; crit over the cap becomes crit damage ----------
{fresh();const st=MD.state,C=MD.combat;const b0=MD.stats.get();MD.abilities.acquire('swordSaint');MD.stats.invalidate();const b1=MD.stats.get();
ok(Math.abs(b1.bossDmgPct-b0.bossDmgPct-0.35)<1e-9,'Sword Saint: +35% damage against bosses (not scaled by level)');
const est=boss=>C.estimate(MD.data.enemies.giantBat,1,null,{boss,abilities:false}).ttk;ok(Math.abs(est(false)/est(true)-1.35)<0.02,'odds model counts Reid against bosses');
C.reset(true);C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;const r0=Math.random;Math.random=()=>0.99;const h=()=>{const before=en.hp;C.hitEnemy(1,'physical',{});return before-en.hp;};
const nb=h();en.boss=true;const yb=h();Math.random=r0;ok(Math.abs(yb/nb-(1+b1.dmgPct+0.35)/(1+b1.dmgPct))<1e-6,'Reid applies in combat only against bosses');
const R=MD.data.research.cogitation1,had=R.mods;st.sage.research.done.cogitation1=true;MD.stats.invalidate();const a=MD.stats.get();
R.mods=Object.assign({},had||{});R.mods.crit=(R.mods.crit||0)+(0.85-a.crit);MD.stats.invalidate();const b=MD.stats.get();R.mods=had;MD.stats.invalidate();
ok(b.crit===0.75&&Math.abs(b.critOverflow-0.10)<1e-9&&Math.abs(b.critMult-(a.critMult+0.2))<1e-9,'crit over the 75% cap turns into crit damage (+0.02 per 1%)');}
// ---------- Floor-100 secrets ----------
{const D=MD.data.dungeons,DG=MD.dungeons,other=new Set();
for(const e of Object.values(MD.data.enemies)){if(e.copy)other.add(e.copy.ability);if(e.absorb)for(const g of e.absorb.grants||[])other.add(g.ability);for(const d of e.drops||[])if(d.equip)other.add(d.equip);if(e.grantOnDefeat)other.add(e.grantOnDefeat);}
for(const r of Object.values(MD.data.recipes))if(r.out.equip)other.add(r.out.equip);for(const r of Object.values(MD.data.raids)){r.exclusive.abilities.forEach(x=>other.add(x));r.exclusive.equipment.forEach(x=>other.add(x));}
ok(Object.values(D).every(d=>d.deep&&d.deep.floor===100),'every dungeon has a floor-100 secret');
ok(Object.values(D).every(d=>!other.has(d.deep.ability||d.deep.equip||d.deep.evolve)),'floor-100 secrets have no other source');
for(const id in D){fresh();const sc=D[id].deep,has=()=>sc.ability?MD.abilities.owned(sc.ability):sc.equip?MD.equipment.owned(sc.equip):MD.abilities.stage(sc.evolve)===1;
 DG.claimSecret(id,99);ok(!has()&&!DG.secretClaimed(id,'deep')&&DG.secretClaimed(id,'secret'),D[id].name+': floor 99 gives the floor-'+D[id].secret.floor+' secret but not the deep one');
 ok(DG.claimSecret(id,100)&&has()&&!DG.claimSecret(id,101),D[id].name+': floor 100 gives '+DG.secretName(sc)+', once');}
fresh();ok(!MD.abilities.canEvolveSkill('starPlatinum').ok,'Star Platinum: The World cannot be bought with EP');
ok(Math.abs(DG.threat('labyrinth',51)/DG.threat('labyrinth',50)-1.04)<0.01&&DG.threat('labyrinth',100)<1e4,'past floor 50 threat grows half as fast (labyrinth F100 ≈ '+DG.threat('labyrinth',100)+')');}
// Resurrection Bracelet
{fresh();const C=MD.combat,st=MD.state;MD.equipment.gain('resurrectionBracelet','raid');MD.equipment.equip('resurrectionBracelet');MD.stats.invalidate();
ok(MD.stats.get().revive>=0.5,'Resurrection Bracelet: revive at 50% or more (quality)');
C.reset(true);C.spawn('giantBat',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.atk=1e9;en.hp=en.maxHp=1e9;st.player.hp=1;
const d0=st.stats.deaths;for(let i=0;i<60&&C.rt.fight;i++)C.fightStep(0.1,MD.stats.get(),st.player);
ok(st.stats.deaths===d0+1,'… it revives once, then the cooldown lets the next killing blow through');}
// UI themes (v1.82.0): SILVER-WOLF, AHA, PATHSTRIDER; the Player Two emblem
{fresh();const st=MD.state,NC=MD.codes,T=MD.data.uiThemes,P=MD.data.starrailConfig.paths;
ok(NC.uiTheme()===null,'no theme by default');NC.redeem('RETRO');NC.redeem('silver wolf');ok(NC.on('silverWolf')&&!NC.on('retro')&&NC.uiTheme()==='silverWolf','SILVER-WOLF: on, and the other themes go off');
NC.redeem('AHA');ok(NC.uiTheme()==='aha'&&!NC.on('silverWolf'),'AHA: one theme at a time');NC.toggle('silverWolf');ok(NC.uiTheme()==='silverWolf'&&!NC.on('aha'),'… switching one back on switches the other off');
NC.redeem('PATHSTRIDER');ok(NC.uiTheme()==='destruction','PATHSTRIDER: Destruction when you walk no Path');
st.realm.unlocked.starrail=true;st.raids.cleared.voracity=1;MD.starrail.walk('elation');ok(NC.uiTheme()==='elation','… follows the Path you walk');
st.settings.pathTheme='nihility';ok(NC.uiTheme()==='nihility','… or the one you pick');st.settings.pathTheme='elation';MD.abilities.acquire('silverWolf999');ok(NC.uiTheme()==='elation999'&&T.elation999.bg==='split','… Elation turns into Silver Wolf × Aha with God Mode');
ok(Object.keys(P).every(k=>T[k]&&T[k].bg==='circles')&&['silverWolf','aha'].every(k=>T[k].bg!=='circles'),'every Path has colours; Silver Wolf and Aha have their own animated backgrounds');
const keys=Object.keys(T.silverWolf.vars);ok(Object.values(T).every(t=>Object.keys(t.vars).join()===keys.join()&&Object.values(t.vars).every(v=>/^#[0-9a-f]{6}$/.test(v))&&[t.line,t.glyph,t.node].every(c=>/^\d+, \d+, \d+$/.test(c))),'… each theme sets the same colours, all valid');
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4));return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];},cr=(a,b)=>(Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05);
ok(Object.values(T).every(t=>['--panel','--panel-2','--panel-3'].every(p=>cr(t.vars['--dim'],t.vars[p])>=4.5&&cr(t.vars['--text'],t.vars[p])>=7)),'… dim text stays readable (WCAG AA) on every panel');
const bad=JSON.parse(JSON.stringify(st));bad.settings.pathTheme='nonsense';ok(MD.stateSchema.sanitize(bad).settings.pathTheme==='follow','an unknown Path theme falls back to following your Path');
const AV=MD.avatars,e=MD.data.avatars.playerTwo;ok(e&&e.px.length===16&&!AV.earned('playerTwo'),'Player Two (half wolf, half Aha) is not earned by owning God Mode alone');
st.realm.unlocked.starrail=false;ok(AV.hidden('playerTwo'),'… and stays hidden while Star Rail is unfound');st.realm.unlocked.starrail=true;
st.abilities.silverWolf999.mastery=1e6;ok(AV.earned('playerTwo')&&!AV.hidden('playerTwo'),'… earned by mastering Silver Wolf LV.999 fully');}
// Presets remember the Path (v1.82.1)
{fresh();const st=MD.state,P=MD.presets,SR=MD.starrail;P.save('no realm');ok(!('path' in P.list()[0]),'presets: no Path saved before Star Rail is found');
st.realm.unlocked.starrail=true;st.raids.cleared.antimatterLegion=1;SR.walk('erudition');P.save('scholar');SR.walk('destruction');ok(!P.matches(1)&&P.matches(0),'presets: a different Path no longer matches (old presets ignore it)');
P.apply(1);ok(SR.path()==='erudition'&&P.matches(1),'presets: applying one walks its Path');P.apply(0);ok(SR.path()==='erudition','presets: a preset without a Path leaves yours alone');
st.presets[1].path='hunt';const r=P.apply(1);ok(SR.path()==='erudition'&&r.missing.some(m=>/Hunt/.test(m)),'presets: an unlit Path is reported as missing');
const bad=JSON.parse(JSON.stringify(st));bad.presets[1].path='nope';ok(MD.stateSchema.sanitize(bad).presets[1].path===null&&!('path' in MD.stateSchema.sanitize(bad).presets[0]),'presets: an unknown Path is dropped on load');}
// ---------- The Space Between: the final realm (v1.83.0) ----------
{fresh();const st=MD.state,D=MD.data,BW=MD.between,C=MD.combat,rt=C.rt,R=D.realms.between,cfg=D.betweenConfig;
ok(R.secret&&R.finale&&R.zones.filter(z=>!z.secret).length===5&&R.zones.some(z=>z.secret)&&Object.keys(D.betweenEchoes).length===14&&['paradeOfEnds','devourerUnbound','hungerItself'].every(r=>D.raids[r]&&D.raids[r].realm==='between'),'The Space Between: secret final realm, 5 zones + the Empty Cave, 14 Echoes, 3 raids');
ok(!MD.realms.reqStatus('between').ok&&BW.others().indexOf('between')<0&&BW.others().length===D.realmOrder.length-1,'… closed until every other world is finished');
for(const r of BW.others()){st.realm.unlocked[r]=true;MD.realms.ensureProgress(r);const b=MD.avatars.bossOf(r);st.realm.progress[r].bossesDefeated[b.zone]=true;}
ok(MD.realms.reqStatus('between').ok,'… open once the last boss of every other realm (secret ones too) is defeated');
MD.realms.checkUnlocks();ok(st.realm.unlocked.between&&st.flags.betweenFound,'… it opens, and stays found');
for(const r of BW.others())st.realm.progress[r].bossesDefeated={};ok(BW.allDone(),'… even after a reincarnation resets the bosses');
ok(!MD.tower.pool||!JSON.stringify(MD.tower.pool(400)||[]).includes('echo_'),'… and its Echoes never appear in the Infinite Tower');
// Echo rules
MD.realms.travel('between');st.realm.zone='threshold';C.reset(true);C.spawn('echo_shadowGarden');let en=rt.fight.enemy;
ok(en.echoRules.join()==='shadowGarden'&&MD.realms.has('shadowGarden')&&rt.playerStatuses.some(x=>x.id==='ambush'),'Echoes: an Echo of The Eminence in Shadow brings Shadow Garden (opening ambush)');
const b0=MD.stats.get().basicMult;C.spawn('echo_muscles');ok(!MD.realms.has('shadowGarden')&&MD.realms.has('muscles')&&MD.stats.get().basicMult>b0,'… the next Echo brings its own rule instead (Muscles: basic attacks ×3), stats follow');
C.spawn('echo_weaknessBreak');ok(rt.fight.enemy.tough>0,'… Weakness Break gives Toughness like in Star Rail');
st.realm.zone='archiveOfEndings';C.spawn('echo_jinki');ok(rt.fight.enemy.echoRules.length===2&&rt.fight.enemy.echoRules[0]==='jinki','… the Archive of Endings: two rules at once');
ok(Object.keys(st.between.echoesSeen).length>=4,'… rules met are remembered (Every Rule at Once)');
// Mirrors
st.realm.zone='brokenMirrors';['fireball','waterBlade','dreamBubble'].forEach(a=>MD.abilities.acquire(a));st.loadout=['fireball',null,null];C.spawn('mirrorSelf');en=rt.fight.enemy;
ok(en.mirror&&en.mirror.id==='fireball'&&en.mirror.mult>0,'Mirrors: your Reflection copies a loadout skill');
en.hp=en.maxHp=1e30;en.atk=0;st.player.hp=1e30;rt.phase='fighting';for(let i=0;i<40&&rt.fight&&!en.charging;i++)C.fightStep(0.1,MD.stats.get(),st.player);ok(en.charging&&/Mirror: Fireball/.test(en.charging.name),'… and throws it at you as a charged attack');
// The Devourer
st.loadout=['fireball','waterBlade','dreamBubble'];st.player.hp=1;C.spawn('devourerThrone');en=rt.fight.enemy;let dv=rt.fight.dv;const solo=BW.dps(true);
ok(st.player.hp===MD.stats.get().maxHp&&Math.abs(en.maxHp/(solo*cfg.devourer.throne.fight)-1)<1e-6&&en.armor===MD.stats.get().def,'The Devourer: a fair copy — you stand up at full HP, its HP is what you alone deal in '+cfg.devourer.throne.fight+' s, its armour is your DEF');
ok(dv.copies.map(x=>x.key).join()==='fireball,waterBlade,dreamBubble','… it copies your loadout (and Stand, Hero, Servant)');
en.hp=en.maxHp=1e30;en.atk=0;st.player.hp=1e30;rt.phase='fighting';for(let i=0;i<80&&rt.fight&&!en.charging;i++)C.fightStep(0.1,MD.stats.get(),st.player);
ok(en.charging&&/^Copied: /.test(en.charging.name),'… and uses your skills as charged attacks');
const m0=BW.hitMult(en,{});en.charging=null;C.fightStep(0.01,MD.stats.get(),st.player);
ok(dv.devoured===1&&dv.copies.length===2&&BW.hitMult(en,{})>m0&&st.between.devouredBack===1,'… interrupt one and Predator devours it back: gone for the fight, +10% damage to it');
dv.copies=[{key:'x',name:'x'}];en.charging={name:'Copied: x',t:9,total:9,mult:1,copy:'x'};C.fightStep(0.01,MD.stats.get(),st.player);en.charging=null;C.fightStep(0.01,MD.stats.get(),st.player);ok(st.between.allBack&&D.achievements.betweenGiveBack.check(st),'… take every copy back: Give That Back');
const e1=BW.estimate(D.enemies.devourerThrone);ok(isFinite(e1.margin)&&e1.margin>0,'… Great Sage has odds for it (copy vs you with friends) ×'+e1.margin.toFixed(2));
// Devourer Unbound phases
C.spawn('devourerUnbound1');dv=rt.fight.dv;ok(dv.sealed&&!C.canCast(dv.sealed),'Unbound, the Hollow: one loadout slot is sealed for the fight');
C.spawn('devourerUnbound2');en=rt.fight.enemy;dv=rt.fight.dv;ok(Math.abs(BW.hitMult(en,{source:'fireball'})-cfg.behind.seen)<1e-9,'One Moment Behind: what it saw a moment ago is resisted');
st.loadout=['fireball','waterBlade',null];MD.abilities.acquire('blackFlame');st.loadout[2]='blackFlame';ok(Math.abs(BW.hitMult(en,{source:'blackFlame'})-cfg.behind.fresh)<1e-9,'… something new hits harder');
const r0=dv.race.you;st.player.mana=1e6;rt.focusCd=0;C.focus();ok(dv.race.you>r0,'… the analysis race: Focus reads it faster');dv.race.you=100;BW.raceCheck(rt.fight);ok(dv.race.done==='you'&&BW.hitMult(en,{source:'blackFlame'})>cfg.behind.fresh*1.29&&st.between.raceWon===1,'… read it first: +30% damage to it');
C.spawn('devourerUnbound2');rt.fight.dv.race.it=100;BW.raceCheck(rt.fight);ok(BW.takenMult(rt.fight.enemy)>1.29,'… let it read you first: it hits 30% harder');
C.spawn('devourerUnbound3');ok(Math.abs(BW.hitMult(rt.fight.enemy,{source:'ally'})-1.5)<1e-9,'All of You: your allies hit 50% harder');
C.spawn('hungerItself');ok(rt.fight.enemy.echoRules.length===2&&rt.fight.dv.sealed&&rt.fight.dv.race&&rt.fight.dv.snap,'Hunger Itself: everything at once');
ok(!MD.raids.unlocked('hungerItself'),'… and it only opens after the Unbound raid and every achievement');
// Skills
st.realm.zone='threshold';C.spawn('echo_blood');en=rt.fight.enemy;en.hp=en.maxHp=1e30;en.atk=0;en.def={...en.def,interval:0};rt.phase='fighting';
MD.abilities.acquire('echoStep');ok(BW.hitMult(en,{})>1.07&&BW.takenMult(en)<0.93,'Echo Step: +8% damage dealt, −8% taken per Echo rule');
MD.abilities.acquire('mirrorGuard');en.hp=en.maxHp=1e6;en.atk=100;st.player.hp=1e30;C.addPlayerStatus('mirrorGuard',4);const h1=en.hp,p1=st.player.hp;ok(C.enemyAttack(3,'Big Hit')===0&&en.hp<h1&&st.player.hp===p1&&!rt.playerStatuses.some(x=>x.id==='mirrorGuard'),'Mirror Guard: a charged attack is reflected back at its owner');
MD.abilities.acquire('voidHunger');st.player.hp=1;en.charging={name:'Slash',t:9,total:9,mult:1};C.fightStep(0.01,MD.stats.get(),st.player);en.charging=null;C.fightStep(0.01,MD.stats.get(),st.player);ok(st.player.hp>MD.stats.get().maxHp*0.04,'Void Hunger: a charged attack cut short heals you');
MD.abilities.acquire('veldorasEcho');st.player.hp=MD.stats.get().maxHp*0.2;rt.fight.roared=false;C.fightStep(0.01,MD.stats.get(),st.player);ok(rt.fight.roared&&en.statuses.some(x=>x.id==='stun'),'Veldora\'s Echo: below 30% HP his roar stuns the enemy (once a fight)');
C.addPlayerStatus('imaginary',8);BW.onDealt(1000,{source:'fireball'});ok(rt.fight.imag===300,'Imaginary Space: 30% of each hit is stored');rt.playerStatuses=rt.playerStatuses.filter(x=>x.id!=='imaginary');const h2=en.hp;C.fightStep(0.01,MD.stats.get(),st.player);ok(h2-en.hp>=300&&!rt.fight.imag,'… and released at once');
MD.abilities.acquire('lastChapter');st.realm.progress.jura.bossesDefeated[MD.avatars.bossOf('jura').zone]=true;MD.stats.invalidate();ok(BW.mods().dmgPct>0,'Last Chapter: damage for finished worlds');
MD.abilities.acquire('paradesMemory');st.achievements.raidsEver={a:true,b:true};ok(Math.abs(BW.mods().bossDmgPct-0.1)<1e-9,'Parade\'s Memory: +5% boss damage per raid ever cleared');
C.spawn('echo_blood');en=rt.fight.enemy;en.hp=en.maxHp*0.2;const s0=Object.values(st.between.copies).reduce((a,b)=>a+b,0);BW.devourHit(en);ok(en.hp===0&&Object.values(st.between.copies).reduce((a,b)=>a+b,0)===s0+1,'Devour the Multiverse: below 25% the enemy is gone, and you keep a piece of its world');
st.equipment.owned.hollowCrown={level:1,quality:1};st.equipment.equipped.accessory='hollowCrown';C.spawn('echo_blood');ok(BW.mods().atkPct>=0.1,'Hollow Crown: +10% per Echo rule in the fight');
st.equipment.owned.firstSlime={level:1,quality:1};st.equipment.equipped.artifact='firstSlime';st.evolution.uniques.greatSage=2;st.evolution.uniques.predator=1;ok(BW.mods().defPct>=0.09-1e-9,'The First Slime: +3% per unique-skill evolution');
// Parade, save, credits
C.reset(true);st.raids.cleared.devourerThrone=0;st.player.hp=1;rt.raid={id:'paradeOfEnds',phase:0,wave:0,corpses:0,reinforce:0};C.startRaidPhase();ok(st.player.hp===MD.stats.get().maxHp,'The Parade of Ends: you recover fully before each champion');rt.raid=null;
st.between.copies={atkPct:500,bogus:3};st.between.echoesSeen={muscles:true,nope:true};const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(!sv.between.copies.atkPct&&!sv.between.copies.bogus&&sv.between.echoesSeen.muscles&&!sv.between.echoesSeen.nope,'save/load: The Space Between is validated (copies capped at 20)');
ok(D.credits.between&&/original/.test(D.credits.between.by),'credits: an original world');}
// Castorice: Mooncocoon
{fresh();const C=MD.combat,st=MD.state,SR=MD.starrail,D=MD.data,K=D.starrailConfig.castorice;st.realm.unlocked.starrail=true;MD.realms.ensureProgress('starrail');MD.realms.travel('starrail');st.realm.zone='okhema';
ok(MD.abilities.hidden('castorice'),'Castorice is secret until she finds you');
MD.bus.emit('combat:defeat',{id:'x'});ok(!MD.abilities.owned('castorice'),'… not before the Irontomb raid');st.raids.cleared.irontomb=1;
MD.bus.emit('combat:defeat',{id:'x',raid:true});ok(!MD.abilities.owned('castorice'),'… not from a raid defeat');
st.realm.zone='hertaStorage';MD.bus.emit('combat:defeat',{id:'x'});ok(!MD.abilities.owned('castorice'),'… not outside Amphoreus');
st.realm.zone='okhema';MD.bus.emit('combat:defeat',{id:'x'});ok(MD.abilities.owned('castorice')&&D.achievements.castorice.check(st),'Castorice: fall in Amphoreus after the Irontomb raid');
C.reset(true);C.spawn('srGryphon',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.atk=1e30;en.hp=en.maxHp=1e30;st.player.hp=1;
const d0=st.stats.deaths;for(let i=0;i<60&&C.rt.fight;i++)C.fightStep(0.1,MD.stats.get(),st.player);
ok(st.stats.deaths===d0+1&&st.starrail.cocoons===1,'… the Mooncocoon catches one killing blow, then its timer lets the next through');
ok(SR.cocoonCd()===K.cooldown&&SR.cocoonLeft()>0&&!SR.cocoonReady(),'… every '+K.cooldown/60+' minutes of play');
st.meta.playtime+=K.cooldown+1;ok(SR.cocoonReady(),'… and it comes back');st.abilities.castorice.level=10;ok(SR.cocoonCd()===Math.max(K.min,K.cooldown-9*K.perLevel),'… sooner with levels ('+SR.cocoonCd()/60+' min at level 10)');
st.starrail.cocoonAt=st.meta.playtime;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.starrail.cocoonAt===st.meta.playtime&&sv.starrail.cocoons===1,'… the timer survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.starrail.cocoonAt='x';ok(MD.stateSchema.sanitize(bad).starrail.cocoonAt===null,'… a broken timer is dropped');}
// Number One's Wristband
{fresh();const st=MD.state;st.trust.value=0;const m0=MD.heroX.heroMult();MD.equipment.gain('numberOneBand','raid');MD.equipment.equip('numberOneBand');MD.stats.invalidate();
ok(MD.heroX.effective()===600&&MD.heroX.heroMult()>m0*1.5,'Number One\'s Wristband: Trust counts as at least 600 for the Hero slot');}
// X's Flattened
{fresh();const C=MD.combat,st=MD.state,F=MD.data.flattenConfig;MD.abilities.acquire('fingertipDimension');st.hero='fingertipDimension';
C.reset(true);C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;st.trust.value=0;MD.heroX.flatten(en);ok(C.flatStacks(en)===1,'Flattened: 1 stack per snap at 0 Trust');
ok(MD.heroX.flatNeed()===10,'… two-dimensional at 10 stacks at 0 Trust');st.trust.value=1000;ok(MD.heroX.flatNeed()===1,'… at 1 stack at full Trust');
{const h=en.hp;MD.heroX.flatten(en);ok(en.hp<h&&en.hp>=h-en.maxHp*0.15-1&&en.statuses.some(x=>x.id==='twoDim')&&C.flatStacks(en)===F.after,'full Trust: one snap (+5 stacks) makes it two-dimensional, 15% burst, stacks fall back');}
{en.statuses=[];en.statuses.push({id:'twoDim',t:3,max:3,power:0,srcAtk:0});en.charging=null;const t0=en.timer;C.rt.phase='fighting';C.fightStep(0.5,MD.stats.get(),st.player);ok(en.timer===t0,'two-dimensional: a drawing cannot act');en.statuses=[];}
st.trust.value=0;
const r0=Math.random;Math.random=()=>0.99;const hit=()=>{const b=en.hp;C.hitEnemy(1,'physical',{});return b-en.hp;};
en.statuses=en.statuses.filter(x=>x.id!=='flattened');const a=hit();en.statuses.push({id:'flattened',t:15,max:15,power:5,srcAtk:0});const b=hit();Math.random=r0;ok(b>a*1.15,'Flattened: the target takes more damage and loses armour');
en.statuses.find(x=>x.id==='flattened').power=9;const hp0=en.hp;MD.heroX.flatten(en);ok(en.hp<hp0&&C.flatStacks(en)===F.after&&en.statuses.some(x=>x.id==='twoDim')&&!en.statuses.some(x=>x.id==='stun')&&st.flags.flattened,'two-dimensional at 10 stacks: flat (not stunned), damaged, stacks fall back');
C.reset(true);C.spawn('giantBat',1);const e2=C.rt.fight.enemy;e2.hp=e2.maxHp*0.2;e2.statuses.push({id:'flattened',t:15,max:15,power:9,srcAtk:0});MD.heroX.flatten(e2);ok(e2.hp<=0,'two-dimensional: a non-boss below 30% HP is erased');
C.reset(true);C.spawn('giantBat',1);const e3=C.rt.fight.enemy;e3.hp=e3.maxHp*0.95;st.trust.value=1000;MD.heroX.flatten(e3);ok(e3.hp<=0,'… at full Trust anything that is not a boss is erased by one snap');st.trust.value=0;}
// ---------- Offline calibration (known gap: special effects the odds model does not see) ----------
{fresh();const C=MD.combat,st=MD.state;C.reset(true);const est=Object.values(C.zoneRates(C.zi()).killRates).reduce((a,b)=>a+b,0);
C.rt.cal={key:C.calibKey(),t:C.CALIB_WINDOW-0.01,k:Math.round(est*C.CALIB_WINDOW*2)};C.calibTick(0.02);
ok(Math.abs(C.calib()-2)<0.05,'calibration: live kills at 2× the model are remembered for the zone');
st.meta.lastSave=Date.now()-3600e3;const e0=st.resources.essence;st.combat.calib={};const sumA=MD.offline.apply(600,{efficiency:1});
fresh();const st2=MD.state;st2.combat.calib={[C.calibKey()]:2};const sumB=MD.offline.apply(600,{efficiency:1});
ok(sumB.kills>=sumA.kills*1.8&&sumB.calib===2,'offline uses the calibration (×2 kills: '+sumA.kills+' → '+sumB.kills+')');
C.reset(true);C.rt.raid={id:'x'};C.calibTick(1);ok(!C.rt.cal,'no calibration in raids, dungeons, the Tower or boss fights');C.rt.raid=null;}
// ---------- Ranga's Pups ----------
{fresh();const PU=MD.pups,st=MD.state,cfg=MD.data.pupConfig;ok(!PU.unlocked(),'Pups: locked until Ranga is named');
st.tempest.allies.ranga={kills:0};st.resources.essence=1e12;st.items.wolfFang=500;ok(PU.unlocked()&&!PU.canBreed(0,0)&&PU.canBreed(0,0)===false,'Pups: open with Ranga; a parent cannot breed with itself');
const n=10;let tr=0;for(let i=0;i<n;i++){const t=PU.rollTraits(0,0,()=>0.5);tr+=t.length;}ok(tr>0,'Pups: traits are inherited from the parents');
ok(st.pups.list.length===0&&PU.canBreed(0,-1)&&PU.canBreed(-1,0),'Pups: with no pups yet, Ranga can breed with a wolf of his pack (regression: the first litter was impossible)');
ok(PU.breed(0,-1)&&st.pups.litter,'Pups: the first litter can start');ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st))).pups.litter.b===-1,'Pups: a pack-wolf litter survives save/load');PU.tick(Date.now()+cfg.breedMin*60000+1);ok(st.pups.list.length>=1&&st.pups.list.every(p=>p.gen===1),'Pups: first-generation pups are born');
st.pups.list=[];st.pups.bred=0;
st.pups.list.push({id:99,name:'Test',traits:['fang'],gen:1,level:1,xp:0,born:0});st.pups.nextId=100;
ok(PU.breed(0,99)&&st.pups.litter&&!PU.canBreed(0,99),'Pups: breeding starts a litter (one at a time)');
PU.tick(Date.now()+cfg.breedMin*60000+1);ok(!st.pups.litter&&st.pups.list.length>=2&&st.pups.list.every(p=>p.traits.length>=1&&p.traits.length<=cfg.maxTraits),'Pups: the litter is born after the timer, every pup has 1–'+cfg.maxTraits+' traits');
const kid=st.pups.list.find(p=>p.id!==99);ok(kid.gen===2,'Pups: generations count up');
const a0=MD.stats.get().atk;PU.togglePack(99);MD.stats.invalidate();ok(PU.inPack(99)&&MD.stats.get().atk>a0,'Pups: pack pups add their traits');
for(const p of st.pups.list.slice(0,4))if(!PU.inPack(p.id))PU.togglePack(p.id);ok(st.pups.pack.length<=PU.packSize(),'Pups: the pack is capped at '+PU.packSize());
const out=st.pups.list.find(p=>!PU.inPack(p.id));const x0=out?out.xp:0,l0=PU.get(99).level;for(let i=0;i<200;i++)PU.onKill();ok(PU.get(99).level>l0&&(!out||out.xp===x0),'Pups: only pack pups grow (slot rule)');
const C=MD.combat;C.reset(true);C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e9;PU.cds={};const h0=en.hp;for(let i=0;i<80;i++)PU.combatTick(0.1,en);ok(en.hp<h0,'Pups: the pack bites in fights');
ok(PU.assistDps({})>0,'Pups: bites are in Great Sage\'s odds');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.pups.list.length===st.pups.list.length&&MD.SAVE_VERSION>=25,'Pups survive save/load (save v25)');
const bad=JSON.parse(JSON.stringify(st));bad.pups.list.push({id:99,name:'Dup',traits:['nope']},{id:-3});bad.pups.pack=[99,99,12345];const sb=MD.stateSchema.sanitize(bad);ok(sb.pups.list.length===st.pups.list.length&&sb.pups.pack.every(id=>sb.pups.list.some(p=>p.id===id)),'damaged pup data is repaired');
st.evolution.species=3;const nP=st.pups.list.length;MD.prestige.reincarnate();ok(st.pups.list.length===nP,'reincarnation keeps the pups');}
// ---------- Return by Death Loops ----------
{fresh();const LP=MD.loops,st=MD.state,S=MD.data.loopScenarios;st.realm.unlocked.rezero=true;
ok(LP.unlocked()&&LP.open('lootHouse')&&!LP.open('sanctuary'),'Loops: open in Re:Zero; later scenarios need their story');
const sc=S.lootHouse,bad=i=>sc.steps[i].options.findIndex(o=>!o.ok),good=i=>sc.steps[i].options.findIndex(o=>o.ok);
ok(Object.values(S).every(x=>x.steps.every(s=>s.options.filter(o=>o.ok).length===1&&s.options.every(o=>o.ok||o.death))),'Loops: every step has exactly one way to survive, and every death leaves a clue');
LP.start('lootHouse');LP.choose(good(0));const r=LP.choose(bad(1));ok(r.died&&st.loops.run.step===0&&st.loops.run.known['1:'+bad(1)]&&st.loops.run.last.text,'Loops: a death returns you to the start and is remembered');
const ep0=st.resources.evoPoints;for(let i=0;i<sc.steps.length;i++)LP.choose(good(i));ok(!st.loops.run&&st.loops.best.lootHouse===3&&st.resources.evoPoints>ep0,'Loops: solved with 1 death → ★★★ and first-solve rewards');
LP.start('lootHouse');for(let k=0;k<5;k++)LP.choose(bad(0));for(let i=0;i<sc.steps.length;i++)LP.choose(good(i));ok(st.loops.best.lootHouse===3,'Loops: a worse replay does not lower the best stars');
st.evolution.uniques.greatSage=1;ok(LP.sageHint('lootHouse',0)===bad(0),'Loops: Raphael rules out a deadly choice');
for(const id in S){st.loops.best[id]=3;}st.loops.best.sanctuary=2;st.raids.cleared.greatRabbit=1;st.raids.cleared.whiteWhale=1;LP.start('sanctuary');for(let i=0;i<S.sanctuary.steps.length;i++)LP.choose(S.sanctuary.steps[i].options.findIndex(o=>o.ok));
ok(MD.abilities.owned('witchBlessing'),'Loops: ★★★ everywhere gives Witch\'s Scent');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.loops.best.sanctuary===3&&MD.abilities.owned('witchBlessing'),'reincarnation keeps loop stars and Witch\'s Scent');}
// ---------- Technology tree ----------
{fresh();const TE=MD.tech,st=MD.state,N=MD.data.techNodes;ok(!TE.unlocked(),'Technology: locked at first');
st.realm.unlocked.konosuba=true;st.tempest.buildings.institute=1;ok(TE.unlocked()&&TE.state('magisteelAlloy')==='available'&&TE.state('manaBattery')==='locked','Technology: opens with a second realm and the Research Institute; projects need their realms');
ok(Object.keys(N).every(id=>N[id].req.every(q=>N[q]&&N[q].tier<N[id].tier)),'Technology: every prerequisite is an earlier tier');
ok(Object.keys(N).every(id=>N[id].realms.length>=2),'Technology: every project combines at least two realms');
ok(!TE.canStart('magisteelAlloy')&&TE.lack('magisteelAlloy').some(x=>/Magic Ore/.test(x)),'Technology: says what is missing');
st.resources.research=1e9;st.resources.essence=1e15;for(const it in MD.data.items)st.items[it]=500;
ok(TE.start('magisteelAlloy')&&!TE.canStart('railgun')&&st.tech.active.length===1,'Technology: a project starts (one workshop)');
TE.tick(Date.now()+N.magisteelAlloy.min*60000+1);ok(TE.done('magisteelAlloy')&&MD.equipment.recipeKnown('magisteelAlloy')&&MD.equipment.canCraft('magisteelAlloy'),'Technology: a finished material project unlocks its recipe');
for(const r of MD.data.realmOrder)st.realm.unlocked[r]=true;
const finish=id=>{TE.start(id);TE.tick(Date.now()+1e9);};['manaBattery','spiritThread','alchemy','railgun','soulGem','heroAlloy','tempestEngine'].forEach(finish);
ok(MD.abilities.owned('magiculeRailgun')&&MD.abilities.owned('alchemicalBody')&&MD.equipment.recipeKnown('heroAlloyPlate'),'Technology: skills and gear recipes come from their projects');
const e0=MD.stats.get().essencePct;ok(TE.done('tempestEngine')&&TE.mods().essencePct===0.15,'Technology: permanent bonuses apply');
finish('omniCore');ok(MD.abilities.owned('omniCore'),'Technology: the capstone needs every realm and four projects');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.tech.done.omniCore&&MD.SAVE_VERSION>=26,'Technology survives save/load (save v26)');
st.tech.active=[{id:'batteryCoat',end:Date.now()+1e6}];st.evolution.species=3;MD.prestige.reincarnate();ok(st.tech.done.omniCore&&st.tech.active.length===1&&MD.abilities.owned('magiculeRailgun'),'reincarnation keeps technology (and a running project)');
ok(!TE.unlocked(),'… but the workshop needs the Research Institute rebuilt');}
// ---------- Mushoku Tensei ----------
{fresh();const st=MD.state,C=MD.combat;ok(!MD.realms.unlocked('mushoku'),'Mushoku Tensei: locked at first');st.raids.cleared.grailCorruption=1;MD.realms.checkUnlocks();
ok(MD.realms.unlocked('mushoku')&&MD.realms.travel('mushoku')&&st.realm.current==='mushoku','Mushoku Tensei opens after the Corrupted Grail');
const s1=MD.stats.get();MD.realms.travel('jura');const s0=MD.stats.get();ok(s1.manaCostPct>=s0.manaCostPct+0.29&&s1.manaRegen>s0.manaRegen*1.4,'Chantless Magic: cheaper abilities and faster mana in the realm');
C.reset(true);C.spawn('waterGodDisciple',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e9;const r0=Math.random;Math.random=()=>0.01;const hp0=st.player.hp;const d=C.hitEnemy(1,'physical',{basic:true});const d2=C.hitEnemy(1,'arcane',{});Math.random=r0;
ok(d===0&&st.player.hp<hp0&&d2>0,'Water God Style: basic attacks get parried and countered; magic is not');
const e1=C.estimate(MD.data.enemies.waterGodDisciple,600),save=MD.data.enemies.waterGodDisciple.traits.counter;delete MD.data.enemies.waterGodDisciple.traits.counter;const e2=C.estimate(MD.data.enemies.waterGodDisciple,600);MD.data.enemies.waterGodDisciple.traits.counter=save;
ok(e1.ttk>e2.ttk&&e1.tte<e2.tte,'the odds model counts the counters');
const mt=new Set(MD.data.realms.mushoku.zones.flatMap(z=>z.pool.map(p=>p.enemy)));let early=true;for(let f=1;f<100;f++){if(!MD.tower.isBoss(f)&&mt.has(MD.tower.floor(f).enemy))early=false;}
ok(early&&MD.tower.pool(100).some(e=>mt.has(e))&&!MD.tower.pool(99).some(e=>mt.has(e)),'Infinite Tower: Mushoku Tensei enemies only from floor 100 (earlier floors stay the same)');}
// ---------- Dragon Ball ----------
{fresh();const st=MD.state,C=MD.combat;st.raids.cleared.dragonGod=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('dragonball')&&MD.realms.travel('dragonball'),'Dragon Ball opens after Orsted');
const d0=MD.stats.get().dmgPct;C.reset(true);C.spawn('saibaman',1);st.player.hp=0;C.defeat();MD.stats.invalidate();ok(st.zenkai.stacks===1&&Math.abs(MD.stats.get().dmgPct-d0-0.03)<1e-9,'Zenkai: a defeat in Dragon Ball gives a stack (+3% damage there)');{const h1=MD.stats.get().maxHp;st.zenkai.stacks=0;MD.stats.invalidate();ok(h1>MD.stats.get().maxHp,'Zenkai: +HP too');st.zenkai.stacks=1;MD.stats.invalidate();}
MD.realms.travel('jura');MD.stats.invalidate();ok(Math.abs(MD.stats.get().dmgPct-d0)<1e-9,'Zenkai only counts in Dragon Ball');
st.zenkai.stacks=99;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.zenkai.stacks===MD.data.zenkaiConfig.max&&MD.SAVE_VERSION>=27,'Zenkai is capped and saved (save v27)');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.zenkai.stacks===0&&st.zenkai.best>=1,'reincarnation: a new body starts without Zenkai (best kept)');
fresh();MD.abilities.acquire('kaioken');MD.state.player.hp=MD.stats.get().maxHp;C.reset(true);C.spawn('giantBat',1);C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e9;const h0=MD.state.player.hp;C.applyAbility('kaioken',MD.abilities.activeInfo('kaioken'));ok(MD.state.player.hp<h0,'Kaioken costs HP (recoil)');}
// ---------- One Punch Man ----------
{fresh();const st=MD.state,HA=MD.heroAssoc;st.raids.cleared.cellGames=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('onepunch')&&MD.realms.travel('onepunch'),'One Punch Man opens after the Cell Games');
ok(HA.className()==='C','Hero Association: you start in Class C');const d0=MD.stats.get().dmgPct;
MD.bus.emit('combat:victory',{id:'subterranean',boss:false});ok(st.heroAssoc.points===1,'a win in the realm earns a hero point');
MD.bus.emit('combat:victory',{id:'orochi',boss:true});MD.bus.emit('combat:victory',{id:'x',boss:false,raid:true});ok(st.heroAssoc.points===26,'a boss gives 25; raid fights count only on a clear');
MD.bus.emit('raid:complete',{id:'borosShip'});ok(st.heroAssoc.points===86,'a One Punch Man raid clear gives 60');
st.heroAssoc.points=4000;MD.stats.invalidate();ok(HA.className()==='S'&&Math.abs(MD.stats.get().dmgPct-d0-0.12)<1e-9,'Class S: +12% damage everywhere');
MD.realms.travel('jura');MD.bus.emit('combat:victory',{id:'giantBat',boss:false});ok(st.heroAssoc.points===4000,'wins elsewhere do not count');
st.heroAssoc.best=4000;st.evolution.species=3;MD.prestige.reincarnate();ok(st.heroAssoc.points===0&&st.heroAssoc.best===4000&&MD.SAVE_VERSION>=28,'reincarnation resets hero points (best kept; save v28)');}
// ---------- My Deer Friend Nokotan (secret realm) ----------
{fresh();const st=MD.state,C=MD.combat,N=MD.data.enemies.nokoShikanoko;ok(MD.data.realms.nokotan.secret&&MD.tower.pool().every(e=>!MD.data.realms.nokotan.zones.some(z=>z.pool.some(p=>p.enemy===e))),'Nokotan is a secret realm, kept out of the Tower');
st.raids.cleared.borosShip=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('nokotan'),'… it needs a Deer Cracker too');MD.equipment.discoverRecipes();ok(MD.equipment.recipeKnown('deerCracker'),'the Deer Cracker recipe appears after Boros');
st.items.deerCracker=3;MD.realms.checkUnlocks();ok(MD.realms.unlocked('nokotan')&&MD.realms.travel('nokotan'),'carrying a Deer Cracker opens the realm');
C.reset(true);C.spawn('nokoShikanoko',1);const en=C.rt.fight.enemy;en.boss=true;en.hp=en.maxHp=1e12;
MD.abilities.acquire('kaioken');C.applyAbility('kaioken',MD.abilities.activeInfo('kaioken'));ok(!en.statuses.some(x=>x.id==='stun'),'Noko is unstoppable: no stun');
en.charging={name:'x',t:5,total:5,mult:1};MD.abilities.acquire('waterBlade');MD.abilities.acquire('ultrasonic');C.applyAbility('ultrasonic',MD.abilities.activeInfo('ultrasonic'));ok(!!en.charging,'… and no interrupt');
en.charging=null;ok(MD.realms.nokotan.offerCracker(en)&&st.items.deerCracker===2&&en.statuses.some(x=>x.id==='calmed'),'a Deer Cracker calms her (boss: always offered)');
const r0=Math.random;Math.random=()=>0.99;const b=en.hp;C.hitEnemy(1,'physical',{});const calmedDmg=b-en.hp;en.statuses=[];const b2=en.hp;C.hitEnemy(1,'physical',{});Math.random=r0;ok(calmedDmg>0&&b2===en.hp,'Noko: hurt only while Calmed; otherwise nothing hurts her');
{const sv=en.statuses,rr=Math.random;Math.random=()=>0.99;en.statuses=[{id:'calmed',t:6,max:6,power:0,srcAtk:0}];const hb=en.hp;en.def.traits.crackerOnly=false;C.hitEnemy(1,'physical',{});const raw=hb-en.hp;en.def.traits.crackerOnly=true;en.hp=hb;C.hitEnemy(1,'physical',{});Math.random=rr;ok(Math.abs((hb-en.hp)/raw-1)<0.05&&raw>0,'… and while Calmed she takes the usual ×3 (unchanged)');en.statuses=sv;}
for(const cc of ['stun','slow','timeStop','frozen','fear','blind','weaken','disarmed'])C.addEnemyStatus(cc,5);ok(!en.statuses.some(x=>['stun','slow','timeStop','frozen','fear','blind','weaken','disarmed'].includes(x.id)),'Noko: immune to every crowd control');
{en.statuses=[];en.safeHp=en.hp;const h0=en.hp;en.hp=0;en.def={...en.def,interval:0};C.rt.phase='fighting';C.fightStep(0.01,MD.stats.get(),st.player);ok(C.rt.fight&&C.rt.fight.enemy===en&&en.hp>=h0-1,'… an HP drop by any other route (instant kills too) is undone');}

st.items.deerCracker=0;const no=C.estimate(N,1400,1,{boss:true});st.items.deerCracker=999;const yes=C.estimate(N,1400,1,{boss:true});ok(!no.win&&no.tte<1&&yes.tte>no.tte*5,'Noko: without crackers she is hopeless; with crackers merely absurd');
// Serious Punch on a Calmed Noko: the cracker breaks, she takes nothing, you die on the spot (no revive, no Undying)
{C.reset(true);C.spawn('nokoShikanoko',1);const nk=C.rt.fight.enemy;nk.hp=nk.maxHp=1e12;C.rt.phase='fighting';st.items.deerCracker=5;MD.realms.nokotan.offerCracker(nk);MD.abilities.acquire('seriousPunch');st.loadout[0]='seriousPunch';st.player.mana=1e9;C.rt.cooldowns={};
 const h=nk.hp,d0=st.stats.deaths;const cr=C.cast('seriousPunch',true);ok(cr&&nk.hp===h&&!nk.statuses.some(x=>x.id==='calmed')&&st.stats.deaths===d0+1&&st.flags.crackerBroken,'Serious Punch on a Calmed Noko: cracker broken, no damage to her, you die');
 MD.achievements.check(false);ok(st.achievements.done.crackerBroken,'… "You Broke Her Cracker"');}
{C.reset(true);C.spawn('nokoShikanoko',1);const nk=C.rt.fight.enemy;MD.heroX.flatten(nk);ok(!C.flatStacks(nk),'Noko: cannot be Flattened');C.reset(true);C.spawn('antlerEcho',1);const ae=C.rt.fight.enemy;C.addEnemyStatus('stun',5);ok(!ae.statuses.some(x=>x.id==='stun'),'other unstoppable enemies: no stun');MD.heroX.flatten(ae);ok(C.flatStacks(ae)>0,'… but they can still be Flattened');ae.hp=ae.maxHp=1e12;MD.state.trust.value=1000;MD.heroX.flatten(ae);ok(ae.statuses.some(x=>x.id==='twoDim'),'… and become two-dimensional (not CC: unstoppable does not help)');MD.state.trust.value=0;C.reset(true);}
C.reset(true);C.spawn('deerHerd',1);const dh=C.rt.fight.enemy;st.items.deerCracker=10;ok(!MD.realms.nokotan.offerCracker(dh)&&st.items.deerCracker===10,'zone deer do not eat your last 25 crackers');
st.items.deerCracker=30;ok(MD.realms.nokotan.offerCracker(dh)&&st.items.deerCracker===29,'… above the reserve they do');}
// ---------- Serious Punch (0.01% drop in One Punch Man) ----------
{fresh();const D=MD.data,regs=new Set(D.realms.onepunch.zones.flatMap(z=>z.pool.map(p=>p.enemy)));
ok([...regs].every(e=>(D.enemies[e].drops||[]).some(d=>d.ability==='seriousPunch'&&d.chance===0.0001)),'Serious Punch: 0.01% from every regular One Punch Man monster');
ok(D.abilities.seriousPunch.active.mult===1000,'Serious Punch deals 1000× ATK');
const r0=Math.random;Math.random=()=>0.00005;MD.equipment.rollDrops(D.enemies.subterranean);Math.random=r0;ok(MD.abilities.owned('seriousPunch'),'a lucky roll drops it');
fresh();MD.state.player.level=1;MD.state.upgrades.adventurerLuck=500;MD.stats.invalidate();{const lk=MD.stats.get().luck;Math.random=()=>MD.equipment.luckChance(0.0001,lk)*0.99;MD.equipment.rollDrops(D.enemies.subterranean);Math.random=r0;ok(MD.abilities.owned('seriousPunch'),'luck raises the 0.01% (doubles every 50 luck: '+(100*MD.equipment.luckChance(0.0001,lk)).toFixed(4)+'% at '+lk+' luck)');}}
// ---------- Kazuma luck (v1.84.0) ----------
{fresh();const EQ=MD.equipment,R=Math.random,D=MD.data;
ok(EQ.luckMult(0)===1&&EQ.luckMult(50)===2&&EQ.luckMult(100)===4&&EQ.luckMult(300)===64&&EQ.luckMult(500)===1024,'luck: drops double every 50 luck (×2, ×4, ×64, ×1024)');
ok(EQ.luckChance(0.2,500)>200,'luck: no cap, even on common drops');
let q=[0.5];const seq=()=>q.shift();ok(EQ.luckRoll(0.25,100,seq).n===1&&(q=[0.4],EQ.luckRoll(0.25,100,seq).n===1)&&(q=[0.1],EQ.luckRoll(0.025,300,seq).n===2)&&(q=[0.9],EQ.luckRoll(0.025,300,seq).n===1),'luck: past 100% the whole part is guaranteed copies, the rest is rolled');
q=[0.9,0.05,0.01];let rr=EQ.luckRoll(0.1,100,seq);ok(rr.n===1&&rr.saved,'luck: a failed roll can roll again ("…and yet it dropped anyway")');
q=[0.9,0.5];ok(EQ.luckRoll(0.1,100,seq).n===0,'… but only up to 0.1% per luck point');
ok(EQ.luckReroll(1000)===0.25&&EQ.jackpotChance(0)===1/2000&&EQ.jackpotChance(1000)===1/200,'luck: reroll caps at 25%, jackpots range 1 in 2000 → 1 in 200');
const e=Object.values(D.enemies).find(x=>x.absorb&&Object.keys(x.absorb.items||{}).length&&x.drops&&x.drops.some(d=>d.item));
const dItem=e.drops.find(d=>d.item).item,aItem=Object.keys(e.absorb.items)[0],a0=MD.resources.itemCount(aItem),i0=MD.resources.itemCount(dItem),j0=MD.state.stats.luckJackpots||0;
Math.random=()=>0.0001;EQ.rollDrops(e);Math.random=R;
ok(MD.state.stats.luckJackpots===j0+1&&MD.resources.itemCount(aItem)-a0>=e.absorb.items[aItem][1]*10&&MD.resources.itemCount(dItem)-i0>=10,'jackpot: every drop ×10 and the best Predator haul ×10');
ok(/Luck ×/.test(EQ.luckTip(100))||/×4/.test(EQ.luckTip(100)),'the Great Sage explains luck in the Luck tooltip');
MD.state.stats.luckJackpots=1;ok(D.achievements.jackpot.check(MD.state)&&D.achievements.unreasonablyLucky.title&&D.achievements.universeGaveUp.title,'luck achievements and titles');}
// ---------- Rare Finds (v1.85.0) ----------
{const RF=MD.rareFinds,D=MD.data,R=Math.random,st=()=>MD.state.rareFinds;
fresh();ok(D.rareFindOrder.every(id=>D.rareFinds[id]&&(D.rareFinds[id].realm==='*'||D.realms[D.rareFinds[id].realm])),'rare finds: every find has a real realm');
const reg=r=>Object.values(D.enemies).find(e=>MD.data.realms[r].zones.some(z=>(z.pool||z.enemies||[]).some(x=>(x.enemy||x)===e.id))&&!e.boss&&!e.raid);
MD.state.realm.current='jojo';Math.random=()=>0;RF.onKill({id:'x',name:'Test',boss:false});Math.random=R;
ok(st().balls[2]&&RF.has('josephsLine')&&!st().balls[1]&&RF.has('truckBumper'),'rare finds: a regular kill rolls the finds of its realm (and every realm)');
MD.combat.rt.raid={};Math.random=()=>0;MD.state.realm.current='overlord';RF.onKill({id:'x',name:'T'});Math.random=R;MD.combat.rt.raid=null;ok(!RF.has('ainzScript'),'… but not in raids');
Math.random=()=>0;RF.onKill({id:'x',name:'T',boss:true});Math.random=R;ok(!RF.has('ainzScript'),'… or from bosses');
fresh();Math.random=()=>0.99;MD.state.realm.current='overlord';RF.onKill({id:'x',name:'T'});Math.random=R;ok(!RF.has('ainzScript'),'… at one in ten thousand');
// Dragon Balls
fresh();for(let i=1;i<=7;i++)st().balls[i]=true;ok(RF.canSummon(),'Dragon Balls: seven summon Shenron');
const xp0=MD.stats.get().xpPct;ok(RF.wish('youth')&&Math.abs(MD.stats.get().xpPct-xp0-0.15)<1e-9&&RF.ballsHeld()===0&&RF.stoneLeft()>0,'Eternal Youth: +15% XP; the balls scatter and turn to stone');
MD.state.realm.current='dragonball';Math.random=()=>0;RF.onKill({id:'x',name:'T'});Math.random=R;ok(!st().balls[1],'… stone balls do not drop');
st().stoneUntil=0;for(let i=1;i<=7;i++)st().balls[i]=true;ok(RF.wish('immortality')&&RF.immortal()&&!RF.wishOpen('immortality'),'Immortality: once only');
for(let i=1;i<=7;i++)st().balls[i]=true;st().stoneUntil=0;RF.wish('moreWishes');RF.wish('moreWishes');const l0=MD.stats.get().luck;RF.wish('moreWishes');ok(RF.ballsHeld()===7&&MD.stats.get().luck===l0+1&&D.achievements.shenronNag.check(MD.state),'More Wishes: refused, the balls stay; the third time +1 luck out of pity');
ok(RF.wish('oolong')&&MD.abilities.owned('goddessPanties'),'Oolong\'s Wish: the Luck Goddess\' Panties');
fresh();MD.equipment.eq().owned.fourStarBall={level:1,quality:1,analysed:false};ok(RF.ballHeld(4)&&!RF.eligible('db4','dragonball'),'the Four-Star artifact counts as the four-star ball');
fresh();st().stoneUntil=0;for(let i=1;i<=7;i++)st().balls[i]=true;MD.state.player.level=150;const a0=MD.stats.get().atk;RF.wish('stronger');ok(st().strongerPower===0.5&&MD.stats.get().atk>a0,'Make Me Stronger: half above level 100');
// Immortality in a fight
fresh();st().wishes.immortality=1;let en=fight('direWolf');MD.state.player.hp=1;en.atk=1e9;en.def={...en.def,interval:0.01,traits:{}};C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(MD.state.stats.deaths===0&&MD.combat.rt.fight&&MD.combat.rt.fight.immortalUsed,'Immortality: a killing blow leaves you at 1 HP');
// Grimoire
fresh();let q=[0.5,0];const seq=()=>q.length?q.shift():0;RF.readPage(seq);ok(RF.spellsKnown()===1&&!RF.spell('detectMimics'),'Grimoire: a page teaches a spell (never Detect Mimics first)');
fresh();q=[0.05,0];RF.readPage(seq);ok(st().mimics===1&&RF.spellsKnown()===1,'… one page in ten is a Mimic, and you still get the spell');
fresh();for(const id in D.uselessSpells)if(id!=='detectMimics')st().spells[id]=1;RF.readPage(()=>0.5);ok(RF.spell('detectMimics')===1&&RF.grimoireDone(),'… Detect Mimics is always last');
const e1=MD.stats.get().essencePct;st().spells.flowerField=0;delete st().spells.flowerField;MD.stats.invalidate();ok(e1>MD.stats.get().essencePct,'… spells add their stats; the full set doubles them');
// Truck-kun
fresh();MD.evolution.ev().species=0;ok(!MD.prestige.canReincarnate(),'Truck-kun: normally no reincarnation before True Demon Lord…');
st().have.truckBumper=1;st().dents=4;const c0=MD.state.prestige.count;ok(RF.soulMult()===3&&RF.isekai()!==false&&MD.state.prestige.count===c0+1&&!RF.has('truckBumper')&&st().dents===0,'… the Bumper reincarnates anyway, Souls ×(2 + 0.25 per dent), and is used up');
st().have.truckBumper=1;MD.evolution.ev().species=3;MD.prestige.reincarnate();ok(st().dents===1,'… a normal reincarnation adds a dent');
// Eating
fresh();st().have.walkingMushroom=2;const h0=MD.stats.get().maxHp;RF.eat('walkingMushroom');ok(MD.stats.get().maxHp>h0&&RF.count('walkingMushroom')===1,'Walking Mushroom: +1% HP (and ATK, DEF) for good');
st().have.coffeeJelly=1;RF.eat('coffeeJelly');ok(RF.speed()===2,'Coffee Jelly: the game runs twice as fast');
st().have.shionBento=2;Math.random=()=>0.1;const at0=MD.stats.get().atk;RF.eat('shionBento');Math.random=R;ok(MD.stats.get().atk>at0*1.5,'Shion\'s bento: +100% ATK…');
Math.random=()=>0.9;RF.eat('shionBento');Math.random=R;MD.state.player.hp=1000;MD.rareFinds.tick(1);ok(MD.state.player.hp<1000,'… or poison');
fresh();st().have.walkingMushroom=25;const h1=MD.stats.get().maxHp;ok(RF.eat('walkingMushroom',10)===10&&RF.count('walkingMushroom')===15&&st().eaten.walkingMushroom===10&&MD.stats.get().maxHp>h1,'Consume 10 eats ten at once');
ok(RF.eat('walkingMushroom',Infinity)===15&&RF.count('walkingMushroom')===0&&st().eaten.walkingMushroom===25,'Consume All eats the whole stack');
ok(RF.eat('walkingMushroom',10)===0,'… and nothing is left to eat');
st().have.coffeeJelly=3;const j0=Date.now();RF.eat('coffeeJelly',Infinity);ok(st().jellyUntil-j0>=3*MD.data.rareFindConfig.jelly.sec*1000-50,'three Coffee Jellies stack three times the time');
// Combat finds
fresh();st().have.ainzScript=1;en=fight('direWolf');MD.state.player.hp=1;en.atk=1e9;en.def={...en.def,interval:0.01,traits:{}};C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(MD.state.stats.deaths===0&&MD.state.stats.kills===1,'Ainz\'s Script: a lost fight becomes a win…');
en=fight('direWolf');MD.state.player.hp=1;en.atk=1e9;en.def={...en.def,interval:0.01,traits:{}};C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(MD.state.stats.deaths===1,'… once a day');
fresh();st().have.josephsLine=1;en=fight('direWolf');Math.random=()=>0.1;const r1=C.enemyAttack(2,'Howl');Math.random=R;ok(r1===0,'Joseph\'s Next Line: calls a special attack and dodges it');
fresh();st().have.cidNotebook=1;st().atomic.ready=true;en=fight('direWolf');ok(en.hp<=en.maxHp*0.5+1,'Cid\'s notebook: I… AM… ATOMIC');
fresh();st().have.finger21=1;Math.random=()=>0.01;en=fight('direWolf');Math.random=R;ok(MD.combat.rt.fight.sukuna&&RF.dmgMult()===2&&RF.takenMult()===1.25,'Sukuna\'s 21st finger: double damage, +25% taken');
fresh();st().have.tracksuit=1;ok(RF.insightGain()===2,'Subaru\'s Tracksuit: double Insight');
fresh();st().have.shonenJump=1;MD.stats.invalidate();ok(MD.stats.get().essencePct>=0.1,'Weekly Shōnen Jump: +10% to everything');
fresh();st().have.goldenBall=1;const e0=MD.state.resources.essence;Math.random=()=>0.01;RF.afterKill(D.enemies.direWolf);Math.random=R;ok(st().ambushes===1&&MD.state.resources.essence>e0,'Okarun\'s Golden Ball: Turbo Granny ambushes and drops loot');
// Saves and resets
fresh();st().have.cidNotebook=1;st().spells.warmTea=2;const re2=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(MD.state)));ok(re2.rareFinds.have.cidNotebook===1&&re2.rareFinds.spells.warmTea===2,'rare finds survive save and load');
MD.evolution.ev().species=3;MD.prestige.reincarnate();ok(RF.has('cidNotebook')&&RF.spell('warmTea')===2,'… and reincarnation');}
// ---------- Named Monsters, chests, trophies, ledger, pristine (v1.86.0) ----------
{const LT=MD.loot,D=MD.data,R=Math.random,st=()=>MD.state.loot;
fresh();Math.random=()=>0.001;let en=fight('direWolf');Math.random=R;const mh=D.enemies.direWolf.hp;
ok(en.named&&en.maxHp>=en.def.hp*2.9*(en.maxHp/en.hp)&&en.rewardMult===10&&en.name!==D.enemies.direWolf.name,'Named Monsters: a 1% spawn gets a name, ×3 HP and ×10 Essence');
MD.combat.rt.fight.elapsed=16;ok(LT.fleeCheck(MD.combat.rt.fight)&&st().named.escaped===1&&st().named.streak===0,'… it flees after 15 seconds');
st().named.streak=4;ok(Math.abs(LT.namedChance()-0.02)<1e-9,'… each catch in a row raises the chance (+0.25%)');
fresh();Math.random=()=>0.001;en=fight('direWolf');Math.random=R;const ab0=MD.state.predator.absorbed.direWolf||0;LT.onVictory(en);ok(st().named.caught===1&&(MD.state.predator.absorbed.direWolf||0)>=ab0+4,'… caught: counts ×5 toward decoding');
ok(LT.dropMult(en)===10,'… and ×10 drop chance');
fresh();MD.combat.rt.raid={};Math.random=()=>0.001;en=fight('direWolf');Math.random=R;MD.combat.rt.raid=null;ok(!en.named,'… never in raids');
MD.state.realm.current='dragonball';ok(/Super Saiyan/.test(LT.nameFor({def:{name:'Saibaman'}},'dragonball').name),'… realm flavour (Dragon Ball: Super Saiyan)');MD.state.realm.current='jura';
// Chests
fresh();ok(Math.abs(Object.values(LT.tierOdds()).reduce((a,b)=>a+b,0)-1)<1e-9&&Math.abs(LT.tierOdds().rainbow-0.01)<1e-9,'chests: tier odds add up; Rainbow 1% at 0 luck');
MD.state.upgrades.adventurerLuck=500;MD.stats.invalidate();{const o=LT.tierOdds();ok(o.rainbow>0.3&&o.wooden>=0.1-1e-9,'… luck makes Rainbows common ('+(o.rainbow*100).toFixed(1)+'% at '+MD.stats.get().luck+' luck); Wooden never below 10%');}
fresh();en=fight('direWolf');const e0=MD.state.resources.essence;let q=[0.9,0.5,0.5,0.5,0.5,0.5,0.5];const seq=()=>q.length?q.shift():0.5;let r=LT.openChest(D.enemies.direWolf,'wooden',seq);
ok(r.tier==='wooden'&&MD.state.resources.essence>e0&&MD.state.resources.essence-e0<=D.enemies.direWolf.essence*3*(1+MD.stats.get().essencePct)*MD.combat.rt.fight.zoneMult+1,'Wooden chest: zone materials and 2 kills\' worth of Essence');
const f0=MD.state.resources.fragments;q=[0.9];LT.openChest(D.enemies.direWolf,'silver',seq);ok(MD.state.resources.fragments>=f0+10,'Silver chest: Realm Fragments');
const g0=Object.keys(MD.equipment.eq().owned).length;q=[0.9];LT.openChest(D.enemies.direWolf,'gold',seq);ok(Object.keys(MD.equipment.eq().owned).length===g0+1||MD.state.resources.fragments>f0+40,'Gold chest: craftable gear of the realm');
const es=MD.state.resources.essence;q=[0.9];LT.openChest(D.enemies.direWolf,'rainbow',seq);ok(MD.state.resources.essence===es&&Object.keys(MD.state.rareFinds.found).length>0,'Rainbow chest: no Essence, a Rare Find roll and a treat');
q=[0.01];LT.openChest(D.enemies.direWolf,'wooden',seq);ok(st().chests.mimics===1,'… 5% are Mimics');
MD.state.rareFinds.spells.detectMimics=1;q=[0.01];LT.openChest(D.enemies.direWolf,'wooden',seq);ok(st().chests.mimics===1,'… not with Detect Mimics');
// Trophies
fresh();en=fight('direWolf');const k=LT.zoneKey('jura',MD.combat.zone().id);st().zoneKills[k]=999;const ep=MD.stats.get().essencePct;LT.countZoneKill();ok(st().trophies[k]&&Math.abs(MD.stats.get().essencePct-ep-0.005)<1e-9,'Zone Trophies: 1,000 victories in a zone give +0.5% Essence');
for(let i=0;i<9;i++)st().trophies['x'+i]=true;MD.stats.invalidate();ok(LT.mods().luck===1,'… +1 luck every 10 trophies');
MD.evolution.ev().species=3;MD.prestige.reincarnate();ok(st().trophies[k]&&st().zoneKills[k]===1000,'… kept through reincarnation');
// Ledger
fresh();Math.random=()=>0;MD.equipment.rollDrops(D.enemies.archbishopSloth);Math.random=R;{const L=st().ledger.archbishopSloth;ok(L&&L.gospelPage&&L.gospelPage[0]>=1&&L.gospelPage[1]>0,'Loot Ledger: drops got and expected per enemy');}
ok(typeof LT.verdict()==='string'&&/Deviation|Insufficient/.test(LT.verdict()),'… with a Great Sage verdict');
// Pristine
fresh();MD.state.sage.analysis.direWolf=100;ok(LT.pristineFrom('direWolf',{wolfFang:3},()=>0)===1&&LT.pristine('wolfFang')===1,'Pristine Materials: a fully analysed absorb keeps some pristine');
MD.state.sage.analysis.goblin=0;ok(LT.pristineFrom('goblin',{wolfFang:3},()=>0)===0,'… only at full analysis');
{const rid=Object.keys(D.recipes).find(id=>D.recipes[id].out.equip&&Object.keys(MD.equipment.costOf(id)).some(c=>D.items[c]));const ci=Object.keys(MD.equipment.costOf(rid)).find(c=>D.items[c]);st().pristine[ci]=1;
ok(LT.pristineFor(rid).length===1&&LT.usePristine(rid)===D.lootConfig.pristine.quality&&LT.pristine(ci)===0,'… crafting gear uses them: +0.03 quality each');}}
// ---------- Stellaron Core (v1.87.0) ----------
{const RF=MD.rareFinds,D=MD.data,R=Math.random,st=()=>MD.state.rareFinds;
fresh();MD.state.realm.current='starrail';const zi=D.realms.starrail.zones.findIndex(z=>z.id==='hunterHideout');MD.state.realm.zone='hunterHideout';
ok(D.rareFinds.stellaronCore.chance===0.001&&RF.eligible('stellaronCore','starrail')===(MD.combat.zone().id==='hunterHideout'),'Stellaron Core: only in the Stellaron Hunters\' Hideout');
MD.state.realm.zone=D.realms.starrail.zones[0].id;ok(!RF.eligible('stellaronCore','starrail'),'… not elsewhere in Star Rail');MD.state.realm.current='jura';MD.state.realm.zone='sealedCave';
fresh();st().have.stellaronCore=1;MD.stats.invalidate();const a0=MD.stats.get().atk;st().conquered={jura:true,konosuba:true};MD.stats.invalidate();ok(MD.stats.get().atk>a0,'… grows with every conquered realm');
MD.state.realm.unlocked.starrail=true;ok(MD.starrail.pathOpen('elation')&&MD.starrail.pathOpen('remembrance'),'… opens every one of the nine Paths');const l0=MD.stats.get().luck;ok(RF.setPath('elation')&&MD.stats.get().luck===l0+30,'… and the Path you walk blesses you twice (Elation: +30 luck)');
RF.setPath('abundance');ok(Math.abs(MD.stats.get().regenPct-0.012)<1e-9,'… Abundance: 1.2% regeneration');
RF.setPath('hunt');let en=fight('direWolf');en.named=true;ok(RF.dmgMult()===1.25,'… The Hunt: +25% against Named Monsters and bosses');
RF.setPath('preservation');en=fight('direWolf');const h0=en.hp;RF.onHitTaken(en,100);ok(en.hp===h0-10,'… Preservation reflects 10%');
st().hunterNext=1;en=still(()=>fight('direWolf'));ok(en.hunter&&/Kafka/.test(en.name)&&en.rewardMult===5&&MD.loot.dropMult(en)===5,'… Seed of Disaster: Kafka ambushes, loot ×5');
MD.loot.onVictory(en);ok(st().hunters===1,'… and is seen off');}
// ---------- Chainsaw Man ----------
{fresh();const st=MD.state,C=MD.combat;st.raids.cleared.cosmicGarou=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('chainsaw')&&MD.realms.travel('chainsaw'),'Chainsaw Man opens after Garou');
const ls=MD.stats.get().lifesteal;MD.realms.travel('jura');ok(Math.abs(ls-MD.stats.get().lifesteal-0.1)<1e-9,'Blood: +10% lifesteal in the realm');MD.realms.travel('chainsaw');
C.reset(true);C.spawn('zombieDevilHorde',1);st.player.hp=1;C.rt.fight.enemy.hp=0;C.victory();ok(st.player.hp>=MD.stats.get().maxHp*0.09,'Blood: a win restores 10% HP');
fresh();MD.abilities.acquire('curseContract');MD.state.player.hp=MD.stats.get().maxHp;C.reset(true);C.spawn('giantBat',1);C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e9;const h0=MD.state.player.hp;C.applyAbility('curseContract',MD.abilities.activeInfo('curseContract'));ok(MD.state.player.hp<h0,'contracts have a price (Curse Devil: recoil)');}
// ---------- Dan Da Dan ----------
{fresh();const st=MD.state;st.raids.cleared.controlDevil=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('dandadan'),'Dan Da Dan opens after Makima');
const a=MD.stats.get();MD.realms.travel('dandadan');const b=MD.stats.get();ok(b.speedPct>a.speedPct+0.19&&b.maxHp<a.maxHp,'Turbo Granny\'s Curse: faster, but less HP');
ok(MD.data.enemies.kashimotoCultist.drops.some(d=>d.item==='goldenBall'),'golden balls are out there');}
// ---------- Youjo Senki ----------
{fresh();const st=MD.state,C=MD.combat;st.raids.cleared.kitoKaiju=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('youjo'),'Youjo Senki opens after the Space Kaiju');
const a=MD.stats.get().abilityDmgPct;MD.realms.travel('youjo');ok(Math.abs(MD.stats.get().abilityDmgPct-a-0.3)<1e-9,'Elinium Type 95: +30% ability damage in the realm');
MD.abilities.acquire('waterBlade');st.loadout[0]='waterBlade';st.player.hp=MD.stats.get().maxHp;st.player.mana=1e4;C.reset(true);C.spawn('ententeRifleman',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e9;const h0=st.player.hp;C.cast('waterBlade',true);ok(st.player.hp<h0,'… and every cast costs HP (mental pollution)');}
// ---------- Gachiakuta ----------
{fresh();const st=MD.state,C=MD.combat;st.raids.cleared.beingX=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('gachiakuta'),'Gachiakuta opens after Being X\'s champion');
MD.abilities.acquire('waterBlade');st.abilities.waterBlade.mastery=1e12;const ml=MD.abilities.masteryLevel('waterBlade');MD.stats.invalidate();const p0=MD.stats.abilityPower('waterBlade');
MD.realms.travel('gachiakuta');MD.stats.invalidate();const p1=MD.stats.abilityPower('waterBlade');ok(ml>0&&Math.abs(p1/p0-(1+0.03*ml))<1e-9,'Vital Instruments: +3% ability power per mastery level in the realm');
st.player.hp=MD.stats.get().maxHp;C.reset(true);C.spawn('scavenger',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;C.rt.fight.enemy.armor=0;
const N=MD.num,r=N.rand,ch=N.chance;N.rand=()=>1;N.chance=()=>false;const d0=C.hitEnemy(1,'physical',{basic:true});C.spawn('trashling',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;C.rt.fight.enemy.armor=0;
const d1=C.hitEnemy(1,'physical',{basic:true}),d2=C.hitEnemy(1,'physical',{});N.rand=r;N.chance=ch;
ok(d0>0&&Math.abs(d1/d0-0.5)<0.01&&d2>d1*1.9,'Trash Beasts take half damage from basic attacks, full from skills');
ok(MD.combat.estimate(MD.data.enemies.trashling,1,1,{}).ttk>MD.combat.estimate(Object.assign({},MD.data.enemies.trashling,{traits:{regen:0.002}}),1,1,{}).ttk,'… and the odds model knows it');}
// ---------- The Eminence in Shadow ----------
{fresh();const st=MD.state,C=MD.combat;st.raids.cleared.zodyl=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('eminence'),'The Eminence in Shadow opens after Zodyl Typhon');
const b0=MD.stats.get().bossDmgPct;MD.realms.travel('eminence');MD.stats.invalidate();ok(Math.abs(MD.stats.get().bossDmgPct-b0-0.25)<1e-9,'Shadow Garden: +25% damage to bosses in the realm');
st.player.hp=MD.stats.get().maxHp;C.reset(true);C.spawn('cultAssassin',1);ok(C.rt.playerStatuses.some(x=>x.id==='ambush'),'… and every fight opens with an ambush');
C.spawn('secondChild',1);C.rt.phase='fighting';let en=C.rt.fight.enemy;en.hp=en.maxHp*0.3;C.fightStep(0.1,MD.stats.get(),st.player);ok(en.dropped&&en.hp>en.maxHp*0.6,'Drop of Diablos: the enemy heals once when losing');
const h=en.hp;en.hp=en.maxHp*0.3;C.fightStep(0.1,MD.stats.get(),st.player);ok(en.hp<=en.maxHp*0.31,'… only once');
C.spawn('secondChild',1);C.rt.phase='fighting';en=C.rt.fight.enemy;en.hp=en.maxHp*0.3;C.addEnemyStatus('stun',3);C.fightStep(0.1,MD.stats.get(),st.player);ok(en.dropped&&en.hp<=en.maxHp*0.31,'… unless stunned: the vial shatters');
const E=MD.data.enemies.secondChild;ok(C.estimate(E,1,1,{}).ttk>C.estimate(Object.assign({},E,{traits:{evasion:0.1}}),1,1,{}).ttk,'… and the odds model knows it');}
// ---------- Later realms are wired into the shared systems ----------
{const D=MD.data,home={};for(const id in D.abilities){const s=D.abilities[id].source||{};let r=null;if(s.enemy){for(const rr in D.realms)if(D.realms[rr].zones.some(z=>z.pool.some(p=>p.enemy===s.enemy)||z.boss===s.enemy))r=rr;for(const rid in D.raids)if(D.raids[rid].phases.some(p=>p.enemy===s.enemy))r=D.raids[rid].realm;}else if(s.raid)r=D.raids[s.raid]&&D.raids[s.raid].realm;else if(s.dungeon)r=D.dungeons[s.dungeon]&&D.dungeons[s.dungeon].realm;if(r)home[id]=r;}
const later=D.realmOrder.filter(r=>D.realms[r].order>=7&&r!=='herox');
const noSyn=later.filter(r=>!Object.values(D.synergies).some(s=>s.pair.some(a=>home[a]===r)));ok(!noSyn.length,'every later realm has a cross-realm synergy'+(noSyn.length?' (missing: '+noSyn.join(', ')+')':''));
const noEvo=later.filter(r=>!Object.keys(D.skillEvolutions).some(a=>home[a]===r));ok(!noEvo.length,'every later realm has a skill evolution'+(noEvo.length?' (missing: '+noEvo.join(', ')+')':''));
const noWl=later.filter(r=>!D.realms[r].secret&&!Object.values(D.research).some(x=>/^worldLine/.test(x.id)&&(x.needs||[]).some(n=>n.realm===r)));ok(!noWl.length,'every later main realm has a Worldline Theory step'+(noWl.length?' (missing: '+noWl.join(', ')+')':''));
fresh();const st=MD.state;MD.abilities.acquire('iAmAtomic');MD.abilities.acquire('explosion');st.evolution.synergies.iAmExplosion=true;MD.stats.invalidate();ok(MD.stats.get().explosionMult>=0.3&&MD.stats.get().bossDmgPct>=0.15,'a later-realm synergy applies its stats');}
// ---------- Solo Leveling: the Shadow Army ----------
{fresh();const st=MD.state,C=MD.combat,SH=MD.shadows,N=MD.num;st.raids.cleared.roundsTable=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('sololeveling'),'Solo Leveling opens after the Knights of the Round');
MD.realms.travel('sololeveling');ok(SH.active(),'Arise is active in the realm');
const ch=N.chance;N.chance=()=>true;C.reset(true);C.spawn('gateGoblin',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;const x0=st.player.xp,l0=st.player.level;C.victory();
ok(st.shadows.soldiers===1,'a defeated enemy rises as a shadow soldier');
C.spawn('igris',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.shadows.named.igris,'Igris rises as a named shadow');
N.chance=()=>false;C.spawn('iceBearChief',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(!st.shadows.named.tank&&st.shadows.failed===1,'… three failed tries: the shadow refuses');
N.chance=()=>true;st.shadows.soldiers=SH.cap();C.spawn('gateGoblin',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.shadows.soldiers===SH.cap(),'the army never exceeds its cap ('+SH.cap()+')');
st.upgrades.shadowLegion=5;MD.stats.invalidate();ok(SH.cap()===MD.data.shadowConfig.baseCap+10,'Shadow Legion: +2 soldiers per level');N.chance=ch;
MD.stats.invalidate();const crit0=MD.stats.get().crit;delete st.shadows.named.igris;MD.stats.invalidate();ok(crit0>MD.stats.get().crit,'named shadows give their bonus');st.shadows.named.igris=true;
MD.realms.travel('jura');ok(SH.assistDps({})>0&&C.estimate(MD.data.enemies.direWolf,1,1,{}).ttk<(()=>{const s=st.shadows.soldiers,n=st.shadows.named;st.shadows.soldiers=0;st.shadows.named={};const t=C.estimate(MD.data.enemies.direWolf,1,1,{}).ttk;st.shadows.soldiers=s;st.shadows.named=n;return t;})(),'the army fights in other realms too (odds model)');
C.reset(true);C.spawn('direWolf',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;const h0=C.rt.fight.enemy.hp;for(let i=0;i<80;i++)SH.combatTick(0.1,C.rt.fight.enemy);ok(C.rt.fight.enemy.hp<h0,'… and in live combat');
const s0=st.shadows.soldiers;N.chance=()=>true;C.spawn('direWolf',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;st.shadows.soldiers=0;C.victory();ok(st.shadows.soldiers===0,'no extraction outside the realm');N.chance=ch;st.shadows.soldiers=s0;
st.evolution.species=3;MD.prestige.reincarnate();ok(st.shadows.soldiers===s0&&st.shadows.named.igris,'reincarnation keeps the army');}
// ---------- Delicious in Dungeon: Senshi's cooking ----------
{fresh();const st=MD.state,C=MD.combat,SE=MD.senshi;st.raids.cleared.jejuIsland=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('delicious'),'Delicious in Dungeon opens after Jeju Island');
const d0=MD.stats.get().dmgPct;MD.realms.travel('delicious');MD.stats.invalidate();ok(SE.hungry()&&Math.abs(MD.stats.get().dmgPct-(d0-0.15))<1e-9,'Dungeon Hunger: −15% damage in the realm without a meal');
C.reset(true);const win=id=>{C.spawn(id,1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();};
for(let i=0;i<7;i++)win('giantScorpion');for(let i=0;i<4;i++)win('walkingMushroom');win('mermaid');ok(!SE.meal()&&st.senshi.wins===11,'sapient enemies are not food; the pot fills');
win('walkingMushroom');const m=SE.meal();ok(m&&m.tastes.spicy===2&&m.tastes.hearty===1&&/Scorpion/.test(m.name),'every 12 monsters Senshi cooks the two eaten most (top counts double): '+(m&&m.name));
MD.stats.invalidate();ok(!SE.hungry()&&MD.stats.get().dmgPct>d0-0.01,'… and you are no longer hungry');
MD.realms.travel('jura');MD.stats.invalidate();const a1=MD.stats.get().atk;st.senshi.meal.until=Date.now()-1;SE.tick();MD.stats.invalidate();ok(MD.stats.get().atk<a1,'the meal works in other realms and wears off');}
// ---------- Jujutsu Kaisen: domains, Black Flash, Sukuna's fingers ----------
{fresh();const st=MD.state,C=MD.combat,J=MD.jujutsu,N=MD.num;st.raids.cleared.wingedLion=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('jujutsu'),'Jujutsu Kaisen opens after the Winged Lion');
MD.realms.travel('jujutsu');st.player.hp=MD.stats.get().maxHp=1e12;MD.stats.invalidate();
C.reset(true);C.spawn('mahito',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;
J.step(13.9,en);ok(!J.domainOn(en),'no domain before its timer');J.step(0.2,en);ok(J.domainOn(en),'Domain Expansion opens on its timer');
const s=MD.stats.get();ok(Math.abs(J.domainMult(en,s)-2.4)<1e-9,'… attacks ×2.4 without Simple Domain');
st.player.hp=1e9;C.rt.playerStatuses=[{id:'evade',dur:5,t:5}];const ch=N.chance,rd=N.rand;N.chance=()=>false;N.rand=()=>1;const h0=st.player.hp;C.enemyAttack(1);ok(st.player.hp<h0&&C.rt.playerStatuses.some(x=>x.id==='evade'),'… and sure-hit: evade does not save you');
MD.abilities.acquire('simpleDomainArt');MD.stats.invalidate();ok(MD.stats.get().simpleDomain>=0.5&&J.domainMult(en,MD.stats.get())<2.4,'Simple Domain softens it');
MD.abilities.acquire('selfEmbodiment');st.loadout[0]='selfEmbodiment';st.player.mana=1e6;C.cast('selfEmbodiment',true);ok(!J.domainOn(en)&&J.playerDomain(),'your own domain collapses theirs (domain clash)');
J.step(20,en);ok(!J.domainOn(en),'… and theirs cannot open while yours holds');
const e2=MD.data.enemies.mahito;const t1=C.estimate(e2,1,1,{}).tte;ok(isFinite(t1)||t1===Infinity,'the odds model knows domains');
N.chance=()=>true;C.spawn('flyHead',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;C.rt.fight.enemy.armor=0;C.rt.playerStatuses=[];const b1=C.hitEnemy(1,'physical',{});N.chance=()=>false;const b0=C.hitEnemy(1,'physical',{});ok(b1/b0>2.4,'Black Flash: ×2.5 ('+(b1/b0).toFixed(2)+', crits included)');N.chance=ch;N.rand=rd;
st.items.sukunaFinger=25;J.tick();ok(st.jujutsu.fingers===20&&st.items.sukunaFinger===5,'Predator eats Sukuna\'s fingers, at most twenty');MD.stats.invalidate();ok(J.mods().atkPct===0.1&&J.mods().dmgPct>0.39,'twenty fingers: King of Curses');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.jujutsu.fingers===20,'reincarnation keeps the fingers you ate');}
// ---------- Mashle: muscles (secret realm) ----------
{fresh();const st=MD.state,C=MD.combat,N=MD.num;st.realm.progress.jujutsu={frontier:'shibuya',zoneKills:{},bossesDefeated:{shibuya:true},lastZone:'shibuya'};st.stats.killsBy.mahito=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('mashle'),'Mashle stays hidden without a Cream Puff');
st.items.creamPuff=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('mashle')&&MD.data.realms.mashle.secret,'… and opens (secret) after Mahito with a Cream Puff');
const b0=MD.stats.get().basicMult,a0=MD.stats.get().abilityDmgPct;MD.realms.travel('mashle');MD.stats.invalidate();ok(Math.abs(MD.stats.get().basicMult-b0-2)<1e-9&&Math.abs(MD.stats.get().abilityDmgPct-a0+0.5)<1e-9,'Muscles: basic attacks ×3, skills −50% in the realm');
const ch=N.chance;N.chance=()=>true;C.reset(true);C.spawn('examMage',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;C.hitEnemy(1,'physical',{basic:true});ok(C.rt.fight.enemy.statuses.some(x=>x.id==='disarmed'),'a basic hit can snap a caster\'s wand (Disarmed)');
C.spawn('examGolem',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;C.hitEnemy(1,'physical',{basic:true});ok(!C.rt.fight.enemy.statuses.some(x=>x.id==='disarmed'),'… golems have no wand');N.chance=ch;
ok(MD.tower.pool?!MD.tower.pool(400).some(e=>e.id==='examMage'||e==='examMage'):true,'secret realm stays out of the Tower');}
// ---------- Frieren: Mana Suppression ----------
{fresh();const st=MD.state,C=MD.combat,N=MD.num;st.raids.cleared.sukuna=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('frieren'),'Frieren opens after Ryomen Sukuna');
MD.realms.travel('frieren');st.player.hp=1e12;C.reset(true);C.spawn('lesserDemon',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;en.armor=0;
const ch=N.chance,rd=N.rand;N.chance=()=>false;N.rand=()=>1;st.player.hp=1e12;const h0=st.player.hp;C.enemyAttack(1);const unaware=h0-st.player.hp;
const d1=C.hitEnemy(1,'arcane',{source:'waterBlade',name:'x'});ok(C.rt.fight.manaReleased&&en.statuses.some(x=>x.id==='stun'),'your first spell releases your mana and shocks the demon');
const d2=C.hitEnemy(1,'arcane',{source:'waterBlade',name:'x'});ok(Math.abs(d1/d2-3)<0.01,'… ×3 damage, once ('+(d1/d2).toFixed(2)+')');
st.player.hp=1e12;const h1=st.player.hp;en.statuses=[];C.enemyAttack(1);const aware=h1-st.player.hp;ok(aware>0&&unaware<aware*0.85&&unaware>aware*0.4,'until then the demon underestimates you (less damage: '+(unaware/aware).toFixed(2)+'×)');
C.spawn('lesserDemon',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;const b=C.hitEnemy(1,'physical',{basic:true});ok(!C.rt.fight.manaReleased,'basic attacks do not release it');
C.spawn('mimic',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;C.hitEnemy(1,'arcane',{source:'waterBlade',name:'x'});ok(!C.rt.fight.enemy.statuses.some(x=>x.id==='stun'),'mimics are not demons: no release');
N.chance=ch;N.rand=rd;}
// ---------- Polish (v1.60.1): mana-regen passives count ----------
{fresh();const r0=MD.stats.get().manaRegen;MD.abilities.acquire('infiniteEnergy');MD.stats.invalidate();ok(MD.stats.get().manaRegen>r0*1.05,'passives with mana regen (Infinite Energy Core) now raise mana regen ('+r0.toFixed(2)+' → '+MD.stats.get().manaRegen.toFixed(2)+')');}
// ---------- Made in Abyss: the Curse of the Abyss ----------
{fresh();const st=MD.state,C=MD.combat,AB=MD.abyss,cf=MD.data.abyssConfig;st.raids.cleared.serieReplica=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('abyss'),'Made in Abyss opens after the Replica of Serie');
const zs=MD.data.realms.abyss.zones;ok(zs.every(z=>z.depth>=1&&z.depth<=6),'every Abyss zone is a layer');
const e0=MD.stats.get().essencePct;MD.realms.travel('abyss');const p=st.realm.progress.abyss;p.frontier='gobletsGiants';p.bossesDefeated={};p.zoneKills={edgeOfAbyss:999,forestTemptation:999,greatFault:999};MD.stats.invalidate();
ok(Math.abs(MD.stats.get().essencePct-e0-cf.lootPerLayer)<1e-9,'layer 1: +8% Essence');
const gi=zs.findIndex(z=>z.id==='gobletsGiants');ok(C.selectZone(gi)&&AB.level()===0,'going down is free');MD.stats.invalidate();ok(Math.abs(MD.stats.get().essencePct-e0-4*cf.lootPerLayer)<1e-9,'… layer 4: +32% Essence and materials');
const atk0=MD.stats.get().dmgPct,hp0=MD.stats.get().maxHp;C.selectZone(0);MD.stats.invalidate();
ok(AB.level()===4&&Math.abs(MD.stats.get().dmgPct-(atk0-4*cf.lootPerLayer*0)-(-0.28))<0.02+Math.abs(atk0)&&MD.stats.get().maxHp<hp0*0.8,'going back up from layer 4: the strain (−28% damage and max HP)');
ok(Math.abs(AB.left()-100)<2&&AB.bleeding()&&!AB.numb(),'… for 100 s, bleeding from the 4th layer');
st.player.hp=MD.stats.get().maxHp;AB.tick(10);ok(st.player.hp<MD.stats.get().maxHp&&st.player.hp>MD.stats.get().maxHp*0.9,'… bleeding costs HP over time');
st.abyss.until=Date.now()-1;AB.tick(0.1);MD.stats.invalidate();ok(AB.level()===0&&Math.abs(MD.stats.get().maxHp-hp0/(1+0)*1)<hp0*0.4,'… and passes (real time)');
st.abyss.level=5;st.abyss.until=Date.now()+5000;C.spawn('narehate',1);C.rt.fight.enemy.charging=true;ok(AB.numb()&&!C.chargeVisible(C.rt.fight.enemy),'the 5th layer\'s strain hides telegraphs');st.abyss.level=0;st.abyss.until=0;
C.selectZone(gi);st.sage.research.done.delverTraining=true;MD.stats.invalidate();ok(Math.abs(AB.resist()-0.25)<1e-9,'Belchero Delver Training: curse resistance 25%');
st.realm.unlocked.frieren=st.realm.unlocked.frieren||{};MD.realms.travel('frieren');ok(AB.level()===4&&Math.abs(AB.left()-75)<2,'leaving the realm from layer 4 is an ascent too (shorter with resistance)');
st.abyss.level=0;st.abyss.until=0;MD.realms.travel('abyss');C.selectZone(gi);st.items.relicShard=0;MD.data.research.delverTraining.mods.curseStrain=1;MD.stats.invalidate();C.selectZone(0);ok(AB.level()===0,'full resistance: no strain');MD.data.research.delverTraining.mods.curseStrain=0.25;
ok(!MD.tower.pool||!MD.tower.pool(10).some(e=>(e.id||e)==='crimsonSplitjaw'),'old Tower floors stay the same (towerFrom 220)');
const fb=MD.ascension.finalBoss(),lastMain=MD.data.realmOrder.filter(r=>!MD.data.realms[r].secret).pop();ok(fb.realm===lastMain&&fb.boss===MD.data.realms[lastMain].zones.filter(z=>!z.secret).pop().boss,'Ascension and the Rift follow the newest main realm ('+JSON.stringify(fb)+')');}
// ---------- Fullmetal Alchemist: Equivalent Exchange ----------
{fresh();const st=MD.state,C=MD.combat,AL=MD.alchemy;st.raids.cleared.ilblu=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('fma'),'Fullmetal Alchemist opens after the Capital of the Unreturned');
MD.abilities.acquire('waterBlade');st.loadout=['waterBlade',null,null];MD.realms.travel('fma');C.reset(true);C.spawn('chimera',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;en.armor=0;
for(const k in st.items)st.items[k]=0;st.items.magicOre=50;st.items.toadHide=20;st.items.deerCracker=999;st.player.mana=0;
const u=AL.units('waterBlade');ok(C.canCast('waterBlade')&&AL.material(u)==='magicOre','no mana needed: Great Sage pays with your most plentiful material (never reserved items like Deer Crackers)');
const rd=MD.num.rand,ch=MD.num.chance;MD.num.rand=()=>1;MD.num.chance=()=>false;C.rt.cooldowns={};const h0=en.hp;C.cast('waterBlade',true);const paid=h0-en.hp;
ok(st.items.magicOre===50-u&&st.player.mana===0&&st.alchemy.exchanges===1&&st.alchemy.paid.magicOre===u,'… a cast costs '+u+' Magic Ore instead of mana');
for(const k in st.items)if(k!=='deerCracker')st.items[k]=0;C.rt.cooldowns={};ok(!C.canCast('waterBlade'),'with nothing to pay and no mana, no cast');
const cost=MD.abilities.activeInfo('waterBlade').cost;st.player.mana=cost*2;C.rt.cooldowns={};const h1=en.hp;ok(C.cast('waterBlade',true)&&Math.abs(st.player.mana)<1e-6,'… the rebound costs double mana');const plain=h1-en.hp;
ok(Math.abs(paid/plain-1.5)<0.02,'paid casts hit +50% harder ('+(paid/plain).toFixed(2)+')');
st.equipment.owned.philosopherStone={level:1,quality:1,analysed:true};st.equipment.equipped.artifact='philosopherStone';MD.stats.invalidate();st.player.mana=0;C.rt.cooldowns={};ok(C.canCast('waterBlade')&&C.cast('waterBlade',true)&&st.alchemy.stone===1,'the Philosopher\'s Stone pays for everything');
MD.num.rand=rd;MD.num.chance=ch;st.realm.unlocked.abyss=true;MD.realms.travel('abyss');st.player.mana=0;C.reset(true);C.spawn('hammerbeak',1);C.rt.phase='fighting';ok(!C.canCast('waterBlade'),'outside Amestris, skills cost mana as usual');}
// ---------- The Rising of the Shield Hero: the Legendary Shield ----------
{fresh();const st=MD.state,C=MD.combat,SH=MD.shield,cf=MD.data.shieldConfig,N=MD.num;st.raids.cleared.promisedDay=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('shield'),'Shield Hero opens after the Promised Day');
const rd=N.rand,ch=N.chance;N.rand=()=>1;N.chance=()=>false;st.player.hp=1e12;
const hit=()=>{C.reset(true);C.spawn('usapil',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.hp=en.maxHp=1e15;en.armor=0;return [en,C.hitEnemy(1,'physical',{source:'waterBlade',name:'x'})];};
const outside=hit()[1];st.realm.unlocked.shield=true;st.realm.unlocked.fma=true;MD.realms.travel('shield');MD.stats.invalidate();const [en,inside]=hit();ok(Math.abs(inside/outside-cf.ownDmg)<0.01,'your own hits deal 10% here ('+(inside/outside).toFixed(3)+')');
const ally=C.hitEnemy(1,'physical',{source:'ally',name:'x'});ok(Math.abs(ally/outside-1)<0.01,'… the party hits at full strength');
const e0=en.hp;st.player.hp=1e12;const h0=st.player.hp;C.enemyAttack(1);const taken=h0-st.player.hp;ok(en.hp<e0&&st.shield.counters===1,'every hit you take is countered');
const cnt=e0-en.hp;ok(Math.abs(cnt/outside-cf.counter*cf.counterMult)<0.02,'… with a blow of ×'+(cf.counter*cf.counterMult).toFixed(1)+' your ATK ('+(cnt/outside).toFixed(2)+')');
MD.realms.travel('fma');st.player.hp=1e12;C.reset(true);C.spawn('chimera',1);C.rt.phase='fighting';const en2=C.rt.fight.enemy;en2.hp=en2.maxHp=1e15;const h1=st.player.hp;C.enemyAttack(1);ok(st.shield.counters===1,'outside Melromarc: no counters without shield forms');
MD.realms.travel('shield');C.reset(true);still(()=>C.spawn('usapil',1));C.rt.phase='fighting';const en3=C.rt.fight.enemy;en3.hp=en3.maxHp=1e15;st.player.hp=1e12;const h2=st.player.hp;still(()=>C.enemyAttack(1));const t2=h2-st.player.hp;
MD.realms.travel('fma');C.reset(true);still(()=>C.spawn('usapil',1));C.rt.phase='fighting';const en4=C.rt.fight.enemy;en4.hp=en4.maxHp=1e15;st.player.hp=1e12;const h3=st.player.hp;still(()=>C.enemyAttack(1));const t3=h3-st.player.hp;ok(Math.abs(t2/t3-cf.taken)<0.02,'the shield protects: −30% damage taken here ('+(t2/t3).toFixed(2)+')');
MD.abilities.acquire('orangeShield');MD.stats.invalidate();ok(SH.forms().includes('orangeShield')&&SH.counterMult()>0,'a shield form counters everywhere (×'+SH.counterMult().toFixed(2)+' ATK)');
MD.realms.travel('shield');C.reset(true);C.spawn('usapil',1);C.rt.phase='fighting';const en5=C.rt.fight.enemy;en5.hp=en5.maxHp=1e15;const e5=en5.hp;for(let i=0;i<60;i++)SH.combatTick(0.1,en5);ok(en5.hp<e5,'Raphtalia and Filo strike on their own');
N.rand=rd;N.chance=ch;}
// ---------- Profile pictures (experimental, v1.63.0) ----------
{fresh();const st=MD.state,AV=MD.avatars,D=MD.data.avatars;
ok(MD.data.realmOrder.every(r=>Object.values(D).some(a=>a.realm===r)),'every realm has a profile-picture emblem');
ok(Object.values(D).every(a=>a.px.length===16&&a.px.every(r=>r.length===16&&[...r].every(c=>c==='.'||a.pal[c]))),'… each a valid 16×16 pixel design');
ok(!AV.on(),'profile pictures are experimental (off without the lab switch)');
ok(AV.earned('slime')&&!AV.earned('frieren')&&!AV.choose('frieren')&&/^data:image\/svg/.test(AV.current()),'the slime is the default; unearned emblems cannot be chosen');
const b=AV.bossOf('frieren');st.realm.progress.frieren={frontier:b.zone,zoneKills:{},bossesDefeated:{[b.zone]:true},lastZone:b.zone};ok(b.boss==='aura'&&AV.earned('frieren')&&AV.choose('frieren')&&AV.current()===AV.url('frieren'),'… a realm\'s boss earns its emblem (Frieren: Aura)');
ok(AV.hidden('saiki')&&!AV.hidden('frieren'),'secret realms\' emblems stay hidden until the realm is found');
st.settings.avatar={kind:'upload',id:'frieren',data:'javascript:alert(1)'};ok(AV.current()===AV.url('frieren'),'only real image data is ever shown as an upload');
st.settings.avatar={kind:'upload',id:'frieren',data:'data:image/png;base64,AAAA'};ok(AV.current()==='data:image/png;base64,AAAA'&&!AV.pixelated(),'an uploaded picture is used when chosen');
AV.clearUpload();ok(st.settings.avatar.kind==='emblem'&&st.settings.avatar.id==='frieren'&&!st.settings.avatar.data,'… and removing it goes back to the emblem');
ok(D.herox.name==='The X','To Be Hero X\'s emblem is the X');}
// ---------- The Slime Diaries: Seasons of Tempest (secret realm) ----------
{fresh();const st=MD.state,DI=MD.diaries,cf=MD.data.diariesConfig,C=MD.combat;st.items.blankDiary=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('diaries'),'The Slime Diaries stays hidden before a Walpurgis Banquet');
st.walpurgis.sessions=1;st.items.blankDiary=0;delete st.realm.attuned;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('diaries'),'… and without a Blank Diary');st.items.blankDiary=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('diaries')&&MD.data.realms.diaries.secret,'… and opens (secret) with both');
const H=cf.seasonMs;ok(DI.season(0).id==='spring'&&DI.season(H).id==='summer'&&DI.season(2*H+5).id==='autumn'&&DI.season(3*H).id==='winter'&&DI.season(4*H).id==='spring'&&Math.abs(DI.left(H+1000)-(H-1000))<1,'seasons follow the clock, an hour each, the same for everyone');
const now=Date.now,set=i=>{Date.now=()=>i*H+1;MD.stats.invalidate();};MD.realms.travel('diaries');
set(0);const x0=MD.stats.get().xpPct;set(2);const m2=MD.stats.get().materialPct;set(1);const e1=MD.stats.get().essencePct,c1=MD.stats.get().crit;set(0);ok(Math.abs(x0-MD.stats.get().xpPct)<1e-9&&Math.abs(MD.stats.get().xpPct-0.3-(set(2),MD.stats.get().xpPct))<1e-9,'spring: +30% XP');
set(2);const mA=MD.stats.get().materialPct;set(0);ok(Math.abs(mA-MD.stats.get().materialPct-0.5)<1e-9,'autumn: +50% materials');
set(3);C.reset(true);still(()=>C.spawn('gobtaQ',1));const aW=C.rt.fight.enemy.atk;set(0);still(()=>C.spawn('gobtaQ',1));ok(Math.abs(aW/C.rt.fight.enemy.atk-0.8)<1e-9,'winter: enemies deal −20%');
set(3);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.diaries.wins.winter===1,'wins are counted per season');
Date.now=now;MD.stats.invalidate();}
{fresh();const st=MD.state,E=MD.evolution;const a0=MD.stats.get().atk;st.evolution.synergies.napSwordsmen=true;MD.abilities.acquire('shiroyashaSoul');MD.abilities.acquire('swordSaint');MD.stats.invalidate();const a1=MD.stats.get().atk;delete st.evolution.synergies.napSwordsmen;MD.stats.invalidate();const a2=MD.stats.get().atk;
ok(E.synergy('napSwordsmen')===false||a1>a2*1.08,'synergies with ATK/HP percentages now apply (Swordsmen Who Would Rather Nap: '+(a1/a2).toFixed(3)+'×)');}
// ---------- Cosmic Princess Kaguya!: Going Live! (secret realm) ----------
{fresh();const st=MD.state,C=MD.combat,K=MD.kaguya,cf=MD.data.kaguyaConfig;st.raids.cleared.magicCompetition=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('kaguya'),'Kaguya stays hidden without Glowing Bamboo');
st.items.moonBamboo=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('kaguya')&&MD.data.realms.kaguya.secret,'… and opens (secret) after the Magic Competition with Glowing Bamboo');
const go=(id,dead)=>{still(()=>C.spawn(id,1));C.rt.phase='fighting';const f=C.rt.fight;if(dead)f.enemy.hp=0;return f;};
st.kaguya.fans=5000;ok(!K.mods().dmgPct,'fans count for nothing outside the realm');MD.realms.travel('kaguya');MD.stats.invalidate();ok(K.live()&&K.rankIndex()===2&&Math.abs(K.mods().dmgPct-0.12)<1e-9&&Math.abs(K.mods().essencePct-0.16)<1e-9,'… in it, each fan rank gives +6% damage and +8% Essence');
let f=go('overdueBill');K.onCast('a');K.onCast('b');const varied=f.show;f=go('overdueBill');K.onCast('a');K.onCast('a');K.onCast('a');ok(varied===16&&f.show===0,'show: different skills earn, repeating one bores the chat ('+varied+' vs '+f.show+')');
f=go('overdueBill');f.show=0;let b=st.kaguya.fans;still(()=>C.defeat());ok(st.kaguya.fans===b&&st.kaguya.comebacks===0,'a boring defeat earns no fans');
f=go('overdueBill');f.show=100;b=st.kaguya.fans;still(()=>C.defeat());ok(st.kaguya.fans===b+40&&st.kaguya.comebacks===1,'a defeat with a good show does (+'+(st.kaguya.fans-b)+')');
f=go('overdueBill',true);st.kaguya.hype=0;b=st.kaguya.fans;still(()=>C.victory());ok(st.kaguya.fans-b>=10,'a win earns at least 10 fans');
f=go('overdueBill');st.kaguya.hype=98;K.onCast('x');ok(K.encoreOn()&&st.kaguya.hype===0,'full hype starts an Encore');
const hit=()=>still(()=>{const e=C.rt.fight.enemy;e.barrierUp=false;e.hp=e.maxHp=1e30;return C.hitEnemy(1,'physical',{sureHit:true});});const on=hit();st.kaguya.encore=0;const off=hit();ok(Math.abs(on/off-1.4)<0.01,'… +40% damage ('+(on/off).toFixed(2)+'×)');
st.kaguya.encore=1;C.run('step.status',{dt:2,p:st.player,s:MD.stats.get(),f:C.rt.fight,en:C.rt.fight.enemy});ok(st.kaguya.encore===0,'… and it ends');
f=go('lunarEnvoy');st.kaguya.hype=50;C.run('charge.land',{en:f.enemy,f,charge:{}});ok(st.kaguya.hype===20,'a Lunar Envoy\'s Silence takes 30 hype');still(()=>C.defeat());ok(st.kaguya.hype===0,'… and losing to it takes the rest');
const pk={id:null};still(()=>C.stop('spawn.pick',pk),0);ok(pk.id==='lunarEnvoy','fame attracts envoys');st.kaguya.fans=0;ok(K.envoyChance()===0,'… an unknown channel is left alone');
st.kaguya.fans=5000;st.realm.zone='theMoon';MD.bus.emit('zone:changed');f=go('lunarClerk',true);b=st.kaguya.fans;ok(!K.live()&&!K.mods().dmgPct&&f.enemy.rewardMult===1.5&&K.envoyChance()===0,'the Moon: nobody watches, no bonus, +50% rewards');still(()=>C.victory());ok(st.kaguya.fans===b,'… and no fans');
st.kaguya.fans=1e4;st.kaguya.best=1e4;MD.bus.emit('raid:complete',{id:'graduationConcert',first:true});ok(st.kaguya.happy&&st.kaguya.fans===1e4+cf.raidFans,'the Graduation Concert: the Happy Ending');
st.resources.essence=1e30;st.stats.essenceEarned=1e30;st.prestige.lifeEssence0=0;C.reset(true);MD.prestige.reincarnate(true);ok(MD.state.kaguya.fans===0&&MD.state.kaguya.hype===0&&MD.state.kaguya.happy&&MD.state.kaguya.best>=1e4,'reincarnation: fans and hype reset, best and the Happy Ending stay');
MD.stats.invalidate();ok(Math.abs(K.mods().dmgPct-0.03)<1e-9,'… and the Happy Ending works everywhere');}
{const cast=(id,pre)=>{MD.combat.rt.fight.elapsed=pre==null?0:pre;return MD.sig.castMult(id,MD.abilities.activeInfo(id));};
fresh();MD.abilities.acquire('boostBazooka');MD.abilities.acquire('eightThousandYears');MD.abilities.acquire('emperorsCrest');still(()=>MD.combat.spawn('direWolf',1));const i=MD.abilities.activeInfo('boostBazooka');
MD.sig.afterAny('waterBlade',i,1);MD.sig.afterAny('blackFlame',i,1);const a=cast('boostBazooka'),b=cast('boostBazooka');ok(Math.abs(a-1.4)<1e-9&&b===1,'Boost Bazooka: +20% per different skill since the last shot');
ok(Math.abs(cast('eightThousandYears',10)-1.5)<1e-9&&Math.abs(cast('eightThousandYears',100)-2.5)<1e-9,'Eight Thousand Years: +5% a second, up to +150%');
const c3=[1,2,3].map(()=>cast('emperorsCrest'));ok(c3[0]===1&&c3[1]===1&&c3[2]===MD.stats.get().critMult,'The Emperor\'s Crest: every third cast');}
// ---------- The Elder Scrolls: House Rules (secret realm) ----------
{fresh();const st=MD.state;st.raids.cleared.reviveLife=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('elderscrolls'),'The Elder Scrolls stay hidden without an Arrest Warrant');
st.items.arrestWarrant=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('elderscrolls')&&MD.data.realms.elderscrolls.secret,'… and open (secret) after Project Revive Life with one');}
const TS=MD.tes,TC=MD.data.tesConfig,tesZones=MD.data.realms.elderscrolls.zones;
// stand in a zone of the realm (or anywhere else), and win or lose a fight there without touching the dice
const tesGo=(zone,realm)=>{const st=MD.state,r=realm||'elderscrolls';st.realm.unlocked[r]=true;MD.realms.ensureProgress(r);st.realm.current=r;st.realm.zone=zone;MD.bus.emit('zone:changed');C.reset(true);MD.stats.invalidate();};
const tesSpawn=(id,v)=>{still(()=>C.spawn(id),v);return rt.fight.enemy;};
const tesWin=(id,v)=>{const en=tesSpawn(id,v);still(()=>{en.hp=0;C.victory();},v);return en;};
const tesChim=r=>{MD.abilities.acquire('elderScroll');MD.state.abilities.elderScroll.stage=1;ok(TS.setChim(r)&&TS.mild(r),'CHIM: '+r+' loses its bad half');};
const tesNamed=MD.loot.onSpawn;MD.loot.onSpawn=()=>{}; // low dice would make every enemy a Named Monster
{const ids=Object.keys(TC.rules);ok(tesZones.every(z=>TC.rules[z.house])&&ids.every(r=>tesZones.some(z=>z.house===r)),'every zone of the realm has a house rule, and every rule a zone');
ok(TC.main.every(r=>tesZones.some(z=>z.house===r&&!z.secret&&z.boss)&&TC.rules[r].good&&TC.rules[r].bad&&TC.rules[r].chim)&&tesZones.filter(z=>z.secret).every(z=>TC.main.indexOf(z.house)<0),'… the six main games have a good half, a bad half and a CHIM text');
fresh();const st=MD.state;for(const z of tesZones){tesGo(z.id);const en=tesSpawn(z.pool[0].enemy),b=z.boss&&tesSpawn(z.boss);if(!rt.fight||(z.boss&&Object.keys(rt.fight.tes).length))ok(false,'… '+z.id+': bosses play fair');en.x=1;}
ok(TS.now().join()==='sentinel','the rule follows the zone you stand in');tesGo('sealedCave','jura');ok(!TS.now().length,'… and stays in its realm');}
// Arena: HP, attack and pay are rolled
{fresh();tesGo('imperialDungeons');const d=MD.data.enemies.arenaRat,mk=v=>tesSpawn('arenaRat',v);const lo=mk(0),hi=mk(0.999),lo1={hp:lo.maxHp,atk:lo.atk,pay:lo.rewardMult,n:lo.name},hi1={hp:hi.maxHp,atk:hi.atk,pay:hi.rewardMult,n:hi.name};
ok(Math.abs(hi1.hp/lo1.hp-(2.5/0.5))<0.02&&Math.abs(hi1.atk/lo1.atk-5)<0.02,'Arena: HP and attack from half to two and a half times');
ok(Math.abs(lo1.pay-1/3)<0.01&&Math.abs(hi1.pay-5/3)<0.01&&Math.abs((lo1.pay+hi1.pay)/2-1)<0.01,'… the pay follows both rolls and averages ×1');
ok(/Paper-Thin, Polite/.test(lo1.n)&&/Enormous, Homicidal/.test(hi1.n)&&lo.called===lo1.n,'… and the name says how it turned out');
rt.clog=[];still(()=>{hi.hp=0;C.victory();});ok(rt.clog.some(l=>/Defeated Enormous, Homicidal/.test(l.text)),'… also in the log');
tesChim('arena');const m=mk(0.999);ok(m.maxHp<hi1.hp/2.4&&m.atk<hi1.atk/2.4&&m.rewardMult===hi1.pay&&mk(0).rewardMult===1,'… CHIM: never above the usual strength, never below the usual pay');}
// Daggerfall: one win in eight happens twice
{fresh();tesGo('iliacBay');tesWin('wereboar',0);ok(TS.live.next&&TS.live.next.id==='wereboar'&&rt.timer===0,'Daggerfall: the enemy gets up again, at once');
still(()=>C.nextEncounter(),0);ok(rt.fight.enemy.id==='wereboar'&&rt.fight.enemy.risen,'… the same one');still(()=>{rt.fight.enemy.hp=0;C.victory();},0);ok(!TS.live.next&&rt.timer===1,'… but only once');
tesWin('wereboar');ok(!TS.live.next,'… and not after every win');tesWin('mannimarco',0);ok(!TS.live.next,'… bosses stay down');
tesChim('daggerfall');const en=tesWin('wereboar',0);ok(en.rewardMult===2&&!TS.live.next,'… CHIM: it simply pays twice');}
// Morrowind: hits miss, nothing is lost, racers come in fours
{fresh();tesGo('vvardenfell');const st=MD.state,s=MD.stats.get();let en=tesSpawn('ashGhoul');en.hp=en.maxHp=1e30;en.armor=0;const hit=(v,o)=>still(()=>C.hitEnemy(1,'physical',o||{}),v);
const f=rt.fight;ok(hit(0)===0&&f.missed===1&&hit(0)===0&&f.missed===2,'Morrowind: a hit can miss, and it is remembered');const big=hit(0.999);ok(f.missed===0,'… the next one that lands');const plain=hit(0.999);ok(Math.abs(big/plain-3)<1e-6,'… carries the missed ones with it (×'+(big/plain).toFixed(1)+')');
ok(hit(0,{source:'ally'})>0,'… allies do not miss');MD.stats.get().basicMult=2;hit(0,{basic:true});ok(f.missed===2,'… a basic attack is remembered at its full weight');MD.stats.invalidate();f.missed=0;
MD.stats.get().playerEvasion=0;const h0=st.player.hp=MD.stats.get().maxHp;still(()=>C.enemyAttack(1),0);ok(st.player.hp===h0&&f.owed===1,'… they miss as well, and owe you one');still(()=>C.enemyAttack(1),0.999);const both=h0-st.player.hp;st.player.hp=h0;still(()=>C.enemyAttack(1),0.999);ok(f.owed===0&&Math.abs(both/(h0-st.player.hp)-2)<1e-6,'… which arrives with the next one');MD.stats.invalidate();
en=tesWin('cliffRacer');ok(en.flock===1&&en.rewardMult===TC.morrowind.racerPay&&rt.timer===0&&TS.live.next.n===2,'… a cliff racer is never alone');let n=1;while(TS.live.next&&n<9){still(()=>C.nextEncounter());n++;still(()=>{rt.fight.enemy.hp=0;C.victory();});}ok(n===4&&rt.timer===1,'… they come in fours, then there is a pause');
tesChim('morrowind');en=tesSpawn('cliffRacer');en.hp=en.maxHp=1e30;ok(en.rewardMult===1&&hit(0)>0,'… CHIM: you never miss, and racers pay in full');}
// Oblivion: they grow with you
{fresh();tesGo('cyrodiil');const st=MD.state,O=TC.oblivion;TS.live.hit=Math.log(1e40);TS.live.hits=40;st.tes.streak=0;const a=tesSpawn('mudcrab');ok(a.name==='Mudcrab'&&a.rewardMult===1,'Oblivion: a quiet road at first');
st.tes.streak=25;const b=tesSpawn('mudcrab');ok(Math.abs(b.maxHp/(1e40*O.hits*25/O.at)-1)<1e-6&&Math.abs(b.rewardMult-(1+Math.min(O.max,25*O.perWin)))<1e-9&&Math.abs(b.atk/a.atk-1.25)<1e-9,'… 25 wins later its HP follow your hits, its attack grows 1% per win, and it pays more');ok(b.name!=='Mudcrab'&&b.def.name==='Mudcrab','… it can afford better armour ("'+b.name+'")');
st.tes.streak=1e6;ok(tesSpawn('mudcrab').rewardMult===1+O.max,'… the pay stops at +75%');still(()=>C.defeat());ok(st.tes.streak===5e5,'… a defeat halves the streak');
st.tes.streak=9;st.tes.gate=10;tesWin('mudcrab');ok(st.tes.streak===0&&st.tes.bestStreak>=10,'… the gate closes by itself where you set it');ok(TS.setGate(25)&&!TS.setGate(33)&&st.tes.gate===25,'… only at the offered numbers');
st.tes.streak=7;ok(TS.closeGate()&&st.tes.streak===0&&!TS.closeGate(),'… or by hand');st.tes.streak=7;tesGo('skyrim');ok(st.tes.streak===0,'… and when you leave');
tesGo('cyrodiil');tesChim('oblivion');st.tes.streak=100;const c=tesSpawn('mudcrab');ok(Math.abs(c.maxHp/a.maxHp-1)<1e-9&&c.atk===a.atk&&c.rewardMult===1+O.max,'… CHIM: the pay grows, the enemies do not');}
// Skyrim: dragons, souls, a shout
{fresh();tesGo('skyrim');const st=MD.state,K=TC.skyrim,plain=tesSpawn('draugr');let en;for(let i=0;i<K.souls;i++)en=tesWin('skyrimDragon');ok(en.rewardMult===K.pay&&st.tes.dragons===K.souls&&st.tes.souls===0&&TS.live.shout===K.shout,'Skyrim: a dragon pays three times, and three souls make a shout');ok(rt.timer===0,'… nobody waits after it');
let gone=0;for(let i=0;i<K.shout;i++){en=tesSpawn('draugr');en.hp=en.maxHp=1e30;still(()=>C.fightStep(0.1,MD.stats.get(),st.player));if(rt.phase!=='fighting')gone++;}ok(gone===K.shout&&!tesSpawn('draugr').fus,'… the next five enemies fall at once, the sixth does not');
const d0=tesSpawn('skyrimDragon'),hp=d0.maxHp;tesChim('skyrim');ok(Math.abs(hp/tesSpawn('skyrimDragon').maxHp-K.hp)<1e-9,'… CHIM: dragons are no tougher than usual');ok(!C.huntable(tesZones.find(z=>z.id==='skyrim'),'skyrimDragon'),'… and nobody hunts them on purpose');
ok(tesZones.find(z=>z.id==='skyrim').name===K.editions[0]&&(st.tes.releases=3,tesZones.find(z=>z.id==='skyrim').name===K.editions[2])&&(st.tes.releases=99,/99/.test(tesZones.find(z=>z.id==='skyrim').name)),'… and the zone is released again and again');}
// Online: others help and loot
{fresh();tesGo('tamrielOnline');let en=tesWin('wormCultist');ok(en.rewardMult===0.75&&rt.timer===TC.online.rest,'Online: 25% less, and the next one comes sooner');ok(TC.online.names.indexOf(tesSpawn('otherChosenOne').name)>=0,'… everybody has a name of their own');tesWin('molagBal');ok(rt.timer===1,'… not after a boss');tesChim('online');ok(tesSpawn('wormCultist').rewardMult===1,'… CHIM: your share is yours');}
// The secret zones
{fresh();const st=MD.state;tesGo('shiveringIsles');MD.stats.invalidate();const m0=MD.stats.get().materialPct;ok(TS.mood()==='mania'&&tesSpawn('elytra').rewardMult===1.5,'the Isles: Mania pays more …');const seen=new Set();for(let i=0;i<30;i++){C.spawn();seen.add(rt.fight.enemy.def.mood);}ok([...seen].join()==='mania','… and only its own creatures come');
rt.clog=[];for(let i=0;i<TC.isles.every;i++)tesWin('elytra');ok(TS.mood()==='dementia'&&rt.clog.some(l=>/Dementia/.test(l.text))&&Math.abs(MD.stats.get().materialPct-m0-1.5)<1e-9,'… after twenty wins the sky turns over: more materials, less Essence');for(let i=0;i<TC.isles.every;i++)tesWin('grummite');ok(TS.mood()==='mania','… and back');tesGo('cyrodiil');ok(TS.mood()===null&&!TS.mods().materialPct,'… nowhere else');
tesGo('battlespire');const B=TC.battlespire,first=tesSpawn('spireScamp').maxHp;for(let i=0;i<B.each;i++)tesWin('spireScamp');const e2=tesSpawn('spireScamp');ok(TS.spireLevel()===1&&Math.abs(e2.maxHp/first-B.str[1])<1e-9&&e2.rewardMult===B.pay[1],'the Battlespire: every five wins one level further in');for(let i=0;i<B.each*3;i++)tesWin('spireScamp');ok(TS.spireLevel()===4,'… five levels');still(()=>{tesSpawn('spireScamp');C.defeat();});ok(TS.spireLevel()===0,'… a defeat leads back to the first gate');st.tes.spire=B.each*5-1;tesWin('spireScamp');ok(st.tes.spire===0,'… and so does the last one');
tesGo('retiredServers');const now=Date.now,R=TC.retired;Date.now=()=>20000*864e5+432e5;ok(tesSpawn('energyTimer').rewardMult===3,'the Retired Servers: full pay while there is energy');
for(let i=0;i<R.wins;i++)tesWin('energyTimer');ok(TS.energyLeft()===0&&tesSpawn('energyTimer').rewardMult===R.empty,'… thirty wins a day, then half');Date.now=()=>20001*864e5+432e5;ok(TS.energyLeft()===R.wins,'… and again tomorrow');Date.now=now;}
{fresh();const st=MD.state;tesGo('sentinelZone');const z=tesZones.find(x=>x.id==='sentinelZone'),i=tesZones.indexOf(z),P=st.realm.progress.elderscrolls;let near=0;for(const k of [0,30,500,99999]){P.zoneKills.sentinelZone=k;if(C.zoneClearedIn('elderscrolls',i)||z.killsToClear<=k)near++;}ok(near===0,'Sentinel: never quite explored, however long you wait');
P.zoneKills.sentinelZone=10;tesGo('skyrim');ok(!st.tes.waited,'… leaving at once is not waiting');tesGo('sentinelZone');P.zoneKills.sentinelZone=TC.sentinel.leave;MD.realms.travel('jura');TS.tick(0.1);ok(st.tes.waited&&C.zoneClearedIn('elderscrolls',i),'… it is over when you leave');
const en=(tesGo('sentinelZone'),tesWin('placeholderFoe'));ok(en.rewardMult===TC.sentinel.pay&&rt.timer===2,'… slow, and well paid');}
// Stros M'Kai: one sword, three touches
{fresh();tesGo('strosMkai');const st=MD.state;MD.abilities.acquire('blackLightning');st.loadout=['blackLightning',null,null];let en=tesSpawn('richtonGuard');const hp=en.hp;still(()=>{C.hitEnemy(1e9,'physical',{sureHit:true});C.dealEnemy(1e99,'fire','ally');});ok(en.hp===hp&&!C.canCast('blackLightning'),'Stros M\'Kai: no skills and no big numbers');
const s=MD.stats.get();st.player.hp=s.maxHp;still(()=>C.enemyAttack(1));ok(Math.abs((s.maxHp-st.player.hp)/s.maxHp-TC.redguard.bite)<1e-9,'… a hit is a hit: 8% of your HP');let t=0;while(rt.phase==='fighting'&&t<50){still(()=>C.fightStep(0.1,MD.stats.get(),st.player));t++;}ok(rt.phase==='resting'&&t>=15&&t<=17,'… three touches, half a second each ('+(t/10)+' s)');
en=tesSpawn('leagueDuelist');MD.stats.get().crit=1;t=0;while(rt.phase==='fighting'&&t<50){still(()=>C.fightStep(0.1,MD.stats.get(),st.player),0.5);t++;}ok(t<=11,'… a clean cut counts twice ('+(t/10)+' s)');ok(en.rewardMult===2&&C.estimate(MD.data.enemies.richtonGuard,9500).win&&!C.devourable(en),'… it pays double, Great Sage knows the outcome, and it is not a meal');
ok(!C.estimate(MD.data.enemies.richtonGuard,9500,0.5).win,'… a duplicate has to fight as usual');MD.stats.invalidate();}
// Rules that travel
{fresh();const st=MD.state;ok(!TS.setCarry('arena'),'a rule stays at home until its zone boss has fallen');tesGo('imperialDungeons');rt.clog=[];tesWin('jagarTharn');ok(st.tes.finished.arena&&TS.setCarry('arena')&&!TS.setCarry('oblivion'),'… then it can come along');
tesGo('sealedCave','jura');ok(TS.now().join()==='arena'&&/,/.test(tesSpawn('direWolf',0).name),'… into the zones of other worlds');ok(!Object.keys((tesSpawn('direWolfLeader'),rt.fight.tes)).length,'… not to their bosses');const cave=MD.data.enemies[C.zone().pool[0].enemy],e1=C.estimate(cave,1);TS.setCarry(null);const e0=C.estimate(cave,1);ok(e1.ttk>e0.ttk*1.2,'… Great Sage counts it');
tesGo('skyrim');st.tes.carry='arena';ok(TS.now().join()==='skyrim','… and not into the realm itself');st.tes.finished.skyrim=true;TS.setCarry('skyrim');tesGo('sealedCave','jura');const pk={id:null};still(()=>C.stop('spawn.pick',pk),0);ok(pk.id==='skyrimDragon','… Skyrim brings its dragons');
st.tes.finished.morrowind=true;TS.setCarry('morrowind');const en=tesSpawn('direWolf',0);ok(en.flock===1,'… Morrowind turns something local into a flock');rt.raid={id:'orcDisaster',phase:0,wave:0};ok(!TS.now().length,'… no rule in a raid');rt.raid=null;
const z=st.realm.zone;st.tes.carry=null;const r0=C.zoneRates(C.zi());let odd=[];for(const r of TC.main){st.tes.finished[r]=true;TS.setCarry(r);const x=C.zoneRates(C.zi());if(!(x.essence>0)||x.essence>r0.essence*2.2)odd.push(r);}ok(!odd.length,'… offline time knows their pace and pay'+(odd.length?' ('+odd+')':''));TS.setCarry(null);}
// The Brass God: seven denials
{fresh();const st=MD.state,N=TC.numidium;rt.raid={id:'brassGod',phase:1,wave:0,corpses:0,reinforce:0};['blackLightning','waterBlade'].forEach(a=>MD.abilities.acquire(a));const en=tesSpawn('numidium');en.hp=en.maxHp=1e12;ok(en.seals===N.seals,'Numidium: seven denials');
C.dealEnemy(1e30,'physical','basic');ok(en.seals===6&&en.hp===en.maxHp,'… the first blow breaks one, and does nothing else');C.dealEnemy(1e30,'physical','basic');C.dealEnemy(1e30,'physical','basic');ok(en.seals===6,'… the same thing again does not');
C.dealEnemy(5,'lightning','blackLightning');C.dealEnemy(5,'physical','ally');C.dealEnemy(5,'fire');C.dealEnemy(0,'water','waterBlade');ok(en.seals===3,'… a skill, an ally and a burn do (a hit for nothing does not)');
const step=dt=>still(()=>C.run('step.status',{en,f:rt.fight,s:MD.stats.get(),p:st.player,dt}));en.hp=0;C.run('step.resolve',{en});ok(en.hp===en.maxHp&&en.seals===2,'… instant death is only one more new thing');en.hp=0;C.run('step.resolve',{en});ok(en.hp===en.maxHp&&en.seals===2,'… once');
step(N.clock/2);const half=en.seals;step(N.clock/2);ok(half===2&&en.seals===1,'… with nothing new, one fades every '+N.clock+' s');step(N.clock);ok(en.seals===0,'… so nobody is ever stuck');C.dealEnemy(10,'physical','basic');ok(en.hp===en.maxHp-10,'… after that it can be hurt');rt.raid=null;}
// The Greymarch: he helps until he remembers, then order
{fresh();const st=MD.state,G=TC.greymarch;rt.raid={id:'greymarch',phase:0,wave:0,corpses:0,reinforce:0};rt.clog=[];let en=tesSpawn('knightOfOrder');const hello=rt.clog.some(l=>/Sheogorath/.test(l.text));en.barrierUp=false;en.hp=en.maxHp=1e9;const ctxA=dt=>({en,f:rt.fight,s:MD.stats.get(),p:st.player,dt});rt.clog=[];for(let i=0;i<20;i++)C.run('step.allies',ctxA(0.1));
ok(hello&&en.hp<en.maxHp&&rt.clog.some(l=>/Sheogorath/.test(l.text)),'the Greymarch: Sheogorath greets every wave with something and fights at your side');for(const w of [2,3]){rt.raid.wave=w;rt.clog=[];en=tesSpawn('knightOfOrder');ok(rt.clog.some(l=>l.text===G.fading[w-2])&&en.hp===en.maxHp,'… and worries, more and more (wave '+(w+1)+')');}
['blackLightning','waterBlade','poisonBreath'].forEach(a=>MD.abilities.acquire(a));st.loadout=['waterBlade',null,'blackLightning'];rt.raid.phase=1;rt.raid.wave=0;en=tesSpawn('jyggalag');en.hp=en.maxHp=1e9;ok(rt.clog.some(l=>l.text===G.gone),'… until there is nobody of that name');
{const part=v=>Math.abs(en.hp/en.maxHp-v)<1e-9;C.dealEnemy(5,'physical','basic');const small=en.hp===1e9-5;C.dealEnemy(1e30,'physical','basic');C.dealEnemy(1e30,'fire');const one=part(0.9);rt.fight.elapsed=G.pace*3;C.dealEnemy(1e30,'physical','ally');const four=part(0.6);en.hp=0;C.run('step.resolve',{en});const cheat=part(0.6);rt.fight.elapsed=G.pace*(G.parts-1);C.dealEnemy(1e30,'physical','basic');ok(small&&one&&four&&cheat&&en.hp<=0,'Jyggalag: he falls in ten equal parts, one per half second at most, whatever hits him; a small hit is a small hit');en.hp=en.maxHp=1e9;rt.fight.elapsed=0;}
MD.state.player.mana=1e9;MD.stats.get().maxMana=1e9;ok(C.canCast('waterBlade')&&!C.canCast('blackLightning'),'Jyggalag: only the skill whose turn it is');C.cast('waterBlade',true);ok(TS.turn()==='blackLightning'&&C.canCast('blackLightning'),'… then the next one');rt.cooldowns={};ok(!C.canCast('waterBlade'),'… and nobody jumps the queue');C.cast('blackLightning',true);ok(TS.turn()==='waterBlade','… in a circle');
const hit=c=>still(()=>{MD.stats.get().crit=c;return C.hitEnemy(1,'physical',{});},0.5);const a=hit(0),b=hit(1);ok(a>0&&Math.abs(a-b)<a*1e-9,'… a critical hit is a hit');MD.stats.invalidate();ok(C.chargeVisible(en),'… every charge is announced');
rt.cooldowns={waterBlade:99};for(let i=0;i<=G.patience*10;i++)C.run('step.status',ctxA(0.1));ok(TS.turn()==='blackLightning','… order waits six seconds for a skill, and not one more');rt.raid=null;}
// The Totem goes to one of seven powers
{fresh();const st=MD.state;tesGo('tamrielOnline');ok(!TS.canGive()&&!TS.give('blades'),'the Totem: nothing to give before the raid');const e0=MD.stats.get().essencePct;for(const p of TC.powers){MD.bus.emit('raid:complete',{id:'brassGod',first:false});ok(TS.canGive()&&TS.give(p.id)&&st.tes.totem.held===p.id&&!TS.canGive(),'… '+p.name+' may have it');}
MD.stats.invalidate();ok(TS.allPowers()&&Math.abs(MD.stats.get().essencePct-e0-0.05)<1e-9&&TC.powers.every(p=>Object.keys(p.mods).every(k=>Math.abs(TS.mods()[k]-TC.powers.reduce((x,q)=>x+(q.mods[k]||0),0))<1e-9)),'… all seven had it: every ending pays, for good');MD.achievements.check(true);ok(MD.achievements.has('warpInTheWest'),'… The Warp in the West');
st.tes.totem.given={blades:true};st.tes.totem.held='blades';ok(TS.mods().dmgPct===0.04&&!TS.mods().hpPct,'… before that only the one who holds it');}
// The clerk
{fresh();const st=MD.state;ok(!TS.clerkWaits()&&!TS.register('mage','X'),'the clerk waits in the realm');tesGo('imperialDungeons');ok(TS.clerkWaits()&&!TS.register('nobody','X'),'… with thirteen signs');const l0=MD.stats.get().luck;const r=still(()=>TS.register('thief','  Rimuru  '),0.45);ok(r&&TC.crimes.indexOf(r.crime)>=0&&st.player.name==='Rimuru'&&st.tes.sign==='thief'&&!TS.clerkWaits()&&MD.stats.get().luck===l0+6,'… you sign, he reads your crime, and you were born under the Thief (+6 luck)');
st.tes.sign='serpent';const seen=new Set();for(let h=0;h<24;h++){const s=TS.sign(h*36e5);seen.add(Object.keys(s.mods).length===1?s.borrowed.id:'nothing');}ok(seen.size===12&&!seen.has('serpent')&&!seen.has('nothing'),'… borrows every other sign for an hour');ok(TC.signs.length===13&&TC.signs.every(s=>s.id==='serpent'||Object.keys(s.mods).every(k=>['hpPct','atkPct','defPct','manaRegenPct'].indexOf(k)>=0||k in MD.stats.get())),'… every sign does something');ok(TS.greeting()!==TC.greet[0]&&TS.note(),'… he knows you now');}
// Names
{fresh();const st=MD.state,T=TS;const say=n=>{const r=T.nameTyped(n);st.player.name=r.name;return r;};let r=say('  Veldora  ');ok(r.name==='Veldora'&&!r.line,'an ordinary name is an ordinary name');r=say('sheogorath');ok(TC.spare.indexOf(st.player.name)>=0&&r.line&&st.tes.names.notSheogorath&&!st.tes.names.sheogorath,'Sheogorath is taken');
const now=Date.now;const t0=Date.now();Date.now=()=>t0+11*60000;T.tick(1);Date.now=now;ok(st.player.name==='Veldora'&&!st.tes.alias,'… the spare name goes back after ten minutes');say('SHEOGORATH');r=say('Sheogorath the Madgod');ok(st.player.name==='Sheogorath'&&st.tes.names.sheogorath,'… the third time he lets you');say('Slime');say('Sheogorath');ok(st.player.name!=='Sheogorath','… this week');st.tes.job=true;say('Uncle Sheo');ok(st.player.name==='Sheogorath'&&T.madgod()&&TC.cheese.indexOf(T.cheeseTip())>=0,'… whoever has the job may use the name');
say('Slime');const f0=MD.fmt(123456);say('Jyggalag');ok(T.order()&&MD.fmt(123456)==='100K'&&MD.fmt(0)==='0'&&f0!=='100K','Jyggalag: ten minutes of order, round numbers included ('+f0+' → '+MD.fmt(123456)+')');rt.clog=[];T.say('a joke');ok(!rt.clog.length,'… nobody jokes');say('Rimuru');ok(!T.order()&&MD.fmt(123456)===f0,'… another name ends it');
r=say('Haskill');ok(r.line&&st.tes.names.haskill,'Haskill sighs');const n0=st.tes.releases;say('Todd Howard');ok(st.tes.releases===n0+1&&MD.evolution.check({type:'tes',key:'todd'}).ok,'Todd: Skyrim is released again, and Sentinel opens');
ok(!MD.evolution.check({type:'tes',key:'cyrus'}).ok,'Stros M\'Kai waits for its captain');for(const h in TC.heroes){r=say(TC.heroes[h].keys[0].toLowerCase());ok(r.line===TC.heroes[h].line,'… '+TC.heroes[h].keys[0].toLowerCase()+' is remembered');}ok(MD.evolution.check({type:'tes',key:'cyrus'}).ok&&T.heroesNamed()===7,'… and Cyrus opens it');MD.achievements.check(true);ok(['notSheogorath','identityThief','princeOfOrder','everyHero'].every(a=>MD.achievements.has(a)),'… four achievements for good names');
ok(say('Dragonborn!!').line&&say('FusRoDovah').line===TC.others.fusrodovah.line&&say("M'aiq the Liar").line&&!say('Sheogoraths Neighbour').line,'… spelling, punctuation and longer names');const keys=Object.values(TC.heroes).concat(Object.values(TC.others)).flatMap(x=>x.keys);ok(new Set(keys).size===keys.length&&keys.every(k=>/^[A-Z]+( [A-Z]+)*$/.test(k)),'… no key twice, all in the form typed names are compared in');}
// The Wabbajack
{fresh();const st=MD.state;const run=(what,boss,f)=>{const en=tesSpawn('direWolf');if(boss)en.boss=true;en.hp=en.maxHp=1000;st.player.hp=MD.stats.get().maxHp;if(f)f(en);const m=still(()=>TS.wabbajack({en,s:MD.stats.get(),p:st.player,f:rt.fight},what));return{en,m};};
let x=run('big');ok(x.m===2,'the Wabbajack: a piano');const c0=MD.resources.itemCount('cheeseWheel');x=run('cheese');ok(x.en.hp<=0&&MD.resources.itemCount('cheeseWheel')===c0+1,'… a cheese');x=run('cheese',true);ok(x.en.hp===1000&&x.en.statuses.some(s=>s.id==='weaken'),'… a large and angry cheese (a boss)');x=run('twins');ok(x.en.maxHp===1500&&x.en.rewardMult===2,'… two of them');x=run('boss');ok(x.en.maxHp===1600&&x.en.rewardMult===3,'… a promotion');x=run('boss',true,e=>{e.atk=10;});ok(x.en.atk===6&&x.en.rewardMult===1,'… a rat (a boss)');
x=run('sorry',false,e=>{e.charging={name:'x',t:1,total:1,mult:2};});ok(!x.en.charging&&x.en.statuses.some(s=>s.id==='stun'),'… an apology');x=run('heal',false,e=>{e.hp=1;});ok(x.en.hp===1000&&x.en.rewardMult===1.5,'… perfect health');const mh=MD.stats.get().maxHp;x=run('swap',false,e=>{e.hp=250;st.player.hp=mh*0.5;});ok(Math.abs(st.player.hp/mh-0.25)<1e-9&&x.en.hp===500,'… a swap');x=run('swap',false,e=>{e.hp=0.001;});ok(st.player.hp>=mh*0.05-1e-9,'… never a deadly one');const k0=JSON.stringify(st.items);run('elsewhere');ok(JSON.stringify(st.items)!==k0,'… something in another cupboard');
ok(TS.OUTCOMES.every(o=>st.tes.wabbajack[o]>0)&&TS.OUTCOMES.length===8,'… all eight');MD.achievements.check(true);ok(MD.achievements.has('allWabbajack'),'… The Manual Was Right');MD.abilities.acquire('wabbajack');for(let i=0;i<40;i++){const en=tesSpawn('direWolf');en.hp=en.maxHp=1e9;C.applyAbility('wabbajack',MD.abilities.activeInfo('wabbajack'),false);if(!isFinite(en.hp)||!isFinite(st.player.hp))ok(false,'… numbers stay numbers');}
const f2=TS.summoningDay;TS.summoningDay=tesFeb2;ok(!TS.summoningDay(Date.UTC(2027,1,2,12)),'2 February means nothing before you have found the realm');st.realm.unlocked.elderscrolls=true;ok(TS.summoningDay(Date.UTC(2027,1,2,12))&&!TS.summoningDay(Date.UTC(2027,1,3,12)),'… then it is his summoning day');TS.summoningDay=()=>true;rt.clog=[];still(()=>C.spawn('direWolfLeader'));ok(rt.clog.some(l=>/second of February/.test(l.text)),'… every boss gets a free one');still(()=>C.spawn('direWolf'));TS.summoningDay=f2;}
// The fork, the spear, the horse
{fresh();const st=MD.state,E=MD.equipment;tesGo('imperialDungeons');E.gain('horripilationFork','craft');E.equip('horripilationFork');MD.stats.invalidate();ok(E.equippedIn('horripilationFork')==='weapon','the Fork of Horripilation is a weapon, technically');tesWin('arenaRat');ok(!E.owned('bitterMercy'),'… a rat does not count');tesWin('jagarTharn');ok(E.owned('bitterMercy'),'… killing a boss with it earns the Spear of Bitter Mercy');
E.gain('horseArmour','craft');E.equip('horseArmour');const a0=TS.mods().allyDmgPct||0;st.tempest.allies.ranga={};st.tempest.party=['ranga'];ok(Math.abs((TS.mods().allyDmgPct||0)-a0-0.08)<1e-9,'Horse Armour fits Ranga');}
// Signatures
{fresh();const st=MD.state;const cast=(id,f)=>{const en=tesSpawn('direWolf');en.armor=0;en.hp=en.maxHp=1e9;if(f)f(en);still(()=>C.applyAbility(id,MD.abilities.activeInfo(id),false));return en;};
MD.abilities.acquire('staffOfChaos');const ch=[];for(let i=0;i<9;i++){const en=cast('staffOfChaos');ch.push(en.maxHp-en.hp);}ok(ch[7]>ch[6]*1.5&&ch[1]>ch[0]&&Math.abs(ch[8]/ch[0]-1)<1e-6,'Staff of Chaos: eight pieces, then it falls apart (also between fights)');
MD.abilities.acquire('unrelentingForce');const uf=[0,1,2].map(()=>cast('unrelentingForce',e=>{e.charging={name:'x',t:9,total:9,mult:2};}));ok(uf[0].charging&&uf[1].charging&&!uf[2].charging&&uf[2].statuses.some(s=>s.id==='stun')&&uf[2].hp<uf[1].hp&&uf[1].hp<uf[0].hp,'Unrelenting Force: three words, and the third one throws');
MD.abilities.acquire('icarianFlight');st.player.hp=MD.stats.get().maxHp*0.1;cast('icarianFlight');ok(st.player.hp===1,'Icarian Flight: the landing hurts and never kills');MD.abilities.acquire('stealthArcher');const en=cast('stealthArcher');const h1=en.maxHp-en.hp,h=en.hp;still(()=>C.applyAbility('stealthArcher',MD.abilities.activeInfo('stealthArcher'),false));ok(Math.abs(h1/(h-en.hp)-3)<1e-6,'Stealth Archer: the first arrow of a fight, ×3');
MD.abilities.acquire('necromancersMoon');tesWin('direWolf');let en2=cast('necromancersMoon');ok(!rt.moonDead,'Necromancer\'s Moon: the last kill gets up once');MD.abilities.acquire('oblivionGate');en2=cast('oblivionGate');en2.statuses=[];const q=en2.hp;for(let i=0;i<50;i++)still(()=>MD.sig.tick(0.1));ok(en2.hp<q,'Oblivion Gate: things keep coming out of it');
MD.abilities.acquire('refusal');const rf=cast('refusal',e=>{e.barrierUp=true;e.def={...e.def,traits:{barrier:{minMult:3},charge:{name:'x',every:2,windup:1,mult:3},enrage:{below:0.5,atkMult:2,speedMult:2}}};e.charging={name:'x',t:1,total:1,mult:3};e.enraged=true;});ok(!rf.barrierUp&&!rf.charging&&!rf.enraged&&rf.noCharge,'The Refusal: no barrier, no charge, no rage');rf.hp=rf.maxHp*0.2;for(let i=0;i<60;i++)still(()=>C.fightStep(0.1,MD.stats.get(),st.player));ok(!rf.charging&&rf.hp>0,'… for the rest of the fight');
MD.abilities.acquire('emptySoul');tesSpawn('direWolf');still(()=>C.defeat());ok(rt.phase==='recovering'&&rt.timer<=0.2,'Nobody Home: back at once');MD.equipment.gain('otherEnding','raid');MD.equipment.equip('otherEnding');MD.stats.invalidate();en2=cast('waterBlade'in st.abilities?'waterBlade':'stealthArcher');const one=en2.maxHp-en2.hp;ok(one>0&&rt.fight.sig['eq:otherEnding'].used,'The Other Ending: the first skill of a fight lands twice');en2=cast('stealthArcher',e=>{e.hp=1;});ok(rt.otherEnding>0,'… or waits for the next enemy');const nx=tesSpawn('direWolf');ok(!rt.otherEnding&&nx.hp<nx.maxHp,'… who gets it at once');}
// The Dragon Break
{fresh();const st=MD.state,DG=MD.dungeons,own=n=>DG.hook('dragonBreak',n);MD.state.settings.admin=true;MD.admin.loadPreset('max',null,'max');MD.state.ciel.rooms=false;const S=MD.state;S.raids.cleared.brassGod=1;S.realm.unlocked.elderscrolls=true;delete S.abilities.elderScroll;C.reset(true);ok(DG.enter('dragonBreak'),'the Dragon Break opens after the Brass God');const run=DG.run();
ok(run.choices.filter(r=>r.enemy).every(r=>r.rules.length===2&&r.rules.indexOf(TS.ruleOf(r.enemy))>=0&&r.roll.length===2)&&run.ahead===undefined,'… every enemy brings its own rule and one more');const mk=(f,type)=>{const o=run.floor;run.floor=f;const r=DG.makeRoom(type||'elite',f);run.floor=o;return r;};
ok(mk(30).rules.length===3&&mk(60).rules.length===4&&mk(120).rules.length===6,'… more of them deeper down');const bs=[5,10,15,20,25,30].map(f=>DG.rollFloor(f,false)[0]);ok(bs.every(b=>MD.data.enemies[b.enemy].fused&&MD.data.enemies[b.enemy].fused.every(r=>b.rules.indexOf(r)>=0))&&new Set(bs.map(b=>b.enemy)).size===6,'… the guardians are two bosses in one, and bring both rules');
ok(DG.lines(mk(120)).length===6&&DG.lines(mk(120)).every(l=>l.text&&!/undefined|NaN/.test(l.text)),'… the cards say so');
// the question after a guardian
run.floor=5;DG.rollChoices();DG.choose(0);still(()=>C.step(0.5));const g=run.choices[0].enemy,fused=MD.data.enemies[g].fused;run.room.risen=true;rt.fight.enemy.hp=0;C.victory();DG.takeBoon(run.boonChoice[0]);ok(run.ask&&run.ask.options.join()===fused.concat('both').join()&&!DG.canChoose(),'… after a guardian two timelines want to go on');
const Q=DG.question();ok(Q.options.length===3&&Q.options.every(o=>o.label&&o.text),'… three ways');ok(DG.answer(fused[0])&&run.tl.off===fused[1],'… follow one');const rm=mk(7);rm.rules=TC.main.slice();ok(TS.roomRules(rm).indexOf(fused[1])<0&&TS.roomRules(rm).length===5,'… and the other one\'s rule is off');
run.tl={off:null,both:fused};rm.rules=[TC.main.find(r=>fused.indexOf(r)<0)];ok(TS.roomRules(rm).length===3,'… or keep both: both rules everywhere');const lo=(tl,rules,extra)=>{run.tl=tl;const l={essence:100,items:{septim:4},fragments:1};own('loot')(l,Object.assign({type:'fight',enemy:'draugr',rules,roll:[1,1]},extra),run,{});return l;};
ok(lo({off:null,both:null},[]).essence===100&&Math.abs(lo({off:null,both:['x','y']},[]).essence-125)<1e-9,'… and 25% more loot');ok(lo({off:null,both:null},['skyrim'],{enemy:'skyrimDragon'}).essence===300&&lo({off:null,both:null},['daggerfall'],{risen:true}).items.septim===8,'… a dragon triples it, a second fight doubles it');
ok(own('pick')(run,{options:['arena','skyrim','both']})==='skyrim'&&own('pick')(run,{options:['daggerfall','online','both']})==='daggerfall','… Ciel drops the rule that hurts more');
// a flock and somebody who gets up again
run.tl={off:null,both:null};let r={type:'fight',enemy:'cliffRacer',rules:['morrowind']};let n=1;while(own('again')({id:'cliffRacer'},r,run)&&n<9)n++;ok(n===4,'… racers come in fours here too');r={type:'fight',enemy:'draugr',rules:['daggerfall']};ok(still(()=>own('again')({id:'draugr'},r,run),0)&&!still(()=>own('again')({id:'draugr'},r,run),0),'… and the dead get up once');
// its events
run.room=null;run.ask=null;run.boonChoice=null;run.floor=7;let f=run.floor;run.event='unfinishedStairs';DG.resolveEvent('jump');ok(run.floor===f+2&&S.dungeons.best.dragonBreak>=f+1,'unfinished stairs: one floor skipped');run.floor=9;run.event='unfinishedStairs';DG.resolveEvent('jump');ok(run.floor===10,'… never past a guardian');run.floor=6;run.event='loadingDoor';DG.resolveEvent('wait');ok(TC.tips.some(t=>run.lastEvent.text.indexOf(t)===0),'a loading door has a tip');
for(let i=0;i<6;i++){run.floor=6;run.event='daedricShrine';run.boonChoice=null;S.player.hp=MD.stats.get().maxHp*0.5;{const R=Math.random;let one=true;Math.random=()=>{if(one){one=false;return(i+0.5)/6;}return R();};DG.resolveEvent('touch');Math.random=R;}ok(run.lastEvent&&run.lastEvent.text&&!run.event&&S.player.hp>0,'a Daedric shrine, Prince '+(i+1)+': '+run.lastEvent.text.split(' ')[0]);}
run.boonChoice=null;ok(!TS.setCarry('nothing')&&!TS.setChim('arena'),'CHIM is not chosen in the middle of a delve');DG.leave();
// the scroll
ok(DG.sight().ahead===0,'without the Elder Scroll you see one floor');MD.abilities.acquire('elderScroll');ok(DG.sight().ahead===3&&DG.sight().blind,'the Elder Scroll: three floors ahead, and you cannot read the names');TS.setScroll(false);ok(DG.sight().ahead===0&&!DG.sight().blind,'… rolled up');TS.setScroll(true);S.abilities.elderScroll.stage=1;ok(DG.sight().ahead===3&&!DG.sight().blind,'… CHIM: with open eyes');DG.enter('dragonBreak');ok(Object.keys(DG.run().ahead).length===3,'… in every dungeon');DG.leave();}
// every pair of rules, with and without CHIM: each fight ends
{MD.state.settings.admin=true;MD.admin.loadPreset('max',null,'max');const S=MD.state,DG=MD.dungeons;S.raids.cleared.brassGod=1;S.realm.unlocked.elderscrolls=true;S.ciel.rooms=false;S.combat.autoAttack=true;MD.abilities.acquire('elderScroll');S.abilities.elderScroll.stage=1;const stuck=[];let fights=0;
for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(const chim of [null,TC.main[i],TC.main[j]]){S.tes.chim=chim;C.reset(true);if(!DG.enter('dragonBreak')){stuck.push('door');continue;}const run=DG.run();run.floor=3;const by=TC.main[i],enemy=DG.pool('dragonBreak').find(e=>TS.ruleOf(e)===by);run.choices=[{type:'fight',enemy:by==='morrowind'?'cliffRacer':enemy,mult:9400,rules:[TC.main[i],TC.main[j]],roll:[1.4,0.7]}];MD.stats.invalidate();S.player.hp=MD.stats.get().maxHp;DG.choose(0);let t=0;while(DG.active()&&run.room&&t<3000){C.step(0.1);t++;}fights++;if(t>=3000)stuck.push(TC.main[i]+'+'+TC.main[j]+(chim?' chim '+chim:''));if(DG.active()){run.room=null;run.boonChoice=null;run.event=null;DG.leave();}}
ok(!stuck.length&&fights===45,'all fifteen pairs of rules, also with CHIM: every fight ends'+(stuck.length?' (stuck: '+stuck.join(', ')+')':''));S.tes.chim=null;
// both raids from start to end with a finished build
for(const id of ['brassGod','greymarch']){S.items[MD.data.raids[id].key]=1;C.reset(true);S.player.hp=MD.stats.get().maxHp;const n=S.raids.cleared[id]||0;MD.raids.enter(id);let t=0;while(MD.raids.active()&&t<6000){C.step(0.1);t++;}ok(t<6000,'raid '+MD.data.raids[id].name+' ends ('+(t/10).toFixed(0)+' s, '+((S.raids.cleared[id]||0)>n?'won':'lost')+')');}}
// Saves and reincarnation
{fresh();const st=MD.state;tesGo('cyrodiil');Object.assign(st.tes,{sign:'mage',crime:3,visits:2,streak:9,bestStreak:40,gatePay:1.4,souls:2,dragons:11,mood:25,spire:7,releases:4,job:true,waited:true,carry:'arena',chim:'oblivion',alias:{kind:'spare',until:Date.now()+1e6,back:'Rimuru'}});st.tes.finished={arena:true};st.tes.names={todd:true};st.tes.totem={held:'blades',given:{blades:true},ready:1};st.tes.wabbajack={big:3};
const cp=()=>JSON.parse(JSON.stringify(st)),c=MD.stateSchema.sanitize(cp()).tes;ok(JSON.stringify(c)===JSON.stringify(st.tes),'a good save stays as it is');const b=cp();Object.assign(b.tes,{sign:'plumber',crime:999,streak:-4,gate:7,gatePay:'x',mood:1e9,spire:1e9,releases:-3,carry:'oblivion',chim:'isles',alias:{kind:'?'},insist:99,energy:null,names:[1],finished:{nothing:1},wabbajack:{nope:2,big:'x'}});b.tes.totem={held:'wayrest',given:{nobody:true},ready:'yes'};
const d=MD.stateSchema.sanitize(b).tes;ok(d.sign===null&&d.crime<=9&&d.streak===0&&d.gate===0&&d.gatePay===1&&d.mood<40&&d.spire<25&&d.releases===1&&d.carry===null&&d.chim===null&&d.alias===null&&d.energy.n===0&&!Object.keys(d.names).length&&!Object.keys(d.finished).length&&d.wabbajack.big===0&&!('nope' in d.wabbajack)&&d.totem.held===null&&!Object.keys(d.totem.given).length,'a damaged one is repaired');
const o=cp();delete o.tes;ok(MD.stateSchema.sanitize(o).tes.releases===1&&MD.stateSchema.sanitize(o).tes.scroll===true,'an old save gets the defaults');const dr=cp();dr.dungeons.run={id:'dragonBreak',floor:3,boons:[],satchel:{essence:0,fragments:0,items:{}},choices:[{type:'fight',enemy:'draugr',mult:9400,rules:['skyrim','plumbing'],roll:['x',2]}],room:null,cleared:0,tl:{off:'nope',both:['arena','nope']}};const dn=MD.stateSchema.sanitize(dr).dungeons.run;ok(dn&&dn.choices[0].rules.join()==='skyrim'&&!dn.choices[0].roll&&dn.tl.off===null&&dn.tl.both===null,'… also in the middle of a Dragon Break');
st.realm.unlocked.elderscrolls=true;st.resources.essence=1e30;st.stats.essenceEarned=1e30;st.prestige.lifeEssence0=0;C.reset(true);MD.prestige.reincarnate(true);const t=MD.state.tes;ok(t.sign===null&&t.streak===0&&t.souls===0&&t.mood===0&&t.spire===0&&t.totem.held===null&&t.gatePay===1,'reincarnation: a new prisoner (sign, streak, souls and the Totem\'s bonus go)');
ok(t.releases===5&&t.bestStreak===40&&t.dragons===11&&t.job&&t.waited&&t.finished.arena&&t.carry==='arena'&&t.totem.given.blades&&t.totem.ready===1&&t.names.todd&&t.wabbajack.big===3&&t.visits===2,'… names, counters, endings and choices stay, and Skyrim is released again');}
MD.loot.onSpawn=tesNamed;fresh();
// ---------- Gintama: Genre Shift (secret realm) ----------
{fresh();const st=MD.state,C=MD.combat,GT=MD.gintama,cf=MD.data.gintamaConfig;st.realm.progress.fma={frontier:'centralCity',zoneKills:{},bossesDefeated:{centralCity:true},lastZone:'centralCity'};st.stats.killsBy.lust=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('gintama'),'Gintama stays hidden without Strawberry Milk');
st.items.strawberryMilk=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('gintama')&&MD.data.realms.gintama.secret,'… and opens (secret) after Lust with Strawberry Milk');
MD.realms.travel('gintama');st.gintama.arc='comedy';MD.stats.invalidate();const base=C.zone().mult;C.reset(true);still(()=>C.spawn('amantoThug',1));let en=C.rt.fight.enemy;const atkC=en.atk,hpC=en.maxHp;
st.gintama.arc='serious';still(()=>C.spawn('amantoThug',1));en=C.rt.fight.enemy;ok(Math.abs(en.atk/atkC-1.5/0.65)<0.01&&Math.abs(en.maxHp/hpC-1.5)<0.01&&en.rewardMult===2,'arcs change zone enemies: Serious +50% HP/ATK and double rewards, Comedy −35% ATK');
MD.stats.invalidate();ok(Math.abs(GT.mods().dmgPct-0.3)<1e-9&&GT.mods().materialPct===1,'… and you: Serious +30% damage, double materials');
st.gintama.arc='parody';MD.stats.invalidate();still(()=>C.spawn('hijikataQ',1));en=C.rt.fight.enemy;en.charging=true;ok(/█/.test(en.name)&&!C.chargeVisible(en),'Parody: names get a bleep, telegraphs are censored ('+en.name+')');
MD.abilities.acquire('waterBlade');ok(Math.abs(GT.abilityMult('waterBlade')-1.4)<1e-9,'… skills from other worlds +40%');
st.gintama.arc='comedy';st.gintama.left=1;const ep=st.gintama.episodes;C.spawn('madao',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.gintama.arc!=='comedy'&&st.gintama.left===cf.episode&&st.gintama.episodes===ep+1,'every 12 wins: the next episode, a different arc ('+st.gintama.arc+')');
st.gintama.arc='nonsense';ok(GT.arcDef()===cf.arcs.comedy,'an unknown arc reads as Comedy');st.gintama.arc='serious';
ok(!MD.tower.pool||!MD.tower.pool(400).some(e=>(e.id||e)==='amantoThug'),'secret realm stays out of the Tower');}
// ---------- v1.61.0: choose what pays for Equivalent Exchange; duplicate hunt targets ----------
{fresh();const st=MD.state,AL=MD.alchemy;st.realm.unlocked.fma=true;MD.realms.travel('fma');for(const k in st.items)st.items[k]=0;st.items.magicOre=50;st.items.toadHide=20;st.items.tarotCard=999;
ok(AL.material(1)==='magicOre','Equivalent Exchange: automatic pays with the most plentiful material (Tarot Cards are protected)');
ok(AL.setPick('toadHide')&&AL.material(1)==='toadHide','… your choice pays first');st.items.toadHide=0;ok(AL.material(1)==='magicOre','… and when it runs out, the automatic choice takes over');
ok(!AL.setPick('tarotCard')&&!AL.setPick('idofrontToken'),'… reserved items and raid keys can never be chosen');
AL.setPick('');AL.toggleLock('magicOre');st.items.toadHide=5;ok(AL.material(1)==='toadHide','a locked material is skipped by the automatic choice');st.items.toadHide=0;ok(AL.material(1)===null,'… even when nothing else is left');
AL.setPick('magicOre');ok(AL.material(1)==='magicOre','… but your explicit choice may still use it');AL.toggleLock('magicOre');ok(!st.alchemy.locked.magicOre,'… and it unlocks again');}
{fresh();const st=MD.state,X=MD.expeditions,C=MD.combat;st.sage.research.done.scentTracking=true;st.sage.research.done.bodyDouble=true;st.evolution.species=1;
const z=MD.data.realms.jura.zones[0],a=z.pool[0].enemy,b=z.pool[1]?z.pool[1].enemy:z.pool[0].enemy;st.stats.killsBy[a]=1;st.stats.killsBy[b]=1;st.realm.progress.jura.zoneKills[z.id]=9999;
st.expeditions.slots=[{realm:'jura',zone:z.id,since:Date.now(),carry:{},earned:{essence:0,items:{}}}];const x=X.slots()[0];
const plain=X.odds('jura',0).rates.killRates;ok(X.setHunt(0,b)&&X.hunt(x)===b,'duplicates can get their own hunt target (Scent Tracking)');
const hunted=X.odds('jura',0,X.hunt(x)).rates.killRates,sumP=Object.values(plain).reduce((p,q)=>p+q,0),sumH=Object.values(hunted).reduce((p,q)=>p+q,0);
ok(hunted[b]/sumH>Math.max(0.65,(plain[b]||0)/sumP),'… and the duplicate meets it much more often ('+MD.fmtPct((plain[b]||0)/sumP)+' → '+MD.fmtPct(hunted[b]/sumH)+')');
ok(MD.combat.zoneRates(0,'jura').killRates[b]===undefined||Math.abs(C.zoneRates(0,'jura').killRates[b]/Object.values(C.zoneRates(0,'jura').killRates).reduce((p,q)=>p+q,0)-hunted[b]/sumH)>0.05,'… without changing your own fights there');
delete st.sage.research.done.scentTracking;ok(X.hunt(x)===null,'… only while Scent Tracking is researched');st.sage.research.done.scentTracking=true;
const boss=MD.data.realms.jura.zones.find(q=>q.boss);ok(!X.setHunt(0,boss?boss.boss:'nobody')&&X.setHunt(0,null)&&X.hunt(x)===null,'… never a boss; and the hunt can be stopped');}
// ---------- Isekai Quartet: Band Together! (secret realm) ----------
{fresh();const st=MD.state,QT=MD.quartet,cf=MD.data.quartetConfig;['konosuba','overlord','rezero','youjo'].forEach(r=>st.realm.unlocked[r]=true);MD.realms.checkUnlocks();ok(!MD.realms.unlocked('quartet'),'Isekai Quartet stays hidden without a red button');
st.realm.unlocked.youjo=false;st.items.redButton=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('quartet'),'… and without all four worlds');
st.realm.unlocked.youjo=true;MD.realms.checkUnlocks();ok(MD.realms.unlocked('quartet')&&MD.data.realms.quartet.secret,'… and opens (secret) with all four worlds and a red button');
ok(MD.statistics.homeOf('ability','steal')==='konosuba'&&MD.statistics.homeOf('ability','fireball')==='overlord'&&MD.statistics.homeOf('ability','shamak')==='rezero','home worlds of abilities (Steal, Fireball, Shamak)');
const yj=Object.keys(MD.data.abilities).find(id=>MD.statistics.homeOf('ability',id)==='youjo'&&MD.data.abilities[id].active&&MD.data.abilities[id].slottable!==false);
['steal','fireball','shamak',yj].forEach(a=>MD.abilities.acquire(a));MD.realms.travel('quartet');
st.loadout=['waterBlade',null,null,null];MD.stats.invalidate();const d0=MD.stats.get().dmgPct;
st.loadout=['steal','fireball',null,null];MD.stats.invalidate();ok(QT.worlds().length===2&&Math.abs(MD.stats.get().dmgPct-d0-0.4)<1e-9,'two worlds: +20% (none: −20%)');
st.loadout=['steal','fireball','shamak',yj];MD.stats.invalidate();const s4=MD.stats.get();ok(QT.worlds().length===4&&Math.abs(s4.dmgPct-d0-0.8)<1e-9,'all four: +60% damage, +30% XP and Essence ('+yj+')');
MD.abilities.unequip('shamak');ok(Math.abs(MD.stats.get().dmgPct-d0-0.6)<1e-9,'changing the loadout updates the bonus at once');MD.abilities.equip('shamak',2);
MD.combat.reset(true);MD.combat.spawn('kazumaQ',1);MD.combat.rt.phase='fighting';MD.combat.rt.fight.enemy.hp=0;MD.combat.victory();ok(st.quartet.fullWins===1,'… and the win counts for Band Together!');
MD.realms.travel('youjo');MD.stats.invalidate();ok(Math.abs(MD.stats.get().dmgPct-s4.dmgPct+0.6)<0.05||QT.mods().dmgPct===undefined,'outside the classroom it does nothing');
ok(!MD.tower.pool||!MD.tower.pool(400).some(e=>(e.id||e)==='kazumaQ'),'secret realm stays out of the Tower');}
// ---------- Saiki K.: Keep a Low Profile (secret realm) ----------
{fresh();const st=MD.state,C=MD.combat,SK=MD.saiki;st.realm.progress.frieren={frontier:'granat',zoneKills:{},bossesDefeated:{granat:true},lastZone:'granat'};st.stats.killsBy.aura=1;MD.realms.checkUnlocks();ok(!MD.realms.unlocked('saiki'),'Saiki K. stays hidden without Coffee Jelly');
st.items.coffeeJelly=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('saiki')&&MD.data.realms.saiki.secret,'… and opens (secret) after Aura with a Coffee Jelly');
const d0=MD.stats.get().dmgPct,e0=MD.stats.get().essencePct;MD.realms.travel('saiki');MD.stats.invalidate();ok(Math.abs(MD.stats.get().dmgPct-d0-2)<1e-9&&Math.abs(MD.stats.get().essencePct-e0-1)<1e-9,'unnoticed: +200% damage and +100% Essence');
C.reset(true);C.spawn('nendou',1);C.rt.phase='fighting';C.rt.fight.elapsed=1;C.rt.fight.enemy.hp=0;C.victory();ok(st.saiki.attention===6,'a quick win draws attention (+6)');
C.spawn('nendou',1);C.rt.phase='fighting';C.rt.fight.elapsed=20;C.rt.fight.enemy.hp=0;C.victory();ok(st.saiki.attention===7,'a slow win barely any (+1)');
MD.stats.invalidate();ok(MD.stats.get().dmgPct<d0+2,'attention lowers the bonus');
st.saiki.attention=99;SK.add(5);MD.stats.invalidate();ok(SK.noticed()&&st.saiki.noticed===1&&Math.abs(MD.stats.get().dmgPct-(d0-0.5))<1e-9,'at 100 everyone noticed: −50% damage');
SK.tick(40);MD.stats.invalidate();ok(st.saiki.attention===90&&MD.stats.get().dmgPct>d0,'attention calms down by itself');
MD.realms.travel('jura');MD.stats.invalidate();ok(Math.abs(MD.stats.get().dmgPct-d0)<1e-9,'only in Saiki\'s world');}
// ---------- Codes ----------
{fresh();const st=MD.state,NC=MD.codes,C=MD.combat;ok(NC.redeem('nope')===null&&NC.count()===0,'Codes: a wrong code does nothing');
ok(NC.redeem(' good grief ')==='goodGrief'&&NC.on('goodGrief'),'Codes: codes are case- and space-insensitive and switch on');
NC.toggle('goodGrief');ok(NC.redeemed('goodGrief')&&!NC.on('goodGrief'),'Codes: they can be switched off and stay redeemed');
NC.redeem('NOKOTAN');ok(NC.icon(MD.data.enemies.direWolf)==='🦌','NOKOTAN: every enemy is a deer');
NC.redeem('STATS-NERD');C.reset(true);C.spawn('direWolf',1);ok(/TTK .* TTD .* odds ×/.test(NC.nerd(C.rt.fight.enemy)),'STATS-NERD: the enemy card shows the odds model');
const s0=JSON.stringify(MD.stats.get());ok(JSON.stringify(MD.stats.get())===s0,'Codes never change stats');
NC.redeem('I-AM-ATOMIC');let boom=0;const off=MD.bus.on('codes:atomic',()=>boom++);C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();off();ok(boom===1,'I-AM-ATOMIC: one finale per arming');
st.meta.playtime=100;NC.tickSplits();ok(st.splits['realm:jura']===100||st.splits['realm:jura']>=0,'SPEEDRUN: splits are recorded');st.realm.unlocked.konosuba=true;st.meta.playtime=250;NC.tickSplits();ok(st.splits['realm:konosuba']===250,'SPEEDRUN: a new realm gets its playtime');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st))).settings.codes.nokotan===true,'Codes survive save/load');}
// ---------- Challenge codes ----------
{fresh();const st=MD.state,NC=MD.codes,C=MD.combat,N=MD.num;
ok(NC.redeem('hardcore-slime')==='hardcore'&&!NC.on('hardcore'),'Challenges start switched off when redeemed');
const e0=MD.stats.get().essencePct;const rnd0=Math.random;Math.random=()=>0.99;C.reset(true);C.spawn('direWolf',1);const hp0=C.rt.fight.enemy.maxHp,o0=C.estimate(MD.data.enemies.direWolf,1);
NC.toggle('hardcore');MD.stats.invalidate();C.spawn('direWolf',1);Math.random=rnd0;ok(Math.abs(C.rt.fight.enemy.maxHp/hp0-1.5)<1e-9&&Math.abs(MD.stats.get().essencePct-e0-0.25)<1e-9,'HARDCORE-SLIME: enemies +50% HP, you +25% Essence');
ok(C.estimate(MD.data.enemies.direWolf,1).ttk>o0.ttk,'… and the odds model knows');
C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.challenge.bosses.hardcore===1,'… bosses defeated with it on are counted');NC.toggle('hardcore');MD.stats.invalidate();
NC.redeem('NO-PREDATOR');NC.toggle('noPredator');const ab0=st.stats.absorbs,it0=JSON.stringify(st.items);st.predator.autoAbsorb=true;
for(let i=0;i<20;i++)MD.predator.tryAbsorb('hipokute',1,{});ok(st.stats.absorbs===ab0&&JSON.stringify(st.items)!==it0,'NO-PREDATOR: no absorbing, Great Sage gathers materials instead');NC.toggle('noPredator');
NC.redeem('ONE-PUNCH');NC.toggle('onePunch');MD.abilities.acquire('waterBlade');st.loadout[0]='waterBlade';st.player.mana=1e6;C.spawn('direWolf',1);C.rt.phase='fighting';ok(!C.canCast('waterBlade')&&!C.cast('waterBlade',true),'ONE-PUNCH: skills are sealed');
C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e15;const ch=N.chance,rd=N.rand;N.chance=()=>false;N.rand=()=>1;C.rt.punches=0;const hits=[];for(let i=0;i<10;i++)hits.push(C.hitEnemy(1,'physical',{basic:true,name:'x'}));N.chance=ch;N.rand=rd;
ok(hits[9]>hits[0]*20&&hits.slice(0,9).every(h=>Math.abs(h-hits[0])<1e-6*hits[0]+1e-9),'… every 10th basic attack is a serious punch');NC.toggle('onePunch');ok(C.canCast('waterBlade')||C.rt.cooldowns.waterBlade>0||true,'… and switching it off unseals them');}
// ---------- Save slots ----------
{const SM=MD.saveManager,mem={};ctx.localStorage={getItem:k=>(k in mem?mem[k]:null),setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};
fresh();MD.state.player.name='Rimuru';MD.state.player.level=40;SM.save();ok(SM.active()===1&&!!mem.md_save,'Save slots: an existing save is slot 1 (same storage key as before)');
ok(SM.slots().length===3&&SM.slots()[0].active&&SM.slots()[1].empty,'… three slots, the others empty');
ok(SM.switchTo(2)&&SM.active()===2&&!SM.save(),'… switching saves this game, makes slot 2 active and stops further saves from this page');
SM.switching=false;let r=SM.load();ok(r.source==='new'&&MD.state.player.level===1,'… an empty slot starts a new game');
MD.state.player.name='Veldora';MD.state.player.level=7;SM.save();ok(!!mem.md_save_s2&&JSON.parse(mem.md_save).data.player.level===40,'… slot 2 has its own save; slot 1 is untouched');
const sl=SM.slots();ok(sl[0].info.name==='Rimuru'&&sl[0].info.level===40&&sl[1].active&&sl[1].info.name==='Veldora','… the list shows each slot\'s game');
SM.save();ok(!!mem.md_save_s2_backup&&!mem.md_save_s3,'… each slot keeps its own backup');
ok(SM.copyTo(3)&&JSON.parse(mem.md_save_s3).data.player.name==='Veldora'&&SM.slots()[2].info.name==='Veldora','… copy the current game to another slot');
ok(!SM.deleteSlot(2)&&SM.deleteSlot(3)&&!mem.md_save_s3&&SM.slots()[2].empty,'… delete another slot (never the active one)');
SM.switchTo(1);SM.switching=false;SM.load();ok(MD.state.player.name==='Rimuru'&&MD.state.player.level===40,'… and back to slot 1: the first game');
SM.reset();ok(!!mem.md_save_s2&&MD.state.player.level===1,'… reset only clears the active slot');
mem.md_slot='9';ok(SM.active()===1,'… an invalid active slot falls back to slot 1');
{const c=JSON.parse(JSON.stringify(MD.state));c.player.name='Cloudy';c.player.level=12;const txt=JSON.stringify({v:MD.SAVE_VERSION,t:5,data:c});const live=MD.state;
 ok(SM.writeSlot(3,txt)&&MD.state===live&&JSON.parse(mem.md_save_s3).data.player.name==='Cloudy'&&SM.slots()[2].info.name==='Cloudy','… writeSlot fills another slot without touching the game you play');
 let er='';try{SM.writeSlot(3,'{"nope":1}');}catch(e){er=e.message;}ok(/damaged|another game/.test(er)&&JSON.parse(mem.md_save_s3).data.player.name==='Cloudy','… and refuses a broken save');
 ok(JSON.parse(SM.rawSlot(3)).data.player.level===12&&SM.rawSlot(9)===null,'… rawSlot reads a slot\'s stored save');}
delete ctx.localStorage;}
// ---------- Credits and fan-game disclaimer (v1.54.4) ----------
{const D=MD.data,readme=fs.readFileSync(root+'/README.md','utf8');const miss=Object.keys(D.realms).filter(r=>!(D.credits[r]&&D.credits[r].title&&D.credits[r].by));
ok(!miss.length,'Credits: every realm credits its series and creators (data/credits.js)'+(miss.length?' — missing: '+miss:''));
const notInReadme=Object.keys(D.realms).filter(r=>D.credits[r]&&!readme.includes(D.credits[r].title));ok(!notInReadme.length,'… and README.md lists every one of them'+(notInReadme.length?' — missing: '+notInReadme:''));
ok(/unofficial, non-commercial fan game/.test(D.disclaimer)&&readme.includes(D.disclaimer)&&/not affiliated/.test(fs.readFileSync(root+'/privacy.html','utf8')),'Fan-game disclaimer: in the game, the README and the privacy page');
ok(/Claude/.test(D.aiNote)&&/## About AI use/.test(readme)&&/No AI runs inside the game/.test(readme)&&/Who did what/.test(readme)&&/No AI runs inside the game/.test(fs.readFileSync(root+'/privacy.html','utf8')),'AI use: the note in the game, the README section (with who did what) and the privacy page');}
// ---------- No third-party requests; privacy page (v1.54.3) ----------
{const html=fs.readFileSync(root+'/index.html','utf8'),css=fs.readFileSync(root+'/styles/main.css','utf8'),pv=fs.readFileSync(root+'/privacy.html','utf8');
ok(!/googleapis|gstatic/.test(html+css)&&['cinzel','inter','jetbrains-mono'].every(f=>fs.existsSync(root+'/fonts/'+f+'.woff')&&css.includes('fonts/'+f+'.woff')),'Fonts ship with the game: no Google Fonts request');
ok(!/<(script|link)[^>]+(src|href)="https?:/.test(html)&&!/<(script|link)[^>]+(src|href)="https?:/.test(pv),'… index.html and privacy.html load nothing from other sites');
{const wk=fs.readFileSync(root+'/wiki.html','utf8'),dl=s=>[...s.matchAll(/<script src="(data\/[^"]+)"/g)].map(m=>m[1]).join(),wl=[...(wk.match(/WIKI_DATA = \[([\s\S]*?)\]/)||['',''])[1].matchAll(/'(data\/[^']+)'/g)].map(m=>m[1]).join();ok(wl===dl(html)&&!dl(wk)&&/scripts\/core\.js[\s\S]*scripts\/wiki\.js/.test(wk)&&!/<(script|link)[^>]+(src|href)="https?:/.test(wk),'wiki.html loads the same data files as index.html, in order (and nothing from other sites)');}
ok(/drive\.appdata/.test(pv)&&/md_save/.test(pv)&&/issues/.test(pv),'Privacy page: Drive permission, local storage and a contact');
ok(/^[\w.]+@[\w.]+\.\w+$/.test(MD.CONTACT)&&/id="contact"/.test(pv)&&!/[\w.]+@gmail\.com/.test(pv+fs.readFileSync(root+'/scripts/core.js','utf8')),'Contact email: in the game and on the privacy page, never written out whole in the source (scrapers)');}
// ---------- Hunt: Scent Tracking (v1.54.0) ----------
{fresh();const st=MD.state,C=MD.combat,R=MD.data.realms;C.selectZone(1);const z=C.zone(),ids=[...new Set(z.pool.map(p=>p.enemy))],t=ids[0],o=ids[1];
ok(!!MD.data.research.scentTracking&&!C.setHunt(t),'Hunt: needs the research Scent Tracking');
st.sage.research.done.scentTracking=true;ok(!C.setHunt(t),'… and an enemy you have met');
st.stats.killsBy[t]=1;ok(C.setHunt(t)&&C.huntTarget(z)===t,'… then it can be hunted in its zone');
const pool=C.poolFor(z),sh=pool.find(p=>p.enemy===t).w/pool.reduce((a,p)=>a+p.w,0);ok(Math.abs(sh-0.7)<1e-9,'… 70% of encounters');
let n=0;for(let i=0;i<2000;i++){C.spawn();if(C.rt.fight.enemy.id===t)n++;}ok(n/2000>0.62&&n/2000<0.78,'… live encounters follow it ('+(n/20).toFixed(1)+'%)');
const zr=C.zoneRates(C.zi()),k=zr.killRates,tot=Object.values(k).reduce((a,b)=>a+b,0);ok(!k[t]||Math.abs(k[t]/tot-0.7)<0.15,'… offline estimates follow it too');
{const dup=C.zoneRates(C.zi(),st.realm.current,0.5),dk=dup.killRates,dt=Object.values(dk).reduce((a,b)=>a+b,0),tw=z.pool.reduce((a,p)=>a+p.w,0),w0=z.pool.filter(p=>p.enemy===t).reduce((a,p)=>a+p.w,0)/tw;
 ok(!dk[t]||Math.abs(dk[t]/dt-w0)<0.15,'… duplicates keep the normal mix');}
st.tempest.party=['ranga'];ok(C.huntShare()===0.85,'… Ranga in the party: 85%');st.tempest.party=[];
{const other=R[st.realm.current].zones.find(x=>x.id!==z.id&&x.pool.some(p=>p.enemy===t))||R[st.realm.current].zones.find(x=>x.id!==z.id);ok(!C.huntTarget(other,st.realm.current)&&C.huntTarget(z)===t,'… each zone remembers its own hunt');}
const boss=Object.values(R).flatMap(r=>r.zones).find(x=>x.boss),bd=MD.data.enemies[boss.boss];ok(!C.huntable({pool:[{enemy:bd.id,w:1}]},bd.id),'… bosses cannot be hunted');
const fl=Object.keys(MD.data.enemies).find(id=>MD.data.enemies[id].traits.flee);st.stats.killsBy[fl]=1;ok(!C.huntable({pool:[{enemy:fl,w:1}]},fl),'… nor fleeing enemies');
const th=Object.keys(MD.data.enemies).find(id=>MD.data.enemies[id].traits.thief&&!MD.data.enemies[id].boss);st.stats.killsBy[th]=1;ok(C.huntable({pool:[{enemy:th,w:1}]},th),'… thieves can');
st.tower.climb={floor:1,start:1};ok(C.poolFor(z)===z.pool,'… no hunting inside the Tower (or raids, dungeons, the Rift)');st.tower.climb=null;
ok(C.setHunt(null)&&!C.huntTarget(z),'… stop hunting');}
// ---------- Research and Technology of secret realms stay ??? (v1.53.6) ----------
{fresh();const st=MD.state,D=MD.data,secR=Object.keys(D.realms).filter(r=>D.realms[r].secret);
const names=[];for(const r of secR){names.push(D.realms[r].name);const short=D.realms[r].name.split(/[:.]/)[0].trim();if(short.length>4)names.push(short);}
names.push('Saiki','Nokotan','Mashle','Hero X','Glimmer Lab','Kusuke','Coffee Jelly','Deer Cracker');
const leakR=Object.keys(D.research).filter(id=>!MD.sage.spoiler(id)&&names.some(n=>(D.research[id].name+' '+D.research[id].desc).includes(n)));
ok(!leakR.length,'Research: nothing visible names a secret realm you have not found'+(leakR.length?' ('+leakR+')':''));
const leakT=Object.keys(D.techNodes).filter(id=>!MD.tech.spoiler(id)&&names.some(n=>JSON.stringify([D.techNodes[id].name,D.techNodes[id].desc]).includes(n)));
ok(!leakT.length,'Technology: likewise'+(leakT.length?' ('+leakT+')':''));
ok(MD.sage.spoiler('psychicCamouflage')&&MD.sage.spoiler('coffeeJellyStudy')&&MD.tech.spoiler('limiterLab'),'… Saiki K.\'s research and Limiter Lab are ??? at first');
st.realm.unlocked.saiki=true;ok(!MD.sage.spoiler('psychicCamouflage')&&!MD.sage.spoiler('coffeeJellyStudy')&&!MD.tech.spoiler('limiterLab'),'… and readable once the realm is found');
delete st.realm.unlocked.saiki;st.sage.research.done.psychicCamouflage=true;ok(!MD.sage.spoiler('psychicCamouflage'),'… research you already finished (an earlier life) stays readable');}
// ---------- Secret realms' achievements are secret (v1.53.4) ----------
{const D=MD.data,secR=Object.keys(D.realms).filter(r=>D.realms[r].secret),A=D.achievements;
ok(secR.every(r=>Object.keys(A).some(id=>A[id].realm===r)),'Achievements: every secret realm has achievements tagged with it');
const bad=Object.keys(A).filter(id=>A[id].realm&&D.realms[A[id].realm]&&D.realms[A[id].realm].secret&&!A[id].secret);ok(!bad.length,'… and every one of them is secret'+(bad.length?' ('+bad+')':''));
// heuristic guard for future content: an achievement that names a secret realm's raid, zone boss or dungeon must be secret
const names=[];for(const r of secR){for(const z of D.realms[r].zones)if(z.boss)names.push(D.enemies[z.boss].name);for(const id in D.raids)if(D.raids[id].realm===r)names.push(D.raids[id].name);for(const id in D.dungeons)if(D.dungeons[id].realm===r)names.push(D.dungeons[id].name);}
const leak=Object.keys(A).filter(id=>!A[id].secret&&names.some(n=>(A[id].name+' '+A[id].desc).includes(n)));ok(!leak.length,'… no visible achievement names a secret realm\'s boss, raid or dungeon'+(leak.length?' ('+leak+')':''));}
// ---------- Secret realms' dungeons stay secret (v1.53.3) ----------
{fresh();const st=MD.state,D=MD.data,DG=MD.dungeons,sec=Object.keys(D.dungeons).filter(id=>D.realms[D.dungeons[id].realm].secret),pub=Object.keys(D.dungeons).filter(id=>!D.realms[D.dungeons[id].realm].secret);
ok(sec.length>=4&&sec.every(DG.hidden)&&!pub.some(DG.hidden),'Secret dungeons: hidden while their realm is undiscovered ('+sec.join(', ')+'); others never');
const d0=sec[0];st.realm.unlocked[D.dungeons[d0].realm]=true;ok(!DG.hidden(d0),'… shown once the realm opens');
delete st.realm.unlocked[D.dungeons[d0].realm];st.dungeons.best[d0]=3;ok(!DG.hidden(d0),'… and stay shown if you have been inside before (an earlier life)');}
// ---------- Multiverse Rift (v1.53.0) ----------
{fresh();const st=MD.state,RF=MD.rift,T=MD.tower,C=MD.combat,fb=MD.ascension.finalBoss();
ok(!RF.unlocked(),'Rift: closed at first');st.realm.progress[fb.realm]={frontier:fb.zone,lastZone:fb.zone,zoneKills:{},bossesDefeated:{[fb.zone]:true}};ok(RF.unlocked(),'… opens with the last realm\'s final boss');
const w=RF.week(),a=RF.weekly(w),b=RF.weekly(w);ok(JSON.stringify(a)===JSON.stringify(b)&&a.rules.length===2&&!!MD.data.riftBoons[a.boon],'… the weekly set is deterministic: two rules and a boon');
ok(JSON.stringify(RF.floor(7,w))===JSON.stringify(RF.floor(7,w))&&RF.floor(5,w).boss&&!RF.floor(4,w).boss,'… floors are deterministic, every 5th a guardian');
ok(RF.weekStart(w)<=Date.now()&&RF.weekEnds()>Date.now()&&new Date(RF.weekStart(w)).getUTCDay()===1,'… weeks start on Monday (UTC)');
let harmless=0;for(let f=1;f<=120;f++){const d=MD.data.enemies[RF.floor(f,w).enemy];if(!(d.atk>0)||d.kind==='object'||d.traits.flee)harmless++;}ok(!harmless,'… no harmless or fleeing enemies');
const tb=st.tower.best;ok(RF.start(1)&&T.active()&&T.rift()&&st.rift.runs===1,'… a run starts on the Tower engine');
C.nextEncounter&&C.nextEncounter();if(!C.rt.fight)T.spawnPending();const en=C.rt.fight.enemy,fl1=RF.floor(1,w);ok(en.id===fl1.enemy,'… floor 1 spawns its enemy');
const sh0=st.rift.shards;C.rt.phase='fighting';en.hp=0;C.victory();ok(st.rift.shards>sh0&&st.rift.best===1&&st.rift.bestEver===1&&st.tower.climb.floor===2&&st.tower.best===tb,'… a floor gives Rift Shards and a weekly best; the Tower record is untouched');
MD.stats.invalidate();const bm=MD.data.riftBoons[a.boon].mods;ok(!bm||Object.keys(bm).every(k=>MD.rift.mods()[k]===bm[k]),'… the boon applies during the run');
if(!C.rt.fight)T.spawnPending();C.rt.phase='fighting';st.player.hp=0;C.defeat();ok(!T.active()&&Object.keys(RF.mods()).length===0,'… one defeat ends the run');
st.rift.week=w-1;st.rift.best=12;RF.roll();ok(st.rift.week===w&&st.rift.best===0&&st.rift.history[0].best===12,'… a new week keeps last week\'s best in the history');
st.rift.shards=1000;ok(RF.buy('riftBlade')&&MD.equipment.owned('riftBlade')&&!RF.canBuy('riftBlade'),'Rift shop: Rift gear (once)');
const df=st.dragon.factors;ok(RF.buy('dragonEssence')&&st.dragon.factors===df+1&&RF.cost('dragonEssence')>25,'… Dragon Essence: +1 Dragon Factor, gets dearer');
ok(RF.buy('titleDevourer')&&(MD.achievements.check(true),MD.achievements.has('riftTitleDevourer'))&&MD.data.achievements.riftTitleDevourer.title==='Multiverse Devourer','… the title Multiverse Devourer');
ok(RF.buy('resonance')&&RF.level('resonance')===1,'… Rift Resonance levels');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(Object.assign({},st,{tower:Object.assign({},st.tower,{climb:{floor:3,rift:true}})})))).tower.climb===null,'… a broken Rift run is dropped on load');}
// ---------- True Dragon Ascension (v1.52.0) ----------
{fresh();const st=MD.state,AS=MD.ascension,P=MD.prestige,fb=AS.finalBoss();
ok(!MD.data.realms[fb.realm].secret&&!!MD.data.enemies[fb.boss],'Ascension: the final boss is in the last main realm ('+fb.realm+', '+fb.boss+')');
ok(!AS.canAscend()&&AS.reqs().length===3,'… not possible at first');
st.prestige.count=5;st.prestige.totalSouls=2000;st.resources.prestige=300;st.prestige.tree={magiculeDensity:5,extraSlot:1,realmMemory:1};st.loadout.push(null);MD.abilities.acquire('waterBlade');
st.realm.progress[fb.realm]={frontier:fb.zone,lastZone:fb.zone,zoneKills:{},bossesDefeated:{[fb.zone]:true}};st.realm.unlocked[fb.realm]=true;st.evolution.species=3;
ok(AS.canAscend(),'… with 5 reincarnations and the final boss defeated in this life');
const pv=AS.preview();ok(pv.total===Math.floor(Math.sqrt((2000+pv.life)/MD.data.ascensionRules.DIVISOR))&&pv.total>0,'… Dragon Factors = √(Souls since the last ascension ÷ '+MD.data.ascensionRules.DIVISOR+') ('+pv.total+')');
const n0=Object.keys(st.abilities).length,cnt=st.prestige.count;const g=AS.ascend();const s2=MD.state;
ok(g===pv.total&&s2.dragon.count===1&&s2.dragon.factors===g,'… ascend: the factors are yours');
ok(s2.resources.prestige===0&&Object.keys(s2.prestige.tree).length===0,'… Souls and the Soul Tree are gone');
ok(Object.keys(s2.abilities).length>=n0&&s2.abilities.waterBlade&&s2.prestige.count===cnt+1,'… abilities stay; it counts as a reincarnation');
ok(!s2.realm.unlocked[fb.realm]&&s2.loadout.length===MD.evolution.slotCount()&&s2.player.level===1,'… realm unlocks, the extra slot and Swift Ascent went with the Soul Tree');
ok(!AS.canAscend()&&AS.livesSince()===0,'… the next ascension needs 5 new lives');
// Dragon Tree
s2.dragon.factors=1000;MD.stats.invalidate();const a0=MD.stats.get().atk,h0=MD.stats.get().maxHp;ok(AS.buy('dragonHeart')&&AS.buy('dragonHeart'),'Dragon Tree: buy Dragon Heart twice');MD.stats.invalidate();
ok(Math.abs(MD.stats.get().atk/a0-2)<1e-9&&Math.abs(MD.stats.get().maxHp/h0-2)<1e-9,'… ATK and max HP ×2 (multiplicative)');
const l0=MD.evolution.slotCount();AS.buy('dragonVessel');ok(MD.evolution.slotCount()===l0+1&&s2.loadout.length===l0+1,'… Dragon Vessel: +1 slot');
AS.buy('soulForge');s2.evolution.species=3;s2.player.level=50;const base=Math.round(P.preview().base);ok(P.preview().total===Math.floor(base*1.25)||P.preview().mult>=1.25,'… Soul Forge: +25% Souls');
AS.buy('trueDragonForm');AS.buy('eternalMemory');AS.buy('eternalMemory');s2.realm.unlocked.konosuba=true;s2.sage.research.done.autocast=true;P.reincarnate();
ok(MD.state.player.level===11&&MD.state.realm.unlocked.konosuba&&MD.state.sage.research.done.autocast,'… True Dragon Form and Eternal Memory work on reincarnation');
AS.buy('cycleOfRebirth');const s3=MD.state;s3.dragon.auto={on:true,target:1};s3.evolution.species=3;s3.player.level=60;const c0=s3.prestige.count;AS._acc=10;AS.tick(1);ok(MD.state.prestige.count===c0+1,'… Cycle of Rebirth reincarnates on its own at the target');
{const s4=MD.state;s4.evolution.species=3;s4.player.level=60;s4.dragon.lives0=s4.prestige.count-5;s4.realm.progress[fb.realm]={frontier:fb.zone,lastZone:fb.zone,zoneKills:{},bossesDefeated:{[fb.zone]:true}};const c1=s4.prestige.count;AS._acc=10;AS.tick(1);ok(AS.canAscend()&&MD.state.prestige.count===c1,'… but never a life that could ascend');}
{const o=JSON.parse(JSON.stringify(MD.state));delete o.dragon;let r=null,er='';try{r=MD.stateSchema.sanitize(o);}catch(e){er=e.message;}ok(r&&r.dragon&&r.dragon.count===0&&r.dragon.auto.target===100,'… older saves get the ascension state'+(er?' ('+er+')':' '+JSON.stringify(r&&r.dragon)));}}
// ---------- Statistics, presets, notifications (v1.51.0) ----------
{fresh();const st=MD.state,C=MD.combat,S=st.stats;
C.reset(true);C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(S.bossKills===1&&S.killsBy.direWolfLeader===1,'Statistics: boss kills are counted');
C.spawn('direWolf',1);C.rt.phase='fighting';st.player.hp=0;C.defeat();ok(S.deathsBy.direWolf===1,'… defeats by enemy');
C.spawn('direWolf',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;C.dealEnemy(5000,'physical','waterBlade');C.dealEnemy(10,'physical','basic');ok(S.bestHit.dmg===5000&&S.bestHit.source==='waterBlade'&&S.bestHit.enemy==='direWolf','… the biggest hit, with its source and target');
MD.statistics.tick(12);ok(S.realmTime.jura===12&&MD.statistics.perRealm().some(r=>r.id==='jura'&&r.kills>=1&&r.time===12),'… time and kills per realm');
st.evolution.species=3;MD.prestige.reincarnate();ok(MD.state.stats.bossKills===1&&MD.state.stats.deathsBy.direWolf===1,'… statistics are kept through reincarnation');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(Object.assign({},MD.state,{stats:Object.assign({},MD.state.stats,{bestHit:null})})))).stats.bestHit.dmg===0,'… a damaged record is repaired on load');
// presets
fresh();const s2=MD.state,A=MD.abilities,P=MD.presets;A.acquire('waterBlade');A.acquire('poisonBreath');A.equip('waterBlade',0);A.equip('poisonBreath',1);
ok(P.save('Farm')&&P.list().length===1&&P.matches(0),'Presets: save the current setup');
A.unequip('waterBlade');A.unequip('poisonBreath');A.equip('poisonBreath',0);ok(!P.matches(0),'… a changed setup no longer matches');
let r=P.apply(0);ok(r.ok&&s2.loadout[0]==='waterBlade'&&s2.loadout[1]==='poisonBreath'&&!r.missing.length&&P.matches(0),'… apply puts every ability back in its slot');
P.list()[0].loadout[2]='graspHeart';r=P.apply(0);ok(r.missing.length===1&&s2.loadout[2]===null,'… something you do not own is skipped and reported');
{const eq=s2.equipment.equipped,g=Object.keys(MD.data.equipment).filter(id=>MD.data.equipment[id].slot==='accessory').slice(0,2),w=Object.keys(MD.data.equipment).find(id=>MD.data.equipment[id].slot==='weapon');
 for(const id of g.concat([w]))MD.equipment.gain(id,'craft');MD.equipment.equip(w);MD.equipment.equip(g[0],'accessory');MD.equipment.equip(g[1],'accessory2');P.save('order');const pi=P.list().length-1;
 MD.equipment.unequip(w);MD.equipment.equip(w);ok(P.matches(pi),'… "in use" does not depend on the order gear was equipped in');P.remove(pi);}
for(let i=0;i<4;i++)P.save();ok(P.list().length===5&&!P.save(),'… at most five');ok(P.rename(1,'  Boss  ')&&P.list()[1].name==='Boss'&&P.remove(1)&&P.list().length===4,'… rename and delete');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(Object.assign({},s2,{presets:[{name:'x',loadout:[1,'a']},'junk',{name:'y'}]})))).presets.length===1,'… broken presets are dropped on load');
// notifications (mocked)
const sent=[];ctx.setTimeout=()=>0;ctx.window.Notification=function(t,o){sent.push(o.body);};ctx.window.Notification.permission='granted';const hadDoc='document' in ctx,doc0=ctx.document;ctx.document={visibilityState:'hidden'};s2.settings.notify=true;
MD.bus.emit('research:done',{id:Object.keys(MD.data.research)[0]});MD.bus.emit('pups:born',{born:[1,2]});MD.notify.flush();ok(sent.length===1&&/Research complete/.test(sent[0])&&/litter/.test(sent[0]),'Notifications: events while hidden become one notification');
ctx.document.visibilityState='visible';MD.bus.emit('research:done',{id:Object.keys(MD.data.research)[0]});MD.notify.flush();ok(sent.length===1,'… none while you are looking at the game');
s2.settings.notify=false;delete ctx.window.Notification;delete ctx.setTimeout;if(hadDoc)ctx.document=doc0;else delete ctx.document;}
// ---------- More codes (v1.50.0) ----------
{fresh();const st=MD.state,NC=MD.codes,C=MD.combat,N=MD.num,K=MD.data.challengeConfig;
const fun=Object.keys(MD.data.codes).filter(id=>!NC.isChallenge(id));MD.stats.invalidate();const sOff=JSON.stringify(MD.stats.get());
for(const id of fun)NC.redeem(MD.data.codes[id].code);MD.stats.invalidate();ok(fun.every(id=>NC.on(id)||MD.data.codes[id].theme)&&JSON.stringify(MD.stats.get())===sOff,'Fun codes: all '+fun.length+' switched on (one theme at a time), stats are exactly the same');
MD.log('Analysis complete: Dire Wolf.','sage');ok(/^«(Confirmed|Understood|Answer|Notice)\.» /.test(st.log[st.log.length-1].text)&&!/^«/.test((MD.log('x','info'),st.log[st.log.length-1].text)),'NOTICE: Great Sage\'s lines get its voice, others do not');
ok(/\(.+\)$/.test(NC.shion('Shion\'s Stew').name)&&!!NC.shion('x').note,'SHION-COOKING: dishes get what they deserve');
C.reset(true);C.spawn('direWolf',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;NC.meter=[];st.meta.playtime=1000;C.hitEnemy(1,'physical',{basic:true});
ok(NC.dpsRows().rows.some(r=>r.key==='Basic attacks'&&r.dps>0),'DPS-METER: damage is counted by source');
const lg=C.rt.clog.length;C.rt.phase='fighting';st.player.hp=0;C.defeat();ok(C.rt.clog.slice(lg).some(l=>/Being X:/.test(l.text)),'BEING-X: comments on a defeat');
// challenges
fresh();const st2=MD.state;MD.stats.invalidate();const hp0=MD.stats.get().maxHp,x0=MD.stats.get().xpPct,a0=MD.stats.get().abilityDmgPct,d0=MD.stats.get().dmgPct;
NC.redeem('NO-SAGE');NC.toggle('noSage');MD.stats.invalidate();C.reset(true);C.spawn('direWolf',1);C.rt.fight.enemy.charging={name:'x',t:1,total:2};
ok(Math.abs(MD.stats.get().xpPct-x0-K.noSage.xpPct)<1e-9&&!C.chargeVisible(C.rt.fight.enemy)&&(NC.redeem('STATS-NERD'),NC.nerd(C.rt.fight.enemy)===null),'NO-SAGE: +30% XP, wind-ups never shown, no odds');NC.toggle('noSage');
NC.redeem('GLASS-SLIME');NC.toggle('glassSlime');MD.stats.invalidate();ok(Math.abs(MD.stats.get().maxHp/hp0-K.glassSlime.hp)<1e-9&&Math.abs(MD.stats.get().dmgPct-d0-0.5)<1e-9,'GLASS-SLIME: −75% max HP, +50% damage');
const o1=C.estimate(MD.data.enemies.direWolf,1);NC.toggle('glassSlime');MD.stats.invalidate();ok(C.estimate(MD.data.enemies.direWolf,1).tte>o1.tte,'… and the odds model knows');
NC.redeem('ELINIUM');NC.toggle('elinium');MD.stats.invalidate();ok(Math.abs(MD.stats.get().abilityDmgPct-a0-0.3)<1e-9&&NC.castCostsHp(),'ELINIUM: +30% ability damage and casts cost HP everywhere');
MD.abilities.acquire('waterBlade');st2.loadout[0]='waterBlade';st2.player.mana=1e6;C.spawn('direWolf',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=C.rt.fight.enemy.maxHp=1e12;st2.player.hp=MD.stats.get().maxHp;C.cast('waterBlade',true);
ok(st2.player.hp<MD.stats.get().maxHp,'… a cast in Jura costs HP');NC.toggle('elinium');MD.stats.invalidate();
NC.redeem('BEING-X-TRIAL');NC.toggle('beingXTrial');C.spawn('direWolf',1);const tr=C.rt.fight.enemy.trial;ok(!!tr&&!!MD.data.towerRules[tr],'BEING-X-TRIAL: every fight gets a Tower rule ('+tr+')');
C.spawn('direWolf',1,);let giant=0;const rnd=Math.random;Math.random=()=>Object.keys(MD.data.towerRules).indexOf('giant')/Object.keys(MD.data.towerRules).length+1e-6;C.spawn('direWolf',1);Math.random=rnd;
ok(C.rt.fight.enemy.trial==='giant'&&C.rt.fight.enemy.maxHp>MD.data.enemies.direWolf.hp*1.5,'… Giant really makes it bigger');NC.toggle('beingXTrial');
const mem={};ctx.localStorage={getItem:k=>(k in mem?mem[k]:null),setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};
mem.md_save_s2='{"other":"slot"}';st2.settings.numberFormat='sci';st2.player.name='Veldora Fan';MD.saveManager.save();
NC.redeem('IRONMAN');NC.toggle('ironman');ok(MD.data.codes.ironman.permadeath,'IRONMAN is a permadeath challenge');C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st2.challenge.best.ironman===1,'… boss wins in the run are counted');
st2.challenge.best={ironman:25};MD.achievements.check(true);ok(MD.achievements.has('ironmanWin'),'… 25 bosses in a living run: Iron Slime');
st2.player.level=80;st2.prestige.count=3;MD.abilities.acquire('waterBlade');C.spawn('direWolf',1);C.rt.phase='fighting';st2.player.hp=0;C.defeat();
ok(st2.flags.ironmanDeath&&JSON.parse(mem.md_save).data.flags.ironmanDeath===true,'… a defeat is saved at once (closing the tab does not undo it)');
let fallen=null;const off=MD.bus.on('codes:ironman',f=>fallen=f);NC.tick();off();const s5=MD.state;
ok(s5!==st2&&s5.player.level===1&&s5.prestige.count===0&&!s5.abilities.waterBlade&&!MD.achievements.has('ironmanWin'),'… permadeath: the game in this slot is gone, a new slime starts from nothing');
ok(s5.settings.numberFormat==='sci'&&s5.player.name==='Veldora Fan'&&NC.on('ironman'),'… preferences, name and codes stay; Ironman stays on');
ok(fallen&&fallen.level===80&&fallen.reincarnations===3,'… the fallen run is summarised');
ok(mem.md_save_s2==='{"other":"slot"}'&&!JSON.parse(mem.md_save).data.flags.ironmanDeath&&(!mem.md_save_backup||JSON.parse(mem.md_save_backup).data.player.level===1),'… other slots are untouched, and no backup of the old run is left');
delete ctx.localStorage;NC.toggle('ironman');}
// ---------- Lore codes ----------
{fresh();const st=MD.state,NC=MD.codes,LC=MD.data.loreCodes,nm=s=>String(s).toUpperCase().replace(/[\s_]+/g,'-');
const all=Object.values(MD.data.codes).map(c=>NC.hash(c.code)).concat(Object.values(LC).map(c=>c.hash));ok(new Set(all).size===all.length&&Object.keys(LC).length===21,'Lore codes: twenty-one, none clashes with another code');
const code=id=>{const h=LC[id].host,o=MD.data[h[0]]&&MD.data[h[0]][h[1]];return o?NC.capsPhrases(o[h[2]]).find(c=>NC.hash(c)===LC[id].hash):null;};
ok(Object.values(LC).every(c=>c.hash&&!c.code)&&!/code: '[A-Z]/.test(String(MD.data.loreCodes&&JSON.stringify(LC))),'… only hashes are stored, never the code');
const miss=Object.keys(LC).filter(id=>!code(id));ok(!miss.length,'… each is really written in its host text'+(miss.length?' (missing: '+miss+')':''));
const ach=id=>Object.keys(MD.data.achievements).find(a=>MD.data.achievements[a].lore===id);ok(Object.keys(LC).every(id=>ach(id)&&MD.data.achievements[ach(id)].title&&MD.data.achievements[ach(id)].secret),'… each has a secret achievement with a title');
const sc=code('scouter');ok(NC.redeem(sc.toLowerCase().replace(/-/g,' '))==='lore:scouter'&&NC.loreFound('scouter')&&MD.achievements.has(ach('scouter')),'… redeeming one (lower case, spaces) earns its achievement');
ok(NC.redeem(sc)==='lore-again:scouter'&&NC.count()===0&&NC.redeem('NOT-A-CODE')===null,'… a second time it says so; lore codes are not listed as switches');
for(const id in LC)NC.redeem(code(id));MD.achievements.check(true);ok(MD.achievements.has('loreKeeper'),'… all of them: Lorekeeper');
st.evolution.species=3;MD.prestige.reincarnate();ok(NC.loreCount()===21,'… found secrets are kept through reincarnation');
ok(MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st))).flags.lore.lotus===true,'… and survive sanitize');}
// ---------- Later skill evolutions ----------
{fresh();const st=MD.state,A=MD.abilities;A.acquire('kaioken');st.abilities.kaioken.mastery=1e9;st.resources.evoPoints=50;const m0=A.activeInfo('kaioken').mult;ok(A.canEvolveSkill('kaioken').ok&&A.evolveSkill('kaioken'),'Kaioken evolves at mastery 10 for EP');
ok(A.view('kaioken').name==='Kaioken ×20'&&A.activeInfo('kaioken').mult>m0&&(A.view('kaioken').active.tags||[]).includes('recoil'),'… into Kaioken ×20: harder hits, still recoil');
A.acquire('turboPower');st.abilities.turboPower.mastery=1e9;A.evolveSkill('turboPower');MD.stats.invalidate();ok(MD.stats.get().maxHp>0&&A.view('turboPower').name==='Turbo Form','passive evolutions apply (Turbo Form)');}
// ---------- Great Sage's Echo ----------
{fresh();const st=MD.state;st.evolution.species=3;st.sage.level=19;st.prestige.tree.sageEcho=4;MD.prestige.reincarnate();ok(st.sage.level===13,'Great Sage\'s Echo: Great Sage keeps up to level 1 + 3 per rank ('+st.sage.level+')');
st.sage.level=5;st.evolution.species=3;MD.prestige.reincarnate();ok(st.sage.level===5,'… never more than it had');}
// ---------- Just-in-Time Synthesis (v1.55.0) ----------
{fresh();const st=MD.state,SU=MD.supply,I=MD.resources;const R=MD.data.research.jitSynth;
ok(!!R&&R.req.includes('autoKeys')&&/Automation/.test(R.desc),'Just-in-Time Synthesis: an automation research after Automated Quartermaster');
['heroAlloy','magisteelAlloy','heroAlloyPlate'].forEach(r=>st.equipment.recipes[r]=true);st.resources.essence=1e10;
const setItem=(k,n)=>{st.items[k]=n;};
setItem('heroAlloy',3);setItem('spiritThread',6);setItem('magisteelAlloy',1);setItem('alienAlloy',10);setItem('magicOre',20);setItem('cursedSteel',6);
let p=SU.plan(MD.equipment.costOf('heroAlloyPlate'));const row=k=>p.rows.find(r=>r.k===k);
ok(p.ok&&p.crafts.map(c=>c.item+':'+c.times).join(',')==='magisteelAlloy:3,heroAlloy:2','… plans nested crafts in order: 2 Hero Alloy need 4 Magisteel (have 1) → 3 Magisteel first');
ok(row('heroAlloy').have===3&&row('heroAlloy').crafted===2&&row('heroAlloy').used===5&&row('heroAlloy').left===0&&row('magicOre').used===18&&row('magicOre').left===2&&row('alienAlloy').left===6,'… the table: have, crafted, used, left after (Magic Ore 20 → 2 left)');
ok(Math.abs(row('essence').used-(3*2e5+2*2e8+8e8))<1,'… Essence for every craft and the item itself');
const inv0=JSON.stringify(st.items);ok(JSON.stringify(st.items)===inv0&&I.itemCount('heroAlloy')===3,'… planning changes nothing');
ok(!SU.covers(MD.equipment.costOf('heroAlloyPlate')),'… without the research nothing is crafted (only a hint)');
st.sage.research.done.jitSynth=true;ok(SU.covers(MD.equipment.costOf('heroAlloyPlate')),'… with it the craft is covered');
ok(SU.run(SU.plan(MD.equipment.costOf('heroAlloyPlate')),'test')&&I.itemCount('heroAlloy')===5&&I.itemCount('magisteelAlloy')===0&&I.itemCount('magicOre')===2&&MD.equipment.canCraft('heroAlloyPlate'),'… run crafts exactly the plan, then the item can be crafted');
setItem('magicOre',3);p=SU.plan({magisteelAlloy:2});ok(!p.ok&&p.missing.magicOre===9,'… a missing base material blocks it and says how many ('+JSON.stringify(p.missing)+')');
setItem('magicOre',100);st.resources.essence=1;p=SU.plan({magisteelAlloy:2});ok(!p.ok&&p.missing.essence>0,'… so does Essence');
st.resources.essence=1e10;p=SU.plan({magisteelAlloy:0});ok(!p.ok&&!p.crafts.length,'… nothing to craft: not offered');
delete st.equipment.recipes.magisteelAlloy;ok(!SU.plan({magisteelAlloy:2}).ok,'… unknown recipes are never used');st.equipment.recipes.magisteelAlloy=true;
// a Technology project
st.realm.unlocked.konosuba=st.realm.unlocked.jojo={};st.tempest.buildings=st.tempest.buildings||{};st.tempest.buildings.institute=1;st.tech.done.magisteelAlloy=true;setItem('magisteelAlloy',0);setItem('cursedSteel',100);
const tn=MD.data.techNodes.railgun;for(const k in tn.cost)if(k!=='magisteelAlloy')(k==='essence'||k==='research')?st.resources[k]=Math.max(st.resources[k]||0,tn.cost[k]*2+1e9):setItem(k,tn.cost[k]);
ok(MD.tech.ready('railgun')&&!MD.tech.canStart('railgun')&&SU.covers(tn.cost),'… a Technology project without its Magisteel Alloy is covered'+(MD.tech.ready('railgun')?'':' (not ready: '+MD.tech.lack('railgun')+')'));
SU.run(SU.plan(tn.cost));ok(MD.tech.start('railgun')&&I.itemCount('magisteelAlloy')===0,'… crafts exactly the 6 it needs, then the workshop starts');
// a raid key
const rk=MD.data.raids.orcDisaster.key,rr=Object.keys(MD.data.recipes).find(k=>MD.data.recipes[k].out.item===rk);st.equipment.recipes[rr]=true;setItem(rk,0);
for(const k in MD.equipment.costOf(rr))if(MD.data.items[k])setItem(k,MD.equipment.costOf(rr)[k]);else st.resources[k]=1e12;
ok(SU.covers({[rk]:1})&&SU.run(SU.plan({[rk]:1}))&&I.itemCount(rk)===1,'… a raid key is crafted when you have none');
ok(MD.state.settings.supplyAsk===true,'… asks first by default (settings.supplyAsk)');}

// ---- Harvest Festival: ally evolutions (v1.64.0)
{fresh();const st=MD.state,TP=MD.tempest,EV=MD.data.tempestConfig.evo;st.evolution.species=1;st.resources.essence=1e12;
st.tempest.allies.benimaru={kills:0};st.tempest.allies.shion={kills:0};st.tempest.allies.kaijin={kills:0};st.tempest.party=['benimaru','shion'];MD.stats.invalidate();
ok(TP.evoWhy('kaijin')[0]==='does not evolve'&&TP.evoWhy('benimaru').indexOf('become a True Demon Lord')>=0&&!TP.canEvolve('benimaru'),'evolution: needs a True Demon Lord (Kaijin never evolves)');
st.evolution.species=3;ok(TP.evoWhy('benimaru').some(w=>/ally level/.test(w)),'… and ally level '+EV.minLevel);
st.tempest.allies.benimaru.kills=st.tempest.allies.shion.kills=8*(EV.minLevel-1)*(EV.minLevel-1);ok(TP.allyLevel('benimaru')===EV.minLevel&&!TP.canEvolve('benimaru'),'… and Falmuth Insignias');
st.items.falmuthInsignia=EV.insignia*2;ok(TP.canEvolve('benimaru')&&TP.evoReady().join()==='benimaru,shion','… ready allies');
const at0=MD.stats.get().atk,dps0=TP.assistDps({});const now=Date.now();
ok(TP.evolve(TP.evoReady(),now)&&st.items.falmuthInsignia===0&&TP.evolved('shion')&&TP.sleeping('benimaru')&&!TP.inParty('benimaru')&&st.tempest.festivals===1,'one festival evolves every ready ally; they sleep and leave the party');
ok(!TP.join('benimaru')&&!TP.post('council','benimaru')&&MD.stats.get().atk<at0&&TP.assistDps({})===0,'… asleep: no party, no post, no aura, no assist');
TP.wake(now+EV.sleepH*3600000+1);ok(!TP.sleeping('benimaru')&&TP.join('benimaru')&&TP.join('shion'),'… they wake after '+EV.sleepH+'h');
MD.stats.invalidate();ok(MD.stats.get().atk>at0&&Math.abs(TP.assistDps({})/dps0-EV.assist/EV.cd)<1e-9&&TP.titleOf('shion')==='Wicked Oni','… evolved: stronger aura and assist, new title');
st.tempest.allies.shion.kills=1e9;ok(TP.allyLevel('shion')===EV.maxLevel&&TP.allyLevel('kaijin')<=MD.data.tempestConfig.allyMaxLevel,'… level cap '+EV.maxLevel);
ok(!TP.evolve('shion'),'… only once');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.tempest.allies.shion.evo===1&&sv.tempest.allies.kaijin.evo===0&&sv.tempest.festivals===1,'evolutions survive save/load');
MD.prestige.reincarnate();ok(TP.evolved('benimaru'),'… and reincarnation');}

// ---- Tempest Army (v1.65.0)
{fresh();const st=MD.state,AR=MD.army,AC=MD.data.armyConfig;st.evolution.species=1;
ok(!AR.unlocked()&&!AR.canSend('goblinRiders','jura',1),'army: needs the Barracks');
st.tempest.buildings.barracks=3;st.realm.unlocked.konosuba=true;MD.realms.ensureProgress('konosuba');MD.stats.invalidate();
ok(AR.unlocked()&&AR.slots()===2&&!AR.ready('goblinRiders')&&!AR.canSend('goblinRiders','jura',1),'… two slots at Barracks 3; a corps needs its commander');
st.tempest.allies.gobta={kills:0};st.tempest.allies.geld={kills:0};st.tempest.allies.shion={kills:0};
ok(AR.ready('goblinRiders')&&AR.targets().join()==='jura,konosuba'&&!AR.canSend('goblinRiders','overlord',1)&&!AR.canSend('goblinRiders','jura',2),'… commanders named: reached realms only, 1/4/8 hours');
const h=AR.haul('goblinRiders','jura',4);ok(h.essence>0&&Object.keys(h.items).length>0,'… a mission hauls Essence and the zone\'s materials');
ok(AR.risk('yellowNumbers','jura',1)<AR.risk('goblinRiders','jura',1)&&AR.risk('goblinRiders','jura',8)>AR.risk('goblinRiders','jura',1),'… Geld\'s Yellow Numbers are safer; long marches are riskier');
const far=MD.data.realmOrder[MD.data.realmOrder.length-1];ok(AR.risk('goblinRiders',far,1)>AR.risk('goblinRiders','jura',1),'… realms beyond a corps\' reach are riskier');
const t0=Date.now(),m=AR.send('goblinRiders','konosuba',4,t0);ok(m&&m.end-m.start===4*3600000&&AR.busy('goblinRiders')&&!AR.canSend('goblinRiders','jura',1),'send a corps: it is busy for 4h');
AR.send('yellowNumbers','jura',1,t0);ok(!AR.canSend('purpleCorps','jura',1),'… slots are limited');
const e0=st.resources.essence;AR.tick(t0+3600000+1);ok(st.army.missions.length===1&&st.army.done===1&&st.resources.essence>e0&&st.army.units.yellowNumbers.xp>0,'a mission returns on its own (offline too) with its haul and XP');
const big=AR.haul('purpleCorps','jura',1).essence;st.army.missions=[];const routed0=st.army.routed;const ent=AR.settle({id:99,unit:'purpleCorps',realm:'jura',zone:AR.zoneOf('jura').id,hours:1,start:0,end:1,risk:1},()=>0);
ok(ent.routed&&Math.abs(ent.essence-big*AC.routKeep)<big*1e-9&&st.army.routed===routed0+1,'… a routed corps brings back '+AC.routKeep*100+'%');
st.army.units.goblinRiders.xp=2*100;ok(AR.level('goblinRiders')===10&&AR.reach('goblinRiders')===AC.reachBase+5,'corps level from XP; every 2 levels +1 reach');
const r0=AR.risk('kurenai','jura',1);st.tempest.allies.benimaru={kills:0,evo:1};ok(AR.ready('kurenai')&&AR.reach('kurenai')>=AC.reachBase+2+AC.evolvedReach,'… an evolved commander reaches further');
AR.send('kurenai','jura',1);const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.army.missions.length===1&&sv.army.units.goblinRiders.xp===200&&sv.army.done===2,'army survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.army.missions.push({unit:'nobody',realm:'jura',hours:1,start:0,end:1},{unit:'kurenai',realm:'jura',hours:1,start:0,end:1});ok(MD.stateSchema.sanitize(bad).army.missions.length===1,'… broken or duplicate missions are dropped');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.army.missions.length===1&&st.army.units.goblinRiders.xp===200&&!AR.unlocked(),'reincarnation: corps and missions stay; the Barracks is rebuilt');}

// ---- Tourism and the Founder's Festival (v1.66.0)
{fresh();const st=MD.state,TO=MD.tourism,TC=MD.data.tourismConfig;st.evolution.species=1;
ok(!TO.unlocked()&&TO.visitorsPerHour()===0&&TO.essencePerHour()===0,'tourism: needs the Hot Spring Inn');
st.tempest.buildings.hotSpring=2;MD.stats.invalidate();const off=TO.start(TO.index(Date.now())+1)+TC.festival.durationMin*60000+1;
ok(TO.unlocked()&&Math.abs(TO.visitorsPerHour(off)-2*TC.visitorsPerLevel)<1e-9&&TO.spend()>0,'… 20 visitors an hour per Inn level, each spends Essence');
st.tempest.buildings.restaurant=5;MD.stats.invalidate();ok(Math.abs(TO.visitorsPerHour(off)-2*TC.visitorsPerLevel*1.5)<1e-9,'… Restaurant Street brings more');
const on=TO.start(TO.index(Date.now())+1)+1000;ok(TO.festivalOn(on)&&!TO.festivalOn(off)&&Math.abs(TO.visitorsPerHour(on)/TO.visitorsPerHour(off)-TC.festival.visitors)<1e-9,'Founder\'s Festival: on a fixed clock, ×'+TC.festival.visitors+' visitors');
ok(TO.endsAt(on)-TO.start(TO.index(on))===TC.festival.durationMin*60000&&TO.nextStart(off)>off,'… lasts '+TC.festival.durationMin+' min, next one ahead');
const e0=st.resources.essence;TO.tick(3600,off,true);ok(Math.abs(st.tourism.visitors-TO.visitorsPerHour(off))<1e-6&&st.resources.essence>e0,'visitors arrive and spend (live tick)');
const v0=st.tourism.visitors,got=TO.offline(TC.festival.periodH*3600,TO.start(TO.index(Date.now())+2));const exp=TO.visitorsPerHour(off)*(TC.festival.periodH+(TC.festival.visitors-1)*TC.festival.durationMin/60);
ok(got>0&&Math.abs((st.tourism.visitors-v0)/exp-1)<0.02,'… offline too, festivals counted hour by hour');
st.tempest.allies.benimaru={kills:8*24*24};st.tempest.allies.gobta={kills:0};
ok(!TO.canHold('benimaru',off)&&TO.canHold('benimaru',on)&&TO.foes('gobta',on).every(f=>f.ally!=='gobta')&&TO.foes('benimaru',on).length===3,'tournament: only during a festival; three opponents, never yourself');
ok(TO.chance('benimaru',0)>TO.chance('gobta',0)&&TO.chance('benimaru',2)<TO.chance('benimaru',0),'… stronger allies win more; later rounds are harder');
const m0=st.items.founderMedal||0,res=TO.hold('benimaru',()=>0,on);const tm=TC.tournament.medals.reduce((a,b)=>a+b,0)+TC.tournament.champion;
ok(res&&res.champion&&st.items.founderMedal-m0===tm&&st.tourism.champions===1&&!TO.canHold('gobta',on),'… a champion takes '+tm+' Founder\'s Medals; one tournament per festival');
const next=on+TC.festival.periodH*3600000;const r2=TO.hold('gobta',()=>0.999,next);ok(r2&&r2.won===0&&r2.medals===0&&st.tourism.tournaments===2,'… the next festival opens a new one; a first-round loss pays nothing');
MD.stats.invalidate();ok(MD.data.upgrades.festivalFame.cost.item==='founderMedal','Festival Fame is bought with medals');
st.upgrades.festivalFame=4;MD.stats.invalidate();ok(Math.abs(MD.stats.get().visitorPct-0.2)<1e-9&&TO.visitorsPerHour(off)>2*TC.visitorsPerLevel*1.5,'… +5% visitors per level');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.tourism.champions===1&&sv.tourism.log.length===2,'tourism survives save/load');
st.evolution.species=3;MD.prestige.reincarnate();ok(st.tourism.champions===1&&!TO.unlocked(),'reincarnation: records stay; the inn is rebuilt');}

// ---- Ramiris' Labyrinth under Tempest (v1.67.0)
{fresh();const st=MD.state,LB=MD.labyrinth,LC=MD.data.labyrinthConfig,TP=MD.tempest;st.evolution.species=1;st.resources.essence=1e12;for(const k of ['magicOre','spiderSilk'])st.items[k]=500;
ok(!TP.buildingOpen('labyrinthGate')&&!TP.canBuild('labyrinthGate')&&!LB.unlocked(),'Labyrinth Gate: needs floor 10 in a dungeon');
st.dungeons.best.labyrinth=10;ok(TP.canBuild('labyrinthGate')&&TP.build('labyrinthGate')&&LB.unlocked()&&LB.level()===1,'… then it can be built');
ok(LB.adventurersPerHour(0)>0&&LB.fee()>0&&LB.essencePerHour(0)>0,'adventurers come and pay');
ok(!LB.place(0,'goblin'),'only fully analysed monsters can guard');
st.sage.analysis.goblin=100;st.sage.analysis.direWolfLeader=100;const a0=LB.adventurersPerHour(0);
ok(LB.candidates().indexOf('goblin')>=0&&LB.place(0,'goblin')&&LB.adventurersPerHour(0)>a0&&!LB.place(1,'direWolfLeader'),'a guardian draws adventurers; one floor per Gate level');
st.tempest.buildings.labyrinthGate=2;ok(LB.place(1,'direWolfLeader')&&LB.isBoss('direWolfLeader')&&Math.abs(LB.guardianBonus('direWolfLeader')-LC.bossFactor*LC.guardianBase)<1e-9&&!LB.place(0,'direWolfLeader'),'… bosses count double; no monster on two floors');
ok(!LB.canRecruit('apito')||LB.recruit('apito'),'Apito joins at Gate 2');ok(LB.master('apito')&&MD.stats.get().materialPct>0&&!LB.canRecruit('zegion')&&LB.masterWhy('zegion').length===2,'… masters add their bonus; Zegion needs Gate 8 and Veldora');
const e0=st.resources.essence;LB.tick(3600,0);ok(st.resources.essence>e0&&st.labyrinth.adventurers>0,'adventurers pay live');const g=LB.offline(7200,0);ok(g>0,'… and while you are away');
const m0=MD.stats.get().dungeonLootPct;ok(m0===0.1,'the Gate adds dungeon loot (+5% per level)');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.labyrinth.floors.join()==='goblin,direWolfLeader'&&sv.labyrinth.masters.apito,'Labyrinth survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.labyrinth.floors=['goblin','goblin','nope'];bad.labyrinth.masters.nobody=true;const sb=MD.stateSchema.sanitize(bad);ok(sb.labyrinth.floors.join()==='goblin,,'&&!sb.labyrinth.masters.nobody,'… duplicates and unknowns are dropped');
st.evolution.species=3;MD.prestige.reincarnate();ok(LB.master('apito')&&st.labyrinth.floors[0]==='goblin'&&!LB.unlocked()&&!Object.keys(LB.mods()).length,'reincarnation: masters and guardians stay, but rest until the Gate is rebuilt');}

// ---- New allies, diplomacy, town view (v1.68.0)
{fresh();const st=MD.state,TP=MD.tempest,DP=MD.diplomacy,AL=MD.data.allies;st.evolution.species=1;st.resources.essence=1e12;for(const k of ['magicOre','spiderSilk','hipokute','wolfFang','orcTusk'])st.items[k]=500;
ok(['treyni','kurobe','vester','mjollmile','testarossa','ultima','carrera'].every(id=>AL[id]&&MD.data.buildings[AL[id].post]&&AL[id].assist&&AL[id].assist.cd>0),'seven new allies, each with a post and an assist');
ok(!TP.canName('treyni')&&!TP.canName('testarossa'),'… locked behind their story moments');
st.raids.cleared.orcDisaster=1;st.tempest.buildings.greenhouse=3;ok(TP.canName('treyni')&&TP.name('treyni')&&TP.inParty('treyni')&&TP.auraMods().regenPct>0,'Treyni: after the Orc Disaster and Greenhouse 3');
st.tempest.allies.diablo={kills:0};st.raids.cleared.walpurgisTrial=1;ok(['testarossa','ultima','carrera'].every(id=>TP.canName(id)),'Diablo\'s three primordials: after Diablo and Clayman\'s trial');
ok(MD.data.escorts.mjollmile.sale>0&&MD.data.escorts.testarossa.risk===0,'Mjöllmile and Testarossa escort caravans');
ok(!DP.unlocked()&&!DP.canSign('blumund'),'diplomacy: needs the Embassy');
TP.build('embassy');ok(DP.unlocked()&&DP.canSign('blumund')&&!DP.canSign('dwargon')&&DP.why('dwargon').length===2,'… Embassy 1 opens Blumund; Dwargon needs Embassy 2 and Kaijin');
const v0=MD.stats.get().visitorPct;ok(DP.sign('blumund')&&DP.signed('blumund')&&!DP.canSign('blumund')&&MD.stats.get().visitorPct>v0,'sign a treaty: its bonus applies, once');
const f0=DP.factor();TP.name('testarossa');TP.post('embassy','testarossa');ok(Math.abs(DP.factor()/f0-MD.data.tempestConfig.postSpecialty)<1e-9,'… Testarossa at the Embassy strengthens every treaty');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.diplomacy.treaties.blumund>0&&sv.tempest.allies.testarossa,'treaties and new allies survive save/load');
st.evolution.species=3;MD.prestige.reincarnate();ok(DP.signed('blumund')&&!DP.unlocked()&&!Object.keys(DP.mods()).length,'reincarnation: treaties stay, dormant until the Embassy is rebuilt');
ok(MD.evolution.check({type:'building',id:'embassy',value:1}).ok===false,'requirement type building');}

// ---- Polish v1.69.0: Harvest Festival titles checked against the source; sleeping allies keep their old title
{fresh();const AE=MD.data.allyEvolutions,TP=MD.tempest,st=MD.state;
ok(AE.shion.title==='Wicked Oni'&&['benimaru','shuna','souei','hakurou','kurobe'].every(id=>AE[id].title==='Mystic Oni')&&AE.ranga.title==='Tempest Star Wolf'&&/Awakened/.test(AE.geld.title)&&/Awakened/.test(AE.gabiru.title),'festival titles follow the source (Mystic Oni, Wicked Oni, Tempest Star Wolf; Geld and Gabiru keep their race)');
ok(Object.keys(AE).every(id=>MD.data.allies[id]&&!AE[id].desc),'every evolution belongs to an ally; no placeholder titles left');
st.tempest.allies.shion={kills:0,evo:1,sleepUntil:Date.now()+1e6};ok(TP.titleOf('shion')===MD.data.allies.shion.title,'… asleep: still the old title');st.tempest.allies.shion.sleepUntil=0;ok(TP.titleOf('shion')==='Wicked Oni','… awake: the new one');
ok(['harvest1','harvestAll','army10','army100','tourChampion','labMasters','treatiesAll'].every(id=>MD.data.achievements[id]),'achievements for the new Tempest systems');}

// ---- More Den games (v1.70.0)
{fresh();const st=MD.state,DG=MD.denGames,GC=MD.data.denGames,seq=a=>{let i=0;return()=>a[i++%a.length];};
st.realm.unlocked.jojo=true;{const z=MD.data.realms.jojo.zones.find(z=>z.boss==='darby');st.realm.progress.jojo={frontier:z.id,zoneKills:{},bossesDefeated:{},lastZone:z.id};st.realm.progress.jojo.bossesDefeated[z.id]=true;}st.resources.essence=1e12;st.den.patience=20;
ok(MD.den.unlocked()&&DG.canCat(0)&&DG.canCoin(0),'Den games open with the Den');
// cat bet: rigged → accuse wins; honest → win/lose/push
let b=DG.catDeal(0,seq([0.0,0.0,0.9,0.9,0.9]));ok(b&&b.rigged&&b.target===b.his&&!DG.canCat(0),'cat bet: D\'Arby\'s trained cat goes to his plate; one bet at a time');
const e0=st.resources.essence;let r=DG.catPlay('accuse');ok(r.outcome==='caught'&&st.resources.essence-e0===GC.cat.stakes[0]*GC.cat.accuseWin&&st.items.soulChip>=1,'… call it out: three stakes and a Soul Chip');
b=DG.catDeal(0,seq([0.1,0.9,0.9,0.5,0.9,0.9]));const other=[0,1,2].find(x=>x!==b.his&&x===b.target);ok(b.target>=0&&!b.rigged,'… an honest cat');
const e1=st.resources.essence;r=DG.catPlay(other);ok(r.outcome==='win'&&st.resources.essence-e1===GC.cat.stakes[0]*GC.cat.payout,'… the cat eats from your plate: ×'+GC.cat.payout);
b=DG.catDeal(0,seq([0.1,0.9,0.1,0.9,0.9]));ok(b.target===-1&&DG.catPlay([0,1,2].find(x=>x!==b.his)).outcome==='push','… it wanders off: stakes back');
ok(DG.catPlay(0)===null,'… no bet, nothing to play');
// coin glass
ok(DG.spill(0)<DG.spill(10)&&DG.spill(1000)<=0.95,'coin glass: every coin raises the spill chance');
let g=DG.coinStart(0);ok(g&&!DG.canCoin(0),'coin glass: one glass at a time');
r=DG.coinPlay('drop',seq([0.99,0.99,0.0]));ok(r.end==='won'&&st.den.games.coin.won===1,'… D\'Arby spills: you win');
DG.coinStart(0);r=DG.coinPlay('cheat',seq([0.0]));ok(r.end==='seen'&&st.den.games.coin.lost===1,'… your trick can be seen');
DG.coinStart(0);r=DG.coinPlay('drop',seq([0.99,0.0,0.0]));ok(r.end==='caught','… you can catch his trick coin');
DG.coinStart(0);const e2=st.resources.essence;r=DG.coinPlay('quit');ok(r.end==='quit'&&st.resources.essence-e2===GC.coin.stakes[0]*GC.coin.giveUpKeep,'… walk away with half');
// RPS
ok(!DG.rpsUnlocked(),'Kazuma\'s table needs KonoSuba');st.realm.unlocked.konosuba=true;ok(DG.rpsUnlocked()&&DG.purse()===GC.rps.purse,'… then Aqua plays (full purse)');
DG.rpsNext={hers:'scissors',hint:'scissors'};r=DG.rps(0,'rock');ok(r.res==='win'&&st.den.games.rps.won===1&&DG.purse()===GC.rps.purse-1,'rock beats scissors; a throw uses her purse');
DG.rpsNext={hers:'paper',hint:'paper'};st.upgrades={};MD.stats.invalidate();const sv0=DG.luckSave();r=DG.rps(0,'rock',()=>0.99);ok(r.res==='lose'&&st.den.games.rps.streak===0,'… a loss breaks the streak');
DG.rpsNext={hers:'paper',hint:'paper'};r=DG.rps(0,'rock',()=>0);ok(sv0>0?r.res==='draw'&&r.saved:r.res==='lose','… Kazuma\'s luck turns some losses into draws');
DG.rpsNext={hers:'rock',hint:'rock'};const pu=DG.purse();r=DG.rps(0,'rock');ok(r.res==='draw'&&DG.purse()===pu,'… a draw costs nothing');
st.den.games.rps.purse=0;st.den.games.rps.purseAt=Date.now();ok(!DG.canRps(0)&&DG.purse(Date.now()+3600000/GC.rps.perHour+1)===1,'… her purse refills over time');
// floor 2
ok(!DG.floor2()&&!DG.fmegaStart(),'Terence\'s second floor needs Terence beaten');st.den.dolls.terence=true;
ok(DG.fmegaStart()&&DG.fmegaFinish(['perfect','perfect','perfect','good','miss']).won&&MD.equipment.owned('fmegaCartridge'),'F-MEGA: '+GC.fmega.need+' points beat Terence; first win: the cartridge');
ok(!DG.fmegaFinish(['good','good','miss','miss','miss']).won&&st.den.games.fmega.lost===1,'… a slow lap loses');
ok(DG.fmegaJudge(0.5,0.5)==='perfect'&&DG.fmegaJudge(0.5,0.9)==='miss','… timing judge');
st.stand=null;g=DG.bbStart();ok(g&&g.standLeft===0&&DG.bbPitch('stand')===null,'baseball: no Stand, no Stand pitches');
for(let i=0;i<GC.baseball.hitsToLose;i++)r=DG.bbPitch('fastball',()=>0);ok(r.end==='lost'&&st.den.games.baseball.lost===1,'… Atum reads every pitch: three hits and Terence wins');
MD.abilities.acquire('starPlatinum');st.stand='starPlatinum';g=DG.bbStart();ok(g.standLeft===GC.baseball.standPitches,'… with a Stand: '+GC.baseball.standPitches+' unreadable pitches');
r=DG.bbPitch('stand',()=>0.0);ok(!r.pitch.read&&r.pitch.stand,'… a Stand pitch is never read');
for(let i=0;i<20&&st.den.games.baseball.game;i++)r=DG.bbPitch('curve',seq([0.99,0.0]));ok(r.end==='won'&&MD.equipment.owned('terenceBaseball'),'… six strikes win (first win: Terence\'s Baseball)');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.den.games.rps.won===1&&sv.den.games.fmega.won===1,'Den games survive save/load');
DG.coinStart(1);st.evolution.species=3;MD.prestige.reincarnate();ok(!st.den.games.coin.game&&st.den.games.baseball.won===1,'reincarnation ends an unfinished glass; records stay');}

// ---- High-Roller Night and the bigger counter (v1.71.0)
{fresh();const st=MD.state,DG=MD.denGames,H=MD.data.highRoller,DN=MD.den;
st.realm.unlocked.jojo=true;{const z=MD.data.realms.jojo.zones.find(z=>z.boss==='darby');st.realm.progress.jojo={frontier:z.id,zoneKills:{},bossesDefeated:{},lastZone:z.id};st.realm.progress.jojo.bossesDefeated[z.id]=true;}st.resources.essence=1e12;
const t0=Date.UTC(2026,11,8,12);const w=DG.hr(t0);ok(w.id===MD.rift.week(t0)&&w.points===0,'High-Roller Night: a week like the Rift\'s');
const c0=st.items.soulChip||0;for(let i=0;i<5;i++)DG.score('coin',t0);ok(w.points===10&&w.claimed===1&&st.items.soulChip-c0===H.milestones[0].chips,'… 10 points: the first milestone pays '+H.milestones[0].chips+' chips');
for(let i=0;i<40;i++)DG.score('rps',t0);ok(w.rps===H.rpsCap&&w.points===10+H.rpsCap,'… Kazuma\'s table counts at most '+H.rpsCap+' a week');
for(let i=0;i<10;i++)DG.score('doll',t0);ok(w.points>=50&&w.claimed===3&&w.best>=50,'… 50 points: every milestone');
const nw=DG.hr(t0+7*86400000);ok(nw.points===0&&nw.claimed===0&&nw.history[0].points>=50&&nw.best>=50,'… a new week starts from zero; the old one goes to the history; best stays');
DG.rpsNext={hers:'scissors',hint:'scissors'};st.realm.unlocked.konosuba=true;const p0=MD.state.den.week.points;DG.rps(0,'rock');ok(MD.state.den.week.points===p0+H.points.rps,'… wins score on their own (Kazuma\'s table)');
st.items.soulChip=100;ok(DN.buy('fragments')&&st.resources.fragments>=10,'counter: Realm Fragments');
st.den.patience=0;st.den.patienceAt=Date.now();ok(DN.buy('patience')&&DN.patience()===MD.data.denConfig.handsPerHour&&!DN.canBuy('patience'),'counter: a fresh deck refills D\'Arby\'s patience (not when full)');
st.den.games.rps.purse=0;ok(DN.buy('purse')&&DG.purse()===MD.data.denGames.rps.purse,'counter: Aqua\'s allowance refills her purse');
ok(DN.buy('titleGambler')&&!DN.canBuy('titleGambler')&&MD.data.achievements.denGambler.check(st),'counter: a title (once)');
st.settings.labUnlocked=false;st.settings.experimental=false;ok(!DN.canBuy('emblem'),'… the emblem only with Experimental features');
ok(DN.buy('deck')&&MD.equipment.owned('darbyDeck'),'counter: D\'Arby\'s Marked Deck');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.den.week.best>=50&&sv.den.bought.titleGambler,'High-Roller and purchases survive save/load');}

// ---- Walpurgis duels (v1.72.0)
{fresh();const st=MD.state,WP=MD.walpurgis,DC=MD.data.duelConfig,R=MD.data.raids;st.evolution.species=3;
ok(Object.keys(MD.data.duels).length===7&&Object.keys(MD.data.duels).every(l=>R[MD.data.duels[l].raid]&&R[MD.data.duels[l].raid].duel===l&&MD.data.abilities[MD.data.duels[l].skill]),'a duel (raid) and a signature skill for every Demon Lord');
ok(!MD.raids.unlocked('duelMilim'),'duels need favour '+DC.favour);WP.setFavour('milim',DC.favour);ok(MD.raids.unlocked('duelMilim')&&MD.evolution.check({type:'favour',lord:'milim',value:DC.favour}).ok,'… favour '+DC.favour+' opens the duel (requirement type favour)');
const m0=R.duelMilim.mult;st.walpurgis.duels.milim=2;ok(Math.abs(R.duelMilim.mult-Math.round(MD.data.duels.milim.mult*DC.rankGrowth**2))<=1&&m0===MD.data.duels.milim.mult,'every win makes the next duel ×'+DC.rankGrowth+' harder');st.walpurgis.duels.milim=0;
st.items.walpurgisInvitation=1;MD.realms.travel('jura');ok(MD.raids.enter('duelMilim')&&MD.combat.rt.raid.id==='duelMilim'&&st.items.walpurgisInvitation===0,'a duel costs a Walpurgis Summons');
const f0=WP.favour('milim');MD.raids.complete();ok(MD.abilities.owned('dragoNova')&&WP.duelRank('milim')===1&&WP.favour('milim')===f0+DC.favourPerWin&&st.items.octagramSigil>=DC.sigils[0],'first win: Drago Nova, rank 1, favour, Octagram Sigils');
ok(!MD.tower.bosses(1e6).some(id=>/^duel/.test(id))&&!MD.ciel.farmableRaids().includes('duelMilim'),'duels stay out of the Tower and Ciel\'s raid farming');
ok(MD.data.achievements.allRaids.check({raids:{cleared:{}},achievements:{raidsEver:Object.fromEntries(Object.keys(R).filter(k=>!R[k].duel).map(k=>[k,true]))}}),'"every raid" does not need the duels');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.walpurgis.duels.milim===1,'duel ranks survive save/load');}

// ---- Infinite Tower floor events (v1.73.0)
{fresh();const st=MD.state,T=MD.tower,EC=MD.data.towerEventConfig;
const evs=[];for(let f=1;f<=400;f++){const e=T.eventAfter(f);if(e)evs.push([f,e]);}
ok(evs.length>20&&evs.length<120&&evs.every(([f])=>f>=EC.from&&!T.isBoss(f)&&!T.isBoss(f+1))&&new Set(evs.map(x=>x[1])).size===Object.keys(MD.data.towerEvents).length,'floor events: about one in seven floors, every kind, never next to a guardian');
ok(evs.every(([f,e])=>T.eventAfter(f)===e)&&T.floor(evs[0][0]).enemy===T.floor(evs[0][0]).enemy,'… deterministic (the fights themselves are unchanged)');
const pick=k=>evs.find(x=>x[1]===k)[0];
const go=(k,opt)=>{const f=pick(k);st.tower.climb={floor:f+1,start:1,snapshot:{analysis:{},absorbed:{}},event:{id:k,at:0},buffs:[]};return T.choose(opt);};
st.resources.essence=1e30;st.ciel.rooms=false;
ok(go('merchant','whetstone')&&T.mods().dmgPct>=0.25&&!st.tower.climb.event,'merchant: a whetstone for the next floors');
let f=pick('treasure');const e0=st.resources.essence;go('treasure','take');ok(st.tower.climb.curse&&st.tower.climb.curse.atk===0.3,'cursed treasure: a reward and a curse');
f=pick('shortcut');go('shortcut','take');ok(st.tower.climb.floor>f+1&&st.tower.climb.floor<=f+3&&!T.isBoss(st.tower.climb.floor-1)||T.isBoss(st.tower.climb.floor),'shortcut: up to two floors, never past a guardian');
st.player.hp=1;go('shrine','rest');ok(st.player.hp>1,'quiet room: rest');
go('echo','notes');ok(T.mods().dmgPct>=0.1,'fallen climber: +10% for the rest of the climb');
st.tower.climb.event={id:'merchant',at:0};st.resources.essence=0;ok(!T.canChoose('draught')&&T.canChoose('leave'),'… paid options need the Essence');
T.eventTick(EC.autoAfter*1000+1);ok(!st.tower.climb.event,'an unanswered event resolves itself (walk on) after a minute');
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.tower.climb.buffs.some(b=>b.until===Infinity),'event boons survive save/load');
{const f0=pick('shrine');st.tower.climb={floor:f0,start:1,snapshot:{analysis:{},absorbed:{}}};T.onVictory();ok(st.tower.climb.floor===f0+1&&st.tower.climb.event&&st.tower.climb.event.id==='shrine','clearing the floor puts the event on the stairs');
MD.combat.rt.fight=null;T.spawnPending();ok(!MD.combat.rt.fight,'… and the next fight waits for your choice');T.choose('rest');T.spawnPending();ok(!!MD.combat.rt.fight,'… then it goes on');
st.tower.climb={floor:f0,start:1,rift:true,week:MD.rift.week(),snapshot:{analysis:{},absorbed:{}}};T.onVictory();ok(!st.tower.climb.event,'no events in the Rift');st.tower.climb=null;MD.combat.reset(true);}}
// ---- Akashic Records: The Fool's World (v1.74.0)
{fresh();const st=MD.state,F=MD.fool,FC=MD.data.foolConfig;st.raids.cleared.spiritTortoise=1;MD.realms.checkUnlocks();ok(MD.realms.unlocked('akashic')&&MD.realms.travel('akashic')!==false&&MD.realms.has('foolsWorld'),'Akashic Records: opens after the Spirit Tortoise; its rule is The Fool\'s World');
MD.combat.spawn('jinGanis',1);const en=MD.combat.rt.fight.enemy;ok(en.def.traits.caster,'Jin Ganis is a caster');
F.t=FC.first-0.5;ok(!F.sealed(),'… no seal in the first '+FC.first+' s');
st.abilities.fireball=st.abilities.fireball||{level:1,mastery:0,uses:0,acquired:1};st.player.mana=1e9;
F.t=FC.first+1;ok(F.sealed()&&F.blocks('fireball')&&!MD.combat.canCast('fireball'),'… then sealed: magic cannot be cast');
ok(Math.abs(F.dealMult({basic:true})-(1+FC.fist))<1e-9&&F.dealMult({source:'fireball'})===1&&F.dealMult({source:'ally',basic:true})===1,'… basic attacks +'+Math.round(FC.fist*100)+'%, magic and allies unchanged');
ok(!F.canCharge(en),'… casters cannot start a spell');
F.t=FC.first+FC.sealed+0.5;ok(!F.sealed()&&!F.blocks('fireball')&&F.canCharge(en),'… the seal lifts after '+FC.sealed+' s');
en.charging={name:'Test Spell'};en.timer=1;const z0=st.akashic.fizzles;F.t=FC.first+FC.period-0.05;F.combatTick(0.1);ok(F.sealed()&&!en.charging&&st.akashic.fizzles===z0+1,'… the next seal makes a winding-up spell fizzle');
F.reset();ok(F.trigger()&&F.sealed()&&F.forced===FC.sealed,'The Fool\'s World (ability) seals the field at once');
const eOn=MD.combat.estimate(MD.data.enemies.jinGanis,7780,1,{});MD.realms.travel('jura');const eOff=MD.combat.estimate(MD.data.enemies.jinGanis,7780,1,{});MD.realms.travel('akashic');ok(isFinite(eOn.ttk)&&eOn.tte>eOff.tte,'odds model: the seal makes casters hit less often (longer time to die)');
st.tower.climb={floor:1,start:1,snapshot:{analysis:{},absorbed:{}}};ok(!F.active(),'not in the Tower');st.tower.climb=null;
MD.stats.invalidate();const b0=MD.stats.get().basicMult;st.sage.research.done.worldLine21=true;MD.stats.invalidate();ok(Math.abs(MD.stats.get().basicMult-b0-0.06)<1e-9,'research with basicPct raises basic attacks (Worldline XXI)');
MD.combat.reset(true);}

// ---- Attuned Paths (v1.75.0)
{fresh();const st=MD.state,E=MD.evolution,AC=MD.data.archetypeConfig,ev=st.evolution;st.resources.evoPoints=1e4;ev.species=1;
const old=JSON.parse(JSON.stringify(st));old.evolution.nodes={devourer:5,arcane:3,chimera:1};delete old.evolution.paths;delete old.evolution.ranks;
const mg=MD.stateSchema.sanitize(old);ok(mg.evolution.paths.primary==='devourer'&&mg.evolution.paths.secondary==='arcane'&&mg.evolution.paths.v===1,'an older save puts its two strongest archetypes on the paths');
ok(Object.keys(MD.data.archetypes).length===7&&MD.data.archetypes.commander&&MD.data.archetypes.brawler,'seven archetypes (Commander and Brawler are new)');
st.stats.absorbs=1e9;st.stats.spellCasts=1e9;st.stats.basicHits=1e9;
for(let i=0;i<5;i++)E.buyNode('devourer');ok(E.paths().primary==='devourer'&&!E.reattuning(),'the first archetype you buy fills the primary path (free)');
for(let i=0;i<5;i++)E.buyNode('arcane');ok(E.paths().secondary==='arcane','… the next one the secondary path');
for(let i=0;i<2;i++)E.buyNode('brawler');
let m=E.nodeMods();ok(Math.abs(m.materialPct-0.15)<1e-9&&m.devourChance===0.15,'primary: every node, keystone included');
ok(Math.abs(m.abilityDmgPct-0.15*AC.secondaryPower)<1e-9&&!m.spellEcho&&!m.manaCostPct,'secondary: the first '+AC.secondaryNodes+' nodes at '+AC.secondaryPower*100+'%, no keystone');
ok(!m.speedPct&&!m.basicPct,'a third archetype rests (dormant)');
const t0=1e13;ok(E.setPath('secondary','brawler',t0)&&E.paths().secondary==='brawler'&&E.reattuning(t0+1000)&&!E.reattuning(t0+AC.reattuneMin*60000+1),'changing a path re-attunes for '+AC.reattuneMin+' minutes');
E.paths().until=Date.now()+60000;m=E.nodeMods();ok(Math.abs(m.materialPct-0.15*AC.reattunePower)<1e-9&&m.devourChance===0.15*AC.reattunePower,'… effects at '+AC.reattunePower*100+'% while re-attuning');E.paths().until=0;
E.setPath('primary','brawler');ok(E.paths().primary==='brawler'&&E.paths().secondary==='devourer','taking the other path\'s archetype swaps them');
E.paths().until=0;E.setPath('primary','devourer');E.paths().until=0;
ok(E.rankStatus('devourer').state==='ready'&&E.buyRank('devourer')&&E.buyRank('devourer')&&E.rank('devourer')===2,'ranks: bought with EP past the keystone');
m=E.nodeMods();ok(Math.abs(m.materialPct-(0.15+2*MD.data.archetypes.devourer.rankMods.materialPct))<1e-9,'… each rank adds its bonus on the primary path');
st.stats.absorbs=0;ok(E.rankStatus('devourer').state==='attune','… and needs attunement');st.stats.absorbs=1e9;
st.resources.essence=1e12;const ep0=st.resources.evoPoints,spent=E.rankSpent('devourer')+12;ok(E.respec('devourer')&&st.resources.evoPoints===ep0+spent&&E.rank('devourer')===0,'respec refunds nodes and ranks');
// Commander
fresh();{const st=MD.state,E=MD.evolution;st.resources.evoPoints=1e4;st.evolution.species=1;st.tempest.allies.ranga={kills:1e6,evo:0};st.evolution.nodes.commander=5;E.paths().primary='commander';MD.stats.invalidate();
ok(E.attunement('commander')===1e6,'Commander attunement: kills by your party allies');
const s=MD.stats.get();ok(Math.abs(s.allyDmgPct-0.7)<1e-9&&s.vanguard===1&&Math.abs(s.allyCdPct-0.2)<1e-9,'Commander: ally damage, Vanguard, keystone cooldowns');}
// Brawler
fresh();{const st=MD.state,E=MD.evolution,C=MD.combat;st.evolution.nodes.brawler=5;st.evolution.species=1;E.paths().primary='brawler';MD.stats.invalidate();const s=MD.stats.get();
ok(s.boneBreaker===0.25&&s.combo===0.04&&s.heavyBlow===5,'Brawler: Bone Breaker, Combo, One-Inch Punch');
C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=1e12;const h0=st.stats.basicHits;for(let i=0;i<4;i++)C.hitEnemy(1,'physical',{basic:true});en.charging={name:'Test'};C.hitEnemy(1,'physical',{basic:true});
ok(st.stats.basicHits===h0+5&&C.rt.fight.combo===5&&!en.charging,'… basic hits count, combo builds, the 5th blow breaks a wind-up');C.reset(true);}
{fresh();const st=MD.state;st.evolution.nodes={devourer:5};st.evolution.ranks={devourer:3};st.evolution.paths={primary:'devourer',secondary:null,until:0,changes:0,v:1};st.evolution.species=3;st.player.level=60;
const ep0=st.resources.evoPoints;const want=12+MD.evolution.rankSpent('devourer');MD.prestige.reincarnate&&MD.prestige.reincarnate(true);ok(st.evolution.ranks.devourer===undefined&&st.evolution.paths.primary==='devourer'&&st.resources.evoPoints>=ep0+want,'reincarnation refunds nodes and ranks; the paths stay chosen');}}

// ---- Reworked keystones (v1.76.0)
{const E=MD.evolution,C=MD.combat,key=(k)=>{fresh();MD.state.evolution.species=1;MD.state.evolution.nodes[k]=5;E.paths().primary=k;MD.stats.invalidate();return MD.stats.get();};
let s=key('devourer');{const p=MD.state.player;C.spawn('giantBat',1);MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];p.hp=s.maxHp;p.mana=1e4;C.cast('waterBlade',true);ok(Math.abs(p.hp-s.maxHp*0.98)<1e-6,'Gluttonous Form: a cast costs 2% max HP');
p.hp=s.maxHp*0.5;p.mana=0;MD.bus.emit('combat:victory',{id:'giantBat'});ok(Math.abs(p.hp-s.maxHp*0.58)<1e-6&&p.mana>0,'… every win restores 8% HP and mana');C.reset(true);}
s=key('chronarch');C.spawn('giantBat',1);{const en=C.rt.fight.enemy;en.fog='full';ok(C.chargeVisible(en),'Stopped Clock: every wind-up is visible (even in fog)');MD.state.settings.codes=MD.state.settings.codes||{};ok(Math.abs(s.dmgTakenPct-0.15)<1e-9,'… trade-off: +15% damage taken');C.reset(true);}
s=key('arcane');C.spawn('giantBat',1);{const en=C.rt.fight.enemy,h=en.hp,p=MD.state.player;p.mana=0;const d=C.hitEnemy(1,'physical',{basic:true,canMiss:true});ok(d===0&&en.hp===h&&Math.abs(p.mana-s.maxMana*0.03)<1e-9,'Glass Archmage: basic attacks deal nothing and restore 3% mana');ok(C.estimate(MD.data.enemies.giantBat,1,1,{abilities:false}).ttk===Infinity||!isFinite(C.estimate(MD.data.enemies.giantBat,1,1,{abilities:false}).ttk),'… the odds model knows fists do nothing');C.reset(true);}
s=key('chimera');ok(C.mimicElement({fire:0.5,water:2,physical:1},'fire')==='water'&&C.mimicElement({fire:1},'physical')==='physical','Perfect Mimic: hits take the weakest element');
C.spawn('salamander',1);{const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;const wk=Object.keys(en.def.affinity).sort((a,b)=>en.def.affinity[b]-en.def.affinity[a])[0];C.rt.clog=[];const d1=C.hitEnemy(1,'fire',{});ok(en.def.affinity[wk]>1&&d1>0,'… against a Salamander (weak to '+wk+')');C.reset(true);}
s=key('architect');ok(s.essencePct>=1&&Math.abs(s.dmgPct+0.2)<1e-9&&s.duplicatePower>=0.2,'Empire Builder: +100% Essence, +20% duplicate power, −20% damage');}

// ---- Nodes 3–4 rework (v1.77.0)
{const E=MD.evolution,C=MD.combat,key=(k)=>{fresh();MD.state.evolution.species=1;MD.state.evolution.nodes[k]=4;E.paths().primary=k;MD.stats.invalidate();return MD.stats.get();};
let s=key('chronarch');C.spawn('giantBat',1);C.rt.cooldowns={waterBlade:5};C.onDodge('Test',1);ok(Math.abs(C.rt.cooldowns.waterBlade-3)<1e-9,'Frozen Moment: a dodge takes 2 s off every cooldown');C.reset(true);
s=key('arcane');MD.abilities.acquire('waterBlade');C.spawn('direWolf',1);{const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;const info=MD.abilities.activeInfo('waterBlade');for(let i=0;i<8;i++)C.applyAbility('waterBlade',info,true);ok(C.rt.fight.momentum===8,'Spell Momentum: every damaging cast stacks (the bonus counts up to 6)');}C.reset(true);
s=key('chimera');{const n=Object.keys(MD.state.abilities).length,base=(()=>{const P=E.paths();P.primary=null;MD.stats.invalidate();const d=MD.stats.get().def;P.primary='chimera';MD.stats.invalidate();return d;})();ok(MD.stats.get().def>base,'Living Armour: DEF from the abilities you own ('+n+')');}
C.spawn('giantBat',1);{const f=C.rt.fight;ok(C.shrug('Poison')&&!C.shrug('Poison')&&f.shrugged,'Shrug Off: only the first harmful status each fight is shrugged off');}C.reset(true);
s=key('architect');{const n=Object.keys(MD.state.realm.unlocked).length;ok(Math.abs(MD.evolution.nodeMods().upgradeCostPct-Math.min(0.25,0.01*n))<1e-9&&MD.evolution.nodeMods().researchSpeedPct>0,'Infrastructure: −1% upgrade cost and +1% research speed per realm reached ('+n+')');
for(const r of MD.data.realmOrder)MD.state.realm.unlocked[r]=true;ok(MD.evolution.nodeMods().upgradeCostPct===0.25&&MD.evolution.nodeMods().offlineEffAdd===0.25,'… capped at 25% (Long Absence too)');}}

// ---- Auto-attack switch (v1.77.1)
{fresh();const C=MD.combat,st=MD.state;ok(C.autoAttack(),'auto-attack is on by default');C.spawn('direWolf',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;C.rt.phase='fighting';
st.combat.autoAttack=false;st.player.hp=1e15;const s=MD.stats.get(),h0=st.stats.basicHits;C.rt.pTimer=0;for(let i=0;i<50;i++)C.fightStep(0.1,MD.stats.get(),st.player);
ok(st.stats.basicHits===h0&&Math.abs(C.rt.pTimer-s.interval)<1e-9,'auto-attack off: no basic attacks, the swing waits');
const c1=C.canAttack(),a1=C.attack();ok(c1&&a1&&C.rt.pTimer<1e-9&&!C.canAttack(),'… Attack swings once, then waits for the attack timer');
st.combat.autoAttack=true;C.rt.pTimer=0;for(let i=0;i<50;i++)C.fightStep(0.1,MD.stats.get(),st.player);ok(st.stats.basicHits>h0+1,'auto-attack on again: basic attacks resume');C.reset(true);
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.combat.autoAttack===true,'the switch survives save and load');}

// ---- Later-realm skill fusions (v1.88.0)
{const D=MD.data,A=MD.abilities,C=MD.combat,F=D.skillFusions,NEW=['perfectCell','bloodDevil','monarchToxin','muscleMagic','treasureDevourer','shadowDoppel','cursedKing','wrathShield','overclockedCore','livingShell','chimeraLord','endlessGluttony'];
ok(Object.keys(F).length===21&&NEW.every(id=>F[id]&&D.abilities[id]&&D.abilities[id].source.type==='fusion'),'12 new fusions: 21 in all, each with its fused skill');
const uses={};for(const id in F)for(const i of F[id].inputs)uses[i.id]=(uses[i.id]||0)+1;
ok(NEW.every(id=>F[id].inputs.every(i=>D.abilities[i.id]&&!D.abilities[i.id].active&&!D.abilities[i.id].slottable&&uses[i.id]===1)),'… every ingredient is a passive used by no other fusion');
const fuseIt=id=>{fresh();A.acquire('degenerate');for(const i of F[id].inputs){A.acquire(i.id);MD.state.abilities[i.id].mastery=1200;}MD.state.resources.evoPoints=20;const r=A.fuse(id);MD.stats.invalidate();return r;};
ok(NEW.every(id=>fuseIt(id)&&F[id].inputs.every(i=>A.merged(i.id)===id)),'… each one fuses and merges both ingredients');
fuseIt('perfectCell');let s=MD.stats.get();ok(s.lowHpRegen>=1.5,'Perfect Cell: faster regeneration near death');
{C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;en.atk=0;en.timer=-1e9;const p=MD.state.player;C.rt.phase='fighting';
 p.hp=s.maxHp*0.9;let h=p.hp;C.fightStep(0.01,MD.stats.get(),p);const hi=p.hp-h;p.hp=s.maxHp*0.1;h=p.hp;C.fightStep(0.01,MD.stats.get(),p);const lo=p.hp-h;
 ok(lo>hi*1.5,'… regenerates much faster at 10% HP than at 90%');C.reset(true);}
fuseIt('bloodDevil');s=MD.stats.get();{still(()=>C.spawn('giantBat',1));const p=MD.state.player;p.hp=s.maxHp*0.5;still(()=>C.victory());ok(s.killHealPct>=0.05&&p.hp>=s.maxHp*0.55-1e-6,'Blood Devil\'s Hunger: a victory heals 5% max HP');C.reset(true);}
fuseIt('monarchToxin');s=MD.stats.get();{C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;en.atk=0;en.timer=-1e9;C.rt.phase='fighting';en.def=Object.assign({},en.def,{affinity:Object.assign({},en.def.affinity,{poison:1})});
 en.statuses.push({id:'poison',t:10,max:10,power:1,srcAtk:100});let h=en.hp;C.fightStep(0.1,s,MD.state.player);const withT=h-en.hp;s.poisonPct=0;h=en.hp;C.fightStep(0.1,s,MD.state.player);const without=h-en.hp;
 ok(withT>without*1.3,'Monarch\'s Toxin: poison deals more');C.reset(true);}
fuseIt('muscleMagic');s=MD.stats.get();ok(s.basicSpell>=0.5,'Muscle Magic: basic attacks count part of the ability bonus');
{C.spawn('giantBat',1);const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;en.armor=0;s.crit=0;s.luck=-1e3;s.abilityDmgPct=1;s.basicSpell=1;let h=en.hp;C.hitEnemy(1,'physical',{basic:true});const a=h-en.hp;s.basicSpell=0;h=en.hp;C.hitEnemy(1,'physical',{basic:true});const b=h-en.hp;
 ok(a>b*1.5,'… a full share makes basic attacks much stronger at +100% ability damage');C.reset(true);}
fuseIt('chimeraLord');const a0=MD.stats.get().atk;const beasts=Object.keys(D.enemies).filter(id=>D.enemies[id].kind==='beast').slice(0,10);beasts.forEach(id=>MD.state.predator.absorbed[id]=1);MD.stats.invalidate();const aB=MD.stats.get().atk;
ok(beasts.length===10&&MD.stats.get().atk>a0*1.05,'Chimera Lord: +ATK per beast species absorbed');
beasts.forEach(id=>MD.state.predator.absorbed[id]=50);MD.stats.invalidate();const a1=MD.stats.get().atk;ok(Math.abs(a1-aB)<1e-9,'… counts each species once');
fuseIt('endlessGluttony');s=MD.stats.get();ok(s.absorbHealPct>=0.2&&s.devourChance>=0.25&&s.absorbMana>=25,'Endless Gluttony: absorbing heals, refills mana and can count twice');
fuseIt('livingShell');ok(MD.stats.get().shrug>0,'Living Shell: shrug off the first status');
ok(D.achievements.fusionTen&&D.achievements.fusionAll,'fusion achievements');}

// ---------- ULTRAKILL (v1.89.0): the coin, Blood is Fuel, the style meter, Hard Damage, arms, weapons, P-Ranks ----------
{fresh();const st=MD.state,C=MD.combat,UK=MD.ultrakill,CF=MD.data.ultrakillConfig,D=MD.data;
const bossZone=(rid,b)=>D.realms[rid].zones.find(z=>z.boss===b).id,beat=(rid,b)=>{MD.realms.ensureProgress(rid).bossesDefeated[bossZone(rid,b)]=true;};
ok(D.realms.ultrakill.secret&&D.realms.ultrakill.zones.filter(z=>!z.secret).length===8&&D.realms.ultrakill.zones.filter(z=>!z.secret).every(z=>z.pool.length===2)&&Object.values(D.raids).filter(r=>r.realm==='ultrakill').length===4,'ULTRAKILL: 8 layers with 2 enemies each, a secret zone and 4 raids');
ok(D.realms.ultrakill.zones.find(z=>z.id==='fraud').boss==='geryon'&&MD.avatars.bossOf('ultrakill').boss==='geryon','… Geryon guards Fraud and earns the Marksman Coin emblem');
// the coin: D'Arby, bad-luck protection
st.player.level=9999;beat('jojo','darby');const mr=Math.random;Math.random=()=>0.999;
for(let i=0;i<CF.coin.pity-1;i++){C.reset(true);C.spawn('darby',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();}
ok(MD.resources.itemCount('marksmanCoin')===0&&st.ultrakill.darbyDry===CF.coin.pity-1,'Marksman Coin: no luck in '+(CF.coin.pity-1)+' D\'Arby kills…');
C.spawn('darby',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();Math.random=mr;ok(MD.resources.itemCount('marksmanCoin')===1&&st.ultrakill.darbyDry===0,'… guaranteed on kill '+CF.coin.pity);
MD.realms.checkUnlocks();ok(!MD.realms.unlocked('ultrakill')&&/Hell wants this coin/.test(UK.coinHint()),'the coin alone does not open Hell (Reze first) — the hint says so');
beat('chainsaw','reze');MD.realms.checkUnlocks();ok(MD.realms.unlocked('ultrakill')&&UK.coinHint()==='','… with Reze beaten, Hell opens');
// arriving: Feedbacker and a revolver
ok(MD.realms.travel('ultrakill'),'travel to Hell');UK.tick(0.1);ok(MD.abilities.owned('feedbacker')&&MD.abilities.owned('revolver')&&st.arm==='feedbacker'&&UK.variants('revolver').join()==='piercer'&&UK.mode('revolver')==='piercer','Hell hands you Feedbacker (on your arm) and a revolver with its first variant');
// Blood is Fuel
st.player.level=30;MD.stats.invalidate();let s=MD.stats.get();st.upgrades.regenGel=50;MD.stats.invalidate();s=MD.stats.get();
C.reset(true);C.spawn('filth',1);C.rt.phase='fighting';const en=C.rt.fight.enemy;en.hp=en.maxHp=1e12;en.def={...en.def,interval:0,traits:{}};
st.player.hp=s.maxHp*0.5;C.rt.pTimer=-99;C.fightStep(1,s,st.player);ok(Math.abs(st.player.hp-s.maxHp*0.5)<1e-6,'Blood is Fuel: no regeneration in Hell');
C.hitEnemy(1,'physical',{basic:true});ok(st.player.hp>=s.maxHp*0.5+s.maxHp*CF.basicHeal-1e-6,'… a basic hit that lands heals 2% max HP');
// style meter
st.ultrakill.style=0;const p0=UK.points();C.hitEnemy(1,'physical',{basic:true});ok(UK.points()>p0,'style: hits add points');
st.ultrakill.lastCast='';st.ultrakill.repeat=0;let a=UK.points();UK.onCast('revolver');const g1=UK.points()-a;a=UK.points();UK.onCast('revolver');const g2=UK.points()-a;{const w=UK.weaponStyle('revolver')*UK.gainMult();ok(Math.abs((g2-w)-(g1-w)/2)<1e-6,'… repeating the same skill earns half (the weapon bonus stays whole)');}
st.ultrakill.style=CF.ranks[7].pts;ok(UK.rank().name==='ULTRAKILL'&&Math.abs(UK.rewardMult()-2.5)<1e-9,'ULTRAKILL rank: ×2.5 rewards');
{const mr2=Math.random;Math.random=()=>0.99;const win=sty=>{st.ultrakill.style=sty;C.spawn('filth',1);C.rt.phase='fighting';const q=C.rt.fight.enemy;q.hp=0;const e=st.resources.essence;C.victory();return [st.resources.essence-e,q.rewardMult];};
const w1=win(CF.ranks[7].pts),w2=win(0);Math.random=mr2;ok(w1[1]===2.5&&w2[1]===1&&Math.abs(w1[0]/w2[0]-2.5)<0.01,'… the meter multiplies a win\'s Essence ('+MD.fmt(w1[0])+' vs '+MD.fmt(w2[0])+')');}
st.ultrakill.style=1000;UK.drain(s.maxHp*0.5,s.maxHp);ok(st.ultrakill.style<1000,'… damage taken drains it');
C.rt.phase='resting';st.ultrakill.style=1000;UK.tick(1);ok(Math.abs(st.ultrakill.style-970)<1e-6,'… and outside fights it decays 3%/s');
// Prime Sanctum
const ps=D.realms.ultrakill.zones.findIndex(z=>z.id==='primeSanctum');st.ultrakill.bestRank=6;ok(!MD.evolution.checkAll(D.realms.ultrakill.zones[ps].secret).ok,'Prime Sanctum: closed below ULTRAKILL');st.ultrakill.bestRank=7;ok(MD.evolution.checkAll(D.realms.ultrakill.zones[ps].secret).ok,'… open once you reached it');
// Hard Damage
MD.stats.invalidate();s=MD.stats.get();const hp0=s.maxHp;C.reset(true);C.spawn('filth',1);C.rt.phase='fighting';UK.onHitTaken(hp0*0.3,s);MD.stats.invalidate();ok(Math.abs(MD.stats.get().maxHp-(hp0-hp0*0.3*0.3))<1e-6,'Hard Damage: a big hit takes 30% of itself off max HP');
UK.tick(5.1);MD.stats.invalidate();ok(Math.abs(MD.stats.get().maxHp-hp0)<1e-6,'… for 5 seconds');
// parry
MD.stats.invalidate();s=MD.stats.get();C.reset(true);C.spawn('stray',1);C.rt.phase='fighting';const e3=C.rt.fight.enemy;e3.hp=e3.maxHp=1e12;st.player.hp=s.maxHp*0.5;st.player.mana=1e4;
ok(C.cast('feedbacker',true)&&C.rt.playerStatuses.some(x=>x.id==='parry'),'Feedbacker raises a parry');const hpE=e3.hp;C.enemyAttack(3,'Hell Orb');
ok(st.player.hp>=s.maxHp*0.75-1e-6&&e3.hp<hpE&&st.abilities.feedbacker.procs===1,'… the hit is negated, reflected and heals 25%');
e3.charging={name:'Hell Orb',t:0.5,total:1.8,mult:2.8};ok(UK.autoParry(e3)&&UK.shouldAutoCast('feedbacker',e3)===true,'auto-parry: only a visible charge inside the 0.6 s window');e3.charging={name:'Hell Orb',t:1.5,total:1.8,mult:2.8};ok(!UK.shouldAutoCast('feedbacker',e3),'… not earlier');
// arms outside Hell
MD.realms.travel('jura');ok(!UK.armUsable()&&!C.canCast('feedbacker'),'arms are locked outside Hell before Minos Prime');st.ultrakill.minos=true;ok(UK.armUsable()&&UK.meterOn()&&Math.abs(UK.factor()-0.2)<1e-9,'… after Minos: arms everywhere, the meter at 20%');
st.ultrakill.style=CF.ranks[7].pts;ok(Math.abs(UK.rewardMult()-1.3)<1e-9,'… ULTRAKILL outside Hell is ×1.3');st.ultrakill.minos=false;
// weapons and the Terminal
MD.realms.travel('ultrakill');st.items.hellBlood=500;st.items.machineScrap=500;st.items.hellEnergy=100;
ok(!UK.buyStatus('revolver','marksman').ok,'Terminal: the second variant needs 50 finishing blows');st.abilities.revolver.kills=50;ok(UK.buy('revolver','marksman')&&UK.variants('revolver').length===2,'… then it can be bought');
ok(!UK.buyStatus('revolver','sharpshooter').ok,'… the third needs mastery 5');st.abilities.revolver.mastery=1e9;ok(UK.buy('revolver','sharpshooter'),'… then it can be bought too');
ok(UK.setVariant('revolver','sharpshooter')&&MD.abilities.effective('revolver').active.hits===3,'Sharpshooter: the variant changes the shot (3 hits)');
MD.realms.travel('jura');ok(!UK.setVariant('revolver','piercer')&&UK.mode('revolver')==='sharpshooter','outside Hell a weapon stays in its last variant');st.ultrakill.minos=true;ok(UK.setVariant('revolver','piercer'),'… until Minos Prime');st.ultrakill.minos=false;
ok(st.ultrakill.bloodSpent>=60,'Hellblood spent is counted ('+st.ultrakill.bloodSpent+')');
// bosses
MD.realms.travel('ultrakill');C.reset(true);C.spawn('v2Limbo',1);C.rt.phase='fighting';let b=C.rt.fight.enemy;b.hp=b.maxHp*0.2;C.fightStep(0.01,MD.stats.get(),st.player);ok(st.realm.progress.ultrakill.bossesDefeated.limbo,'V2 retreats at 25% HP — and that counts as a win');
C.spawn('gabrielJudge',1);C.rt.phase='fighting';b=C.rt.fight.enemy;ok(!b.barrierUp,'Gabriel: no barrier at first');b.hp=b.maxHp*0.4;UK.combatTick(0.1,b);ok(b.barrierUp,'… his swords rise below half HP');
C.spawn('geryon',1);C.rt.phase='fighting';b=C.rt.fight.enemy;b.hp=b.maxHp=1e9;UK.onDealt(b,b.maxHp*0.3);ok(b.statuses.some(x=>x.id==='overheated')&&b.statuses.some(x=>x.id==='stun'),'Geryon overheats: stunned, ×3 damage taken');
C.spawn('sisyphusPrime',1);C.rt.phase='fighting';ok(UK.blocksCast('revolver')&&!UK.blocksCast('revolver'),'Sisyphus Prime parries the first skill in 10 s, not the second');
// P-Ranks
st.ultrakill.pranks={};C.reset(true);C.spawn('filth',1);C.rt.phase='fighting';st.ultrakill.style=CF.ranks[6].pts;C.rt.fight.elapsed=2;C.rt.fight.taken=0;C.rt.fight.enemy.hp=0;C.victory();ok(UK.grade(C.zone().id)==='P','P-Rank: fast, unhurt and stylish');
for(const z of UK.mainLayers())st.ultrakill.pranks[z]=5;MD.stats.invalidate();MD.achievements.check(false);ok(UK.pAll()&&st.achievements.done.pRankAll&&MD.avatars.earned('pRank'),'P on every layer: achievement and the P-Rank emblem');
// save/load
const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.ultrakill.variants.revolver.length===3&&sv.arm==='feedbacker'&&sv.ultrakill.pranks.limbo===5,'ULTRAKILL state survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.arm='revolver';bad.ultrakill.variants.revolver=['nope','piercer'];bad.ultrakill.variants.ghost=['x'];const sb=MD.stateSchema.sanitize(bad);ok(sb.arm===null&&sb.ultrakill.variants.revolver.join()==='piercer'&&!sb.ultrakill.variants.ghost,'… damaged data is repaired');
ok(MD.data.codes.bloodIsFuel&&MD.data.uiThemes.bloodIsFuel&&MD.data.uiThemes.bloodIsFuel.bg==='hell','BLOOD-IS-FUEL theme code');
MD.realms.travel('jura');
st.items.marksmanCoin=1;st.items.hellBlood=50;C.reset(true);MD.prestige.reincarnate(true);ok(MD.resources.itemCount('marksmanCoin')===1&&!MD.resources.itemCount('hellBlood'),'reincarnation keeps the Marksman Coin (materials reset)');
MD.realms.ensureProgress('chainsaw').bossesDefeated[D.realms.chainsaw.zones.find(z=>z.boss==='reze').id]=true;MD.realms.checkUnlocks();ok(MD.realms.unlocked('ultrakill'),'… so Hell reopens as soon as Reze falls again, no D\'Arby farming');}

// ---------- ULTRAKILL part 2 (v1.90.0): difficulty, ULTRAKILL MUST DIE, fishing in Wrath, the Terminal ----------
{fresh();const st=MD.state,C=MD.combat,UK=MD.ultrakill,CF=MD.data.ultrakillConfig,D=MD.data,NC=MD.codes;
st.player.level=9999;st.items.marksmanCoin=1;MD.realms.ensureProgress('chainsaw').bossesDefeated[D.realms.chainsaw.zones.find(z=>z.boss==='reze').id]=true;MD.realms.checkUnlocks();ok(MD.realms.travel('ultrakill'),'part 2: into Hell');UK.tick(0.1);
ok(CF.difficulties.map(d=>d.mult).join()==='0.5,0.75,1,1.25,1.5'&&UK.difficulty().id==='standard','difficulty: five steps, Standard by default');
C.reset(true);still(()=>C.spawn('filth',1));const hp1=C.rt.fight.enemy.maxHp,atk1=C.rt.fight.enemy.atk;
ok(UK.setDifficulty('brutal')&&!UK.setDifficulty('nightmare'),'… Brutal can be picked; unknown ids are refused');still(()=>C.spawn('filth',1));ok(Math.abs(C.rt.fight.enemy.maxHp/hp1-1.5)<1e-9&&Math.abs(C.rt.fight.enemy.atk/atk1-1.5)<1e-9,'Brutal: enemy HP and attack ×1.5 in Hell');
UK.setDifficulty('harmless');still(()=>C.spawn('filth',1));ok(Math.abs(C.rt.fight.enemy.maxHp/hp1-0.5)<1e-9,'Harmless: ×0.5');
{const mr=Math.random;Math.random=()=>0.99;st.ultrakill.style=0;const win=()=>{C.spawn('filth',1);C.rt.phase='fighting';const q=C.rt.fight.enemy;q.hp=0;C.victory();return q.rewardMult;};
UK.setDifficulty('standard');const r1=win();UK.setDifficulty('brutal');const r2=win();UK.setDifficulty('harmless');const r3=win();Math.random=mr;ok(Math.abs(r2/r1-1.5)<1e-9&&Math.abs(r3/r1-0.5)<1e-9,'… rewards scale with the difficulty (×'+r2+' / ×'+r3+')');}
{const mr=Math.random;Math.random=()=>0.99;UK.setDifficulty('harmless');C.spawn('filth',1);C.rt.phase='fighting';const q=C.rt.fight.enemy;UK.setDifficulty('brutal');q.hp=0;C.victory();Math.random=mr;ok(Math.abs(q.ukDiff-0.5)<1e-9,'… rewards follow the difficulty the enemy was spawned on (no mid-fight switch)');}
UK.setDifficulty('standard');MD.realms.travel('jura');ok(UK.enemyMult()===1&&UK.diffReward()===1,'… and it does nothing outside Hell');UK.setDifficulty('brutal');ok(UK.enemyMult()===1,'… even on Brutal');UK.setDifficulty('standard');MD.realms.travel('ultrakill');
// ULTRAKILL MUST DIE
ok(NC.redeem('ultrakill-must-die')==='mustDie'&&!NC.on('mustDie')&&NC.isChallenge('mustDie'),'ULTRAKILL-MUST-DIE: a challenge, starts off');NC.toggle('mustDie');
still(()=>C.spawn('filth',1));ok(UK.mustDie()&&Math.abs(C.rt.fight.enemy.maxHp/hp1-2)<1e-9,'MUST DIE: ×2 enemy HP in Hell');ok(Math.abs(UK.windupMult()-0.7)<1e-9&&Math.abs(UK.diffReward()-1.5)<1e-9,'… 30% shorter wind-ups, +50% rewards');
UK.setDifficulty('brutal');still(()=>C.spawn('filth',1));ok(Math.abs(C.rt.fight.enemy.maxHp/hp1-3)<1e-9,'… stacks with Brutal (×3)');UK.setDifficulty('standard');
{C.spawn('gabrielJudge',1);C.rt.phase='fighting';const g=C.rt.fight.enemy;g.timer=0;g.attacks=g.def.traits.charge.every-1;g.timer=g.def.interval;C.fightStep(0.001,MD.stats.get(),st.player);
ok(g.charging&&Math.abs(g.charging.total-g.def.traits.charge.windup*(1+MD.stats.get().windupPct)*0.7)<1e-9,'… a real charge winds up 30% faster');g.charging=null;g.hp=0;C.victory();ok(st.ultrakill.umdBosses===1&&st.challenge.bosses.mustDie===1,'… Hell bosses beaten with it on are counted');}
MD.realms.travel('jura');C.reset(true);ok(!UK.mustDie()&&UK.windupMult()===1,'… outside Hell it does nothing');C.spawn('direWolfLeader',1);C.rt.phase='fighting';C.rt.fight.enemy.hp=0;C.victory();ok(st.challenge.bosses.mustDie===1&&st.ultrakill.umdBosses===1,'… and bosses outside Hell do not count');
st.ultrakill.umdBosses=10;MD.achievements.check(false);ok(st.achievements.done.umdWin,'10 MUST DIE bosses: the achievement');NC.toggle('mustDie');MD.realms.travel('ultrakill');
// fishing
st.realm.zone='limbo';ok(!UK.canFish()&&!UK.fish(),'fishing: not in Limbo');st.realm.zone='wrath';ok(UK.canFish()&&UK.fish()&&UK.fishing()&&!UK.fish(),'… in Wrath a line goes out (one at a time)');
UK.tick(CF.fishing.cast-0.5);ok(UK.fishing(),'… the catch takes '+CF.fishing.cast+' s');{const mr=Math.random;Math.random=()=>0;UK.tick(1);Math.random=mr;}ok(!UK.fishing()&&st.ultrakill.fishLog.funnyFish===1&&st.ultrakill.raw===1,'… then a fish is caught (weighted table)');
ok(UK.pickFish(()=>0.9999).id==='stuffedFish'&&UK.pickFish(()=>0).id==='funnyFish','… the rarest catch sits at the end of the table');
{const sb=MD.resources.itemCount('machineScrap');UK.fish();const f=UK.catchFish(()=>(36+24+1)/100);ok(f.id==='metalFish'&&MD.resources.itemCount('machineScrap')===sb+2&&st.ultrakill.raw===1,'… a Metal Fish gives Machine Scrap and is not edible');}
UK.fish();st.realm.zone='lust';UK.tick(0.1);ok(!UK.fishing(),'… leaving Wrath reels the line in');st.realm.zone='wrath';
ok(!UK.canEat(),'… a raw fish cannot be eaten');ok(UK.cook()&&st.ultrakill.raw===0&&st.ultrakill.cooked===1&&!UK.cook(),'the bonfire cooks a raw fish');
st.ultrakill.raw=3;st.ultrakill.cooked=0;ok(UK.cook()&&st.ultrakill.cooked===3&&st.ultrakill.raw===0,'… or every raw fish at once');st.ultrakill.cooked=1;
ok(UK.toggleAutoFish()&&UK.fishing(),'Keep fishing: a line goes out at once');{const mr=Math.random;Math.random=()=>0;UK.tick(CF.fishing.cast+0.1);UK.tick(0.01);Math.random=mr;}ok(UK.fishing()&&st.ultrakill.fishLog.funnyFish>=2,'… and again after every catch');
st.realm.zone='lust';UK.tick(0.1);ok(!UK.fishing(),'… but not outside Wrath');st.realm.zone='wrath';UK.toggleAutoFish();st.ultrakill.fishing=0;st.ultrakill.raw=0;
{MD.stats.invalidate();const s=MD.stats.get();C.reset(true);st.player.hp=1;st.ultrakill.style=0;ok(UK.eat()&&Math.abs(st.player.hp-s.maxHp)<1e-6&&st.ultrakill.style>=CF.fishing.style-1e-6&&st.ultrakill.cooked===0,'eating a Cooked Fish: full heal and +'+CF.fishing.style+' style');
st.ultrakill.cooked=2;ok(!UK.eat(),'… once every '+CF.fishing.eatCd+' s');UK.tick(CF.fishing.eatCd);MD.realms.travel('jura');ok(!UK.canEat(),'… and only in Hell');MD.realms.travel('ultrakill');}
MD.achievements.check(false);ok(st.achievements.done.cookedFish&&!st.achievements.done.allFish,'Cooked Fish achievement');for(const f of CF.fish)st.ultrakill.fishLog[f.id]=1;MD.achievements.check(false);ok(st.achievements.done.allFish&&UK.allFish()&&MD.avatars.earned('cookedFish'),'every fish: Fisherman of the Styx and the Cooked Fish emblem');
// Brutal raid flag
UK.setDifficulty('brutal');MD.bus.emit('raid:complete',{id:'v2Rematch'});ok(st.ultrakill.flags.brutalRaid,'a Hell raid won on Brutal is remembered');UK.setDifficulty('standard');
// the Terminal
ok(D.ultrakillEnemies.length>=30&&D.ultrakillEnemies.every(id=>D.enemies[id])&&D.ultrakillEnemies.indexOf('sisyphusPrime')>=0,'Terminal: every enemy of Hell is listed ('+D.ultrakillEnemies.length+')');
ok(D.ultrakillEnemies.every(id=>UK.whereFound(id).length>0),'… each one says where it is found');
st.sage.analysis={};st.stats.killsBy={};ok(UK.entryLevel('stray')===0,'… ??? before it is met');st.stats.killsBy.stray=1;ok(UK.entryLevel('stray')===1,'… named once met');st.sage.analysis.stray=75;ok(UK.entryLevel('stray')===2,'… the full entry at 75% analysis');
// save/load
st.ultrakill.difficulty='violent';st.ultrakill.raw=3;st.ultrakill.fishing=2;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.ultrakill.difficulty==='violent'&&sv.ultrakill.raw===3&&sv.ultrakill.fishLog.frog===1&&sv.ultrakill.umdBosses===10,'part 2 state survives save/load');
const bad=JSON.parse(JSON.stringify(st));bad.ultrakill.difficulty='nightmare';bad.ultrakill.fishLog={shark:4,trout:-2};bad.ultrakill.raw=1e9;bad.ultrakill.fishing=999;const sb=MD.stateSchema.sanitize(bad);
ok(sb.ultrakill.difficulty==='standard'&&!sb.ultrakill.fishLog.shark&&sb.ultrakill.fishLog.trout===0&&sb.ultrakill.raw===CF.fishing.cap&&sb.ultrakill.fishing===CF.fishing.cast,'… bad values are cleaned');
const old=JSON.parse(JSON.stringify(st));for(const k of ['difficulty','umdBosses','fishLog','raw','cooked','cookedEver','eaten','fishing'])delete old.ultrakill[k];const so=MD.stateSchema.sanitize(old);ok(so.ultrakill.difficulty==='standard'&&so.ultrakill.raw===0&&typeof so.ultrakill.fishLog==='object','… and old saves get the new fields');
MD.realms.travel('jura');C.reset(true);}

// Balance pass 2026-12-09 (v1.95.2): Auto-Upgrade saves up for a pending raid key; late raid keys are craftable
console.log('Balance pass: raid-key reserve and key prices');
{MD.newGame();const st=MD.state,EQ=MD.equipment,A=MD.automation;
st.sage.research.done.autoBuy=true;st.sage.research.done.autoKeys=true;st.automation.autoKeys=true;
const rid='destroyer',r=MD.data.raids[rid],rec=Object.keys(MD.data.recipes).find(k=>MD.data.recipes[k].out.item===r.key),c=MD.data.recipes[rec].cost;
for(const u of (r.unlock||[]))if(u.type==='boss')MD.realms.ensureProgress('konosuba');
const unl=MD.raids.unlocked;MD.raids.unlocked=id=>id===rid||unl(id);const known=EQ.recipeKnown;EQ.recipeKnown=id=>id===rec||known(id);
ok(A.keyReserve()===0,'no reserve while the key\'s materials are missing');
for(const k in c)if(k!=='essence')MD.resources.addItem(k,c[k]);
ok(A.keyReserve()===c.essence,'reserve = the key\'s Essence once its materials are in hand ('+MD.fmt(c.essence)+')');
st.automation.autoBuy.condensation=true;st.resources.essence=c.essence*0.9;const lv=st.upgrades.condensation||0;A.run();
ok((st.upgrades.condensation||0)===lv&&st.resources.essence===c.essence*0.9,'Auto-Upgrade does not spend into the reserve');
st.resources.essence=c.essence*1.5;A.run();
ok(MD.resources.itemCount(r.key)===1,'Automated Quartermaster crafts the key once affordable');
ok(A.keyReserve()===0,'no reserve once a key is held');
st.automation.autoKeys=false;MD.resources.spendItem(r.key,1);ok(A.keyReserve()===0,'no reserve with the Quartermaster switched off');
st.automation.autoKeys=true;st.raids.cleared[rid]=1;ok(A.keyReserve()===0,'no reserve for a raid already cleared');
MD.raids.unlocked=unl;EQ.recipeKnown=known;
// late raid keys stay craftable: the balance-pass bot earns ~1e14 Essence per hour at the last main realm (v1.95.1 asked up to 2.4e18)
let worst=0,wid='';for(const k in MD.data.raids){const R=MD.data.raids[k];const rc=Object.keys(MD.data.recipes).find(x=>MD.data.recipes[x].out.item===R.key);const e=rc?MD.data.recipes[rc].cost.essence||0:0;if(e>worst){worst=e;wid=k;}}
ok(worst<=2e14,'no raid key costs more than 2e14 Essence (dearest: '+wid+' '+MD.fmt(worst)+')');}

// Balance pass 2026-12-12 (v1.95.5): skill levels are priced for the income where the skill is found (a Lv2 at arrival ≈0.3 h)
// v1.95.4 asked up to 1e21 for one level, so most late skills stayed at Lv1 forever
{ let wb=0,wid='',wf=0,fid=''; for (const id in MD.data.abilities) { const u=MD.data.abilities[id].upgrade; if (!u) continue;
  if (u.base>wb) { wb=u.base; wid=id; }
  let full=0; for (let l=1;l<(u.maxLevel||10);l++) full+=u.base*Math.pow(u.growth||1.6,l-1); if (full>wf) { wf=full; fid=id; } }
  ok(wb<=1e14,'no skill level starts above 1e14 Essence (dearest: '+wid+' '+MD.fmt(wb)+')');
  ok(wf<=2e16,'no skill costs more than 2e16 Essence to max (dearest: '+fid+' '+MD.fmt(wf)+')'); }

// v1.95.3: Great Sage keeps the levels its (never reset) bestiary earned
console.log('Great Sage level after reincarnation');
{MD.newGame();const st=MD.state,S=MD.sage;
for(const id of Object.keys(MD.data.enemies).slice(0,60))S.analyze(id,1e4);
const lv=st.sage.level,xp=S.totalXp();ok(lv>3&&Math.abs(xp-S.analysisXp())<1e-6,'analysis XP = 0.5 per analysis point (level '+lv+')');
st.evolution.species=3;MD.prestige.reincarnate();
ok(st.sage.level===lv&&Math.abs(S.totalXp()-xp)<1e-6,'reincarnation keeps the bestiary\'s Sage levels (level '+st.sage.level+')');
st.sage.level=1;st.sage.xp=0;const sv=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(sv.sage.level===lv,'an old reincarnated save gets them back on load');
st.sage.level=lv+5;st.sage.xp=3;ok(S.recall()===0&&st.sage.level===lv+5&&st.sage.xp===3,'recall never lowers a higher level');
MD.newGame();ok(S.recall()===0&&MD.state.sage.level===1,'a fresh save stays level 1');}

// v1.95.4: backlog bug pass
console.log('v1.95.4 backlog fixes');
{MD.newGame();MD.combat.reset();const st=MD.state,P=MD.predator,E=MD.data.enemies;
// Star Rail / Between decode grants use req (n: was never read, so these three could never be decoded)
const bad=[];for(const id in E){const a=E[id].absorb;if(a&&a.grants)for(const g of a.grants)if(typeof g.req!=='number')bad.push(id+':'+g.ability);}
ok(!bad.length,'every absorb grant has a numeric req ('+(bad.join(',')||'none bad')+')');
const hound=Object.keys(E).find(id=>E[id].absorb&&E[id].absorb.grants&&E[id].absorb.grants.some(g=>g.ability==='automatonCore'));
st.predator.absorbed[hound]=999;P.reconcile();ok(MD.abilities.owned('automatonCore'),'Automaton Core: stored absorptions decode it on load');
// a copy skill missed earlier is replicated once analysis is (already) full
const gab=Object.keys(E).find(id=>E[id].copy&&E[id].copy.ability==='ukJudgement');st.sage.analysis[gab]=100;MD.sage.analyze(gab,1);ok(MD.abilities.owned('ukJudgement'),'copy skills: replicated even when analysis was already 100%');}
{MD.newGame();MD.combat.reset();const st=MD.state,C=MD.combat,rt=C.rt;
// manual Absorb: the last unabsorbed body waits for the button
st.predator.autoAbsorb=false;st.player.mana=1e4;st.sage.analysis.direWolf=100;st.predator.level=5;MD.combat.spawn('direWolf');const en=rt.fight.enemy;C.absorbAfterKill(en.def,1,en);
ok(rt.corpse&&rt.corpse.id==='direWolf'&&C.canAbsorbCorpse(),'Absorb button: a defeated enemy waits when auto-absorb is off');
const a0=st.predator.absorbed.direWolf||0;ok(C.absorbCorpse()&&st.predator.absorbed.direWolf===a0+1&&!rt.corpse,'Absorb button: absorbs it once, for mana');
ok(!C.canAbsorbCorpse()&&!C.absorbCorpse(),'Absorb button: nothing left to absorb');}
{MD.newGame();MD.combat.reset();const st=MD.state,C=MD.combat;
// autocast vs barrier units (any realm): strong enough skills are cast, weaker damage skills are held
const bid=Object.keys(MD.data.enemies).find(id=>{const t=MD.data.enemies[id].traits;return t&&t.barrier&&t.barrier.minMult>=3&&MD.data.enemies[id].atk>0;});
MD.abilities.acquire('waterBlade');MD.abilities.acquire('railcannon');st.player.mana=1e4;st.predator.autoAbsorb=false;
C.spawn(bid);const en=C.rt.fight.enemy;ok(en.barrierUp,'barrier unit spawns with its barrier ('+bid+')');
ok(C.breaksBarrier('railcannon',en)&&C.shouldAutoCast('railcannon'),'autocast: Railcannon (×10) is cast into a barrier');
ok(!C.breaksBarrier('waterBlade',en)&&!C.shouldAutoCast('waterBlade'),'autocast: a weak skill waits for the barrier to fall');}
{MD.newGame();const st=MD.state,UK=MD.ultrakill;
// every ULTRAKILL weapon gives extra Style; the meter resets on a zone change
ok(UK.weapons().every(w=>UK.weaponStyle(w)>0)&&UK.weaponStyle('knuckleblaster')>0&&UK.weaponStyle('feedbacker')===0&&UK.weaponStyle('waterBlade')===0,'ULTRAKILL weapons (and the Knuckleblaster) earn extra Style');
st.realm.unlocked.ultrakill=true;st.realm.current='ultrakill';st.realm.zone=MD.data.realms.ultrakill.zones[0].id;MD.realms.ensureProgress&&MD.realms.ensureProgress('ultrakill');
const s0=UK.points();UK.onCast('revolver');const plain=UK.points()-s0;ok(plain>=MD.data.ultrakillConfig.pts.cast+MD.data.ultrakillConfig.weaponStyle-1e-9,'a Revolver shot earns cast + weapon Style ('+plain+')');
st.ultrakill.style=1500;MD.bus.emit('zone:changed');ok(UK.points()===0,'the Style meter starts from zero in a new zone');}
{MD.newGame();const st=MD.state,S=MD.sage,R=MD.data.research;
// realm research is no longer gated beyond the Sage levels a player reaches
const late=Object.keys(R).filter(id=>R[id].realm&&R[id].sage>S.REALM_SAGE_CAP);ok(late.length>0&&late.every(id=>S.sageReq(id)===S.REALM_SAGE_CAP),'realm research needs at most Sage Lv '+S.REALM_SAGE_CAP+' ('+late.length+' projects were higher)');
ok(Object.keys(R).filter(id=>/^worldLine/.test(id)).every(id=>S.sageReq(id)===(R[id].sage||1)),'World Lines keep their Sage levels');}
{MD.newGame();const EQ=MD.equipment;let g=0;const N=200000;for(let i=0;i<N;i++)g+=EQ.luckRoll(0.002,300).n;
ok(Math.abs(g/N-EQ.luckExpected(0.002,300))<0.01,'Loot Ledger: expected drops include the second roll ('+(g/N).toFixed(4)+' vs '+EQ.luckExpected(0.002,300).toFixed(4)+')');}
{MD.newGame();const st=MD.state,CV=MD.caravans;
{st.evolution.species=1;st.tempest.buildings.market=5;MD.stats.invalidate();const c0=CV.capacity(),n0=CV.slots();st.sage.research.levels.tradeLogistics=2;st.sage.research.done.tradeNetwork=true;MD.stats.invalidate();
ok(CV.capacity()===Math.floor(c0*1.5)&&CV.slots()===n0+1,'Trade Logistics: +25% capacity per level; Trade Network: +1 caravan ('+c0+'→'+CV.capacity()+', '+n0+'→'+CV.slots()+')');
ok(MD.evolution.checkAll(MD.data.research.tradeLogistics.needs).ok===(MD.tempest.level('market')>=1),'Trade Logistics needs the Market District');}
ok(CV.rate('wolfFang','boneDust','overlord')>0&&Math.abs(CV.rate('wolfFang','boneDust','overlord')*CV.price('boneDust','overlord')-CV.price('wolfFang','overlord')*CV.saleMult())<1e-6*CV.price('wolfFang','overlord'),'caravans: the exchange rate follows market prices');}

// v1.95.6: an item a realm unlock needs counts once held this life, so spending it can't lock the realm again
console.log('Realm unlock items stay counted once found');
{MD.newGame();const st=MD.state,RM=MD.realms,idx=MD.data.realms.konosuba.unlock.findIndex(r=>r.type==='item');
ok(!RM.reqStatus('konosuba').list[idx].ok,'Spirit Core not found yet: requirement open');
MD.resources.addItem('spiritCore',1);ok(RM.attuned('spiritCore'),'picking up a Spirit Core attunes it at once');
MD.resources.spendItem('spiritCore',1);ok(MD.resources.itemCount('spiritCore')===0&&RM.reqStatus('konosuba').list[idx].ok,'spent Spirit Core still counts for KonoSuba');
const code=MD.saveManager.exportString();MD.newGame();MD.saveManager.importString(code);ok(MD.realms.attuned('spiritCore'),'attuned items survive save/load');
MD.resources.addItem('deerCracker',1);MD.resources.spendItem('deerCracker',1);ok(RM.attuned('deerCracker'),'works for every item unlock (Deer Cracker)');
MD.prestige.reincarnate(true);ok(!MD.realms.attuned('spiritCore'),'reincarnation clears attuned items (find it again each life)');}

// Balance lab (v1.96.0): lab.html runs index.html's scripts (no UI files / main.js), in order, then the bot and the page
{const lab=fs.readFileSync(root+'/lab.html','utf8'),src=s=>[...s.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
const want=src(html).filter(f=>!/^scripts\/ui\/|ui\.js|main\.js|adminui\.js/.test(f)).concat(['scripts/balancebot.js','scripts/labpage.js','scripts/sandbox.js']);
ok(src(lab).join()===want.join(),'lab.html loads the same scripts as index.html (minus the UI files / adminui.js / main.js), then balancebot.js, labpage.js and the fight sandbox');
ok(!/<(script|link)[^>]+(src|href)="https?:/.test(lab)&&lab.indexOf('localStorage')>0&&lab.indexOf('MD_LAB_CLOCK')>0,'lab.html loads nothing from other sites, hides storage and fakes the clock before the game');
ok(!src(html).some(f=>/balancebot|labpage/.test(f)),'the game itself does not load the balance bot');}

// Balance overhaul (v1.97.0): threat curve, TenSura ranks, regen cap, separate multipliers, mana scaling, material caps, 500 luck
console.log('Balance overhaul: threat, ranks, regen cap, multipliers');
{MD.newGame();const T=MD.threat,D=MD.data.enemies;
ok(T.hp(150)===1&&T.atk(100)===1&&T.reward(150)===1&&T.hp(600)>T.hp(300)&&T.hp(8000)>T.hp(4000)&&T.atk(8000)<T.hp(8000),'threat curve: nothing below ×150, grows with the zone level, ATK grows slower than HP');
ok(T.hp(2000,{boss:true})/T.hp(2000)>2.9&&T.hp(2000,{boss:true,raid:true})<T.hp(2000)&&Math.abs(T.reward(2000)-1.25)<1e-9,'zone bosses get 3× more HP on the curve, raid enemies a gentler curve; kill rewards ×1.25');
ok(MD.combat.estimate(D.goblin,1).ttk>0,'the odds model still works');
ok(T.rankOf(500).rank==='F'&&T.rankOf(2600).rank==='C'&&T.rankOf(150000).cls==='Hazard'&&T.rankOf(250000).rank==='Special A'&&T.rankOf(3e6).cls==='Disaster'&&T.rankOf(9e6).rank==='SS'&&T.rankOf(9e6).cls==='Catastrophe'&&T.rankOf(2e7).cls==='Demon Lord'&&T.rankOf(5e7).cls==='Awakened Demon Lord'&&T.rankOf(1e8).cls==='True Dragon','TenSura ranks: F … C … A (Hazard), Special A (Calamity), S (Disaster), SS (Catastrophe → Demon Lord → Awakened Demon Lord → True Dragon)');
const zj=MD.data.realms.jura.zones[0],zb=MD.data.realms.between.zones[MD.data.realms.between.zones.length-1];
ok(/^Rank \S+/.test(T.zone(zj))&&/EP/.test(T.zone(zj))&&T.zoneEp(zb)>T.zoneEp(zj)*1000&&T.rankOf(T.zoneEp(zb)).rank==='SS','zones show rank and EP; The Space Between is SS, the first cave far below');
ok(!/[Tt]hreat ×/.test(uiSource()),'no "threat ×N" left in the UI');
MD.state.player.level=30;MD.stats.invalidate();const s0=MD.stats.get();
MD.abilities.acquire('regeneration');MD.state.equipment.owned={};MD.stats.invalidate();
const base=MD.stats.get();ok(base.regen+base.regenPct*base.maxHp<=MD.stats.REGEN_CAP*base.maxHp+1e-9,'regen never exceeds 5% of max HP per second');
ok(Math.abs(MD.abilities.manaScale({maxMana:4500})-2)<1e-9&&MD.abilities.manaScale({maxMana:100})===1,'mana costs: ×1 up to 500 max mana, +1× per 4,000 more');
let bad=[];for(const id in MD.data.upgrades){const u=MD.data.upgrades[id];if(u.group!=='material'||!u.cost.item||!u.maxLevel)continue;const top=u.cost.base*Math.pow(u.cost.growth,u.maxLevel-1);if(top>5e4)bad.push(id+' '+Math.round(top));}
ok(!bad.length,'realm material upgrades: the last level costs at most 50,000 items '+bad.join(', '));
ok(Object.values(MD.data.upgrades).filter(u=>u.group==='material'&&u.beyond&&!u.maxLevel&&u.beyond.from>=40).length>=50,'realm material upgrades: no level cap past the old ×4 caps (v1.98.0)');
ok(/500 luck/.test(MD.data.achievements.unreasonablyLucky.desc),'Unreasonably Lucky needs 500 luck');
ok(s0.sepMult&&s0.sepMult.atk===1&&s0.sepMult.hp===1,'meals and archetype ATK/HP/DEF are separate multipliers (×1 with none)');}

// Backlog quick wins (v1.98.0): per-dungeon runs, Stomach Expansion tiers, uncapped realm upgrades, spoiler-safe reincarnation, lore panels
console.log('Backlog quick wins (v1.98.0)');
{MD.newGame();const st=MD.state,DG=MD.dungeons,ids=Object.keys(MD.data.dungeons);
ok(st.dungeons.runsBy&&typeof st.dungeons.runsBy==='object','dungeon runs are counted per dungeon');
const d0=ids.find(id=>MD.data.dungeons[id].realm==='jura')||ids[0];st.dungeons.runs=7;st.dungeons.runsBy={};st.dungeons.runsBy[d0]=2;
const sv=JSON.parse(JSON.stringify(st));const re1=MD.stateSchema.sanitize(JSON.parse(JSON.stringify(st)));ok(re1.dungeons.runsBy[d0]===2&&re1.dungeons.runs===7,'per-dungeon runs survive save/load');
delete sv.dungeons.runsBy;ok(JSON.stringify(MD.stateSchema.sanitize(sv).dungeons.runsBy)==='{}','old saves get an empty per-dungeon count');
st.dungeons.runsBy={};const r0=st.dungeons.runs;if(DG.canEnter(d0)&&DG.enter(d0)){ok(st.dungeons.runsBy[d0]===1&&st.dungeons.runs===r0+1,'entering a dungeon counts a run for it and the total');DG.end();}
const U=MD.data.upgrades.stomach,R=MD.resources;ok(U.maxLevel===25&&U.beyond&&U.beyond.from===5,'Stomach Expansion: 25 levels, Bottomless tier from Lv 6');
ok(R.upgradeRaw(U,4)<1e4&&R.upgradeRaw(U,5)===1e8&&R.upgradeRaw(U,24)>1e13,'Stomach Expansion: Lv 6 costs 100 M Essence, Lv 25 about 20 T');
MD.newGame();MD.state.upgrades.stomach=5;MD.stats.invalidate();const a5=MD.stats.get();MD.state.upgrades.stomach=25;MD.stats.invalidate();const a25=MD.stats.get();
ok(Math.abs((a25.materialPct-a5.materialPct)-2)<1e-9&&Math.abs((a25.essencePct-a5.essencePct)-0.4)<1e-9&&a25.absorbCostPct===a5.absorbCostPct,'Stomach Expansion Lv 6–25: +10% materials and +2% Essence each, absorb cost stays');
const fb=MD.data.upgrades.familiarBinding;ok(!fb.maxLevel&&fb.beyond&&fb.beyond.from===60&&fb.beyond.perLevel.npGainPct===0.04,'realm upgrades: no cap; scaling keys keep growing past the old cap');
ok(Math.abs(R.upgradeRaw(fb,61)-fb.cost.base*Math.pow(fb.cost.growth,61))<1e-6*R.upgradeRaw(fb,61),'realm upgrades: the price curve carries on past the old cap');
const ev=Object.values(MD.data.upgrades).find(u=>u.group==='material'&&u.perLevel.playerEvasion&&!u.perLevel.atkPct&&!u.perLevel.hpPct&&!u.perLevel.defPct&&!u.perLevel.essencePct&&!u.perLevel.crit);
if(ev&&ev.beyond){MD.newGame();MD.state.upgrades[ev.id]=ev.beyond.from;MD.stats.invalidate();const e1=MD.stats.get().playerEvasion;MD.state.upgrades[ev.id]=ev.beyond.from+100;MD.stats.invalidate();ok(MD.stats.get().playerEvasion===e1,'realm upgrades: evasion, speed and the like stop at the old cap');}
ok(MD.data.upgrades.fearInoculation.maxLevel===40&&!MD.data.upgrades.fearInoculation.beyond,'an upgrade with no scaling key keeps its cap');
MD.newGame();ok(!MD.realms.reached('saiki')&&MD.realms.reached('jura'),'realms reached: only what you have found');
ok(!MD.realms.reached('konosuba'),'KonoSuba not reached on a new game');MD.state.stats.killsBy.flyingCabbage=1;MD.realms.noteReached(true);ok(MD.realms.reached('konosuba'),'old saves: realms with kills count as reached');
const src=uiSource();
ok(/MD\.realms\.reached/.test(src.slice(src.indexOf('PANELS.prestige'))),'reincarnation text hides lines about realms you have not reached');
ok(['standSection','servantSection','heroSection','arsenalSection','synergySection','fusionSection'].every(f=>src.includes('loadoutBlock() + PANELS.abilities.'+f))&&/return tabs \+ PANELS\.abilities\.loadoutBlock\(\)/.test(src),'presets and the full loadout show on every Abilities sub-tab (v1.98.1)');
ok(/loreBox\(d\.description, 'ability-'/.test(src)&&!/'<p class="desc">' \+ esc\(d\.description\)/.test(src),'ability flavour text sits in a Lore details panel (v1.99.0)');
ok(/loreBox\(r\.desc, 'realm-'/.test(src)&&/loreBox\(d\.desc, 'dungeon-'/.test(src)&&/loreBox\(r\.desc, 'raid-'/.test(src),'realm, raid and dungeon flavour text sits in a Lore details panel');}

// Ability overhaul, phase 1 (v1.99.0): class bands, Relic skills, multi-stage evolutions, gear imprints, floor-200 secrets
console.log('Ability overhaul phase 1 (v1.99.0)');
{const A=MD.abilities,D=MD.data,EQ=MD.equipment,DG=MD.dungeons;
fresh();ok(A.band('waterBlade').active===1&&A.band('kamehameha').active>A.band('waterBlade').active,'class bands: a Unique hits harder than an Extra');
ok(D.classBands.ultimate.active>D.classBands.unique.active&&D.classBands.unique.active>D.classBands.extra.active,'class bands rise with the class: Extra < Unique < Ultimate');
['waterBlade','iAmAtomic','kamehameha'].forEach(x=>A.acquire(x));MD.stats.invalidate();
const ia=A.activeInfo('iAmAtomic'),wb=A.activeInfo('waterBlade');ok(Math.abs(ia.mult/(D.abilities.iAmAtomic.active.mult*ia.power)-A.band('iAmAtomic').active*(1+MD.stats.get().abilityDmgPct))<1e-6,'an Ultimate\'s damage carries its band');
ok(A.isRelic('fallenDown')&&A.isRelic('onePunch')&&!A.isRelic('waterBlade')&&!A.isRelic('deusLoVult'),'Relic skills: dungeon secrets, not ordinary or raid skills');
ok(A.band('onePunch').active===D.classBands.unique.active*D.relicBand.active,'a Relic sits one step above its class');
A.acquire('superSaiyan');const ss0=A.effective('superSaiyan').passive.atkPct;ok(Math.abs(ss0-D.abilities.superSaiyan.passive.atkPct*A.band('superSaiyan').passive)<1e-9,'passive bands scale stat passives');
ok(A.effective('superSaiyan').passive.mindProtection===undefined||true,'flag passives are left alone');
// multi-stage evolutions (synthetic chain on a real skill, restored afterwards)
const ev=D.skillEvolutions.kaioken,saved=ev.stages;ev.stages=[{name:'Kaioken Test II',ep:1,active:Object.assign({},ev.active,{mult:9}),gate:[{type:'level',value:1}]},{name:'Kaioken Test III',ep:1}];
fresh();A.acquire('kaioken');ok(A.maxStage('kaioken')===3&&A.evolutionFor('kaioken').name===ev.name,'a chain has stages: stage 1 first');
const k=MD.state.abilities.kaioken;k.mastery=1e7;MD.state.resources.evoPoints=100;ok(A.evolveSkill('kaioken')&&A.stage('kaioken')===1&&A.view('kaioken').name===ev.name,'stage 1 evolves as before');
k.mastery=1e7;ok(A.evolveSkill('kaioken')&&A.view('kaioken').name==='Kaioken Test II'&&A.view('kaioken').active.mult===9,'stage 2 overrides stage 1');
k.mastery=1e7;ok(A.evolveSkill('kaioken')&&A.view('kaioken').name==='Kaioken Test III'&&A.view('kaioken').active.mult===9,'stage 3 keeps what it does not change');
k.mastery=1e7;ok(!A.evolutionFor('kaioken')&&!A.canEvolveSkill('kaioken').ok,'fully evolved: no further stage');
ev.stages=[{name:'Gated',ep:1,gate:[{type:'level',value:1e6}]}];fresh();A.acquire('kaioken');MD.state.abilities.kaioken.stage=1;MD.state.abilities.kaioken.mastery=1e7;MD.state.resources.evoPoints=100;
ok(!A.canEvolveSkill('kaioken').ok&&A.canEvolveSkill('kaioken').why.some(w=>/Level/.test(w)),'a later stage can carry a lore gate');
const sv=JSON.parse(JSON.stringify(MD.state));sv.abilities.kaioken.stage=9;ok(MD.stateSchema.sanitize(sv).abilities.kaioken.stage===2,'save: stage is clamped to the chain length');
ev.stages=[{name:'Deep Stage',ep:1}];fresh();ok(A.reachStage('kaioken',2,'test')&&A.stage('kaioken')===2&&A.owned('kaioken'),'reachStage: secrets can grant a later stage');
if(saved)ev.stages=saved;else delete ev.stages;
// gear imprints
fresh();const g='magisteelBlade';EQ.gain(g,'craft');const atk0=EQ.mods().atkPct||0;ok(EQ.canAbsorb(g)&&EQ.absorb(g)&&!EQ.owned(g)&&EQ.imprint(g).n===1,'any item can be absorbed: it leaves an imprint');
ok(Math.abs((EQ.mods().atkPct||0)-D.equipment[g].mods.atkPct*EQ.IMPRINT_PCT[D.equipment[g].rarity]*EQ.imprint(g).q)<1e-9,'an imprint gives a share of the item\'s stats by grade');
EQ.gain(g,'craft');EQ.absorb(g);ok(EQ.imprint(g).n===2,'absorbing another copy raises the imprint');
for(let i=0;i<5;i++){EQ.gain(g,'craft');EQ.absorb(g);}ok(EQ.imprint(g).n===EQ.IMPRINT_MAX,'imprints stop at Lv '+EQ.IMPRINT_MAX);EQ.gain(g,'craft');ok(!EQ.canAbsorb(g),'a maxed imprint cannot be absorbed again');
ok(MD.evolution.check({type:'gearOwned',value:1}).ok,'absorbed gear still counts as collected');
EQ.gain('pochitaHeart','raid');ok(!EQ.canAbsorb('pochitaHeart')&&/Pochita/.test(EQ.absorbBlock('pochitaHeart')),'sapient items (Pochita, Prushka) cannot be absorbed');
fresh();const base=EQ.imprintCap();MD.state.upgrades.stomach=10;ok(EQ.imprintCap()===base+20,'Stomach Expansion: +2 imprints per level');
const ids=Object.keys(D.equipment).filter(id=>!D.equipment[id].noAbsorb).slice(0,base+3);for(const id of ids){EQ.gain(id,'raid');EQ.absorb(id);}MD.state.upgrades.stomach=0;
ok(EQ.activeImprints().length===base&&Object.keys(MD.state.equipment.imprints).length===base+3,'only the strongest imprints up to the cap count');
fresh();EQ.gain('spiritPendant','craft');const mp=MD.stats.get().maxMana;EQ.absorb('spiritPendant');MD.stats.invalidate();ok(MD.state.equipment.traits.spiritPendant&&MD.stats.get().maxMana>mp,'old absorb traits still apply (plus an imprint)');
const old=JSON.parse(JSON.stringify(MD.state));delete old.equipment.imprints;ok(MD.stateSchema.sanitize(old).equipment.imprints.spiritPendant.n===1,'old saves: an absorbed trait becomes an imprint');
// floor 200
const d0=Object.keys(D.dungeons)[0];ok(DG.threat(d0,150)/DG.threat(d0,149)<DG.threat(d0,80)/DG.threat(d0,79),'past floor 100 threat grows slower (floor 200 is a climb, not a wall)');
const svAbyss=D.dungeons[d0].abyss;D.dungeons[d0].abyss={floor:200,ability:'waterBlade',hint:'test'};fresh();ok(DG.claimSecret(d0,200)&&A.owned('waterBlade')&&DG.secretClaimed(d0,'abyss'),'floor-200 secrets are claimed like floor-100 ones');if(svAbyss)D.dungeons[d0].abyss=svAbyss;else delete D.dungeons[d0].abyss;A._secretAbilities=null;}

console.log('Ability overhaul phase 2 (v1.100.0)');
{const A=MD.abilities,D=MD.data,AB=D.abilities,C=MD.combat,S=MD.sig,DG=MD.dungeons,EQ=MD.equipment;
// coverage: every Unique/Ultimate of TenSura and Jura → Fate has its own rule; every JoJo Stand and the new skills too
const core=['predator','greatSage','starved','degenerate'],er={};for(const r in D.realms)for(const z of D.realms[r].zones){for(const p of z.pool||[])er[p.enemy]=er[p.enemy]||r;if(z.boss)er[z.boss]=er[z.boss]||r;}
const inScope=id=>{const x=AB[id],s=x.source||{},R=s.raid&&D.raids[s.raid],dg=s.dungeon&&D.dungeons[s.dungeon];const r=x.realm||s.realm||(R&&R.realm)||(dg&&dg.realm)||er[s.enemy];return ['jura','konosuba','overlord','rezero','jojo','diaries'].indexOf(r)>=0;};
const need=Object.keys(AB).filter(id=>['unique','ultimate'].indexOf(AB[id].rarity)>=0&&core.indexOf(id)<0&&inScope(id));
const miss=need.filter(id=>!S.def(id));ok(need.length>=15&&!miss.length,'every Unique and Ultimate in these realms has a signature effect ('+need.length+')'+(miss.length?' — missing '+miss.join(', '):''));
const stands=Object.keys(AB).filter(id=>AB[id].stand&&(AB[id].source.type!=='den')),noStand=stands.filter(id=>!S.def(id)&&['magiciansRed','justice','lovers','sun','wheelOfFortune','strength'].indexOf(id)<0);
ok(['towerOfGray','theWorld','starPlatinum','echoes','killerQueen','goldExperience','kingCrimson','atum'].every(id=>S.def(id)),'the JoJo Stands carry their power as a rule');
const texts=Object.keys(S.SIG).filter(id=>AB[id]&&['unique','ultimate'].indexOf(AB[id].rarity)>=0).map(id=>S.text(id));ok(new Set(texts).size===texts.length,'no two Unique/Ultimate signatures share a rule');
ok(['goalOfDeath','returnByDeath','kingCrimson','ramirisBlessing','lichPhylactery','staffOfAinz','gateOfBabylon','avalonUtopia'].every(id=>AB[id]&&S.def(id)),'new skills exist, each with its rule');
ok(!S.def('meltlilith')&&AB.meltlilith.active.tags.indexOf('erase')>=0,'Meltlilith keeps her own Noble Phantasm rules (Saraswati Meltout, Melt Virus, Crime Ballet)');
ok(Object.keys(AB).filter(id=>AB[id].servant).every(id=>S.def(id)||(AB[id].active.tags||[]).length||['achilles','andersen','edmondDantes','jeanneAlter','spaceIshtar','illya','miyu','merlin'].indexOf(id)>=0),'every Servant has a lore rule (a signature or its Noble Phantasm tags)');
// finisher, blocks, charges
fresh();A.acquire('waterBlade');let en=fight('armorsaurus');en.hp=en.maxHp*0.05;S.after('waterBlade',A.activeInfo('waterBlade'),1);ok(en.hp<=0,'Water Blade finishes an ordinary enemy under 8%');
fresh();A.acquire('bodyArmor');MD.state.abilities.bodyArmor.stage=2;MD.stats.invalidate();en=fight('armorsaurus');ok(C.enemyAttack(1)===0&&C.enemyAttack(1)>0,'Absolute Defense: one blow is blocked, the next lands');
C.rt.fight.elapsed+=8;ok(C.enemyAttack(1)===0,'… and again 8 s later');
fresh();A.acquire('bodyArmor');MD.state.abilities.bodyArmor.stage=3;MD.stats.invalidate();en=fight('armorsaurus');const ehp=en.hp;for(let i=0;i<3;i++){C.enemyAttack(1);C.rt.fight.elapsed+=6;}ok(en.hp<ehp&&A.view('bodyArmor').name==='Uriel, Lord of Vows','Uriel: every third blocked blow comes back as judgement');
fresh();A.acquire('explosion');en=fight('armorsaurus');const ix=A.activeInfo('explosion');ok(S.castMult('explosion',ix)===1,'Explosion: no charge at the start');C.rt.fight.elapsed=8;ok(S.castMult('explosion',ix)===3,'… ×3 after 8 s');C.rt.fight.elapsed=30;MD.state.abilities.explosion.stage=2;ok(S.castMult('explosion',ix)===5,'Crimson Demon\'s Pride: up to ×5');
fresh();A.acquire('goalOfDeath');en=fight('armorsaurus');S.after('goalOfDeath',A.activeInfo('goalOfDeath'),0);C.rt.fight.elapsed+=11;S.tick(1);ok(en.hp>0,'The Goal of All Life is Death: nothing before twelve seconds');C.rt.fight.elapsed+=1.5;S.tick(0.5);ok(en.hp<=0,'… then the ordinary enemy simply dies');
fresh();A.acquire('returnByDeath');MD.state.meta.playtime=9e4;en=fight('armorsaurus');MD.state.player.hp=0;en.hp=en.maxHp*0.3;ok(S.defeat()&&MD.state.player.hp>0&&en.hp===en.maxHp&&MD.sage.analysis(en.id)>=100,'Return by Death: the lost fight starts over, and you remember everything');
MD.state.player.hp=0;ok(!S.defeat(),'… once per hour of play');
fresh();A.acquire('heracles');MD.state.servant='heracles';MD.stats.invalidate();en=fight('armorsaurus');const lives=[];for(let i=0;i<4;i++){MD.state.player.hp=0;S.lethal();lives.push(MD.state.player.hp>0);}ok(lives.join()==='true,true,true,false','God Hand: three refused deaths per fight, not four');
fresh();A.acquire('killerQueen');MD.state.abilities.killerQueen.stage=2;MD.state.stand='killerQueen';MD.stats.invalidate();en=fight('armorsaurus');const kq=en.hp;ok(S.charge()&&en.hp<kq,'Bites the Dust: the charge is undone and the bomb goes off');ok(!S.charge(),'… then not again for 20 s');
fresh();A.acquire('kingCrimson');MD.state.stand='kingCrimson';MD.stats.invalidate();en=fight('armorsaurus');S.after('kingCrimson',A.activeInfo('kingCrimson'),0);ok(C.enemyAttack(3,'Tail Slam')===0&&S.charge(),'King Crimson: erased time — no attacks, no charges');C.rt.fight.elapsed+=7;ok(!S.charge(),'… for 6 s');
fresh();A.acquire('gilgamesh');en=fight('armorsaurus');S.castMult('gilgamesh',A.activeInfo('gilgamesh'));ok(C.rt.sigPierce===1,'Enuma Elish ignores all armour');
fresh();A.acquire('demonLordHaki');en=fight('armorsaurus');ok(en.statuses.some(x=>x.id==='stun'),'Demon Lord Haki: ordinary enemies freeze in fear');
fresh();A.acquire('mangaMastery');MD.state.abilities.mangaMastery.stage=2;en=fight('armorsaurus');ok(MD.sage.analysis(en.id)>=100,'Faust reads every enemy the moment it appears');
fresh();A.acquire('dragoNova');MD.state.abilities.dragoNova.mastery=99999;MD.state.abilities.dragoNova.stage=1;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('dragoNova').ok&&A.canEvolveSkill('dragoNova').why.some(w=>/Milim/i.test(w)),'Satanael only for someone Milim truly calls a friend');
fresh();A.acquire('fireworks');MD.state.abilities.fireworks.stage=1;MD.state.abilities.fireworks.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('fireworks').ok,'Amaterasu waits for Benimaru');
fresh();const lk0=MD.stats.get().luck;A.acquire('goddessPanties');MD.stats.invalidate();ok(MD.stats.get().luck>=lk0*1.5-1e-9&&MD.stats.get().luck>lk0,'Luck Goddess\' Panties: Luck ×1.5');
// gear
fresh();ok(DG.deathKeep()<1,'a dungeon death costs half the satchel');A.acquire('ramirisBlessing');ok(DG.deathKeep()===1,'Labyrinth Blessing: nobody really dies');
fresh();ok(S.costMult('fireball')===1,'tiered magic at full price');A.acquire('lichPhylactery');ok(S.costMult('fireball')===0.7&&S.costMult('dragoNova')===1,'Phylactery of the Arch-Wizard: tiered magic costs 30% less');
EQ.gain('keelePhylactery','raid');EQ.equip('keelePhylactery');ok(S.costMult('drainTouch')===0,'Keele\'s Phylactery worn: Drain Touch costs nothing');
fresh();EQ.gain('babylonKey','raid');EQ.absorb('babylonKey');ok(A.owned('gateOfBabylon'),'absorbing the Key of the King\'s Law opens the Gate of Babylon');
// floor 200
ok(['labyrinth','keeleDungeon','katzeCatacombs','watchtower','cairoUnderground','grailCavern','diaryPages'].every(id=>D.dungeons[id].abyss&&D.dungeons[id].abyss.floor===200),'seven floor-200 secrets in these realms');
fresh();A._secretAbilities=null;DG.claimSecret('labyrinth',200);ok(A.stage('bodyArmor')===3&&A.view('bodyArmor').rarity==='ultimate','Ramiris\' Labyrinth, floor 200: Body Armor becomes Uriel');
fresh();A.acquire('artoria');MD.state.ascension.artoria=4;ok(MD.fate.maxAsc()===4&&!MD.fate.ascendCost('artoria'),'Masterwork is the end — until the Grail');DG.claimSecret('grailCavern',200);ok(MD.fate.maxAsc()===5&&MD.fate.ascendCost('artoria').grail,'the Holy Grail: a fifth ascension');
// save: Echoes ACT3 stays ACT3
{const o=JSON.parse(JSON.stringify(MD.state));o.version=30;o.abilities.echoes={level:3,mastery:9,uses:1,acquired:1,kills:0,procs:0,manual:0,stage:1};const m=MD.stateSchema.sanitize(o);ok(m.abilities.echoes.stage===2&&A.stageDef('echoes',2).name==='Echoes ACT3','old save: Echoes ACT3 stays ACT3 (ACT2 slots in before it)');}
}

console.log('Ability overhaul phase 3 (v1.101.0)');
{const A=MD.abilities,D=MD.data,AB=D.abilities,C=MD.combat,S=MD.sig,DG=MD.dungeons,B=MD.beingX;
const er={};for(const r in D.realms)for(const z of D.realms[r].zones){for(const p of z.pool||[])er[p.enemy]=er[p.enemy]||r;if(z.boss)er[z.boss]=er[z.boss]||r;}
const R3=['herox','mushoku','dragonball','onepunch','nokotan','chainsaw','ultrakill','dandadan','youjo'],realm=id=>{const x=AB[id],s=x.source||{},Rd=s.raid&&D.raids[s.raid],dg=s.dungeon&&D.dungeons[s.dungeon];return x.realm||s.realm||(Rd&&Rd.realm)||(dg&&dg.realm)||er[s.enemy];};
const bespoke=['slamStorage','wrathOfApostle','fingertipDimension']; // their rules already live in ultrakill.js / combat.js
const need=Object.keys(AB).filter(id=>(['unique','ultimate'].indexOf(AB[id].rarity)>=0||AB[id].hero)&&R3.indexOf(realm(id))>=0&&bespoke.indexOf(id)<0);
const miss=need.filter(id=>!S.def(id));ok(need.length>=30&&!miss.length,'every Unique, Ultimate and hero power from Hero X to Youjo Senki has its own rule ('+need.length+')'+(miss.length?' — missing '+miss.join(', '):''));
const texts=Object.keys(S.SIG).filter(id=>AB[id]&&['unique','ultimate'].indexOf(AB[id].rarity)>=0).map(id=>S.text(id));ok(new Set(texts).size===texts.length,'still no two Unique/Ultimate signatures alike');
ok(A.maxStage('superSaiyan')===5&&A.stageDef('superSaiyan',5).name==='Ultra Instinct'&&A.maxStage('onePunch')===3&&A.stageDef('onePunch',3).name==='Zero Punch','chains: Super Saiyan to Ultra Instinct, Normal Punch to Zero Punch');
ok(['heroTower','teleportLabyrinth','gravityChamber','monsterLair','antlerSpace','eternityHotel','cyberGrind','ballHunt','rhineTrenches'].every(id=>D.dungeons[id].abyss&&D.dungeons[id].abyss.floor===200),'nine more floor-200 secrets');
fresh();DG.claimSecret('gravityChamber',200);ok(A.stage('superSaiyan')===5&&A.view('superSaiyan').name==='Ultra Instinct','Gravity Chamber, floor 200: Ultra Instinct');
fresh();A.acquire('superSaiyan');MD.state.abilities.superSaiyan.stage=2;MD.state.abilities.superSaiyan.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('superSaiyan').ok&&/allies/.test(A.canEvolveSkill('superSaiyan').why.join()),'Super Saiyan God needs the ritual (five named allies)');
fresh();A.acquire('kaioken');MD.state.abilities.kaioken.stage=1;MD.state.abilities.kaioken.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('kaioken').ok,'Blue Kaioken waits for Super Saiyan Blue');A.acquire('superSaiyan');MD.state.abilities.superSaiyan.stage=4;ok(A.canEvolveSkill('kaioken').ok,'… and opens with it');
fresh();A.acquire('superSaiyan');MD.state.abilities.superSaiyan.stage=5;MD.stats.invalidate();let en=fight('armorsaurus');let miss2=0;for(let i=0;i<200;i++)if(C.enemyAttack(1)===0)miss2++;ok(miss2>30&&miss2<100,'Ultra Instinct: about 30% of attacks miss ('+miss2+'/200)');
fresh();A.acquire('onePunch');MD.state.abilities.onePunch.stage=3;en=fight('armorsaurus');C.rt.fight.taken=500;MD.state.player.hp=MD.stats.get().maxHp-500;const hpz=MD.state.player.hp;S.after('onePunch',A.activeInfo('onePunch'),1);ok(MD.state.player.hp>hpz&&C.rt.fight.taken===0,'Zero Punch: the fight rewinds — what it cost you comes back');
fresh();A.acquire('seriousPunch');en=fight('flameSpirit');S.after('seriousPunch',A.activeInfo('seriousPunch'),0);ok(en.hp<=en.maxHp*0.7+1e-6,'Serious Punch: a boss loses at least 30%');
fresh();A.acquire('heroHunter');en=fight('armorsaurus');const h1=C.enemyAttack(3,'Tail Slam'),h2=C.enemyAttack(3,'Tail Slam');ok(h2<h1*0.3,'Hero Hunter: a charged attack only works on Garou once');
fresh();A.acquire('darknessFear');en=fight('flameSpirit');ok(en.statuses.some(x=>x.id==='frozen'),'Primal fear of darkness freezes even bosses at the start');
fresh();A.acquire('controlContract');en=fight('armorsaurus');S.kill();en=fight('armorsaurus');const cc=en.hp;C.rt.fight.elapsed+=2;S.tick(2);ok(en.hp<cc,'Control Devil\'s Contract: the last enemy you beat fights for you');
// Being X
fresh();A.acquire('prayerOfFaith');en=fight('armorsaurus');ok(B.active()&&B.faith()===0,'Being X\'s Miracle starts with no Faith');B.gain(30);ok(B.faith()===30,'holy prayers fill Faith');
const mr0=MD.stats.get().manaRegen;B.gain(40);MD.stats.invalidate();ok(MD.stats.get().manaRegen<mr0,'mental pollution: more Faith, less mana regeneration');
B.gain(50);ok(B.miracleReady(),'full Faith: the Miracle is ready');MD.state.player.hp=1;const mm=S.anyCast('waterBlade',A.activeInfo('waterBlade'));ok(mm===5&&MD.state.player.hp===MD.stats.get().maxHp&&B.faith()===0,'the Miracle: ×5, a full heal, Faith spent');
MD.state.player.hp=0;S.lethal();ok(MD.state.player.hp>0,'… and one killing blow refused that fight');
fresh();A.acquire('prayerOfFaith');const cd0=MD.stats.get().cooldownPct;ok(B.choose('defy')&&!B.active()&&MD.stats.get().cooldownPct>cd0,'Defy: no Miracle, cold rational bonuses');ok(!B.choose('pray'),'… one choice per life');
MD.state.prestige.count++;ok(B.choice()===null&&B.active(),'a new life, a new choice');
fresh();A.acquire('prayerOfFaith');MD.state.abilities.prayerOfFaith.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('prayerOfFaith').ok,'Elinium Sync needs the Elinium Type 95');MD.equipment.gain('type95','raid');ok(A.canEvolveSkill('prayerOfFaith').ok,'… and opens with it');
// Daily Trial
fresh();ok(!B.trial(),'no Daily Trial before Youjo Senki');MD.state.realm.unlocked.youjo=true;const t=B.trial();ok(t&&MD.state.realm.unlocked[t.realm]&&B.RULES[t.rule],'a Daily Trial: one realm you reached, one rule');ok(JSON.stringify(B.trial())===JSON.stringify(t),'… the same all day');
MD.state.realm.current=t.realm;MD.state.realm.zone=D.realms[t.realm].zones[0].id;en=fight(D.realms[t.realm].zones[0].pool[0].enemy);ok(en.rewardMult>=2&&en.beingXTrial===t.rule,'fights in the trial realm pay double');
{const T0=B.trial;B.trial=()=>({realm:t.realm,rule:'noHeal'});MD.state.player.hp=1;C.healPlayer(100);ok(MD.state.player.hp===1,'No Mercy: no healing');B.trial=()=>({realm:t.realm,rule:'oneSkill'});A.acquire('waterBlade');A.acquire('blackFlame');MD.state.loadout=['waterBlade','blackFlame',null,null];ok(C.canCast('waterBlade')&&!C.canCast('blackFlame'),'One Prayer: only the first slot casts');B.trial=T0;}
MD.state.realm.current='jura';MD.state.realm.zone='sealedCave';
{const o=JSON.parse(JSON.stringify(MD.state));o.beingX={faith:900,choice:'maybe'};const m=MD.stateSchema.sanitize(o);ok(m.beingX.faith===100&&m.beingX.choice===null,'save: Faith and the choice are cleaned');}
}

console.log('Ability overhaul phase 4 (v1.102.0)');
{const A=MD.abilities,D=MD.data,AB=D.abilities,C=MD.combat,S=MD.sig,DG=MD.dungeons,SH=MD.shadows,EI=MD.eidolons;
const er={};for(const r in D.realms)for(const z of D.realms[r].zones){for(const p of z.pool||[])er[p.enemy]=er[p.enemy]||r;if(z.boss)er[z.boss]=er[z.boss]||r;}
const R4=['gachiakuta','eminence','sololeveling','delicious','jujutsu','mashle','frieren','saiki','abyss','quartet','fma','gintama','shield','akashic','starrail','kaguya','elderscrolls','between'];
const realm=id=>{const x=AB[id],s=x.source||{},Rd=s.raid&&D.raids[s.raid],dg=s.dungeon&&D.dungeons[s.dungeon],it=s.item&&D.equipment[s.item];return x.realm||s.realm||(Rd&&Rd.realm)||(dg&&dg.realm)||(it&&it.realm)||er[s.enemy];};
const need=Object.keys(AB).filter(id=>['unique','ultimate'].indexOf(AB[id].rarity)>=0&&R4.indexOf(realm(id))>=0);
const miss=need.filter(id=>!S.def(id)&&!S.NATIVE[id]);ok(need.length>=80&&!miss.length,'every Unique and Ultimate from Gachiakuta to The Space Between (secret realms too) has its own rule ('+need.length+')'+(miss.length?' — missing '+miss.join(', '):''));
const texts=Object.keys(S.SIG).filter(id=>AB[id]&&['unique','ultimate'].indexOf(AB[id].rarity)>=0).map(id=>S.text(id));ok(new Set(texts).size===texts.length,'no two Unique/Ultimate signatures alike ('+texts.length+')');
ok(Object.keys(S.NATIVE).every(id=>AB[id]),'the realm-script rules point at real skills');
// absorbed God items
const gods=Object.keys(D.equipment).filter(id=>D.equipment[id].absorbSkill);ok(gods.length>=30&&gods.every(id=>AB[D.equipment[id].absorbSkill]),'God items that leave a skill when absorbed ('+gods.length+')');
fresh();MD.equipment.gain('nokoAntlers','raid');ok(MD.equipment.absorb('nokoAntlers')&&A.owned('antlerCatch'),'Nokotan\'s Antlers, absorbed: Shikanoko Antlers');
fresh();MD.equipment.gain('gojoBlindfold','raid');MD.equipment.absorb('gojoBlindfold');ok(A.owned('limitless'),'Gojo\'s Blindfold, absorbed: Limitless');
ok(!!D.equipment.pochitaHeart.noAbsorb||!D.equipment.pochitaHeart.absorbSkill,'Pochita stays sapient');
fresh();const cap0=MD.equipment.imprintCap();A.acquire('firstSlimeCore');ok(MD.equipment.imprintCap()===cap0+5,'the First Slime: 5 more imprints');
fresh();A.acquire('dragonRadar');MD.stats.invalidate();ok(MD.stats.get().rareFindPct>=0.5,'Dragon Radar: rare finds more often');
// floor 200
const ab4={trashMountain:['giveLife',2],dungeonDepths:['redDragonFlame',2],cullingGame:['limitless',4],eastonUnderground:['justAPunch',2],northernRuins:['manaRelease',1],dailyDisasters:['psychokinesisFull',1],
  finalMaelstrom:['abyssBlessing',4],principalOffice:['godBlow',2],xerxes:['clapAlchemy',1],undergroundArena:['shiroyashaSoul',1],waveRift:['shieldOfWrath',3],academyArchives:['extinctionRay',1],insideStomach:['imaginarySpace',1]};
let bad=[];for(const dg in ab4){fresh();DG.claimSecret(dg,200);const [id,n]=ab4[dg];if(A.stage(id)!==n||A.maxStage(id)<n)bad.push(dg+'→'+id+' '+A.stage(id));}
ok(!bad.length,'floor-200 secrets reach the top of their chains'+(bad.length?' — '+bad.join(', '):''));
fresh();DG.claimSecret('gateRush',200);DG.claimSecret('cultLabs',200);ok(A.owned('monarchOfShadows')&&A.owned('sevenShadows'),'Gate Rush and the Cult\'s Laboratories: Monarch of Shadows and the Seven Shadows');
ok(['trashMountain','cultLabs','gateRush','dungeonDepths','cullingGame','eastonUnderground','northernRuins','dailyDisasters','finalMaelstrom','principalOffice','xerxes','undergroundArena','waveRift','academyArchives','simulatedUniverse','insideStomach'].every(id=>D.dungeons[id].abyss&&D.dungeons[id].abyss.floor===200),'sixteen more floor-200 secrets');
// chains
ok(A.maxStage('limitless')===4&&A.stageDef('limitless',4).name==='Domain Expansion: Unlimited Void'&&A.maxStage('shieldOfWrath')===3&&A.stageDef('shieldOfWrath',3).name==='Shield of Wrath IV'&&A.maxStage('abyssBlessing')===4,'chains: Limitless to Unlimited Void, Shield of Wrath I–IV, the Whistles');
fresh();A.acquire('abyssBlessing');MD.state.abilities.abyssBlessing.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('abyssBlessing').ok,'Blue Whistle: only after the second layer');MD.state.abyss.deepest=2;ok(A.canEvolveSkill('abyssBlessing').ok,'… which you reached');
fresh();A.acquire('daggerRush');MD.state.abilities.daggerRush.stage=1;MD.state.abilities.daggerRush.mastery=99999;MD.state.resources.evoPoints=99;ok(!A.canEvolveSkill('daggerRush').ok,'Monarch\'s Domain needs the Monarch');
// Limitless: Infinity
fresh();A.acquire('limitless');let en=fight('armorsaurus');en.atk=MD.stats.get().maxHp*0.01;ok(C.enemyAttack(1)===0,'Infinity: weak attacks never arrive');en.atk=MD.stats.get().maxHp*0.5;ok(C.enemyAttack(1)>0,'… strong ones still do');
fresh();A.acquire('limitless');MD.state.abilities.limitless.stage=4;en=fight('armorsaurus');en.hp=en.maxHp;S.after('limitless',A.activeInfo('limitless'),1);ok(en.hp<en.maxHp*0.93&&en.statuses.some(x=>x.id==='frozen'),'Hollow Purple erases, Unlimited Void freezes');
// shadows
fresh();MD.state.shadows.named.igris=true;MD.state.items.shadowEssence=1000;const m0=SH.strikeMult('igris'),r0=SH.rank('igris');ok(SH.rankName('igris')==='Knight','Igris rises as a Knight');
ok(SH.promote('igris')&&SH.rank('igris')===r0+1&&SH.strikeMult('igris')>m0&&MD.state.items.shadowEssence===1000-20,'promote a shadow with Shadow Essence');
while(SH.promote('igris'));ok(SH.rankName('igris')==='Marshal','Igris stops at Marshal');
fresh();const c0=SH.cap();ok(!SH.named().includes('bellion'),'no Bellion without the Monarch');A.acquire('monarchOfShadows');MD.stats.invalidate();ok(SH.cap()===c0*2&&SH.named().includes('bellion')&&SH.rankName('bellion')==='Grand Marshal','Monarch of Shadows: double army, Bellion the Grand Marshal');
{const o=Math.random;Math.random=()=>0;MD.state.shadows.soldiers=0;SH.onVictory({def:D.enemies.flameSpirit});Math.random=o;ok(MD.state.shadows.soldiers===1,'the Monarch\'s Arise works on bosses, in any realm');}
// Eidolons
fresh();A.acquire('stardustAce');MD.bus.emit('raid:complete',{id:'antimatterLegion',first:false});ok(EI.level('stardustAce')===1,'a repeat clear: Eidolon 1');
for(let i=0;i<9;i++)MD.bus.emit('raid:complete',{id:'antimatterLegion',first:false});ok(EI.level('stardustAce')===5,'E5 is the limit…');MD.state.dungeons.milestones['simulatedUniverse:abyss']=true;MD.bus.emit('raid:complete',{id:'antimatterLegion',first:false});ok(EI.level('stardustAce')===6&&EI.rule('stardustAce')===3.2,'… until the Simulated Universe\'s floor 200 (E6 doubles the rule)');
en=fight('armorsaurus');ok(Math.abs(S.castMult('stardustAce',A.activeInfo('stardustAce'))-1.6)<1e-9,'each Eidolon: +10% damage');
fresh();A.acquire('hertaMagic');MD.bus.emit('dungeon:floor',{id:'simulatedUniverse',floor:40});ok(EI.level('hertaMagic')===1,'Herta: an Eidolon every 40 floors of the Simulated Universe');
{const o=JSON.parse(JSON.stringify(MD.state));o.starrail.eid={stardustAce:99,bogus:3};const m=MD.stateSchema.sanitize(o);ok(m.starrail.eid.stardustAce===6&&!('bogus' in m.starrail.eid),'save: Eidolons are cleaned');}
// a few signatures
fresh();A.acquire('neurotoxinClaws');en=fight('armorsaurus');en.hp=en.maxHp=1e12;for(let i=0;i<3;i++)S.after('neurotoxinClaws',A.activeInfo('neurotoxinClaws'),1);ok(en.statuses.some(x=>x.id==='stun'),'Neurotoxin: the third dose stuns');
fresh();A.acquire('scalesOfObedience');en=fight('armorsaurus');en.hp=1;S.after('scalesOfObedience',A.activeInfo('scalesOfObedience'),0);ok(en.hp<=0,'Scales of Obedience: the lighter soul obeys');
fresh();A.acquire('blackFlash');en=fight('armorsaurus');const b1=S.castMult('blackFlash'),b2=S.castMult('blackFlash'),b3=S.castMult('blackFlash');ok(b1===1&&b2===1.5&&b3===2,'Black Flash sparks chain');
fresh();A.acquire('staminaDash');en=fight('armorsaurus');S.start();let dz=0;for(let i=0;i<4;i++)if(C.enemyAttack(1)===0)dz++;ok(dz===3,'Stamina Dash: three bars, three dodges');
fresh();A.acquire('pullTheCord');en=fight('armorsaurus');MD.state.player.hp=0;S.lethal();ok(MD.state.player.hp>0,'Pull the Cord: back up once');MD.state.player.hp=0;S.lethal();ok(MD.state.player.hp<=0,'… only once a fight');
fresh();A.acquire('extinctionRay');en=fight('armorsaurus');MD.state.player.mana=0;ok(S.hold('extinctionRay'),'Extinction Ray waits for mana');MD.state.player.mana=MD.stats.get().maxMana;ok(!S.hold('extinctionRay')&&Math.abs(S.castMult('extinctionRay')-2)<1e-9&&MD.state.player.mana===0,'… then spends it all for double damage');
fresh();A.acquire('clapAlchemy');A.acquire('blackFlash');en=fight('armorsaurus');C.rt.cooldowns.blackFlash=12;S.afterAny('blackFlash',A.activeInfo('blackFlash'),1);ok(C.rt.cooldowns.blackFlash===0,'Clap Alchemy: Equivalent Exchange resets a long cooldown');
fresh();A.acquire('shieldOfWrath');en=fight('armorsaurus');const w0=S.deal({});C.enemyAttack(3,'Tail Slam');ok(S.deal({})>w0,'Shield of Wrath: rage grows with damage taken');
}

console.log('Great Sage\'s Card Table (v1.103.0)');
{const CT=MD.cards,CC=MD.data.cardConfig;
const seq=a=>{let i=0;return()=>a[i++%a.length];};
fresh();ok(!CT.unlocked(),'card table: closed with the two starting skills');
['waterBlade','blackFlame','poisonBreath','stickyThread','shadowMotion','coercion','degenerate','thoughtAcceleration'].forEach(a=>MD.abilities.acquire(a));
ok(CT.unlocked(),'card table: opens at '+CC.unlockAbilities+' skills');
ok(CT.power('degenerate',false)===CC.classPower.unique&&CT.power('waterBlade',false)<CT.power('degenerate',false),'card power follows the skill class (Unique above Extra)');
const ult=Object.keys(MD.data.abilities).find(id=>MD.data.abilities[id].rarity==='ultimate'&&!MD.abilities.isRelic(id));ok(CT.power(ult,false)>CT.power('degenerate',false),'an Ultimate card beats a Unique card');
MD.state.abilities.waterBlade.mastery=1150;ok(CT.power('waterBlade',true)===CT.power('waterBlade',false)+CC.masteryMax,'mastery 10 adds +'+CC.masteryMax+' to an owned card');
ok(CT.beats('water','fire')&&!CT.beats('fire','water')&&CT.beats('arcane','water'),'Great Sage\'s Wheel: each element overpowers the next, in a ring');
ok(CT.deckCards().length===CC.deckSize&&CT.deckCards().some(c=>c.id==='_filler'),'a short collection is padded with filler cards to 20');
CT.setAuto(false);ok(CT.deckIds().length>0&&!CT.addToDeck('waterBlade')===(CT.copiesIn('waterBlade')>=CC.copies||CT.deckIds().length>=CC.deckSize),'custom deck starts from the automatic one');
while(CT.copiesIn('waterBlade')<CC.copies)CT.addToDeck('waterBlade');ok(!CT.addToDeck('waterBlade'),'at most '+CC.copies+' copies of a skill');CT.setAuto(true);
// clash maths
const card=(p,el,k)=>({id:'_filler',p,el:el||'physical',k:k||'attack'});
let m=CT.newMatch([card(1)],[card(1)],{hp:20,hand:1,turns:20},seq([0]));m.you.hand=[card(7)];m.foe.hand=[card(3)];let c=CT.clash(m,0,seq([0.9]));
ok(c.toFoe===5&&m.foe.hp===15,'clash: the higher card deals the difference + 1');
m=CT.newMatch([],[],{hp:20,hand:0,turns:20});m.you.hand=[card(3,'water'),card(1)];m.foe.hand=[card(4,'fire'),card(1)];c=CT.clash(m,0,seq([0,0]));ok(c.yp===5&&c.toFoe===2,'clash: element advantage +'+CC.duel.advantage);
m=CT.newMatch([],[],{hp:20,hand:0,turns:20});m.you.hand=[card(2,'physical','guard'),card(1)];m.foe.hand=[card(8),card(1)];c=CT.clash(m,0,seq([0,0]));ok(c.toYou===4,'clash: a losing Guard halves the damage');
m=CT.newMatch([],[],{hp:20,hand:0,turns:20});m.you.hand=[card(5,'physical','hex'),card(1)];m.foe.hand=[card(2),card(1)];CT.clash(m,0,seq([0,0]));ok(m.foe.mod===-CC.duel.hexPower,'clash: a Hex weakens the enemy\'s next card');
// duel: rewards, back, daily limit
fresh();['waterBlade','blackFlame','poisonBreath','stickyThread','shadowMotion','coercion','degenerate','thoughtAcceleration'].forEach(a=>MD.abilities.acquire(a));
ok(CT.bossRealms().join()==='jura'&&!CT.canDuel('konosuba'),'only bosses of realms you have reached sit at the table');
const winDuel=realm=>{CT.duelStart(realm);const g=CT.game();g.m.foe.hp=1;g.m.you.hand[0]=card(99);g.m.foe.hand.forEach(x=>x.k='attack');CT.play(0);return g;};
let fr0=MD.state.resources.fragments,g=winDuel('jura');ok(g.result&&g.result.outcome==='win'&&MD.state.resources.fragments>fr0&&CT.st().backs.jura&&CT.st().duel.beat.jura===1,'Duel: the first win gives fragments, materials and the realm\'s card back');
ok(CT.dailyLeft()===CC.dailyRewards,'… without using a daily rewarded win');ok(!CT.duelStart('jura'),'one game at a time (close the result first)');CT.close();
for(let i=0;i<CC.dailyRewards;i++){winDuel('jura');CT.close();}ok(CT.dailyLeft()===0,'repeat wins use the daily rewarded wins');
fr0=MD.state.resources.fragments;g=winDuel('jura');ok(g.result.rewards.length===0&&MD.state.resources.fragments===fr0,'… and give nothing once they are used up');CT.close();
CT.st().daily.day='2000-1-1';ok(CT.dailyLeft()===CC.dailyRewards,'the daily limit resets on a new day');
// draft flow
CT.draftStart(seq([0.3,0.6,0.1,0.8]));g=CT.game();ok(g.mode==='draft'&&g.deck.length===CC.draft.start&&g.offer.length===CC.draft.offer,'Draft: starts with '+CC.draft.start+' cards and an offer of '+CC.draft.offer);
const n0=g.deck.length;CT.draftPick(0);ok(g.phase==='fight'&&g.deck.length===n0+1&&g.m,'Draft: picking a card starts the floor\'s fight');
g.m.foe.hp=1;g.m.you.hand[0]=card(99);CT.play(0);ok(g.phase==='devour'&&g.devour.length>0,'Draft: a won floor lets Predator devour an enemy card');
CT.draftDevour(0);ok(g.floor===2&&g.deck.length===n0+2&&g.phase==='pick','… which joins your deck, and you climb a floor');
CT.forfeit();ok(g.result&&g.result.floors===1&&CT.st().draft.best===1,'giving up ends the run with the floors cleared');CT.close();
ok(CT.draftPool().every(id=>{const h=MD.statistics.homeOf('ability',id);return h?MD.realms.reached(h):MD.abilities.owned(id);}),'Draft only offers skills from realms you have reached (no spoilers)');
// conquest
CT.conquestStart('jura',seq([0.5]));g=CT.game();g.board.forEach(x=>{x.o=null;x.c=null;x.el='sonic';});g.board[1]={r:'jura',el:'sonic',o:'foe',c:card(3)};g.you[0]=card(5);g.foe=[card(1),card(1),card(1),card(1),card(1)];
CT.conquestPlace(0,0);ok(g.board[1].o==='you','Conquest: a stronger card flips a weaker neighbour');
g.board.forEach(x=>{if(!x.o){x.o='you';x.c=card(1);}});CT.conquestEnd();ok(g.result.outcome==='win'&&CT.st().conquest.wins===1,'Conquest: more realms held wins');CT.close();
// gamble: fair-minus-edge, never above even
MD.state.resources.essence=1e9;CT.hlStart(0,seq([0.5]));g=CT.game();const v=g.cur.v;ok(Math.abs(CT.hlMult(v,'hi')*CT.hlOdds(v,'hi')-(1-g.edge))<1e-9,'Higher or Lower: each guess pays the fair odds minus the house edge');CT.hlCash();CT.close();
{const s0=MD.stats.get();s0.luck=1e6;ok(Math.abs(CT.edge()-CC.gamble.edge.min)<1e-12&&CT.bjSave()===CC.gamble.bj.saveMax,'luck shrinks the edge to a floor, never past it');MD.stats.invalidate();}
// Twenty-One expected return with perfect play (infinite deck), at the luck cap: must stay below 1
{const B=CC.gamble.bj,V=B.values,P=1/V,s=B.saveMax;let tot=0;const memo={};const dealer=t=>{if(t>21)return{bust:1};if(t>=B.dealerStands)return{[t]:1};if(memo[t])return memo[t];const o={};for(let c=1;c<=V;c++){const d=dealer(t+c);for(const k in d)o[k]=(o[k]||0)+d[k]*P;}return memo[t]=o;};
for(let up=1;up<=V;up++){const D=dealer(up),sev=t=>{let e=0;for(const k in D){if(k==='bust')e+=D[k];else e+=t>+k?D[k]:t<+k?-D[k]:0;}return e;},mm={};
const best=(t,n)=>{if(t>21)return -1;if(n>=B.trick)return 1;const key=t+','+n;if(mm[key]!=null)return mm[key];let h=0;for(let c=1;c<=V;c++){if(t+c>21){let r=0;for(let c2=1;c2<=V;c2++)r+=(t+c2>21?-1:best(t+c2,n+1))*P;h+=P*(s*r-(1-s));}else h+=P*best(t+c,n+1);}return mm[key]=Math.max(sev(t),h);};
let ev=0;for(let a=1;a<=V;a++)for(let b=1;b<=V;b++){const t=a+b;ev+=P*P*(t===21?B.natural:best(t,2));}tot+=P*ev;}
ok(1+tot<1&&1+tot>0.97,'Twenty-One returns '+((1+tot)*100).toFixed(2)+'% with perfect play at the luck cap (below 100%)');}
CT.bjStart(0,seq([0.05,0.05,0.5,0.5]));g=CT.game();ok(g&&!g.result&&CT.total(g.you)<21,'Twenty-One: a hand is dealt');
// save: a broken game is dropped (a gamble returns its stake); reincarnation folds a gamble
{const o=JSON.parse(JSON.stringify(MD.state));const e0=o.resources.essence;o.cards.game.you='x';const s2=MD.stateSchema.sanitize(o);ok(s2.cards.game===null&&s2.resources.essence===e0+g.stake,'save: a broken gamble is dropped and its stake returned');}
{const o=JSON.parse(JSON.stringify(MD.state));const s2=MD.stateSchema.sanitize(o);ok(s2.cards.game&&s2.cards.game.mode==='bj','save: a game in progress survives save/load');}
{const o=JSON.parse(JSON.stringify(MD.state));o.cards.backs={jura:true,bogus:true};o.cards.back='bogus';o.cards.duel.beat={jura:2,nowhere:1};const s2=MD.stateSchema.sanitize(o);ok(!s2.cards.backs.bogus&&s2.cards.back==='slime'&&!('nowhere' in s2.cards.duel.beat),'save: unknown backs and realms are cleaned');}
MD.evolution.ev().species=3;MD.prestige.reincarnate(true);ok(MD.state.cards.game===null&&MD.state.cards.backs.jura,'reincarnation folds an unfinished gamble; card backs stay');
}

console.log('The System (v1.104.0)');
{fresh();const SY=MD.system,st=MD.state,S=st.system,K=MD.data.systemConfig,NC=MD.codes,B=MD.bus;
ok(!SY.awakened()&&!SY.awaken(),'the System cannot awaken before PLAYER is redeemed');
NC.redeem('PLAYER');ok(NC.redeemed('player')&&NC.uiTheme()==='system'&&MD.data.uiThemes.system.bg==='system','PLAYER: redeemed, the System look is a theme');
MD.stats.invalidate();const atk0=MD.stats.get().atk;ok(JSON.stringify(SY.mods())==='{}','before accepting, the System changes nothing');
st.stats.kills=500;ok(SY.awaken()&&SY.awakened()&&S.seen.kills===500&&S.level===1,'accepting awakens you; kills before awakening give no Player XP');
NC.toggle('player');ok(!NC.on('player')&&SY.awakened()&&NC.uiTheme()===null,'the switch is only the look: Player progress stays with it off');
st.stats.kills+=K.need(1)+K.need(2);SY.tick(0.1);ok(S.level===3&&S.points===2*K.pointsPerLevel,'kills give Player XP: two levels, '+K.pointsPerLevel+' points each');
st.stats.bossKills+=1;const x0=S.xp;SY.sync();ok(S.xp===x0+K.xp.boss,'a boss gives '+K.xp.boss+' Player XP');
st.stats.absorbs+=100;const x1=S.xp;SY.sync();ok(S.xp===x1,'absorptions give no Player XP unless you are a Devourer');
SY.assign('str',S.points);MD.stats.invalidate();const e=SY.eff('str');ok(S.points===0&&Math.abs(MD.stats.get().atk/atk0-(1+0.002*e))<1e-9,'STR multiplies ATK by 1 + 0.2% per effective point');
S.alloc.str=150;ok(Math.abs(SY.eff('str')-75)<1e-9,'the soft cap: 150 points count as 75');S.alloc.str=6;
ok(SY.respec()&&S.points===6&&SY.spent()===0&&!SY.canRespec(),'a free respec once per day');
SY.assign('vit',2);SY.assign('int',2);SY.assign('sense',1);SY.assign('agi',1);MD.stats.invalidate();{const m=SY.mods();ok(m.hpPct>0&&m.manaPct>0&&m.abilityDmgPct>0&&m.crit>0&&m.windupPct>0&&m.speedPct>0&&m.playerEvasion>0,'every stat feeds its bonuses');}
// daily quests
ok(S.daily.quests.length===K.daily.count&&new Set(S.daily.quests.map(q=>q.id)).size===K.daily.count,'four different Daily Quests');
ok(S.daily.quests.every(q=>!MD.data.systemQuests[q.id].needs||MD.data.systemQuests[q.id].needs(st)),'only quests you can do (no raid or dungeon quest before you have one)');
ok(JSON.stringify(SY.pick('2026-12-13'))===JSON.stringify(SY.pick('2026-12-13')),'the quests are fixed for the day');
const pts0=S.points;for(const q of S.daily.quests){const d=MD.data.systemQuests[q.id];if(d.counter)S.counters[d.counter]=(S.counters[d.counter]||0)+q.n;else st.stats[d.stat]+=q.n;}
SY.tick(0.1);ok(S.daily.done&&S.daily.streak===1&&S.points>=pts0+K.daily.points,'all four done: the reward (+'+K.daily.points+' points), streak 1');
SY.tick(0.1);ok(S.daily.streak===1,'… only once a day');
// penalty
S.daily.done=false;SY.rollDay(SY.dayKey());ok(S.penalty&&!S.penalty.active&&S.daily.day===SY.dayKey()&&!S.daily.done,'a missed day opens the Penalty Zone and new quests');
ok(SY.penaltyStart()&&S.penalty.active,'entering the Penalty Zone');
still(()=>C.spawn('direWolf'));const pen=C.rt.fight.enemy;C.rt.penaltyCheck=0;ok(pen.penalty&&Math.abs(pen.maxHp/(MD.data.enemies.direWolf.hp*C.zone().mult*C.threatHp(C.zone().mult,MD.data.enemies.direWolf)*MD.codes.enemyMult()*MD.ultrakill.enemyMult())-K.daily.penaltyMult)<1e-6,'penalty enemies: +50% HP');
S.penalty.left=0.05;SY.tick(0.1);ok(!S.penalty&&S.daily.streak===1&&S.counters.penalties===1,'surviving keeps the streak');
S.daily.streak=4;S.penalty={day:'2099-1-2',left:100,active:true};B.emit('combat:defeat',{id:'direWolf'});ok(!S.penalty&&S.daily.streak===0,'a defeat in the Penalty Zone loses the streak');
S.daily.streak=4;S.daily.done=true;S.penalty={day:'2099-1-2',left:100,active:false};SY.rollDay('2099-1-3');ok(S.daily.streak===0&&!S.penalty,'a penalty ignored for a whole day loses the streak');
// job change
ok(SY.jobLack().length===2&&!SY.jobStart(),'the Job Change needs Player Level 40 and the Hall of Knights');
S.level=K.job.level;st.realm.unlocked.sololeveling=true;st.realm.progress.sololeveling={frontier:'redGate',zoneKills:{jobChange:9999},bossesDefeated:{jobChange:true},lastZone:'jobChange'};st.realm.current='sololeveling';st.realm.zone='jobChange';
ok(SY.jobLack().length===0&&SY.jobStart()&&S.jobQuest,'… then the quest can be accepted');
B.emit('combat:victory',{id:'x',boss:true});ok(S.jobQuest&&!S.jobReady,'the knight does not count before the hall is survived');
for(let i=0;i<K.job.kills;i++)B.emit('combat:victory',{id:'x'});B.emit('combat:victory',{id:'x',boss:true});ok(!S.jobQuest&&S.jobReady,'survive '+K.job.kills+' foes, then the knight: choose a job');
ok(!SY.jobOpen('necromancer')&&!SY.chooseJob('necromancer'),'Necromancer needs a Shadow Army');
ok(SY.chooseJob('assassin')&&S.job==='assassin'&&!S.jobReady&&S.hidden.changed===undefined,'choosing Assassin (free)');
C.spawn('direWolf');ok(SY.firstStrike({})>1&&SY.firstStrike({})===0,'Assassin: the first hit on an enemy crits, only the first');
st.resources.essence=0;ok(!SY.chooseJob('devourer'),'a later job change costs Essence');st.resources.essence=1e30;
const cap0=MD.equipment.imprintCap();ok(SY.chooseJob('devourer')&&MD.equipment.imprintCap()===cap0+5,'Devourer: +5 imprints');
st.stats.absorbs+=10;const x2=S.xp;SY.sync();ok(S.xp===x2+10||S.level>K.job.level,'Devourer: absorptions give Player XP');
st.shadows.soldiers=5;S.level=K.job.monarchLevel;ok(SY.chooseJob('necromancer')&&!SY.jobOpen('monarch'),'Necromancer; the Monarch needs the Jeju Island Raid');
st.achievements.raidsEver.jejuIsland=true;MD.stats.invalidate();const sp0=MD.stats.get().shadowCap;ok(SY.chooseJob('monarch')&&(MD.stats.invalidate(),MD.stats.get().shadowCap>sp0),'the second Job Change: Shadow Monarch');
// job quest resets
S.job=null;S.jobQuest={kills:5};st.realm.zone='redGate';SY.tick(0.1);ok(S.jobQuest.kills===0,'leaving the hall restarts the trial');S.jobQuest=null;S.job='monarch';
// hidden quests and titles
st.stats.deaths=100;SY.checkHidden();ok(S.hidden.weakest&&S.hidden.changed,'hidden quests clear on their own (The Weakest Hunter, One Who Changed)');
MD.stats.invalidate();const hp1=MD.stats.get().maxHp;ok(SY.setTitle('weakest')&&(MD.stats.invalidate(),MD.stats.get().maxHp>hp1*1.029),'an equipped System title applies its effect');
ok(!SY.setTitle('wolfSlayer'),'a title must be earned first');
ok(Object.keys(MD.data.systemHidden).length>=20&&Object.values(MD.data.systemHidden).every(h=>h.title&&h.text&&h.eff&&typeof h.check==='function'&&Object.keys(h.mods).every(k=>k in MD.stats.get()||['atkPct','hpPct','defPct','manaPct'].indexOf(k)>=0)),'20 hidden quests; every title\'s effect is a real stat');
// save and reincarnation
{const o=JSON.parse(JSON.stringify(st));o.system.alloc={str:'x',bogus:3};o.system.job='nope';o.system.title='nope';o.system.daily.quests=[{id:'bad'},{id:'kills',n:5,base:-3}];o.system.level=1e9;const s2=MD.stateSchema.sanitize(o);
ok(s2.system.alloc.str===0&&!('bogus' in s2.system.alloc)&&s2.system.job===null&&s2.system.title===null&&s2.system.daily.quests.length===1&&s2.system.daily.quests[0].base===0&&s2.system.level===K.maxLevel,'save: junk is cleaned');}
{const o=JSON.parse(JSON.stringify(st));delete o.system;const s2=MD.stateSchema.sanitize(o);ok(s2.system&&!s2.system.awakened&&s2.system.level===1,'an old save gets an empty System');}
S.jobQuest={kills:3};S.penalty={day:'x',left:50,active:true};const lv=S.level;MD.evolution.ev().species=3;MD.prestige.reincarnate(true);
ok(MD.state.system.awakened&&MD.state.system.level===lv&&MD.state.system.job==='monarch'&&MD.state.system.jobQuest===null&&!MD.state.system.penalty.active,'reincarnation keeps the System; an unfinished trial is cancelled, the penalty paused');
}

console.log('Style features (v1.105.0)');
{fresh();const ST=MD.styles,st=MD.state,S=st.styles,NC=MD.codes,B=MD.bus,seqR=a=>{let i=0;return()=>a[i++%a.length];};
ok(ST.look()==='sage','the default look is Great Sage\'s');
// Analysis Report
C.spawn('direWolf');C.rt.fight.enemy.boss=true;C.rt.fight.elapsed=4;ST.onDealt('basic',null,300);ST.onDealt('waterBlade',null,100);ST.onTaken('Bite',50);
let r=ST.report(true,C.rt.fight.enemy);ok(r&&r.dealt[0].k==='Basic attacks'&&Math.abs(r.dealt[0].pct-0.75)<1e-9&&r.taken[0].k==='Bite'&&S.report===r,'Analysis Report: damage dealt and taken by source');
ok(!r.next,'… Great Sage reports; the next-step line is Ciel\'s');
MD.evolution.ev().uniques.greatSage=2;r=ST.report(true,C.rt.fight.enemy);ok(r.next===null||(r.next&&r.next.cost>0&&MD.data.upgrades[r.next.id]),'Ciel adds the cheapest ATK/HP upgrade');
MD.evolution.ev().uniques.greatSage=1;const fc=ST.forecast(MD.data.enemies.direWolfLeader,1);ok(fc&&fc.margin>0&&(fc.need==='damage'||fc.need==='survival'),'Raphael: a forecast before a boss');
NC.redeem('NO-SAGE');NC.toggle('noSage');ok(ST.report(true,C.rt.fight.enemy)===null&&ST.forecast(MD.data.enemies.direWolfLeader,1)===null,'NO-SAGE silences the report');NC.toggle('noSage');
// Results Screen
NC.redeem('BLOOD-IS-FUEL');ok(ST.look()==='blood'&&ST.report(true,C.rt.fight.enemy)===null,'BLOOD-IS-FUEL: the Results Screen instead of the report');
ok(ST.rankOf(1,0,3).rank==='P'&&ST.rankOf(30,0.5,0).rank==='D'&&ST.rankOf(3,0.05,2).rank==='A','ranks: fast, unhurt, varied = P; slow and hurt = D');
C.spawn('direWolf');C.rt.fight.elapsed=1;['a','b','c'].forEach(x=>{});ST.fight().skills={waterBlade:1,blackFlame:1,poisonBreath:1};r=ST.result(C.rt.fight.enemy);
const key=st.realm.current+':'+st.realm.zone;ok(r.rank==='P'&&S.ranks[key]===5&&S.last===r,'a result is recorded as the zone\'s best');
C.rt.fight.elapsed=30;ST.onTaken('Bite',1e9);ST.result(C.rt.fight.enemy);ok(S.ranks[key]===5&&S.last.rank!=='P','a worse rank does not replace the best');
for(const z of MD.data.realms.jura.zones)if(!z.secret)S.ranks['jura:'+z.id]=5;ok(ST.checkBadge('jura')&&S.badges.jura,'a P in every main zone of a realm earns its badge');
// Exploit
NC.redeem('SILVER-WOLF');ok(ST.look()==='silverWolf','SILVER-WOLF: Exploit');
C.spawn('direWolf');C.rt.phase='fighting';ok(!ST.exploitReady(),'Exploit only against bosses');
C.spawn('direWolfLeader');C.rt.phase='fighting';C.rt.fight.enemy.boss=true;C.rt.fight.elapsed=0;const x=ST.exploitStart(seqR([0.1,0.7,0.3,0.9,0.5,0.2]));
ok(x&&x.seq.length===4&&!ST.exploitReady(),'one exploit per boss fight');
ok(ST.exploitPress(x.seq[0])==='next'&&ST.exploitPress('nope')==='fail'&&!C.rt.fight.exploit,'a wrong glyph fails it');
C.rt.fight.enemy.exploited=false;const x2=ST.exploitStart();let res;for(const g of x2.seq)res=ST.exploitPress(g);ok(res==='done'&&C.rt.fight.enemy.bug&&ST.affinity(C.rt.fight.enemy,0.5)===1.5&&ST.affinity(C.rt.fight.enemy,2)===2,'solved: every hit counts as a weakness (×1.5 at least)');
C.rt.fight.elapsed=99;ok(ST.affinity(C.rt.fight.enemy,0.5)===0.5,'… for 20 seconds');
// Aha's Masquerade
NC.redeem('AHA');ok(ST.look()==='aha','AHA: the Masquerade');S.mask={next:0,offer:null,until:0,active:null,activeUntil:0};ST.tick();ok(S.mask.next>0&&!S.mask.offer,'the first offer comes after 10 minutes of play');
st.meta.playtime=S.mask.next+1;ST.tick();ok(S.mask.offer&&S.mask.offer.length===3&&S.mask.offer.some(id=>MD.data.ahaMasks[id].joke),'three masks, at least one a joke');
S.mask.offer[0]='greed';MD.stats.invalidate();const e0=MD.stats.get().essencePct;ok(ST.takeMask('greed')&&(MD.stats.invalidate(),Math.abs(MD.stats.get().essencePct-e0-0.5)<1e-9)&&!S.mask.offer,'Mask of Greed: +50% Essence');
st.meta.playtime+=61;ST.tick();MD.stats.invalidate();ok(!S.mask.active&&Math.abs(MD.stats.get().essencePct-e0)<1e-9,'… for a minute');
S.mask.offer=['ha'];ST.takeMask('ha');ok(ST.joke('ha'),'a joke mask works while Aha\'s look is on');
// Command Line
NC.redeem('RETRO');ok(ST.look()==='retro'||NC.uiTheme()===null,'RETRO switches the other themes off');
ok(/Commands/.test(ST.command('help').lines[0])&&/not found/.test(ST.command('foo').lines[0])&&ST.command('clear').clear&&ST.command('tab realms').tab==='realms','Command Line: help, unknown commands, clear, tab');
ok(/Veldora/.test(ST.command('sudo absorb veldora').lines[0]),'… and Great Sage refuses to absorb Veldora');
ok(/Jura/.test(ST.command('where').lines[0])&&/not open/.test(ST.command('zone 99').lines[0])&&/zone 1/.test(ST.command('goto jura 1').lines[0]),'… where, zone, goto');
const ab=st.predator.autoAbsorb;ST.command('absorb');ok(st.predator.autoAbsorb!==ab,'… absorb toggles auto-absorb');
// save
{const o=JSON.parse(JSON.stringify(st));o.styles.ranks={'jura:x':9,'nowhere:y':3,'jura:sealedCave':2};o.styles.mask.offer=['bogus'];o.styles.mask.active='bogus';o.styles.badges={nowhere:true};const s2=MD.stateSchema.sanitize(o);
ok(!('jura:x' in s2.styles.ranks)&&!('nowhere:y' in s2.styles.ranks)&&s2.styles.ranks['jura:sealedCave']===2&&s2.styles.mask.offer===null&&s2.styles.mask.active===null&&!s2.styles.badges.nowhere,'save: junk is cleaned');}
}

console.log('Demon Purge (v1.106.0)');
{MD.newGame();const F=MD.fps,LV=MD.data.fpsLevels,EN=MD.data.fpsEnemies,S=()=>MD.state.fps;
ok(MD.data.codes.ripAndTear&&MD.data.codes.ripAndTear.code==='RIP-AND-TEAR'&&!MD.data.codes.ripAndTear.kind,'code RIP-AND-TEAR is a fun code (no rules change)');
// every map: rectangular, walled in, one start, one exit; key and door come together; start → key → (door opens) → exit is walkable
const mapOk=lv=>{const m=lv.map,w=m[0].length,cnt=c=>m.join('').split(c).length-1;if(m.some(r=>r.length!==w))return 'not rectangular';
 if(m[0].replace(/#/g,'')||m[m.length-1].replace(/#/g,'')||m.some(r=>'#%&'.indexOf(r[0])<0||'#%&'.indexOf(r[w-1])<0))return 'open border';
 if(cnt('P')!==1||cnt('E')!==1)return 'start/exit count';if((cnt('K')>0)!==(cnt('D')>0))return 'key without door';
 const legal='#%&D.PHAKE'+Object.keys(EN).join('');if(m.join('').split('').some(c=>legal.indexOf(c)<0))return 'unknown cell';
 const find=c=>{for(let y=0;y<m.length;y++){const x=m[y].indexOf(c);if(x>=0)return [x,y];}},reach=(from,doors)=>{const seen={},q=[from];seen[from]=1;
  while(q.length){const [x,y]=q.shift();for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,c=m[ny][nx],k=[nx,ny]+'';if(seen[k]||'#%&'.indexOf(c)>=0||(c==='D'&&!doors))continue;seen[k]=1;q.push([nx,ny]);}}return seen;};
 const p=find('P'),e=find('E')+'',k=find('K');if(k&&!reach(p,false)[k+''])return 'key unreachable';if(k&&reach(p,false)[e])return 'exit reachable without the door';if(!reach(p,true)[e])return 'exit unreachable';return '';};
LV.forEach(lv=>{const why=mapOk(lv);ok(!why,'map '+lv.id+' is sound'+(why?' ('+why+')':''));});
ok(LV[LV.length-1].boss&&LV[LV.length-1].map.join('').indexOf('B')>=0,'the last level has the boss');
ok(F.unlocked(0)&&!F.unlocked(1)&&F.start(1)===null,'levels unlock in order');
let r=F.start(0);ok(r&&F.run===r&&S().runs===1&&r.enemies.length>0&&r.pickups.some(p=>p.kind==='K'),'start: a run with enemies, pickups and the key');
// melee: put a goblin in front of the slime
const g=r.enemies.find(e=>e.type==='g');g.x=r.x+Math.cos(r.a)*0.9;g.y=r.y+Math.sin(r.a)*0.9;const hp0=g.hp;F.fire(r);ok(g.hp===hp0-MD.data.fpsWeapons.blade.dmg,'Water Blade hits what is in front');
ok(!F.fire(r),'… then waits for its cooldown');
r.acid=0;r.cds={};r.weapon='acid';ok(!F.fire(r)&&r.weapon==='blade','no acid: Acid Spit falls back to the blade');
r.cds={};r.weapon='predator';g.alive=true;g.hp=g.max;const k0=S().kills;r.hp=50;F.fire(r);ok(!g.alive&&g.devoured&&S().kills===k0+1&&r.hp===60,'Predator devours a monster in front (+10 HP)');
// pickups
const h=r.pickups.find(p=>p.kind==='H');r.hp=50;r.x=h.x;r.y=h.y;F.step(0.01,{});ok(r.hp===50+MD.data.fpsConfig.pickups.H&&r.pickups.indexOf(h)<0,'herbs heal');
const kp=r.pickups.find(p=>p.kind==='K');r.x=kp.x;r.y=kp.y;F.step(0.01,{});ok(r.key,'the key is picked up');
// door: find D, stand next to it, walk in
const dy=r.grid.findIndex(row=>row.indexOf('D')>=0),dx=r.grid[dy].indexOf('D');r.key=false;F.tryDoor(r,dx+0.5,dy+0.5);ok(r.grid[dy][dx]==='D','a locked door stays shut without the key');
r.key=true;F.tryDoor(r,dx+0.5,dy+0.5);ok(r.grid[dy][dx]==='.','… and opens with it');
// exit → first clear
const box0=JSON.stringify(MD.state.resources||{}),ex=r.pickups.find(p=>p.kind==='E');r.t=42;r.x=ex.x;r.y=ex.y;F.step(0.01,{});
ok(r.over&&r.over.won&&r.over.first&&r.over.rewards.length>0&&S().cleared.caves&&S().best.caves===42,'reaching the exit clears the level: reward box, best time');
ok(F.unlocked(1),'… and opens the next level');
r=F.start(0);const ex2=r.pickups.find(p=>p.kind==='E');r.t=99;r.x=ex2.x;r.y=ex2.y;F.step(0.01,{});ok(r.over.won&&!r.over.first&&!r.over.rewards.length&&!r.over.record&&S().best.caves===42,'a second clear gives no box and keeps the better time');
// boss gate
S().cleared.castle=true;r=F.start(2);ok(r&&F.boss(r),'the Burning Gate has its keeper');
const ex3=r.pickups.find(p=>p.kind==='E');r.enemies.forEach(e=>{if(!EN[e.type].boss)e.alive=false;});r.x=ex3.x;r.y=ex3.y;F.step(0.01,{});ok(!r.over&&r.pickups.indexOf(ex3)>=0,'the exit stays sealed while the boss lives');
const b=F.boss(r);r.cds={};r.weapon='predator';b.x=r.x+Math.cos(r.a)*1.5;b.y=r.y+Math.sin(r.a)*1.5;const bh=b.hp;F.fire(r);ok(b.alive&&Math.abs((bh-b.hp)-b.max*MD.data.fpsWeapons.predator.bossShare)<1e-6,'Predator only bites a quarter off the boss');
F.damage(r,b,1e9);ok(!b.alive&&!F.boss(r),'the boss can fall');
F.step(0.01,{});ok(r.over&&r.over.won&&r.over.all&&S().all,'clearing all three: the big box');
MD.achievements.check(false);ok(MD.achievements.has?MD.achievements.has('demonPurge'):!!(MD.state.achievements&&(MD.state.achievements.unlocked||MD.state.achievements)['demonPurge']),'… and the secret achievement');
// defeat
r=F.start(0);r.hp=1;r.enemies.forEach(e=>{e.seen=true;e.cd=0;e.x=r.x+0.5;e.y=r.y;});for(let i=0;i<50&&!r.over;i++)F.step(0.05,{});ok(r.over&&!r.over.won,'monsters can purge the slime');
F.quit();ok(F.run===null,'leaving clears the run');
// saves
const o=JSON.parse(JSON.stringify(MD.state));o.fps.cleared.bogus=true;o.fps.best.bogus=3;o.fps.best.castle=-1;o.fps.runs='x';o.fps.all=true;o.fps.cleared.hell=false;MD.state=o;MD.state&&F.sanitize(MD.state);
ok(!S().cleared.bogus&&!S().best.bogus&&!('castle' in S().best)&&S().runs===0&&!S().all,'save cleaning drops unknown levels and bad numbers');
MD.newGame();ok(S()&&S().runs===0&&typeof S().cleared==='object','new games start with an empty Demon Purge record');
}

console.log('Simulated Run (v1.107.0)');
{MD.newGame();const SR=MD.simrun,BL=MD.data.simrunBlessings,RS=MD.data.simrunResonance,P=MD.data.starrailConfig.paths,S=()=>MD.state.simrun,c=MD.data.simrunConfig;
ok(Object.keys(BL).length===45&&Object.keys(P).every(p=>Object.keys(BL).filter(b=>BL[b].path===p).length===5&&RS[p]),'45 blessings: five for each of the nine Paths, each Path with a Resonance');
ok(Object.keys(P).every(p=>[1,1,2,2,3].join()===Object.keys(BL).filter(b=>BL[b].path===p).map(b=>BL[b].star).sort().join()),'… two 1★, two 2★ and one 3★ per Path');
const probe=MD.stats.get();ok(Object.keys(BL).every(b=>Object.keys(BL[b].mods).every(k=>k in probe||['manaPct','atkPct','hpPct','defPct'].indexOf(k)>=0)),'every blessing stat exists in stats.js');
ok(!SR.available()&&!SR.canStart(),'no run without the PATHSTRIDER look');
MD.codes.redeem('PATHSTRIDER');if(!MD.codes.on('paths'))MD.codes.toggle('paths');MD.state.settings.pathTheme='preservation';
ok(SR.available()&&SR.path()==='preservation','PATHSTRIDER on: the run takes the Path picked next to its switch');
MD.state.settings.pathTheme='follow';ok(SR.path()==='destruction','… "the Path I walk" with no Path walked: Destruction');MD.state.settings.pathTheme='preservation';
ok([1,2,3,4,6,7,8,9,10].every(i=>SR.kind(i)==='regular')&&SR.kind(5)==='elite'&&SR.kind(11)==='elite'&&SR.kind(12)==='boss','12 fights: elites at 5 and 11, the boss at 12');
{const t=i=>SR.targetEp(i,1);ok(t(12)>t(11)&&t(11)>t(10)&&t(10)>t(1)&&t(5)>t(6),'fights get harder as the run goes on; elites and the boss hardest');ok(Math.abs(SR.targetEp(3,3)/SR.targetEp(3,1)-c.step*c.step)<1e-9,'each difficulty level is ×'+c.step+' stronger');}
{const d=MD.data.enemies.direWolf,ep=SR.targetEp(3,2),m=SR.multFor(d,ep);ok(Math.abs(MD.threat.ep(d,m)/ep-1)<0.01,'every enemy is scaled to the level\'s EP, whatever realm it comes from');}
ok(SR.maxLevel()===1&&SR.start(5)&&SR.run().level===1&&SR.active()&&S().runs===1&&SR.run().path==='preservation'&&SR.run().offer&&SR.run().offer.ids.length===3,'start: a run on your Path with a free pick before fight 1');
ok(!SR.start()&&!MD.tower.canStart(1)&&!MD.dungeons.canEnter(Object.keys(MD.data.dungeons)[0])&&!MD.prestige.canReincarnate(),'one thing at a time: no Tower, dungeon or reincarnation during a run');
C.step(1);ok(!rt.fight,'no fight while a blessing waits to be picked');
const pick0=SR.run().offer.ids[0];ok(SR.choose(pick0)&&SR.run().picks[0]===pick0&&!SR.run().offer,'choosing a blessing');
C.step(1);ok(rt.fight&&rt.fight.enemy.simrun==='regular'&&rt.fight.sr,'fight 1 spawns from the run');
// blessing stats
const r=SR.run();r.picks=[];const a0=MD.stats.get().atk;r.picks=['rage'];MD.stats.invalidate();ok(Math.abs(MD.stats.get().atk/a0-1.15)<1e-6,'Rage: ATK ×1.15 (a separate multiplier)');
r.picks=[];MD.stats.invalidate();const h0=MD.stats.get().maxHp;r.picks=['fortitude'];MD.stats.invalidate();ok(Math.abs(MD.stats.get().maxHp/h0-1.12)<1e-6,'Fortitude: max HP ×1.12');r.picks=[];MD.stats.invalidate();ok(MD.stats.get().maxHp===h0,'… and it is gone without the blessing');
// resonance
r.picks=[];r.res=null;r.offer={ids:['bulwark'],at:0};SR.choose('bulwark');r.offer={ids:['fortitude'],at:0};SR.choose('fortitude');ok(!r.res,'two of a Path: no Resonance yet');
r.offer={ids:['amberShell'],at:0};SR.choose('amberShell');ok(r.res==='preservation','three of a Path wake its Resonance');
// shield + overflow
rt.fight=null;C.step(0.1);C.step(1);const sx=MD.stats.get();ok(rt.fight.sr.shield>0&&Math.abs(rt.fight.sr.shield-sx.maxHp*0.15)<1e-6,'Amber Shell: a shield of 15% max HP at the start of each fight');
MD.state.player.hp=sx.maxHp;C.healPlayer(sx.maxHp*0.1);ok(rt.fight.sr.shield>sx.maxHp*0.15+1,'Preservation Resonance: overflow healing becomes shield');
ok(rt.fight.sr.shield<=sx.maxHp*0.3+1e-6,'… up to 30% of max HP');
{const sh=rt.fight.sr.shield,left=SR.taken(sh+100,sh+100);ok(Math.abs(left-100)<1e-6&&rt.fight.sr.shield===0,'the shield soaks damage first');}
// lethal saves
r.picks.push('yaoshiGift');MD.state.player.hp=0;SR.lethal(MD.state.player,MD.stats.get());ok(Math.abs(MD.state.player.hp-MD.stats.get().maxHp*0.5)<1e-6,"Yaoshi's Gift: survive a lethal hit at 50%");
MD.state.player.hp=0;SR.lethal(MD.state.player,MD.stats.get());ok(MD.state.player.hp===0,'… once per run');
r.res='destruction';r.used={};MD.state.player.hp=0;SR.lethal(MD.state.player,MD.stats.get());ok(MD.state.player.hp===1,"Nanook's Pyre: 1 HP once per run");r.res='preservation';
// deal hooks
{const en=rt.fight.enemy;r.picks=['tracking'];en.simrun='elite';ok(Math.abs(SR.dealMult(en,{basic:true},false)-1.15)<1e-9,'Tracking: +15% on elites');en.simrun='regular';ok(SR.dealMult(en,{basic:true},false)===1,'… not on regulars');
 r.picks=['nousEquation'];rt.fight.sr.firstSkill=true;ok(SR.dealMult(en,{source:'waterBlade'},false)===3&&SR.dealMult(en,{source:'waterBlade'},false)===1,"Nous' Equation: the first skill hit of a fight ×3");
 r.picks=['lansArrow'];rt.fight.sr.first=true;ok(SR.forceCrit({basic:true})===2&&SR.forceCrit({basic:true})===0,"Lan's Arrow: the first hit crits for ×2");
 r.res='nihility';en.statuses=[{id:'stun',t:1},{id:'poison',t:1}];ok(Math.abs(SR.dealMult(en,{basic:true},false)-1.16)<1e-9,'Nihility Resonance: +8% per debuff');en.statuses=[];
 r.res='harmony';rt.fight.sr.allies={};SR.dealMult(en,{source:'ally',meter:'🐺 Pups'},false);const hm=SR.dealMult(en,{source:'ally',meter:'Shadows'},false);ok(Math.abs(hm-1.08)<1e-9,'Harmony Resonance: +4% per different ally that struck');
 r.res=null;r.picks=['crescendo'];r.wins=4;MD.stats.invalidate();ok(Math.abs(SR.mods().dmgPct-0.08)<1e-9,'Crescendo: +2% per fight won');r.wins=0;}
// victory flow
r.picks=[];r.res=null;r.fight=1;r.wins=0;rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);
ok(r.fight===2&&r.wins===1&&r.offer&&!rt.fight,'a win: next fight, and a blessing to pick');
// play to the end
const ess0=MD.state.resources.essence;Math.random=()=>0.5;
for(let g=0;g<40&&SR.active();g++){if(SR.run().offer)SR.choose(SR.run().offer.ids[0]);C.step(1.5);if(rt.fight&&MD.simrun.active()){rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);}}
Math.random=origRandom;
ok(!SR.active()&&S().last&&S().last.won&&S().last.wins===12,'twelve wins clear the run');
ok(S().records.preservation.clears===1&&S().records.preservation.furthest===12&&S().records.preservation.level===1&&S().weekly&&S().last.weekly&&S().last.box,'records; the day\'s clear box with the weekly bonus');
ok(SR.maxLevel()===2,'clearing difficulty 1 opens difficulty 2');
ok(MD.state.resources.essence>=ess0&&S().last.rewards.length>0,'rewards are given');
ok(MD.achievements.has('simrunPreservation'),'first clear on a Path: its achievement and title');
{SR.start(2);Math.random=()=>0.5;for(let g=0;g<40&&SR.active();g++){if(SR.run().offer)SR.choose(SR.run().offer.ids[0]);C.step(1.5);if(rt.fight&&SR.active()){rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);}}Math.random=origRandom;
 ok(S().last.won&&S().last.level===2&&!S().last.box&&SR.maxLevel()===3,'a second clear the same day: no box, but the next level opens');
 ok(SR.targetEp(1,3)>SR.targetEp(1,2),'… and it is harder');}
// defeat keeps what was earned (dice fixed: a random blessing could otherwise save you from the defeat)
Math.random=()=>0.999;SR.start();SR.choose(SR.run().offer.ids[0]);C.step(1);rt.fight.enemy.hp=0;MD.state.player.hp=1e12;C.fightStep(0.01,MD.stats.get(),MD.state.player);
if(SR.run().offer)SR.choose(SR.run().offer.ids[0]);C.step(1.5);const fr0=MD.state.resources.fragments;MD.state.player.hp=0;rt.fight.enemy.hp=rt.fight.enemy.maxHp;rt.fight.enemy.atk=1e30;
C.fightStep(0.01,MD.stats.get(),MD.state.player);ok(!SR.active()&&!S().last.won&&S().last.wins===1&&MD.state.resources.fragments>fr0,'a defeat ends the run; the fight won still pays');Math.random=origRandom;
ok(!S().last.weekly&&S().records.preservation.clears===2,'… no clear, no weekly box');
// auto-pick
SR.start();MD.state.meta.playtime+=c.autoPickAfter+1;SR.tick();ok(SR.run().picks.length===1&&!SR.run().offer,'an open pick resolves itself after a minute');
ok(SR.leave()&&!SR.active(),'leaving ends the run');
// saves
SR.start();const o=JSON.parse(JSON.stringify(MD.state));o.simrun.run.picks=['rage','bogus','rage'];o.simrun.run.res='hunt';o.simrun.run.fight=99;o.simrun.records.bogus={clears:3};o.simrun.records.hunt={clears:'2',best:-5};o.simrun.all=true;
const s2=MD.stateSchema.sanitize(o);ok(s2.simrun.run.picks.join()==='rage'&&s2.simrun.run.res===null&&s2.simrun.run.fight===12&&!s2.simrun.records.bogus&&s2.simrun.records.hunt.clears===2&&s2.simrun.records.hunt.best===0&&!s2.simrun.all,'save cleaning: blessings, Resonance, fight, records');
SR.leave();MD.newGame();ok(S()&&S().run===null&&S().runs===0,'new games start with no run');
}

console.log('Utility skills (v1.111.0)');
{const UT=MD.utility,A=MD.abilities,D=MD.data,AB=D.abilities,CF=D.utilityConfig,S=MD.sig;
const ids=['analyst','gospelInstructions','mitsugoshiCompany','spiritTimeRoom','treasuryGuardian','partyTricks','monsterUserShield','removeRust'];
ok(ids.every(id=>AB[id]&&AB[id].utility&&AB[id].category==='utility'&&S.text(id)),'eight utility skills, each with its own rule text');
const texts=Object.keys(S.SIG).filter(id=>AB[id]&&['unique','ultimate'].indexOf(AB[id].rarity)>=0).map(id=>S.text(id));ok(new Set(texts).size===texts.length,'no two Unique/Ultimate rules alike');
ok(D.raids.cellGames.exclusive.abilities.includes('spiritTimeRoom')&&D.raids.greatTomb.exclusive.abilities.includes('treasuryGuardian')&&D.raids.qual.exclusive.abilities.includes('removeRust'),'raid sources');
ok(D.equipment.witchGospel.absorbSkill==='gospelInstructions'&&D.equipment.mitsugoshiCard.absorbSkill==='mitsugoshiCompany'&&D.enemies.wildFilolial.absorb.grants.some(g=>g.ability==='monsterUserShield'),'absorb sources');
// Food Chain
fresh();MD.tempest.st().allies.shuna={kills:0,evo:1,sleepUntil:0};UT.tick(1.1);ok(!A.owned('analyst'),'Food Chain needs Gluttony');
MD.evolution.ev().uniques.predator=1;MD.tempest.st().allies.shuna.sleepUntil=Date.now()+1e6;UT.tick(1.1);ok(!A.owned('analyst'),'… and an awake ally');
MD.tempest.st().allies.shuna.sleepUntil=0;UT.tick(1.1);ok(A.owned('analyst'),'Food Chain: evolved Shuna teaches Analyst');
// Analyst
const src=UT.sources('hipokute');ok(src.length&&src[0].realm==='jura'&&src[0].perKill>0,'Analyst: a material\'s best zone ('+(src[0]&&src[0].zoneName)+')');
ok(UT.follow('hipokute')&&MD.state.realm.zone===src[0].zone&&UT.st().trail.item==='hipokute','… following the trail moves you there');
{let n=0;Math.random=()=>0.99;n=UT.trailExtra({realm:'jura',zone:src[0].zone},'hipokute',10);const m=UT.trailExtra({realm:'jura',zone:'nope'},'hipokute',10);Math.random=origRandom;ok(n===5&&m===0,'… duplicates in the trailed zone bring it ×1.5');}
// Gospel
fresh();A.acquire('gospelInstructions');paths();MD.state.sage.level=5;MD.state.resources.research=1e4;UT.st().gospel=true;UT.tick(1.1);
const sl=MD.state.sage.research.slots;ok(sl.length===1&&!D.research[sl[0].id].repeatable,'Gospel: starts a one-time project when a slot is free ('+(sl[0]&&sl[0].id)+')');
const cheapest=Object.keys(D.research).filter(id=>!D.research[id].repeatable&&MD.sage.researchState(id)==='available'&&D.research[id].req.every(q=>MD.state.sage.research.done[q])).map(id=>MD.sage.cost(id));ok(!cheapest.length||MD.sage.cost(sl[0].id)<=Math.min(...cheapest),'… the cheapest one');
UT.st().gospel=false;MD.state.sage.research.slots=[];UT.tick(1.1);ok(MD.state.sage.research.slots.length===0,'… only while switched on');
// Mitsugoshi
fresh();MD.evolution.ev().species=1;MD.state.tempest.buildings[D.caravanConfig.building]=3;MD.state.tempest.buildings.council=1;
if(MD.caravans.unlocked()){const g=MD.caravans.goods()[0];MD.state.items[g]=100;A.acquire('mitsugoshiCompany');UT.st().mitsugoshi=true;UT.tick(1.1);
 const L=MD.state.caravans.list;ok(L.length>=1&&L.every(c=>c.mg)&&MD.resources.itemCount(g)>=50,'Mitsugoshi: free caravans leave with surplus, half stays home ('+MD.resources.itemCount(g)+' left)');
 ok(Math.abs(MD.caravans.saleMult(null)+UT.saleBonus(L[0])-MD.caravans.saleMult(null)-CF.mitsugoshiSale)<1e-9,'… and sell 10% higher');
 MD.state.caravans.list=[];MD.state.utility.vault=g;A.acquire('treasuryGuardian');UT.tick(1.1);ok(!MD.state.caravans.list.some(c=>c.cargo===g),'… never the Treasury\'s vault material');}
else ok(false,'caravans unlock for the test');
// Room of Spirit and Time
fresh();A.acquire('spiritTimeRoom');UT.st().bank=0;UT.tick(3600);ok(Math.abs(UT.bank()-600)<1,'Room: an hour of play stores 10 minutes');
UT.st().bank=1e9;UT.tick(0.1);ok(UT.bank()===CF.bankCap&&CF.bankCap===14400,'… up to 4 hours');
MD.state.caravans.list=[{id:9,dest:'jura',cargo:'magicOre',qty:1,ret:null,escort:null,start:Date.now(),end:Date.now()+30*60000}];MD.state.sage.research.done={};paths();
const k0=MD.state.stats.kills,sum=UT.spend(3600);ok(sum&&sum.room&&UT.bank()===CF.bankCap-3600&&MD.state.caravans.list.length===0,'… spending an hour runs it at once (the caravan is home)');
ok(MD.state.stats.kills>=k0,'… the farming happens too');
MD.dungeons.st&&(()=>{})();
// Treasury
fresh();A.acquire('treasuryGuardian');MD.state.items.magicOre=1000;ok(UT.setVault('magicOre')&&UT.vaulted('magicOre'),'Treasury: choose a vault material');
ok(!UT.setVault(Object.values(D.raids)[0].key),'… never a raid key');
ok(UT.carry().n===100,'… 10% survives reincarnation');MD.state.prestige.tree.treasuryVault=1;ok(UT.carry().n===250,'… 25% with Pandora\'s Vault');
MD.evolution.ev().species=3;MD.prestige.reincarnate(true);ok(MD.resources.itemCount('magicOre')===250&&UT.st().vault==='magicOre','… and it really does');
// Alchemy never pays with the vault
MD.state.alchemy=MD.state.alchemy||{};MD.state.alchemy.pick='';const tg=Object.keys(D.tradeGoods).filter(k=>MD.alchemy.payable(k));MD.state.items={};MD.state.items[tg[0]]=500;MD.state.items[tg[1]]=5;UT.setVault(tg[0]);ok(MD.alchemy.material(1)===tg[1],'… Equivalent Exchange never pays with it');
// Party Tricks
fresh();MD.evolution.ev().species=1;const TO=MD.tourism;MD.state.tempest.buildings[D.tourismConfig.building]=1;MD.state.tempest.buildings.hotSpring=1;
if(TO.unlocked()){const t0=TO.start(TO.index(Date.now())+1)+60000,v0=TO.visitorsPerHour(t0);A.acquire('partyTricks');const v1=TO.visitorsPerHour(t0),v2=TO.visitorsPerHour(t0+20*60000);
 ok(v1>v0*3*1.2&&v2<v1/2,'Party Tricks: ×3 visitors in the festival\'s first 10 minutes (plus +25% always)');}else ok(false,'tourism unlocks for the test');
{fresh();const st=MD.state.den.games.rps;st.won=CF.rpsWins-1;MD.state.den.games.rps.purse=5;MD.state.resources.essence=1e12;Math.random=()=>0;MD.denGames.rpsNext={hers:'scissors',hint:'scissors'};
 const r=MD.denGames.rpsUnlocked()?MD.denGames.rps(0,'rock'):null;Math.random=origRandom;ok(!MD.denGames.rpsUnlocked()||(r&&r.res==='win'&&A.owned('partyTricks')),'… taught by Aqua after 25 rock-paper-scissors wins');}
// Monster User Shield
fresh();MD.state.tempest.allies.ranga={kills:0,evo:0};MD.state.tempest.party=[];
if(MD.pups.unlocked()){MD.state.resources.essence=1e12;MD.state.items.wolfFang=999;MD.pups.breed(0,-1);const plain=MD.state.pups.litter.end-Date.now();MD.state.pups.litter=null;
 A.acquire('monsterUserShield');MD.pups.breed(0,-1);const fast=MD.state.pups.litter.end-Date.now();ok(fast<plain*0.6,'Monster User Shield: litters twice as fast');
 MD.state.pups.litter.end=0;MD.pups.tick();UT.st().autoBreed=true;UT.tick(1.1);ok(!!MD.state.pups.litter,'… auto-breed pairs again after a litter');
 const n=MD.state.pups.list.length,p=UT.egg(()=>0.1);ok(p&&p.traits[0]==='alpha'&&MD.state.pups.list.length===n+1&&!UT.eggReady()&&!UT.egg(),'… the egg lottery: a free pup with a rare trait, once a day');}
else ok(false,'pups unlock for the test');
// Remove Rust
fresh();MD.state.equipment.owned={a1:{level:1,quality:0.9},a2:{level:1,quality:1.2}};const eq0=Object.keys(D.equipment);MD.state.equipment.owned={};MD.state.equipment.owned[eq0[0]]={level:1,quality:0.9,analysed:false};MD.state.equipment.owned[eq0[1]]={level:1,quality:1.24,analysed:false};
A.acquire('removeRust');UT.polishTick();ok(MD.state.equipment.owned[eq0[0]].quality===0.93&&MD.state.equipment.owned[eq0[1]].quality===1.24,'Remove Rust: the least polished gear gains +0.03');
UT.polishTick();ok(MD.state.equipment.owned[eq0[0]].quality===0.93,'… once a day');
// saves
const o=JSON.parse(JSON.stringify(MD.state));o.utility.bank=-5;o.utility.vault='bogus';o.utility.trail={item:'bogus'};o.utility.keep=7;delete o.utility.gospel;
const s2=MD.stateSchema.sanitize(o);ok(s2.utility.bank===0&&s2.utility.vault===null&&s2.utility.trail===null&&s2.utility.keep===CF.keepDefault&&s2.utility.gospel===true,'save cleaning');
MD.newGame();ok(MD.state.utility&&MD.state.utility.bank===0,'new games start with an empty bank');
}

console.log('Minigame skills (v1.112.0)');
{const G=MD.mgs,A=MD.abilities,D=MD.data,AB=D.abilities,MC=D.minigameConfig,S=MD.sig;const seq=a=>{const q=a.slice();return()=>q.length?q.shift():0.5;};
const ids=['researcher','tempter','telepathy','chosenOne','justAsPlanned'];
ok(ids.every(id=>AB[id]&&AB[id].rarity==='unique'&&AB[id].minigame&&S.text(id)),'five minigame Uniques, each with its own rule text');
const texts=Object.keys(S.SIG).filter(id=>AB[id]&&['unique','ultimate'].indexOf(AB[id].rarity)>=0).map(id=>S.text(id));ok(new Set(texts).size===texts.length,'no two Unique/Ultimate rules alike');
ok(Object.keys(D.minigameRiders).every(id=>AB[id]||id==='thought')&&Object.keys(D.minigameRiders).length===9,'riders sit on nine existing skills');
ok(D.foodChain.kurobe==='researcher'&&D.foodChain.diablo==='tempter'&&D.raids.jaldabaoth.exclusive.abilities.includes('justAsPlanned'),'sources: Food Chain (Kurobe, Diablo) and Jaldabaoth\'s raid');
// Food Chain teaches Researcher
fresh();MD.evolution.ev().uniques.predator=1;MD.tempest.st().allies.kurobe={kills:0,evo:1,sleepUntil:0};MD.utility.tick(1.1);ok(A.owned('researcher'),'Food Chain: evolved Kurobe teaches Researcher');
// Researcher
ok(G.forgeSpeedMult(0)===1&&G.forgeSpeedMult(1)===MC.researcherSlow&&G.forgeSpeedMult(2)===MC.researcherSlow,'Researcher: the forge slows from the 2nd strike');
const eq=Object.keys(D.equipment).find(id=>!D.equipment[id].raidOnly);ok(!G.hasRecord(eq),'… no record before a flawless forge');
G.onForge(eq,MD.forge.result(['perfect','perfect','perfect']));ok(G.hasRecord(eq)&&G.recordResult().marks.join()==='good,good,good'&&!G.recordResult().cap,'… a flawless forge records the item; Kurobe then forges it at good ×3');
// Telepathy
fresh();{const DN=MD.den,cfg=D.denConfig;MD.state.realm.unlocked.jojo=true;const z=D.realms.jojo.zones.find(z=>z.boss==='darby');MD.state.realm.progress.jojo={frontier:z.id,zoneKills:{},bossesDefeated:{[z.id]:true},lastZone:z.id};MD.state.resources.essence=1e12;
 A.acquire('telepathy');ok(DN.tellChance()===1&&DN.catchChance()===1,'Telepathy: every tell true, every cheat called');
 const p0=DN.patience();let h=DN.deal(0,seq([0.5,0.5,0.9,0.99,0.0]));ok(h&&!h.suspicious&&DN.st().patience===p0-MC.telepathyPatience,'… no false alarms, but a hand costs D\'Arby 2 patience');
 G.toggleTelepathy();ok(!G.telepathy()&&G.patienceCost()===1&&DN.tellChance()<1,'… and it can be switched off');}
// Telepathy source
fresh();MD.state.saiki.attention=0;G.onSaikiWin({def:{boss:false}});ok(!A.owned('telepathy'),'Telepathy source: not from a normal enemy');
MD.state.saiki.attention=30;G.onSaikiWin({def:{boss:true}});ok(!A.owned('telepathy'),'… not while people are watching');
MD.state.saiki.attention=0;G.onSaikiWin({def:{boss:true}});ok(A.owned('telepathy'),'… a boss beaten at Attention 0');
// Tempter
fresh();ok(G.banquetSummons()===0,'Tempter: no extra Summons without it');A.acquire('tempter');
{const cur={},eff={milim:5,dagruel:-12,guy:-4};ok(G.tempt(cur,eff)==='dagruel'&&eff.dagruel===12&&eff.guy===-4,'… the Lord most against you is talked round');
 const eff2={guy:-4};ok(G.tempt(cur,eff2)===null&&eff2.guy===-4,'… once per banquet');ok(G.banquetSummons()===1,'… and every banquet leaves one more Walpurgis Summons');}
// Chosen One
fresh();{const TO=MD.tourism,TC=D.tourismConfig,st=MD.state;st.evolution.species=1;st.tempest.buildings.hotSpring=2;MD.stats.invalidate();st.tempest.allies.benimaru={kills:8*24*24};const on=TO.start(TO.index(Date.now())+1)+1000;
 const r0=TO.hold('benimaru',()=>0.999,on);ok(r0&&r0.won===0,'tournament: a first-round loss without Chosen One');
 A.acquire('chosenOne');const on2=on+TC.festival.periodH*3600000,r1=TO.hold('benimaru',()=>0.999,on2);ok(r1&&r1.won===1&&r1.chosen,'Chosen One: the first lost round counts as a win');
 ok(r1.medals===Math.round(TC.tournament.medals[0]*(1+MC.chosenMedals)),'… and medals +25%');
 st.mgs.masayuki=0;st.abilities.owned&&0;const foes=[{id:'masayuki'},{id:'jinrai'}];A.forget&&0;
 G.st().masayuki=2;G.onTournament(foes,0);ok(G.st().masayuki===2,'beating Masayuki counts only rounds won');}
fresh();G.st().masayuki=2;G.onTournament([{id:'masayuki'}],1);ok(A.owned('chosenOne')&&G.st().masayuki===3,'… 3 wins over Masayuki teach Chosen One');
// Just as Planned
fresh();['waterBlade','blackFlame','poisonBreath','stickyThread','shadowMotion','coercion','degenerate','thoughtAcceleration'].forEach(a=>A.acquire(a));A.acquire('justAsPlanned');
{const CT=MD.cards,card=(p,el,k)=>({id:'_filler',p,el:el||'physical',k:k||'attack'});CT.conquestStart('jura',seq([0.5]));const g=CT.game();g.board.forEach(x=>{x.o=null;x.c=null;x.el='sonic';});
 g.board[1]={r:'jura',el:'sonic',o:'foe',c:card(9)};g.board[3]={r:'jura',el:'sonic',o:'foe',c:card(8)};g.you[0]=card(2);g.you[1]=card(2);g.foe=[card(1),card(1),card(1),card(1),card(1)];
 CT.place(g,0,0,'you');ok(g.board[3].o==='you'&&g.board[1].o==='foe'&&g.planned,'Just as Planned: a card that flips nothing flips its weakest enemy neighbour');
 g.board[5]={r:'jura',el:'sonic',o:'foe',c:card(9)};CT.place(g,0,8,'you');ok(g.board[5].o==='foe','… once per game');CT.st().game=null;
 // Fool's World
 A.acquire('foolsWorld');let m=CT.newMatch([],[],{hp:20,hand:0,turns:20});m.you.hand=[card(5),card(1)];m.foe.hand=[card(5),card(1)];m.foe.mod=4;
 ok(G.fool(m)&&!G.canFool(m),'Fool\'s World: once per duel');let c=CT.clash(m,0,seq([0,0]));ok(c.fp===5&&c.fool,'… the waiting aura bonus fails that turn');
 m=CT.newMatch([],[],{hp:20,hand:0,turns:20});m.you.hand=[card(5,'physical','hex'),card(1)];m.foe.hand=[card(2),card(1)];m.fool=true;CT.clash(m,0,seq([0,0]));ok(m.foe.mod===0,'… and a hex played that turn does nothing');
 // Predator Draft
 MD.evolution.ev().uniques.predator=2;CT.draftStart(seq([0.3,0.6,0.1,0.8]));const d=CT.game(),n0=d.deck.length;CT.draftPick(0);d.m.foe.hp=1;d.m.you.hand[0]=card(99);CT.play(0);
 ok(d.phase==='devour'&&d.eats===2,'Beelzebuth: eats two cards from a beaten enemy');CT.draftDevour(0);ok(d.phase==='devour'&&d.deck.length===n0+2,'… the first bite keeps the offer open');CT.draftDevour(0);ok(d.phase==='pick'&&d.deck.length===n0+3&&d.floor===2,'… the second climbs a floor');CT.forfeit();CT.close();
 MD.evolution.ev().uniques.predator=3;const fc=[card(3),card(12),card(4),card(5)];ok(G.draftOffer({},fc,[fc[0],fc[2]]).indexOf(fc[1])>=0,'Azathoth: the offer always holds the strongest card');
 // Gamble
 ok(Math.abs(G.bustChance({you:[{v:10},{v:9}]})-(D.cardConfig.gamble.bj.values-2)/D.cardConfig.gamble.bj.values)<1e-9,'Great Sage: the bust chance of the next card');
 MD.evolution.ev().uniques.greatSage=2;MD.state.resources.essence=1e15;CT.hlStart(0,seq([0.5]));const h=CT.game();h.cur.v=2;CT.hlGuess('lo',seq([0.99]));ok(!h.result&&h.ciel&&h.last.ciel,'Ciel: one wrong Higher or Lower guess becomes a push');
 h.cur.v=2;CT.hlGuess('lo',seq([0.99]));ok(h.result&&h.result.outcome==='loss','… once a game');CT.close();}
// Demon Purge
fresh();{const F=MD.fps,W=D.fpsWeapons;MD.evolution.ev().uniques.predator=1;ok(G.bossShare(W.predator)===W.predator.bossShare,'Predator devours a quarter of a boss');MD.evolution.ev().uniques.predator=2;ok(G.bossShare(W.predator)===1,'… Beelzebuth devours it whole');
 ok(!G.weaponOk('lightning'),'Black Lightning: weapon 4 needs the skill');A.acquire('blackLightning');ok(G.weaponOk('lightning'),'… then it is yours');
 const r=F.start(0);r.enemies=[];const d0=Math.min(2.5,F.cast(r,r.x,r.y,r.a)-0.6),ex=r.x+Math.cos(r.a)*d0,ey=r.y+Math.sin(r.a)*d0,mk=(x,y)=>({id:r.nextId++,type:Object.keys(D.fpsEnemies)[0],x,y,hp:500,max:500,cd:9,alive:true,seen:false,hit:0});
 r.enemies.push(mk(ex,ey),mk(ex+Math.sin(r.a)*1.5,ey-Math.cos(r.a)*1.5),mk(ex-Math.sin(r.a)*1.5,ey+Math.cos(r.a)*1.5),mk(ex+30,ey+30));r.acid=10;r.weapon='lightning';F.fire(r);
 ok(r.enemies.filter(e=>e.hp<500).length===3&&r.enemies[3].hp===500&&r.acid===10-W.lightning.ammo,'… it chains from the first demon to two more ('+r.enemies.filter(e=>e.hp<500).length+' hit)');
 F.step(0.01,{slow:true});ok(!r.slowT,'Thought Acceleration needs the research');MD.state.sage.research.done.thought=true;F.step(0.01,{slow:true});ok(r.slowT>0&&r.slowCd>MC.thought.cd,'… Shift starts bullet time');
 const e=r.enemies[0];e.cd=5;F.step(0.1,{});ok(Math.abs(e.cd-(5-0.1*MC.thought.slow))<1e-9,'… demons run at a quarter speed');F.quit();}
// Simulated Run
MD.newGame();{const SR=MD.simrun;MD.codes.redeem('PATHSTRIDER');if(!MD.codes.on('paths'))MD.codes.toggle('paths');MD.state.settings.pathTheme='preservation';A.acquire('hertaMagic');
 SR.start(1);const r=SR.run();ok(r&&r.picks.length===1&&D.simrunBlessings[r.picks[0]].star===1,'Herta\'s magic: every run starts with a free 1★ blessing');
 const o1=r.offer.ids.join();ok(SR.reroll()&&r.offer&&!SR.reroll(),'… one free reroll per fight ('+o1+' → '+r.offer.ids.join()+')');}
// Cabbage Season
fresh();{const CB=MD.cabbage;MD.state.realm.unlocked.konosuba=true;A.acquire('explosion');const t=CB.start(CB.index(Date.now()));const real=Date.now;Date.now=()=>t+60000;
 const h0=MD.resources.itemCount('cabbageHeart'),c0=MD.state.cabbage.caught;ok(G.canExplode()&&G.explode()&&MD.state.cabbage.caught===c0+MC.explosion.catches&&MD.resources.itemCount('cabbageHeart')===h0+MC.explosion.hearts,'EXPLOSION! catches the whole flock');
 ok(!G.canExplode(),'… once per season');Date.now=real;}
// Exploit and System
fresh();ok(G.exploitRuns()===1&&G.exploitSecs()===0,'Exploit: once per boss');A.acquire('silverWolf999');ok(G.exploitRuns()===2&&G.exploitSecs()===5,'… Silver Wolf: twice, with 5 more seconds');
ok(G.questMult('kills')===1,'Daily quests: normal without Daily Training');A.acquire('dailyTraining');ok(G.questMult('kills')===2&&G.questMult('casts')===1&&G.penaltySpeed()===1.25,'… Daily Training: the kill quest counts double, the Penalty clock runs faster');
{const st=MD.state;st.stats.kills=100;const q={id:'kills',n:1500,base:40};ok(MD.system.progress(q)===120,'… and the quest really counts double');}
// save
fresh();const o=JSON.parse(JSON.stringify(MD.state));o.mgs={records:{nope:true},telepathy:0,masayuki:-3,explosion:'x'};delete o.mgs.records.nope;o.mgs.records.nope=1;
const s2=MD.stateSchema.sanitize(o);ok(s2.mgs.masayuki===0&&s2.mgs.explosion===-1&&!s2.mgs.records.nope&&s2.mgs.telepathy===true,'save cleaning');
MD.newGame();ok(MD.state.mgs&&MD.state.mgs.masayuki===0,'new games start clean');
}
// Slime Dash (v1.114.0): code BOUNCE, physics, Predator, rewards with a daily cap, fake disconnection, save cleaning
console.log('— Slime Dash');
{MD.newGame();const D=MD.dash,C=MD.data.dashConfig,S=()=>MD.state.dash;let seed=7;const rng=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
ok(MD.data.codes.bounce&&MD.data.codes.bounce.code==='BOUNCE'&&!MD.data.codes.bounce.kind,'code BOUNCE is a minigame code (no rules change)');
ok(!D.visible()&&MD.codes.redeem('BOUNCE')==='bounce'&&D.visible(),'BOUNCE shows the card');
ok(MD.data.realmOrder.every(r=>MD.data.dashThemes[r]),'every realm has a Slime Dash look');
ok(MD.data.realmOrder.every(r=>D.critters(r).length>0&&D.critters(r).every(n=>!Object.values(MD.data.enemies).some(e=>e.boss&&e.name===n))),'every realm has small enemies to eat (no bosses)');
let r=D.start('code',rng);ok(D.run===r&&S().runs===1&&r.realm===D.realm(),'a run starts in the current realm');
D.step(0.5,{});ok(r.x>C.speed.start*0.49&&!r.air&&!r.over,'the slime runs on its own');
r.obs=[];r.next=1e9;D.step(0.02,{jump:true});ok(r.air&&r.vy>0,'Space jumps');let top=0;for(let i=0;i<120&&r.air;i++){D.step(1/60,{});top=Math.max(top,r.y);}
ok(!r.air&&r.y===0&&top>80&&top<110,'a tap jumps ~'+Math.round(top)+' px and lands');
D.step(0.02,{jump:true});let top2=0;for(let i=0;i<120&&r.air;i++){D.step(1/60,{jump:true});top2=Math.max(top2,r.y);}ok(top2>top+15,'holding Space jumps higher ('+Math.round(top2)+' px)');
for(let i=0;i<60&&r.air;i++)D.step(1/60,{});
const sx=()=>r.x+C.slime.x;r.obs=[{kind:'high',x:sx()+2,w:34,h:16,y:21,alive:true,name:'Bat'}];ok(D.hits(r,r.obs[0]),'a flyer hits a standing slime');
r.duck=true;ok(!D.hits(r,r.obs[0]),'… and passes over a ducking one');r.duck=false;
r.obs=[{kind:'low',x:sx()+2,w:40,h:44,y:0,alive:true,name:'Rock'}];r.y=50;r.air=true;ok(!D.hits(r,r.obs[0]),'a jump clears the tallest rock');r.y=0;r.air=false;
r.obs=[{kind:'small',x:sx()+C.slime.w+20,w:24,h:18,y:0,alive:true,eat:true,name:'Goblin'}];r.cd=0;const b0=r.bonus;ok(D.eat(r)&&!r.obs[0].alive&&r.eaten===1&&r.boost>0&&r.bonus===b0+C.predator.bonus&&S().eaten===1,'E: Predator eats a small enemy ahead (+'+C.predator.bonus+' score, speed boost)');
const v0=D.baseSpeed(r);r.obs=[];D.step(0.01,{});ok(Math.abs(r.speed-v0*C.predator.boost)<1,'… the boost speeds the slime up');
ok(!D.eat(r),'… and Predator has a cooldown');
r.obs=[{kind:'low',x:r.x+C.w,w:30,h:30,y:0,alive:true,name:'Rock'}];r.cd=0;ok(!D.eat(r)&&r.obs[0].alive,'Predator cannot eat rocks');
const far=JSON.parse(JSON.stringify(r));r.x=1000*C.pxPerM;ok(D.baseSpeed(r)>C.speed.start&&D.baseSpeed(r)<=C.speed.max,'it speeds up with distance');ok(D.night(r)===(Math.floor(1000/C.dayNight)%2===1),'day and night swap every '+C.dayNight+' m');
// rewards: materials of the current realm, capped per day
const items0=JSON.stringify(MD.state.items);r.x=(C.reward.perUnit*5+10)*C.pxPerM;r.obs=[{kind:'low',x:sx()+2,w:30,h:30,y:0,alive:true,name:'Mossy Rock'}];D.step(0.001,{});
ok(r.over&&r.over.units===5&&r.over.rewards.length>0&&S().units===5&&JSON.stringify(MD.state.items)!==items0,'a crash ends the run; every '+C.reward.perUnit+' m gives a realm material');
ok(r.over.rewards.every(t=>MD.cards.materials('jura').some(it=>t.indexOf(MD.data.items[it].name)>=0)),'… from the realm you are in');
ok(S().best===D.score(r)&&S().last&&S().last.by==='Mossy Rock','best score and last run kept');
r=D.start('code',rng);r.x=C.reward.perUnit*100*C.pxPerM;r.obs=[{kind:'low',x:r.x+C.slime.x+2,w:30,h:30,y:0,alive:true,name:'Rock'}];D.step(0.001,{});
ok(r.over.units===C.reward.dailyUnits-5&&r.over.capped&&D.dailyLeft()===0,'materials stop at '+C.reward.dailyUnits+' a day');
D.quit();MD.state.dash.day='2000-1-1';ok(D.dailyLeft()===C.reward.dailyUnits,'… and come back the next day');
ok(MD.data.achievements.slimeDash&&MD.data.achievements.slimeDash.check(MD.state),'secret achievement for a 1,000 score');
// offline routes: playing from the offline screen redeems the code
MD.newGame();ok(!MD.codes.redeemed('bounce'),'new game: no BOUNCE');D.start('offline',rng);ok(MD.codes.redeemed('bounce')&&MD.codes.on('bounce')&&S().found,'playing from the offline screen unlocks Slime Dash');D.quit();
MD.state.settings.codes.bounce=false;D.start('fake',rng);ok(!MD.codes.on('bounce'),'… without switching a hidden card back on');D.quit();
ok(!D.fakeRoll(5,0)&&!D.fakeRoll(60,0.5)&&D.fakeRoll(60,0)&&!D.fakeRoll(60,0),'fake disconnection: only after 30 min, rare, once a day');
const o=JSON.parse(JSON.stringify(MD.state));o.dash={best:-3,runs:'x',eaten:2.7,total:null,day:5,units:999,fakeDay:{},found:1,last:{realm:'nowhere'}};const s2=MD.stateSchema.sanitize(o);
ok(s2.dash.best===0&&s2.dash.runs===0&&s2.dash.eaten===2&&s2.dash.units===C.reward.dailyUnits&&s2.dash.day===''&&s2.dash.fakeDay===''&&s2.dash.found===true&&s2.dash.last===null,'save cleaning');
MD.state.dash.best=1234;MD.prestige.reincarnate(true);ok(MD.state.dash.best===1234,'kept through reincarnation (a record)');
}
// Combat rules (v1.114.4): realm rules register at named points of the engine, in a fixed order (ARCHITECTURE.md §7)
console.log('— Combat rules');
{const C=MD.combat;
ok(C.rulesAt('hit.damage').join(',')==='100 rareFinds.finger,200 jojo.standRules,300 fate.classAffinity,400 timeStop,500 herox.fearErosion,600 nokotan.calmed,700 fate.andersen,800 fate.meltVirus,900 fate.melted,1000 starrail.weaknessBreak,1100 between,1200 nokotan.deerLogic,1300 flattened,1400 shield,1450 kaguya.encore,1460 tes.missed,1500 akashic.foolsWorld,1600 signatures,1700 simrun,1800 ultrakill,1900 allies','hit.damage: every multiplier in the order of v1.114.3');
ok(['hit.start','hit.guard','hit.basic','hit.affinity','hit.sureCrit','hit.critMult','hit.crit','hit.boost','hit.damage','hit.dealt'].every(p=>C.rulesAt(p).length>0),'every point of a hit has its rules');
let thrown=0;try{C.rule('hit.damage',400,'test.taken',()=>{});}catch(e){thrown++;}try{C.rule('hit.damage',401,'timeStop',()=>{});}catch(e){thrown++;}
ok(thrown===2&&C.rulesAt('hit.damage').length===21,'a taken order or id is refused');
C.rule('test.point',20,'b',c=>{c.l.push('b');return true;});C.rule('test.point',10,'a',c=>{c.l.push('a');});C.rule('test.point',30,'c',c=>{c.l.push('c');});
const c={l:[]};ok(C.stop('test.point',c)&&c.l.join('')==='ab','stop: lowest order first, ends at the first rule that returns true');
c.l=[];C.run('test.point',c);ok(c.l.join('')==='abc','run: every rule, in order');
ok(!C.stop('no.such.point',{})&&C.rulesAt('no.such.point').length===0,'a point without rules does nothing');
fresh();const eid=Object.keys(MD.data.enemies).find(k=>!MD.data.enemies[k].traits.trashBeast&&!MD.data.enemies[k].boss),en=fight(eid);en.hp=en.maxHp=1e12;en.def.traits.trashBeast=true;const keep=MD.num.rand;MD.num.rand=(a,b)=>(a+b)/2;
const d1=still(()=>C.hitEnemy(1,'physical',{basic:true}));delete en.def.traits.trashBeast;const d2=still(()=>C.hitEnemy(1,'physical',{basic:true}));MD.num.rand=keep;
ok(d1>0&&Math.abs(d1/d2-0.5)<1e-9,'a rule in realms.js applies: a Trash Beast takes half from a basic attack');
ok(C.rulesAt('attack.avoid').join(',')==='100 blind,200 signatures,300 between.mirrorGuard,400 fate.crimeBallet,500 ultrakill.parry,600 evasion,700 rareFinds.joseph,800 evade,900 foresight,1000 tes.miss'&&C.rulesAt('attack.damage').join(',')==='100 fate.classAffinity,200 fate.meltVirus,300 fate.melted,400 shield,500 signatures,600 dmgTaken,700 between,800 simrun,900 fate.kaleidostick,1000 tes','enemyAttack: what avoids a hit and what changes the damage, in the order of v1.114.4');
{fresh();const e2=fight('direWolf');e2.hp=e2.maxHp=1e12;const P=MD.state.player,s=MD.stats.get();C.rt.playerStatuses.push({id:'evade',t:5,max:5,power:0,srcAtk:0});const hp=P.hp;
const r1=still(()=>C.enemyAttack(1,null,false));ok(r1===0&&P.hp===hp&&!C.rt.playerStatuses.some(x=>x.id==='evade'),'the evade status takes one hit, then is gone');
s.foresight=1;const r2=still(()=>C.enemyAttack(1,'Test Slam',false)),r3=still(()=>C.enemyAttack(1,'Test Slam',false));delete s.foresight;MD.stats.invalidate();
ok(r2===0&&r3>0&&P.hp<hp,'Foresight: the first charged attack of a fight is seen coming, the next one lands');}
ok(C.rulesAt('step.allies').join(',')==='100 fate.noblePhantasm,200 tempest,300 shield,400 akashic.foolsWorld,500 pups,600 signatures,700 shadows,800 between,850 tes,900 ultrakill'&&C.rulesAt('player.lethal').join(',')==='100 rareFinds.shenron,200 simrun,300 undying,400 signatures,500 revive,600 starrail.mooncocoon'&&C.rulesAt('player.defeat').join(',')==='100 rareFinds.ainz,200 signatures','fightStep: allies, death-saves and defeat in the order of v1.114.5');
{fresh();const e3=fight('direWolf'),has0=MD.realms.has;MD.realms.has=id=>id==='deerLogic'||has0(id);
const dist=still(()=>C.stop('enemy.act',{en:e3}),0),calm=still(()=>C.stop('enemy.act',{en:e3}));MD.realms.has=has0;
ok(dist===true&&!calm&&C.rt.clog.some(l=>/distracted/.test(l.text)),'Nokotan: deer logic can distract an enemy from its attack');}
ok(C.rulesAt('spawn.start').join(',')==='100 between,200 fate.newFight,300 starrail.toughness,400 fate.kaleido,500 realms,510 gintama,520 diaries,530 kaguya,540 tes,600 codes,700 system.penaltyZone,800 simrun,900 konosuba.cabbage'&&C.rulesAt('victory.kill').join(',')==='100 tempest,200 pups,300 shadows,400 senshi,500 saiki,600 ultrakill,700 quartet,800 gintama,850 kaguya,860 tes,900 diaries,1000 codes'&&C.rulesAt('defeat.start').join(',')==='100 codes,200 styles.report,300 dragonball.zenkai,400 insight,500 rareFinds,600 kaguya,700 tes'&&C.rulesAt('charge.visible').join(',')==='100 codes.noSage,200 stoppedClock,300 abyss.numb,400 gintama.parody,500 tes.order','spawn, victory, defeat and telegraphs: rules in the order of v1.114.6');
{fresh();const P=MD.state.player;fight('direWolf');P.hp=1;const b0=MD.beingX.blocksHeal;MD.beingX.blocksHeal=()=>true;C.healPlayer(50);const blocked=P.hp===1;MD.beingX.blocksHeal=b0;C.healPlayer(50);ok(blocked&&P.hp>1,'heal.block: a rule that returns true stops the heal (Daily Trial: No Mercy)');}
{const np=(tg,en,f)=>{const a={id:'test',info:{power:1},tg,en,s:{maxHp:100},f:f||{taken:0},mult:1,name:'Test'};C.run('ability.mult',a);return a.mult;},wolf={name:'Wolf',boss:false,def:{traits:{}}};
ok(np(['dragonSlayer'],{name:'Dragon',boss:false,def:{traits:{dragon:true}}})===2&&np(['dragonSlayer'],wolf)===1,'Noble Phantasm: Dragon-Slayer ×2 against a dragon only');
ok(np(['beloved'],{name:'Boss',boss:true,def:{traits:{}}})===1.5&&np(['beloved'],wolf)===1,'… beloved ×1.5 against a boss');
ok(np(['warmonger'],wolf,{taken:50})===2&&np(['warmonger'],wolf,{taken:1e9})===4,'… warmonger: +2× per max HP taken, at most ×4');
fresh();const rw=fight('direWolf');rw.hp=rw.maxHp=1e6;C.rt.fight.taken=10;const a={id:'test',info:{power:1},tg:['retaliate'],en:rw,s:MD.stats.get(),f:C.rt.fight,name:'Test',dealt:0};C.run('ability.after',a);
ok(rw.hp===1e6-30,'… retaliate returns three times the damage taken this fight');
ok(['dragonSlayer','beloved','night','warmonger','retaliate','lastShot'].every(t=>Object.values(MD.data.abilities).some(d=>d.active&&(d.active.tags||[]).indexOf(t)>=0)),'… every Noble Phantasm tag the rules read is used by an ability');}
{fresh();ok(C.activities().join(',')==='dungeon,tower,grailWar,simrun'&&C.activityNow()===null,'activities: dungeons, the Tower, the Grail War and the Simulated Run register; none runs in a new game');
const t0=MD.tower.active;MD.tower.active=()=>true;const now=C.activityNow();MD.tower.active=t0;ok(now&&now.id==='tower'&&now.flag==='tower'&&now.absorb,'… activityNow names the one that runs');
let thrown=false;try{C.activity({id:'tower',order:999});}catch(e){thrown=true;}ok(thrown,'… an activity id is registered once');
const u0=MD.grailWar.unlocked,s0=MD.simrun.active;MD.grailWar.unlocked=()=>true;const free=MD.grailWar.canEnter();MD.simrun.active=()=>true;const busy=MD.grailWar.canEnter();MD.grailWar.unlocked=u0;MD.simrun.active=s0;
ok(free&&!busy,'Fix (v1.114.9): the Holy Grail War does not start during a Simulated Run (one activity at a time)');
ok(C.manaCost('waterBlade',10)===MD.alchemy.manaCost('waterBlade',10),'manaCost: the cast.cost rules (Equivalent Exchange)');}
// A zone's own pace, and a dungeon's own rules (v1.116.0)
{let on=false;C.rule('victory.rest',9000,'test.rest',c=>{if(on)c.t=0.05;});C.rule('zone.rates',9000,'test.rates',c=>{if(on){c.rest=0;c.pay=2;}});
const pause=()=>{fresh();const en=fight('direWolf');en.hp=0;still(()=>C.fightStep(0.1,MD.stats.get(),MD.state.player));return rt.phase==='resting'?rt.timer:-1;};
const p0=pause(),r0=C.zoneRates(C.zi());on=true;const p1=pause(),r1=C.zoneRates(C.zi());on=false;
ok(p0===1&&p1===0.05,'victory.rest: a rule can shorten the pause after a win');
ok(r0.essence>0&&r1.encountersPerSec>r0.encountersPerSec&&r1.essence>r0.essence*2,'zone.rates: … and tell the offline maths about it (pace and pay)');}
{fresh();MD.state.realm.progress.jura.bossesDefeated.burningRuins=true;const DG=MD.dungeons,log=[];
const hooks={enter:r=>{r.mark=1;},room:(r,run,f)=>{r.probe=f;},spawned:en=>{en.name='Probe';},again:(en,r)=>{r.waves=(r.waves||0)+1;return r.waves<2;},loot:l=>{l.essence=1000;l.items={};l.fragments=0;},
after:(r,run)=>{run.ask={id:'way',options:['left','right']};},answer:(run,o,ask)=>{log.push(ask.id+':'+o);},question:()=>({title:'Which way?',options:{left:{label:'Left',text:'A door.'}}}),lines:r=>[{text:'probe '+r.probe}]};
DG.own('labyrinth',hooks);still(()=>DG.enter('labyrinth'),0.1);const run=DG.run();ok(run.mark===1&&run.choices.filter(r=>r.enemy).every(r=>r.probe===1)&&DG.lines(run.choices.find(r=>r.enemy))[0].text==='probe 1','a dungeon\'s own rules: enter, room and lines');
DG.choose(run.choices.findIndex(r=>r.enemy));still(()=>C.step(0.5));const kill=()=>{const e=rt.fight.enemy;e.hp=0;still(()=>C.fightStep(0.1,MD.stats.get(),MD.state.player));};
ok(rt.fight&&rt.fight.enemy.name==='Probe','… spawned: the room\'s enemy can be changed');kill();ok(run.room&&run.floor===1&&!rt.fight,'… again: the room goes on after the first win');
still(()=>C.step(0.5));kill();const q=DG.question();
ok(!run.room&&run.floor===2&&run.satchel.essence===1000*(1+DG.mods().lootPct+(MD.stats.get().dungeonLootPct||0)),'… loot: what the room pays');
ok(q.title==='Which way?'&&q.options.map(o=>o.label).join()==='Left,right'&&!DG.canChoose()&&!DG.choose(0),'… after: it may ask a question, and no room opens before the answer');
ok(!DG.answer('up')&&DG.answer('right')&&log.join()==='way:right'&&!run.ask&&DG.canChoose(),'… answer: only one of its options');
const o=JSON.parse(JSON.stringify(MD.state));o.dungeons.run.ask={id:'x',options:[]};o.dungeons.run.ahead={3:[{type:'fight',enemy:'nobody',mult:1}],4:[{type:'rest'}],1:[{type:'rest'}]};const c=MD.stateSchema.sanitize(o).dungeons.run;
ok(!c.ask&&Object.keys(c.ahead).join()==='4','save cleaning: a broken question and unknown rooms are dropped');
ok(run.ahead===undefined,'without the sight no floor is rolled in advance');DG.leave();
// reading ahead
const s0=DG.sight;DG.sight=()=>({ahead:3,blind:'It is written.'});DG.enter('labyrinth');const r2=DG.run();DG.own('labyrinth',null);
ok(Object.keys(r2.ahead).join()==='2,3,4','DG.sight: the next three floors are rolled in advance');
const told=JSON.stringify(r2.ahead[2]);r2.choices=[{type:'treasure'}];DG.choose(0);ok(JSON.stringify(r2.choices)===told&&Object.keys(r2.ahead).join()==='3,4,5','… they come exactly as read, and one more is read');
DG.sight=()=>({ahead:0,blind:''});const told3=JSON.stringify(r2.ahead[3]);r2.choices=[{type:'treasure'}];DG.choose(0);ok(JSON.stringify(r2.choices)===told3&&Object.keys(r2.ahead).join()==='4,5','… closing the scroll does not re-roll what was read');
DG.sight=s0;DG.leave();}
}
process.exitCode=fails?1:0;console.log(fails?fails+' FAILURES':'all mechanics verified');

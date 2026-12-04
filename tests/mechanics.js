/* tests/mechanics.js — direct checks of every Phase 2 special mechanic. Run: node tests/mechanics.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');const root=path.join(__dirname,'..');
const html=fs.readFileSync(root+'/index.html','utf8');const files=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(f=>!/ui\.js|main\.js/.test(f));
const ctx={console,Date,Math,JSON,TextEncoder,TextDecoder,btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};ctx.window=ctx;vm.createContext(ctx);
for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const MD=ctx.MD;let fails=0;const ok=(c,m)=>{console.log((c?'  ok   ':'  FAIL ')+m);if(!c)fails++;};
function fresh(){MD.newGame();MD.combat.reset();MD.state.player.level=30;MD.stats.invalidate();MD.state.player.hp=MD.stats.get().maxHp;MD.state.player.mana=1e4;MD.state.upgrades.manaVessel=200;MD.stats.invalidate();MD.state.player.mana=MD.stats.get().maxMana;}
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
fresh();E.ev().nodes.chronarch=5;E.ev().species=1;MD.stats.invalidate();en=fight('armorsaurus');const hp0=MD.state.player.hp;C.enemyAttack(2.5,'Tail Slam');ok(MD.state.player.hp===hp0,'Foresight: first charged attack dodged');
C.enemyAttack(2.5,'Tail Slam');ok(MD.state.player.hp<hp0,'Foresight: only once per fight');
// windup
en.def.traits; MD.stats.invalidate();ok(MD.stats.get().windupPct===0.35,'Chronarch windup stat');
// Spell echo
fresh();E.ev().nodes.arcane=5;E.ev().species=1;MD.stats.invalidate();MD.abilities.acquire('waterBlade');MD.state.loadout=['waterBlade',null,null];let echoes=0;
for(let i=0;i<200;i++){en=fight('direWolf');en.hp=en.maxHp=1e9;rt.cooldowns={};MD.state.player.mana=1e4;rt.clog=[];C.cast('waterBlade',true);if(rt.clog.some(l=>/^Echo/.test(l.text)))echoes++;}
ok(echoes>20&&echoes<70,'Spell Echo ~20% ('+echoes+'/200)');
// Adaptation
fresh();E.ev().nodes.chimera=5;E.ev().species=1;MD.stats.invalidate();en=fight('salamander');for(let i=0;i<10;i++)C.enemyAttack(1);ok(Math.abs(rt.fight.adapt.fire-0.3)<1e-9,'Adaptation caps at +30% fire');
// Domain
fresh();MD.state.realm.progress.jura.zoneKills={0:99,1:99};MD.stats.invalidate();const a0=MD.stats.get().atk;E.ev().nodes.architect=5;E.ev().species=1;MD.stats.invalidate();ok(MD.stats.get().atk>a0*1.04,'Domain: ATK from cleared zones');
// Gluttony devour
fresh();E.ev().uniques.predator=1;MD.state.sage.analysis.direWolf=100;MD.state.predator.level=5;MD.stats.invalidate();en=fight('direWolf');en.hp=en.maxHp*0.05;C.fightStep(0.1,MD.stats.get(),MD.state.player);
ok(MD.state.stats.kills===1&&(MD.state.predator.absorbed.direWolf||0)>=1,'Gluttony devours <10% HP and absorbs');
en=fight('flameSpirit');en.hp=en.maxHp*0.03;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(rt.fight&&rt.fight.enemy.id==='flameSpirit','Gluttony does not devour Flame Spirit (needs water)');
// Raphael
fresh();MD.state.sage.level=6;MD.state.sage.research.done.prediction=true;for(const id of Object.keys(MD.data.enemies).slice(0,10))MD.state.sage.analysis[id]=100;MD.state.resources.evoPoints=6;
ok(E.evolveUnique('greatSage')&&MD.sage.slotCount()===2&&MD.abilities.displayName('greatSage')==='Raphael','Raphael: evolves, 2 research slots');
MD.state.resources.research=1e4;ok(MD.sage.start('potion')&&MD.sage.start('analysisOpt')&&MD.state.sage.research.slots.length===2,'Raphael: two projects run at once');
en=fight('direWolf');MD.state.player.mana=MD.stats.get().maxMana;rt.focusCd=0;MD.state.sage.analysis.direWolf=0;C.fightStep(0.1,MD.stats.get(),MD.state.player);ok(rt.focusCd>0,'Raphael: auto Focus Analysis');
// research queue
fresh();MD.state.sage.research.done.researchQueue=true;MD.state.sage.level=5;MD.state.resources.research=1e4;MD.sage.start('potion');MD.sage.start('analysisOpt');MD.sage.start('autoSynth');
ok(MD.state.sage.research.queue.join()==='analysisOpt,autoSynth','queue holds projects (autoSynth waits for its prerequisite)');
MD.sage.tickResearch(1e4);ok(MD.state.sage.research.slots[0]&&MD.state.sage.research.slots[0].id==='analysisOpt','queue starts next on completion');
// auto-buy
fresh();MD.state.sage.research.done.autoBuy=true;MD.state.automation.autoBuy={condensation:true};MD.state.resources.essence=1000;MD.automation.run();ok(MD.state.upgrades.condensation>5&&!MD.state.upgrades.viscousStrike,'auto-buy only marked upgrades');
// 4th slot
fresh();E.ev().species=1;MD.state.resources.evoPoints=10;MD.state.player.level=24;MD.abilities.acquire('blackFlame');E.ev().uniques.predator=1;ok(E.evolveSpecies()&&MD.state.loadout.length===4,'Demon Lord Seed gives 4th slot');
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
fresh();MD.abilities.acquire('senseHeat');MD.state.abilities.senseHeat.mastery=1200;MD.state.resources.evoPoints=10;MD.stats.invalidate();const acc0=MD.stats.get().accuracy,cm0=MD.stats.get().critMult;
E.chooseBranch('senseHeat','magicSense');E.chooseBranch('senseHeat','predatorEye');MD.stats.invalidate();
ok(E.stacks('senseHeat')&&!E.hasModes('senseHeat')&&MD.stats.get().accuracy>acc0*1.9&&MD.stats.get().critMult===cm0+0.5,'stacking passive: Magic Sense + Predator\'s Eye both apply');
// contradictory passive -> modes
fresh();MD.abilities.acquire('bodyArmor');MD.state.abilities.bodyArmor.mastery=1200;MD.state.resources.evoPoints=10;E.chooseBranch('bodyArmor','fortress');E.chooseBranch('bodyArmor','carapace');
ok(E.hasModes('bodyArmor')&&!E.stacks('bodyArmor'),'contradictory passive (Body Armor) becomes modes');
// Raphael grants both + auto mode
fresh();MD.abilities.acquire('waterBlade');MD.state.abilities.waterBlade.mastery=90;MD.state.resources.evoPoints=20;E.chooseBranch('waterBlade','current');
MD.state.sage.level=6;MD.state.sage.research.done.prediction=true;for(const id of Object.keys(MD.data.enemies).slice(0,10))MD.state.sage.analysis[id]=100;E.evolveUnique('greatSage');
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
fresh();MD.state.realm.progress.jura.bossesDefeated[4]=true;MD.state.realm.progress.jura.maxZone=4;MD.resources.addItem('spiritCore',1);MD.realms.checkUnlocks();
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
fresh();MD.state.realm.progress.jura.bossesDefeated[4]=true;MD.state.realm.unlocked.jura=true;MD.resources.addItem('warBanner',2);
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
const v3=JSON.parse(JSON.stringify(MD.state));v3.version=3;delete v3.equipment;delete v3.raids;const m4=MD.stateSchema.sanitize(v3);ok(m4.version===4&&m4.equipment&&m4.raids&&m4.equipment.owned,'v3 save migrates to v4');
process.exitCode=fails?1:0;console.log(fails?fails+' FAILURES':'all mechanics verified');

/* data/achievements.js — achievements and titles (Phase 5, pure data).
   achievement: { name, desc, cat, pts, title?, secret?, check(st) → bool, progress?(st) → [have, need] }
   Points add a small permanent bonus (see scripts/achievements.js). Titles are cosmetic and shown next to your name. */
(function (MD) {
  'use strict';
  const own = (st, ids) => ids.filter(id => st.abilities[id]).length;
  const boss = (st, realm, zone) => !!(st.realm.progress[realm] && st.realm.progress[realm].bossesDefeated[zone]);
  const raid = (st, id) => (st.raids.cleared[id] || 0) > 0 || (st.achievements && st.achievements.raidsEver && st.achievements.raidsEver[id]);
  const full = st => Object.values(st.sage.analysis).filter(v => v >= 100).length;
  const stands = st => Object.keys(st.abilities).filter(id => MD.data.abilities[id] && MD.data.abilities[id].stand && !st.abilities[id].temp).length;
  const lvlsum = st => Object.values(st.tempest.buildings).reduce((a, b) => a + b, 0);
  const n = (have, need) => [Math.min(have, need), need];

  MD.data.achievementCats = { progress: 'Growth', combat: 'Combat', predator: 'Predator', sage: 'Great Sage', evolution: 'Evolution', realms: 'Realms', raids: 'Raids', depths: 'Dungeons & Tower', tempest: 'Tempest', soul: 'Reincarnation', secret: 'Secrets' };

  MD.data.achievements = {
    /* Growth */
    lv10: { cat: 'progress', name: 'No Longer Just a Slime', desc: 'Reach level 10.', pts: 5, check: st => st.player.level >= 10, progress: st => n(st.player.level, 10) },
    lv40: { cat: 'progress', name: 'Monster of Note', desc: 'Reach level 40.', pts: 10, check: st => st.player.level >= 40, progress: st => n(st.player.level, 40) },
    lv100: { cat: 'progress', name: 'Calamity Class', desc: 'Reach level 100.', pts: 25, title: 'Calamity', check: st => st.player.level >= 100, progress: st => n(st.player.level, 100) },
    ess1m: { cat: 'progress', name: 'Condensed', desc: 'Earn 1M Essence in total.', pts: 5, check: st => st.stats.essenceEarned >= 1e6, progress: st => n(st.stats.essenceEarned, 1e6) },
    ess1b: { cat: 'progress', name: 'Magicule Reservoir', desc: 'Earn 1B Essence in total.', pts: 10, check: st => st.stats.essenceEarned >= 1e9, progress: st => n(st.stats.essenceEarned, 1e9) },
    ess1t: { cat: 'progress', name: 'Living Magicule Sea', desc: 'Earn 1T Essence in total.', pts: 25, check: st => st.stats.essenceEarned >= 1e12, progress: st => n(st.stats.essenceEarned, 1e12) },
    /* Combat */
    kills100: { cat: 'combat', name: 'Cave Hunter', desc: 'Win 100 encounters.', pts: 5, check: st => st.stats.kills >= 100, progress: st => n(st.stats.kills, 100) },
    kills10k: { cat: 'combat', name: 'Unstoppable', desc: 'Win 10,000 encounters.', pts: 10, check: st => st.stats.kills >= 1e4, progress: st => n(st.stats.kills, 1e4) },
    kills100k: { cat: 'combat', name: 'Disaster Incarnate', desc: 'Win 100,000 encounters.', pts: 25, title: 'Disaster', check: st => st.stats.kills >= 1e5, progress: st => n(st.stats.kills, 1e5) },
    reform: { cat: 'combat', name: 'Reformation', desc: 'Be defeated — and reform. Every slime does.', pts: 5, check: st => st.stats.deaths >= 1 },
    tempo: { cat: 'combat', name: 'Tempo', desc: 'Interrupt, dodge or slow enemies 500 times.', pts: 10, check: st => st.stats.tempo >= 500, progress: st => n(st.stats.tempo, 500) },
    /* Predator */
    abs100: { cat: 'predator', name: 'Appetite', desc: 'Absorb 100 times.', pts: 5, check: st => st.stats.absorbs >= 100, progress: st => n(st.stats.absorbs, 100) },
    abs10k: { cat: 'predator', name: 'Bottomless', desc: 'Absorb 10,000 times.', pts: 25, title: 'The Insatiable', check: st => st.stats.absorbs >= 1e4, progress: st => n(st.stats.absorbs, 1e4) },
    skills10: { cat: 'predator', name: 'Collector', desc: 'Own 10 abilities.', pts: 5, check: st => Object.keys(st.abilities).length >= 10, progress: st => n(Object.keys(st.abilities).length, 10) },
    skills30: { cat: 'predator', name: 'Skill Hoarder', desc: 'Own 30 abilities.', pts: 10, check: st => Object.keys(st.abilities).length >= 30, progress: st => n(Object.keys(st.abilities).length, 30) },
    skills50: { cat: 'predator', name: 'All That Was Devoured', desc: 'Own 50 abilities.', pts: 25, title: 'Devourer of Skills', check: st => Object.keys(st.abilities).length >= 50, progress: st => n(Object.keys(st.abilities).length, 50) },
    fusion: { cat: 'predator', name: 'Synthesis', desc: 'Fuse a skill.', pts: 10, check: st => own(st, Object.keys(MD.data.skillFusions)) >= 1 },
    /* Great Sage */
    full10: { cat: 'sage', name: 'Answer: Analysis Complete', desc: 'Fully analyse 10 enemies.', pts: 5, check: st => full(st) >= 10, progress: st => n(full(st), 10) },
    full50: { cat: 'sage', name: 'Encyclopaedia', desc: 'Fully analyse 50 enemies.', pts: 25, title: 'Walking Encyclopaedia', check: st => full(st) >= 50, progress: st => n(full(st), 50) },
    research25: { cat: 'sage', name: 'Parallel Thought', desc: 'Complete 25 research projects.', pts: 10, check: st => Object.keys(st.sage.research.done).length >= 25, progress: st => n(Object.keys(st.sage.research.done).length, 25) },
    /* Evolution */
    demonSlime: { cat: 'evolution', name: 'Named Monster', desc: 'Evolve into a Demon Slime.', pts: 5, check: st => st.evolution.species >= 1 },
    trueDL: { cat: 'evolution', name: 'Harvest Festival', desc: 'Awaken as a True Demon Lord.', pts: 25, title: 'Demon Lord', check: st => st.evolution.species >= 3 || st.prestige.count > 0 },
    spirit: { cat: 'evolution', name: 'Beyond Flesh', desc: 'Become a Spiritual Lifeform.', pts: 25, check: st => st.evolution.species >= 4 },
    raphael: { cat: 'evolution', name: 'Lord of Wisdom', desc: 'Great Sage becomes Raphael.', pts: 10, title: 'Lord of Wisdom', check: st => st.evolution.uniques.greatSage >= 1 },
    ciel: { cat: 'evolution', name: 'Wisdom Given Form', desc: 'Raphael becomes Ciel.', pts: 25, title: 'Beloved of Ciel', check: st => st.evolution.uniques.greatSage >= 2 },
    gluttony: { cat: 'evolution', name: 'Gluttony', desc: 'Predator devours Starved and becomes Gluttony.', pts: 10, check: st => st.evolution.uniques.predator >= 1 },
    beelzebuth: { cat: 'evolution', name: 'Lord of Gluttony', desc: 'Gluttony becomes Beelzebuth.', pts: 25, title: 'Lord of Gluttony', check: st => st.evolution.uniques.predator >= 2 },
    azathoth: { cat: 'evolution', name: 'The Void', desc: 'Beelzebuth becomes Azathoth.', pts: 25, title: 'Void God', check: st => st.evolution.uniques.predator >= 3 },
    /* Realms */
    konosuba: { cat: 'realms', name: 'Truck-kun Was Not Involved', desc: 'Reach the KonoSuba realm.', pts: 5, check: st => !!st.realm.unlocked.konosuba || (st.achievements.realmsEver || {}).konosuba },
    overlord: { cat: 'realms', name: 'Preparation Is Everything', desc: 'Reach the Overlord realm.', pts: 10, check: st => !!st.realm.unlocked.overlord || (st.achievements.realmsEver || {}).overlord },
    rezero: { cat: 'realms', name: 'Return by Death', desc: 'Reach the Re:Zero realm.', pts: 10, check: st => !!st.realm.unlocked.rezero || (st.achievements.realmsEver || {}).rezero },
    jojo: { cat: 'realms', name: 'Stand Users Attract', desc: 'Reach the JoJo realm.', pts: 10, check: st => !!st.realm.unlocked.jojo || (st.achievements.realmsEver || {}).jojo },
    fate: { cat: 'realms', name: 'I Ask of You, Are You My Master?', desc: 'Reach the Fate realm.', pts: 10, check: st => !!st.realm.unlocked.fate || (st.achievements.realmsEver || {}).fate },
    heracles: { cat: 'realms', name: 'Twelve Labours, Twelve Lives', desc: 'Defeat Berserker in the Einzbern Forest.', pts: 15, check: st => boss(st, 'fate', 'einzbernForest') },
    arrow1: { cat: 'realms', name: 'Pierced by the Arrow', desc: 'Awaken a Stand with the Stand Arrow.', pts: 10, check: st => (st.arrow.awakened || 0) >= 1 },
    requiem: { cat: 'secret', secret: true, name: 'This Is… Requiem', desc: 'Let the Arrow pierce Gold Experience.', pts: 25, title: 'Golden Wind', check: st => !!(st.abilities.goldExperience && st.abilities.goldExperience.stage >= 1) },
    tarotAll: { cat: 'realms', name: 'Destiny\'s Spread', desc: 'Copy every Stand foretold by the tarot.', pts: 20, title: 'Reader of Fates',
      check: st => MD.data.majorArcana.filter(c => c.stand).every(c => !!st.abilities[c.stand]), progress: st => n(MD.data.majorArcana.filter(c => c.stand && st.abilities[c.stand]).length, MD.data.majorArcana.filter(c => c.stand).length) },
    stands20: { cat: 'realms', name: 'Stand Encyclopedia', desc: 'Own 20 Stands (borrowed ones do not count).', pts: 25, check: st => stands(st) >= 20, progress: st => n(stands(st), 20) },
    poker1: { cat: 'realms', name: 'Call!', desc: 'Win a hand of poker against D\'Arby.', pts: 5, check: st => st.den.won >= 1 },
    pokerCaught: { cat: 'secret', secret: true, name: 'Good Grief', desc: 'Catch D\'Arby cheating.', pts: 10, check: st => st.den.caught >= 1 },
    pokerStreak: { cat: 'realms', name: 'On a Roll', desc: 'Win 6 hands in a row.', pts: 10, check: st => st.den.best >= 6, progress: st => n(st.den.best, 6) },
    dollsAll: { cat: 'realms', name: 'Every Soul Returned', desc: 'Free every soul in Terence\'s dolls.', pts: 20, check: st => MD.data.soulDolls.filter(d => !d.final).every(d => st.den.dolls[d.id]), progress: st => n(MD.data.soulDolls.filter(d => !d.final && st.den.dolls[d.id]).length, MD.data.soulDolls.filter(d => !d.final).length) },
    terence: { cat: 'realms', name: 'Game Over, Terence', desc: 'Beat Terence T. D\'Arby himself.', pts: 20, title: 'Soul Reader\'s Bane', check: st => !!st.den.dolls.terence },
    herox: { cat: 'secret', secret: true, name: 'To Be Hero X', desc: 'Find the secret realm of heroes.', pts: 15, check: st => !!st.realm.unlocked.herox || (st.achievements.realmsEver || {}).herox },
    trustMax: { cat: 'realms', name: 'If They Believe, You Can Fly', desc: 'Reach the maximum Trust Value.', pts: 20, title: 'The People\'s Hero', check: st => (st.trust.best || 0) >= MD.data.trustConfig.max, progress: st => n(Math.floor(st.trust.best || 0), MD.data.trustConfig.max) },
    ruinsRaid: { cat: 'raids', name: 'The Ruins Incident', desc: 'Clear the Ruins Incident.', pts: 20, check: st => raid(st, 'ruinsIncident') },
    tournamentRaid: { cat: 'raids', name: 'Seat of X', desc: 'Win the Hero Ranking Tournament.', pts: 30, title: 'Number One', check: st => raid(st, 'heroTournament') },
    heroesAll: { cat: 'realms', name: 'Hero Collector', desc: 'Own every hero power.', pts: 25, check: st => Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].hero).every(id => !!st.abilities[id]),
      progress: st => n(Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].hero && st.abilities[id]).length, Object.keys(MD.data.abilities).filter(id => MD.data.abilities[id].hero).length) },
    cabbage1: { cat: 'realms', name: 'Cabbage Season!', desc: 'Catch a Season\'s Cabbage.', pts: 5, check: st => st.cabbage.caught >= 1 },
    cabbage100: { cat: 'realms', name: 'Cabbage Connoisseur', desc: 'Catch 100 Season\'s Cabbages.', pts: 15, title: 'Cabbage Hunter', check: st => st.cabbage.caught >= 100, progress: st => n(st.cabbage.caught, 100) },
    caravan1: { cat: 'progress', name: 'First Caravan', desc: 'Complete a trade caravan.', pts: 5, check: st => st.caravans.trips >= 1 },
    caravan50: { cat: 'progress', name: 'Trade Federation', desc: 'Complete 50 trade caravans.', pts: 15, title: 'Merchant of Tempest', check: st => st.caravans.trips >= 50, progress: st => n(st.caravans.trips, 50) },
    caravanAmbush: { cat: 'secret', secret: true, name: 'Should Have Hired Benimaru', desc: 'Have a caravan ambushed.', pts: 5, check: st => (st.caravans.ambushed || 0) >= 1 },
    walpurgis1: { cat: 'evolution', name: 'Walpurgis Night', desc: 'Attend the Walpurgis Banquet.', pts: 10, check: st => st.walpurgis.sessions >= 1 },
    octagram: { cat: 'raids', name: 'Octagram', desc: 'Win the trial against Clayman in front of the council.', pts: 25, title: 'Demon Lord of the Octagram', check: st => raid(st, 'walpurgisTrial') },
    milimFriend: { cat: 'secret', secret: true, name: 'Best Friends Forever', desc: 'Reach the highest favour with Milim.', pts: 10, check: st => (st.walpurgis.favour.milim || 0) - 100 >= 100 },
    allPatrons: { cat: 'evolution', name: 'Friends in Dark Places', desc: 'Reach favour 50 with every Demon Lord.', pts: 25, check: st => Object.keys(MD.data.demonLords).every(id => (st.walpurgis.favour[id] || 100) - 100 >= 50),
      progress: st => n(Object.keys(MD.data.demonLords).filter(id => (st.walpurgis.favour[id] || 100) - 100 >= 50).length, Object.keys(MD.data.demonLords).length) },
    ascend1: { cat: 'raids', name: 'Ascension', desc: 'Ascend a Servant.', pts: 5, check: st => Object.keys(st.ascension || {}).some(k => st.ascension[k] >= 1) },
    masterwork: { cat: 'raids', name: 'Masterwork', desc: 'Ascend a Servant to its final stage.', pts: 15, title: 'Master of Masterworks', check: st => Object.keys(st.ascension || {}).some(k => st.ascension[k] >= MD.data.ascensionConfig.max) },
    masterworkAce: { cat: 'secret', secret: true, name: 'The Grail\'s Finest', desc: 'Make a tournament-exclusive Servant a Masterwork.', pts: 15, check: st => Object.keys(st.ascension || {}).some(k => st.ascension[k] >= MD.data.ascensionConfig.max && MD.data.abilities[k] && MD.data.abilities[k].tournamentOnly) },
    stands3: { cat: 'realms', name: 'Stand Collector', desc: 'Own 3 Stands (borrowed ones do not count).', pts: 10, check: st => stands(st) >= 3, progress: st => n(stands(st), 3) },
    /* Raids */
    orcRaid: { cat: 'raids', name: 'The Orc Disaster Ends', desc: 'Clear the Orc Disaster.', pts: 10, check: st => raid(st, 'orcDisaster') },
    destroyerRaid: { cat: 'raids', name: 'Fortress Breaker', desc: 'Clear the Mobile Fortress Destroyer.', pts: 10, check: st => raid(st, 'destroyer') },
    falmuthRaid: { cat: 'raids', name: 'Twenty Thousand Souls', desc: 'Clear the Battle of Falmuth.', pts: 10, check: st => raid(st, 'falmuth') },
    tombRaid: { cat: 'raids', name: 'Nazarick Has Fallen', desc: 'Clear the Assault on the Great Tomb.', pts: 10, check: st => raid(st, 'greatTomb') },
    whaleRaid: { cat: 'raids', name: 'The Fog Lifts', desc: 'Subjugate the White Whale.', pts: 10, check: st => raid(st, 'whiteWhale') },
    dioRaid: { cat: 'raids', name: 'ZA WARUDO, Undone', desc: 'Clear DIO\'s Mansion.', pts: 25, title: 'Time\'s Equal', check: st => raid(st, 'dioMansion') },
    hansRaid: { cat: 'raids', name: 'Hot Springs, Saved', desc: 'Defeat Hans, the Deadly Poison Slime.', pts: 10, check: st => raid(st, 'hansRaid') },
    jaldabaothRaid: { cat: 'raids', name: 'The Gate of Flames Closes', desc: 'Repel Jaldabaoth\'s Invasion.', pts: 10, check: st => raid(st, 'jaldabaoth') },
    rabbitRaid: { cat: 'raids', name: 'Not One Left', desc: 'Defeat the Great Rabbit.', pts: 10, check: st => raid(st, 'greatRabbit') },
    pillarRaid: { cat: 'raids', name: 'Sunlight Yellow Overdrive!', desc: 'Defeat the Pillar Men.', pts: 15, title: 'Hamon Master', check: st => raid(st, 'pillarMen') },
    grailWar4: { cat: 'raids', name: 'The King of Heroes, Humbled', desc: 'Clear the Fourth Holy Grail War.', pts: 15, check: st => raid(st, 'fourthGrailWar') },
    grailWar5: { cat: 'raids', name: 'All the World\'s Evils', desc: 'Clear the Corrupted Grail.', pts: 20, title: 'Victor of the Grail War', check: st => raid(st, 'grailCorruption') },
    allRaids: { cat: 'raids', name: 'Multiverse Raider', desc: 'Clear every raid.', pts: 25, title: 'Multiverse Raider', check: st => Object.keys(MD.data.raids).every(id => raid(st, id)) },
    /* Dungeons & Tower */
    dungeon10: { cat: 'depths', name: 'Relic Hunter', desc: 'Reach floor 10 in any dungeon.', pts: 10, check: st => Math.max(0, ...Object.values(st.dungeons.best)) >= 10 },
    dungeon25: { cat: 'depths', name: 'Deep Delver', desc: 'Reach floor 25 in any dungeon.', pts: 25, title: 'Delver', check: st => Math.max(0, ...Object.values(st.dungeons.best)) >= 25 },
    tower10: { cat: 'depths', name: 'First Steps Up', desc: 'Clear Infinite Tower floor 10.', pts: 5, check: st => st.tower.best >= 10, progress: st => n(st.tower.best, 10) },
    tower50: { cat: 'depths', name: 'Halfway to Nowhere', desc: 'Clear Infinite Tower floor 50.', pts: 25, check: st => st.tower.best >= 50, progress: st => n(st.tower.best, 50) },
    tower100: { cat: 'depths', name: 'Climber of the Infinite', desc: 'Clear Infinite Tower floor 100.', pts: 25, title: 'Tower Conqueror', check: st => st.tower.best >= 100, progress: st => n(st.tower.best, 100) },
    /* Tempest */
    kitchen1: { cat: 'tempest', name: 'Shion Made This', desc: 'Eat a meal cooked by Shion.', pts: 5, check: st => st.kitchen.cooked >= 1 },
    kitchenDisaster: { cat: 'secret', secret: true, name: 'It Moved', desc: 'Survive one of Shion\'s disasters.', pts: 5, check: st => st.kitchen.disasters >= 1 },
    kitchenChef: { cat: 'tempest', name: 'Unique Skill: Chef', desc: 'Let Shion cook until she awakens Chef.', pts: 15, title: 'Shion\'s Taste Tester',
      check: st => st.kitchen.cooked >= MD.data.kitchenConfig.chefAt, progress: st => n(st.kitchen.cooked, MD.data.kitchenConfig.chefAt) },
    flawlessForge: { cat: 'tempest', name: 'Kaijin Approves', desc: 'Forge gear with three perfect strikes.', pts: 10, check: st => (st.flags.flawlessForge || 0) >= 1 },
    grailBlessing: { cat: 'raids', name: 'Blessed by the Grail', desc: 'Raise the Grail Blessing to its maximum.', pts: 15, check: st => (st.grailWar.blessing || 0) >= MD.data.grailShop.blessing.max,
      progress: st => n(st.grailWar.blessing || 0, MD.data.grailShop.blessing.max) },
    named1: { cat: 'tempest', name: 'Your Name Is Ranga', desc: 'Name your first ally.', pts: 5, check: st => Object.keys(st.tempest.allies).length >= 1 },
    namedAll: { cat: 'tempest', name: 'The Federation Assembles', desc: 'Name every ally.', pts: 25, title: 'Founder of Tempest', check: st => Object.keys(MD.data.allies).every(id => st.tempest.allies[id]), progress: st => n(Object.keys(st.tempest.allies).length, Object.keys(MD.data.allies).length) },
    town30: { cat: 'tempest', name: 'A Real Town', desc: 'Reach 30 building levels in Tempest.', pts: 10, check: st => lvlsum(st) >= 30, progress: st => n(lvlsum(st), 30) },
    /* Reincarnation */
    reborn1: { cat: 'soul', name: 'Reincarnated as a Slime — Again', desc: 'Reincarnate once.', pts: 10, check: st => st.prestige.count >= 1 },
    reborn5: { cat: 'soul', name: 'Wheel of Souls', desc: 'Reincarnate 5 times.', pts: 25, title: 'Eternal Slime', check: st => st.prestige.count >= 5, progress: st => n(st.prestige.count, 5) },
    /* Secrets */
    stormCavern: { cat: 'secret', secret: true, name: 'Behind the Seal', desc: 'Find the Storm Cavern.', pts: 5, check: st => !!st.sage.research.done.seal1 || (st.achievements.flags || {}).seal1 },
    veldora: { cat: 'secret', secret: true, name: 'Best Friend', desc: 'Free Veldora from the Unlimited Imprisonment.', pts: 10, title: 'Friend of the Storm Dragon', check: st => !!st.sage.research.done.seal3 || !!st.tempest.allies.veldora || (st.achievements.flags || {}).seal3 },
    secretZones: { cat: 'secret', secret: true, name: 'Off the Beaten Path', desc: 'Find every secret zone.', pts: 15, title: 'Pathfinder',
      check: st => MD.data.realmOrder.every(r => MD.data.realms[r].zones.every(z => !z.secret || MD.evolution.checkAll(z.secret).ok)) },
    grandTown: { cat: 'tempest', name: 'Jura Tempest Federation', desc: 'Raise every building in Tempest to level 5.', pts: 15, check: st => Object.keys(MD.data.buildings).every(b => (st.tempest.buildings[b] || 0) >= 5),
      progress: st => n(Object.keys(MD.data.buildings).filter(b => (st.tempest.buildings[b] || 0) >= 5).length, Object.keys(MD.data.buildings).length) },
    luckyThief: { cat: 'secret', secret: true, name: 'Steal Is a Perfectly Normal Skill', desc: 'Steal the Luck Goddess\' Panties.', pts: 10, title: 'Kazuma the Unrepentant', check: st => !!st.equipment.owned.goddessPanties },
    dungeonSecrets: { cat: 'secret', secret: true, name: 'Bottom of Every Labyrinth', desc: 'Find the secret at the bottom of every dungeon.', pts: 25, title: 'Lord of the Labyrinths',
      check: st => Object.keys(MD.data.dungeons).every(d => !MD.data.dungeons[d].secret || st.dungeons.milestones[d + ':secret']) },
    deepSecret1: { cat: 'secret', secret: true, name: 'The Hundredth Floor', desc: 'Find a floor-100 secret in a dungeon.', pts: 15,
      check: st => Object.keys(MD.data.dungeons).some(d => st.dungeons.milestones[d + ':deep']) },
    deepSecretsAll: { cat: 'secret', secret: true, name: 'Abyss Walker', desc: 'Find the floor-100 secret of every dungeon.', pts: 40, title: 'Abyss Walker',
      check: st => Object.keys(MD.data.dungeons).every(d => !MD.data.dungeons[d].deep || st.dungeons.milestones[d + ':deep']) },
    flatlander: { cat: 'secret', secret: true, name: 'Flatland', desc: 'Fold an enemy into two dimensions with Fingertip Dimension.', pts: 10, check: st => !!(st.flags && st.flags.flattened) },
    pupLitter: { cat: 'realms', name: 'Pack Leader', desc: 'Raise a litter of Ranga\'s pups.', pts: 5, check: st => !!(st.pups && st.pups.list.length) },
    pupGrown: { cat: 'realms', name: 'All Grown Up', desc: 'Raise a pup to its full size.', pts: 10, check: st => !!(st.pups && st.pups.list.some(p => p.level >= MD.data.pupConfig.maxLevel)) },
    starWolfPup: { cat: 'secret', secret: true, name: 'Ranga\'s Heir', desc: 'A Star Wolf is born.', pts: 15, title: 'Father of Wolves', check: st => !!(st.flags && st.flags.starWolfPup) },
    loopFirst: { cat: 'realms', name: 'Return by Death', desc: 'Solve a Return by Death Loop.', pts: 5, check: st => !!(st.loops && st.loops.solved) },
    loopAll: { cat: 'realms', name: 'From Zero', desc: 'Solve every Return by Death Loop with ★★★.', pts: 20, title: 'Knight of the Loop', check: st => !!(st.loops && Object.keys(MD.data.loopScenarios).every(id => (st.loops.best[id] || 0) >= 3)) },
    astolfoFound: { cat: 'secret', secret: true, name: 'Hippogriff Racing', desc: 'Contract with Astolfo.', pts: 10, check: st => !!st.abilities.astolfo && !st.abilities.astolfo.temp },
    sevenClasses: { cat: 'secret', secret: true, name: 'Seven Classes', desc: 'Have a Servant of every class: Saber, Archer, Lancer, Rider, Caster, Assassin and Berserker.', pts: 20, title: 'Master of the Holy Grail',
      check: st => Object.keys(MD.data.servantClasses).filter(c => !MD.data.servantClasses[c].ruler).every(c => Object.keys(st.abilities).some(id => MD.data.abilities[id] && MD.data.abilities[id].servant === c)) },
    grailTitle: { cat: 'secret', secret: true, name: 'The Grail Answers', desc: 'Win the Holy Grail War Tournament.', pts: 10, title: 'Victor of the Grail War', check: st => (st.grailWar.titles || 0) > 0 },
    grailRoster: { cat: 'secret', secret: true, name: 'Throne of Heroes', desc: 'Win every tournament-exclusive Servant.', pts: 25, title: 'Keeper of the Throne',
      check: st => Object.keys(MD.data.grailMasters).every(m => !!st.abilities[MD.data.grailMasters[m].ace]),
      progress: st => n(Object.keys(MD.data.grailMasters).filter(m => !!st.abilities[MD.data.grailMasters[m].ace]).length, Object.keys(MD.data.grailMasters).length) },
    rulerFound: { cat: 'secret', secret: true, name: 'Revelation', desc: 'Contract with a Ruler.', pts: 5, check: st => Object.keys(st.abilities).some(id => MD.data.abilities[id] && MD.data.abilities[id].servant === 'ruler') },
    commandSeal: { cat: 'secret', secret: true, name: 'By the Command Seal', desc: 'Use a Command Seal.', pts: 5, check: st => (st.fate.used || 0) > 0 },
    theWorld: { cat: 'secret', secret: true, name: 'Toki wo Tomare', desc: 'Own The World.', pts: 10, check: st => !!(st.abilities.theWorld && !st.abilities.theWorld.temp) },
    shionCook: { cat: 'secret', secret: true, name: 'Do Not Eat the Cooking', desc: 'Put Shion in your party.', pts: 5, check: st => st.tempest.party.indexOf('shion') >= 0 }
  };
})(window.MD);

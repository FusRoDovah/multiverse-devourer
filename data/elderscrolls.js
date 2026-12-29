/* data/elderscrolls.js — the secret realm The Elder Scrolls (pure data). Lore: the games by Bethesda Softworks and Bethesda Game Studios
   since 1994 and The Elder Scrolls Online by ZeniMax Online Studios (researched Dec 2026: UESP, Wikipedia, the press).
   Every game has a zone of its own, with its own rule:
     Arena (1994, 3E 389)       Jagar Tharn wears the Emperor's face; the Staff of Chaos lies in eight pieces in eight dungeons.
     Daggerfall (1996, 3E 405)  a letter that never arrived, the Totem, the Brass God Numidium, and an ending in which all endings happened.
     Battlespire (1997)         the battlemages' academy between the worlds, overrun by Mehrunes Dagon. The way out leads further in.
     Redguard (1998, 2E 864)    Cyrus comes back to Stros M'Kai to look for his sister.
     Morrowind (2002, 3E 427)   ash, cliff racers and Dagoth Ur under the Red Mountain.
     Oblivion (2006, 3E 433)    the gates, a strange door in Niben Bay and the Shivering Isles, whose mad prince is his own opposite:
                                Jyggalag, Prince of Order, who comes back once an era (the Greymarch) and tidies everything up.
     Skyrim (2011, 4E 201)      Alduin the World-Eater. Released again whenever you reincarnate.
     Online (2014, 2E 582)      Molag Bal takes your soul on the first day. Everybody else is the Chosen One too.
     The mobile games           Stormhold, Dawnstar, Shadowkey, Legends (servers gone 30 Jan 2025) and Blades (30 June 2026).
     Sentinel                   announced on 10 June 2018, in development ever since.
   Realm rule "House Rules": each main zone's rule has a good half and a bad half. The dungeon, a Dragon Break, mixes the rules of all
   six main games; the last secret of its bottom deletes the bad half of one of them. Logic: scripts/elderscrolls.js (MD.tes).
   Every line, name and joke here is original; the games are only pointed at, never quoted. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });

  MD.data.tesConfig = {
    /* The house rules. `main`: has a good and a bad half, takes part in the Dragon Break, can be carried and (CHIM) improved. */
    main: ['arena', 'daggerfall', 'morrowind', 'oblivion', 'skyrim', 'online'],
    rules: {
      arena: { icon: '🎲', name: 'Nothing Is Decided Yet', game: 'Arena, 1994', good: 'Every enemy pays by how big it turned out: ×0.3 to ×1.7.', bad: 'Its HP and its attack are rolled separately, from half to two and a half times the usual.',
        chim: 'Never stronger than usual and never paid less than usual.', card: 'Arena' },
      daggerfall: { icon: '👥', name: 'Everything Happens Twice', game: 'Daggerfall, 1996', good: 'One win in eight pays a second time.', bad: '… because the enemy gets up and you fight it a second time, at once.',
        chim: 'One win in eight simply pays double.', card: 'Daggerfall' },
      morrowind: { icon: '🎯', name: 'You Were Standing Right There', game: 'Morrowind, 2002', good: 'Nothing is wasted: a missed hit is added to the next one that lands. Cliff racers come in fours, without a pause.', bad: '30% of all hits miss, yours and theirs. A cliff racer pays half.',
        chim: 'You never miss, and cliff racers pay in full.', card: 'Morrowind' },
      oblivion: { icon: '🔥', name: 'They Grow With You', game: 'Oblivion, 2006', good: 'Every win in a row pays 2.5% more, up to +75%.', bad: 'Every win in a row makes the next enemy tougher, measured by how hard you hit.',
        chim: 'The pay grows. The enemies do not.', card: 'Oblivion' },
      skyrim: { icon: '🐉', name: 'There Might Be a Dragon', game: 'Skyrim, 2011', good: 'One enemy in 25 is a dragon: triple pay and a soul. Three souls make a shout, and the next five enemies fall at once.', bad: 'A dragon has 60% more HP and hits 30% harder.',
        chim: 'Dragons are no tougher than anybody else.', card: 'Skyrim' },
      online: { icon: '🌐', name: 'Everybody Is the Chosen One', game: 'The Elder Scrolls Online, 2014', good: 'Others help: the next enemy comes after 0.6 seconds instead of 1.', bad: 'Others loot: everything pays 25% less.',
        chim: 'They keep their hands off your share.', card: 'Online' },
      isles: { icon: '🎭', name: 'Two Moods', game: 'Shivering Isles, 2007', text: 'Twenty fights of Mania (+50% Essence and XP, −50% materials), then twenty of Dementia (+100% materials, −25% Essence and XP), and then the sky turns over again.' },
      battlespire: { icon: '🗼', name: 'No Way Back', game: 'Battlespire, 1997', text: 'Five levels of five fights. Each level is harder and pays better (−20% to +50%). Behind the last one is a gate, and it leads to the first. So does losing.' },
      redguard: { icon: '🗡', name: 'One Sword', game: 'Redguard, 1998', text: 'No skills, no friends, no big numbers. Every fight is a duel: three touches win it, a critical hit counts as two, and a duel pays double.' },
      retired: { icon: '🔋', name: 'Daily Energy', game: 'Stormhold to Blades, 2004–2026', text: 'The first 30 wins of a day pay ×3. After that you are out of energy, and everything pays half until tomorrow.' },
      sentinel: { icon: '🏔', name: 'In Development', game: 'Sentinel, announced 2018', text: 'Every enemy takes twice as long to arrive and pays 70% more. The zone is never quite explored. It is over when you stop waiting for it.' }
    },
    arena: { lo: 0.5, hi: 2.5, dungeonHi: 1.8, // the pay is (HP roll + ATK roll) ÷ their expected sum, so it averages ×1
      hp: [[0.7, 'Paper-Thin'], [1, 'Modest'], [1.4, 'Sturdy'], [1.9, 'Huge'], [9, 'Enormous']], atk: [[0.7, 'Polite'], [1, 'Grumpy'], [1.4, 'Rude'], [1.9, 'Furious'], [9, 'Homicidal']] },
    daggerfall: { chance: 0.125, dungeon: 0.25,
      rise: ['{E} gets up again. In one of the endings you never hit it.', 'The fight is over. The other version of the fight is not.', '{E} falls, and also does not fall. You see to the second one.', '{E} files a complaint with another timeline and gets up.'],
      mild: ['Both endings agree that you won. Both of them pay.', 'That happened twice. You were only needed for one.'] },
    morrowind: { miss: 0.3, flock: 4, share: 2 / 7, racerPay: 0.5, racer: 'cliffRacer',
      you: ['Your attack passes straight through {E}. The dice are very sorry.', 'You hit {E} squarely in the face. It says you missed.', 'Missed. You were close enough to smell its breakfast.', 'You swing where {E} is. {E} is there. Missed.'],
      them: ['{E} hits you squarely and misses.', '{E} misses, looks at its weapon, and looks at you.', 'Somewhere a die rolls badly for {E}.'] },
    oblivion: { perWin: 0.025, max: 0.75, hits: 9, at: 50, grow: 2, atkPer: 0.01, atkMax: 0.6, loss: 0.5, gates: [0, 10, 25, 50], dungeonPer: 0.01, dungeonMax: 0.3,
      rankAt: [0, 10, 20, 35, 50],
      ranks: { highwayman: ['Highwayman in Fur', 'Highwayman in Steel', 'Highwayman in Elven Plate', 'Highwayman in Glass', 'Highwayman in Daedric Plate, Still Asking for 100 Gold'],
        dremora: ['Dremora Churl', 'Dremora Caitiff', 'Dremora Kynreeve', 'Dremora Markynaz', 'Dremora Valkynaz'],
        mudcrab: ['Mudcrab', 'Ambitious Mudcrab', 'Mudcrab in a Helmet', 'Mudcrab in Glass', 'Mudcrab, Champion of the Arena'] },
      news: ['', 'The highwaymen can suddenly afford steel. So can the crabs.', 'Everybody you meet has been training. They will not say for what.', 'Glass armour is now the cheapest thing on the road.', 'The crabs have formed a guild.'] },
    skyrim: { enemy: 'skyrimDragon', chance: 0.04, hp: 1.6, atk: 1.3, pay: 3, souls: 3, shout: 5, dungeon: 0.1,
      gone: ['{E} leaves over the nearest mountain.', '{E} is now a problem for another province.', '{E} waves on the way up.', '{E} can be heard for some time.', '{E} has the best view in Tamriel.'],
      editions: ['Skyrim', 'Skyrim: Legendary Again Edition', 'Skyrim for Your Fridge', 'Skyrim (You Already Own This)', 'Skyrim VR, But You Are a Slime', 'Skyrim: Anniversary of the Anniversary Edition', 'Skyrim for Calculators', 'Skyrim, Read Aloud by Veldora', 'Skyrim on Paper'] },
    online: { rest: 0.6, pay: 0.75, hero: 'otherChosenOne',
      names: ['Nerevarine_2', 'ActualChosenOne', 'xXDremoraLordXx', 'LastDragonbornIPromise', 'AFK At The Bank', 'TankInNameOnly', 'HealsForSeptims', 'Skooma Steve', 'Vvardenfail', 'DoesNotReadQuests', 'I Have 14 Alts', 'Stands In Fire',
        'GuildInviteBot', 'Boethiah\'s Intern', 'PleaseBuffNecro', 'JustHereToFish', 'CheeseOfDestiny', 'Guar Enthusiast', 'MyMountIsOnFire', 'Skips Every Cutscene'] },
    isles: { every: 20, mania: { pay: 1.5, mods: { materialPct: -0.5 } }, dementia: { pay: 0.75, mods: { materialPct: 1 } },
      turn: { mania: 'The sky turns over. Mania: everything has a colour, and some things have several.', dementia: 'The sky turns over. Dementia: the trees are listening and they do not like what they hear.' } },
    battlespire: { each: 5, levels: ['The Battlespire', 'The Soul Cairn', 'Shade Perilous', 'The Chimera of Desolation', 'The Havoc Wellhead'], pay: [0.8, 0.95, 1.1, 1.3, 1.5], str: [1, 1.2, 1.5, 1.9, 2.4] },
    redguard: { touches: 3, every: 0.5, bite: 0.08, pay: 2 },
    retired: { wins: 30, pay: 3, empty: 0.5 },
    sentinel: { rest: 2, pay: 1.7, leave: 36, far: 2000, announced: Date.UTC(2018, 5, 10),
      shots: ['The camera glides over some hills.', 'An orchestra plays four notes and stops.', 'Somebody on a stage says that it will be a while.', 'You recognise that rock. You have read three articles about that rock.', 'A logo fades in. A logo fades out.'] },

    /* The Brass God Walks: seven denials, each broken only by something it has not met in this fight */
    numidium: { seals: 7, clock: 12 },
    /* The Totem of Tiber Septim: who gets it decides this life's bonus; once all seven have had it, all seven bonuses stay */
    powers: [
      { id: 'daggerfall', name: 'Daggerfall', icon: '👑', who: 'King Gothryd', mods: { hpPct: 0.06 }, line: 'His father\'s ghost stops shouting in the streets. The neighbours send flowers.' },
      { id: 'sentinel', name: 'Sentinel', icon: '🌴', who: 'Queen Akorithi', mods: { essencePct: 0.05 }, line: 'She thanks you, counts the Totem twice and has the room searched for you.' },
      { id: 'wayrest', name: 'Wayrest', icon: '⚓', who: 'King Eadwyre', mods: { materialPct: 0.06 }, line: 'The merchants of Wayrest have already insured it, sold it and bought it back.' },
      { id: 'orsinium', name: 'Orsinium', icon: '🪓', who: 'Gortwog', mods: { atkPct: 0.05 }, line: 'The Orcs would like a kingdom. The Totem says yes, which is a first.' },
      { id: 'blades', name: 'The Blades', icon: '🗡', who: 'for the Emperor', mods: { dmgPct: 0.04 }, line: 'It goes to the Emperor, who would like to know what happened to his letter.' },
      { id: 'worms', name: 'The Necromancers', icon: '🪱', who: 'the King of Worms', mods: { abilityDmgPct: 0.06 }, line: 'He becomes a god on the spot. He also stays exactly where he was. Do not ask.' },
      { id: 'underking', name: 'The Underking', icon: '⚰', who: 'who only wants his heart back', mods: { cooldownPct: 0.03 }, line: 'He gets his heart back, thanks you, and dies, properly this time.' }
    ],
    /* The Greymarch: he fights beside you until he remembers who he is. Jyggalag falls in ten equal parts, one per half second at most */
    greymarch: { every: 1.4, parts: 10, pace: 0.5, helper: [
      { mult: 3, element: 'physical', text: 'Sheogorath throws a wheel of cheese. It is a very old cheese. {E} is now also very old.' },
      { mult: 4, element: 'fire', text: 'Sheogorath points at the sky. It rains burning dogs. He apologises to the dogs.' },
      { mult: 3, element: 'arcane', text: 'Sheogorath turns {E} into a slightly different {E}. He is proud of the difference.' },
      { mult: 2, element: 'physical', text: 'Sheogorath hands you a spoon, in case. {E} is hit by the other spoon.' },
      { mult: 3, element: 'sonic', text: 'Sheogorath tells {E} the end of a joke. Nobody has heard the beginning. It works.' }],
      fading: ['Sheogorath counts the knights. He gets the right number. He looks worried.', 'Sheogorath straightens his coat. It has never been crooked, only his.', 'Sheogorath says something sensible and puts a hand over his mouth.'],
      gone: '"I am sorry about this," says Sheogorath, very clearly. Then there is nobody of that name here.', patience: 6 },
    wabbajack: { big: 12, cheese: 5, twins: 1.5, boss: 1.6, bossPay: 3, sorry: 4, heal: 1.5, gift: 5 },
    summoning: { month: 2, day: 2 }, // Sheogorath's summoning day: every boss gets a Wabbajack, free of charge

    /* The clerk: a name, a sign, and a crime you never learn */
    crimes: ['He reads your crime, turns the page over and reads it again from the back.', 'He reads your crime and moves the inkwell out of your reach.', 'He reads your crime and asks whether the cabbages survived.',
      'He reads your crime. "In a temple?" He closes the folder. "In THAT temple?"', 'He reads your crime and asks, quietly, how you got it through the door.', 'He reads your crime, then your species, then your crime again.',
      'He reads your crime out loud, as far as the second word, and coughs.', 'He reads your crime and signs it. He seems to think it is a petition.', 'He reads your crime. His supervisor reads your crime. His supervisor goes home early.',
      'He reads your crime, tears it up and writes down a smaller one. "Take this one," he says. "Trust me."'],
    greet: ['A clerk looks up from a form and finds a puddle with eyes. "Name?" he says. "Species we can do later."', '"You again," says the clerk. He has kept your pen.', '"New life, same form," says the clerk. "Somebody up there likes paperwork."', 'The clerk has the form ready. He has started to fill it in from memory.'],
    notes: ['A note above the desk: "The name Sheogorath is taken. It is always taken. Please stop testing this."', 'A list on the wall, titled "Names we have had before": a champion who was eternal, somebody\'s agent, a sailor called Cyrus, a Nerevarine, a hero of Kvatch, a Dragonborn and a vestige of someone.',
      'A smaller note: "Whoever keeps signing in as Todd: every time you do that, we have to print Skyrim again."', 'A very small, very straight note: "There is one name that puts this whole office in order. It also begins with a J."'],
    signs: [
      { id: 'warrior', name: 'The Warrior', icon: '⚔', mods: { atkPct: 0.06 }, text: 'Hits things.' },
      { id: 'mage', name: 'The Mage', icon: '🔮', mods: { abilityDmgPct: 0.06 }, text: 'Reads about hitting things.' },
      { id: 'thief', name: 'The Thief', icon: '🗝', mods: { luck: 6 }, text: 'Was never here.' },
      { id: 'lady', name: 'The Lady', icon: '🌹', mods: { hpPct: 0.08 }, text: 'Endures. Mostly you.' },
      { id: 'steed', name: 'The Steed', icon: '🐎', mods: { speedPct: 0.05 }, text: 'Why walk.' },
      { id: 'lord', name: 'The Lord', icon: '🛡', mods: { regenPct: 0.003 }, text: 'Heals well. Burns well, too.' },
      { id: 'apprentice', name: 'The Apprentice', icon: '🕯', mods: { manaRegenPct: 0.2 }, text: 'Twice the magic, half the safety instructions.' },
      { id: 'atronach', name: 'The Atronach', icon: '🧿', mods: { cooldownPct: 0.04 }, text: 'A bottle with legs.' },
      { id: 'ritual', name: 'The Ritual', icon: '📿', mods: { allyDmgPct: 0.08 }, text: 'Better at helping than at asking.' },
      { id: 'lover', name: 'The Lover', icon: '💞', mods: { masteryPct: 0.08 }, text: 'Learns fast. Forgets names.' },
      { id: 'shadow', name: 'The Shadow', icon: '🌑', mods: { playerEvasion: 0.03 }, text: 'One free trick a day.' },
      { id: 'tower', name: 'The Tower', icon: '🗼', mods: { materialPct: 0.08 }, text: 'The lock was open when it got there.' },
      { id: 'serpent', name: 'The Serpent', icon: '🐍', mods: {}, text: 'Has no month of its own. Borrows another sign\'s gift every hour.' }
    ],

    /* Names that mean something here. `keys`: how the name reads in capitals, letters only. Logic: MD.tes.nameTyped */
    spare: ['Not Sheogorath', 'Greg', 'Cheese Courier'], aliasMin: 10, insist: 3,
    heroes: {
      arena: { keys: ['ETERNAL CHAMPION', 'THE ETERNAL CHAMPION'], line: 'The Eternal Champion. Eight pieces, eight dungeons, one name nobody ever wrote down.' },
      daggerfall: { keys: ['AGENT', 'THE AGENT', 'AGENT OF THE BLADES'], line: 'The Agent. You were sent about a ghost and a letter. You are still out there somewhere, in all of the endings.' },
      redguard: { keys: ['CYRUS', 'CYRUS THE RESTLESS'], line: 'Cyrus. A ship you do not remember is waiting at the pier, and it sails for Stros M\'Kai.' },
      morrowind: { keys: ['NEREVARINE', 'THE NEREVARINE', 'NEREVAR', 'INDORIL NEREVAR'], line: 'Nerevarine. Seven trials, seven visions, and the ferryman still wants exact change.' },
      oblivion: { keys: ['HERO OF KVATCH', 'THE HERO OF KVATCH', 'CHAMPION OF CYRODIIL'], line: 'The Hero of Kvatch. Kvatch would like to know if you could come back. All of it is on fire again.' },
      skyrim: { keys: ['DRAGONBORN', 'THE DRAGONBORN', 'LAST DRAGONBORN', 'THE LAST DRAGONBORN', 'DOVAHKIIN'], line: 'Dragonborn. Everybody in this province knows your name and would like something fetched.' },
      online: { keys: ['VESTIGE', 'THE VESTIGE', 'SOULLESS ONE'], line: 'The Vestige. No soul, no papers, and four hundred people in front of you with the same story.' }
    },
    others: {
      fusrodovah: { keys: ['FUSRODOVAH', 'FUS RO DOVAH'], line: 'Two thirds of a shout and one whole dragon. The mountain is not sure what to do with that.' },
      maiq: { keys: ['M AIQ', 'MAIQ', 'M AIQ THE LIAR', 'MAIQ THE LIAR'], line: 'You say that you are M\'aiq. This is exactly what M\'aiq would never say.' },
      delphine: { keys: ['DELPHINE'], line: 'You ask yourself for the attic room. You do not have an attic room. You give yourself a very long look.' },
      nazeem: { keys: ['NAZEEM'], line: 'Yes. You get to the Cloud District very often. Nobody asked, and now everybody knows.' },
      lydia: { keys: ['LYDIA'], line: 'Lydia. Somebody hands you nine hundred pounds of cheese and calls it an honour.' },
      mudcrab: { keys: ['MUDCRAB', 'MUDCRAB MERCHANT'], line: 'A mudcrab with a slime\'s face. The best prices on the coast, if anyone could ever find you.' }
    },
    tips: ['Loading. Tip: you can carry three hundred wheels of cheese, but not one more feather.', 'Loading. Tip: potions can be drunk in the middle of a fight, all forty of them. The enemy will wait.', 'Loading. Tip: the guards know what you did. The guards three towns away also know. Nobody knows how.',
      'Loading. Tip: a shopkeeper with a bucket on his head is closed.', 'Loading. Tip: a companion will follow you anywhere, except through a door, where they will stand.', 'Loading. Tip: if your horse is on a vertical cliff, that is where it wanted to be.',
      'Loading. Tip: you have read this tip before.', 'Loading. Tip: save often. You do that by yourself. The slime before you did not.'],
    cheese: ['If you meet the same enemy twice, change your hat. It is the hat they resent.', 'Your other adviser says the odds are ninety-four percent. I say the odds are a sort of green.', 'Have you tried having fewer skills and more geese?', 'Eat something yellow. No. Yellower.',
      'There is a rabbit behind you. There is not. But for a moment you had a rabbit.', 'Your loadout is in alphabetical order if you squint. Stop squinting. HE squints.', 'Somebody has been straightening my paintings. When I find out who I am, I shall be furious.', 'Sleep on it. Not the bed. IT.']
  };

  Object.assign(MD.data.items, {
    arrestWarrant: { id: 'arrestWarrant', name: 'Arrest Warrant', icon: '📄', desc: 'Your name, spelled correctly, and a crime that has been blacked out. It has been stamped six times, each time in another century. (Carry one.)' },
    septim: { id: 'septim', name: 'Septim', icon: '🪙', desc: 'A gold coin with an emperor on it. Every highwayman in Cyrodiil asks for exactly a hundred of them, no matter what he is wearing.' },
    blackSoulGem: { id: 'blackSoulGem', name: 'Black Soul Gem', icon: '🖤', desc: 'Holds one soul of any size. The label says "Not for people". Somebody has crossed out the first word.' },
    cheeseWheel: { id: 'cheeseWheel', name: 'Wheel of Cheese', icon: '🧀', desc: 'In Tamriel you may eat forty of these in the middle of a sword fight, and everybody waits until you are done. In your kitchen it takes one evening.' },
    lostLetter: { id: 'lostLetter', name: 'The Emperor\'s Lost Letter', icon: '✉', desc: 'Raid key: a letter from the Emperor about a very large brass statue. It was sent twenty years ago. The courier says he had trouble with the address. Consumed on entry.' },
    obeliskShard: { id: 'obeliskShard', name: 'Shard of an Obelisk', icon: '🔷', desc: 'Raid key: grey crystal with perfect edges. Wherever you put it down, it is exactly parallel to something. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    staffOfChaos: base({ id: 'staffOfChaos', name: 'Staff of Chaos', rarity: 'unique', category: 'magical', element: 'arcane',
      description: 'Eight pieces, hidden in eight dungeons, each behind a riddle. Jagar Tharn broke it so that nobody would ever carry it out of there. Copied, together with its habit of falling apart.',
      source: { type: 'copy', enemy: 'jagarTharn' }, active: { kind: 'damage', cost: 36, cooldown: 12, mult: 7, pierce: 0.5, element: 'arcane', statuses: [{ id: 'weaken', dur: 5 }], tags: ['burst'] },
      passive: { abilityDmgPct: 0.04 }, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: [] }),
    necromancersMoon: base({ id: 'necromancersMoon', name: 'Necromancer\'s Moon', rarity: 'unique', category: 'magical', element: 'poison',
      description: 'He became a small moon, so that he would always have somebody overhead. Copied in a smaller size: whatever you killed last gets up once more, and this time it is on your side.',
      source: { type: 'copy', enemy: 'mannimarco' }, active: { kind: 'damage', cost: 34, cooldown: 12, mult: 6.4, pierce: 0.4, element: 'poison', statuses: [{ id: 'poison', dur: 6, power: 0.4 }], tags: ['dot'] },
      passive: { killHealPct: 0.02 }, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Regeneration'], restrictions: [] }),
    icarianFlight: base({ id: 'icarianFlight', name: 'Scroll of Icarian Flight', rarity: 'unique', category: 'mobility', element: 'physical',
      description: 'It promises a jump that crosses half an island, and it keeps the promise. Its inventor was very proud of the jump. The scroll does not mention the landing.',
      source: { type: 'copy', enemy: 'fallingWizard' }, active: { kind: 'damage', cost: 30, cooldown: 13, mult: 8.2, pierce: 0.5, element: 'physical', statuses: [], tags: ['burst'] },
      passive: { speedPct: 0.04 }, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Anything below you'], restrictions: ['Gravity'] }),
    oblivionGate: base({ id: 'oblivionGate', name: 'Oblivion Gate', rarity: 'unique', category: 'magical', element: 'fire',
      description: 'A door made of fire that does not close behind you, or behind anybody else. Copied from the one who had hundreds of them and would have needed one more.',
      source: { type: 'copy', enemy: 'mehrunesDagon' }, active: { kind: 'damage', cost: 38, cooldown: 14, mult: 6.8, pierce: 0.5, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.5 }], tags: ['burst', 'dot'] },
      passive: null, slottable: true, upgrade: { base: 3.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Long fights'], restrictions: [] }),
    unrelentingForce: base({ id: 'unrelentingForce', name: 'Unrelenting Force', rarity: 'unique', category: 'magical', element: 'sonic',
      description: 'Three words and no volume control. Copied from a dragon who has known them since the beginning of time, practised on a sheep, and banned in eleven taverns.',
      source: { type: 'copy', enemy: 'alduin' }, active: { kind: 'damage', cost: 36, cooldown: 11, mult: 7.6, pierce: 0.6, element: 'sonic', statuses: [], tags: ['burst'] },
      passive: { critMult: 0.1 }, slottable: true, upgrade: { base: 4e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks', 'Anyone near a cliff'], restrictions: [] }),
    stealthArcher: base({ id: 'stealthArcher', name: 'Stealth Archer', rarity: 'unique', category: 'physical', element: 'physical',
      description: 'This time you were going to be a mage. You crouched once, only to look around a corner. That was four hours ago, and now you have a bow.',
      source: { type: 'copy', enemy: 'kneeGuard' }, active: { kind: 'damage', cost: 26, cooldown: 9, mult: 6, pierce: 0.7, element: 'physical', statuses: [], tags: ['burst'] },
      passive: { crit: 0.03 }, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Anyone who has not noticed you'], restrictions: [] }),
    emptySoul: base({ id: 'emptySoul', name: 'Nobody Home', rarity: 'unique', category: 'passive', element: null,
      description: 'Molag Bal took the first soul he found in you and left the door open. Nothing lives there now, so there is nothing to kill: after a defeat you simply come back in.',
      source: { type: 'copy', enemy: 'molagBal' }, active: null, passive: { hpPct: 0.12, regenPct: 0.002 }, slottable: false,
      upgrade: { base: 4e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    refusal: base({ id: 'refusal', name: 'The Refusal', rarity: 'ultimate', category: 'magical', element: 'arcane',
      description: 'Raid-exclusive. The Brass God does not attack. It disagrees: with your armour, with your anger, with your being here. You stood under it until you had learned to say it back.',
      source: { type: 'raid', raid: 'brassGod' }, active: { kind: 'damage', cost: 58, cooldown: 24, mult: 14, pierce: 1, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 8 }], tags: ['burst'] },
      passive: { dmgPct: 0.06, enemyAtkReduce: 0.04 }, slottable: true, upgrade: { base: 5.5e13, growth: 1.7, maxLevel: 10 }, counters: ['Barriers', 'Charged attacks', 'Rage'], restrictions: ['Raid-exclusive'] }),
    wabbajack: base({ id: 'wabbajack', name: 'Wabbajack', rarity: 'ultimate', category: 'utility', element: 'arcane',
      description: 'Raid-exclusive. A staff with a screaming face at one end, or at both, depending on the day. The manual has four hundred pages, and every page says the same thing: WABBAJACK. People who read it twice are not the same people.',
      source: { type: 'raid', raid: 'greymarch' }, active: { kind: 'damage', cost: 44, cooldown: 16, mult: 6, pierce: 0.5, element: 'arcane', statuses: [], tags: ['burst'] },
      passive: { luck: 8 }, slottable: true, upgrade: { base: 6e13, growth: 1.7, maxLevel: 10 }, counters: ['Certainty'], restrictions: ['Raid-exclusive', 'No refunds'] }),
    elderScroll: base({ id: 'elderScroll', name: 'Elder Scroll', rarity: 'ultimate', category: 'information', element: null, dungeonOnly: 'dragonBreak',
      description: 'Dungeon secret (The Dragon Break, floor 50). It was here before the world and it already knows that you read it. Everything that will happen is in it. In return it would like to have your eyes for a while.',
      source: { type: 'dungeon', dungeon: 'dragonBreak' }, active: null, passive: { dmgPct: 0.08 }, slottable: false,
      upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Surprises'], restrictions: ['Dungeon secret'] })
  });

  const E = (id, name, icon, desc, hp, atk, def, interval, element, traits, extra) => Object.assign({ id, name, kind: 'sapient', icon, desc, hp, atk, def, interval, element,
    xp: 180000, essence: 305000, affinity: {}, traits, analysisRate: 9, absorb: NEVER('They are somebody\'s chosen one. There would be letters.') }, extra || {});
  const pay = (xp, essence) => ({ xp, essence });
  const coin = (chance, n) => ({ item: 'septim', chance, ...(n ? { n } : {}) }), gem = (chance, n) => ({ item: 'blackSoulGem', chance, ...(n ? { n } : {}) }), wheel = chance => ({ item: 'cheeseWheel', chance });
  const eat = (mana, items) => ({ mana, conditions: [], grants: [], items });
  const A = pay(180000, 305000), I = pay(183000, 310000), V = pay(186000, 315000), Y = pay(190000, 322000), S = pay(194000, 329000), O = pay(198000, 336000);
  Object.assign(MD.data.enemies, {
    // The Imperial Dungeons (Arena)
    arenaRat: E('arenaRat', 'Dungeon Rat', '🐀', 'The first enemy of the first game. It does not know yet how strong it is, and neither do you.',
      9.0, 0.92, 9, 0.85, 'physical', { evasion: 0.08 }, { ...A, kind: 'beast', absorb: eat(400, { septim: [0, 1] }), drops: [coin(0.2)], hidden: 'Its size is a matter of luck.' }),
    arenaGoblin: E('arenaGoblin', 'Corridor Goblin', '👺', 'It stands at the far end of the corridor and lets you come to it. It has been standing there since 1994.',
      9.6, 0.97, 11, 1.0, 'physical', { charge: { name: 'Long Run-Up', every: 3, windup: 1.7, mult: 4.4 } }, { ...A, absorb: eat(420, { septim: [0, 1] }), drops: [coin(0.3)], hidden: 'Interrupt the run-up.' }),
    arenaSkeleton: E('arenaSkeleton', 'Skeleton Guard', '💀', 'It guards a door. Behind the door is a corridor with another skeleton, which guards a door.',
      9.4, 1.0, 13, 1.0, 'physical', { counter: { chance: 0.1, mult: 1.6 } }, { ...A, kind: 'undead', affinity: { holy: 1.4, poison: 0.5 }, absorb: eat(400, { blackSoulGem: [0, 1] }), drops: [coin(0.2), gem(0.12)], hidden: 'Counters basic attacks. Weak to holy.' }),
    jagarTharn: E('jagarTharn', 'Jagar Tharn', '🧙', 'Boss. The Imperial Battlemage locked the Emperor away, put on his face and ruled for ten years. His staff lies in eight pieces in eight dungeons, so that nobody would bother. Somebody always bothers.',
      8.8, 0.9, 15, 1.0, 'arcane', { barrier: { minMult: 3 }, charge: { name: 'Borrowed Decree', every: 4, windup: 2.2, mult: 8.5 } },
      { boss: true, xp: 2.2e6, essence: 1.6e7, analysisRate: 4, copy: { ability: 'staffOfChaos', analysis: 100 }, absorb: NEVER('He is wearing somebody else. You would not know whom you ate.'), drops: [coin(1, 4)], hidden: 'Barrier (×3 hit). Interrupt the decree.' }),
    // The Iliac Bay (Daggerfall)
    restlessKing: E('restlessKing', 'The Restless King', '👻', 'He walks the streets of Daggerfall every night and shouts a single word. The neighbours know it by now.',
      9.8, 1.0, 11, 1.05, 'sonic', { regen: 0.003, onHit: { status: 'weaken', chance: 0.25, dur: 3 } }, { ...I, kind: 'undead', affinity: { holy: 1.4, physical: 0.7 }, absorb: eat(420, { blackSoulGem: [0, 1] }), drops: [gem(0.25)], hidden: 'Half here. Holy hits reach him.' }),
    loanShark: E('loanShark', 'Bank Clerk', '🏦', 'You borrowed a fortune in one kingdom and moved to the next. He has forty colleagues, and they have started to write to each other.',
      9.2, 0.94, 11, 0.95, 'physical', { thief: { pct: 0.02 }, charge: { name: 'Final Notice', every: 3, windup: 1.6, mult: 4.2 } }, { ...I, absorb: eat(400, { septim: [1, 2] }), drops: [coin(0.45)], hidden: 'Collects Essence with every hit; you get it back if you win.' }),
    wereboar: E('wereboar', 'Wereboar', '🐗', 'Everybody has heard of werewolves. He would like to be asked about that, once.',
      10.6, 1.06, 12, 1.0, 'physical', { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.25 } }, { ...I, kind: 'beast', absorb: eat(450, { blackSoulGem: [0, 1] }), drops: [gem(0.2), coin(0.1)], hidden: 'Frenzy below 40%.' }),
    voidFaller: E('voidFaller', 'Somebody Falling Through the Floor', '🕳', 'He stepped on the wrong corner of a crypt and has been falling through the black for twenty years. He waves whenever he comes past.',
      8.8, 0.92, 9, 1.1, 'arcane', { evasion: 0.18 }, { ...I, absorb: NEVER('He is past you already.'), drops: [coin(0.3), gem(0.15)], hidden: 'Hard to hit. He is only here for a second.' }),
    mannimarco: E('mannimarco', 'Mannimarco, King of Worms', '🧟', 'Boss. When all the endings happened at once, he became a god, and he also stayed what he was. Both of him are here. They are not on speaking terms.',
      8.9, 0.9, 15, 1.0, 'poison', { barrier: { minMult: 3 }, possession: { times: 1, hpPct: 0.5 }, onHit: { status: 'poison', chance: 0.3, dur: 5, power: 0.3 }, charge: { name: 'Procession of Worms', every: 4, windup: 2.2, mult: 8.5 } },
      { boss: true, kind: 'undead', xp: 2.4e6, essence: 1.75e7, analysisRate: 4, copy: { ability: 'necromancersMoon', analysis: 100 }, absorb: NEVER('There are two of him, and neither is good for you.'), drops: [gem(1, 3)], hidden: 'Barrier (×3 hit). The other one of him gets up once, unless fully analysed.' }),
    // Vvardenfell (Morrowind)
    cliffRacer: E('cliffRacer', 'Cliff Racer', '🦅', 'It heard you from three hills away. It has brought everyone.',
      8.4, 0.9, 8, 0.8, 'physical', { evasion: 0.08 }, { ...V, kind: 'beast', absorb: eat(400, { septim: [0, 1] }), drops: [gem(0.08)], hidden: 'There is never only one.' }),
    ashGhoul: E('ashGhoul', 'Ash Ghoul', '🌋', 'It was shown the truth in a dream and has not needed a face since. It is very happy.',
      9.9, 1.02, 12, 1.0, 'fire', { onHit: { status: 'burn', chance: 0.35, dur: 4, power: 0.3 } }, { ...V, kind: 'undead', affinity: { water: 1.4, fire: 0.4 }, absorb: eat(440, { blackSoulGem: [0, 1] }), drops: [gem(0.3)], hidden: 'Burns. Weak to water.' }),
    dreamer: E('dreamer', 'Dreamer', '😴', 'Asleep, on his feet and building a statue. When you wake him, he is embarrassed about the statue.',
      9.5, 0.97, 11, 1.0, 'arcane', { charge: { name: 'Shared Dream', every: 3, windup: 1.7, mult: 4.6 } }, { ...V, absorb: eat(420, { septim: [0, 1] }), drops: [gem(0.2), coin(0.2)], hidden: 'Interrupt the dream.' }),
    fallingWizard: E('fallingWizard', 'Falling Wizard', '🪂', 'First there is a scream, then there is a wizard. He has invented a brilliant scroll for jumping. He holds it out to you on his way past.',
      4, 0.05, 4, 2.0, 'physical', { flee: { after: 5 } }, { ...V, analysisRate: 25, copy: { ability: 'icarianFlight', analysis: 100 }, absorb: NEVER('Too fast to chew.'), drops: [gem(0.5), coin(0.5)], hidden: 'Harmless. Rare. Not here for long.' }),
    dagothUr: E('dagothUr', 'Dagoth Ur', '🌋', 'Boss. God of the Red Mountain and the only villain who bids you welcome and means it. He says that you are old friends. He is right, which is the uncomfortable part.',
      9.1, 0.91, 16, 0.95, 'fire', { regen: 0.004, aura: { element: 'fire', dps: 0.05 }, enrage: { below: 0.3, atkMult: 1.5, speedMult: 1.3 }, charge: { name: 'The Heart Beats', every: 4, windup: 2.2, mult: 8.8 } },
      { boss: true, xp: 2.6e6, essence: 1.9e7, analysisRate: 4, affinity: { water: 1.3, fire: 0.3 }, absorb: NEVER('He would like that very much. That is why you do not.'), drops: [gem(1, 3), coin(1, 2)], hidden: 'Recovers while the Heart beats. Interrupt it.' }),
    // Cyrodiil (Oblivion)
    highwayman: E('highwayman', 'Highwayman', '🥷', 'He jumps out of the bushes in armour that is worth more than the road, and he would like a hundred gold, please.',
      9.4, 0.96, 12, 0.95, 'physical', { thief: { pct: 0.01 }, charge: { name: 'A Reasonable Demand', every: 3, windup: 1.6, mult: 4.4 } }, { ...Y, absorb: eat(420, { septim: [1, 2] }), drops: [coin(0.5)], hidden: 'The better you get, the better he is dressed.' }),
    dremora: E('dremora', 'Dremora', '😈', 'He will tell you how he is going to kill you, in which order, and what he thinks of your ancestors. Then he does his best.',
      10.2, 1.05, 13, 1.0, 'fire', { counter: { chance: 0.12, mult: 1.7 }, charge: { name: 'Prepared Speech', every: 4, windup: 1.9, mult: 5.2 } }, { ...Y, affinity: { fire: 0.6, water: 1.3 }, absorb: eat(460, { blackSoulGem: [0, 1] }), drops: [gem(0.3)], hidden: 'Counters basic attacks. Interrupt the speech.' }),
    mudcrab: E('mudcrab', 'Mudcrab', '🦀', 'Somebody at the inn mentioned these. Somebody at every inn mentions these.',
      10.0, 0.95, 16, 1.05, 'physical', { counter: { chance: 0.1, mult: 1.6 } }, { ...Y, kind: 'beast', affinity: { lightning: 1.3 }, absorb: eat(420, { septim: [0, 1] }), drops: [coin(0.2)], hidden: 'A hard shell and an ordinary amount of ambition.' }),
    strangeDoor: E('strangeDoor', 'The Strange Door', '🚪', 'Three stone faces on an island in Niben Bay that was not there yesterday. The door is open. That is the worst thing about it.',
      3, 0.02, 4, 3.0, 'arcane', { flee: { after: 7 } }, { ...Y, kind: 'object', analysisRate: 20, absorb: NEVER('It is a door. You are not that hungry. All right, you are, but it is a door.'), drops: [wheel(0.6)], hidden: 'Harmless. Rare. Great Sage would like a closer look.' }),
    mehrunesDagon: E('mehrunesDagon', 'Mehrunes Dagon', '👹', 'Boss. Prince of Destruction: four arms, one axe, and a plan that needed every single gate to stay open. You have closed a few.',
      9.4, 0.92, 16, 1.0, 'fire', { barrier: { minMult: 3 }, onHit: { status: 'burn', chance: 0.4, dur: 4, power: 0.3 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.2 }, charge: { name: 'Four-Armed Swing', every: 4, windup: 2.3, mult: 9 } },
      { boss: true, xp: 2.8e6, essence: 2.05e7, analysisRate: 4, affinity: { water: 1.2, fire: 0.3 }, copy: { ability: 'oblivionGate', analysis: 100 }, absorb: NEVER('Eating a Prince of Destruction only moves the problem.'), drops: [coin(1, 4), gem(1, 2)], hidden: 'Barrier (×3 hit); burns. Interrupt the swing.' }),
    // Skyrim
    draugr: E('draugr', 'Draugr', '🧟', 'Has slept next to a lever for four thousand years. Hears you pull the lever.',
      10.0, 1.0, 13, 1.05, 'water', { onHit: { status: 'slow', chance: 0.25, dur: 3 } }, { ...S, kind: 'undead', affinity: { fire: 1.4, water: 0.5 }, absorb: eat(440, { blackSoulGem: [0, 1] }), drops: [gem(0.35)], hidden: 'Cold hands. Weak to fire.' }),
    skyrimGiant: E('skyrimGiant', 'Giant', '🗿', 'Keeps mammoths, minds his own business and runs the most successful space programme in the province.',
      11.4, 1.08, 12, 1.3, 'physical', { charge: { name: 'Launch', every: 3, windup: 2.0, mult: 6 } }, { ...S, absorb: eat(480, { cheeseWheel: [0, 1] }), drops: [wheel(0.15), coin(0.2)], hidden: 'Interrupt the launch, or enjoy the view.' }),
    kneeGuard: E('kneeGuard', 'Retired Adventurer', '🏹', 'He used to be somebody and would like to tell you about his leg. Everybody has heard about his leg. There is a bow under his table, and nobody has ever seen him shoot it.',
      9.2, 0.98, 12, 0.95, 'physical', { evasion: 0.1 }, { ...S, analysisRate: 7, copy: { ability: 'stealthArcher', analysis: 100 }, absorb: eat(420, { septim: [0, 1] }), drops: [coin(0.35)], hidden: 'Do not ask about the leg.' }),
    skyrimDragon: E('skyrimDragon', 'Dragon', '🐉', 'It circles twice, lands on your horse and considers the conversation finished.',
      9.6, 1.0, 13, 1.1, 'fire', { dragon: true, onHit: { status: 'burn', chance: 0.3, dur: 4, power: 0.3 } }, { ...S, kind: 'beast', noHunt: true, analysisRate: 12, absorb: eat(600, { blackSoulGem: [1, 1] }), drops: [gem(0.8)], hidden: 'Predator does not leave the soul on the ground.' }),
    alduin: E('alduin', 'Alduin, the World-Eater', '🐲', 'Boss. He came back early, ate half an afterlife and is now looking at you, who have eaten considerably more. One world is left on the plate, and there are two forks.',
      9.6, 0.92, 17, 1.0, 'fire', { dragon: true, barrier: { minMult: 3 }, onHit: { status: 'burn', chance: 0.4, dur: 4, power: 0.35 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.2 }, charge: { name: 'A Word You Did Not Know', every: 4, windup: 2.3, mult: 9.2 } },
      { boss: true, kind: 'beast', xp: 3e6, essence: 2.2e7, analysisRate: 4, copy: { ability: 'unrelentingForce', analysis: 100 }, absorb: NEVER('Two World-Eaters, one stomach. Great Sage strongly advises against it.'), drops: [gem(1, 4)], hidden: 'Barrier (×3 hit); burns. Interrupt the word.' }),
    // Tamriel, Online
    wormCultist: E('wormCultist', 'Worm Cultist', '🪱', 'Works for the King of Worms. The hours are eternal, and the dental plan is somebody else\'s teeth.',
      9.6, 0.98, 11, 0.95, 'poison', { onHit: { status: 'poison', chance: 0.3, dur: 5, power: 0.3 } }, { ...O, absorb: eat(440, { blackSoulGem: [0, 1] }), drops: [gem(0.35)], hidden: 'Poisons.' }),
    darkAnchor: E('darkAnchor', 'Dark Anchor', '⚓', 'Every ten minutes a chain the size of a town falls out of the sky. Forty strangers arrive, hit it and leave without a word. Nothing in Tamriel is more punctual.',
      11.6, 1.02, 16, 1.2, 'arcane', { aura: { element: 'arcane', dps: 0.05 } }, { ...O, kind: 'construct', absorb: NEVER('Forty people were here first.'), drops: [gem(0.4), coin(0.2)], hidden: 'It hurts to stand next to it. Everybody does.' }),
    otherChosenOne: E('otherChosenOne', 'The Other Chosen One', '🧝', 'Also chosen. Also the only one. Sits on a burning bear and would like to know if you are in the queue.',
      9.3, 1.0, 12, 0.9, 'physical', { evasion: 0.08, charge: { name: 'Rotation', every: 3, windup: 1.6, mult: 4.8 } }, { ...O, drops: [coin(0.45)], hidden: 'Interrupt the rotation. They hate that.' }),
    molagBal: E('molagBal', 'Molag Bal', '👿', 'Boss. He collects souls and is building a second world out of the worst parts of this one. He took yours on the first day. He has not looked yet what lives in the hole.',
      9.8, 0.93, 17, 0.95, 'arcane', { barrier: { minMult: 3.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, counter: { chance: 0.12, mult: 1.7 }, charge: { name: 'Planemeld', every: 4, windup: 2.4, mult: 9.5, erase: true } },
      { boss: true, xp: 7e6, essence: 5.2e7, analysisRate: 4, copy: { ability: 'emptySoul', analysis: 100 }, absorb: NEVER('He is full of other people\'s souls. You are on a diet.'), drops: [gem(1, 5), coin(1, 3)], hidden: 'Barrier (×3.5 hit); counters. Interrupt the Planemeld: it takes your buffs and your mana.' }),
    // The Shivering Isles (secret). mood: which half of the Isles they belong to
    goldenSaint: E('goldenSaint', 'Golden Saint', '🌞', 'Mania\'s guard. Polished, proud and personally offended by the angle at which you are standing.',
      10.6, 1.1, 14, 0.95, 'holy', { counter: { chance: 0.12, mult: 1.7 } }, { ...pay(200000, 340000), mood: 'mania', absorb: NEVER('She would sparkle in there for ever.'), drops: [wheel(0.3)], hidden: 'Counters basic attacks.' }),
    elytra: E('elytra', 'Elytra', '🪲', 'A beetle the size of a pony, in colours that nobody ordered.',
      9.4, 1.02, 12, 0.9, 'poison', { evasion: 0.1, onHit: { status: 'poison', chance: 0.3, dur: 5, power: 0.3 } }, { ...pay(200000, 340000), kind: 'beast', mood: 'mania', absorb: eat(450, { cheeseWheel: [0, 1] }), drops: [wheel(0.35)], hidden: 'Poisons. Pretty, though.' }),
    darkSeducer: E('darkSeducer', 'Dark Seducer', '🌚', 'Dementia\'s guard. Calm and loyal. She has already told the others your story, in the past tense.',
      10.4, 1.12, 13, 0.95, 'arcane', { charge: { name: 'Quiet Order', every: 3, windup: 1.7, mult: 5 } }, { ...pay(200000, 340000), mood: 'dementia', absorb: NEVER('She has already written down that you tried.'), drops: [wheel(0.3), gem(0.2)], hidden: 'Interrupt the quiet order.' }),
    grummite: E('grummite', 'Grummite', '🐸', 'Half frog, half bad mood. Carries your belongings to its nest and explains that they were always its belongings.',
      10.0, 1.0, 13, 1.0, 'water', { thief: { pct: 0.01 }, regen: 0.004 }, { ...pay(200000, 340000), kind: 'beast', mood: 'dementia', affinity: { lightning: 1.3, water: 0.5 }, absorb: eat(450, { cheeseWheel: [0, 1] }), drops: [wheel(0.35)], hidden: 'Heals in the rain. It is always raining.' }),
    // The Battlespire (secret)
    spireScamp: E('spireScamp', 'Scamp', '👾', 'The lowest rank in the army of Destruction. It has an exam of its own on Friday.',
      9.0, 0.95, 10, 0.85, 'fire', { evasion: 0.08, onHit: { status: 'burn', chance: 0.25, dur: 3, power: 0.3 } }, { ...pay(196000, 332000), absorb: eat(440, { blackSoulGem: [0, 1] }), drops: [gem(0.3)], hidden: 'Small, hot and nervous.' }),
    spireApprentice: E('spireApprentice', 'Lost Apprentice', '🕯', 'He came here to become a battlemage and got as far as the first corridor. He still has the map. The map is wrong.',
      9.8, 1.02, 11, 1.0, 'arcane', { charge: { name: 'Final Exam', every: 3, windup: 1.8, mult: 5 } }, { ...pay(196000, 332000), kind: 'undead', affinity: { holy: 1.3 }, absorb: eat(440, { blackSoulGem: [0, 1] }), drops: [gem(0.3), coin(0.2)], hidden: 'Interrupt the exam. He would have failed it.' }),
    // Stros M'Kai (secret)
    richtonGuard: E('richtonGuard', 'Governor\'s Guard', '💂', 'He is looking for a man called Cyrus. He has a drawing. Somebody has corrected the drawing, and it is now a slime.',
      9.4, 0.98, 12, 1.0, 'physical', {}, { ...pay(190000, 322000), absorb: eat(420, { septim: [0, 1] }), drops: [coin(0.4)], hidden: 'Three touches.' }),
    leagueDuelist: E('leagueDuelist', 'Duellist of the Restless League', '🏴‍☠️', 'Fights for a free Hammerfell and for the last word. You may have one of the two.',
      9.6, 1.0, 11, 0.9, 'physical', {}, { ...pay(190000, 322000), absorb: eat(420, { septim: [0, 1] }), drops: [coin(0.4)], hidden: 'Three touches. She counts along.' }),
    // The Retired Servers (secret)
    energyTimer: E('energyTimer', 'Energy Timer', '🔋', 'Please come back in four hours. Or pay. Or, since the last day of June, neither.',
      9.6, 0.92, 12, 1.2, 'lightning', { regen: 0.003 }, { ...pay(188000, 318000), kind: 'construct', affinity: { water: 1.3, lightning: 0.4 }, absorb: NEVER('Come back in four hours.'), drops: [coin(0.35)], hidden: 'It only wants to see you again.' }),
    unfinishedDeck: E('unfinishedDeck', 'Unfinished Deck', '🃏', 'Fifty cards, two attributes and no opponent since January 2025. It draws one whenever it hears footsteps.',
      9.0, 0.98, 10, 0.95, 'arcane', { charge: { name: 'It Finally Drew the Card', every: 3, windup: 1.6, mult: 5 } }, { ...pay(188000, 318000), kind: 'construct', absorb: NEVER('It would like to finish the match first.'), drops: [coin(0.3), gem(0.2)], hidden: 'Interrupt the card.' }),
    // Sentinel (secret)
    teaserMountain: E('teaserMountain', 'A Mountain, Filmed From Above', '🏔', 'It was shown in June 2018. There was music, and there was a mountain. People have counted the rocks.',
      11.4, 0.98, 16, 1.4, 'physical', {}, { ...pay(200000, 340000), kind: 'construct', absorb: NEVER('It is a mountain. You have seen it for eight seconds.'), drops: [coin(0.4), gem(0.2)], hidden: 'Slow. Very, very slow.' }),
    placeholderFoe: E('placeholderFoe', 'Enemy (To Be Announced)', '❔', 'Name, face, skills and year of release to follow. It hits you anyway.',
      9.6, 1.0, 12, 1.0, 'physical', {}, { ...pay(200000, 340000), absorb: NEVER('It is not in there yet.'), drops: [gem(0.35)], hidden: 'Hidden: hidden.' }),
    // Raids
    embassyGuard: E('embassyGuard', 'Embassy Guard', '🛡', 'Seven embassies, seven flags, and each of them can prove that the Totem belongs to its own king. The guards have stopped asking.',
      11.8, 1.18, 12, 1.0, 'physical', { counter: { chance: 0.08, mult: 1.6 } }, { raid: true, ...pay(200000, 345000), analysisRate: 8, absorb: null, hidden: 'They guard seven different truths.' }),
    numidium: E('numidium', 'Numidium, the Brass God', '🗿', 'A walking "no", as tall as a mountain and made of brass. The Dwemer built it to disagree with the world. It disagrees seven times.',
      9.4, 0.94, 18, 1.15, 'physical', { undodgeable: true, charge: { name: 'The Next Step', every: 4, windup: 2.6, mult: 10.5 } }, { kind: 'construct', raid: true, boss: true, xp: 8.4e6, essence: 6.2e7, analysisRate: 2, affinity: { lightning: 1.2, poison: 0.3 }, absorb: null,
        hidden: 'It tires of saying no: one denial fades every 12 seconds without a new argument. Whatever breaks a denial is spent, so open with the small things and keep the big ones for afterwards.' }),
    knightOfOrder: E('knightOfOrder', 'Knight of Order', '♟', 'Grey crystal, straight lines, no face. It does not hate you. You are simply not aligned with anything.',
      12, 1.2, 14, 1.0, 'physical', { barrier: { minMult: 3 } }, { kind: 'construct', raid: true, ...pay(205000, 350000), analysisRate: 7, absorb: null, hidden: 'Barrier (×3 hit). They arrive exactly on time.' }),
    jyggalag: E('jyggalag', 'Jyggalag, Prince of Order', '📐', 'He was so thorough that the other Princes cursed him into his own opposite. Once an era he remembers who he is, tidies everything up and forgets again. He has already calculated this conversation.',
      9.8, 0.94, 18, 1.0, 'physical', { enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Correction', every: 4, windup: 2.4, mult: 11 } }, { kind: 'spirit', raid: true, boss: true, xp: 1.05e7, essence: 7.8e7, analysisRate: 1, absorb: null,
        hidden: 'He waits six seconds for a skill that is not ready and then calls the next one. A short queue of quick skills hits more often than a long one of heavy ones, and something that interrupts belongs near the front.' })
  });

  /* The guardians of the Dragon Break: one boss's body, another one's mind. `fused`: the two games whose rules they bring along */
  const G = (id, name, icon, desc, body, mind, fused, hidden) => {
    const B = MD.data.enemies[body], M = MD.data.enemies[mind], t = {};
    for (const k of ['barrier', 'possession', 'regen', 'aura', 'dragon']) if (B.traits[k]) t[k] = B.traits[k];
    for (const k of ['charge', 'counter', 'onHit', 'enrage']) if (M.traits[k]) t[k] = M.traits[k];
    return E(id, name, icon, desc, B.hp, M.atk, B.def, M.interval, M.element, t, { boss: true, kind: B.kind, affinity: B.affinity, xp: 6.8e6, essence: 5e7, analysisRate: 4, fused, fusedOf: [body, mind], absorb: NEVER('Half of it never happened.'), drops: [], hidden });
  };
  for (const g of [
    G('jagarThuum', 'Jagar Thu\'um', '🗣', 'The battlemage with the World-Eater\'s voice. He used to borrow the Emperor\'s face. Now he can shout the Emperor off the throne himself.', 'jagarTharn', 'alduin', ['arena', 'skyrim'], 'Tharn\'s barrier (×3 hit), Alduin\'s temper and fire.'),
    G('dagothDagon', 'Dagoth Dagon', '🌋', 'He bids you welcome, warmly, with four arms.', 'dagothUr', 'mehrunesDagon', ['morrowind', 'oblivion'], 'Recovers like the one, swings like the other. Interrupt the swing.'),
    G('mannimolag', 'Mannimolag', '☠', 'Two schemers in one robe. Each of them is planning to betray the other, and they share a calendar.', 'mannimarco', 'molagBal', ['daggerfall', 'online'], 'Barrier (×3 hit); gets up once unless fully analysed; counters. Interrupt the Planemeld.'),
    G('jagarmarco', 'Jagarmarco', '🎭', 'Raises the dead and gives every one of them the Emperor\'s face. It is a very confusing parade.', 'jagarTharn', 'mannimarco', ['arena', 'daggerfall'], 'Barrier (×3 hit); poisons. Interrupt the procession.'),
    G('mehrunesUr', 'Mehrunes Ur', '👹', 'He invites you into his mountain and then removes the mountain.', 'mehrunesDagon', 'dagothUr', ['oblivion', 'morrowind'], 'Barrier (×3 hit). Interrupt the Heart.'),
    G('molduin', 'Molduin', '🐲', 'Eats the world, keeps the souls and sends you the bill.', 'alduin', 'molagBal', ['skyrim', 'online'], 'Barrier (×3 hit); counters. Interrupt the Planemeld.')
  ]) MD.data.enemies[g.id] = g;

  /** Skyrim comes out again with every life (and whenever somebody signs in as Todd). */
  const edition = () => { const n = (MD.state && MD.state.tes && MD.state.tes.releases) || 1, L = MD.data.tesConfig.skyrim.editions; return n <= L.length ? L[Math.max(0, n - 1)] : 'Skyrim, Release No. ' + n; };
  /** Sentinel is never quite explored: what is left shrinks and never reaches zero. It counts as finished once you have stopped waiting. */
  const unfinished = () => { const c = MD.data.tesConfig.sentinel, st = MD.state, p = st && st.realm && st.realm.progress && st.realm.progress.elderscrolls, k = (p && p.zoneKills && p.zoneKills.sentinelZone) || 0;
    return st && st.tes && st.tes.waited ? c.leave : k + Math.max(1, Math.round(c.far / (1 + k / 50))); };

  MD.data.realms.elderscrolls = {
    id: 'elderscrolls', name: 'The Elder Scrolls', order: 29, implemented: true, secret: true,
    secretHint: 'After Project Revive Life an envelope lay under the door. You are under arrest. It does not say what for, and it does not say where. (Clear the Project Revive Life raid, then carry an Arrest Warrant.)',
    tagline: 'Every age, every province, one prisoner. You again.',
    desc: 'You wake up in a cell, on a boat, in a sewer and on a cart. A clerk asks for your name. Outside, every age of Tamriel is happening at the same time, and each of them has brought its own rules.',
    unlock: [{ type: 'raid', raid: 'reviveLife' }, { type: 'item', item: 'arrestWarrant', value: 1 }],
    modifiers: [{ id: 'houseRules', name: 'House Rules', desc: 'Every zone is a game of its own and plays by its own rule, with a good half and a bad half. Arena rolls how strong an enemy is. In Daggerfall some fights happen twice. In Morrowind everybody misses. In Oblivion the enemies grow with you. In Skyrim there might be a dragon. In Tamriel Online you share everything. The Combat tab shows the rule you are standing in; bosses play fair. In the Dragon Break the games run into each other, and so do their rules.' }],
    zones: [
      { id: 'imperialDungeons', name: 'The Imperial Dungeons', house: 'arena', desc: 'Arena, 3E 389. A cell, a key under some rubble and a very long way out. Nothing down here has decided yet how strong it is.', mult: 9300,
        pool: [{ enemy: 'arenaRat', w: 3 }, { enemy: 'arenaGoblin', w: 2 }, { enemy: 'arenaSkeleton', w: 2 }], killsToClear: 300, boss: 'jagarTharn' },
      { id: 'iliacBay', name: 'The Iliac Bay', house: 'daggerfall', desc: 'Daggerfall, 3E 405. Fifteen thousand towns, and you owe money in most of them. When this story was over, all of its endings happened at once. Some of them are still looking for you.', mult: 9380,
        pool: [{ enemy: 'restlessKing', w: 2 }, { enemy: 'loanShark', w: 2 }, { enemy: 'wereboar', w: 2 }, { enemy: 'voidFaller', w: 1 }], killsToClear: 310, boss: 'mannimarco' },
      { id: 'vvardenfell', name: 'Vvardenfell', house: 'morrowind', desc: 'Morrowind, 3E 427. Ash, mushrooms the size of houses, and something shrieking overhead. You swing. You were standing right in front of it. You missed.', mult: 9460,
        pool: [{ enemy: 'cliffRacer', w: 2 }, { enemy: 'ashGhoul', w: 3 }, { enemy: 'dreamer', w: 2 }, { enemy: 'fallingWizard', w: 0.15 }], killsToClear: 320, boss: 'dagothUr' },
      { id: 'cyrodiil', name: 'Cyrodiil', house: 'oblivion', desc: 'Oblivion, 3E 433. Rolling hills, friendly guards and a gate on fire. Everybody here gets stronger when you do. Even the crabs.', mult: 9550,
        pool: [{ enemy: 'highwayman', w: 2 }, { enemy: 'dremora', w: 2 }, { enemy: 'mudcrab', w: 2 }, { enemy: 'strangeDoor', w: 0.12 }], killsToClear: 330, boss: 'mehrunesDagon' },
      { id: 'skyrim', get name() { return edition(); }, house: 'skyrim', desc: 'Skyrim, 4E 201. Snow, mountains and a game that you already own. You have been here before, on every machine you ever had.', mult: 9650,
        pool: [{ enemy: 'draugr', w: 2 }, { enemy: 'skyrimGiant', w: 1.4 }, { enemy: 'kneeGuard', w: 1.4 }, { enemy: 'skyrimDragon', w: 0.2 }], killsToClear: 340, boss: 'alduin' },
      { id: 'tamrielOnline', name: 'Tamriel, Online', house: 'online', desc: 'The Elder Scrolls Online, 2E 582. Your soul was gone before the tutorial was, and four hundred other Chosen Ones are standing in front of the same quest giver.', mult: 9750,
        pool: [{ enemy: 'otherChosenOne', w: 3 }, { enemy: 'wormCultist', w: 2 }, { enemy: 'darkAnchor', w: 1 }], killsToClear: 350, boss: 'molagBal' },
      { id: 'shiveringIsles', name: 'The Shivering Isles', house: 'isles', desc: 'Behind the Strange Door: one island, two halves, and a landlord with an excellent coat. He is delighted that you came. He asks you to wipe your feet on the ceiling.', mult: 9700,
        secret: [{ type: 'analysis', enemy: 'strangeDoor', value: 100 }], secretHint: 'Somebody left a door open on an island in Niben Bay. Find out what kind of door it is. (Fully analyse The Strange Door, a rare sight in Cyrodiil.)',
        pool: [{ enemy: 'goldenSaint', w: 2 }, { enemy: 'elytra', w: 3 }, { enemy: 'darkSeducer', w: 2 }, { enemy: 'grummite', w: 3 }], killsToClear: 160, boss: null },
      { id: 'battlespire', name: 'The Battlespire', house: 'battlespire', desc: 'Battlespire, during the Simulacrum. An academy for war wizards, built between the worlds so that nobody would be disturbed. Everybody has been disturbed. The way out is at the far end of four other worlds.', mult: 9560,
        secret: [{ type: 'analysis', enemy: 'dremora', value: 100 }], secretHint: 'The Dremora of Cyrodiil keep boasting about a tower between the worlds that they broke. Let one of them finish the story. (Fully analyse a Dremora.)',
        pool: [{ enemy: 'spireScamp', w: 3 }, { enemy: 'spireApprentice', w: 2 }], killsToClear: 100, boss: null },
      { id: 'strosMkai', name: 'Stros M\'Kai', house: 'redguard', desc: 'Redguard, 2E 864. A small island, a missing sister and one sword. He never learned any skills, so for as long as you are him, neither did you.', mult: 9500,
        secret: [{ type: 'tes', key: 'cyrus' }], secretHint: 'There is a ship at the pier, and it is waiting for its captain. The clerk has his name on the list. (Answer to the captain\'s name.)',
        pool: [{ enemy: 'richtonGuard', w: 1 }, { enemy: 'leagueDuelist', w: 1 }], killsToClear: 60, boss: null },
      { id: 'retiredServers', name: 'The Retired Servers', house: 'retired', desc: 'Stormhold, Dawnstar, Shadowkey, Legends, Blades: games that lived on phones and in the cloud until somebody turned off the light. The residents are still here. They would be glad if you came back tomorrow.', mult: 9500,
        secret: [{ type: 'zoneCleared', realm: 'elderscrolls', zone: 'tamrielOnline' }], secretHint: 'Not every world with a login is still running. (Finish Tamriel, Online.)',
        pool: [{ enemy: 'energyTimer', w: 1 }, { enemy: 'unfinishedDeck', w: 1 }], killsToClear: 60, boss: null },
      { id: 'sentinelZone', name: 'Sentinel', house: 'sentinel', desc: 'It was announced in June 2018 with a mountain and some music. This is the mountain. The music is on its way.', mult: 9750,
        secret: [{ type: 'tes', key: 'todd' }], secretHint: 'It is coming. First, however, somebody has to release Skyrim again. (The clerk knows who does that.)',
        pool: [{ enemy: 'teaserMountain', w: 1 }, { enemy: 'placeholderFoe', w: 2 }], get killsToClear() { return unfinished(); }, clearText: 'number of kills to be announced', boss: null }
    ]
  };
  MD.data.realmOrder.push('elderscrolls');
  Object.assign(MD.data.epSources.boss, { jagarTharn: 14, mannimarco: 15, dagothUr: 16, mehrunesDagon: 17, alduin: 18, molagBal: 53 });

  Object.assign(MD.data.raids, {
    brassGod: { id: 'brassGod', realm: 'elderscrolls', name: 'The Brass God Walks', icon: '🗿',
      desc: 'Seven powers want the Totem, one statue wants to go for a walk, and the Emperor\'s letter about it has only just arrived. Whoever wins gets to decide who receives the Totem. All seven answers are correct.',
      unlock: [{ type: 'boss', enemy: 'molagBal' }], key: 'lostLetter', mult: 9950,
      phases: [
        { name: 'Seven Embassies', enemy: 'embassyGuard', waves: 4, briefing: 'Four sets of guards. The other three embassies are at lunch.' },
        { name: 'Numidium', enemy: 'numidium', waves: 1, briefing: 'Seven denials. Each breaks only to something new in this fight: another skill, a plain blow, an ally, a burn. If nothing new comes, it slowly tires of saying no.' }
      ],
      exclusive: { abilities: ['refusal'], equipment: ['totemOfSeptim'] },
      repeat: { items: { septim: [3, 5], blackSoulGem: [2, 4] }, fragments: 320 } },
    greymarch: { id: 'greymarch', realm: 'elderscrolls', name: 'The Greymarch', icon: '📐',
      desc: 'Grey crystal is growing through the Shivering Isles, in rows. Sheogorath has asked you to come at once, to bring a spoon, and under no circumstances to look at the calendar. It is the end of an era again.',
      unlock: [{ type: 'raid', raid: 'brassGod' }], key: 'obeliskShard', mult: 10200,
      phases: [
        { name: 'The Knights of Order', enemy: 'knightOfOrder', waves: 4, briefing: 'Barrier (×3 hit). Sheogorath fights at your side for as long as he is Sheogorath.' },
        { name: 'Jyggalag', enemy: 'jyggalag', waves: 1, briefing: 'Order: your skills work only in the order of your loadout, critical hits are only hits, and he falls in ten equal parts, one at a time. Every charge is announced. Interrupt the Correction.' }
      ],
      exclusive: { abilities: ['wabbajack'], equipment: ['swordOfOrder'] },
      repeat: { items: { blackSoulGem: [2, 4], cheeseWheel: [3, 5] }, fragments: 335 } }
  });

  MD.data.dungeons.dragonBreak = { id: 'dragonBreak', realm: 'elderscrolls', name: 'The Dragon Break', icon: '⌛',
    desc: 'Every now and then time breaks, and for a while everything happened. Six games are trying to take place in the same corridor. Each room follows the rules of two of them, deeper down of more. Nobody was ever here. You have the receipt.',
    unlock: [{ type: 'raid', raid: 'brassGod' }], baseMult: 9400, growth: 1.05, relic: 'neverReceipt',
    pool: ['arenaRat', 'arenaGoblin', 'arenaSkeleton', 'restlessKing', 'loanShark', 'wereboar', 'cliffRacer', 'ashGhoul', 'dreamer', 'highwayman', 'dremora', 'mudcrab', 'draugr', 'skyrimGiant', 'kneeGuard', 'wormCultist', 'darkAnchor', 'otherChosenOne'],
    bosses: ['jagarThuum', 'dagothDagon', 'mannimolag', 'jagarmarco', 'mehrunesUr', 'molduin'],
    rulesAt: [[1, 2], [25, 3], [50, 4], [100, 6]], // floor → how many games share a room
    both: 0.25, // extra loot for keeping both timelines
    secret: { floor: 50, ability: 'elderScroll', hint: 'A scroll on a stand. The last reader left his glasses next to it. He will not need them.' },
    deep: { floor: 100, equip: 'otherEnding', hint: 'Two doors. You remember going through both.' },
    abyss: { floor: 200, evolve: 'elderScroll', stage: 1, hint: 'Somebody has scratched a progress bar into the wall. It is yours. You are looking at it from the outside.' } };
  Object.assign(MD.data.dungeonEvents, {
    daedricShrine: { name: 'Daedric Shrine', icon: '🛐', dungeon: 'dragonBreak', text: 'A statue in the wrong century. It looks at you as if you had rung the bell.',
      options: [{ id: 'touch', label: 'Touch it and see who answers' }, { id: 'leave', label: 'You did not ring any bell' }] },
    loadingDoor: { name: 'A Door That Is Loading', icon: '🚪', dungeon: 'dragonBreak', text: 'The room behind it has not arrived yet. A line of advice appears in the air.',
      options: [{ id: 'wait', label: 'Wait and read: heal 30% HP' }, { id: 'leave', label: 'Climb through the window next to it' }] },
    unfinishedStairs: { name: 'Unfinished Stairs', icon: '🪜', dungeon: 'dragonBreak', text: 'The stairs end in the middle of a step. Below them there is nothing, and somebody in the nothing is waving.',
      options: [{ id: 'jump', label: 'Jump: fall one floor further, lose 25% of your HP' }, { id: 'leave', label: 'Take the finished stairs' }] }
  });

  Object.assign(MD.data.equipment, {
    horseArmour: { id: 'horseArmour', name: 'Horse Armour', slot: 'armor', rarity: 'legend', realm: 'elderscrolls', source: 'craft',
      desc: 'It costs exactly what it costs, and to this day nobody has admitted to buying it. Ranga put it on before you could object. He looks magnificent. (With Ranga in the party: +8% ally damage more.)', mods: { hpPct: 0.42, defPct: 0.24, allyDmgPct: 0.1 } },
    untouchedSweetroll: { id: 'untouchedSweetroll', name: 'The Untouched Sweetroll', slot: 'accessory', rarity: 'legend', realm: 'elderscrolls', source: 'craft',
      desc: 'Somebody always steals it. This one has survived six games, two hundred years and one very close call. You are not going to eat it. You are a Predator, but you are not going to eat it.', mods: { luck: 10, xpPct: 0.12, essencePct: 0.12 } },
    neverReceipt: { id: 'neverReceipt', name: 'Receipt for Something That Never Happened', slot: 'accessory', rarity: 'legend', realm: 'elderscrolls', source: 'dungeon', dungeonOnly: 'dragonBreak',
      desc: 'Dungeon relic (The Dragon Break). "One (1) ending, returned unopened." The day is right, the month is right, and the year is not one that happened.', mods: { materialPct: 0.2, essencePct: 0.1, luck: 5 } },
    totemOfSeptim: { id: 'totemOfSeptim', name: 'Totem of Tiber Septim', slot: 'artifact', rarity: 'god', realm: 'elderscrolls', source: 'raid', raidOnly: 'brassGod',
      desc: 'Raid-exclusive. Whoever holds it commands the Brass God. It chooses its holder itself, and after seven kings it has settled for a slime.', mods: { dmgPct: 0.15, hpPct: 0.2, allyDmgPct: 0.2, cooldownPct: 0.04 } },
    swordOfOrder: { id: 'swordOfOrder', name: 'Sword of Jyggalag', slot: 'weapon', rarity: 'god', realm: 'elderscrolls', source: 'raid', raidOnly: 'greymarch',
      desc: 'Raid-exclusive. Perfectly straight. If you look along the blade, you can see how your day will end. Near the hilt there is one small dent, in the shape of a cheese.', mods: { atkPct: 0.7, critMult: 0.35, bossDmgPct: 0.12 } },
    otherEnding: { id: 'otherEnding', name: 'The Other Ending', slot: 'artifact', rarity: 'god', realm: 'elderscrolls', source: 'dungeon', dungeonOnly: 'dragonBreak',
      desc: 'Dungeon secret (The Dragon Break, floor 100). You took the left door. You also took the right door. Both of you came out here, nodded, and agreed not to talk about it.', mods: { abilityDmgPct: 0.2, hpPct: 0.2, crit: 0.03 } },
    horripilationFork: { id: 'horripilationFork', name: 'Fork of Horripilation', slot: 'weapon', rarity: 'legend', realm: 'elderscrolls', source: 'craft',
      desc: 'By a wide margin the worst weapon you have ever held, and it eats your mana as well. Sheogorath would be so pleased if you killed something big with it. He says he has something better in the other hand.', mods: { atkPct: 0.01, manaRegenPct: -0.9 } },
    bitterMercy: { id: 'bitterMercy', name: 'Spear of Bitter Mercy', slot: 'weapon', rarity: 'god', realm: 'elderscrolls', source: 'quest',
      desc: 'A gift from Sheogorath, for services to cutlery. (Beat a zone boss of The Elder Scrolls with the Fork of Horripilation in hand.)', mods: { atkPct: 0.6, abilityDmgPct: 0.28, luck: 6 } }
  });
  Object.assign(MD.data.recipes, {
    arrestWarrant: { out: { item: 'arrestWarrant' }, cost: { skyCastleStone: 12, gemCatalyst: 3, essence: 2e18 }, discover: [{ type: 'raid', raid: 'reviveLife' }] },
    lostLetter: { out: { item: 'lostLetter' }, cost: { septim: 24, blackSoulGem: 8, essence: 1.1e14 }, discover: [{ type: 'boss', enemy: 'molagBal' }] },
    obeliskShard: { out: { item: 'obeliskShard' }, cost: { septim: 18, blackSoulGem: 16, essence: 1.3e14 }, discover: [{ type: 'raid', raid: 'brassGod' }] },
    horseArmour: { out: { equip: 'horseArmour' }, cost: { septim: 30, blackSoulGem: 4, essence: 3e18 }, discover: [{ type: 'realm', realm: 'elderscrolls' }] },
    untouchedSweetroll: { out: { equip: 'untouchedSweetroll' }, cost: { septim: 18, blackSoulGem: 12, essence: 4e18 }, discover: [{ type: 'boss', enemy: 'molagBal' }] },
    horripilationFork: { out: { equip: 'horripilationFork' }, cost: { septim: 1, cheeseWheel: 4, essence: 1e18 }, discover: [{ type: 'raid', raid: 'greymarch' }] }
  });
  Object.assign(MD.data.upgrades, {
    haggling: { id: 'haggling', name: 'Haggling', group: 'material', realm: 'elderscrolls', desc: 'Offer, refuse, leave, come back, offer again. After a hundred lessons the merchant pays you to stop.',
      cost: { item: 'septim', base: 4, growth: 1.12 }, perLevel: { essencePct: 0.02, xpPct: 0.02 }, maxLevel: 60 },
    ironDaggers: { id: 'ironDaggers', name: 'One Iron Dagger at a Time', group: 'material', realm: 'elderscrolls', desc: 'Forge a dagger, enchant it with a small soul, repeat. Your enchanting is legendary. Your house is full of daggers.',
      cost: { item: 'blackSoulGem', base: 3, growth: 1.12 }, perLevel: { hpPct: 0.015, abilityDmgPct: 0.01 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    appliedDragonBreaks: { id: 'appliedDragonBreaks', name: 'Applied Dragon Breaks', group: 'realm', realm: 'elderscrolls', sage: 29, cost: 1.3e11, time: 3600, req: ['alchemyBasics'], needs: [{ type: 'realm', realm: 'elderscrolls' }], mods: { dmgPct: 0.05, essencePct: 0.06 },
      desc: 'The Elder Scrolls. If two results contradict each other, keep both: +5% damage and +6% Essence everywhere.' },
    prisonerStudies: { id: 'prisonerStudies', name: 'Prisoner Studies', group: 'repeat', realm: 'elderscrolls', sage: 29, cost: 1.4e11, time: 2400, req: ['appliedDragonBreaks'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { xpPct: 0.02, materialPct: 0.02 },
      desc: 'Repeatable (The Elder Scrolls). Everybody who ever mattered here started in a cell. Great Sage is taking notes: +2% XP and +2% materials per level.' }
  });
  MD.data.techNodes.siltStriderStop = { name: 'Silt Strider Stop', icon: '🦟', tier: 3, realms: ['elderscrolls', 'abyss', 'delicious'], req: ['magisteelAlloy'], min: 280,
    cost: { research: 1.35e11, essence: 6.2e18, septim: 30, blackSoulGem: 16, magisteelAlloy: 30 }, out: { mods: { materialPct: 0.12, xpPct: 0.08, dmgPct: 0.05 } },
    desc: 'A flea as tall as a tower, a saddle made by people who climb into abysses, and Senshi, who has asked twice what the flea eats and once what eats the flea. It stops in Tempest every hour. Permanent.' };
  MD.data.caravanRoutes.elderscrolls = { name: 'The Imperial City', icon: '🏰', min: 280, risk: 0.3, danger: 'a highwayman in glass armour who wants a hundred gold' };
  for (const it of ['septim', 'blackSoulGem', 'cheeseWheel']) MD.data.tradeGoods[it] = { realm: 'elderscrolls', base: 2e17 };
  Object.assign(MD.data.ingredients, { cheeseWheel: 'hearty', blackSoulGem: 'cursed' });

  // Skill evolutions and a cross-realm synergy
  MD.data.skillEvolutions.stealthArcher = { name: 'Stealth Archer, Again', rarity: 'unique', ep: 6,
    description: 'A new life, a new plan: this time a proper mage, with a hat. It is evening now. You are crouching in a cave, and nobody has seen the hat for hours.',
    active: { kind: 'damage', cost: 28, cooldown: 9, mult: 7.4, pierce: 0.85, element: 'physical', statuses: [], tags: ['burst'] },
    passive: { crit: 0.05 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 5.5e13, growth: 1.7, maxLevel: 10 } };
  MD.data.skillEvolutions.elderScroll = { name: 'CHIM', rarity: 'ultimate', ep: 0, secretOnly: 'dragonBreak', secretWhich: 'abyss',
    description: 'You have noticed that all of this is somebody\'s game, and that you are in it. That thought has unmade better people than you. You stayed, out of appetite. Now you can see the rules from above, and one of them has a loose corner.',
    active: null, passive: { dmgPct: 0.15 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 9e13, growth: 1.7, maxLevel: 10 } };
  MD.data.synergies.voiceAndStorm = { name: 'The Voice and the Storm', pair: ['unrelentingForce', 'stormBlessing'], need: 8,
    desc: 'Veldora heard you shout once. He says that he was doing it long before those dragons, and that his version has better poses. +10% damage and +10% XP.', mods: { dmgPct: 0.1, xpPct: 0.1 } };
})(window.MD);

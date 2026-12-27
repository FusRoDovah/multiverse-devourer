/* data/kaguya.js — the secret realm Cosmic Princess Kaguya! (pure data). Lore: Shingo Yamashita's film (Studio Colorido / Studio
   Chromato, Netflix 2026; researched Dec 2026: Wikipedia, a KASSEN rules analysis on note.com).
   Tokyo, 2030: high schooler Iroha Sakayori lives alone, works too much and finds a baby in a glowing utility pole. Within days the
   baby is a girl her age from the Moon: Kaguya, who thinks the old folktale's ending is depressing and wants a happy one. In the
   virtual world Tsukuyomi, run by the AI Yachiyo Runami, the two become streamers and enter the Yachiyo Cup. Black OnyX (Akira Mikado,
   who is Iroha's estranged brother, with Rai and Noi) beats them at KASSEN, a three-lane castle battle — and they win the Cup anyway,
   because the fans decide it. The Moon comes to take Kaguya back; she gives a graduation concert, everyone fights, and she is taken.
   Iroha finishes the song her father left unfinished, Kaguya hears it and turns around, and an accident sends her 8,000 years into the
   past: Yachiyo has been Kaguya all along, waiting. (That last part is only told by what the Graduation Concert raid gives.)
   Realm rule "Going Live!" (scripts/kaguya.js): fights are streamed. A good show earns fans, even in a fight you lose; fan ranks
   raise damage, Essence and materials here; a full hype meter starts an Encore. Fame also attracts lunar envoys. Nobody watches on
   the Moon. Every joke, chat line and song reference here is original; no lyrics. */
(function (MD) {
  'use strict';
  const NEVER = t => ({ mana: 0, conditions: [{ type: 'never', text: t }], grants: [], items: {} });
  MD.data.kaguyaConfig = {
    quietZone: 'theMoon', quietReward: 1.5,             // nobody watches on the Moon: no fan bonus, better loot
    ranks: [
      { name: 'New Channel', at: 0 }, { name: 'Rising Streamer', at: 1000 }, { name: 'Trending', at: 5000 },
      { name: 'Cup Contender', at: 20000 }, { name: 'Headliner', at: 60000 }, { name: 'Star of Tsukuyomi', at: 150000 }
    ],
    perRank: { dmgPct: 0.06, essencePct: 0.08, materialPct: 0.08 },
    fansPerWin: 10, showScale: 50,                      // a win: 10 fans × (1 + show / 50)
    lossFans: 20,                                       // a loss: 20 fans × show / 50 — nothing for a boring one
    bossMult: 10, envoyMult: 5, raidFans: 1500,
    show: { fresh: 8, other: 2, repeat: -4, crit: 1, critMax: 10, interrupt: 12, closeCall: 20, closeAt: 0.25, win: 2, max: 150 },
    hypeMax: 100, encore: { time: 20, dmg: 0.4, fans: 2 },
    envoy: { enemy: 'lunarEnvoy', perRank: 0.015, mute: 30 },
    happy: { dmgPct: 0.03, essencePct: 0.05 }           // the Happy Ending: kept on reincarnation, works everywhere
  };

  Object.assign(MD.data.items, {
    moonBamboo: { id: 'moonBamboo', name: 'Glowing Bamboo', icon: '🎋', desc: 'In the old tale a princess was inside. In the new one it was a utility pole, but bamboo still points the way to the Moon. (Carry one.)' },
    fanLetter: { id: 'fanLetter', name: 'Fan Letter', icon: '💌', desc: 'Somebody watched you fight and wrote it down. The handwriting gets faster near the end.' },
    kassenToken: { id: 'kassenToken', name: 'KASSEN Token', icon: '🏯', desc: 'A castle on one side, three lanes on the other. Traded by players who say they are quitting. They are not quitting.' },
    lunarSilk: { id: 'lunarSilk', name: 'Lunar Silk', icon: '🌕', desc: 'Weightless cloth from the Moon. It feels like nothing at all, which is exactly what they like about it up there.' },
    rematchInvite: { id: 'rematchInvite', name: 'Rematch Invitation', icon: '🖤', desc: 'Raid key: Black OnyX accepts your challenge, best of three. The invitation is animated and has its own theme. Consumed on entry.' },
    concertTicket: { id: 'concertTicket', name: 'Graduation Concert Ticket', icon: '🎫', desc: 'Raid key: one seat, front row, on the night of the full moon. Bring a weapon. Consumed on entry.' }
  });

  const base = o => Object.assign({ synergies: [], evolutionBranches: [], scaling: { perLevel: 0.1, perMastery: 0.05 } }, o);
  Object.assign(MD.data.abilities, {
    poleGlow: base({ id: 'poleGlow', name: 'Something in the Utility Pole', rarity: 'extra', category: 'passive', element: null,
      description: 'It glows softly, and it is having a very important day. Copied: now you glow a little too. Good things keep finding you.',
      source: { type: 'copy', enemy: 'utilityPole' }, active: null, passive: { luck: 8, essencePct: 0.1, regenPct: 0.002 }, slottable: false,
      upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    raiTraps: base({ id: 'raiTraps', name: 'Middle-Lane Traps', rarity: 'unique', category: 'control', element: 'lightning',
      description: 'Rai of Black OnyX does not chase anybody. He decides where you will step, and then he waits. Copied, patience included.',
      source: { type: 'copy', enemy: 'raiOnyx' }, active: { kind: 'damage', cost: 28, cooldown: 11, mult: 4.2, pierce: 0.4, element: 'lightning', statuses: [{ id: 'stun', dur: 1.4 }], tags: ['interrupt'] },
      passive: null, slottable: true, upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: ['Charged attacks'], restrictions: [] }),
    lanePressure: base({ id: 'lanePressure', name: 'Lane Pressure', rarity: 'extra', category: 'passive', element: null,
      description: 'Noi of Black OnyX never leaves a lane alone. If you look away, your tower is gone. Copied: you do not look away either.',
      source: { type: 'copy', enemy: 'noiOnyx' }, active: null, passive: { speedPct: 0.08, atkPct: 0.08 }, slottable: false,
      upgrade: { base: 3e13, growth: 1.6, maxLevel: 10 }, counters: [], restrictions: [] }),
    emperorsCrest: base({ id: 'emperorsCrest', name: 'The Emperor\'s Crest', rarity: 'unique', category: 'physical', element: 'arcane',
      description: 'Akira Mikado\'s secret weapon: a red crest over the left eye that no rulebook allows. He kept it for an opponent who was not playing fair either. Copied.',
      source: { type: 'copy', enemy: 'akiraMikado' }, active: { kind: 'damage', cost: 36, cooldown: 12, mult: 7.8, pierce: 0.6, element: 'arcane', statuses: [{ id: 'armorBreak', dur: 6 }], tags: ['burst'] },
      passive: { crit: 0.03 }, slottable: true, upgrade: { base: 4e13, growth: 1.6, maxLevel: 10 }, counters: ['Bosses'], restrictions: [] }),
    boostBazooka: base({ id: 'boostBazooka', name: 'Boost Bazooka', rarity: 'unique', category: 'physical', element: 'fire',
      description: 'Raid-exclusive. Kaguya\'s idea of KASSEN tactics: jets on, straight at the castle, bazooka first. Iroha is defending. Iroha is always defending.',
      source: { type: 'raid', raid: 'blackOnyx' }, active: { kind: 'damage', cost: 38, cooldown: 14, mult: 8.6, pierce: 0.6, element: 'fire', statuses: [{ id: 'burn', dur: 5, power: 0.5 }], tags: ['burst'] },
      passive: { speedPct: 0.05 }, slottable: true, upgrade: { base: 4.5e13, growth: 1.6, maxLevel: 10 }, counters: ['Castles', 'Armour'], restrictions: ['Raid-exclusive'] }),
    eightThousandYears: base({ id: 'eightThousandYears', name: 'Eight Thousand Years', rarity: 'ultimate', category: 'magical', element: 'holy',
      description: 'Raid-exclusive. She heard the song on the way to the Moon and turned the ship around. It landed eight thousand years too early. So she waited, learned a new name, and built a world where the two of them could meet.',
      source: { type: 'raid', raid: 'graduationConcert' }, active: { kind: 'damage', cost: 60, cooldown: 26, mult: 15, pierce: 0.9, element: 'holy', statuses: [{ id: 'stun', dur: 2 }], tags: ['burst', 'interrupt'] },
      passive: { dmgPct: 0.08, essencePct: 0.05 }, slottable: true, upgrade: { base: 6e13, growth: 1.7, maxLevel: 10 }, counters: ['Bosses', 'Sad endings'], restrictions: ['Raid-exclusive'] }),
    oneMoreSong: base({ id: 'oneMoreSong', name: 'One More Song!', rarity: 'unique', category: 'magical', element: 'sonic', dungeonOnly: 'kassenLadder',
      description: 'Dungeon secret (The KASSEN Ladder, floor 40). The match is over, the lights are on, and nobody in the audience has moved. All right. One more.',
      source: { type: 'dungeon', dungeon: 'kassenLadder' }, active: { kind: 'damage', cost: 40, cooldown: 18, mult: 7.5, pierce: 0.4, element: 'sonic', statuses: [{ id: 'weaken', dur: 6 }], tags: ['burst'] },
      passive: { masteryPct: 0.08 }, slottable: true, upgrade: { base: 5e13, growth: 1.7, maxLevel: 10 }, counters: ['Silence'], restrictions: ['Dungeon secret'] })
  });

  const E = (id, name, icon, desc, hp, atk, def, interval, element, traits, extra) => Object.assign({ id, name, kind: 'sapient', icon, desc, hp, atk, def, interval, element,
    xp: 172000, essence: 292000, affinity: {}, traits, analysisRate: 9, absorb: NEVER('An avatar. There is nobody in there to eat, only somebody at home.') }, extra || {});
  Object.assign(MD.data.enemies, {
    // Iroha's Neighbourhood
    overdueBill: E('overdueBill', 'Overdue Bill', '🧾', 'Rent, power, tuition. It knows where you live, because it is about where you live.',
      9.2, 0.92, 9, 1.0, 'physical', { charge: { name: 'Final Reminder', every: 3, windup: 1.7, mult: 3.8 } }, { kind: 'construct', absorb: { mana: 400, conditions: [], grants: [], items: { fanLetter: [0, 1] } }, drops: [{ item: 'fanLetter', chance: 0.2 }], hidden: 'Interrupt the final reminder.' }),
    utilityPole: E('utilityPole', 'Glowing Utility Pole', '💡', 'An ordinary pole on an ordinary street, except that it hums, glows and is about the right size for a baby. It does not want to be looked into.',
      10.4, 1.0, 13, 1.2, 'lightning', { aura: { element: 'lightning', dps: 0.05 } }, { kind: 'construct', absorb: NEVER('Somebody might be inside.'), copy: { ability: 'poleGlow', analysis: 100 }, drops: [{ item: 'fanLetter', chance: 0.25 }], hidden: 'Its glow burns while you stand next to it.' }),
    // Tsukuyomi
    commentTroll: E('commentTroll', 'Comment Troll', '🧌', 'Lives under the video. Has not watched the video. Has many thoughts about the video.',
      8.9, 0.94, 9, 0.85, 'sonic', { evasion: 0.12, onHit: { status: 'weaken', chance: 0.25, dur: 3 } }, { drops: [{ item: 'fanLetter', chance: 0.2 }], hidden: 'Slippery, and its remarks weaken you.' }),
    rivalStreamer: E('rivalStreamer', 'Rival Streamer', '🎧', 'Same prize, same evening, same thumbnail. Only one of you can be in the Yachiyo Cup final.',
      9.5, 0.95, 11, 1.0, 'sonic', { charge: { name: 'Clickbait', every: 3, windup: 1.6, mult: 4.2 } }, { drops: [{ item: 'fanLetter', chance: 0.35 }], hidden: 'Interrupt the clickbait.' }),
    // The KASSEN Arena
    raiOnyx: E('raiOnyx', 'Rai (Black OnyX)', '🪤', 'Black OnyX\'s middle lane. Calm, precise, and standing exactly where the trap is not.',
      9.6, 0.96, 12, 1.0, 'lightning', { charge: { name: 'Sprung Trap', every: 3, windup: 1.5, mult: 4.6 }, counter: { chance: 0.12, mult: 1.7 } }, { analysisRate: 7, copy: { ability: 'raiTraps', analysis: 100 }, drops: [{ item: 'kassenToken', chance: 0.3 }], hidden: 'Counters basic attacks. Interrupt the trap.' }),
    noiOnyx: E('noiOnyx', 'Noi (Black OnyX)', '⚔', 'Black OnyX\'s bottom lane. The minions arrive, then Noi arrives, then you no longer have a tower.',
      9.1, 0.98, 11, 0.85, 'physical', { enrage: { below: 0.4, atkMult: 1.4, speedMult: 1.25 } }, { analysisRate: 7, copy: { ability: 'lanePressure', analysis: 100 }, drops: [{ item: 'kassenToken', chance: 0.3 }], hidden: 'Pushes harder below 40%.' }),
    ushiOni: E('ushiOni', 'Ushi-oni (Watchtower Guard)', '🐂', 'KASSEN\'s mid-boss: an ox-headed oni with too many legs, sitting on the tower both teams need.',
      11.2, 1.08, 13, 1.2, 'physical', { barrier: { minMult: 3 }, charge: { name: 'Tower Slam', every: 4, windup: 2.1, mult: 5.6 } }, { kind: 'beast', absorb: { mana: 450, conditions: [], grants: [], items: { kassenToken: [1, 2] } }, drops: [{ item: 'kassenToken', chance: 0.4 }], hidden: 'Barrier (×3 hit). Interrupt the slam.' }),
    // The Yachiyo Cup Stage
    cupFinalist: E('cupFinalist', 'Cup Finalist', '🏆', 'Won every round to get here, thanked the fans after each one, and means it.',
      9.7, 0.99, 12, 0.95, 'holy', { evasion: 0.1, charge: { name: 'Signature Move', every: 3, windup: 1.7, mult: 4.6 } }, { xp: 176000, essence: 298000, drops: [{ item: 'fanLetter', chance: 0.3 }, { item: 'kassenToken', chance: 0.2 }], hidden: 'Interrupt the signature move. The crowd will know.' }),
    onyxSuperfan: E('onyxSuperfan', 'Black OnyX Superfan', '🖤', 'Two light sticks, one headband, no doubts. The Emperor cannot lose while somebody is shouting this loudly.',
      10.1, 1.0, 10, 1.0, 'sonic', { regen: 0.003, onHit: { status: 'slow', chance: 0.2, dur: 3 } }, { xp: 176000, essence: 298000, drops: [{ item: 'fanLetter', chance: 0.4 }], hidden: 'Keeps itself going on enthusiasm alone.' }),
    akiraMikado: E('akiraMikado', 'Akira Mikado', '👑', 'Boss. The "Emperor" of Black OnyX, top of every ranking. He proposed to Kaguya on stream, for the show. He also knows Iroha better than he admits.',
      8.8, 0.9, 16, 0.95, 'arcane', { barrier: { minMult: 3 }, counter: { chance: 0.15, mult: 1.8 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Checkmate', every: 4, windup: 2.2, mult: 9 } },
      { boss: true, xp: 6.8e6, essence: 5e7, analysisRate: 4, copy: { ability: 'emperorsCrest', analysis: 100 }, drops: [{ item: 'kassenToken', chance: 1, n: 4 }], hidden: 'Barrier (×3 hit); counters. Interrupt Checkmate. You can lose to him and still win the Cup.' }),
    // The Moon (secret) — and wherever a stream gets big enough
    lunarEnvoy: E('lunarEnvoy', 'Lunar Envoy', '🌕', 'It comes down quietly, without anger and without interest. Your stream is noise, and it is here about the noise.',
      10.8, 1.14, 13, 1.0, 'holy', { barrier: { minMult: 3 }, charge: { name: 'Silence', every: 3, windup: 1.9, mult: 5.4 } }, { kind: 'spirit', xp: 182000, essence: 308000, analysisRate: 10, absorb: NEVER('It tastes of nothing. It is proud of that.'), drops: [{ item: 'lunarSilk', chance: 0.4 }], hidden: 'Barrier (×3 hit). Interrupt Silence: if it lands, your hype drops.' }),
    lunarClerk: E('lunarClerk', 'Lunar Clerk', '🗄', 'There is a form for everything on the Moon, and none of them has a field for "why". It has worked here for longer than there have been people.',
      9.8, 1.0, 12, 1.05, 'arcane', { onHit: { status: 'slow', chance: 0.3, dur: 3 }, regen: 0.003 }, { kind: 'spirit', xp: 180000, essence: 305000, absorb: NEVER('Absorption requires form 88-B.'), drops: [{ item: 'lunarSilk', chance: 0.3 }], hidden: 'Slows you with paperwork.' }),
    // Raids
    onyxVanguard: E('onyxVanguard', 'Onyx Vanguard', '🏴', 'Black OnyX\'s minions, polished until you can see your own surprise in them.',
      11.6, 1.16, 12, 1.0, 'physical', { evasion: 0.08 }, { kind: 'construct', raid: true, xp: 190000, essence: 325000, analysisRate: 8, absorb: null, hidden: 'They arrive in lanes.' }),
    onyxBrothers: E('onyxBrothers', 'Rai & Noi', '⚔', 'Round two. One of them set the traps, the other one is chasing you into them.',
      9.4, 0.94, 14, 0.9, 'lightning', { counter: { chance: 0.15, mult: 1.7 }, charge: { name: 'Two-Lane Collapse', every: 4, windup: 2.0, mult: 7.5 } }, { raid: true, boss: true, xp: 4e6, essence: 3e7, analysisRate: 3, absorb: null, hidden: 'They counter. Interrupt the collapse.' }),
    emperorUnbound: E('emperorUnbound', 'The Emperor, Crest Lit', '👑', 'Round three. Akira stops smiling for the camera, and the red crest opens over his left eye. This is him taking you seriously.',
      9.2, 0.93, 17, 0.85, 'arcane', { barrier: { minMult: 3.5 }, counter: { chance: 0.15, mult: 1.9 }, enrage: { below: 0.35, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Castle Breaker', every: 4, windup: 2.3, mult: 10 } }, { raid: true, boss: true, xp: 7.8e6, essence: 5.8e7, analysisRate: 2, absorb: null, hidden: 'Barrier (×3.5 hit); counters. Interrupt Castle Breaker.' }),
    lunarHost: E('lunarHost', 'Lunar Host', '🌙', 'The Moon\'s procession, in step, descending into the third chorus.',
      11.9, 1.19, 13, 1.0, 'holy', { onHit: { status: 'slow', chance: 0.25, dur: 3 } }, { kind: 'spirit', raid: true, xp: 195000, essence: 335000, analysisRate: 7, absorb: null, hidden: 'Slow, calm and very many.' }),
    lunarHerald: E('lunarHerald', 'The Leader of the Envoys', '🌑', 'It hardly moves. It does not have to: in every version of this story it has won. It is holding a robe of feathers, and it is the right size.',
      9.4, 0.92, 18, 1.05, 'holy', { barrier: { minMult: 4 }, possession: { times: 1, hpPct: 0.5 }, enrage: { below: 0.3, atkMult: 1.6, speedMult: 1.3 }, charge: { name: 'Robe of Feathers', every: 4, windup: 2.6, mult: 11, erase: true } }, { kind: 'spirit', raid: true, boss: true, xp: 1e7, essence: 7.6e7, analysisRate: 1, absorb: null,
        hidden: 'Barrier (×4 hit); rises once more unless fully analysed. Interrupt the robe: it makes you forget your buffs.' })
  });

  MD.data.realms.kaguya = {
    id: 'kaguya', name: 'Cosmic Princess Kaguya!', order: 28, implemented: true, secret: true,
    secretHint: 'Somebody in the stands of the Magic Competition was filming the whole thing, with a stalk of bamboo that glows in the dark. (Clear the Magic Competition raid, then carry Glowing Bamboo.)',
    tagline: 'The old story ends sadly. She would like to speak to the author.',
    desc: 'An overworked student, a girl from the Moon who came out of a utility pole, and a virtual world where everybody is watching. The Moon wants her back. The chat has opinions about that.',
    unlock: [{ type: 'raid', raid: 'magicCompetition' }, { type: 'item', item: 'moonBamboo', value: 1 }],
    modifiers: [{ id: 'goingLive', name: 'Going Live!', desc: 'Your fights are streamed. Different skills, critical hits, interrupts and close calls make a good show and earn fans — even if you lose the fight; repeating one skill bores the chat. Every fan rank gives +6% damage, +8% Essence and +8% materials here. Full hype starts an Encore: 20 seconds of +40% damage and double fans. Fame also attracts lunar envoys. On the Moon nobody watches: no fan bonus, but +50% Essence and XP.' }],
    zones: [
      { id: 'irohaStreet', name: 'Iroha\'s Neighbourhood', desc: 'Three part-time jobs, one small flat and a utility pole that was not glowing yesterday.', mult: 8900,
        pool: [{ enemy: 'overdueBill', w: 3 }, { enemy: 'utilityPole', w: 2 }], killsToClear: 330, boss: null },
      { id: 'tsukuyomi', name: 'Tsukuyomi, the Virtual City', desc: 'A city of lanterns, avatars and open microphones. Yachiyo runs it and seems to know everybody. She looked at you for a moment longer than at the others.', mult: 9000,
        pool: [{ enemy: 'commentTroll', w: 3 }, { enemy: 'rivalStreamer', w: 3 }], killsToClear: 340, boss: null },
      { id: 'kassenArena', name: 'The KASSEN Arena', desc: 'Two castles, three lanes, three lives. Kaguya attacks, Iroha defends, and nobody told the slime which lane is yours.', mult: 9100,
        pool: [{ enemy: 'raiOnyx', w: 2 }, { enemy: 'noiOnyx', w: 2 }, { enemy: 'ushiOni', w: 2 }], killsToClear: 350, boss: null },
      { id: 'yachiyoCup', name: 'The Yachiyo Cup Stage', desc: 'The final. The score is kept in fans, not in wins, and the Emperor of Black OnyX has a great many of both.', mult: 9250,
        pool: [{ enemy: 'cupFinalist', w: 3 }, { enemy: 'onyxSuperfan', w: 2 }], killsToClear: 360, boss: 'akiraMikado' },
      { id: 'theMoon', name: 'The Moon', desc: 'White, orderly and perfectly quiet. No signal. No chat. Somebody left here once because nothing ever happened, and they have not understood it yet.', mult: 9180,
        secret: [{ type: 'analysis', enemy: 'lunarEnvoy', value: 100 }], secretHint: 'Get famous enough and somebody comes down to complain. Find out where they come from. (Fully analyse a Lunar Envoy.)',
        pool: [{ enemy: 'lunarEnvoy', w: 2 }, { enemy: 'lunarClerk', w: 3 }], killsToClear: 160, boss: null }
    ]
  };
  MD.data.realmOrder.push('kaguya');
  MD.data.epSources.boss.akiraMikado = 51;

  Object.assign(MD.data.raids, {
    blackOnyx: { id: 'blackOnyx', realm: 'kaguya', name: 'KASSEN: Black OnyX', icon: '🖤',
      desc: 'The rematch, best of three, with the whole city watching. Last time they won the match and you won the Cup. This time you would like both.',
      unlock: [{ type: 'boss', enemy: 'akiraMikado' }], key: 'rematchInvite', mult: 9550,
      phases: [
        { name: 'Round 1: The Lanes', enemy: 'onyxVanguard', waves: 4, briefing: 'Polished minions, lane after lane.' },
        { name: 'Round 2: Rai & Noi', enemy: 'onyxBrothers', waves: 1, briefing: 'They counter. Interrupt the Two-Lane Collapse.' },
        { name: 'Round 3: The Emperor', enemy: 'emperorUnbound', waves: 1, briefing: 'Barrier (×3.5 hit); counters. Interrupt Castle Breaker.' }
      ],
      exclusive: { abilities: ['boostBazooka'], equipment: ['castleBreaker'] },
      repeat: { items: { fanLetter: [3, 5], kassenToken: [2, 4] }, fragments: 310 } },
    graduationConcert: { id: 'graduationConcert', realm: 'kaguya', name: 'The Graduation Concert', icon: '🌕',
      desc: 'The full moon is up and the Moon has come for her. She will sing until they reach the stage. Iroha, Black OnyX and everybody who ever pressed "follow" are standing in the way. So are you.',
      unlock: [{ type: 'raid', raid: 'blackOnyx' }], key: 'concertTicket', mult: 9900,
      phases: [
        { name: 'The Lunar Host', enemy: 'lunarHost', waves: 4, briefing: 'A calm procession. It slows you.' },
        { name: 'The Leader of the Envoys', enemy: 'lunarHerald', waves: 1, briefing: 'Barrier (×4 hit); rises once more unless fully analysed. Interrupt the Robe of Feathers or lose your buffs.' }
      ],
      exclusive: { abilities: ['eightThousandYears'], equipment: ['unfinishedSong'] },
      repeat: { items: { kassenToken: [2, 4], lunarSilk: [2, 4] }, fragments: 325 } }
  });

  MD.data.dungeons.kassenLadder = { id: 'kassenLadder', realm: 'kaguya', name: 'The KASSEN Ladder', icon: '🏯',
    desc: 'Ranked mode. Every floor is a match, every match has an audience, and the ladder has never been climbed to the end because it is still being built.',
    unlock: [{ type: 'boss', enemy: 'akiraMikado' }], baseMult: 9000, growth: 1.05, relic: 'inudogeCharm',
    secret: { floor: 40, ability: 'oneMoreSong', hint: 'The match is over, but nobody is leaving. They are clapping in time.' },
    deep: { floor: 100, equip: 'featherRobe', hint: 'A robe on a stand, light as nothing. In the tale, whoever puts it on forgets the Earth. Somebody has sewn a name tag into it.' },
    abyss: { floor: 200, evolve: 'oneMoreSong', stage: 1, hint: 'The top of the ladder is an empty stage. Then one light stick comes on, and another, and then all of them.' } };

  Object.assign(MD.data.equipment, {
    stageDress: { id: 'stageDress', name: 'Tsukuyomi Stage Outfit', slot: 'armor', rarity: 'legend', realm: 'kaguya', source: 'craft',
      desc: 'Half kimono, half concert, fully impractical. It has armour somewhere under the ribbons.', mods: { hpPct: 0.42, defPct: 0.22, luck: 5 } },
    channelBadge: { id: 'channelBadge', name: 'Verified Channel Badge', slot: 'accessory', rarity: 'legend', realm: 'kaguya', source: 'craft',
      desc: 'Proof that you are really the slime. Three other slimes had already applied.', mods: { atkPct: 0.22, essencePct: 0.12, crit: 0.03 } },
    castleBreaker: { id: 'castleBreaker', name: 'Castle Breaker', slot: 'weapon', rarity: 'god', realm: 'kaguya', source: 'raid', raidOnly: 'blackOnyx',
      desc: 'Raid-exclusive. The weapon that ends a KASSEN round: big, loud and pointed at the other castle. Friendly fire is off. Probably.', mods: { atkPct: 0.68, abilityDmgPct: 0.2, bossDmgPct: 0.15 } },
    unfinishedSong: { id: 'unfinishedSong', name: 'The Unfinished Song', slot: 'artifact', rarity: 'god', realm: 'kaguya', source: 'raid', raidOnly: 'graduationConcert',
      desc: 'Raid-exclusive. Iroha and her father started it together and it stopped in the middle. The second half is in her handwriting. It can be heard from the Moon.', mods: { dmgPct: 0.15, hpPct: 0.25, regenPct: 0.004, cooldownPct: 0.06 } },
    inudogeCharm: { id: 'inudogeCharm', name: 'Inudoge Keychain', slot: 'accessory', rarity: 'legend', realm: 'kaguya', source: 'dungeon', dungeonOnly: 'kassenLadder',
      desc: 'Dungeon relic (The KASSEN Ladder). A small virtual dog who goes wherever Kaguya goes. He looks as if he could keep a secret for a very long time.', mods: { luck: 10, xpPct: 0.18, defPct: 0.12 } },
    featherRobe: { id: 'featherRobe', name: 'Robe of Feathers', slot: 'armor', rarity: 'god', realm: 'kaguya', source: 'dungeon', dungeonOnly: 'kassenLadder',
      desc: 'Dungeon secret (The KASSEN Ladder, floor 100). It is supposed to make you forget everyone you met on Earth. You are wearing it wrong on purpose.', mods: { hpPct: 0.5, defPct: 0.25, playerEvasion: 0.05, enemyAtkReduce: 0.05 } }
  });
  Object.assign(MD.data.recipes, {
    moonBamboo: { out: { item: 'moonBamboo' }, cost: { academyNotes: 20, gemCatalyst: 2, essence: 2e18 }, discover: [{ type: 'raid', raid: 'magicCompetition' }] },
    rematchInvite: { out: { item: 'rematchInvite' }, cost: { fanLetter: 24, kassenToken: 6, essence: 1e14 }, discover: [{ type: 'boss', enemy: 'akiraMikado' }] },
    concertTicket: { out: { item: 'concertTicket' }, cost: { fanLetter: 20, kassenToken: 14, essence: 1.2e14 }, discover: [{ type: 'raid', raid: 'blackOnyx' }] },
    stageDress: { out: { equip: 'stageDress' }, cost: { fanLetter: 24, kassenToken: 4, essence: 3e18 }, discover: [{ type: 'realm', realm: 'kaguya' }] },
    channelBadge: { out: { equip: 'channelBadge' }, cost: { fanLetter: 14, kassenToken: 12, essence: 4e18 }, discover: [{ type: 'boss', enemy: 'akiraMikado' }] }
  });
  Object.assign(MD.data.upgrades, {
    answerFanMail: { id: 'answerFanMail', name: 'Answer the Fan Mail', group: 'material', realm: 'kaguya', desc: 'Every letter gets a reply. Your handwriting is acid damage, but they frame it anyway.',
      cost: { item: 'fanLetter', base: 4, growth: 1.12 }, perLevel: { essencePct: 0.02, xpPct: 0.02 }, maxLevel: 60 },
    kassenPractice: { id: 'kassenPractice', name: 'KASSEN Practice', group: 'material', realm: 'kaguya', desc: 'Last-hit the minions, watch the lanes, do not chase Rai. Again.',
      cost: { item: 'kassenToken', base: 3, growth: 1.12 }, perLevel: { atkPct: 0.015, abilityDmgPct: 0.01 }, maxLevel: 60 }
  });
  Object.assign(MD.data.research, {
    happyEndings: { id: 'happyEndings', name: 'A Theory of Happy Endings', group: 'realm', realm: 'kaguya', sage: 29, cost: 1.25e11, time: 3600, req: ['alchemyBasics'], needs: [{ type: 'realm', realm: 'kaguya' }], mods: { dmgPct: 0.05, hpPct: 0.06 },
      desc: 'Cosmic Princess Kaguya! If the ending is sad, it is not the ending: +5% damage and +6% HP everywhere.' },
    audienceAnalytics: { id: 'audienceAnalytics', name: 'Audience Analytics', group: 'repeat', realm: 'kaguya', sage: 29, cost: 1.35e11, time: 2400, req: ['happyEndings'], repeatable: { growth: 1.6, timeGrowth: 1.2 }, modsPer: { essencePct: 0.02, materialPct: 0.02 },
      desc: 'Repeatable (Cosmic Princess Kaguya!). Great Sage reads the chat so you do not have to: +2% Essence and +2% materials per level.' }
  });
  MD.data.techNodes.hologramStage = { name: 'Hologram Stage', icon: '🎤', tier: 3, realms: ['kaguya', 'herox', 'akashic'], req: ['magisteelAlloy'], min: 280,
    cost: { research: 1.3e11, essence: 6e18, fanLetter: 30, kassenToken: 16, magisteelAlloy: 30 }, out: { mods: { essencePct: 0.1, luck: 5, abilityDmgPct: 0.05 } },
    desc: 'Tsukuyomi\'s light show, a hero\'s audience and Alzano\'s illusion theory, on Tempest\'s main square. Gobta has asked for a slot. Permanent.' };
  MD.data.caravanRoutes.kaguya = { name: 'Tsukuyomi', icon: '🏮', min: 280, risk: 0.3, danger: 'a very polite procession from the Moon' };
  for (const it of ['fanLetter', 'kassenToken', 'lunarSilk']) MD.data.tradeGoods[it] = { realm: 'kaguya', base: 2e17 };
  Object.assign(MD.data.ingredients, { fanLetter: 'lucky', lunarSilk: 'arcane' });

  // Skill evolutions and a cross-realm synergy
  MD.data.skillEvolutions.boostBazooka = { name: 'Boost Bazooka: Both Lanes at Once', rarity: 'unique', ep: 6,
    description: 'More jets, another barrel and no plan at all. Iroha has stopped asking which lane. The answer is yes.',
    active: { kind: 'damage', cost: 42, cooldown: 14, mult: 5.6, hits: 2, pierce: 0.7, element: 'fire', statuses: [{ id: 'burn', dur: 6, power: 0.6 }], tags: ['burst'] },
    passive: { speedPct: 0.08 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 6e13, growth: 1.7, maxLevel: 10 } };
  MD.data.skillEvolutions.oneMoreSong = { name: 'The Song That Never Ends', rarity: 'ultimate', ep: 0, secretOnly: 'kassenLadder', secretWhich: 'abyss',
    description: 'The last train has left, the servers should be off, and she is still singing. Nobody wants to be the one who goes home first.',
    active: { kind: 'damage', cost: 52, cooldown: 18, mult: 17, pierce: 0.8, element: 'sonic', statuses: [{ id: 'weaken', dur: 8 }, { id: 'stun', dur: 1.5 }], tags: ['burst', 'interrupt'] },
    passive: { masteryPct: 0.15, cooldownPct: 0.06 }, scaling: { perLevel: 0.12, perMastery: 0.05 }, upgrade: { base: 9e13, growth: 1.7, maxLevel: 10 } };
  MD.data.synergies.crowdFavourites = { name: 'Crowd Favourites', pair: ['oneMoreSong', 'absoluteLuck'], need: 8,
    desc: 'Lucky Cyan and a girl from the Moon: two voices whole cities believe in. The audience does the rest. +10% damage and +10% Essence.', mods: { dmgPct: 0.1, essencePct: 0.1 } };
})(window.MD);

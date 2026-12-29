/* codes.js — fun, challenge and lore codes (Settings → Code). Each code, once redeemed, appears in Settings → Codes with an on/off switch.
   They never skip progress: cosmetic effects and extra information only. Documented in CODES.md.
   state.settings.codes = { codeId: true|false } (key present = redeemed; value = switched on).
   state.splits = { key: playtime seconds | 0 (reached before tracking started; except realm:jura) } — always recorded, shown by SPEEDRUN.
   Admin (RIMURU-TEMPEST) and lab (GREAT-SAGE-LAB) codes stay in admin.js. */
(function (MD) {
  'use strict';
  const norm = s => String(s || '').trim().toUpperCase().replace(/[\s_]+/g, '-');

  MD.data.codes = {
    explosion: { code: 'EXPLOSION', icon: '💥', name: 'Explosion!', desc: 'Your critical hits shout "EXPLOSION!" in the combat log and light up the background (at most every 4 seconds).' },
    goodGrief: { code: 'GOOD-GRIEF', icon: '😑', name: 'Good Grief', desc: 'A deadpan inner monologue comments on some of your victories, Saiki-style.' },
    nokotan: { code: 'NOKOTAN', icon: '🦌', name: 'Everything Is a Deer', desc: 'Every enemy is shown as a deer. The Deer Club approves.' },
    arise: { code: 'ARISE', icon: '🌑', name: 'Roll Call', desc: 'Your shadow soldiers call out their numbers in the combat log, and your named shadows strike with a flourish.' },
    atomic: { code: 'I-AM-ATOMIC', icon: '☢', name: 'I Am Atomic', desc: 'The next boss you defeat gets a dramatic finale. Switch the code off and on again to arm it once more.' },
    statsNerd: { code: 'STATS-NERD', icon: '⚙', name: 'Stats Nerd', desc: 'Shows Great Sage\'s raw odds on the enemy card: time to kill, time to die and their ratio — the numbers the game is tuned with.' },
    speedrun: { code: 'SPEEDRUN', icon: '⏱', name: 'Speedrun', desc: 'An in-game timer and a list of splits (first time reaching each realm, clearing each raid, each reincarnation) on the Overview.' },
    notice: { code: 'NOTICE', icon: '📢', name: 'Notice.', desc: 'Great Sage speaks like in the novels: its log lines start with «Notice.», «Answer.», «Understood.» or «Confirmed.»' },
    toBeContinued: { code: 'TO-BE-CONTINUED', icon: '⇦', name: 'To Be Continued', desc: 'When you are defeated, the screen turns sepia and a "To Be Continued ⇦" arrow slides in.' },
    menacing: { code: 'MENACING', icon: 'ゴ', name: 'Menacing', desc: 'ゴゴゴ drifts around every boss you fight.' },
    dpsMeter: { code: 'DPS-METER', icon: '📊', name: 'DPS Meter', desc: 'A card on the Combat tab with your damage per second over the last 15 seconds, split by source: basic attacks, each skill, allies, pups, shadows, damage over time.' },
    beingX: { code: 'BEING-X', icon: '✝', name: 'Being X Is Watching', desc: 'Being X comments on your defeats (smugly) and your boss victories (with great annoyance).' },
    shionCooking: { code: 'SHION-COOKING', icon: '🍳', name: 'Shion\'s Specials', desc: 'Shion\'s meals get the names and descriptions they deserve. Nothing else changes. Probably.' },
    photoMode: { code: 'PHOTO-MODE', icon: '📷', name: 'Photo Mode', desc: 'Press P (or the button here) to hide the interface and show only the animated background. Press P, Esc or click to come back.' },
    retro: { code: 'RETRO', icon: '🖥', name: 'Retro Terminal', desc: 'A monochrome green terminal theme, like Great Sage\'s first boot.', theme: true },
    // Honkai: Star Rail themes (v1.82.0): colours from MD.data.uiThemes, animated backgrounds in background.js. One theme at a time.
    silverWolf: { code: 'SILVER-WOLF', icon: '🐺', name: 'Silver Wolf LV.999', desc: 'A hacker\'s interface: midnight violet and silver with cyan and magenta glitches. The background becomes a game HUD — pixel blocks flicker, glitch bars tear across the screen, "LV.999" and "GG" scroll by.', theme: true },
    aha: { code: 'AHA', icon: '🎭', name: 'Aha\'s Stage', desc: 'Crimson, gold and a laugh you can hear. The background is Aha\'s stage: a giant grinning mask tilts in the dark, confetti falls and "HA" floats up from everywhere.', theme: true },
    bloodIsFuel: { code: 'BLOOD-IS-FUEL', icon: '🩸', name: 'Blood Is Fuel', desc: 'An ULTRAKILL interface: black panels, blood red and warning yellow, white mono numbers. The background is Hell\'s red sky with blood rain, embers and style ranks slashing across. Switching it on types out a familiar line; a defeat flashes red.', theme: true },
    paths: { code: 'PATHSTRIDER', icon: '✦', name: 'Pathstrider', desc: 'The interface takes the colours of a Path — the one you walk, or one you pick here — with a background of turning Aeon circles in them. Elation changes once you own a certain Divine Protection.', theme: true },
    // Awakening codes (v1.104.0): they unlock a real feature that you then earn in play. The switch is the feature's look (a theme);
    // the feature itself keeps working with the switch off.
    player: { code: 'PLAYER', kind: 'awakening', icon: '⬛', name: 'The System', desc: 'The System chooses you: accept and you become a Player. A second level track with five stats you place yourself, Daily Quests (skip a day and the Penalty Zone opens), the Job Change trial and hidden quests that grant titles, all in the new ⬛ System tab. The switch turns the System\'s blue look on or off; your Player progress stays either way.', theme: true },
    // Minigame codes (v1.106.0): the code unlocks a minigame; the switch shows or hides its card. No stats change.
    ripAndTear: { code: 'RIP-AND-TEAR', icon: '💥', name: 'Demon Purge', desc: 'Unlocks Demon Purge, a chunky retro shooter in Raids & Quests › Events & Minigames: you are the slime, a goblin cave, an orc keep and a hell gate stand in the way. Three levels, a key and a boss; Predator\'s acid is your shotgun. The first clear of each level gives a reward box; clear all three for a bigger one. The switch shows or hides the card.' },
    bounce: { code: 'BOUNCE', icon: '💧', name: 'Slime Dash', desc: 'Unlocks Slime Dash, an endless runner in Raids & Quests › Events & Minigames: the slime bounces through your current realm. Space or ↑ to jump (hold for higher), ↓ to duck, E for Predator to eat small enemies for a burst of speed. It speeds up as you go and night falls every 700 m. Every 150 m gives a realm material (24 a day). It also opens by itself when your connection to the Multiverse drops. The switch shows or hides the card.' },
    // Challenge modes: they DO change the rules. Redeemed switched off; switching on asks first. Boss wins while on are counted.
    hardcore: { code: 'HARDCORE-SLIME', kind: 'challenge', icon: '🔥', name: 'Hardcore Slime', desc: 'Every enemy has +50% HP and +50% attack — zones, raids, dungeons, the Tower. In return: +25% Essence and +25% XP.' },
    noPredator: { code: 'NO-PREDATOR', kind: 'challenge', icon: '🚫', name: 'No Predator', desc: 'Predator sleeps: no absorbing — no skills from absorption, no Predator XP, no absorb counts (species that need absorptions wait). Great Sage gathers half the materials instead and analyses 50% faster.' },
    onePunch: { code: 'ONE-PUNCH', kind: 'challenge', icon: '👊', name: 'One Punch', desc: 'Skills are sealed: you cannot cast actives (passives, Stands\' passives and allies still work). Every 10th basic attack is a serious one: ×30 damage, ignores armour.' },
    noSage: { code: 'NO-SAGE', kind: 'challenge', icon: '🔇', name: 'No Sage', desc: 'Great Sage stays silent: no odds, no advice, no analysis readouts (enemy stats, HP numbers, affinities, the bestiary), and enemy wind-ups are never shown. Analysis still happens in silence. In return: +30% XP.' },
    glassSlime: { code: 'GLASS-SLIME', kind: 'challenge', icon: '🍷', name: 'Glass Slime', desc: '−75% max HP. In return: +50% damage.' },
    elinium: { code: 'ELINIUM', kind: 'challenge', icon: '🔮', name: 'Elinium Everywhere', desc: 'The Elinium Type 95 rule follows you to every realm and the Tower: every ability you cast costs 1% of your max HP, and abilities deal +30% damage (no extra inside Youjo Senki).' },
    beingXTrial: { code: 'BEING-X-TRIAL', kind: 'challenge', icon: '⚖', name: 'Being X\'s Trial', desc: 'Every fight outside the Tower gets a random Tower floor rule (Giant, Swift, Brutal, Iron Hide, Regenerating, Time Limit, Magic Seal, Glass Cannon or Fog), shown on the enemy card.' },
    mustDie: { code: 'ULTRAKILL-MUST-DIE', kind: 'challenge', icon: '💀', name: 'ULTRAKILL MUST DIE', desc: 'Only in ULTRAKILL\'s Hell (zones, raids, the Cyber Grind): enemies have double HP and attack, and their wind-ups are 30% shorter. In return: +50% Essence and XP there. Ultrakill bosses you beat with it on are counted.' },
    ironman: { code: 'IRONMAN', kind: 'challenge', icon: '⛓', name: 'Ironman', permadeath: true, desc: 'Permadeath. One defeat — anywhere: zones, raids, dungeons, the Tower, the Rift — and this save slot\'s game is deleted for good: levels, abilities, gear, achievements, everything. A new slime starts from nothing (your preferences and codes stay, Ironman stays on). Other save slots are not touched.' }
  };
  // Lore codes: phrases in CAPITALS hidden in item, ability, enemy and achievement texts. Redeeming one is permanent and earns
  // a secret achievement with a title (data/achievements.js `lore`). state.flags.lore = { id: true }.
  // Only a hash of each code is stored (`NC.hash`, cyrb53), so the codes cannot be read from the source; find them in the
  // texts. `host` = [data table, id, field] holding the phrase (a test checks a capitalised phrase there matches the hash).
  // The plain list is in the private project doc claude/lore-codes.md, not in the repo.
  MD.data.loreCodes = {
    thief: { hash: '1391d427330e7e', icon: '🩲', name: 'Stolen Goods', host: ['achievements', 'luckyThief', 'desc'] },
    veldora: { hash: 'ff13ff143f9fd', icon: '🐉', name: 'Proper Respect', host: ['abilities', 'stormBlessing', 'description'] },
    crimson: { hash: '1a2a9d004dec2b', icon: '🧣', name: 'A Friend at Last', host: ['enemies', 'crimsonDemon', 'desc'] },
    tomb: { hash: 'f8b2c95ca8fa', icon: '💀', name: 'Hail to the Supreme One', host: ['abilities', 'graspHeart', 'description'] },
    loop: { hash: '10588d3e7a17a9', icon: '❄', name: 'Maji Tenshi', host: ['abilities', 'witchBlessing', 'description'] },
    dio: { hash: '1321a567ffe119', icon: '⏱', name: 'It Was Me, DIO!', host: ['enemies', 'dio', 'desc'] },
    grail: { hash: '28f04f090ea7f', icon: '⚔', name: 'I Am the Bone of My Sword', host: ['items', 'grailShard', 'desc'] },
    scouter: { hash: 'd21dfec2fc843', icon: '📟', name: 'It\'s Over Nine Thousand!', host: ['equipment', 'scouter', 'desc'] },
    creamPuff: { hash: 'f7588ea55221d', icon: '💪', name: 'Mash\'s Note', host: ['items', 'creamPuff', 'desc'] },
    lotus: { hash: '69e62198b1797', icon: '💍', name: 'What Himmel Would Do', host: ['equipment', 'mirrorLotusRing', 'desc'] },
    gi: { hash: '1c57e423c1c4ca', icon: '🥋', name: 'Turtle School Homework', host: ['equipment', 'turtleGi', 'desc'] },
    staff: { hash: '14c544c0e24864', icon: '🪄', name: 'The Sacred Relic', host: ['equipment', 'aquaHeartia', 'desc'] },
    blindfold: { hash: '11f10ed9c229fb', icon: '🕶', name: 'The Honoured One', host: ['equipment', 'gojoBlindfold', 'desc'] },
    signet: { hash: '223e61c45705d', icon: '💍', name: 'An Honorary Shadow', host: ['equipment', 'seventhShadowRing', 'desc'] },
    orb: { hash: '19f7128fb44e54', icon: '🔮', name: 'Pray Harder', host: ['equipment', 'type95', 'desc'] },
    jelly: { hash: '18df8e619781ce', icon: '☕', name: 'Good Grief, Again', host: ['equipment', 'ultimateJelly', 'desc'] },
    puffBox: { hash: '17e8e442483adf', icon: '🧁', name: 'Is It?', host: ['equipment', 'creamPuffBox', 'desc'] },
    cracker: { hash: '1b429f92b156ac', icon: '🦌', name: 'The Song', host: ['items', 'deerCracker', 'desc'] },
    cord: { hash: '1b207bbcfaba9d', icon: '🐶', name: 'Good Boy', host: ['equipment', 'starterCord', 'desc'] },
    pot: { hash: '14080bc9ee6b9', icon: '🍲', name: 'Itadakimasu', host: ['equipment', 'adamantitePot', 'desc'] },
    manual: { hash: '1c269ea5063d91', icon: '🎭', name: 'The Manual', host: ['abilities', 'wabbajack', 'description'] }
  };
  /* UI themes: CSS variables set on <body> (ui.applySettings) and the background's palette and drawing (`bg`: 'wolf' | 'aha' |
     'split' (God Mode Elation: Silver Wolf on the left, Aha on the right) | 'circles'). RGB triples for the canvas. */
  const T = (bg, line, glyph, node, v) => ({ bg, line, glyph, node, vars: v });
  const V = (bg, bg2, p1, p2, p3, l1, l2, text, muted, dim, accent, deep, mana) => ({ '--bg': bg, '--bg-2': bg2, '--panel': p1, '--panel-2': p2, '--panel-3': p3, '--line': l1, '--line-2': l2, '--text': text, '--muted': muted, '--dim': dim, '--accent': accent, '--accent-deep': deep, '--mana': mana });
  MD.data.uiThemes = {
    silverWolf: T('wolf', '79, 230, 255', '180, 140, 255', '255, 90, 216', V('#0b0816', '#110c22', '#171230', '#1d1740', '#251d4f', '#3a2e6e', '#4c3d8c', '#eef0fa', '#bbb7da', '#a7a3cc', '#4fe6ff', '#2a8fb0', '#b48cff')),
    aha: T('aha', '255, 79, 123', '242, 201, 76', '255, 240, 245', V('#12060b', '#1a0910', '#221019', '#2a1420', '#351928', '#4d2236', '#662d47', '#fff2f5', '#dcb4c2', '#c9a0b1', '#ff4f7b', '#b0263b', '#ff8fc0')),
    destruction: T('circles', '255, 122, 69', '255, 178, 102', '255, 228, 200', V('#110806', '#180c08', '#21110c', '#2a1610', '#341b13', '#4d281b', '#663523', '#fbefe9', '#d6b6a8', '#c4a293', '#ff7a45', '#b0472a', '#ff9e7a')),
    erudition: T('circles', '89, 183, 255', '150, 214, 255', '225, 242, 255', V('#060a14', '#0a101e', '#0f1729', '#141d33', '#1a253f', '#26375a', '#324876', '#eaf3fd', '#adc2dc', '#99b0cd', '#59b7ff', '#2a6fb0', '#8fa8ff')),
    preservation: T('circles', '232, 179, 90', '255, 214, 140', '255, 240, 210', V('#100c05', '#171108', '#20180c', '#281e10', '#322615', '#4a3820', '#62492b', '#fbf4e8', '#d6c3a3', '#c5b090', '#e8b35a', '#a87a1f', '#f2cf8a')),
    hunt: T('circles', '63, 214, 160', '140, 240, 200', '220, 255, 240', V('#05100d', '#081713', '#0c201a', '#102820', '#153227', '#1f4a3a', '#29624d', '#e9fbf4', '#a6d6c3', '#90c5b0', '#3fd6a0', '#1f8f66', '#7fe8c6')),
    abundance: T('circles', '139, 227, 107', '242, 214, 122', '240, 255, 225', V('#08100a', '#0c170e', '#112013', '#162818', '#1c321f', '#2a4a2e', '#376240', '#f0fbea', '#b6d6aa', '#a2c596', '#8be36b', '#4c9a35', '#c9e88a')),
    harmony: T('circles', '255, 207, 110', '255, 158, 209', '255, 245, 230', V('#120a10', '#190e16', '#22131e', '#2a1826', '#341e2f', '#4c2c44', '#653a5a', '#fff3f8', '#dbbccb', '#c9a8b9', '#ffcf6e', '#c98a2a', '#ff9ed1')),
    nihility: T('circles', '164, 107, 255', '120, 90, 190', '210, 190, 255', V('#07050e', '#0b0815', '#110c1f', '#160f28', '#1c1433', '#2b1f4d', '#3a2a66', '#efeafb', '#b4a9d4', '#a297c6', '#a46bff', '#5b34b0', '#d28cff')),
    remembrance: T('circles', '169, 216, 255', '214, 196, 255', '245, 250, 255', V('#070b12', '#0b111b', '#101826', '#151f30', '#1b273c', '#283a57', '#354d72', '#f1f6fd', '#b5c4d8', '#a1b2c9', '#a9d8ff', '#4f86b8', '#c9b8ff')),
    elation: T('circles', '255, 92, 138', '255, 196, 110', '255, 235, 242', V('#12060a', '#1a0a10', '#231018', '#2b1520', '#361a28', '#4e2538', '#67304a', '#fff1f5', '#ddb3c1', '#ca9fb0', '#ff5c8a', '#b0263b', '#ffc46e')),
    bloodIsFuel: T('hell', '214, 28, 44', '255, 214, 0', '255, 255, 255', V('#070505', '#0c0808', '#120c0c', '#181010', '#201414', '#3a1416', '#5a1a1e', '#f4f1f1', '#c9b6b6', '#a89494', '#e8202e', '#8e0d16', '#ffd600')),
    system: T('system', '64, 156, 255', '120, 200, 255', '200, 230, 255', V('#040814', '#060c1c', '#0a1428', '#0d1a33', '#11213f', '#1b3566', '#24468a', '#e8f2ff', '#a9c3e6', '#8ea9cf', '#3d9bff', '#1f5fb8', '#6fc3ff')),
    // Elation once Silver Wolf LV.999 is yours: her cyan and violet meet Aha's crimson
    elation999: T('split', '79, 230, 255', '255, 79, 123', '242, 201, 76', V('#0d0712', '#140b1c', '#1c1128', '#231532', '#2c1a3e', '#43285c', '#58357a', '#f5f0fb', '#c4b6d6', '#b0a2c6', '#4fe6ff', '#b0263b', '#ff4f7b'))
  };
  MD.data.challengeConfig = { hardcore: { stats: 1.5, essencePct: 0.25, xpPct: 0.25 }, noPredator: { materials: 0.5, analysisPct: 0.5 }, onePunch: { every: 10, mult: 30 },
    noSage: { xpPct: 0.3 }, glassSlime: { hp: 0.25, dmgPct: 0.5 }, elinium: { abilityDmgPct: 0.3, hpCost: 0.01 }, ironman: { streak: 25 } };

  const GRIEF = ['Good grief.', 'That went exactly as planned. Unfortunately.', 'Nobody saw that. Good.', 'I could have done that faster. I chose not to.',
    'Another one. My coffee jelly is getting warm.', 'If anyone asks, it tripped.', 'This is what a normal day looks like. Apparently.', 'Hm. Average. Perfectly average.'];
  // NOTICE: Great Sage's log lines get its voice from the novels
  const baseLog = MD.log;
  MD.log = function (text, type) { if (type === 'sage' && MD.codes && MD.codes.on('notice')) text = MD.codes.noticeText(text); return baseLog(text, type); };
  const BX_DIE = ['Pray to me, and perhaps the next body will be sturdier.', 'Ah. Was that faith, or simply a lack of it?', 'Another failure. I can wait. I am very patient.',
    'You could have prayed. You chose to die. Interesting.', 'Every defeat brings you closer to me.', 'Did that hurt? Faith heals, you know.'];
  const BX_WIN = ['…That was not part of my plan.', 'Hmph. A miracle — and not even one of mine.', 'Do not let it go to your head, little slime.',
    'You won without praying. How… irritating.', 'I will remember this.', 'Enjoy it. The next trial is already prepared.'];
  const NOTICE = { done: '«Confirmed.»', learn: '«Understood.»', q: '«Answer.»', other: '«Notice.»' };
  const SHION = [['still moving', 'It is still moving. It seems proud of you.'], ['faintly glowing', 'It glows faintly. Great Sage declines to analyse it.'],
    ['humming', 'It hums a little tune. Benimaru has left the room.'], ['purple', 'It is purple. None of the ingredients were purple.'],
    ['surprisingly crunchy', 'It is surprisingly crunchy. It should not be crunchy.'], ['looking back at you', 'It is looking back at you.']];
  const NC = MD.codes = {
    lastBoom: 0,
    redeem(raw) {
      const c = norm(raw), id = Object.keys(MD.data.codes).find(k => MD.data.codes[k].code === c);
      if (!id) return NC.redeemLore(c);
      const se = MD.state.settings; if (!se.codes || typeof se.codes !== 'object') se.codes = {};
      se.codes[id] = !NC.isChallenge(id); if (se.codes[id]) NC.soloTheme(id); if (id === 'atomic') MD.state.flags.atomicArmed = true; // challenges start switched off
      MD.log(MD.data.codes[id].icon + ' Code accepted: ' + MD.data.codes[id].name + '.', 'level');
      MD.bus.emit('codes:changed', { id });
      return id;
    },
    /** Lore codes: returns 'lore:<id>' (new) or 'lore-again:<id>' (already found), null when it is not one. */
    redeemLore(c) {
      const h = NC.hash(c), id = Object.keys(MD.data.loreCodes).find(k => MD.data.loreCodes[k].hash === h); if (!id) return null;
      const fl = MD.state.flags; if (!fl.lore || typeof fl.lore !== 'object') fl.lore = {};
      if (fl.lore[id]) return 'lore-again:' + id;
      fl.lore[id] = true;
      MD.log(MD.data.loreCodes[id].icon + ' Lore secret found: ' + MD.data.loreCodes[id].name + '.', 'level');
      MD.bus.emit('codes:lore', { id }); if (MD.achievements && MD.achievements.check) MD.achievements.check(false);
      return 'lore:' + id;
    },
    /** cyrb53: a fast 53-bit string hash (not cryptographic; enough to keep the codes out of plain sight). */
    hash(s, seed = 0x5ea9e) {
      let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
      for (let i = 0; i < s.length; i++) { const ch = s.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
    },
    /** Capitalised phrases in a text, normalised like typed codes (the candidates for a lore code). */
    capsPhrases(text) { return (String(text || '').match(/\b[A-Z0-9]{2,}(?:[ -][A-Z0-9]{2,})*\b/g) || []).map(norm); },
    loreFound(id) { const l = MD.state && MD.state.flags && MD.state.flags.lore; return !!(l && l[id]); },
    loreCount() { return Object.keys(MD.data.loreCodes).filter(NC.loreFound).length; },
    redeemed(id) { return !!(MD.state && MD.state.settings.codes && id in MD.state.settings.codes); },
    on(id) { return !!(MD.state && MD.state.settings.codes && MD.state.settings.codes[id]); },
    toggle(id) { if (!NC.redeemed(id)) return; const c = MD.state.settings.codes; c[id] = !c[id]; if (c[id]) NC.soloTheme(id); if (id === 'atomic' && c[id]) MD.state.flags.atomicArmed = true; if (MD.data.codes[id].kind === 'challenge') { MD.stats.invalidate(); MD.log(MD.data.codes[id].icon + ' Challenge ' + (c[id] ? 'on' : 'off') + ': ' + MD.data.codes[id].name + '.', c[id] ? 'warn' : 'info'); } MD.bus.emit('codes:changed', { id }); },
    count() { return Object.keys(MD.data.codes).filter(NC.redeemed).length; },
    /** Themes are exclusive: switching one on switches the others off. */
    soloTheme(id) { if (!MD.data.codes[id].theme) return; const c = MD.state.settings.codes; for (const k in c) if (k !== id && MD.data.codes[k] && MD.data.codes[k].theme) c[k] = false; },
    /** PATHSTRIDER: the chosen Path ('follow' = the one you walk; Destruction when you walk none); Elation turns into elation999 with God Mode. */
    pathTheme() {
      const P = MD.data.starrailConfig.paths, pick = MD.state.settings.pathTheme;
      let p = pick && P[pick] ? pick : (MD.starrail.path() || 'destruction');
      return p === 'elation' && MD.starrail.godMode() ? 'elation999' : p;
    },
    /** The UI theme in use (a key of MD.data.uiThemes), or null. */
    uiTheme() { if (!MD.state) return null; return NC.on('silverWolf') ? 'silverWolf' : NC.on('aha') ? 'aha' : NC.on('bloodIsFuel') ? 'bloodIsFuel' : NC.on('player') ? 'system' : NC.on('paths') ? NC.pathTheme() : null; },
    isChallenge(id) { return MD.data.codes[id] && MD.data.codes[id].kind === 'challenge'; },
    challenges() { return Object.keys(MD.data.codes).filter(id => NC.isChallenge(id) && NC.on(id)); },
    /** Challenge stat changes (stats.js). */
    mods() { const out = {}, K = MD.data.challengeConfig, add = (k, v) => { out[k] = (out[k] || 0) + v; }; if (!MD.state) return out;
      if (NC.on('hardcore')) { add('essencePct', K.hardcore.essencePct); add('xpPct', K.hardcore.xpPct); }
      if (NC.on('noPredator')) add('analysisPct', K.noPredator.analysisPct);
      if (NC.on('noSage')) add('xpPct', K.noSage.xpPct);
      if (NC.on('glassSlime')) add('dmgPct', K.glassSlime.dmgPct); // the HP cut is multiplicative (stats.js)
      if (NC.on('elinium') && !NC.eliniumRealm()) add('abilityDmgPct', K.elinium.abilityDmgPct);
      const tr = NC.trial(); if (tr === 'sealed') add('abilityDmgPct', -0.5); else if (tr === 'glass') add('dmgPct', 0.5); // Being X's trial: player-side rules
      return out; },
    /** Youjo Senki's own rule is active (then ELINIUM adds nothing). */
    eliniumRealm() { return MD.realms.has('elinium') && !MD.tower.active(); },
    /** Every cast costs HP (Youjo Senki, or ELINIUM). */
    castCostsHp() { return NC.eliniumRealm() || NC.on('elinium'); },
    glassHp() { return NC.on('glassSlime') ? MD.data.challengeConfig.glassSlime.hp : 1; },
    silent() { return NC.on('noSage'); },
    /** BEING-X-TRIAL: the current fight's rule id, if any. */
    trial() { const f = MD.combat && MD.combat.rt.fight; return f && f.enemy && f.enemy.trial || null; },
    /** Called by combat.spawn for fights outside the Tower. */
    onSpawn(en) {
      if (!NC.on('beingXTrial') || MD.tower.active()) return;
      const ids = Object.keys(MD.data.towerRules), id = ids[Math.floor(Math.random() * ids.length)];
      en.trial = id; MD.tower.applyRules(en, [id]); MD.stats.invalidate();
      MD.combat.log('⚖ Being X\'s trial: ' + MD.data.towerRules[id].icon + ' ' + MD.data.towerRules[id].name + ' — ' + MD.data.towerRules[id].text(1) + '.', 'boss');
    },
    enemyMult() { return NC.on('hardcore') ? MD.data.challengeConfig.hardcore.stats : 1; },
    /** NO-PREDATOR: Great Sage gathers half the materials instead of absorbing. Returns true when it handled the kill. */
    gatherInstead(enemyId, n) {
      if (!NC.on('noPredator')) return false; const e = MD.data.enemies[enemyId]; if (!e || !e.absorb || !e.absorb.items) return true;
      const s = MD.stats.get(), k = MD.data.challengeConfig.noPredator.materials;
      for (const id in e.absorb.items) { const [lo, hi] = e.absorb.items[id]; const avg = (lo + hi) / 2 * k * (1 + s.materialPct) * (n || 1); const got = Math.floor(avg) + (Math.random() < avg % 1 ? 1 : 0); if (got > 0) MD.resources.addItem(id, got); }
      return true; },
    /** ONE-PUNCH: actives are sealed; every Nth basic hit is serious. */
    sealed() { return NC.on('onePunch'); },
    seriousBasic() { if (!NC.on('onePunch')) return 1; const rt = MD.combat.rt; rt.punches = (rt.punches || 0) + 1; return rt.punches % MD.data.challengeConfig.onePunch.every === 0 ? MD.data.challengeConfig.onePunch.mult : 1; },

    // ---- effects (called from combat / ui) ----
    onCrit() {
      if (!NC.on('explosion')) return; const now = Date.now(); if (now - NC.lastBoom < 4000) return; NC.lastBoom = now;
      MD.combat.log('💥 EXPLOSION!', 'crit'); if (MD.background && MD.background.flash) MD.background.flash('warn');
    },
    onVictory(en) {
      const boss = en.boss || en.def.boss;
      if (boss && NC.challenges().length) { const c = MD.state.challenge || (MD.state.challenge = { bosses: {}, raids: {} }); if (!c.streak) c.streak = {};
        for (const id of NC.challenges()) { if (id === 'mustDie' && !MD.ultrakill.inRealm()) continue; c.bosses[id] = (c.bosses[id] || 0) + 1; if (en.def.raid) c.raids[id] = (c.raids[id] || 0) + 1; if (id === 'ironman') { c.streak.ironman = (c.streak.ironman || 0) + 1; c.best = c.best || {}; c.best.ironman = Math.max(c.best.ironman || 0, c.streak.ironman); } } }
      if (boss && NC.on('beingX')) MD.combat.log('✝ Being X: "' + BX_WIN[Math.floor(Math.random() * BX_WIN.length)] + '"', 'info');
      if (NC.on('goodGrief') && Math.random() < 0.15) MD.combat.log('😑 ' + GRIEF[Math.floor(Math.random() * GRIEF.length)], 'info');
      if (NC.on('atomic') && MD.state.flags.atomicArmed && (en.boss || en.def.boss)) {
        MD.state.flags.atomicArmed = false;
        MD.bus.emit('codes:atomic', { name: en.name });
      }
    },
    icon(def) { return NC.on('nokotan') ? '🦌' : def.icon; },
    soldierName() { const n = MD.shadows.soldiers(); return NC.on('arise') && n > 0 ? '🌑 "Shadow #' + (1 + Math.floor(Math.random() * n)) + ', reporting!" — your soldiers (' + n + ') strike' : null; },
    namedFlourish(n) { return NC.on('arise') ? n.icon + ' ' + n.name + ' bows to you, then strikes' : null; },
    nerd(en) {
      if (!NC.on('statsNerd') || NC.silent()) return null; const f = MD.combat.rt.fight; if (!f) return null;
      if (!en._est || en._estAt + 5 < f.elapsed) { en._est = MD.combat.estimate(en.def, f.zoneMult); en._estAt = f.elapsed; }
      const o = en._est, t = x => isFinite(x) ? x.toFixed(1) + 's' : '∞';
      return '⚙ TTK ' + t(o.ttk) + ' · TTD ' + t(o.tte) + ' · odds ×' + (isFinite(o.tte / o.ttk) ? (o.tte / o.ttk).toFixed(2) : '∞');
    },

    /** Every loop tick: IRONMAN's pending end of a life. */
    tick() {
      const st = MD.state; if (!st || !st.flags.ironmanDeath) return;
      if (MD.raids.active() || MD.dungeons.active() || MD.tower.active() || MD.grailWar.active() || MD.simrun.active()) return; // their failure handling finishes first
      st.flags.ironmanDeath = false;
      if (!NC.on('ironman')) return;
      NC.permadeath();
    },
    /** IRONMAN: the game in this save slot (and its backup) is deleted; preferences and codes carry over to the new slime. */
    permadeath() {
      const st = MD.state, c = st.challenge || {}, fallen = { name: st.player.name, level: st.player.level, playtime: st.meta.playtime, streak: (c.best && c.best.ironman) || 0,
        kills: st.stats.kills, realm: (MD.data.realms[st.realm.current] || {}).name, reincarnations: st.prestige.count, slot: MD.saveManager.active() };
      const keep = MD.deepClone(st.settings);
      MD.saveManager.reset();                       // deletes the slot's save and backup, starts a new game
      MD.state.settings = keep; MD.state.player.name = fallen.name;
      MD.log('⛓ Ironman: ' + fallen.name + ' fell at level ' + fallen.level + '. Nothing remains. A new slime awakens in the sealed cave.', 'warn');
      MD.bus.emit('state:loaded', { source: 'permadeath' }); MD.saveManager.save();
      MD.bus.emit('codes:ironman', fallen);
    },
    onDefeat() {
      if (NC.on('beingX')) MD.combat.log('✝ Being X: "' + BX_DIE[Math.floor(Math.random() * BX_DIE.length)] + '"', 'info');
      if (NC.on('ironman')) { MD.state.flags.ironmanDeath = true; MD.saveManager.save(); } // saved at once: closing the tab does not undo it
    },
    /** NOTICE: Great Sage's voice for a log line. */
    noticeText(text) {
      const t = String(text);
      const k = /complete|finished|done|ready|reached|acquired|unlocked/i.test(t) ? 'done' : /analys|learn|copied|decod|record/i.test(t) ? 'learn' : /\?|odds|projected|advice|recommend/i.test(t) ? 'q' : 'other';
      return NOTICE[k] + ' ' + t;
    },
    /** SHION-COOKING: a dish name gets what it deserves. Returns { name, note }. */
    shion(name) { if (!NC.on('shionCooking')) return { name, note: '' }; const s = SHION[Math.floor(Math.random() * SHION.length)]; return { name: name + ' (' + s[0] + ')', note: s[1] }; },
    // ---- DPS meter: damage by source over the last WINDOW seconds of game time ----
    WINDOW: 15, meter: [],
    meterAdd(source, label, dmg) {
      if (!(dmg > 0) || !NC.on('dpsMeter') || !MD.state) return;
      const key = label || (source === 'basic' ? 'Basic attacks' : source === 'ally' ? 'Allies' : !source ? 'Damage over time' : (MD.data.abilities[source] ? MD.abilities.displayName(source) : source));
      const t = MD.state.meta.playtime, m = NC.meter; m.push({ t, key, dmg });
      while (m.length && m[0].t < t - NC.WINDOW) m.shift();
      if (m.length > 4000) m.splice(0, m.length - 4000);
    },
    dpsRows() {
      if (!MD.state) return { total: 0, rows: [] };
      const t = MD.state.meta.playtime, m = NC.meter.filter(x => x.t >= t - NC.WINDOW), by = {};
      const span = Math.max(1, Math.min(NC.WINDOW, m.length ? t - m[0].t : 1));
      for (const x of m) by[x.key] = (by[x.key] || 0) + x.dmg;
      const rows = Object.keys(by).map(k => ({ key: k, dps: by[k] / span })).sort((a, b) => b.dps - a.dps);
      return { total: rows.reduce((a, r) => a + r.dps, 0), rows };
    },

    // ---- speedrun splits (always recorded) ----
    splitDefs() {
      const D = MD.data, st = MD.state, out = [];
      for (const r of D.realmOrder) out.push({ key: 'realm:' + r, text: 'Reached ' + D.realms[r].name, done: !!st.realm.unlocked[r], secret: !!D.realms[r].secret });
      for (const id in D.raids) out.push({ key: 'raid:' + id, text: 'Cleared ' + D.raids[id].name, done: !!st.raids.cleared[id] });
      for (let i = 1; i <= Math.max(st.prestige.count, 0); i++) out.push({ key: 'reincarnation:' + i, text: 'Reincarnation ' + i, done: true });
      for (let i = 1; i <= ((st.dragon && st.dragon.count) || 0); i++) out.push({ key: 'ascension:' + i, text: '🐉 Ascension ' + i, done: true });
      return out;
    },
    tickSplits() {
      const st = MD.state; if (!st) return;
      const first = !st.splits || typeof st.splits !== 'object'; if (first) st.splits = {};
      for (const s of NC.splitDefs()) if (s.done && !(s.key in st.splits)) st.splits[s.key] = first && s.key !== 'realm:jura' ? 0 : Math.floor(st.meta.playtime);
    },
    splits() { const st = MD.state; return NC.splitDefs().filter(s => st.splits && s.key in st.splits).map(s => Object.assign({ t: st.splits[s.key] }, s)).sort((a, b) => a.t - b.t); }
  };
  /* Combat rules (MD.combat.rule); the wiki loads this file for the code list, without combat */
  if (MD.combat) { const C = MD.combat;
    C.rule('hit.basic', 300, 'codes.onePunch', h => { const sp = MD.codes.seriousBasic(); if (sp > 1) { h.mult *= sp; h.opts.pierce = 1; h.opts.name = '👊 Serious punch! You hit'; } });
    C.rule('hit.crit', 100, 'codes.crit', () => MD.codes.onCrit());
    C.rule('cast.sealed', 100, 'codes.onePunch', () => !!MD.codes.sealed()); // ONE-PUNCH: skills are sealed
    C.rule('cast.start', 100, 'codes.mentalPollution', () => { if (MD.codes.castCostsHp()) { const p = MD.state.player; p.hp = Math.max(1, p.hp - MD.stats.get().maxHp * 0.01); } }); // Youjo Senki (or ELINIUM)
    C.rule('spawn.mult', 100, 'codes.hardcore', c => { c.mult *= MD.codes.enemyMult(); }); // HARDCORE-SLIME
    C.rule('spawn.start', 600, 'codes', c => MD.codes.onSpawn(c.en)); // BEING-X-TRIAL
    C.rule('charge.visible', 100, 'codes.noSage', c => { if (MD.codes.silent()) { c.v = false; return true; } }); // NO-SAGE: nobody warns you
    C.rule('deal.after', 100, 'codes.dpsMeter', c => MD.codes.meterAdd(c.source, c.meter, c.dmg)); // DPS-METER
    C.rule('victory.kill', 1000, 'codes', v => MD.codes.onVictory(v.en));
    C.rule('defeat.start', 100, 'codes', () => MD.codes.onDefeat()); // BEING-X, IRONMAN
  }
})(window.MD);

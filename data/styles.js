/* data/styles.js — one feature per interface style (pure data, v1.105.0). Logic: scripts/styles.js (MD.styles).
   Great Sage → Raphael → Ciel (the default look): the Analysis Report. RETRO: the Command Line. SILVER-WOLF: Exploit.
   AHA: Aha's Masquerade. BLOOD-IS-FUEL: the Results Screen. (PLAYER's feature is the System: data/system.js.) */
(function (MD) {
  'use strict';

  MD.data.styleConfig = {
    exploit: { len: 4, choices: 6, secs: 10, dur: 20, aff: 1.5, glyphs: ['⌘', '◆', '▲', '●', '■', '✚', '✱', '◐', '⬢', '☰'] },
    mask: { every: 600, offer: 120, choices: 3 },   // seconds of play between offers; how long an offer stays
    // Results Screen: three parts worth 0–3 each, ranks by the sum
    rank: { fast: [2, 4, 8], hurt: [0, 0.1, 0.3], skills: [1, 2, 3], names: [[0, 'D'], [3, 'C'], [5, 'B'], [6, 'A'], [7, 'S'], [9, 'P']] }
  };

  /* Aha's masks: `mods` for `secs` seconds of play (a boon), or a harmless `joke`. Every offer has at least one joke. */
  MD.data.ahaMasks = {
    greed: { name: 'Mask of Greed', icon: '💰', secs: 60, mods: { essencePct: 0.5 }, text: '+50% Essence for a minute.' },
    wisdom: { name: 'Mask of Wisdom', icon: '📖', secs: 60, mods: { xpPct: 0.5 }, text: '+50% XP for a minute.' },
    fury: { name: 'Mask of Fury', icon: '😤', secs: 60, mods: { crit: 0.1 }, text: '+10% crit chance for a minute.' },
    fortune: { name: 'Mask of Fortune', icon: '🍀', secs: 60, mods: { luck: 50 }, text: '+50 luck for a minute.' },
    tiny: { name: 'Mask of Perspective', icon: '🔍', secs: 120, joke: 'tiny', text: 'Every enemy looks tiny for two minutes. They are not.' },
    ha: { name: 'Mask of Laughter', icon: '😂', secs: 120, joke: 'ha', text: 'For two minutes, every victory is announced with laughter.' },
    rhyme: { name: 'Mask of the Bard', icon: '🎻', secs: 120, joke: 'rhyme', text: 'For two minutes, your victories rhyme.' },
    nothing: { name: 'Mask of Nothing', icon: '😶', secs: 1, joke: 'nothing', text: 'It does nothing. Aha thinks this is the funniest one.' }
  };
  MD.data.ahaLines = {
    ha: ['HA!', 'HAHAHA!', 'Ha ha ha!', 'HA HA!', '哈哈哈!'],
    rhyme: ['Down it goes, as the story goes.', 'One more falls; Elation calls.', 'It fought with zeal, now it is a meal.', 'A blow, a bow, and it is gone now.', 'The mask is grinning; you keep winning.']
  };
})(window.MD);

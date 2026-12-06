/* notify.js — optional desktop notifications (Settings → Preferences) for long timers that finish while the game's tab is
   hidden: research and technology projects, a litter of pups, caravans arriving, Cabbage Season, achievements, corps returning, the Founder's Festival, allies waking from the evolution sleep.
   Uses the browser's Notification API (needs permission; not available from a file:// page in most browsers).
   Several events within a few seconds become one notification. settings.notify = true|false. */
(function (MD) {
  'use strict';
  let queue = [], timer = null;
  const NT = MD.notify = {
    supported() { return typeof window !== 'undefined' && 'Notification' in window; },
    permission() { return NT.supported() ? Notification.permission : 'unsupported'; },
    on() { return !!(MD.state && MD.state.settings.notify) && NT.permission() === 'granted'; },
    /** Ask for permission (needs a click). Resolves to the permission. */
    request() { if (!NT.supported()) return Promise.resolve('unsupported'); try { return Promise.resolve(Notification.requestPermission()).then(p => p || Notification.permission); } catch (e) { return Promise.resolve(Notification.permission); } },
    push(text) {
      if (!NT.on() || (typeof document !== 'undefined' && document.visibilityState === 'visible')) return false;
      queue.push(text); if (!timer) timer = setTimeout(NT.flush, 4000); return true;
    },
    flush() {
      timer = null; if (!queue.length) return;
      const body = queue.length === 1 ? queue[0] : queue.slice(0, 4).join('\n') + (queue.length > 4 ? '\n…and ' + (queue.length - 4) + ' more' : ''); queue = [];
      try { const n = new Notification('Multiverse Devourer', { body, tag: 'md-timers', renotify: true }); n.onclick = () => { try { window.focus(); n.close(); } catch (e) { /* ignore */ } }; } catch (e) { /* not allowed here */ }
    },
    test() { if (!NT.supported() || NT.permission() !== 'granted') return false; try { new Notification('Multiverse Devourer', { body: 'Notifications work. Great Sage will tell you when long timers finish.' }); return true; } catch (e) { return false; } }
  };
  const B = MD.bus;
  B.on('research:done', p => NT.push('🔬 Research complete: ' + (MD.data.research[p.id] ? MD.data.research[p.id].name : p.id)));
  B.on('tech:done', p => NT.push('⚙ Technology complete: ' + (MD.data.techNodes[p.id] ? MD.data.techNodes[p.id].name : p.id)));
  B.on('pups:born', p => NT.push('🐺 A litter has arrived' + (p && p.born ? ': ' + p.born.length + ' pup' + (p.born.length === 1 ? '' : 's') : '') + '.'));
  B.on('caravans:changed', p => { if (p && p.done) NT.push('🐪 ' + p.done + ' caravan' + (p.done === 1 ? ' has' : 's have') + ' arrived.'); });
  B.on('cabbage:season', () => NT.push('🥬 Cabbage Season has begun in KonoSuba!'));
  B.on('army:changed', p => { if (p && p.done) NT.push('⚔ ' + p.done + ' corps ' + (p.done === 1 ? 'has' : 'have') + ' returned to Tempest.'); });
  B.on('tourism:festival', () => NT.push('🎆 The Founder\'s Festival has begun — the Martial Arts Tournament is open!'));
  B.on('tempest:woke', p => NT.push('🌅 ' + (p && p.names ? p.names : 'Your allies') + ' woke from the evolution sleep.'));
  B.on('achievement:earned', p => p && !p.quiet && NT.push('🏆 Achievement: ' + (p && MD.data.achievements[p.id] ? MD.data.achievements[p.id].name : 'earned')));
})(window.MD);

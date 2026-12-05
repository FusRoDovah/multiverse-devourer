/* main.js — boot sequence. Load save → apply offline progress → start UI and the single loop. */
(function (MD) {
  'use strict';

  function boot() {
    const res = MD.saveManager.load();
    MD.combat.reset();
    MD.bus.emit('state:loaded', { source: res.source });
    MD.raids.recoverInterrupted();
    MD.guild.wire();
    MD.realms.checkUnlocks();
    MD.equipment.discoverRecipes();
    MD.evolution.claimAll(); // retroactive Evolution Points for milestones already reached (v1 saves)
    MD.achievements.check(true); // retroactive achievements, quietly
    MD.ui.init();
    MD.background.init();

    if (res.source !== 'new') {
      const el = MD.offline.elapsedSinceSave(Date.now());
      if (el.problem && el.problem !== 'missing timestamp') MD.log(el.problem, 'warn');
      else if (el.seconds > 0) {
        const sum = MD.offline.apply(el.seconds);
        if (sum && sum.seconds >= 60) MD.ui.showOfflineSummary(sum);
      }
    } else {
      MD.log('You awaken in a dark cave… as a slime. Two voices stir within you: Predator and Great Sage.', 'sage');
      MD.ui.modal({
        title: 'Reincarnated as a slime',
        html: '<p>You have no eyes, no mouth and no idea where you are. You do have two unique skills.</p>' +
          '<p><b>Predator</b> absorbs what you defeat. Absorb a creature enough times and its abilities become yours.</p>' +
          '<p><b>Great Sage</b> analyses every enemy, tells you what it learns, and researches upgrades — including automation.</p>' +
          '<p>Combat runs on its own. Cast abilities with the slot buttons or keys 1–3, and use <b>Focus Analysis</b> (F) to study enemies faster. Progress continues while you are away.</p>' +
          '<p class="dim" style="font-size:12px">' + MD.esc(MD.data.disclaimer) + '</p>',
        buttons: [{ label: 'Begin', cls: 'primary' }]
      });
    }
    if (res.warning) MD.ui.modal({ title: 'Save recovery', html: '<p>' + MD.esc(res.warning) + '</p>' });

    MD.saveManager.save();
    MD.loop.start();
    MD.ui.setTab('combat');

    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') MD.saveManager.save(); });
    window.addEventListener('pagehide', () => MD.saveManager.save());
    window.addEventListener('beforeunload', () => MD.saveManager.save());
  }

  try { boot(); }
  catch (e) {
    console.error(e);
    MD.loop && MD.loop.stop();
    const main = document.getElementById('main');
    if (main) main.innerHTML = '<div class="card" style="max-width:640px;margin:24px auto"><h2>Something went wrong while starting</h2>' +
      '<p class="muted">' + MD.esc(String(e && e.message || e)) + '</p>' +
      '<p class="muted">Your save has not been deleted. You can copy the raw save below for safekeeping, then reset' + (MD.saveManager.active() > 1 ? ', or go back to save slot 1' : '') + '.</p>' +
      '<textarea readonly style="width:100%;min-height:120px;background:#0f0f1c;color:#ccc;border:1px solid #333;border-radius:8px;padding:8px">' + MD.esc((function () { try { return localStorage.getItem(MD.saveManager.keyOf(MD.saveManager.active())) || ''; } catch (x) { return ''; } })()) + '</textarea>' +
      '<p><button class="btn danger" id="fatal-reset">Reset and start a new game</button>' + (MD.saveManager.active() > 1 ? ' <button class="btn" id="fatal-slot1">Switch to save slot 1</button>' : '') + '</p></div>';
    const b1 = document.getElementById('fatal-slot1');
    if (b1) b1.onclick = () => { try { localStorage.setItem('md_slot', '1'); } catch (x) { /* ignore */ } location.reload(); };
    const b = document.getElementById('fatal-reset');
    if (b) b.onclick = () => { if (confirm('Delete the save and start over?')) { try { const n = MD.saveManager.active(); localStorage.removeItem(MD.saveManager.keyOf(n)); localStorage.removeItem(MD.saveManager.backupOf(n)); } catch (x) { /* ignore */ } location.reload(); } };
  }
})(window.MD);

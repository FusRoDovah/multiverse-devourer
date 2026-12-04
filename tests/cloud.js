/* tests/cloud.js — Google Drive cloud save, end to end in a real browser with Google mocked.
   The game is served at its GitHub Pages address (request interception, no server); Google sign-in and the Drive API are
   replaced by an in-memory fake. Usage: node tests/cloud.js */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), BASE = 'https://fusrodovah.github.io/multiverse-devourer/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const drive = { files: {}, seq: 0, calls: [] }; // fake Drive app-data folder
  await p.route('**/*', async r => {
    const req = r.request(), u = new URL(req.url());
    if (req.url().startsWith(BASE)) {
      const f = decodeURIComponent(u.pathname.replace('/multiverse-devourer/', '')) || 'index.html', fp = path.join(ROOT, f);
      if (!fs.existsSync(fp)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: TYPES[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
    }
    if (u.host === 'accounts.google.com') return r.fulfill({ status: 200, contentType: 'text/javascript', body:
      'window.google={accounts:{oauth2:{initTokenClient:function(c){return{requestAccessToken:function(){setTimeout(function(){c.callback({access_token:"tok123",expires_in:3600});},10);}};},revoke:function(t,cb){window.__revoked=t;cb&&cb();}}}};' });
    if (u.host === 'www.googleapis.com') {
      drive.calls.push(req.method() + ' ' + u.pathname);
      if ((req.headers().authorization || '') !== 'Bearer tok123') return r.fulfill({ status: 401, body: 'no' });
      if (u.pathname === '/drive/v3/about') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { emailAddress: 'slime@example.com' } }) });
      if (u.pathname === '/drive/v3/files' && req.method() === 'GET') {
        const ok2 = u.searchParams.get('spaces') === 'appDataFolder';
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ files: ok2 ? Object.values(drive.files).map(f => ({ id: f.id, modifiedTime: 'x' })) : [] }) });
      }
      const body = req.postData() || '', content = (body.split('\r\n\r\n')[2] || '').replace(/\r\n--mdsave--$/, '');
      if (u.pathname === '/upload/drive/v3/files' && req.method() === 'POST') { const meta = JSON.parse(body.split('\r\n\r\n')[1].split('\r\n--mdsave')[0]); const id = 'f' + (++drive.seq); drive.files[id] = { id, meta, content }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id }) }); }
      const m = u.pathname.match(/^\/upload\/drive\/v3\/files\/(\w+)$/); if (m && req.method() === 'PATCH') { drive.files[m[1]].content = content; return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); }
      const g = u.pathname.match(/^\/drive\/v3\/files\/(\w+)$/); if (g && u.searchParams.get('alt') === 'media') return r.fulfill({ status: 200, contentType: 'application/json', body: drive.files[g[1]].content });
      return r.fulfill({ status: 404, body: '' });
    }
    return r.abort();
  });
  await p.goto(BASE); await p.waitForTimeout(1000);
  await p.evaluate(() => { const m = document.querySelector('.modal footer .btn'); if (m) m.click(); });
  ok(await p.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); MD.ui.render(); return !/Google Drive/.test(document.querySelector('.panel.active').textContent) && !MD.cloud.available(); }), 'cloud save is hidden unless Experimental features are on');
  await p.evaluate(() => { MD.admin.unlockLab('GREAT-SAGE-LAB'); });

  // Not configured: an honest message, no connect button
  await p.evaluate(() => { MD.cloud._clientId = ''; MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /not set up yet/.test(document.querySelector('.panel.active').textContent) && !document.querySelector('[data-action="cloudConnect"]')), 'without a client ID the card says cloud saving is not set up');
  await p.evaluate(() => { MD.cloud._clientId = 'test-client.apps.googleusercontent.com'; MD.ui.markDirty('*'); }); await p.waitForTimeout(300);
  await p.click('[data-action="cloudConnect"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => MD.cloud.connected() && MD.state.settings.cloud.email === 'slime@example.com' && /slime@example\.com/.test(document.querySelector('.panel.active').textContent)), 'connect via UI: signed in, account shown');
  await p.evaluate(() => { MD.state.player.level = 42; MD.state.resources.essence = 12345; });
  await p.click('[data-action="cloudSave"]'); await p.waitForTimeout(600);
  ok(Object.keys(drive.files).length === 1 && Object.values(drive.files)[0].meta.parents[0] === 'appDataFolder' && JSON.parse(Object.values(drive.files)[0].content).data.player.level === 42, 'save via UI: one file in the hidden app-data folder with the game state');
  await p.evaluate(() => { MD.state.player.level = 43; }); await p.click('[data-action="cloudSave"]'); await p.waitForTimeout(600);
  ok(Object.keys(drive.files).length === 1 && JSON.parse(Object.values(drive.files)[0].content).data.player.level === 43, 'saving again updates the same file');
  await p.evaluate(() => { MD.state.player.level = 7; MD.state.resources.essence = 1; });
  await p.click('[data-action="cloudLoad"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => /level 43/.test(document.querySelector('#modal-root .mbody').textContent)), 'load via UI: compares the cloud save with this game');
  await p.click('#modal-root footer .btn.danger'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => MD.state.player.level === 43 && MD.state.resources.essence >= 12345 && MD.state.resources.essence < 20000), 'loading the cloud save replaces the game');
  await p.evaluate(() => { MD.ui.setTab('settings'); MD.ui.markDirty('*'); }); await p.waitForTimeout(300);
  await p.click('[data-action="cloudAuto"]'); await p.waitForTimeout(200);
  const before = drive.calls.length;
  await p.evaluate(() => MD.cloud.tick(MD.cloud.AUTO_MIN * 60 + 1)); await p.waitForTimeout(600);
  ok(drive.calls.length > before, 'automatic upload after the interval when enabled');
  await p.evaluate(() => MD.saveManager.save()); await p.reload(); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => MD.state.settings.cloud.auto === true && !MD.cloud.connected() && MD.state.settings.cloud.email === 'slime@example.com'), 'after a reload: preference kept, token not stored (sign in again)');
  await p.evaluate(() => { MD.cloud._clientId = 'x'; return MD.cloud.connect(); }); await p.waitForTimeout(300);
  await p.evaluate(() => MD.cloud.disconnect()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !MD.cloud.connected() && window.__revoked === 'tok123' && !MD.state.settings.cloud.auto), 'disconnect revokes the token and stops automatic saves');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? fails + ' FAILURES' : 'All cloud checks passed');
  process.exitCode = fails ? 1 : 0;
})();

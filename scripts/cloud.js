/* cloud.js — optional cloud save in the player's own Google Drive (hidden app-data folder).
   Runs entirely in the browser: Google Identity Services gives a short-lived access token (scope drive.appdata, which
   only reaches files this game created), and the Drive REST API stores one file. No server, no other Drive access.
   Needs the hosted (https) version and an OAuth client ID (CLIENT_ID below). The token lives in memory only;
   state.settings.cloud = { auto, last, email } remembers the preference. */
(function (MD) {
  'use strict';
  /** OAuth 2.0 Web client ID from Google Cloud Console (Authorized JavaScript origin: https://fusrodovah.github.io). */
  const CLIENT_ID = '440902975911-lj86d4u2gcostlf4i7oqrr4rqei822ga.apps.googleusercontent.com';
  const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
  const FILE = 'multiverse-devourer-save.json';
  const API = 'https://www.googleapis.com/drive/v3', UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
  const AUTO_MIN = 10;
  let token = null, tokenExp = 0, tokenClient = null, gisLoading = null, autoAcc = 0, busy = false;

  const CL = MD.cloud = {
    clientId() { return CL._clientId != null ? CL._clientId : CLIENT_ID; },
    hosted() { return typeof location !== 'undefined' && /^https?:$/.test(location.protocol); },
    configured() { return !!CL.clientId(); },
    available() { return CL.hosted() && CL.configured() && MD.admin.labOn(); }, // experimental until sign-in works reliably
    connected() { return !!token && Date.now() < tokenExp - 30000; },
    busy() { return busy; },
    st() { const se = MD.state.settings; if (!se.cloud || typeof se.cloud !== 'object') se.cloud = { auto: false, last: 0, email: '' }; return se.cloud; },

    /* ---------- Sign-in (Google Identity Services) ---------- */
    loadGis() {
      if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
      if (gisLoading) return gisLoading;
      gisLoading = new Promise((ok, fail) => {
        const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
        s.onload = () => ok(); s.onerror = () => { gisLoading = null; fail(new Error('Could not load Google sign-in (offline or blocked?).')); };
        document.head.appendChild(s);
      });
      return gisLoading;
    },
    /** Ask Google for an access token (opens Google's consent popup the first time). Must be called from a click. */
    connect() {
      if (!CL.available()) return Promise.reject(new Error(CL.hosted() ? 'Cloud save is not set up yet (no client ID).' : 'Cloud save works on the website version, not from a downloaded file.'));
      return CL.loadGis().then(() => new Promise((ok, fail) => {
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: CL.clientId(), scope: SCOPE,
          callback: r => {
            if (!r || r.error || !r.access_token) { fail(new Error('Google sign-in was cancelled or refused' + (r && r.error ? ' (' + r.error + ')' : '') + '.')); return; }
            token = r.access_token; tokenExp = Date.now() + (+r.expires_in || 3600) * 1000;
            CL.whoAmI().then(() => { MD.bus.emit('cloud:changed'); ok(true); }, () => { MD.bus.emit('cloud:changed'); ok(true); });
          },
          error_callback: e => fail(new Error('Google sign-in failed: ' + ((e && (e.message || e.type)) || 'unknown error') + '.'))
        });
        tokenClient.requestAccessToken({ prompt: CL.st().email ? '' : 'consent' });
      }));
    },
    disconnect() {
      const t = token; token = null; tokenExp = 0;
      try { if (t && window.google && google.accounts && google.accounts.oauth2) google.accounts.oauth2.revoke(t, () => {}); } catch (e) { /* ignore */ }
      const c = CL.st(); c.auto = false; c.email = '';
      MD.bus.emit('cloud:changed');
    },

    /* ---------- Drive REST ---------- */
    req(url, opts) {
      if (!CL.connected()) return Promise.reject(new Error('Not connected to Google Drive — connect again.'));
      opts = opts || {}; opts.headers = Object.assign({ Authorization: 'Bearer ' + token }, opts.headers || {});
      return fetch(url, opts).then(r => {
        if (r.status === 401) { token = null; MD.bus.emit('cloud:changed'); throw new Error('Google sign-in expired — connect again.'); }
        if (!r.ok) return r.text().then(t => { throw new Error('Google Drive error ' + r.status + (t ? ': ' + t.slice(0, 160) : '')); });
        return r;
      });
    },
    whoAmI() { return CL.req(API + '/about?fields=user(emailAddress,displayName)').then(r => r.json()).then(j => { CL.st().email = (j.user && (j.user.emailAddress || j.user.displayName)) || ''; return CL.st().email; }); },
    /** The save file's metadata in the app-data folder, or null. */
    find() {
      const q = encodeURIComponent("name = '" + FILE + "' and trashed = false");
      return CL.req(API + '/files?spaces=appDataFolder&fields=files(id,modifiedTime,size,appProperties)&q=' + q).then(r => r.json()).then(j => (j.files && j.files[0]) || null);
    },
    envelope() { const st = MD.state; st.meta.lastSave = Date.now(); return JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave, data: st }); },
    upload(silent) {
      if (busy) return Promise.resolve(false);
      busy = true; MD.bus.emit('cloud:changed');
      const body = CL.envelope(), st = MD.state;
      const props = { level: String(st.player.level), version: String(MD.SAVE_VERSION), game: MD.VERSION || '' };
      return CL.find().then(f => {
        if (f) return CL.req(UPLOAD + '/files/' + f.id + '?uploadType=multipart', { method: 'PATCH', headers: { 'Content-Type': 'multipart/related; boundary=mdsave' }, body: CL.multipart({ appProperties: props }, body) });
        return CL.req(UPLOAD + '/files?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=mdsave' }, body: CL.multipart({ name: FILE, parents: ['appDataFolder'], appProperties: props }, body) });
      }).then(() => {
        CL.st().last = Date.now(); busy = false; MD.bus.emit('cloud:changed');
        if (!silent) MD.log('☁ Saved to Google Drive.', 'good');
        return true;
      }, e => { busy = false; MD.bus.emit('cloud:changed'); throw e; });
    },
    multipart(meta, body) {
      return '--mdsave\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--mdsave\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--mdsave--';
    },
    /** { meta, text } of the cloud save, or null when there is none. */
    download() {
      return CL.find().then(f => f ? CL.req(API + '/files/' + f.id + '?alt=media').then(r => r.text()).then(text => ({ meta: f, text })) : null);
    },
    /** Short summary of a save text: { level, t, version } (no state change). */
    peek(text) { try { const o = JSON.parse(text), d = o.data || o; return { level: d.player && d.player.level, t: o.t || (d.meta && d.meta.lastSave) || 0, version: o.v || d.version }; } catch (e) { return null; } },
    load(text) { return MD.saveManager.importString(text); },

    /* ---------- Automatic upload (optional) ---------- */
    tick(dt) {
      const c = MD.state.settings.cloud; if (!c || !c.auto || !CL.connected() || busy) return;
      autoAcc += dt; if (autoAcc < AUTO_MIN * 60) return; autoAcc = 0;
      CL.upload(true).catch(e => MD.log('☁ Automatic cloud save failed: ' + e.message, 'warn'));
    },
    AUTO_MIN
  };
})(window.MD);

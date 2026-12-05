/* cloud.js — optional cloud save in the player's own Google Drive (hidden app-data folder).
   Runs entirely in the browser: Google Identity Services gives a short-lived access token (scope drive.appdata, which
   only reaches files this game created), and the Drive REST API stores one file. No server, no other Drive access.
   Needs the hosted (https) version and an OAuth client ID (CLIENT_ID below). The token lives in memory only;
   state.settings.cloud = { auto, last, email, slots: { n: { up, t } } } remembers the preference.
   Save slots: one Drive file per slot (multiverse-devourer-slot<n>.json, appProperties slot/name/level/t). The older single
   file (multiverse-devourer-save.json) counts as slot 1 and is renamed on the next upload. */
(function (MD) {
  'use strict';
  /** OAuth 2.0 Web client ID from Google Cloud Console (Authorized JavaScript origin: https://fusrodovah.github.io). */
  const CLIENT_ID = '440902975911-lj86d4u2gcostlf4i7oqrr4rqei822ga.apps.googleusercontent.com';
  const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
  const LEGACY = 'multiverse-devourer-save.json', FILE = n => 'multiverse-devourer-slot' + n + '.json';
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
            CL.whoAmI().then(() => CL.list()).then(() => { MD.bus.emit('cloud:changed'); ok(true); }, () => { MD.bus.emit('cloud:changed'); ok(true); });
          },
          error_callback: e => fail(new Error('Google sign-in failed: ' + ((e && (e.message || e.type)) || 'unknown error') + '.'))
        });
        tokenClient.requestAccessToken({ prompt: CL.st().email ? '' : 'consent' });
      }));
    },
    disconnect() {
      const t = token; token = null; tokenExp = 0; CL.cache = null;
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
    /** The cloud files by slot: { 1: file, 2: file, 3: file } (file = { id, name, modifiedTime, appProperties, legacy }). */
    list() {
      const q = encodeURIComponent("name contains 'multiverse-devourer' and trashed = false");
      return CL.req(API + '/files?spaces=appDataFolder&fields=files(id,name,modifiedTime,appProperties)&q=' + q).then(r => r.json()).then(j => {
        const out = {}; let legacy = null;
        for (const f of j.files || []) { const m = /-slot(\d+)\.json$/.exec(f.name || ''); if (m) out[+m[1]] = f; else if (f.name === LEGACY) legacy = f; }
        if (legacy && !out[1]) out[1] = Object.assign({ legacy: true }, legacy); // the single file from before save slots = slot 1
        CL.cache = out; MD.bus.emit('cloud:changed'); return out;
      });
    },
    envelope() { const st = MD.state; st.meta.lastSave = Date.now(); return JSON.stringify({ v: MD.SAVE_VERSION, t: st.meta.lastSave, data: st }); },
    /** The local save text of slot n (the active slot from the live game), or null for an empty slot. */
    localText(n) { return n === MD.saveManager.active() ? CL.envelope() : MD.saveManager.rawSlot(n); },
    uploadSlot(n, files) {
      const text = CL.localText(n); if (!text) return Promise.resolve(false);
      const pk = CL.peek(text) || {}, props = { slot: String(n), level: String(pk.level || ''), name: String(pk.name || '').slice(0, 40), t: String(pk.t || ''), version: String(MD.SAVE_VERSION), game: MD.VERSION || '' };
      const f = files[n], head = { 'Content-Type': 'multipart/related; boundary=mdsave' };
      const done = () => { const c = CL.st(); if (!c.slots) c.slots = {}; c.slots[n] = { up: Date.now(), t: pk.t || 0 }; return true; };
      if (f) return CL.req(UPLOAD + '/files/' + f.id + '?uploadType=multipart', { method: 'PATCH', headers: head, body: CL.multipart(Object.assign({ appProperties: props }, f.legacy ? { name: FILE(n) } : {}), text) }).then(done);
      return CL.req(UPLOAD + '/files?uploadType=multipart', { method: 'POST', headers: head, body: CL.multipart({ name: FILE(n), parents: ['appDataFolder'], appProperties: props }, text) }).then(done);
    },
    /** Upload every save slot that has a game (onlyChanged: skip slots unchanged since their last upload). Resolves to the slots uploaded. */
    upload(silent, onlyChanged) {
      if (busy) return Promise.resolve([]);
      busy = true; MD.bus.emit('cloud:changed');
      const SMg = MD.saveManager, act = SMg.active(), c = CL.st(), up = [];
      return CL.list().then(files => {
        let chain = Promise.resolve();
        for (let n = 1; n <= SMg.SLOTS; n++) chain = chain.then(() => {
          if (onlyChanged && n !== act) { const raw = SMg.rawSlot(n), pk = raw && CL.peek(raw), prev = c.slots && c.slots[n]; if (!pk || (prev && prev.t >= pk.t && files[n])) return; }
          return CL.uploadSlot(n, files).then(ok => { if (ok) up.push(n); });
        });
        return chain;
      }).then(() => CL.list()).then(() => {
        c.last = Date.now(); busy = false; MD.bus.emit('cloud:changed');
        if (!silent) MD.log('☁ Saved to Google Drive: ' + (up.length ? 'slot' + (up.length === 1 ? ' ' : 's ') + up.join(', ') : 'nothing to save') + '.', 'good');
        return up;
      }, e => { busy = false; MD.bus.emit('cloud:changed'); throw e; });
    },
    multipart(meta, body) {
      return '--mdsave\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) + '\r\n--mdsave\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--mdsave--';
    },
    /** { meta, text } of slot n's cloud save, or null when there is none. */
    download(n) {
      n = n || 1;
      return (CL.cache ? Promise.resolve(CL.cache) : CL.list()).then(files => { const f = files[n]; return f ? CL.req(API + '/files/' + f.id + '?alt=media').then(r => r.text()).then(text => ({ meta: f, text })) : null; });
    },
    /** Short summary of a save text: { level, name, t, version } (no state change). */
    peek(text) { try { const o = JSON.parse(text), d = o.data || o; return { level: d.player && d.player.level, name: d.player && d.player.name, t: o.t || (d.meta && d.meta.lastSave) || 0, version: o.v || d.version }; } catch (e) { return null; } },
    /** Delete slot n's file from Google Drive (when it has one). Resolves to true if a file was deleted. */
    deleteSlot(n) {
      return CL.list().then(files => { const f = files[n]; if (!f) return false;
        return CL.req(API + '/files/' + f.id, { method: 'DELETE' }).then(() => { const c = CL.st(); if (c.slots) delete c.slots[n]; return CL.list(); }).then(() => true); });
    },
    /** Is there a cloud copy of slot n (from the last listing, while connected)? */
    hasCopy(n) { return CL.connected() && !!(CL.cache && CL.cache[n]); },
    /** Load a cloud save text into slot n (the active slot: replaces this game). */
    load(text, n) { return MD.saveManager.writeSlot(n || MD.saveManager.active(), text); },

    /* ---------- Automatic upload (optional) ---------- */
    tick(dt) {
      const c = MD.state.settings.cloud; if (!c || !c.auto || !CL.connected() || busy) return;
      autoAcc += dt; if (autoAcc < AUTO_MIN * 60) return; autoAcc = 0;
      CL.upload(true, true).catch(e => MD.log('☁ Automatic cloud save failed: ' + e.message, 'warn'));
    },
    AUTO_MIN
  };
})(window.MD);

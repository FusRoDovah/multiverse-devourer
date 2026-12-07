/* scripts/avatars.js — profile pictures (EXPERIMENTAL: shown only with Experimental features on, MD.admin.labOn()).
   Emblems (data/avatars.js) are earned by defeating a realm's main boss; the slime is the default. Or upload your own picture:
   it is shrunk to 128×128 in the browser (canvas, WebP/JPEG) and stored in the save as a data URL — it never leaves the device
   (except in your own exports / Google Drive copy). state.settings.avatar = { kind: 'emblem' | 'upload', id, data }. */
(function (MD) {
  'use strict';
  const cache = {};
  const AV = MD.avatars = {
    SIZE: 128, MAX_BYTES: 60000,
    on() { return MD.admin.labOn(); },
    st() { const se = MD.state.settings; if (!se.avatar || typeof se.avatar !== 'object') se.avatar = { kind: 'emblem', id: 'slime', data: '' }; return se.avatar; },
    /** The boss that earns a realm's emblem: the boss of its last main zone. */
    bossOf(realmId) {
      const r = MD.data.realms[realmId]; if (!r) return null;
      const zs = r.zones.filter(z => !z.secret && z.boss); const z = zs[zs.length - 1]; return z ? { zone: z.id, boss: z.boss } : null;
    },
    earned(id) {
      const a = MD.data.avatars[id]; if (!a) return false; if (a.den) return !!(MD.state.den.bought && MD.state.den.bought.emblem); if (a.ability) return MD.abilities.owned(a.ability); if (a.mastered) return MD.abilities.masteryLevel(a.mastered) >= 10; if (a.achievement) return !!MD.state.achievements.done[a.achievement]; if (!a.realm) return true;
      const b = AV.bossOf(a.realm), p = MD.state.realm.progress[a.realm];
      return !!(b && p && p.bossesDefeated && p.bossesDefeated[b.zone]) || !!(b && (MD.state.stats.killsBy[b.boss] || 0) > 0);
    },
    /** Hidden entirely? (an unfound secret realm's emblem) */
    hidden(id) { const a = MD.data.avatars[id]; const r = a && (a.realm || a.secretRealm); return !!(r && MD.realms.secretHidden(r)); },
    /** SVG data URL of an emblem (cached). */
    url(id) {
      if (cache[id]) return cache[id];
      const a = MD.data.avatars[id] || MD.data.avatars.slime; let r = '';
      a.px.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c !== '.' && a.pal[c]) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + a.pal[c] + '"/>'; } });
      return (cache[id] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">' + r + '</svg>'));
    },
    /** The current picture (data URL) — an upload, an earned emblem, or the slime. */
    current() {
      const a = AV.st();
      if (a.kind === 'upload' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(a.data || '')) return a.data;
      return AV.url(a.id && AV.earned(a.id) ? a.id : 'slime'); // a broken upload falls back to the chosen emblem
    },
    pixelated() { return !/^data:image\/(png|jpeg|webp|gif);base64,/.test(AV.current()); },
    choose(id) { if (!MD.data.avatars[id] || !AV.earned(id)) return false; const a = AV.st(); a.kind = 'emblem'; a.id = id; MD.bus.emit('avatar:changed'); return true; },
    /** Use an uploaded picture: resize to SIZE×SIZE (cover crop) and store it. Resolves to true, or rejects with a readable error. */
    upload(file) {
      return new Promise((ok, fail) => {
        if (!file || !/^image\//.test(file.type)) return fail(new Error('Choose a picture file (PNG, JPG, GIF or WebP).'));
        if (file.size > 20e6) return fail(new Error('That picture is very large (over 20 MB). Choose a smaller one.'));
        const rd = new FileReader();
        rd.onerror = () => fail(new Error('The picture could not be read.'));
        rd.onload = () => { const img = new Image();
          img.onerror = () => fail(new Error('That file is not a picture the browser can open.'));
          img.onload = () => {
            const c = document.createElement('canvas'); c.width = c.height = AV.SIZE; const g = c.getContext('2d');
            const s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = (img.height - s) / 2;
            g.imageSmoothingEnabled = s > AV.SIZE * 2; g.drawImage(img, sx, sy, s, s, 0, 0, AV.SIZE, AV.SIZE);
            let data = c.toDataURL('image/webp', 0.85); if (!/^data:image\/webp/.test(data)) data = c.toDataURL('image/jpeg', 0.85);
            if (data.length > AV.MAX_BYTES) data = c.toDataURL('image/jpeg', 0.6);
            const a = AV.st(); a.kind = 'upload'; a.data = data; MD.bus.emit('avatar:changed'); ok(true);
          };
          img.src = rd.result; };
        rd.readAsDataURL(file);
      });
    },
    clearUpload() { const a = AV.st(); a.data = ''; if (a.kind === 'upload') { a.kind = 'emblem'; a.id = AV.earned(a.id) ? a.id : 'slime'; } MD.bus.emit('avatar:changed'); }
  };
})(window.MD);

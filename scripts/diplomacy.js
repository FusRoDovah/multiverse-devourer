/* scripts/diplomacy.js — treaties with the Federation's neighbours (v1.68.0).
   state.diplomacy = { treaties: { nationId: signedAt } }. A treaty's mods apply while the Embassy stands:
   × (1 + 5% per Embassy level) × the Embassy's post multiplier (Testarossa ×1.5). Kept through reincarnation. */
(function (MD) {
  'use strict';
  const T = () => MD.data.treaties;
  const DP = MD.diplomacy = {
    st() { return MD.state.diplomacy; },
    embassy() { return MD.tempest.level('embassy'); },
    unlocked() { return !!MD.state && MD.tempest.unlocked() && DP.embassy() >= 1; },
    signed(id) { return !!DP.st().treaties[id]; },
    why(id) { const t = T()[id]; return t.req.map(q => MD.evolution.check(q)).filter(c => !c.ok).map(c => c.text); },
    cost(id) { const t = T()[id], c = { essence: t.cost.essence }; for (const k in t.cost.mats || {}) c[k] = t.cost.mats[k]; return c; },
    canSign(id) { return !!T()[id] && DP.unlocked() && !DP.signed(id) && !DP.why(id).length && MD.tempest.afford(DP.cost(id)); },
    sign(id, now) {
      if (!DP.canSign(id)) return false;
      const c = DP.cost(id); for (const k in c) { if (k === 'essence') MD.resources.spend(k, c[k]); else MD.resources.spendItem(k, c[k]); }
      DP.st().treaties[id] = now == null ? Date.now() : now;
      MD.log('🕊 Treaty signed with ' + T()[id].name + ' (' + T()[id].ruler + ').', 'level');
      MD.stats.invalidate(); MD.bus.emit('tempest:changed'); return true;
    },
    factor() { return (1 + 0.05 * DP.embassy()) * MD.tempest.postMult('embassy'); },
    mods() {
      const out = {}; if (!DP.unlocked()) return out; const f = DP.factor();
      for (const id in DP.st().treaties) { const t = T()[id]; if (!t) continue; for (const k in t.mods) out[k] = (out[k] || 0) + t.mods[k] * f; }
      return out;
    }
  };
})(window.MD);

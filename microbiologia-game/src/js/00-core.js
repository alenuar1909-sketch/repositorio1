/* ===== MICROBIOLOGY — The Clinical Experience · Núcleo ===== */
'use strict';
window.MG = { cases: [], ui: {}, vis: {}, art: {}, eng: {}, meta: {}, version: '1.0.0' };

/* ---- utilidades ---- */
MG.$ = (s, r) => (r || document).querySelector(s);
MG.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
MG.h = function (tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach(c => { if (c == null || c === false) return; if (c.nodeType) el.append(c); else if (typeof c === 'string' && c.startsWith('<svg')) { const t = document.createElement('template'); t.innerHTML = c; el.append(t.content); } else el.append(document.createTextNode(c)); });
  return el;
};
MG.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
MG.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
MG.lerp = (a, b, t) => a + (b - a) * t;
MG.sleep = ms => new Promise(r => setTimeout(r, ms));
MG.mulberry = function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
MG.shuffle = function (arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
MG.pct = (a, b) => b ? Math.round(100 * a / b) : 0;
MG.fmtDate = ts => new Date(ts).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

/* ---- almacenamiento (localStorage con respaldo en memoria) ---- */
MG.store = (function () {
  const KEY = 'mg_clinical_experience_v1';
  let mem = null, ok = true;
  const blank = () => ({
    v: 1, profile: { name: 'Dr./Dra. Residente', xp: 0, streak: 0, bestStreak: 0, sound: true, created: Date.now(), motion: true },
    done: {}, hist: [], stats: { cat: {}, skill: {}, group: {}, area: {} }, errors: [], ach: {}, run: null,
    bag: [], posCount: [0, 0, 0, 0], trend: [], lab: { orders: 0, good: 0 }, totals: { dx: [0, 0], tx: [0, 0], q: [0, 0, 0] }
  });
  let data = blank();
  try { const raw = localStorage.getItem(KEY); if (raw) { const d = JSON.parse(raw); if (d && d.v === 1) data = Object.assign(blank(), d); } } catch (e) { ok = false; }
  return {
    get d() { return data; },
    persistent() { return ok; },
    save() { try { localStorage.setItem(KEY, JSON.stringify(data)); ok = true; } catch (e) { ok = false; mem = JSON.stringify(data); } },
    reset() { data = blank(); this.save(); return data; },
    exportJSON() { return JSON.stringify(data); },
    importJSON(s) { const d = JSON.parse(s); if (!d || d.v !== 1) throw new Error('Archivo inválido'); data = Object.assign(blank(), d); this.save(); }
  };
})();

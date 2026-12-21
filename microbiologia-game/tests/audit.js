/* Auditoría de interfaz: capturas por pantalla y detección de desbordes/textos recortados.  node tests/audit.js [vp] */
const { chromium } = require('playwright'); const path = require('path');
const OUT = '/tmp/claude-0/s/478312631236/scratchpad/au';
require('fs').mkdirSync(OUT, { recursive: true });
const VP = { iphone: { width: 390, height: 844 }, ipadv: { width: 768, height: 1024 }, ipadh: { width: 1024, height: 768 }, desk: { width: 1440, height: 900 } };
const only = process.argv[2];
(async () => {
  const b = await chromium.launch(); const problems = [];
  for (const [vn, vp] of Object.entries(VP)) {
    if (only && only !== vn) continue;
    const ctx = await b.newContext({ viewport: vp, hasTouch: vn !== 'desk', isMobile: vn === 'iphone' || vn.startsWith('ipad') }); const p = await ctx.newPage();
    p.on('pageerror', e => problems.push(`${vn} PAGEERR ${e.message}`));
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400);
    await p.evaluate(() => { MG.store.d.profile.motion = false; document.body.classList.add('nomotion'); });
    const check = async tag => {
      const r = await p.evaluate(() => {
        const out = []; const iw = innerWidth;
        if (document.documentElement.scrollWidth > iw + 1) out.push('desborde horizontal ' + document.documentElement.scrollWidth + '>' + iw);
        document.querySelectorAll('body *').forEach(e => {
          if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return;
          const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
          const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return;
          if (e.closest('svg') && e.tagName !== 'svg') return;
          const txt = e.children.length === 0 && (e.textContent || '').trim();
          if (txt && (cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2) out.push('texto recortado: ' + txt.slice(0, 40));
          if (txt && r.right > iw + 2) out.push('fuera de pantalla: ' + txt.slice(0, 40));
          if (txt && r.left < -2) out.push('fuera (izq): ' + txt.slice(0, 40));
        });
        // solapes de texto entre hojas de texto
        const leaves = [...document.querySelectorAll('body *')].filter(e => { const t = e.children.length === 0 && (e.textContent || '').trim(); if (!t) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !e.closest('svg') && !e.closest('[hidden]'); });
        const rs = leaves.map(e => ({ e, r: e.getBoundingClientRect() }));
        for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) {
          const a = rs[i].r, c = rs[j].r; if (rs[i].e.contains(rs[j].e) || rs[j].e.contains(rs[i].e)) continue; const fx = e => { for (let q = e; q && q !== document.body; q = q.parentElement) { const pos = getComputedStyle(q).position; if (pos === 'sticky' || pos === 'fixed') return true; } return false; }; if (fx(rs[i].e) || fx(rs[j].e)) continue;
          const ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top);
          if (ox > 6 && oy > 6) { // comprobar visibilidad real (el de arriba tapa al de abajo)
            const cx = Math.max(a.left, c.left) + ox / 2, cy = Math.max(a.top, c.top) + oy / 2; if (cy < 0 || cy > innerHeight) continue;
            out.push('solape: «' + rs[i].e.textContent.trim().slice(0, 25) + '» con «' + rs[j].e.textContent.trim().slice(0, 25) + '»');
          }
        }
        return out.slice(0, 12);
      });
      r.forEach(m => problems.push(`${vn} ${tag}: ${m}`));
    };
    const shot = async name => { await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/${vn}_${name}.png` }); await check(name); };
    await shot('splash');
    for (const s of ['hub', 'profile', 'atlas', 'hist', 'ach', 'settings', 'rescue']) { await p.evaluate(s => MG.ui.go(s), s); await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/${vn}_${s}.png`, fullPage: true }); await check(s); }
    // recorrer un caso con laboratorio: capturar cada nodo
    for (const id of ['cmv', 'hiv']) {
      await p.evaluate(id => { const r = MG.eng.start(id); MG.ui.go('case', r); }, id); await p.waitForTimeout(400);
      const seen = new Set();
      for (let g = 0; g < 80; g++) {
        const st = await p.evaluate(() => { const r = MG.store.d.run; return r ? { i: r.i, scr: document.body.dataset.screen } : { scr: document.body.dataset.screen } });
        if (st.scr === 'debrief') { await shot(`${id}_debrief`); break; }
        if (st.i != null && !seen.has(st.i)) { seen.add(st.i); await shot(`${id}_n${String(st.i).padStart(2, '0')}`); }
        const act = await p.evaluate(() => {
          const r = MG.store.d.run; if (!r) return ''; const pn = document.querySelector('.pn'); if (!pn) return ''; const n = MG.cases.find(c => c.id === r.cid).nodes[r.i] || {};
          const opts = [...pn.querySelectorAll('.opt:not(:disabled)')];
          if ((n.k === 'mcq' || n.k === 'lab') && opts.length && !(r.att && r.att.resolved)) { const lay = MG.eng.layout(r, r.i); const cor = lay.indexOf(0); const first = !window.__w; const wrong = opts.find(o => +o.dataset.pos !== cor); if (n.id === 'dx' && wrong && !window.__d) { window.__d = 1; wrong.click(); return 'w'; } opts.find(o => +o.dataset.pos === cor).click(); return 'ok'; }
          if (n.k === 'ask' && opts.length) { opts[0].click(); if (opts[1]) opts[1].click(); return 'a'; }
          const rec = pn.querySelector('.fb .btn.warn'); if (rec) { rec.click(); return 'rec'; }
          const c = pn.querySelector('[data-cont]:not(:disabled)'); if (c) { c.click(); return 'c'; } return '';
        });
        await p.waitForTimeout(120);
        if (act === 'ok' || act === 'w' || act === 'rec') { await shot(`${id}_n${String(st.i).padStart(2, '0')}_${act}`); }
      }
      await p.evaluate(() => { window.__d = 0; });
    }
    await ctx.close();
  }
  console.log(problems.join('\n') || 'sin problemas automáticos'); await b.close();
})();

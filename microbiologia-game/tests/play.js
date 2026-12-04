/* Partidas automáticas: estrategia 'perfect' (todo correcto), 'wrong' (siempre incorrecto), 'mixed' (aleatorio) en todos los casos o en los indicados */
const { chromium } = require('playwright'); const path = require('path');
const strat = process.argv[2] || 'perfect', only = process.argv[3] ? process.argv[3].split(',') : null, shots = process.argv[4] === 'shots';
const OUT = '/tmp/claude-0/s/478312631236/scratchpad';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(300);
  await p.evaluate(() => { MG.store.d.profile.motion = false; document.body.classList.add('nomotion'); });
  const ids = await p.evaluate(() => MG.cases.map(c => c.id)); const res = [];
  for (const id of ids) {
    if (only && !only.includes(id)) continue;
    await p.evaluate(id => { const r = MG.eng.start(id); MG.ui.go('case', r); }, id);
    let guard = 0, shot = 0, seen = new Set();
    while (guard++ < 160) {
      await p.waitForTimeout(25);
      const st = await p.evaluate(() => ({ scr: document.body.dataset.screen, n: (function () { const r = MG.store.d.run; return r ? r.i : null; })() }));
      if (st.scr === 'debrief') break;
      const act = await p.evaluate(({ strat }) => {
        const pn = document.querySelector('.pn'); if (!pn) return 'none';
        const go = document.querySelector('.gameover.on .btn'); if (go) { go.click(); return 'gameover'; }
        const r = MG.store.d.run; if (!r) return 'norun'; const n = MG.cases.find(c => c.id === r.cid).nodes[r.i];
        const opts = [...pn.querySelectorAll('.opt:not(:disabled)')]; const cont = pn.querySelector('[data-cont]:not(:disabled)');
        if (n && (n.k === 'mcq' || n.k === 'lab') && opts.length && !(r.att && r.att.resolved)) {
          const lay = MG.eng.layout(r, r.i); let pick;
          const cor = lay.indexOf(0);
          if (strat === 'perfect') pick = cor; else if (strat === 'wrong') pick = opts.map(o => +o.dataset.pos).find(x => x !== cor); else pick = Math.random() < .6 ? cor : opts.map(o => +o.dataset.pos).find(x => x !== cor);
          const btn = opts.find(o => +o.dataset.pos === pick) || opts[0]; btn.click(); return 'pick';
        }
        if (n && n.k === 'ask' && opts.length) { opts[0].click(); return 'ask'; }
        const rec = pn.querySelector('.fb .btn.warn'); if (rec) { rec.click(); return 'reconsider'; }
        if (cont) { cont.click(); return 'cont'; }
        return 'wait';
      }, { strat });
      if (shots && !seen.has(st.n) && st.n >= 0) { seen.add(st.n); if (shot < 12) { await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${id}_${String(st.n).padStart(2, '0')}.png` }); shot++; } }
    }
    const scr = await p.evaluate(() => document.body.dataset.screen);
    const r = await p.evaluate(() => { const h = MG.store.d.hist[0]; return h ? { oc: h.oc, pts: h.pts, acc: h.acc, errs: h.errs } : null; });
    res.push(id + ': ' + scr + ' ' + JSON.stringify(r));
  }
  console.log(res.join('\n')); console.log('ERRORS:', errs); await b.close();
})();

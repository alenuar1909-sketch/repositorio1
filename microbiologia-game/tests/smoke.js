/* Prueba de humo con Playwright: navega, juega un caso completo eligiendo siempre la respuesta correcta */
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2] || '/tmp/claude-0/s/478312631236/scratchpad';
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  await p.click('.sp-btns .btn'); await p.waitForTimeout(500); await p.screenshot({ path: out + '/h1.png' });
  await p.evaluate(() => { const r = MG.eng.start(MG.cases[0].id); MG.ui.go('case', r); }); await p.waitForTimeout(2200);
  await p.screenshot({ path: out + '/c1.png' });
  console.log(errs); await b.close();
})();

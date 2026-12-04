/* Prueba de iPad (vertical/horizontal) y iPhone: desbordes, capturas, guardar y continuar */
const { chromium, devices } = require('playwright'); const path = require('path');
const OUT = '/tmp/claude-0/s/478312631236/scratchpad';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const profiles = { 'ipad-v': { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, 'ipad-h': { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }, 'iphone': { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } };
  for (const [name, o] of Object.entries(profiles)) {
    const ctx = await b.newContext(o); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ' ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(name + ' ' + m.text()));
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400);
    await p.evaluate(() => { MG.store.d.profile.motion = false; document.body.classList.add('nomotion'); });
    const ov = async tag => { const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, scr: document.body.dataset.screen })); if (r.sw > r.iw + 1) errs.push(`${name} desborde horizontal en ${tag} (${r.sw}>${r.iw})`); };
    await p.screenshot({ path: `${OUT}/${name}_splash.png` }); await ov('splash');
    for (const s of ['hub', 'profile', 'atlas', 'hist', 'ach', 'settings']) {
      await p.evaluate(s => MG.ui.go(s), s); await p.waitForTimeout(200); await p.screenshot({ path: `${OUT}/${name}_${s}.png` }); await ov(s);
    }
    await p.evaluate(() => { const r = MG.eng.start('cmv'); MG.ui.go('case', r); }); await p.waitForTimeout(500);
    // avanzar hasta una decisión por toque
    for (let i = 0; i < 12; i++) { const clicked = await p.evaluate(() => { const pn = document.querySelector('.pn'); const o = pn && pn.querySelector('.opt:not(:disabled)'); if (o && pn.querySelector('.opt')) return 'opt'; const c = pn && pn.querySelector('[data-cont]:not(:disabled)'); if (c) { c.click(); return 'c'; } return ''; }); if (clicked === 'opt') break; await p.waitForTimeout(150); }
    await p.screenshot({ path: `${OUT}/${name}_case.png` }); await ov('case');
    // botón táctil: comprobar tamaño de opciones
    const small = await p.evaluate(() => [...document.querySelectorAll('.pn .opt, .pn .btn')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 36).length); if (small) errs.push(`${name}: ${small} botones <36px`);
    // guardar y continuar
    await p.evaluate(() => MG.store.save && MG.store.save()); await p.reload(); await p.waitForTimeout(500);
    const resume = await p.evaluate(() => !!(MG.store.d.run) && [...document.querySelectorAll('button,.btn')].some(e => /Continuar/i.test(e.textContent)));
    console.log(name, 'continuar tras recarga:', resume); if (!resume) errs.push(name + ' no ofrece Continuar');
    await ctx.close();
  }
  console.log('ERRORS:', errs); await b.close();
})();

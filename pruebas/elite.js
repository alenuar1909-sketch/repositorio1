/* Página de ejemplo Élite Dental. Uso: node pruebas/elite.js URL [ruta de axe.min.js] */
const { chromium } = require('playwright'), [, , url, axe] = process.argv; let mal = 0;
const di = (ok, t, x = '') => { console.log((ok ? 'ok ' : 'FALLA ') + t, ok ? '' : x); if (!ok) mal++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const quieta = p => p.evaluate(() => { const s = document.createElement('style'); s.textContent = 'html{scroll-behavior:auto!important}'; document.head.append(s); });
  const revisa = async (w, h) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 }), p = await c.newPage(), err = [];
    p.on('pageerror', e => err.push(e.message)); p.on('response', r => r.status() >= 400 && err.push(r.status() + ' ' + r.url()));
    await p.goto(url + '?3d=1'); await quieta(p); await p.waitForTimeout(3000);
    di(await p.evaluate(() => getComputedStyle(document.querySelector('.entrada')).visibility === 'hidden'), `${w}: la entrada se quita sola`);
    di(await p.evaluate(() => { const r = document.querySelector('.hero__cta .btn').getBoundingClientRect(); return r.bottom < innerHeight && r.top > 0; }), `${w}: el botón se ve al entrar`);
    for (let i = 1; i < 5; i++) {
      await p.evaluate(i => { const e = document.querySelector(`[data-escena="${i}"]`), r = e.getBoundingClientRect(); scrollTo(0, r.top + scrollY); }, i);
      if (i === 1) await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 20000 }).catch(() => {});
      const ve = await p.waitForFunction(i => +getComputedStyle(document.querySelector(`[data-escena="${i}"] .txt`)).opacity > .9, i, { timeout: 9000 }).then(() => 1, () => 0);
      di(ve, `${w}: escena ${i} se lee`); if (i > 1) di(await p.evaluate(i => +getComputedStyle(document.querySelector(`[data-escena="${i - 1}"] .txt`)).opacity < .05, i), `${w}: la escena ${i - 1} ya se apagó`);
    }
    di(await p.evaluate(() => document.documentElement.classList.contains('con3d')), `${w}: el 3D corre`);
    if (w === 390) { await p.waitForFunction(() => +document.querySelector('[data-diente="12"]').style.opacity > .8, null, { timeout: 15000 }).catch(() => {}); di(await p.evaluate(() => [...document.querySelectorAll('[data-en="4"] b')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })), '390: etiquetas completas'); }
    await p.click('#txList li:nth-child(3) button'); di(await p.evaluate(() => document.querySelectorAll('#txList .is-on').length === 1 && document.querySelector('#tx2').getAttribute('aria-expanded') === 'true'), `${w}: un tratamiento abierto a la vez`);
    await p.waitForTimeout(700); await p.click('#txd2 .link'); await p.waitForTimeout(400);
    di(await p.evaluate(() => document.querySelector('[name=trat]:checked').value === 'Ortodoncia invisible' && decodeURIComponent(document.querySelector('#enviar').href).includes('para ortodoncia invisible')), `${w}: el tratamiento pasa a la cita`);
    di(await p.evaluate(() => document.querySelectorAll('[name=dia]').length === 6 && !/domingo|25 de diciembre|1 de enero/.test([...document.querySelectorAll('[name=dia]')].map(e => e.value).join().replace(/[23]1 de enero/g, ''))), `${w}: solo días que abre`);
    const sab = p.locator('[name=dia][data-s="1"]'); if (await sab.count()) { await p.locator('[name=dia][data-s=""]').first().check(); await p.locator('[name=hora]').nth(1).check(); await sab.first().check(); di(await p.evaluate(() => document.querySelectorAll('[name=hora]')[1].disabled && /sábado.*mañana/.test(document.querySelector('#globo').textContent)), `${w}: sábado solo en la mañana`); }
    await p.click('#resTabs button:nth-child(2)'); await p.locator('#baRange').fill('80'); di(await p.evaluate(() => document.querySelector('#ba').dataset.case === '1' && document.querySelector('#ba').style.getPropertyValue('--cut') === '0.8000'), `${w}: comparador`);
    await p.locator('.foto').nth(2).click(); di(await p.locator('.foto[aria-pressed=true]').count() === 1, `${w}: una foto abierta`);
    await p.click('details:nth-child(3) summary'); di(await p.locator('details[open]').count() === 1, `${w}: preguntas`);
    if (w < 1024) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); await p.click('#burger'); di(await p.evaluate(() => document.activeElement.closest('.menu') !== null && document.querySelector('main').inert), `${w}: menú`); await p.keyboard.press('Escape'); di(await p.evaluate(() => document.activeElement.id === 'burger' && !document.querySelector('main').inert), `${w}: menú cierra`); }
    di(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth), `${w}: sin desborde`);
    if (axe) { await p.evaluate(() => { document.querySelectorAll('.rv').forEach(e => e.classList.add('in')); document.querySelectorAll('.txt').forEach(e => { e.style.opacity = 1; }); }); await p.waitForTimeout(900); await p.addScriptTag({ path: axe }); const v = await p.evaluate(() => axe.run().then(r => r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 3).map(n => n.target + ' ' + (n.any[0]?.message || '')).join(' | ')))); di(!v.length, `${w}: accesibilidad`, v.join('\n')); }
    di(!err.length, `${w}: sin errores`, err.join('\n')); await c.close();
  };
  const otra = async (nombre, op, f) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...op }), p = await c.newPage(); await f(p); await c.close(); };
  await Promise.all([revisa(390, 844), revisa(820, 1180), revisa(1440, 900),
    otra('sin JS', { javaScriptEnabled: false }, async p => { await p.goto(url); di(await p.locator('.entrada').isHidden() && await p.locator('#txd3 p').isVisible() && await p.locator('#enviar').isVisible() && await p.locator('.wa-float').isVisible() && await p.locator('[data-escena="4"] h2').isVisible(), 'sin JavaScript se lee todo'); }),
    otra('quieto', { reducedMotion: 'reduce' }, async p => { await p.goto(url); await p.waitForTimeout(800); di(await p.locator('.entrada').isHidden() && await p.locator('.quieta').isVisible() && await p.evaluate(() => [...document.querySelectorAll('.rv,.txt')].every(e => getComputedStyle(e).opacity === '1')), 'menos movimiento: sin animación y completo'); }),
    otra('sin 3D', {}, async p => { await p.route('**/dientes3d.bin*', r => r.abort()); await p.goto(url + '?3d=1'); await p.waitForTimeout(3500); di(await p.evaluate(() => document.documentElement.classList.contains('sin3d')) && await p.locator('.quieta').isVisible(), 'si falla el 3D queda la foto'); })]);
  await b.close(); console.log(mal ? mal + ' FALLA(S)' : 'todo bien'); process.exit(mal ? 1 : 0);
})();

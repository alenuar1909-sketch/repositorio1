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
    await p.waitForFunction(() => document.documentElement.classList.contains('conpeli'), null, { timeout: 45000 }).catch(() => {}); di(await p.evaluate(() => document.documentElement.classList.contains('conpeli')), `${w}: la película carga`);
    di(await p.evaluate(() => !/cursiva|italic/.test([...document.querySelectorAll('*')].map(e => getComputedStyle(e).fontStyle).join())), `${w}: sin cursivas`);
    di(await p.evaluate(() => { const r = document.querySelector('.hero__cta .btn').getBoundingClientRect(); return r.bottom < innerHeight && r.top > 0; }), `${w}: el botón se ve al entrar`);
    const baja = (s, f) => p.evaluate(([s, f]) => { const z = document.querySelector(s); scrollTo(0, z.getBoundingClientRect().top + scrollY + (z.offsetHeight - innerHeight) * f); }, [s, f]);
    await baja('.hero', .6); di(await p.waitForFunction(() => +document.querySelector('.hero').style.getPropertyValue('--p') > .55, null, { timeout: 8000 }).then(() => 1, () => 0), `${w}: la portada se cierra al bajar`);
    let antes = ''; const donde = [.07, .36, .64, .95];
    for (let i = 0; i < 4; i++) {
      await baja('#proceso', donde[i]); di(await p.waitForFunction(i => { const l = [...document.querySelectorAll('.toma')]; return l.filter(e => e.classList.contains('va')).length === 1 && l[i].classList.contains('va'); }, i, { timeout: 15000 }).then(() => 1, () => 0), `${w}: toma ${i + 1}, solo su texto`); await p.waitForTimeout(1100);
      di(await p.evaluate(i => { const r = document.querySelectorAll('.toma')[i].getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight + 1 && r.top > 60; }, i), `${w}: toma ${i + 1} cabe en pantalla`);
      if (i === 1) di(await p.evaluate(() => [...document.querySelectorAll('.rotulos span')].every(e => { const r = e.getBoundingClientRect(); return r.left > 0 && r.right <= innerWidth; })), `${w}: nombres de las piezas completos`);
      const v = await p.evaluate(() => { const c = document.querySelector('#peli'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let k = 3; k < d.length; k += 404) if (d[k]) { n++; s = (s * 31 + d[k - 1]) % 1e9; } return n + '-' + s; }); di(v !== antes && +v.split('-')[0] > 200, `${w}: la película avanzó`, v); antes = v;
    }
    await baja('#clinica', 1); await p.waitForTimeout(1500); di(await p.evaluate(() => { const r = [...document.querySelectorAll('.foto')].pop().getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight; }), `${w}: la clínica llega a la última foto`);
    await p.click('#txList li:nth-child(3) button'); di(await p.evaluate(() => document.querySelectorAll('#txList .is-on').length === 1 && document.querySelector('#tx2').getAttribute('aria-expanded') === 'true'), `${w}: un tratamiento abierto a la vez`);
    await p.waitForTimeout(700); await p.click('#txd2 .link'); await p.waitForTimeout(400);
    di(await p.evaluate(() => document.querySelector('[name=trat]:checked').value === 'Ortodoncia invisible' && decodeURIComponent(document.querySelector('#enviar').href).includes('para ortodoncia invisible')), `${w}: el tratamiento pasa a la cita`);
    di(await p.evaluate(() => document.querySelectorAll('[name=dia]').length === 6 && !/domingo|25 de diciembre|1 de enero/.test([...document.querySelectorAll('[name=dia]')].map(e => e.value).join().replace(/[23]1 de enero/g, ''))), `${w}: solo días que abre`);
    const sab = p.locator('[name=dia][data-s="1"]'); if (await sab.count()) { await p.locator('[name=dia][data-s=""]').first().check(); await p.locator('[name=hora]').nth(1).check(); await sab.first().check(); di(await p.evaluate(() => document.querySelectorAll('[name=hora]')[1].disabled && /sábado.*mañana/.test(document.querySelector('#globo').textContent)), `${w}: sábado solo en la mañana`); }
    await p.click('#resTabs button:nth-child(2)'); await p.locator('#baRange').fill('80'); di(await p.evaluate(() => document.querySelector('#ba').dataset.case === '1' && document.querySelector('#ba').style.getPropertyValue('--cut') === '0.8000'), `${w}: comparador`);
    await p.click('details:nth-child(3) summary'); di(await p.locator('details[open]').count() === 1, `${w}: preguntas`);
    if (w < 1024) { await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500); await p.click('#burger'); di(await p.evaluate(() => document.activeElement.closest('.menu') !== null && document.querySelector('main').inert), `${w}: menú`); await p.keyboard.press('Escape'); di(await p.evaluate(() => document.activeElement.id === 'burger' && !document.querySelector('main').inert), `${w}: menú cierra`); }
    di(await p.evaluate(() => document.documentElement.scrollWidth === innerWidth), `${w}: sin desborde`);
    if (axe) { await p.evaluate(() => { document.querySelectorAll('.rv,.txs').forEach(e => e.classList.add('in')); }); await p.waitForTimeout(900); await p.addScriptTag({ path: axe }); const v = await p.evaluate(() => axe.run().then(r => r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 3).map(n => n.target + ' ' + (n.any[0]?.message || '')).join(' | ')))); di(!v.length, `${w}: accesibilidad`, v.join('\n')); }
    di(!err.length, `${w}: sin errores`, err.join('\n')); await c.close();
  };
  const otra = async (nombre, op, f) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, ...op }), p = await c.newPage(); await f(p); await c.close(); };
  await Promise.all([revisa(390, 844), revisa(820, 1180), revisa(1440, 900),
    otra('sin JS', { javaScriptEnabled: false }, async p => { await p.goto(url); di(await p.locator('.hero__media img').isVisible() && await p.locator('.peli__foto').isVisible() && await p.locator('#txd3 p').isVisible() && await p.locator('#enviar').isVisible() && await p.locator('.wa-float').isVisible() && await p.locator('.toma h2').nth(3).isVisible(), 'sin JavaScript se lee todo'); }),
    otra('quieto', { reducedMotion: 'reduce' }, async p => { await p.goto(url); await p.waitForTimeout(800); di(await p.locator('.toma h2').nth(3).isVisible() && await p.locator('.peli__foto').isVisible() && await p.locator('.hero h1').isVisible() && await p.evaluate(() => document.querySelector('#proceso').offsetHeight < innerHeight * 3), 'menos movimiento: sin animación y completo'); }),
    otra('sin película', {}, async p => { await p.route('**/assets/pelicula/m*', r => r.abort()); await p.goto(url); await p.waitForTimeout(3500); di(await p.evaluate(() => document.documentElement.classList.contains('quieta')) && await p.locator('.peli__foto').isVisible() && await p.locator('.toma h2').nth(3).isVisible(), 'si falla la película queda la foto con sus textos'); })]);
  await b.close(); console.log(mal ? mal + ' FALLA(S)' : 'todo bien'); process.exit(mal ? 1 : 0);
})();

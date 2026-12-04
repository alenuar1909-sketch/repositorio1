/* Prueba funcional de la interfaz: navegación, filtros, ajustes, perfil, rescate, continuar, exportar/importar */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const res = []; const errs = [];
  const ok = (n, c) => res.push((c ? '✓ ' : '✗ ') + n);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(400);
  const scr = () => p.evaluate(() => document.body.dataset.screen);
  ok('arranca en splash', (await scr()) === 'splash');
  const btns = await p.$$('#screen button'); ok('splash tiene botones', btns.length > 0);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#screen button')].find(x => /Comenzar|Jugar|Entrar|Iniciar|Continuar/i.test(x.textContent)); b && b.click(); }); await p.waitForTimeout(300);
  ok('splash → hub', (await scr()) === 'hub');
  // todos los botones del hub llevan a algún sitio / hacen algo
  const hubBtns = await p.evaluate(() => [...document.querySelectorAll('#screen button')].map(b => b.textContent.trim().slice(0, 30)));
  ok('hub con botones (' + hubBtns.length + ')', hubBtns.length > 4);
  // filtros del directorio
  const nf = await p.evaluate(() => { const f = [...document.querySelectorAll('.dir .chip, .dir [data-f], .filters button, .flt button')]; f.forEach(x => x.click()); return f.length; });
  ok('filtros de directorio clicables (' + nf + ')', nf > 0);
  // ajustes desde el icono del hub
  await p.evaluate(() => MG.ui.go('hub')); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('[data-a=set]').click()); await p.waitForTimeout(200); ok('icono de ajustes en el hub', (await scr()) === 'settings'); await p.evaluate(() => MG.ui.go('hub')); await p.waitForTimeout(200);
  // abrir el primer caso desde el directorio
  await p.evaluate(() => { const c = document.querySelector('.ccard, .case-card, .dir .card, [data-case]'); c && c.click(); }); await p.waitForTimeout(400);
  const s1 = await scr(); ok('tarjeta de caso abre algo (' + s1 + ')', s1 === 'case' || !!(await p.$('.modal, .overlay, .sheet')));
  // navegar a pantallas de menú por botones del hub
  for (const [label, target] of [['Mi perfil clínico', 'profile'], ['Laboratorio', 'atlas'], ['Historial', 'hist'], ['Logros', 'ach']]) {
    await p.evaluate(() => MG.ui.go('hub')); await p.waitForTimeout(200);
    const clicked = await p.evaluate(l => { const b = [...document.querySelectorAll('#screen button, #screen a')].find(x => new RegExp(l, 'i').test(x.textContent)); if (b) { b.click(); return true; } return false; }, label);
    await p.waitForTimeout(250); ok(`botón «${label}» → ${target}`, clicked && (await scr()) === target);
  }
  // botón volver de cada pantalla
  for (const t of ['profile', 'atlas', 'hist', 'ach', 'settings', 'rescue']) { await p.evaluate(t => MG.ui.go(t), t); await p.waitForTimeout(200); const back = await p.evaluate(() => { const b = document.querySelector('.tb button'); if (b) { b.click(); return true } return false }); await p.waitForTimeout(200); ok(`volver desde ${t}`, back && (await scr()) === 'hub'); }
  // atlas: pestañas
  await p.evaluate(() => MG.ui.go('atlas')); await p.waitForTimeout(200);
  const tabs = await p.evaluate(() => { const t = [...document.querySelectorAll('.tbtn')]; let changed = 0; t.forEach(x => { x.click(); if (document.querySelector('.atl h3, .atl h2, .adet h3')) changed++; }); return [t.length, changed]; }); ok(`atlas: ${tabs[0]} pestañas`, tabs[0] >= 10);
  // ajustes: sonido, animaciones, exportar
  await p.evaluate(() => MG.ui.go('settings')); await p.waitForTimeout(200);
  const before = await p.evaluate(() => JSON.stringify([MG.store.d.profile.sound, MG.store.d.profile.motion]));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#screen button')]; b.filter(x => /Activado|Desactivado|Reducidas|Completas|Normales/i.test(x.textContent)).forEach(x => x.click()); });
  const after = await p.evaluate(() => JSON.stringify([MG.store.d.profile.sound, MG.store.d.profile.motion])); ok('ajustes cambian sonido/animaciones', before !== after);
  const json = await p.evaluate(() => MG.store.exportJSON()); ok('exportar JSON válido', !!JSON.parse(json).profile);
  // jugar un caso a medias, recargar y continuar
  await p.evaluate(() => { MG.store.d.profile.motion = false; document.body.classList.add('nomotion'); const r = MG.eng.start('hiv'); MG.ui.go('case', r); }); await p.waitForTimeout(400);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const pn = document.querySelector('.pn'); const c = pn && pn.querySelector('[data-cont]:not(:disabled)'); const o = pn && pn.querySelector('.opt:not(:disabled)'); if (c) c.click(); else if (o) { const r = MG.store.d.run; const n = MG.cases.find(c => c.id === r.cid).nodes[r.i]; if (n.k === 'ask') { o.click(); } else { const lay = MG.eng.layout(r, r.i); [...pn.querySelectorAll('.opt')].find(x => +x.dataset.pos === lay.indexOf(0)).click(); } } }); await p.waitForTimeout(200); }
  const idx = await p.evaluate(() => MG.store.d.run && MG.store.d.run.i); ok('progreso de caso guardado (nodo ' + idx + ')', idx > 0);
  await p.evaluate(() => MG.store.save()); await p.reload(); await p.waitForTimeout(500);
  const cont = await p.evaluate(() => { const b = [...document.querySelectorAll('#screen button')].find(x => /Continuar/i.test(x.textContent)); if (b) { b.click(); return true } return false; }); await p.waitForTimeout(500);
  ok('continuar reanuda el caso', cont && (await scr()) === 'case');
  const idx2 = await p.evaluate(() => MG.store.d.run && MG.store.d.run.i); ok('reanuda en el mismo nodo', idx2 === idx);
  // botón expediente en móvil
  const exp = await p.evaluate(() => { const b = document.querySelector('.expbtn'); if (!b) return 'no'; b.click(); const open = document.querySelector('.case').classList.contains('showexp'); b.click(); return open ? 'ok' : 'cerrado'; }); ok('botón expediente (móvil) abre/cierra', exp === 'ok');
  // teclado
  await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  // salir del caso con confirmación
  const out = await p.evaluate(() => { const b = document.querySelector('.ctop .back'); if (b) { b.click(); return true } return false; }); await p.waitForTimeout(300);
  ok('Salir muestra confirmación o vuelve', out && ((await scr()) === 'hub' || !!(await p.$('.modal, .confirm, [role=dialog]'))));
  // rescate
  await p.evaluate(() => { MG.store.d.stats = MG.store.d.stats || {}; MG.ui.go('rescue'); }); await p.waitForTimeout(300);
  ok('pantalla de recuperación abre', (await scr()) === 'rescue');
  // importar / reiniciar
  const imp = await p.evaluate(j => { try { MG.store.importJSON(j); return true } catch (e) { return false } }, json); ok('importar JSON', imp);
  console.log(res.join('\n')); console.log('ERRORS:', errs); await b.close();
})();

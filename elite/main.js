/* Élite Dental: menú, tratamientos, comparador, fotos y cita. Todo el contenido vive en el HTML. */
(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)], raiz = document.documentElement;
  const segura = f => { try { f(); } catch (e) { console.warn(e); } };

  segura(function barra() {
    const nav = $('#nav'), wa = $('#waFloat'), cita = $('#agendar'); let antes = scrollY, espera = false;
    const ve = () => {
      espera = false; const y = scrollY, vh = innerHeight;
      nav.classList.toggle('is-solid', y > 40);
      if (Math.abs(y - antes) > 6) { nav.classList.toggle('is-away', y > antes && y > vh * .5); antes = y; }
      wa.classList.toggle('show', y > vh * .7 && cita.getBoundingClientRect().top > vh * .7);
    };
    const pide = () => { if (!espera) { espera = true; requestAnimationFrame(ve); } };
    addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide); ve();
  });

  segura(function menu() {
    const b = $('#burger'), m = $('#menu'), fondo = $$('main, #waFloat, .nav .logo');
    const pon = (abre, foco) => { b.setAttribute('aria-expanded', abre); b.setAttribute('aria-label', abre ? 'Cerrar menú' : 'Abrir menú'); m.classList.toggle('is-open', abre); m.inert = !abre; fondo.forEach(e => { e.inert = abre; }); raiz.style.overflow = abre ? 'hidden' : ''; if (abre) $('a', m).focus(); else if (foco) b.focus(); };
    const abierto = () => b.getAttribute('aria-expanded') === 'true';
    m.inert = true; b.onclick = () => pon(!abierto(), true); $$('a', m).forEach(a => a.addEventListener('click', () => pon(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) pon(false, true); });
    addEventListener('resize', () => { if (innerWidth > 1024 && abierto()) pon(false); });
  });

  segura(function aparece() {
    if (!raiz.classList.contains('viva') || !window.IntersectionObserver) return;
    raiz.classList.add('anim');
    const o = new IntersectionObserver(v => v.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(e => o.observe(e));
  });

  segura(function tratamientos() {
    const l = $$('#txList li'), f = $$('.tm');
    l.forEach((li, i) => { $('button', li).onclick = () => l.forEach((o, k) => { const si = k === i; o.classList.toggle('is-on', si); $('button', o).setAttribute('aria-expanded', si); f[k].classList.toggle('is-on', si); }); });
  });

  segura(function comparador() {
    const ba = $('#ba'), r = $('#baRange'), t = $$('#resTabs button'); let jala = false, reloj;
    const pon = v => { v = Math.max(0, Math.min(1, v)); ba.style.setProperty('--cut', v.toFixed(4)); r.value = Math.round(v * 100); };
    const en = e => { cancelAnimationFrame(reloj); const c = ba.getBoundingClientRect(); pon((e.clientX - c.left) / c.width); };
    ba.addEventListener('pointerdown', e => { if (e.button) return; jala = true; if (e.pointerType === 'mouse') { ba.setPointerCapture(e.pointerId); en(e); } });
    ba.addEventListener('pointermove', e => { if (jala) en(e); }); ba.addEventListener('click', en);
    for (const x of ['pointerup', 'pointercancel']) ba.addEventListener(x, () => { jala = false; });
    r.oninput = () => { cancelAnimationFrame(reloj); pon(r.value / 100); };
    /* La línea se mueve sola una vez: enseña que se puede arrastrar sin tener que decirlo */
    const pasea = () => { if (!raiz.classList.contains('viva')) return pon(.5); cancelAnimationFrame(reloj); const t0 = performance.now(), va = ahora => { const p = Math.min(1, (ahora - t0) / 2200); pon(.5 + Math.sin(p * Math.PI * 2) * .34 * (1 - p * .35)); if (p < 1) reloj = requestAnimationFrame(va); else pon(.5); }; reloj = requestAnimationFrame(va); };
    t.forEach((b, i) => { b.onclick = () => { ba.dataset.case = i; t.forEach((o, k) => o.setAttribute('aria-pressed', k === i)); pasea(); }; });
    if (window.IntersectionObserver) { const o = new IntersectionObserver(v => { if (v[0].isIntersecting) { o.disconnect(); pasea(); } }, { threshold: .6 }); o.observe(ba); }
  });

  segura(function fotos() { const f = $$('.foto'); f.forEach(b => { b.onclick = () => f.forEach(o => o.setAttribute('aria-pressed', o === b)); }); });

  segura(function cita() {
    const f = $('#form'), g = $('#globo'), a = $('#enviar'), dias = $('#cDia');
    /* Los siguientes seis días que abre la clínica: ni domingos, ni Navidad, ni Año Nuevo */
    const l = []; for (let i = 1; l.length < 6; i++) { const d = new Date(); d.setDate(d.getDate() + i); if (d.getDay() && !/^(25\/12|1\/1)$/.test(d.getDate() + '/' + (d.getMonth() + 1))) l.push(d); }
    dias.innerHTML = l.map((d, i) => `<label><input type="radio" name="dia" value="${d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')}" data-s="${d.getDay() === 6 ? 1 : ''}"${i ? '' : ' checked'}><span><small>${d.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')}</small>${d.getDate()}</span></label>`).join('');
    const tarde = $('#cHora input[value="en la tarde"]');
    const arma = () => {
      const v = n => $(`input[name="${n}"]:checked`, f); tarde.disabled = !!v('dia').dataset.s; /* el sábado se cierra a las 14:00 */
      if (tarde.disabled && tarde.checked) $('#cHora input').checked = true;
      const t = v('trat').value, m = `Hola, quiero agendar una valoración en Élite Dental${t === 'una valoración' ? '' : ' para ' + t.toLowerCase()}. ¿Tienen espacio el ${v('dia').value} ${v('hora').value}?`;
      if (g.textContent !== m) { g.textContent = m; g.classList.remove('nuevo'); void g.offsetWidth; g.classList.add('nuevo'); }
      a.href = 'https://wa.me/524427112888?text=' + encodeURIComponent(m);
    };
    f.addEventListener('change', arma); f.addEventListener('submit', e => e.preventDefault()); arma();
    $$('[data-treat]').forEach(x => x.addEventListener('click', () => { $(`input[name="trat"][value="${x.dataset.treat}"]`).checked = true; arma(); }));
  });
})();

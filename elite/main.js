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
    $$('.rv,.txs').forEach(e => o.observe(e));
  });

  segura(function tratamientos() {
    const l = $$('#txList li'), f = $$('.txs__media .pieza');
    l.forEach((li, i) => { $('button', li).onclick = () => l.forEach((o, k) => { const si = k === i; o.classList.toggle('is-on', si); $('button', o).setAttribute('aria-expanded', si); f[k].classList.toggle('is-on', si); }); });
  });

  segura(function comparador() {
    const ba = $('#ba'), r = $('#baRange'), t = $$('#resTabs button'); let jala = false;
    const pon = v => { v = Math.max(0, Math.min(1, v)); ba.style.setProperty('--cut', v.toFixed(4)); r.value = Math.round(v * 100); };
    const en = e => { ba.dataset.mano = 1; const c = ba.getBoundingClientRect(); pon((e.clientX - c.left) / c.width); };
    ba.addEventListener('pointerdown', e => { if (e.button) return; jala = true; if (e.pointerType === 'mouse') { ba.setPointerCapture(e.pointerId); en(e); } });
    ba.addEventListener('pointermove', e => { if (jala) en(e); }); ba.addEventListener('click', en);
    for (const x of ['pointerup', 'pointercancel']) ba.addEventListener(x, () => { jala = false; });
    r.oninput = () => { ba.dataset.mano = 1; pon(r.value / 100); };
    t.forEach((b, i) => { b.onclick = () => { ba.dataset.case = i; t.forEach((o, k) => o.setAttribute('aria-pressed', k === i)); }; });
    ba.mueve = pon;
  });

  /* Lo que avanza con el scroll: la portada se cierra, la línea del antes y después barre la foto, y la clínica pasa de lado */
  segura(function desliza() {
    if (!raiz.classList.contains('viva')) return;
    const hero = $('.hero'), ba = $('#ba'), doc = $('.doc__photo'), fac = $('.fac'), tira = $('#tira'), fotos = $$('.foto'); let corre = 0, antes = -1, ancho = 0, alto = 0, x = [0, .5, 0], pide = 0;
    const lim = v => Math.max(0, Math.min(1, v)); raiz.classList.add('pasea'); tira.removeAttribute('tabindex');
    const mide = () => { if (innerWidth === ancho && Math.abs(innerHeight - alto) < 130) return; ancho = innerWidth; alto = innerHeight; corre = Math.max(0, tira.scrollWidth - document.documentElement.clientWidth); fac.style.setProperty('--corre', corre + 'px'); };
    const cuadro = () => {
      pide = 0; const h = innerHeight, meta = [lim(scrollY / (hero.offsetHeight - h)), 0, 0], b = ba.getBoundingClientRect(), f = fac.getBoundingClientRect(), d = doc.getBoundingClientRect();
      meta[1] = lim((h * .92 - (b.top + b.height * .5)) / (h * .62)); meta[2] = corre ? lim(-f.top / corre) : 0;
      let sigue = false; x = x.map((v, i) => { const n = v + (meta[i] - v) * .2; if (Math.abs(n - meta[i]) < .0004) return meta[i]; sigue = true; return n; });
      if (scrollY < h * 2.2) hero.style.setProperty('--p', x[0].toFixed(4));
      if (!ba.dataset.mano && b.top < h && b.bottom > 0) ba.mueve(.92 - x[1] * .84);
      if (d.top < h && d.bottom > 0) doc.style.setProperty('--v', lim((h - d.top) / (h + d.height)).toFixed(3));
      if (f.top < h && f.bottom > 0) { tira.style.transform = `translate3d(${(-x[2] * corre).toFixed(1)}px,0,0)`; fotos.forEach(e => { const r = e.getBoundingClientRect(); e.style.setProperty('--x', lim((innerWidth - r.left) / (innerWidth + r.width)).toFixed(3)); }); }
      if (sigue) pide = requestAnimationFrame(cuadro);
    };
    const va = () => { if (!pide) pide = requestAnimationFrame(cuadro); };
    addEventListener('scroll', va, { passive: true }); addEventListener('resize', () => { mide(); va(); }); addEventListener('load', () => { ancho = 0; mide(); va(); }); mide(); va();
  });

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

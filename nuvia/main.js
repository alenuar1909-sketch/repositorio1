/* nuvia: menú, ejemplos y animaciones.
   Todo el contenido vive en el HTML: si este archivo o GSAP fallan, la página se sigue leyendo. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const animar = window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Menú */
  const boton = $('.abrir'), panel = $('.panel'), velo = $('.velo');
  const fondo = $$('main, .pie, .flotante, .saltar, .barra .logo, .barra .cotizar');
  const abierto = () => boton.getAttribute('aria-expanded') === 'true';

  function menu(abrir, devolverFoco = true) {
    if (abrir) marcar();
    boton.setAttribute('aria-expanded', abrir);
    boton.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Abrir menú');
    panel.classList.toggle('abierto', abrir);
    velo.classList.toggle('abierto', abrir);
    document.documentElement.classList.toggle('menu-abierto', abrir);
    fondo.forEach(e => { e.inert = abrir; });
    if (abrir) $('a', panel).focus();
    else if (devolverFoco) boton.focus();
  }
  boton.addEventListener('click', () => menu(!abierto()));
  // En Inicio, el menú marca la sección que se está viendo
  const secciones = $$('main > section[id]').filter(s => $(`.panel a[href="#${s.id}"]`));
  const marcar = () => {
    if (!secciones.length) return;
    const actual = secciones.filter(s => s.getBoundingClientRect().top < innerHeight / 2).pop() || secciones[0];
    $$('.panel a').forEach(a => a.removeAttribute('aria-current'));
    $(`.panel a[href="#${actual.id}"]`).setAttribute('aria-current', 'true');
  };
  $$('.panel a[href^="#"]').forEach(a => a.addEventListener('click', () => menu(false, false)));
  velo.addEventListener('click', () => menu(false));
  document.addEventListener('keydown', e => {
    if (!abierto()) return;
    if (e.key === 'Escape') return menu(false);
    if (e.key !== 'Tab') return;
    const foco = [boton, ...$$('a', panel)];
    const i = foco.indexOf(document.activeElement);
    e.preventDefault();
    foco[(i + (e.shiftKey ? -1 : 1) + foco.length) % foco.length].focus();
  });
  // Al volver con el botón "atrás" el menú no debe seguir abierto
  addEventListener('pageshow', e => { if (e.persisted && abierto()) menu(false, false); });

  /* Asistente: los enlaces se vuelven pestañas */
  const lista = $('[data-tabs]');
  if (lista) {
    const tabs = $$('a', lista);
    lista.setAttribute('role', 'tablist');
    const elegir = (tab, foco) => {
      tabs.forEach(t => {
        const si = t === tab, vista = $(t.hash);
        t.setAttribute('aria-selected', si);
        t.tabIndex = si ? 0 : -1;
        vista.classList.toggle('activa', si);
        if (si && foco && animar) gsap.fromTo(vista, { opacity: 0 }, { opacity: 1, duration: .4, clearProps: 'all' });
      });
      if (foco) {
        tab.focus({ preventScroll: true });
        lista.scrollTo({ left: tab.offsetLeft - lista.offsetLeft - (lista.clientWidth - tab.offsetWidth) / 2, behavior: animar ? 'smooth' : 'auto' });
      }
    };
    tabs.forEach((t, i) => {
      const vista = $(t.hash);
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-controls', vista.id);
      vista.setAttribute('role', 'tabpanel');
      vista.setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', e => { e.preventDefault(); elegir(t, true); });
      t.addEventListener('keydown', e => {
        const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (e.key === ' ') { e.preventDefault(); elegir(t, true); }
        if (n === undefined) return;
        e.preventDefault();
        elegir(tabs[(n + tabs.length) % tabs.length], true);
      });
    });
    elegir(tabs.find(t => t.hash === location.hash) || tabs[0]);
  }

  /* Recorrido: en pantallas anchas avanza solo y se puede pausar o elegir un paso */
  const zona = $('.recorrido');
  const ancha = matchMedia('(min-width:760px)');
  const armar = () => {
    if (!zona || !ancha.matches || zona.classList.contains('vivo')) return;
    const tramos = $$('.tramos > li', zona), pausa = document.createElement('button');
    let actual = 0, corre = Boolean(animar), visible = false, reloj;
    const ir = i => {
      actual = i;
      tramos.forEach((t, k) => { t.classList.toggle('activo', k === i); $('h3 button', t).setAttribute('aria-expanded', k === i); });
    };
    const sigue = () => {
      clearInterval(reloj);
      pausa.textContent = corre ? 'Pausar el recorrido' : 'Reproducir el recorrido';
      if (corre && visible) reloj = setInterval(() => ir((actual + 1) % tramos.length), 4500);
    };
    tramos.forEach((t, i) => {
      const h = $('h3', t), b = document.createElement('button');
      b.type = 'button';
      b.append(...h.childNodes);
      h.append(b);
      t.addEventListener('click', () => { corre = false; ir(i); sigue(); });
    });
    pausa.type = 'button';
    pausa.className = 'pausa';
    pausa.addEventListener('click', () => { corre = !corre; sigue(); });
    $('.tramos', zona).after(pausa);
    zona.classList.add('vivo');
    ir(0);
    sigue();
    if ('IntersectionObserver' in window) new IntersectionObserver(v => { visible = v[0].isIntersecting; sigue(); }, { threshold: .3 }).observe(zona);
  };
  armar();
  ancha.addEventListener('change', armar);

  /* El enlace al aviso de privacidad lo abre */
  const abrirAviso = () => { if (location.hash === '#privacidad') { const a = $('#privacidad'); if (a) a.open = true; } };
  abrirAviso();
  addEventListener('hashchange', abrirAviso);

  /* Cotizar: arma el mensaje y abre WhatsApp. No se guarda ni se envía nada a otro lado. */
  const forma = $('#cotizar');
  if (forma) {
    forma.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(forma), v = k => String(d.get(k) || '').trim();
      const mensaje = [`Hola nuvia, soy ${v('nombre')}.`, `Mi clínica: ${v('negocio')}.`, `Me interesa: ${v('servicio')}.`, v('text')].filter(Boolean).join('\n');
      window.open(`${forma.action}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
    });
  }

  /* El flotante se aparta cuando quedaría encima de un botón, un enlace o el formulario */
  const flotante = $('.flotante'), evitar = $$('main .boton, main .enlace, main summary, #cotizar');
  let pendiente = false;
  const apartar = () => {
    pendiente = false;
    const x = innerWidth - 84, y = innerHeight - 84;
    flotante.classList.toggle('quieto', evitar.some(e => {
      const r = e.getBoundingClientRect();
      return r.width && r.right > x && r.left < innerWidth && r.bottom > y && r.top < innerHeight + 24;
    }));
  };
  const revisar = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(apartar); } };
  addEventListener('scroll', revisar, { passive: true });
  addEventListener('resize', revisar);
  revisar();

  /* Celular: puntos que indican en qué plan vas */
  const planes = $('.planes');
  if (planes) {
    const puntos = document.createElement('div'), n = planes.children.length;
    puntos.className = 'puntos';
    puntos.setAttribute('aria-hidden', 'true');
    puntos.innerHTML = '<i></i>'.repeat(n);
    planes.after(puntos);
    const marcar = () => {
      const max = planes.scrollWidth - planes.clientWidth, i = max > 0 ? Math.round(planes.scrollLeft / max * (n - 1)) : 0;
      [...puntos.children].forEach((p, k) => p.classList.toggle('on', k === i));
      revisar();
    };
    planes.addEventListener('scroll', marcar, { passive: true });
    marcar();
  }

  if (!animar || !('IntersectionObserver' in window)) return;

  /* Avisa una sola vez cuando el elemento entra en pantalla */
  const alVer = (elementos, hacer, umbral) => {
    const ojo = new IntersectionObserver(vistos => vistos.forEach(v => {
      if (v.isIntersecting) { ojo.unobserve(v.target); hacer(v.target); }
    }), { threshold: umbral });
    elementos.forEach(e => ojo.observe(e));
  };

  /* Entradas suaves: solo lo que aún no está a la vista */
  const porEntrar = $$('.entra').filter(e => e.getBoundingClientRect().top > innerHeight && !(e.matches('.plan') && innerWidth <= 600));
  gsap.set(porEntrar, { opacity: 0, y: 24 });
  alVer(porEntrar, e => gsap.to(e, { opacity: 1, y: 0, duration: .5, ease: 'power2.out', clearProps: 'opacity,transform' }), 0);
})();

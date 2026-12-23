/* nuvia: menú, demostraciones y animaciones.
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

  /* Avanza solo mientras se ve; al tocar una opción se queda ahí */
  const ciclo = (caja, botones, poner, ms) => {
    let i = 0, toco = false, reloj;
    const ir = k => { i = k; botones.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); poner(botones[k]); };
    botones.forEach((b, k) => b.addEventListener('click', () => { toco = true; clearInterval(reloj); ir(k); }));
    botones[0].parentElement.hidden = false;
    ir(0);
    if (animar && 'IntersectionObserver' in window) new IntersectionObserver(v => {
      clearInterval(reloj);
      if (v[0].isIntersecting && !toco) reloj = setInterval(() => ir((i + 1) % botones.length), ms);
    }, { threshold: .4 }).observe(caja);
  };

  /* Odontograma: dientes realistas que se marcan con la frase */
  const boca = $('#boca');
  if (boca && window.Dientes) {
    const pinta = (n, marcas) => `<b>${n}</b>${Dientes.dibuja(n, marcas, [], 'asistente/')}`;
    const armarBoca = () => {
      boca.innerHTML = Dientes.arcos.map((a, i) => `<div class="arco">${a.map(n => `<span data-d="${n}" style="flex-grow:${Dientes.ancho(n)}">${i ? pinta(n, []).replace(/(<b>.*?<\/b>)(.*)/s, '$2$1') : pinta(n, [])}</span>`).join('')}</div>`).join('');
      boca.classList.remove('sola');
      let antes = null, tecleo;
      const pon = (n, m) => {
        const s = $(`[data-d="${n}"]`, boca), abajo = n > 30, t = pinta(n, m);
        s.innerHTML = abajo ? t.replace(/(<b>.*?<\/b>)(.*)/s, '$2$1') : t;
        s.classList.toggle('viva', m.length > 0);
        return s;
      };
      ciclo(boca, $$('#dictados button'), b => {
        clearInterval(tecleo);
        if (antes) pon(antes, []);
        boca.classList.remove('foco');
        const n = +b.dataset.n, texto = `“${b.textContent}”`, f = $('#frase');
        antes = n;
        const marca = () => {
          const s = pon(n, [{ tipo: b.dataset.t, caras: b.dataset.c ? b.dataset.c.split(',') : [] }]);
          boca.classList.add('foco');
          const libre = boca.offsetWidth - boca.parentElement.clientWidth + 40;
          boca.style.transform = libre > 1 ? `translateX(${-Math.max(0, Math.min(libre, s.offsetLeft - boca.offsetLeft + s.offsetWidth / 2 - innerWidth / 2 + 20))}px)` : '';
        };
        if (!animar) { f.textContent = texto; return marca(); }
        let k = 0;
        f.textContent = '“';
        tecleo = setInterval(() => { f.textContent = texto.slice(0, ++k); if (k >= texto.length) { clearInterval(tecleo); marca(); } }, 32);
      }, 5200);
    };
    if ('IntersectionObserver' in window) { const o = new IntersectionObserver(v => { if (v[0].isIntersecting) { o.disconnect(); armarBoca(); } }, { rootMargin: '500px' }); o.observe(boca); } else armarBoca();
  }

  /* Radiografía: acerca la pieza elegida al centro */
  const placa = $('#placa');
  if (placa) {
    const lienzo = $('.lienzo', placa), sitio = { 25: [1453, 395], 46: [718, 630], 38: [1775, 585] };
    let ultimo = '';
    const mover = p => {
      ultimo = p;
      placa.classList.toggle('cerca', Boolean(p));
      if (!p) { lienzo.style.transform = ''; return; }
      const e = lienzo.offsetWidth / 2260, z = innerWidth < 760 ? 1.9 : 2.5, W = lienzo.offsetWidth, H = lienzo.offsetHeight, m = lienzo.offsetLeft;
      const x = Math.min(-m, Math.max(placa.clientWidth - m - W * z, placa.clientWidth / 2 - m - sitio[p][0] * e * z)), y = Math.min(0, Math.max(H - H * z, H / 2 - sitio[p][1] * e * z));
      lienzo.style.transform = `translate(${x}px,${y}px) scale(${z})`;
      const g = $('.pieza', placa);
      g.dataset.p = p;
      g.style.left = m + x + sitio[p][0] * e * z + 'px';
      g.style.top = y + sitio[p][1] * e * z + 'px';
    };
    ciclo(placa, $$('#acercar button'), b => mover(b.dataset.p), 4200);
    addEventListener('resize', () => mover(ultimo));
  }

  /* Calculadora de fugas: todo se queda en el navegador hasta que la persona manda el mensaje */
  const calc = $('#calc');
  if (calc) {
    const n = id => Math.min(+$(id).max, Math.max(0, parseFloat($(id).value) || 0));
    const pesos = v => '$' + Math.round(v).toLocaleString('es-MX'), enviar = $('#c-enviar'), base = enviar.href;
    let toco = false, visto = !animar || !('IntersectionObserver' in window), va = { n: 0 };
    // El total corre hasta la cifra nueva; con menos movimiento cambia de golpe
    const sube = (e, v) => { if (!animar) { e.textContent = pesos(v); return; } if (!visto) { e.textContent = pesos(v); return; } gsap.to(va, { n: v, duration: .9, ease: 'power3.out', overwrite: true, onUpdate: () => { e.textContent = pesos(va.n); } }); };
    const cuenta = () => {
      const cita = n('#c-cita'), sem = 52 / 12;
      const f = [n('#c-faltas') * sem * cita, n('#c-mensajes') * sem * .3 * cita, n('#c-planes') * .2 * n('#c-plan')], t = f[0] + f[1] + f[2];
      f.forEach((v, i) => { $(`#c-r${i + 1}`).textContent = pesos(v); });
      sube($('#c-total'), t);
      const meses = Math.floor(n('#c-plan') / 990);
      $('#c-paga').textContent = meses > 1 ? `Un solo presupuesto de ${pesos(n('#c-plan'))} equivale a ${meses} mensualidades del software.` : '';
      enviar.href = toco ? base + encodeURIComponent(`. La calculadora me dio ${pesos(t)} al mes.`) : base;
    };
    calc.addEventListener('input', () => { toco = true; cuenta(); });
    calc.addEventListener('submit', e => e.preventDefault());
    calc.hidden = $('#saldo').hidden = false;
    cuenta();
    if (!visto) { const o = new IntersectionObserver(v => { if (v[0].isIntersecting) { o.disconnect(); visto = true; cuenta(); } }, { threshold: .35 }); o.observe($('#saldo')); }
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

  /* ---------- Efectos ligados al scroll. Solo mueven lo que está a la vista ---------- */
  const viva = document.documentElement.classList.contains('viva') && 'IntersectionObserver' in window;
  const sujeta = x => Math.min(1, Math.max(0, x)), avance = $('.avance');
  if (viva) {
    const vitrina = $('.vitrina'), vuela = $('.vuela'), caja = $('.placa'), fugas = $$('.fugas li'), rueda = $('.rueda');
    let pedido = false, nivel = -1;
    const mueve = () => {
      pedido = false;
      const H = innerHeight, r = [vuela, vitrina, caja, fugas[0].parentElement].map(e => e.getBoundingClientRect()), ve = b => b.bottom > -80 && b.top < H + 80;
      const largo = document.documentElement.scrollHeight - H, mitades = ve(r[3]) ? fugas.map(e => { const b = e.getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - H * .48); }) : null;
      avance.style.transform = `scaleX(${sujeta(scrollY / largo)})`;
      if (ve(r[0])) { vuela.style.setProperty('--v', sujeta((H * .55 - r[0].top) / (r[0].height * .9)).toFixed(3)); vuela.style.setProperty('--s', (1 - (1 - sujeta((H * 1.02 - r[1].top) / (H * .72))) ** 2).toFixed(3)); }
      if (ve(r[2])) { const s = sujeta((H - r[2].top) / Math.min(H * .7, r[2].height + 60)); caja.style.setProperty('--s', s.toFixed(3)); if (s > .82) caja.classList.add('barre'); }
      if (mitades) { const n = mitades.indexOf(Math.min(...mitades)); if (n !== nivel) { nivel = n; rueda.style.setProperty('--n', n); fugas.forEach((e, i) => e.classList.toggle('lejos', i !== n)); } }
    };
    const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(mueve); } };
    addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide); mueve();

    /* Títulos por palabra */
    const parte = h => { let i = 0; const pasa = n => { for (const c of [...n.childNodes]) { if (c.nodeType === 3) { const f = document.createDocumentFragment(); c.data.split(/(\s+)/).forEach(t => { if (!t.trim()) return f.append(t); const s = document.createElement('span'); s.className = 'pal' + (n.classList.contains('brillo') ? ' brillo' : ''); s.style.setProperty('--i', i++); s.textContent = t; f.append(s); }); c.replaceWith(f); } else if (c.nodeType === 1) pasa(c); } }; pasa(h); };
    const arma = new IntersectionObserver(v => v.forEach(x => { if (x.isIntersecting) { arma.unobserve(x.target); x.target.classList.remove('sinver'); } }), { rootMargin: '99999px 0px -12% 0px' });
    $$('.seccion h2').filter(h => h.getBoundingClientRect().top > innerHeight).forEach(h => { parte(h); h.classList.add('sinver'); arma.observe(h); });

    /* Luz e inclinación que siguen al cursor */
    if (matchMedia('(hover:hover)').matches) {
      $$('.prod, .pza').forEach(e => {
        e.addEventListener('pointermove', v => { const b = e.getBoundingClientRect(), x = (v.clientX - b.left) / b.width, y = (v.clientY - b.top) / b.height; e.style.setProperty('--mx', x * 100 + '%'); e.style.setProperty('--my', y * 100 + '%'); if (!e.matches('.entera')) gsap.to(e, { rotateY: (x - .5) * 9, rotateX: (.5 - y) * 7, duration: .5, ease: 'power2.out', overwrite: 'auto', opacity: 1, y: 0 }); });
        e.addEventListener('pointerleave', () => { e.style.removeProperty('--mx'); e.style.removeProperty('--my'); gsap.to(e, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3.out', overwrite: 'auto', opacity: 1, y: 0 }); });
      });
      const tel = $('.tramos'); if (tel) $('.recorrido').addEventListener('pointermove', v => { tel.style.setProperty('--ry', (v.clientX / innerWidth - .5) * 16 + 'deg'); tel.style.setProperty('--rx', (.5 - v.clientY / innerHeight) * 10 + 'deg'); });
    }
    const ofrece = $('.ofrece'), tono = { azul: ['58 140 255', '18%'], menta: ['28 214 150', '50%'], violeta: ['124 92 255', '82%'] };
    $$('.prod').forEach(e => { const k = Object.keys(tono).find(c => e.classList.contains(c)), pon = () => { ofrece.style.setProperty('--c', tono[k][0]); ofrece.style.setProperty('--x', tono[k][1]); }; e.addEventListener('pointerenter', pon); e.addEventListener('focusin', pon); });
  }

  if (!animar || !('IntersectionObserver' in window)) return;

  /* Avisa una sola vez cuando el elemento entra en pantalla */
  const alVer = (elementos, hacer, umbral) => {
    const ojo = new IntersectionObserver(vistos => vistos.forEach(v => {
      if (v.isIntersecting) { ojo.unobserve(v.target); hacer(v.target); }
    }), { threshold: umbral, rootMargin: umbral ? '0px' : '99999px 0px 0px 0px' });
    elementos.forEach(e => ojo.observe(e));
  };

  /* Entradas suaves: solo lo que aún no está a la vista */
  const porEntrar = $$('.entra').filter(e => e.getBoundingClientRect().top > innerHeight && !(e.matches('.plan') && innerWidth < 760));
  const gira = e => e.matches('.prod, .pza');
  porEntrar.forEach(e => gsap.set(e, gira(e) ? { opacity: 0, y: 70, rotateX: -24, transformOrigin: '50% 100%' } : { opacity: 0, y: 32 }));
  alVer(porEntrar, e => gsap.to(e, { opacity: 1, y: 0, rotateX: 0, duration: gira(e) ? 1 : .7, delay: gira(e) ? [...e.parentElement.children].indexOf(e) % 3 * .1 : 0, ease: 'power3.out', clearProps: 'opacity,transform' }), 0);
})();

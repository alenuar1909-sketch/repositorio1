/* Película del implante: 120 cuadros dibujados en un lienzo según el scroll. Los cuadros se hicieron con código (herramientas/clinica3d/secuencia.py).
   Llegan primero salteados y luego los de en medio, así que responde aunque la conexión sea lenta. Si no llegan, queda una foto con los textos. */
(() => {
  const raiz = document.documentElement, zona = document.querySelector('#proceso'), c = document.querySelector('#peli'), rot = document.querySelector('.rotulos'); if (!zona || !raiz.classList.contains('viva')) return;
  const rinde = () => raiz.classList.add('quieta'); if (navigator.connection?.saveData) return rinde();
  const x = c.getContext('2d'), N = +c.dataset.n, chico = innerWidth < 760, url = i => `assets/pelicula/${chico ? 'm' : 'g'}${String(i).padStart(3, '0')}.webp?v=${c.dataset.v}`;
  if (chico) c.width = c.height = 720;
  /* Avance del scroll → avance de la película: se detiene un poco donde hay texto */
  const RITMO = [[0, 0], [.14, .10], [.27, .33], [.44, .44], [.56, .585], [.72, .70], [.86, .92], [1, 1]];
  /* Dónde queda cada pieza en el cuadro cuando están separadas (lo escribe secuencia.py) */
  const PUNTOS = /*P*/[[0.5, 0.1821], [0.5, 0.6379], [0.5071, 0.9045]]/*P*/;
  const ritmo = p => { let i = 0; while (i < RITMO.length - 2 && p > RITMO[i + 1][0]) i++; const [a, b] = [RITMO[i], RITMO[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0]))); };
  const L = Array(N), tomas = [...zona.querySelectorAll('.toma')]; let t = 0, puesto = -1, corre = false, antes = 0, malos = 0, caja = null;
  const mide = () => { const q = c.getBoundingClientRect(), f = c.parentElement.getBoundingClientRect(); [...rot.children].forEach((e, i) => { const lado = q.width * [.075, .075, .125][i]; e.style.transform = `translate(${(q.left - f.left + q.width * PUNTOS[i][0] + lado).toFixed(1)}px,${(q.top - f.top + q.height * (1 - PUNTOS[i][1]) - 12).toFixed(1)}px)`; }); };
  const cerca = i => { for (let d = 0; d < N; d++) { if (L[i - d]?.lista) return i - d; if (L[i + d]?.lista) return i + d; } return -1; };
  const pinta = () => { const i = Math.round(ritmo(t) * (N - 1)), k = cerca(i); if (k >= 0 && k !== puesto) { puesto = k; x.clearRect(0, 0, c.width, c.height); x.drawImage(L[k], 0, 0, c.width, c.height); } for (const j of [i + 2, i + 5, i - 3]) if (L[j]?.lista && !L[j].abierta) { L[j].abierta = 1; L[j].decode().catch(() => {}); } };
  const textos = () => { for (const e of tomas) { e.classList.toggle('va', t >= +e.dataset.de && t <= +e.dataset.a); e.classList.toggle('ya', t > +e.dataset.a); } rot.classList.toggle('va', t > .28 && t < .45); };
  const avance = () => { const r = zona.getBoundingClientRect(); return Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))); };
  const anda = ahora => { if (!corre) return; const dt = Math.min(.05, Math.max(0, (ahora - antes) / 1000 || .016)), meta = avance(); antes = ahora; t += (meta - t) * (1 - Math.exp(-dt * 10)); if (Math.abs(meta - t) < 1e-4) { t = meta; corre = false; } pinta(); textos(); if (corre) requestAnimationFrame(anda); };
  const va = () => { const r = zona.getBoundingClientRect(); if (corre || r.top > innerHeight * 1.5 || r.bottom < -innerHeight) return; corre = true; antes = performance.now(); requestAnimationFrame(anda); };
  const trae = i => new Promise(ok => { const m = new Image(); m.decoding = 'async'; m.onload = () => { m.lista = 1; if (puesto < 0 || Math.abs(i - ritmo(t) * (N - 1)) < Math.abs(puesto - ritmo(t) * (N - 1))) pinta(); ok(); }; m.onerror = () => { if (++malos > 12) rinde(); ok(); }; m.src = url(i); L[i] = m; });
  const orden = () => { const o = []; for (const s of [16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!o.includes(i)) o.push(i); if (!o.includes(N - 1)) o.push(N - 1); return o; };
  const empieza = async () => { const o = orden(); await Promise.all(Array.from({ length: 6 }, async () => { while (o.length && malos <= 12) await trae(o.shift()); })); if (malos <= 12) raiz.classList.add('conpeli'); };
  addEventListener('scroll', va, { passive: true }); addEventListener('resize', () => { mide(); va(); }); t = avance(); mide(); textos(); pinta();
  if (document.readyState === 'complete') empieza(); else addEventListener('load', empieza);
})();
